/** Textos y opciones del portal de clientes. Los comparten el panel y el portal. */
import type { CampoCliente } from "./cliente";

/* ---------- Acceso ---------- */

export type EstadoAcceso = "sin_invitar" | "invitado" | "incompleto" | "activo" | "desactivado";

export const ACCESOS: Record<EstadoAcceso, string> = {
  sin_invitar: "Sin invitar",
  invitado: "Invitado",
  incompleto: "Datos incompletos",
  activo: "Activo",
  desactivado: "Desactivado",
};

/* ---------- Datos que edita el cliente (se guardan en la misma ficha) ---------- */

const NOMBRE: CampoCliente = { name: "nombre", label: "Tu nombre", requerido: true };
const WHATSAPP: CampoCliente = { name: "whatsapp", label: "WhatsApp", requerido: true, tipo: "tel" };
const NEGOCIO: CampoCliente = { name: "negocio", label: "Nombre del negocio", requerido: true };
const RUBRO: CampoCliente = { name: "rubro", label: "Rubro", requerido: true, opcionesDe: "que_vende" };
const ZONA: CampoCliente = {
  name: "zona",
  label: "Zona",
  requerido: true,
  ayuda: "Dónde estás o qué lugares atendés. Ej.: Escazú y Santa Ana",
};
const INSTAGRAM: CampoCliente = {
  name: "instagram",
  label: "Instagram",
  ayuda: "Si no tenés, dejalo vacío",
};
const SERVICIOS: CampoCliente = {
  name: "servicios",
  label: "Qué vendés",
  requerido: true,
  largo: true,
  ayuda: "Tus servicios o productos principales",
};

export const DATOS_BASICOS = [NOMBRE, WHATSAPP, NEGOCIO, RUBRO, ZONA, INSTAGRAM, SERVICIOS];
export const DATOS_PERFIL = [NOMBRE, WHATSAPP];
export const DATOS_NEGOCIO: CampoCliente[] = [
  NEGOCIO,
  RUBRO,
  ZONA,
  { name: "horario", label: "Horario", ayuda: "Ej.: lunes a viernes, 8 a. m. a 6 p. m." },
  INSTAGRAM,
  { name: "web", label: "Página web" },
  SERVICIOS,
];

export function datosCompletos(datos: Record<string, string>): boolean {
  return DATOS_BASICOS.every((c) => !c.requerido || datos[c.name]);
}

/* ---------- Tarjetas y guiones ---------- */

export type EstadoPieza = "borrador" | "compartida" | "aprobar";
export const ESTADOS_PIEZA: { value: EstadoPieza; label: string }[] = [
  { value: "borrador", label: "Borrador: solo la ves vos" },
  { value: "compartida", label: "Compartida: el cliente la ve" },
  { value: "aprobar", label: "Para aprobar: el cliente la aprueba" },
];

/** Lo que se muestra: combina el estado con la respuesta del cliente a la versión actual. */
export type Situacion = "borrador" | "compartida" | "pendiente" | "aprobada" | "cambios";
export const SITUACIONES: Record<Situacion, string> = {
  borrador: "Borrador",
  compartida: "Compartida",
  pendiente: "Por aprobar",
  aprobada: "Aprobada",
  cambios: "Cambios pedidos",
};

export function situacion(p: {
  estado: EstadoPieza;
  version: number;
  aprobada_version?: number | null;
  cambios_version?: number | null;
}): Situacion {
  if (p.estado === "borrador") return "borrador";
  if (p.aprobada_version === p.version) return "aprobada";
  if (p.estado === "compartida") return "compartida";
  return p.cambios_version === p.version ? "cambios" : "pendiente";
}

/* ---------- Campañas ---------- */

export const FASES = [
  { value: "estrategia", label: "Estrategia" },
  { value: "guiones", label: "Guiones" },
  { value: "grabacion", label: "Grabación" },
  { value: "edicion", label: "Edición" },
  { value: "revision", label: "Revisión final" },
  { value: "marcha", label: "En marcha" },
  { value: "terminada", label: "Terminada" },
];
export const nombreFase = (v: string) => FASES.find((f) => f.value === v)?.label ?? v;

export type Etapa = "tofu" | "mofu" | "bofu";
/** `label` es lo que ve el cliente; `interno`, lo que ve el equipo. */
export const ETAPAS: { value: Etapa; label: string; interno: string }[] = [
  { value: "tofu", label: "Atraer", interno: "TOFU" },
  { value: "mofu", label: "Convencer", interno: "MOFU" },
  { value: "bofu", label: "Cerrar", interno: "BOFU" },
];
export const esEtapa = (v: string): v is Etapa => ETAPAS.some((e) => e.value === v);

export const CAMPOS_CAMPANA: CampoCliente[] = [
  { name: "nombre", label: "Nombre", requerido: true },
  { name: "servicio", label: "Servicio", requerido: true, ayuda: "Uno solo por campaña" },
  { name: "cliente_ideal", label: "Cliente ideal", largo: true },
  { name: "problema", label: "Problema que resuelve", largo: true },
  { name: "angulo", label: "Ángulo", largo: true },
  { name: "oferta", label: "Oferta", largo: true },
  { name: "meta", label: "Meta", largo: true },
];

/* ---------- Contratos ---------- */

export type EstadoContrato = "borrador" | "enviado" | "firmado" | "terminado";
export const ESTADOS_CONTRATO: Record<EstadoContrato, string> = {
  borrador: "Borrador",
  enviado: "Enviado",
  firmado: "Firmado",
  terminado: "Terminado",
};

/* ---------- Historial ---------- */

/** [lo que hizo otra persona, lo que hizo quien lo está leyendo] */
export const ACCIONES = {
  agrego: ["agregó", "Agregaste"],
  edito: ["actualizó", "Actualizaste"],
  elimino: ["eliminó", "Eliminaste"],
  pidio: ["pidió aprobación de", "Pediste aprobación de"],
  aprobo: ["aprobó", "Aprobaste"],
  cambios: ["pidió cambios en", "Pediste cambios en"],
  comento: ["comentó en", "Comentaste en"],
  paso: ["pasó", "Pasaste"],
  programo: ["programó", "Programaste"],
  envio: ["envió", "Enviaste"],
  firmo: ["marcó como firmado", "Marcaste como firmado"],
  termino: ["marcó como terminado", "Marcaste como terminado"],
  clave: ["creó su contraseña", "Creaste tu contraseña"],
  invito: ["invitó a", "Invitaste a"],
  desactivo: ["desactivó el acceso", "Desactivaste el acceso"],
  reactivo: ["reactivó el acceso", "Reactivaste el acceso"],
} as const;
export type Accion = keyof typeof ACCIONES;

/* ---------- Enlaces de Drive ---------- */

/** "" si no es un enlace de Google Drive o Docs. */
export function enlaceDrive(v: string): string {
  try {
    const u = new URL(v);
    const ok = u.protocol === "https:" && /^(drive|docs)\.google\.com$/.test(u.hostname);
    return ok && !u.username ? u.toString() : "";
  } catch {
    return "";
  }
}
