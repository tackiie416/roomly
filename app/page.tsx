import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { Mascot, type MascotVariant } from "@/components/brand/mascot";
import { ROOM_SEARCH_PARAMS as P, roomSearchPath } from "@/lib/validation/room-search";

/**
 * Portada pública. Sesión 103: estilo de app juvenil (titulares enormes con
 * una palabra resaltada, mascota propia, cintas en movimiento, un móvil de
 * ejemplo y pasos numerados), con identidad y textos propios de Roomly.
 *
 * Sin JavaScript (D7): el buscador es un formulario GET hacia la búsqueda
 * pública, que valida los filtros en el servidor (lib/validation/room-search.ts).
 * Hoy solo Barcelona está activa, así que la ciudad va en la ruta y no es un
 * campo. Los textos describen solo lo que el producto hace: nada de cifras ni
 * promesas que no existan. El móvil de la portada es un ejemplo (lo dice).
 * Las animaciones son decorativas y se detienen con «reducir movimiento».
 */
const SEARCH_PATH = roomSearchPath("barcelona");
const PRICE_SHORTCUTS = [400, 500, 700];

const fieldLabel =
  "mb-1 block text-xs font-bold uppercase tracking-wide text-[var(--muted)]";
const field =
  "w-full rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-base outline-none transition-shadow focus-visible:border-[var(--accent)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]";

/** Lo que mide el test (las categorías reales del cuestionario). */
const TOPICS = [
  "🧽 Orden y limpieza",
  "🔊 Ruido",
  "🌙 Horarios",
  "🎉 Fiestas",
  "🛋️ Visitas",
  "🐾 Mascotas",
  "📚 Estudio en casa",
  "🚬 Fumar en casa",
  "💬 Forma de convivir",
];

const STEPS: { title: string; text: string; mascot: MascotVariant }[] = [
  {
    title: "Crea tu perfil.",
    text: "Entras con tu correo, sin contraseña, y nos cuentas qué buscas: zona, presupuesto y fechas.",
    mascot: "wave",
  },
  {
    title: "Haz el test.",
    text: "Unos minutos sobre orden, ruido, horarios, visitas y mascotas. Sin respuestas buenas ni malas.",
    mascot: "study",
  },
  {
    title: "Descubre con quién encajas.",
    text: "Cada persona llega con su porcentaje y el porqué, calculado con reglas claras.",
    mascot: "plain",
  },
  {
    title: "Match y a hablar.",
    text: "Si los dos dais «Me interesa», se abre el chat. Nadie te escribe sin que tú también quieras.",
    mascot: "chat",
  },
  {
    title: "Encuentra tu habitación.",
    text: "Busca habitaciones en Barcelona por precio y fecha, y quedad para verla.",
    mascot: "key",
  },
];

function Topics({ hidden = false }: { hidden?: boolean }) {
  return (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 gap-3 pr-3">
      {TOPICS.map((topic) => (
        <li
          key={topic}
          className="rounded-full border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-sm font-semibold whitespace-nowrap shadow-[var(--shadow-card)]"
        >
          {topic}
        </li>
      ))}
    </ul>
  );
}

/** Móvil de ejemplo: una tarjeta de compatibilidad como la de /explorar. */
function PhoneExample() {
  return (
    <figure className="relative mx-auto w-[260px] sm:w-[280px]">
      <div className="absolute -top-16 left-1/2 z-10 -translate-x-1/2">
        <Mascot variant="heart" className="float h-28 w-28" />
      </div>
      <div className="rounded-[44px] border-[10px] border-[var(--brand-dark)] bg-[var(--background)] p-4 pt-8 shadow-[var(--shadow-raised)]">
        <div className="mx-auto mb-4 h-5 w-24 rounded-full bg-[var(--brand-dark)]" />
        <div className="rounded-[22px] bg-[var(--card)] p-4 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--highlight)] text-lg font-extrabold"
            >
              L
            </span>
            <div>
              <p className="font-bold">Laura, 21</p>
              <p className="text-xs text-[var(--muted)]">Gràcia · Eixample</p>
            </div>
            <span className="ml-auto rounded-full bg-[var(--accent)] px-3 py-1 text-sm font-extrabold whitespace-nowrap text-white">
              92 %
            </span>
          </div>
          <p className="mt-4 text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
            Por qué encajáis
          </p>
          <ul className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold">
            <li className="rounded-full bg-[var(--surface)] px-2.5 py-1">🧽 Orden</li>
            <li className="rounded-full bg-[var(--surface)] px-2.5 py-1">🌙 Horarios</li>
            <li className="rounded-full bg-[var(--surface)] px-2.5 py-1">🔊 Ruido</li>
          </ul>
          <div className="mt-4 rounded-full bg-[var(--brand-dark)] py-2 text-center text-sm font-bold text-white">
            Me interesa 💜
          </div>
        </div>
        <div className="mt-3 rounded-[22px] bg-[var(--card)] p-3 text-xs shadow-[var(--shadow-card)]">
          <p className="font-bold">¡Es un match! 🎉</p>
          <p className="text-[var(--muted)]">Ya podéis hablar por el chat.</p>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-xs text-[var(--muted)]">
        Ejemplo ilustrativo
      </figcaption>
    </figure>
  );
}

export default function HomePage() {
  return (
    <main className="overflow-x-clip">
      <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-14 px-4 pt-12 pb-16 sm:px-6 sm:pt-16 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-[var(--surface)] px-3 py-1 text-sm font-bold text-[var(--accent)]">
            🏠 Pisos compartidos en Barcelona
          </p>
          <h1 className="display mt-5 text-5xl sm:text-7xl">
            Encuentra habitación y compañeros con los que{" "}
            <span className="marker">encajas</span>
            <span className="text-[var(--accent)]">.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-[var(--muted)]">
            Encuentra piso. Encuentra compañeros. Encaja de verdad.
          </p>

          <form
            method="get"
            action={SEARCH_PATH}
            aria-label="Buscar habitaciones"
            className="mt-8 grid grid-cols-1 gap-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-raised)] sm:grid-cols-2 sm:p-5"
          >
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
              className={buttonClasses(
                "cta",
                "h-[52px] rounded-full px-6 text-base sm:col-span-2"
              )}
            >
              Buscar habitaciones
              <span aria-hidden="true">→</span>
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-[var(--muted)]">En Barcelona, hasta:</span>
            {PRICE_SHORTCUTS.map((price) => (
              <Link
                key={price}
                href={`${SEARCH_PATH}?${P.maxPrice}=${price}`}
                prefetch={false}
                className="rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 font-semibold transition-all hover:-translate-y-0.5 hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                Hasta {price} €
              </Link>
            ))}
          </div>
        </div>

        <div className="pt-16 lg:pt-0">
          <PhoneExample />
        </div>
      </section>

      <section aria-labelledby="topics-title" className="py-6">
        <h2
          id="topics-title"
          className="mb-5 text-center text-sm font-semibold text-[var(--muted)]"
        >
          Un test para cada manía de convivencia
        </h2>
        <div className="marquee">
          <div className="marquee-track py-2">
            <Topics />
            <Topics hidden />
          </div>
        </div>
      </section>

      <section
        aria-labelledby="how-title"
        className="mx-auto max-w-6xl px-4 py-20 sm:px-6"
      >
        <h2 id="how-title" className="display text-center text-4xl sm:text-6xl">
          De la búsqueda, <span className="marker">al piso</span>
          <span className="text-[var(--accent)]">.</span>
        </h2>
        <p className="mt-4 text-center text-[var(--muted)]">
          Cinco pasos. Uno detrás de otro, hasta tu nueva casa.
        </p>

        <ol className="relative mt-14 space-y-12 before:absolute before:top-0 before:bottom-0 before:left-6 before:w-1 before:rounded-full before:bg-gradient-to-b before:from-[var(--accent)] before:to-[var(--border)] sm:before:left-1/2 sm:before:-ml-0.5">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="relative grid grid-cols-[3rem_1fr] items-center gap-5 sm:grid-cols-[1fr_3rem_1fr] sm:gap-8"
            >
              <div
                className={`col-start-2 sm:row-start-1 ${index % 2 === 0 ? "sm:col-start-1 sm:text-right" : "sm:col-start-3"}`}
              >
                <p className="text-xs font-extrabold tracking-widest text-[var(--cta)] uppercase">
                  Paso {index + 1}
                </p>
                <h3 className="display mt-1 text-2xl sm:text-3xl">{step.title}</h3>
                <p className="mt-2 text-[var(--muted)]">{step.text}</p>
              </div>
              <span
                aria-hidden="true"
                className="glow relative col-start-1 row-start-1 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent)] text-lg font-extrabold text-white sm:col-start-2"
              >
                {index + 1}
              </span>
              <div
                className={`hidden sm:row-start-1 sm:flex ${index % 2 === 0 ? "sm:col-start-3" : "sm:col-start-1 sm:justify-end"}`}
              >
                <span className="flex h-36 w-36 items-center justify-center rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] transition-transform hover:-rotate-3">
                  <Mascot variant={step.mascot} className="h-28 w-28" />
                </span>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <p className="text-center text-xs font-extrabold tracking-widest text-[var(--cta)] uppercase">
          Empieza hoy
        </p>
        <h2 className="display mt-2 text-center text-4xl sm:text-6xl">
          ¿Empezamos<span className="text-[var(--accent)]">?</span>
        </h2>
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="relative rounded-[var(--radius-lg)] bg-[var(--brand-dark)] p-8 pt-20 text-white shadow-[var(--shadow-raised)]">
            <Mascot
              variant="wave"
              className="float absolute -top-12 left-1/2 h-28 w-28 -translate-x-1/2"
            />
            <h3 className="display text-center text-3xl">Busco compañeros</h3>
            <p className="mt-2 text-center text-white/80">
              Crea tu perfil en un par de minutos y haz el test.
            </p>
            <div className="mt-6 flex justify-center">
              <Link
                href="/login"
                prefetch={false}
                className="rounded-full bg-[var(--highlight)] px-7 py-3 font-bold text-[var(--brand-dark)] transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-dark)]"
              >
                Crear mi perfil
              </Link>
            </div>
          </div>
          <div className="relative rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-8 pt-20 shadow-[var(--shadow-card)]">
            <Mascot
              variant="key"
              className="float absolute -top-12 left-1/2 h-28 w-28 -translate-x-1/2"
            />
            <h3 className="display text-center text-3xl">Busco habitación</h3>
            <p className="mt-2 text-center text-[var(--muted)]">
              Habitaciones en Barcelona, sin registrarte para mirar.
            </p>
            <div className="mt-6 flex justify-center">
              <Link
                href={SEARCH_PATH}
                prefetch={false}
                className={buttonClasses("primary", "rounded-full px-7 py-3 text-base")}
              >
                Ver habitaciones en Barcelona
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
