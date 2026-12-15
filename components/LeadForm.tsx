"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { STEPS, validateStep, type LeadErrors } from "@/content/lead-form";
import { waLink } from "@/site.config";
import { newEventId, readMetaCookies, readUtm, track } from "@/lib/track";

export function LeadForm() {
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<LeadErrors>({});
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const headingRefs = useRef<Array<HTMLHeadingElement | null>>([]);
  const moved = useRef(false);
  const eventIdRef = useRef<string | null>(null);

  const last = STEPS.length - 1;

  // Al cambiar de paso: foco en el título del paso y el formulario a la vista.
  useEffect(() => {
    if (!moved.current) return;
    headingRefs.current[step]?.focus({ preventScroll: true });
    const top = formRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 80) formRef.current?.scrollIntoView({ block: "start" });
  }, [step]);

  function checkStep(form: HTMLFormElement): boolean {
    const data = new FormData(form);
    const found = validateStep(STEPS[step], (name) => String(data.get(name) ?? ""));
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      form.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return false;
    }
    return true;
  }

  function goTo(next: number) {
    moved.current = true;
    setErrors({});
    setStep(next);
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setFailed(false);
    if (!checkStep(form)) return;
    if (step < last) {
      goTo(step + 1);
      return;
    }

    const values = Object.fromEntries(
      Array.from(new FormData(form).entries()).map(([k, v]) => [k, String(v).trim()]),
    );
    // Mismo id que el evento Lead del Pixel (deduplicación con la API de conversiones).
    // Se conserva entre reintentos para que el servidor no guarde el lead dos veces.
    const eventId = (eventIdRef.current ??= newEventId());

    setSending(true);
    try {
      const res = await fetch("/api/leads/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          event_id: eventId,
          ...readUtm(),
          ...readMetaCookies(),
          page_url: window.location.href,
          referrer: document.referrer || undefined,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { calificado: qualified } = (await res.json()) as { calificado: boolean };

      track(
        "Lead",
        {
          content_name: "diagnostico",
          content_category: values.que_vende,
          status: qualified ? "calificado" : "taller",
        },
        eventId,
      );
      // Le damos un instante al Pixel/GA4 para salir antes de cambiar de página.
      await new Promise((r) => setTimeout(r, 350));
      window.location.assign(qualified ? "/gracias/" : "/gracias-taller/");
    } catch {
      setSending(false);
      setFailed(true);
    }
  }

  const describedBy = (name: string) => (errors[name] ? `${name}-error` : undefined);

  return (
    <form
      ref={formRef}
      className="form"
      onSubmit={onSubmit}
      onChange={(e) => {
        const name = (e.target as unknown as HTMLInputElement).name;
        if (errors[name]) {
          setErrors((prev) => {
            const next = { ...prev };
            delete next[name];
            return next;
          });
        }
      }}
      noValidate
      data-lead-form
    >
      <div className="form__progress">
        <p className="eyebrow muted" aria-live="polite">
          Paso {step + 1} de {STEPS.length}
        </p>
        <div className="form__bar" aria-hidden="true">
          <span style={{ transform: `scaleX(${(step + 1) / STEPS.length})` }} />
        </div>
      </div>

      {STEPS.map((s, i) => (
        <div key={s.title} className="form__step" hidden={i !== step}>
          <h3
            className="h3"
            tabIndex={-1}
            ref={(el) => {
              headingRefs.current[i] = el;
            }}
          >
            {s.title}
          </h3>
          {s.fields.map((f) =>
            f.kind === "text" ? (
              <div key={f.name} className="field" data-invalid={errors[f.name] ? "" : undefined}>
                <label className="field__label" htmlFor={f.name}>
                  {f.label}
                </label>
                <input
                  id={f.name}
                  name={f.name}
                  type={f.type}
                  inputMode={f.type === "tel" ? "tel" : undefined}
                  className="field__input"
                  autoComplete={f.autoComplete}
                  defaultValue={f.defaultValue}
                  required
                  aria-invalid={!!errors[f.name]}
                  aria-describedby={describedBy(f.name)}
                />
                {errors[f.name] && (
                  <p id={`${f.name}-error`} className="field__error">
                    {errors[f.name]}
                  </p>
                )}
              </div>
            ) : (
              <fieldset
                key={f.name}
                className="field"
                data-invalid={errors[f.name] ? "" : undefined}
                aria-describedby={describedBy(f.name)}
              >
                <legend className="field__label" style={{ marginBottom: 8 }}>
                  {f.label}
                </legend>
                <div className="segmented">
                  {f.options.map((o) => (
                    <label key={o.value}>
                      <input type="radio" name={f.name} value={o.value} required />
                      <span>{o.label}</span>
                    </label>
                  ))}
                </div>
                {errors[f.name] && (
                  <p id={`${f.name}-error`} className="field__error">
                    {errors[f.name]}
                  </p>
                )}
              </fieldset>
            ),
          )}
        </div>
      ))}

      {/* Campo trampa: las personas no lo ven; si viene lleno, es un bot. */}
      <div className="form__extra" aria-hidden="true">
        <input type="text" name="campo_extra" tabIndex={-1} autoComplete="off" />
      </div>

      <div style={{ display: "grid", gap: 16 }}>
        <div className="form__nav">
          {step > 0 && (
            <button type="button" className="form__back" onClick={() => goTo(step - 1)}>
              Atrás
            </button>
          )}
          <button type="submit" className="btn btn--primary form__submit" disabled={sending}>
            {step < last ? "Siguiente" : sending ? "Enviando…" : "Enviar y agendar"}
          </button>
        </div>
        <p className="form__status" data-type="error" role="alert">
          {failed && (
            <>
              No pudimos enviar el formulario. Probá de nuevo o{" "}
              <a className="link" href={waLink()} target="_blank" rel="noopener noreferrer">
                escribinos por WhatsApp
              </a>
              .
            </>
          )}
        </p>
        <p className="form__alt small muted">
          ¿Preferís escribirnos?{" "}
          <a className="link" href={waLink()} target="_blank" rel="noopener noreferrer">
            Abrí WhatsApp
          </a>
        </p>
      </div>
    </form>
  );
}
