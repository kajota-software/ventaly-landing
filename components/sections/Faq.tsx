const QUESTIONS = [
  {
    q: "¿Cómo consigo más clientes para mi negocio?",
    a: "Con tres cosas: que la persona correcta te vea, que entienda qué ofrecés antes de escribirte y que le des seguimiento si no compra de una vez. Eso es lo que armamos en Ventaly, para negocios de todo Costa Rica.",
  },
  {
    q: "¿Por qué no mandan los anuncios directo a WhatsApp?",
    a: "Porque llenan tu WhatsApp de curiosos. Primero la persona ve tu página, entiende qué ofrecés y responde unas preguntas. Así te escribe quien de verdad está interesado.",
  },
  {
    q: "¿Cuánto cuesta la publicidad en Facebook e Instagram?",
    a: "Depende de tu negocio. Lo mínimo con lo que trabajamos son ₡200.000 al mes, que pagás directo a Facebook con tu tarjeta.",
  },
  {
    q: "¿Tengo que grabar videos?",
    a: "Sí, pero con guiones listos e ideas claras. No necesitás equipo profesional.",
  },
  {
    q: "¿En cuánto tiempo veo resultados?",
    a: "La página y las campañas quedan listas en unos 10 días. Después, los primeros 30 días sirven para medir y ajustar.",
  },
  {
    q: "¿Ustedes responden mis mensajes?",
    a: "No. Te damos las respuestas y el seguimiento listos para que tu equipo cierre. Si recibís mucho volumen, te recomendamos una herramienta para automatizarlo.",
  },
  {
    q: "¿Hay contrato de permanencia?",
    a: "Tres meses mínimos. Después, mes a mes.",
  },
  {
    q: "¿Las cuentas quedan a mi nombre?",
    a: "Sí. Tu página, tu Facebook y tu tarjeta. Si te vas, te lo llevás todo.",
  },
];

export function Faq() {
  return (
    <section className="section" aria-labelledby="faq-title">
      <div className="container">
        <div className="section__head">
          <h2 id="faq-title" className="h2" data-reveal>
            Preguntas frecuentes
          </h2>
        </div>
        <div className="faq" data-reveal>
          {QUESTIONS.map((item) => (
            <details key={item.q}>
              <summary>
                <span>{item.q}</span>
                <span className="faq__icon" aria-hidden="true" />
              </summary>
              <p className="faq__answer">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
