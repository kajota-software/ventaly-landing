import Link from "next/link";
import { ESTADOS_CONTRATO } from "@/content/portal";
import { requireCliente } from "@/lib/auth";
import { fechaDia } from "@/lib/fecha";
import { contratosDe } from "@/lib/portal";

export default async function MisContratos() {
  const { cliente } = await requireCliente();
  const lista = await contratosDe(cliente._id);
  return (
    <>
      <h1 className="panel__titulo">Contratos</h1>
      {lista.length === 0 ? (
        <p className="vacio">Todavía no hay contratos.</p>
      ) : (
        <ul className="filas">
          {lista.map((k) => (
            <li key={String(k._id)}>
              <Link className="fila" href={`/clientes/contratos/${k._id}/`}>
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
    </>
  );
}
