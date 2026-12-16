import Link from "next/link";
import { redirect } from "next/navigation";
import { BotonEnviar } from "@/app/[acceso]/BotonEnviar";
import { HojaContrato } from "@/app/[acceso]/Contrato";
import { Editor } from "@/app/[acceso]/Editor";
import { FormAccion } from "@/app/[acceso]/FormAccion";
import { Imprimir } from "@/app/[acceso]/Imprimir";
import { EnlaceDrive } from "@/app/[acceso]/Pieza";
import { ESTADOS_CONTRATO } from "@/content/portal";
import { contratos } from "@/lib/db";
import { hoy } from "@/lib/fecha";
import { oid } from "@/lib/portal";
import {
  borrarContrato,
  firmarContrato,
  guardarContrato,
  terminarContrato,
} from "../../../portal-actions";
import { cargarCliente, type Params } from "../../cargar";

export default async function DetalleContrato({ params }: { params: Promise<Params & { kid: string }> }) {
  const { cliente: c, id, ruta, editar } = await cargarCliente(params);
  const { kid } = await params;
  const _id = oid(kid);
  const k = _id ? await (await contratos()).findOne({ _id, cliente_id: c._id }) : null;
  if (!k && kid !== "nuevo") redirect(`${ruta}/contratos/`);
  const bloqueado = k?.estado === "firmado" || k?.estado === "terminado";

  return (
    <>
      <div className="no-imprime">
        <Link href={`${ruta}/contratos/`} className="volver">
          ← Contratos
        </Link>
        <div className="bloque__top">
          <h2 className="panel__subtitulo">{k ? k.titulo : "Contrato nuevo"}</h2>
          {k && <span className="tag">{ESTADOS_CONTRATO[k.estado]}</span>}
        </div>

        {bloqueado ? (
          <p className="aviso">Está firmado: el texto quedó bloqueado.</p>
        ) : (
          <FormAccion
            accion={guardarContrato.bind(null, id, kid)}
            boton={k ? "Guardar cambios" : "Crear contrato"}
          >
            <fieldset className="grupo" disabled={!editar}>
              <div className="field field--ancho">
                <label className="field__label" htmlFor="titulo">
                  Título
                </label>
                <input
                  id="titulo"
                  name="titulo"
                  className="field__input"
                  defaultValue={k?.titulo}
                  maxLength={160}
                  autoComplete="off"
                  required
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="fecha">
                  Fecha
                </label>
                <input
                  id="fecha"
                  name="fecha"
                  type="date"
                  className="field__input"
                  defaultValue={k?.fecha ?? hoy()}
                  required
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="estado">
                  Estado
                </label>
                <select
                  id="estado"
                  name="estado"
                  className="field__input"
                  defaultValue={k?.estado ?? "borrador"}
                >
                  <option value="borrador">Borrador: solo lo ves vos</option>
                  <option value="enviado">Enviado: el cliente lo lee</option>
                </select>
              </div>
              <Editor name="html" label="Texto" inicial={k?.html} />
            </fieldset>
          </FormAccion>
        )}

        {k && k.estado !== "borrador" && editar && (
          <section className="bloque angosto">
            <h2>{bloqueado ? "Documento firmado" : "Marcar como firmado"}</h2>
            {k.firmado_url && (
              <p className="small">
                <EnlaceDrive url={k.firmado_url}>Abrir el documento firmado</EnlaceDrive>
              </p>
            )}
            <FormAccion
              accion={firmarContrato.bind(null, id, kid)}
              boton={bloqueado ? "Cambiar enlace" : "Marcar como firmado"}
            >
              <div className="field">
                <label className="field__label" htmlFor="firmado_url">
                  Enlace de Drive del documento firmado
                </label>
                <input
                  id="firmado_url"
                  name="firmado_url"
                  type="url"
                  className="field__input"
                  defaultValue={k.firmado_url}
                  placeholder="https://drive.google.com/…"
                  maxLength={500}
                  required
                />
              </div>
            </FormAccion>
            {k.estado === "firmado" && (
              <form action={terminarContrato.bind(null, id, kid)}>
                <BotonEnviar className="filtro" confirmar="¿Marcar el contrato como terminado?">
                  Marcar como terminado
                </BotonEnviar>
              </form>
            )}
          </section>
        )}
      </div>

      {k && (
        <section className="bloque">
          <div className="bloque__top no-imprime">
            <h2>Así se lee y se imprime</h2>
            <Imprimir />
          </div>
          <HojaContrato titulo={k.titulo} fecha={k.fecha} html={k.html} negocio={c.datos.negocio} />
        </section>
      )}

      {k && !bloqueado && editar && (
        <form action={borrarContrato.bind(null, id, kid)} className="bloque no-imprime">
          <BotonEnviar className="borrar" confirmar={`¿Eliminar el contrato "${k.titulo}"?`}>
            Eliminar contrato
          </BotonEnviar>
        </form>
      )}
    </>
  );
}
