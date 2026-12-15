"use server";

import { ObjectId } from "mongodb";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermiso, rutaPanel } from "@/lib/auth";
import { movimientos, servicios } from "@/lib/db";
import { leerMonto } from "@/lib/dinero";
import { diaDelMes, esDia, sumarMeses } from "@/lib/fecha";
import { fallo, listo, texto, type Resultado } from "@/lib/form";
import { crearMovimiento, envioValido, leerMovimiento } from "@/lib/movimientos";

const contabilidad = (mes?: string) =>
  `${rutaPanel()}/contabilidad/${mes ? `?mes=${mes}` : ""}`;

export async function guardarMovimiento(
  id: string,
  _prev: Resultado,
  form: FormData,
): Promise<Resultado> {
  await requirePermiso("finanzas:editar");
  const datos = await leerMovimiento(form);
  if (typeof datos === "string") return fallo(datos);

  if (id === "nuevo") {
    const envio = envioValido(form);
    if (!envio) return fallo("Recargá la página y probá de nuevo.");
    await crearMovimiento(datos, envio);
  } else {
    if (!ObjectId.isValid(id)) return fallo("Este movimiento ya no existe.");
    const r = await (await movimientos()).updateOne(
      { _id: new ObjectId(id) },
      {
        $set: { ...datos, actualizado_en: new Date() },
        ...(datos.cliente_id ? {} : { $unset: { cliente_id: "", cliente_nombre: "" } }),
      },
    );
    if (r.matchedCount === 0) return fallo("Este movimiento ya no existe.");
  }
  redirect(contabilidad(datos.fecha.slice(0, 7)));
}

export async function borrarMovimiento(id: string): Promise<void> {
  await requirePermiso("finanzas:editar");
  const m = ObjectId.isValid(id)
    ? await (await movimientos()).findOneAndDelete({ _id: new ObjectId(id) })
    : null;
  redirect(contabilidad(m?.fecha.slice(0, 7)));
}

/** Cobro desde la ficha del cliente: se queda en la misma pantalla. */
export async function registrarCobro(
  clienteId: string,
  _prev: Resultado,
  form: FormData,
): Promise<Resultado> {
  await requirePermiso("finanzas:editar");
  form.set("cliente_id", clienteId);
  const datos = await leerMovimiento(form);
  if (typeof datos === "string") return fallo(datos);
  if (datos.tipo !== "ingreso") return fallo("Elegí una categoría.");
  const envio = envioValido(form);
  if (!envio) return fallo("Recargá la página y probá de nuevo.");
  await crearMovimiento(datos, envio);
  refresh();
  return listo("Cobro registrado.");
}

export async function guardarServicio(
  id: string,
  _prev: Resultado,
  form: FormData,
): Promise<Resultado> {
  await requirePermiso("finanzas:editar");
  const nombre = texto(form, "nombre", 100);
  if (!nombre) return fallo("Escribí el nombre.");
  const monto = leerMonto(texto(form, "monto"));
  if (!monto) return fallo("Revisá el monto. Ej.: 20,00");
  const proximo_pago = texto(form, "proximo_pago");
  if (!esDia(proximo_pago)) return fallo("Revisá la fecha del próximo pago.");

  const col = await servicios();
  const actual = ObjectId.isValid(id) ? await col.findOne({ _id: new ObjectId(id) }) : null;
  if (id !== "nuevo" && !actual) return fallo("Este servicio ya no existe.");
  const ahora = new Date();
  const cambios = {
    nombre,
    monto,
    moneda: texto(form, "moneda") === "USD" ? ("USD" as const) : ("CRC" as const),
    frecuencia: texto(form, "frecuencia") === "anual" ? ("anual" as const) : ("mensual" as const),
    proximo_pago,
    dia_pago:
      actual?.proximo_pago === proximo_pago ? actual.dia_pago : diaDelMes(proximo_pago),
    activo: texto(form, "activo") !== "no",
    actualizado_en: ahora,
  };
  if (actual) await col.updateOne({ _id: actual._id }, { $set: cambios });
  else await col.insertOne({ ...cambios, creado_en: ahora });
  redirect(`${rutaPanel()}/contabilidad/servicios/`);
}

/** Registra el gasto y corre la fecha al siguiente mes o año. */
export async function pagarServicio(
  id: string,
  _prev: Resultado,
  form: FormData,
): Promise<Resultado> {
  await requirePermiso("finanzas:editar");
  const col = await servicios();
  const s = ObjectId.isValid(id) ? await col.findOne({ _id: new ObjectId(id) }) : null;
  if (!s) return fallo("Este servicio ya no existe.");
  form.set("categoria", "servicios");
  form.set("descripcion", s.nombre);
  const datos = await leerMovimiento(form);
  if (typeof datos === "string") return fallo(datos);
  const envio = envioValido(form);
  if (!envio) return fallo("Recargá la página y probá de nuevo.");
  if (await crearMovimiento({ ...datos, servicio_id: s._id }, envio)) {
    const meses = s.frecuencia === "anual" ? 12 : 1;
    await col.updateOne(
      { _id: s._id },
      {
        $set: {
          proximo_pago: sumarMeses(s.proximo_pago, meses, s.dia_pago),
          actualizado_en: new Date(),
        },
      },
    );
  }
  redirect(contabilidad(datos.fecha.slice(0, 7)));
}

export async function borrarServicio(id: string): Promise<void> {
  await requirePermiso("finanzas:editar");
  if (ObjectId.isValid(id)) await (await servicios()).deleteOne({ _id: new ObjectId(id) });
  redirect(`${rutaPanel()}/contabilidad/servicios/`);
}
