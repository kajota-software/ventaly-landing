"use server";

import { ObjectId } from "mongodb";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { CAMPOS, ESTADOS_CLIENTE } from "@/content/cliente";
import { etiqueta } from "@/content/lead-form";
import { quitarCuenta } from "@/lib/acceso";
import { requirePermiso, rutaPanel } from "@/lib/auth";
import { correoLibre } from "@/lib/clientes";
import { campanas, clientes, contratos, correosFallidos, historial, leads, piezas } from "@/lib/db";
import { leerMonto } from "@/lib/dinero";
import { diaDelMes, esDia, sumarMeses } from "@/lib/fecha";
import { fallo, listo, texto, type Resultado } from "@/lib/form";
import { esDuplicado, leerDatos } from "@/lib/validar";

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

/** Ficha del negocio (pestaña Negocio). Si cambia el correo, la cuenta anterior deja de servir. */
export async function guardarDatos(
  id: string,
  _prev: Resultado,
  form: FormData,
): Promise<Resultado> {
  await requirePermiso("clientes:editar");
  const { datos, error } = leerDatos(form, CAMPOS);
  if (error) return fallo(error);
  if (!datos.nombre || !datos.negocio) return fallo("Escribí al menos el nombre y el negocio.");

  const col = await clientes();
  const actual = ObjectId.isValid(id) ? await col.findOne({ _id: new ObjectId(id) }) : null;
  if (!actual) return fallo("Este cliente ya no existe.");
  if (!(await correoLibre(datos.correo, actual._id))) return fallo("Ese correo ya lo usa otra cuenta.");

  const otroCorreo = (actual.datos.correo ?? "") !== datos.correo;
  try {
    await col.updateOne(
      { _id: actual._id },
      {
        $set: { datos, actualizado_en: new Date() },
        ...(otroCorreo && { $unset: { "acceso.invitado_en": "" } }),
      },
    );
  } catch (e) {
    if (esDuplicado(e)) return fallo("Ese correo ya lo usa otra cuenta.");
    throw e;
  }
  const habiaCuenta = otroCorreo && (await quitarCuenta(actual._id));
  refresh();
  return listo(
    habiaCuenta
      ? "Guardado. Como cambió el correo, enviale una invitación nueva desde Acceso."
      : "Guardado.",
  );
}

/** Estado, mensualidad y fechas (pestaña Resumen). */
export async function guardarServicio(
  id: string,
  _prev: Resultado,
  form: FormData,
): Promise<Resultado> {
  await requirePermiso("clientes:editar");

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
  if (!actual) return fallo("Este cliente ya no existe.");

  const cambios = {
    estado,
    mensualidad,
    moneda: texto(form, "moneda") === "USD" ? ("USD" as const) : ("CRC" as const),
    ...fechas,
    // Solo cambia si se tocó la fecha: si no, un 31 guardado en febrero pasaría a 28.
    dia_pago:
      actual.proximo_pago === fechas.proximo_pago
        ? actual.dia_pago
        : fechas.proximo_pago
          ? diaDelMes(fechas.proximo_pago)
          : null,
    actualizado_en: new Date(),
  };
  await col.updateOne({ _id: actual._id }, { $set: cambios });
  refresh();
  return listo("Guardado.");
}

export async function borrarCliente(id: string): Promise<void> {
  await requirePermiso("clientes:editar");
  if (ObjectId.isValid(id)) {
    const cliente_id = new ObjectId(id);
    // Primero el acceso: que no quede una cuenta abierta si algo de lo demás falla.
    await quitarCuenta(cliente_id);
    await (await clientes()).deleteOne({ _id: cliente_id });
    await Promise.all([
      (await piezas()).deleteMany({ cliente_id }),
      (await campanas()).deleteMany({ cliente_id }),
      (await contratos()).deleteMany({ cliente_id }),
      (await historial()).deleteMany({ cliente_id }),
      (await correosFallidos()).deleteMany({ "mensaje.cliente_id": cliente_id }),
    ]);
  }
  redirect(`${rutaPanel()}/clientes/`);
}
