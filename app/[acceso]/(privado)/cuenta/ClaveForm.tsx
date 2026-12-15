"use client";

import { useActionState } from "react";
import { cambiarClave } from "@/app/[acceso]/actions";

export function ClaveForm({ usuario, minimo }: { usuario: string; minimo: number }) {
  const [resultado, action, pending] = useActionState(cambiarClave, null);
  const campos = [
    { name: "actual", label: "Contraseña actual", auto: "current-password" },
    { name: "nueva", label: `Contraseña nueva (mínimo ${minimo} caracteres)`, auto: "new-password" },
    { name: "repetir", label: "Repetí la contraseña nueva", auto: "new-password" },
  ];
  return (
    <form action={action} className="cuenta">
      {/* Para que el gestor de contraseñas sepa qué cuenta actualizar. */}
      <input type="text" name="usuario" value={usuario} autoComplete="username" readOnly hidden />
      {campos.map((c) => (
        <div className="field" key={c.name}>
          <label className="field__label" htmlFor={c.name}>
            {c.label}
          </label>
          <input
            id={c.name}
            name={c.name}
            type="password"
            className="field__input"
            autoComplete={c.auto}
            minLength={c.name === "actual" ? undefined : minimo}
            required
          />
        </div>
      ))}
      <p role="status" className={resultado && !resultado.ok ? "field__error" : "small"}>
        {resultado?.mensaje}
      </p>
      <button type="submit" className="btn btn--primary" disabled={pending}>
        {pending ? "Guardando…" : "Cambiar contraseña"}
      </button>
    </form>
  );
}
