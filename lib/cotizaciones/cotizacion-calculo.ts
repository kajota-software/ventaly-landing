// Cálculo de cotizaciones de Ventaly. Funciones puras: sin base de datos, sin React.
// Montos en colones enteros. Las horas son internas y nunca van en el PDF.

export type ModoIva = "por_definir" | "no_aplica" | "sumar" | "incluido";

export type ConfigCotizacion = {
  tarifa_hora: number; // para cotizar
  piso_hora: number; // por debajo de esto se pierde
  meses_minimos: number;
  arranque_pct: number; // % del total del servicio que se cobra al empezar
  redondeo_arranque: number;
  redondeo_mensual: number;
  publicidad_incluida: number; // hasta aquí el precio base cubre la gestión
  publicidad_pct_excedente: number;
  publicidad_minima: number;
  iva_modo: ModoIva;
  iva_pct: number;
  vigencia_dias: number;
  fundador: { arranque: number; mensual: number; mensual_despues: number; tope_horas: number; cupos: number };
};

export const CONFIG_INICIAL: ConfigCotizacion = {
  tarifa_hora: 25_000,
  piso_hora: 20_600,
  meses_minimos: 3,
  arranque_pct: 28,
  redondeo_arranque: 10_000,
  redondeo_mensual: 5_000,
  publicidad_incluida: 500_000,
  publicidad_pct_excedente: 10,
  publicidad_minima: 200_000,
  iva_modo: "por_definir",
  iva_pct: 13,
  vigencia_dias: 15,
  fundador: { arranque: 0, mensual: 100_000, mensual_despues: 200_000, tope_horas: 33, cupos: 2 },
};

export type Tarea = {
  id: string;
  etapa: "arranque" | "mes";
  nombre: string; // interno
  horas: number; // por unidad
  cantidad: number; // 0 = no incluida
  texto_cliente: string; // sale en el PDF. {n} = cantidad, {servicio} = servicio. Vacío = solo interno
};

export const TAREAS_INICIALES: Tarea[] = [
  { id: "diagnostico", etapa: "arranque", nombre: "Diagnóstico y mensaje", horas: 4, cantidad: 1, texto_cliente: "Diagnóstico de su negocio y mensaje para {servicio}" },
  { id: "cuentas", etapa: "arranque", nombre: "Cuentas, píxel y medición", horas: 3, cantidad: 1, texto_cliente: "Cuentas publicitarias y medición, siempre a su nombre" },
  { id: "filtro", etapa: "arranque", nombre: "Formulario de filtro", horas: 1.5, cantidad: 1, texto_cliente: "Formulario que separa a los interesados de los curiosos" },
  { id: "guia", etapa: "arranque", nombre: "Guía de WhatsApp", horas: 1.5, cantidad: 1, texto_cliente: "Guía de respuestas para su WhatsApp" },
  { id: "guiones", etapa: "arranque", nombre: "Guiones", horas: 0.75, cantidad: 4, texto_cliente: "{n} guiones de video, para grabar con su celular" },
  { id: "imagenes", etapa: "arranque", nombre: "Anuncios de imagen", horas: 1, cantidad: 2, texto_cliente: "{n} anuncios de imagen" },
  { id: "campana", etapa: "arranque", nombre: "Campaña y repetición", horas: 3, cantidad: 1, texto_cliente: "Campaña en Facebook e Instagram, y anuncios para quien ya lo vio" },
  { id: "reuniones", etapa: "arranque", nombre: "Reuniones", horas: 2, cantidad: 1, texto_cliente: "Reuniones de arranque y aprobación" },
  { id: "gestion", etapa: "mes", nombre: "Gestión de campaña", horas: 5, cantidad: 1, texto_cliente: "Revisión y ajuste de la campaña" },
  { id: "guiones_mes", etapa: "mes", nombre: "Guiones nuevos", horas: 0.75, cantidad: 2, texto_cliente: "{n} guiones nuevos" },
  { id: "reporte", etapa: "mes", nombre: "Reporte semanal", horas: 0.5, cantidad: 4, texto_cliente: "Números claros cada semana por WhatsApp" },
  { id: "llamada", etapa: "mes", nombre: "Llamada mensual", horas: 1, cantidad: 1, texto_cliente: "Una llamada de 30 minutos al mes" },
  { id: "coordinacion", etapa: "mes", nombre: "Coordinación", horas: 0.5, cantidad: 1, texto_cliente: "" },
];

export type Extra = { id: string; nombre: string; detalle?: string; cobro: "unico" | "mensual"; cantidad: number; precio: number; cuotas?: number };

// precio = por unidad. En cuotas, precio = total (3 × 95.000 = 285.000).
export const EXTRAS_INICIALES: Extra[] = [
  { id: "pagina", nombre: "Página web que explica y filtra", cobro: "unico", cantidad: 1, precio: 250_000 },
  { id: "pagina_cuotas", nombre: "Página web que explica y filtra", detalle: "En 3 pagos", cobro: "unico", cantidad: 1, precio: 285_000, cuotas: 3 },
  { id: "grabacion", nombre: "Sesión de grabación", cobro: "unico", cantidad: 1, precio: 90_000 },
  { id: "edicion", nombre: "Edición de video", cobro: "unico", cantidad: 1, precio: 10_000 },
  { id: "segundo_servicio", nombre: "Segundo servicio o campaña", cobro: "mensual", cantidad: 1, precio: 100_000 },
];

export type EntradaCotizacion = {
  modo: "por_horas" | "fundador";
  tareas: Tarea[];
  extras: Extra[];
  publicidad_mensual: number;
  descuento_pct: number; // solo al servicio, no a extras
  ajuste?: { arranque?: number; mensual?: number }; // precio puesto a mano
  ganancia_por_venta?: number; // para revisar si le conviene
};

export type Pago = { concepto: string; cuando: string; monto: number };
export type Alerta = { nivel: "bloquea" | "aviso"; codigo: string; texto: string };

const suma = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const limpiar = (n: number) => Math.round(n * 1e6) / 1e6; // evita 7.000000001
const cercano = (n: number, paso: number) => Math.round(limpiar(n / paso)) * paso;
const arriba = (n: number, paso: number) => Math.ceil(limpiar(n / paso)) * paso;

export function calcularCotizacion(e: EntradaCotizacion, c: ConfigCotizacion) {
  const positivos = [
    e.publicidad_mensual, e.descuento_pct, e.ganancia_por_venta ?? 0, e.ajuste?.arranque ?? 0, e.ajuste?.mensual ?? 0,
    ...e.tareas.flatMap((t) => [t.horas, t.cantidad]),
    ...e.extras.flatMap((x) => [x.cantidad, x.precio]),
  ];
  if (positivos.some((n) => !Number.isFinite(n) || n < 0)) throw new Error("Hay un número inválido o negativo.");
  if (e.descuento_pct > 100) throw new Error("El descuento no puede pasar de 100%.");
  if (!Number.isInteger(c.meses_minimos) || c.meses_minimos < 1) throw new Error("El mínimo de meses debe ser 1 o más.");

  const meses = c.meses_minimos;
  const horasDe = (etapa: Tarea["etapa"]) => suma(e.tareas.filter((t) => t.etapa === etapa).map((t) => t.horas * t.cantidad));
  const horas = { arranque: horasDe("arranque"), mes: horasDe("mes"), total: 0 };
  horas.total = horas.arranque + horas.mes * meses;

  // 1. Precio del servicio (sin extras, publicidad ni IVA)
  let arranque: number;
  let mensual: number;
  let mensual_despues: number;
  if (e.modo === "fundador") {
    ({ arranque, mensual, mensual_despues } = c.fundador);
  } else {
    const total = horas.total * c.tarifa_hora * (1 - e.descuento_pct / 100);
    arranque = cercano((total * c.arranque_pct) / 100, c.redondeo_arranque);
    mensual = arriba((total - arranque) / meses, c.redondeo_mensual);
    if (e.ajuste?.arranque !== undefined) arranque = e.ajuste.arranque;
    if (e.ajuste?.mensual !== undefined) mensual = e.ajuste.mensual;
    mensual_despues = mensual;
  }
  const servicio = arranque + mensual * meses;
  const valor_hora = horas.total > 0 ? Math.round(servicio / horas.total) : 0;

  // 2. Gestión de publicidad por encima de lo incluido
  const recargo_publicidad = Math.round((Math.max(0, e.publicidad_mensual - c.publicidad_incluida) * c.publicidad_pct_excedente) / 100);

  // 3. Extras
  const unicos = e.extras.filter((x) => x.cobro === "unico" && x.cantidad > 0);
  const mensuales = e.extras.filter((x) => x.cobro === "mensual" && x.cantidad > 0);
  const extras_mes = suma(mensuales.map((x) => x.precio * x.cantidad));

  // 4. IVA: se aplica a cada pago, para que los totales siempre cuadren
  const conIva = (n: number) => (c.iva_modo === "sumar" ? Math.round(n * (1 + c.iva_pct / 100)) : n);

  // 5. Calendario: pago 0 al aceptar, luego uno por mes. Las cuotas empiezan en el pago 0
  const sinIva = Array.from({ length: meses + 1 }, (_, i) => (i === 0 ? arranque : mensual + recargo_publicidad + extras_mes));
  for (const x of unicos) {
    const total = x.precio * x.cantidad;
    const n = Math.max(1, Math.trunc(x.cuotas ?? 1));
    if (n > meses + 1) throw new Error(`"${x.nombre}" tiene más cuotas que pagos (${meses + 1}).`);
    const cuota = Math.floor(total / n);
    for (let i = 0; i < n; i++) sinIva[i] += i === 0 ? total - cuota * (n - 1) : cuota;
  }
  const fundador = e.modo === "fundador";
  // Si no hay pago de arranque (fundador), el mes 1 se cobra al aceptar
  const pagos: Pago[] = sinIva
    .map((monto, i) => ({
      concepto: i === 0 ? "Para empezar" : `Mes ${i}`,
      cuando: i === 0 ? "Al aceptar la propuesta" : i === 1 ? (sinIva[0] === 0 ? "Al aceptar la propuesta" : "Al lanzar la campaña") : `Un mes después del pago del mes ${i - 1}`,
      monto: conIva(monto),
    }))
    .filter((p) => p.monto > 0);

  const total_periodo = suma(pagos.map((p) => p.monto));
  const mes_normal = conIva(mensual + recargo_publicidad + extras_mes);
  const mes_despues = conIva(mensual_despues + recargo_publicidad + extras_mes);

  // 6. ¿Le conviene al cliente? Interno
  const ventas_para_cubrir = e.ganancia_por_venta ? Math.ceil((mes_normal + e.publicidad_mensual) / e.ganancia_por_venta) : null;

  const alertas: Alerta[] = [];
  const bloquea = (codigo: string, texto: string) => alertas.push({ nivel: "bloquea", codigo, texto });
  const avisa = (codigo: string, texto: string) => alertas.push({ nivel: "aviso", codigo, texto });
  if (c.iva_modo === "por_definir") bloquea("iva", "Definí en Ajustes cómo se maneja el IVA antes de enviar cotizaciones.");
  if (horas.total === 0) bloquea("sin_tareas", "Agregá al menos una tarea.");
  if (e.publicidad_mensual < c.publicidad_minima) bloquea("publicidad", `La publicidad está por debajo del mínimo de ${colones(c.publicidad_minima)}.`);
  if (fundador && horas.total > c.fundador.tope_horas) avisa("tope", `Son ${horas.total} horas y el tope de fundador es ${c.fundador.tope_horas}.`);
  if (!fundador && horas.total > 0 && valor_hora < c.piso_hora) bloquea("piso", `Queda en ${colones(valor_hora)} por hora, debajo de tu piso de ${colones(c.piso_hora)}.`);
  else if (!fundador && valor_hora < c.tarifa_hora) avisa("tarifa", `Queda en ${colones(valor_hora)} por hora, debajo de tu tarifa de ${colones(c.tarifa_hora)}.`);

  return {
    horas, valor_hora, meses,
    arranque, mensual, mensual_despues, servicio, recargo_publicidad,
    pago_inicial: conIva(sinIva[0]), mes_normal, mes_despues, pagos, total_periodo,
    ventas_para_cubrir, alertas, se_puede_enviar: !alertas.some((a) => a.nivel === "bloquea"),
  };
}

export type ResultadoCotizacion = ReturnType<typeof calcularCotizacion>;

// No usar toLocaleString("es-CR"): separa los miles con espacio.
export const colones = (n: number) => "₡" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export const textoTarea = (t: Tarea, servicio: string) => t.texto_cliente.replaceAll("{n}", String(t.cantidad)).replaceAll("{servicio}", servicio);
