import { historial } from "@/lib/db";
import { fecha } from "@/lib/fecha";
import { frase } from "@/lib/historial";
import { cargarCliente, type Params } from "../cargar";

export default async function HistorialCliente({ params }: { params: Promise<Params> }) {
  const { cliente: c } = await cargarCliente(params);
  const lista = await (await historial())
    .find({ cliente_id: c._id })
    .sort({ creado_en: -1 })
    .limit(200)
    .toArray();
  return (
    <section className="bloque">
      <h2>Historial</h2>
      {lista.length === 0 ? (
        <p className="vacio vacio--chico">Todavía no hay movimientos.</p>
      ) : (
        <ul className="filas">
          {lista.map((e) => (
            <li key={String(e._id)} className="fila">
              <span className="fila__texto">
                <strong>{frase(e, "equipo")}</strong>
                {!e.visible && <span>Solo lo ves vos</span>}
              </span>
              <span className="fila__dato">{fecha(e.creado_en)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
