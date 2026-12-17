import "server-only";
import { MongoClient, type Db, type ObjectId, type CreateIndexesOptions } from "mongodb";
import type { TipoMovimiento } from "@/content/contabilidad";
import type { TipoOrigen } from "@/content/lead-form";
import type { Accion, EstadoContrato, EstadoPieza, Etapa } from "@/content/portal";
import type { ConfigCotizacion, EntradaCotizacion, Extra, ResultadoCotizacion, Tarea } from "./cotizaciones/cotizacion-calculo";
import type { DatosPdf, TEXTOS_INICIALES } from "./cotizaciones/cotizacion-pdf";
import type { Moneda } from "./dinero";
import type { Rol } from "./permisos";

export type Usuario = {
  _id: ObjectId;
  /** Nombre para entrar, en minúsculas y único. En los clientes es su correo. */
  usuario: string;
  nombre: string;
  /** scrypt "sal:hash" (ver lib/clave.ts). La contraseña nunca se guarda. */
  clave_hash: string;
  rol: Rol;
  activo: boolean;
  /** Solo del equipo: a dónde le llegan los avisos. */
  correo?: string;
  /** Solo del rol cliente: lo único que puede ver. */
  cliente_id?: ObjectId;
  creado_en: Date;
  actualizado_en: Date;
};

type Sesion = { _id: string; usuario_id: ObjectId; creada_en: Date; expira: Date };

export type Nota = { texto: string; autor: { id: ObjectId; nombre: string }; creado_en: Date };

export type Lead = {
  _id?: ObjectId;
  event_id: string;
  /** Respuestas del formulario, por nombre de campo (ver content/lead-form.ts). */
  respuestas: Record<string, string>;
  /** Solo dígitos y con código de país, listo para wa.me. */
  whatsapp_digitos: string;
  /** null: entró por el formulario corto y faltan las respuestas que califican. */
  calificado: boolean | null;
  /** Falta en los leads viejos, que eran todos de diagnóstico. */
  tipo_origen?: TipoOrigen;
  /** Veces que volvió a dejar sus datos después de la primera. */
  contactos?: { tipo: TipoOrigen; event_id: string; fecha: Date }[];
  estado: string;
  notas: Nota[];
  /** UTM, cookies de Meta, página y referrer. */
  origen: Record<string, string>;
  creado_en: Date;
  actualizado_en: Date;
};

export type Cliente = {
  _id?: ObjectId;
  /** El lead del que salió, si salió de uno. */
  lead_id?: ObjectId;
  /** Textos de la ficha, por nombre de campo (ver content/cliente.ts). */
  datos: Record<string, string>;
  estado: string;
  mensualidad: number | null;
  moneda: Moneda;
  /** Días "AAAA-MM-DD", o "" si falta. */
  fecha_inicio: string;
  proximo_pago: string;
  fin_contrato: string;
  /** Día acordado (1 a 31), para no perderlo en los meses cortos. */
  dia_pago: number | null;
  /** Internas: nunca se envían al portal. */
  notas?: Nota[];
  acceso?: { invitado_en?: Date; desactivado?: boolean };
  creado_en: Date;
  actualizado_en: Date;
};

/** Persona que pide entrar al portal sin estar registrada. Al aprobarla se borra. */
export type Solicitud = {
  _id?: ObjectId;
  correo: string;
  datos: Record<string, string>;
  estado: "pendiente" | "rechazada";
  creado_en: Date;
};

export type TipoEnlace = "invitacion" | "clave";

/** Enlace para crear la contraseña. Se guarda solo el hash del token. */
export type Enlace = {
  _id: string;
  tipo: TipoEnlace;
  cliente_id: ObjectId;
  correo: string;
  expira: Date;
};

export type Comentario = {
  texto: string;
  /** Pidió cambios con este comentario. */
  cambios: boolean;
  autor: { id: ObjectId; nombre: string; rol: Rol };
  creado_en: Date;
};

type Contenido = { titulo: string; descripcion: string; html: string; video_url: string };

/** Tarjeta del negocio o, si tiene campaña, guion de una de sus etapas. */
export type Pieza = Contenido & {
  _id?: ObjectId;
  cliente_id: ObjectId;
  campana_id?: ObjectId;
  etapa?: Etapa;
  estado: EstadoPieza;
  /** Sube con cada cambio del contenido: se aprueba una versión, no "la tarjeta". */
  version: number;
  aprobada_version: number | null;
  cambios_version: number | null;
  /** Copia exacta de cada texto aprobado. */
  aprobaciones: (Contenido & { version: number; por: string; fecha: Date })[];
  comentarios: Comentario[];
  /** Internos: nunca se envían al portal. */
  grabado: boolean;
  notas_grabacion: string;
  creado_en: Date;
  actualizado_en: Date;
};

export type Campana = {
  _id?: ObjectId;
  cliente_id: ObjectId;
  /** Textos de la campaña (ver CAMPOS_CAMPANA). */
  datos: Record<string, string>;
  fecha_inicio: string;
  fase: string;
  actividad: { titulo: string; fecha: string; detalle: string } | null;
  etapas: Record<Etapa, { enfoque: string; mensaje: string }>;
  creado_en: Date;
  actualizado_en: Date;
};

export type Contrato = {
  _id?: ObjectId;
  cliente_id: ObjectId;
  titulo: string;
  fecha: string;
  html: string;
  estado: EstadoContrato;
  firmado_url: string;
  creado_en: Date;
  actualizado_en: Date;
};

export type Evento = {
  _id?: ObjectId;
  cliente_id: ObjectId;
  actor: { id: ObjectId; nombre: string; rol: Rol };
  accion: Accion;
  objeto: string;
  /** false: solo se ve en el panel. */
  visible: boolean;
  creado_en: Date;
};

/** Correo en datos: se puede volver a armar y enviar si falla. */
export type Mensaje = {
  /** "aviso" va al equipo; los demás, al cliente. */
  tipo: "invitacion" | "clave" | "aprobacion" | "aviso";
  cliente_id: ObjectId | null;
  asunto: string;
  lineas: string[];
  boton?: { texto: string; ruta?: string; enlace?: TipoEnlace };
};

export type CorreoFallido = { _id: string; mensaje: Mensaje; error: string; creado_en: Date };

/** Lo que cobró o pagó Ventaly. */
export type Movimiento = {
  _id?: ObjectId;
  tipo: TipoMovimiento;
  categoria: string;
  descripcion: string;
  /** "AAAA-MM-DD" */
  fecha: string;
  monto: number;
  moneda: Moneda;
  tipo_cambio: number | null;
  /** Monto en colones, con el que se hacen todas las sumas. */
  monto_crc: number;
  cliente_id?: ObjectId;
  /** Copia del nombre: el historial se conserva aunque se borre el cliente. */
  cliente_nombre?: string;
  servicio_id?: ObjectId;
  /** Evita registrar dos veces el mismo envío. */
  envio_id: string;
  creado_en: Date;
  actualizado_en: Date;
};

/** Pagos fijos de Ventaly: Vercel, Resend, dominio… */
export type Servicio = {
  _id?: ObjectId;
  nombre: string;
  monto: number;
  moneda: Moneda;
  frecuencia: "mensual" | "anual";
  proximo_pago: string;
  dia_pago: number;
  activo: boolean;
  creado_en: Date;
  actualizado_en: Date;
};

/** Lo que se escribe en el PDF además de los números. */
export type TextosCotizacion = typeof TEXTOS_INICIALES & Pick<DatosPdf, "forma_pago" | "firma">;

export type EstadoCotizacion = "borrador" | "enviada" | "aceptada" | "rechazada";

export type Cotizacion = {
  _id?: ObjectId;
  /** COT-2026-001. Las versiones comparten el número. */
  numero: string;
  version: number;
  estado: EstadoCotizacion;
  lead_id?: ObjectId;
  cliente_id?: ObjectId;
  negocio: string;
  contacto: string;
  whatsapp: string;
  servicio: string;
  situacion: string;
  entrada: EntradaCotizacion;
  /** Copias: al enviar quedan fijas, aunque después cambien los Ajustes. */
  config: ConfigCotizacion;
  textos: TextosCotizacion;
  resultado: ResultadoCotizacion;
  notas_internas: string;
  motivo_rechazo: string;
  creado_en: Date;
  actualizado_en: Date;
  enviada_en: Date | null;
  vence_en: Date | null;
  respondida_en: Date | null;
  creado_por: { id: ObjectId; nombre: string };
};

/** Un solo documento. */
export type AjustesCotizacion = {
  _id: string;
  config: ConfigCotizacion;
  tareas: Tarea[];
  extras: Extra[];
  textos: TextosCotizacion;
  actualizado_en: Date;
};

type Contador = { _id: string; n: number };

type Limite = { _id: string; n: number; expira: Date };

// En desarrollo el módulo se recarga con cada cambio: guardamos la conexión en
// globalThis para no abrir una nueva cada vez.
const cache = globalThis as unknown as { _ventalyDb?: Promise<Db> };

async function conectar(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Falta MONGODB_URI en el .env");
  const client = new MongoClient(uri, {
    maxPoolSize: 5,
    maxIdleTimeMS: 60_000,
    serverSelectionTimeoutMS: 8_000,
  });
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || "ventaly");
  // Con la mayoría de los servidores basta: si uno se atrasa, el sitio no se queda esperando.
  const indice = (coleccion: string, campos: Record<string, 1 | -1>, opciones: CreateIndexesOptions = {}) =>
    db.collection(coleccion).createIndex(campos, { commitQuorum: "majority", ...opciones });
  await Promise.all([
    indice("leads", { event_id: 1 }, { unique: true }),
    indice("leads", { creado_en: -1 }),
    indice("leads", { whatsapp_digitos: 1, creado_en: -1 }),
    // Un lead se convierte en cliente una sola vez.
    indice(
      "clientes",
      { lead_id: 1 },
      { unique: true, partialFilterExpression: { lead_id: { $exists: true } } },
    ),
    indice("movimientos", { envio_id: 1 }, { unique: true }),
    indice("movimientos", { fecha: -1 }),
    indice("movimientos", { cliente_id: 1, fecha: -1 }),
    indice("usuarios", { usuario: 1 }, { unique: true }),
    indice("sesiones", { expira: 1 }, { expireAfterSeconds: 0 }),
    indice("sesiones", { usuario_id: 1 }),
    // Un correo es de un solo cliente, y un cliente tiene una sola cuenta.
    indice(
      "clientes",
      { "datos.correo": 1 },
      { unique: true, partialFilterExpression: { "datos.correo": { $gt: "" } } },
    ),
    indice(
      "usuarios",
      { cliente_id: 1 },
      { unique: true, partialFilterExpression: { cliente_id: { $exists: true } } },
    ),
    indice("solicitudes", { correo: 1 }, { unique: true }),
    indice("enlaces", { expira: 1 }, { expireAfterSeconds: 0 }),
    indice("enlaces", { cliente_id: 1 }),
    indice("piezas", { cliente_id: 1, campana_id: 1 }),
    indice("campanas", { cliente_id: 1, creado_en: -1 }),
    indice("contratos", { cliente_id: 1, creado_en: -1 }),
    indice("historial", { cliente_id: 1, creado_en: -1 }),
    indice("cotizaciones", { numero: 1, version: 1 }, { unique: true }),
    indice("cotizaciones", { estado: 1, creado_en: -1 }),
    indice("cotizaciones", { lead_id: 1 }),
    indice("limites", { expira: 1 }, { expireAfterSeconds: 0 }),
  ]);
  return db;
}

export function getDb(): Promise<Db> {
  cache._ventalyDb ??= conectar().catch((error) => {
    cache._ventalyDb = undefined; // que el próximo intento vuelva a conectar
    throw error;
  });
  return cache._ventalyDb;
}

export async function leads() {
  return (await getDb()).collection<Lead>("leads");
}

export async function clientes() {
  return (await getDb()).collection<Cliente>("clientes");
}

export async function movimientos() {
  return (await getDb()).collection<Movimiento>("movimientos");
}

export async function servicios() {
  return (await getDb()).collection<Servicio>("servicios");
}

export async function usuarios() {
  return (await getDb()).collection<Usuario>("usuarios");
}

export async function sesiones() {
  return (await getDb()).collection<Sesion>("sesiones");
}

export async function cotizaciones() {
  return (await getDb()).collection<Cotizacion>("cotizaciones");
}

export async function ajustesCotizacion() {
  return (await getDb()).collection<AjustesCotizacion>("ajustes_cotizacion");
}

export async function contadores() {
  return (await getDb()).collection<Contador>("contadores");
}

export async function limites() {
  return (await getDb()).collection<Limite>("limites");
}

export async function solicitudes() {
  return (await getDb()).collection<Solicitud>("solicitudes");
}

export async function enlaces() {
  return (await getDb()).collection<Enlace>("enlaces");
}

export async function piezas() {
  return (await getDb()).collection<Pieza>("piezas");
}

export async function campanas() {
  return (await getDb()).collection<Campana>("campanas");
}

export async function contratos() {
  return (await getDb()).collection<Contrato>("contratos");
}

export async function historial() {
  return (await getDb()).collection<Evento>("historial");
}

export async function correosFallidos() {
  return (await getDb()).collection<CorreoFallido>("correos_fallidos");
}
