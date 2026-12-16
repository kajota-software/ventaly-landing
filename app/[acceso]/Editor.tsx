"use client";

import { useRef, useState } from "react";
import { limpiarHtml } from "@/content/texto-rico";

const AMARILLO = "#fff3a3";
/** Resaltar en el editor es un fondo amarillo; al guardar vuelve a ser <mark>. */
const paraEditar = (html: string) =>
  html
    .replace(/<mark>/g, `<span style="background-color:${AMARILLO}">`)
    .replace(/<\/mark>/g, "</span>");

const BOTONES: { label: string; muestra: React.ReactNode; comando: string; valor?: string }[] = [
  { label: "Título", muestra: "Título", comando: "formatBlock", valor: "h2" },
  { label: "Subtítulo", muestra: "Subtítulo", comando: "formatBlock", valor: "h3" },
  { label: "Texto normal", muestra: "Texto", comando: "formatBlock", valor: "p" },
  { label: "Negrita", muestra: <strong>B</strong>, comando: "bold" },
  { label: "Cursiva", muestra: <em>I</em>, comando: "italic" },
  { label: "Subrayado", muestra: <u>U</u>, comando: "underline" },
  { label: "Resaltar", muestra: <mark>Resaltar</mark>, comando: "resaltar" },
  { label: "Lista con puntos", muestra: "• Lista", comando: "insertUnorderedList" },
  { label: "Lista numerada", muestra: "1. Lista", comando: "insertOrderedList" },
  { label: "Enlace", muestra: "Enlace", comando: "enlace" },
];

/** Editor de texto con formato. Lo que se guarda lo limpia siempre el servidor. */
export function Editor({ name, label, inicial = "" }: { name: string; label: string; inicial?: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  // Solo el valor inicial: si React reescribiera el contenido, se perdería el cursor.
  const [contenido] = useState(() => ({ __html: paraEditar(inicial) }));

  const guardar = () => {
    if (campo.current && caja.current) campo.current.value = caja.current.innerHTML;
  };
  const ejecutar = (comando: string, valor?: string) => document.execCommand(comando, false, valor);

  function aplicar(comando: string, valor?: string) {
    caja.current?.focus();
    ejecutar("defaultParagraphSeparator", "p");
    if (comando === "resaltar") {
      const activo = document.queryCommandValue("backColor").replace(/\s/g, "") === "rgb(255,243,163)";
      ejecutar("styleWithCSS", "true");
      ejecutar("hiliteColor", activo ? "transparent" : AMARILLO);
      ejecutar("styleWithCSS", "false");
    } else if (comando === "enlace") {
      if (window.getSelection()?.isCollapsed) {
        window.alert("Primero seleccioná el texto que va a llevar el enlace.");
        return;
      }
      const url = window.prompt("Pegá el enlace. Vacío, lo quita.")?.trim();
      if (url === undefined) return;
      if (!url) ejecutar("unlink");
      else ejecutar("createLink", /^(https?:|mailto:|tel:)/i.test(url) ? url : `https://${url}`);
    } else ejecutar(comando, valor);
    guardar();
  }

  return (
    <div className="field field--ancho">
      <span className="field__label" id={`${name}-label`}>
        {label}
      </span>
      <div className="editor">
        <div className="editor__barra" role="toolbar" aria-label={`Formato de ${label}`}>
          {BOTONES.map((b) => (
            <button
              key={b.label}
              type="button"
              aria-label={b.label}
              title={b.label}
              // Sin esto, tocar el botón quita la selección del texto.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => aplicar(b.comando, b.valor)}
            >
              {b.muestra}
            </button>
          ))}
        </div>
        <div
          ref={caja}
          className="editor__caja rico"
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-labelledby={`${name}-label`}
          dangerouslySetInnerHTML={contenido}
          onFocus={() => ejecutar("defaultParagraphSeparator", "p")}
          onInput={guardar}
          onPaste={(e) => {
            e.preventDefault();
            const html = limpiarHtml(e.clipboardData.getData("text/html"));
            if (html) ejecutar("insertHTML", paraEditar(html));
            else ejecutar("insertText", e.clipboardData.getData("text/plain"));
            guardar();
          }}
          onDrop={(e) => e.preventDefault()}
        />
      </div>
      <input ref={campo} type="hidden" name={name} defaultValue={inicial} />
    </div>
  );
}
