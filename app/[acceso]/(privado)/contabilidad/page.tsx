import Link from "next/link";
import { nombreCategoria } from "@/content/contabilidad";
import { exigirRuta, requirePermiso, rutaPanel } from "@/lib/auth";
import { movimientos } from "@/lib/db";
import { dinero } from "@/lib/dinero";
import { esMes, fechaDia, hoy, nombreMes, sumarMeses } from "@/lib/fecha";

export default async function Contabilidad({
  params,
  searchParams,
}: {
  params: Promise<{ acceso: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await exigirRuta(params);
  await requirePermiso("finanzas:ver");

  const pedido = (await searchParams).mes;
  const mes = typeof pedido === "string" && esMes(pedido) ? pedido : hoy().slice(0, 7);
  const lista = await (await movimientos())
    .find({ fecha: { $gte: `${mes}-01`, $lte: `${mes}-31` } })
    .sort({ fecha: -1, creado_en: -1 })
    .toArray();

  const total = (tipo: string) =>
    lista.reduce((t, m) => t + (m.tipo === tipo ? m.monto_crc : 0), 0);
  const ingresos = total("ingreso");
  const gastos = total("gasto");
  const ruta = `${rutaPanel()}/contabilidad/`;
  const otro = (n: number) => sumarMeses(`${mes}-01`, n).slice(0, 7);

  return (
    <>
      <div className="detalle__top">
        <h1 className="panel__titulo">Ingresos y gastos</h1>
        <Link className="btn btn--dark" href={`${ruta}movimientos/nuevo/`}>
          Agregar ingreso o gasto
        </Link>
      </div>

      <nav className="meses" aria-label="Mes">
        <Link href={`${ruta}?mes=${otro(-1)}`} aria-label={`Ver ${nombreMes(otro(-1))}`}>
          ←
        </Link>
        <strong className="capital">{nombreMes(mes)}</strong>
        <Link href={`${ruta}?mes=${otro(1)}`} aria-label={`Ver ${nombreMes(otro(1))}`}>
          →
        </Link>
      </nav>

      <dl className="tarjetas">
        {[
          ["Ingresos", ingresos],
          ["Gastos", gastos],
          ["Ganancia", ingresos - gastos],
        ].map(([label, n]) => (
          <div key={label} className="tarjeta">
            <dt>{label}</dt>
            <dd>{dinero(Number(n))}</dd>
          </div>
        ))}
      </dl>

      <section className="bloque">
        <h2>Movimientos</h2>
        {lista.length === 0 ? (
          <p className="vacio vacio--chico">No hay movimientos en este mes.</p>
        ) : (
          <ul className="filas">
            {lista.map((m) => (
              <li key={String(m._id)}>
                <Link href={`${ruta}movimientos/${m._id}/`} className="fila">
                  <span className="fila__texto">
                    <strong>{m.cliente_nombre || m.descripcion || nombreCategoria(m.categoria)}</strong>
                    <span>
                      {[nombreCategoria(m.categoria), m.cliente_nombre && m.descripcion, fechaDia(m.fecha)]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                  <span className="fila__dato">
                    <strong>
                      {m.tipo === "ingreso" ? "+" : "−"}
                      {dinero(m.monto_crc)}
                    </strong>
                    {m.moneda === "USD" && <span>{dinero(m.monto, "USD")}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
