import Link from "next/link";
import { redirect } from "next/navigation";
import { exigirRuta, requirePermiso, rutaPanel } from "@/lib/auth";
import { buscarCotizacion } from "@/lib/cotizaciones/servidor";
import { opcionesFormulario } from "../../cargar";
import { Formulario } from "../../Formulario";

export default async function EditarCotizacion({
  params,
}: {
  params: Promise<{ acceso: string; id: string }>;
}) {
  await exigirRuta(params);
  await requirePermiso("cotizaciones:editar");
  const { id } = await params;
  const c = await buscarCotizacion(id);
  const base = `${rutaPanel()}/cotizaciones/`;
  if (!c) redirect(base);
  if (c.estado !== "borrador") redirect(`${base}${id}/`);
  const lead = c.lead_id ? String(c.lead_id) : "";
  const { comun } = await opcionesFormulario(lead);
  const { negocio, contacto, whatsapp, servicio, situacion, notas_internas } = c;
  return (
    <>
      <Link href={`${base}${id}/`} className="volver">
        ← {c.numero}
      </Link>
      <h1 className="panel__titulo">
        Editar {c.numero}
        {c.version > 1 && ` · versión ${c.version}`}
      </h1>
      <Formulario
        id={id}
        inicial={{ negocio, contacto, whatsapp, servicio, situacion, notas_internas }}
        entradaInicial={c.entrada}
        leadInicial={lead}
        {...comun}
      />
    </>
  );
}
