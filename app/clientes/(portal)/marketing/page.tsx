import Link from "next/link";
import { nombreFase } from "@/content/portal";
import { requireCliente } from "@/lib/auth";
import { campanasDe, piezasDe } from "@/lib/portal";

export default async function Marketing() {
  const { cliente } = await requireCliente();
  const [campanas, piezas] = await Promise.all([campanasDe(cliente._id), piezasDe(cliente._id)]);
  return (
    <>
      <h1 className="panel__titulo">Marketing</h1>
      {campanas.length === 0 ? (
        <p className="vacio">Todavía no hay campañas. Cuando creemos la primera, la vas a ver acá.</p>
      ) : (
        <ul className="filas">
          {campanas.map((c) => {
            const id = String(c._id);
            const pendientes = piezas.filter((p) => p.campana === id && p.situacion === "pendiente");
            return (
              <li key={id}>
                <Link className="fila" href={`/clientes/marketing/${id}/`}>
                  <span className="fila__texto">
                    <strong>{c.datos.nombre}</strong>
                    <span>{c.datos.servicio}</span>
                  </span>
                  <span className="fila__dato">
                    <span className="tag">{nombreFase(c.fase)}</span>
                    {pendientes.length > 0 && <span>{pendientes.length} por aprobar</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
