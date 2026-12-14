"use client";

import { useEffect, useRef } from "react";
import { playSfx, type Sfx } from "@/lib/fx/sound";

/** Colores de la marca para el confeti (sesión 111: formas, no emojis). */
const COLORS: Record<"match" | "test", string[]> = {
  match: ["var(--accent)", "var(--highlight)", "var(--cta)", "#f5a6d0", "#8fd3ff"],
  test: ["var(--accent)", "var(--highlight)", "#8fd3ff", "var(--cta)", "#ffd166"],
};

/**
 * Celebración (sesión 107): sonido y confeti (formas de colores desde la
 * sesión 111) una sola vez al
 * aparecer (al hacer match o al terminar el test). Es decorativa
 * (`aria-hidden`): el aviso con texto ya lo da la página. Con «reducir
 * movimiento» no hay confeti; sin JavaScript, nada.
 */
export function Celebrate({ kind }: { kind: "match" | "test" }) {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    playSfx((kind === "match" ? "match" : "success") satisfies Sfx);
    const node = layer.current;
    if (!node) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const pieces: HTMLSpanElement[] = [];
    for (let i = 0; i < 36; i++) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      const size = 6 + Math.random() * 8;
      piece.style.background = COLORS[kind][i % COLORS[kind].length];
      piece.style.width = `${size}px`;
      piece.style.height = `${size * (i % 3 === 0 ? 1 : 0.45)}px`;
      piece.style.borderRadius = i % 3 === 0 ? "999px" : "2px";
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.setProperty("--fall-x", `${(Math.random() - 0.5) * 260}px`);
      piece.style.setProperty("--spin", `${(Math.random() - 0.5) * 720}deg`);
      piece.style.animationDelay = `${Math.random() * 0.35}s`;
      node.appendChild(piece);
      pieces.push(piece);
    }
    const timer = window.setTimeout(() => pieces.forEach((p) => p.remove()), 3200);
    return () => {
      window.clearTimeout(timer);
      pieces.forEach((p) => p.remove());
    };
  }, [kind]);

  return (
    <div
      ref={layer}
      aria-hidden="true"
      data-testid="celebrate"
      data-kind={kind}
      className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
    />
  );
}
