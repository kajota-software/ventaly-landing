/**
 * Resultado del diagnóstico: convierte las respuestas del formulario en un resumen.
 * Son reglas fijas, sin promesas de resultados. Para cambiar un texto, editalo acá.
 */
import { STEPS, etiqueta, validateStep } from "./lead-form";

type Respuestas = Record<string, string>;
type Lectura = { bien: boolean; texto: string };

export type Diagnostico = {
  nombre: string;
  negocio: string;
  whatsapp: string;
  ventas: { cantidad: string; detalle: string };
  prioridad: { titulo: string; texto: string };
  areas: (Lectura & { titulo: string })[];
  resumen: { titulo: string; valor: string }[];
};

const AREAS: { campo: string; titulo: string; lecturas: Record<string, Lectura> }[] = [
  {
    campo: "inversion",
    titulo: "Inversión en anuncios",
    lecturas: {
      menos_200k: {
        bien: false,
        texto:
          "Con menos de ₡200.000 al mes se aprende muy despacio qué anuncio funciona. Conviene afinar primero tu mensaje y tu oferta.",
      },
      "200k_400k": { bien: true, texto: "Alcanza para empezar y medir qué anuncio funciona." },
      "400k_700k": {
        bien: true,
        texto: "Alcanza para probar varios anuncios a la vez y quedarte con los mejores.",
      },
      mas_700k: {
        bien: true,
        texto: "Te da espacio para probar varios mensajes y crecer con el que mejor funcione.",
      },
    },
  },
  {
    campo: "venta_tipica",
    titulo: "Valor de tu venta",
    lecturas: {
      menos_30k: {
        bien: false,
        texto:
          "Con ventas de menos de ₡30.000 cuesta más recuperar los anuncios. Ayuda vender paquetes o planes mensuales.",
      },
      "30k_100k": {
        bien: true,
        texto: "Puede pagar la publicidad, siempre que te escriban personas filtradas.",
      },
      mas_100k: { bien: true, texto: "Con pocas ventas al mes recuperás lo invertido en anuncios." },
    },
  },
  {
    campo: "pagina_web",
    titulo: "Página web",
    lecturas: {
      no: {
        bien: false,
        texto:
          "Sin página, los curiosos llegan directo a tu WhatsApp. Una página que filtra les responde antes.",
      },
      si_no_vende: {
        bien: false,
        texto: "Ya tenés página, pero no está llevando clientes a escribirte.",
      },
      si_funciona: { bien: true, texto: "Ya tenés una base que funciona para recibir los anuncios." },
    },
  },
  {
    campo: "quien_responde",
    titulo: "Atención en WhatsApp",
    lecturas: {
      yo: {
        bien: true,
        texto: "Respondés vos, que conocés el negocio. Con más mensajes, te van a servir respuestas listas.",
      },
      equipo: {
        bien: true,
        texto: "Ya hay alguien a cargo. Conviene que todos respondan con el mismo mensaje.",
      },
      nadie_fijo: {
        bien: false,
        texto: "Si nadie tiene esa tarea, hay personas interesadas que se quedan sin respuesta a tiempo.",
      },
    },
  },
  {
    campo: "publicidad_previa",
    titulo: "Experiencia con publicidad",
    lecturas: {
      nunca: {
        bien: false,
        texto: "Empezás de cero: primero hay que probar qué mensaje trae a las personas correctas.",
      },
      yo_mismo: { bien: true, texto: "Ya conocés los anuncios. Lo que sigue es medir cuáles traen ventas." },
      agencia: { bien: true, texto: "Ya tenés experiencia para comparar qué funcionó y qué no." },
    },
  },
];

/** Lo primero que conviene resolver: gana la primera regla que se cumpla. */
const PRIORIDADES: { si: (r: Respuestas) => boolean; titulo: string; texto: string }[] = [
  {
    si: (r) => r.quien_responde === "nadie_fijo",
    titulo: "Que alguien responda tu WhatsApp",
    texto: "Antes de traer más personas, definí quién responde y en cuánto tiempo.",
  },
  {
    si: (r) => r.venta_tipica === "menos_30k",
    titulo: "Subir el valor de cada venta",
    texto: "Armá un paquete o un plan mensual, para que cada cliente pague mejor la publicidad.",
  },
  {
    si: (r) => r.inversion === "menos_200k",
    titulo: "Un mensaje y una oferta claros",
    texto: "Con eso listo, aprovechás mejor cada colón que pongás en anuncios.",
  },
  {
    si: (r) => r.pagina_web === "no",
    titulo: "Una página que filtre",
    texto: "Que responda precios y condiciones antes de que la persona te escriba.",
  },
  {
    si: (r) => r.pagina_web === "si_no_vende",
    titulo: "Que tu página traiga clientes",
    texto: "Que diga con claridad qué vendés, para quién es y cómo escribirte.",
  },
  {
    si: (r) => r.publicidad_previa === "nunca",
    titulo: "Encontrar tu primer anuncio que funcione",
    texto: "Probá pocos mensajes distintos y quedate con el que trae a las personas correctas.",
  },
  {
    si: () => true,
    titulo: "Traer más personas filtradas",
    texto: "Tu base está bien. Lo que sigue es medir qué anuncios terminan en ventas.",
  },
];

/** Monto para el ejemplo: el mínimo del rango que eligió (₡200.000 si es menos que eso). */
const INVERSION_BASE: Record<string, number> = {
  menos_200k: 200_000,
  "200k_400k": 200_000,
  "400k_700k": 400_000,
  mas_700k: 700_000,
};

const colones = (n: number) => `₡${String(n).replace(/\B(?=(\d{3})+$)/g, ".")}`;

/** Ventas para recuperar solo lo invertido en anuncios. */
function ventasParaRecuperar(r: Respuestas): Diagnostico["ventas"] {
  const inversion = INVERSION_BASE[r.inversion];
  const conVentaAlta = Math.ceil(inversion / 100_000);
  const conVentaBaja = Math.ceil(inversion / 30_000);
  const cantidad =
    r.venta_tipica === "menos_30k"
      ? `${conVentaBaja} o más`
      : r.venta_tipica === "mas_100k"
        ? `${conVentaAlta} o menos`
        : `${conVentaAlta} a ${conVentaBaja}`;
  return {
    cantidad,
    detalle: `ventas al mes para recuperar ${colones(inversion)} en anuncios, según tu venta típica. No incluye tus costos ni nuestro servicio.`,
  };
}

const RESUMEN: [campo: string, titulo: string][] = [
  ["que_vende", "Qué vendés"],
  ["provincia", "Provincia"],
  ["venta_tipica", "Venta típica"],
  ["clientes_mes", "Clientes nuevos al mes"],
  ["inversion", "Inversión en anuncios"],
  ["cuando_empezar", "Cuándo empezar"],
];

/** null si faltan respuestas o no son válidas. */
export function diagnosticar(r: Respuestas): Diagnostico | null {
  const completo = STEPS.every(
    (s) => Object.keys(validateStep(s, (n) => String(r[n] ?? ""))).length === 0,
  );
  if (!completo) return null;
  const { titulo, texto } = PRIORIDADES.find((p) => p.si(r))!;
  return {
    nombre: r.nombre.trim().split(/\s+/)[0],
    negocio: r.negocio,
    whatsapp: r.whatsapp,
    ventas: ventasParaRecuperar(r),
    prioridad: { titulo, texto },
    areas: AREAS.map((a) => ({ titulo: a.titulo, ...a.lecturas[r[a.campo]] })),
    resumen: RESUMEN.map(([campo, t]) => ({ titulo: t, valor: etiqueta(campo, r[campo]) })),
  };
}

/* ---------- Paso del formulario a la página de resultado ---------- */

/** Solo vive en esta pestaña del navegador: se borra al cerrarla. */
const CLAVE = "ventaly_diagnostico";

export function guardarRespuestas(r: Respuestas): void {
  try {
    const campos = STEPS.flatMap((s) => s.fields.map((f) => f.name));
    sessionStorage.setItem(CLAVE, JSON.stringify(Object.fromEntries(campos.map((c) => [c, r[c]]))));
  } catch {
    /* sessionStorage bloqueado: la página de gracias sale sin el resumen */
  }
}

export function leerRespuestas(): string {
  try {
    return sessionStorage.getItem(CLAVE) ?? "";
  } catch {
    return "";
  }
}
