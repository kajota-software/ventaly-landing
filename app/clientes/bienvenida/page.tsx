import { Campo } from "@/app/[acceso]/Campo";
import { FormAccion } from "@/app/[acceso]/FormAccion";
import { DATOS_BASICOS } from "@/content/portal";
import { requireCliente } from "@/lib/auth";
import { Logo } from "../Logo";
import { guardarMisDatos } from "../actions";

/** Primer ingreso. Ya hay sesión: recién acá se muestra lo que Ventaly registró. */
export default async function Bienvenida() {
  const { cliente } = await requireCliente({ incompleto: true });
  return (
    <main className="panel__wrap panel__main bienvenida">
      <Logo />
      <h1 className="panel__titulo">Completá tus datos</h1>
      <p className="muted">Revisá lo que ya tenemos y llená lo que falte.</p>
      <FormAccion accion={guardarMisDatos.bind(null, "basicos")} boton="Guardar y entrar">
        <div className="grupo">
          {DATOS_BASICOS.map((c) => (
            <Campo key={c.name} campo={c} valor={cliente.datos[c.name] ?? ""} marcar={false} requerido />
          ))}
        </div>
      </FormAccion>
    </main>
  );
}
