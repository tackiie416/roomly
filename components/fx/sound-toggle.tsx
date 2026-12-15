"use client";

import { useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/icon";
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
      className={`flex h-9 w-9 items-center justify-center rounded-full text-[var(--muted)] transition-all hover:scale-105 hover:text-[var(--foreground)] hover:bg-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${className}`}
    >
      <Icon name={on ? "volume" : "volumeOff"} className="h-[18px] w-[18px]" />
      <span className="sr-only">Sonidos</span>
    </button>
  );
}
