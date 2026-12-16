import { waLink } from "@/site.config";
import { WhatsAppIcon } from "./Icons";

export function FloatingWhatsApp() {
  return (
    <a
      href={waLink("Hola, quiero info del diagnóstico")}
      className="fab"
      data-fab
      data-wa="whatsapp"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribinos por WhatsApp"
    >
      <WhatsAppIcon />
    </a>
  );
}
