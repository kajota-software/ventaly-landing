"use client";

import { useSyncExternalStore } from "react";
import { diagnosticar, leerRespuestas, type Diagnostico } from "@/content/diagnostico";
import { CheckIcon } from "./Icons";

const sinCambios = () => () => {};

function leer(crudo: string): Diagnostico | null {
  try {
    return diagnosticar(JSON.parse(crudo));
  } catch {
    return null;
  }
}

/** Diagnóstico de quien acaba de llenar el formulario. Si entró directo, sale el título general. */
export function Resultado({ califica }: { califica: boolean }) {
  // null: todavía en el HTML estático, sin saber si hay respuestas.
  const crudo = useSyncExternalStore<string | null>(sinCambios, leerRespuestas, () => null);
  if (crudo === null) return <div className="resultado--espera" />;

  const d = leer(crudo);
  if (!d) {
    return (
      <>
        <h1 className="h2">Listo. Ya tenemos tus respuestas.</h1>
        <p className="page__lead body-lg">Vamos a revisar tu caso y te escribimos por WhatsApp.</p>
      </>
    );
  }

  return (
    <div className="resultado">
      <p className="eyebrow muted">Resultado</p>
      <h1 className="h2">{d.nombre}, este es tu diagnóstico.</h1>
      <p className="page__lead body-lg">Según lo que respondiste de {d.negocio}.</p>

      <div className="resultado__claves">
        <section className="resultado__numero">
          <h2 className="small">Tu número clave</h2>
          <p className="resultado__cifra">{d.ventas.cantidad}</p>
          <p>{d.ventas.detalle}</p>
        </section>
        <section className="resultado__prioridad">
          <h2 className="small muted">Por dónde empezar</h2>
          <p className="h3">{d.prioridad.titulo}</p>
          <p>{d.prioridad.texto}</p>
        </section>
      </div>

      <h2 className="h3 resultado__titulo">Cómo está tu negocio hoy</h2>
      <ul className="resultado__areas">
        {d.areas.map((a) => (
          <li key={a.titulo}>
            <div>
              <h3>{a.titulo}</h3>
              <p>{a.texto}</p>
            </div>
            <span className="resultado__estado" data-bien={a.bien}>
              {a.bien && <CheckIcon size={14} />}
              {a.bien ? "A favor" : "Por mejorar"}
            </span>
          </li>
        ))}
      </ul>

      <h2 className="h3 resultado__titulo">Lo que nos contaste</h2>
      <dl className="resultado__resumen">
        {d.resumen.map((x) => (
          <div key={x.titulo}>
            <dt>{x.titulo}</dt>
            <dd>{x.valor}</dd>
          </div>
        ))}
      </dl>

      {califica && (
        <div className="resultado__cierre">
          <h2 className="h2">Sí te podemos ayudar.</h2>
          <p className="page__lead body-lg">
            Vamos a analizar tus datos y te contactamos por WhatsApp al número que registraste:{" "}
            <strong>{d.whatsapp}</strong>.
          </p>
        </div>
      )}
    </div>
  );
}
