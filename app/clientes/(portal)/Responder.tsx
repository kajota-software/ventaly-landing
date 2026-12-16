"use client";

import { startTransition, useActionState, useState } from "react";
import type { Resultado } from "@/lib/form";
import { responder } from "../actions";

/** Comentar, aprobar o pedir cambios. `version` es la que la persona tiene en pantalla. */
export function Responder({
  piezaId,
  version,
  porAprobar,
}: {
  piezaId: string;
  version: number;
  porAprobar: boolean;
}) {
  const [comentario, setComentario] = useState("");
  const [resultado, enviar, pending] = useActionState(async (prev: Resultado, form: FormData) => {
    const r = await responder(piezaId, prev, form);
    if (r?.ok) setComentario("");
    return r;
  }, null);

  return (
    <form
      className="nota-form"
      onSubmit={(e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => enviar(datos));
      }}
    >
      <input type="hidden" name="version" value={version} />
      <textarea
        name="comentario"
        className="field__input"
        rows={3}
        maxLength={2000}
        value={comentario}
        onChange={(e) => setComentario(e.target.value)}
        aria-label="Tu comentario"
        placeholder={porAprobar ? "Comentario. Para pedir cambios, contanos cuáles" : "Tu comentario"}
      />
      <div className="fila-botones">
        {porAprobar && (
          <>
            <button type="submit" name="que" value="aprobar" className="btn btn--primary" disabled={pending}>
              Aprobar
            </button>
            <button type="submit" name="que" value="cambios" className="btn btn--dark" disabled={pending}>
              Pedir cambios
            </button>
          </>
        )}
        <button type="submit" name="que" value="comentar" className="filtro" disabled={pending}>
          Solo comentar
        </button>
      </div>
      <p role="status" className={resultado && !resultado.ok ? "field__error" : "small"}>
        {pending ? "Enviando…" : resultado?.mensaje}
      </p>
    </form>
  );
}
