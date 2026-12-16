/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

/** Sin título, los enlaces salen sueltos (portal de clientes). */
export type Modulo = { titulo?: string; enlaces: { href: string; label: string }[] };

/** Menú lateral en escritorio; en celular, barra superior con un menú que se despliega. */
export function NavPanel({
  inicio,
  nombre,
  modulos,
  salir,
}: {
  inicio: string;
  nombre: string;
  modulos: Modulo[];
  salir: () => Promise<void>;
}) {
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);
  // Gana la dirección más específica: en /contabilidad/servicios/ no se marca también /contabilidad/.
  const activo = modulos
    .flatMap((m) => m.enlaces.map((e) => e.href))
    .filter((href) => ruta.startsWith(href))
    .sort((a, b) => b.length - a.length)[0];

  return (
    <header
      className="lateral"
      data-abierto={abierto ? "" : undefined}
      onKeyDown={(e) => {
        if (e.key === "Escape") setAbierto(false);
      }}
    >
      <div className="lateral__barra">
        <Link href={inicio} aria-label="Ir al inicio" onClick={() => setAbierto(false)}>
          <img src="/assets/logo/ventaly-logo-black.svg" alt="Ventaly" width={100} height={24} />
        </Link>
        <button
          type="button"
          className="lateral__boton"
          aria-expanded={abierto}
          aria-controls="menu-panel"
          onClick={() => setAbierto((v) => !v)}
        >
          {abierto ? "Cerrar" : "Menú"}
        </button>
      </div>
      <div id="menu-panel" className="lateral__menu">
        <nav aria-label="Secciones">
          {modulos.map((m, i) => (
            <div key={m.titulo ?? i} className="modulo">
              {m.titulo && (
                <p id={`modulo-${i}`} className="modulo__titulo">
                  {m.titulo}
                </p>
              )}
              <ul aria-labelledby={m.titulo ? `modulo-${i}` : undefined}>
                {m.enlaces.map((e) => (
                  <li key={e.href}>
                    <Link
                      href={e.href}
                      className="modulo__enlace"
                      aria-current={e.href === activo ? "page" : undefined}
                      onClick={() => setAbierto(false)}
                    >
                      {e.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="lateral__pie">
          <p className="small">{nombre}</p>
          <form action={salir}>
            <button type="submit" className="panel__salir">
              Cerrar sesión
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
