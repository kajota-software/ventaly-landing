const GUARANTEES = [
  {
    name: "Garantía de estrategia.",
    text: "Antes de lanzar te mostramos el mensaje, los guiones y la página. Si algo no te convence, te hacemos 2 rondas de cambios extra sin costo, hasta que quede como lo necesitás.",
    note: "Los cambios se enfocan en diseño y recursos visuales. El mensaje sale del dolor de tus clientes y se define antes de diseñar. Toda propuesta de cambio la analizamos según tu mercado, tus clientes y lo que les duele.",
  },
  {
    name: "Garantía de resultados.",
    text: "Si en los primeros 30 días no llegan los clientes potenciales que acordamos, seguimos trabajando sin cobrarte la mensualidad hasta lograrlo. Solo pagás la publicidad.",
    note: "",
  },
];

export function Guarantee() {
  return (
    <section className="section" aria-labelledby="garantia-title">
      <div className="container">
        <div className="section__head section__head--center">
          <h2 id="garantia-title" className="h2" data-reveal>
            Dos garantías para empezar con confianza.
          </h2>
        </div>
        <div className="guarantees">
          {GUARANTEES.map((g, i) => (
            <div
              key={g.name}
              className="guarantee"
              data-reveal
              style={{ ["--delay" as string]: `${i * 100}ms` }}
            >
              <span className="eyebrow muted">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="h3">{g.name}</h3>
              <p>{g.text}</p>
              {g.note && <p className="small guarantee__note">{g.note}</p>}
            </div>
          ))}
        </div>
        <p className="small muted guarantees__fine" data-reveal>
          Aplica si invertís la publicidad acordada, aprobás el material en 48 horas y
          respondés a los interesados el mismo día. Garantizamos clientes potenciales
          calificados, no ventas.
        </p>
        <div className="section__cta section__cta--center" data-reveal>
          <a href="#diagnostico" className="btn btn--primary">
            Quiero mi diagnóstico gratis
          </a>
        </div>
      </div>
    </section>
  );
}
