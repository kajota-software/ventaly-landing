import type { Filter } from "mongodb";
import Link from "next/link";
import { etiqueta, nombreCalificacion, nombreOrigen, soloDigitos } from "@/content/lead-form";
import { exigirRuta, requirePermiso, rutaPanel } from "@/lib/auth";
import { leads, type Lead } from "@/lib/db";
import { ESTADOS, esEstado, nombreEstado } from "@/lib/estados";
import { fecha } from "@/lib/fecha";

const POR_PAGINA = 25;

type Props = {
  params: Promise<{ acceso: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Leads({ params, searchParams }: Props) {
  await exigirRuta(params);
  await requirePermiso("leads:ver");

  const sp = await searchParams;
  const uno = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const estado = esEstado(uno("estado")) ? uno("estado") : "";
  const tipo = ["calificado", "taller", "sin_calificar"].includes(uno("tipo")) ? uno("tipo") : "";
  const q = uno("q").trim().slice(0, 80);

  // Búsqueda y tipo aplican también a los totales; el estado, solo a la lista.
  const base: Filter<Lead> = {};
  if (tipo) base.calificado = tipo === "sin_calificar" ? null : tipo === "calificado";
  if (q) {
    const regex = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    const digitos = soloDigitos(q);
    base.$or = [
      { "respuestas.nombre": regex },
      { "respuestas.negocio": regex },
      ...(digitos.length >= 3 ? [{ whatsapp_digitos: { $regex: digitos } }] : []),
    ];
  }
  const filtro: Filter<Lead> = estado ? { ...base, estado } : base;

  const col = await leads();
  const grupos = await col
    .aggregate<{ _id: string; n: number }>([
      { $match: base },
      { $group: { _id: "$estado", n: { $sum: 1 } } },
    ])
    .toArray();
  const porEstado = new Map(grupos.map((g) => [g._id, g.n]));
  const todos = grupos.reduce((suma, g) => suma + g.n, 0);
  const total = estado ? (porEstado.get(estado) ?? 0) : todos;

  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const pagina = Math.min(paginas, Math.max(1, Math.floor(Number(uno("pagina"))) || 1));
  const lista = await col
    .find(filtro)
    .sort({ creado_en: -1 })
    .skip((pagina - 1) * POR_PAGINA)
    .limit(POR_PAGINA)
    .toArray();

  const ruta = `${rutaPanel()}/leads/`;
  const url = (cambios: Record<string, string>) => {
    const query = new URLSearchParams();
    for (const [k, v] of Object.entries({ estado, tipo, q, ...cambios })) if (v) query.set(k, v);
    const s = query.toString();
    return s ? `${ruta}?${s}` : ruta;
  };

  return (
    <>
      <h1 className="panel__titulo">Leads</h1>

      <nav className="filtros" aria-label="Filtrar por estado">
        {[{ value: "", label: "Todos" }, ...ESTADOS].map((e) => (
          <Link
            key={e.value}
            href={url({ estado: e.value })}
            className="filtro"
            aria-current={estado === e.value ? "page" : undefined}
          >
            {e.label} <span>{e.value ? (porEstado.get(e.value) ?? 0) : todos}</span>
          </Link>
        ))}
      </nav>

      <form className="buscador" action={ruta} key={`${q}|${tipo}|${estado}`}>
        {estado && <input type="hidden" name="estado" value={estado} />}
        <input
          type="search"
          name="q"
          defaultValue={q}
          className="field__input"
          placeholder="Nombre, negocio o WhatsApp"
          aria-label="Buscar por nombre, negocio o WhatsApp"
        />
        <select name="tipo" defaultValue={tipo} className="field__input" aria-label="Tipo de lead">
          <option value="">Todos los tipos</option>
          <option value="calificado">Solo calificados</option>
          <option value="taller">Solo taller</option>
          <option value="sin_calificar">Sin calificar</option>
        </select>
        <button type="submit" className="btn btn--dark">
          Buscar
        </button>
      </form>

      {lista.length === 0 ? (
        <p className="vacio">
          {q || tipo || estado ? (
            <>
              No hay leads con estos filtros.{" "}
              <Link className="link" href={ruta}>
                Ver todos
              </Link>
            </>
          ) : (
            "Todavía no hay leads. Cuando alguien complete el formulario, aparece acá."
          )}
        </p>
      ) : (
        <ul className="leads">
          {lista.map((l) => (
            <li key={String(l._id)}>
              <Link href={`${ruta}${l._id}/`} className="lead">
                <span className="lead__quien">
                  <strong>{l.respuestas.nombre}</strong>
                  <span>{l.respuestas.negocio}</span>
                </span>
                <span className="lead__datos">
                  {[
                    etiqueta("que_vende", l.respuestas.que_vende ?? ""),
                    etiqueta("provincia", l.respuestas.provincia ?? ""),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                  <br />
                  {l.respuestas.inversion
                    ? `Inversión: ${etiqueta("inversion", l.respuestas.inversion)}`
                    : l.respuestas.whatsapp}
                </span>
                <span className="lead__tags">
                  <span className="tag" data-estado={l.estado}>
                    {nombreEstado(l.estado)}
                  </span>
                  <span className="tag">{nombreCalificacion(l.calificado)}</span>
                  <span className="tag">Origen: {nombreOrigen(l.tipo_origen)}</span>
                </span>
                <time className="lead__fecha" dateTime={l.creado_en.toISOString()}>
                  {fecha(l.creado_en)}
                </time>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {paginas > 1 && (
        <nav className="paginas" aria-label="Páginas">
          {pagina > 1 && (
            <Link className="link" href={url({ pagina: String(pagina - 1) })}>
              Anterior
            </Link>
          )}
          <span>
            Página {pagina} de {paginas}
          </span>
          {pagina < paginas && (
            <Link className="link" href={url({ pagina: String(pagina + 1) })}>
              Siguiente
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
