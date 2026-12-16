"use server";

import { ObjectId } from "mongodb";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import {
  autenticar,
  cerrarSesion,
  cerrarTodasLasSesiones,
  crearSesion,
  paginaInicial,
  requirePermiso,
  rutaPanel,
} from "@/lib/auth";
import { MAX_CLAVE, MIN_CLAVE, claveCorrecta, hashClave } from "@/lib/clave";
import { leads, usuarios } from "@/lib/db";
import { esEstado } from "@/lib/estados";
import { fallo, listo, texto, type Resultado } from "@/lib/form";
import { claveIp, dentroDelLimite, limpiarLimite } from "@/lib/limite";
import { esCorreo } from "@/lib/validar";

const MAX_INTENTOS = 5;
const BLOQUEO_MIN = 15;

/** Sin recortar espacios, porque pueden ser parte de la contraseña. */
function crudo(form: FormData, name: string): string {
  const v = form.get(name);
  return typeof v === "string" ? v : "";
}

export async function login(_prev: string | null, form: FormData): Promise<string | null> {
  const usuario = texto(form, "usuario");
  const clave = crudo(form, "clave");
  if (usuario.length > 200 || clave.length > MAX_CLAVE) return "Usuario o contraseña incorrectos.";

  let destino: string;
  try {
    const ip = await claveIp("login");
    if (!(await dentroDelLimite(ip, MAX_INTENTOS, BLOQUEO_MIN))) {
      return `Demasiados intentos. Probá de nuevo en ${BLOQUEO_MIN} minutos.`;
    }
    const u = await autenticar(usuario, clave);
    if (!u) return "Usuario o contraseña incorrectos.";
    await limpiarLimite(ip);
    await crearSesion(u._id);
    destino = paginaInicial(u.rol);
  } catch (error) {
    console.error("[Ventaly] Error al iniciar sesión:", error);
    return "No pudimos iniciar sesión. Probá de nuevo en un momento.";
  }
  redirect(destino);
}

export async function logout(): Promise<void> {
  await cerrarSesion();
  redirect(`${rutaPanel()}/`);
}

export async function cambiarEstado(id: string, form: FormData): Promise<void> {
  await requirePermiso("leads:editar");
  const estado = texto(form, "estado");
  if (!ObjectId.isValid(id) || !esEstado(estado)) return;
  await (await leads()).updateOne(
    { _id: new ObjectId(id) },
    { $set: { estado, actualizado_en: new Date() } },
  );
  refresh();
}

export async function agregarNota(id: string, form: FormData): Promise<void> {
  const u = await requirePermiso("leads:editar");
  const nota = texto(form, "nota", 2000);
  if (!ObjectId.isValid(id) || !nota) return;
  const ahora = new Date();
  await (await leads()).updateOne(
    { _id: new ObjectId(id) },
    {
      $push: {
        notas: { texto: nota, autor: { id: u._id, nombre: u.nombre }, creado_en: ahora },
      },
      $set: { actualizado_en: ahora },
    },
  );
  refresh();
}

/** A dónde le llegan los avisos a quien administra clientes. */
export async function guardarCorreo(_prev: Resultado, form: FormData): Promise<Resultado> {
  const u = await requirePermiso("clientes:editar");
  const correo = texto(form, "correo", 200).toLowerCase();
  if (correo && !esCorreo(correo)) return fallo("Revisá el correo.");
  await (await usuarios()).updateOne(
    { _id: u._id },
    correo
      ? { $set: { correo, actualizado_en: new Date() } }
      : { $unset: { correo: "" }, $set: { actualizado_en: new Date() } },
  );
  refresh();
  return listo("Guardado.");
}

export async function cambiarClave(_prev: Resultado, form: FormData): Promise<Resultado> {
  const u = await requirePermiso("panel:entrar");
  const actual = crudo(form, "actual");
  const nueva = crudo(form, "nueva");
  const error = (mensaje: string) => ({ ok: false, mensaje });

  if (nueva.length < MIN_CLAVE) return error(`Usá al menos ${MIN_CLAVE} caracteres.`);
  if (nueva.length > MAX_CLAVE || actual.length > MAX_CLAVE) return error("Es demasiado larga.");
  if (nueva !== crudo(form, "repetir")) return error("Las contraseñas nuevas no coinciden.");

  try {
    const limite = `clave:${u._id}`;
    if (!(await dentroDelLimite(limite, MAX_INTENTOS, BLOQUEO_MIN))) {
      return error(`Demasiados intentos. Probá de nuevo en ${BLOQUEO_MIN} minutos.`);
    }
    if (!(await claveCorrecta(actual, u.clave_hash))) {
      return error("La contraseña actual no es correcta.");
    }
    await (await usuarios()).updateOne(
      { _id: u._id },
      { $set: { clave_hash: await hashClave(nueva), actualizado_en: new Date() } },
    );
    await limpiarLimite(limite);
    // Cierra las sesiones de otros dispositivos y deja abierta solo esta.
    await cerrarTodasLasSesiones(u._id);
    await crearSesion(u._id);
    return { ok: true, mensaje: "Listo, cambiaste la contraseña. Cerramos las demás sesiones." };
  } catch (e) {
    console.error("[Ventaly] Error al cambiar la contraseña:", e);
    return error("No pudimos cambiar la contraseña. Probá de nuevo en un momento.");
  }
}
