import Link from "next/link";
import { etiqueta, nombreCalificacion } from "@/content/lead-form";
import { exigirRuta, requirePermiso, rutaPanel } from "@/lib/auth";
import { clientes, leads, movimientos, servicios } from "@/lib/db";
import { dinero } from "@/lib/dinero";
import { cuanto, diasHasta, fecha, fechaDia, hoy, inicioDeMes, nombreMes, sumarMeses } from "@/lib/fecha";
import { faltantes } from "@/lib/clientes";
import { GraficoIngresos } from "./GraficoIngresos";

const MESES = 6;
/** Con cuántos días de anticipación aparece un vencimiento. */
const AVISO_DIAS = 15;

export default async function Inicio({ params }: { params: Promise<{ acceso: string }> }) {
  await exigirRuta(params);
  await requirePermiso("finanzas:ver");

  const dia = hoy();
  const mes = dia.slice(0, 7);
  const meses = Array.from({ length: MESES }, (_, i) =>
    sumarMeses(`${mes}-01`, i - MESES + 1).slice(0, 7),
  );
  const colLeads = await leads();

  const [sumas, activos, fijos, leadsMes, sinContactar, nuevos] = await Promise.all([
    (await movimientos())
      .aggregate<{ _id: { mes: string; tipo: string }; total: number }>([
        { $match: { fecha: { $gte: `${meses[0]}-01`, $lte: `${mes}-31` } } },
        {
          $group: {
            _id: { mes: { $substrBytes: ["$fecha", 0, 7] }, tipo: "$tipo" },
            total: { $sum: "$monto_crc" },
          },
        },
      ])
      .toArray(),
    (await clientes()).find({ estado: "activo" }).toArray(),
    (await servicios()).find({ activo: true }).toArray(),
    colLeads.countDocuments({ creado_en: { $gte: inicioDeMes(mes) } }),
    colLeads.countDocuments({ estado: "nuevo" }),
    colLeads.find({ estado: "nuevo" }).sort({ creado_en: -1 }).limit(5).toArray(),
  ]);

  const suma = (m: string, tipo: string) =>
    sumas.find((s) => s._id.mes === m && s._id.tipo === tipo)?.total ?? 0;
  const serie = meses.map((m) => ({
    mes: m,
    ingresos: suma(m, "ingreso"),
    gastos: suma(m, "gasto"),
  }));
  const actual = serie[MESES - 1];
  const anterior = serie[MESES - 2];

  const base = rutaPanel();
  const cerca = (f: string) => f !== "" && diasHasta(f, dia) <= AVISO_DIAS;
  const cobros = activos
    .filter((c) => cerca(c.proximo_pago))
    .map((c) => ({
      id: `cobro-${c._id}`,
      href: `${base}/clientes/${c._id}/`,
      nombre: c.datos.nombre,
      detalle: c.mensualidad ? `Cobro de ${dinero(c.mensualidad, c.moneda)}` : "Cobro sin monto",
      fecha: c.proximo_pago,
    }));
  // Un plazo mínimo ya cumplido no se avisa: el cliente sigue mes a mes.
  const contratos = activos
    .filter((c) => cerca(c.fin_contrato) && c.fin_contrato >= dia)
    .map((c) => ({
      id: `contrato-${c._id}`,
      href: `${base}/clientes/${c._id}/`,
      nombre: c.datos.nombre,
      detalle: "Termina el contrato",
      fecha: c.fin_contrato,
    }));
  const vencimientos = [...cobros, ...contratos].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const porPagar = fijos
    .filter((s) => cerca(s.proximo_pago))
    .sort((a, b) => a.proximo_pago.localeCompare(b.proximo_pago));
  const incompletos = activos.filter((c) => faltantes(c).length > 0);

  const mensual = (moneda: string) =>
    activos.reduce((t, c) => t + (c.moneda === moneda ? (c.mensualidad ?? 0) : 0), 0);
  const usd = mensual("USD");
  const mensualidades = [
    ...(mensual("CRC") || !usd ? [dinero(mensual("CRC"))] : []),
    ...(usd ? [dinero(usd, "USD")] : []),
  ].join(" + ");

  const tarjetas = [
    {
      label: "Ingresos del mes",
      valor: dinero(actual.ingresos),
      nota: `${dinero(anterior.ingresos)} el mes pasado`,
    },
    { label: "Gastos del mes", valor: dinero(actual.gastos), nota: `${dinero(anterior.gastos)} el mes pasado` },
    {
      label: "Ganancia del mes",
      valor: dinero(actual.ingresos - actual.gastos),
      nota: "Ingresos menos gastos",
    },
    {
      label: "Mensualidades activas",
      valor: mensualidades,
      nota: `${activos.length} ${activos.length === 1 ? "cliente activo" : "clientes activos"}`,
    },
    {
      label: "Leads del mes",
      valor: String(leadsMes),
      nota: `${sinContactar} sin contactar`,
    },
  ];

  return (
    <>
      <h1 className="panel__titulo">Inicio</h1>
      <p className="muted capital">{nombreMes(mes)}</p>

      <dl className="tarjetas">
        {tarjetas.map((t) => (
          <div key={t.label} className="tarjeta">
            <dt>{t.label}</dt>
            <dd>{t.valor}</dd>
            <dd className="tarjeta__nota">{t.nota}</dd>
          </div>
        ))}
      </dl>

      <div className="dos">
        <section className="bloque">
          <h2>Ingresos por mes</h2>
          <GraficoIngresos serie={serie} />
        </section>

        <section className="bloque">
          <h2>Clientes próximos a vencer</h2>
          {vencimientos.length === 0 ? (
            <p className="vacio vacio--chico">Nada vence en los próximos {AVISO_DIAS} días.</p>
          ) : (
            <ul className="filas">
              {vencimientos.map((v) => (
                <li key={v.id}>
                  <Link href={v.href} className="fila">
                    <span className="fila__texto">
                      <strong>{v.nombre}</strong>
                      <span>{v.detalle}</span>
                    </span>
                    <span className="fila__dato">
                      <span className="tag" data-vencido={v.fecha < dia ? "" : undefined}>
                        {v.fecha < dia ? `Vencido · ${cuanto(v.fecha).toLowerCase()}` : cuanto(v.fecha)}
                      </span>
                      <span>{fechaDia(v.fecha)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bloque">
          <h2>Leads sin contactar</h2>
          {nuevos.length === 0 ? (
            <p className="vacio vacio--chico">Estás al día.</p>
          ) : (
            <ul className="filas">
              {nuevos.map((l) => (
                <li key={String(l._id)}>
                  <Link href={`${base}/leads/${l._id}/`} className="fila">
                    <span className="fila__texto">
                      <strong>{l.respuestas.nombre}</strong>
                      <span>
                        {nombreCalificacion(l.calificado)} ·{" "}
                        {etiqueta("que_vende", l.respuestas.que_vende ?? "")}
                      </span>
                    </span>
                    <span className="fila__dato">{fecha(l.creado_en)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bloque">
          <h2>Servicios por pagar</h2>
          {porPagar.length === 0 ? (
            <p className="vacio vacio--chico">Sin pagos en los próximos {AVISO_DIAS} días.</p>
          ) : (
            <ul className="filas">
              {porPagar.map((s) => (
                <li key={String(s._id)}>
                  <Link href={`${base}/contabilidad/servicios/${s._id}/`} className="fila">
                    <span className="fila__texto">
                      <strong>{s.nombre}</strong>
                      <span>{dinero(s.monto, s.moneda)}</span>
                    </span>
                    <span className="fila__dato">
                      <span className="tag" data-vencido={s.proximo_pago < dia ? "" : undefined}>
                        {s.proximo_pago < dia ? "Vencido" : cuanto(s.proximo_pago)}
                      </span>
                      <span>{fechaDia(s.proximo_pago)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {incompletos.length > 0 && (
        <section className="bloque">
          <h2>Fichas por completar</h2>
          <ul className="filas">
            {incompletos.map((c) => (
              <li key={String(c._id)}>
                <Link href={`${base}/clientes/${c._id}/`} className="fila">
                  <span className="fila__texto">
                    <strong>{c.datos.nombre}</strong>
                    <span>Falta: {faltantes(c).join(", ")}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
