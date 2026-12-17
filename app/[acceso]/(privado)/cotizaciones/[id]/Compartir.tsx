"use client";

import { useState } from "react";

/**
 * En el celular abre el menú de compartir con el PDF adjunto. Si no se puede, baja el PDF y abre
 * el chat con el mensaje: un enlace de WhatsApp no puede llevar archivos.
 */
export function Compartir({
  pdf,
  archivo,
  mensaje,
  whatsapp,
  primario,
}: {
  pdf: string;
  archivo: string;
  mensaje: string;
  /** Solo dígitos. Vacío: WhatsApp deja elegir el chat. */
  whatsapp: string;
  primario: boolean;
}) {
  const [aviso, setAviso] = useState("");
  const [listo, setListo] = useState<File | null>(null);
  const [cargando, setCargando] = useState(false);

  function porEnlace() {
    const a = document.createElement("a");
    a.href = `${pdf}?descargar=1`;
    a.download = archivo;
    a.click();
    window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(mensaje)}`, "_blank", "noopener");
    setAviso("Se bajó el PDF y se abrió WhatsApp. Falta adjuntar el PDF en el chat.");
  }

  async function compartir() {
    setAviso("");
    const celular = window.matchMedia("(pointer: coarse)").matches;
    const prueba = new File([""], archivo, { type: "application/pdf" });
    if (!celular || !navigator.canShare?.({ files: [prueba] })) return porEnlace();

    let file = listo;
    if (!file) {
      setCargando(true);
      try {
        const res = await fetch(pdf);
        if (!res.ok || !res.headers.get("content-type")?.includes("pdf")) throw new Error();
        file = new File([await res.blob()], archivo, { type: "application/pdf" });
        setListo(file);
      } catch {
        setAviso("No se pudo preparar el PDF. Probá de nuevo.");
        return;
      } finally {
        setCargando(false);
      }
    }
    try {
      await navigator.share({ files: [file], text: mensaje });
    } catch (e) {
      // Si el PDF tardó, el celular exige otro toque. Cerrar el menú no es un error.
      if ((e as Error).name === "NotAllowedError") setAviso("El PDF ya está listo. Tocá otra vez para enviarlo.");
      else if ((e as Error).name !== "AbortError") porEnlace();
    }
  }

  return (
    <div className="compartir">
      <button
        type="button"
        className={`btn ${primario ? "btn--primary" : "btn--dark"}`}
        disabled={cargando}
        onClick={compartir}
      >
        {cargando ? "Preparando el PDF…" : "Enviar por WhatsApp"}
      </button>
      <p role="status" className="small">
        {aviso}
      </p>
    </div>
  );
}
