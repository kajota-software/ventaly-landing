import "server-only";
import { MongoServerError, ObjectId } from "mongodb";
import { tipoDeCategoria } from "@/content/contabilidad";
import { clientes, movimientos, type Movimiento } from "./db";
import { leerMonto, type Moneda } from "./dinero";
import { esDia, sumarMeses } from "./fecha";
import { texto } from "./form";

type DatosMovimiento = Omit<Movimiento, "_id" | "envio_id" | "creado_en" | "actualizado_en">;

/** Lee y valida un formulario de movimiento. Devuelve un texto si hay un error. */
export async function leerMovimiento(form: FormData): Promise<DatosMovimiento | string> {
  const categoria = texto(form, "categoria");
  const tipo = tipoDeCategoria(categoria);
  if (!tipo) return "Elegí una categoría.";
  const fecha = texto(form, "fecha");
  if (!esDia(fecha)) return "Revisá la fecha.";
  const monto = leerMonto(texto(form, "monto"));
  if (!monto) return "Revisá el monto. Ej.: 150.000";
  const moneda: Moneda = texto(form, "moneda") === "USD" ? "USD" : "CRC";
  const cambio = moneda === "USD" ? leerMonto(texto(form, "tipo_cambio")) : null;
  // Rango amplio: solo atrapa errores de digitación.
  if (moneda === "USD" && (!cambio || cambio < 200 || cambio > 2000)) {
    return "Revisá el tipo de cambio: son colones por dólar.";
  }

  const datos: DatosMovimiento = {
    tipo,
    categoria,
    descripcion: texto(form, "descripcion", 200),
    fecha,
    monto,
    moneda,
    tipo_cambio: cambio,
    monto_crc: Math.round(monto * (cambio ?? 1)),
  };
  const clienteId = texto(form, "cliente_id");
  if (tipo === "ingreso" && clienteId) {
    const c = ObjectId.isValid(clienteId)
      ? await (await clientes()).findOne({ _id: new ObjectId(clienteId) })
      : null;
    if (!c) return "Ese cliente ya no existe.";
    datos.cliente_id = c._id;
    datos.cliente_nombre = c.datos.nombre;
  }
  return datos;
}

/**
 * Guarda un movimiento nuevo. Si es la mensualidad de un cliente, corre su
 * próximo cobro un mes. Devuelve false si ese envío ya estaba guardado.
 */
export async function crearMovimiento(datos: DatosMovimiento, envioId: string): Promise<boolean> {
  const ahora = new Date();
  try {
    await (await movimientos()).insertOne({
      ...datos,
      envio_id: envioId,
      creado_en: ahora,
      actualizado_en: ahora,
    });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) return false;
    throw error;
  }
  if (datos.categoria === "mensualidad" && datos.cliente_id) {
    const col = await clientes();
    const c = await col.findOne({ _id: datos.cliente_id });
    if (c?.proximo_pago) {
      await col.updateOne(
        { _id: c._id },
        {
          $set: {
            proximo_pago: sumarMeses(c.proximo_pago, 1, c.dia_pago ?? undefined),
            actualizado_en: ahora,
          },
        },
      );
    }
  }
  return true;
}

export function envioValido(form: FormData): string | null {
  const v = texto(form, "envio_id");
  return /^[\w-]{20,64}$/.test(v) ? v : null;
}
