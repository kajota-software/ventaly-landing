/**
 * Roles y permisos. Este es el único lugar donde se decide qué puede hacer cada rol.
 * El código pregunta siempre por un permiso ("leads:ver"), nunca por un rol: así,
 * cambiar lo que puede hacer un rol es cambiar una línea acá.
 *
 * Lo que no está en la lista está prohibido.
 */
export type Permiso =
  | "panel:entrar" // iniciar sesión en el panel interno
  | "leads:ver"
  | "leads:editar" // cambiar estado y agregar notas
  | "clientes:ver"
  | "clientes:editar" // crear, editar y borrar clientes; convertir leads
  | "finanzas:ver" // inicio, contabilidad y pagos de cada cliente
  | "finanzas:editar"
  | "cotizaciones:ver"
  | "cotizaciones:editar" // crear, enviar, aceptar y cambiar los ajustes
  | "portal:entrar"; // entrar a /clientes y ver solo lo propio

export const PERMISOS = {
  /** Dueño de la agencia. */
  admin: [
    "panel:entrar",
    "leads:ver",
    "leads:editar",
    "clientes:ver",
    "clientes:editar",
    "finanzas:ver",
    "finanzas:editar",
    "cotizaciones:ver",
    "cotizaciones:editar",
  ],
  /** Equipo de Ventaly. Sin clientes ni finanzas hasta que se decida qué puede ver. */
  empleado: ["panel:entrar", "leads:ver", "leads:editar"],
  /** Clientes de la agencia. No entran al panel: tienen su portal en /clientes. */
  cliente: ["portal:entrar"],
} as const satisfies Record<string, readonly Permiso[]>;

export type Rol = keyof typeof PERMISOS;

export function puede(rol: Rol, permiso: Permiso): boolean {
  const lista: readonly Permiso[] | undefined = Object.hasOwn(PERMISOS, rol)
    ? PERMISOS[rol]
    : undefined;
  return lista?.includes(permiso) ?? false;
}
