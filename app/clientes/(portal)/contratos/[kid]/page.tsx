import Link from "next/link";
import { redirect } from "next/navigation";
import { HojaContrato } from "@/app/[acceso]/Contrato";
import { Imprimir } from "@/app/[acceso]/Imprimir";
import { EnlaceDrive } from "@/app/[acceso]/Pieza";
import { ESTADOS_CONTRATO } from "@/content/portal";
import { requireCliente } from "@/lib/auth";
import { contratoDe } from "@/lib/portal";

export default async function MiContrato({ params }: { params: Promise<{ kid: string }> }) {
  const { cliente } = await requireCliente();
  const { kid } = await params;
  const k = await contratoDe(cliente._id, kid);
  if (!k) redirect("/clientes/contratos/");
  return (
    <>
      <div className="no-imprime">
        <Link href="/clientes/contratos/" className="volver">
          ← Contratos
        </Link>
        <div className="bloque__top">
          <h1 className="panel__titulo">{k.titulo}</h1>
          <span className="tag">{ESTADOS_CONTRATO[k.estado]}</span>
        </div>
        <div className="fila-botones bloque">
          <Imprimir />
          {k.firmado_url && (
            <EnlaceDrive url={k.firmado_url}>Abrir el documento firmado</EnlaceDrive>
          )}
        </div>
      </div>
      <HojaContrato titulo={k.titulo} fecha={k.fecha} html={k.html} negocio={cliente.datos.negocio} />
    </>
  );
}
