/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { config, waLink } from "@/site.config";
import { WhatsAppModal } from "./WhatsAppModal";

/** Solo se muestran las que están configuradas en el .env. */
const REDES = [
  { label: "Instagram", href: config.INSTAGRAM_URL },
  { label: "Facebook", href: config.FACEBOOK_URL },
];

/** `directo`: el enlace a WhatsApp no pide datos (páginas de gracias, donde ya los dejó). */
export function Footer({ directo = false }: { directo?: boolean }) {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__top">
          <Link href="/" aria-label="Ventaly, inicio" className="footer__inicio">
            <img
              className="footer__logo"
              src="/assets/logo/ventaly-logo-black.svg"
              alt="ventaly"
              width={96}
              height={23}
              loading="lazy"
            />
          </Link>
          <ul className="footer__links">
            {REDES.filter((r) => r.href).map((r) => (
              <li key={r.label}>
                <a href={r.href} target="_blank" rel="noopener noreferrer">
                  {r.label}
                </a>
              </li>
            ))}
            {config.EMAIL && (
              <li>
                <a href={`mailto:${config.EMAIL}`}>{config.EMAIL}</a>
              </li>
            )}
            <li>
              <a
                href={waLink()}
                data-wa={directo ? undefined : "whatsapp"}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp
              </a>
            </li>
          </ul>
        </div>
        <div className="footer__bottom small muted">
          <p>© 2026 Ventaly · Costa Rica</p>
          <Link href="/privacidad/" prefetch={false}>Privacidad</Link>
        </div>
      </div>
      {!directo && <WhatsAppModal />}
    </footer>
  );
}
