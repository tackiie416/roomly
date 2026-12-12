"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { hintClass } from "./form-controls";

const noSubscription = () => () => {};

/**
 * `false` en el HTML del servidor y durante la hidratación; `true` después,
 * en el navegador con JavaScript. Sin `setState` en un efecto.
 */
function useEnhanced(): boolean {
  return useSyncExternalStore(
    noSubscription,
    () => true,
    () => false
  );
}

type Neighborhood = { id: string; name: string };

/** Minúsculas y sin tildes: «gràcia» encuentra «Gràcia» y «gracia». */
export function normalizeForSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

/**
 * Casillas de barrios con buscador (UX-4, sesión 100).
 *
 * Mejora progresiva (D7): sin JavaScript se ven todas las casillas, como
 * antes, y el buscador no aparece. Con JavaScript, el buscador oculta las que
 * no coinciden; una casilla oculta y marcada se sigue enviando (solo `hidden`,
 * nunca `disabled`). El buscador no tiene `name`: no viaja en el formulario,
 * así que el esquema estricto de preferencias no lo ve.
 */
export function NeighborhoodPicker({
  neighborhoods,
  defaultSelected,
}: {
  neighborhoods: Neighborhood[];
  defaultSelected: string[];
}) {
  const searchId = useId();
  const enhanced = useEnhanced();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(() => new Set(defaultSelected));

  const needle = normalizeForSearch(query);
  const visible = (name: string) =>
    needle === "" || normalizeForSearch(name).includes(needle);
  const visibleCount = neighborhoods.filter((n) => visible(n.name)).length;

  const toggle = (id: string, checked: boolean) =>
    setSelected((previous) => {
      const next = new Set(previous);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });

  return (
    <div className="mt-2 flex flex-col gap-2">
      {enhanced ? (
        <div className="flex flex-col gap-1">
          <label htmlFor={searchId} className="sr-only">
            Buscar barrio
          </label>
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            // Sesión 101: Enter en un campo de un formulario lo envía; aquí
            // terminaba el onboarding a mitad de búsqueda. El buscador solo
            // filtra, así que Enter no hace nada.
            onKeyDown={(event) => {
              if (event.key === "Enter") event.preventDefault();
            }}
            placeholder="Buscar barrio…"
            autoComplete="off"
            className="w-full rounded-[var(--radius)] border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          />
          <p className={hintClass} aria-live="polite">
            {selected.size === 0
              ? "Ningún barrio elegido."
              : `${selected.size} ${selected.size === 1 ? "barrio elegido" : "barrios elegidos"}.`}
            {needle !== "" && visibleCount === 0 ? " Ningún barrio coincide." : ""}
          </p>
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        {neighborhoods.map((neighborhood) => (
          <label
            key={neighborhood.id}
            className="flex items-center gap-2 text-sm"
            hidden={enhanced && !visible(neighborhood.name)}
          >
            <input
              type="checkbox"
              name="preferred_neighborhood_ids"
              value={neighborhood.id}
              defaultChecked={defaultSelected.includes(neighborhood.id)}
              onChange={(event) => toggle(neighborhood.id, event.target.checked)}
            />
            {neighborhood.name}
          </label>
        ))}
      </div>
    </div>
  );
}
