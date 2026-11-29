import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Sesiones 89 y 90 — Deploy Previews de Netlify (docs/NETLIFY_PREVIEWS.md).
// Opción A adoptada por el propietario el 2026-11-29: el netlify.toml de la
// raíz hace fallar a propósito los previews y las branch deploys, y no toca
// producción. La propuesta (docs/netlify/) conserva la opción B.

function activeLines(text: string): string[] {
  return text.split("\n").filter((line) => !line.trimStart().startsWith("#"));
}

function activeBlock(text: string, context: string): string {
  const lines = activeLines(text);
  const start = lines.findIndex((line) => line.trim() === `[context.${context}]`);
  if (start < 0) return "";
  const end = lines.findIndex((line, i) => i > start && line.trim().startsWith("["));
  return lines.slice(start, end < 0 ? undefined : end).join("\n");
}

describe("netlify.toml de la raíz (opción A)", () => {
  const text = readFileSync("netlify.toml", "utf8");

  it.each(["deploy-preview", "branch-deploy"])(
    "el contexto %s falla a propósito y no construye la app",
    (context) => {
      const block = activeBlock(text, context);
      expect(block).toMatch(/command\s*=.*exit 1/);
      expect(block).not.toContain("npm run build");
    }
  );

  it("no cambia producción: sin [build] ni [context.production]", () => {
    const sections = activeLines(text)
      .map((line) => line.trim())
      .filter((line) => line.startsWith("["));
    expect(sections).toEqual(["[context.deploy-preview]", "[context.branch-deploy]"]);
  });

  it("no lleva variables de entorno ni valores", () => {
    expect(activeLines(text).join("\n")).not.toMatch(/environment|SUPABASE|KEY/i);
  });
});

describe("propuesta de netlify.toml (docs/netlify/)", () => {
  const text = readFileSync("docs/netlify/netlify.toml.proposed", "utf8");

  it.each(["deploy-preview", "branch-deploy"])(
    "la opción A de la propuesta coincide: %s falla",
    (context) => {
      expect(activeBlock(text, context)).toMatch(/command\s*=.*exit 1/);
    }
  );

  it("la opción B usa la guarda de previews antes del build", () => {
    expect(text).toContain(
      "node scripts/deploy-config-check.mjs --target=auto && npm run build"
    );
  });
});
