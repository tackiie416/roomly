import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("@/app/actions/compatibility", () => ({ submitQuestionnaire: async () => ({}) }));

import { QuestionnaireForm } from "@/components/questionnaire/questionnaire-form";
import { getCurrentQuestionnaire } from "@/lib/matching/questionnaire";

// Backlog de la Fase 3 (sesión 81): señalar las preguntas sin responder, con
// un enlace a la primera (ancla normal, sin JavaScript).

const QUESTIONS = getCurrentQuestionnaire().questions;
const render = (initialValues: Record<string, string>) =>
  renderToStaticMarkup(
    <QuestionnaireForm
      questions={QUESTIONS}
      initialValues={initialValues}
      submitLabel="Guardar respuestas"
      exitHref="/perfil"
    />
  );
const count = (html: string) => html.match(/data-testid="unanswered"/g)?.length ?? 0;

describe("preguntas sin responder", () => {
  it("sin ninguna respuesta no se señala nada (test sin empezar)", () => {
    const html = render({});
    expect(count(html)).toBe(0);
    expect(html).not.toContain('data-testid="unanswered-summary"');
  });

  it("con respuestas a medias, se señalan las que faltan y se enlaza la primera", () => {
    const initial = Object.fromEntries(QUESTIONS.slice(0, 3).map((q) => [q.id, "1"]));
    const html = render(initial);
    expect(count(html)).toBe(QUESTIONS.length - 3);
    expect(html).toContain(`Te quedan ${QUESTIONS.length - 3} preguntas sin responder`);
    // Sesión 106: el enlace lleva a la pantalla de esa pregunta.
    expect(html).toContain(`href="#q-${QUESTIONS[3].id}-screen"`);
    expect(html).toContain(`id="q-${QUESTIONS[3].id}-screen"`);
    expect(html).toContain(`id="q-${QUESTIONS[3].id}"`);
  });

  it("con una sola pendiente, en singular; completo, nada", () => {
    const allButLast = Object.fromEntries(QUESTIONS.slice(0, -1).map((q) => [q.id, "1"]));
    expect(render(allButLast)).toContain("Te queda 1 pregunta sin responder");
    const all = Object.fromEntries(QUESTIONS.map((q) => [q.id, "1"]));
    expect(count(render(all))).toBe(0);
  });
});

// Sesión 106: a pantalla completa, una pregunta por pantalla.
describe("test a pantalla completa", () => {
  const html = render({});

  it("una pantalla por pregunta, más la presentación y la final, con scroll-snap", () => {
    const screens = html.match(/<section[^>]*snap-start/g) ?? [];
    expect(screens).toHaveLength(QUESTIONS.length + 2);
    expect(html).toMatch(
      /data-testid="test-screens"[^>]*snap-mandatory|snap-mandatory[^>]*data-testid="test-screens"/
    );
  });

  it("sigue siendo un formulario con radios reales para todas las preguntas", () => {
    for (const q of QUESTIONS) expect(html).toContain(`name="${q.id}"`);
    expect(html.match(/<form/g)).toHaveLength(1);
  });

  it("guardar a medias y salir, con nombres distintos del botón final", () => {
    expect(html).toContain("Guardar y seguir luego");
    expect(html).toContain("Guardar respuestas");
    expect(html).toMatch(/href="\/perfil"[^>]*>[\s\S]*Salir del test sin guardar/);
  });
});
