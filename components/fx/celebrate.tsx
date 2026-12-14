"use client";

import { useEffect, useRef } from "react";
import { playSfx, type Sfx } from "@/lib/fx/sound";

const EMOJIS: Record<"match" | "test", string[]> = {
  match: ["💜", "🎉", "✨", "🏠", "💬", "🥳"],
  test: ["🎉", "🧠", "✨", "🏁", "🔥", "💜"],
};

/**
 * Celebración (sesión 107): sonido y confeti de emojis una sola vez al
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
      piece.textContent = EMOJIS[kind][i % EMOJIS[kind].length];
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.setProperty("--fall-x", `${(Math.random() - 0.5) * 260}px`);
      piece.style.setProperty("--spin", `${(Math.random() - 0.5) * 720}deg`);
      piece.style.animationDelay = `${Math.random() * 0.35}s`;
      piece.style.fontSize = `${18 + Math.random() * 18}px`;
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
