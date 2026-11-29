import { describe, expect, it } from "vitest";
import {
  checkDeployConfig,
  detectDeployTarget,
} from "../../scripts/deploy-config-check.mjs";

// Sesión 89 — reglas de los Deploy Previews (docs/NETLIFY_PREVIEWS.md).
// Valores ficticios; nada se conecta a ningún servicio.

const PREVIEW_REF = "pppppppppppppppppppp";
const PROD_REF = "qqqqqqqqqqqqqqqqqqqq";
const jwt = (payload: Record<string, unknown>) =>
  [
    Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url"),
    Buffer.from(JSON.stringify(payload)).toString("base64url"),
    "firma-ficticia",
  ].join(".");

const preview = (env: Record<string, string | undefined>) =>
  checkDeployConfig(env, { target: "preview" as "staging" });

const WITH_BACKEND = {
  NEXT_PUBLIC_SUPABASE_URL: `https://${PREVIEW_REF}.supabase.co`,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: jwt({ role: "anon", ref: PREVIEW_REF }),
  PREVIEW_ALLOWED_SUPABASE_REFS: PREVIEW_REF,
};

describe("checkDeployConfig, target preview", () => {
  it("sin Supabase es válido (preview sin backend), con un aviso", () => {
    const result = preview({});
    expect(result.errors).toEqual([]);
    expect(result.warnings).toHaveLength(1);
  });

  it("con un proyecto de la allow-list y su clave anon es válido", () => {
    expect(preview(WITH_BACKEND)).toEqual({ errors: [], warnings: [] });
  });

  it("sin allow-list no se puede demostrar el aislamiento", () => {
    const { errors } = preview({ ...WITH_BACKEND, PREVIEW_ALLOWED_SUPABASE_REFS: "" });
    expect(errors.join("\n")).toContain("PREVIEW_ALLOWED_SUPABASE_REFS");
  });

  it.each([
    ["el de producción", { DEPLOY_PRODUCTION_SUPABASE_REF: PREVIEW_REF }],
    ["el de staging", { DEPLOY_STAGING_SUPABASE_REF: PREVIEW_REF }],
    ["uno prohibido", { DEPLOY_FORBIDDEN_SUPABASE_REFS: "pppp" }],
  ])("rechaza el proyecto si es %s, aunque esté en la allow-list", (_, extra) => {
    const { errors } = preview({ ...WITH_BACKEND, ...extra });
    expect(errors.join("\n")).toContain("proyecto prohibido");
  });

  it("rechaza uwxb… siempre", () => {
    const ref = "uwxbaaaaaaaaaaaaaaaa";
    const { errors } = preview({
      NEXT_PUBLIC_SUPABASE_URL: `https://${ref}.supabase.co`,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: jwt({ role: "anon", ref }),
      PREVIEW_ALLOWED_SUPABASE_REFS: ref,
    });
    expect(errors.join("\n")).toContain("proyecto prohibido");
  });

  it.each([
    "SUPABASE_SERVICE_ROLE_KEY",
    "SUPABASE_VALIDATION_SERVICE_ROLE_KEY",
    "SUPABASE_VALIDATION_DB_URL",
    "STAGING_DB_URL",
    "E2E_MAILBOX_CONFIG",
  ])("rechaza %s en un preview", (name) => {
    const { errors } = preview({ ...WITH_BACKEND, [name]: "valor-ficticio" });
    expect(errors).toContain(`${name}: un preview no puede tener esta variable`);
  });

  it("rechaza una clave secreta o un JWT service_role con cualquier nombre", () => {
    const secret = jwt({ role: "service_role", ref: PREVIEW_REF });
    const { errors } = preview({
      ...WITH_BACKEND,
      OTRA: "sb_secret_ficticia",
      OCULTA: secret,
    });
    expect(errors).toHaveLength(2);
    expect(errors.join("\n")).not.toContain(secret);
    expect(errors.join("\n")).not.toContain("sb_secret_ficticia");
  });

  it("la clave anon debe ser anon y del mismo proyecto", () => {
    expect(
      preview({
        ...WITH_BACKEND,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: jwt({ role: "anon", ref: PROD_REF }),
      }).errors
    ).toEqual(["NEXT_PUBLIC_SUPABASE_ANON_KEY: es de otro proyecto de Supabase"]);
    expect(
      preview({ ...WITH_BACKEND, NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined }).errors
    ).toEqual(["NEXT_PUBLIC_SUPABASE_ANON_KEY: falta"]);
  });

  it("una URL que no es <ref>.supabase.co es un error, y una clave sin URL también", () => {
    expect(
      preview({ NEXT_PUBLIC_SUPABASE_URL: "https://db.example.com" }).errors
    ).toHaveLength(1);
    expect(preview({ NEXT_PUBLIC_SUPABASE_ANON_KEY: "x" }).errors).toHaveLength(1);
  });

  it("nunca incluye un valor ni el ref en los mensajes", () => {
    const { errors } = preview({ ...WITH_BACKEND, PREVIEW_ALLOWED_SUPABASE_REFS: "" });
    expect(errors.join("\n")).not.toContain(PREVIEW_REF);
  });
});

describe("detectDeployTarget", () => {
  it.each([
    [{}, null],
    [{ CI: "true" }, null],
    [{ NETLIFY: "true", CONTEXT: "production" }, "production"],
    [{ NETLIFY: "true", CONTEXT: "deploy-preview" }, "preview"],
    [{ NETLIFY: "true", CONTEXT: "branch-deploy" }, "preview"],
    [{ NETLIFY: "true", CONTEXT: "otro" }, "preview"],
    [{ NETLIFY: "true" }, "preview"],
    [{ NETLIFY: "true", CONTEXT: "dev" }, null],
    [{ VERCEL_ENV: "production" }, "production"],
    [{ VERCEL_ENV: "preview" }, "preview"],
    [{ VERCEL_ENV: "development" }, null],
  ])("%o → %s", (env, expected) => {
    expect(detectDeployTarget(env)).toBe(expected);
  });
});
