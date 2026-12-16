/**
 * Texto con formato: títulos, negrita, cursiva, subrayado, resaltado, listas y enlaces.
 *
 * `limpiarHtml` no filtra el HTML que recibe: escribe uno nuevo. La salida solo puede
 * tener las etiquetas de esta lista, sin atributos (salvo enlaces http, correo o teléfono)
 * y con todo el texto escapado. Por eso se puede mostrar sin riesgo.
 */
const BLOQUES: Record<string, string> = {
  p: "p", div: "p", section: "p", article: "p", blockquote: "p", pre: "p", tr: "p",
  h1: "h2", h2: "h2", h3: "h3", h4: "h3", h5: "h3", h6: "h3",
};
const OMITIR = new Set([
  "script", "style", "head", "title", "iframe", "svg", "math", "object", "template", "noscript",
  "textarea", "select",
]);
const SIN_FONDO = /background(-color)?:\s*(transparent|inherit|initial|none|white|#fff(fff)?\b|rgba?\(255,\s*255,\s*255|rgba\([^)]*,\s*0\))/i;
const ENLACE = /^(https?:\/\/|mailto:|tel:)[^\s"'<>]+$/i;

export const MAX_RICO = 60_000;

function enlace(atributos: string): string | null {
  const m = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(atributos);
  const url = (m?.[1] ?? m?.[2] ?? "").trim().replace(/&amp;/gi, "&");
  return ENLACE.test(url) ? url.replace(/&/g, "&amp;") : null;
}

/** Etiquetas de salida que le tocan a una etiqueta de formato. */
function formato(nombre: string, atributos: string): string[] {
  if (!["b", "strong", "i", "em", "u", "ins", "mark", "span", "font", "a"].includes(nombre)) return [];
  const t: string[] = [];
  const normal = /font-weight:\s*(normal|400)/i.test(atributos);
  if (/^(b|strong)$/.test(nombre) ? !normal : /font-weight:\s*(bold|[6-9]00)/i.test(atributos)) t.push("strong");
  if (/^(i|em)$/.test(nombre) || /font-style:\s*italic/i.test(atributos)) t.push("em");
  if (/^(u|ins)$/.test(nombre) || (nombre !== "a" && /text-decoration[^;"']*underline/i.test(atributos))) t.push("u");
  // El navegador puede poner el fondo en la misma negrita, no solo en un span.
  if (nombre === "mark" || (/background(-color)?:/i.test(atributos) && !SIN_FONDO.test(atributos))) t.push("mark");
  return t;
}

export function limpiarHtml(html: string): string {
  const fuente = html.slice(0, MAX_RICO);
  const abiertas: string[] = [];
  const elementos: { nombre: string; primera?: string }[] = [];
  let out = "";
  let anidadas = 0;

  const abrir = (t: string, atributos = "") => {
    abiertas.push(t);
    out += `<${t}${atributos}>`;
  };
  const cerrarHasta = (n: number) => {
    while (abiertas.length > n) out += `</${abiertas.pop()}>`;
  };
  const enLista = () => abiertas[0] === "ul" || abiertas[0] === "ol";
  const asegurarBloque = () => {
    if (abiertas.length === 0) abrir("p");
    else if (enLista() && abiertas.length === 1) abrir("li");
  };

  const partes = /<!--[\s\S]*?-->|<(\/?)([a-z][a-z0-9]*)([^<>]*)>|<[^<>]*>|[^<]+|</gi;
  for (let m = partes.exec(fuente); m; m = partes.exec(fuente)) {
    const nombre = m[2]?.toLowerCase();
    if (!nombre) {
      if (m[0] !== "<" && m[0].startsWith("<")) continue; // comentario o etiqueta rara
      if (!m[0].trim() && (abiertas.length === 0 || (enLista() && abiertas.length === 1))) continue;
      asegurarBloque();
      out += m[0]
        .replace(/&nbsp;| /g, " ")
        .replace(/&(?!(?:#\d{1,7}|#x[\da-f]{1,6}|[a-z][a-z0-9]{1,30});)/gi, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
      continue;
    }
    const cierra = m[1] === "/";
    const atributos = m[3];

    if (OMITIR.has(nombre)) {
      if (cierra) continue;
      const fin = fuente.toLowerCase().indexOf(`</${nombre}`, partes.lastIndex);
      if (fin === -1) break;
      partes.lastIndex = fin;
    } else if (nombre === "br") {
      asegurarBloque();
      out += "<br>";
    } else if (nombre === "ul" || nombre === "ol") {
      if (!cierra) {
        if (enLista()) anidadas++;
        else {
          cerrarHasta(0);
          abrir(nombre);
        }
      } else if (anidadas > 0) anidadas--;
      else if (enLista()) cerrarHasta(0);
    } else if (nombre === "li") {
      if (!cierra && !enLista()) {
        cerrarHasta(0);
        abrir("ul");
      }
      if (enLista()) cerrarHasta(1);
      if (!cierra) abrir("li");
    } else if (Object.hasOwn(BLOQUES, nombre)) {
      if (enLista()) {
        // Un párrafo dentro de un punto de la lista es solo un salto de línea.
        if (!cierra && abiertas.length > 1 && !out.endsWith("<li>")) out += "<br>";
      } else {
        cerrarHasta(0);
        if (!cierra) abrir(BLOQUES[nombre]);
      }
    } else if (!cierra) {
      const url = nombre === "a" ? enlace(atributos) : null;
      const nuevas = [...(url ? ["a"] : []), ...formato(nombre, atributos)].filter((t) => !abiertas.includes(t));
      if (nuevas.length > 0) asegurarBloque();
      for (const t of nuevas) {
        abrir(t, t === "a" ? ` href="${url}" target="_blank" rel="noopener noreferrer"` : "");
      }
      elementos.push({ nombre, primera: nuevas[0] });
    } else {
      const i = elementos.findLastIndex((e) => e.nombre === nombre);
      if (i === -1) continue;
      const { primera } = elementos[i];
      elementos.splice(i);
      const pos = primera ? abiertas.lastIndexOf(primera) : -1;
      if (pos > 0) cerrarHasta(pos);
    }
  }
  cerrarHasta(0);
  return out.replace(/<[^>]*>|\s/g, "") ? out : "";
}
