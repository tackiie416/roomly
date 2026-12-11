import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { ROOM_SEARCH_PARAMS as P, roomSearchPath } from "@/lib/validation/room-search";

/**
 * Portada pública (sesión 101, UX-6): buscador protagonista, como en los
 * buscadores de alojamiento, y lo propio de Roomly (test de convivencia,
 * compatibilidad explicada, contacto solo con interés mutuo).
 *
 * Sin JavaScript (D7): el buscador es un formulario GET hacia la búsqueda
 * pública, que valida los filtros en el servidor (lib/validation/room-search.ts).
 * Hoy solo Barcelona está activa, así que la ciudad va en la ruta y no es un
 * campo. Los textos describen solo lo que el producto hace: nada de cifras ni
 * promesas que no existan.
 */
const SEARCH_PATH = roomSearchPath("barcelona");
const PRICE_SHORTCUTS = [400, 500, 700];

const fieldLabel =
  "mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]";
const field =
  "w-full rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] px-3 py-3 text-base outline-none transition-shadow focus-visible:border-[var(--accent)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]";

function Icon({ path, className = "h-6 w-6" }: { path: string; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}

const FEATURES = [
  {
    title: "Test de convivencia",
    text: "Preguntas sobre orden, ruido, horarios y visitas. Sabrás con quién encajas antes de compartir piso.",
    icon: "M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11",
  },
  {
    title: "Compatibilidad explicada",
    text: "Cada persona llega con su porcentaje y el porqué. Calculado con reglas claras, sin cajas negras.",
    icon: "M12 20V10M18 20V4M6 20v-4",
  },
  {
    title: "Solo si los dos queréis",
    text: "El chat se abre cuando hay interés mutuo. Nadie puede escribirte sin que tú también quieras.",
    icon: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
  },
];

const STEPS = [
  {
    title: "Crea tu perfil",
    text: "Entra con tu correo, sin contraseña, y cuéntanos qué buscas.",
  },
  { title: "Haz el test", text: "Unos minutos sobre tus hábitos de convivencia." },
  {
    title: "Conecta y encuentra piso",
    text: "Descubre personas compatibles y habitaciones en Barcelona.",
  },
];

export default function HomePage() {
  return (
    <main>
      <section className="bg-gradient-to-br from-[var(--brand-dark)] to-[var(--accent)] text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-20">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
              Encuentra habitación y compañeros con los que encajas
            </h1>
            <p className="mt-4 text-lg text-white/90">
              Encuentra piso. Encuentra compañeros. Encaja de verdad.
            </p>
          </div>

          <form
            method="get"
            action={SEARCH_PATH}
            aria-label="Buscar habitaciones"
            className="grid grid-cols-1 gap-3 rounded-[var(--radius-lg)] bg-[var(--card)] p-4 text-[var(--foreground)] shadow-[var(--shadow-raised)] sm:grid-cols-2 sm:p-5 lg:grid-cols-[1.1fr_1fr_1fr_auto] lg:items-end"
          >
            <div>
              <span className={fieldLabel}>Ciudad</span>
              <div className="flex items-center gap-2 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-base font-medium">
                <Icon
                  path="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"
                  className="h-5 w-5 text-[var(--accent)]"
                />
                Barcelona
              </div>
            </div>
            <div>
              <label htmlFor="home-precio" className={fieldLabel}>
                Precio máximo (€/mes)
              </label>
              <input
                id="home-precio"
                name={P.maxPrice}
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                placeholder="Ej.: 500"
                className={field}
              />
            </div>
            <div>
              <label htmlFor="home-entrada" className={fieldLabel}>
                Fecha de entrada
              </label>
              <input id="home-entrada" name={P.moveIn} type="date" className={field} />
            </div>
            <button
              type="submit"
              className={buttonClasses("cta", "h-[50px] px-6 text-base")}
            >
              <Icon
                path="M21 21l-4.3-4.3M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15z"
                className="h-5 w-5"
              />
              Buscar habitaciones
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-white/90">Búsquedas rápidas:</span>
            {PRICE_SHORTCUTS.map((price) => (
              <Link
                key={price}
                href={`${SEARCH_PATH}?${P.maxPrice}=${price}`}
                prefetch={false}
                className="rounded-full border border-white/40 bg-white/10 px-3 py-1.5 font-medium text-white transition-colors hover:bg-white hover:text-[var(--brand-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Hasta {price} €
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="why-title"
        className="mx-auto max-w-6xl px-4 py-14 sm:px-6"
      >
        <h2 id="why-title" className="text-2xl font-bold tracking-tight sm:text-3xl">
          Más que una habitación: con quién vas a vivir
        </h2>
        <ul className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <li
              key={feature.title}
              className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-raised)]"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--surface)] text-[var(--accent)]">
                <Icon path={feature.icon} />
              </span>
              <h3 className="mt-4 text-lg font-semibold">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                {feature.text}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="how-title"
        className="border-y border-[var(--border)] bg-[var(--card)]"
      >
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 id="how-title" className="text-2xl font-bold tracking-tight sm:text-3xl">
            Cómo funciona
          </h2>
          <ol className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-lg font-bold text-[var(--accent-foreground)]"
                >
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                    {step.text}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-col items-start gap-5 rounded-[var(--radius-lg)] bg-gradient-to-r from-[var(--brand-dark)] to-[var(--accent)] p-8 text-white shadow-[var(--shadow-raised)] sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">¿Empezamos?</h2>
            <p className="mt-2 text-white/90">
              Crea tu perfil en un par de minutos y haz el test.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/login"
              prefetch={false}
              className={buttonClasses("cta", "px-6 py-3 text-base")}
            >
              Crear mi perfil
            </Link>
            <Link
              href={SEARCH_PATH}
              prefetch={false}
              className="inline-flex items-center rounded-[var(--radius)] border border-white/60 px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-white hover:text-[var(--brand-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Ver habitaciones en Barcelona
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
