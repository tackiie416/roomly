import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getProfileState } from "@/lib/services/profile";
import { loginPath, resolveDestination } from "@/lib/auth/destination";
import {
  CLEAR_NEXT_COOKIE,
  NEXT_COOKIE_NAME,
  readNextCookie,
} from "@/lib/auth/next-cookie";
import { callbackErrorCode } from "@/lib/auth/login-errors";

/**
 * Destino de `emailRedirectTo`/`redirectTo` tras magic link u OAuth.
 *
 * 1. Cambia el `code` de un solo uso por una sesión. Las cookies de sesión
 *    las gestiona @supabase/ssr y NO son HttpOnly (el cliente de navegador
 *    necesita leerlas; ver D14 en docs/SUPABASE_VALIDATION.md).
 * 2. Lee `next` de la cookie de corta duración que dejó `/login`, lo vuelve
 *    a sanear y la borra. `next` ya no se acepta por query string.
 * 3. Decide el destino con `resolveDestination` según el estado del perfil.
 *
 * Canje fallido con una sesión ya válida (sesión 110, staging): el mismo
 * enlace puede llegar dos veces a `/callback` (lo vio el propietario en
 * staging: la sesión se iniciaba y aun así acababa en
 * `/explorar?error=auth_callback_failed`). El segundo canje falla porque el
 * código es de un solo uso, pero el navegador ya tiene la sesión del primero.
 * En ese caso no hay nada que arreglar: se va al destino normal, sin aviso de
 * error. Solo cuenta la sesión que ya traen las cookies de esta petición; un
 * canje fallido sin sesión sigue terminando en `/login?error=…`.
 *
 * Netlify copia la query de la petición en una redirección cuyo destino no
 * tiene query (sesión 110, comprobado en staging: `/registro?prueba=1` →
 * `/login?prueba=1`; en local, Next.js responde `/login`). Así, `/callback?code=X`
 * → 307 `/explorar` llegaba como `/explorar?code=X`, que era el O1 original, y
 * ese código ya usado volvía a `/callback` y fallaba. Por eso, cuando el
 * destino no tiene query, `/callback` no responde con un 3xx: devuelve una
 * página mínima con `Refresh: 0` (también sin JavaScript) que la plataforma
 * no reescribe. Los destinos con query (`/login?error=…`) siguen con 307: en
 * esos Netlify no añade nada.
 *
 * Un `?error=`/`?error_code=` de Supabase con una sesión ya válida (el
 * enlace del email abierto por segunda vez) también va al destino normal.
 *
 * Los errores (sin `code`, `code` inválido, enlace caducado, `error` o
 * `error_code` de Supabase) se reducen a un código propio; nunca se reenvía
 * `error_description` ni ningún mensaje de Supabase.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const next = readNextCookie(request.cookies.get(NEXT_COOKIE_NAME)?.value);

  const redirectTo = (path: string) => {
    const target = new URL(path, origin);
    const response = target.search
      ? NextResponse.redirect(target)
      : continuePage(target.pathname);
    response.cookies.set(CLEAR_NEXT_COOKIE);
    return response;
  };
  // Al volver a /login se conserva `next` en la URL para el siguiente intento.
  const failWith = (errorCode: string | null) =>
    redirectTo(loginPath({ error: callbackErrorCode(errorCode), next }));

  if (searchParams.has("error") || searchParams.has("error_code")) {
    const supabase = await createClient();
    const existing = await getProfileState(supabase);
    if (existing.ok) return redirectTo(resolveDestination(existing.data, next));
    return failWith(searchParams.get("error_code"));
  }

  const code = searchParams.get("code");
  if (!code) return failWith(null);

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    const existing = await getProfileState(supabase);
    if (existing.ok) return redirectTo(resolveDestination(existing.data, next));
    return failWith(error.code ?? null);
  }

  const state = await getProfileState(supabase);
  if (!state.ok) return failWith(null);

  return redirectTo(resolveDestination(state.data, next));
}

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

/**
 * Paso a un destino sin query sin usar un 3xx (ver arriba). `path` es siempre
 * una ruta propia ya saneada (`resolveDestination`); aun así se escapa. El
 * navegador sigue la cabecera `Refresh` y, si no, la meta o el enlace.
 */
function continuePage(path: string): NextResponse {
  const safe = escapeHtml(path);
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${safe}"><meta name="robots" content="noindex"><title>Entrando…</title></head><body><p><a href="${safe}">Continuar</a></p></body></html>`;
  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      Refresh: `0;url=${path}`,
    },
  });
}
