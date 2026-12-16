import type { MetadataRoute } from "next";
import { config } from "@/site.config";

/** Solo las páginas que deben salir en Google. Las de gracias y el panel llevan noindex. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${config.SITE_URL}/` }, { url: `${config.SITE_URL}/privacidad/` }];
}
