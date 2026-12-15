"use client";

import { useEffect, useRef } from "react";

type Message = { from: "in" | "out"; text: string; time: string };

const SUMMARY = [
  "Servicio: limpieza facial",
  "Presupuesto: ₡40.000–60.000",
  "Cuándo: esta semana",
];

const MESSAGES: Message[] = [
  { from: "in", text: "Hola, vi su página y ya llené el formulario 🙌", time: "10:02" },
  { from: "out", text: "¡Hola, Andrea! Te tengo espacio el jueves a las 10 o el viernes a las 3.", time: "10:03" },
  { from: "in", text: "Jueves a las 10, perfecto", time: "10:04" },
  { from: "out", text: "Listo, te confirmo ✅", time: "10:04" },
];

const STEP_MS = 900;
const HOLD_MS = 3200;

/**
 * iPhone minimalista hecho en HTML/CSS con una conversación que se arma sola.
 * Todos los mensajes están en el HTML desde el inicio (sin saltos de layout);
 * el JS solo decide cuáles se ven. Sin JS o con reduced-motion se ven todos.
 */
export function ChatMockup() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const msgs = Array.from(root.querySelectorAll<HTMLElement>(".msg"));
    const notif = root.querySelector<HTMLElement>(".notif");
    let timers: number[] = [];
    let running = false;

    const clear = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));

    const cycle = () => {
      msgs.forEach((m) => m.classList.remove("is-shown"));
      notif?.classList.remove("is-shown");
      at(250, () => notif?.classList.add("is-shown"));
      msgs.forEach((m, i) => at(STEP_MS * (i + 1), () => m.classList.add("is-shown")));
      const end = STEP_MS * msgs.length;
      at(end - STEP_MS, () => notif?.classList.remove("is-shown"));
      at(end + HOLD_MS, cycle);
    };

    root.classList.add("chat--live");

    // Solo anima cuando el celular está en pantalla.
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) {
        running = true;
        cycle();
      } else if (!entry.isIntersecting && running) {
        running = false;
        clear();
      }
    });
    io.observe(root);

    return () => {
      io.disconnect();
      clear();
    };
  }, []);

  return (
    <div className="phone-wrap" ref={rootRef}>
      <p className="sr-only">
        Ejemplo: llega a tu WhatsApp una clienta que ya vio tu página y llenó el
        formulario (limpieza facial, presupuesto de ₡40.000 a ₡60.000, esta semana) y
        agenda el jueves a las 10.
      </p>
      <div className="notif" aria-hidden="true">
        <span className="notif__dot" />Nuevo cliente potencial · calificado
      </div>
      <div className="phone" aria-hidden="true">
        <div className="phone__screen">
          <div className="phone__island" />
          <div className="phone__status">
            <span>9:41</span>
            <span className="phone__status-icons">
              <i style={{ width: 16, height: 9 }} />
              <i style={{ width: 22, height: 11, borderRadius: 3 }} />
            </span>
          </div>
          <div className="chat__header">
            <span className="chat__avatar">A</span>
            <span>
              <span className="chat__name" style={{ display: "block" }}>Andrea</span>
              <span className="chat__state">Llegó desde tu página</span>
            </span>
          </div>
          <div className="chat__body">
            <span className="chat__day">Hoy</span>
            <div className="msg msg--card">
              <span className="msg__card-title">Formulario · calificado</span>
              {SUMMARY.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </div>
            {MESSAGES.map((m, i) => (
              <div key={i} className={`msg msg--${m.from}`}>
                {m.text}
                <span className="msg__time">{m.time}</span>
              </div>
            ))}
          </div>
          <div className="chat__input">Mensaje</div>
        </div>
      </div>
    </div>
  );
}
