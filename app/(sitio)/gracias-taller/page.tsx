import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { waLink } from "@/site.config";

export const metadata: Metadata = {
  title: "Gracias · Ventaly",
  robots: { index: false, follow: false },
};

export default function GraciasTaller() {
  return (
    <>
      <Header ctaHref="/#diagnostico" />
      <main className="page">
        <div className="container">
          <h1 className="h2" style={{ maxWidth: 720 }}>
            Gracias. Te escribimos por WhatsApp.
          </h1>
          <p className="body-lg page__lead">
            Revisamos tus respuestas. Por ahora, lo que mejor te sirve es nuestro taller 1:1
            de marketing: en 3 sesiones con nosotros armás tu mensaje, tu oferta y tus
            primeros anuncios con la inversión que tenés hoy.
          </p>
          <div className="page__actions">
            <a
              className="btn btn--primary"
              href={waLink("Hola, quiero info del taller 1:1")}
              target="_blank"
              rel="noopener noreferrer"
            >
              Pedir info del taller
            </a>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
