import { CheckIcon, CrossIcon } from "../Icons";
import { waLink } from "@/site.config";

const YES = [
  "Tu negocio ya vende y tus clientes te recomiendan.",
  "Vendés o agendás por WhatsApp.",
  "Podés atender más clientes de los que tenés.",
  "Querés números claros, no likes.",
];
const NO = [
  "Todavía estás validando qué vender.",
  "No tenés quién responda los mensajes.",
  "No podés invertir en anuncios todos los meses.",
  "Buscás resultados sin grabar ni un video.",
];

export function Fit() {
  return (
    <section className="section" aria-labelledby="fit-title" style={{ paddingTop: 0 }}>
      <div className="container">
        <div className="section__head">
          <h2 id="fit-title" className="h2" data-reveal>
            Para quién es. Y para quién no.
          </h2>
        </div>
        <div className="fit">
          <div className="fit__col" data-reveal>
            <h3 className="h3">Es para vos si…</h3>
            <ul>
              {YES.map((t) => (
                <li key={t}>
                  <CheckIcon />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="fit__col fit__col--no" data-reveal style={{ ["--delay" as string]: "100ms" }}>
            <h3 className="h3">No es para vos si…</h3>
            <ul>
              {NO.map((t) => (
                <li key={t}>
                  <CrossIcon />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
            <div className="fit__alt">
              <p className="h3">Entonces te sirve el taller 1:1.</p>
              <p>
                En 3 sesiones con nosotros armás tu mensaje, tu oferta y tus primeros anuncios con
                lo que tenés hoy. Cuando tu negocio esté listo, damos el siguiente paso.
              </p>
              <a
                className="link"
                href={waLink("Hola, quiero info del taller 1:1")}
                data-wa="taller"
                target="_blank"
                rel="noopener noreferrer"
              >
                Preguntar por el taller
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
