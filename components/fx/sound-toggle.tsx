"use client";

import { useSyncExternalStore } from "react";
import { isSoundOn, playSfx, setSoundOn, subscribeSound } from "@/lib/fx/sound";

/**
 * Activa o silencia los sonidos (sesión 107). Sin JavaScript no hay sonidos,
 * así que el botón no se muestra hasta que la página está hidratada.
 */
export function SoundToggle({ className = "" }: { className?: string }) {
  const on = useSyncExternalStore(subscribeSound, isSoundOn, () => true);
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  if (!hydrated) return null;
  return (
    <button
      type="button"
      onClick={() => {
        setSoundOn(!on);
        if (!on) playSfx("pop");
      }}
      aria-pressed={on}
      className={`flex h-9 w-9 items-center justify-center rounded-full text-lg transition-transform hover:scale-110 hover:bg-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${className}`}
    >
      <span aria-hidden="true">{on ? "🔊" : "🔇"}</span>
      <span className="sr-only">Sonidos</span>
    </button>
  );
}
