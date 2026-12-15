import { CheckIcon } from "../Icons";

const ITEMS = [
  {
    name: "Mapa de Mensaje.",
    text: "Investigamos a tus clientes y definimos qué decir para que te escojan.",
  },
  {
    name: "Página Filtro.",
    text: "Tu página web con toda la información y un formulario que separa a los interesados de los curiosos.",
  },
  {
    name: "Anuncios con guion.",
    text: "Guiones e ideas de video, y campañas en Facebook e Instagram para tu zona.",
  },
  {
    name: "Campañas en 3 capas.",
    text: "Atraer a gente nueva, volver a mostrarte a quien no escribió y reactivar a clientes antiguos.",
  },
  {
    name: "Guion de cierre.",
    text: "Respuestas listas y seguimiento para que tu WhatsApp convierta.",
  },
  {
    name: "Reporte semanal.",
    text: "Cuánto invertiste, cuántos interesados llegaron y cuánto costó cada uno.",
  },
];

export function Includes() {
  return (
    <section className="section section--soft" aria-labelledby="incluye-title">
      <div className="container">
        <div className="section__head">
          <h2 id="incluye-title" className="h2" data-reveal>
            Todo el sistema, armado y funcionando.
          </h2>
        </div>
        <ul className="checklist">
          {ITEMS.map((item) => (
            <li key={item.name} data-reveal>
              <CheckIcon size={20} />
              <div>
                <h3 className="h3">{item.name}</h3>
                <p className="checklist__text">{item.text}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="section__cta" data-reveal>
          <a href="#diagnostico" className="btn btn--primary">
            Quiero mi diagnóstico gratis
          </a>
        </div>
      </div>
    </section>
  );
}
