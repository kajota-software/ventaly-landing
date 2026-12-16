/** Contraseña nueva, con el correo oculto para que el gestor de contraseñas la guarde bien. */
export function CamposClave({
  correo,
  minimo,
  pedirActual = false,
}: {
  correo: string;
  minimo: number;
  pedirActual?: boolean;
}) {
  const campos = [
    ...(pedirActual ? [{ name: "actual", label: "Contraseña actual", auto: "current-password" }] : []),
    { name: "nueva", label: `Contraseña nueva (mínimo ${minimo} caracteres)`, auto: "new-password" },
    { name: "repetir", label: "Repetí la contraseña", auto: "new-password" },
  ];
  return (
    <>
      <input type="text" name="usuario" value={correo} autoComplete="username" readOnly hidden />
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
    </>
  );
}
