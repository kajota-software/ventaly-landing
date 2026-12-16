import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { ObjectId } from "mongodb";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { claveCorrecta } from "./clave";
import { datosCompletos } from "@/content/portal";
import { clientes, sesiones, usuarios, type Cliente, type Usuario } from "./db";
import { puede, type Permiso, type Rol } from "./permisos";

const DURACION_S = 7 * 24 * 60 * 60;

/** Dirección base del panel, p. ej. "/mi-ruta". */
export function rutaPanel(): string {
  return `/${process.env.ADMIN_PATH}`;
}

/** Portal de clientes. Es otra puerta: cookie, ruta y permisos propios. */
export const RUTA_PORTAL = "/clientes";

type Ambito = "panel" | "portal";

function cookieDe(ambito: Ambito) {
  return ambito === "panel"
    ? { nombre: "ventaly_sesion", path: rutaPanel(), sameSite: "strict" as const }
    : // "lax": si no, al llegar desde el correo parecería que no hay sesión.
      { nombre: "ventaly_cliente", path: RUTA_PORTAL, sameSite: "lax" as const };
}

/** Primera pantalla según lo que puede ver cada quien. */
export function paginaInicial(rol: Rol): string {
  return `${rutaPanel()}/${puede(rol, "finanzas:ver") ? "inicio" : "leads"}/`;
}

/** 404 si la dirección no es la del panel (o si el panel no está configurado). */
export async function exigirRuta(params: Promise<{ acceso: string }>): Promise<void> {
  const { acceso } = await params;
  if (!process.env.ADMIN_PATH || acceso !== process.env.ADMIN_PATH) notFound();
}

/** El usuario si los datos son correctos, está activo y su rol puede entrar por esa puerta. */
export async function autenticar(usuario: string, clave: string, permiso: Permiso = "panel:entrar") {
  const u = await (await usuarios()).findOne({ usuario: usuario.toLowerCase() });
  const claveOk = await claveCorrecta(clave, u?.clave_hash);
  return u && claveOk && u.activo && puede(u.rol, permiso) ? u : null;
}

/** En la base se guarda solo el hash del token: con ella no se puede armar una cookie. */
export function idSesion(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function crearSesion(usuarioId: ObjectId, ambito: Ambito = "panel"): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const ahora = Date.now();
  const { nombre, path, sameSite } = cookieDe(ambito);
  await (await sesiones()).insertOne({
    _id: idSesion(token),
    usuario_id: usuarioId,
    creada_en: new Date(ahora),
    expira: new Date(ahora + DURACION_S * 1000),
  });
  (await cookies()).set(nombre, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite,
    path,
    maxAge: DURACION_S,
  });
}

export async function cerrarSesion(ambito: Ambito = "panel"): Promise<void> {
  const jar = await cookies();
  const { nombre, path } = cookieDe(ambito);
  const token = jar.get(nombre)?.value;
  if (token) await (await sesiones()).deleteOne({ _id: idSesion(token) });
  jar.delete({ name: nombre, path });
}

export async function cerrarTodasLasSesiones(usuarioId: ObjectId): Promise<void> {
  await (await sesiones()).deleteMany({ usuario_id: usuarioId });
}

async function usuarioConSesion(ambito: Ambito): Promise<Usuario | null> {
  const token = (await cookies()).get(cookieDe(ambito).nombre)?.value;
  if (!token) return null;
  const sesion = await (await sesiones()).findOne({
    _id: idSesion(token),
    expira: { $gt: new Date() },
  });
  if (!sesion) return null;
  return (await usuarios()).findOne({ _id: sesion.usuario_id, activo: true });
}

/**
 * Se consulta en cada petición: desactivar a alguien o cambiarle el rol
 * tiene efecto inmediato, aunque tenga la sesión abierta.
 */
export const usuarioActual = cache(async (): Promise<Usuario | null> => {
  const u = await usuarioConSesion("panel");
  return u && puede(u.rol, "panel:entrar") ? u : null;
});

/** El cliente de la sesión del portal. Sale siempre de la cuenta, nunca de la dirección. */
export const clienteActual = cache(
  async (): Promise<{ usuario: Usuario; cliente: Cliente & { _id: ObjectId } } | null> => {
    const usuario = await usuarioConSesion("portal");
    if (!usuario?.cliente_id || !puede(usuario.rol, "portal:entrar")) return null;
    const cliente = await (await clientes()).findOne({
      _id: usuario.cliente_id,
      "acceso.desactivado": { $ne: true },
    });
    return cliente ? { usuario, cliente } : null;
  },
);

/** Va al inicio de cada página y de cada acción del portal. */
export async function requireCliente({ incompleto = false } = {}) {
  const actual = await clienteActual();
  if (!actual) redirect(`${RUTA_PORTAL}/ingresar/`);
  if (!incompleto && !datosCompletos(actual.cliente.datos)) redirect(`${RUTA_PORTAL}/bienvenida/`);
  return actual;
}

/** Va al inicio de cada página y de cada acción del panel. */
export async function requirePermiso(permiso: Permiso): Promise<Usuario> {
  const u = await usuarioActual();
  if (!u) redirect(`${rutaPanel()}/`);
  if (!puede(u.rol, permiso)) redirect(`${rutaPanel()}/cuenta/`);
  return u;
}
