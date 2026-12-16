"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon } from "./Icons";

const MS_POR_PASO = 950;
const PASOS = 4;
/** Lo mínimo que se muestra la carga, para que se alcance a leer. */
export const MS_CARGA = MS_POR_PASO * PASOS;

/** Mientras se guarda el formulario y se arma el resultado. */
export function CargaDiagnostico({ rubro, provincia }: { rubro: string; provincia: string }) {
  const [paso, setPaso] = useState(0);
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    titulo.current?.focus({ preventScroll: true });
    // El último mensaje se queda girando hasta que el servidor responda.
    const id = setInterval(() => setPaso((p) => Math.min(p + 1, PASOS - 1)), MS_POR_PASO);
    return () => clearInterval(id);
  }, []);

  const mensajes = [
    "Guardando tus respuestas",
    rubro === "Otro" ? `Revisando tu negocio en ${provincia}` : `Revisando tu negocio: ${rubro}, ${provincia}`,
    "Calculando cuántas ventas necesitás",
    "Preparando tu diagnóstico",
  ];

  return (
    <div className="carga">
      <h3 className="h3" tabIndex={-1} ref={titulo}>
        Estamos armando tu diagnóstico
      </h3>
      <div className="form__bar" aria-hidden="true">
        <span style={{ transform: `scaleX(${(paso + 1) / (PASOS + 0.4)})` }} />
      </div>
      <ul aria-hidden="true">
        {mensajes.map((m, i) => (
          <li key={m} data-estado={i < paso ? "listo" : i === paso ? "actual" : "espera"}>
            <span className="carga__icono">{i < paso && <CheckIcon size={16} />}</span>
            {m}
          </li>
        ))}
      </ul>
      <p className="sr-only" role="status">
        {mensajes[paso]}
      </p>
    </div>
  );
}
