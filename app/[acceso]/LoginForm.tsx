"use client";

import { useActionState } from "react";
import { login } from "./actions";

export function LoginForm() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="login__form">
      <div className="field">
        <label className="field__label" htmlFor="usuario">
          Usuario
        </label>
        <input
          id="usuario"
          name="usuario"
          className="field__input"
          autoComplete="username"
          autoCapitalize="none"
          required
        />
      </div>
      <div className="field">
        <label className="field__label" htmlFor="clave">
          Contraseña
        </label>
        <input
          id="clave"
          name="clave"
          type="password"
          className="field__input"
          autoComplete="current-password"
          required
        />
      </div>
      <p className="field__error" role="alert">
        {error}
      </p>
      <button type="submit" className="btn btn--primary" disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
