import Link from "next/link";

/**
 * Cabecera global (layout raíz). Estática a propósito (Fase 2.7): no lee la
 * sesión, así que no convierte en dinámicas las páginas públicas ni añade
 * consultas a Supabase en ellas. «Entrar» sirve también con sesión: `/login`
 * lleva a quien ya ha entrado a su destino. La navegación de la cuenta vive
 * en el shell autenticado (`components/app-nav.tsx`).
 *
 * Sesión 101 (UX-6): banda azul de marca con el logotipo propio de Roomly.
 */
export function Nav() {
  return (
    <header className="bg-[var(--brand-dark)] text-white shadow-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-[var(--radius)] text-xl font-bold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[var(--brand-dark)]"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
              <path d="M12 3.2 2.8 10.6a1 1 0 0 0 1.25 1.56L5 11.4V20a1 1 0 0 0 1 1h4.5v-5.5h3V21H18a1 1 0 0 0 1-1v-8.6l.95.76a1 1 0 0 0 1.25-1.56Z" />
            </svg>
          </span>
          Roomly
        </Link>
        <nav aria-label="Principal" className="flex items-center gap-1 text-sm sm:gap-2">
          <Link
            href="/barcelona/habitaciones"
            prefetch={false}
            className="rounded-[var(--radius)] px-3 py-2 font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span className="sm:hidden">Buscar</span>
            <span className="hidden sm:inline">Buscar habitaciones</span>
          </Link>
          <Link
            href="/login"
            prefetch={false}
            className="rounded-[var(--radius)] bg-white px-4 py-2 font-semibold text-[var(--brand-dark)] shadow-sm transition-colors hover:bg-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-dark)]"
          >
            Entrar
          </Link>
        </nav>
      </div>
    </header>
  );
}
