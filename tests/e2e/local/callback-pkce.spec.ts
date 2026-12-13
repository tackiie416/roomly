import { expect, test } from "@playwright/test";
import {
  APP,
  appNav,
  completeOnboarding,
  lastMagicLink,
  loginWithMagicLink,
  pathOf,
  requestMagicLink,
  uniqueEmail,
} from "./helpers";

// /callback con PKCE real: el código solo se canjea con el code_verifier que
// guardó el navegador que pidió el enlace, y una sola vez.

test("el enlace abierto en otro navegador (sin code_verifier) no inicia sesión", async ({
  page,
  browser,
}) => {
  const email = uniqueEmail("otro-navegador");
  const link = await requestMagicLink(page, email);
  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await otherPage.goto(link);
  await otherPage.waitForURL((url) => url.pathname === "/login");
  expect(new URL(otherPage.url()).searchParams.get("error")).toBeTruthy();
  expect((await other.cookies()).some((c) => /^sb-.*-auth-token$/.test(c.name))).toBe(
    false
  );
  await otherPage.goto("/perfil");
  expect(pathOf(otherPage)).toBe("/login?next=%2Fperfil");
  await other.close();
});

test("un enlace ya usado no vuelve a servir", async ({ page, browser }) => {
  const email = uniqueEmail("reutilizado");
  await loginWithMagicLink(page, email);
  await expect(page).toHaveURL(`${APP}/bienvenida/perfil`);
  const link = await lastMagicLink(email);

  const again = await browser.newContext();
  const againPage = await again.newPage();
  await againPage.goto(link);
  await againPage.waitForURL((url) => url.pathname === "/login");
  expect(new URL(againPage.url()).searchParams.get("error")).toBeTruthy();
  await again.close();
});

test("/callback con código inventado o sin código → /login con error propio", async ({
  page,
}) => {
  for (const path of [
    "/callback?code=inventado",
    "/callback",
    "/callback?error=access_denied&error_code=otp_expired&error_description=%3Cscript%3E",
  ]) {
    await page.goto(path);
    expect(new URL(page.url()).pathname).toBe("/login");
    const error = new URL(page.url()).searchParams.get("error");
    expect(error).toMatch(/^[a-z_]+$/);
    await expect(page.locator("body")).not.toContainText("<script>");
  }
});

test("next: tras el login, un perfil completo vuelve a la ruta pedida", async ({
  page,
}) => {
  const email = uniqueEmail("next");
  await loginWithMagicLink(page, email);
  await completeOnboarding(page, "Next E1");
  await page.goto("/ajustes");
  await appNav(page).getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(`${APP}/login`);

  await page.goto("/preferencias");
  expect(pathOf(page)).toBe("/login?next=%2Fpreferencias");
  const link = await requestMagicLink(page, email, "/login?next=%2Fpreferencias");
  await page.goto(link);
  await expect(page).toHaveURL(`${APP}/preferencias`);
});

// O1 (sesión 102): un code que llega a otra ruta que no es /callback (Supabase
// vuelve a la Site URL si no acepta redirect_to) se reenvía a /callback y el
// login termina en una URL limpia.

/** Sigue el enlace del email solo hasta el redirect de Auth y devuelve el code. */
async function codeFromLink(page: import("@playwright/test").Page, link: string) {
  const response = await page.request.get(link, { maxRedirects: 0 });
  expect(response.status()).toBe(303);
  const location = new URL(response.headers()["location"]);
  expect(location.pathname).toBe("/callback");
  const code = location.searchParams.get("code");
  expect(code).toBeTruthy();
  return code as string;
}

const hasAuthParams = (url: string) => {
  const params = new URL(url).searchParams;
  return ["code", "error_code", "error_description"].some((name) => params.has(name));
};

test("O1: /explorar?code= se canjea en /callback y termina sin code", async ({
  page,
  context,
}) => {
  const email = uniqueEmail("o1-explorar");
  const link = await requestMagicLink(page, email);
  const code = await codeFromLink(page, link);

  await page.goto(`/explorar?code=${encodeURIComponent(code)}`);
  await expect(page).toHaveURL(`${APP}/bienvenida/perfil`);
  expect(hasAuthParams(page.url())).toBe(false);
  expect((await context.cookies()).some((c) => /^sb-.*-auth-token$/.test(c.name))).toBe(
    true
  );
});

test("O1: /?code= (Site URL) también termina en una URL limpia", async ({ page }) => {
  const email = uniqueEmail("o1-home");
  const link = await requestMagicLink(page, email);
  const code = await codeFromLink(page, link);

  await page.goto(`/?code=${encodeURIComponent(code)}`);
  await expect(page).toHaveURL(`${APP}/bienvenida/perfil`);
});

test("O1: sin sesión, un code inválido fuera de /callback → /login con error, sin code ni next", async ({
  page,
}) => {
  await page.goto("/explorar?code=inventado");
  await page.waitForURL((url) => url.pathname === "/login");
  expect(new URL(page.url()).searchParams.get("error")).toBe("auth_callback_failed");
  expect(hasAuthParams(page.url())).toBe(false);
  expect(page.url()).not.toContain("inventado");
});

test("O1: con sesión, un code caducado en la URL no la rompe ni deja code", async ({
  page,
}) => {
  const email = uniqueEmail("o1-sesion");
  await loginWithMagicLink(page, email);
  await expect(page).toHaveURL(`${APP}/bienvenida/perfil`);

  await page.goto("/explorar?code=inventado");
  await expect(page).toHaveURL(`${APP}/bienvenida/perfil`);
  expect(hasAuthParams(page.url())).toBe(false);
});
