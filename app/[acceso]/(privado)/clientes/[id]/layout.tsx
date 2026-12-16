import Link from "next/link";
import { soloDigitos } from "@/content/lead-form";
import { rutaPanel } from "@/lib/auth";
import { faltantes } from "@/lib/clientes";
import { CorreosFallidos } from "../CorreosFallidos";
import { Pestanas } from "./Pestanas";
import { cargarCliente, type Params } from "./cargar";

export default async function ClienteLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<Params>;
}) {
  const { cliente: c, ruta } = await cargarCliente(params);
  const faltan = faltantes(c);
  const digitos = soloDigitos(c.datos.whatsapp ?? "");
  return (
    <>
      <div className="no-imprime">
        <Link href={`${rutaPanel()}/clientes/`} className="volver">
          ← Todos los clientes
        </Link>
        <div className="detalle__top">
          <div>
            <h1 className="panel__titulo">{c.datos.nombre}</h1>
            <p className="muted">{c.datos.negocio}</p>
          </div>
          {digitos && (
            <a
              className="btn btn--dark btn--alto"
              href={`https://wa.me/${digitos.length === 8 ? `506${digitos}` : digitos}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Abrir WhatsApp
            </a>
          )}
        </div>
        <CorreosFallidos clienteId={c._id} />
        {faltan.length > 0 && (
          <p className="aviso">
            <strong>
              {faltan.length === 1 ? "Falta 1 dato: " : `Faltan ${faltan.length} datos: `}
            </strong>
            {faltan.join(", ")}.
          </p>
        )}
      </div>
      <Pestanas base={ruta} />
      {children}
    </>
  );
}
