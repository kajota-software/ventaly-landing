import type { ObjectId } from "mongodb";
import { BotonEnviar } from "@/app/[acceso]/BotonEnviar";
import { correosFallidos } from "@/lib/db";
import { fecha } from "@/lib/fecha";
import { descartarCorreo, reenviarCorreo } from "./portal-actions";

/** Correos que no salieron. Sin cliente, muestra los de todos. */
export async function CorreosFallidos({ clienteId }: { clienteId?: ObjectId }) {
  const lista = await (await correosFallidos())
    .find(clienteId ? { "mensaje.cliente_id": clienteId } : {})
    .sort({ creado_en: -1 })
    .limit(20)
    .toArray();
  if (lista.length === 0) return null;
  return (
    <section className="aviso aviso--error" aria-label="Correos sin enviar">
      <strong>
        {lista.length === 1 ? "1 correo no se envió" : `${lista.length} correos no se enviaron`}
      </strong>
      <ul>
        {lista.map((c) => (
          <li key={c._id}>
            <span>
              {c.mensaje.asunto}
              <br />
              <span className="muted">
                {fecha(c.creado_en)} · {c.error}
              </span>
            </span>
            <span className="fila-botones">
              <form action={reenviarCorreo.bind(null, c._id)}>
                <BotonEnviar className="filtro">Reenviar</BotonEnviar>
              </form>
              <form action={descartarCorreo.bind(null, c._id)}>
                <BotonEnviar className="filtro">Descartar</BotonEnviar>
              </form>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
