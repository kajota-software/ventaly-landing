import Link from "next/link";
import { exigirRuta, requirePermiso, rutaPanel } from "@/lib/auth";
import { servicios } from "@/lib/db";
import { dinero } from "@/lib/dinero";
import { cuanto, fechaDia, hoy } from "@/lib/fecha";

export default async function Servicios({ params }: { params: Promise<{ acceso: string }> }) {
  await exigirRuta(params);
  await requirePermiso("finanzas:ver");

  const fijos = await (await servicios()).find().sort({ activo: -1, proximo_pago: 1 }).toArray();
  const ruta = `${rutaPanel()}/contabilidad/servicios/`;

  return (
    <>
      <div className="detalle__top">
        <h1 className="panel__titulo">Servicios que pago</h1>
        <Link className="btn btn--dark" href={`${ruta}nuevo/`}>
          Agregar servicio
        </Link>
      </div>
        {fijos.length === 0 ? (
          <p className="vacio">
            Agregá acá lo que pagás cada mes o cada año: Vercel, Resend, el dominio…
          </p>
        ) : (
          <ul className="filas">
            {fijos.map((s) => (
              <li key={String(s._id)}>
                <Link href={`${ruta}${s._id}/`} className="fila">
                  <span className="fila__texto">
                    <strong>{s.nombre}</strong>
                    <span>
                      {dinero(s.monto, s.moneda)} {s.frecuencia === "anual" ? "al año" : "al mes"}
                    </span>
                  </span>
                  <span className="fila__dato">
                    {s.activo ? (
                      <>
                        <span
                          className="tag"
                          data-vencido={s.proximo_pago < hoy() ? "" : undefined}
                        >
                          {s.proximo_pago < hoy() ? "Vencido" : cuanto(s.proximo_pago)}
                        </span>
                        <span>{fechaDia(s.proximo_pago)}</span>
                      </>
                    ) : (
                      <span className="tag">Inactivo</span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
    </>
  );
}
