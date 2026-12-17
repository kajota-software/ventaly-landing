/**
 * Dos tipos de fecha:
 * - Momentos (Date): cuándo entró un lead, cuándo se escribió una nota.
 * - Días de calendario ("2026-12-15"): pagos y vencimientos. Van como texto para
 *   que la zona horaria nunca los corra un día.
 */
const ZONA = "America/Costa_Rica";

const momento = new Intl.DateTimeFormat("es-CR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: ZONA,
});
const dia = new Intl.DateTimeFormat("es-CR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const mesLargo = new Intl.DateTimeFormat("es-CR", { month: "long", year: "numeric", timeZone: "UTC" });
const mesCorto = new Intl.DateTimeFormat("es-CR", { month: "short", timeZone: "UTC" });
const largo = new Intl.DateTimeFormat("es-CR", { dateStyle: "long", timeZone: ZONA });
const iso = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }); // en-CA = AAAA-MM-DD

const utc = (d: string) => new Date(`${d}T00:00:00Z`);

export function fecha(d: Date): string {
  return momento.format(d);
}

export function hoy(): string {
  return iso.format(new Date());
}

/** "17 de diciembre de 2026" */
export function fechaLarga(d: Date): string {
  return largo.format(d);
}

/** Último instante, en Costa Rica, del día que cae dentro de `dias` días. */
export function finDelDia(dias: number, desde = new Date()): Date {
  return new Date(`${iso.format(new Date(desde.getTime() + dias * 86_400_000))}T23:59:59-06:00`);
}

export function esDia(v: string): boolean {
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(v)) return false;
  const d = utc(v);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

export function esMes(v: string): boolean {
  return esDia(`${v}-01`);
}

export function fechaDia(v: string): string {
  return dia.format(utc(v));
}

export function nombreMes(mes: string, corto = false): string {
  return (corto ? mesCorto : mesLargo).format(utc(`${mes}-01`));
}

export function diaDelMes(v: string): number {
  return Number(v.slice(8, 10));
}

/**
 * Suma meses respetando el día original: con día 31, febrero da 28 y marzo
 * vuelve a 31.
 */
export function sumarMeses(v: string, meses: number, diaOriginal = diaDelMes(v)): string {
  const d = utc(`${v.slice(0, 7)}-01`);
  d.setUTCMonth(d.getUTCMonth() + meses);
  const ultimo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(diaOriginal, ultimo));
  return d.toISOString().slice(0, 10);
}

export function diasHasta(v: string, desde = hoy()): number {
  return Math.round((utc(v).getTime() - utc(desde).getTime()) / 86_400_000);
}

/** "Hoy", "En 3 días", "Hace 2 días". */
export function cuanto(v: string): string {
  const n = diasHasta(v);
  if (n === 0) return "Hoy";
  if (n === 1) return "Mañana";
  if (n === -1) return "Ayer";
  return n > 0 ? `En ${n} días` : `Hace ${-n} días`;
}

/** Primer instante del mes en Costa Rica (UTC−6 todo el año). */
export function inicioDeMes(mes: string): Date {
  return new Date(`${mes}-01T00:00:00-06:00`);
}
