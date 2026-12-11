import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// Las Server Actions no se ejecutan aquí: solo se renderiza el HTML inicial.
vi.mock("@/app/actions/onboarding", () => ({
  submitOnboardingProfile: async () => ({}),
  submitOnboardingPreferences: async () => ({}),
}));

import {
  NeighborhoodPicker,
  normalizeForSearch,
} from "@/components/onboarding/neighborhood-picker";
import { PreferencesForm } from "@/components/onboarding/preferences-form";
import { todayUtc } from "@/lib/validation/common";

const CITY = "3f1c6a4e-8b2d-4c1a-9e7f-2a6b5c4d3e21";
const BARRIOS = [
  { id: "n-gracia", name: "la Vila de Gràcia" },
  { id: "n-eixample", name: "l'Antiga Esquerra de l'Eixample" },
  { id: "n-sants", name: "Sants" },
];

describe("normalizeForSearch (UX-4)", () => {
  it("ignora mayúsculas y tildes", () => {
    expect(normalizeForSearch("Gràcia")).toBe("gracia");
    expect(normalizeForSearch("SANT MARTÍ")).toBe("sant marti");
    expect(normalizeForSearch("  Sarrià  ")).toBe("sarria");
  });

  it("encuentra un barrio escribiendo sin tildes", () => {
    expect(
      normalizeForSearch("la Vila de Gràcia").includes(normalizeForSearch("gracia"))
    ).toBe(true);
    expect(
      normalizeForSearch("l'Antiga Esquerra de l'Eixample").includes(
        normalizeForSearch("eixample")
      )
    ).toBe(true);
  });
});

describe("NeighborhoodPicker sin JavaScript (D7)", () => {
  const html = renderToStaticMarkup(
    <NeighborhoodPicker neighborhoods={BARRIOS} defaultSelected={["n-sants"]} />
  );

  it("muestra todas las casillas, ninguna oculta", () => {
    expect(html.match(/type="checkbox"/g)).toHaveLength(BARRIOS.length);
    expect(html).not.toMatch(/<label[^>]*hidden/);
  });

  it("todas las casillas se envían como preferred_neighborhood_ids", () => {
    expect(html.match(/name="preferred_neighborhood_ids"/g)).toHaveLength(BARRIOS.length);
  });

  it("no pinta el buscador (aparece solo con JavaScript)", () => {
    expect(html).not.toContain('type="search"');
  });

  it("conserva los barrios ya elegidos", () => {
    expect(html).toMatch(/checked=""[^>]*value="n-sants"|value="n-sants"[^>]*checked=""/);
    expect(html).not.toMatch(/value="n-gracia"[^>]*checked=""/);
  });

  it("no añade ningún campo con name distinto de preferred_neighborhood_ids", () => {
    const names = [...html.matchAll(/name="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(names)).toEqual(new Set(["preferred_neighborhood_ids"]));
  });
});

describe("PreferencesForm — fechas (UX-3)", () => {
  const html = renderToStaticMarkup(
    <PreferencesForm
      cities={[{ id: CITY, name: "Barcelona" }]}
      universities={[]}
      neighborhoods={[]}
      initialValues={{ city_id: CITY }}
    />
  );

  it("los dos inputs de fecha no ofrecen días anteriores a hoy (min)", () => {
    const today = todayUtc();
    expect(html).toMatch(
      new RegExp(
        `name="move_in_date"[^>]*min="${today}"|min="${today}"[^>]*name="move_in_date"`
      )
    );
    expect(html).toMatch(
      new RegExp(
        `name="move_out_date"[^>]*min="${today}"|min="${today}"[^>]*name="move_out_date"`
      )
    );
  });
});
