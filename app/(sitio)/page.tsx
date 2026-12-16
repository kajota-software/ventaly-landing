import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { Enhancements } from "@/components/Enhancements";
import { Hero } from "@/components/sections/Hero";
import { Problem } from "@/components/sections/Problem";
import { BeforeAfter } from "@/components/sections/BeforeAfter";
import { System } from "@/components/sections/System";
import { WebPage } from "@/components/sections/WebPage";
import { Includes } from "@/components/sections/Includes";
import { Fit } from "@/components/sections/Fit";
import { Proof } from "@/components/sections/Proof";
import { Guarantee } from "@/components/sections/Guarantee";
import { Exclusivity } from "@/components/sections/Exclusivity";
import { Faq } from "@/components/sections/Faq";
import { Closing } from "@/components/sections/Closing";
import { config } from "@/site.config";

const description =
  "Anuncios en Facebook e Instagram y una página que filtra, para conseguir más clientes por WhatsApp. No curiosos. Diagnóstico gratis.";

const { GOOGLE_SITE_VERIFICATION, META_DOMAIN_VERIFICATION } = process.env;

/** Título y descripción para Google. Los que se ven al compartir el enlace están en app/layout.tsx. */
export const metadata: Metadata = {
  title: "Agencia de publicidad en redes sociales Costa Rica | Ventaly",
  description,
  alternates: { canonical: "/" },
  verification: {
    google: GOOGLE_SITE_VERIFICATION || undefined,
    other: META_DOMAIN_VERIFICATION
      ? { "facebook-domain-verification": META_DOMAIN_VERIFICATION }
      : undefined,
  },
};

/** Datos estructurados. Solo hechos: sin dirección, horario, precios ni reseñas. */
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ProfessionalService",
      "@id": `${config.SITE_URL}/#negocio`,
      name: "Ventaly",
      url: `${config.SITE_URL}/`,
      logo: `${config.SITE_URL}/assets/logo/ventaly-logo-black.png`,
      image: `${config.SITE_URL}/assets/og/og-image.png`,
      description,
      telephone: config.WHATSAPP_NUMBER ? `+${config.WHATSAPP_NUMBER}` : undefined,
      areaServed: { "@type": "Country", name: "Costa Rica" },
    },
    {
      "@type": "WebSite",
      "@id": `${config.SITE_URL}/#sitio`,
      name: "Ventaly",
      url: `${config.SITE_URL}/`,
    },
  ],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido">
        <Hero />
        <Problem />
        <BeforeAfter />
        <System />
        <WebPage />
        <Includes />
        <Fit />
        <Proof />
        <Guarantee />
        <Exclusivity />
        <Faq />
        <Closing />
      </main>
      <Footer />
      <FloatingWhatsApp />
      <Enhancements />
    </>
  );
}
