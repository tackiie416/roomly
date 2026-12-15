import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { Mascot, type MascotVariant } from "@/components/brand/mascot";
import { Icon, type IconName } from "@/components/ui/icon";
import { ROOM_SEARCH_PARAMS as P, roomSearchPath } from "@/lib/validation/room-search";

/**
 * Portada pública. Sesión 103: estilo de app juvenil (titulares enormes con
 * una palabra resaltada, mascota propia, un móvil de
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

/** Móvil de ejemplo: una tarjeta de compatibilidad como la de /explorar. */
function PhoneExample() {
  return (
    <figure className="relative mx-auto w-[260px] sm:w-[280px]">
      <div className="absolute -top-16 left-1/2 z-10 -translate-x-1/2">
        <Mascot variant="heart" className="float h-28 w-28" />
      </div>
      <div className="rounded-[44px] border-[10px] border-[var(--brand-dark)] bg-[var(--background)] p-4 pt-8 shadow-[var(--shadow-raised)]">
        <div className="mx-auto mb-4 h-5 w-24 rounded-full bg-[var(--brand-dark)]" />
        {/* Sesión 112: el aviso de que es un ejemplo va dentro de la
            pantalla, como una etiqueta, en vez de letra pequeña debajo. */}
        <figcaption className="mb-3 flex justify-center">
          <span className="rounded-full bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
            Ejemplo
          </span>
        </figcaption>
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
            <li className="inline-flex items-center gap-1 rounded-full bg-[var(--surface)] px-2.5 py-1">
              <Icon name="broom" className="h-3.5 w-3.5" />
              Orden
            </li>
            <li className="inline-flex items-center gap-1 rounded-full bg-[var(--surface)] px-2.5 py-1">
              <Icon name="moon" className="h-3.5 w-3.5" />
              Horarios
            </li>
            <li className="inline-flex items-center gap-1 rounded-full bg-[var(--surface)] px-2.5 py-1">
              <Icon name="volume" className="h-3.5 w-3.5" />
              Ruido
            </li>
          </ul>
          <div className="mt-4 rounded-full bg-[var(--brand-dark)] py-2 text-center text-sm font-bold text-white">
            Me interesa
          </div>
        </div>
        <div className="mt-3 rounded-[22px] bg-[var(--card)] p-3 text-xs shadow-[var(--shadow-card)]">
          <p className="flex items-center gap-1.5 font-bold">
            <Icon name="sparkles" className="h-4 w-4 text-[var(--accent)]" />
            ¡Es un match!
          </p>
          <p className="text-[var(--muted)]">Ya podéis hablar por el chat.</p>
        </div>
      </div>
    </figure>
  );
}

/** Mini mascotas que flotan a los lados del hero y se mueven con el ratón (desde `lg`). */
const STICKERS: {
  variant: MascotVariant;
  className: string;
  depth: number;
}[] = [
  { variant: "key", className: "top-16 left-0 h-20 w-20", depth: 24 },
  { variant: "chat", className: "top-28 right-2 h-20 w-20", depth: -18 },
  { variant: "search", className: "bottom-16 left-10 h-16 w-16", depth: 16 },
  { variant: "heart", className: "bottom-10 right-12 h-16 w-16", depth: -26 },
];

function Stickers() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 hidden lg:block"
    >
      {STICKERS.map((sticker, index) => (
        <span
          key={sticker.variant}
          data-parallax={sticker.depth}
          className={`absolute ${sticker.className}`}
        >
          <span
            className="float block drop-shadow-lg"
            style={{ animationDelay: `${index * -1.1}s` }}
          >
            <Mascot variant={sticker.variant} className="h-full w-full" />
          </span>
        </span>
      ))}
    </div>
  );
}

const cardShape =
  "group relative overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] p-6 shadow-[var(--shadow-card)]";
const cardBase = `${cardShape} bg-[var(--card)]`;

/**
 * Lo que trae Roomly (sesión 107): solo funciones que existen, con mini
 * demostraciones animadas (de ejemplo, sin datos reales).
 */
function Features() {
  return (
    <section
      aria-labelledby="features-title"
      className="mx-auto max-w-6xl px-4 pt-20 sm:px-6"
    >
      <p className="text-center text-xs font-extrabold tracking-widest text-[var(--cta)] uppercase">
        Todo en una app
      </p>
      <h2 id="features-title" className="display mt-2 text-center text-4xl sm:text-6xl">
        Hecho para <span className="marker">convivir</span>
        <span className="text-[var(--accent)]">.</span>
      </h2>

      <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-6">
        <article data-reveal data-tilt className={`${cardBase} md:col-span-4`}>
          <Mascot variant="study" className="emoji h-16 w-16 drop-shadow-md" />
          <h3 className="display mt-3 text-3xl">Test de convivencia</h3>
          <p className="mt-2 max-w-md text-[var(--muted)]">
            Una pregunta por pantalla sobre orden, ruido, horarios, visitas y mascotas.
            Con sonido y confeti al terminar.
          </p>
          <div aria-hidden="true" className="mt-6 flex items-center gap-3">
            <div className="h-3 flex-1 overflow-hidden rounded-full bg-[var(--surface)]">
              <div
                className="fill-bar h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[#ff6b4a]"
                style={{ width: "72%" }}
              />
            </div>
            <span className="text-sm font-extrabold">21/29</span>
          </div>
        </article>

        <article
          data-reveal
          data-tilt
          style={{ "--reveal-delay": "0.08s" } as React.CSSProperties}
          className={`${cardShape} bg-[var(--brand-dark)] text-white md:col-span-2`}
        >
          <Mascot variant="heart" className="emoji h-16 w-16 drop-shadow-md" />
          <h3 className="display mt-3 text-2xl">Compatibilidad explicada</h3>
          <p className="mt-2 text-white/85">En qué coincidís y en qué podéis diferir.</p>
          <p aria-hidden="true" className="display mt-4 text-6xl text-[var(--highlight)]">
            92%
          </p>
        </article>

        <article data-reveal data-tilt className={`${cardBase} md:col-span-2`}>
          <Mascot variant="chat" className="emoji h-16 w-16 drop-shadow-md" />
          <h3 className="display mt-3 text-2xl">Match y chat</h3>
          <p className="mt-2 text-[var(--muted)]">Solo si los dos dais «Me interesa».</p>
          <div aria-hidden="true" className="mt-4 flex flex-col gap-2 text-sm">
            <span className="self-start rounded-2xl rounded-bl-sm bg-[var(--surface)] px-3 py-2">
              ¿Quedamos para ver el piso?
            </span>
            <span className="self-end rounded-2xl rounded-br-sm bg-[var(--accent)] px-3 py-2 text-white">
              ¡Claro! ¿El sábado?
            </span>
            <span className="typing flex gap-1 self-start rounded-2xl bg-[var(--surface)] px-3 py-3">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--muted)]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--muted)]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--muted)]" />
            </span>
          </div>
        </article>

        <article
          data-reveal
          data-tilt
          style={{ "--reveal-delay": "0.08s" } as React.CSSProperties}
          className={`${cardBase} md:col-span-2`}
        >
          <Mascot variant="camera" className="emoji h-16 w-16 drop-shadow-md" />
          <h3 className="display mt-3 text-2xl">Tu perfil, tu rollo</h3>
          <p className="mt-2 text-[var(--muted)]">
            Cuéntate en «Sobre ti» y deja tu Instagram si quieres.
          </p>
          <span
            aria-hidden="true"
            className="mt-4 inline-flex rounded-full border-2 border-[var(--border)] px-3 py-1.5 text-sm font-bold transition-colors group-hover:border-[var(--accent)] group-hover:text-[var(--accent)]"
          >
            <Icon name="camera" className="mr-1.5 h-4 w-4" />
            @tu.usuario
          </span>
        </article>

        <article
          data-reveal
          data-tilt
          style={{ "--reveal-delay": "0.16s" } as React.CSSProperties}
          className={`${cardBase} md:col-span-2`}
        >
          <Mascot variant="key" className="emoji h-16 w-16 drop-shadow-md" />
          <h3 className="display mt-3 text-2xl">Habitaciones</h3>
          <p className="mt-2 text-[var(--muted)]">
            Busca por precio, fecha, barrio y lo que necesites. Y publica la tuya.
          </p>
          <div aria-hidden="true" className="mt-4 flex flex-wrap gap-2 text-sm font-bold">
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface)] px-3 py-1">
              <Icon name="euro" className="h-4 w-4" />
              450 €
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface)] px-3 py-1">
              <Icon name="pin" className="h-4 w-4" />
              Gràcia
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface)] px-3 py-1">
              <Icon name="paw" className="h-4 w-4" />
              Sí
            </span>
          </div>
        </article>

        <article data-reveal data-tilt className={`${cardBase} md:col-span-3`}>
          <Mascot variant="shield" className="emoji h-16 w-16 drop-shadow-md" />
          <h3 className="display mt-3 text-2xl">Tranquilidad</h3>
          <p className="mt-2 text-[var(--muted)]">
            Nadie te escribe sin match. Bloquea o reporta cuando quieras, y nunca
            mostramos la dirección exacta de una habitación.
          </p>
        </article>

        <article
          data-reveal
          data-tilt
          style={{ "--reveal-delay": "0.08s" } as React.CSSProperties}
          className={`${cardBase} md:col-span-3`}
        >
          <Mascot variant="box" className="emoji h-16 w-16 drop-shadow-md" />
          <h3 className="display mt-3 text-2xl">Tus datos, tuyos</h3>
          <p className="mt-2 text-[var(--muted)]">
            Descarga todo lo que guardamos de ti o elimina tu cuenta desde Ajustes.
          </p>
        </article>
      </div>
    </section>
  );
}

/** Ventajas de cada bloque: texto principal, no letra pequeña. */
function Benefits({ items }: { items: { icon: IconName; text: string }[] }) {
  return (
    <ul className="mt-8 flex flex-col gap-3">
      {items.map((item, index) => (
        <li
          key={item.text}
          data-reveal
          style={{ "--reveal-delay": `${index * 0.06}s` } as React.CSSProperties}
          className="group flex items-center gap-3 text-base font-medium"
        >
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--card)] text-[var(--accent)] shadow-[var(--shadow-card)] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:rotate-[-6deg]"
          >
            <Icon name={item.icon} className="h-5 w-5" />
          </span>
          {item.text}
        </li>
      ))}
    </ul>
  );
}

const eyebrow =
  "inline-flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-[var(--accent)] uppercase";

/**
 * Sesión 112: el hero solo presenta y reparte; buscar piso y el perfil tienen
 * cada uno su sección, con su propio layout. El hero sube por detrás de la
 * cabecera de cristal (`.hero-bleed`) con un degradado que se desvanece.
 */
export default function HomePage() {
  return (
    <main className="overflow-x-clip">
      <div className="hero-bleed relative isolate overflow-hidden">
        <div aria-hidden="true" className="aurora aurora-soft">
          <span className="top-[2%] left-[-8%] h-[460px] w-[460px] bg-[var(--accent)]" />
          <span
            className="top-[18%] right-[-10%] h-[420px] w-[420px] bg-[#b9a4f5]"
            style={{ animationDelay: "-6s" }}
          />
          <span
            className="bottom-[0%] left-[35%] h-[340px] w-[340px] bg-[#ffcfb8]"
            style={{ animationDelay: "-12s" }}
          />
        </div>
        <section className="relative mx-auto max-w-5xl px-4 pt-16 pb-24 text-center sm:px-6 sm:pt-24 sm:pb-32">
          <Stickers />
          <h1 className="display relative z-30 mx-auto max-w-4xl text-5xl sm:text-7xl">
            Encuentra habitación y compañeros con los que{" "}
            <span className="marker">encajas</span>
            <span className="text-[var(--accent)]">.</span>
          </h1>
          <p className="relative z-30 mx-auto mt-6 max-w-xl text-lg text-[var(--muted)] sm:text-xl">
            Encuentra piso. Encuentra compañeros. Encaja de verdad.
          </p>
          <div className="relative z-30 mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href="#buscar"
              data-sfx="click"
              className={buttonClasses(
                "cta",
                "shine h-[52px] w-full px-7 text-base sm:w-auto"
              )}
            >
              <Icon name="search" className="h-5 w-5" />
              Buscar piso
            </a>
            <a
              href="#perfil"
              data-sfx="click"
              className={buttonClasses(
                "secondary",
                "h-[52px] w-full border-[var(--border)] bg-white/80 px-7 text-base text-[var(--foreground)] backdrop-blur hover:border-[var(--accent)] hover:text-[var(--accent)] sm:w-auto"
              )}
            >
              <Icon name="users" className="h-5 w-5" />
              Encontrar compañeros
            </a>
          </div>
        </section>
      </div>

      <section
        id="buscar"
        aria-labelledby="buscar-title"
        className="mx-auto grid max-w-6xl scroll-mt-24 grid-cols-1 items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:gap-16"
      >
        <div data-reveal>
          <p className={eyebrow}>
            <Icon name="search" className="h-4 w-4" />
            Buscar piso
          </p>
          <h2 id="buscar-title" className="display mt-3 text-4xl sm:text-5xl">
            Tu habitación, <span className="marker">sin vueltas</span>
            <span className="text-[var(--accent)]">.</span>
          </h2>
          <p className="mt-4 max-w-md text-lg text-[var(--muted)]">
            Mira habitaciones en Barcelona sin registrarte y filtra solo lo que te
            importa.
          </p>
          <Benefits
            items={[
              { icon: "euro", text: "Precio, fecha de entrada y barrio" },
              { icon: "pin", text: "Nunca mostramos la dirección exacta" },
              { icon: "camera", text: "Fotos y datos claros de cada habitación" },
            ]}
          />
        </div>

        <div data-reveal style={{ "--reveal-delay": "0.1s" } as React.CSSProperties}>
          <form
            method="get"
            action={SEARCH_PATH}
            aria-label="Buscar habitaciones"
            className="search-card relative rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-raised)] sm:p-8"
          >
            <div className="flex items-center gap-3">
              <span className="rounded-2xl bg-[var(--surface)] p-1">
                <Mascot variant="search" className="emoji float h-12 w-12" />
              </span>
              <p className="text-lg font-semibold tracking-tight">¿Qué estás buscando?</p>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            </div>
            <button
              type="submit"
              data-sfx="click"
              className={buttonClasses(
                "cta",
                "shine mt-5 h-[52px] w-full rounded-full px-6 text-base"
              )}
            >
              Buscar habitaciones
              <Icon name="arrowRight" className="arrow-nudge h-4 w-4" />
            </button>
            <div className="mt-6 border-t border-[var(--border)] pt-5">
              <p className={fieldLabel}>Atajos</p>
              <div className="flex flex-wrap gap-2 text-sm">
                {PRICE_SHORTCUTS.map((price) => (
                  <Link
                    key={price}
                    href={`${SEARCH_PATH}?${P.maxPrice}=${price}`}
                    prefetch={false}
                    data-sfx="click"
                    className="rounded-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-1.5 font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent)] hover:text-[var(--accent)] hover:shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  >
                    Hasta {price} €
                  </Link>
                ))}
              </div>
            </div>
          </form>
        </div>
      </section>

      <section
        id="perfil"
        aria-labelledby="perfil-title"
        className="mx-auto max-w-6xl scroll-mt-24 px-4 sm:px-6"
      >
        <div className="relative overflow-hidden rounded-[40px] bg-[var(--surface)] px-6 py-16 sm:px-12 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-[1fr_1fr]">
            <div
              data-reveal
              data-tilt
              className="order-2 rounded-[48px] pt-16 lg:order-1"
            >
              <PhoneExample />
            </div>
            <div
              data-reveal
              style={{ "--reveal-delay": "0.1s" } as React.CSSProperties}
              className="order-1 lg:order-2"
            >
              <p className={eyebrow}>
                <Icon name="users" className="h-4 w-4" />
                Tu perfil
              </p>
              <h2 id="perfil-title" className="display mt-3 text-4xl sm:text-5xl">
                Compañeros con los que <span className="marker">encajas</span>
                <span className="text-[var(--accent)]">.</span>
              </h2>
              <p className="mt-4 max-w-md text-lg text-[var(--muted)]">
                Crea tu perfil, haz el test de convivencia y descubre con quién
                compartirías piso a gusto.
              </p>
              <Benefits
                items={[
                  { icon: "spark", text: "Un test rápido, una pregunta por pantalla" },
                  { icon: "heart", text: "Tu compatibilidad, con el porqué" },
                  { icon: "chat", text: "Chat solo cuando los dos queréis" },
                ]}
              />
              <Link
                href="/login"
                prefetch={false}
                data-sfx="click"
                className={buttonClasses(
                  "primary",
                  "shine mt-10 h-[52px] px-7 text-base"
                )}
              >
                Empezar mi perfil
                <Icon name="arrowRight" className="arrow-nudge h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Features />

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
              data-reveal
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
                <span
                  data-tilt
                  className="flex h-36 w-36 items-center justify-center rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]"
                >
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
          <div
            data-reveal
            data-tilt
            className="relative rounded-[var(--radius-lg)] bg-[var(--brand-dark)] p-8 pt-20 text-white shadow-[var(--shadow-raised)]"
          >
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
                data-sfx="click"
                className="shine rounded-full bg-[var(--highlight)] px-7 py-3 font-bold text-[var(--brand-dark)] transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-dark)]"
              >
                Crear mi perfil
              </Link>
            </div>
          </div>
          <div
            data-reveal
            data-tilt
            style={{ "--reveal-delay": "0.12s" } as React.CSSProperties}
            className="relative rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-8 pt-20 shadow-[var(--shadow-card)]"
          >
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
                data-sfx="click"
                className={buttonClasses(
                  "primary",
                  "shine rounded-full px-7 py-3 text-base"
                )}
              >
                Ver habitaciones en Barcelona
              </Link>
            </div>
          </div>
        </div>
        {/* Sesión 112: «Based in Barcelona» sale del hero y aparece aquí,
            al final del recorrido, con los colores de la marca. */}
        <div
          data-reveal
          className="mt-16 flex flex-col items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] px-6 py-5 shadow-[var(--shadow-card)] sm:flex-row"
          data-testid="based-in-barcelona"
        >
          <p className="group inline-flex items-center gap-3 font-semibold tracking-tight">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface)] text-[var(--accent)] transition-transform duration-300 group-hover:-translate-y-0.5"
            >
              <Icon name="pin" className="h-5 w-5" />
            </span>
            Based in Barcelona
          </p>
          <p className="text-center text-[var(--muted)] sm:text-right">
            Hecho para estudiantes que buscan piso y buena convivencia.
          </p>
        </div>
      </section>
    </main>
  );
}
