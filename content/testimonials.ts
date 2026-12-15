/**
 * Testimonios en video para la sección "Caso real".
 * Mientras el array esté vacío, el bloque no se muestra.
 *
 * Ejemplo:
 * {
 *   video: "/assets/testimonios/negocio.mp4",   // vertical 9:16, idealmente < 4 MB
 *   poster: "/assets/testimonios/negocio.jpg",  // primer cuadro, 720×1280
 *   business: "Nombre del negocio",
 *   quote: "Una frase corta del cliente.",
 * }
 */
export type Testimonial = {
  video: string;
  poster: string;
  business: string;
  quote: string;
};

export const testimonials: Testimonial[] = [];
