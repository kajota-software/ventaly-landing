"use client";

import { Fragment, startTransition, useActionState, useState } from "react";
import type { Resultado } from "@/lib/form";

/**
 * Formulario del panel. Si hay un error conserva lo escrito (React, por defecto,
 * vacía el formulario después de cada acción). Con `limpiar`, se vacía al guardar.
 */
export function FormAccion({
  accion,
  boton,
  limpiar = false,
  clase = "btn--primary",
  children,
}: {
  accion: (prev: Resultado, form: FormData) => Promise<Resultado>;
  boton: string;
  limpiar?: boolean;
  clase?: "btn--primary" | "btn--dark";
  children: React.ReactNode;
}) {
  const [version, setVersion] = useState(0);
  const [resultado, enviar, pending] = useActionState(async (prev: Resultado, form: FormData) => {
    const r = await accion(prev, form);
    if (r?.ok && limpiar) setVersion((v) => v + 1);
    return r;
  }, null);

  return (
    <form
      className="ficha"
      onSubmit={(e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        startTransition(() => enviar(datos));
      }}
    >
      <Fragment key={version}>{children}</Fragment>
      <div className="ficha__pie">
        <button type="submit" className={`btn ${clase}`} disabled={pending}>
          {pending ? "Guardando…" : boton}
        </button>
        <p role="status" className={resultado && !resultado.ok ? "field__error" : "small"}>
          {!pending && resultado?.mensaje}
        </p>
      </div>
    </form>
  );
}
