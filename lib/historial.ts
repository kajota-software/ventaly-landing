import "server-only";
import type { ObjectId } from "mongodb";
import { ACCIONES, type Accion } from "@/content/portal";
import { historial, type Evento, type Usuario } from "./db";

type Quien = Pick<Usuario, "_id" | "nombre" | "rol">;

/** Con `visible: false` el movimiento solo se ve en el panel. */
export async function registrar(
  clienteId: ObjectId,
  quien: Quien,
  accion: Accion,
  objeto = "",
  visible = true,
): Promise<void> {
  await (await historial()).insertOne({
    cliente_id: clienteId,
    actor: { id: quien._id, nombre: quien.nombre, rol: quien.rol },
    accion,
    objeto,
    visible,
    creado_en: new Date(),
  });
}

/** "Jeff agregó Cliente ideal" o, si lo hizo quien lo lee, "Aprobaste Guion 2". */
export function frase(e: Evento, lector: "cliente" | "equipo"): string {
  const [otra, propia] = ACCIONES[e.accion];
  const suya = lector === "cliente" && e.actor.rol === "cliente";
  const objeto = suya ? e.objeto : e.objeto.replace(/^(los datos de |)tus? /, (_, a) => `${a}su `);
  return `${suya ? propia : `${e.actor.nombre} ${otra}`} ${objeto}`.trim();
}
