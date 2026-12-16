import { ChatMockup } from "../ChatMockup";

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="container hero__grid">
        <div className="hero__copy">
          <p className="eyebrow">Clientes potenciales calificados</p>
          <h1 id="hero-title" className="display hero__title">
            Clientes listos para comprar en tu WhatsApp. No curiosos.
          </h1>
          <p className="body-lg hero__sub">
            Armamos todo el camino: anuncios en Facebook e Instagram que atraen, una página que
            explica y filtra, y seguimiento para quien no escribió. A tu WhatsApp solo llega gente interesada.
          </p>
          <div className="hero__cta">
            <a href="#diagnostico" className="btn btn--primary">
              Quiero mi diagnóstico gratis
            </a>
          </div>
          <p className="small muted hero__note">
            Para negocios de Costa Rica · 1 negocio por rubro y zona · Cuentas a tu nombre
          </p>
        </div>
        <div className="hero__visual">
          <ChatMockup />
        </div>
      </div>
    </section>
  );
}
