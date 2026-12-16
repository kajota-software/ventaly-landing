"use client";

export function Imprimir() {
  return (
    <button type="button" className="btn btn--dark no-imprime" onClick={() => window.print()}>
      Imprimir
    </button>
  );
}
