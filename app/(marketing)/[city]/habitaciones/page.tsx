import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getPublicEnv } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import { searchPublicRooms } from "@/lib/services/room-search";
import {
  type RawSearchParams,
  hasRoomSearchFilters,
  roomSearchHref,
  roomSearchPath,
} from "@/lib/validation/room-search";
import { NeighborhoodsAttribution } from "@/components/rooms/neighborhoods-attribution";
import { PublicRoomCard } from "@/components/rooms/public-room-card";
import { PublicRoomSearchForm } from "@/components/rooms/public-room-search-form";
import { Mascot } from "@/components/brand/mascot";

/**
 * Búsqueda pública de habitaciones de una ciudad (`/[city]/habitaciones`,
 * Fase 4.4, R3 y R4). Sin sesión y sin guard: el proxy no la protege (no
 * empieza por ningún prefijo de lib/auth/protected-routes.ts) y las rutas
 * estáticas de la aplicación (`/habitaciones`, `/perfil`...) ganan a `[city]`.
 *
 * Lee SIEMPRE con el cliente de un visitante (`createPublicClient`), también
 * si hay una sesión: una propietaria o un admin ven aquí exactamente lo mismo
 * que cualquier visitante (sin borradores; R7 y el GRANT de anon los aplica la
 * base de datos). Ubicación: solo barrio y ciudad (R2).
 *
 * Dinámica en cada petición (`force-dynamic`), sin ISR ni caché: la salida
 * lleva URL firmadas que caducan a los 10 minutos.
 *
 * SEO (§34 de ROOMLY_MASTER_SPEC.md): la URL canónica es la de la ciudad sin
 * parámetros, y cualquier variante con filtros, orden o cursor lleva
 * `noindex, follow`, para no indexar combinaciones infinitas como páginas
 * distintas. Solo se indexan ciudades activas (las demás son 404) y con
 * alguna habitación publicada: sin páginas vacías.
 *
 * Sesión 108: la misma estética que la portada (fondo vivo, titular grande,
 * la mascota buscando y mini mascotas que siguen al ratón, tarjetas que se
 * inclinan y entran en cascada, y la mascota dormida si no hay resultados).
 * Todo decorativo (`aria-hidden`) y sin JavaScript funciona igual.
 */

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ city: string }>;
  searchParams: Promise<RawSearchParams>;
};

const LOAD_ERROR =
  "No hemos podido cargar las habitaciones. Vuelve a intentarlo en un momento.";

/** Una búsqueda por petición, compartida por los metadatos y la página. */
const loadSearch = cache((citySlug: string, paramsKey: string) =>
  searchPublicRooms(
    createPublicClient(),
    citySlug,
    JSON.parse(paramsKey) as RawSearchParams
  )
);

async function load({ params, searchParams }: PageProps) {
  const { city } = await params;
  const raw = await searchParams;
  return { raw, result: await loadSearch(city, JSON.stringify(raw)) };
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { raw, result } = await load(props);
  if (!result.ok)
    return { title: "Página no encontrada | Roomly", robots: { index: false } };
  const { city } = result.data;
  const isVariant = Object.values(raw).some((value) => value !== undefined);
  // §34: sin páginas vacías indexadas. Una ciudad activa sin habitaciones
  // publicadas tampoco se indexa (hasta que tenga alguna).
  const isEmpty =
    result.data.outcome.kind === "results" && result.data.outcome.rooms.length === 0;
  return {
    metadataBase: new URL(getPublicEnv().NEXT_PUBLIC_SITE_URL),
    title: `Habitaciones en ${city.name} | Roomly`,
    description: `Habitaciones publicadas en ${city.name}: precio, barrio, disponibilidad y convivencia. Solo mostramos el barrio, nunca la dirección.`,
    alternates: { canonical: roomSearchPath(city.slug) },
    robots:
      isVariant || isEmpty
        ? { index: false, follow: true }
        : { index: true, follow: true },
  };
}

export default async function PublicRoomSearchPage(props: PageProps) {
  const { result } = await load(props);
  if (!result.ok) {
    if (result.error === "not_found") notFound();
    throw new Error(LOAD_ERROR);
  }
  const { city, neighborhoods, outcome } = result.data;

  return (
    <main className="flex flex-col gap-6 pb-10">
      <div className="relative isolate overflow-hidden">
        <div aria-hidden="true" className="aurora">
          <span className="top-[-30%] left-[-10%] h-[380px] w-[380px] bg-[var(--accent)]" />
          <span
            className="top-[-10%] right-[-8%] h-[320px] w-[320px] bg-[#ff6b4a]"
            style={{ animationDelay: "-7s" }}
          />
          <span
            className="bottom-[-40%] left-[40%] h-[300px] w-[300px] bg-[var(--highlight)]"
            style={{ animationDelay: "-13s" }}
          />
        </div>
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-6 px-4 pt-10 pb-4 sm:px-6 md:grid-cols-[1fr_auto]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-[var(--card)]/80 px-3 py-1 text-sm font-bold text-[var(--accent)] shadow-[var(--shadow-card)]">
              Based in Barcelona
            </p>
            <h1 className="display mt-4 text-5xl sm:text-6xl">
              Habitaciones en <span className="marker">{city.name}</span>
              <span className="text-[var(--accent)]">.</span>
            </h1>
            <p className="mt-3 max-w-xl text-[var(--muted)]">
              Anuncios publicados. De cada habitación mostramos el barrio y la ciudad,
              nunca la dirección exacta.
            </p>
          </div>
          <div aria-hidden="true" className="relative hidden h-44 w-56 md:block">
            <span data-parallax="18" className="absolute top-0 left-0">
              <Mascot variant="key" className="float h-14 w-14" />
            </span>
            <span data-parallax="-22" className="absolute right-0 bottom-2">
              <Mascot variant="heart" className="float h-14 w-14" />
            </span>
            <span className="absolute inset-0 flex items-center justify-center">
              <Mascot variant="search" className="float h-40 w-40 drop-shadow-xl" />
            </span>
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 sm:px-6">
        <section
          data-reveal
          className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)]/90 p-5 shadow-[var(--shadow-raised)] backdrop-blur sm:p-6"
        >
          <PublicRoomSearchForm
            citySlug={city.slug}
            neighborhoods={neighborhoods}
            filters={outcome.kind === "results" ? outcome.filters : null}
          />
        </section>

        {outcome.kind === "invalid" ? (
          <div
            role="alert"
            className="rounded-[var(--radius)] border border-[var(--border)] p-4 text-sm"
            data-testid="search-invalid"
          >
            <p className="font-medium">Algún filtro de la búsqueda no es válido.</p>
            <ul className="mt-1 list-disc pl-5">
              {Object.values(outcome.fieldErrors)
                .flat()
                .map((message) => (
                  <li key={message}>{message}</li>
                ))}
            </ul>
            <p className="mt-2">
              Revisa los filtros o{" "}
              <Link
                prefetch={false}
                href={roomSearchPath(city.slug)}
                className="underline"
              >
                empieza una búsqueda nueva
              </Link>
              .
            </p>
          </div>
        ) : (
          <section aria-labelledby="results-title" className="flex flex-col gap-4">
            <h2 id="results-title" className="sr-only">
              Resultados
            </h2>
            {outcome.coversUnavailable ? (
              <p role="status" className="text-sm text-[var(--muted)]">
                No hemos podido cargar las fotos. Recarga la página en un momento.
              </p>
            ) : null}

            {outcome.rooms.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-dashed border-[var(--border)] bg-[var(--card)] px-6 py-10 text-center">
                <Mascot variant="sleep" className="float h-28 w-28" />
                <p
                  className="font-semibold text-[var(--muted)]"
                  data-testid="search-empty"
                >
                  {outcome.filters.cursor
                    ? "No hay más habitaciones con estos filtros."
                    : hasRoomSearchFilters(outcome.filters)
                      ? "No hay habitaciones publicadas con estos filtros."
                      : `Todavía no hay habitaciones publicadas en ${city.name}.`}
                </p>
              </div>
            ) : (
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {outcome.rooms.map((room, index) => (
                  <PublicRoomCard
                    key={room.id}
                    room={room}
                    citySlug={city.slug}
                    revealDelay={Math.min(index, 8) * 0.06}
                  />
                ))}
              </ul>
            )}

            {outcome.rooms.length > 0 ? (
              <p className="text-xs text-[var(--muted)]">
                Los enlaces de las fotos caducan a los 10 minutos. Si dejan de verse,
                recarga la página.
              </p>
            ) : null}

            <nav aria-label="Páginas" className="flex flex-wrap gap-4 text-sm">
              {outcome.filters.cursor ? (
                <Link
                  prefetch={false}
                  href={roomSearchHref(city.slug, { ...outcome.filters, cursor: null })}
                  data-sfx="click"
                  className="rounded-full border-2 border-[var(--border)] bg-[var(--card)] px-4 py-2 font-bold transition-all hover:-translate-y-0.5 hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  Volver a la primera página
                </Link>
              ) : null}
              {outcome.nextCursor ? (
                <Link
                  prefetch={false}
                  href={roomSearchHref(city.slug, outcome.filters, outcome.nextCursor)}
                  data-sfx="click"
                  className="shine rounded-full bg-[var(--brand-dark)] px-5 py-2 font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-[var(--accent)]"
                  rel="next"
                >
                  Página siguiente
                </Link>
              ) : null}
            </nav>

            {outcome.rooms.some((room) => room.neighborhood) ? (
              <NeighborhoodsAttribution />
            ) : null}
          </section>
        )}
      </div>
    </main>
  );
}
