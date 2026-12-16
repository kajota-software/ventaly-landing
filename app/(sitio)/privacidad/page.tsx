import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { config, waLink } from "@/site.config";

export const metadata: Metadata = {
  title: "Política de privacidad · Ventaly",
  alternates: { canonical: "/privacidad/" },
  description: "Cómo Ventaly recoge, usa y protege tus datos personales según la Ley 8968 de Costa Rica.",
};

export default function Privacidad() {
  return (
    <>
      <Header ctaHref="/#diagnostico" />
      <main className="page">
        <div className="container">
          <h1 className="h2">Política de privacidad</h1>
          <p className="small muted" style={{ marginTop: 16 }}>Última actualización: diciembre de 2026</p>
          <div className="legal">
            <p className="body-lg page__lead" style={{ marginTop: 32 }}>
              En Ventaly cuidamos tus datos personales conforme a la Ley 8968 de Protección
              de la Persona frente al Tratamiento de sus Datos Personales de Costa Rica.
            </p>

            <h2>Qué datos recogemos</h2>
            <p>Cuando llenás el formulario de diagnóstico nos das:</p>
            <ul>
              <li>Tu nombre y tu número de WhatsApp.</li>
              <li>El nombre de tu negocio, su Instagram o sitio web y la provincia donde está.</li>
              <li>
                Datos de tu negocio: qué vendés, cuánto vale una venta típica, cuántos clientes
                nuevos atendés al mes, cuánto podés invertir en anuncios, si ya invertiste en
                publicidad, si tenés página web, quién responde tu WhatsApp y cuándo te
                gustaría empezar.
              </li>
            </ul>
            <p>
              Si nos escribís por WhatsApp desde la página, antes te pedimos solo tu nombre, tu
              número y qué vendés.
            </p>
            <p>
              También registramos de qué anuncio o enlace llegaste (parámetros UTM) y datos
              de navegación mediante Meta Pixel y Google Analytics, que usan cookies.
            </p>

            <h2>Para qué los usamos</h2>
            <ul>
              <li>Mostrarte el resultado de tu diagnóstico al terminar el formulario.</li>
              <li>Contactarte por WhatsApp para conversar sobre tu caso.</li>
              <li>Preparar la llamada y saber si nuestro servicio te sirve.</li>
              <li>Medir qué anuncios funcionan y mejorar nuestras campañas.</li>
              <li>
                Volver a mostrarte nuestros anuncios en Facebook e Instagram si visitaste la
                página (podés desactivarlo en la configuración de anuncios de Meta).
              </li>
            </ul>

            <h2>Qué no hacemos</h2>
            <p>
              No vendemos, alquilamos ni compartimos tus datos con terceros para fines
              comerciales. Solo los procesan los proveedores que necesitamos para operar
              (alojamiento web en Vercel, base de datos en MongoDB Atlas, avisos por correo con Resend, calendario con Calendly, Meta y
              Google), bajo sus propias políticas. Sus servidores pueden estar fuera de Costa Rica.
            </p>

            <h2>Cuánto tiempo los guardamos</h2>
            <p>
              Mientras exista una relación comercial o hasta que nos pidás borrarlos.
            </p>

            <h2>Tus derechos</h2>
            <p>
              Podés pedir acceso, rectificación o eliminación de tus datos en cualquier
              momento. Escribinos{" "}
              {config.EMAIL && (
                <>
                  a <a className="link" href={`mailto:${config.EMAIL}`}>{config.EMAIL}</a> o{" "}
                </>
              )}
              por{" "}
              <a className="link" href={waLink("Hola, quiero que borren mis datos")} target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>{" "}
              y lo resolvemos en un plazo máximo de 10 días hábiles.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
