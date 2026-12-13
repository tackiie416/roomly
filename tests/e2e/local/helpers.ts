import { expect, type Page } from "@playwright/test";
import { APP_ORIGIN, MOCK_SUPABASE_URL } from "../support/mock-config.mjs";

/**
 * Utilidades del E2E local (E1). Todo va contra el Supabase simulado: los
 * endpoints /__test/* hacen de buzón y de "servidor" (desactivar cuenta).
 */

export const APP = APP_ORIGIN;

/** Email único por test: cada spec crea sus propios usuarios. */
export function uniqueEmail(label: string): string {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `e1-${label}-${id}@roomly-e1.test`;
}

async function mock(path: string): Promise<Response> {
  return fetch(`${MOCK_SUPABASE_URL}${path}`);
}

/** Último magic link enviado a `email` (el "buzón" del mock). */
export async function lastMagicLink(email: string): Promise<string> {
  const response = await mock(`/__test/outbox?email=${encodeURIComponent(email)}`);
  expect(response.status, "el mock tiene un email para esa dirección").toBe(200);
  return ((await response.json()) as { link: string }).link;
}

export type MockUserState = {
  id: string;
  profile: Record<string, unknown> | null;
  preferences: Record<string, unknown> | null;
  /** Fila de compatibility_responses (Fase 3). */
  compatibility: Record<string, unknown> | null;
};

export async function userState(email: string): Promise<MockUserState> {
  const response = await mock(`/__test/user?email=${encodeURIComponent(email)}`);
  expect(response.status).toBe(200);
  return (await response.json()) as MockUserState;
}

/**
 * Vacía el estado del mock (usuarios, filas, buzón y registro). Solo es
 * seguro porque E1 corre con un único worker; lo usa el spec que cuenta
 * filas globales (candidatos), para que un reintento no vea las del intento
 * anterior.
 */
export async function resetMock(): Promise<void> {
  expect((await mock("/__test/reset")).status).toBe(200);
}

/** Borrado de cuenta hecho por el servidor (fuera del alcance del cliente). */
export async function deactivateAccount(email: string): Promise<void> {
  expect(
    (await mock(`/__test/deactivate?email=${encodeURIComponent(email)}`)).status
  ).toBe(200);
}

export async function requestLog(): Promise<
  Array<{
    method: string;
    path: string;
    apikeyIsAnon: boolean;
    apikeyIsService: boolean;
    bearerRole: string;
  }>
> {
  return (await (await mock("/__test/log")).json()) as never;
}

/**
 * Otra persona que ya terminó el onboarding y el test (operación de
 * servidor del mock). `version` es la del test guardado y `answer`, el valor
 * de todas sus respuestas.
 */
export async function seedCandidate(options: {
  name: string;
  version: number;
  questionIds: readonly string[];
  answer?: number;
  birth?: string;
  role?: "user" | "admin";
  deleted?: boolean;
  budgetMin?: number;
  budgetMax?: number;
  neighborhoods?: string[];
  /** «Sobre ti» (Fase 5.2, «Ver perfil»). */
  bio?: string;
  /** Instagram (sesión 105, «Ver perfil»): ya en el formato guardado. */
  instagram?: string;
  /** Email de la cuenta (por defecto, uno único): para sembrarle habitaciones o entrar con ella. */
  email?: string;
}): Promise<string> {
  const params = new URLSearchParams({
    email: options.email ?? uniqueEmail("candidata"),
    name: options.name,
    version: String(options.version),
    ids: options.questionIds.join(","),
    answer: String(options.answer ?? 1),
  });
  if (options.birth) params.set("birth", options.birth);
  if (options.role) params.set("role", options.role);
  if (options.deleted) params.set("deleted", "1");
  if (options.budgetMin !== undefined)
    params.set("budget_min", String(options.budgetMin));
  if (options.budgetMax !== undefined)
    params.set("budget_max", String(options.budgetMax));
  if (options.neighborhoods) params.set("neighborhoods", options.neighborhoods.join(","));
  if (options.bio) params.set("bio", options.bio);
  if (options.instagram) params.set("instagram", options.instagram);
  const response = await mock(`/__test/seed-candidate?${params}`);
  expect(response.status).toBe(200);
  return ((await response.json()) as { id: string }).id;
}

/**
 * Test propio ya guardado por el servidor (p. ej., completado en una versión
 * anterior del cuestionario), para quien ya ha hecho el onboarding.
 */
export async function seedOwnResponse(
  email: string,
  options: {
    version: number;
    questionIds: readonly string[];
    answer: number;
    completed: boolean;
  }
): Promise<void> {
  const params = new URLSearchParams({
    email,
    version: String(options.version),
    ids: options.questionIds.join(","),
    answer: String(options.answer),
    completed: options.completed ? "1" : "0",
  });
  expect((await mock(`/__test/seed-own-response?${params}`)).status).toBe(200);
}

/** Marca en /test la opción `value` de cada pregunta indicada. */
export async function answerQuestions(
  page: Page,
  questionIds: readonly string[],
  value = 1
): Promise<void> {
  for (const id of questionIds) {
    await page.locator(`input[name="${id}"][value="${value}"]`).check();
  }
}

export const pathOf = (page: Page) => {
  const url = new URL(page.url());
  return `${url.pathname}${url.search}`;
};

/** /login → formulario real → signInWithOtp (PKCE) → enlace → /callback?code=. */
export async function requestMagicLink(page: Page, email: string, from = "/login") {
  await page.goto(from);
  await page.getByPlaceholder("tucorreo@ejemplo.com").fill(email);
  await page.getByRole("button", { name: "Enviar enlace" }).click();
  await expect(page.getByText("Revisa tu correo")).toBeVisible();
  return lastMagicLink(email);
}

export async function loginWithMagicLink(page: Page, email: string, from = "/login") {
  const link = await requestMagicLink(page, email, from);
  await page.goto(link);
  await page.waitForURL((url) => !url.pathname.startsWith("/callback"));
}

/** Onboarding completo desde /bienvenida/perfil hasta /test (Fase 3, D5). */
export async function completeOnboarding(page: Page, fullName: string) {
  await expect(page).toHaveURL(`${APP}/bienvenida/perfil`);
  await page.locator("#full_name").fill(fullName);
  await page.locator("#date_of_birth").fill("2001-03-15");
  await page.getByLabel("Busco habitación").check();
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page).toHaveURL(`${APP}/bienvenida/preferencias`);
  await page.locator("#city_id").selectOption({ label: "Barcelona" });
  await page.locator("#budget_max").fill("650");
  await page.getByRole("button", { name: "Terminar" }).click();
  await expect(page).toHaveURL(`${APP}/test`);
}

export const appNav = (page: Page) => page.getByRole("navigation", { name: "Tu cuenta" });

/**
 * Habitación de `email` (operación de servidor del mock, Fase 4.2), con
 * `photos` fotos ya subidas (fila y objeto) y, con `complete`, lo que exige
 * la publicación (barrio, compañeros y dormitorios). Devuelve su id.
 */
export async function seedRoom(
  email: string,
  options: {
    title?: string;
    status?: string;
    photos?: number;
    complete?: boolean;
    /** Más columnas para la búsqueda pública (ver `/__test/seed-room` en el mock). */
    extra?: Record<string, string | number>;
  } = {}
): Promise<string> {
  const params = new URLSearchParams({ email });
  if (options.title) params.set("title", options.title);
  if (options.status) params.set("status", options.status);
  if (options.photos !== undefined) params.set("photos", String(options.photos));
  if (options.complete) params.set("complete", "1");
  for (const [key, value] of Object.entries(options.extra ?? {}))
    params.set(key, String(value));
  const response = await mock(`/__test/seed-room?${params}`);
  expect(response.status).toBe(200);
  return ((await response.json()) as { id: string }).id;
}

export type MockRoomState = {
  room: Record<string, unknown> | null;
  images: Array<{ id: string; storage_path: string; position: number }>;
  /** Objetos del bucket en la carpeta de la habitación. */
  objects: string[];
};

/** Fila, fotos y objetos de una habitación en el mock. */
export async function roomState(id: string): Promise<MockRoomState> {
  const response = await mock(`/__test/room?id=${encodeURIComponent(id)}`);
  expect(response.status).toBe(200);
  return (await response.json()) as MockRoomState;
}

/**
 * Convierte la cuenta de `email` en admin activo (solo en el mock, sesión 68):
 * en Supabase el rol lo cambia el servidor con service_role.
 */
export async function makeAdmin(email: string): Promise<void> {
  expect(
    (await mock(`/__test/make-admin?email=${encodeURIComponent(email)}`)).status
  ).toBe(200);
}

/** Fase 5.1: otra persona (por id) ya envió «Me interesa» a `email` (dato de servidor). */
export async function seedInterest(fromId: string, email: string): Promise<string> {
  const params = new URLSearchParams({ from: fromId, email });
  const response = await mock(`/__test/seed-interest?${params}`);
  expect(response.status).toBe(200);
  return ((await response.json()) as { status: string }).status;
}

export type MockInterestsState = {
  interests: Array<{ from_user_id: string; to_user_id: string }>;
  matches: Array<{ user_a_id: string; user_b_id: string; compatibility_score: number }>;
};

/** Fase 5.1: intereses y matches guardados en el mock. */
export async function interestsState(): Promise<MockInterestsState> {
  const response = await mock("/__test/interests");
  expect(response.status).toBe(200);
  return (await response.json()) as MockInterestsState;
}

export type MockChatState = {
  conversations: Array<{ id: string; match_id: string | null; closed_at: string | null }>;
  participants: Array<{
    conversation_id: string;
    user_id: string;
    last_read_at: string | null;
  }>;
  messages: Array<{
    id: string;
    conversation_id: string;
    sender_id: string;
    content: string;
  }>;
};

/** Fase 6: conversaciones, participantes y mensajes guardados en el mock. */
export async function chatState(): Promise<MockChatState> {
  const response = await mock("/__test/chat");
  expect(response.status).toBe(200);
  return (await response.json()) as MockChatState;
}

/** Fase 6: un mensaje de otra persona (por id), con las reglas del trigger. */
export async function seedMessage(
  fromId: string,
  conversationId: string,
  content: string
): Promise<number> {
  const params = new URLSearchParams({
    from: fromId,
    conversation: conversationId,
    content,
  });
  return (await mock(`/__test/seed-message?${params}`)).status;
}

export type MockSafetyState = {
  blocks: Array<{ blocker_id: string; blocked_id: string }>;
  reports: Array<{
    id: string;
    reporter_id: string;
    reported_user_id: string | null;
    reported_room_id?: string | null;
    reason: string;
    description: string | null;
    status: string;
    resolved_by: string | null;
  }>;
  adminLogs: Array<{ admin_id: string; action: string; target_id: string | null }>;
};

/** Sesión 83: bloqueos, reportes y registro de admin guardados en el mock. */
export async function safetyState(): Promise<MockSafetyState> {
  const response = await mock("/__test/safety");
  expect(response.status).toBe(200);
  return (await response.json()) as MockSafetyState;
}

/** Sesión 83: intenta sembrar un interés y devuelve el código de error, si lo hay. */
export async function trySeedInterest(
  fromId: string,
  email: string
): Promise<string | null> {
  const params = new URLSearchParams({ from: fromId, email });
  const response = await mock(`/__test/seed-interest?${params}`);
  if (response.status === 200) return null;
  return ((await response.json()) as { code: string }).code;
}

/** Sesión 87: un match con su chat y un mensaje de cada persona; `closed` lo cierra. */
export async function seedChat(
  a: string,
  b: string,
  options: { fromA?: string; fromB?: string; closed?: boolean } = {}
): Promise<string> {
  const params = new URLSearchParams({ a, b });
  if (options.fromA) params.set("fromA", options.fromA);
  if (options.fromB) params.set("fromB", options.fromB);
  if (options.closed) params.set("closed", "1");
  const response = await mock(`/__test/seed-chat?${params}`);
  expect(response.status).toBe(200);
  return ((await response.json()) as { conversation: string }).conversation;
}

export type MockAccountDeletionState = {
  userExists: boolean;
  profile: Record<string, unknown> | null;
  request: { requested_at: string; completed_at: string | null } | null;
  activeSessions: number;
  rooms: number;
  objects: string[];
  messages: Array<{ sender_id: string; content: string }>;
  conversations: Array<{ id: string; closed: boolean }>;
  reports: Array<{ reporter_id: string; reported_user_id: string | null }>;
};

/** Sesión 87: lo que queda de una cuenta en el mock tras eliminarla. */
export async function accountDeletionState(
  id: string
): Promise<MockAccountDeletionState> {
  const response = await mock(`/__test/account-deletion?id=${encodeURIComponent(id)}`);
  expect(response.status).toBe(200);
  return (await response.json()) as MockAccountDeletionState;
}

/** Sesión 88: deja pedida (y sin terminar) la eliminación de una cuenta. */
export async function requestDeletionPending(id: string): Promise<void> {
  expect(
    (await mock(`/__test/request-deletion?id=${encodeURIComponent(id)}`)).status
  ).toBe(200);
}

/** Sesión 88: abre o cierra el registro público de Auth en el mock. */
export async function setSignupsOpen(open: boolean): Promise<void> {
  expect((await mock(`/__test/signups?open=${open ? "1" : "0"}`)).status).toBe(200);
}
