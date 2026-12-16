import { redirect } from "next/navigation";
import { requireCliente } from "@/lib/auth";
import { campanaDe, piezaDe } from "@/lib/portal";
import { VistaPieza } from "../../../VistaPieza";

type Props = { params: Promise<{ cid: string; pid: string }> };

export default async function GuionCliente({ params }: Props) {
  const { cliente } = await requireCliente();
  const { cid, pid } = await params;
  const campana = await campanaDe(cliente._id, cid);
  if (!campana) redirect("/clientes/marketing/");
  const ruta = `/clientes/marketing/${campana._id}/`;
  const pieza = await piezaDe(cliente._id, pid, cid);
  if (!pieza) redirect(ruta);
  return <VistaPieza pieza={pieza} volver={{ href: ruta, label: campana.datos.nombre }} />;
}
