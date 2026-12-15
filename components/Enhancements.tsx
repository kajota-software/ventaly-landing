"use client";

import { useEffect } from "react";
import { captureUtm, track } from "@/lib/track";

/**
 * Comportamientos de la página que no necesitan React para pintarse:
 * animaciones de entrada, borde del header, botón flotante, ViewContent y UTM.
 * Trabaja directo sobre el DOM para mantener el JavaScript al mínimo.
 */
export function Enhancements() {
  useEffect(() => {
    captureUtm();
    const cleanups: Array<() => void> = [];

    // 1) Animaciones de entrada
    const revealEls = document.querySelectorAll<HTMLElement>("[data-reveal]");
    const revealIO = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            revealIO.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.1 },
    );
    revealEls.forEach((el) => revealIO.observe(el));
    cleanups.push(() => revealIO.disconnect());

    // 1b) Animaciones que solo corren en pantalla y se reinician al salir
    const playIO = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.classList.toggle("is-playing", entry.isIntersecting);
        }
      },
      { threshold: 0.35 },
    );
    document
      .querySelectorAll<HTMLElement>("[data-play-in-view]")
      .forEach((el) => playIO.observe(el));
    cleanups.push(() => playIO.disconnect());

    // 2) Borde del header al hacer scroll
    const header = document.querySelector<HTMLElement>("[data-header]");
    if (header) {
      const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      cleanups.push(() => window.removeEventListener("scroll", onScroll));
    }

    // 3) Botón flotante: se oculta cuando el formulario está en pantalla
    const fab = document.querySelector<HTMLElement>("[data-fab]");
    const form = document.querySelector<HTMLElement>("[data-lead-form]");
    if (fab && form) {
      const fabIO = new IntersectionObserver(
        ([entry]) => {
          const hide = entry.isIntersecting;
          fab.classList.toggle("is-hidden", hide);
          fab.setAttribute("aria-hidden", String(hide));
          fab.tabIndex = hide ? -1 : 0;
        },
        { threshold: 0.05 },
      );
      fabIO.observe(form);
      cleanups.push(() => fabIO.disconnect());
    }

    // 4) ViewContent al llegar a la sección 3
    const system = document.getElementById("sistema");
    if (system) {
      const vcIO = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            track("ViewContent", { content_name: "sistema" });
            vcIO.disconnect();
          }
        },
        { threshold: 0.3 },
      );
      vcIO.observe(system);
      cleanups.push(() => vcIO.disconnect());
    }

    return () => cleanups.forEach((fn) => fn());
  }, []);

  return null;
}
