import { expect, test } from "@playwright/test";

// Sesión 87 — smoke tests de un despliegue (playwright.smoke.config.ts). Solo
// peticiones anónimas de lectura: cabeceras de seguridad, páginas públicas,
// rutas protegidas, redirects sin open redirect, 404 indistinguible y que la
// clave service_role no llegue al navegador. Nada de sesión ni escrituras.

const BASE = new URL(process.env.SMOKE_BASE_URL as string);
const HTTPS = BASE.protocol === "https:";
const PROTECTED = [
  "/perfil",
  "/preferencias",
  "/ajustes",
  "/ajustes/mis-datos",
  "/ajustes/eliminar-cuenta",
  "/test",
  "/explorar",
  "/habitaciones",
  "/matches",
  "/mensajes",
  "/admin",
  "/admin/usuarios",
];

test("la home responde con las cabeceras de seguridad", async ({ request }) => {
  const response = await request.get("/");
  expect(response.status()).toBe(200);
  const headers = response.headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["content-security-policy"]).toContain("object-src 'none'");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBeTruthy();
  expect(headers["permissions-policy"]).toBeTruthy();
  expect(headers["x-powered-by"]).toBeUndefined();
  if (HTTPS) expect(headers["strict-transport-security"]).toContain("max-age=");
});

test("páginas públicas: home, login, registro y búsqueda de Barcelona", async ({
  page,
}) => {
  for (const path of ["/", "/login", "/registro", "/barcelona/habitaciones"]) {
    const start = Date.now();
    // Basta con el HTML: lo que se comprueba es el estado, no la carga de cada recurso.
    const response = await page.goto(path, { waitUntil: "domcontentloaded" });
    expect(response?.status(), path).toBe(200);
    // Latencia a título informativo (sesión 113): no hace fallar el test.
    console.log(`tiempo ${path}: ${Date.now() - start} ms`);
  }
});

test("sin sesión, cada ruta protegida lleva al login (sin contenido privado)", async ({
  request,
}) => {
  for (const path of PROTECTED) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect([303, 307, 308], path).toContain(response.status());
    const location = new URL(response.headers().location ?? "", BASE);
    expect(location.origin, path).toBe(BASE.origin);
    expect(location.pathname, path).toBe("/login");
  }
});

test("sin open redirect: next externo no sale del dominio", async ({ request }) => {
  for (const next of ["https://evil.example", "//evil.example", "/\\evil.example"]) {
    const response = await request.get(`/callback?next=${encodeURIComponent(next)}`, {
      maxRedirects: 0,
    });
    const location = response.headers().location;
    if (location) expect(new URL(location, BASE).origin, next).toBe(BASE.origin);
  }
});

test("un anuncio inexistente es 404", async ({ request }) => {
  const response = await request.get(
    "/barcelona/habitaciones/00000000-0000-4000-8000-000000000000"
  );
  expect(response.status()).toBe(404);
});

test("la clave service_role no llega al navegador", async ({ page }) => {
  const scripts = new Set<string>();
  page.on("response", (response) => {
    if (response.url().includes("/_next/static/") && response.url().endsWith(".js"))
      scripts.add(response.url());
  });
  for (const path of ["/", "/login", "/barcelona/habitaciones"]) await page.goto(path);
  expect(scripts.size).toBeGreaterThan(0);
  for (const url of scripts) {
    const body = await (await page.request.get(url)).text();
    expect(body, url).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(body, url).not.toMatch(/sb_secret_[A-Za-z0-9_-]{10,}/);
  }
});

// Sesión 101: «huella» de la versión desplegada. Si pasa, el despliegue
// incluye el lote UX de las sesiones 100–101 (merge 0659e4a y el rediseño):
// portada con buscador, tema claro aunque el sistema esté en oscuro, sin el
// botón de Google y sin errores de consola. Solo lectura: el buscador es un
// formulario GET.
test("la versión desplegada incluye el lote UX (sesiones 100–101)", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: /Encuentra habitación y compañeros/ })
  ).toBeVisible();
  expect(
    await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)
  ).toBe("light");

  await page.getByLabel("Precio máximo (€/mes)").fill("600");
  // La URL solo cambia cuando la búsqueda empieza a responder (2–4 s en
  // staging, sesión 113): se espera la navegación a la vez que el clic. Basta
  // con que llegue la respuesta («commit»): en staging, a mano, la búsqueda
  // abre bien, pero el evento «load» no llegó en 90 s en Playwright.
  await Promise.all([
    page.waitForURL(/\/barcelona\/habitaciones\?precio_max=600/, { waitUntil: "commit" }),
    page.getByRole("button", { name: "Buscar habitaciones" }).click(),
  ]);
  await expect(page.locator("#precio_max")).toHaveValue("600");

  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Entrar en Roomly" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Google/ })).toHaveCount(0);

  expect(errors, "errores de consola").toEqual([]);
});
