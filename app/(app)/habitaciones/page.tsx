import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth/session";
import {
  DEACTIVATED_PATH,
  ONBOARDING_PROFILE_PATH,
  loginPath,
} from "@/lib/auth/destination";
import {
  NEW_ROOM_PATH,
  ROOMS_PATH,
  roomDeletePath,
  roomEditPath,
  roomPhotosPath,
} from "@/lib/rooms/paths";
import { listCitiesByIds, listNeighborhoods } from "@/lib/services/reference-data";
import { listOwnRooms, type OwnRoomListItem } from "@/lib/services/rooms";
import { ROOM_PUBLICATION_MESSAGES, ROOM_STATUS_LABELS } from "@/lib/validation/rooms";
import { NeighborhoodsAttribution } from "@/components/rooms/neighborhoods-attribution";
import { Icon } from "@/components/ui/icon";
import { Mascot } from "@/components/brand/mascot";
import { NeighborhoodCover } from "@/components/rooms/neighborhood-cover";
import { Chip, softButton } from "@/components/social/social-ui";
import { PageTitle } from "@/components/ui/page-title";

const LOAD_ERROR =
  "No hemos podido cargar tus habitaciones. Vuelve a intentarlo en un momento.";

/** `AAAA-MM-DD` → fecha en español, sin depender de la zona horaria del servidor. */
function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${isoDate}T00:00:00Z`)
  );
}

/**
 * Habitaciones propias (`/habitaciones`, sesión 68). El guard va en la
 * página, antes de leer nada. Solo las de la sesión (también para un admin:
 * esto no es la moderación) y sin las de borrado lógico, en una consulta; los
 * nombres de ciudad y barrio, en una consulta cada uno (sin N+1). Ubicación:
 * solo ciudad y barrio (R2).
 *
 * Sesión 116: tarjetas visuales en rejilla (portada del barrio generada por
 * código, estado como insignia, precio, chips y acciones como botones) y un
 * estado vacío con los pasos para crear la primera. Sin fotos reales en el
 * listado: firmarlas exige service_role, y estas páginas no lo usan
 * (rooms-crud-pages.test.tsx).
 */
export default async function OwnRoomsPage() {
  await requireActiveProfile(ROOMS_PATH);
  const supabase = await createClient();

  const result = await listOwnRooms(supabase);
  if (!result.ok) {
    if (result.error === "unauthenticated") redirect(loginPath({ next: ROOMS_PATH }));
    if (result.error === "deleted") redirect(DEACTIVATED_PATH);
    if (result.error === "no_profile") redirect(ONBOARDING_PROFILE_PATH);
    throw new Error(LOAD_ERROR);
  }
  const rooms = result.data;

  const cityIds = [...new Set(rooms.map((room) => room.city_id))];
  const [cities, neighborhoods] = await Promise.all([
    listCitiesByIds(supabase, cityIds),
    listNeighborhoods(supabase, cityIds),
  ]);
  if (!cities.ok || !neighborhoods.ok) throw new Error(LOAD_ERROR);
  const cityName = new Map(cities.data.map((city) => [city.id, city.name]));
  const neighborhoodName = new Map(neighborhoods.data.map((n) => [n.id, n.name]));
  const location = (room: OwnRoomListItem) =>
    [
      room.neighborhood_id ? neighborhoodName.get(room.neighborhood_id) : null,
      cityName.get(room.city_id),
    ]
      .filter(Boolean)
      .join(", ");

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageTitle title="Tus habitaciones" mascot="key">
          Publica tu habitación y encuentra a alguien que encaje contigo.
        </PageTitle>
        <Link
          prefetch={false}
          href={NEW_ROOM_PATH}
          data-sfx="click"
          className="shine inline-flex h-[52px] items-center gap-2 rounded-full bg-[var(--accent)] px-6 text-base font-semibold text-[var(--accent-foreground)] shadow-[0_10px_24px_-10px_rgb(107_43_217/0.7)] transition-transform hover:-translate-y-0.5 hover:bg-[var(--accent-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
        >
          <Icon name="home" className="h-5 w-5" />
          Nueva habitación
        </Link>
      </div>

      {rooms.length === 0 ? (
        <div className="grid items-center gap-8 rounded-[var(--radius-lg)] border border-dashed border-[var(--border)] bg-[var(--card)]/70 p-8 sm:p-10 md:grid-cols-[auto_1fr]">
          <span className="mx-auto rounded-[32px] bg-[var(--surface)] p-3">
            <Mascot variant="key" className="emoji float h-28 w-28" />
          </span>
          <div>
            <p className="text-2xl font-bold tracking-tight">
              Todavía no tienes habitaciones.
            </p>
            <p className="mt-2 max-w-md text-[var(--muted)]">
              Crea una en un par de minutos: se guarda como borrador hasta que la
              publiques, y nunca mostramos la dirección exacta.
            </p>
            <ol className="mt-5 grid gap-2 text-sm font-medium sm:grid-cols-3">
              {[
                { icon: "home" as const, text: "Cuenta cómo es" },
                { icon: "camera" as const, text: "Sube hasta 8 fotos" },
                { icon: "sparkles" as const, text: "Publícala" },
              ].map((step, index) => (
                <li
                  key={step.text}
                  className="flex items-center gap-2 rounded-2xl bg-[var(--surface)] px-3 py-2.5"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-bold text-[var(--accent-foreground)]">
                    {index + 1}
                  </span>
                  <Icon name={step.icon} className="h-4 w-4 text-[var(--accent)]" />
                  {step.text}
                </li>
              ))}
            </ol>
          </div>
        </div>
      ) : (
        <ul
          className="grid grid-cols-1 gap-5 md:grid-cols-2"
          aria-label="Tus habitaciones"
        >
          {rooms.map((room, index) => (
            <li
              key={room.id}
              data-reveal
              style={
                {
                  "--reveal-delay": `${Math.min(index, 5) * 0.06}s`,
                } as React.CSSProperties
              }
            >
              <article className="social-card flex h-full flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]">
                <div className="relative">
                  <NeighborhoodCover
                    name={location(room)}
                    className="aspect-[16/9] h-auto w-full"
                  />
                  <span
                    className={`absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-bold shadow-[var(--shadow-card)] ${STATUS_TONE[room.status] ?? STATUS_TONE.draft}`}
                  >
                    {ROOM_STATUS_LABELS[room.status] ?? room.status}
                  </span>
                  <span className="absolute right-3 bottom-3 rounded-full bg-[var(--brand-dark)]/90 px-3 py-1 text-sm font-extrabold text-white backdrop-blur">
                    {room.price_month} €<span className="font-medium"> al mes</span>
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <h2 className="text-lg font-bold tracking-tight">{room.title}</h2>
                  <p className="flex flex-wrap gap-2 text-sm">
                    <Chip icon="pin">{location(room)}</Chip>
                    <Chip icon="calendar">
                      Desde el {formatDate(room.available_from)}
                    </Chip>
                  </p>
                  {room.status !== "active" &&
                  room.status !== "removed" &&
                  room.missingForPublication.length > 0 ? (
                    <p className="flex items-start gap-2 rounded-2xl bg-[#fdece6] px-3.5 py-2.5 text-sm text-[#7c2d12]">
                      <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        Para publicarla:{" "}
                        {room.missingForPublication
                          .map((field) =>
                            ROOM_PUBLICATION_MESSAGES[field].replace(
                              /^Para publicar, /,
                              ""
                            )
                          )
                          .join("; ")}
                        .
                      </span>
                    </p>
                  ) : null}
                  <nav
                    aria-label={`Gestionar «${room.title}»`}
                    className="mt-auto flex flex-wrap gap-2 border-t border-[var(--border)] pt-4"
                  >
                    <Link
                      prefetch={false}
                      href={roomEditPath(room.id)}
                      className={softButton}
                    >
                      <Icon name="settings" className="h-4 w-4" />
                      {room.status === "removed" ? "Ver" : "Editar"}
                    </Link>
                    <Link
                      prefetch={false}
                      href={roomPhotosPath(room.id)}
                      className={softButton}
                    >
                      <Icon name="camera" className="h-4 w-4" />
                      Fotos
                    </Link>
                    <Link
                      prefetch={false}
                      href={roomDeletePath(room.id)}
                      className="ml-auto inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-[var(--danger)] transition-colors hover:bg-[#fdece6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--danger)]"
                    >
                      <Icon name="close" className="h-4 w-4" />
                      Borrar
                    </Link>
                  </nav>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      {rooms.some((room) => room.neighborhood_id) ? <NeighborhoodsAttribution /> : null}
    </main>
  );
}

/** Color del estado: publicada en verde, borrador en violeta, el resto neutro. */
const STATUS_TONE: Record<string, string> = {
  draft: "bg-[var(--card)] text-[var(--accent)]",
  active: "bg-[#e7f6ec] text-[#14532d]",
  paused: "bg-[var(--card)] text-[var(--muted)]",
  rented: "bg-[var(--brand-dark)] text-white",
  removed: "bg-[#fdece6] text-[#7c2d12]",
};
