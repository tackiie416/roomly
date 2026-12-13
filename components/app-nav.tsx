import { SignOutButton } from "@/components/auth/sign-out-button";
import { AppNavLinks } from "@/components/app-nav-links";

/**
 * Navegación del shell autenticado (Fase 2.7), en `app/(app)/layout.tsx`.
 * Solo enlaza a rutas que existen: nada de rutas futuras. `/perfil`,
 * `/preferencias` y `/ajustes` admiten perfil incompleto y completo; `/test`
 * y `/explorar` (Fase 3.5) exigen el onboarding completo y su guard lleva a
 * donde toque (y `/explorar`, sin test completado, a `/test`). No muestra
 * datos del perfil y no hace consultas: cada página tiene su guard.
 * `/habitaciones` (sesión 68) es la gestión de las habitaciones propias, con
 * la cuenta activa (`requireActiveProfile`). `/matches` (Fase 5.1) exige,
 * como `/explorar`, el test vigente completado, y `/mensajes` (Fase 6),
 * también.
 * «Cerrar sesión» es el `SignOutButton` de 2.2 (`signOut`).
 *
 * Sesión 106: estilo de app de móvil. Las cinco secciones principales van en
 * una barra inferior fija con emoji (en el ordenador, en la barra de arriba);
 * Test, Preferencias, Ajustes y «Cerrar sesión», en fichas arriba. Un solo
 * `<nav>`, sin JavaScript para abrir nada: todo sigue siendo un enlace.
 */
export const APP_NAV_LINKS = [
  { href: "/explorar", label: "Explorar", emoji: "🔥", primary: true },
  { href: "/matches", label: "Matches", emoji: "💜", primary: true },
  { href: "/mensajes", label: "Mensajes", emoji: "💬", primary: true },
  { href: "/test", label: "Test", emoji: "🧠", primary: false },
  { href: "/habitaciones", label: "Habitaciones", emoji: "🏠", primary: true },
  { href: "/perfil", label: "Perfil", emoji: "😎", primary: true },
  { href: "/preferencias", label: "Preferencias", emoji: "🎯", primary: false },
  { href: "/ajustes", label: "Ajustes", emoji: "⚙️", primary: false },
] as const;

const PRIMARY = APP_NAV_LINKS.filter((link) => link.primary);
const SECONDARY = APP_NAV_LINKS.filter((link) => !link.primary);

export function AppNav() {
  return (
    <nav aria-label="Tu cuenta" className="px-3 pt-3 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--card)] p-2 shadow-[var(--shadow-card)]">
        <AppNavLinks links={PRIMARY} variant="dock" />
        <div className="flex flex-wrap items-center gap-1.5">
          <AppNavLinks links={SECONDARY} variant="chips" />
          <SignOutButton />
        </div>
      </div>
    </nav>
  );
}
