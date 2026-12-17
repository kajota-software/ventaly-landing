"use client";

import type { Extra, Tarea } from "@/lib/cotizaciones/cotizacion-calculo";
import { CampoNumero, CampoTexto } from "./CampoNumero";

export const idNuevo = () => `nueva-${Date.now().toString(36)}`;

const cambiar = <T extends { id: string }>(xs: T[], id: string, cambios: Partial<T>) =>
  xs.map((x) => (x.id === id ? { ...x, ...cambios } : x));

/** Tareas de una etapa. Con `completas` se edita todo (Ajustes); si no, solo lo de esta cotización. */
export function Tareas({
  etapa,
  tareas,
  onCambio,
  completas = false,
}: {
  etapa: Tarea["etapa"];
  tareas: Tarea[];
  onCambio: (t: Tarea[]) => void;
  completas?: boolean;
}) {
  return (
    <>
      <ul className="renglones">
        {tareas
          .filter((t) => t.etapa === etapa)
          .map((t) => {
            const editable = completas || t.id.startsWith("nueva-");
            return (
              <li key={t.id} className="renglon" data-apagado={t.cantidad === 0 || undefined}>
                <div className="renglon__nombre">
                  {editable ? (
                    <>
                      <CampoTexto
                        label="Tarea"
                        valor={t.nombre}
                        max={120}
                        onCambio={(nombre) => onCambio(cambiar(tareas, t.id, { nombre }))}
                      />
                      <CampoTexto
                        label="Texto para el cliente"
                        valor={t.texto_cliente}
                        ayuda={completas ? undefined : "Vacío: no sale en el PDF."}
                        onCambio={(texto_cliente) => onCambio(cambiar(tareas, t.id, { texto_cliente }))}
                      />
                    </>
                  ) : (
                    <span>{t.nombre}</span>
                  )}
                </div>
                <div className="renglon__numeros">
                  <CampoNumero
                    label="Cantidad"
                    valor={t.cantidad}
                    onCambio={(n) => onCambio(cambiar(tareas, t.id, { cantidad: n ?? 0 }))}
                  />
                  <CampoNumero
                    label="Horas c/u"
                    decimales
                    valor={t.horas}
                    onCambio={(n) => onCambio(cambiar(tareas, t.id, { horas: n ?? 0 }))}
                  />
                </div>
                {editable && (
                  <button
                    type="button"
                    className="borrar"
                    onClick={() => onCambio(tareas.filter((x) => x.id !== t.id))}
                  >
                    Quitar
                  </button>
                )}
              </li>
            );
          })}
      </ul>
      <button
        type="button"
        className="filtro"
        onClick={() =>
          onCambio([...tareas, { id: idNuevo(), etapa, nombre: "", horas: 1, cantidad: 1, texto_cliente: "" }])
        }
      >
        Agregar tarea
      </button>
    </>
  );
}

export function Extras({
  extras,
  onCambio,
}: {
  extras: Extra[];
  onCambio: (x: Extra[]) => void;
}) {
  if (extras.length === 0) return null;
  return (
    <ul className="renglones">
      {extras.map((x) => (
        <li key={x.id} className="renglon">
          <div className="renglon__nombre">
            <CampoTexto
              label="Extra"
              valor={x.nombre}
              max={120}
              onCambio={(nombre) => onCambio(cambiar(extras, x.id, { nombre }))}
            />
            <CampoTexto
              label="Detalle (opcional)"
              valor={x.detalle ?? ""}
              max={120}
              onCambio={(detalle) => onCambio(cambiar(extras, x.id, { detalle }))}
            />
          </div>
          <div className="renglon__numeros">
            <label className="field">
              <span className="field__label">Cobro</span>
              <select
                className="field__input"
                value={x.cobro}
                onChange={(e) =>
                  onCambio(cambiar(extras, x.id, { cobro: e.target.value === "mensual" ? "mensual" : "unico" }))
                }
              >
                <option value="unico">Una vez</option>
                <option value="mensual">Cada mes</option>
              </select>
            </label>
            <CampoNumero
              label="Cantidad"
              valor={x.cantidad}
              onCambio={(n) => onCambio(cambiar(extras, x.id, { cantidad: n ?? 0 }))}
            />
            <CampoNumero
              label={(x.cuotas ?? 1) > 1 && x.cobro === "unico" ? "Precio total" : "Precio c/u"}
              valor={x.precio}
              onCambio={(n) => onCambio(cambiar(extras, x.id, { precio: n ?? 0 }))}
            />
            {x.cobro === "unico" && (
              <CampoNumero
                label="Cuotas"
                valor={x.cuotas ?? 1}
                onCambio={(n) => onCambio(cambiar(extras, x.id, { cuotas: n || 1 }))}
              />
            )}
          </div>
          <button
            type="button"
            className="borrar"
            onClick={() => onCambio(extras.filter((y) => y.id !== x.id))}
          >
            Quitar
          </button>
        </li>
      ))}
    </ul>
  );
}
