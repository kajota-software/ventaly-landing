import Link from "next/link";
import { ESTADOS_CONTRATO } from "@/content/portal";
import { contratos } from "@/lib/db";
import { fechaDia } from "@/lib/fecha";
import { cargarCliente, type Params } from "../cargar";

export default async function ContratosCliente({ params }: { params: Promise<Params> }) {
  const { cliente: c, ruta, editar } = await cargarCliente(params);
  const lista = await (await contratos())
    .find({ cliente_id: c._id }, { projection: { html: 0 } })
    .sort({ fecha: -1 })
    .toArray();
  return (
    <section className="bloque">
      <div className="bloque__top">
        <h2>Contratos</h2>
        {editar && (
          <Link className="btn btn--dark" href={`${ruta}/contratos/nuevo/`}>
            Agregar contrato
          </Link>
        )}
      </div>
      {lista.length === 0 ? (
        <p className="vacio vacio--chico">Todavía no hay contratos.</p>
      ) : (
        <ul className="filas">
          {lista.map((k) => (
            <li key={String(k._id)}>
              <Link className="fila" href={`${ruta}/contratos/${k._id}/`}>
                <span className="fila__texto">
                  <strong>{k.titulo}</strong>
                  <span>{fechaDia(k.fecha)}</span>
                </span>
                <span className="fila__dato">
                  <span className="tag">{ESTADOS_CONTRATO[k.estado]}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
