const GROUPS = [
  {
    label: "Cuando te escriben mucho",
    items: [
      "Te escriben “¿precio?” y desaparecen.",
      "Pasás el día respondiendo a gente que no está lista para comprar.",
      "Tu página o tu Instagram no explican bien lo que hacés ni por qué escogerte.",
    ],
  },
  {
    label: "Cuando no te escribe nadie",
    items: [
      "Publicás, pagás anuncios y el WhatsApp sigue en silencio.",
      "Dependés de que alguien te recomiende.",
      "Ya invertiste en publicidad y no sabés cuántos clientes te trajo.",
    ],
  },
];

export function Problem() {
  return (
    <section className="section section--soft" aria-labelledby="problema-title">
      <div className="container">
        <div className="section__head">
          <h2 id="problema-title" className="h2" data-reveal>
            Mucho mensaje, pocos clientes. O cero mensajes, cero clientes.
          </h2>
        </div>
        <div className="problem__groups">
          {GROUPS.map((g) => (
            <div key={g.label}>
              <p className="eyebrow muted problem__label" data-reveal>
                {g.label}
              </p>
              <ul className="statements">
                {g.items.map((s) => (
                  <li key={s} data-reveal>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="body-lg problem__close" data-reveal>
          El problema no es la publicidad.{" "}
          <strong>
            En los dos casos falta lo mismo: atraer a la persona correcta y explicarle todo
            antes de que llegue a tu WhatsApp.
          </strong>
        </p>
      </div>
    </section>
  );
}
