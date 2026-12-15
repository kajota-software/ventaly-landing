/* eslint-disable @next/next/no-img-element */
import { redirect } from "next/navigation";
import { exigirRuta, paginaInicial, usuarioActual } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export default async function Login({ params }: { params: Promise<{ acceso: string }> }) {
  await exigirRuta(params);
  const u = await usuarioActual();
  if (u) redirect(paginaInicial(u.rol));

  return (
    <main className="login">
      <img src="/assets/logo/ventaly-logo-black.svg" alt="Ventaly" width={112} height={27} />
      <h1 className="h3">Iniciar sesión</h1>
      <LoginForm />
    </main>
  );
}
