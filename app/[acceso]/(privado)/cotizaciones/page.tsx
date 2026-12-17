import Link from "next/link";
import { exigirRuta, requirePermiso, rutaPanel } from "@/lib/auth";
import { colones } from "@/lib/cotizaciones/cotizacion-calculo";
import { alDia, ESTADOS_COTIZACION, estaVencida, leerAjustesGuardados, nombreDeEstado } from "@/lib/cotizaciones/servidor";
import { cotizaciones } from "@/lib/db";
import { fechaLarga } from "@/lib/fecha";

const POR_PAGINA = 25;

type Props = {
  params: Promise<{ acceso: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const simple = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

export default async function Cotizaciones({ params, searchParams }: Props) {
  await exigirRuta(params);
  await requirePermiso("cotizaciones:ver");
  const sp = await searchParams;
  const uno = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const estado =
    uno("estado") === "vencida" ? "vencida" : (ESTADOS_COTIZACION.find((e) => e.value === uno("estado"))?.value ?? "");
  const q = uno("q").trim().slice(0, 80);

  // Se leen todas: son pocas, y las cifras de arriba dependen de comparar versiones.
  const [ajustes, guardadas] = await Promise.all([
    leerAjustesGuardados(),
    (await cotizaciones()).find().sort({ creado_en: -1 }).toArray(),
  ]);
  const todas = guardadas.map((c) => alDia(c, ajustes));

  // De cada número vale la última versión que salió.
  const vigentes = new Map<string, (typeof todas)[number]>();
  for (const c of todas) {
    if (c.estado !== "borrador" && c.version > (vigentes.get(c.numero)?.version ?? 0)) vigentes.set(c.numero, c);
  }
  const reemplazada = (c: (typeof todas)[number]) =>
    c.estado === "enviada" && vigentes.get(c.numero)!.version > c.version;
  const salidas = [...vigentes.values()];
  const porResponder = salidas.filter((c) => c.estado === "enviada" && !estaVencida(c));
  const aceptadas = salidas.filter((c) => c.estado === "aceptada").length;
  const respondidas = aceptadas + salidas.filter((c) => c.estado === "rechazada").length;

  const tipoDe = (c: (typeof todas)[number]) => (estaVencida(c) ? "vencida" : c.estado);
  const buscadas = todas.filter((c) =>
    simple([c.numero, c.negocio, c.contacto, c.whatsapp].join(" ")).includes(simple(q)),
  );
  const filtradas = estado ? buscadas.filter((c) => tipoDe(c) === estado) : buscadas;
  const paginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const pagina = Math.min(paginas, Math.max(1, Math.floor(Number(uno("pagina"))) || 1));
  const lista = filtradas.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);

  const ruta = `${rutaPanel()}/cotizaciones/`;
  const url = (cambios: Record<string, string>) => {
    const query = new URLSearchParams();
    for (const [k, v] of Object.entries({ estado, q, ...cambios })) if (v) query.set(k, v);
    const s = query.toString();
    return s ? `${ruta}?${s}` : ruta;
  };

  return (
    <>
      <div className="bloque__top">
        <h1 className="panel__titulo">Cotizaciones</h1>
        <div className="fila-botones">
          <Link href={`${ruta}ajustes/`} className="filtro">
            Ajustes
          </Link>
          <Link href={`${ruta}nueva/`} className="btn btn--primary">
            Nueva cotización
          </Link>
        </div>
      </div>
      {ajustes.config.iva_modo === "por_definir" && (
        <p className="aviso">
          Falta definir el IVA en{" "}
          <Link className="link" href={`${ruta}ajustes/`}>
            Ajustes
          </Link>
          . Hasta entonces no se pueden enviar cotizaciones.
        </p>
      )}
      <dl className="tarjetas">
        <div className="tarjeta">
          <dt>Por responder</dt>
          <dd className="num">{colones(porResponder.reduce((n, c) => n + c.resultado.total_periodo, 0))}</dd>
          <dd className="tarjeta__nota">
            {porResponder.length === 1 ? "1 cotización" : `${porResponder.length} cotizaciones`}
          </dd>
        </div>
        <div className="tarjeta">
          <dt>Aceptadas</dt>
          <dd className="num">{respondidas ? `${Math.round((aceptadas / respondidas) * 100)}%` : "–"}</dd>
          <dd className="tarjeta__nota">
            {respondidas ? `${aceptadas} de ${respondidas} respondidas` : "Todavía no hay respuestas"}
          </dd>
        </div>
      </dl>

      <nav className="filtros" aria-label="Filtrar por estado">
        {[
          { value: "", plural: "Todas" },
          ...ESTADOS_COTIZACION.slice(0, 2),
          { value: "vencida", plural: "Vencidas" },
          ...ESTADOS_COTIZACION.slice(2),
        ].map((e) => (
          <Link
            key={e.value}
            href={url({ estado: e.value })}
            className="filtro"
            aria-current={estado === e.value ? "page" : undefined}
          >
            {e.plural}{" "}
            <span>{e.value ? buscadas.filter((c) => tipoDe(c) === e.value).length : buscadas.length}</span>
          </Link>
        ))}
      </nav>
      <form className="buscador" action={ruta} key={`${q}|${estado}`}>
        {estado && <input type="hidden" name="estado" value={estado} />}
        <input
          type="search"
          name="q"
          defaultValue={q}
          className="field__input"
          placeholder="Número, negocio, contacto o WhatsApp"
          aria-label="Buscar por número, negocio, contacto o WhatsApp"
        />
        <button type="submit" className="btn btn--dark">
          Buscar
        </button>
      </form>

      {lista.length === 0 ? (
        <p className="vacio">
          {todas.length > 0 ? "No hay cotizaciones con estos filtros." : "Todavía no hay cotizaciones."}
        </p>
      ) : (
        <ul className="leads">
          {lista.map((c) => (
            <li key={String(c._id)}>
              <Link href={`${ruta}${c._id}/`} className="lead">
                <span className="lead__quien">
                  <strong>{c.negocio}</strong>
                  <span className="num">
                    {c.numero}
                    {c.version > 1 && ` v${c.version}`}
                  </span>
                </span>
                <span className="lead__datos">
                  {c.resultado.pago_inicial > 0 && (
                    <>
                      <span className="num">{colones(c.resultado.pago_inicial)}</span> para empezar
                      <br />
                    </>
                  )}
                  <span className="num">{colones(c.resultado.mes_normal)}</span> al mes
                </span>
                <span className="lead__tags">
                  <span className="tag" data-vencido={estaVencida(c) || undefined}>
                    {nombreDeEstado(c)}
                  </span>
                  {reemplazada(c) && <span className="tag">Reemplazada</span>}
                </span>
                <span className="lead__fecha">
                  {fechaLarga(c.enviada_en ?? c.creado_en)}
                  {c.vence_en && (
                    <>
                      <br />
                      Vence: {fechaLarga(c.vence_en)}
                    </>
                  )}
                </span>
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
