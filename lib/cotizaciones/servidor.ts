import "server-only";
import path from "node:path";
import type { ObjectId } from "mongodb";
import { config as sitio } from "@/site.config";
import {
  ajustesCotizacion,
  contadores,
  cotizaciones,
  type AjustesCotizacion,
  type Cotizacion,
} from "../db";
import { fechaLarga, finDelDia, hoy } from "../fecha";
import { oid } from "../portal";
import { calcularCotizacion, CONFIG_INICIAL, EXTRAS_INICIALES, TAREAS_INICIALES } from "./cotizacion-calculo";
import { armarDatosPdf, generarPdf, TEXTOS_INICIALES, type DatosPdf } from "./cotizacion-pdf";

export type Guardada = Cotizacion & { _id: ObjectId };

const AJUSTES = "ajustes";

/** La primera vez los crea con los valores iniciales. */
export async function leerAjustesGuardados(): Promise<AjustesCotizacion> {
  const col = await ajustesCotizacion();
  const actual = await col.findOne({ _id: AJUSTES });
  if (actual) return actual;
  const n = sitio.WHATSAPP_NUMBER;
  const whatsapp = /^506\d{8}$/.test(n) ? `+506 ${n.slice(3, 7)} ${n.slice(7)}` : n && `+${n}`;
  const creado = await col.findOneAndUpdate(
    { _id: AJUSTES },
    {
      $setOnInsert: {
        config: CONFIG_INICIAL,
        tareas: TAREAS_INICIALES,
        extras: EXTRAS_INICIALES,
        textos: {
          ...TEXTOS_INICIALES,
          forma_pago: "",
          firma: { nombre: "Ventaly", cargo: "", whatsapp, web: new URL(sitio.SITE_URL).host },
        },
        actualizado_en: new Date(),
      },
    },
    { upsert: true, returnDocument: "after" },
  );
  return creado!;
}

export async function guardarAjustesNuevos(a: Omit<AjustesCotizacion, "_id" | "actualizado_en">) {
  await (await ajustesCotizacion()).updateOne(
    { _id: AJUSTES },
    { $set: { ...a, actualizado_en: new Date() } },
    { upsert: true },
  );
}

/** COT-2026-001. Contador por año: dos a la vez nunca reciben el mismo número. */
export async function siguienteNumero(): Promise<string> {
  const anio = hoy().slice(0, 4);
  const c = await (await contadores()).findOneAndUpdate(
    { _id: `cotizaciones-${anio}` },
    { $inc: { n: 1 } },
    { upsert: true, returnDocument: "after" },
  );
  return `COT-${anio}-${String(c!.n).padStart(3, "0")}`;
}

/**
 * Un borrador siempre usa los Ajustes de hoy; desde que se envía, vale la copia guardada.
 * Así lo que se ve en pantalla es lo mismo que se va a enviar.
 */
export function alDia<T extends Cotizacion>(c: T, ajustes: AjustesCotizacion): T {
  if (c.estado !== "borrador") return c;
  const base = { ...c, config: ajustes.config, textos: ajustes.textos };
  try {
    return { ...base, resultado: calcularCotizacion(c.entrada, ajustes.config) };
  } catch (e) {
    // Por ejemplo, si ahora el mínimo de meses no alcanza para las cuotas de un extra.
    const texto = e instanceof Error ? e.message : "No se pudo calcular.";
    const alerta = { nivel: "bloquea" as const, codigo: "calculo", texto };
    return { ...base, resultado: { ...c.resultado, alertas: [alerta], se_puede_enviar: false } };
  }
}

export async function buscarCotizacion(id: string): Promise<Guardada | null> {
  const _id = oid(id);
  const c = _id && (await (await cotizaciones()).findOne({ _id }));
  return c ? alDia(c, await leerAjustesGuardados()) : null;
}

export const estaVencida = (c: Pick<Cotizacion, "estado" | "vence_en">) =>
  c.estado === "enviada" && c.vence_en !== null && c.vence_en < new Date();

export async function cuposUsados(): Promise<number> {
  return (await cotizaciones()).countDocuments({ estado: "aceptada", "entrada.modo": "fundador" });
}

/** Las fechas de un borrador son las que tendría si se enviara hoy. */
export const fechasDe = (c: Cotizacion) => ({
  fecha: fechaLarga(c.enviada_en ?? new Date()),
  vence: fechaLarga(c.vence_en ?? finDelDia(c.config.vigencia_dias)),
});

export function pdfDe(c: Cotizacion): Promise<Buffer> {
  const base: Parameters<typeof armarDatosPdf>[0]["base"] = {
    numero: c.numero,
    version: c.version,
    ...fechasDe(c),
    negocio: c.negocio,
    contacto: c.contacto,
    servicio: c.servicio,
    situacion: c.situacion,
    forma_pago: c.textos.forma_pago,
    firma: c.textos.firma,
  };
  const datos: DatosPdf = armarDatosPdf({
    base,
    tareas: c.entrada.tareas,
    extras: c.entrada.extras,
    publicidad_mensual: c.entrada.publicidad_mensual,
    resultado: c.resultado,
    config: c.config,
    textos: c.textos,
  });
  return generarPdf(datos, path.join(process.cwd(), "lib/cotizaciones/fuentes"));
}

export function archivoDe(c: Pick<Cotizacion, "numero" | "version" | "negocio">): string {
  const negocio = c.negocio
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return ["Ventaly", c.numero, c.version > 1 && `v${c.version}`, negocio].filter(Boolean).join("-") + ".pdf";
}

export const ESTADOS_COTIZACION = [
  { value: "borrador", label: "Borrador", plural: "Borradores" },
  { value: "enviada", label: "Enviada", plural: "Enviadas" },
  { value: "aceptada", label: "Aceptada", plural: "Aceptadas" },
  { value: "rechazada", label: "Rechazada", plural: "Rechazadas" },
] as const;

export const nombreDeEstado = (c: Pick<Cotizacion, "estado" | "vence_en">) =>
  estaVencida(c) ? "Vencida" : ESTADOS_COTIZACION.find((e) => e.value === c.estado)!.label;
