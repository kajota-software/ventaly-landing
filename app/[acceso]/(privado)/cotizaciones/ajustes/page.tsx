import Link from "next/link";
import { exigirRuta, requirePermiso, rutaPanel } from "@/lib/auth";
import { leerAjustesGuardados } from "@/lib/cotizaciones/servidor";
import { FormAjustes } from "./FormAjustes";

export default async function Ajustes({ params }: { params: Promise<{ acceso: string }> }) {
  await exigirRuta(params);
  await requirePermiso("cotizaciones:editar");
  const { config, tareas, extras, textos } = await leerAjustesGuardados();
  return (
    <>
      <Link href={`${rutaPanel()}/cotizaciones/`} className="volver">
        ← Cotizaciones
      </Link>
      <h1 className="panel__titulo">Ajustes de cotizaciones</h1>
      <p className="small muted">
        Valen para las nuevas y los borradores. Las que ya enviaste no cambian.
      </p>
      <FormAjustes inicial={{ config, tareas, extras, textos }} />
    </>
  );
}
