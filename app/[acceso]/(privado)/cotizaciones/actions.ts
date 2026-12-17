"use server";

import { ObjectId } from "mongodb";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermiso, rutaPanel } from "@/lib/auth";
import { clienteNuevo, datosDeLead } from "@/lib/clientes";
import { calcularCotizacion, colones } from "@/lib/cotizaciones/cotizacion-calculo";
import { DatoInvalido, leerAjustes, leerDatosCliente, leerEntrada } from "@/lib/cotizaciones/leer";
import {
  buscarCotizacion,
  guardarAjustesNuevos,
  leerAjustesGuardados,
  siguienteNumero,
  type Guardada,
} from "@/lib/cotizaciones/servidor";
import { clientes, cotizaciones, leads, type Cotizacion } from "@/lib/db";
import { diaDelMes, esDia, finDelDia, hoy, sumarMeses } from "@/lib/fecha";
import { fallo, listo, texto, type Resultado } from "@/lib/form";
import { oid } from "@/lib/portal";
import { esDuplicado } from "@/lib/validar";

const ruta = (id: ObjectId | string = "") => `${rutaPanel()}/cotizaciones/${id ? `${id}/` : ""}`;
const YA_NO = fallo("Esta cotización cambió o ya no existe. Recargá la página.");

const sinResponder = { motivo_rechazo: "", enviada_en: null, vence_en: null, respondida_en: null };

/** Lo que se escribió, revisado, y los montos calculados acá: los del navegador no se usan. */
async function preparar(datos: unknown, entrada: unknown, leadId: unknown) {
  try {
    const cliente = leerDatosCliente(datos);
    const limpia = leerEntrada(entrada);
    const { config, textos } = await leerAjustesGuardados();
    let resultado;
    try {
      resultado = calcularCotizacion(limpia, config);
    } catch (e) {
      throw new DatoInvalido(e instanceof Error ? e.message : "No se pudo calcular.");
    }
    const _id = typeof leadId === "string" ? oid(leadId) : null;
    const lead = _id && (await (await leads()).findOne({ _id }, { projection: { _id: 1 } }));
    return { campos: { ...cliente, entrada: limpia, config, textos, resultado }, lead_id: lead?._id };
  } catch (e) {
    if (e instanceof DatoInvalido) return { error: e.message };
    throw e;
  }
}

/** `id` vacío crea una nueva. */
export async function guardarCotizacion(
  id: string,
  datos: unknown,
  entrada: unknown,
  leadId: unknown,
): Promise<Resultado> {
  const u = await requirePermiso("cotizaciones:editar");
  const p = await preparar(datos, entrada, leadId);
  if ("error" in p) return fallo(p.error!);
  const ahora = new Date();
  const col = await cotizaciones();

  if (!id) {
    const { insertedId } = await col.insertOne({
      numero: await siguienteNumero(),
      version: 1,
      estado: "borrador",
      ...(p.lead_id && { lead_id: p.lead_id }),
      ...p.campos,
      ...sinResponder,
      creado_en: ahora,
      actualizado_en: ahora,
      creado_por: { id: u._id, nombre: u.nombre },
    });
    redirect(ruta(insertedId));
  }
  const _id = oid(id);
  if (!_id) return YA_NO;
  const r = await col.updateOne(
    { _id, estado: "borrador" },
    {
      $set: { ...p.campos, ...(p.lead_id && { lead_id: p.lead_id }), actualizado_en: ahora },
      ...(!p.lead_id && { $unset: { lead_id: "" } }),
    },
  );
  if (r.matchedCount === 0) return fallo("Solo se puede editar un borrador.");
  redirect(ruta(_id));
}

/** Congela precios y textos, y empieza a correr la vigencia. */
export async function marcarEnviada(id: string): Promise<Resultado> {
  await requirePermiso("cotizaciones:editar");
  const c = await buscarCotizacion(id); // un borrador ya viene con los Ajustes de hoy
  if (c?.estado !== "borrador") return YA_NO;
  if (!c.resultado.se_puede_enviar) {
    return fallo(c.resultado.alertas.find((a) => a.nivel === "bloquea")?.texto ?? "Tiene puntos por resolver.");
  }
  const ahora = new Date();
  const r = await (await cotizaciones()).updateOne(
    // Con la fecha en el filtro: si la editaron en otra pestaña, no se envía sin haberla visto.
    { _id: c._id, estado: "borrador", actualizado_en: c.actualizado_en },
    {
      $set: {
        estado: "enviada",
        config: c.config,
        textos: c.textos,
        resultado: c.resultado,
        enviada_en: ahora,
        vence_en: finDelDia(c.config.vigencia_dias, ahora),
        actualizado_en: ahora,
      },
    },
  );
  if (r.matchedCount === 0) return YA_NO;
  refresh();
  return listo("Quedó como enviada.");
}

export async function marcarAceptada(id: string): Promise<Resultado> {
  await requirePermiso("cotizaciones:editar");
  const c = await buscarCotizacion(id);
  if (c?.estado !== "enviada") return YA_NO;
  if (!c.resultado.se_puede_enviar) return fallo("Tiene puntos por resolver.");
  const col = await cotizaciones();
  const otra = await col.findOne({
    _id: { $ne: c._id },
    numero: c.numero,
    $or: [{ estado: "aceptada" }, { version: { $gt: c.version }, estado: { $ne: "borrador" } }],
  });
  if (otra) return fallo(`La que vale es la versión ${otra.version}.`);
  const ahora = new Date();
  const r = await col.updateOne(
    { _id: c._id, estado: "enviada" },
    { $set: { estado: "aceptada", respondida_en: ahora, actualizado_en: ahora } },
  );
  if (r.matchedCount === 0) return YA_NO;
  refresh();
  return listo("Quedó como aceptada.");
}

export async function marcarRechazada(
  id: string,
  _prev: Resultado,
  form: FormData,
): Promise<Resultado> {
  await requirePermiso("cotizaciones:editar");
  const motivo_rechazo = texto(form, "motivo", 1000);
  if (!motivo_rechazo) return fallo("Escribí el motivo.");
  const _id = oid(id);
  const ahora = new Date();
  const r = _id
    ? await (await cotizaciones()).updateOne(
        { _id, estado: "enviada" },
        { $set: { estado: "rechazada", motivo_rechazo, respondida_en: ahora, actualizado_en: ahora } },
      )
    : null;
  if (!r?.matchedCount) return YA_NO;
  refresh();
  return listo("Quedó como rechazada.");
}

/** Lo escrito, sin lo que pasó después, y calculado con los Ajustes de hoy. */
async function copiar(c: Guardada, cambios: Pick<Cotizacion, "numero" | "version" | "lead_id" | "cliente_id">) {
  const u = await requirePermiso("cotizaciones:editar");
  const { config, textos } = await leerAjustesGuardados();
  const ahora = new Date();
  const { negocio, contacto, whatsapp, servicio, situacion, entrada, resultado, notas_internas } = c;
  return {
    ...{ negocio, contacto, whatsapp, servicio, situacion, entrada, resultado, notas_internas },
    ...{ config, textos, ...sinResponder, ...cambios },
    estado: "borrador" as const,
    creado_en: ahora,
    actualizado_en: ahora,
    creado_por: { id: u._id, nombre: u.nombre },
  };
}

/** Otra cotización, con número propio y sin el lead ni el cliente de la original. */
export async function duplicar(id: string): Promise<void> {
  await requirePermiso("cotizaciones:editar");
  const c = await buscarCotizacion(id);
  if (!c) redirect(ruta());
  const copia = await copiar(c, { numero: await siguienteNumero(), version: 1 });
  const { insertedId } = await (await cotizaciones()).insertOne(copia);
  redirect(`${ruta(insertedId)}editar/`);
}

/** Para cambiar algo ya enviado: mismo número, versión siguiente. */
export async function crearVersion(id: string): Promise<void> {
  await requirePermiso("cotizaciones:editar");
  const c = await buscarCotizacion(id);
  if (!c) redirect(ruta());
  if (c.estado !== "enviada" && c.estado !== "rechazada") redirect(ruta(c._id));
  const col = await cotizaciones();
  const ultima = await col.findOne({ numero: c.numero }, { sort: { version: -1 } });
  // Si ya hay una posterior, se sigue con esa.
  if (ultima && ultima.version > c.version) redirect(ruta(ultima._id));
  const copia = await copiar(c, {
    numero: c.numero,
    version: c.version + 1,
    ...(c.lead_id && { lead_id: c.lead_id }),
  });
  let nuevo: ObjectId | undefined;
  try {
    nuevo = (await col.insertOne(copia)).insertedId;
  } catch (e) {
    if (!esDuplicado(e)) throw e; // doble clic: la otra petición ya la creó
    nuevo = (await col.findOne({ numero: c.numero, version: c.version + 1 }))?._id;
  }
  redirect(nuevo ? `${ruta(nuevo)}editar/` : ruta());
}

/**
 * Crea el cliente, o actualiza el que ya salió del mismo lead. Los pagos quedan como nota: en
 * Finanzas solo entra el dinero que ya se recibió.
 */
export async function crearClienteDeCotizacion(
  id: string,
  _prev: Resultado,
  form: FormData,
): Promise<Resultado> {
  const u = await requirePermiso("cotizaciones:editar");
  await requirePermiso("clientes:editar");
  const proximo_pago = texto(form, "proximo_pago");
  if (!esDia(proximo_pago)) return fallo("Revisá la fecha del primer cobro mensual.");
  const c = await buscarCotizacion(id);
  if (c?.estado !== "aceptada") return YA_NO;
  const alCliente = (cliente: ObjectId | undefined) => redirect(`${rutaPanel()}/clientes/${cliente}/`);
  if (c.cliente_id) alCliente(c.cliente_id);

  const lead = c.lead_id ? await (await leads()).findOne({ _id: c.lead_id }) : null;
  const colClientes = await clientes();
  const actual = lead ? await colClientes.findOne({ lead_id: lead._id }) : null;
  const clienteId = actual?._id ?? new ObjectId();

  // Primero se aparta la cotización: de dos toques seguidos, solo uno crea el cliente.
  const col = await cotizaciones();
  const apartada = await col.updateOne(
    { _id: c._id, estado: "aceptada", cliente_id: { $exists: false } },
    { $set: { cliente_id: clienteId } },
  );
  if (apartada.matchedCount === 0) alCliente((await col.findOne({ _id: c._id }))?.cliente_id);

  const r = c.resultado;
  const ahora = new Date();
  const inicio = hoy();
  const servicio = {
    estado: "activo",
    mensualidad: r.mes_normal,
    moneda: "CRC" as const,
    fecha_inicio: inicio,
    proximo_pago,
    dia_pago: diaDelMes(proximo_pago),
    fin_contrato: sumarMeses(inicio, r.meses),
    actualizado_en: ahora,
  };
  const nota = {
    texto: [
      `Cotización ${c.numero}${c.version > 1 ? ` v${c.version}` : ""} aceptada.`,
      ...r.pagos.map((p) => `${p.concepto}: ${colones(p.monto)}. ${p.cuando}.`),
      `Desde el mes ${r.meses + 1}: ${colones(r.mes_despues)} al mes.`,
    ].join("\n"),
    autor: { id: u._id, nombre: u.nombre },
    creado_en: ahora,
  };
  try {
    if (actual) {
      await colClientes.updateOne({ _id: clienteId }, { $set: servicio, $push: { notas: nota } });
    } else {
      const datos = {
        ...(lead && datosDeLead(lead)),
        nombre: c.contacto,
        negocio: c.negocio,
        whatsapp: c.whatsapp,
        servicios: c.servicio,
      };
      await colClientes.insertOne({
        ...clienteNuevo(datos),
        ...servicio,
        _id: clienteId,
        ...(lead && { lead_id: lead._id }),
        notas: [nota],
      });
    }
  } catch (e) {
    await col.updateOne({ _id: c._id, cliente_id: clienteId }, { $unset: { cliente_id: "" } });
    if (esDuplicado(e)) return fallo("Ese lead ya se convirtió en cliente. Probá de nuevo.");
    throw e;
  }
  if (lead) {
    await (await leads()).updateOne({ _id: lead._id }, { $set: { estado: "ganado", actualizado_en: ahora } });
  }
  return alCliente(clienteId);
}

export async function guardarAjustes(ajustes: unknown): Promise<Resultado> {
  await requirePermiso("cotizaciones:editar");
  try {
    const limpios = leerAjustes(ajustes);
    // Que las opciones iniciales se puedan calcular: avisa ahora y no al cotizar.
    for (const x of limpios.extras) {
      if ((x.cuotas ?? 1) > limpios.config.meses_minimos + 1) {
        return fallo(`"${x.nombre}" tiene más cuotas que pagos (${limpios.config.meses_minimos + 1}).`);
      }
    }
    await guardarAjustesNuevos(limpios);
  } catch (e) {
    if (e instanceof DatoInvalido) return fallo(e.message);
    throw e;
  }
  refresh();
  return listo("Guardado. Las cotizaciones ya enviadas no cambian.");
}
