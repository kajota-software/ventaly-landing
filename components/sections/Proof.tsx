import { testimonials } from "@/content/testimonials";

export function Proof() {
  return (
    <section className="section dark proof" aria-labelledby="prueba-title">
      <div className="container">
        <p className="eyebrow" data-reveal>Caso real</p>
        <h2 id="prueba-title" className="h2" data-reveal style={{ maxWidth: 760 }}>
          Un sistema probado antes de ofrecerse.
        </h2>
        <p className="body-lg proof__text" data-reveal>
          El mismo sistema de anuncios, mensaje y WhatsApp que hoy trae clientes a{" "}
          <span className="proof__name">FitManage</span>, un software usado por
          entrenadores en todo Costa Rica.
        </p>

        {testimonials.length > 0 && (
          <ul className="testimonials" aria-label="Testimonios">
            {testimonials.map((t) => (
              <li key={t.business} data-reveal>
                <figure className="testimonial">
                  <video
                    src={t.video}
                    poster={t.poster}
                    controls
                    playsInline
                    preload="none"
                    aria-label={`Testimonio de ${t.business}`}
                  />
                  <figcaption>
                    <p className="h3" style={{ fontSize: 17 }}>{t.business}</p>
                    <blockquote>
                      <p>{t.quote}</p>
                    </blockquote>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
