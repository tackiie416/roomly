import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * `proxy.ts` solo refresca la sesión y bloquea a anónimos en las rutas
 * protegidas. Nunca consulta la base de datos: el cliente simulado lanza un
 * error si alguien llama a `from()` o `rpc()`.
 */

const ssrMock = vi.hoisted(() => ({ user: null as { id: string } | null, dbCalls: 0 }));

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: { getUser: async () => ({ data: { user: ssrMock.user }, error: null }) },
    from: () => {
      ssrMock.dbCalls += 1;
      throw new Error("proxy.ts no debe consultar la base de datos");
    },
    rpc: () => {
      ssrMock.dbCalls += 1;
      throw new Error("proxy.ts no debe consultar la base de datos");
    },
  }),
}));

const ORIGIN = "http://localhost:3000";

async function hit(path: string) {
  const { proxy } = await import("@/proxy");
  const response = await proxy(new NextRequest(`${ORIGIN}${path}`));
  return { status: response.status, location: response.headers.get("location") };
}

beforeEach(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "clave-publica-de-prueba";
  ssrMock.user = null;
  ssrMock.dbCalls = 0;
});

describe("proxy — sin sesión", () => {
  it.each([
    ["/admin", "/login?next=%2Fadmin"],
    ["/admin/usuarios", "/login?next=%2Fadmin%2Fusuarios"],
    ["/perfil", "/login?next=%2Fperfil"],
    ["/preferencias", "/login?next=%2Fpreferencias"],
    ["/ajustes?tab=cuenta", "/login?next=%2Fajustes%3Ftab%3Dcuenta"],
    ["/bienvenida/perfil", "/login"],
    ["/bienvenida/preferencias", "/login"],
    ["/cuenta-desactivada", "/login"],
    ["/test", "/login?next=%2Ftest"],
    ["/explorar?pagina=2", "/login?next=%2Fexplorar%3Fpagina%3D2"],
  ])("%s → %s", async (path, expected) => {
    const result = await hit(path);
    expect(result.status).toBe(307);
    expect(result.location).toBe(`${ORIGIN}${expected}`);
  });

  it.each([
    "/",
    "/login",
    "/callback?code=x",
    "/registro",
    "/administracion",
    "/testimonios",
  ])("%s es pública (sin redirección)", async (path) => {
    const result = await hit(path);
    expect(result.status).toBe(200);
    expect(result.location).toBeNull();
  });
});

describe("proxy — con sesión", () => {
  it("deja pasar las rutas protegidas: el estado del perfil lo deciden los guards", async () => {
    ssrMock.user = { id: "u" };
    for (const path of [
      "/admin",
      "/perfil",
      "/bienvenida/perfil",
      "/cuenta-desactivada",
      "/test",
      "/explorar",
    ]) {
      const result = await hit(path);
      expect(result.status).toBe(200);
      expect(result.location).toBeNull();
    }
  });
});

describe("proxy — nunca consulta la base de datos", () => {
  it("ni con sesión ni sin ella", async () => {
    for (const user of [null, { id: "u" }]) {
      ssrMock.user = user;
      for (const path of ["/", "/admin", "/perfil", "/bienvenida/perfil", "/login"])
        await hit(path);
    }
    expect(ssrMock.dbCalls).toBe(0);
  });
});

describe("proxy — `code` de Auth fuera de /callback (O1)", () => {
  it("sin sesión: un code colgando se reenvía al endpoint de canje", async () => {
    const result = await hit("/explorar?code=abc123");
    expect(result.status).toBe(307);
    expect(result.location).toBe(`${ORIGIN}/callback?code=abc123`);
  });

  it("sin sesión: también desde una ruta pública como la raíz", async () => {
    const result = await hit("/?code=abc123");
    expect(result.status).toBe(307);
    expect(result.location).toBe(`${ORIGIN}/callback?code=abc123`);
  });

  it("no reconduce `error`: /login?error= es parámetro propio de la app (sin bucle)", async () => {
    // El /callback manda los canjes fallidos a /login?error=<código>. Si el
    // proxy reenviara `error` a /callback, volvería a /login: un bucle.
    const result = await hit("/login?error=enlace_invalido");
    expect(result.status).toBe(200);
    expect(result.location).toBeNull();
  });

  it("con sesión: limpia el code conservando el resto, sin recanjear", async () => {
    ssrMock.user = { id: "u" };
    const result = await hit("/explorar?code=abc123&pagina=2");
    expect(result.status).toBe(307);
    expect(result.location).toBe(`${ORIGIN}/explorar?pagina=2`);
  });

  it("con sesión: un code solo deja la ruta limpia", async () => {
    ssrMock.user = { id: "u" };
    const result = await hit("/explorar?code=abc123");
    expect(result.status).toBe(307);
    expect(result.location).toBe(`${ORIGIN}/explorar`);
  });

  it("/callback con code se deja pasar (lo canjea la ruta), con o sin sesión", async () => {
    expect((await hit("/callback?code=x")).status).toBe(200);
    ssrMock.user = { id: "u" };
    expect((await hit("/callback?code=x")).status).toBe(200);
  });

  it("no consulta la base de datos al reconducir", async () => {
    await hit("/explorar?code=abc123");
    ssrMock.user = { id: "u" };
    await hit("/explorar?code=abc123&pagina=2");
    expect(ssrMock.dbCalls).toBe(0);
  });
});

describe("proxy — foto sin JavaScript de más de 5 MB (sesión 91)", () => {
  const ROOM = "3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b";
  async function post(headers: Record<string, string>) {
    const { proxy } = await import("@/proxy");
    const response = await proxy(
      new NextRequest(`${ORIGIN}/habitaciones/${ROOM}/fotos`, { method: "POST", headers })
    );
    return { status: response.status, location: response.headers.get("location") };
  }

  it("redirige con 303 a la misma página con el aviso, sin pedir la sesión", async () => {
    ssrMock.user = { id: "u" };
    const result = await post({ "content-length": String(6 * 1024 * 1024) });
    expect(result.status).toBe(303);
    expect(result.location).toBe(
      `${ORIGIN}/habitaciones/${ROOM}/fotos?error=foto-demasiado-grande`
    );
  });

  it("con Next-Action (JavaScript) o dentro del límite, sigue el camino normal", async () => {
    ssrMock.user = { id: "u" };
    expect(
      (await post({ "content-length": String(6 * 1024 * 1024), "next-action": "x" }))
        .status
    ).toBe(200);
    expect((await post({ "content-length": String(4 * 1024 * 1024) })).status).toBe(200);
  });
});

describe("proxy — código de Auth fuera de /callback (O1, sesión 102)", () => {
  const CODE = "00000000-0000-4000-8000-000000000001";

  it.each([
    [`/explorar?code=${CODE}`],
    [`/?code=${CODE}`],
    [`/login?code=${CODE}`],
    [`/perfil?code=${CODE}`],
    [`/explorar?pagina=2&code=${CODE}`],
  ])("%s → /callback?code=… (sin sesión y con sesión)", async (path) => {
    for (const user of [null, { id: "u" }]) {
      ssrMock.user = user;
      const result = await hit(path);
      expect(result.status).toBe(307);
      expect(result.location).toBe(`${ORIGIN}/callback?code=${CODE}`);
    }
  });

  it("el código nunca acaba guardado en next ni en /login", async () => {
    const result = await hit(`/perfil?code=${CODE}`);
    expect(result.location).not.toContain("/login");
    expect(result.location).not.toContain("next");
  });

  it("solo copia code: ni next ni otros parámetros (sin open redirect)", async () => {
    for (const path of [
      `/explorar?code=${CODE}&next=https%3A%2F%2Fevil.com`,
      `/explorar?code=${CODE}&redirect_to=https%3A%2F%2Fevil.com`,
      `//evil.com/?code=${CODE}`,
    ]) {
      const result = await hit(path);
      expect(result.status).toBe(307);
      expect(result.location).toBe(`${ORIGIN}/callback?code=${CODE}`);
    }
  });

  it("error_code de Supabase → /callback?error_code=…, sin error_description", async () => {
    const result = await hit(
      "/?error=access_denied&error_code=otp_expired&error_description=%3Cscript%3E"
    );
    expect(result.status).toBe(307);
    expect(result.location).toBe(`${ORIGIN}/callback?error_code=otp_expired`);
  });

  it("un error_code raro se reduce a un valor fijo", async () => {
    const result = await hit("/?error_code=%3Cscript%3E");
    expect(result.location).toBe(`${ORIGIN}/callback?error_code=unknown`);
  });

  it("un code vacío o desmesurado no se copia (/callback responde con su error)", async () => {
    expect((await hit("/explorar?code=")).location).toBe(`${ORIGIN}/callback`);
    expect((await hit(`/explorar?code=${"a".repeat(600)}`)).location).toBe(
      `${ORIGIN}/callback`
    );
  });

  it("sin bucles: /callback?code= sigue su camino normal", async () => {
    for (const user of [null, { id: "u" }]) {
      ssrMock.user = user;
      const result = await hit(`/callback?code=${CODE}`);
      expect(result.status).toBe(200);
      expect(result.location).toBeNull();
    }
  });

  it("?error= propio de /login no se reenvía", async () => {
    const result = await hit("/login?error=auth_callback_failed&next=%2Fperfil");
    expect(result.status).toBe(200);
    expect(result.location).toBeNull();
  });

  it("solo GET y HEAD: un POST con ?code= no se toca", async () => {
    const { proxy } = await import("@/proxy");
    const response = await proxy(
      new NextRequest(`${ORIGIN}/?code=${CODE}`, { method: "POST" })
    );
    expect(response.status).toBe(200);
    const head = await proxy(
      new NextRequest(`${ORIGIN}/?code=${CODE}`, { method: "HEAD" })
    );
    expect(head.headers.get("location")).toBe(`${ORIGIN}/callback?code=${CODE}`);
  });

  it("no consulta la base de datos", async () => {
    await hit(`/explorar?code=${CODE}`);
    expect(ssrMock.dbCalls).toBe(0);
  });
});
