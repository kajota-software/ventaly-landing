import { colones, type ResultadoCotizacion } from "@/lib/cotizaciones/cotizacion-calculo";

/** Lo mismo que va a leer el cliente. */
export function Resumen({ r }: { r: ResultadoCotizacion }) {
  return (
    <>
      <dl className="precio">
        {r.pago_inicial > 0 && (
          <div>
            <dt>Para empezar</dt>
            <dd>{colones(r.pago_inicial)}</dd>
          </div>
        )}
        <div>
          <dt>Cada mes</dt>
          <dd>{colones(r.mes_normal)}</dd>
        </div>
        <div>
          <dt>Total de los primeros {r.meses} meses</dt>
          <dd>{colones(r.total_periodo)}</dd>
        </div>
      </dl>
      <h3 className="resumen__titulo">Calendario de pagos</h3>
      <ul className="calendario">
        {r.pagos.map((p) => (
          <li key={p.concepto}>
            <span>
              {p.concepto}
              <small>{p.cuando}</small>
            </span>
            <span className="num">{colones(p.monto)}</span>
          </li>
        ))}
        <li>
          <span>Desde el mes {r.meses + 1}</span>
          <span className="num">{colones(r.mes_despues)}</span>
        </li>
      </ul>
    </>
  );
}

const horas = (n: number) => String(Math.round(n * 100) / 100).replace(".", ",");

/** Nunca va en el PDF. */
export function SoloParaMi({ r }: { r: ResultadoCotizacion }) {
  return (
    <section className="interno solo-para-mi" aria-label="Solo para mí">
      <h3>Solo para mí</h3>
      <p className="small muted">El cliente no ve nada de esto.</p>
      {r.alertas.length > 0 && (
        <ul className="alertas">
          {r.alertas.map((a) => (
            <li key={a.codigo} data-nivel={a.nivel}>
              <strong>{a.nivel === "bloquea" ? "No deja enviar" : "Ojo"}:</strong> {a.texto}
            </li>
          ))}
        </ul>
      )}
      <dl className="datos">
        <div>
          <dt>Horas</dt>
          <dd>
            <span className="num">{horas(r.horas.total)}</span> en total: {horas(r.horas.arranque)} para
            arrancar y {horas(r.horas.mes)} al mes
          </dd>
        </div>
        <div>
          <dt>Valor por hora real</dt>
          <dd className="num">{colones(r.valor_hora)}</dd>
        </div>
        <div>
          <dt>Ventas al mes para cubrir</dt>
          <dd>{r.ventas_para_cubrir ?? "Escribí la ganancia por venta"}</dd>
        </div>
      </dl>
    </section>
  );
}
