import { redirect } from "next/navigation";
import { cache } from "react";
import { exigirRuta, requirePermiso, rutaPanel } from "@/lib/auth";
import { clientes } from "@/lib/db";
import { puede } from "@/lib/permisos";
import { oid } from "@/lib/portal";

export type Params = { acceso: string; id: string };

const buscar = cache(async (id: string) => {
  const _id = oid(id);
  return _id ? (await clientes()).findOne({ _id }) : null;
});

/** Va al inicio de cada pestaña: ruta, permiso y cliente. */
export async function cargarCliente(params: Promise<Params>) {
  await exigirRuta(params);
  const u = await requirePermiso("clientes:ver");
  const { id } = await params;
  const cliente = await buscar(id);
  if (!cliente) redirect(`${rutaPanel()}/clientes/`);
  return {
    u,
    cliente,
    id,
    ruta: `${rutaPanel()}/clientes/${id}`,
    editar: puede(u.rol, "clientes:editar"),
  };
}
