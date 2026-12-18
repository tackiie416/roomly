import { expect, test } from "@playwright/test";
import {
  APP,
  completeOnboarding,
  loginWithMagicLink,
  pathOf,
  requestMagicLink,
  uniqueEmail,
} from "./helpers";

/**
 * O1: si Supabase Auth devolviera el `code` a una ruta que no es `/callback`
 * (p. ej. `/explorar?code=...`, por la configuración remota de Auth), el proxy
 * lo reconduce: sin sesión, al endpoint de canje; con sesión, limpiando la URL.
 * En ningún caso la URL final debe conservar `code`.
 *
 * Se simula el destino equivocado interceptant UNA vez la navegación a
 * `/callback` que produce el enlace y reescribiéndola a `/explorar`, como si la
 * hubiera emitido Auth. El reenvío del proxy vuelve a `/callback`, que esta
 * segunda vez sí se deja pasar y canjea el código.
 */

test("sin sesión: un code que aterriza en /explorar se canjea y la URL final no lleva code", async ({
  page,
}) => {
  const email = uniqueEmail("stray-sin-sesion");

  let rewritten = false;
  await page.route(
    (url) => url.origin === APP && url.pathname === "/callback",
    async (route) => {
      if (rewritten) return route.continue();
      rewritten = true;
      const search = new URL(route.request().url()).search;
      // Como si Auth remoto hubiera devuelto a /explorar en lugar de /callback.
      await route.fulfill({ status: 302, headers: { location: `/explorar${search}` } });
    }
  );

  const link = await requestMagicLink(page, email);
  await page.goto(link);

  // Un usuario nuevo termina en el onboarding, con la URL ya limpia.
  await page.waitForURL((url) => url.pathname === "/bienvenida/perfil");
  expect(new URL(page.url()).searchParams.get("code")).toBeNull();
  expect(pathOf(page)).toBe("/bienvenida/perfil");

  // La sesión quedó establecida (cookie de Supabase presente).
  const hasSession = (await page.context().cookies()).some((c) =>
    /^sb-.*-auth-token/.test(c.name)
  );
  expect(hasSession).toBe(true);
});

test("con sesión: un code viejo sobre una ruta protegida se limpia sin expulsar al usuario", async ({
  page,
}) => {
  const email = uniqueEmail("stray-con-sesion");
  await loginWithMagicLink(page, email);
  await completeOnboarding(page, "Stray E1");

  // Vuelve a una URL con un code ya consumido, más un parámetro propio.
  await page.goto("/perfil?code=codigo-viejo&foo=bar");

  // No se reintenta el canje ni se expulsa a /login: solo se limpia la URL.
  await page.waitForURL((url) => url.pathname === "/perfil");
  expect(pathOf(page)).toBe("/perfil?foo=bar");
  expect(new URL(page.url()).searchParams.get("code")).toBeNull();
});
