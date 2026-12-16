import "server-only";
import { randomUUID } from "node:crypto";
import { STEPS, enlaceSaludo, etiqueta, nombreCalificacion, nombreOrigen } from "@/content/lead-form";
import { config } from "@/site.config";
import { crearEnlace } from "./acceso";
import { clientes, correosFallidos, usuarios, type Cliente, type Lead, type Mensaje } from "./db";

const REMITENTE = "Ventaly <equipo@contacto.ventalycr.com>";

type Correo = {
  para: string[];
  asunto: string;
  html: string;
  texto: string;
  idempotencia: string;
};

/** El correo de los administradores (Mi cuenta) o, si no lo han puesto, AVISOS_CORREO. */
async function correosAdmin(): Promise<string[]> {
  const admins = await (await usuarios())
    .find({ rol: "admin", activo: true, correo: { $gt: "" } }, { projection: { correo: 1 } })
    .toArray();
  const lista = [...new Set(admins.map((a) => a.correo!))];
  return lista.length > 0 ? lista : [process.env.AVISOS_CORREO ?? ""].filter(Boolean);
}

/** Envía con la API de Resend. Nunca lanza un error: devuelve qué falló, o null si salió bien. */
async function mandar(c: Correo, responderA: string[] = []): Promise<string | null> {
  const { RESEND_API_KEY, RESEND_REMITENTE } = process.env;
  if (!RESEND_API_KEY) return "Falta RESEND_API_KEY en las variables del servidor.";
  if (c.para.length === 0) return "No hay un correo de destino.";
  let error = "";
  // Dos intentos. La clave de idempotencia evita que lleguen dos correos iguales.
  for (let intento = 1; intento <= 2; intento++) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
          "Idempotency-Key": c.idempotencia,
        },
        body: JSON.stringify({
          from: RESEND_REMITENTE || REMITENTE,
          to: c.para,
          ...(responderA.length > 0 && { reply_to: responderA }),
          subject: c.asunto,
          html: c.html,
          text: c.texto,
        }),
        signal: AbortSignal.timeout(8_000),
      });
      if (res.ok) return null;
      const detalle = (await res.text()).slice(0, 300);
      error = `Resend respondió ${res.status}: ${/"message":\s*"([^"]+)"/.exec(detalle)?.[1] ?? detalle}`;
      if (res.status < 500 && res.status !== 429) break; // reintentar no lo arregla
    } catch {
      error = "No se pudo contactar a Resend.";
    }
    if (intento === 1) await new Promise((r) => setTimeout(r, 1_000));
  }
  console.error("[Ventaly] Correo sin enviar:", error);
  return error;
}

/**
 * Envía un correo del portal. Si falla, queda en `correos_fallidos` para reenviarlo desde
 * el panel. Los enlaces para crear la contraseña se generan en cada envío: nunca se guardan.
 */
export async function enviar(m: Mensaje, id?: string): Promise<{ ok: boolean; error: string }> {
  let error: string | null;
  try {
    const admins = await correosAdmin();
    const cliente = m.cliente_id ? await (await clientes()).findOne({ _id: m.cliente_id }) : null;
    const alEquipo = m.tipo === "aviso";
    const correo = cliente?.datos.correo;
    if (!alEquipo && !correo) error = "El cliente no tiene un correo registrado.";
    else if (!alEquipo && cliente?.acceso?.desactivado) error = "El acceso del cliente está desactivado.";
    else {
      const ruta = m.boton?.enlace ? await crearEnlace(cliente!, m.boton.enlace) : m.boton?.ruta;
      const boton = m.boton && { texto: m.boton.texto, url: `${config.SITE_URL}${ruta}` };
      error = await mandar(
        {
          para: alEquipo ? admins : [correo!],
          asunto: m.asunto.replace(/\s+/g, " "),
          idempotencia: randomUUID(),
          texto: [...m.lineas, ...(boton ? [`${boton.texto}: ${boton.url}`] : [])].join("\n\n"),
          html: plantilla(
            m.lineas
              .map((l) => `<p style="margin:0 0 16px;white-space:pre-line">${escapar(l)}</p>`)
              .join("\n") + (boton ? enlaceBoton(boton.texto, boton.url) : ""),
          ),
        },
        alEquipo ? [] : admins,
      );
    }
  } catch (e) {
    console.error("[Ventaly] Error al preparar el correo:", e);
    error = "No se pudo preparar el correo.";
  }

  // Los avisos son todos distintos; al cliente basta con el último de cada tema.
  const clave =
    id ?? (m.tipo === "aviso" ? randomUUID() : `${m.tipo}:${m.cliente_id}:${m.boton?.ruta ?? ""}`);
  try {
    const col = await correosFallidos();
    if (error) {
      await col.replaceOne({ _id: clave }, { mensaje: m, error, creado_en: new Date() }, { upsert: true });
    } else await col.deleteOne({ _id: clave });
  } catch (e) {
    console.error("[Ventaly] No se pudo registrar el estado del correo:", e);
  }
  return { ok: !error, error: error ?? "" };
}

/** Le manda al cliente el enlace para crear su contraseña y lo deja como invitado. */
export async function enviarInvitacion(cliente: Cliente) {
  await (await clientes()).updateOne(
    { _id: cliente._id },
    { $set: { "acceso.invitado_en": new Date() } },
  );
  return enviar({
    tipo: "invitacion",
    cliente_id: cliente._id!,
    asunto: "Tu espacio en Ventaly está listo",
    lineas: [
      `¡Hola, ${cliente.datos.nombre}! Ya podés entrar a tu espacio en Ventaly. Ahí vas a ver la información de tu negocio, tus campañas y lo que necesita tu aprobación. El enlace vence en 7 días.`,
    ],
    boton: { texto: "Crear mi contraseña", enlace: "invitacion" },
  });
}

export async function enviarOlvideClave(cliente: Cliente) {
  return enviar({
    tipo: "clave",
    cliente_id: cliente._id!,
    asunto: "Cambiá tu contraseña de Ventaly",
    lineas: [
      "Recibimos un pedido para cambiar tu contraseña. El enlace sirve una sola vez y vence en 1 hora.",
      "Si no fuiste vos, ignorá este correo: tu contraseña sigue igual.",
    ],
    boton: { texto: "Crear una contraseña nueva", enlace: "clave" },
  });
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

function plantilla(contenido: string): string {
  return `<!doctype html><html lang="es"><body style="margin:0;padding:24px;background:#ffffff;color:#0a0a0a;font-family:Arial,sans-serif;font-size:16px;line-height:1.5">
<div style="max-width:520px;margin:0 auto">
${contenido}
</div></body></html>`;
}

function enlaceBoton(texto: string, url: string): string {
  return `<a href="${escapar(url)}" style="display:inline-block;padding:14px 24px;border-radius:999px;background:#2f5bff;color:#ffffff;font-weight:bold;text-decoration:none">${escapar(texto)}</a>`;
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

  await mandar({
    para: await correosAdmin(),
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
    html: plantilla(`<p style="margin:0;color:#66666e;font-size:14px">Lead nuevo · ${tipo}</p>
<h1 style="margin:4px 0 0;font-size:24px;line-height:1.25">${escapar(nombre)}</h1>
<p style="margin:4px 0 20px">${escapar(negocio)}</p>
${enlaceBoton("Escribirle por WhatsApp", enlace)}
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin-top:24px;border-collapse:collapse">
${filas.map(([k, v]) => `<tr><td style="padding:10px 0;border-top:1px solid #e4e4e7"><span style="color:#66666e;font-size:14px">${escapar(k)}</span><br>${escapar(v)}</td></tr>`).join("\n")}
</table>`),
  });
}
