import { expect, test } from "@playwright/test";
import {
  CURRENT_QUESTIONNAIRE_VERSION,
  getCurrentQuestionnaire,
} from "../../../lib/matching/questionnaire";
import {
  APP,
  answerQuestions,
  completeOnboarding,
  loginWithMagicLink,
  seedCandidate,
  uniqueEmail,
  userState,
} from "./helpers";

// Sesión 105: Instagram en el perfil, visible en «Ver perfil».
const IDS = getCurrentQuestionnaire().questions.map((q) => q.id);

test("Instagram: se guarda normalizado en /perfil y rechaza lo que no es un usuario", async ({
  page,
}) => {
  const email = uniqueEmail("instagram");
  await loginWithMagicLink(page, email);
  await completeOnboarding(page, "Insta E1");

  await page.goto("/perfil");
  const field = page.getByLabel(/Instagram/);
  await field.fill("ana perez");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.locator("#instagram_handle-error")).toBeVisible();
  expect((await userState(email)).profile?.instagram_handle ?? null).toBeNull();

  await field.fill("https://www.instagram.com/Ana.Perez_/");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Cambios guardados.")).toBeVisible();
  await expect(field).toHaveValue("ana.perez_");
  expect((await userState(email)).profile?.instagram_handle).toBe("ana.perez_");

  // Vaciarlo lo quita (el aviso de éxito ya estaba: se espera al dato).
  await field.fill("");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect
    .poll(async () => (await userState(email)).profile?.instagram_handle)
    .toBeNull();
  await expect(field).toHaveValue("");
});

test("Instagram: «Ver perfil» enlaza a instagram.com en otra pestaña", async ({
  page,
}) => {
  const ana = await seedCandidate({
    name: "Ana Insta",
    version: CURRENT_QUESTIONNAIRE_VERSION,
    questionIds: IDS,
    answer: 1,
    instagram: "ana.insta",
  });
  await loginWithMagicLink(page, uniqueEmail("ver-insta"));
  await completeOnboarding(page, "Viewer Insta");
  await answerQuestions(page, IDS, 1);
  await page.getByRole("button", { name: "Guardar respuestas" }).click();
  await expect(page).toHaveURL(`${APP}/explorar?test=completado`);

  await page.goto(`/explorar/${ana}`);
  const link = page.getByRole("link", { name: /@ana\.insta/ });
  await expect(link).toHaveAttribute("href", "https://www.instagram.com/ana.insta/");
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);
});
