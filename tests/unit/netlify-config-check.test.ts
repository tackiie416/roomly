import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  checkNetlifyToml,
  findNestedNetlifyToml,
} from "../../scripts/netlify-config-check.mjs";

// Sesión 91 — comprobación de que la opción A de Netlify sigue activa en el
// repositorio (docs/NETLIFY_PREVIEWS.md, §4). Sin red: solo lee archivos.

const OK = `
# comentario
[context.deploy-preview]
  command = "echo 'Deploy Previews desactivados (docs/NETLIFY_PREVIEWS.md)' && exit 1"

[context.branch-deploy]
  command = "echo 'Branch deploys desactivados' && exit 1"
`;

const swap = (from: string, to: string) => OK.replace(from, to);

describe("checkNetlifyToml", () => {
  it("el netlify.toml de la raíz cumple la opción A", () => {
    expect(checkNetlifyToml(readFileSync("netlify.toml", "utf8"))).toEqual([]);
  });

  it("el ejemplo correcto no da errores", () => {
    expect(checkNetlifyToml(OK)).toEqual([]);
  });

  it.each([
    [
      "falta deploy-preview",
      OK.split("[context.branch-deploy]")[0].replace("deploy-preview", "x"),
      "falta",
    ],
    [
      "el preview construye la app",
      swap(
        "echo 'Deploy Previews desactivados (docs/NETLIFY_PREVIEWS.md)' && exit 1",
        "npm run build"
      ),
      "exit 1",
    ],
    [
      "exit 1 seguido de || true",
      swap('&& exit 1"\n\n[context.branch', '&& exit 1 || true"\n\n[context.branch'),
      "exit 1",
    ],
    [
      "exit 1 dentro de un echo",
      swap("echo 'Branch deploys desactivados' && exit 1", "echo 'exit 1'"),
      "exit 1",
    ],
    [
      "; después",
      swap("echo 'Branch deploys desactivados' && exit 1", "npm run build; exit 1"),
      "||, ;",
    ],
    [
      "construye antes de salir",
      swap("echo 'Branch deploys desactivados' && exit 1", "npm run build && exit 1"),
      "construir",
    ],
    [
      "sustitución de comandos",
      swap(
        "echo 'Branch deploys desactivados' && exit 1",
        "echo $(npm run build) && exit 1"
      ),
      "sustituciones",
    ],
    ["sección [build]", `${OK}\n[build]\n  command = "npm run build"\n`, "[build]"],
    [
      "contexto de producción",
      `${OK}\n[context.production]\n  command = "exit 1"\n`,
      "[context.production]",
    ],
    [
      "contexto de una rama",
      `${OK}\n[context.main]\n  command = "exit 1"\n`,
      "[context.main]",
    ],
    [
      "variables de entorno",
      `${OK}\n[context.deploy-preview.environment]\n  X = "1"\n`,
      "variables de entorno",
    ],
    [
      "una clave en el archivo",
      swap("Branch deploys desactivados", "SUPABASE_SERVICE_ROLE_KEY"),
      "clave",
    ],
    ["clave suelta fuera de sección", `publish = "out"\n${OK}`, "fuera de una sección"],
    [
      "otra clave en el contexto",
      swap("[context.branch-deploy]\n", '[context.branch-deploy]\n  publish = "out"\n'),
      "clave no permitida",
    ],
    [
      "dos command",
      swap(
        "[context.branch-deploy]\n",
        '[context.branch-deploy]\n  command = "exit 1"\n'
      ),
      "exactamente un command",
    ],
  ])("%s → error", (_label, text, message) => {
    const errors = checkNetlifyToml(text);
    expect(errors.join("\n")).toContain(message);
  });

  it("un # dentro de las comillas no se toma como comentario", () => {
    expect(
      checkNetlifyToml(swap("echo 'Branch deploys desactivados'", "echo 'ver #previews'"))
    ).toEqual([]);
  });
});

describe("findNestedNetlifyToml", () => {
  it("el repositorio no tiene otro netlify.toml", () => {
    expect(findNestedNetlifyToml(process.cwd())).toEqual([]);
  });

  it("detecta uno en una subcarpeta y no mira node_modules", () => {
    const root = mkdtempSync(join(tmpdir(), "netlify-check-"));
    try {
      writeFileSync(join(root, "netlify.toml"), OK);
      mkdirSync(join(root, "app"));
      writeFileSync(join(root, "app", "netlify.toml"), "[build]\n");
      mkdirSync(join(root, "node_modules", "x"), { recursive: true });
      writeFileSync(join(root, "node_modules", "x", "netlify.toml"), "");
      expect(findNestedNetlifyToml(root)).toEqual([join("app", "netlify.toml")]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
