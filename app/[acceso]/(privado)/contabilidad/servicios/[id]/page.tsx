import { randomUUID } from "node:crypto";
import { ObjectId } from "mongodb";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BotonEnviar } from "@/app/[acceso]/BotonEnviar";
import { CamposMonto } from "@/app/[acceso]/CamposMonto";
import { FormAccion } from "@/app/[acceso]/FormAccion";
import { exigirRuta, requirePermiso, rutaPanel } from "@/lib/auth";
import { servicios } from "@/lib/db";
import { montoEditable } from "@/lib/dinero";
import { cuanto, fechaDia, hoy } from "@/lib/fecha";
import { borrarServicio, guardarServicio, pagarServicio } from "../../actions";

export default async function EditarServicio({
  params,
}: {
  params: Promise<{ acceso: string; id: string }>;
}) {
  await exigirRuta(params);
  await requirePermiso("finanzas:editar");

  const { id } = await params;
  const ruta = `${rutaPanel()}/contabilidad/servicios/`;
  const s = ObjectId.isValid(id)
    ? await (await servicios()).findOne({ _id: new ObjectId(id) })
    : null;
  if (!s && id !== "nuevo") redirect(ruta);

  return (
    <div className="angosto">
      <Link href={ruta} className="volver">
        ← Servicios que pago
      </Link>
      <h1 className="panel__titulo">{s ? s.nombre : "Servicio nuevo"}</h1>

      {s?.activo && (
        <section className="bloque">
          <h2>Registrar pago</h2>
          <p className="small muted">
            Próximo: {fechaDia(s.proximo_pago)} ({cuanto(s.proximo_pago).toLowerCase()}). Se guarda como
            gasto y la fecha pasa al siguiente {s.frecuencia === "anual" ? "año" : "mes"}.
          </p>
          <FormAccion accion={pagarServicio.bind(null, id)} boton="Registrar pago">
            <input type="hidden" name="envio_id" value={randomUUID()} />
            <CamposMonto monto={montoEditable(s.monto, s.moneda)} moneda={s.moneda} />
            <div className="field">
              <label className="field__label" htmlFor="fecha">
                Fecha
              </label>
              <input
                id="fecha"
                name="fecha"
                type="date"
                className="field__input"
                defaultValue={hoy()}
                required
              />
            </div>
          </FormAccion>
        </section>
      )}

      <section className="bloque">
        {s && <h2>Datos del servicio</h2>}
        <FormAccion accion={guardarServicio.bind(null, id)} boton="Guardar">
          <div className="field">
            <label className="field__label" htmlFor="nombre">
              Nombre
            </label>
            <input
              id="nombre"
              name="nombre"
              className="field__input"
              defaultValue={s?.nombre}
              placeholder="Vercel, Resend, dominio…"
              maxLength={100}
              autoComplete="off"
              required
            />
          </div>
          <CamposMonto
            name="monto"
            monto={montoEditable(s?.monto, s?.moneda)}
            moneda={s?.moneda ?? "USD"}
            pedirCambio={false}
          />
          <div className="field">
            <label className="field__label" htmlFor="frecuencia">
              Se paga
            </label>
            <select
              id="frecuencia"
              name="frecuencia"
              className="field__input"
              defaultValue={s?.frecuencia ?? "mensual"}
            >
              <option value="mensual">Cada mes</option>
              <option value="anual">Cada año</option>
            </select>
          </div>
          <div className="field">
            <label className="field__label" htmlFor="proximo_pago">
              Próximo pago
            </label>
            <input
              id="proximo_pago"
              name="proximo_pago"
              type="date"
              className="field__input"
              defaultValue={s?.proximo_pago}
              required
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="activo">
              Estado
            </label>
            <select
              id="activo"
              name="activo"
              className="field__input"
              defaultValue={s && !s.activo ? "no" : "si"}
            >
              <option value="si">Activo</option>
              <option value="no">Inactivo</option>
            </select>
          </div>
        </FormAccion>
      </section>
      {s && (
        <form action={borrarServicio.bind(null, id)} className="bloque">
          <BotonEnviar
            className="borrar"
            confirmar={`¿Borrar ${s.nombre}? Los pagos ya registrados se conservan.`}
          >
            Borrar servicio
          </BotonEnviar>
        </form>
      )}
    </div>
  );
}
