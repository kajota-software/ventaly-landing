/* eslint-disable @next/next/no-img-element */
import { fechaDia } from "@/lib/fecha";
import { TextoRico } from "./Pieza";

/** El contrato como se lee y se imprime, con espacio para firmar en papel. */
export function HojaContrato({
  titulo,
  fecha,
  html,
  negocio,
}: {
  titulo: string;
  fecha: string;
  html: string;
  negocio: string;
}) {
  return (
    <article className="hoja">
      <img src="/assets/logo/ventaly-logo-black.svg" alt="Ventaly" width={92} height={22} />
      <h2>{titulo}</h2>
      <p className="muted">
        {negocio} · {fechaDia(fecha)}
      </p>
      <TextoRico html={html} />
      <div className="hoja__firmas">
        <p>Por Ventaly</p>
        <p>Por {negocio}</p>
      </div>
    </article>
  );
}
