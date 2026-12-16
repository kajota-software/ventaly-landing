import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CalendarEmbed } from "@/components/CalendarEmbed";
import { Resultado } from "@/components/Resultado";
import { config, waLink } from "@/site.config";

export const metadata: Metadata = {
  title: "Tu diagnóstico · Ventaly",
  robots: { index: false, follow: false },
};

export default function Gracias() {
  return (
    <>
      <Header ctaHref="/#diagnostico" />
      <main className="page">
        <div className="container">
          <Resultado califica />
          <div className="page__actions">
            <a
              className="btn btn--primary"
              href={waLink("Hola, ya llené el formulario del diagnóstico gratis.")}
              target="_blank"
              rel="noopener noreferrer"
            >
              Escribir ahora por WhatsApp
            </a>
          </div>
          {config.CALENDAR_URL && (
            <section className="page__calendario" aria-labelledby="calendario-titulo">
              <h2 id="calendario-titulo" className="h3">
                ¿Preferís elegir la hora vos?
              </h2>
              <p className="page__nota">Escogé el espacio que mejor te sirva. Es opcional.</p>
              <CalendarEmbed />
            </section>
          )}
        </div>
      </main>
      <Footer directo />
    </>
  );
}
