import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CalendarEmbed } from "@/components/CalendarEmbed";
import { config, waLink } from "@/site.config";

export const metadata: Metadata = {
  title: config.CALENDAR_URL ? "Elegí tu horario · Ventaly" : "Gracias · Ventaly",
  robots: { index: false, follow: false },
};

export default function Gracias() {
  return (
    <>
      <Header ctaHref="/#diagnostico" />
      <main className="page">
        <div className="container">
          {config.CALENDAR_URL ? (
            <>
              <p className="eyebrow muted" style={{ marginBottom: 20 }}>Paso 2 de 2</p>
              <h1 className="h2" style={{ maxWidth: 720 }}>Listo. Ahora elegí tu horario.</h1>
              <CalendarEmbed />
              <div className="video-slot">
                <p className="eyebrow">Antes de la llamada</p>
                {/* Reemplazar por el video corto (ver README / lista de pendientes). */}
                <div className="placeholder">
                  <p className="h3">Video corto</p>
                  <p className="small muted">Espacio reservado para el video de bienvenida.</p>
                </div>
              </div>
            </>
          ) : (
            // Sin calendario configurado, la cita se coordina por WhatsApp.
            <>
              <h1 className="h2" style={{ maxWidth: 720 }}>
                Listo. Te escribimos por WhatsApp.
              </h1>
              <p className="page__lead body-lg">
                Vamos a coordinar con vos el día y la hora de tu diagnóstico gratis. Si querés
                adelantarte, escribinos ahora.
              </p>
              <a
                className="btn btn--primary"
                style={{ marginTop: 32 }}
                href={waLink("Hola, ya llené el formulario y quiero agendar mi diagnóstico")}
                target="_blank"
                rel="noopener noreferrer"
              >
                Agendar por WhatsApp
              </a>
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
