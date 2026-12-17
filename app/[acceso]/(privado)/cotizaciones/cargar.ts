import { requirePermiso } from "@/lib/auth";
import { cuposUsados, leerAjustesGuardados } from "@/lib/cotizaciones/servidor";
import { leads } from "@/lib/db";
import { oid } from "@/lib/portal";
import type { LeadOpcion } from "./Formulario";

/** Lo que el formulario necesita además de la cotización. `elegido` sale aunque sea viejo. */
export async function opcionesFormulario(elegido = "") {
  await requirePermiso("cotizaciones:editar");
  const col = await leads();
  const campos = { "respuestas.nombre": 1, "respuestas.negocio": 1, "respuestas.whatsapp": 1 } as const;
  const _id = oid(elegido);
  const [ajustes, cupos, recientes, propio] = await Promise.all([
    leerAjustesGuardados(),
    cuposUsados(),
    col.find({}, { projection: campos }).sort({ creado_en: -1 }).limit(300).toArray(),
    _id ? col.findOne({ _id }, { projection: campos }) : null,
  ]);
  const todos =
    propio && !recientes.some((l) => l._id.equals(propio._id)) ? [propio, ...recientes] : recientes;
  const lista: LeadOpcion[] = todos.map((l) => ({
    id: String(l._id),
    nombre: l.respuestas.nombre ?? "",
    negocio: l.respuestas.negocio ?? "",
    whatsapp: l.respuestas.whatsapp ?? "",
  }));
  return { ajustes, comun: { leads: lista, config: ajustes.config, opcionesExtra: ajustes.extras, cupos } };
}
