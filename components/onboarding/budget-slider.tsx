"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * Deslizadores del presupuesto (sesión 116), como mejora progresiva de los
 * campos numéricos `budget_min` y `budget_max`, que siguen siendo los que se
 * envían. Los deslizadores no tienen `name`: solo escriben en esos campos (y
 * lanzan su evento `input`, así la validación en tiempo real los revisa).
 * Sin JavaScript no se muestran. Debajo, qué significa el rango elegido.
 */

const MAX = 1500;
const STEP = 25;

function read(id: string): string {
  const el = document.getElementById(id);
  return el instanceof HTMLInputElement ? el.value : "";
}

function write(id: string, value: string) {
  const el = document.getElementById(id);
  if (!(el instanceof HTMLInputElement)) return;
  el.value = value;
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

export function budgetSummary(min: string, max: string): string {
  const lo = min === "" ? null : Number(min);
  const hi = max === "" ? null : Number(max);
  if (lo === null && hi === null)
    return "Sin presupuesto, te mostramos personas con cualquier presupuesto.";
  if (lo !== null && hi !== null && hi < lo)
    return "El máximo es menor que el mínimo: revísalo.";
  if (lo !== null && hi !== null)
    return `Buscas entre ${lo} y ${hi} € al mes: te encajan personas con un presupuesto parecido.`;
  if (hi !== null)
    return `Hasta ${hi} € al mes: te encajan personas que buscan algo parecido.`;
  return `Desde ${lo} € al mes: te encajan personas que buscan algo parecido.`;
}

export function BudgetSlider() {
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");

  useEffect(() => {
    if (!hydrated) return;
    const sync = () => {
      setMin(read("budget_min"));
      setMax(read("budget_max"));
    };
    sync();
    const form = document.getElementById("budget_min")?.closest("form");
    form?.addEventListener("input", sync);
    return () => form?.removeEventListener("input", sync);
  }, [hydrated]);

  if (!hydrated) return null;
  const clamp = (v: string, fallback: number) =>
    v === "" ? fallback : Math.min(MAX, Math.max(0, Number(v)));

  return (
    <div className="mt-4 flex flex-col gap-3" data-testid="budget-slider">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs font-semibold text-[var(--muted)]">
          Desliza el mínimo
          <input
            type="range"
            min={0}
            max={MAX}
            step={STEP}
            value={clamp(min, 0)}
            onChange={(event) => write("budget_min", event.target.value)}
            className="range"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-[var(--muted)]">
          Desliza el máximo
          <input
            type="range"
            min={0}
            max={MAX}
            step={STEP}
            value={clamp(max, MAX)}
            onChange={(event) => write("budget_max", event.target.value)}
            className="range"
          />
        </label>
      </div>
      <p
        aria-live="polite"
        className="flex items-start gap-2 rounded-2xl bg-[var(--surface)] px-3.5 py-2.5 text-sm font-medium"
      >
        {budgetSummary(min, max)}
      </p>
    </div>
  );
}
