import Link from "next/link";
import { redirect } from "next/navigation";
import { EtiquetaSituacion } from "@/app/[acceso]/Pieza";
import { CAMPOS_CAMPANA, ETAPAS, FASES } from "@/content/portal";
import { requireCliente } from "@/lib/auth";
import { cuanto, fechaDia, hoy } from "@/lib/fecha";
import { campanaDe, piezasDe } from "@/lib/portal";

export default async function CampanaCliente({ params }: { params: Promise<{ cid: string }> }) {
  const { cliente } = await requireCliente();
  const { cid } = await params;
  const c = await campanaDe(cliente._id, cid);
  if (!c) redirect("/clientes/marketing/");
  const piezas = await piezasDe(cliente._id, c._id);
  const fase = FASES.findIndex((f) => f.value === c.fase);
  const datos = CAMPOS_CAMPANA.filter((f) => f.name !== "nombre" && c.datos[f.name]);

  return (
    <>
      <Link href="/clientes/marketing/" className="volver">
        ← Marketing
      </Link>
      <h1 className="panel__titulo">{c.datos.nombre}</h1>

      <ol className="fases" aria-label="Fase de la campaña">
        {FASES.map((f, i) => (
          <li
            key={f.value}
            data-lista={i < fase ? "" : undefined}
            aria-current={i === fase ? "step" : undefined}
          >
            {f.label}
          </li>
        ))}
      </ol>

      {c.actividad && c.actividad.fecha >= hoy() && (
        <div className="aviso">
          <strong>Próximo: {c.actividad.titulo}</strong>
          <br />
          {fechaDia(c.actividad.fecha)} · {cuanto(c.actividad.fecha).toLowerCase()}
          {c.actividad.detalle && (
            <>
              <br />
              {c.actividad.detalle}
            </>
          )}
        </div>
      )}

      {ETAPAS.map((e) => {
        const { enfoque, mensaje } = c.etapas[e.value];
        const suyas = piezas.filter((p) => p.etapa === e.value);
        if (!enfoque && !mensaje && suyas.length === 0) return null;
        return (
          <section key={e.value} className="bloque etapa">
            <h2>{e.label}</h2>
            <dl className="datos">
              {enfoque && (
                <div>
                  <dt>Enfoque</dt>
                  <dd>{enfoque}</dd>
                </div>
              )}
              {mensaje && (
                <div>
                  <dt>Mensaje principal</dt>
                  <dd>{mensaje}</dd>
                </div>
              )}
            </dl>
            {suyas.length > 0 && (
              <ul className="piezas">
                {suyas.map((p) => (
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
          </section>
        );
      })}

      <section className="bloque ancho-medio">
        <h2>Sobre la campaña</h2>
        <dl className="datos">
          {datos.map((f) => (
            <div key={f.name}>
              <dt>{f.label}</dt>
              <dd>{c.datos[f.name]}</dd>
            </div>
          ))}
          {c.fecha_inicio && (
            <div>
              <dt>Fecha de inicio</dt>
              <dd>{fechaDia(c.fecha_inicio)}</dd>
            </div>
          )}
        </dl>
      </section>
    </>
  );
}
