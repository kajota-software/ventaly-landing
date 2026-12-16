import Link from "next/link";
import { Campo } from "@/app/[acceso]/Campo";
import { FormAccion } from "@/app/[acceso]/FormAccion";
import { EtiquetaSituacion } from "@/app/[acceso]/Pieza";
import { DATOS_NEGOCIO } from "@/content/portal";
import { requireCliente } from "@/lib/auth";
import { piezasDe } from "@/lib/portal";
import { guardarMisDatos } from "../../actions";

export default async function MiNegocio() {
  const { cliente } = await requireCliente();
  const tarjetas = await piezasDe(cliente._id, null);
  return (
    <>
      <h1 className="panel__titulo">Mi negocio</h1>
      {tarjetas.length > 0 && (
        <ul className="piezas">
          {tarjetas.map((p) => (
            <li key={p.id}>
              <Link className="pieza" href={p.ruta}>
                {p.situacion !== "compartida" && <EtiquetaSituacion valor={p.situacion} />}
                <strong>{p.titulo}</strong>
                <span>{p.descripcion}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <section className="bloque ancho-medio">
        <h2>Datos de tu negocio</h2>
        <FormAccion accion={guardarMisDatos.bind(null, "negocio")} boton="Guardar cambios">
          <div className="grupo">
            {DATOS_NEGOCIO.map((c) => (
              <Campo key={c.name} campo={c} valor={cliente.datos[c.name] ?? ""} requerido />
            ))}
          </div>
        </FormAccion>
      </section>
    </>
  );
}
