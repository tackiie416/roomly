import Link from "next/link";
import { Logo } from "@/components/brand/logo";

/**
 * Pie global (sesión 115). Estático, como la cabecera: no lee la sesión. Lleva
 * el enlace a `/creditos`, donde vive la atribución del catálogo de barrios
 * (CC BY 4.0) que antes iba debajo de las tarjetas de `/explorar`. En el móvil,
 * dentro de la app, deja hueco para la barra inferior (`.site-footer`, CSS).
 */
export function SiteFooter() {
  return (
    <footer className="site-footer px-4 pt-6 pb-8 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-6 text-sm text-[var(--muted)]">
        <span className="inline-flex items-center gap-2">
          <Logo />
        </span>
        <Link
          href="/creditos"
          prefetch={false}
          className="rounded-full px-3 py-1.5 font-medium hover:bg-[var(--surface)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          Créditos y licencias
        </Link>
      </div>
    </footer>
  );
}
