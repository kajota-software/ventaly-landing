import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { limites } from "./db";

/** Clave por IP. Se guarda un hash: la IP nunca queda en la base. */
export async function claveIp(tipo: string): Promise<string> {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "sin-ip";
  const secreto = process.env.SESSION_SECRET;
  if (!secreto) throw new Error("Falta SESSION_SECRET en el .env");
  return `${tipo}:${createHmac("sha256", secreto).update(ip).digest("hex").slice(0, 32)}`;
}

/** Suma un intento y dice si todavía está dentro del máximo de la ventana. */
export async function dentroDelLimite(clave: string, max: number, minutos: number) {
  const ahora = new Date();
  const vigente = { $gt: ["$expira", ahora] };
  const doc = await (await limites()).findOneAndUpdate(
    { _id: clave },
    [
      {
        $set: {
          n: { $cond: [vigente, { $add: ["$n", 1] }, 1] },
          expira: {
            $cond: [vigente, "$expira", new Date(ahora.getTime() + minutos * 60_000)],
          },
        },
      },
    ],
    { upsert: true, returnDocument: "after" },
  );
  return (doc?.n ?? 1) <= max;
}

export async function limpiarLimite(clave: string) {
  await (await limites()).deleteOne({ _id: clave });
}
