import type { Metadata } from "next";
import "../[acceso]/admin.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tu espacio en Ventaly",
  description: null,
  openGraph: null,
  twitter: null,
  robots: { index: false, follow: false },
  // Los enlaces para crear la contraseña llevan una clave: que no viaje a otros sitios.
  referrer: "no-referrer",
};

/** Portal de clientes. Usa los estilos del panel, pero es otra puerta: ver lib/auth.ts. */
export default function ClientesLayout({ children }: { children: React.ReactNode }) {
  return <div className="panel">{children}</div>;
}
