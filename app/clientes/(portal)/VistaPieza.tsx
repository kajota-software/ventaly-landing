import Link from "next/link";
import {
  Comentarios,
  EnlaceDrive,
  EtiquetaSituacion,
  TextoRico,
  VersionesAprobadas,
} from "@/app/[acceso]/Pieza";
import type { PiezaPortal } from "@/lib/portal";
import { Responder } from "./Responder";

/** Una tarjeta o un guion, como lo ve el cliente. */
export function VistaPieza({
  pieza: p,
  volver,
}: {
  pieza: PiezaPortal;
  volver: { href: string; label: string };
}) {
  return (
    <div className="lectura">
      <Link href={volver.href} className="volver">
        ← {volver.label}
      </Link>
      <div className="bloque__top">
        <h1 className="panel__titulo">{p.titulo}</h1>
        {p.situacion !== "compartida" && <EtiquetaSituacion valor={p.situacion} />}
      </div>
      {p.descripcion && <p className="muted">{p.descripcion}</p>}
      <TextoRico html={p.html} />
      {p.video_url && (
        <p className="bloque">
          <EnlaceDrive url={p.video_url}>Ver el video</EnlaceDrive>
        </p>
      )}
      <section className="bloque">
        <h2>{p.situacion === "pendiente" ? "¿Lo aprobás?" : "Comentarios"}</h2>
        <Responder
          piezaId={p.id}
          version={p.version}
          porAprobar={p.situacion === "pendiente" || p.situacion === "cambios"}
        />
        <Comentarios lista={p.comentarios} />
      </section>
      <VersionesAprobadas lista={p.aprobaciones} />
    </div>
  );
}
