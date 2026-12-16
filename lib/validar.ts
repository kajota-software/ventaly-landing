import { STEPS, soloDigitos } from "@/content/lead-form";
import type { CampoCliente } from "@/content/cliente";
import { texto } from "./form";

export const esCorreo = (v: string) => v.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** Lee y revisa campos de la ficha. El correo queda en minúsculas: es con lo que se entra. */
export function leerDatos(form: FormData, campos: CampoCliente[], exigir = false) {
  const datos: Record<string, string> = {};
  for (const c of campos) {
    let v = texto(form, c.name, c.largo ? 4000 : 200);
    const opciones = STEPS.flatMap((s) => s.fields).find((f) => f.name === c.opcionesDe);
    if (v && opciones?.kind === "choice" && !opciones.options.some((o) => o.value === v)) {
      return { datos, error: `Revisá el campo "${c.label}".` };
    }
    if (c.name === "whatsapp") {
      const digitos = soloDigitos(v);
      // "+506" solo es el campo sin llenar.
      if (digitos === "" || digitos === "506") v = "";
      else if (digitos.length < 8 || digitos.length > 15) return { datos, error: "Revisá el WhatsApp." };
    }
    if (c.name === "correo") {
      v = v.toLowerCase();
      if (v && !esCorreo(v)) return { datos, error: "Revisá el correo." };
    }
    if (exigir && c.requerido && !v) return { datos, error: `Falta "${c.label}".` };
    datos[c.name] = v;
  }
  return { datos, error: "" };
}

/** Choque con un índice único de MongoDB. */
export const esDuplicado = (e: unknown) => (e as { code?: number } | null)?.code === 11000;
