import "server-only";
import { STEPS, enlaceSaludo, etiqueta, nombreCalificacion, nombreOrigen } from "@/content/lead-form";
import type { Lead } from "./db";

type Correo = { asunto: string; html: string; texto: string; idempotencia: string };

/**
 * Envía un correo a la cuenta de avisos con la API de Resend.
 * Nunca lanza un error: un correo fallido no puede afectar a quien lo provocó.
 */
async function enviarAviso({ asunto, html, texto, idempotencia }: Correo): Promise<void> {
  const { RESEND_API_KEY, AVISOS_CORREO, RESEND_REMITENTE } = process.env;
  if (!RESEND_API_KEY || !AVISOS_CORREO) {
    console.warn("[Ventaly] Aviso sin enviar: falta RESEND_API_KEY o AVISOS_CORREO en el .env");
    return;
  }
  // Dos intentos. La clave de idempotencia evita que lleguen dos correos iguales.
  for (let intento = 1; intento <= 2; intento++) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencia,
        },
        body: JSON.stringify({
          from: RESEND_REMITENTE || "Ventaly <onboarding@resend.dev>",
          to: [AVISOS_CORREO],
          subject: asunto,
          html,
          text: texto,
        }),
        signal: AbortSignal.timeout(8_000),
      });
      if (res.ok) return;
      console.error(`[Ventaly] Resend respondió ${res.status}:`, (await res.text()).slice(0, 300));
      if (res.status < 500 && res.status !== 429) return; // reintentar no lo arregla
    } catch (error) {
      console.error("[Ventaly] No se pudo contactar a Resend:", error);
    }
    if (intento === 1) await new Promise((r) => setTimeout(r, 1_000));
  }
}

const ENTIDADES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Las respuestas las escribe cualquiera: nunca van al correo sin escapar. */
function escapar(v: string): string {
  return v.replace(/[&<>"']/g, (c) => ENTIDADES[c]);
}

/** No incluye enlaces al panel: la ruta oculta no debe salir por correo. */
export async function avisarLead(lead: Lead, eventId: string): Promise<void> {
  const { nombre, negocio = "" } = lead.respuestas;
  const tipo =
    lead.calificado === null ? nombreOrigen(lead.tipo_origen) : nombreCalificacion(lead.calificado);
  const filas: [string, string][] = STEPS.flatMap((s) => s.fields)
    .filter((f) => f.name !== "nombre" && f.name !== "negocio" && lead.respuestas[f.name])
    .map((f) => [f.label, etiqueta(f.name, lead.respuestas[f.name])]);
  if (lead.origen.utm_campaign) filas.push(["Campaña", lead.origen.utm_campaign]);
  const enlace = enlaceSaludo(lead);

  await enviarAviso({
    asunto: `Lead nuevo (${tipo}): ${nombre}`.replace(/\s+/g, " "),
    idempotencia: `lead-${eventId}`,
    texto: [
      [nombre, negocio].filter(Boolean).join(" · "),
      tipo,
      "",
      ...filas.map(([k, v]) => `${k} ${v}`),
      "",
      `Escribirle por WhatsApp: ${enlace}`,
    ].join("\n"),
    html: `<!doctype html><html lang="es"><body style="margin:0;padding:24px;background:#ffffff;color:#0a0a0a;font-family:Arial,sans-serif;font-size:16px;line-height:1.5">
<div style="max-width:520px;margin:0 auto">
<p style="margin:0;color:#66666e;font-size:14px">Lead nuevo · ${tipo}</p>
<h1 style="margin:4px 0 0;font-size:24px;line-height:1.25">${escapar(nombre)}</h1>
<p style="margin:4px 0 20px">${escapar(negocio)}</p>
<a href="${escapar(enlace)}" style="display:inline-block;padding:14px 24px;border-radius:999px;background:#2f5bff;color:#ffffff;font-weight:bold;text-decoration:none">Escribirle por WhatsApp</a>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin-top:24px;border-collapse:collapse">
${filas.map(([k, v]) => `<tr><td style="padding:10px 0;border-top:1px solid #e4e4e7"><span style="color:#66666e;font-size:14px">${escapar(k)}</span><br>${escapar(v)}</td></tr>`).join("\n")}
</table></div></body></html>`,
  });
}
