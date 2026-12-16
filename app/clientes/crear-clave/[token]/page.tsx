import Link from "next/link";
import { RUTA_PORTAL } from "@/lib/auth";
import { clienteDeEnlace } from "@/lib/acceso";
import { MIN_CLAVE } from "@/lib/clave";
import { Logo } from "../../Logo";
import { CrearClave } from "./CrearClave";

/** Abrir la página no gasta el enlace: algunos correos lo abren antes para revisarlo. */
export default async function CrearClavePagina({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const cliente = await clienteDeEnlace(token);
  return (
    <main className="login">
      <Logo />
      {cliente ? (
        <>
          <h1 className="h3">Creá tu contraseña</h1>
          <CrearClave token={token} correo={cliente.datos.correo} minimo={MIN_CLAVE} />
        </>
      ) : (
        <>
          <h1 className="h3">Este enlace ya no sirve</h1>
          <p>Venció o ya se usó. Escribí tu correo en la entrada y te mandamos uno nuevo.</p>
          <Link className="btn btn--primary" href={`${RUTA_PORTAL}/ingresar/`}>
            Ir a la entrada
          </Link>
        </>
      )}
    </main>
  );
}
