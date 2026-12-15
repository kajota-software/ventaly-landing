import "server-only";
import { CAMPOS } from "@/content/cliente";
import type { Cliente } from "./db";

/** Datos obligatorios que todavía faltan en la ficha. */
export function faltantes(c: Cliente): string[] {
  const lista = CAMPOS.filter((f) => f.requerido && !c.datos[f.name]).map((f) => f.label);
  if (!c.mensualidad) lista.push("Mensualidad");
  if (!c.fecha_inicio) lista.push("Fecha de inicio");
  if (!c.proximo_pago) lista.push("Próximo cobro");
  return lista;
}
