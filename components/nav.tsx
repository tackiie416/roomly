import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { SoundToggle } from "@/components/fx/sound-toggle";

/**
 * Cabecera global (layout raíz). Estática a propósito (Fase 2.7): no lee la
 * sesión, así que no convierte en dinámicas las páginas públicas ni añade
 * consultas a Supabase en ellas. «Entrar» sirve también con sesión: `/login`
 * lleva a quien ya ha entrado a su destino. La navegación de la cuenta vive
 * en el shell autenticado (`components/app-nav.tsx`).
 *
 * Sesión 103: barra en forma de píldora flotante, con el logotipo de los ojos.
 */
const pill =
  "rounded-full px-4 py-2 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2";

export function Nav() {
  return (
    <header className="px-3 pt-3 sm:px-6 sm:pt-4">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full border border-[var(--border)] bg-[var(--card)] py-2 pr-2 pl-5 shadow-[var(--shadow-card)]">
        <Link
          href="/"
          className="rounded-full text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
        >
          <Logo />
        </Link>
        <nav aria-label="Principal" className="flex items-center gap-1 text-sm sm:gap-2">
          <SoundToggle />
          <Link
            href="/barcelona/habitaciones"
            prefetch={false}
            className={`${pill} text-[var(--foreground)] hover:bg-[var(--surface)]`}
          >
            <span className="sm:hidden">Buscar</span>
            <span className="hidden sm:inline">Buscar habitaciones</span>
          </Link>
          <Link
            href="/login"
            prefetch={false}
            data-sfx="click"
            className={`${pill} shine bg-[var(--brand-dark)] px-5 text-white hover:bg-[var(--accent)]`}
          >
            Entrar
          </Link>
        </nav>
      </div>
    </header>
  );
}
