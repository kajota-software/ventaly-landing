import Link from "next/link";
import { ESTADOS_CLIENTE } from "@/content/cliente";
import { etiqueta } from "@/content/lead-form";
import { exigirRuta, requirePermiso, rutaPanel } from "@/lib/auth";
import { ACCESOS } from "@/content/portal";
import { estadoAcceso } from "@/lib/acceso";
import { faltantes } from "@/lib/clientes";
import { clientes, solicitudes, usuarios } from "@/lib/db";
import { dinero } from "@/lib/dinero";
import { fechaDia } from "@/lib/fecha";
import { CorreosFallidos } from "./CorreosFallidos";

export default async function Clientes({ params }: { params: Promise<{ acceso: string }> }) {
  await exigirRuta(params);
  await requirePermiso("clientes:ver");

  // "activo" < "pausado" < "terminado": el orden alfabético ya es el que sirve.
  const lista = await (await clientes())
    .find()
    .sort({ estado: 1, "datos.nombre": 1 })
    .collation({ locale: "es" })
    .toArray();
  const [pendientes, cuentas] = await Promise.all([
    (await solicitudes()).countDocuments({ estado: "pendiente" }),
    (await usuarios()).distinct("cliente_id", { rol: "cliente" }),
  ]);
  const conCuenta = new Set(cuentas.map(String));
  const ruta = `${rutaPanel()}/clientes/`;

  return (
    <>
      <div className="detalle__top">
        <h1 className="panel__titulo">Clientes</h1>
        <div className="fila-botones">
          <Link className="filtro" href={`${ruta}solicitudes/`}>
            Solicitudes <span>{pendientes}</span>
          </Link>
          <Link className="btn btn--dark" href={`${ruta}nuevo/`}>
            Agregar cliente
          </Link>
        </div>
      </div>
      <CorreosFallidos />
      {lista.length === 0 ? (
        <p className="vacio">
          Todavía no hay clientes. Abrí un lead y tocá &ldquo;Convertir en cliente&rdquo;, o agregalo
          a mano.
        </p>
      ) : (
        <ul className="leads">
          {lista.map((c) => {
            const faltan = faltantes(c).length;
            return (
              <li key={String(c._id)}>
                <Link href={`${ruta}${c._id}/`} className="lead">
                  <span className="lead__quien">
                    <strong>{c.datos.nombre}</strong>
                    <span>{c.datos.negocio}</span>
                  </span>
                  <span className="lead__datos">
                    {c.datos.tipo_negocio || etiqueta("que_vende", c.datos.rubro ?? "")}
                    <br />
                    {c.mensualidad ? `${dinero(c.mensualidad, c.moneda)} al mes` : "Sin mensualidad"}
                  </span>
                  <span className="lead__tags">
                    <span className="tag">
                      {ESTADOS_CLIENTE.find((e) => e.value === c.estado)?.label}
                    </span>
                    <span className="tag">
                      Portal: {ACCESOS[estadoAcceso(c, conCuenta.has(String(c._id)))].toLowerCase()}
                    </span>
                    {faltan > 0 && (
                      <span className="tag">
                        {faltan === 1 ? "Falta 1 dato" : `Faltan ${faltan} datos`}
                      </span>
                    )}
                  </span>
                  <span className="lead__fecha">
                    {c.proximo_pago ? `Cobro: ${fechaDia(c.proximo_pago)}` : "Sin fecha de cobro"}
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
