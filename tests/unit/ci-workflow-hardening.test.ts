import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Sesión 90 — la CI de cada PR y de master no toca ningún servicio real:
// sin secrets del repositorio, con el token en solo lectura y sin acciones
// de terceros fuera de las oficiales de GitHub.

const ci = readFileSync(".github/workflows/ci.yml", "utf8");
const code = ci
  .split("\n")
  .filter((line) => !line.trimStart().startsWith("#"))
  .join("\n");

describe("ci.yml", () => {
  it("no usa ningún secret del repositorio", () => {
    expect(code).not.toMatch(/secrets\./);
  });

  it("el token del workflow solo lee el repositorio", () => {
    expect(code).toMatch(/^permissions:\n {2}contents: read\n/m);
    expect(code).not.toMatch(/:\s*write\b/);
  });

  it("cancela ejecuciones anteriores solo en PR, nunca en master", () => {
    expect(code).toContain("group: ci-${{ github.ref }}");
    expect(code).toContain(
      "cancel-in-progress: ${{ github.event_name == 'pull_request' }}"
    );
  });

  it("solo usa acciones oficiales de GitHub (actions/*)", () => {
    const uses = [...code.matchAll(/uses:\s*([^\s]+)/g)].map((m) => m[1]);
    expect(uses.length).toBeGreaterThan(0);
    for (const action of uses) expect(action).toMatch(/^actions\/[a-z-]+@v\d+$/);
  });

  it("no se dispara con pull_request_target (código de forks con token)", () => {
    expect(code).not.toContain("pull_request_target");
  });
});
