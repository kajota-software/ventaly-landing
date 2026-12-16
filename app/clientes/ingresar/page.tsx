import { redirect } from "next/navigation";
import { RUTA_PORTAL, clienteActual } from "@/lib/auth";
import { Logo } from "../Logo";
import { Ingresar } from "./Ingresar";

export default async function IngresarPagina() {
  if (await clienteActual()) redirect(`${RUTA_PORTAL}/`);
  return (
    <main className="login">
      <Logo />
      <Ingresar />
    </main>
  );
}
