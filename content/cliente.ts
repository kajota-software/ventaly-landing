/**
 * Ficha del cliente. Para pedir un dato nuevo, agregalo acá: aparece solo en la
 * ficha. Con `requerido`, se marca como pendiente hasta que se llene.
 */
export type CampoCliente = {
  name: string;
  label: string;
  requerido?: boolean;
  largo?: boolean;
  ayuda?: string;
  tipo?: "email" | "tel";
  /** Si se llena con opciones, usa las de esa pregunta del formulario. */
  opcionesDe?: string;
};

export const FICHA: { titulo: string; campos: CampoCliente[] }[] = [
  {
    titulo: "Contacto",
    campos: [
      { name: "nombre", label: "Nombre", requerido: true },
      { name: "whatsapp", label: "WhatsApp", requerido: true, tipo: "tel" },
      { name: "correo", label: "Correo", requerido: true, tipo: "email" },
      { name: "cedula", label: "Cédula física o jurídica" },
    ],
  },
  {
    titulo: "Negocio",
    campos: [
      { name: "negocio", label: "Nombre del negocio", requerido: true },
      { name: "rubro", label: "Rubro", requerido: true, opcionesDe: "que_vende" },
      {
        name: "tipo_negocio",
        label: "Tipo de negocio",
        requerido: true,
        ayuda: "Ej.: clínica dental, gimnasio, taller mecánico",
      },
      { name: "provincia", label: "Provincia", requerido: true, opcionesDe: "provincia" },
      { name: "zona", label: "Zona que cubre", ayuda: "Ej.: Escazú y Santa Ana" },
      { name: "horario", label: "Horario" },
      { name: "instagram", label: "Instagram" },
      { name: "web", label: "Página web" },
      { name: "servicios", label: "Qué vende", largo: true, ayuda: "Servicios o productos principales" },
      { name: "presupuesto_anuncios", label: "Presupuesto de anuncios al mes" },
    ],
  },
  {
    titulo: "Estrategia",
    campos: [
      {
        name: "oferta",
        label: "Oferta",
        requerido: true,
        largo: true,
        ayuda: "Qué vende, a qué precio y qué incluye",
      },
      {
        name: "cliente_ideal",
        label: "Cliente ideal",
        requerido: true,
        largo: true,
        ayuda: "Quién es, dónde está, qué busca y cuánto puede pagar",
      },
      {
        name: "dolor",
        label: "Dolor principal",
        requerido: true,
        largo: true,
        ayuda: "Qué problema tiene su cliente antes de comprar",
      },
      { name: "diferenciador", label: "Por qué lo escogen a él y no a otro", largo: true },
      { name: "objeciones", label: "Objeciones frecuentes", largo: true },
      {
        name: "detalles",
        label: "Otros detalles",
        largo: true,
        ayuda: "Acuerdos, enlaces, pendientes. No guardés contraseñas acá",
      },
    ],
  },
];

export const CAMPOS = FICHA.flatMap((g) => g.campos);

export const ESTADOS_CLIENTE = [
  { value: "activo", label: "Activo" },
  { value: "pausado", label: "Pausado" },
  { value: "terminado", label: "Terminado" },
];
