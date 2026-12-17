import Link from "next/link";
import { redirect } from "next/navigation";
import { BotonEnviar } from "@/app/[acceso]/BotonEnviar";
import { FormAccion } from "@/app/[acceso]/FormAccion";
import { exigirRuta, requirePermiso, rutaPanel } from "@/lib/auth";
import { colones, textoTarea } from "@/lib/cotizaciones/cotizacion-calculo";
import { archivoDe, buscarCotizacion, estaVencida, fechasDe, nombreDeEstado } from "@/lib/cotizaciones/servidor";
import { clientes, cotizaciones, leads } from "@/lib/db";
import { fecha, fechaLarga, hoy } from "@/lib/fecha";
import { puede } from "@/lib/permisos";
import {
  crearClienteDeCotizacion,
  crearVersion,
  duplicar,
  marcarAceptada,
  marcarEnviada,
  marcarRechazada,
} from "../actions";
import { Resumen, SoloParaMi } from "../Resumen";
import { Compartir } from "./Compartir";

export default async function DetalleCotizacion({
  params,
}: {
  params: Promise<{ acceso: string; id: string }>;
}) {
  await exigirRuta(params);
  const u = await requirePermiso("cotizaciones:ver");
  const editar = puede(u.rol, "cotizaciones:editar");
  const { id } = await params;
  const base = `${rutaPanel()}/cotizaciones/`;
  const c = await buscarCotizacion(id);
  if (!c) redirect(base);

  const [versiones, lead, clienteDelLead] = await Promise.all([
    (await cotizaciones())
      .find({ numero: c.numero }, { projection: { version: 1, estado: 1, vence_en: 1 } })
      .sort({ version: -1 })
      .toArray(),
    c.lead_id ? (await leads()).findOne({ _id: c.lead_id }) : null,
    c.lead_id ? (await clientes()).findOne({ lead_id: c.lead_id }, { projection: { _id: 1 } }) : null,
  ]);
  const posterior = versiones.find((v) => v.version > c.version);
  const reemplazada = versiones.find((v) => v.version > c.version && v.estado !== "borrador");
  const { vence } = fechasDe(c);
  const digitos = c.whatsapp.replace(/\D/g, "");
  const mensaje = `¡Hola, ${c.contacto}! Aquí le dejo la propuesta para ${c.negocio}. Es válida hasta el ${vence}. Cualquier duda, me dice y la vemos.`;
  const incluye = (etapa: "arranque" | "mes") =>
    c.entrada.tareas.filter((t) => t.etapa === etapa && t.cantidad > 0 && t.texto_cliente);
  const bloqueada = !c.resultado.se_puede_enviar;

  return (
    <>
      <Link href={base} className="volver">
        ← Cotizaciones
      </Link>
      <div className="bloque__top">
        <div>
          <h1 className="panel__titulo">{c.negocio}</h1>
          <p className="num muted">
            {c.numero}
            {c.version > 1 && ` · versión ${c.version}`}
          </p>
        </div>
        <span className="tag" data-vencido={estaVencida(c) || undefined}>
          {nombreDeEstado(c)}
        </span>
      </div>

      {reemplazada && (
        <p className="aviso">
          Ya enviaste una versión más nueva.{" "}
          <Link className="link" href={`${base}${reemplazada._id}/`}>
            Ver la versión {reemplazada.version}
          </Link>
        </p>
      )}
      {c.estado === "borrador" && bloqueada && (
        <div className="aviso">
          <p>Antes de enviarla:</p>
          <ul className="alertas">
            {c.resultado.alertas
              .filter((a) => a.nivel === "bloquea")
              .map((a) => (
                <li key={a.codigo}>
                  {a.texto}{" "}
                  {a.codigo === "iva" && (
                    <Link className="link" href={`${base}ajustes/`}>
                      Ir a Ajustes
                    </Link>
                  )}
                </li>
              ))}
          </ul>
        </div>
      )}

      <div className="fila-botones cotizacion__botones">
        <a className="filtro" href={`${base}${id}/pdf/`} target="_blank">
          Ver PDF
        </a>
        {!bloqueada && (
          <a className="filtro" href={`${base}${id}/pdf/?descargar=1`}>
            Descargar PDF
          </a>
        )}
        {editar && c.estado === "borrador" && (
          <Link className="filtro" href={`${base}${id}/editar/`}>
            Editar
          </Link>
        )}
        {editar && (c.estado === "enviada" || c.estado === "rechazada") && !posterior && (
          <form action={crearVersion.bind(null, id)}>
            <BotonEnviar className="filtro">Cambiar: crear versión {c.version + 1}</BotonEnviar>
          </form>
        )}
        {editar && (
          <form action={duplicar.bind(null, id)}>
            <BotonEnviar className="filtro">Duplicar</BotonEnviar>
          </form>
        )}
      </div>

      {editar && c.estado === "borrador" && !bloqueada && (
        <FormAccion accion={marcarEnviada.bind(null, id)} boton="Marcar como enviada">
          <p className="small muted">
            Se congelan los precios y vence el {vence}. Después la mandás por WhatsApp.
          </p>
        </FormAccion>
      )}
      {editar && c.estado === "enviada" && !reemplazada && (
        <div className="cotizacion__respuesta">
          <Compartir
            pdf={`${base}${id}/pdf/`}
            archivo={archivoDe(c)}
            mensaje={mensaje}
            whatsapp={digitos.length === 8 ? `506${digitos}` : digitos}
            primario
          />
          <FormAccion accion={marcarAceptada.bind(null, id)} boton="Aceptada" clase="btn--dark">
            {estaVencida(c) && <p className="small">Venció el {vence}. Igual la podés aceptar.</p>}
          </FormAccion>
          <details className="mas">
            <summary>Rechazada</summary>
            <FormAccion
              accion={marcarRechazada.bind(null, id)}
              boton="Marcar como rechazada"
              clase="btn--dark"
            >
              <div className="field">
                <label className="field__label" htmlFor="motivo">
                  Motivo
                </label>
                <textarea id="motivo" name="motivo" className="field__input" rows={2} maxLength={1000} />
              </div>
            </FormAccion>
          </details>
        </div>
      )}
      {c.estado === "aceptada" &&
        (c.cliente_id ? (
          <p className="aviso">
            Ya está en Clientes.{" "}
            <Link className="link" href={`${rutaPanel()}/clientes/${c.cliente_id}/`}>
              Ver cliente
            </Link>
          </p>
        ) : (
          editar && (
            <section className="bloque angosto">
              <h2>{clienteDelLead ? "Actualizar el cliente" : "Crear el cliente"}</h2>
              <p className="small muted">
                {clienteDelLead
                  ? "Este lead ya es cliente. Se cambian su mensualidad y sus fechas."
                  : "Se crea con estos datos, la mensualidad y las fechas."}{" "}
                El calendario de pagos queda en sus notas. Registrá cada cobro cuando lo recibás.
              </p>
              <FormAccion
                accion={crearClienteDeCotizacion.bind(null, id)}
                boton={clienteDelLead ? "Confirmar y actualizar" : "Confirmar y crear"}
              >
                <div className="field">
                  <label className="field__label" htmlFor="proximo_pago">
                    Primer cobro mensual
                  </label>
                  <input
                    id="proximo_pago"
                    name="proximo_pago"
                    type="date"
                    required
                    defaultValue={hoy()}
                    className="field__input"
                  />
                  <p className="field__ayuda">
                    {c.resultado.pago_inicial > 0
                      ? "El mes 1 se cobra al lanzar la campaña. El pago para empezar va aparte."
                      : "El mes 1 se cobra al aceptar."}
                  </p>
                </div>
              </FormAccion>
            </section>
          )
        ))}
      {c.motivo_rechazo && (
        <p className="aviso">
          <strong>Motivo del rechazo:</strong> {c.motivo_rechazo}
        </p>
      )}

      <div className="detalle">
        <div>
          <section className="bloque">
            <h2>Propuesta</h2>
            <dl className="datos">
              {[
                ["Contacto", c.contacto],
                ["WhatsApp", c.whatsapp],
                ["Servicio", c.servicio],
                ["Lo que entendimos", c.situacion],
                ["Publicidad al mes", colones(c.entrada.publicidad_mensual)],
                ["Tipo", c.entrada.modo === "fundador" ? "Fundador" : "Por horas"],
                ["Creada", `${fecha(c.creado_en)} · ${c.creado_por.nombre}`],
                ["Enviada", c.enviada_en && fecha(c.enviada_en)],
                ["Vence", c.vence_en && fechaLarga(c.vence_en)],
                ["Respondida", c.respondida_en && fecha(c.respondida_en)],
              ]
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              {lead && (
                <div>
                  <dt>Lead</dt>
                  <dd>
                    <Link className="link" href={`${rutaPanel()}/leads/${lead._id}/`}>
                      {lead.respuestas.nombre}
                    </Link>
                  </dd>
                </div>
              )}
            </dl>
          </section>
          {(["arranque", "mes"] as const).map((etapa) => (
            <section key={etapa} className="bloque">
              <h2>{etapa === "arranque" ? "Para arrancar" : "Cada mes"}</h2>
              <ul className="incluye">
                {incluye(etapa).map((t) => (
                  <li key={t.id}>{textoTarea(t, c.servicio)}</li>
                ))}
              </ul>
            </section>
          ))}
          {c.entrada.extras.some((x) => x.cantidad > 0) && (
            <section className="bloque">
              <h2>Extras</h2>
              <ul className="calendario">
                {c.entrada.extras
                  .filter((x) => x.cantidad > 0)
                  .map((x) => (
                    <li key={x.id}>
                      <span>
                        {x.nombre}
                        {x.cantidad > 1 && ` (${x.cantidad})`}
                        {x.detalle && <small>{x.detalle}</small>}
                      </span>
                      <span className="num">
                        {colones(x.precio * x.cantidad)}
                        {x.cobro === "mensual" && " al mes"}
                      </span>
                    </li>
                  ))}
              </ul>
            </section>
          )}
          {c.notas_internas && (
            <section className="bloque">
              <h2>Notas internas</h2>
              <p className="texto-notas">{c.notas_internas}</p>
            </section>
          )}
          {versiones.length > 1 && (
            <section className="bloque">
              <h2>Versiones</h2>
              <ul className="filas">
                {versiones.map((v) => (
                  <li key={v.version}>
                    <Link className="fila" href={`${base}${v._id}/`}>
                      <strong>Versión {v.version}</strong>
                      <span className="tag">{nombreDeEstado(v)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside className="bloque">
          <h2>Precio</h2>
          <Resumen r={c.resultado} />
          <SoloParaMi r={c.resultado} />
        </aside>
      </div>
    </>
  );
}
