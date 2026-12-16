import { exigirRuta, requirePermiso } from "@/lib/auth";
import { MIN_CLAVE } from "@/lib/clave";
import { FormAccion } from "@/app/[acceso]/FormAccion";
import { guardarCorreo } from "@/app/[acceso]/actions";
import { puede } from "@/lib/permisos";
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
      {puede(u.rol, "clientes:editar") && (
        <section className="bloque angosto">
          <h2>Correo para avisos</h2>
          <p className="small muted">
            Acá te llegan los avisos y las respuestas de tus clientes.
            {!u.correo && " Mientras esté vacío, se usa AVISOS_CORREO."}
          </p>
          <FormAccion accion={guardarCorreo} boton="Guardar correo">
            <div className="field">
              <label className="field__label" htmlFor="correo">
                Correo
              </label>
              <input
                id="correo"
                name="correo"
                type="email"
                className="field__input"
                autoComplete="email"
                defaultValue={u.correo}
                maxLength={200}
              />
            </div>
          </FormAccion>
        </section>
      )}
      <section className="bloque">
        <h2>Cambiar contraseña</h2>
        <ClaveForm usuario={u.usuario} minimo={MIN_CLAVE} />
      </section>
    </>
  );
}
