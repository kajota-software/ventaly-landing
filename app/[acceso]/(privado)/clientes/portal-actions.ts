"use server";

import { ObjectId } from "mongodb";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import {
  CAMPOS_CAMPANA,
  ESTADOS_PIEZA,
  ETAPAS,
  FASES,
  enlaceDrive,
  esEtapa,
  nombreFase,
  situacion,
  type EstadoPieza,
} from "@/content/portal";
import { MAX_RICO, limpiarHtml } from "@/content/texto-rico";
import { crearEnlace, cuentaDe } from "@/lib/acceso";
import { cerrarTodasLasSesiones, requirePermiso, rutaPanel } from "@/lib/auth";
import { correoLibre } from "@/lib/clientes";
import { enviar, enviarInvitacion } from "@/lib/correo";
import {
  campanas,
  clientes,
  contratos,
  correosFallidos,
  enlaces,
  piezas,
  solicitudes,
  usuarios,
  type Cliente,
  type Contrato,
  type Pieza,
} from "@/lib/db";
import { esDia, fechaDia, hoy } from "@/lib/fecha";
import { fallo, listo, texto, type Resultado } from "@/lib/form";
import { registrar } from "@/lib/historial";
import { oid, rutaPieza } from "@/lib/portal";
import { esDuplicado, leerDatos } from "@/lib/validar";
import { config } from "@/site.config";

const rutaCliente = (id: string | ObjectId | undefined) => `${rutaPanel()}/clientes/${id}`;
const YA_NO = fallo("Esto ya no existe. Recargá la página.");

/** Permiso + cliente. Cada acción empieza por acá. */
async function contexto(clienteId: string) {
  const u = await requirePermiso("clientes:editar");
  const _id = oid(clienteId);
  const cliente = _id ? await (await clientes()).findOne({ _id }) : null;
  if (!cliente) redirect(`${rutaPanel()}/clientes/`);
  return { u, cliente, id: cliente._id };
}

/** Suma al mensaje lo que pasó con el correo: lo guardado queda guardado igual. */
const conCorreo = (bien: string, r: { ok: boolean; error: string }): Resultado =>
  r.ok ? listo(bien) : fallo(`Guardado, pero el correo no salió: ${r.error}`);

/** null si es más largo de lo permitido: mejor avisar que cortarlo. */
function leerRico(form: FormData): string | null {
  const v = form.get("html");
  if (typeof v !== "string") return "";
  return v.length > MAX_RICO ? null : limpiarHtml(v);
}
const MUY_LARGO = fallo("El texto es demasiado largo. Dividilo en dos.");

/* ---------- Crear, invitar y acceso ---------- */

const NUEVO = [
  { name: "negocio", label: "Nombre del negocio", requerido: true },
  { name: "nombre", label: "Contacto", requerido: true },
  { name: "correo", label: "Correo", tipo: "email" as const },
  { name: "whatsapp", label: "WhatsApp" },
];

function clienteNuevo(datos: Record<string, string>): Cliente {
  const ahora = new Date();
  return {
    datos,
    estado: "activo",
    mensualidad: null,
    moneda: "CRC",
    fecha_inicio: "",
    proximo_pago: "",
    fin_contrato: "",
    dia_pago: null,
    creado_en: ahora,
    actualizado_en: ahora,
  };
}

export async function crearCliente(_prev: Resultado, form: FormData): Promise<Resultado> {
  const u = await requirePermiso("clientes:editar");
  const { datos, error } = leerDatos(form, NUEVO, true);
  if (error) return fallo(error);
  const invitar = form.get("invitar") === "si";
  if (invitar && !datos.correo) return fallo("Para invitarlo, escribí su correo.");
  if (!(await correoLibre(datos.correo))) return fallo("Ese correo ya lo usa otra cuenta.");

  const cliente = clienteNuevo(datos);
  try {
    cliente._id = (await (await clientes()).insertOne(cliente)).insertedId;
  } catch (e) {
    if (esDuplicado(e)) return fallo("Ese correo ya lo usa otra cuenta.");
    throw e;
  }
  if (invitar) {
    await enviarInvitacion(cliente); // si falla, la pestaña Acceso lo muestra
    await registrar(cliente._id, u, "invito", datos.nombre, false);
  }
  redirect(`${rutaCliente(cliente._id)}/${invitar ? "acceso/" : ""}`);
}

export async function invitar(clienteId: string): Promise<Resultado> {
  const { u, cliente, id } = await contexto(clienteId);
  if (cliente.acceso?.desactivado) return fallo("Primero reactivá el acceso.");
  if (await cuentaDe(id)) return fallo("Ya creó su contraseña. Puede entrar con su correo.");
  const r = await enviarInvitacion(cliente);
  await registrar(id, u, "invito", cliente.datos.nombre, false);
  refresh();
  return r.ok ? listo("Invitación enviada.") : fallo(`No salió el correo: ${r.error}`);
}

/** Crea un enlace nuevo para mandarlo por otro medio. Los anteriores siguen sirviendo. */
export async function copiarEnlace(clienteId: string): Promise<{ url: string; error: string }> {
  const { cliente, id } = await contexto(clienteId);
  if (cliente.acceso?.desactivado) return { url: "", error: "Primero reactivá el acceso." };
  if (!cliente.datos.correo) return { url: "", error: "Primero registrá su correo en Negocio." };
  const tieneCuenta = (await cuentaDe(id)) !== null;
  const ruta = await crearEnlace(cliente, tieneCuenta ? "clave" : "invitacion");
  if (!tieneCuenta) {
    await (await clientes()).updateOne({ _id: id }, { $set: { "acceso.invitado_en": new Date() } });
  }
  return { url: `${config.SITE_URL}${ruta}`, error: "" };
}

export async function cambiarAcceso(clienteId: string, activo: boolean): Promise<void> {
  const { u, id } = await contexto(clienteId);
  await (await clientes()).updateOne({ _id: id }, { $set: { "acceso.desactivado": !activo } });
  const cuenta = await cuentaDe(id);
  if (cuenta) {
    await (await usuarios()).updateOne(
      { _id: cuenta._id },
      { $set: { activo, actualizado_en: new Date() } },
    );
    if (!activo) await cerrarTodasLasSesiones(cuenta._id);
  }
  if (!activo) await (await enlaces()).deleteMany({ cliente_id: id });
  await registrar(id, u, activo ? "reactivo" : "desactivo", "", false);
  refresh();
}

export async function reenviarCorreo(correoId: string): Promise<void> {
  await requirePermiso("clientes:editar");
  const f = await (await correosFallidos()).findOne({ _id: correoId });
  if (f) await enviar(f.mensaje, f._id);
  refresh();
}

export async function descartarCorreo(correoId: string): Promise<void> {
  await requirePermiso("clientes:editar");
  await (await correosFallidos()).deleteOne({ _id: correoId });
  refresh();
}

/* ---------- Solicitudes ---------- */

/** Crea el cliente con lo que escribió (o lo suma a uno que ya existe) y lo invita. */
export async function aprobarSolicitud(
  solicitudId: string,
  _prev: Resultado,
  form: FormData,
): Promise<Resultado> {
  const u = await requirePermiso("clientes:editar");
  const _id = oid(solicitudId);
  const s = _id ? await (await solicitudes()).findOne({ _id }) : null;
  if (!s) return YA_NO;
  const col = await clientes();
  const destino = texto(form, "cliente");
  let cliente: Cliente | null;

  try {
    if (destino) {
      const idDestino = oid(destino);
      const actual = idDestino ? await col.findOne({ _id: idDestino }) : null;
      if (!actual?._id) return fallo("Elegí un cliente de la lista.");
      if (await cuentaDe(actual._id)) return fallo("Ese cliente ya tiene una cuenta con otro correo.");
      if (!(await correoLibre(s.correo, actual._id))) return fallo("Ese correo ya lo usa otra cuenta.");
      // Lo que ya registraste manda: solo se llenan los vacíos.
      const vacios = Object.entries(s.datos).filter(([k, v]) => v && !actual.datos[k]);
      await (await enlaces()).deleteMany({ cliente_id: actual._id });
      cliente = await col.findOneAndUpdate(
        { _id: actual._id },
        {
          $set: {
            ...Object.fromEntries(vacios.map(([k, v]) => [`datos.${k}`, v])),
            "datos.correo": s.correo,
            actualizado_en: new Date(),
          },
        },
        { returnDocument: "after" },
      );
    } else {
      if (!(await correoLibre(s.correo))) return fallo("Ese correo ya lo usa otra cuenta.");
      cliente = clienteNuevo({ ...s.datos, correo: s.correo });
      cliente._id = (await col.insertOne(cliente)).insertedId;
    }
  } catch (e) {
    if (esDuplicado(e)) return fallo("Ese correo ya lo usa otra cuenta.");
    throw e;
  }
  if (!cliente?._id) return YA_NO;
  await (await solicitudes()).deleteOne({ _id: s._id });
  await enviarInvitacion(cliente);
  await registrar(cliente._id, u, "invito", cliente.datos.nombre, false);
  redirect(`${rutaCliente(cliente._id)}/acceso/`);
}

export async function rechazarSolicitud(solicitudId: string): Promise<void> {
  await requirePermiso("clientes:editar");
  const _id = oid(solicitudId);
  if (_id) await (await solicitudes()).updateOne({ _id }, { $set: { estado: "rechazada" } });
  refresh();
}

/* ---------- Notas internas ---------- */

export async function agregarNotaCliente(clienteId: string, form: FormData): Promise<void> {
  const { u, id } = await contexto(clienteId);
  const nota = texto(form, "nota", 2000);
  if (!nota) return;
  await (await clientes()).updateOne(
    { _id: id },
    {
      $push: {
        notas: { texto: nota, autor: { id: u._id, nombre: u.nombre }, creado_en: new Date() },
      },
    },
  );
  refresh();
}

/* ---------- Tarjetas y guiones ---------- */

async function pedirAprobacion(cliente: Cliente, p: Pieza) {
  return enviar({
    tipo: "aprobacion",
    cliente_id: cliente._id!,
    asunto: `Necesitamos tu aprobación: ${p.titulo}`,
    lineas: [
      `¡Hola, ${cliente.datos.nombre}! Te compartimos “${p.titulo}” para que lo revisés.`,
      "Podés aprobarlo o pedir cambios desde tu espacio.",
    ],
    boton: { texto: "Revisar ahora", ruta: rutaPieza(p) },
  });
}

export async function guardarPieza(
  clienteId: string,
  piezaId: string,
  _prev: Resultado,
  form: FormData,
): Promise<Resultado> {
  const { u, cliente, id } = await contexto(clienteId);
  const col = await piezas();

  const video = texto(form, "video_url", 500);
  const html = leerRico(form);
  if (html === null) return MUY_LARGO;
  const contenido = {
    titulo: texto(form, "titulo", 160),
    descripcion: texto(form, "descripcion", 300),
    html,
    video_url: enlaceDrive(video),
  };
  let estado = texto(form, "estado") as EstadoPieza;
  if (!contenido.titulo) return fallo("Escribí el título.");
  if (!ESTADOS_PIEZA.some((e) => e.value === estado)) return fallo("Elegí un estado.");
  if (video && !contenido.video_url) return fallo("El video tiene que ser un enlace de Google Drive.");
  const internos = {
    grabado: form.get("grabado") === "si",
    notas_grabacion: texto(form, "notas_grabacion"),
  };
  const ahora = new Date();

  if (piezaId === "nueva") {
    const campanaId = texto(form, "campana_id");
    const etapa = texto(form, "etapa");
    const campana = oid(campanaId);
    if (campanaId) {
      const existe =
        campana && (await (await campanas()).findOne({ _id: campana, cliente_id: id }));
      if (!existe || !esEtapa(etapa)) return fallo("Esa campaña ya no existe.");
    }
    const nueva: Pieza = {
      ...contenido,
      ...internos,
      cliente_id: id,
      ...(campana && esEtapa(etapa) ? { campana_id: campana, etapa } : {}),
      estado,
      version: 1,
      aprobada_version: null,
      cambios_version: null,
      aprobaciones: [],
      comentarios: [],
      creado_en: ahora,
      actualizado_en: ahora,
    };
    nueva._id = (await col.insertOne(nueva)).insertedId;
    await registrar(id, u, "agrego", nueva.titulo, estado !== "borrador");
    // Si el correo falla, la ficha del cliente lo muestra arriba y permite reenviarlo.
    if (estado === "aprobar") await pedirAprobacion(cliente, nueva);
    redirect(`${rutaCliente(id)}/piezas/${nueva._id}/`);
  }

  const _id = oid(piezaId);
  const actual = _id ? await col.findOne({ _id, cliente_id: id }) : null;
  if (!actual) return YA_NO;

  const cambio = (Object.keys(contenido) as (keyof typeof contenido)[]).some(
    (k) => contenido[k] !== actual[k],
  );
  // Algo ya aprobado que cambia siempre se vuelve a aprobar, aunque se deje "Compartida".
  const pendiente = cambio || actual.aprobada_version !== actual.version;
  if (pendiente && estado === "compartida" && actual.aprobaciones.length > 0) estado = "aprobar";
  const nueva = {
    ...actual,
    ...contenido,
    ...internos,
    estado,
    version: actual.version + (cambio ? 1 : 0),
    actualizado_en: ahora,
  };
  // Con la versión en el filtro: si alguien la cambió mientras tanto, no se pisa.
  const r = await col.updateOne(
    { _id: actual._id, cliente_id: id, version: actual.version },
    {
      $set: {
        ...contenido,
        ...internos,
        estado,
        version: nueva.version,
        actualizado_en: ahora,
      },
    },
  );
  if (r.matchedCount === 0) return fallo("Alguien la cambió mientras la editabas. Recargá la página.");

  const recienCompartida = actual.estado === "borrador" && estado !== "borrador";
  if (cambio || recienCompartida) {
    await registrar(
      id,
      u,
      recienCompartida ? "agrego" : "edito",
      nueva.titulo,
      estado !== "borrador",
    );
  }
  const correo =
    situacion(nueva) === "pendiente" && situacion(actual) !== "pendiente"
      ? await pedirAprobacion(cliente, nueva)
      : null;
  refresh();
  return correo ? conCorreo("Guardado. Le avisamos al cliente por correo.", correo) : listo("Guardado.");
}

/** Después de responder a los cambios pedidos sin tocar el texto. */
export async function pedirOtraVez(clienteId: string, piezaId: string): Promise<Resultado> {
  const { u, cliente, id } = await contexto(clienteId);
  const _id = oid(piezaId);
  const p = _id
    ? await (await piezas()).findOneAndUpdate(
        { _id, cliente_id: id, estado: "aprobar" },
        { $set: { cambios_version: null } },
        { returnDocument: "after" },
      )
    : null;
  if (!p) return YA_NO;
  await registrar(id, u, "pidio", p.titulo);
  const r = await pedirAprobacion(cliente, p);
  refresh();
  return conCorreo("Listo, le avisamos.", r);
}

export async function comentarPieza(
  clienteId: string,
  piezaId: string,
  form: FormData,
): Promise<void> {
  const { u, id } = await contexto(clienteId);
  const comentario = texto(form, "comentario", 2000);
  const _id = oid(piezaId);
  if (!comentario || !_id) return;
  const p = await (await piezas()).findOneAndUpdate(
    { _id, cliente_id: id },
    {
      $push: {
        comentarios: {
          texto: comentario,
          cambios: false,
          autor: { id: u._id, nombre: u.nombre, rol: u.rol },
          creado_en: new Date(),
        },
      },
    },
  );
  if (p) await registrar(id, u, "comento", p.titulo, p.estado !== "borrador");
  refresh();
}

export async function borrarPieza(clienteId: string, piezaId: string): Promise<void> {
  const { u, id } = await contexto(clienteId);
  const _id = oid(piezaId);
  const p = _id ? await (await piezas()).findOneAndDelete({ _id, cliente_id: id }) : null;
  if (p) await registrar(id, u, "elimino", p.titulo, false);
  redirect(`${rutaCliente(id)}/${p?.campana_id ? `campanas/${p.campana_id}` : "negocio"}/`);
}

/* ---------- Campañas ---------- */

export async function guardarCampana(
  clienteId: string,
  campanaId: string,
  _prev: Resultado,
  form: FormData,
): Promise<Resultado> {
  const { u, id } = await contexto(clienteId);
  const { datos, error } = leerDatos(form, CAMPOS_CAMPANA, true);
  if (error) return fallo(error);
  const fecha_inicio = texto(form, "fecha_inicio");
  if (fecha_inicio && !esDia(fecha_inicio)) return fallo("Revisá la fecha de inicio.");
  const ahora = new Date();
  const col = await campanas();

  if (campanaId === "nueva") {
    const vacia = { enfoque: "", mensaje: "" };
    const { insertedId } = await col.insertOne({
      cliente_id: id,
      datos,
      fecha_inicio,
      fase: FASES[0].value,
      actividad: null,
      etapas: { tofu: vacia, mofu: vacia, bofu: vacia },
      creado_en: ahora,
      actualizado_en: ahora,
    });
    await registrar(id, u, "agrego", `la campaña ${datos.nombre}`);
    redirect(`${rutaCliente(id)}/campanas/${insertedId}/`);
  }
  const _id = oid(campanaId);
  const r = _id
    ? await col.updateOne(
        { _id, cliente_id: id },
        { $set: { datos, fecha_inicio, actualizado_en: ahora } },
      )
    : null;
  if (!r?.matchedCount) return YA_NO;
  await registrar(id, u, "edito", `la campaña ${datos.nombre}`);
  refresh();
  return listo("Guardado.");
}

export async function cambiarFase(
  clienteId: string,
  campanaId: string,
  form: FormData,
): Promise<void> {
  const { u, id } = await contexto(clienteId);
  const fase = texto(form, "fase");
  const _id = oid(campanaId);
  if (!_id || !FASES.some((f) => f.value === fase)) return;
  const antes = await (await campanas()).findOneAndUpdate(
    { _id, cliente_id: id },
    { $set: { fase, actualizado_en: new Date() } },
  );
  if (antes && antes.fase !== fase) {
    await registrar(id, u, "paso", `${antes.datos.nombre} a ${nombreFase(fase)}`);
  }
  refresh();
}

export async function guardarActividad(
  clienteId: string,
  campanaId: string,
  _prev: Resultado,
  form: FormData,
): Promise<Resultado> {
  const { u, id } = await contexto(clienteId);
  const titulo = texto(form, "actividad", 160);
  const fecha = texto(form, "actividad_fecha");
  const detalle = texto(form, "actividad_detalle", 500);
  if (titulo && !esDia(fecha)) return fallo("Elegí la fecha.");
  if (!titulo && (fecha || detalle)) return fallo("Escribí qué actividad es.");
  const _id = oid(campanaId);
  const r = _id
    ? await (await campanas()).updateOne(
        { _id, cliente_id: id },
        {
          $set: {
            actividad: titulo ? { titulo, fecha, detalle } : null,
            actualizado_en: new Date(),
          },
        },
      )
    : null;
  if (!r?.matchedCount) return YA_NO;
  if (titulo) await registrar(id, u, "programo", `${titulo} para el ${fechaDia(fecha)}`);
  refresh();
  return listo(titulo ? "Guardado." : "Quitaste la próxima actividad.");
}

export async function guardarEtapa(
  clienteId: string,
  campanaId: string,
  etapa: string,
  _prev: Resultado,
  form: FormData,
): Promise<Resultado> {
  const { u, id } = await contexto(clienteId);
  const _id = oid(campanaId);
  if (!_id || !esEtapa(etapa)) return YA_NO;
  const c = await (await campanas()).findOneAndUpdate(
    { _id, cliente_id: id },
    {
      $set: {
        [`etapas.${etapa}`]: { enfoque: texto(form, "enfoque"), mensaje: texto(form, "mensaje") },
        actualizado_en: new Date(),
      },
    },
  );
  if (!c) return YA_NO;
  const nombre = ETAPAS.find((e) => e.value === etapa)?.label;
  await registrar(id, u, "edito", `la etapa ${nombre} de ${c.datos.nombre}`);
  refresh();
  return listo("Guardado.");
}

export async function borrarCampana(clienteId: string, campanaId: string): Promise<void> {
  const { u, id } = await contexto(clienteId);
  const _id = oid(campanaId);
  const c = _id ? await (await campanas()).findOneAndDelete({ _id, cliente_id: id }) : null;
  if (c) {
    await (await piezas()).deleteMany({ cliente_id: id, campana_id: c._id });
    await registrar(id, u, "elimino", `la campaña ${c.datos.nombre}`, false);
  }
  redirect(`${rutaCliente(id)}/campanas/`);
}

/* ---------- Contratos ---------- */

export async function guardarContrato(
  clienteId: string,
  contratoId: string,
  _prev: Resultado,
  form: FormData,
): Promise<Resultado> {
  const { u, id } = await contexto(clienteId);
  const titulo = texto(form, "titulo", 160);
  const fecha = texto(form, "fecha") || hoy();
  const estado = texto(form, "estado") === "enviado" ? ("enviado" as const) : ("borrador" as const);
  if (!titulo) return fallo("Escribí el título.");
  if (!esDia(fecha)) return fallo("Revisá la fecha.");
  const html = leerRico(form);
  if (html === null) return MUY_LARGO;
  if (estado === "enviado" && !html) return fallo("Antes de enviarlo, escribí el texto.");
  const ahora = new Date();
  const col = await contratos();

  if (contratoId === "nuevo") {
    const nuevo: Contrato = {
      cliente_id: id, titulo, fecha, html, estado, firmado_url: "", creado_en: ahora, actualizado_en: ahora,
    };
    const { insertedId } = await col.insertOne(nuevo);
    await registrar(id, u, estado === "enviado" ? "envio" : "agrego", `el contrato ${titulo}`, estado === "enviado");
    redirect(`${rutaCliente(id)}/contratos/${insertedId}/`);
  }
  const _id = oid(contratoId);
  // Firmado o terminado, el texto ya no se toca: el filtro lo impide.
  const antes = _id
    ? await col.findOneAndUpdate(
        { _id, cliente_id: id, estado: { $in: ["borrador", "enviado"] } },
        { $set: { titulo, fecha, html, estado, actualizado_en: ahora } },
      )
    : null;
  if (!antes) return fallo("Este contrato ya está firmado: el texto no se puede cambiar.");
  const enviado = antes.estado === "borrador" && estado === "enviado";
  await registrar(id, u, enviado ? "envio" : "edito", `el contrato ${titulo}`, estado === "enviado");
  refresh();
  return listo(enviado ? "Listo, el cliente ya lo puede leer." : "Guardado.");
}

export async function firmarContrato(
  clienteId: string,
  contratoId: string,
  _prev: Resultado,
  form: FormData,
): Promise<Resultado> {
  const { u, id } = await contexto(clienteId);
  const firmado_url = enlaceDrive(texto(form, "firmado_url", 500));
  if (!firmado_url) return fallo("Pegá el enlace de Google Drive del documento firmado.");
  const _id = oid(contratoId);
  const col = await contratos();
  const antes = _id
    ? await col.findOneAndUpdate(
        { _id, cliente_id: id, estado: { $ne: "borrador" } },
        [
          {
            $set: {
              firmado_url: { $literal: firmado_url },
              estado: { $cond: [{ $eq: ["$estado", "enviado"] }, "firmado", "$estado"] },
              actualizado_en: new Date(),
            },
          },
        ],
      )
    : null;
  if (!antes) return fallo("Primero enviáselo al cliente.");
  if (antes.estado === "enviado") await registrar(id, u, "firmo", `el contrato ${antes.titulo}`);
  refresh();
  return listo(antes.estado === "enviado" ? "Firmado. El texto quedó bloqueado." : "Enlace actualizado.");
}

export async function terminarContrato(clienteId: string, contratoId: string): Promise<void> {
  const { u, id } = await contexto(clienteId);
  const _id = oid(contratoId);
  const c = _id
    ? await (await contratos()).findOneAndUpdate(
        { _id, cliente_id: id, estado: "firmado" },
        { $set: { estado: "terminado", actualizado_en: new Date() } },
      )
    : null;
  if (c) await registrar(id, u, "termino", `el contrato ${c.titulo}`);
  refresh();
}

/** Solo lo que no se ha firmado. */
export async function borrarContrato(clienteId: string, contratoId: string): Promise<void> {
  const { u, id } = await contexto(clienteId);
  const _id = oid(contratoId);
  const c = _id
    ? await (await contratos()).findOneAndDelete({
        _id,
        cliente_id: id,
        estado: { $in: ["borrador", "enviado"] },
      })
    : null;
  if (c) await registrar(id, u, "elimino", `el contrato ${c.titulo}`, false);
  redirect(`${rutaCliente(id)}/contratos/`);
}
