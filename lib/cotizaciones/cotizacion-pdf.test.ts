import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { calcularCotizacion, CONFIG_INICIAL, TAREAS_INICIALES, EXTRAS_INICIALES, type EntradaCotizacion } from "./cotizacion-calculo";
import { armarDatosPdf, generarPdf } from "./cotizacion-pdf";

const config = { ...CONFIG_INICIAL, iva_modo: "no_aplica" as const };
const firma = { nombre: "Jeff", cargo: "Ventaly", whatsapp: "", web: "" };
const base = { numero: "COT-2026-001", version: 1, fecha: "hoy", vence: "luego", negocio: "N", contacto: "C", servicio: "citas", situacion: "", forma_pago: "", firma };
const armar = (extras: typeof EXTRAS_INICIALES, c = config as typeof CONFIG_INICIAL) => {
  const e: EntradaCotizacion = { modo: "por_horas", tareas: TAREAS_INICIALES, extras, publicidad_mensual: 200_000, descuento_pct: 0 };
  return armarDatosPdf({ base, tareas: e.tareas, extras, publicidad_mensual: e.publicidad_mensual, resultado: calcularCotizacion(e, c), config: c });
};

test("los datos del cliente no llevan horas, valor por hora ni alertas", () => {
  assert.doesNotMatch(JSON.stringify(armar([])), /hora|piso|alerta|ventas_para_cubrir|Coordinación/i);
});
test("un extra incluido sale de 'Qué no incluye'", () => {
  const con = armar(EXTRAS_INICIALES.filter((x) => x.id === "grabacion"));
  assert.ok(!con.no_incluye.includes("Grabar videos"));
  assert.ok(armar([]).no_incluye.includes("Grabar videos"));
});
test("no arma el PDF si hay bloqueos", () => assert.throws(() => armar([], CONFIG_INICIAL)));
test("genera un PDF", async () => {
  const pdf = await generarPdf(armar([]), path.join(import.meta.dirname ?? __dirname, "fuentes"));
  assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
});
