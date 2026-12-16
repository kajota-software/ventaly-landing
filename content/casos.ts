/**
 * Negocios donde corre el sistema: una tarjeta por cada uno en "Casos reales".
 * Para sumar otro: poné el logo a color con fondo transparente (192 px) en
 * public/assets/clientes/ y agregá su bloque acá. La cuadrícula se acomoda sola.
 */
export type Caso = {
  nombre: string;
  tipo: string;
  texto: string;
  logo: { src: string; width: number; height: number };
  url: string;
};

export const casos: Caso[] = [
  {
    nombre: "FitManage",
    tipo: "Software para entrenadores",
    texto:
      "El mismo sistema de anuncios, mensaje y WhatsApp que hoy trae clientes a nuestro propio software, usado por entrenadores en todo Costa Rica.",
    logo: { src: "/assets/clientes/fitmanage.webp", width: 192, height: 192 },
    url: "https://fitmanage.app",
  },
  {
    nombre: "Finca Buena Vista",
    tipo: "Hospedaje en Turrialba",
    texto:
      "Embudo que lleva personas calificadas a reservar una de sus cuatro cabañas, con opciones de piscina y jacuzzi. Ven precios y eligen fechas en la web, y llegan a WhatsApp a confirmar.",
    logo: { src: "/assets/clientes/finca-buena-vista.webp", width: 192, height: 192 },
    url: "https://www.fincabuenavistaturrialba.com",
  },
  {
    nombre: "Serenia",
    tipo: "Servicio con cita en Turrialba",
    texto:
      "Embudo de reservas para un servicio que se vende por cita. La persona compara paquetes y precios en la web, y escribe por WhatsApp para apartar su cupo.",
    logo: { src: "/assets/clientes/serenia.webp", width: 192, height: 192 },
    url: "https://www.sereniacr.com",
  },
];
