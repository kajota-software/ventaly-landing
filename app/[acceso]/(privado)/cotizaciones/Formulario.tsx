"use client";

import { startTransition, useActionState, useState } from "react";
import {
  calcularCotizacion,
  colones,
  type ConfigCotizacion,
  type EntradaCotizacion,
  type Extra,
  type ResultadoCotizacion,
} from "@/lib/cotizaciones/cotizacion-calculo";
import { PAGINA } from "@/lib/cotizaciones/leer";
import type { Resultado } from "@/lib/form";
import { guardarCotizacion } from "./actions";
import { CampoNumero, CampoTexto } from "./CampoNumero";
import { Extras, idNuevo, Tareas } from "./Filas";
import { Resumen, SoloParaMi } from "./Resumen";

type Datos = {
  negocio: string;
  contacto: string;
  whatsapp: string;
  servicio: string;
  situacion: string;
  notas_internas: string;
};
export type LeadOpcion = { id: string; nombre: string; negocio: string; whatsapp: string };

function calcular(
  e: EntradaCotizacion,
  c: ConfigCotizacion,
): { r: ResultadoCotizacion; error: "" } | { r: null; error: string } {
  try {
    return { r: calcularCotizacion(e, c), error: "" };
  } catch (x) {
    return { r: null, error: x instanceof Error ? x.message : "No se pudo calcular." };
  }
}

export function Formulario({
  id,
  inicial,
  entradaInicial,
  leadInicial,
  leads,
  config,
  opcionesExtra,
  cupos,
}: {
  id: string;
  inicial: Datos;
  entradaInicial: EntradaCotizacion;
  leadInicial: string;
  leads: LeadOpcion[];
  config: ConfigCotizacion;
  opcionesExtra: Extra[];
  cupos: number;
}) {
  const [datos, setDatos] = useState(inicial);
  const [lead, setLead] = useState(leadInicial);
  const [e, setE] = useState(entradaInicial);
  const [abierto, setAbierto] = useState(false);
  const [resultado, guardar, pending] = useActionState(
    async (): Promise<Resultado> => guardarCotizacion(id, datos, e, lead),
    null,
  );

  const { r, error } = calcular(e, config);
  const fundador = e.modo === "fundador";
  const dato = (k: keyof Datos) => (v: string) => setDatos((d) => ({ ...d, [k]: v }));
  const cambiar = (c: Partial<EntradaCotizacion>) => setE((x) => ({ ...x, ...c }));

  function elegirLead(idLead: string) {
    setLead(idLead);
    const l = leads.find((x) => x.id === idLead);
    if (l) setDatos((d) => ({ ...d, contacto: l.nombre, negocio: l.negocio, whatsapp: l.whatsapp }));
  }
  function agregarExtra(idExtra: string) {
    const x = opcionesExtra.find((o) => o.id === idExtra);
    const nuevo: Extra = x ?? { id: idNuevo(), nombre: "", cobro: "unico", cantidad: 1, precio: 0 };
    const otros = PAGINA.includes(nuevo.id) ? e.extras.filter((y) => !PAGINA.includes(y.id)) : e.extras;
    cambiar({ extras: [...otros, { ...nuevo, cantidad: nuevo.cantidad || 1 }] });
  }

  return (
    <form
      className="cotizador"
      onSubmit={(ev) => {
        ev.preventDefault();
        startTransition(() => guardar());
      }}
    >
      <div className="cotizador__form">
        <fieldset className="grupo">
          <legend>Cliente</legend>
          <label className="field field--ancho">
            <span className="field__label">Lead</span>
            <select className="field__input" value={lead} onChange={(ev) => elegirLead(ev.target.value)}>
              <option value="">Ninguno: escribir los datos</option>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>
                  {[l.nombre, l.negocio].filter(Boolean).join(" · ")}
                </option>
              ))}
            </select>
          </label>
          <CampoTexto label="Negocio" valor={datos.negocio} max={100} onCambio={dato("negocio")} />
          <CampoTexto label="Contacto" valor={datos.contacto} max={100} onCambio={dato("contacto")} />
          <CampoTexto label="WhatsApp" valor={datos.whatsapp} max={30} onCambio={dato("whatsapp")} />
          <CampoTexto
            label="Servicio"
            valor={datos.servicio}
            max={60}
            onCambio={dato("servicio")}
            ayuda={`Completa la frase: “gente interesada en ${datos.servicio || "___"}”`}
          />
          <CampoTexto
            label="Lo que entendimos"
            valor={datos.situacion}
            filas={4}
            max={400}
            onCambio={dato("situacion")}
            ayuda="Sale en el PDF. 2 o 3 frases, de usted."
          />
        </fieldset>

        <fieldset className="grupo grupo--una">
          <legend>Tipo</legend>
          <div className="filtros">
            {(
              [
                ["por_horas", "Por horas"],
                ["fundador", "Fundador"],
              ] as const
            ).map(([modo, label]) => (
              <button
                key={modo}
                type="button"
                className="filtro"
                aria-pressed={e.modo === modo}
                onClick={() => cambiar({ modo })}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="field__ayuda">
            {fundador && "Precio fijo. "}Cupos de fundador aceptados: {cupos} de {config.fundador.cupos}.
          </p>
        </fieldset>

        <fieldset className="grupo grupo--una">
          <legend>Trabajo para arrancar</legend>
          <p className="field__ayuda">Con cantidad 0, la tarea no se incluye.</p>
          <Tareas etapa="arranque" tareas={e.tareas} onCambio={(tareas) => cambiar({ tareas })} />
        </fieldset>
        <fieldset className="grupo grupo--una">
          <legend>Trabajo de cada mes</legend>
          <Tareas etapa="mes" tareas={e.tareas} onCambio={(tareas) => cambiar({ tareas })} />
        </fieldset>

        <fieldset className="grupo grupo--una">
          <legend>Extras</legend>
          <Extras extras={e.extras} onCambio={(extras) => cambiar({ extras })} />
          <label className="field">
            <span className="field__label">Agregar un extra</span>
            <select className="field__input" value="" onChange={(ev) => agregarExtra(ev.target.value)}>
              <option value="" disabled>
                Elegí uno
              </option>
              {opcionesExtra
                .filter((o) => !e.extras.some((x) => x.id === o.id))
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {[o.nombre, o.detalle, colones(o.precio)].filter(Boolean).join(" · ")}
                  </option>
                ))}
              <option value="otro">Otro, escrito a mano</option>
            </select>
          </label>
        </fieldset>

        <fieldset className="grupo">
          <legend>Números</legend>
          <CampoNumero
            label="Publicidad al mes"
            valor={e.publicidad_mensual}
            onCambio={(n) => cambiar({ publicidad_mensual: n ?? 0 })}
          />
          <CampoNumero
            label="Ganancia por venta"
            valor={e.ganancia_por_venta}
            onCambio={(n) => cambiar({ ganancia_por_venta: n })}
            ayuda="Lo que le queda al cliente en cada venta. Solo para vos."
          />
          {!fundador && (
            <>
              <CampoNumero
                label="Descuento (%)"
                decimales
                valor={e.descuento_pct}
                onCambio={(n) => cambiar({ descuento_pct: n ?? 0 })}
                ayuda={e.ajuste ? "No se aplica: el precio está puesto a mano." : "Solo al servicio, no a los extras."}
              />
              {e.ajuste ? (
                <div className="field--ancho a-mano">
                  <CampoNumero
                    label="Arranque a mano"
                    valor={e.ajuste.arranque}
                    onCambio={(arranque) => cambiar({ ajuste: { ...e.ajuste, arranque: arranque ?? 0 } })}
                  />
                  <CampoNumero
                    label="Mensualidad a mano"
                    valor={e.ajuste.mensual}
                    onCambio={(mensual) => cambiar({ ajuste: { ...e.ajuste, mensual: mensual ?? 0 } })}
                  />
                  <button type="button" className="filtro" onClick={() => cambiar({ ajuste: undefined })}>
                    Volver al cálculo
                  </button>
                </div>
              ) : (
                <div className="field--ancho">
                  <button
                    type="button"
                    className="filtro"
                    disabled={!r}
                    onClick={() => r && cambiar({ ajuste: { arranque: r.arranque, mensual: r.mensual } })}
                  >
                    Ajustar precio a mano
                  </button>
                </div>
              )}
            </>
          )}
        </fieldset>

        <fieldset className="grupo grupo--una">
          <legend>Notas internas</legend>
          <CampoTexto
            label="Notas internas"
            oculta
            valor={datos.notas_internas}
            filas={3}
            max={4000}
            onCambio={dato("notas_internas")}
            ayuda="No salen en el PDF."
          />
        </fieldset>

        <div className="ficha__pie">
          <button type="submit" className="btn btn--primary" disabled={pending}>
            {pending ? "Guardando…" : "Guardar cotización"}
          </button>
          <p role="status" className="field__error">
            {!pending && resultado?.mensaje}
          </p>
        </div>
      </div>

      <aside className="resumen" data-abierto={abierto || undefined} aria-label="Resumen">
        <button
          type="button"
          className="resumen__boton"
          aria-expanded={abierto}
          onClick={() => setAbierto((v) => !v)}
        >
          <span className="num">
            {r
              ? [r.pago_inicial > 0 && colones(r.pago_inicial), `${colones(r.mes_normal)} al mes`]
                  .filter(Boolean)
                  .join(" + ")
              : "Revisá los datos"}
          </span>
          <span>{abierto ? "Cerrar" : "Ver resumen"}</span>
        </button>
        <div className="resumen__cuerpo">
          {r ? (
            <>
              <Resumen r={r} />
              <SoloParaMi r={r} />
            </>
          ) : (
            <p className="field__error">{error}</p>
          )}
        </div>
      </aside>
    </form>
  );
}
