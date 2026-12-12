import { expect, test } from "@playwright/test";
import {
  APP,
  completeOnboarding,
  loginWithMagicLink,
  uniqueEmail,
  userState,
} from "./helpers";

// Sesión 100 (lote UX, fase 1): buscador de barrios (UX-4, mejora progresiva),
// fechas de mudanza no anteriores a hoy (UX-3) y tema claro también con el
// sistema en oscuro (UX-1, revisado en la sesión 101).
test.describe.configure({ mode: "serial" });

const GRACIA = "55555555-5555-4555-8555-555555555555";
const SANTS = "66666666-6666-4666-8666-666666666666";

const isoDay = (offsetDays: number) =>
  new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10);

async function reachPreferences(page: import("@playwright/test").Page, email: string) {
  await loginWithMagicLink(page, email);
  await expect(page).toHaveURL(`${APP}/bienvenida/perfil`);
  await page.locator("#full_name").fill("Prueba UX");
  await page.locator("#date_of_birth").fill("2001-03-15");
  await page.getByLabel("Busco habitación").check();
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page).toHaveURL(`${APP}/bienvenida/preferencias`);
  await page.locator("#city_id").selectOption({ label: "Barcelona" });
}

test("buscador de barrios: filtra sin tildes y una casilla oculta y marcada se guarda", async ({
  page,
}) => {
  const email = uniqueEmail("barrios");
  await reachPreferences(page, email);

  const search = page.getByRole("searchbox", { name: "Buscar barrio" });
  await expect(search).toBeVisible();
  const gracia = page.getByRole("checkbox", { name: "Gràcia" });
  const sants = page.getByRole("checkbox", { name: "Sants" });

  // Sin tildes encuentra «Gràcia» y oculta el resto.
  await search.fill("gracia");
  await expect(gracia).toBeVisible();
  await expect(sants).toBeHidden();
  await gracia.check();
  await expect(page.getByText("1 barrio elegido.")).toBeVisible();

  // Sin coincidencias: aviso, y el barrio elegido sigue marcado aunque se oculte.
  await search.fill("zzz");
  await expect(page.getByText("Ningún barrio coincide.", { exact: false })).toBeVisible();
  await expect(gracia).toBeHidden();

  // Sesión 101: Enter en el buscador no envía el formulario (antes terminaba
  // el onboarding y llevaba a /test).
  await search.fill("gracia");
  await search.press("Enter");
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(`${APP}/bienvenida/preferencias`);
  expect((await userState(email)).preferences).toBeNull();

  await page.getByRole("button", { name: "Terminar" }).click();
  await expect(page).toHaveURL(`${APP}/test`);
  const state = await userState(email);
  expect(state.preferences?.preferred_neighborhood_ids).toEqual([GRACIA]);
  expect(state.preferences?.preferred_neighborhood_ids).not.toContain(SANTS);
});

test("fechas de mudanza: el calendario empieza hoy y el servidor rechaza una fecha pasada", async ({
  page,
}) => {
  const email = uniqueEmail("fechas");
  await reachPreferences(page, email);

  const moveIn = page.locator("#move_in_date");
  await expect(moveIn).toHaveAttribute("min", isoDay(0));

  // El navegador marca como inválida una fecha anterior a `min`.
  await moveIn.fill(isoDay(-1));
  expect(
    await moveIn.evaluate((el) => (el as HTMLInputElement).validity.rangeUnderflow)
  ).toBe(true);

  // Sin la ayuda del navegador (p. ej. un cliente que la ignore), decide el
  // servidor: mensaje en el campo y nada guardado.
  await moveIn.evaluate((el) => el.removeAttribute("min"));
  await page.getByRole("button", { name: "Terminar" }).click();
  await expect(
    page.getByText("La fecha de entrada no puede ser anterior a hoy")
  ).toBeVisible();
  await expect(page).toHaveURL(`${APP}/bienvenida/preferencias`);
  expect((await userState(email)).profile?.onboarding_completed_at ?? null).toBeNull();

  // Con una fecha futura, el onboarding termina.
  await page.locator("#move_in_date").fill(isoDay(20));
  await page.getByRole("button", { name: "Terminar" }).click();
  await expect(page).toHaveURL(`${APP}/test`);
  expect((await userState(email)).preferences?.move_in_date).toBe(isoDay(20));
});

test("tema claro siempre: con el sistema en oscuro, la página y sus controles siguen claros", async ({
  page,
}) => {
  // Sesión 101 (UX-6): el propietario descartó el modo oscuro («no negro
  // plasma»). `color-scheme: light` mantiene claros también los controles
  // nativos (lista de un <select>, calendario).
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/login");
  const { scheme, background } = await page.evaluate(() => ({
    scheme: getComputedStyle(document.documentElement).colorScheme,
    background: getComputedStyle(document.body).backgroundColor,
  }));
  expect(scheme).toBe("light");
  expect(background).toBe("rgb(244, 247, 252)");
});

// Sesión 100: con el perfil completo, volver a entrar llevaba a la portada
// pública, sin enlaces a la app (caso B6 de staging). Ahora va a /explorar,
// que a su vez lleva a /test mientras falte el cuestionario.
test("volver a entrar con el perfil completo lleva a la app, no a la portada", async ({
  page,
  context,
}) => {
  const email = uniqueEmail("reentrada");
  await loginWithMagicLink(page, email);
  await completeOnboarding(page, "Reentrada E1");

  await context.clearCookies();
  await loginWithMagicLink(page, email);
  await expect(page).toHaveURL(`${APP}/test`);

  // Con sesión, /login tampoco deja en la portada.
  await page.goto("/login");
  await expect(page).toHaveURL(`${APP}/test`);
});
