"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { PASO_CORTO, mensajeContacto, validateStep, type LeadErrors } from "@/content/lead-form";
import { newEventId, readMetaCookies, readUtm, track } from "@/lib/track";
import { waLink } from "@/site.config";
import { CampoForm } from "./CampoForm";
import { CrossIcon } from "./Icons";

type Tipo = "whatsapp" | "taller";

/** Lo máximo que esperamos al servidor antes de abrir WhatsApp igual. */
const ESPERA_MAX_MS = 2000;
/** Lo mínimo, para que el Pixel alcance a salir. */
const ESPERA_MIN_MS = 300;

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Formulario corto que sale antes de abrir WhatsApp.
 * Escucha los clics en cualquier enlace con data-wa="whatsapp" o data-wa="taller".
 * Esos enlaces conservan su dirección real: sin JavaScript, abren WhatsApp directo.
 */
export function WhatsAppModal() {
  const dialogo = useRef<HTMLDialogElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const origen = useRef<HTMLElement | null>(null);
  const eventId = useRef<string | null>(null);
  const [tipo, setTipo] = useState<Tipo>("whatsapp");
  const [errors, setErrors] = useState<LeadErrors>({});
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const alTocar = (e: MouseEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const enlace = (e.target as Element).closest<HTMLElement>("a[data-wa]");
      if (!enlace || !dialogo.current) return;
      e.preventDefault();
      origen.current = enlace;
      setTipo(enlace.dataset.wa === "taller" ? "taller" : "whatsapp");
      dialogo.current.showModal();
      // Al título y no al primer campo, para que el teclado del celular no tape todo.
      titulo.current?.focus();
    };
    document.addEventListener("click", alTocar);
    return () => document.removeEventListener("click", alTocar);
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const valor = (name: string) => String(data.get(name) ?? "").trim();
    const found = validateStep(PASO_CORTO, valor);
    setErrors(found);
    const primero = Object.keys(found)[0];
    if (primero) {
      form.querySelector<HTMLElement>(`[name="${primero}"]`)?.focus();
      return;
    }

    setEnviando(true);
    const id = (eventId.current ??= newEventId());
    // Que falle la medición o el guardado no puede dejar a la persona sin WhatsApp.
    try {
      track("Contact", { content_name: tipo }, id);
      const guardado = fetch("/api/leads/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true, // sigue aunque cambiemos de página
        body: JSON.stringify({
          ...Object.fromEntries(Array.from(data.entries()).map(([k, v]) => [k, String(v).trim()])),
          tipo_origen: tipo,
          event_id: id,
          ...readUtm(),
          ...readMetaCookies(),
          page_url: window.location.href,
          referrer: document.referrer || undefined,
        }),
      }).catch(() => null);
      await Promise.all([Promise.race([guardado, esperar(ESPERA_MAX_MS)]), esperar(ESPERA_MIN_MS)]);
    } catch {
      /* seguimos a WhatsApp */
    }
    // En la misma pestaña: Safari en iPhone bloquea ventanas nuevas después de una espera.
    window.location.assign(waLink(mensajeContacto(tipo, valor("nombre"), valor("que_vende"))));
    // Si se abrió la app, la página sigue acá: la dejamos lista por si vuelve.
    setTimeout(() => {
      eventId.current = null;
      setEnviando(false);
      dialogo.current?.close();
    }, 1500);
  }

  return (
    <dialog
      ref={dialogo}
      className="modal"
      aria-labelledby="wa-titulo"
      aria-describedby="wa-texto"
      onClose={() => origen.current?.focus()}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      <div className="modal__caja">
        <div className="modal__top">
          <h2 id="wa-titulo" className="h3" tabIndex={-1} ref={titulo}>
            {PASO_CORTO.title}
          </h2>
          <button
            type="button"
            className="modal__cerrar"
            aria-label="Cerrar"
            onClick={() => dialogo.current?.close()}
          >
            <CrossIcon />
          </button>
        </div>
        <p id="wa-texto" className="modal__texto">
          Así te respondemos con algo útil desde el primer mensaje.
        </p>
        <form
          className="form"
          noValidate
          onSubmit={onSubmit}
          onChange={(e) => {
            const name = (e.target as unknown as HTMLInputElement).name;
            if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
          }}
        >
          {PASO_CORTO.fields.map((f) => (
            <CampoForm key={f.name} campo={f} error={errors[f.name]} prefijo="wa-" />
          ))}
          <div className="form__extra" aria-hidden="true">
            <input type="text" name="campo_extra" tabIndex={-1} autoComplete="off" />
          </div>
          <button type="submit" className="btn btn--primary" disabled={enviando}>
            {enviando ? "Abriendo WhatsApp…" : "Continuar a WhatsApp"}
          </button>
          <p className="small muted modal__legal">
            Cuidamos tus datos.{" "}
            <Link className="link" href="/privacidad/" prefetch={false}>
              Privacidad
            </Link>
          </p>
        </form>
      </div>
    </dialog>
  );
}
