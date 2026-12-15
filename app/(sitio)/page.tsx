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
import { Bonus } from "@/components/sections/Bonus";
import { Fit } from "@/components/sections/Fit";
import { Proof } from "@/components/sections/Proof";
import { Guarantee } from "@/components/sections/Guarantee";
import { Exclusivity } from "@/components/sections/Exclusivity";
import { Faq } from "@/components/sections/Faq";
import { Closing } from "@/components/sections/Closing";

export default function Home() {
  return (
    <>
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
        <Bonus />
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
