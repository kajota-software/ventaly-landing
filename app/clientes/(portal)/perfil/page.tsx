import { Campo } from "@/app/[acceso]/Campo";
import { FormAccion } from "@/app/[acceso]/FormAccion";
import { DATOS_PERFIL } from "@/content/portal";
import { requireCliente } from "@/lib/auth";
import { MIN_CLAVE } from "@/lib/clave";
import { CamposClave } from "../../CamposClave";
import { cambiarClaveCliente, guardarMisDatos } from "../../actions";

export default async function MiPerfil() {
  const { cliente } = await requireCliente();
  return (
    <>
      <h1 className="panel__titulo">Mi perfil</h1>
      <section className="bloque angosto">
        <h2>Tus datos</h2>
        <FormAccion accion={guardarMisDatos.bind(null, "perfil")} boton="Guardar cambios">
          {DATOS_PERFIL.map((c) => (
            <Campo key={c.name} campo={c} valor={cliente.datos[c.name] ?? ""} requerido />
          ))}
          <div className="field">
            <label className="field__label" htmlFor="mi-correo">
              Correo con el que entrás
            </label>
            <input id="mi-correo" className="field__input" value={cliente.datos.correo} readOnly />
            <p className="field__ayuda">Para cambiarlo, escribinos.</p>
          </div>
        </FormAccion>
      </section>
      <section className="bloque angosto">
        <h2>Cambiar contraseña</h2>
        <FormAccion accion={cambiarClaveCliente} boton="Cambiar contraseña" limpiar>
          <CamposClave correo={cliente.datos.correo} minimo={MIN_CLAVE} pedirActual />
        </FormAccion>
      </section>
    </>
  );
}
