"use client";

import { useState, useTransition } from "react";
import { copiarEnlace } from "../../portal-actions";

/** El enlace se crea al pedirlo: en la base solo queda su huella, no se puede volver a leer. */
export function CopiarEnlace({ clienteId }: { clienteId: string }) {
  const [url, setUrl] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [pending, empezar] = useTransition();

  async function copiar(texto: string) {
    try {
      await navigator.clipboard.writeText(texto);
      setMensaje("Copiado.");
    } catch {
      setMensaje("Copialo del cuadro.");
    }
  }

  return (
    <div className="copiar">
      <button
        type="button"
        className="btn btn--dark"
        disabled={pending}
        onClick={() =>
          empezar(async () => {
            const r = await copiarEnlace(clienteId);
            if (r.error) return setMensaje(r.error);
            setUrl(r.url);
            await copiar(r.url);
          })
        }
      >
        {pending ? "Creando…" : "Copiar enlace"}
      </button>
      {url && (
        <input
          className="field__input"
          value={url}
          readOnly
          aria-label="Enlace para crear la contraseña"
          onFocus={(e) => e.target.select()}
        />
      )}
      <p role="status" className="small">
        {mensaje}
      </p>
    </div>
  );
}
