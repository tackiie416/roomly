import { describe, expect, it } from "vitest";
import { authCodeRedirect } from "@/lib/auth/auth-code-redirect";

/**
 * Función pura que reconduce un `code` de Supabase Auth que aterriza fuera de
 * `/callback`. Sin sesión lo reenvía al endpoint de canje; con sesión limpia la
 * URL. Solo reacciona a `code` (nunca a `error`, que es parámetro propio de la
 * app). Nunca debe producir un destino externo ni un bucle.
 */

describe("authCodeRedirect — sin sesión: reenvía al canje", () => {
  it("un `code` colgando en una ruta cualquiera va a /callback con el code intacto", () => {
    expect(
      authCodeRedirect({
        pathname: "/explorar",
        search: "?code=abc123",
        method: "GET",
        hasSession: false,
      })
    ).toBe("/callback?code=abc123");
  });

  it("también en la raíz (ruta pública)", () => {
    expect(
      authCodeRedirect({
        pathname: "/",
        search: "?code=abc123",
        method: "GET",
        hasSession: false,
      })
    ).toBe("/callback?code=abc123");
  });

  it("descarta cualquier otro parámetro (solo se reenvía el code para el canje)", () => {
    expect(
      authCodeRedirect({
        pathname: "/explorar",
        search: "?code=abc123&pagina=2&orden=precio",
        method: "GET",
        hasSession: false,
      })
    ).toBe("/callback?code=abc123");
  });

  it("no elimina el code antes de canjearlo: el destino lo lleva", () => {
    const result = authCodeRedirect({
      pathname: "/matches",
      search: "?code=zzz",
      method: "GET",
      hasSession: false,
    });
    expect(result).toBe("/callback?code=zzz");
    expect(result).toContain("code=zzz");
  });
});

describe("authCodeRedirect — con sesión: limpia la URL sin recanjear", () => {
  it("quita el code y mantiene la misma ruta", () => {
    expect(
      authCodeRedirect({
        pathname: "/explorar",
        search: "?code=abc123",
        method: "GET",
        hasSession: true,
      })
    ).toBe("/explorar");
  });

  it("conserva los demás parámetros de la página", () => {
    expect(
      authCodeRedirect({
        pathname: "/explorar",
        search: "?code=abc123&pagina=2&orden=precio",
        method: "GET",
        hasSession: true,
      })
    ).toBe("/explorar?pagina=2&orden=precio");
  });
});

describe("authCodeRedirect — no hace nada (devuelve null)", () => {
  it("en /callback (el endpoint de canje): evita el bucle", () => {
    expect(
      authCodeRedirect({
        pathname: "/callback",
        search: "?code=abc123",
        method: "GET",
        hasSession: false,
      })
    ).toBeNull();
    expect(
      authCodeRedirect({
        pathname: "/callback",
        search: "?code=abc123",
        method: "GET",
        hasSession: true,
      })
    ).toBeNull();
  });

  it("cuando no hay code", () => {
    for (const hasSession of [false, true]) {
      expect(
        authCodeRedirect({
          pathname: "/explorar",
          search: "?pagina=2",
          method: "GET",
          hasSession,
        })
      ).toBeNull();
      expect(
        authCodeRedirect({ pathname: "/explorar", search: "", method: "GET", hasSession })
      ).toBeNull();
    }
  });

  it("NO reacciona a error/error_code: son parámetros propios de la app (evita el bucle con /login?error=)", () => {
    for (const hasSession of [false, true]) {
      // El propio /callback redirige los canjes fallidos a /login?error=<código>.
      expect(
        authCodeRedirect({
          pathname: "/login",
          search: "?error=enlace_invalido",
          method: "GET",
          hasSession,
        })
      ).toBeNull();
      expect(
        authCodeRedirect({
          pathname: "/explorar",
          search: "?error=access_denied&error_code=otp_expired&error_description=x",
          method: "GET",
          hasSession,
        })
      ).toBeNull();
    }
  });

  it("no secuestra métodos que no son GET (Server Actions, submits)", () => {
    for (const method of ["POST", "PUT", "DELETE", "HEAD", "PATCH"]) {
      expect(
        authCodeRedirect({
          pathname: "/explorar",
          search: "?code=abc123",
          method,
          hasSession: false,
        })
      ).toBeNull();
    }
  });
});

describe("authCodeRedirect — ausencia de bucles", () => {
  it("el destino sin sesión (/callback) no vuelve a dispararse", () => {
    const target = authCodeRedirect({
      pathname: "/explorar",
      search: "?code=abc123",
      method: "GET",
      hasSession: false,
    });
    expect(target).toBe("/callback?code=abc123");
    // Segunda vuelta sobre el propio destino: ya no reconduce.
    const [path, search] = target!.split("?");
    expect(
      authCodeRedirect({
        pathname: path,
        search: search ? `?${search}` : "",
        method: "GET",
        hasSession: false,
      })
    ).toBeNull();
  });

  it("el destino con sesión (URL limpia) ya no tiene code que disparar", () => {
    const target = authCodeRedirect({
      pathname: "/explorar",
      search: "?code=abc123&pagina=2",
      method: "GET",
      hasSession: true,
    });
    expect(target).toBe("/explorar?pagina=2");
    const [path, search] = target!.split("?");
    expect(
      authCodeRedirect({
        pathname: path,
        search: search ? `?${search}` : "",
        method: "GET",
        hasSession: true,
      })
    ).toBeNull();
  });
});

describe("authCodeRedirect — nunca produce un open redirect", () => {
  it("sin sesión el destino es siempre la ruta interna fija /callback", () => {
    for (const pathname of ["/explorar", "/", "/matches", "/cualquier-cosa"]) {
      const result = authCodeRedirect({
        pathname,
        search: "?code=x",
        method: "GET",
        hasSession: false,
      });
      expect(result).toMatch(/^\/callback\?code=/);
    }
  });

  it("un valor malicioso en el code no cambia la ruta destino", () => {
    // El pathname lo pone el servidor (request.nextUrl.pathname); el code va
    // dentro del query, nunca compone el host del destino.
    const result = authCodeRedirect({
      pathname: "/explorar",
      search: "?code=https://evil.example.com/%2F%2Fevil",
      method: "GET",
      hasSession: false,
    });
    expect(result!.startsWith("/callback?code=")).toBe(true);
    // El valor viaja como parámetro codificado, no como ruta.
    expect(result).not.toContain("//evil");
  });

  it("con sesión el destino es siempre la misma ruta interna de entrada", () => {
    const result = authCodeRedirect({
      pathname: "/explorar",
      search: "?code=x&next=https://evil.example.com",
      method: "GET",
      hasSession: true,
    });
    // `next` no es de auth, se conserva como venía; pero la ruta base sigue
    // siendo /explorar, nunca el host externo.
    expect(result!.startsWith("/explorar")).toBe(true);
  });
});
