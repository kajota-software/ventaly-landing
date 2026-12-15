export type Moneda = "CRC" | "USD";

/**
 * Entiende montos como se escriben acá: "150.000", "150,000", "₡150 000",
 * "20.50" o "1.250,75". Un separador final con 1 o 2 cifras son decimales;
 * con 3, son miles. Devuelve null si no es un monto mayor que cero.
 */
export function leerMonto(v: string): number | null {
  const limpio = v.replace(/[\s₡$]/g, "");
  const m = /^(\d+|\d{1,3}(?:[.,]\d{3})+)(?:[.,](\d{1,2}))?$/.exec(limpio);
  if (!m) return null;
  const n = Number(`${m[1].replace(/[.,]/g, "")}.${m[2] ?? "0"}`);
  return n > 0 && n <= 10_000_000_000 ? n : null;
}

function miles(n: number, decimales: number): string {
  const [entero, resto] = Math.abs(n).toFixed(decimales).split(".");
  const conPuntos = entero.replace(/\B(?=(\d{3})+$)/g, ".");
  return resto ? `${conPuntos},${resto}` : conPuntos;
}

export function dinero(n: number, moneda: Moneda = "CRC"): string {
  const signo = n < 0 ? "−" : "";
  return moneda === "USD" ? `${signo}$${miles(n, 2)}` : `${signo}₡${miles(Math.round(n), 0)}`;
}

/** Para el valor inicial de un campo de texto. */
export function montoEditable(n: number | null | undefined, moneda: Moneda = "CRC"): string {
  if (n == null) return "";
  return miles(n, moneda === "USD" || !Number.isInteger(n) ? 2 : 0);
}

/** "₡350 mil", "₡1,2 M": para las etiquetas del gráfico. */
export function dineroCorto(n: number): string {
  if (n >= 999_500) return `₡${(n / 1_000_000).toFixed(1).replace(".0", "").replace(".", ",")} M`;
  if (n >= 1_000) return `₡${Math.round(n / 1_000)} mil`;
  return `₡${Math.round(n)}`;
}
