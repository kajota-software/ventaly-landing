import "server-only";
import { CAMPOS } from "@/content/cliente";
import { etiqueta } from "@/content/lead-form";
import type { ObjectId } from "mongodb";
import { clientes, usuarios, type Cliente, type Lead } from "./db";

/** Datos obligatorios que todavía faltan en la ficha. */
export function faltantes(c: Cliente): string[] {
  const lista = CAMPOS.filter((f) => f.requerido && !c.datos[f.name]).map((f) => f.label);
  if (!c.mensualidad) lista.push("Mensualidad");
  if (!c.fecha_inicio) lista.push("Fecha de inicio");
  if (!c.proximo_pago) lista.push("Próximo cobro");
  return lista;
}

/** Que no lo tenga otro cliente ni sea el usuario de alguien del equipo. */
export async function correoLibre(correo: string, propio?: ObjectId): Promise<boolean> {
  if (!correo) return true;
  const [cliente, usuario] = await Promise.all([
    (await clientes()).findOne({ "datos.correo": correo }, { projection: { _id: 1 } }),
    (await usuarios()).findOne({ usuario: correo }, { projection: { cliente_id: 1 } }),
  ]);
  return (
    (!cliente || (propio?.equals(cliente._id) ?? false)) &&
    (!usuario || (usuario.cliente_id !== undefined && (propio?.equals(usuario.cliente_id) ?? false)))
  );
}

/** Ficha en blanco, con lo que se sepa. */
export function clienteNuevo(datos: Record<string, string>): Cliente {
  const ahora = new Date();
  return {
    datos,
    estado: "activo",
    mensualidad: null,
    moneda: "CRC",
    fecha_inicio: "",
    proximo_pago: "",
    fin_contrato: "",
    dia_pago: null,
    creado_en: ahora,
    actualizado_en: ahora,
  };
}

/** Lo que el lead ya respondió. Uno del formulario corto no trae todo: lo vacío queda pendiente. */
export function datosDeLead({ respuestas: r }: Lead): Record<string, string> {
  return {
    nombre: r.nombre,
    whatsapp: r.whatsapp,
    negocio: r.negocio ?? "",
    rubro: r.que_vende ?? "",
    provincia: r.provincia ?? "",
    presupuesto_anuncios: etiqueta("inversion", r.inversion ?? ""),
  };
}
