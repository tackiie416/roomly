/**
 * Reconducción de un `code` de Supabase Auth que aterriza en una ruta distinta
 * de `/callback`.
 *
 * El flujo correcto del magic link apunta a `/callback`, que canjea el `code`
 * por sesión (`exchangeCodeForSession`) y redirige a un destino limpio. Si la
 * configuración remota de Supabase Auth (Site URL, Redirect URLs o la plantilla
 * de email) devuelve a otra ruta —p. ej. `/explorar?code=...`—, el `code` se
 * quedaría colgando en la URL después de autenticarse.
 *
 * Esta función pura decide, sin tocar configuración remota, cómo reconducirlo:
 *
 *  - **Sin sesión:** se reenvía a `/callback` conservando el `code`. El `code`
 *    NO se elimina antes de canjearlo: se entrega al único endpoint que lo
 *    canjea, que después decide el destino y deja la URL limpia. Como
 *    `/callback` queda fuera (devuelve `null`), no hay bucle.
 *  - **Con sesión:** el `code` ya se canjeó (o es un back/refresh sobre una URL
 *    vieja). Reintentar el canje fallaría y expulsaría a un usuario ya
 *    autenticado. En su lugar se limpia la URL quitando solo el `code` y
 *    conservando el resto, redirigiendo a la MISMA ruta.
 *
 * Solo se reacciona al parámetro `code`, nunca a `error`/`error_code`: la app
 * usa `error` como parámetro propio (p. ej. `/login?error=enlace_invalido`, que
 * produce el propio `/callback` al fallar un canje). Tratar `error` como un
 * disparador reconduciría ese `/login?error=...` a `/callback`, que volvería a
 * `/login?error=...`: un bucle de redirección. Además, `code` como query solo
 * lo usa `/callback` en toda la app, así que reaccionar a él es inequívoco.
 *
 * Nunca registra el `code`. El destino siempre es una ruta interna fija
 * (`/callback`) o la misma ruta de entrada ya saneada, así que no puede
 * producir un open redirect.
 */

export interface AuthCodeRedirectInput {
  /** `request.nextUrl.pathname`. */
  pathname: string;
  /** `request.nextUrl.search` (incluye el `?` inicial, o cadena vacía). */
  search: string;
  /** Método HTTP de la request. */
  method: string;
  /** Si la request ya trae una sesión válida de Supabase. */
  hasSession: boolean;
}

/**
 * Devuelve la ruta interna a la que redirigir, o `null` si no hay nada que
 * reconducir.
 */
export function authCodeRedirect(input: AuthCodeRedirectInput): string | null {
  const { pathname, search, method, hasSession } = input;

  // Solo navegaciones GET: un POST (Server Action, submit) no debe secuestrarse.
  if (method !== "GET") return null;

  // `/callback` es el endpoint de canje: dejarlo pasar evita el bucle.
  if (pathname === "/callback") return null;

  const params = new URLSearchParams(search);
  const code = params.get("code");
  if (code === null) return null;

  if (!hasSession) {
    // Entregar el código al endpoint de canje sin eliminarlo antes.
    const forwarded = new URLSearchParams();
    forwarded.set("code", code);
    return `/callback?${forwarded.toString()}`;
  }

  // Ya autenticado: limpiar la URL sin reintentar el canje.
  params.delete("code");
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}
