import { exigirRuta, requirePermiso } from "@/lib/auth";
import { archivoDe, buscarCotizacion, pdfDe } from "@/lib/cotizaciones/servidor";

export const runtime = "nodejs";

const PRIVADO = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" };

const escapar = (t: string) =>
  t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const aviso = (titulo: string, puntos: string[], status: number) =>
  new Response(
    `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapar(titulo)}</title><body style="max-width:520px;margin:48px auto;padding:0 24px;font:16px/1.5 system-ui,sans-serif"><h1 style="font-size:22px">${escapar(titulo)}</h1><ul>${puntos.map((p) => `<li>${escapar(p)}</li>`).join("")}</ul></body></html>`,
    { status, headers: { ...PRIVADO, "Content-Type": "text/html; charset=utf-8" } },
  );

export async function GET(
  request: Request,
  { params }: { params: Promise<{ acceso: string; id: string }> },
) {
  await exigirRuta(params);
  await requirePermiso("cotizaciones:ver");
  const c = await buscarCotizacion((await params).id);
  if (!c) return aviso("Esta cotización no existe", [], 404);
  const bloqueos = c.resultado.alertas.filter((a) => a.nivel === "bloquea").map((a) => a.texto);
  if (bloqueos.length > 0) return aviso("Antes de ver el PDF, resolvé esto", bloqueos, 409);

  const pdf = await pdfDe(c);
  const modo = new URL(request.url).searchParams.get("descargar") === "1" ? "attachment" : "inline";
  return new Response(new Uint8Array(pdf), {
    headers: {
      ...PRIVADO,
      "Content-Type": "application/pdf",
      "Content-Disposition": `${modo}; filename="${archivoDe(c)}"`,
    },
  });
}
