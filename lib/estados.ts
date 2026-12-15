/** Etapas de seguimiento de un lead, en orden. */
export const ESTADOS = [
  { value: "nuevo", label: "Nuevo" },
  { value: "contactado", label: "Contactado" },
  { value: "agendado", label: "Diagnóstico agendado" },
  { value: "ganado", label: "Ganado" },
  { value: "perdido", label: "Perdido" },
];

export function esEstado(value: string): boolean {
  return ESTADOS.some((e) => e.value === value);
}

export function nombreEstado(value: string): string {
  return ESTADOS.find((e) => e.value === value)?.label ?? value;
}
