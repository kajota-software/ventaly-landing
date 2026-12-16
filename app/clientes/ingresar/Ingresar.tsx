"use client";

import { startTransition, useActionState } from "react";
import { waLink } from "@/site.config";
import { ingresar, type Ingreso } from "../actions";

const TITULOS: Record<Ingreso["paso"], string> = {
  correo: "Entrá a tu espacio",
  clave: "Escribí tu contraseña",
  enlace: "Revisá tu correo",
  olvide: "Revisá tu correo",
  solicitud: "Pedí tu acceso",
  pendiente: "Solicitud recibida",
  bloqueado: "Escribinos para entrar",
};

const CAMPOS = [
  { name: "nombre", label: "Tu nombre", type: "text", auto: "name" },
  { name: "whatsapp", label: "WhatsApp", type: "tel", auto: "tel" },
  { name: "negocio", label: "Nombre del negocio", type: "text", auto: "organization" },
  { name: "servicios", label: "Qué vendés", type: "text", auto: "off" },
];

export function Ingresar() {
  const [estado, enviar, pending] = useActionState<Ingreso, FormData>(ingresar, {
    paso: "correo",
    correo: "",
  });
  const { paso, correo, error } = estado;
  const mensaje = {
    enlace: "Te mandamos un correo para crear tu contraseña.",
    olvide: "Te mandamos un correo para crear una contraseña nueva.",
    pendiente: "Ya recibimos tu solicitud. Te avisamos por correo cuando esté lista.",
    bloqueado: "Para ingresar, escribinos por WhatsApp.",
  }[paso as string];

  return (
    <>
      <h1 className="h3">{TITULOS[paso]}</h1>
      {/* Sin `action` para que React no borre lo escrito cuando hay un error. */}
      <form
        className="login__form"
        onSubmit={(e) => {
          e.preventDefault();
          const boton = (e.nativeEvent as SubmitEvent).submitter;
          const datos = new FormData(e.currentTarget, boton);
          startTransition(() => enviar(datos));
        }}
      >
        {paso === "correo" ? (
          <div className="field">
            <label className="field__label" htmlFor="correo">
              Correo
            </label>
            <input
              id="correo"
              name="correo"
              type="email"
              className="field__input"
              autoComplete="username"
              autoCapitalize="none"
              defaultValue={correo}
              maxLength={200}
              required
            />
          </div>
        ) : (
          <>
            <p className="login__correo">{correo}</p>
            <input type="hidden" name="correo" value={correo} />
          </>
        )}

        {paso === "clave" && (
          <div className="field">
            {/* Para que el gestor de contraseñas sepa de qué cuenta es. */}
            <input type="text" value={correo} autoComplete="username" readOnly hidden />
            <label className="field__label" htmlFor="clave">
              Contraseña
            </label>
            <input
              id="clave"
              name="clave"
              type="password"
              className="field__input"
              autoComplete="current-password"
              autoFocus
              required
            />
          </div>
        )}

        {paso === "solicitud" && (
          <>
            <p className="small muted">
              Este correo todavía no está registrado. Dejanos tus datos y te avisamos.
            </p>
            {CAMPOS.map((c) => (
              <div key={c.name} className="field">
                <label className="field__label" htmlFor={c.name}>
                  {c.label}
                </label>
                <input
                  id={c.name}
                  name={c.name}
                  type={c.type}
                  className="field__input"
                  autoComplete={c.auto}
                  defaultValue={c.name === "whatsapp" ? "+506 " : undefined}
                  maxLength={200}
                  required
                />
              </div>
            ))}
            <div className="form__extra" aria-hidden="true">
              <input type="text" name="campo_extra" tabIndex={-1} autoComplete="off" />
            </div>
          </>
        )}

        {mensaje && <p>{mensaje}</p>}
        <p className="field__error" role="alert">
          {error}
        </p>

        {(paso === "correo" || paso === "clave" || paso === "solicitud") && (
          <button type="submit" name="intento" value={paso} className="btn btn--primary" disabled={pending}>
            {pending
              ? "Un momento…"
              : { correo: "Siguiente", clave: "Entrar", solicitud: "Enviar solicitud" }[paso]}
          </button>
        )}
        {paso === "clave" && (
          <button
            type="submit"
            name="intento"
            value="olvide"
            className="panel__salir"
            formNoValidate
            disabled={pending}
          >
            Olvidé mi contraseña
          </button>
        )}
        {paso === "bloqueado" && (
          <a
            className="btn btn--primary"
            href={waLink("Hola, quiero entrar a mi espacio en Ventaly.")}
            target="_blank"
            rel="noopener noreferrer"
          >
            Escribir por WhatsApp
          </a>
        )}
      </form>
      {paso !== "correo" && (
        // Recarga a propósito: vuelve a empezar desde el correo.
        // eslint-disable-next-line @next/next/no-html-link-for-pages
        <a className="volver" href="/clientes/ingresar/">
          Usar otro correo
        </a>
      )}
    </>
  );
}
