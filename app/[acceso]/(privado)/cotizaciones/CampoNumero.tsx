"use client";

import { useId, useState } from "react";

const mostrar = (n: number | undefined, decimales: boolean) =>
  n === undefined
    ? ""
    : decimales
      ? String(n).replace(".", ",")
      : String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

function leer(t: string, decimales: boolean): number | undefined {
  const limpio = decimales ? t.replace(",", ".").replace(/[^\d.]/g, "") : t.replace(/\D/g, "");
  const n = limpio === "" ? NaN : Number(limpio);
  return Number.isFinite(n) ? n : undefined;
}

/** Número con puntos de miles. Mientras se escribe, respeta lo escrito. */
export function CampoNumero({
  label,
  valor,
  onCambio,
  decimales = false,
  oculta = false,
  ayuda,
}: {
  label: string;
  valor: number | undefined;
  onCambio: (n: number | undefined) => void;
  decimales?: boolean;
  /** La etiqueta se lee, pero no se ve: para filas con encabezado. */
  oculta?: boolean;
  ayuda?: string;
}) {
  const id = useId();
  const [escrito, setEscrito] = useState<string | null>(null);
  return (
    <div className="field">
      <label className={oculta ? "sr-only" : "field__label"} htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="field__input num"
        inputMode={decimales ? "decimal" : "numeric"}
        autoComplete="off"
        value={escrito ?? mostrar(valor, decimales)}
        onChange={(e) => {
          setEscrito(e.target.value);
          onCambio(leer(e.target.value, decimales));
        }}
        onBlur={() => setEscrito(null)}
      />
      {ayuda && <p className="field__ayuda">{ayuda}</p>}
    </div>
  );
}

export function CampoTexto({
  label,
  valor,
  onCambio,
  filas,
  max = 200,
  oculta = false,
  ayuda,
}: {
  label: string;
  valor: string;
  onCambio: (v: string) => void;
  filas?: number;
  max?: number;
  oculta?: boolean;
  ayuda?: string;
}) {
  const id = useId();
  const comun = {
    id,
    className: "field__input",
    value: valor,
    maxLength: max,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onCambio(e.target.value),
  };
  return (
    <div className={filas ? "field field--ancho" : "field"}>
      <label className={oculta ? "sr-only" : "field__label"} htmlFor={id}>
        {label}
      </label>
      {filas ? <textarea {...comun} rows={filas} /> : <input {...comun} autoComplete="off" />}
      {ayuda && <p className="field__ayuda">{ayuda}</p>}
    </div>
  );
}
