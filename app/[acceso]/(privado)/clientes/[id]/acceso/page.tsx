import Link from "next/link";
import { BotonEnviar } from "@/app/[acceso]/BotonEnviar";
import { FormAccion } from "@/app/[acceso]/FormAccion";
import { ACCESOS } from "@/content/portal";
import { cuentaDe, estadoAcceso } from "@/lib/acceso";
import { RUTA_PORTAL } from "@/lib/auth";
import { fecha } from "@/lib/fecha";
import { config } from "@/site.config";
import { cambiarAcceso, invitar } from "../../portal-actions";
import { cargarCliente, type Params } from "../cargar";
import { CopiarEnlace } from "./CopiarEnlace";

export default async function AccesoCliente({ params }: { params: Promise<Params> }) {
  const { cliente: c, id, ruta, editar } = await cargarCliente(params);
  const cuenta = await cuentaDe(c._id);
  const estado = estadoAcceso(c, cuenta !== null);
  const correo = c.datos.correo;

  return (
    <section className="bloque angosto">
      <h2>Acceso al portal</h2>
      <dl className="datos">
        <div>
          <dt>Estado</dt>
          <dd>{ACCESOS[estado]}</dd>
        </div>
        <div>
          <dt>Correo con el que entra</dt>
          <dd>
            {correo || (
              <Link className="link" href={`${ruta}/negocio/`}>
                Agregalo en Negocio
              </Link>
            )}
          </dd>
        </div>
        {c.acceso?.invitado_en && (
          <div>
            <dt>Última invitación</dt>
            <dd>{fecha(c.acceso.invitado_en)}</dd>
          </div>
        )}
        <div>
          <dt>Dirección para entrar</dt>
          <dd>{`${config.SITE_URL}${RUTA_PORTAL}/ingresar/`}</dd>
        </div>
      </dl>

      {editar && correo && estado !== "desactivado" && (
        <>
          {!cuenta && (
            <FormAccion
              accion={invitar.bind(null, id)}
              boton={c.acceso?.invitado_en ? "Reenviar invitación" : "Enviar invitación"}
            >
              {null}
            </FormAccion>
          )}
          <p className="small muted copiar__nota">
            {cuenta
              ? "Enlace para que cambie su contraseña. Sirve una vez y vence en 1 hora."
              : "También podés mandarle el enlace por WhatsApp. Sirve una vez y vence en 7 días."}
          </p>
          <CopiarEnlace clienteId={id} />
        </>
      )}

      {editar && (
        <form action={cambiarAcceso.bind(null, id, estado === "desactivado")} className="bloque">
          {estado === "desactivado" ? (
            <BotonEnviar className="btn btn--dark">Reactivar acceso</BotonEnviar>
          ) : (
            <BotonEnviar
              className="borrar"
              confirmar={`¿Desactivar el acceso de ${c.datos.nombre}? Se cierra su sesión y no va a poder entrar.`}
            >
              Desactivar acceso
            </BotonEnviar>
          )}
        </form>
      )}
    </section>
  );
}
