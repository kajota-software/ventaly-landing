import Link from "next/link";
import { redirect } from "next/navigation";
import { BotonEnviar } from "@/app/[acceso]/BotonEnviar";
import { Editor } from "@/app/[acceso]/Editor";
import { FormAccion } from "@/app/[acceso]/FormAccion";
import { Comentarios, EtiquetaSituacion, VersionesAprobadas } from "@/app/[acceso]/Pieza";
import { ESTADOS_PIEZA, ETAPAS, esEtapa, situacion } from "@/content/portal";
import { campanas, piezas } from "@/lib/db";
import { detallePieza, oid } from "@/lib/portal";
import { borrarPieza, comentarPieza, guardarPieza, pedirOtraVez } from "../../../portal-actions";
import { cargarCliente, type Params } from "../../cargar";

type Props = {
  params: Promise<Params & { pid: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Crear o editar una tarjeta del negocio o un guion de una campaña. */
export default async function EditarPieza({ params, searchParams }: Props) {
  const { cliente: c, id, ruta, editar } = await cargarCliente(params);
  const { pid } = await params;
  const sp = await searchParams;
  const _id = oid(pid);
  const p = _id ? await (await piezas()).findOne({ _id, cliente_id: c._id }) : null;
  if (!p && pid !== "nueva") redirect(`${ruta}/negocio/`);

  const campanaId = p ? p.campana_id : oid(String(sp.campana ?? ""));
  const campana = campanaId
    ? await (await campanas()).findOne({ _id: campanaId, cliente_id: c._id })
    : null;
  const etapa = p ? p.etapa : String(sp.etapa ?? "");
  const guion = campana !== null && etapa !== undefined && esEtapa(etapa);
  const volver = guion ? `${ruta}/campanas/${campana._id}/` : `${ruta}/negocio/`;
  const info = ETAPAS.find((e) => e.value === etapa);
  const estadoActual = p && situacion(p);

  return (
    <>
      <Link href={volver} className="volver">
        ← {guion ? campana.datos.nombre : "Negocio"}
      </Link>
      <div className="bloque__top">
        <h2 className="panel__subtitulo">
          {p ? p.titulo : guion ? "Guion o contenido nuevo" : "Tarjeta nueva"}
        </h2>
        {estadoActual && <EtiquetaSituacion valor={estadoActual} />}
      </div>
      {guion && info && (
        <p className="muted">
          {info.interno} · el cliente ve &ldquo;{info.label}&rdquo;
        </p>
      )}

      {estadoActual === "cambios" && editar && (
        <div className="aviso">
          <p>
            El cliente pidió cambios. Al editar y guardar, se le pide la aprobación de nuevo. Si no hace
            falta cambiar el texto:
          </p>
          <FormAccion accion={pedirOtraVez.bind(null, id, pid)} boton="Pedir aprobación otra vez">
            {null}
          </FormAccion>
        </div>
      )}

      <div className="detalle">
        <FormAccion accion={guardarPieza.bind(null, id, pid)} boton={p ? "Guardar cambios" : "Crear"}>
          <fieldset className="grupo grupo--una" disabled={!editar}>
            {guion && !p && (
              <>
                <input type="hidden" name="campana_id" value={String(campana._id)} />
                <input type="hidden" name="etapa" value={etapa} />
              </>
            )}
            <div className="field">
              <label className="field__label" htmlFor="titulo">
                Título
              </label>
              <input
                id="titulo"
                name="titulo"
                className="field__input"
                defaultValue={p?.titulo}
                maxLength={160}
                autoComplete="off"
                required
              />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="descripcion">
                Descripción corta
              </label>
              <input
                id="descripcion"
                name="descripcion"
                className="field__input"
                defaultValue={p?.descripcion}
                maxLength={300}
                autoComplete="off"
              />
            </div>
            <Editor name="html" label="Texto" inicial={p?.html} />
            {guion && (
              <div className="field">
                <label className="field__label" htmlFor="video_url">
                  Enlace de Drive al video
                </label>
                <input
                  id="video_url"
                  name="video_url"
                  type="url"
                  className="field__input"
                  defaultValue={p?.video_url}
                  placeholder="https://drive.google.com/…"
                  maxLength={500}
                />
              </div>
            )}
            <div className="field">
              <label className="field__label" htmlFor="estado">
                Estado
              </label>
              <select
                id="estado"
                name="estado"
                className="field__input"
                defaultValue={p?.estado ?? "borrador"}
                // Después de guardar muestra el estado que quedó, aunque se haya elegido otro.
                key={p && String(p.actualizado_en.getTime())}
              >
                {ESTADOS_PIEZA.map((e) => (
                  <option key={e.value} value={e.value}>
                    {e.label}
                  </option>
                ))}
              </select>
              {p && p.aprobaciones.length > 0 && (
                <p className="field__ayuda">
                  Si cambiás algo ya aprobado, el cliente lo tiene que aprobar de nuevo. La versión
                  anterior se conserva.
                </p>
              )}
            </div>
          </fieldset>
          {guion && (
            <fieldset className="grupo grupo--una interno" disabled={!editar}>
              <legend>Solo para vos</legend>
              <label className="casilla">
                <input type="checkbox" name="grabado" value="si" defaultChecked={p?.grabado} />
                Grabado
              </label>
              <div className="field">
                <label className="field__label" htmlFor="notas_grabacion">
                  Notas de grabación
                </label>
                <textarea
                  id="notas_grabacion"
                  name="notas_grabacion"
                  className="field__input"
                  rows={3}
                  maxLength={4000}
                  defaultValue={p?.notas_grabacion}
                />
              </div>
            </fieldset>
          )}
        </FormAccion>

        {p && (
          <div>
            <section className="bloque">
              <h2>Comentarios</h2>
              {editar && (
                <form action={comentarPieza.bind(null, id, pid)} className="nota-form">
                  <textarea
                    name="comentario"
                    className="field__input"
                    rows={3}
                    maxLength={2000}
                    aria-label="Comentario nuevo"
                    placeholder={p.estado === "borrador" ? "" : "El cliente lo va a ver"}
                    required
                  />
                  <button type="submit" className="btn btn--dark">
                    Comentar
                  </button>
                </form>
              )}
              <Comentarios lista={detallePieza(p).comentarios} />
            </section>
            <VersionesAprobadas lista={detallePieza(p).aprobaciones} />
            {editar && (
              <form action={borrarPieza.bind(null, id, pid)} className="bloque">
                <BotonEnviar
                  className="borrar"
                  confirmar={`¿Eliminar "${p.titulo}"? Se pierden sus comentarios y aprobaciones.`}
                >
                  Eliminar
                </BotonEnviar>
              </form>
            )}
          </div>
        )}
      </div>
    </>
  );
}
