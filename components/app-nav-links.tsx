"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/icon";

type NavLink = { href: string; label: string; icon: IconName };

/**
 * Enlaces del shell; marca la ruta actual (o una subruta, como
 * `/explorar/<id>`) con `aria-current="page"`.
 *
 * Sesión 106:
 * - `dock`: en el móvil, barra inferior fija de pestañas con emoji grande (la
 *   actual crece y se marca); desde `md`, pestañas en la barra de arriba;
 *   desde la sesión 111, iconos de línea propios en lugar de emojis;
 * - `chips`: fichas pequeñas (Test, Preferencias, Ajustes).
 * El icono es decorativo (`aria-hidden`): el nombre del enlace es la etiqueta.
 */
export function AppNavLinks({
  links,
  variant = "chips",
}: {
  links: ReadonlyArray<NavLink>;
  variant?: "dock" | "chips";
}) {
  const pathname = usePathname();
  const isCurrent = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  if (variant === "dock") {
    return (
      <ul
        data-testid="app-dock"
        className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-[var(--border)] bg-[var(--card)] px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgb(23_20_42/0.08)] md:static md:z-auto md:justify-start md:gap-1 md:border-0 md:bg-transparent md:p-0 md:shadow-none"
      >
        {links.map((link) => {
          const current = isCurrent(link.href);
          return (
            <li key={link.href} className="flex-1 md:flex-none">
              <Link
                href={link.href}
                aria-current={current ? "page" : undefined}
                data-sfx="click"
                className={`group flex flex-col items-center gap-0.5 rounded-2xl px-0.5 py-1 text-[10.5px] font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] md:flex-row md:gap-1.5 md:rounded-full md:px-3.5 md:py-2 md:text-sm ${
                  current
                    ? "text-[var(--accent)] md:bg-[var(--accent)] md:text-white"
                    : "text-[var(--muted)] hover:text-[var(--accent)] md:hover:bg-[var(--surface)]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`emoji flex h-8 w-12 items-center justify-center rounded-full transition-transform duration-200 group-active:scale-90 md:h-auto md:w-auto ${
                    current
                      ? "bg-[var(--surface)] md:bg-transparent"
                      : "group-hover:-translate-y-0.5"
                  }`}
                >
                  <Icon
                    name={link.icon}
                    className="h-[22px] w-[22px] md:h-[18px] md:w-[18px]"
                  />
                </span>
                <span className="tracking-tight whitespace-nowrap [overflow-wrap:normal]">
                  {link.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul className="flex flex-wrap gap-1.5 text-sm">
      {links.map((link) => {
        const current = isCurrent(link.href);
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={current ? "page" : undefined}
              data-sfx="click"
              className={`group inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 ${
                current
                  ? "bg-[var(--accent)] text-[var(--accent-foreground)] shadow-sm"
                  : "text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--accent)]"
              }`}
            >
              <Icon name={link.icon} className="emoji h-4 w-4" />
              {link.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
