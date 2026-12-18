import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  CURRENT_QUESTIONNAIRE_VERSION,
  getCurrentQuestionnaire,
} from "../../../lib/matching/questionnaire";
import {
  APP,
  completeOnboarding,
  loginWithMagicLink,
  makeAdmin,
  resetMock,
  seedCandidate,
  seedChat,
  seedOwnResponse,
  seedRoom,
  uniqueEmail,
  userState,
} from "./helpers";

// Sesión 88 — accesibilidad automática (axe-core, WCAG 2.1 A y AA) de las
// páginas principales, en escritorio y en un móvil de 375 px. Supabase
// simulado. Es una red de seguridad, no una auditoría: axe no detecta todo
// (orden de lectura, textos claros, uso solo con teclado), y eso sigue
// necesitando una revisión manual antes de la beta.

// Sesión 107: las secciones de la portada entran con una animación de
// opacidad. Medir el contraste a mitad de la animación da falsos positivos
// según la velocidad de la máquina, así que axe audita con «reducir
// movimiento»: el contenido está visible desde el principio y en su estado
// final, que es el mismo que ve cualquiera cuando la animación termina.
test.use({ reducedMotion: "reduce" });

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function expectNoViolations(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  const summary = results.violations.map(
    (v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`
  );
  expect(summary, `${label}: infracciones de axe`).toEqual([]);
  // Que axe haya evaluado algo de verdad (no una página vacía o a medio cargar).
  expect(results.passes.length, `${label}: reglas evaluadas`).toBeGreaterThan(10);
}

/** Sin scroll horizontal: nada más ancho que la ventana. */
async function expectNoHorizontalScroll(page: Page, label: string) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow, `${label}: scroll horizontal`).toBeLessThanOrEqual(0);
}

const VIEWPORTS = [
  { name: "escritorio", width: 1280, height: 800 },
  { name: "móvil", width: 375, height: 740 },
];

test.beforeEach(async () => {
  await resetMock();
});

for (const viewport of VIEWPORTS) {
  test(`páginas públicas sin infracciones de axe (${viewport.name})`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    const owner = uniqueEmail("a11y-owner");
    // La propietaria necesita perfil para que la habitación exista en el mock.
    await loginWithMagicLink(page, owner);
    await completeOnboarding(page, "Duena Accesible");
    const roomId = await seedRoom(owner, {
      title: "Habitación accesible",
      status: "active",
      complete: true,
      photos: 1,
    });
    await page.context().clearCookies();

    for (const path of [
      "/",
      "/login",
      "/barcelona/habitaciones",
      `/barcelona/habitaciones/${roomId}`,
      "/una-ruta-que-no-existe",
    ]) {
      await page.goto(`${APP}${path}`);
      if (path.endsWith(roomId))
        await expect(
          page.getByRole("heading", { name: "Habitación accesible" })
        ).toBeVisible();
      await expectNoViolations(page, path);
      await expectNoHorizontalScroll(page, path);
    }
  });

  test(`páginas con sesión sin infracciones de axe (${viewport.name})`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    const email = uniqueEmail("a11y-user");
    await loginWithMagicLink(page, email);
    await expectNoViolations(page, "/bienvenida/perfil");
    await expectNoHorizontalScroll(page, "/bienvenida/perfil");
    await completeOnboarding(page, "Persona Accesible");
    // /test a medias, como lo ve quien acaba el onboarding.
    await expectNoViolations(page, "/test (vacío)");
    // Test completado (2 es válido en todas las escalas) y un candidato, para
    // auditar /explorar con una tarjeta y no solo el estado vacío.
    const ids = getCurrentQuestionnaire().questions.map((q) => q.id);
    await seedOwnResponse(email, {
      version: CURRENT_QUESTIONNAIRE_VERSION,
      questionIds: ids,
      answer: 2,
      completed: true,
    });
    await seedCandidate({
      name: "Candidata Accesible",
      version: CURRENT_QUESTIONNAIRE_VERSION,
      questionIds: ids,
      answer: 2,
    });
    await makeAdmin(email);

    for (const path of [
      "/test",
      "/explorar",
      "/matches",
      "/mensajes",
      "/habitaciones",
      "/habitaciones/nueva",
      "/perfil",
      "/preferencias",
      "/ajustes",
      "/ajustes/bloqueos",
      "/ajustes/eliminar-cuenta",
      "/admin",
      "/admin/usuarios",
      "/admin/reportes",
      "/admin/habitaciones",
      "/admin/metricas",
    ]) {
      await page.goto(`${APP}${path}`);
      // Sin redirección: se audita la página pedida, no /login ni otra.
      await expect(page).toHaveURL(`${APP}${path}`);
      await expect(page.locator("main")).toBeVisible();
      if (path === "/explorar")
        await expect(page.getByText("Candidata").first()).toBeVisible();
      await expectNoViolations(page, path);
      await expectNoHorizontalScroll(page, path);
    }
  });
}

// Sesión 91 — las páginas de detalle (con id) que no auditaban los tests de
// arriba, en escritorio y en móvil: un chat con un mensaje largo sin espacios
// (un enlace pegado), el perfil de una candidata, la gestión de una habitación
// propia (con el aviso de foto demasiado grande), reportar, el detalle del
// admin, el registro y la cuenta eliminada.
const LONG_WORD = `https://ejemplo.invalid/${"enlace-larguisimo-sin-espacios".repeat(8)}`;
/** Un título de 90 caracteres sin espacios (dentro del límite de la app). */
const LONG_TITLE = "Habitacion".repeat(9);

for (const viewport of VIEWPORTS) {
  test(`páginas de detalle sin infracciones de axe ni scroll horizontal (${viewport.name})`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    const owner = uniqueEmail("a11y-detalle-owner");
    await loginWithMagicLink(page, owner);
    await completeOnboarding(page, "Duena Detalle");
    const othersRoom = await seedRoom(owner, {
      title: LONG_TITLE,
      status: "active",
      complete: true,
      photos: 1,
      extra: {
        description: LONG_WORD,
        house_rules: LONG_WORD,
        roommate_preferences: LONG_WORD,
      },
    });
    await page.context().clearCookies();

    for (const path of [
      "/registro",
      "/cuenta-eliminada",
      "/barcelona/habitaciones",
      `/barcelona/habitaciones/${othersRoom}`,
    ]) {
      await page.goto(`${APP}${path}`);
      await expect(page.locator("main")).toBeVisible();
      await expectNoViolations(page, path);
      await expectNoHorizontalScroll(page, path);
    }

    const email = uniqueEmail("a11y-detalle");
    await loginWithMagicLink(page, email);
    await completeOnboarding(page, "Persona Detalle");
    const ids = getCurrentQuestionnaire().questions.map((q) => q.id);
    await seedOwnResponse(email, {
      version: CURRENT_QUESTIONNAIRE_VERSION,
      questionIds: ids,
      answer: 2,
      completed: true,
    });
    const candidate = await seedCandidate({
      name: "Candidata Detalle",
      version: CURRENT_QUESTIONNAIRE_VERSION,
      questionIds: ids,
      answer: 2,
      bio: LONG_WORD,
    });
    const viewerId = (await userState(email)).profile?.id as string;
    const conversation = await seedChat(viewerId, candidate, {
      fromA: `Hola, te paso el anuncio: ${LONG_WORD}`,
      fromB: LONG_WORD,
    });
    const ownRoom = await seedRoom(email, { title: LONG_TITLE, photos: 1 });
    await makeAdmin(email);

    for (const path of [
      `/explorar/${candidate}`,
      `/mensajes/${conversation}`,
      `/habitaciones/${ownRoom}/fotos`,
      `/habitaciones/${ownRoom}/fotos?error=foto-demasiado-grande`,
      `/habitaciones/${ownRoom}/editar`,
      `/habitaciones/${ownRoom}/borrar`,
      `/reportar/${candidate}`,
      `/reportar/habitacion/${othersRoom}`,
      `/admin/usuarios/${candidate}`,
      `/admin/habitaciones/${othersRoom}`,
      "/habitaciones",
      "/admin/habitaciones",
    ]) {
      await page.goto(`${APP}${path}`);
      await expect(page, path).toHaveURL(`${APP}${path}`);
      await expect(page.locator("main")).toBeVisible();
      if (path.startsWith("/mensajes/"))
        await expect(page.getByText(LONG_WORD).first()).toBeVisible();
      if (path.includes("error=foto"))
        await expect(page.getByText("no puede superar los 4 MB")).toBeVisible();
      await expectNoViolations(page, path);
      await expectNoHorizontalScroll(page, path);
    }
  });
}

// Sesión 100: axe solo se pasaba en modo claro, y el rojo de los errores
// (`red-600`) daba 3,9:1 sobre el fondo oscuro sin que nada lo detectara.
// Sesión 101 (UX-6): ya no hay modo oscuro; esta pasada comprueba que, con el
// sistema en oscuro, la página sigue clara y sin infracciones (páginas
// públicas, el login con error y un error de campo del onboarding).
test("modo oscuro: páginas y mensajes de error sin infracciones de axe", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });

  for (const path of ["/", "/login", "/barcelona/habitaciones"]) {
    await page.goto(`${APP}${path}`);
    await expectNoViolations(page, `${path} (oscuro)`);
  }

  await page.goto(`${APP}/login?error=link_expired`);
  await expect(page.getByText("El enlace ha caducado o ya se ha usado")).toBeVisible();
  await expectNoViolations(page, "/login con error (oscuro)");

  // Error de campo del servidor: fecha de menor de edad (sin el `max` del
  // navegador, para que llegue al servidor).
  await loginWithMagicLink(page, uniqueEmail("a11y-oscuro"));
  await page.locator("#full_name").fill("Persona Oscura");
  await page.locator("#date_of_birth").evaluate((el) => el.removeAttribute("max"));
  await page.locator("#date_of_birth").fill("2015-01-01");
  await page.getByLabel("Busco habitación").check();
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.locator("#date_of_birth-error")).toHaveText(
    "Tienes que tener al menos 18 años"
  );
  await expectNoViolations(page, "/bienvenida/perfil con error (oscuro)");
});
