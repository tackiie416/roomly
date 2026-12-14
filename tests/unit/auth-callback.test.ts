import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { createFakeSupabase } from "./helpers/fake-supabase";
import { TEST_USER, respondAs, type ProfileFixture } from "./helpers/profile-rows";
import { NEXT_COOKIE_NAME } from "@/lib/auth/next-cookie";

const serverMock = vi.hoisted(() => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: serverMock.createClient }));

const ORIGIN = "http://localhost:3000";
const RAW_SUPABASE = "Email link is invalid or has expired <script>";

async function callback(query: string, cookie?: string) {
  const { GET } = await import("@/app/(auth)/callback/route");
  const headers = cookie ? { cookie: `${NEXT_COOKIE_NAME}=${cookie}` } : undefined;
  const response = await GET(new NextRequest(`${ORIGIN}/callback${query}`, { headers }));
  // Destino sin query: página 200 con `Refresh` (sesión 110, Netlify); con
  // query: 307 con `Location`. `location` es el destino en los dos casos.
  const refresh = response.headers.get("refresh");
  const refreshTarget = refresh?.match(/^0;url=(.+)$/)?.[1];
  return {
    status: response.status,
    location:
      response.headers.get("location") ??
      (refreshTarget ? new URL(refreshTarget, ORIGIN).href : null),
    redirectHeader: response.headers.get("location"),
    refresh,
    body: response.status === 200 ? await response.text() : "",
    setCookie: response.headers.get("set-cookie") ?? "",
  };
}

function stubSupabase(
  fixture: ProfileFixture,
  exchangeError?: { code?: string; message?: string },
  userId: string | null = exchangeError ? null : TEST_USER
) {
  const fake = createFakeSupabase({
    userId,
    respond: respondAs(fixture),
    exchangeError,
  });
  serverMock.createClient.mockResolvedValue(fake.client);
  return fake;
}

const cookieCleared = (setCookie: string) =>
  setCookie.includes(`${NEXT_COOKIE_NAME}=;`) && /Max-Age=0/i.test(setCookie);

beforeEach(() => {
  serverMock.createClient.mockReset();
});

describe("callback — canje correcto", () => {
  it.each([
    ["no_profile", `${ORIGIN}/bienvenida/perfil`],
    ["incomplete", `${ORIGIN}/bienvenida/preferencias`],
    ["complete", `${ORIGIN}/explorar`],
    ["deleted", `${ORIGIN}/cuenta-desactivada`],
  ] as const)("%s → %s", async (fixture, expected) => {
    const fake = stubSupabase(fixture);
    const result = await callback("?code=abc");
    expect(result.status).toBe(200);
    expect(result.redirectHeader).toBeNull();
    expect(result.location).toBe(expected);
    expect(fake.authCalls).toEqual([
      { method: "exchangeCodeForSession", argument: "abc" },
    ]);
  });

  it("complete usa el next de la cookie y la elimina", async () => {
    stubSupabase("complete");
    const result = await callback("?code=abc", encodeURIComponent("/ajustes?tab=cuenta"));
    expect(result.location).toBe(`${ORIGIN}/ajustes?tab=cuenta`);
    expect(cookieCleared(result.setCookie)).toBe(true);
  });

  it("la cookie se elimina aunque el estado no permita usar next", async () => {
    stubSupabase("no_profile");
    const result = await callback("?code=abc", encodeURIComponent("/ajustes"));
    expect(result.location).toBe(`${ORIGIN}/bienvenida/perfil`);
    expect(cookieCleared(result.setCookie)).toBe(true);
  });

  it("vuelve a sanear la cookie: un next malicioso o excluido → /explorar", async () => {
    for (const next of [
      "https://evil.com",
      "//evil.com",
      "/login",
      "/cuenta-desactivada",
    ]) {
      stubSupabase("complete");
      const result = await callback("?code=abc", encodeURIComponent(next));
      expect(result.location).toBe(`${ORIGIN}/explorar`);
    }
  });

  it("un next con code (O1) termina en una ruta limpia, sin el código antiguo", async () => {
    stubSupabase("complete");
    const result = await callback(
      "?code=abc",
      encodeURIComponent("/explorar?code=codigo-antiguo")
    );
    expect(result.location).toBe(`${ORIGIN}/explorar`);
  });

  it("ignora next en la query (solo se acepta por cookie)", async () => {
    stubSupabase("complete");
    const result = await callback("?code=abc&next=%2Fajustes");
    expect(result.location).toBe(`${ORIGIN}/explorar`);
  });
});

describe("callback — errores", () => {
  it("sin code → auth_callback_failed, sin llamar a Supabase", async () => {
    const result = await callback("");
    expect(result.location).toBe(`${ORIGIN}/login?error=auth_callback_failed`);
    expect(serverMock.createClient).not.toHaveBeenCalled();
    expect(cookieCleared(result.setCookie)).toBe(true);
  });

  it("canje fallido (code inválido) → auth_callback_failed", async () => {
    stubSupabase("complete", { code: "bad_code_verifier", message: RAW_SUPABASE });
    const result = await callback("?code=invalido");
    expect(result.location).toBe(`${ORIGIN}/login?error=auth_callback_failed`);
  });

  it("canje fallido por enlace caducado → link_expired", async () => {
    stubSupabase("complete", { code: "otp_expired", message: RAW_SUPABASE });
    expect((await callback("?code=viejo")).location).toBe(
      `${ORIGIN}/login?error=link_expired`
    );
  });

  it("?error= de Supabase → auth_callback_failed, sin canjear", async () => {
    const fake = stubSupabase("complete", undefined, null);
    const result = await callback(
      `?error=access_denied&error_description=${encodeURIComponent(RAW_SUPABASE)}`
    );
    expect(result.location).toBe(`${ORIGIN}/login?error=auth_callback_failed`);
    expect(fake.authCalls.map((c) => c.method)).not.toContain("exchangeCodeForSession");
  });

  it("?error_code=otp_expired → link_expired", async () => {
    stubSupabase("complete", undefined, null);
    const result = await callback(
      `?error=access_denied&error_code=otp_expired&error_description=${encodeURIComponent(RAW_SUPABASE)}`
    );
    expect(result.location).toBe(`${ORIGIN}/login?error=link_expired`);
  });

  it("nunca reenvía error_description ni texto de Supabase", async () => {
    stubSupabase("complete", { code: "otp_expired", message: RAW_SUPABASE });
    for (const query of [
      `?error=x&error_description=${encodeURIComponent(RAW_SUPABASE)}`,
      "?code=viejo",
    ]) {
      const { location } = await callback(query);
      expect(location).not.toMatch(/description|expired%20|script|invalid/i);
    }
  });

  it("al volver a /login conserva el next de la cookie para el siguiente intento", async () => {
    stubSupabase("complete", { code: "otp_expired" });
    const result = await callback("?code=viejo", encodeURIComponent("/ajustes"));
    expect(result.location).toBe(`${ORIGIN}/login?error=link_expired&next=%2Fajustes`);
    expect(cookieCleared(result.setCookie)).toBe(true);
  });

  it("si el estado del perfil no se puede leer → auth_callback_failed", async () => {
    const fake = createFakeSupabase({
      userId: TEST_USER,
      respond: () => ({ data: null, error: { code: "XX000", message: RAW_SUPABASE } }),
    });
    serverMock.createClient.mockResolvedValue(fake.client);
    expect((await callback("?code=abc")).location).toBe(
      `${ORIGIN}/login?error=auth_callback_failed`
    );
  });
});

describe("callback — canje fallido con una sesión ya iniciada (sesión 110)", () => {
  it.each([
    ["complete", `${ORIGIN}/explorar`],
    ["no_profile", `${ORIGIN}/bienvenida/perfil`],
    ["incomplete", `${ORIGIN}/bienvenida/preferencias`],
    ["deleted", `${ORIGIN}/cuenta-desactivada`],
  ] as const)("%s → %s, sin ?error", async (fixture, expected) => {
    stubSupabase(
      fixture,
      { code: "bad_code_verifier", message: RAW_SUPABASE },
      TEST_USER
    );
    const result = await callback("?code=usado");
    expect(result.status).toBe(200);
    expect(result.location).toBe(expected);
    expect(result.location).not.toMatch(/error|code=/);
  });

  it("respeta el next de la cookie y la elimina", async () => {
    stubSupabase("complete", { code: "otp_expired" }, TEST_USER);
    const result = await callback("?code=usado", encodeURIComponent("/ajustes"));
    expect(result.location).toBe(`${ORIGIN}/ajustes`);
    expect(cookieCleared(result.setCookie)).toBe(true);
  });

  it("sin sesión, el canje fallido sigue llevando a /login con el aviso", async () => {
    stubSupabase("complete", { code: "bad_code_verifier" }, null);
    expect((await callback("?code=usado")).location).toBe(
      `${ORIGIN}/login?error=auth_callback_failed`
    );
  });

  it("un ?error=/otp_expired de Supabase con sesión ya iniciada → destino, sin canjear", async () => {
    const fake = stubSupabase("complete", undefined, TEST_USER);
    const result = await callback(
      `?error=access_denied&error_code=otp_expired&error_description=${encodeURIComponent(RAW_SUPABASE)}`
    );
    expect(result.location).toBe(`${ORIGIN}/explorar`);
    expect(fake.authCalls.map((c) => c.method)).not.toContain("exchangeCodeForSession");
  });
});

describe("callback — destino sin query sin 3xx (sesión 110, Netlify)", () => {
  it("con query (/login?error=…) sigue siendo un 307 con Location", async () => {
    stubSupabase("complete", { code: "bad_code_verifier" }, null);
    const result = await callback("?code=x");
    expect(result.status).toBe(307);
    expect(result.redirectHeader).toBe(`${ORIGIN}/login?error=auth_callback_failed`);
    expect(result.refresh).toBeNull();
  });

  it("sin query: 200 con Refresh, meta refresh y enlace, sin caché ni Referer", async () => {
    stubSupabase("complete");
    const { GET } = await import("@/app/(auth)/callback/route");
    const response = await GET(new NextRequest(`${ORIGIN}/callback?code=abc`));
    expect(response.status).toBe(200);
    expect(response.headers.get("refresh")).toBe("0;url=/explorar");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");
    const html = await response.text();
    expect(html).toContain('<meta http-equiv="refresh" content="0;url=/explorar">');
    expect(html).toContain('<a href="/explorar">');
    expect(html).not.toContain("abc");
  });

  it("un next con query de la cookie sigue con 307 (Netlify no la toca)", async () => {
    stubSupabase("complete");
    const result = await callback("?code=abc", encodeURIComponent("/ajustes?tab=cuenta"));
    expect(result.status).toBe(307);
    expect(result.redirectHeader).toBe(`${ORIGIN}/ajustes?tab=cuenta`);
  });
});
