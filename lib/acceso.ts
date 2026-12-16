import "server-only";
import { randomBytes } from "node:crypto";
import type { ObjectId } from "mongodb";
import { datosCompletos, type EstadoAcceso } from "@/content/portal";
import { RUTA_PORTAL, cerrarTodasLasSesiones, idSesion } from "./auth";
import { clientes, enlaces, usuarios, type Cliente, type Enlace, type TipoEnlace } from "./db";

/** La invitación dura 7 días. El de "olvidé mi contraseña", solo 1 hora. */
const DURACION_MS: Record<TipoEnlace, number> = {
  invitacion: 7 * 24 * 60 * 60 * 1000,
  clave: 60 * 60 * 1000,
};

/** Crea un enlace nuevo. Devuelve la dirección: el token no queda guardado en ningún lado. */
export async function crearEnlace(cliente: Cliente, tipo: TipoEnlace): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await (await enlaces()).insertOne({
    _id: idSesion(token),
    tipo,
    cliente_id: cliente._id!,
    correo: cliente.datos.correo,
    expira: new Date(Date.now() + DURACION_MS[tipo]),
  });
  return `${RUTA_PORTAL}/crear-clave/${token}/`;
}

/** El cliente del enlace, si sigue vigente. No lo gasta: abrir la página no cuenta como uso. */
export async function clienteDeEnlace(token: string) {
  const enlace = await (await enlaces()).findOne({ _id: idSesion(token), expira: { $gt: new Date() } });
  return enlace ? clienteSi(enlace) : null;
}

/** Igual, pero lo gasta: si llegan dos envíos a la vez, solo uno lo obtiene. */
export async function usarEnlace(token: string) {
  const enlace = await (await enlaces()).findOneAndDelete({
    _id: idSesion(token),
    expira: { $gt: new Date() },
  });
  return enlace ? clienteSi(enlace) : null;
}

/** Si al cliente le cambiaron el correo o lo desactivaron, el enlace ya no sirve. */
async function clienteSi(enlace: Enlace) {
  return (await clientes()).findOne({
    _id: enlace.cliente_id,
    "datos.correo": enlace.correo,
    "acceso.desactivado": { $ne: true },
  });
}

export async function cuentaDe(clienteId: ObjectId) {
  return (await usuarios()).findOne({ cliente_id: clienteId, rol: "cliente" });
}

export function estadoAcceso(c: Cliente, tieneCuenta: boolean): EstadoAcceso {
  if (c.acceso?.desactivado) return "desactivado";
  if (tieneCuenta) return datosCompletos(c.datos) ? "activo" : "incompleto";
  return c.acceso?.invitado_en ? "invitado" : "sin_invitar";
}

/** Borra la cuenta, sus sesiones y sus enlaces. Dice si había cuenta. */
export async function quitarCuenta(clienteId: ObjectId): Promise<boolean> {
  await (await enlaces()).deleteMany({ cliente_id: clienteId });
  const cuenta = await (await usuarios()).findOneAndDelete({ cliente_id: clienteId, rol: "cliente" });
  if (cuenta) await cerrarTodasLasSesiones(cuenta._id);
  return cuenta !== null;
}
