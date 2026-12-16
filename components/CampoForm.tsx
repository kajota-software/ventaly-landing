import type { Field } from "@/content/lead-form";

/** Una pregunta con su error. La usan el formulario de diagnóstico y el corto de WhatsApp. */
export function CampoForm({
  campo: f,
  error,
  prefijo = "",
}: {
  campo: Field;
  error?: string;
  /** Evita ids repetidos cuando hay dos formularios en la página. */
  prefijo?: string;
}) {
  const id = `${prefijo}${f.name}`;
  const idError = `${id}-error`;
  const mensaje = error && (
    <p id={idError} className="field__error">
      {error}
    </p>
  );

  if (f.kind === "text") {
    return (
      <div className="field" data-invalid={error ? "" : undefined}>
        <label className="field__label" htmlFor={id}>
          {f.label}
        </label>
        <input
          id={id}
          name={f.name}
          type={f.type}
          inputMode={f.type === "tel" ? "tel" : undefined}
          className="field__input"
          autoComplete={f.autoComplete}
          defaultValue={f.defaultValue}
          required
          aria-invalid={!!error}
          aria-describedby={error ? idError : undefined}
        />
        {mensaje}
      </div>
    );
  }
  return (
    <fieldset
      className="field"
      data-invalid={error ? "" : undefined}
      aria-describedby={error ? idError : undefined}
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
      {mensaje}
    </fieldset>
  );
}
