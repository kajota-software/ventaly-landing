import type { NextConfig } from "next";
import { config } from "./site.config";

const nextConfig: NextConfig = {
  // La landing se genera estática al compilar; solo /api/leads y el panel corren en el servidor.
  trailingSlash: true,
  // El PDF lee sus fuentes del disco: sin esto, Vercel no las sube y solo funciona en la computadora.
  outputFileTracingIncludes: {
    "/*/cotizaciones/*/pdf": ["./lib/cotizaciones/fuentes/*.ttf"],
  },
  // Se activa con REDIRIGIR_A_DOMINIO=1 cuando el dominio propio ya funcione. Es permanente:
  // los navegadores la recuerdan, así que no conviene prenderla antes.
  async redirects() {
    if (process.env.REDIRIGIR_A_DOMINIO !== "1") return [];
    const has = [{ type: "host" as const, value: "ventaly-landing.vercel.app" }];
    return [
      // Los archivos (imágenes, sitemap) van sin barra final; las páginas, con ella, para no sumar otro salto.
      { source: "/:ruta(.*\\.\\w+)", has, destination: `${config.SITE_URL}/:ruta`, permanent: true },
      { source: "/:ruta*", has, destination: `${config.SITE_URL}/:ruta*/`, permanent: true },
    ];
  },
  // Elimina la petición extra de CSS (mejora FCP/LCP en móvil).
  experimental: {
    agentFeedback: true,
    inlineCss: true,
  },
};

export default nextConfig;
