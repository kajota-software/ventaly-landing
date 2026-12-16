import { redirect } from "next/navigation";
import { requireCliente } from "@/lib/auth";
import { piezaDe } from "@/lib/portal";
import { VistaPieza } from "../../VistaPieza";

export default async function TarjetaCliente({ params }: { params: Promise<{ pid: string }> }) {
  const { cliente } = await requireCliente();
  const { pid } = await params;
  const pieza = await piezaDe(cliente._id, pid, null);
  if (!pieza) redirect("/clientes/negocio/");
  return <VistaPieza pieza={pieza} volver={{ href: "/clientes/negocio/", label: "Mi negocio" }} />;
}
