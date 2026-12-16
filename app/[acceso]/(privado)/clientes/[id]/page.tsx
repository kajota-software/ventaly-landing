import { randomUUID } from "node:crypto";
import { ObjectId } from "mongodb";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BotonEnviar } from "@/app/[acceso]/BotonEnviar";
import { CamposMonto } from "@/app/[acceso]/CamposMonto";
import { FormAccion } from "@/app/[acceso]/FormAccion";
import { ESTADOS_CLIENTE, FICHA, type CampoCliente } from "@/content/cliente";
import { CATEGORIAS, nombreCategoria } from "@/content/contabilidad";
import { STEPS, etiqueta, soloDigitos } from "@/content/lead-form";
import { exigirRuta, requirePermiso, rutaPanel } from "@/lib/auth";
import { faltantes } from "@/lib/clientes";
import { clientes, leads, movimientos } from "@/lib/db";
import { dinero, montoEditable } from "@/lib/dinero";
import { cuanto, fechaDia, hoy } from "@/lib/fecha";
import { puede } from "@/lib/permisos";
import { registrarCobro } from "../../contabilidad/actions";
import { borrarCliente, guardarCliente } from "../actions";

function Campo({ campo, valor }: { campo: CampoCliente; valor: string }) {
  const pregunta = STEPS.flatMap((s) => s.fields).find((f) => f.name === campo.opcionesDe);
  const comun = {
    id: campo.name,
    name: campo.name,
    className: "field__input",
    defaultValue: valor,
    "aria-describedby": campo.ayuda ? `${campo.name}-ayuda` : undefined,
  };
  return (
    <div className={campo.largo ? "field field--ancho" : "field"}>
      <label className="field__label" htmlFor={campo.name}>
        {campo.label}
        {campo.requerido && !valor && <span className="falta">Falta</span>}
      </label>
      {pregunta?.kind === "choice" ? (
        <select {...comun}>
          <option value="">Elegí una opción</option>
          {pregunta.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : campo.largo ? (
        <textarea {...comun} rows={3} maxLength={4000} />
      ) : (
        <input {...comun} type={campo.tipo ?? "text"} maxLength={200} autoComplete="off" />
      )}
      {campo.ayuda && (
        <p id={`${campo.name}-ayuda`} className="field__ayuda">
          {campo.ayuda}
        </p>
      )}
    </div>
  );
}

export default async function FichaCliente({
  params,
}: {
  params: Promise<{ acceso: string; id: string }>;
}) {
  await exigirRuta(params);
  const u = await requirePermiso("clientes:ver");

  const { id } = await params;
  const ruta = `${rutaPanel()}/clientes/`;
  const c = ObjectId.isValid(id)
    ? await (await clientes()).findOne({ _id: new ObjectId(id) })
    : null;
  if (!c && id !== "nuevo") redirect(ruta);

  const editar = puede(u.rol, "clientes:editar");
  const finanzas = puede(u.rol, "finanzas:ver");
  const [lead, cobros] = await Promise.all([
    c?.lead_id ? (await leads()).findOne({ _id: c.lead_id }) : null,
    c && finanzas
      ? (await movimientos()).find({ cliente_id: c._id }).sort({ fecha: -1 }).limit(24).toArray()
      : [],
  ]);
  const faltan = c ? faltantes(c) : [];
  const digitos = soloDigitos(c?.datos.whatsapp ?? "");

  return (
    <>
      <Link href={ruta} className="volver">
        ← Todos los clientes
      </Link>
      <div className="detalle__top">
        <div>
          <h1 className="panel__titulo">{c ? c.datos.nombre : "Cliente nuevo"}</h1>
          {c && <p className="muted">{c.datos.negocio}</p>}
        </div>
        {digitos && (
          <a
            className="btn btn--dark btn--alto"
            href={`https://wa.me/${digitos.length === 8 ? `506${digitos}` : digitos}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Abrir WhatsApp
          </a>
        )}
      </div>

      {faltan.length > 0 && (
        <p className="aviso">
          <strong>
            {faltan.length === 1 ? "Falta 1 dato: " : `Faltan ${faltan.length} datos: `}
          </strong>
          {faltan.join(", ")}.
        </p>
      )}

      <div className="detalle">
        <FormAccion accion={guardarCliente.bind(null, id)} boton={c ? "Guardar cambios" : "Crear cliente"}>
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
                defaultValue={c?.estado ?? "activo"}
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
              monto={montoEditable(c?.mensualidad, c?.moneda)}
              moneda={c?.moneda}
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
                defaultValue={c?.fecha_inicio}
              />
            </div>
            {/* La clave lo refresca cuando un cobro corre la fecha. */}
            <div className="field" key={`pago-${c?.proximo_pago}`}>
              <label className="field__label" htmlFor="proximo_pago">
                Próximo cobro
              </label>
              <input
                id="proximo_pago"
                name="proximo_pago"
                type="date"
                className="field__input"
                defaultValue={c?.proximo_pago}
              />
            </div>
            <div className="field" key={`fin-${c?.fin_contrato}`}>
              <label className="field__label" htmlFor="fin_contrato">
                Fin del contrato
              </label>
              <input
                id="fin_contrato"
                name="fin_contrato"
                type="date"
                className="field__input"
                defaultValue={c?.fin_contrato}
                aria-describedby="fin-ayuda"
              />
              <p id="fin-ayuda" className="field__ayuda">
                Vacío: 3 meses después del inicio
              </p>
            </div>
          </fieldset>
          {FICHA.map((g) => (
            <fieldset key={g.titulo} className="grupo" disabled={!editar}>
              <legend>{g.titulo}</legend>
              {g.campos.map((f) => (
                <Campo key={f.name} campo={f} valor={c?.datos[f.name] ?? ""} />
              ))}
            </fieldset>
          ))}
        </FormAccion>

        {c && (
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
                  confirmar={`¿Borrar a ${c.datos.nombre}? Se pierde su ficha. Sus cobros quedan en Ingresos y gastos.`}
                >
                  Borrar cliente
                </BotonEnviar>
              </form>
            )}
          </div>
        )}
      </div>
    </>
  );
}
