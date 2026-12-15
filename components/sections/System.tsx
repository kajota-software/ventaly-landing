const STAGES = [
  { name: "Atraer", text: "Videos que nombran el problema de tu cliente ideal." },
  { name: "Filtrar", text: "Una página con toda la información y preguntas antes de escribirte." },
  {
    name: "Recordar",
    text: "Quien vio pero no escribió te vuelve a ver, con prueba y respuestas a sus dudas.",
  },
  {
    name: "Cerrar",
    text: "El interesado llega a tu WhatsApp y le respondés con un guion que lleva a la cita o la compra.",
  },
  { name: "Reactivar", text: "Tus clientes antiguos reciben una oferta para volver." },
];

/** Líneas que se estrechan de izquierda a derecha: el "filtro". */
function FilterArt() {
  const lines = Array.from({ length: 9 }, (_, i) => {
    const left = 8 + i * 13; // de 8 a 112
    const right = 60 + (left - 60) * 0.12; // casi todas convergen al centro
    const outer = i === 0 || i === 8;
    return (
      <line
        key={i}
        x1="0"
        y1={left}
        x2="1000"
        y2={right}
        stroke={outer ? "var(--ink)" : "var(--line-strong)"}
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />
    );
  });
  return (
    <svg
      className="filter__art"
      viewBox="0 0 1000 120"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {lines}
    </svg>
  );
}

export function System() {
  return (
    <section id="sistema" className="section section--soft" aria-labelledby="sistema-title">
      <div className="container">
        <div className="section__head">
          <p className="eyebrow" data-reveal>El método</p>
          <h2 id="sistema-title" className="h2" data-reveal>
            Embudo Filtro: de desconocido a cliente, en 5 pasos.
          </h2>
        </div>

        <div className="filter" data-reveal>
          <FilterArt />
          <div className="filter__body">
            <span className="filter__track" aria-hidden="true" />
            <span className="filter__fill" aria-hidden="true" />
            <ol className="filter__stages">
              {STAGES.map((s, i) => (
                <li key={s.name} className="filter__stage">
                  <span className="eyebrow muted">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="h3">{s.name}.</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <p className="body-lg filter__close" data-reveal>
          El embudo se hace angosto a propósito.{" "}
          <strong>Te escriben menos curiosos y más personas listas para comprar.</strong>
        </p>
        <div className="section__cta" data-reveal>
          <a href="#diagnostico" className="btn btn--primary">
            Quiero mi diagnóstico gratis
          </a>
        </div>
      </div>
    </section>
  );
}
