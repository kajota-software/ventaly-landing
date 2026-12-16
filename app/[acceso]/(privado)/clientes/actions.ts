"use server";

import { ObjectId } from "mongodb";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { CAMPOS, ESTADOS_CLIENTE } from "@/content/cliente";
import { STEPS, etiqueta, soloDigitos } from "@/content/lead-form";
import { requirePermiso, rutaPanel } from "@/lib/auth";
import { clientes, leads, type Cliente } from "@/lib/db";
import { leerMonto } from "@/lib/dinero";
import { diaDelMes, esDia, sumarMeses } from "@/lib/fecha";
import { fallo, listo, texto, type Resultado } from "@/lib/form";

/** Plazo mínimo del servicio. */
const MESES_CONTRATO = 3;

/** Un clic: crea la ficha con lo que ya respondió el lead y lo marca como ganado. */
export async function convertirEnCliente(leadId: string): Promise<void> {
  await requirePermiso("clientes:editar");
  const base = rutaPanel();
  if (!ObjectId.isValid(leadId)) redirect(`${base}/leads/`);
  const _id = new ObjectId(leadId);
  const colLeads = await leads();
  const lead = await colLeads.findOne({ _id });
  if (!lead) redirect(`${base}/leads/`);

  const r = lead.respuestas;
  const ahora = new Date();
  const cliente = await (await clientes()).findOneAndUpdate(
    { lead_id: _id },
    {
      $setOnInsert: {
        datos: {
          nombre: r.nombre,
          whatsapp: r.whatsapp,
          // Un lead del formulario corto no trae todo: lo vacío se marca como pendiente.
          negocio: r.negocio ?? "",
          rubro: r.que_vende ?? "",
          provincia: r.provincia ?? "",
          presupuesto_anuncios: etiqueta("inversion", r.inversion ?? ""),
        },
        estado: "activo",
        mensualidad: null,
        moneda: "CRC",
        fecha_inicio: "",
        proximo_pago: "",
        fin_contrato: "",
        dia_pago: null,
        creado_en: ahora,
        actualizado_en: ahora,
      },
    },
    { upsert: true, returnDocument: "after" },
  );
  await colLeads.updateOne({ _id }, { $set: { estado: "ganado", actualizado_en: ahora } });
  redirect(`${base}/clientes/${cliente?._id}/`);
}

export async function guardarCliente(
  id: string,
  _prev: Resultado,
  form: FormData,
): Promise<Resultado> {
  await requirePermiso("clientes:editar");

  const datos: Record<string, string> = {};
  for (const c of CAMPOS) {
    const v = texto(form, c.name, c.largo ? 4000 : 200);
    const opciones = STEPS.flatMap((s) => s.fields).find((f) => f.name === c.opcionesDe);
    if (v && opciones?.kind === "choice" && !opciones.options.some((o) => o.value === v)) {
      return fallo(`Revisá el campo "${c.label}".`);
    }
    datos[c.name] = v;
  }
  if (!datos.nombre || !datos.negocio) return fallo("Escribí al menos el nombre y el negocio.");
  const digitos = soloDigitos(datos.whatsapp);
  if (digitos && digitos !== "506" && (digitos.length < 8 || digitos.length > 15)) {
    return fallo("Revisá el WhatsApp.");
  }
  if (digitos.length < 8) datos.whatsapp = "";
  if (datos.correo && !/^\S+@\S+\.\S+$/.test(datos.correo)) return fallo("Revisá el correo.");

  const estado = texto(form, "estado");
  if (!ESTADOS_CLIENTE.some((e) => e.value === estado)) return fallo("Elegí un estado.");
  const montoTexto = texto(form, "mensualidad");
  const mensualidad = montoTexto ? leerMonto(montoTexto) : null;
  if (montoTexto && !mensualidad) return fallo("Revisá la mensualidad. Ej.: 150.000");

  const fechas = {
    fecha_inicio: texto(form, "fecha_inicio"),
    proximo_pago: texto(form, "proximo_pago"),
    fin_contrato: texto(form, "fin_contrato"),
  };
  if (Object.values(fechas).some((f) => f && !esDia(f))) return fallo("Revisá las fechas.");
  if (fechas.fecha_inicio && !fechas.fin_contrato) {
    fechas.fin_contrato = sumarMeses(fechas.fecha_inicio, MESES_CONTRATO);
  }

  const col = await clientes();
  const actual = ObjectId.isValid(id) ? await col.findOne({ _id: new ObjectId(id) }) : null;
  if (id !== "nuevo" && !actual) return fallo("Este cliente ya no existe.");

  const ahora = new Date();
  const cambios = {
    datos,
    estado,
    mensualidad,
    moneda: texto(form, "moneda") === "USD" ? ("USD" as const) : ("CRC" as const),
    ...fechas,
    // Solo cambia si se tocó la fecha: si no, un 31 guardado en febrero pasaría a 28.
    dia_pago:
      actual && actual.proximo_pago === fechas.proximo_pago
        ? actual.dia_pago
        : fechas.proximo_pago
          ? diaDelMes(fechas.proximo_pago)
          : null,
    actualizado_en: ahora,
  };

  if (actual) {
    await col.updateOne({ _id: actual._id }, { $set: cambios });
    refresh();
    return listo("Guardado.");
  }
  const nuevo: Cliente = { ...cambios, creado_en: ahora };
  const { insertedId } = await col.insertOne(nuevo);
  redirect(`${rutaPanel()}/clientes/${insertedId}/`);
}

export async function borrarCliente(id: string): Promise<void> {
  await requirePermiso("clientes:editar");
  if (ObjectId.isValid(id)) await (await clientes()).deleteOne({ _id: new ObjectId(id) });
  redirect(`${rutaPanel()}/clientes/`);
}
