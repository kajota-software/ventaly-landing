import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CheckIcon } from "@/components/Icons";
import { Resultado } from "@/components/Resultado";
import { taller } from "@/content/taller";
import { waLink } from "@/site.config";

export const metadata: Metadata = {
  title: "Tu diagnóstico · Ventaly",
  robots: { index: false, follow: false },
};

export default function GraciasTaller() {
  return (
    <>
      <Header ctaHref="/#diagnostico" />
      <main className="page">
        <div className="container">
          <Resultado califica={false} />
          <section className="taller" aria-labelledby="taller-titulo">
            <p className="eyebrow muted">Tu siguiente paso</p>
            <h2 id="taller-titulo" className="h2">
              Lo que mejor te sirve hoy es el taller 1:1.
            </h2>
            <p className="body-lg page__lead">
              En 3 sesiones con nosotros dejás lista la base para vender por WhatsApp, con la
              inversión que tenés hoy.
            </p>
            <ol className="taller__cards">
              {taller.sesiones.map((s, i) => (
                <li key={s.titulo} className="taller__card">
                  <p className="eyebrow muted">Sesión {i + 1}</p>
                  <h3 className="h3">{s.titulo}</h3>
                  <ul>
                    {s.puntos.map((p) => (
                      <li key={p}>
                        <CheckIcon size={16} />
                        {p}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
            <p className="taller__precio">
              <span>Desde</span> <strong>{taller.precio}</strong> <span>por las 3 sesiones</span>
            </p>
            <p className="small muted taller__nota">({taller.nota})</p>
          </section>
          <div className="page__actions">
            <a
              className="btn btn--primary"
              href={waLink("Hola, quiero info del taller 1:1")}
              target="_blank"
              rel="noopener noreferrer"
            >
              Pedir info del taller
            </a>
            <p className="small muted">O esperá nuestro mensaje: te escribimos al número que registraste.</p>
          </div>
        </div>
      </main>
      <Footer directo />
    </>
  );
}
