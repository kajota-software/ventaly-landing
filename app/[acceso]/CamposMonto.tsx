"use client";

import { useState } from "react";
import type { Moneda } from "@/lib/dinero";

/** Monto + moneda. El tipo de cambio se pide solo si el pago es en dólares. */
export function CamposMonto({
  label = "Monto",
  name = "monto",
  monto = "",
  moneda: inicial = "CRC",
  tipoCambio = "",
  pedirCambio = true,
  requerido = true,
}: {
  label?: string;
  name?: string;
  monto?: string;
  moneda?: Moneda;
  tipoCambio?: string;
  pedirCambio?: boolean;
  requerido?: boolean;
}) {
  const [moneda, setMoneda] = useState<string>(inicial);
  return (
    <>
      <div className="field">
        <label className="field__label" htmlFor={name}>
          {label}
        </label>
        <div className="monto">
          <select
            name="moneda"
            value={moneda}
            onChange={(e) => setMoneda(e.target.value)}
            className="field__input"
            aria-label="Moneda"
          >
            <option value="CRC">₡</option>
            <option value="USD">$</option>
          </select>
          <input
            id={name}
            name={name}
            className="field__input"
            inputMode="decimal"
            autoComplete="off"
            defaultValue={monto}
            placeholder={moneda === "USD" ? "20,00" : "150.000"}
            required={requerido}
          />
        </div>
      </div>
      {pedirCambio && moneda === "USD" && (
        <div className="field">
          <label className="field__label" htmlFor="tipo_cambio">
            Tipo de cambio (colones por dólar)
          </label>
          <input
            id="tipo_cambio"
            name="tipo_cambio"
            className="field__input"
            inputMode="decimal"
            autoComplete="off"
            defaultValue={tipoCambio}
            required
          />
        </div>
      )}
    </>
  );
}
