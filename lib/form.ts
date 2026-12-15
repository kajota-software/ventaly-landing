/** Lo que devuelve una acción a su formulario. */
export type Resultado = { ok: boolean; mensaje: string } | null;

export const fallo = (mensaje: string): Resultado => ({ ok: false, mensaje });
export const listo = (mensaje: string): Resultado => ({ ok: true, mensaje });

export function texto(form: FormData, name: string, max = 4000): string {
  const v = form.get(name);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}
