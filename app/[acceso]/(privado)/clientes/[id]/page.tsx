import { randomUUID } from "node:crypto";
import Link from "next/link";
import { BotonEnviar } from "@/app/[acceso]/BotonEnviar";
import { CamposMonto } from "@/app/[acceso]/CamposMonto";
import { FormAccion } from "@/app/[acceso]/FormAccion";
import { ESTADOS_CLIENTE } from "@/content/cliente";
import { CATEGORIAS, nombreCategoria } from "@/content/contabilidad";
import { STEPS, etiqueta } from "@/content/lead-form";
import { ACCESOS, nombreFase, situacion } from "@/content/portal";
import { cuentaDe, estadoAcceso } from "@/lib/acceso";
import { rutaPanel } from "@/lib/auth";
import { campanas, leads, movimientos, piezas } from "@/lib/db";
import { dinero, montoEditable } from "@/lib/dinero";
import { cuanto, fechaDia, hoy } from "@/lib/fecha";
import { puede } from "@/lib/permisos";
import { registrarCobro } from "../../contabilidad/actions";
import { borrarCliente, guardarServicio } from "../actions";
import { cargarCliente, type Params } from "./cargar";

export default async function ResumenCliente({ params }: { params: Promise<Params> }) {
  const { u, cliente: c, id, ruta, editar } = await cargarCliente(params);
  const finanzas = puede(u.rol, "finanzas:ver");
  const [lead, cobros, cuenta, lista, campana] = await Promise.all([
    c.lead_id ? (await leads()).findOne({ _id: c.lead_id }) : null,
    finanzas
      ? (await movimientos()).find({ cliente_id: c._id }).sort({ fecha: -1 }).limit(24).toArray()
      : [],
    cuentaDe(c._id),
    (await piezas())
      .find(
        { cliente_id: c._id, estado: "aprobar" },
        { projection: { estado: 1, version: 1, aprobada_version: 1, cambios_version: 1 } },
      )
      .toArray(),
    (await campanas()).findOne(
      { cliente_id: c._id, fase: { $ne: "terminada" } },
      { sort: { creado_en: -1 } },
    ),
  ]);
  const cuantas = (s: string) => lista.filter((p) => situacion(p) === s).length;

  return (
    <>
      <dl className="tarjetas">
        <div className="tarjeta">
          <dt>Acceso</dt>
          <dd>{ACCESOS[estadoAcceso(c, cuenta !== null)]}</dd>
        </div>
        <div className="tarjeta">
          <dt>Por aprobar</dt>
          <dd>{cuantas("pendiente")}</dd>
        </div>
        <div className="tarjeta">
          <dt>Cambios pedidos</dt>
          <dd>{cuantas("cambios")}</dd>
        </div>
        <div className="tarjeta">
          <dt>Campaña actual</dt>
          <dd>{campana ? nombreFase(campana.fase) : "Ninguna"}</dd>
          {campana && (
            <dd className="tarjeta__nota">
              <Link className="link" href={`${ruta}/campanas/${campana._id}/`}>
                {campana.datos.nombre}
              </Link>
            </dd>
          )}
        </div>
      </dl>

      <div className="detalle">
        <FormAccion accion={guardarServicio.bind(null, id)} boton="Guardar cambios">
          <fieldset className="grupo" disabled={!editar}>
            <legend>Servicio</legend>
            <div className="field">
              <label className="field__label" htmlFor="estado">
                Estado
              </label>
              <select
                id="estado"
                name="estado"
                className="field__input"
                defaultValue={c.estado}
              >
                {ESTADOS_CLIENTE.map((e) => (
                  <option key={e.value} value={e.value}>
                    {e.label}
                  </option>
                ))}
              </select>
            </div>
            <CamposMonto
              label="Mensualidad"
              name="mensualidad"
              monto={montoEditable(c.mensualidad, c.moneda)}
              moneda={c.moneda}
              pedirCambio={false}
              requerido={false}
            />
            <div className="field">
              <label className="field__label" htmlFor="fecha_inicio">
                Fecha de inicio
              </label>
              <input
                id="fecha_inicio"
                name="fecha_inicio"
                type="date"
                className="field__input"
                defaultValue={c.fecha_inicio}
              />
            </div>
            {/* La clave lo refresca cuando un cobro corre la fecha. */}
            <div className="field" key={`pago-${c.proximo_pago}`}>
              <label className="field__label" htmlFor="proximo_pago">
                Próximo cobro
              </label>
              <input
                id="proximo_pago"
                name="proximo_pago"
                type="date"
                className="field__input"
                defaultValue={c.proximo_pago}
              />
            </div>
            <div className="field" key={`fin-${c.fin_contrato}`}>
              <label className="field__label" htmlFor="fin_contrato">
                Fin del contrato
              </label>
              <input
                id="fin_contrato"
                name="fin_contrato"
                type="date"
                className="field__input"
                defaultValue={c.fin_contrato}
                aria-describedby="fin-ayuda"
              />
              <p id="fin-ayuda" className="field__ayuda">
                Vacío: 3 meses después del inicio
              </p>
            </div>
          </fieldset>
        </FormAccion>

        <div>
          {finanzas && (
            <section className="bloque">
              <h2>Registrar cobro</h2>
              {c.proximo_pago && (
                <p className="small muted">
                  Próximo: {fechaDia(c.proximo_pago)} ({cuanto(c.proximo_pago).toLowerCase()}). Al
                  registrar una mensualidad, pasa al mes siguiente.
                </p>
              )}
              <FormAccion accion={registrarCobro.bind(null, id)} boton="Registrar cobro" limpiar>
                <input type="hidden" name="envio_id" value={randomUUID()} />
                <div className="field">
                  <label className="field__label" htmlFor="categoria">
                    Concepto
                  </label>
                  <select id="categoria" name="categoria" className="field__input">
                    {CATEGORIAS.ingreso.map((x) => (
                      <option key={x.value} value={x.value}>
                        {x.label}
                      </option>
                    ))}
                  </select>
                </div>
                <CamposMonto
                  key={`${c.mensualidad}-${c.moneda}`}
                  monto={montoEditable(c.mensualidad, c.moneda)}
                  moneda={c.moneda}
                />
                <div className="field">
                  <label className="field__label" htmlFor="fecha">
                    Fecha
                  </label>
                  <input
                    id="fecha"
                    name="fecha"
                    type="date"
                    className="field__input"
                    defaultValue={hoy()}
                    required
                  />
                </div>
              </FormAccion>
              {cobros.length > 0 && (
                <ul className="filas">
                  {cobros.map((m) => (
                    <li key={String(m._id)}>
                      <Link
                        href={`${rutaPanel()}/contabilidad/movimientos/${m._id}/`}
                        className="fila"
                      >
                        <span className="fila__texto">
                          <strong>{dinero(m.monto, m.moneda)}</strong>
                          <span>{nombreCategoria(m.categoria)}</span>
                        </span>
                        <span className="fila__dato">{fechaDia(m.fecha)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {lead && (
            <section className="bloque">
              <h2>Lo que respondió en el formulario</h2>
              <dl className="datos">
                {STEPS.flatMap((s) => s.fields)
                  .filter((f) => f.kind === "choice" && lead.respuestas[f.name])
                  .map((f) => (
                    <div key={f.name}>
                      <dt>{f.label}</dt>
                      <dd>{etiqueta(f.name, lead.respuestas[f.name] ?? "")}</dd>
                    </div>
                  ))}
              </dl>
              <Link className="link small" href={`${rutaPanel()}/leads/${lead._id}/`}>
                Ver el lead y sus notas
              </Link>
            </section>
          )}

          {editar && (
            <form action={borrarCliente.bind(null, id)} className="bloque">
              <BotonEnviar
                className="borrar"
                confirmar={`¿Borrar a ${c.datos.nombre}? Se pierden su ficha, su acceso, sus campañas y sus contratos. Sus cobros quedan en Ingresos y gastos.`}
              >
                Borrar cliente
              </BotonEnviar>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
