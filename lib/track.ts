/**
 * Medición: Meta Pixel + GA4.
 *
 * Cada evento lleva un `event_id` único. El mismo id se envía al Pixel
 * (como eventID) y, en el caso de Lead, dentro del JSON del formulario.
 * Así, cuando conectés la API de conversiones de Meta desde el servidor,
 * Meta deduplica el evento del navegador y el del servidor.
 */

type Fbq = (...args: unknown[]) => void;
type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    fbq?: Fbq;
    gtag?: Gtag;
  }
}

export type PixelEvent = "PageView" | "ViewContent" | "Lead" | "Contact" | "Schedule";

const GA4_NAMES: Record<PixelEvent, string> = {
  PageView: "page_view",
  ViewContent: "view_item",
  Lead: "generate_lead",
  Contact: "contact",
  Schedule: "schedule_call",
};

export function newEventId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function track(
  event: PixelEvent,
  params: Record<string, unknown> = {},
  eventId: string = newEventId(),
): string {
  window.fbq?.("track", event, params, { eventID: eventId });
  // GA4 registra page_view por su cuenta.
  if (event !== "PageView") {
    window.gtag?.("event", GA4_NAMES[event], { ...params, event_id: eventId });
  }
  return eventId;
}

/* ---------- UTM ---------- */

const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "fbclid",
  "gclid",
] as const;
const STORAGE_KEY = "ventaly_utm";

/** Guarda los UTM de la URL de entrada (se conservan durante la visita). */
export function captureUtm(): void {
  try {
    const params = new URLSearchParams(window.location.search);
    const found: Record<string, string> = {};
    for (const key of UTM_KEYS) {
      const value = params.get(key);
      if (value) found[key] = value;
    }
    if (Object.keys(found).length > 0) {
      found.landing_page = window.location.pathname;
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(found));
    }
  } catch {
    /* sessionStorage bloqueado: seguimos sin UTM */
  }
}

export function readUtm(): Record<string, string> {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

/** Cookies de Meta, útiles para la API de conversiones. */
export function readMetaCookies(): { fbp?: string; fbc?: string } {
  const out: { fbp?: string; fbc?: string } = {};
  for (const part of document.cookie.split("; ")) {
    const [k, v] = part.split("=");
    if (k === "_fbp") out.fbp = v;
    if (k === "_fbc") out.fbc = v;
  }
  return out;
}
