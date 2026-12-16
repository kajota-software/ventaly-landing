"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PESTANAS = [
  { ruta: "", label: "Resumen" },
  { ruta: "negocio/", label: "Negocio" },
  { ruta: "campanas/", label: "Campañas" },
  { ruta: "contratos/", label: "Contratos" },
  { ruta: "acceso/", label: "Acceso" },
  { ruta: "historial/", label: "Historial" },
];

export function Pestanas({ base }: { base: string }) {
  const actual = usePathname();
  return (
    <nav className="pestanas no-imprime" aria-label="Secciones del cliente">
      {PESTANAS.map((p) => {
        const href = `${base}/${p.ruta}`;
        const activa = p.ruta ? actual.startsWith(href) : actual === href;
        return (
          <Link key={p.ruta} href={href} aria-current={activa ? "page" : undefined}>
            {p.label}
          </Link>
        );
      })}
    </nav>
  );
}
