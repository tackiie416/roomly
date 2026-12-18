import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireCompletedQuestionnaire } from "@/lib/auth/session";
import { EXPLORE_PATH, MATCHES_PATH, MESSAGES_PATH } from "@/lib/auth/destination";
import { listConversations } from "@/lib/services/chat";
import { chatNotice } from "@/lib/chat/notices";
import { conversationPath } from "@/lib/chat/paths";
import { chatTime } from "@/lib/chat/format";
import { Icon } from "@/components/ui/icon";
import { Avatar, EmptyState, Notice } from "@/components/social/social-ui";
import { PageTitle } from "@/components/ui/page-title";

/**
 * Mensajes (`/mensajes`, Fase 6): las conversaciones abiertas, una por match,
 * la más reciente primero. Mismo guard que `/matches`. Cada persona sale como
 * `CandidateDTO` (lista blanca); sin vista previa de los mensajes, solo si hay
 * alguno sin leer.
 *
 * Sesión 116: lista de chats de app social (avatar de iniciales, nombre,
 * compatibilidad, hora del último mensaje y «Nuevo»), y estado vacío con la
 * mascota y llamada a Matches. Sin vista previa del texto, como antes.
 */

export const metadata: Metadata = {
  title: "Mensajes | Roomly",
  robots: { index: false, follow: false },
};

class ConversationsUnavailableError extends Error {
  constructor() {
    super("No hemos podido cargar tus mensajes. Vuelve a intentarlo en un momento.");
    this.name = "ConversationsUnavailableError";
  }
}

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireCompletedQuestionnaire(MESSAGES_PATH);
  const notice = chatNotice((await searchParams).aviso);
  const result = await listConversations(await createClient());
  if (!result.ok) throw new ConversationsUnavailableError();
  const conversations = result.data;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6 sm:p-8">
      <div>
        <PageTitle title="Mensajes" mascot="chat">
          Solo puedes escribir a tus matches. Si alguien deshace el match, el chat se
          cierra para las dos personas.
        </PageTitle>
      </div>

      {notice ? (
        <Notice icon="chat" testId="chat-notice">
          {notice}
        </Notice>
      ) : null}

      {conversations.length === 0 ? (
        <div data-testid="conversations-empty">
          <EmptyState
            mascot="chat"
            title="Todavía no tienes conversaciones."
            action={{ href: MATCHES_PATH, label: "Ver mis matches", icon: "heart" }}
          >
            Cuando hagas match con alguien, se abrirá un chat aquí para que quedéis a ver
            piso. ¿Aún no tienes matches?{" "}
            <Link
              prefetch={false}
              href={EXPLORE_PATH}
              className="font-semibold text-[var(--accent)] hover:underline"
            >
              Explora compañeros
            </Link>
            .
          </EmptyState>
        </div>
      ) : (
        <ul
          className="flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]"
          aria-label="Conversaciones"
        >
          {conversations.map((c, index) => {
            const name = c.person?.fullName ?? "Persona no disponible";
            return (
              <li
                key={c.id}
                data-reveal
                style={
                  {
                    "--reveal-delay": `${Math.min(index, 6) * 0.04}s`,
                  } as React.CSSProperties
                }
                className="border-b border-[var(--border)] last:border-b-0"
              >
                <Link
                  prefetch={false}
                  href={conversationPath(c.id)}
                  data-testid="conversation-link"
                  data-sfx="click"
                  className="group flex items-center gap-4 px-4 py-4 transition-colors hover:bg-[var(--surface)] focus-visible:bg-[var(--surface)] focus-visible:outline-none sm:px-5"
                >
                  {c.person ? (
                    <Avatar seed={c.person.id} name={name} />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[20px] bg-[var(--surface)] text-[var(--muted)]"
                    >
                      <Icon name="user" className="h-6 w-6" />
                    </span>
                  )}
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex items-center gap-2">
                      <span
                        className={`truncate text-base tracking-tight ${c.unread ? "font-bold" : "font-semibold"}`}
                      >
                        {name}
                      </span>
                      {c.person ? (
                        <span className="shrink-0 rounded-full bg-[var(--surface)] px-2 py-0.5 text-xs font-bold text-[var(--accent)]">
                          {c.person.score}%
                        </span>
                      ) : null}
                    </span>
                    <span
                      className={`truncate text-sm ${c.unread ? "font-semibold text-[var(--foreground)]" : "text-[var(--muted)]"}`}
                    >
                      {c.lastMessageAt
                        ? `Último mensaje: ${chatTime(c.lastMessageAt)}`
                        : "Sin mensajes todavía"}
                    </span>
                  </span>
                  {c.unread ? (
                    <span
                      className="pop-in shrink-0 rounded-full bg-[var(--accent)] px-2.5 py-1 text-xs font-bold text-[var(--accent-foreground)]"
                      data-testid="unread"
                    >
                      Nuevo<span className="sr-only"> mensaje sin leer</span>
                    </span>
                  ) : (
                    <Icon
                      name="arrowRight"
                      className="h-4 w-4 shrink-0 text-[var(--muted)] transition-transform group-hover:translate-x-1"
                    />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
