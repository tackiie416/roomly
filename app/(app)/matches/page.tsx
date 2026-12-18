import { Icon } from "@/components/ui/icon";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireCompletedQuestionnaire } from "@/lib/auth/session";
import { EXPLORE_PATH, MATCHES_PATH, MESSAGES_PATH } from "@/lib/auth/destination";
import {
  getInterestOverview,
  type InterestState,
  type InterestSummary,
  type MatchSummary,
} from "@/lib/services/interests";
import { interestNotice } from "@/lib/interests/notices";
import { Celebrate } from "@/components/fx/celebrate";
import { InterestActions } from "@/components/interests/interest-actions";
import { personPath } from "@/lib/interests/paths";
import {
  Avatar,
  Chip,
  ChipGroup,
  CompatRing,
  EmptyState,
  Notice,
  SectionHeader,
  softButton,
} from "@/components/social/social-ui";
import { UndoMatch } from "@/components/chat/undo-match";
import { conversationPath } from "@/lib/chat/paths";
import { PageTitle } from "@/components/ui/page-title";

/**
 * Matches e intereses (`/matches`, Fase 5.1). Mismo guard que `/explorar`:
 * onboarding completo y test vigente completado. Cada persona sale como
 * `CandidateDTO` (lista blanca, lib/services/matching.ts): nunca respuestas,
 * fechas de nacimiento ni datos de contacto. Cada match tiene su chat
 * (Fase 6) y se puede deshacer. Un interés por habitación (Fase 6) dice por
 * qué habitación es: así las dos personas saben quién publica y quién se
 * interesa, sin que el detalle público lo muestre.
 *
 * Sesión 115: tarjetas de app social, atajos a cada sección con su contador,
 * botones con jerarquía («Abrir chat» destacado) y estados vacíos con la
 * mascota y una llamada a explorar. Mismos datos y acciones.
 */

class MatchesUnavailableError extends Error {
  constructor() {
    super("No hemos podido cargar tus matches. Vuelve a intentarlo en un momento.");
    this.name = "MatchesUnavailableError";
  }
}

function roomText(person: MatchSummary | InterestSummary, state: InterestState) {
  if (!("room" in person) || !person.room) return null;
  const title = person.room.title
    ? `«${person.room.title}»`
    : "una habitación que ya no está publicada";
  return state === "received"
    ? `Le interesa tu habitación ${title}`
    : `Por su habitación ${title}: es quien la publica`;
}

function PersonCard({
  person,
  state,
  detail,
  index,
}: {
  person: MatchSummary | InterestSummary;
  state: InterestState;
  detail: string;
  index: number;
}) {
  const room = roomText(person, state);
  const chat = "conversationId" in person ? person.conversationId : null;
  return (
    <li
      data-reveal
      style={{ "--reveal-delay": `${Math.min(index, 5) * 0.06}s` } as React.CSSProperties}
    >
      <article
        data-testid={`person-${state}`}
        className="social-card flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-5 shadow-[var(--shadow-card)] sm:p-6"
      >
        <header className="flex items-center gap-4">
          <Avatar seed={person.id} name={person.fullName} />
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-lg font-bold tracking-tight">
              <Link
                prefetch={false}
                href={personPath(person.id)}
                className="rounded-md hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                {person.fullName}
              </Link>
            </h3>
            <p className="text-sm text-[var(--muted)]">{person.age} años</p>
          </div>
          <CompatRing score={person.score} size={64} />
        </header>

        <div className="flex flex-wrap gap-2">
          {person.university ? <Chip icon="book">{person.university}</Chip> : null}
          <Chip icon="calendar">{detail}</Chip>
        </div>
        {room ? (
          <p
            className="flex items-start gap-2 rounded-2xl bg-[var(--surface)] px-4 py-3 text-sm font-medium"
            data-testid="room-context"
          >
            <Icon name="key" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
            {room}
          </p>
        ) : null}

        <ChipGroup
          title="Por qué encajáis"
          items={person.strengths}
          icon="check"
          tone="good"
        />

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
          <InterestActions
            targetId={person.id}
            name={person.fullName}
            state={state}
            back="matches"
          />
          <span className="flex flex-wrap items-center gap-2">
            {chat ? (
              <Link
                prefetch={false}
                href={conversationPath(chat)}
                data-testid="open-chat"
                data-sfx="click"
                className="shine inline-flex items-center gap-2 rounded-full bg-[var(--brand-dark)] px-4 py-2.5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
              >
                <Icon name="chat" className="h-4 w-4" />
                Abrir chat<span className="sr-only"> con {person.fullName}</span>
              </Link>
            ) : null}
            <Link prefetch={false} href={personPath(person.id)} className={softButton}>
              <Icon name="user" className="h-4 w-4" />
              Ver perfil<span className="sr-only"> de {person.fullName}</span>
            </Link>
          </span>
        </footer>
        {state === "matched" ? (
          <UndoMatch targetId={person.id} name={person.fullName} />
        ) : null}
      </article>
    </li>
  );
}

const dateText = (iso: string) =>
  new Intl.DateTimeFormat("es-ES", {
    timeZone: "Europe/Madrid",
    day: "numeric",
    month: "long",
  }).format(new Date(iso));

export default async function MatchesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireCompletedQuestionnaire(MATCHES_PATH);
  const aviso = (await searchParams).aviso;
  const notice = interestNotice(aviso);
  const result = await getInterestOverview(await createClient());
  if (!result.ok) throw new MatchesUnavailableError();
  const { matches, received, sent } = result.data;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-10 px-4 py-6 sm:p-8">
      <div>
        <PageTitle title="Matches" mascot="heart">
          Cuando dos personas se envían «Me interesa», hacen match. Busca compañeros en{" "}
          <Link
            prefetch={false}
            href={EXPLORE_PATH}
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            Explorar
          </Link>
          .
        </PageTitle>
        {/* Atajos a cada sección, como pestañas de app (anclas, sin JavaScript). */}
        <nav aria-label="Secciones" className="mt-5 flex flex-wrap gap-2">
          {[
            {
              href: "#matches-heading",
              label: "Matches",
              n: matches.length,
              icon: "heart" as const,
            },
            {
              href: "#received-heading",
              label: "Interés",
              n: received.length,
              icon: "sparkles" as const,
            },
            {
              href: "#sent-heading",
              label: "Enviados",
              n: sent.length,
              icon: "arrowRight" as const,
            },
          ].map((tab) => (
            <a
              key={tab.href}
              href={tab.href}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-sm font-semibold shadow-[var(--shadow-card)] transition-[transform,border-color] hover:-translate-y-0.5 hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <Icon name={tab.icon} className="h-4 w-4 text-[var(--accent)]" />
              {tab.label}
              <span className="rounded-full bg-[var(--surface)] px-2 text-xs font-bold">
                {tab.n}
              </span>
            </a>
          ))}
        </nav>
      </div>

      {aviso === "match" ? <Celebrate kind="match" /> : null}
      {notice ? (
        <Notice icon="heart" testId="interest-notice">
          {notice}
        </Notice>
      ) : null}

      <section
        aria-labelledby="matches-heading"
        className="flex scroll-mt-24 flex-col gap-4"
      >
        <SectionHeader
          id="matches-heading"
          icon="heart"
          title="Tus matches"
          count={matches.length}
        />
        {matches.length === 0 ? (
          <EmptyState
            mascot="heart"
            title="Todavía no tienes ningún match."
            action={{ href: EXPLORE_PATH, label: "Explorar compañeros", icon: "compass" }}
          >
            Envía «Me interesa» a quien te encaje: si te lo devuelven, aparecerá aquí y
            podréis hablar.
          </EmptyState>
        ) : (
          <>
            <p className="text-sm text-[var(--muted)]">
              Con un match ya podéis escribiros: abre el chat desde su tarjeta o desde{" "}
              <Link
                prefetch={false}
                href={MESSAGES_PATH}
                className="font-semibold text-[var(--accent)] hover:underline"
              >
                Mensajes
              </Link>
              .
            </p>
            <ul className="flex flex-col gap-5">
              {matches.map((m, index) => (
                <PersonCard
                  key={m.id}
                  person={m}
                  state="matched"
                  detail={`Match desde el ${dateText(m.matchedAt)}`}
                  index={index}
                />
              ))}
            </ul>
          </>
        )}
      </section>

      <section
        aria-labelledby="received-heading"
        className="flex scroll-mt-24 flex-col gap-4"
      >
        <SectionHeader
          id="received-heading"
          icon="sparkles"
          title="Te han mostrado interés"
          count={received.length}
        />
        {received.length === 0 ? (
          <EmptyState mascot="sleep" title="Nadie pendiente de respuesta.">
            Cuando alguien te envíe «Me interesa», te avisaremos aquí para que decidas.
          </EmptyState>
        ) : (
          <ul className="flex flex-col gap-5">
            {received.map((i, index) => (
              <PersonCard
                key={i.id}
                person={i}
                state="received"
                detail={`Desde el ${dateText(i.at)}`}
                index={index}
              />
            ))}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="sent-heading"
        className="flex scroll-mt-24 flex-col gap-4"
      >
        <SectionHeader
          id="sent-heading"
          icon="arrowRight"
          title="Intereses enviados"
          count={sent.length}
        />
        {sent.length === 0 ? (
          <EmptyState
            mascot="search"
            title="No tienes intereses sin respuesta."
            action={{ href: EXPLORE_PATH, label: "Buscar compañeros", icon: "search" }}
          >
            Los «Me interesa» que envíes esperarán aquí hasta que te respondan.
          </EmptyState>
        ) : (
          <ul className="flex flex-col gap-5">
            {sent.map((i, index) => (
              <PersonCard
                key={i.id}
                person={i}
                state="sent"
                detail={`Enviado el ${dateText(i.at)}`}
                index={index}
              />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
