import { test, expect } from "@playwright/test";

/**
 * Test de humo de Foundation: confirma que la app levanta y la home
 * renderiza. Los 3 flujos E2E completos (estudiante, room provider,
 * admin) que pide docs/TESTING.md llegan cuando existan esas
 * funcionalidades — no antes.
 *
 * Desde la Fase 2.8 forma parte de E1 (tests/e2e/local, contra el Supabase
 * simulado): los flujos de estudiante están en los demás specs de esta
 * carpeta. Ejecutado en local con el Chromium preinstalado del entorno
 * cloud (PLAYWRIGHT_CHROMIUM_EXECUTABLE); en CI, job `e2e-local`.
 */
test("la home carga y muestra el nombre del producto", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: /Encuentra habitación y compañeros/ })
  ).toBeVisible();
  // Sesión 101 (UX-6): el buscador de la portada lleva a la búsqueda con el filtro.
  await page.getByLabel("Precio máximo (€/mes)").fill("600");
  await page.getByRole("button", { name: "Buscar habitaciones" }).click();
  await expect(page).toHaveURL(/\/barcelona\/habitaciones\?precio_max=600/);
  await expect(page.locator(`#precio_max`)).toHaveValue("600");
  await page.goto("/");
  // Sesión 100: sin texto de relleno y con acceso a la búsqueda pública.
  await expect(page.getByText("en construcción")).toHaveCount(0);
  await page.getByRole("link", { name: "Ver habitaciones en Barcelona" }).click();
  await expect(page).toHaveURL(/\/barcelona\/habitaciones$/);
});

test("login pide email y no ofrece Google mientras esté diferido", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Entrar en Roomly" })).toBeVisible();
  await expect(page.getByPlaceholder("tucorreo@ejemplo.com")).toBeVisible();
  // Sesión 100: el proveedor no está configurado; el botón llevaba a un error.
  await expect(page.getByRole("button", { name: "Continuar con Google" })).toHaveCount(0);
});
