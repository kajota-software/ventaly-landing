import type { MetadataRoute } from "next";
import { config } from "@/site.config";

/**
 * El panel NO se menciona acá a propósito: este archivo es público y escribir su
 * dirección sería revelarla. El panel se protege con noindex y con el login.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${config.SITE_URL}/sitemap.xml`,
  };
}
