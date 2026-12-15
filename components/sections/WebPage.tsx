const FACTS = ["Carga en menos de 2 s", "Pensada para celular", "Medición desde el día uno"];

/** Mockup genérico de la página de un negocio, en HTML/CSS. Sin marcas reales. */
function BrowserMockup() {
  return (
    <div className="browser" aria-hidden="true" data-play-in-view>
      <div className="browser__bar">
        <span className="browser__dots">
          <i />
          <i />
          <i />
        </span>
        <span className="browser__url">tunegocio.cr</span>
      </div>
      <div className="browser__viewport">
        <div className="bp">
          <div className="bp__nav">
            <span className="bar bar--dark" style={{ width: 56 }} />
            <span className="bp__navlinks">
              <span className="bar" style={{ width: 34 }} />
              <span className="bar" style={{ width: 34 }} />
              <span className="bar" style={{ width: 34 }} />
            </span>
            <span className="bp__pill bp__pill--sm" />
          </div>

          <div className="bp__block bp__hero">
            <span className="bp__tag">Qué hacemos</span>
            <span className="bar bar--title" style={{ width: "86%" }} />
            <span className="bar bar--title" style={{ width: "58%" }} />
            <span className="bar" style={{ width: "92%" }} />
            <span className="bar" style={{ width: "70%" }} />
            <span className="bp__pill">Agendá tu cita</span>
          </div>

          <div className="bp__media" />

          <div className="bp__block">
            <span className="bp__tag">Para quién es</span>
            {[80, 66, 74].map((w) => (
              <span key={w} className="bp__row">
                <span className="bp__check" />
                <span className="bar" style={{ width: `${w}%` }} />
              </span>
            ))}
          </div>

          <div className="bp__block">
            <span className="bp__tag">Precios desde</span>
            <div className="bp__cards">
              {[0, 1, 2].map((i) => (
                <div key={i} className="bp__card">
                  <span className="bar bar--dark" style={{ width: "60%" }} />
                  <span className="bar bar--title" style={{ width: "80%" }} />
                  <span className="bar" style={{ width: "90%" }} />
                  <span className="bar" style={{ width: "70%" }} />
                </div>
              ))}
            </div>
          </div>

          <div className="bp__block">
            <span className="bp__tag">Testimonios</span>
            <div className="bp__cards bp__cards--2">
              {[0, 1].map((i) => (
                <div key={i} className="bp__card">
                  <span className="bp__avatar" />
                  <span className="bar" style={{ width: "95%" }} />
                  <span className="bar" style={{ width: "75%" }} />
                </div>
              ))}
            </div>
          </div>

          <div className="bp__block">
            <span className="bp__tag">Preguntas frecuentes</span>
            {[72, 60, 80].map((w) => (
              <span key={w} className="bp__faq">
                <span className="bar" style={{ width: `${w}%` }} />
                <span className="bp__plus" />
              </span>
            ))}
          </div>

          <div className="bp__block">
            <span className="bp__tag">Formulario</span>
            <span className="bp__field" />
            <span className="bp__field" />
            <span className="bp__chips">
              <i />
              <i />
              <i />
            </span>
            <span className="bp__pill bp__pill--full">Enviar</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function WebPage() {
  return (
    <section className="section" aria-labelledby="web-title">
      <div className="container">
        <div className="web__grid">
          <div className="web__copy">
            <h2 id="web-title" className="h2" data-reveal>
              Una página que vende por vos.
            </h2>
            <p className="body-lg web__text" data-reveal>
              La mayoría de los negocios manda la publicidad a un perfil de Instagram o a un
              WhatsApp vacío. Nosotros diseñamos tu página: qué hacés, para quién, precios o
              rangos, preguntas frecuentes, testimonios y un formulario que filtra. Rápida,
              clara y hecha para celular.
            </p>
          </div>
          <div className="web__visual" data-reveal>
            <BrowserMockup />
          </div>
        </div>
        <ul className="facts" data-reveal>
          {FACTS.map((f) => (
            <li key={f} className="eyebrow">
              {f}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
