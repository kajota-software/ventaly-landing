"use server";

import { ObjectId } from "mongodb";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { DATOS_BASICOS, DATOS_NEGOCIO, DATOS_PERFIL } from "@/content/portal";
import type { CampoCliente } from "@/content/cliente";
import { cuentaDe, usarEnlace } from "@/lib/acceso";
import {
  RUTA_PORTAL,
  autenticar,
  cerrarSesion,
  cerrarTodasLasSesiones,
  crearSesion,
  requireCliente,
} from "@/lib/auth";
import { MAX_CLAVE, MIN_CLAVE, claveCorrecta, hashClave } from "@/lib/clave";
import { enviar, enviarInvitacion, enviarOlvideClave } from "@/lib/correo";
import { clientes, enlaces, piezas, solicitudes, usuarios, type Cliente } from "@/lib/db";
import { fallo, listo, texto, type Resultado } from "@/lib/form";
import { registrar } from "@/lib/historial";
import { claveIp, dentroDelLimite, limpiarLimite } from "@/lib/limite";
import { oid } from "@/lib/portal";
import { esCorreo, esDuplicado, leerDatos } from "@/lib/validar";

const INICIO = `${RUTA_PORTAL}/`;
const ESPERA = "Demasiados intentos. Probá de nuevo en 15 minutos.";
const REINTENTO = "Algo falló de nuestro lado. Probá de nuevo en un momento.";

function crudo(form: FormData, name: string): string {
  const v = form.get(name);
  return typeof v === "string" ? v : "";
}

/* ---------- Entrar ---------- */

export type Ingreso = {
  paso: "correo" | "clave" | "enlace" | "olvide" | "solicitud" | "pendiente" | "bloqueado";
  correo: string;
  error?: string;
};

/**
 * Todo el ingreso pasa por acá. El paso lo decide siempre lo que hay en la base para ese
 * correo, no lo que diga el navegador. Nunca devuelve datos del cliente.
 */
export async function ingresar(_prev: Ingreso, form: FormData): Promise<Ingreso> {
  const correo = texto(form, "correo", 250).toLowerCase();
  const intento = texto(form, "intento");
  if (!esCorreo(correo)) return { paso: "correo", correo, error: "Revisá el correo." };
  // Campo trampa de la solicitud: las personas no lo ven.
  if (texto(form, "campo_extra")) return { paso: "pendiente", correo };

  let destino = "";
  try {
    if (!(await dentroDelLimite(await claveIp("portal"), 40, 15))) {
      return { paso: "correo", correo, error: ESPERA };
    }
    const cliente = await (await clientes()).findOne({ "datos.correo": correo });
    if (cliente?._id) {
      if (cliente.acceso?.desactivado) return { paso: "bloqueado", correo };
      const cuenta = await cuentaDe(cliente._id);
      if (!cuenta) return mandarEnlace(cliente, "enlace");
      if (intento === "olvide") return mandarEnlace(cliente, "olvide");
      if (intento !== "clave") return { paso: "clave", correo };

      const clave = crudo(form, "clave");
      const limites = [await claveIp("portal-clave"), `portal-cuenta:${cuenta._id}`];
      for (const l of limites) {
        if (!(await dentroDelLimite(l, 8, 15))) return { paso: "clave", correo, error: ESPERA };
      }
      const u = clave.length <= MAX_CLAVE ? await autenticar(correo, clave, "portal:entrar") : null;
      if (!u) return { paso: "clave", correo, error: "La contraseña no es correcta." };
      await Promise.all(limites.map(limpiarLimite));
      await crearSesion(u._id, "portal");
      destino = INICIO;
    } else {
      const previa = await (await solicitudes()).findOne({ correo });
      if (previa) return { paso: previa.estado === "rechazada" ? "bloqueado" : "pendiente", correo };
      if (intento !== "solicitud") return { paso: "solicitud", correo };
      return solicitar(correo, form);
    }
  } catch (e) {
    console.error("[Ventaly] Error al ingresar al portal:", e);
    return { paso: "correo", correo, error: REINTENTO };
  }
  redirect(destino);
}

async function mandarEnlace(cliente: Cliente, paso: "enlace" | "olvide"): Promise<Ingreso> {
  const { correo } = cliente.datos;
  // Como mucho 3 por hora: que nadie use esto para llenarle el correo a otra persona.
  if (!(await dentroDelLimite(`enlace:${cliente._id}`, 3, 60))) {
    return { paso, correo, error: "Ya te mandamos varios correos. Revisá también el spam." };
  }
  const r = await (paso === "olvide" ? enviarOlvideClave(cliente) : enviarInvitacion(cliente));
  return r.ok
    ? { paso, correo }
    : { paso: "correo", correo, error: "No pudimos mandarte el correo. Escribinos por WhatsApp." };
}

const SOLICITUD: CampoCliente[] = [
  { name: "nombre", label: "Tu nombre", requerido: true },
  { name: "whatsapp", label: "WhatsApp", requerido: true },
  { name: "negocio", label: "Nombre del negocio", requerido: true },
  { name: "servicios", label: "Qué vendés", requerido: true },
];

async function solicitar(correo: string, form: FormData): Promise<Ingreso> {
  const { datos, error } = leerDatos(form, SOLICITUD, true);
  if (error) return { paso: "solicitud", correo, error };
  if (!(await dentroDelLimite(await claveIp("solicitud"), 5, 60))) {
    return { paso: "solicitud", correo, error: "Recibimos muchas solicitudes. Probá más tarde." };
  }
  try {
    await (await solicitudes()).insertOne({ correo, datos, estado: "pendiente", creado_en: new Date() });
  } catch (e) {
    if (!esDuplicado(e)) throw e; // dos envíos a la vez: con uno basta
    return { paso: "pendiente", correo };
  }
  after(() =>
    enviar({
      tipo: "aviso",
      cliente_id: null,
      asunto: `Solicitud de acceso: ${datos.nombre}`,
      lineas: [
        `${datos.nombre}, de ${datos.negocio}, pidió entrar al portal de clientes.`,
        `Correo: ${correo}\nWhatsApp: ${datos.whatsapp}\nQué vende: ${datos.servicios}`,
        "Podés aprobarla, vincularla o rechazarla en tu panel: Clientes, Solicitudes.",
      ],
    }),
  );
  return { paso: "pendiente", correo };
}

export async function salir(): Promise<void> {
  await cerrarSesion("portal");
  redirect(`${RUTA_PORTAL}/ingresar/`);
}

/* ---------- Contraseña ---------- */

function errorClave(nueva: string, repetir: string): string {
  if (nueva.length < MIN_CLAVE) return `Usá al menos ${MIN_CLAVE} caracteres.`;
  if (nueva.length > MAX_CLAVE) return "Es demasiado larga.";
  return nueva === repetir ? "" : "Las contraseñas no coinciden.";
}

/** Llega del enlace del correo. Es la única forma de crear una contraseña. */
export async function crearClave(token: string, _prev: Resultado, form: FormData): Promise<Resultado> {
  const nueva = crudo(form, "nueva");
  const error = errorClave(nueva, crudo(form, "repetir"));
  if (error) return fallo(error);
  if (!(await dentroDelLimite(await claveIp("crear-clave"), 20, 15))) return fallo(ESPERA);

  const clave_hash = await hashClave(nueva);
  const cliente = await usarEnlace(String(token));
  if (!cliente) return fallo("Este enlace venció o ya se usó. Pedí uno nuevo desde la entrada.");

  const ahora = new Date();
  const previa = await cuentaDe(cliente._id);
  let usuarioId: ObjectId;
  if (previa) {
    usuarioId = previa._id;
    await (await usuarios()).updateOne(
      { _id: previa._id },
      { $set: { clave_hash, actualizado_en: ahora } },
    );
    await cerrarTodasLasSesiones(previa._id);
  } else {
    const nuevo = {
      _id: new ObjectId(),
      usuario: cliente.datos.correo,
      nombre: cliente.datos.nombre,
      clave_hash,
      rol: "cliente" as const,
      activo: true,
      cliente_id: cliente._id,
      creado_en: ahora,
      actualizado_en: ahora,
    };
    try {
      usuarioId = (await (await usuarios()).insertOne(nuevo)).insertedId;
    } catch (e) {
      if (esDuplicado(e)) return fallo("Ya hay una cuenta con este correo. Entrá con tu contraseña.");
      throw e;
    }
    await registrar(cliente._id, { _id: usuarioId, nombre: nuevo.nombre, rol: "cliente" }, "clave");
  }
  await (await enlaces()).deleteMany({ cliente_id: cliente._id });
  await crearSesion(usuarioId, "portal");
  redirect(previa ? INICIO : `${RUTA_PORTAL}/bienvenida/`);
}

export async function cambiarClaveCliente(_prev: Resultado, form: FormData): Promise<Resultado> {
  const { usuario } = await requireCliente();
  const nueva = crudo(form, "nueva");
  const error = errorClave(nueva, crudo(form, "repetir"));
  if (error) return fallo(error);
  const limite = `clave:${usuario._id}`;
  if (!(await dentroDelLimite(limite, 5, 15))) return fallo(ESPERA);
  const actual = crudo(form, "actual");
  if (actual.length > MAX_CLAVE || !(await claveCorrecta(actual, usuario.clave_hash))) {
    return fallo("La contraseña actual no es correcta.");
  }
  await (await usuarios()).updateOne(
    { _id: usuario._id },
    { $set: { clave_hash: await hashClave(nueva), actualizado_en: new Date() } },
  );
  await limpiarLimite(limite);
  await cerrarTodasLasSesiones(usuario._id);
  await crearSesion(usuario._id, "portal");
  return listo("Listo, cambiaste la contraseña. Cerramos las demás sesiones.");
}

/* ---------- Datos ---------- */

const GRUPOS = {
  basicos: { campos: DATOS_BASICOS, objeto: "los datos de tu negocio" },
  negocio: { campos: DATOS_NEGOCIO, objeto: "los datos de tu negocio" },
  perfil: { campos: DATOS_PERFIL, objeto: "tu perfil" },
};

/** Solo toca los campos de ese grupo: el correo, las notas y lo demás de la ficha, nunca. */
export async function guardarMisDatos(
  grupo: keyof typeof GRUPOS,
  _prev: Resultado,
  form: FormData,
): Promise<Resultado> {
  const { usuario, cliente } = await requireCliente({ incompleto: true });
  if (!Object.hasOwn(GRUPOS, grupo)) return fallo(REINTENTO);
  const { campos, objeto } = GRUPOS[grupo];
  const { datos, error } = leerDatos(form, campos, true);
  if (error) return fallo(error);

  await (await clientes()).updateOne(
    { _id: cliente._id },
    {
      $set: {
        ...Object.fromEntries(Object.entries(datos).map(([k, v]) => [`datos.${k}`, v])),
        actualizado_en: new Date(),
      },
    },
  );
  if (datos.nombre) {
    await (await usuarios()).updateOne({ _id: usuario._id }, { $set: { nombre: datos.nombre } });
  }
  if (campos.some((c) => (cliente.datos[c.name] ?? "") !== datos[c.name])) {
    await registrar(
      cliente._id,
      { ...usuario, nombre: datos.nombre ?? cliente.datos.nombre },
      "edito",
      objeto,
    );
  }
  if (grupo === "basicos") redirect(INICIO);
  refresh();
  return listo("Guardado.");
}

/* ---------- Aprobar, pedir cambios y comentar ---------- */

export async function responder(piezaId: string, _prev: Resultado, form: FormData): Promise<Resultado> {
  const { usuario, cliente } = await requireCliente();
  const que = texto(form, "que");
  const comentario = texto(form, "comentario", 2000);
  const version = Number(form.get("version"));
  const _id = oid(String(piezaId));
  if (!_id || !["aprobar", "cambios", "comentar"].includes(que)) return fallo(REINTENTO);
  if (que !== "aprobar" && !comentario) {
    return fallo(que === "cambios" ? "Contanos qué querés cambiar." : "Escribí tu comentario.");
  }
  if (!(await dentroDelLimite(`responder:${usuario._id}`, 60, 60))) return fallo(ESPERA);

  const col = await piezas();
  // El cliente va siempre en el filtro: con el número de otra persona no encuentra nada.
  const suya = { _id, cliente_id: cliente._id };
  const p = await col.findOne({ ...suya, estado: { $in: ["compartida", "aprobar"] } });
  if (!p) return fallo("Esto ya no está disponible.");
  // Aprobar y pedir cambios valen para el texto que tenía en pantalla, no para uno más nuevo.
  const CAMBIO = "Este texto cambió mientras lo leías. Revisalo de nuevo.";
  if (que !== "comentar" && version !== p.version) {
    refresh();
    return fallo(CAMBIO);
  }
  if (que !== "comentar" && (p.estado !== "aprobar" || p.aprobada_version === p.version)) {
    return fallo("Esto ya no necesita tu aprobación.");
  }

  const ahora = new Date();
  const autor = { id: usuario._id, nombre: cliente.datos.nombre, rol: usuario.rol };
  const nota = { texto: comentario, cambios: que === "cambios", autor, creado_en: ahora };
  const copia = {
    titulo: p.titulo,
    descripcion: p.descripcion,
    html: p.html,
    video_url: p.video_url,
    version: p.version,
    por: autor.nombre,
    fecha: ahora,
  };
  const filtro =
    que === "comentar"
      ? suya
      : { ...suya, estado: "aprobar" as const, version, aprobada_version: p.aprobada_version };
  const r = await col.updateOne(filtro, {
    ...(que === "aprobar" && { $set: { aprobada_version: version, cambios_version: null } }),
    ...(que === "cambios" && { $set: { cambios_version: version } }),
    $push: {
      ...(comentario && { comentarios: nota }),
      ...(que === "aprobar" && { aprobaciones: copia }),
    },
  });
  if (r.matchedCount === 0) {
    refresh();
    return fallo(CAMBIO);
  }

  const accion = { aprobar: "aprobo", cambios: "cambios", comentar: "comento" } as const;
  const hizo = { aprobar: "aprobó", cambios: "pidió cambios en", comentar: "comentó en" };
  const q = que as keyof typeof accion;
  await registrar(cliente._id, { ...usuario, nombre: autor.nombre }, accion[q], p.titulo);
  after(() =>
    enviar({
      tipo: "aviso",
      cliente_id: cliente._id,
      asunto: `${autor.nombre} ${hizo[q]} ${p.titulo}`,
      lineas: [
        `${autor.nombre}, de ${cliente.datos.negocio}, ${hizo[q]} “${p.titulo}”.`,
        ...(comentario ? [`“${comentario}”`] : []),
      ],
    }),
  );
  refresh();
  return listo(
    { aprobar: "Aprobado. ¡Gracias!", cambios: "Listo, ya nos llegó tu pedido.", comentar: "Comentario enviado." }[q],
  );
}
