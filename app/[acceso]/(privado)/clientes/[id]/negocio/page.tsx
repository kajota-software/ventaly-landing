import Link from "next/link";
import { Campo } from "@/app/[acceso]/Campo";
import { FormAccion } from "@/app/[acceso]/FormAccion";
import { EtiquetaSituacion } from "@/app/[acceso]/Pieza";
import { FICHA } from "@/content/cliente";
import { situacion } from "@/content/portal";
import { piezas } from "@/lib/db";
import { fecha } from "@/lib/fecha";
import { guardarDatos } from "../../actions";
import { agregarNotaCliente } from "../../portal-actions";
import { cargarCliente, type Params } from "../cargar";

export default async function NegocioCliente({ params }: { params: Promise<Params> }) {
  const { cliente: c, id, ruta, editar } = await cargarCliente(params);
  const tarjetas = await (await piezas())
    .find({ cliente_id: c._id, campana_id: { $exists: false } }, { projection: { html: 0 } })
    .sort({ creado_en: 1 })
    .toArray();

  return (
    <>
      <section className="bloque">
        <div className="bloque__top">
          <h2>Tarjetas</h2>
          {editar && (
            <Link className="btn btn--dark" href={`${ruta}/piezas/nueva/`}>
              Agregar tarjeta
            </Link>
          )}
        </div>
        {tarjetas.length === 0 ? (
          <p className="vacio vacio--chico">
            Todavía no hay tarjetas. Ej.: Estado actual, Cliente ideal, Servicios y precios, Oferta.
          </p>
        ) : (
          <ul className="piezas">
            {tarjetas.map((p) => (
              <li key={String(p._id)}>
                <Link className="pieza" href={`${ruta}/piezas/${p._id}/`}>
                  <EtiquetaSituacion valor={situacion(p)} />
                  <strong>{p.titulo}</strong>
                  <span>{p.descripcion}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="detalle">
        <FormAccion accion={guardarDatos.bind(null, id)} boton="Guardar cambios">
          {FICHA.map((g) => (
            <fieldset key={g.titulo} className="grupo" disabled={!editar}>
              <legend>{g.titulo}</legend>
              {g.campos.map((f) => (
                <Campo key={f.name} campo={f} valor={c.datos[f.name] ?? ""} />
              ))}
            </fieldset>
          ))}
        </FormAccion>

        <section className="bloque">
          <h2>Notas internas</h2>
          <p className="small muted">El cliente nunca las ve.</p>
          {editar && (
            <form action={agregarNotaCliente.bind(null, id)} className="nota-form">
              <textarea
                name="nota"
                className="field__input"
                rows={3}
                maxLength={2000}
                aria-label="Nota interna nueva"
                required
              />
              <button type="submit" className="btn btn--dark">
                Guardar nota
              </button>
            </form>
          )}
          <ul className="notas">
            {[...(c.notas ?? [])].reverse().map((n) => (
              <li key={n.creado_en.toISOString()}>
                <p>{n.texto}</p>
                <time dateTime={n.creado_en.toISOString()}>
                  {n.autor.nombre} · {fecha(n.creado_en)}
                </time>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
