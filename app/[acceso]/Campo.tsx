import type { CampoCliente } from "@/content/cliente";
import { STEPS } from "@/content/lead-form";

/** Un dato de la ficha. `marcar` señala los que faltan. */
export function Campo({
  campo,
  valor,
  marcar = true,
  requerido = false,
}: {
  campo: CampoCliente;
  valor: string;
  marcar?: boolean;
  requerido?: boolean;
}) {
  const pregunta = STEPS.flatMap((s) => s.fields).find((f) => f.name === campo.opcionesDe);
  const comun = {
    id: campo.name,
    name: campo.name,
    className: "field__input",
    defaultValue: valor,
    required: requerido && campo.requerido,
    "aria-describedby": campo.ayuda ? `${campo.name}-ayuda` : undefined,
  };
  return (
    <div className={campo.largo ? "field field--ancho" : "field"}>
      <label className="field__label" htmlFor={campo.name}>
        {campo.label}
        {marcar && campo.requerido && !valor && <span className="falta">Falta</span>}
      </label>
      {pregunta?.kind === "choice" ? (
        <select {...comun}>
          <option value="">Elegí una opción</option>
          {pregunta.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : campo.largo ? (
        <textarea {...comun} rows={3} maxLength={4000} />
      ) : (
        <input {...comun} type={campo.tipo ?? "text"} maxLength={200} autoComplete="off" />
      )}
      {campo.ayuda && (
        <p id={`${campo.name}-ayuda`} className="field__ayuda">
          {campo.ayuda}
        </p>
      )}
    </div>
  );
}
