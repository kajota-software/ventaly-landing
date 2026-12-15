import { after } from "next/server";
import {
  STEPS,
  esCalificado,
  soloDigitos,
  validateStep,
  type LeadErrors,
} from "@/content/lead-form";
import { avisarLeadNuevo } from "@/lib/correo";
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

  const errores = STEPS.reduce<LeadErrors>((acc, s) => ({ ...acc, ...validateStep(s, campo) }), {});
  const eventId = campo("event_id");
  if (!/^[\w-]{8,64}$/.test(eventId)) errores.event_id = "Falta el identificador.";
  if (Object.keys(errores).length > 0) {
    return Response.json({ ok: false, errores }, { status: 400 });
  }

  const respuestas = Object.fromEntries(
    STEPS.flatMap((s) => s.fields).map((f) => [f.name, campo(f.name)]),
  );
  const digitos = soloDigitos(respuestas.whatsapp);
  const calificado = esCalificado(respuestas);
  const origen = Object.fromEntries(
    ORIGEN.map((k) => [k, campo(k).slice(0, 1000)]).filter(([, v]) => v),
  );
  const ahora = new Date();

  try {
    if (!(await dentroDelLimite(await claveIp("lead"), MAX_ENVIOS_POR_HORA, 60))) {
      return Response.json({ ok: false }, { status: 429 });
    }
    const lead: Lead = {
      event_id: eventId,
      respuestas,
      whatsapp_digitos: digitos.length === 8 ? `506${digitos}` : digitos,
      calificado,
      estado: "nuevo",
      notas: [],
      origen,
      creado_en: ahora,
      actualizado_en: ahora,
    };
    const guardado = await (await leads()).updateOne(
      { event_id: eventId },
      { $setOnInsert: lead },
      { upsert: true },
    );
    // El correo sale después de responder: quien llenó el formulario no lo espera.
    if (guardado.upsertedCount === 1) after(() => avisarLeadNuevo(lead));
    return Response.json({ ok: true, calificado });
  } catch (error) {
    console.error("[Ventaly] No se pudo guardar el lead:", error);
    return Response.json({ ok: false }, { status: 500 });
  }
}
