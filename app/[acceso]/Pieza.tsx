import type { detallePieza } from "@/lib/portal";
import { SITUACIONES, type Situacion } from "@/content/portal";

type Detalle = ReturnType<typeof detallePieza>;

export function EtiquetaSituacion({ valor }: { valor: Situacion }) {
  return (
    <span className="tag" data-situacion={valor}>
      {SITUACIONES[valor]}
    </span>
  );
}

/** El HTML ya viene limpio de la base (ver content/texto-rico.ts). */
export function TextoRico({ html }: { html: string }) {
  return html ? <div className="rico" dangerouslySetInnerHTML={{ __html: html }} /> : null;
}

export function Comentarios({ lista }: { lista: Detalle["comentarios"] }) {
  if (lista.length === 0) return <p className="small muted">Todavía no hay comentarios.</p>;
  return (
    <ul className="notas">
      {lista.map((c, i) => (
        <li key={i}>
          {c.cambios && <span className="tag">Pidió cambios</span>}
          <p>{c.texto}</p>
          <time>
            {c.autor} · {c.fecha}
          </time>
        </li>
      ))}
    </ul>
  );
}

export function VersionesAprobadas({ lista }: { lista: Detalle["aprobaciones"] }) {
  if (lista.length === 0) return null;
  return (
    <section className="bloque">
      <h2>Versiones aprobadas</h2>
      {lista.map((a) => (
        <details key={`${a.version}-${a.fecha}`} className="mas version">
          <summary>
            Versión {a.version} · {a.por} · {a.fecha}
          </summary>
          <h3>{a.titulo}</h3>
          {a.descripcion && <p className="muted">{a.descripcion}</p>}
          <TextoRico html={a.html} />
          {a.video_url && <EnlaceDrive url={a.video_url}>Ver el video</EnlaceDrive>}
        </details>
      ))}
    </section>
  );
}

export function EnlaceDrive({ url, children }: { url: string; children: React.ReactNode }) {
  return (
    <a className="link" href={url} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}
