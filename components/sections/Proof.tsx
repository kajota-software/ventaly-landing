/* eslint-disable @next/next/no-img-element */
import { casos } from "@/content/casos";
import { testimonials } from "@/content/testimonials";

export function Proof() {
  return (
    <section className="section dark proof" aria-labelledby="prueba-title">
      <div className="container">
        <p className="eyebrow" data-reveal>Casos reales</p>
        <h2 id="prueba-title" className="h2" data-reveal style={{ maxWidth: 760 }}>
          Un sistema probado antes de ofrecerse.
        </h2>
        <ul className="casos">
          {casos.map((c) => (
            <li key={c.nombre} className="caso" data-reveal>
              <img
                src={c.logo.src}
                alt=""
                width={c.logo.width}
                height={c.logo.height}
                loading="lazy"
                className="caso__logo"
              />
              <h3 className="h3">{c.nombre}</h3>
              <p className="small caso__tipo">{c.tipo}</p>
              <p className="caso__texto">{c.texto}</p>
              <a className="caso__link" href={c.url} target="_blank" rel="noopener noreferrer">
                Ver la web<span className="sr-only"> de {c.nombre} (se abre en otra pestaña)</span>
                <span aria-hidden="true"> ↗</span>
              </a>
            </li>
          ))}
        </ul>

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
