"use client";

import { useEffect } from "react";
import { config } from "@/site.config";
import { track } from "@/lib/track";

/**
 * Calendario embebido. Dispara "Schedule" cuando la persona agenda,
 * si el proveedor avisa por postMessage (Calendly y Cal.com lo hacen).
 */
export function CalendarEmbed() {
  const url = config.CALENDAR_URL;

  useEffect(() => {
    if (!url) return;
    let sent = false;
    const onMessage = (e: MessageEvent) => {
      const d = e.data as { event?: string; type?: string; data?: { type?: string } } | undefined;
      if (!d || sent) return;
      const calendly = e.origin.includes("calendly.com") && d.event === "calendly.event_scheduled";
      const cal =
        e.origin.includes("cal.com") &&
        (d.type === "bookingSuccessful" || d.type === "bookingSuccessfulV2" || d.data?.type === "bookingSuccessful");
      if (calendly || cal) {
        sent = true;
        track("Schedule", { content_name: "diagnostico" });
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [url]);

  if (!url) return null;

  let src = url;
  try {
    const u = new URL(url);
    if (u.hostname.includes("calendly.com")) {
      u.searchParams.set("embed_type", "Inline");
      u.searchParams.set("embed_domain", typeof window === "undefined" ? "" : window.location.hostname);
      u.searchParams.set("hide_gdpr_banner", "1");
    }
    if (u.hostname.includes("cal.com")) u.searchParams.set("embed", "true");
    src = u.toString();
  } catch {
    /* URL inválida: se usa tal cual */
  }

  return (
    <div className="embed">
      <iframe src={src} title="Calendario para agendar el diagnóstico" loading="lazy" />
    </div>
  );
}
