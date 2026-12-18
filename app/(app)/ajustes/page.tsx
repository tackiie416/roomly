import Link from "next/link";
import { SETTINGS_PATH, requireOwnProfile } from "@/lib/auth/session";
import { BLOCKED_PATH } from "@/lib/auth/destination";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { NotificationsForm } from "@/components/settings/notifications-form";
import { Icon, type IconName } from "@/components/ui/icon";
import { Avatar } from "@/components/social/social-ui";

/**
 * Ajustes (`/ajustes`, Fase 2.6): avisos por email y cerrar sesión. Siempre
 * los de la sesión: la ruta no tiene ningún parámetro de perfil. El guard va
 * en la propia página: sin perfil → onboarding, cuenta eliminada →
 * `/cuenta-desactivada`, antes de renderizar nada. El logout es el de 2.2
 * (`SignOutButton` → `signOut`), sin cambios de alcance. No hay borrado de
 * cuenta (H6, fuera de Fase 2).
 *
 * Sesión 115: formato de ajustes de app (cabecera con el avatar de
 * iniciales, grupos con filas de icono, texto y flecha). Mismos enlaces,
 * `data-testid`, descarga y cierre de sesión.
 */
export default async function SettingsPage() {
  const state = await requireOwnProfile(SETTINGS_PATH);

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-6 sm:p-8">
      <div className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] bg-[var(--brand-dark)] px-6 py-8 text-center text-white shadow-[var(--shadow-raised)]">
        <Avatar seed={state.profile.id} name={state.profile.full_name} size="lg" />
        <PageTitleText name={state.profile.full_name} />
        <Link
          prefetch={false}
          href="/perfil"
          data-sfx="click"
          className="inline-flex items-center gap-2 rounded-full bg-[var(--highlight)] px-4 py-2 text-sm font-semibold text-[var(--brand-dark)] transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-dark)]"
        >
          <Icon name="user" className="h-4 w-4" />
          Editar tu perfil
        </Link>
      </div>

      <SettingsGroup title="Notificaciones" id="notifications-heading">
        <div className="px-2 py-1">
          <NotificationsForm initialEnabled={state.profile.email_notifications_enabled} />
        </div>
      </SettingsGroup>

      <SettingsGroup title="Privacidad y seguridad" id="privacy-heading">
        <Link
          prefetch={false}
          href={BLOCKED_PATH}
          className="settings-row"
          data-testid="blocked-link"
        >
          <RowIcon name="shield" />
          <span>
            <span className="block font-semibold">Personas bloqueadas</span>
            <span className="block text-sm text-[var(--muted)]">
              Quién no puede verte ni escribirte
            </span>
          </span>
          <Icon name="arrowRight" className="chev h-4 w-4" />
        </Link>
        {/* Enlace normal (no <Link>): es una descarga de un Route Handler, no
            una página; no debe precargarse ni navegarse en el cliente. */}
        <a
          href="/ajustes/mis-datos"
          download
          className="settings-row"
          data-testid="data-export-link"
        >
          <RowIcon name="book" />
          <span>
            <span className="block font-semibold">Descargar mis datos</span>
            <span className="block text-sm text-[var(--muted)]">
              Un archivo JSON con tu perfil, preferencias, test, habitaciones, mensajes
              enviados y reportes
            </span>
          </span>
          <Icon name="arrowRight" className="chev h-4 w-4" />
        </a>
        <Link
          prefetch={false}
          href="/ajustes/eliminar-cuenta"
          className="settings-row"
          data-testid="account-deletion-link"
        >
          <RowIcon name="alert" tone="danger" />
          <span>
            <span className="block font-semibold text-[var(--danger)]">
              Eliminar mi cuenta
            </span>
            <span className="block text-sm text-[var(--muted)]">
              Tu cuenta y tus datos desaparecen para siempre
            </span>
          </span>
          <Icon name="arrowRight" className="chev h-4 w-4" />
        </Link>
      </SettingsGroup>

      <SettingsGroup title="Sesión" id="session-heading">
        <div className="flex items-center justify-between gap-3 px-2 py-1">
          <span className="text-sm text-[var(--muted)]">
            Saldrás de Roomly en este dispositivo.
          </span>
          <SignOutButton />
        </div>
      </SettingsGroup>
    </main>
  );
}

/** Nombre y subtítulo de la cabecera (el h1 de la página). */
function PageTitleText({ name }: { name: string }) {
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Ajustes</h1>
      <p className="mt-1 text-sm text-white/80">{name}</p>
    </div>
  );
}

function SettingsGroup({
  title,
  id,
  children,
}: {
  title: string;
  id: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} data-reveal className="flex flex-col gap-2">
      <h2
        id={id}
        className="px-2 text-xs font-bold tracking-[0.14em] text-[var(--muted)] uppercase"
      >
        {title}
      </h2>
      <div className="flex flex-col gap-1 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-2 shadow-[var(--shadow-card)]">
        {children}
      </div>
    </section>
  );
}

function RowIcon({ name, tone }: { name: IconName; tone?: "danger" }) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
        tone === "danger"
          ? "bg-[#fdece6] text-[var(--danger)]"
          : "bg-[var(--surface)] text-[var(--accent)]"
      }`}
    >
      <Icon name={name} className="h-5 w-5" />
    </span>
  );
}
