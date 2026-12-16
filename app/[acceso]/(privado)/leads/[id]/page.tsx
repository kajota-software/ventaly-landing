import { ObjectId } from "mongodb";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BotonEnviar } from "@/app/[acceso]/BotonEnviar";
import { STEPS, enlaceSaludo, etiqueta, nombreCalificacion, nombreOrigen } from "@/content/lead-form";
import { exigirRuta, requirePermiso, rutaPanel } from "@/lib/auth";
import { clientes, leads } from "@/lib/db";
import { ESTADOS } from "@/lib/estados";
import { fecha } from "@/lib/fecha";
import { agregarNota, cambiarEstado } from "@/app/[acceso]/actions";
import { puede } from "@/lib/permisos";
import { convertirEnCliente } from "../../clientes/actions";

const ORIGEN: Array<[string, string]> = [
  ["utm_source", "Fuente"],
  ["utm_medium", "Medio"],
  ["utm_campaign", "Campaña"],
  ["utm_content", "Anuncio"],
  ["utm_term", "Término"],
  ["referrer", "Llegó desde"],
  ["page_url", "Página"],
];

export default async function DetalleLead({
  params,
}: {
  params: Promise<{ acceso: string; id: string }>;
}) {
  await exigirRuta(params);
  const u = await requirePermiso("leads:ver");

  const { id } = await params;
  const ruta = `${rutaPanel()}/leads/`;
  const lead = ObjectId.isValid(id)
    ? await (await leads()).findOne({ _id: new ObjectId(id) })
    : null;
  if (!lead) redirect(ruta);

  const cliente = puede(u.rol, "clientes:ver")
    ? await (await clientes()).findOne({ lead_id: lead._id }, { projection: { _id: 1 } })
    : null;
  const nombre = lead.respuestas.nombre;
  // Solo lo que respondió: quien llegó por el formulario corto no tiene todo.
  const pasos = STEPS.map((s) => ({
    title: s.title,
    fields: s.fields.filter((f) => lead.respuestas[f.name]),
  })).filter((s) => s.fields.length > 0);
  const origen = ORIGEN.filter(([k]) => lead.origen[k]);

  return (
    <>
      <Link href={ruta} className="volver">
        ← Todos los leads
      </Link>

      <div className="detalle__top">
        <div>
          <h1 className="panel__titulo">{nombre}</h1>
          <p className="muted">
            {[
              lead.respuestas.negocio,
              nombreCalificacion(lead.calificado),
              `Origen: ${nombreOrigen(lead.tipo_origen)}`,
              fecha(lead.creado_en),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="acciones">
          {cliente ? (
            <Link
              className="btn btn--dark btn--alto"
              href={`${rutaPanel()}/clientes/${cliente._id}/`}
            >
              Ver cliente
            </Link>
          ) : (
            puede(u.rol, "clientes:editar") && (
              <form action={convertirEnCliente.bind(null, id)}>
                <BotonEnviar className="btn btn--dark btn--alto">Convertir en cliente</BotonEnviar>
              </form>
            )
          )}
          <a
            className="btn btn--primary"
            href={enlaceSaludo(lead)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Escribir por WhatsApp
          </a>
        </div>
      </div>

      <section className="bloque">
        <h2>Estado</h2>
        <form action={cambiarEstado.bind(null, id)} className="filtros">
          {ESTADOS.map((e) => (
            <button
              key={e.value}
              type="submit"
              name="estado"
              value={e.value}
              className="filtro"
              aria-pressed={lead.estado === e.value}
            >
              {e.label}
            </button>
          ))}
        </form>
      </section>

      <div className="detalle">
        <div>
          {lead.calificado === null && (
            <p className="aviso">
              Llegó por el formulario corto: todavía no respondió las preguntas del diagnóstico.
            </p>
          )}
          {pasos.map((s) => (
            <section key={s.title} className="bloque">
              <h2>{s.title}</h2>
              <dl className="datos">
                {s.fields.map((f) => (
                  <div key={f.name}>
                    <dt>{f.label}</dt>
                    <dd>{etiqueta(f.name, lead.respuestas[f.name] ?? "")}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
          {(lead.contactos?.length ?? 0) > 0 && (
            <section className="bloque">
              <h2>Volvió a dejar sus datos</h2>
              <dl className="datos">
                {lead.contactos?.map((c) => (
                  <div key={c.event_id}>
                    <dt>{fecha(c.fecha)}</dt>
                    <dd>{nombreOrigen(c.tipo)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          {origen.length > 0 && (
            <section className="bloque">
              <h2>De dónde llegó</h2>
              <dl className="datos">
                {origen.map(([k, label]) => (
                  <div key={k}>
                    <dt>{label}</dt>
                    <dd>{lead.origen[k]}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>

        <section className="bloque">
          <h2>Notas</h2>
          <form action={agregarNota.bind(null, id)} className="nota-form">
            <textarea
              name="nota"
              className="field__input"
              rows={3}
              maxLength={2000}
              placeholder="Qué hablaron, qué sigue…"
              aria-label="Nota nueva"
              required
            />
            <button type="submit" className="btn btn--dark">
              Guardar nota
            </button>
          </form>
          <ul className="notas">
            {[...lead.notas].reverse().map((n) => (
              <li key={n.creado_en.toISOString()}>
                <p>{n.texto}</p>
                <time dateTime={n.creado_en.toISOString()}>
                  {n.autor ? `${n.autor.nombre} · ` : ""}
                  {fecha(n.creado_en)}
                </time>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
