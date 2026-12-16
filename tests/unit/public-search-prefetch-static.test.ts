import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * Sesión 113: en staging, cada tarjeta de la búsqueda pública precargaba el
 * detalle de su habitación (peticiones `?_rsc=` de 1,2–1,5 s cada una contra
 * Supabase) solo por aparecer en pantalla. Las páginas públicas de
 * habitaciones son dinámicas: sus enlaces llevan `prefetch={false}`, como los
 * de la cabecera y la portada (sesión 101).
 */
const FILES = [
  "components/rooms/public-room-card.tsx",
  "components/rooms/public-room-search-form.tsx",
  "app/(marketing)/[city]/habitaciones/page.tsx",
  "app/(marketing)/[city]/habitaciones/[id]/page.tsx",
];

describe("búsqueda pública: enlaces sin precarga", () => {
  it.each(FILES)("%s: todos los <Link> llevan prefetch={false}", (file) => {
    const links = readFileSync(file, "utf8").match(/<Link\b[^>]*>/g) ?? [];
    expect(links.length).toBeGreaterThan(0);
    for (const tag of links) expect(tag, tag).toContain("prefetch={false}");
  });
});
