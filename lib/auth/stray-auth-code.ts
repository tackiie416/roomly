/**
 * Código de Auth fuera de `/callback` (O1, sesión 102).
 *
 * El enlace del email pide volver a `/callback` (`components/auth/login-form.tsx`),
 * que canjea el `code` y redirige a una ruta limpia. Pero un `code` puede
 * llegar a otra ruta:
 *
 * - Supabase, si no acepta `redirect_to` (no está en las Redirect URLs del
 *   proyecto o no coincide exactamente), devuelve el enlace a la Site URL con
 *   `?code=` o, si el enlace ya no vale, con `?error=…&error_code=…`;
 * - antes de esta corrección, una ruta protegida abierta sin sesión con
 *   `?code=` guardaba ese `code` en `next`, y tras el siguiente login el
 *   usuario acababa en `/explorar?code=…` (ver `sanitizeNext`).
 *
 * El proxy reenvía esas peticiones a `/callback`, que es el único sitio que
 * canjea códigos. Solo se copian `code` o `error_code`: nunca
 * `error_description` (texto de Supabase), `next` ni ningún otro parámetro, y
 * el destino es siempre la misma ruta fija del propio origen, así que no hay
 * open redirect. `/callback` nunca se reenvía a sí misma ni redirige a una URL
 * con `code` (bucle imposible). No registra el código en ningún sitio.
 */

export const AUTH_CALLBACK_PATH = "/callback";

/** Parámetros de Auth que nunca deben quedarse en una URL de la app. */
export const AUTH_URL_PARAMS = [
  "code",
  "error",
  "error_code",
  "error_description",
] as const;

/** Un código de Supabase es un UUID; se deja margen sin aceptar basura enorme. */
const MAX_CODE_LENGTH = 512;

export type StrayAuthCodeRequest = {
  method: string;
  pathname: string;
  searchParams: URLSearchParams;
};

/**
 * Ruta de `/callback` a la que reenviar la petición, o `null` si no hay nada
 * que reenviar. `?error=` solo no cuenta: es el aviso propio de `/login`
 * (`/login?error=auth_callback_failed`).
 */
export function strayAuthCodeRedirect(request: StrayAuthCodeRequest): string | null {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  if (request.pathname === AUTH_CALLBACK_PATH) return null;

  const { searchParams } = request;
  const forwarded = new URLSearchParams();
  if (searchParams.has("code")) {
    const code = searchParams.get("code") ?? "";
    // Un código vacío o desmesurado no se copia: /callback sin `code` responde
    // con su error propio.
    if (code.length > 0 && code.length <= MAX_CODE_LENGTH) forwarded.set("code", code);
  } else if (searchParams.has("error_code")) {
    const errorCode = searchParams.get("error_code") ?? "";
    if (/^[a-z0-9_]{1,64}$/.test(errorCode)) forwarded.set("error_code", errorCode);
    else forwarded.set("error_code", "unknown");
  } else {
    return null;
  }

  const query = forwarded.toString();
  return query ? `${AUTH_CALLBACK_PATH}?${query}` : AUTH_CALLBACK_PATH;
}
