import "server-only";
import { MongoClient, type Db, type ObjectId } from "mongodb";
import type { TipoMovimiento } from "@/content/contabilidad";
import type { TipoOrigen } from "@/content/lead-form";
import type { Moneda } from "./dinero";
import type { Rol } from "./permisos";

export type Usuario = {
  _id: ObjectId;
  /** Nombre para entrar, en minúsculas y único. */
  usuario: string;
  nombre: string;
  /** scrypt "sal:hash" (ver lib/clave.ts). La contraseña nunca se guarda. */
  clave_hash: string;
  rol: Rol;
  activo: boolean;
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
  creado_en: Date;
  actualizado_en: Date;
};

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
  await Promise.all([
    db.collection("leads").createIndex({ event_id: 1 }, { unique: true }),
    db.collection("leads").createIndex({ creado_en: -1 }),
    db.collection("leads").createIndex({ whatsapp_digitos: 1, creado_en: -1 }),
    // Un lead se convierte en cliente una sola vez.
    db
      .collection("clientes")
      .createIndex(
        { lead_id: 1 },
        { unique: true, partialFilterExpression: { lead_id: { $exists: true } } },
      ),
    db.collection("movimientos").createIndex({ envio_id: 1 }, { unique: true }),
    db.collection("movimientos").createIndex({ fecha: -1 }),
    db.collection("movimientos").createIndex({ cliente_id: 1, fecha: -1 }),
    db.collection("usuarios").createIndex({ usuario: 1 }, { unique: true }),
    db.collection("sesiones").createIndex({ expira: 1 }, { expireAfterSeconds: 0 }),
    db.collection("sesiones").createIndex({ usuario_id: 1 }),
    db.collection("limites").createIndex({ expira: 1 }, { expireAfterSeconds: 0 }),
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

export async function limites() {
  return (await getDb()).collection<Limite>("limites");
}
