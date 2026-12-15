import { exigirRuta, requirePermiso } from "@/lib/auth";
import { MIN_CLAVE } from "@/lib/clave";
import { ClaveForm } from "./ClaveForm";

export default async function Cuenta({ params }: { params: Promise<{ acceso: string }> }) {
  await exigirRuta(params);
  const u = await requirePermiso("panel:entrar");
  return (
    <>
      <h1 className="panel__titulo">Mi cuenta</h1>
      <p className="muted">
        {u.nombre} · usuario {u.usuario} · rol {u.rol}
      </p>
      <section className="bloque">
        <h2>Cambiar contraseña</h2>
        <ClaveForm usuario={u.usuario} minimo={MIN_CLAVE} />
      </section>
    </>
  );
}
