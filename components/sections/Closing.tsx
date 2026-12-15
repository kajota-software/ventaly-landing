import { LeadForm } from "../LeadForm";

export function Closing() {
  return (
    <section id="diagnostico" className="section section--soft" aria-labelledby="cierre-title">
      <div className="container">
        <div className="closing__head">
          <h2 id="cierre-title" className="display" data-reveal>
            Más clientes. Menos curiosos.
          </h2>
          <p className="body-lg" data-reveal>
            Agendá 20 minutos y te decimos si podemos ayudarte, cuántos clientes potenciales
            esperar y cuánto costaría.
          </p>
        </div>
        <div className="form-card" data-reveal>
          <LeadForm />
        </div>
      </div>
    </section>
  );
}
