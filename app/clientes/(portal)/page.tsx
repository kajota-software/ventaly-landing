import Link from "next/link";
import { nombreFase } from "@/content/portal";
import { requireCliente } from "@/lib/auth";
import { cuanto, fechaDia, hoy } from "@/lib/fecha";
import { campanasDe, movimientosDe, piezasDe } from "@/lib/portal";

export default async function InicioCliente() {
  const { cliente } = await requireCliente();
  const [piezas, campanas, historial] = await Promise.all([
    piezasDe(cliente._id),
    campanasDe(cliente._id),
    movimientosDe(cliente._id),
  ]);
  const pendientes = piezas.filter((p) => p.situacion === "pendiente");
  const dia = hoy();
  const proxima = campanas
    .filter((c) => c.actividad && c.actividad.fecha >= dia)
    .sort((a, b) => a.actividad!.fecha.localeCompare(b.actividad!.fecha))[0];
  const actual = campanas.find((c) => c.fase !== "terminada");

  return (
    <>
      <h1 className="panel__titulo">Hola, {cliente.datos.nombre.split(/\s+/)[0]}</h1>
      <p className="muted">{cliente.datos.negocio}</p>

      <section className="bloque">
        <h2>Necesita tu aprobación</h2>
        {pendientes.length === 0 ? (
          <p className="vacio vacio--chico">Todo al día.</p>
        ) : (
          <ul className="filas">
            {pendientes.map((p) => (
              <li key={p.id}>
                <Link href={p.ruta} className="fila">
                  <span className="fila__texto">
                    <strong>{p.titulo}</strong>
                    <span>{p.descripcion}</span>
                  </span>
                  <span className="fila__dato">
                    <span className="tag" data-situacion="pendiente">
                      Revisar
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="dos">
        <section className="bloque">
          <h2>Próxima fecha</h2>
          {proxima?.actividad ? (
            <div className="tarjeta tarjeta--texto">
              <strong>{proxima.actividad.titulo}</strong>
              <p>
                {fechaDia(proxima.actividad.fecha)} · {cuanto(proxima.actividad.fecha).toLowerCase()}
              </p>
              {proxima.actividad.detalle && <p className="muted">{proxima.actividad.detalle}</p>}
            </div>
          ) : (
            <p className="vacio vacio--chico">No hay fechas programadas.</p>
          )}
        </section>
        <section className="bloque">
          <h2>Campaña actual</h2>
          {actual ? (
            <Link href={`/clientes/marketing/${actual._id}/`} className="tarjeta tarjeta--texto">
              <strong>{actual.datos.nombre}</strong>
              <p>{nombreFase(actual.fase)}</p>
            </Link>
          ) : (
            <p className="vacio vacio--chico">Todavía no hay una campaña en curso.</p>
          )}
        </section>
      </div>

      <section className="bloque">
        <h2>Últimos movimientos</h2>
        {historial.length === 0 ? (
          <p className="vacio vacio--chico">Acá vas a ver lo que va pasando.</p>
        ) : (
          <ul className="filas">
            {historial.map((e) => (
              <li key={e.id} className="fila">
                <span className="fila__texto">{e.texto}</span>
                <span className="fila__dato">{e.fecha}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
