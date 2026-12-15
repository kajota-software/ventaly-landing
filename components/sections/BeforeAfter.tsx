const ROWS = [
  [
    "Anuncios que mandan a cualquiera al WhatsApp",
    "Anuncios que llevan a una página que explica y filtra",
  ],
  [
    "50 mensajes de curiosos",
    "Menos mensajes, de gente que ya sabe qué querés venderle",
  ],
  [
    "Quien no escribió se olvida de vos",
    "Le volvés a aparecer con testimonios y respuestas a sus dudas",
  ],
  [
    "No sabés si la publicidad funciona",
    "Sabés cuánto te cuesta cada cliente potencial",
  ],
  [
    "Clientes antiguos que nunca volvieron",
    "Una campaña para traerlos de vuelta",
  ],
];

function Arrow() {
  return (
    <svg
      className="ba__arrow"
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}

export function BeforeAfter() {
  return (
    <section className="section" aria-labelledby="ba-title">
      <div className="container">
        <div className="section__head">
          <h2 id="ba-title" className="h2" data-reveal>
            Lo que cambia con un sistema.
          </h2>
        </div>
        <div className="ba">
          <div className="ba__head" aria-hidden="true">
            <p className="h3 muted">Sin sistema</p>
            <span />
            <p className="h3">Con Ventaly</p>
          </div>
          <ul className="ba__rows">
            {ROWS.map(([before, after]) => (
              <li key={before} className="ba__row" data-reveal>
                <p className="ba__cell ba__cell--before">
                  <span className="ba__label eyebrow">Sin sistema</span>
                  {before}
                </p>
                <Arrow />
                <p className="ba__cell ba__cell--after">
                  <span className="ba__label eyebrow">Con Ventaly</span>
                  {after}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
