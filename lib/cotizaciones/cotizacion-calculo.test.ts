import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularCotizacion as calc, CONFIG_INICIAL, TAREAS_INICIALES, EXTRAS_INICIALES, colones, type EntradaCotizacion } from "./cotizacion-calculo";

const C = { ...CONFIG_INICIAL, iva_modo: "no_aplica" as const };
const base: EntradaCotizacion = { modo: "por_horas", tareas: TAREAS_INICIALES, extras: [], publicidad_mensual: 200_000, descuento_pct: 0 };
const extra = (id: string) => EXTRAS_INICIALES.find((x) => x.id === id)!;

test("ejemplo base: 50 horas, 350.000 y 300.000 al mes", () => {
  const r = calc({ ...base, ganancia_por_venta: 40_000 }, C);
  assert.deepEqual([r.horas.arranque, r.horas.mes, r.horas.total], [20, 10, 50]);
  assert.deepEqual([r.arranque, r.mensual, r.total_periodo, r.valor_hora], [350_000, 300_000, 1_250_000, 25_000]);
  assert.equal(r.ventas_para_cubrir, 13);
  assert.ok(r.se_puede_enviar);
});
test("publicidad alta suma 10% del excedente", () => {
  const r = calc({ ...base, publicidad_mensual: 1_500_000 }, C);
  assert.equal(r.recargo_publicidad, 100_000);
  assert.equal(r.mes_normal, 400_000);
});
test("fundador: 3 pagos de 100.000 y 200.000 desde el mes 4", () => {
  const r = calc({ ...base, modo: "fundador" }, C);
  assert.equal(r.pagos.length, 3);
  assert.equal(r.pagos[0].cuando, "Al aceptar la propuesta");
  assert.deepEqual([r.total_periodo, r.mes_despues], [300_000, 200_000]);
  assert.ok(r.alertas.some((a) => a.codigo === "tope"));
  assert.ok(r.se_puede_enviar);
});
test("página en 3 cuotas: 95.000 en los primeros 3 pagos", () => {
  const r = calc({ ...base, extras: [extra("pagina_cuotas")] }, C);
  assert.deepEqual(r.pagos.map((p) => p.monto), [445_000, 395_000, 395_000, 300_000]);
});
test("el total siempre es la suma de los pagos, con IVA", () => {
  const r = calc({ ...base, extras: [extra("pagina"), extra("segundo_servicio")] }, { ...C, iva_modo: "sumar" });
  assert.equal(r.total_periodo, r.pagos.reduce((a, p) => a + p.monto, 0));
  assert.equal(r.pago_inicial, 678_000);
  assert.equal(r.mes_normal, 452_000);
});
test("bloquea por debajo del piso, sin IVA definido y con poca publicidad", () => {
  const cod = (e: Partial<EntradaCotizacion>, c = C as typeof CONFIG_INICIAL) => calc({ ...base, ...e }, c).alertas.filter((a) => a.nivel === "bloquea").map((a) => a.codigo);
  assert.deepEqual(cod({ ajuste: { arranque: 250_000, mensual: 250_000 } }), ["piso"]);
  assert.deepEqual(cod({}, CONFIG_INICIAL), ["iva"]);
  assert.deepEqual(cod({ publicidad_mensual: 150_000 }), ["publicidad"]);
});
test("rechaza números inválidos", () => {
  assert.throws(() => calc({ ...base, publicidad_mensual: -1 }, C));
  assert.throws(() => calc({ ...base, descuento_pct: NaN }, C));
});
test("formato de colones", () => assert.equal(colones(1_250_000), "₡1.250.000"));
