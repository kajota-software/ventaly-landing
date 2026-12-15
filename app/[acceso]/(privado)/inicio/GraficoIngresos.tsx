import { dinero, dineroCorto } from "@/lib/dinero";
import { nombreMes } from "@/lib/fecha";

type Punto = { mes: string; ingresos: number; gastos: number };

/**
 * Barras de una sola serie, con el valor sobre cada una. Al pasar el mouse o
 * enfocar una barra se ven también los gastos y la ganancia; la tabla trae lo mismo.
 */
export function GraficoIngresos({ serie }: { serie: Punto[] }) {
  const max = Math.max(...serie.map((p) => p.ingresos));
  if (max === 0 && serie.every((p) => p.gastos === 0)) {
    return (
      <p className="vacio vacio--chico">
        Todavía no hay movimientos. Cuando registrés un cobro, aparece acá.
      </p>
    );
  }
  return (
    <>
      <ul className="barras">
        {serie.map((p) => (
          <li
            key={p.mes}
            className="barras__col"
            tabIndex={0}
            aria-label={`${nombreMes(p.mes)}: ingresos ${dinero(p.ingresos)}, gastos ${dinero(p.gastos)}, ganancia ${dinero(p.ingresos - p.gastos)}`}
          >
            <div className="barras__area">
              <span className="barras__valor">{p.ingresos ? dineroCorto(p.ingresos) : "₡0"}</span>
              <span
                className="barras__barra"
                style={{ height: `${max ? (p.ingresos / max) * 100 : 0}%` }}
              />
            </div>
            <span className="barras__mes">{nombreMes(p.mes, true)}</span>
            <div className="barras__tip" aria-hidden="true">
              <strong className="capital">{nombreMes(p.mes)}</strong>
              <span>Ingresos {dinero(p.ingresos)}</span>
              <span>Gastos {dinero(p.gastos)}</span>
              <span>Ganancia {dinero(p.ingresos - p.gastos)}</span>
            </div>
          </li>
        ))}
      </ul>
      <details className="mas">
        <summary>Ver en tabla</summary>
        <div className="tabla__marco">
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Mes</th>
                <th scope="col">Ingresos</th>
                <th scope="col">Gastos</th>
                <th scope="col">Ganancia</th>
              </tr>
            </thead>
            <tbody>
              {serie.map((p) => (
                <tr key={p.mes}>
                  <th scope="row" className="capital">
                    {nombreMes(p.mes)}
                  </th>
                  <td>{dinero(p.ingresos)}</td>
                  <td>{dinero(p.gastos)}</td>
                  <td>{dinero(p.ingresos - p.gastos)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
