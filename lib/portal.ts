import "server-only";
import { ObjectId, type Filter } from "mongodb";
import { situacion, type Situacion } from "@/content/portal";
import { campanas, contratos, historial, piezas, type Pieza } from "./db";
import { fecha } from "./fecha";
import { frase } from "./historial";

/**
 * Todo lo que lee el portal de clientes sale de acá. Cada función recibe el cliente de la
 * sesión y lo pone en el filtro, y pide los campos uno por uno: los borradores, las notas
 * internas y los datos de grabación no llegan ni a salir de la base.
 */

export const oid = (v: string) => (/^[0-9a-f]{24}$/i.test(v) ? new ObjectId(v) : null);

const VISIBLES: Filter<Pieza> = { estado: { $in: ["compartida", "aprobar"] } };
const RESUMEN = {
  titulo: 1, descripcion: 1, estado: 1, version: 1, aprobada_version: 1, cambios_version: 1,
  campana_id: 1, etapa: 1,
} as const;

export function rutaPieza(p: Pick<Pieza, "_id" | "campana_id">): string {
  return p.campana_id
    ? `/clientes/marketing/${p.campana_id}/${p._id}/`
    : `/clientes/negocio/${p._id}/`;
}

export type PiezaResumen = {
  id: string;
  titulo: string;
  descripcion: string;
  situacion: Situacion;
  etapa?: string;
  campana: string;
  ruta: string;
};

export async function piezasDe(clienteId: ObjectId, campanaId?: ObjectId | null): Promise<PiezaResumen[]> {
  const filtro: Filter<Pieza> = { ...VISIBLES, cliente_id: clienteId };
  if (campanaId === null) filtro.campana_id = { $exists: false };
  else if (campanaId) filtro.campana_id = campanaId;
  const lista = await (await piezas())
    .find(filtro, { projection: RESUMEN })
    .sort({ creado_en: 1 })
    .toArray();
  return lista.map((p) => ({
    id: String(p._id),
    titulo: p.titulo,
    descripcion: p.descripcion,
    situacion: situacion(p),
    etapa: p.etapa,
    campana: p.campana_id ? String(p.campana_id) : "",
    ruta: rutaPieza(p),
  }));
}

/** Con comentarios y versiones aprobadas. Sirve para el portal y para el panel. */
export function detallePieza(p: Pick<Pieza, "comentarios" | "aprobaciones">) {
  return {
    comentarios: p.comentarios.map((c) => ({
      texto: c.texto,
      cambios: c.cambios,
      autor: c.autor.nombre,
      fecha: fecha(c.creado_en),
    })),
    aprobaciones: [...p.aprobaciones].reverse().map((a) => ({
      version: a.version,
      titulo: a.titulo,
      descripcion: a.descripcion,
      html: a.html,
      video_url: a.video_url,
      por: a.por,
      fecha: fecha(a.fecha),
    })),
  };
}

export async function piezaDe(clienteId: ObjectId, id: string, campanaId: string | null) {
  const _id = oid(id);
  const campana = campanaId === null ? null : oid(campanaId);
  if (!_id || (campanaId !== null && !campana)) return null;
  const p = await (await piezas()).findOne(
    {
      ...VISIBLES,
      _id,
      cliente_id: clienteId,
      campana_id: campana ?? { $exists: false },
    },
    { projection: { ...RESUMEN, html: 1, video_url: 1, comentarios: 1, aprobaciones: 1 } },
  );
  if (!p) return null;
  return {
    id: String(p._id),
    titulo: p.titulo,
    descripcion: p.descripcion,
    html: p.html,
    video_url: p.video_url,
    version: p.version,
    situacion: situacion(p),
    ...detallePieza(p),
  };
}
export type PiezaPortal = NonNullable<Awaited<ReturnType<typeof piezaDe>>>;

const CAMPANA = { datos: 1, fecha_inicio: 1, fase: 1, actividad: 1, etapas: 1 } as const;

export async function campanasDe(clienteId: ObjectId) {
  return (await campanas())
    .find({ cliente_id: clienteId }, { projection: CAMPANA })
    .sort({ creado_en: -1 })
    .toArray();
}

export async function campanaDe(clienteId: ObjectId, id: string) {
  const _id = oid(id);
  return _id
    ? (await campanas()).findOne({ _id, cliente_id: clienteId }, { projection: CAMPANA })
    : null;
}

const CONTRATO = { titulo: 1, fecha: 1, estado: 1, firmado_url: 1 } as const;

export async function contratosDe(clienteId: ObjectId) {
  return (await contratos())
    .find({ cliente_id: clienteId, estado: { $ne: "borrador" } }, { projection: CONTRATO })
    .sort({ fecha: -1 })
    .toArray();
}

export async function contratoDe(clienteId: ObjectId, id: string) {
  const _id = oid(id);
  return _id
    ? (await contratos()).findOne(
        { _id, cliente_id: clienteId, estado: { $ne: "borrador" } },
        { projection: { ...CONTRATO, html: 1 } },
      )
    : null;
}

export async function movimientosDe(clienteId: ObjectId, cuantos = 10) {
  const lista = await (await historial())
    .find({ cliente_id: clienteId, visible: true })
    .sort({ creado_en: -1 })
    .limit(cuantos)
    .toArray();
  return lista.map((e) => ({ id: String(e._id), texto: frase(e, "cliente"), fecha: fecha(e.creado_en) }));
}
