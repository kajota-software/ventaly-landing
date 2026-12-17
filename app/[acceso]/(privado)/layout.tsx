import { paginaInicial, requirePermiso, rutaPanel } from "@/lib/auth";
import { puede, type Permiso } from "@/lib/permisos";
import { logout } from "../actions";
import { NavPanel } from "../NavPanel";

/** Menú del panel. Un módulo sin secciones permitidas no se muestra. */
const MODULOS: {
  titulo: string;
  secciones: { ruta: string; label: string; permiso: Permiso }[];
}[] = [
  {
    titulo: "General",
    secciones: [{ ruta: "inicio", label: "Inicio", permiso: "finanzas:ver" }],
  },
  {
    titulo: "Ventas",
    secciones: [
      { ruta: "leads", label: "Leads", permiso: "leads:ver" },
      { ruta: "cotizaciones", label: "Cotizaciones", permiso: "cotizaciones:ver" },
      { ruta: "clientes", label: "Clientes", permiso: "clientes:ver" },
    ],
  },
  {
    titulo: "Finanzas",
    secciones: [
      { ruta: "contabilidad", label: "Ingresos y gastos", permiso: "finanzas:ver" },
      { ruta: "contabilidad/servicios", label: "Servicios que pago", permiso: "finanzas:ver" },
    ],
  },
  {
    titulo: "Ajustes",
    secciones: [{ ruta: "cuenta", label: "Mi cuenta", permiso: "panel:entrar" }],
  },
];

/** Marco de las pantallas con sesión. Cada página revisa además su propio permiso. */
export default async function PrivadoLayout({ children }: { children: React.ReactNode }) {
  const u = await requirePermiso("panel:entrar");
  const base = rutaPanel();
  const modulos = MODULOS.map((m) => ({
    titulo: m.titulo,
    enlaces: m.secciones
      .filter((s) => puede(u.rol, s.permiso))
      .map((s) => ({ href: `${base}/${s.ruta}/`, label: s.label })),
  })).filter((m) => m.enlaces.length > 0);

  return (
    <div className="marco">
      <NavPanel inicio={paginaInicial(u.rol)} nombre={u.nombre} modulos={modulos} salir={logout} />
      <main className="panel__wrap panel__main">{children}</main>
    </div>
  );
}
