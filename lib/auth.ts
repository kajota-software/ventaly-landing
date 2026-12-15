import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { ObjectId } from "mongodb";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { claveCorrecta } from "./clave";
import { sesiones, usuarios, type Usuario } from "./db";
import { puede, type Permiso, type Rol } from "./permisos";

const COOKIE = "ventaly_sesion";
const DURACION_S = 7 * 24 * 60 * 60;

/** Dirección base del panel, p. ej. "/mi-ruta". */
export function rutaPanel(): string {
  return `/${process.env.ADMIN_PATH}`;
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

/** El usuario si los datos son correctos, está activo y su rol puede entrar al panel. */
export async function autenticar(usuario: string, clave: string) {
  const u = await (await usuarios()).findOne({ usuario: usuario.toLowerCase() });
  const claveOk = await claveCorrecta(clave, u?.clave_hash);
  return u && claveOk && u.activo && puede(u.rol, "panel:entrar") ? u : null;
}

/** En la base se guarda solo el hash del token: con ella no se puede armar una cookie. */
function idSesion(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function crearSesion(usuarioId: ObjectId): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const ahora = Date.now();
  await (await sesiones()).insertOne({
    _id: idSesion(token),
    usuario_id: usuarioId,
    creada_en: new Date(ahora),
    expira: new Date(ahora + DURACION_S * 1000),
  });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: rutaPanel(),
    maxAge: DURACION_S,
  });
}

export async function cerrarSesion(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await (await sesiones()).deleteOne({ _id: idSesion(token) });
  jar.delete({ name: COOKIE, path: rutaPanel() });
}

export async function cerrarTodasLasSesiones(usuarioId: ObjectId): Promise<void> {
  await (await sesiones()).deleteMany({ usuario_id: usuarioId });
}

/**
 * Se consulta en cada petición: desactivar a alguien o cambiarle el rol
 * tiene efecto inmediato, aunque tenga la sesión abierta.
 */
export const usuarioActual = cache(async (): Promise<Usuario | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const sesion = await (await sesiones()).findOne({
    _id: idSesion(token),
    expira: { $gt: new Date() },
  });
  if (!sesion) return null;
  const u = await (await usuarios()).findOne({ _id: sesion.usuario_id, activo: true });
  return u && puede(u.rol, "panel:entrar") ? u : null;
});

/** Va al inicio de cada página y de cada acción del panel. */
export async function requirePermiso(permiso: Permiso): Promise<Usuario> {
  const u = await usuarioActual();
  if (!u) redirect(`${rutaPanel()}/`);
  if (!puede(u.rol, permiso)) redirect(`${rutaPanel()}/cuenta/`);
  return u;
}
