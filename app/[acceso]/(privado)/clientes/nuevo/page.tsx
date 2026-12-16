import Link from "next/link";
import { FormAccion } from "@/app/[acceso]/FormAccion";
import { exigirRuta, requirePermiso, rutaPanel } from "@/lib/auth";
import { crearCliente } from "../portal-actions";

const CAMPOS = [
  { name: "negocio", label: "Nombre del negocio", type: "text", required: true },
  { name: "nombre", label: "Contacto", type: "text", required: true },
  { name: "correo", label: "Correo", type: "email", required: false },
  { name: "whatsapp", label: "WhatsApp", type: "tel", required: false },
];

export default async function ClienteNuevo({ params }: { params: Promise<{ acceso: string }> }) {
  await exigirRuta(params);
  await requirePermiso("clientes:editar");
  return (
    <>
      <Link href={`${rutaPanel()}/clientes/`} className="volver">
        ← Todos los clientes
      </Link>
      <h1 className="panel__titulo">Cliente nuevo</h1>
      <div className="angosto">
        <FormAccion accion={crearCliente} boton="Crear cliente">
          {CAMPOS.map((c) => (
            <div key={c.name} className="field">
              <label className="field__label" htmlFor={c.name}>
                {c.label}
              </label>
              <input
                id={c.name}
                name={c.name}
                type={c.type}
                className="field__input"
                maxLength={200}
                autoComplete="off"
                required={c.required}
              />
            </div>
          ))}
          <label className="casilla">
            <input type="checkbox" name="invitar" value="si" />
            Enviarle ahora la invitación al portal
          </label>
        </FormAccion>
      </div>
    </>
  );
}
