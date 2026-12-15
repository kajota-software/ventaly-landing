import type { Metadata, Viewport } from "next";
import { config } from "@/site.config";
import "./globals.css";

const title = "Ventaly · Clientes potenciales calificados para tu negocio";
const description =
  "Anuncios, página web y seguimiento para que a tu WhatsApp lleguen personas listas para comprar, no curiosos. Diagnóstico gratis.";

export const metadata: Metadata = {
  metadataBase: new URL(config.SITE_URL),
  title,
  description,
  openGraph: {
    type: "website",
    locale: "es_CR",
    siteName: "Ventaly",
    title,
    description,
    url: "/",
    images: [
      {
        url: "/assets/og/og-image.png",
        width: 1200,
        height: 630,
        alt: "Ventaly · Clientes listos para comprar. No curiosos.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/assets/og/og-image.png"],
  },
  icons: {
    icon: [
      { url: "/assets/favicon/favicon.svg", type: "image/svg+xml" },
      { url: "/assets/favicon/favicon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/assets/favicon/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/site.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#0A0A0A",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-CR" suppressHydrationWarning>
      <head>
        <link
          rel="preload"
          href="/assets/fonts/Geist-SemiBold.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        {/* Activa las animaciones solo si hay JavaScript (sin JS, todo se ve). */}
        <script
          dangerouslySetInnerHTML={{
            __html: "document.documentElement.classList.add('js')",
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
