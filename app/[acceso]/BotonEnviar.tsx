"use client";

import { useFormStatus } from "react-dom";

/** Botón de un formulario suelto: se apaga al enviar y, si se pide, confirma antes. */
export function BotonEnviar({
  children,
  className,
  confirmar,
}: {
  children: React.ReactNode;
  className: string;
  confirmar?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      onClick={(e) => {
        if (confirmar && !window.confirm(confirmar)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
