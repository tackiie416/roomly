import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";
import { getPublicEnv } from "@/lib/env";
import { isProtectedPath } from "@/lib/auth/protected-routes";
import { loginPath } from "@/lib/auth/destination";
import { authCodeRedirect } from "@/lib/auth/auth-code-redirect";
import { oversizedPhotoUploadRedirect } from "@/lib/uploads/oversized-upload";
import { strayAuthCodeRedirect } from "@/lib/auth/stray-auth-code";

/**
 * Dos responsabilidades, ambas obligatorias en cada request:
 *
 * 1. Refrescar la sesión de Supabase (patrón estándar de @supabase/ssr:
 *    sin esto, las sesiones expiran de forma impredecible).
 * 2. Primera capa de protección de las rutas que exigen sesión
 *    (lib/auth/protected-routes.ts: /admin, /perfil, /preferencias, /ajustes, /bienvenida,
 *    /cuenta-desactivada): sin sesión, redirige a /login?next=<ruta>.
 *    La segunda capa — el estado del perfil y, en /admin, el rol — vive en
 *    los guards de lib/auth/session.ts. Aquí NUNCA se consulta la base de
 *    datos ni se decide "es admin" solo con la sesión.
 * 3. Reconducir un `code` de Supabase Auth que llegue a una ruta que no es
 *    `/callback` (lib/auth/auth-code-redirect.ts): sin sesión, al endpoint de
 *    canje; con sesión, limpiando la URL. Solo reacciona a `code`, no a
 *    `error` (parámetro propio de la app). Nunca se registra el `code`.
 *
 * Convención `proxy` de Next.js 16 (antes `middleware.ts`). Se ejecuta en
 * el runtime Node.js, que en `proxy` no se puede configurar: no añadir
 * `export const runtime`. Esta misma lógica se validó contra Supabase
 * real como `middleware.ts` (AU3/AU4/AU5) y, tras el cambio, en local
 * (ver docs/SUPABASE_VALIDATION.md y docs/TESTING.md).
 */
export async function proxy(request: NextRequest) {
  // Una foto sin JavaScript de más de 5 MB: Next.js respondería con un 500 en
  // blanco. Se devuelve antes a la página con un aviso (sesión 91,
  // lib/uploads/oversized-upload.ts). Sin consultar la sesión: la página de
  // destino aplica sus guards.
  const oversized = oversizedPhotoUploadRedirect({
    method: request.method,
    pathname: request.nextUrl.pathname,
    nextAction: request.headers.get("next-action"),
    contentLength: request.headers.get("content-length"),
  });
  if (oversized) {
    return NextResponse.redirect(new URL(oversized, request.url), 303);
  }

  // Un `code` (o `error_code`) de Auth fuera de /callback (O1, sesión 102,
  // lib/auth/stray-auth-code.ts): se reenvía a /callback, que lo canjea y
  // termina en una ruta limpia. Antes de la protección de rutas, para que el
  // código no acabe guardado en `next`.
  const strayAuthCode = strayAuthCodeRedirect({
    method: request.method,
    pathname: request.nextUrl.pathname,
    searchParams: request.nextUrl.searchParams,
  });
  if (strayAuthCode) {
    return NextResponse.redirect(new URL(strayAuthCode, request.url));
  }

  let supabaseResponse = NextResponse.next({ request });

  const env = getPublicEnv();

  const supabase = createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // No quitar este await: es lo que de verdad refresca el token.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Un `code` de Supabase Auth que aterriza fuera de `/callback` (por
  // configuración remota de Auth) se reconduce: sin sesión, al endpoint de
  // canje; con sesión, se limpia la URL. Ver lib/auth/auth-code-redirect.ts.
  const authRedirect = authCodeRedirect({
    pathname: request.nextUrl.pathname,
    search: request.nextUrl.search,
    method: request.method,
    hasSession: Boolean(user),
  });
  if (authRedirect) {
    const response = NextResponse.redirect(new URL(authRedirect, request.url));
    // Conservar las cookies que getUser pudo refrescar: no perder la sesión.
    supabaseResponse.cookies.getAll().forEach(({ name, value, ...options }) => {
      response.cookies.set(name, value, options);
    });
    return response;
  }

  if (!user && isProtectedPath(request.nextUrl.pathname)) {
    const next = `${request.nextUrl.pathname}${request.nextUrl.search}`;
    return NextResponse.redirect(new URL(loginPath({ next }), request.url));
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
