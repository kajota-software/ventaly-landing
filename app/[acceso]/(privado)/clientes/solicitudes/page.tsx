import Link from "next/link";
import { BotonEnviar } from "@/app/[acceso]/BotonEnviar";
import { FormAccion } from "@/app/[acceso]/FormAccion";
import { exigirRuta, requirePermiso, rutaPanel } from "@/lib/auth";
import { clientes, solicitudes } from "@/lib/db";
import { fecha } from "@/lib/fecha";
import { aprobarSolicitud, rechazarSolicitud } from "../portal-actions";

export default async function Solicitudes({ params }: { params: Promise<{ acceso: string }> }) {
  await exigirRuta(params);
  await requirePermiso("clientes:editar");
  const [lista, opciones] = await Promise.all([
    (await solicitudes()).find().sort({ estado: 1, creado_en: -1 }).limit(200).toArray(),
    (await clientes())
      .find({}, { projection: { "datos.nombre": 1, "datos.negocio": 1 } })
      .sort({ "datos.nombre": 1 })
      .toArray(),
  ]);

  return (
    <>
      <Link href={`${rutaPanel()}/clientes/`} className="volver">
        ← Todos los clientes
      </Link>
      <h1 className="panel__titulo">Solicitudes</h1>
      {lista.length === 0 && <p className="vacio">No hay solicitudes pendientes.</p>}
      {lista.map((s) => {
        const id = String(s._id);
        return (
          <section key={id} className="bloque solicitud">
            <div className="bloque__top">
              <h2>{s.datos.nombre}</h2>
              <span className="tag">{s.estado === "pendiente" ? "Pendiente" : "Rechazada"}</span>
            </div>
            <dl className="datos">
              {[
                ["Negocio", s.datos.negocio],
                ["Qué vende", s.datos.servicios],
                ["Correo", s.correo],
                ["WhatsApp", s.datos.whatsapp],
                ["Fecha", fecha(s.creado_en)],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <FormAccion accion={aprobarSolicitud.bind(null, id)} boton="Aprobar e invitar">
              <div className="field">
                <label className="field__label" htmlFor={`cliente-${id}`}>
                  Vincular a
                </label>
                <select id={`cliente-${id}`} name="cliente" className="field__input">
                  <option value="">Crear un cliente nuevo</option>
                  {opciones.map((c) => (
                    <option key={String(c._id)} value={String(c._id)}>
                      {[c.datos.nombre, c.datos.negocio].filter(Boolean).join(" · ")}
                    </option>
                  ))}
                </select>
              </div>
            </FormAccion>
            {s.estado === "pendiente" && (
              <form action={rechazarSolicitud.bind(null, id)}>
                <BotonEnviar className="borrar" confirmar={`¿Rechazar la solicitud de ${s.datos.nombre}?`}>
                  Rechazar
                </BotonEnviar>
              </form>
            )}
          </section>
        );
      })}
    </>
  );
}
