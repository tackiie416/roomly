"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Enlaces del shell; marca la ruta actual (o una subruta, como
 * `/explorar/<id>`) con `aria-current="page"`. Se reparten en varias líneas
 * en pantallas estrechas, sin scroll horizontal.
 */
export function AppNavLinks({
  links,
}: {
  links: ReadonlyArray<{ href: string; label: string }>;
}) {
  const pathname = usePathname();
  return (
    <ul className="flex flex-wrap gap-1.5 text-sm">
      {links.map((link) => {
        const current = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={current ? "page" : undefined}
              className={
                current
                  ? "inline-block rounded-full bg-[var(--accent)] px-3 py-1.5 font-semibold text-[var(--accent-foreground)] shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
                  : "inline-block rounded-full px-3 py-1.5 font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface)] hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              }
            >
              {link.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
