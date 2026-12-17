// Revisa lo que manda el navegador antes de calcular o guardar. Del navegador nunca se toma un
// resultado: solo lo que se escribió. Los campos que faltan no se guardan como null.
import type { ConfigCotizacion, EntradaCotizacion, Extra, ModoIva, Tarea } from "./cotizacion-calculo";
import type { DatosPdf, TEXTOS_INICIALES } from "./cotizacion-pdf";

/** El mensaje se le muestra tal cual a quien usa el panel. */
export class DatoInvalido extends Error {}

type Objeto = Record<string, unknown>;
const MAX_MONTO = 1_000_000_000;

const obj = (v: unknown): Objeto => (typeof v === "object" && v !== null ? (v as Objeto) : {});
const lista = (v: unknown): Objeto[] => (Array.isArray(v) ? v.slice(0, 60).map(obj) : []);
const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function exigir(v: unknown, max: number, nombre: string): string {
  const t = txt(v, max);
  if (!t) throw new DatoInvalido(`Falta ${nombre}.`);
  return t;
}
function num(v: unknown, nombre: string, { max = MAX_MONTO, min = 0, entero = true } = {}): number {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max) {
    throw new DatoInvalido(`Revisá ${nombre}.`);
  }
  return entero ? Math.round(v) : Math.round(v * 100) / 100;
}

/** Sin ids repetidos: la pantalla y las reglas de extras se guían por ellos. */
function sinRepetir<T extends { id: string }>(xs: T[]): T[] {
  if (new Set(xs.map((x) => x.id)).size !== xs.length) throw new DatoInvalido("Hay una fila repetida.");
  return xs;
}

export function leerTareas(v: unknown): Tarea[] {
  return sinRepetir(
    lista(v).map((t) => {
      const nombre = exigir(t.nombre, 120, "el nombre de una tarea");
      return {
        id: exigir(t.id, 60, "el id de una tarea"),
        etapa: t.etapa === "mes" ? ("mes" as const) : ("arranque" as const),
        nombre,
        horas: num(t.horas, `las horas de "${nombre}"`, { max: 1000, entero: false }),
        cantidad: num(t.cantidad, `la cantidad de "${nombre}"`, { max: 1000 }),
        texto_cliente: txt(t.texto_cliente, 200),
      };
    }),
  );
}

export function leerExtras(v: unknown): Extra[] {
  return sinRepetir(
    lista(v).map((x) => {
      const nombre = exigir(x.nombre, 120, "el nombre de un extra");
      const detalle = txt(x.detalle, 120);
      const cobro = x.cobro === "mensual" ? ("mensual" as const) : ("unico" as const);
      const cuotas = x.cuotas === undefined ? 1 : num(x.cuotas, `las cuotas de "${nombre}"`, { min: 1, max: 12 });
      return {
        id: exigir(x.id, 60, "el id de un extra"),
        nombre,
        ...(detalle && { detalle }),
        cobro,
        cantidad: num(x.cantidad, `la cantidad de "${nombre}"`, { max: 1000 }),
        precio: num(x.precio, `el precio de "${nombre}"`),
        ...(cobro === "unico" && cuotas > 1 && { cuotas }),
      };
    }),
  );
}

/** La página se cobra de una forma o de la otra, nunca de las dos. */
export const PAGINA = ["pagina", "pagina_cuotas"];

export function leerEntrada(v: unknown): EntradaCotizacion {
  const e = obj(v);
  const extras = leerExtras(e.extras);
  if (extras.filter((x) => PAGINA.includes(x.id) && x.cantidad > 0).length > 1) {
    throw new DatoInvalido("La página va en un pago o en cuotas, no las dos.");
  }
  const modo = e.modo === "fundador" ? ("fundador" as const) : ("por_horas" as const);
  const ajuste = obj(e.ajuste);
  const aMano = {
    ...(ajuste.arranque !== undefined && { arranque: num(ajuste.arranque, "el arranque") }),
    ...(ajuste.mensual !== undefined && { mensual: num(ajuste.mensual, "la mensualidad") }),
  };
  return {
    modo,
    tareas: leerTareas(e.tareas),
    extras,
    publicidad_mensual: num(e.publicidad_mensual, "la publicidad"),
    // El precio de fundador es fijo: ni descuento ni ajuste.
    descuento_pct: modo === "fundador" ? 0 : num(e.descuento_pct, "el descuento", { max: 100, entero: false }),
    ...(modo === "por_horas" && Object.keys(aMano).length > 0 && { ajuste: aMano }),
    ...(e.ganancia_por_venta ? { ganancia_por_venta: num(e.ganancia_por_venta, "la ganancia por venta") } : {}),
  };
}

export function leerDatosCliente(v: unknown) {
  const d = obj(v);
  const whatsapp = txt(d.whatsapp, 30);
  const digitos = whatsapp.replace(/\D/g, "");
  const vacio = digitos === "" || digitos === "506";
  if (!vacio && (digitos.length < 8 || digitos.length > 15)) throw new DatoInvalido("Revisá el WhatsApp.");
  return {
    negocio: exigir(d.negocio, 100, "el negocio"),
    contacto: exigir(d.contacto, 100, "el contacto"),
    whatsapp: vacio ? "" : whatsapp,
    // Con estos largos, el precio siempre cabe en la primera página del PDF.
    servicio: exigir(d.servicio, 60, "el servicio"),
    situacion: txt(d.situacion, 400),
    notas_internas: txt(d.notas_internas, 4000),
  };
}

const MODOS_IVA: ModoIva[] = ["por_definir", "no_aplica", "sumar", "incluido"];

function leerConfig(v: unknown): ConfigCotizacion {
  const c = obj(v);
  const f = obj(c.fundador);
  if (!MODOS_IVA.includes(c.iva_modo as ModoIva)) throw new DatoInvalido("Elegí cómo se maneja el IVA.");
  return {
    tarifa_hora: num(c.tarifa_hora, "la tarifa por hora", { min: 1 }),
    piso_hora: num(c.piso_hora, "el piso por hora"),
    meses_minimos: num(c.meses_minimos, "el mínimo de meses", { min: 1, max: 24 }),
    arranque_pct: num(c.arranque_pct, "el porcentaje de arranque", { max: 100, entero: false }),
    redondeo_arranque: num(c.redondeo_arranque, "el redondeo del arranque", { min: 1 }),
    redondeo_mensual: num(c.redondeo_mensual, "el redondeo de la mensualidad", { min: 1 }),
    publicidad_incluida: num(c.publicidad_incluida, "la publicidad incluida"),
    publicidad_pct_excedente: num(c.publicidad_pct_excedente, "el porcentaje de publicidad", { max: 100, entero: false }),
    publicidad_minima: num(c.publicidad_minima, "la publicidad mínima"),
    iva_modo: c.iva_modo as ModoIva,
    iva_pct: num(c.iva_pct, "el porcentaje de IVA", { max: 100, entero: false }),
    vigencia_dias: num(c.vigencia_dias, "los días de vigencia", { min: 1, max: 365 }),
    fundador: {
      arranque: num(f.arranque, "el arranque de fundador"),
      mensual: num(f.mensual, "la mensualidad de fundador"),
      mensual_despues: num(f.mensual_despues, "la mensualidad de fundador después del mínimo"),
      tope_horas: num(f.tope_horas, "el tope de horas de fundador", { max: 1000, entero: false }),
      cupos: num(f.cupos, "los cupos de fundador", { max: 1000 }),
    },
  };
}

export function leerAjustes(v: unknown) {
  const a = obj(v);
  const t = obj(a.textos);
  const firma = obj(t.firma);
  const extras = leerExtras(a.extras);
  const ids = extras.map((x) => x.id);
  const textos: typeof TEXTOS_INICIALES & Pick<DatosPdf, "forma_pago" | "firma"> = {
    no_incluye: lista(t.no_incluye).map((n) => ({
      texto: exigir(n.texto, 160, "un texto en “Qué no incluye”"),
      salvo: Array.isArray(n.salvo) ? ids.filter((id) => (n.salvo as unknown[]).includes(id)) : [],
    })),
    pasos: lista(t.pasos).map((p) => ({
      titulo: exigir(p.titulo, 30, "el título de un paso"),
      texto: exigir(p.texto, 120, "el texto de un paso"),
    })),
    condiciones: (Array.isArray(t.condiciones) ? t.condiciones.slice(0, 20) : []).map((c) =>
      exigir(c, 400, "el texto de una condición"),
    ),
    forma_pago: txt(t.forma_pago, 300),
    firma: {
      nombre: exigir(firma.nombre, 80, "tu nombre en la firma"),
      cargo: txt(firma.cargo, 80),
      whatsapp: exigir(firma.whatsapp, 30, "tu WhatsApp en la firma"),
      web: txt(firma.web, 80),
    },
  };
  return { config: leerConfig(a.config), tareas: leerTareas(a.tareas), extras, textos };
}
