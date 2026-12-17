import Link from "next/link";
import { exigirRuta, rutaPanel } from "@/lib/auth";
import { opcionesFormulario } from "../cargar";
import { Formulario } from "../Formulario";

export default async function NuevaCotizacion({ params }: { params: Promise<{ acceso: string }> }) {
  await exigirRuta(params);
  const { ajustes, comun } = await opcionesFormulario();
  return (
    <>
      <Link href={`${rutaPanel()}/cotizaciones/`} className="volver">
        ← Cotizaciones
      </Link>
      <h1 className="panel__titulo">Cotización nueva</h1>
      <Formulario
        id=""
        inicial={{ negocio: "", contacto: "", whatsapp: "", servicio: "", situacion: "", notas_internas: "" }}
        entradaInicial={{
          modo: "por_horas",
          tareas: ajustes.tareas,
          extras: [],
          publicidad_mensual: ajustes.config.publicidad_minima,
          descuento_pct: 0,
        }}
        leadInicial=""
        {...comun}
      />
    </>
  );
}
