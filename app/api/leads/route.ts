import { after } from "next/server";
import {
  PASO_CORTO,
  STEPS,
  esCalificado,
  soloDigitos,
  validateStep,
  type LeadErrors,
  type TipoOrigen,
} from "@/content/lead-form";
import { avisarLead } from "@/lib/correo";
import { leads, type Lead } from "@/lib/db";
import { claveIp, dentroDelLimite } from "@/lib/limite";

const MAX_BYTES = 20_000;
/** Alto a propósito: en datos móviles muchas personas comparten la misma IP. */
const MAX_ENVIOS_POR_HORA = 30;

const ORIGEN = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "fbclid",
  "gclid",
  "landing_page",
  "fbp",
  "fbc",
  "page_url",
  "referrer",
];

const TIPOS: TipoOrigen[] = ["diagnostico", "whatsapp", "taller"];

/** Recibe el formulario de diagnóstico y el corto que sale antes de abrir WhatsApp. */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    const texto = await request.text();
    if (texto.length > MAX_BYTES) return Response.json({ ok: false }, { status: 413 });
    const json: unknown = JSON.parse(texto);
    if (!json || typeof json !== "object" || Array.isArray(json)) throw new Error();
    body = json as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  // Solo texto: descarta objetos, que en Mongo podrían colarse como operadores.
  const campo = (name: string) => {
    const v = body[name];
    return typeof v === "string" ? v.trim() : "";
  };

  // Bot: respondemos como si todo hubiera salido bien y no guardamos nada.
  if (campo("campo_extra")) return Response.json({ ok: true, calificado: false });

  const tipo = TIPOS.find((t) => t === (campo("tipo_origen") || "diagnostico"));
  if (!tipo) return Response.json({ ok: false }, { status: 400 });
  const pasos = tipo === "diagnostico" ? STEPS : [PASO_CORTO];

  const errores = pasos.reduce<LeadErrors>((acc, s) => ({ ...acc, ...validateStep(s, campo) }), {});
  const eventId = campo("event_id");
  if (!/^[\w-]{8,64}$/.test(eventId)) errores.event_id = "Falta el identificador.";
  if (Object.keys(errores).length > 0) {
    return Response.json({ ok: false, errores }, { status: 400 });
  }

  const respuestas = Object.fromEntries(
    pasos.flatMap((s) => s.fields).map((f) => [f.name, campo(f.name)]),
  );
  const digitos = soloDigitos(respuestas.whatsapp);
  const whatsapp_digitos = digitos.length === 8 ? `506${digitos}` : digitos;
  const calificado = tipo === "diagnostico" ? esCalificado(respuestas) : null;
  const origen = Object.fromEntries(
    ORIGEN.map((k) => [k, campo(k).slice(0, 1000)]).filter(([, v]) => v),
  );
  const ahora = new Date();

  try {
    if (!(await dentroDelLimite(await claveIp("lead"), MAX_ENVIOS_POR_HORA, 60))) {
      return Response.json({ ok: false }, { status: 429 });
    }
    const col = await leads();
    // Reintento de un envío que ya se guardó.
    const repetido = await col.findOne({
      $or: [{ event_id: eventId }, { "contactos.event_id": eventId }],
    });
    if (repetido) return Response.json({ ok: true, calificado: repetido.calificado });

    const contacto = { tipo, event_id: eventId, fecha: ahora };
    if (tipo === "diagnostico") {
      // Ya había dejado sus datos en el formulario corto: se completa ese mismo lead.
      const completado = await col.findOneAndUpdate(
        { whatsapp_digitos, calificado: null },
        {
          $set: { respuestas, calificado, actualizado_en: ahora },
          $push: { contactos: { $each: [contacto], $slice: -50 } },
        },
        { sort: { creado_en: -1 }, returnDocument: "after" },
      );
      if (completado) {
        after(() => avisarLead(completado, eventId));
        return Response.json({ ok: true, calificado });
      }
    } else {
      // Ya lo conocemos: se llenan solo los vacíos. Estado, calificación y notas no se tocan.
      const actual = await col.findOne({ whatsapp_digitos }, { sort: { creado_en: -1 } });
      if (actual) {
        const vacios = Object.fromEntries(
          Object.entries(respuestas)
            .filter(([k]) => !actual.respuestas[k])
            .map(([k, v]) => [`respuestas.${k}`, v]),
        );
        await col.updateOne(
          { _id: actual._id },
          {
            $set: { ...vacios, actualizado_en: ahora },
            $push: { contactos: { $each: [contacto], $slice: -50 } },
          },
        );
        return Response.json({ ok: true, calificado: actual.calificado });
      }
    }

    const lead: Lead = {
      event_id: eventId,
      tipo_origen: tipo,
      respuestas,
      whatsapp_digitos,
      calificado,
      estado: "nuevo",
      notas: [],
      origen,
      creado_en: ahora,
      actualizado_en: ahora,
    };
    const guardado = await col.updateOne(
      { event_id: eventId },
      { $setOnInsert: lead },
      { upsert: true },
    );
    // El correo sale después de responder: quien llenó el formulario no lo espera.
    if (guardado.upsertedCount === 1) after(() => avisarLead(lead, eventId));
    return Response.json({ ok: true, calificado });
  } catch (error) {
    console.error("[Ventaly] No se pudo guardar el lead:", error);
    return Response.json({ ok: false }, { status: 500 });
  }
}
