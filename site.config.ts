/**
 * Ventaly · configuración del sitio
 * ---------------------------------
 * Los valores se cargan desde el archivo .env (ver .env.example).
 * Llevan el prefijo NEXT_PUBLIC_ porque Next los escribe dentro de la página
 * al hacer `npm run build`: si cambiás el .env, tenés que volver a compilar.
 *
 * Mientras un valor esté vacío, la función que depende de él queda
 * desactivada sin romper la página (no se carga el Pixel, no se muestra el
 * calendario, etc.).
 *
 * Los secretos (MongoDB, panel admin) NO van acá: este archivo llega al navegador.
 *
 * Importante: cada variable se lee con su nombre completo escrito
 * (process.env.NEXT_PUBLIC_...). Next solo reemplaza lecturas literales.
 */
export const config = {
  /** Número en formato internacional, solo dígitos. Ej.: "50688887777" */
  WHATSAPP_NUMBER: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, ""),

  /** Calendario opcional de /gracias (Calendly o Cal.com). */
  CALENDAR_URL: process.env.NEXT_PUBLIC_CALENDAR_URL || "https://calendly.com/ventalycr",

  /** ID del Meta Pixel. Ej.: "123456789012345" */
  PIXEL_ID: process.env.NEXT_PUBLIC_PIXEL_ID ?? "",

  /** ID de medición de Google Analytics 4. Ej.: "G-XXXXXXXXXX" */
  GA4_ID: process.env.NEXT_PUBLIC_GA4_ID ?? "",

  /** Redes y contacto */
  INSTAGRAM_URL: process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? "",
  FACEBOOK_URL: process.env.NEXT_PUBLIC_FACEBOOK_URL ?? "",
  EMAIL: process.env.NEXT_PUBLIC_EMAIL ?? "",

  /**
   * Dominio público del sitio, sin barra final. Lo necesitan Open Graph y
   * Twitter card para armar la URL absoluta de la imagen al compartir.
   */
  SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || "https://ventalycr.com",
};

/** Enlace a WhatsApp, con mensaje opcional ya escrito. */
export function waLink(text?: string): string {
  const base = `https://wa.me/${config.WHATSAPP_NUMBER}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
