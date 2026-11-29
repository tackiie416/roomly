import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Sesión 89 — la propuesta de netlify.toml (docs/NETLIFY_PREVIEWS.md) no está
// activa y, tal como está, deja los previews cerrados (el build falla).
// Si el propietario la activa (copia a la raíz), este test se actualiza en el
// mismo PR.

const PROPOSAL = "docs/netlify/netlify.toml.proposed";

function activeBlock(text: string, context: string): string {
  const lines = text.split("\n").filter((line) => !line.trimStart().startsWith("#"));
  const start = lines.findIndex((line) => line.trim() === `[context.${context}]`);
  if (start < 0) return "";
  const end = lines.findIndex((line, i) => i > start && line.trim().startsWith("["));
  return lines.slice(start, end < 0 ? undefined : end).join("\n");
}

describe("propuesta de netlify.toml", () => {
  const text = readFileSync(PROPOSAL, "utf8");

  it("no está en la raíz: activarla es una decisión del propietario", () => {
    expect(existsSync("netlify.toml")).toBe(false);
  });

  it.each(["deploy-preview", "branch-deploy"])(
    "el contexto %s falla a propósito (opción A)",
    (context) => {
      const block = activeBlock(text, context);
      expect(block).toMatch(/command\s*=.*exit 1/);
      expect(block).not.toContain("npm run build");
    }
  );

  it("la opción B usa la guarda de previews antes del build", () => {
    expect(text).toContain(
      "node scripts/deploy-config-check.mjs --target=auto && npm run build"
    );
  });
});
