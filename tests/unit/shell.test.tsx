import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// Fase 2.7 — shell autenticado (N3), cabecera estática y tratamiento de errores.

const navMock = vi.hoisted(() => ({ pathname: "/perfil" }));
const serverMock = vi.hoisted(() => ({ createClient: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => navMock.pathname,
  redirect: (url: string) => {
    throw Object.assign(new Error("NEXT_REDIRECT"), { url });
  },
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: serverMock.createClient }));

import { Nav } from "@/components/nav";
import { AppNav, APP_NAV_LINKS } from "@/components/app-nav";
import { AppNavLinks } from "@/components/app-nav-links";
import AppLayout from "@/app/(app)/layout";
import HomePage from "@/app/page";
import RouteError, { GENERIC_ERROR_MESSAGE, GENERIC_ERROR_TITLE } from "@/app/error";
import GlobalError from "@/app/global-error";
import { SignOutButton } from "@/components/auth/sign-out-button";

/** Todos los elementos del árbol (sin renderizar). */
function elements(node: ReactNode): ReactElement[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!isValidElement(node)) return [];
  const props = node.props as { children?: ReactNode };
  return [node, ...elements(props.children)];
}

/** Código sin comentarios, para comprobaciones sobre el fuente. */
function sourceWithoutComments(path: string): string {
  return readFileSync(path, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

/** Error con texto técnico deliberado en todos sus campos. */
function technicalError(): Error & { digest: string } {
  const error = new Error(
    'relation "profiles" SECRET_INTERNAL_DETAIL select * from profiles where id = 42'
  ) as Error & { digest: string };
  error.stack =
    "Error: SECRET_STACK_FRAME\n    at readOwnProfile (lib/services/profile.ts:108)";
  error.digest = "DIGEST_4201218297";
  error.cause = "SECRET_CAUSE";
  return error;
}
const TECHNICAL = /SECRET_|select \*|relation|profiles\.ts|DIGEST_|XX000|Error:/;

beforeEach(() => {
  serverMock.createClient.mockReset();
  navMock.pathname = "/perfil";
});

describe("Nav raíz (estático)", () => {
  // Sesión 101 (UX-6): la cabecera enlaza también la búsqueda pública y
  // «Entrar» (con sesión, /login lleva a su destino). Sigue sin enlaces de
  // cuenta: no sabe si hay sesión.
  it("logotipo, búsqueda pública y «Entrar»; ningún enlace de cuenta", () => {
    const html = renderToStaticMarkup(<Nav />);
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
    expect(hrefs).toEqual(["/", "/barcelona/habitaciones", "/login"]);
    expect(html).not.toMatch(
      /Cerrar sesión|\/perfil|\/preferencias|\/ajustes|\/explorar/
    );
  });

  it("no lee la sesión: síncrono y sin imports de Supabase ni de sesión", () => {
    expect(Nav()).not.toBeInstanceOf(Promise);
    const source = sourceWithoutComments("components/nav.tsx");
    expect(source).not.toMatch(/supabase|lib\/auth|cookies|headers|getUser/);
    expect(serverMock.createClient).not.toHaveBeenCalled();
  });
});

// Sesión 101: `next/link` precarga las páginas enlazadas, y la búsqueda
// pública y /login son dinámicas (consultan Supabase). Sin `prefetch={false}`,
// cada vista de la cabecera o de la portada lanzaba esas consultas en segundo
// plano (lo detectaron los E1 que cuentan peticiones).
describe("Sin precarga de páginas dinámicas desde la cabecera y la portada", () => {
  it.each(["components/nav.tsx", "app/page.tsx"])("%s", (file) => {
    const source = sourceWithoutComments(file);
    const links = [...source.matchAll(/<Link\b[^>]*?>/g)].map((match) => match[0]);
    const dynamic = links.filter((tag) =>
      /href=\{?["`]?(\/login|\/barcelona|\{SEARCH_PATH|\{`\$\{SEARCH_PATH)/.test(tag)
    );
    expect(dynamic.length).toBeGreaterThan(0);
    for (const tag of dynamic) expect(tag, tag).toContain("prefetch={false}");
  });
});

describe("Página de inicio pública", () => {
  it("conserva su contenido y ofrece «Entrar» → /login", () => {
    const html = renderToStaticMarkup(<HomePage />);
    expect(html).toContain("Encuentra piso. Encuentra compañeros. Encaja de verdad.");
    // Sesión 101 (UX-6): la llamada a la acción para entrar es «Crear mi perfil».
    expect(html).toMatch(/<a[^>]*href="\/login"[^>]*>Crear mi perfil<\/a>/);
  });

  // Sesión 101 (UX-6): buscador protagonista, sin JavaScript (formulario GET).
  it("el buscador de la portada es un formulario GET a la búsqueda pública", () => {
    const html = renderToStaticMarkup(<HomePage />);
    expect(html).toMatch(/<form[^>]*action="\/barcelona\/habitaciones"/);
    expect(html).toMatch(/<form[^>]*method="get"/);
    expect(html).toContain('name="precio_max"');
    expect(html).toContain('name="entrada"');
    expect(html).toMatch(/href="\/barcelona\/habitaciones\?precio_max=500"/);
    // Solo los filtros de la búsqueda pública: ningún otro campo con nombre.
    const names = [...html.matchAll(/name="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(names)).toEqual(new Set(["precio_max", "entrada"]));
  });

  // Sesión 100: sin el texto de relleno de la Fase 1 y con la búsqueda pública.
  it("no muestra texto de relleno y enlaza la búsqueda pública de habitaciones", () => {
    const html = renderToStaticMarkup(<HomePage />);
    expect(html).not.toContain("en construcción");
    expect(html).toMatch(
      /<a[^>]*href="\/barcelona\/habitaciones"[^>]*>Ver habitaciones en Barcelona<\/a>/
    );
  });
});

describe("Shell autenticado (app)", () => {
  it("enlaza exactamente a /explorar, /matches, /mensajes, /test, /habitaciones, /perfil, /preferencias y /ajustes (ninguna ruta futura)", () => {
    expect(APP_NAV_LINKS.map((link) => link.href)).toEqual([
      "/explorar",
      "/matches",
      "/mensajes",
      "/test",
      "/habitaciones",
      "/perfil",
      "/preferencias",
      "/ajustes",
    ]);
    const html = renderToStaticMarkup(<AppNav />);
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
    // Sesión 106: primero las cinco de la barra inferior, después las fichas.
    expect(hrefs).toEqual([
      "/explorar",
      "/matches",
      "/mensajes",
      "/habitaciones",
      "/perfil",
      "/test",
      "/preferencias",
      "/ajustes",
    ]);
    // Sin admin (/matches desde la Fase 5.1, /mensajes desde la Fase 6); /habitaciones desde la sesión 68 (CRUD propio).
    expect(html).not.toMatch(/admin/);
  });

  it("el logout es el SignOutButton existente", () => {
    expect(elements(AppNav()).some((element) => element.type === SignOutButton)).toBe(
      true
    );
    expect(renderToStaticMarkup(<AppNav />)).toContain("Cerrar sesión");
  });

  it.each([
    "/explorar",
    "/test",
    "/habitaciones",
    "/perfil",
    "/preferencias",
    "/ajustes",
  ])("marca %s como página actual (aria-current) y solo esa", (pathname) => {
    navMock.pathname = pathname;
    const html = renderToStaticMarkup(<AppNavLinks links={APP_NAV_LINKS} />);
    const current = [
      ...html.matchAll(
        /<a[^>]*aria-current="page"[^>]*href="([^"]+)"|<a[^>]*href="([^"]+)"[^>]*aria-current="page"/g
      ),
    ];
    expect(current).toHaveLength(1);
    expect(current[0][1] ?? current[0][2]).toBe(pathname);
  });

  it("el layout renderiza el nav y la página, sin consultas ni guard propio", () => {
    const tree = AppLayout({ children: <p>contenido de la página</p> });
    expect(tree).not.toBeInstanceOf(Promise);
    const html = renderToStaticMarkup(tree);
    expect(html).toContain('aria-label="Tu cuenta"');
    expect(html).toContain("contenido de la página");
    expect(serverMock.createClient).not.toHaveBeenCalled();
  });

  it("sin loading.tsx en (app) (L1 revertido: rompía las páginas sin JavaScript)", () => {
    expect(() => readFileSync("app/(app)/loading.tsx")).toThrow();
  });
});

describe.each([
  ["app/error.tsx", RouteError, "app/error.tsx"],
  ["app/global-error.tsx", GlobalError, "app/global-error.tsx"],
] as const)("%s", (_label, Component, path) => {
  it("no muestra message, stack, digest ni causa de un error técnico", () => {
    const html = renderToStaticMarkup(
      <Component error={technicalError()} reset={() => {}} />
    );
    expect(html).not.toMatch(TECHNICAL);
    expect(html).toContain("Algo ha fallado");
    expect(html).toMatch(/No hemos podido cargar/);
  });

  it("ofrece «Reintentar» conectado a reset()", () => {
    const reset = vi.fn();
    const tree = Component({ error: technicalError(), reset });
    const button = elements(tree).find((element) => element.type === "button");
    expect(button).toBeDefined();
    expect(renderToStaticMarkup(button as ReactElement)).toContain("Reintentar");
    (button?.props as { onClick: () => void }).onClick();
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it("el código no interpola el error (message/stack/digest/cause ni el objeto)", () => {
    const source = sourceWithoutComments(path);
    expect(source).not.toMatch(/error\s*[.?]+\s*(message|stack|digest|cause)/);
    expect(source).not.toMatch(
      /\{\s*error\s*\}|String\(\s*error|JSON\.stringify\(\s*error|`[^`]*\$\{\s*error/
    );
  });
});

describe("app/error.tsx — mensaje", () => {
  it("usa los textos genéricos exportados", () => {
    const html = renderToStaticMarkup(
      <RouteError error={technicalError()} reset={() => {}} />
    );
    expect(html).toContain(GENERIC_ERROR_TITLE);
    expect(html).toContain(GENERIC_ERROR_MESSAGE);
  });
});

// Sesión 103: identidad visual (logotipo de los ojos y mascota «Roomy»).
describe("Marca: logotipo y mascota", () => {
  it("el logotipo da el nombre real a los lectores de pantalla y el dibujo es decorativo", () => {
    const html = renderToStaticMarkup(<Nav />);
    expect(html).toContain('<span class="sr-only">Roomly</span>');
    expect(html).toMatch(/<span aria-hidden="true"[^>]*>r<svg/);
  });

  it("todas las mascotas de la portada son decorativas", () => {
    const html = renderToStaticMarkup(<HomePage />);
    const mascots = [...html.matchAll(/<svg[^>]*data-mascot="[a-z]+"[^>]*>/g)];
    expect(mascots.length).toBeGreaterThan(0);
    for (const [tag] of mascots) expect(tag).toContain('aria-hidden="true"');
  });

  it("«Based in Barcelona» va al final de la portada, no en el hero (sesión 112)", () => {
    const html = renderToStaticMarkup(<HomePage />);
    const at = html.indexOf("Based in Barcelona");
    expect(at).toBeGreaterThan(html.indexOf("¿Empezamos"));
    expect(html.match(/Based in Barcelona/g)).toHaveLength(1);
  });

  it("buscar piso y el perfil son secciones distintas (sesión 112)", () => {
    const html = renderToStaticMarkup(<HomePage />);
    const search = html.indexOf('<section id="buscar"');
    const profile = html.indexOf('<section id="perfil"');
    expect(search).toBeGreaterThan(0);
    expect(profile).toBeGreaterThan(search);
    // El buscador está en #buscar, no en el perfil.
    expect(html.indexOf('action="/barcelona/habitaciones"')).toBeGreaterThan(search);
    expect(html.indexOf('action="/barcelona/habitaciones"')).toBeLessThan(profile);
  });

  it("la portada ya no tiene la cinta de categorías del test (sesión 112)", () => {
    const html = renderToStaticMarkup(<HomePage />);
    expect(html).not.toContain("Un test para cada manía de convivencia");
    expect(html).not.toContain("data-topic=");
    expect(html).not.toContain("marquee");
  });
  it("con «reducir movimiento», las animaciones infinitas se quedan quietas", () => {
    const css = readFileSync("app/globals.css", "utf8");
    const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduced).toMatch(/animation-iteration-count:\s*1 !important/);
  });
});

// Sesión 107: la portada gana vida sin esconder contenido sin JavaScript.
describe("Portada con movimiento", () => {
  const html = renderToStaticMarkup(<HomePage />);

  it("las secciones que aparecen al hacer scroll solo se ocultan con html.js", () => {
    expect(html).toContain("data-reveal");
    const css = readFileSync("app/globals.css", "utf8");
    expect(css).toMatch(/html\.js \[data-reveal\]:not\(\.is-visible\)/);
    expect(css).not.toMatch(/^\[data-reveal\]:not\(\.is-visible\)/m);
  });

  it("las funciones de la portada son las que existen, y las demos son decorativas", () => {
    for (const title of [
      "Test de convivencia",
      "Compatibilidad explicada",
      "Match y chat",
      "Habitaciones",
      "Tranquilidad",
      "Tus datos, tuyos",
    ])
      expect(html).toContain(title);
    expect(html).toMatch(/<div aria-hidden="true" class="aurora aurora-soft">/);
  });
});

// Sesión 109: formularios y cabeceras animados, sin romper nada sin JavaScript.
describe("Formularios vivos y cabeceras", () => {
  it("PageTitle conserva el texto exacto del <h1> y la mascota es decorativa", async () => {
    const { PageTitle } = await import("@/components/ui/page-title");
    const html = renderToStaticMarkup(
      <PageTitle title="Tu perfil" mascot="camera">
        Texto
      </PageTitle>
    );
    expect(html).toMatch(/<h1[^>]*>Tu perfil<\/h1>/);
    expect(html).toMatch(/<svg aria-hidden="true"[^>]*data-mascot="camera"/);
  });

  it("las animaciones que pueden coincidir con un clic solo existen con html.js", () => {
    const css = readFileSync("app/globals.css", "utf8");
    for (const rule of [
      /html\.js \.card-in \{/,
      /html\.js \.shake \{/,
      /html\.js \.pop-in \{/,
      /html\.js input\[type="checkbox"\]:checked/,
    ])
      expect(css).toMatch(rule);
    expect(css).not.toMatch(/^\.card-in \{/m);
    expect(css).not.toMatch(/^\.shake \{/m);
  });

  it("la flecha de los desplegables no entra en el nombre accesible", () => {
    const css = readFileSync("app/globals.css", "utf8");
    expect(css).toMatch(/summary::before \{[^}]*content: "▸" \/ "";/);
  });
});
