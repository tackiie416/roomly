"use client";

import { useEffect } from "react";
import { playSfx } from "@/lib/fx/sound";

/**
 * Interacciones globales (sesión 107), montadas una vez en el layout raíz.
 * Todo es mejora progresiva: sin JavaScript la página se ve completa y
 * quieta.
 *
 * - `[data-reveal]`: entra con una animación al aparecer en pantalla. Solo se
 *   oculta antes si hay JavaScript (`html.js`), así que nunca queda oculto.
 * - `[data-tilt]`: se inclina hacia el cursor y un brillo lo sigue (variables
 *   CSS `--rx`, `--ry`, `--mx`, `--my`).
 * - `[data-parallax]`: se desplaza un poco con el ratón (`--px`, `--py`),
 *   con la profundidad del atributo.
 * - `[data-sfx="click"]`: un clic suave al pulsar.
 * Con «reducir movimiento», el contenido está visible desde el principio (no
 * se oculta para revelarlo) y no hay inclinaciones ni paralaje.
 */
export function Interactions() {
  useEffect(() => {
    const root = document.documentElement;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    // Con «reducir movimiento» no se oculta nada para revelarlo después.
    if (!reduced) root.classList.add("js");

    const observer =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (entry.isIntersecting) {
                  entry.target.classList.add("is-visible");
                  observer?.unobserve(entry.target);
                }
              }
            },
            { rootMargin: "0px 0px -8% 0px" }
          )
        : null;
    const watch = () =>
      document.querySelectorAll("[data-reveal]:not(.is-visible)").forEach((el) => {
        if (observer) observer.observe(el);
        else el.classList.add("is-visible");
      });
    watch();
    const mutations = new MutationObserver(watch);
    mutations.observe(document.body, { childList: true, subtree: true });

    function onMove(event: PointerEvent) {
      if (reduced || event.pointerType === "touch") return;
      const target = event.target as Element | null;
      const card = target?.closest?.<HTMLElement>("[data-tilt]");
      if (card) {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        card.style.setProperty("--rx", `${(0.5 - y) * 10}deg`);
        card.style.setProperty("--ry", `${(x - 0.5) * 12}deg`);
        card.style.setProperty("--mx", `${x * 100}%`);
        card.style.setProperty("--my", `${y * 100}%`);
      }
      const cx = event.clientX / window.innerWidth - 0.5;
      const cy = event.clientY / window.innerHeight - 0.5;
      document.querySelectorAll<HTMLElement>("[data-parallax]").forEach((el) => {
        const depth = Number(el.dataset.parallax) || 10;
        el.style.setProperty("--px", `${cx * depth}px`);
        el.style.setProperty("--py", `${cy * depth}px`);
      });
    }
    function onLeave(event: PointerEvent) {
      const card = (event.target as Element | null)?.closest?.<HTMLElement>(
        "[data-tilt]"
      );
      if (card && !card.contains(event.relatedTarget as Node | null)) {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      }
    }
    function onClick(event: MouseEvent) {
      const el = (event.target as Element | null)?.closest?.("[data-sfx]");
      if (el?.getAttribute("data-sfx") === "click") playSfx("click");
    }

    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerout", onLeave, { passive: true });
    document.addEventListener("click", onClick);
    return () => {
      observer?.disconnect();
      mutations.disconnect();
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerout", onLeave);
      document.removeEventListener("click", onClick);
    };
  }, []);

  return null;
}
