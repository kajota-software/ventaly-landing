"use client";

import { startTransition, useActionState, useState } from "react";
import type { ConfigCotizacion, ModoIva } from "@/lib/cotizaciones/cotizacion-calculo";
import type { AjustesCotizacion } from "@/lib/db";
import type { Resultado } from "@/lib/form";
import { guardarAjustes } from "../actions";
import { CampoNumero, CampoTexto } from "../CampoNumero";
import { Extras, idNuevo, Tareas } from "../Filas";

type Valores = Pick<AjustesCotizacion, "config" | "tareas" | "extras" | "textos">;
type Numerico = Exclude<keyof ConfigCotizacion, "iva_modo" | "fundador">;

const NUMEROS: { k: Numerico; label: string; ayuda?: string; decimales?: boolean }[] = [
  { k: "tarifa_hora", label: "Tarifa por hora", ayuda: "Con esta se cotiza." },
  { k: "piso_hora", label: "Piso por hora", ayuda: "Por debajo, no deja enviar." },
  { k: "meses_minimos", label: "Mínimo de meses" },
  { k: "arranque_pct", label: "Arranque (% del servicio)", decimales: true },
  { k: "redondeo_arranque", label: "Redondeo del arranque" },
  { k: "redondeo_mensual", label: "Redondeo de la mensualidad" },
  { k: "publicidad_minima", label: "Publicidad mínima al mes" },
  { k: "publicidad_incluida", label: "Publicidad incluida al mes", ayuda: "De aquí en adelante se cobra el %." },
  { k: "publicidad_pct_excedente", label: "% sobre la publicidad de más", decimales: true },
  { k: "vigencia_dias", label: "Días de vigencia" },
];
const FUNDADOR: { k: keyof ConfigCotizacion["fundador"]; label: string; decimales?: boolean }[] = [
  { k: "arranque", label: "Arranque" },
  { k: "mensual", label: "Mensualidad" },
  { k: "mensual_despues", label: "Mensualidad después del mínimo" },
  { k: "tope_horas", label: "Tope de horas", decimales: true },
  { k: "cupos", label: "Cupos" },
];
const IVA: { value: ModoIva; label: string }[] = [
  { value: "por_definir", label: "Por definir (no deja enviar)" },
  { value: "no_aplica", label: "No se cobra IVA" },
  { value: "sumar", label: "Sumarlo a los precios" },
  { value: "incluido", label: "Ya está incluido en los precios" },
];

const enPosicion = <T,>(xs: T[], i: number, x: T) => xs.map((y, j) => (j === i ? x : y));
const sin = <T,>(xs: T[], i: number) => xs.filter((_, j) => j !== i);

export function FormAjustes({ inicial }: { inicial: Valores }) {
  const [v, setV] = useState(inicial);
  const [resultado, guardar, pending] = useActionState(
    async (): Promise<Resultado> => guardarAjustes(v),
    null,
  );
  const config = (c: Partial<ConfigCotizacion>) => setV((x) => ({ ...x, config: { ...x.config, ...c } }));
  const textos = (t: Partial<Valores["textos"]>) => setV((x) => ({ ...x, textos: { ...x.textos, ...t } }));
  const { no_incluye, pasos, condiciones, forma_pago, firma } = v.textos;

  return (
    <form
      className="ficha ancho-medio ajustes"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(() => guardar());
      }}
    >
      <fieldset className="grupo">
        <legend>IVA</legend>
        <label className="field">
          <span className="field__label">Cómo se maneja</span>
          <select
            className="field__input"
            value={v.config.iva_modo}
            onChange={(e) => config({ iva_modo: e.target.value as ModoIva })}
          >
            {IVA.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <CampoNumero
          label="Porcentaje"
          decimales
          valor={v.config.iva_pct}
          onCambio={(n) => config({ iva_pct: n ?? 0 })}
        />
      </fieldset>

      <fieldset className="grupo">
        <legend>Precios</legend>
        {NUMEROS.map(({ k, ...campo }) => (
          <CampoNumero key={k} {...campo} valor={v.config[k]} onCambio={(n) => config({ [k]: n ?? 0 })} />
        ))}
      </fieldset>
      <fieldset className="grupo">
        <legend>Fundador</legend>
        {FUNDADOR.map(({ k, ...campo }) => (
          <CampoNumero
            key={k}
            {...campo}
            valor={v.config.fundador[k]}
            onCambio={(n) => config({ fundador: { ...v.config.fundador, [k]: n ?? 0 } })}
          />
        ))}
      </fieldset>

      <fieldset className="grupo grupo--una">
        <legend>Tareas para arrancar</legend>
        <p className="field__ayuda">
          En el texto para el cliente, {"{n}"} es la cantidad y {"{servicio}"} el servicio. Vacío: no sale en
          el PDF.
        </p>
        <Tareas completas etapa="arranque" tareas={v.tareas} onCambio={(tareas) => setV({ ...v, tareas })} />
      </fieldset>
      <fieldset className="grupo grupo--una">
        <legend>Tareas de cada mes</legend>
        <Tareas completas etapa="mes" tareas={v.tareas} onCambio={(tareas) => setV({ ...v, tareas })} />
      </fieldset>
      <fieldset className="grupo grupo--una">
        <legend>Extras</legend>
        <Extras extras={v.extras} onCambio={(extras) => setV({ ...v, extras })} />
        <button
          type="button"
          className="filtro"
          onClick={() =>
            setV({
              ...v,
              extras: [...v.extras, { id: idNuevo(), nombre: "", cobro: "unico", cantidad: 1, precio: 0 }],
            })
          }
        >
          Agregar extra
        </button>
      </fieldset>

      <fieldset className="grupo grupo--una">
        <legend>Qué no incluye</legend>
        <ul className="renglones">
          {no_incluye.map((n, i) => (
            <li key={i} className="renglon renglon--texto">
              <CampoTexto
                label={`Texto ${i + 1}`}
                valor={n.texto}
                max={160}
                onCambio={(texto) => textos({ no_incluye: enPosicion(no_incluye, i, { ...n, texto }) })}
              />
              <details className="mas">
                <summary>
                  No sale si incluye un extra
                  {n.salvo.length > 0 && ` (${n.salvo.length})`}
                </summary>
                {v.extras.map((x) => (
                  <label key={x.id} className="casilla">
                    <input
                      type="checkbox"
                      checked={n.salvo.includes(x.id)}
                      onChange={(e) =>
                        textos({
                          no_incluye: enPosicion(no_incluye, i, {
                            ...n,
                            salvo: e.target.checked ? [...n.salvo, x.id] : n.salvo.filter((s) => s !== x.id),
                          }),
                        })
                      }
                    />
                    {[x.nombre, x.detalle].filter(Boolean).join(". ")}
                  </label>
                ))}
              </details>
              <button type="button" className="borrar" onClick={() => textos({ no_incluye: sin(no_incluye, i) })}>
                Quitar
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="filtro"
          onClick={() => textos({ no_incluye: [...no_incluye, { texto: "", salvo: [] }] })}
        >
          Agregar texto
        </button>
      </fieldset>

      <fieldset className="grupo grupo--una">
        <legend>Cómo trabajamos</legend>
        <p className="field__ayuda">Van en columnas: con 5 pasos cortos se lee bien.</p>
        <ul className="renglones">
          {pasos.map((p, i) => (
            <li key={i} className="renglon renglon--texto">
              <CampoTexto
                label={`Paso ${i + 1}`}
                valor={p.titulo}
                max={30}
                onCambio={(titulo) => textos({ pasos: enPosicion(pasos, i, { ...p, titulo }) })}
              />
              <CampoTexto
                label="Detalle"
                valor={p.texto}
                max={120}
                onCambio={(texto) => textos({ pasos: enPosicion(pasos, i, { ...p, texto }) })}
              />
              <button type="button" className="borrar" onClick={() => textos({ pasos: sin(pasos, i) })}>
                Quitar
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="filtro"
          onClick={() => textos({ pasos: [...pasos, { titulo: "", texto: "" }] })}
        >
          Agregar paso
        </button>
      </fieldset>

      <fieldset className="grupo grupo--una">
        <legend>Condiciones</legend>
        <p className="field__ayuda">{"{meses}"} es el mínimo de meses.</p>
        <ul className="renglones">
          {condiciones.map((c, i) => (
            <li key={i} className="renglon renglon--texto">
              <CampoTexto
                label={`Condición ${i + 1}`}
                valor={c}
                filas={2}
                max={400}
                onCambio={(texto) => textos({ condiciones: enPosicion(condiciones, i, texto) })}
              />
              <button type="button" className="borrar" onClick={() => textos({ condiciones: sin(condiciones, i) })}>
                Quitar
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="filtro" onClick={() => textos({ condiciones: [...condiciones, ""] })}>
          Agregar condición
        </button>
      </fieldset>

      <fieldset className="grupo">
        <legend>Pago y firma</legend>
        <CampoTexto
          label="Forma de pago"
          valor={forma_pago}
          filas={2}
          max={300}
          onCambio={(x) => textos({ forma_pago: x })}
          ayuda="Ej.: SINPE o transferencia. Vacío: no sale en el PDF."
        />
        <CampoTexto label="Quién firma" valor={firma.nombre} onCambio={(nombre) => textos({ firma: { ...firma, nombre } })} />
        <CampoTexto label="Cargo" valor={firma.cargo} onCambio={(cargo) => textos({ firma: { ...firma, cargo } })} />
        <CampoTexto
          label="WhatsApp"
          valor={firma.whatsapp}
          onCambio={(whatsapp) => textos({ firma: { ...firma, whatsapp } })}
        />
        <CampoTexto label="Página web" valor={firma.web} onCambio={(web) => textos({ firma: { ...firma, web } })} />
      </fieldset>

      <div className="ficha__pie ajustes__pie">
        <button type="submit" className="btn btn--primary" disabled={pending}>
          {pending ? "Guardando…" : "Guardar ajustes"}
        </button>
        <p role="status" className={resultado && !resultado.ok ? "field__error" : "small"}>
          {!pending && resultado?.mensaje}
        </p>
      </div>
    </form>
  );
}
