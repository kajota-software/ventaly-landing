import Link from "next/link";
import { nombreFase, situacion } from "@/content/portal";
import { campanas, piezas } from "@/lib/db";
import { fechaDia } from "@/lib/fecha";
import { cargarCliente, type Params } from "../cargar";

export default async function CampanasCliente({ params }: { params: Promise<Params> }) {
  const { cliente: c, ruta, editar } = await cargarCliente(params);
  const [lista, contenidos] = await Promise.all([
    (await campanas()).find({ cliente_id: c._id }).sort({ creado_en: -1 }).toArray(),
    (await piezas())
      .find(
        { cliente_id: c._id, campana_id: { $exists: true } },
        { projection: { campana_id: 1, estado: 1, version: 1, aprobada_version: 1, cambios_version: 1 } },
      )
      .toArray(),
  ]);

  return (
    <section className="bloque">
      <div className="bloque__top">
        <h2>Campañas</h2>
        {editar && (
          <Link className="btn btn--dark" href={`${ruta}/campanas/nueva/`}>
            Agregar campaña
          </Link>
        )}
      </div>
      {lista.length === 0 ? (
        <p className="vacio vacio--chico">Todavía no hay campañas.</p>
      ) : (
        <ul className="filas">
          {lista.map((x) => {
            const suyos = contenidos.filter((p) => p.campana_id?.equals(x._id));
            const n = (s: string) => suyos.filter((p) => situacion(p) === s).length;
            return (
              <li key={String(x._id)}>
                <Link className="fila" href={`${ruta}/campanas/${x._id}/`}>
                  <span className="fila__texto">
                    <strong>{x.datos.nombre}</strong>
                    <span>
                      {x.datos.servicio} · {suyos.length}{" "}
                      {suyos.length === 1 ? "contenido" : "contenidos"} · {n("pendiente")} por aprobar ·{" "}
                      {n("cambios")} con cambios
                    </span>
                  </span>
                  <span className="fila__dato">
                    <span className="tag">{nombreFase(x.fase)}</span>
                    {x.actividad && <span>{fechaDia(x.actividad.fecha)}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
