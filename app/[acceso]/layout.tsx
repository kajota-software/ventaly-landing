import type { Metadata } from "next";
import { exigirRuta } from "@/lib/auth";
import "./admin.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ventaly",
  description: null,
  openGraph: null,
  twitter: null,
  robots: { index: false, follow: false },
  // Al salir hacia WhatsApp no se comparte la dirección del panel.
  referrer: "same-origin",
};

export default async function PanelLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ acceso: string }>;
}) {
  await exigirRuta(params);
  return <div className="panel">{children}</div>;
}
