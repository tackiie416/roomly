import { Icon } from "@/components/ui/icon";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireCompletedQuestionnaire } from "@/lib/auth/session";
import { EXPLORE_PATH, MATCHES_PATH, TEST_PATH } from "@/lib/auth/destination";
import { getCandidates, type CandidateDTO } from "@/lib/services/matching";
import { getInterestStates, type InterestState } from "@/lib/services/interests";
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
  softButton,
} from "@/components/social/social-ui";
import { PageTitle } from "@/components/ui/page-title";

/**
 * Candidatos compatibles (`/explorar`, Fase 3.5, D13). Guard en la propia
 * página: onboarding completo y test completado en la versión vigente; si
 * no, 307 a `/test`. Los candidatos salen de `getCandidates`, que solo
 * devuelve `CandidateDTO` (lista blanca): esta página no recibe ni puede
 * mostrar respuestas, fechas de nacimiento, presupuestos exactos ni
 * puntuaciones por categoría. «Ver perfil» (`/explorar/<id>`) desde la Fase 5.2. Desde la Fase 5.1,
 * cada tarjeta lleva «Me interesa» (o su estado: enviado, recibido o match),
 * con formularios que funcionan sin JavaScript.
 * Si falta la clave de servicio o falla la consulta, error genérico (2.7).
 * Los nombres de las zonas salen del catálogo de barrios (R1). Su atribución
 * (CC BY 4.0) estaba debajo de la lista desde la sesión 70; por decisión del
 * propietario (sesión 115) vive en `/creditos`, enlazada desde el pie de cada
 * página, para no ensuciar la pantalla social.
 *
 * Sesión 115: tarjetas de app social (avatar con iniciales, anillo de
 * compatibilidad, chips de zona, presupuesto y motivos) y estados vacíos con
 * la mascota. Mismos datos, mismas acciones.
 */

class CandidatesUnavailableError extends Error {
  constructor() {
    super(
      "No hemos podido cargar los compañeros compatibles. Vuelve a intentarlo en un momento."
    );
    this.name = "CandidatesUnavailableError";
  }
}

/** `?pagina=N`: entero ≥ 1; cualquier otra cosa es la página 1. */
function parsePage(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !/^\d+$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}

function budgetText(range: CandidateDTO["budgetRange"]): string | null {
  if (!range) return null;
  if (range.min !== null && range.max !== null)
    return `${range.min}–${range.max} € al mes`;
  if (range.max !== null) return `Hasta ${range.max} € al mes`;
  return `Desde ${range.min} € al mes`;
}

function CandidateCard({
  candidate,
  state,
  page,
  index,
}: {
  candidate: CandidateDTO;
  state: InterestState | undefined;
  page: number;
  index: number;
}) {
  const extra = candidate.neighborhoodsTotal - candidate.neighborhoods.length;
  const budget = budgetText(candidate.budgetRange);
  const zone =
    candidate.neighborhoods.length > 0
      ? `${candidate.neighborhoods.join(", ")}${extra > 0 ? ` y ${extra} más` : ""}`
      : "Sin zonas preferidas";
  return (
    <li
      data-reveal
      style={{ "--reveal-delay": `${Math.min(index, 5) * 0.06}s` } as React.CSSProperties}
    >
      <article
        data-testid="candidate"
        className="social-card group flex flex-col gap-5 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-5 shadow-[var(--shadow-card)] sm:p-6"
      >
        <header className="flex items-center gap-4">
          <Avatar seed={candidate.id} name={candidate.fullName} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-bold tracking-tight">
              <Link
                prefetch={false}
                href={personPath(candidate.id)}
                className="rounded-md hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                {candidate.fullName}
              </Link>
            </h2>
            <p className="text-sm text-[var(--muted)]">{candidate.age} años</p>
          </div>
          <CompatRing score={candidate.score} />
        </header>

        <dl className="flex flex-wrap gap-2">
          {candidate.university ? (
            <div>
              <dt className="sr-only">Universidad</dt>
              <dd>
                <Chip icon="book">{candidate.university}</Chip>
              </dd>
            </div>
          ) : null}
          <div>
            <dt className="sr-only">Zona</dt>
            <dd>
              <Chip icon="pin">{zone}</Chip>
            </dd>
          </div>
          <div>
            <dt className="sr-only">Presupuesto</dt>
            <dd>
              <Chip icon="euro">{budget ?? "Sin presupuesto indicado"}</Chip>
            </dd>
          </div>
        </dl>

        <ChipGroup
          title="Por qué encajáis"
          items={candidate.strengths}
          icon="check"
          tone="good"
        />
        <ChipGroup
          title="Posibles diferencias"
          items={candidate.differences}
          icon="alert"
          tone="warn"
        />

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
          <InterestActions
            targetId={candidate.id}
            name={candidate.fullName}
            state={state}
            back="explorar"
            page={page}
          />
          <Link prefetch={false} href={personPath(candidate.id)} className={softButton}>
            <Icon name="user" className="h-4 w-4" />
            Ver perfil<span className="sr-only"> de {candidate.fullName}</span>
          </Link>
        </footer>
      </article>
    </li>
  );
}

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireCompletedQuestionnaire();
  const params = await searchParams;
  const page = parsePage(params.pagina);
  const notice = interestNotice(params.aviso);
  const testCompleted = params.test === "completado";

  const supabase = await createClient();
  const [result, states] = await Promise.all([
    getCandidates(supabase, page),
    getInterestStates(supabase),
  ]);
  if (!result.ok || !states.ok) throw new CandidatesUnavailableError();
  const { candidates, total, totalPages, viewerAcceptsRoommates } = result.data;
  const pageHref = (n: number) =>
    n === 1 ? EXPLORE_PATH : `${EXPLORE_PATH}?pagina=${n}`;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6 sm:p-8">
      <div>
        <PageTitle title="Compañeros compatibles" mascot="search">
          Personas de tu ciudad con fechas, presupuesto y número de compañeros compatibles
          con los tuyos, ordenadas por compatibilidad. Puedes{" "}
          <Link
            prefetch={false}
            href={TEST_PATH}
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            revisar tu test
          </Link>{" "}
          cuando quieras.
        </PageTitle>
      </div>

      {testCompleted ? (
        <Notice icon="flag" testId="test-completed">
          Tus respuestas están guardadas y tu test está completo. Estos son tus compañeros
          compatibles.
        </Notice>
      ) : null}

      {testCompleted ? <Celebrate kind="test" /> : null}
      {params.aviso === "match" ? <Celebrate kind="match" /> : null}
      {notice ? (
        <Notice icon="heart" testId="interest-notice">
          {notice}{" "}
          <Link
            prefetch={false}
            href={MATCHES_PATH}
            className="font-semibold text-[var(--highlight)] underline"
          >
            Ver tus matches
          </Link>
        </Notice>
      ) : null}

      {!viewerAcceptsRoommates ? (
        <div role="status">
          <EmptyState
            mascot="sleep"
            title="Has elegido vivir sin compañeros"
            action={{
              href: "/preferencias",
              label: "Cambiar mis preferencias",
              icon: "users",
            }}
          >
            En tus preferencias indicas que no quieres compañeros, así que no te mostramos
            candidatos. Si quieres compartir piso, cambia el número de compañeros.
          </EmptyState>
        </div>
      ) : total === 0 ? (
        <div role="status">
          <EmptyState
            mascot="search"
            title="Aún no hay nadie por aquí"
            action={{
              href: "/preferencias",
              label: "Revisar mis preferencias",
              icon: "target",
            }}
          >
            Todavía no hay compañeros compatibles contigo. Vuelve más adelante o revisa
            tus preferencias.
          </EmptyState>
        </div>
      ) : candidates.length === 0 ? (
        <div role="status">
          <EmptyState
            mascot="box"
            title="Esta página no existe."
            action={{
              href: EXPLORE_PATH,
              label: "Vuelve a la primera",
              icon: "arrowRight",
            }}
          >
            Esa página de resultados ya no tiene a nadie.
          </EmptyState>
        </div>
      ) : (
        <>
          <p className="inline-flex items-center gap-2 self-start rounded-full bg-[var(--card)] px-3.5 py-1.5 text-sm font-semibold shadow-[var(--shadow-card)]">
            <Icon name="users" className="h-4 w-4 text-[var(--accent)]" />
            {total === 1 ? "1 compañero compatible" : `${total} compañeros compatibles`}
          </p>
          <ul className="flex flex-col gap-5">
            {candidates.map((candidate, index) => (
              <CandidateCard
                key={candidate.id}
                candidate={candidate}
                state={states.data.get(candidate.id)}
                page={page}
                index={index}
              />
            ))}
          </ul>
        </>
      )}

      {totalPages > 1 && candidates.length > 0 ? (
        <nav
          aria-label="Páginas"
          className="flex items-center justify-between gap-3 text-sm"
        >
          {page > 1 ? (
            <Link prefetch={false} href={pageHref(page - 1)} className={softButton}>
              Anterior
            </Link>
          ) : (
            <span />
          )}
          <span className="rounded-full bg-[var(--card)] px-3 py-1.5 font-semibold text-[var(--muted)] shadow-[var(--shadow-card)]">
            Página {page} de {totalPages}
          </span>
          {page < totalPages ? (
            <Link prefetch={false} href={pageHref(page + 1)} className={softButton}>
              Siguiente
              <Icon name="arrowRight" className="arrow-nudge h-4 w-4" />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </main>
  );
}
