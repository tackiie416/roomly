/**
 * Subidas de fotos sin JavaScript que pasan del límite de cuerpo de las Server
 * Actions (sesión 91).
 *
 * Con `serverActions.bodySizeLimit` (5 MB, `next.config.ts`), Next.js 16.4
 * corta el cuerpo y responde 500. Con JavaScript, la interfaz muestra el error
 * genérico y el formulario ya avisa antes de enviar una foto de más de 4 MB.
 * Sin JavaScript, el navegador mostraba una página en blanco con el texto
 * «Internal Server Error». El proxy usa esta función para devolver antes una
 * redirección 303 a la misma página con un aviso, sin leer el cuerpo ni
 * ejecutar la acción.
 *
 * Solo decide con la ruta, el método, la cabecera `Next-Action` y
 * `Content-Length`: sin `Content-Length` (cuerpo por trozos), la petición sigue
 * su camino y Next.js la rechaza como antes. Nunca da acceso a nada: la página
 * de destino aplica sus guards igual que siempre.
 */

/** El mismo límite que `serverActions.bodySizeLimit` ("5mb" = 5 × 1024 × 1024). */
export const SERVER_ACTION_BODY_LIMIT_BYTES = 5 * 1024 * 1024;

/** Parámetro de la página de fotos que elige el aviso. Solo elige un texto. */
export const UPLOAD_TOO_LARGE_PARAM = "error";
export const UPLOAD_TOO_LARGE_VALUE = "foto-demasiado-grande";

const PHOTOS_PATH =
  /^\/habitaciones\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/fotos$/i;

export type UploadRequestInfo = {
  method: string;
  pathname: string;
  nextAction: string | null;
  contentLength: string | null;
};

/**
 * Devuelve la ruta de destino (la misma página con el aviso) si la petición es
 * el envío sin JavaScript de una foto que Next.js rechazaría por tamaño; si no,
 * `null`.
 */
export function oversizedPhotoUploadRedirect(info: UploadRequestInfo): string | null {
  if (info.method.toUpperCase() !== "POST") return null;
  // Con JavaScript la acción va por fetch con `Next-Action`: un 303 aquí
  // confundiría al cliente de React. Ese caso lo cubre el aviso del formulario.
  if (info.nextAction) return null;
  if (!PHOTOS_PATH.test(info.pathname)) return null;
  if (info.contentLength === null || !/^\d+$/.test(info.contentLength)) return null;
  if (Number(info.contentLength) <= SERVER_ACTION_BODY_LIMIT_BYTES) return null;
  return `${info.pathname}?${UPLOAD_TOO_LARGE_PARAM}=${UPLOAD_TOO_LARGE_VALUE}`;
}
