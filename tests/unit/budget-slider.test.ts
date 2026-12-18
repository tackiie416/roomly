import { describe, expect, it } from "vitest";
import { budgetSummary } from "@/components/onboarding/budget-slider";

/** Sesión 116: qué significa el rango de presupuesto (texto de ayuda). */
describe("budgetSummary", () => {
  it("explica cada combinación de mínimo y máximo", () => {
    expect(budgetSummary("", "")).toMatch(/cualquier presupuesto/);
    expect(budgetSummary("400", "650")).toContain("entre 400 y 650 €");
    expect(budgetSummary("", "650")).toContain("Hasta 650 €");
    expect(budgetSummary("400", "")).toContain("Desde 400 €");
    expect(budgetSummary("700", "400")).toMatch(/menor que el mínimo/);
  });
});
