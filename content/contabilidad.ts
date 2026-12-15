/** Categorías de los movimientos. El tipo (ingreso o gasto) sale de la categoría. */
export const CATEGORIAS = {
  ingreso: [
    { value: "mensualidad", label: "Mensualidad" },
    { value: "implementacion", label: "Implementación" },
    { value: "taller", label: "Taller 1:1" },
    { value: "otro_ingreso", label: "Otro ingreso" },
  ],
  gasto: [
    { value: "servicios", label: "Servicios y herramientas" },
    { value: "publicidad", label: "Publicidad propia" },
    { value: "colaboradores", label: "Colaboradores" },
    { value: "impuestos", label: "Impuestos y trámites" },
    { value: "otro_gasto", label: "Otro gasto" },
  ],
};

export type TipoMovimiento = keyof typeof CATEGORIAS;

export function tipoDeCategoria(categoria: string): TipoMovimiento | null {
  if (CATEGORIAS.ingreso.some((c) => c.value === categoria)) return "ingreso";
  if (CATEGORIAS.gasto.some((c) => c.value === categoria)) return "gasto";
  return null;
}

export function nombreCategoria(categoria: string): string {
  return (
    [...CATEGORIAS.ingreso, ...CATEGORIAS.gasto].find((c) => c.value === categoria)?.label ??
    categoria
  );
}
