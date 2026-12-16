import Link from "next/link";
import { NeighborhoodCover } from "@/components/rooms/neighborhood-cover";
import type { PublicRoomCard as PublicRoomCardData } from "@/lib/services/room-search";
import { publicRoomPath } from "@/lib/validation/room-search";

/**
 * Tarjeta de la búsqueda pública (Fase 4.4). Muestra solo el DTO de lista
 * blanca (`PublicRoomCard`): título, barrio y ciudad, precio y gastos,
 * disponibilidad, dormitorios, convivientes y la primera foto firmada. Nada
 * de la propietaria.
 *
 * La foto va con `<img>` y no con `next/image`: la URL firmada caduca y la
 * optimización la guardaría en su caché más tiempo del que vale (como en
 * `/habitaciones/[id]/fotos`).
 *
 * Sesión 108: entra en cascada (`revealDelay`), se inclina hacia el cursor,
 * lleva el precio sobre la foto y, sin foto, la mascota buscando.
 */

/** `AAAA-MM-DD` → fecha en español, sin depender de la zona horaria del servidor. */
export function formatPublicDate(isoDate: string): string {
  return new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${isoDate}T00:00:00Z`)
  );
}

export function formatEuros(amount: number): string {
  return `${new Intl.NumberFormat("es-ES").format(amount)} €`;
}

export function roommatesText(count: number): string {
  if (count === 0) return "Vivirás sin compañeros";
  return count === 1 ? "Convivirás con 1 persona" : `Convivirás con ${count} personas`;
}

export function bedroomsText(count: number): string {
  return count === 1
    ? "1 dormitorio en la vivienda"
    : `${count} dormitorios en la vivienda`;
}

export function PublicRoomCard({
  room,
  citySlug,
  revealDelay = 0,
}: {
  room: PublicRoomCardData;
  citySlug: string;
  /** Retardo de la entrada al hacer scroll (segundos), para la cascada. */
  revealDelay?: number;
}) {
  const location = [room.neighborhood, room.city].filter(Boolean).join(", ");
  return (
    <li
      data-reveal
      style={{ "--reveal-delay": `${revealDelay}s` } as React.CSSProperties}
    >
      <article
        data-tilt
        className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] hover:-translate-y-1"
        data-testid="public-room-card"
      >
        <div className="relative overflow-hidden">
          {room.cover ? (
            // eslint-disable-next-line @next/next/no-img-element -- URL firmada que caduca: ver el comentario del componente.
            <img
              src={room.cover.url}
              alt=""
              className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-110"
              loading="lazy"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="relative aspect-[4/3] w-full">
              <NeighborhoodCover
                name={room.neighborhood ?? room.city ?? ""}
                className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute right-3 bottom-3 rounded-full bg-[var(--card)]/90 px-2.5 py-1 text-xs font-semibold text-[var(--muted)] backdrop-blur">
                Sin foto
              </span>
            </div>
          )}
          <span
            aria-hidden="true"
            className="absolute top-3 left-3 rounded-full bg-[var(--brand-dark)]/90 px-3 py-1 text-sm font-extrabold text-white shadow-[var(--shadow-card)] backdrop-blur transition-transform group-hover:scale-110"
          >
            {formatEuros(room.priceMonth)}
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-2 p-4">
          <h2 className="display text-xl">
            <Link
              prefetch={false}
              href={publicRoomPath(citySlug, room.id)}
              className="text-[var(--foreground)] hover:text-[var(--accent)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              {room.title}
            </Link>
          </h2>
          <p className="text-sm text-[var(--muted)]">{location}</p>
          <p>
            <span className="text-xl font-bold text-[var(--accent)]">
              {formatEuros(room.priceMonth)}
            </span>{" "}
            <span className="text-sm text-[var(--muted)]">
              al mes · {room.expensesIncluded ? "gastos incluidos" : "gastos aparte"}
            </span>
          </p>
          <dl className="grid grid-cols-1 gap-1 text-sm">
            <div>
              <dt className="sr-only">Disponibilidad</dt>
              <dd>Disponible desde el {formatPublicDate(room.availableFrom)}</dd>
            </div>
            {room.totalRooms !== null ? (
              <div>
                <dt className="sr-only">Dormitorios</dt>
                <dd>{bedroomsText(room.totalRooms)}</dd>
              </div>
            ) : null}
            {room.totalRoommates !== null ? (
              <div>
                <dt className="sr-only">Convivientes</dt>
                <dd>{roommatesText(room.totalRoommates)}</dd>
              </div>
            ) : null}
          </dl>
        </div>
      </article>
    </li>
  );
}
