import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La landing se genera estática al compilar; solo /api/leads y el panel corren en el servidor.
  trailingSlash: true,
  // Elimina la petición extra de CSS (mejora FCP/LCP en móvil).
  experimental: {
    agentFeedback: true,
    inlineCss: true,
  },
};

export default nextConfig;
