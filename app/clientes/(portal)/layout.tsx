import { NavPanel } from "@/app/[acceso]/NavPanel";
import { RUTA_PORTAL, requireCliente } from "@/lib/auth";
import { salir } from "../actions";

const ENLACES = [
  { ruta: "", label: "Inicio" },
  { ruta: "negocio/", label: "Mi negocio" },
  { ruta: "marketing/", label: "Marketing" },
  { ruta: "contratos/", label: "Contratos" },
  { ruta: "perfil/", label: "Mi perfil" },
];

/** Marco del portal. Cada página y cada acción revisa además la sesión por su cuenta. */
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const { cliente } = await requireCliente();
  return (
    <div className="marco">
      <NavPanel
        inicio={`${RUTA_PORTAL}/`}
        nombre={cliente.datos.nombre}
        modulos={[
          { enlaces: ENLACES.map((e) => ({ href: `${RUTA_PORTAL}/${e.ruta}`, label: e.label })) },
        ]}
        salir={salir}
      />
      <main className="panel__wrap panel__main">{children}</main>
    </div>
  );
}
