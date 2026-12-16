import Link from "next/link";
import { redirect } from "next/navigation";
import { BotonEnviar } from "@/app/[acceso]/BotonEnviar";
import { Campo } from "@/app/[acceso]/Campo";
import { FormAccion } from "@/app/[acceso]/FormAccion";
import { EtiquetaSituacion } from "@/app/[acceso]/Pieza";
import { CAMPOS_CAMPANA, ETAPAS, FASES, situacion } from "@/content/portal";
import { campanas, piezas } from "@/lib/db";
import { oid } from "@/lib/portal";
import {
  borrarCampana,
  cambiarFase,
  guardarActividad,
  guardarCampana,
  guardarEtapa,
} from "../../../portal-actions";
import { cargarCliente, type Params } from "../../cargar";

export default async function DetalleCampana({ params }: { params: Promise<Params & { cid: string }> }) {
  const { cliente: c, id, ruta, editar } = await cargarCliente(params);
  const { cid } = await params;
  const _id = oid(cid);
  const x = _id ? await (await campanas()).findOne({ _id, cliente_id: c._id }) : null;
  if (!x && cid !== "nueva") redirect(`${ruta}/campanas/`);

  const contenidos = x
    ? await (await piezas())
        .find({ cliente_id: c._id, campana_id: x._id }, { projection: { html: 0, comentarios: 0 } })
        .sort({ creado_en: 1 })
        .toArray()
    : [];
  const conEstado = contenidos.map((p) => ({ ...p, situacion: situacion(p) }));
  const cambios = conEstado.filter((p) => p.situacion === "cambios");

  return (
    <>
      <Link href={`${ruta}/campanas/`} className="volver">
        ← Campañas
      </Link>
      <h2 className="panel__subtitulo">{x ? x.datos.nombre : "Campaña nueva"}</h2>
      {!x && <p className="muted">El cliente la ve apenas la creás. Los guiones, cuando los compartás.</p>}

      {x && (
        <>
          <dl className="tarjetas">
            <div className="tarjeta">
              <dt>Contenidos</dt>
              <dd>{contenidos.length}</dd>
              <dd className="tarjeta__nota">
                {conEstado.filter((p) => p.situacion === "borrador").length} en borrador
              </dd>
            </div>
            <div className="tarjeta">
              <dt>Faltan por aprobar</dt>
              <dd>{conEstado.filter((p) => p.situacion === "pendiente").length}</dd>
            </div>
            <div className="tarjeta">
              <dt>Con cambios pedidos</dt>
              <dd>{cambios.length}</dd>
              {cambios.map((p) => (
                <dd key={String(p._id)} className="tarjeta__nota">
                  <Link className="link" href={`${ruta}/piezas/${p._id}/`}>
                    {p.titulo}
                  </Link>
                </dd>
              ))}
            </div>
          </dl>

          <section className="bloque">
            <h2>Fase</h2>
            <form action={cambiarFase.bind(null, id, cid)} className="filtros">
              {FASES.map((f) => (
                <button
                  key={f.value}
                  type="submit"
                  name="fase"
                  value={f.value}
                  className="filtro"
                  aria-pressed={x.fase === f.value}
                  disabled={!editar}
                >
                  {f.label}
                </button>
              ))}
            </form>
          </section>

          {ETAPAS.map((e) => {
            const suyos = conEstado.filter((p) => p.etapa === e.value);
            return (
              <section key={e.value} className="bloque etapa">
                <div className="bloque__top">
                  <h2>
                    {e.interno} <span className="muted">· {e.label}</span>
                  </h2>
                  {editar && (
                    <Link
                      className="btn btn--dark"
                      href={`${ruta}/piezas/nueva/?campana=${cid}&etapa=${e.value}`}
                    >
                      Agregar guion
                    </Link>
                  )}
                </div>
                {suyos.length > 0 && (
                  <ul className="filas">
                    {suyos.map((p) => (
                      <li key={String(p._id)}>
                        <Link className="fila" href={`${ruta}/piezas/${p._id}/`}>
                          <span className="fila__texto">
                            <strong>{p.titulo}</strong>
                            <span>{p.descripcion}</span>
                          </span>
                          <span className="fila__dato">
                            <EtiquetaSituacion valor={p.situacion} />
                            {p.grabado && <span>Grabado</span>}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <FormAccion accion={guardarEtapa.bind(null, id, cid, e.value)} boton="Guardar etapa">
                  <fieldset className="grupo" disabled={!editar}>
                    {(["enfoque", "mensaje"] as const).map((k) => (
                      <div key={k} className="field">
                        <label className="field__label" htmlFor={`${k}-${e.value}`}>
                          {k === "enfoque" ? "Enfoque" : "Mensaje principal"}
                        </label>
                        <textarea
                          id={`${k}-${e.value}`}
                          name={k}
                          className="field__input"
                          rows={2}
                          maxLength={4000}
                          defaultValue={x.etapas[e.value][k]}
                        />
                      </div>
                    ))}
                  </fieldset>
                </FormAccion>
              </section>
            );
          })}
        </>
      )}

      <div className={x ? "detalle" : "angosto"}>
        <FormAccion
          accion={guardarCampana.bind(null, id, cid)}
          boton={x ? "Guardar campaña" : "Crear campaña"}
        >
          <fieldset className="grupo" disabled={!editar}>
            <legend>Datos de la campaña</legend>
            {CAMPOS_CAMPANA.map((f) => (
              <Campo key={f.name} campo={f} valor={x?.datos[f.name] ?? ""} marcar={false} requerido />
            ))}
            <div className="field">
              <label className="field__label" htmlFor="fecha_inicio">
                Fecha de inicio
              </label>
              <input
                id="fecha_inicio"
                name="fecha_inicio"
                type="date"
                className="field__input"
                defaultValue={x?.fecha_inicio}
              />
            </div>
          </fieldset>
        </FormAccion>

        {x && (
          <div>
            <FormAccion accion={guardarActividad.bind(null, id, cid)} boton="Guardar actividad">
              <fieldset className="grupo grupo--una" disabled={!editar}>
                <legend>Próxima actividad</legend>
                <div className="field">
                  <label className="field__label" htmlFor="actividad">
                    Qué es
                  </label>
                  <input
                    id="actividad"
                    name="actividad"
                    className="field__input"
                    defaultValue={x.actividad?.titulo}
                    placeholder="Visita de grabación"
                    maxLength={160}
                    autoComplete="off"
                  />
                </div>
                <div className="field">
                  <label className="field__label" htmlFor="actividad_fecha">
                    Fecha
                  </label>
                  <input
                    id="actividad_fecha"
                    name="actividad_fecha"
                    type="date"
                    className="field__input"
                    defaultValue={x.actividad?.fecha}
                  />
                </div>
                <div className="field">
                  <label className="field__label" htmlFor="actividad_detalle">
                    Detalle
                  </label>
                  <textarea
                    id="actividad_detalle"
                    name="actividad_detalle"
                    className="field__input"
                    rows={2}
                    maxLength={500}
                    defaultValue={x.actividad?.detalle}
                  />
                </div>
              </fieldset>
            </FormAccion>
            {editar && (
              <form action={borrarCampana.bind(null, id, cid)} className="bloque">
                <BotonEnviar
                  className="borrar"
                  confirmar={`¿Eliminar la campaña ${x.datos.nombre}? Se pierden también sus guiones.`}
                >
                  Eliminar campaña
                </BotonEnviar>
              </form>
            )}
          </div>
        )}
      </div>
    </>
  );
}
