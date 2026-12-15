import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt) as (p: string, s: Buffer, n: number) => Promise<Buffer>;

export const MIN_CLAVE = 12;
export const MAX_CLAVE = 200;

/** Formato "sal:hash" en hex. scripts/admin.mjs usa el mismo. */
export async function hashClave(clave: string): Promise<string> {
  const sal = randomBytes(16);
  return `${sal.toString("hex")}:${(await scryptAsync(clave, sal, 64)).toString("hex")}`;
}

/** Sin hash guardado igual calcula uno, para que el tiempo no revele si el usuario existe. */
export async function claveCorrecta(clave: string, guardado: string | undefined) {
  const [sal, hash] = (guardado ?? `${"0".repeat(32)}:${"0".repeat(128)}`).split(":");
  const calculado = await scryptAsync(clave, Buffer.from(sal, "hex"), 64);
  const esperado = Buffer.from(hash, "hex");
  const igual = calculado.length === esperado.length && timingSafeEqual(calculado, esperado);
  return igual && guardado !== undefined;
}
