/** Preguntas y reglas del formulario: las comparten la landing, el servidor y el panel. */

export type Option = { value: string; label: string };
export type TextField = {
  kind: "text";
  name: string;
  label: string;
  type: "text" | "tel";
  autoComplete: string;
  defaultValue?: string;
};
export type ChoiceField = { kind: "choice"; name: string; label: string; options: Option[] };
export type Field = TextField | ChoiceField;
export type Step = { title: string; fields: Field[] };

/** Respuestas que mandan a /gracias-taller en vez de /gracias. */
const INVERSION_NO_CALIFICA = "menos_200k";
const VENTA_NO_CALIFICA = "menos_30k";

export const STEPS: Step[] = [
  {
    title: "Vos y tu negocio",
    fields: [
      { kind: "text", name: "nombre", label: "Nombre", type: "text", autoComplete: "name" },
      {
        kind: "text",
        name: "whatsapp",
        label: "WhatsApp",
        type: "tel",
        autoComplete: "tel",
        defaultValue: "+506 ",
      },
      {
        kind: "text",
        name: "negocio",
        label: "Nombre del negocio e Instagram o web",
        type: "text",
        autoComplete: "organization",
      },
      {
        kind: "choice",
        name: "provincia",
        label: "¿En qué provincia está tu negocio?",
        options: [
          { value: "san_jose", label: "San José" },
          { value: "alajuela", label: "Alajuela" },
          { value: "cartago", label: "Cartago" },
          { value: "heredia", label: "Heredia" },
          { value: "guanacaste", label: "Guanacaste" },
          { value: "puntarenas", label: "Puntarenas" },
          { value: "limon", label: "Limón" },
        ],
      },
      {
        kind: "choice",
        name: "que_vende",
        label: "¿Qué vendés?",
        options: [
          { value: "salud_estetica", label: "Salud o estética" },
          { value: "fitness", label: "Fitness" },
          { value: "servicios", label: "Servicios" },
          { value: "productos", label: "Productos" },
          { value: "otro", label: "Otro" },
        ],
      },
    ],
  },
  {
    title: "Tus números",
    fields: [
      {
        kind: "choice",
        name: "venta_tipica",
        label: "¿Cuánto vale una venta típica?",
        options: [
          { value: "menos_30k", label: "Menos de ₡30.000" },
          { value: "30k_100k", label: "₡30.000 a ₡100.000" },
          { value: "mas_100k", label: "Más de ₡100.000" },
        ],
      },
      {
        kind: "choice",
        name: "clientes_mes",
        label: "¿Cuántos clientes nuevos atendés al mes hoy?",
        options: [
          { value: "menos_10", label: "Menos de 10" },
          { value: "10_30", label: "10 a 30" },
          { value: "mas_30", label: "Más de 30" },
        ],
      },
      {
        kind: "choice",
        name: "inversion",
        label: "¿Cuánto podés invertir en anuncios al mes?",
        options: [
          { value: "menos_200k", label: "Menos de ₡200.000" },
          { value: "200k_400k", label: "₡200.000 a ₡400.000" },
          { value: "400k_700k", label: "₡400.000 a ₡700.000" },
          { value: "mas_700k", label: "Más de ₡700.000" },
        ],
      },
      {
        kind: "choice",
        name: "publicidad_previa",
        label: "¿Ya invertiste en publicidad antes?",
        options: [
          { value: "nunca", label: "No, nunca" },
          { value: "yo_mismo", label: "Sí, yo mismo" },
          { value: "agencia", label: "Sí, con una agencia o freelance" },
        ],
      },
    ],
  },
  {
    title: "Cómo trabajás hoy",
    fields: [
      {
        kind: "choice",
        name: "pagina_web",
        label: "¿Tenés página web?",
        options: [
          { value: "no", label: "No" },
          { value: "si_no_vende", label: "Sí, pero no me trae clientes" },
          { value: "si_funciona", label: "Sí, y funciona bien" },
        ],
      },
      {
        kind: "choice",
        name: "quien_responde",
        label: "¿Quién responde tu WhatsApp hoy?",
        options: [
          { value: "yo", label: "Yo" },
          { value: "equipo", label: "Alguien de mi equipo" },
          { value: "nadie_fijo", label: "Nadie fijo" },
        ],
      },
      {
        kind: "choice",
        name: "cuando_empezar",
        label: "¿Cuándo te gustaría empezar?",
        options: [
          { value: "este_mes", label: "Este mes" },
          { value: "proximo_mes", label: "El próximo mes" },
          { value: "averiguando", label: "Solo estoy averiguando" },
        ],
      },
    ],
  },
];

export type LeadErrors = Partial<Record<string, string>>;

/** Largo máximo de los campos de texto. */
export const MAX_TEXTO = 160;

export function soloDigitos(value: string): string {
  return value.replace(/\D/g, "");
}

/** Reglas del formulario. Las usan el navegador (por paso) y el servidor (todas). */
export function validateStep(step: Step, get: (name: string) => string): LeadErrors {
  const errors: LeadErrors = {};
  for (const f of step.fields) {
    const value = get(f.name).trim();
    if (f.kind === "choice") {
      if (!f.options.some((o) => o.value === value)) errors[f.name] = "Elegí una opción.";
      continue;
    }
    if (f.name === "whatsapp") {
      const digits = soloDigitos(value);
      const largoOk = digits.startsWith("506")
        ? digits.length === 11
        : digits.length >= 8 && digits.length <= 15;
      if (!largoOk) errors.whatsapp = "Revisá el número: son 8 dígitos después del +506.";
    } else if (value.length < 2) {
      errors[f.name] =
        f.name === "nombre"
          ? "Escribí tu nombre."
          : "Contanos el nombre de tu negocio y tu Instagram o web.";
    } else if (value.length > MAX_TEXTO) {
      errors[f.name] = `Usá menos de ${MAX_TEXTO} caracteres.`;
    }
  }
  return errors;
}

export function esCalificado(values: Record<string, string>): boolean {
  return values.inversion !== INVERSION_NO_CALIFICA && values.venta_tipica !== VENTA_NO_CALIFICA;
}

/** Texto legible de una respuesta ("200k_400k" → "₡200.000 a ₡400.000"). */
export function etiqueta(name: string, value: string): string {
  for (const step of STEPS) {
    for (const f of step.fields) {
      if (f.name === name && f.kind === "choice") {
        return f.options.find((o) => o.value === value)?.label ?? value;
      }
    }
  }
  return value;
}

/* ---------- Formulario corto, antes de abrir WhatsApp ---------- */

/** De dónde salió el lead: formulario de diagnóstico, enlace a WhatsApp o enlace del taller. */
export type TipoOrigen = "diagnostico" | "whatsapp" | "taller";

const CAMPOS_CORTOS = ["nombre", "whatsapp", "que_vende"];

/** Las mismas preguntas y validaciones del formulario de diagnóstico, solo que menos. */
export const PASO_CORTO: Step = {
  title: "Antes de escribirnos",
  fields: STEPS.flatMap((s) => s.fields).filter((f) => CAMPOS_CORTOS.includes(f.name)),
};

/** Mensaje con el que la persona llega a nuestro WhatsApp. */
export function mensajeContacto(tipo: TipoOrigen, nombre: string, rubro: string): string {
  const negocio =
    rubro && rubro !== "otro"
      ? `Tengo un negocio de ${etiqueta("que_vende", rubro).toLowerCase()}`
      : "Tengo un negocio";
  return `Hola, soy ${nombre}. ${negocio} y quiero ${
    tipo === "taller" ? "info del taller 1:1" : "más información"
  }.`;
}

/* ---------- Textos del panel y del aviso por correo ---------- */

const ORIGENES: Record<TipoOrigen, string> = {
  diagnostico: "Diagnóstico",
  whatsapp: "WhatsApp",
  taller: "Taller",
};

/** Los leads anteriores al formulario corto no tienen tipo: todos eran de diagnóstico. */
export function nombreOrigen(tipo: TipoOrigen | undefined): string {
  return ORIGENES[tipo ?? "diagnostico"];
}

/** null: todavía no respondió las preguntas de inversión y venta típica. */
export function nombreCalificacion(calificado: boolean | null): string {
  if (calificado === null) return "Sin calificar";
  return calificado ? "Calificado" : "Taller";
}

type LeadSaludo = {
  respuestas: Record<string, string>;
  whatsapp_digitos: string;
  calificado: boolean | null;
  tipo_origen?: TipoOrigen;
};

/** Enlace de WhatsApp hacia el lead, con el saludo ya escrito. Lo usan el panel y el aviso por correo. */
export function enlaceSaludo(lead: LeadSaludo): string {
  const motivo =
    lead.calificado === null
      ? lead.tipo_origen === "taller"
        ? "Vimos que querés info del taller 1:1"
        : "Vimos que querés más información"
      : `Vimos que llenaste el formulario ${
          lead.calificado ? "para tu diagnóstico gratis" : "y queremos contarte del taller 1:1"
        }`;
  const saludo = `Hola ${lead.respuestas.nombre.split(/\s+/)[0]}, te escribimos de Ventaly. ${motivo}. ¿Cómo estás?`;
  return `https://wa.me/${lead.whatsapp_digitos}?text=${encodeURIComponent(saludo)}`;
}
