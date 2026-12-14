import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Icon, ICON_NAMES } from "@/components/ui/icon";
import { NeighborhoodCover } from "@/components/rooms/neighborhood-cover";
import { OnboardingShell } from "@/components/onboarding/onboarding-shell";

/** Sesión 111: rediseño sin emojis de teclado, iconos y portadas propias. */

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}]/u;

describe("sin emojis de teclado en la interfaz", () => {
  it("app/ y components/ no contienen emojis", () => {
    const offenders = [...files("app"), ...files("components")]
      .filter((path) => /\.(tsx?|css)$/.test(path))
      .filter((path) => EMOJI.test(readFileSync(path, "utf8")));
    expect(offenders).toEqual([]);
  });
});

describe("iconos y portadas: siempre decorativos", () => {
  it("cada icono es un SVG aria-hidden y sin foco", () => {
    for (const name of ICON_NAMES) {
      const html = renderToStaticMarkup(<Icon name={name} />);
      expect(html).toContain('aria-hidden="true"');
      expect(html).toContain('focusable="false"');
      expect(html).toContain(`data-icon="${name}"`);
    }
  });

  it("la portada de un barrio es decorativa, estable y sin imágenes externas", () => {
    const a = renderToStaticMarkup(<NeighborhoodCover name="Gràcia" />);
    expect(a).toContain('aria-hidden="true"');
    expect(a).not.toMatch(/<image|href="http/);
    expect(renderToStaticMarkup(<NeighborhoodCover name="Gràcia" />)).toBe(a);
    expect(renderToStaticMarkup(<NeighborhoodCover name="Sants" />)).not.toBe(a);
  });
});

describe("marco del onboarding", () => {
  it("marca el paso actual y el progreso", () => {
    const html = renderToStaticMarkup(
      <OnboardingShell step={1} title="Tu casa ideal" mascot="key" description="x">
        <p>formulario</p>
      </OnboardingShell>
    );
    expect(html).toContain("Paso 2 de 3");
    expect(html).toContain('aria-valuenow="67"');
    expect(html).toMatch(/<li aria-current="step"[^>]*>[\s\S]*?Tu casa ideal/);
    expect(html).toContain("(hecho)");
    expect(html.match(/<h1/g)).toHaveLength(1);
  });
});
