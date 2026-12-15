import { randomUUID } from "node:crypto";
import { ObjectId } from "mongodb";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BotonEnviar } from "@/app/[acceso]/BotonEnviar";
import { CamposMonto } from "@/app/[acceso]/CamposMonto";
import { FormAccion } from "@/app/[acceso]/FormAccion";
import { CATEGORIAS } from "@/content/contabilidad";
import { exigirRuta, requirePermiso, rutaPanel } from "@/lib/auth";
import { clientes, movimientos } from "@/lib/db";
import { montoEditable } from "@/lib/dinero";
import { hoy } from "@/lib/fecha";
import { borrarMovimiento, guardarMovimiento } from "../../actions";

export default async function EditarMovimiento({
  params,
}: {
  params: Promise<{ acceso: string; id: string }>;
}) {
  await exigirRuta(params);
  await requirePermiso("finanzas:editar");

  const { id } = await params;
  const ruta = `${rutaPanel()}/contabilidad/`;
  const m = ObjectId.isValid(id)
    ? await (await movimientos()).findOne({ _id: new ObjectId(id) })
    : null;
  if (!m && id !== "nuevo") redirect(ruta);
  const lista = await (await clientes())
    .find({}, { projection: { "datos.nombre": 1, "datos.negocio": 1 } })
    .sort({ "datos.nombre": 1 })
    .toArray();
  // Si el cliente se borró, el movimiento conserva el nombre pero ya no el enlace.
  const clienteId = lista.some((c) => m?.cliente_id?.equals(c._id)) ? String(m?.cliente_id) : "";

  return (
    <div className="angosto">
      <Link href={m ? `${ruta}?mes=${m.fecha.slice(0, 7)}` : ruta} className="volver">
        ← Ingresos y gastos
      </Link>
      <h1 className="panel__titulo">{m ? "Editar movimiento" : "Ingreso o gasto nuevo"}</h1>
      <FormAccion accion={guardarMovimiento.bind(null, id)} boton="Guardar">
        {!m && <input type="hidden" name="envio_id" value={randomUUID()} />}
        <div className="field">
          <label className="field__label" htmlFor="categoria">
            Categoría
          </label>
          <select
            id="categoria"
            name="categoria"
            className="field__input"
            defaultValue={m?.categoria ?? ""}
            required
          >
            <option value="" disabled>
              Elegí una categoría
            </option>
            <optgroup label="Ingresos">
              {CATEGORIAS.ingreso.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Gastos">
              {CATEGORIAS.gasto.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
        <CamposMonto
          monto={montoEditable(m?.monto, m?.moneda)}
          moneda={m?.moneda}
          tipoCambio={montoEditable(m?.tipo_cambio)}
        />
        <div className="field">
          <label className="field__label" htmlFor="fecha">
            Fecha
          </label>
          <input
            id="fecha"
            name="fecha"
            type="date"
            className="field__input"
            defaultValue={m?.fecha ?? hoy()}
            required
          />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="descripcion">
            Descripción (opcional)
          </label>
          <input
            id="descripcion"
            name="descripcion"
            className="field__input"
            defaultValue={m?.descripcion}
            maxLength={200}
            autoComplete="off"
          />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="cliente_id">
            Cliente (solo para ingresos)
          </label>
          <select
            id="cliente_id"
            name="cliente_id"
            className="field__input"
            defaultValue={clienteId}
          >
            <option value="">Ninguno</option>
            {lista.map((c) => (
              <option key={String(c._id)} value={String(c._id)}>
                {c.datos.nombre} · {c.datos.negocio}
              </option>
            ))}
          </select>
        </div>
      </FormAccion>
      {m && (
        <form action={borrarMovimiento.bind(null, id)} className="bloque">
          <BotonEnviar
            className="borrar"
            confirmar="¿Borrar este movimiento? Si era una mensualidad o un servicio, revisá después la fecha del próximo pago."
          >
            Borrar movimiento
          </BotonEnviar>
        </form>
      )}
    </div>
  );
}
