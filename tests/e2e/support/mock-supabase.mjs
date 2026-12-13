// Supabase SIMULADO para el E2E local (E1, Fase 2.8). Nunca habla con
// Supabase real ni necesita red: escucha solo en 127.0.0.1.
//
// Cubre únicamente lo que usa el flujo probado:
//   Auth  — /auth/v1/otp (magic link con PKCE; crea el usuario si no existe,
//           como con signups activos), /auth/v1/verify (el enlace del email),
//           /auth/v1/token (pkce y refresh_token), /auth/v1/user,
//           /auth/v1/logout. Redirect permitido: exactamente APP_ORIGIN/callback.
//   REST  — profiles, housing_preferences, cities, universities y
//           neighborhoods, con la RLS, los GRANT de columnas y los triggers
//           de las migraciones emulados (ver comentarios). No es Supabase:
//           tests/db y la validación real (E2) cubren la base de datos real.
//           Fase 3: compatibility_responses (authenticated solo lee su fila;
//           solo service_role escribe, con las reglas del trigger S1–S6) y,
//           con la clave service_role ficticia, la lectura cruzada de
//           candidatos: GET /profiles con housing_preferences!inner y
//           compatibility_responses!inner embebidos.
//           Fase 4.2: rooms (la propietaria lee las suyas y las públicas se
//           leen; desde 20261030120000 ningún cliente borra: solo
//           service_role con rpc/delete_own_room) y room_images (lectura por
//           RLS; solo service_role escribe, con las reglas del trigger), y la
//           API de Storage del bucket privado room-images, solo con
//           service_role: subir, firmar (URL de 10 minutos), borrar y listar.
//           Las URL firmadas se sirven sin apikey, como en Supabase.
//           Sesión 68 (CRUD): INSERT y UPDATE de rooms por authenticated, con
//           el GRANT por columnas de 20261015120000, la RLS de la 4.0
//           (propietaria con la cuenta activa; el admin solo lee), los CHECK,
//           las FK (también la compuesta barrio ↔ ciudad) y el trigger de
//           moderación H5. Un admin solo existe si un test lo crea con
//           /__test/make-admin.
//           Fase 5.1: interests y matches (authenticated solo lee las filas
//           en las que participa; ningún cliente escribe) y, solo con
//           service_role, rpc/record_interest y rpc/withdraw_interest con las
//           reglas de 20261126120000 (cuentas válidas, rate limit de 30 en
//           24 h, match al ser mutuo, sin retirar con match).
//           Fase 6 (20261127120000): conversations, conversation_participants
//           y messages. El match abre su conversación y deshacerlo
//           (rpc/undo_match) la cierra; authenticated solo lee las
//           conversaciones abiertas en las que participa, escribe
//           last_read_at y envía mensajes (trigger de integridad: match
//           vigente, cuentas activas, 2000 caracteres, 30 por minuto y
//           client_token único). rpc/room_interest_owner, solo service_role.
//           Sesión 83 (20261128120000): user_blocks (authenticated solo lee
//           los propios; rpc/block_user y rpc/unblock_user, solo
//           service_role), sin intereses ni match con un bloqueo en ningún
//           sentido; los límites del registro de intereses (30 en 24 h que no
//           se saltan retirando, 10 por habitación y 3 a la misma persona en
//           30 días); reports (INSERT propio con GRANT por columnas, motivos,
//           longitud, uno abierto por persona, 10 en 24 h; lectura propia o
//           de admin) y admin_action_logs (lectura de admin).
//           Fase 7 (20261129120000): las políticas de admin son solo de
//           lectura y rpc/admin_* (authenticated con is_admin(); 42501 para
//           el resto, también service_role) modera y registra en
//           admin_action_logs; ningún cliente escribe ese registro.
//   Test  — /__test/*: el "buzón" (último enlace enviado a un email), reset,
//           desactivar una cuenta (operación de servidor), leer el estado y,
//           desde la Fase 4.2, sembrar una habitación y leer sus fotos y
//           objetos; desde la sesión 68, convertir una cuenta en admin.
//
// Uso: node tests/e2e/support/mock-supabase.mjs   (puerto y origen en mock-config.mjs)
import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import {
  APP_ORIGIN,
  MOCK_ANON_KEY,
  MOCK_SERVICE_ROLE_KEY,
  MOCK_SUPABASE_PORT as PORT,
} from "./mock-config.mjs";

const ALLOWED_REDIRECT = `${APP_ORIGIN}/callback`;
// Secreto de firma aleatorio por arranque: solo lo conoce este proceso.
const JWT_SECRET = randomBytes(32);
const SELF = `http://127.0.0.1:${PORT}`;

// ---------------------------------------------------------------- datos
const BCN = "11111111-1111-4111-8111-111111111111";
const MAD = "33333333-3333-4333-8333-333333333333";
const REFERENCE = {
  cities: [
    { id: BCN, name: "Barcelona", slug: "barcelona", is_active: true },
    { id: MAD, name: "Madrid", slug: "madrid", is_active: false },
  ],
  universities: [
    {
      id: "22222222-2222-4222-8222-222222222222",
      name: "Universitat Politècnica de Catalunya (UPC)",
      slug: "upc",
      city_id: BCN,
    },
    {
      id: "44444444-4444-4444-8444-444444444444",
      name: "Universidad Complutense (UCM)",
      slug: "ucm",
      city_id: MAD,
    },
  ],
  neighborhoods: [
    {
      id: "55555555-5555-4555-8555-555555555555",
      name: "Gràcia",
      slug: "gracia",
      city_id: BCN,
    },
    {
      id: "66666666-6666-4666-8666-666666666666",
      name: "Sants",
      slug: "sants",
      city_id: BCN,
    },
    {
      id: "77777777-7777-4777-8777-777777777777",
      name: "Lavapiés",
      slug: "lavapies",
      city_id: MAD,
    },
  ],
};

// WebP de 1×1 px para las fotos sembradas (las subidas pasan por sharp).
const TINY_WEBP = Buffer.from(
  "UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=",
  "base64"
);

// GRANT de columnas (20260926120000, 20260925120100, 20260929120000 y,
// sesión 105, 20261213120000: instagram_handle).
const PROFILE_INSERT = [
  "id",
  "full_name",
  "date_of_birth",
  "avatar_url",
  "bio",
  "instagram_handle",
  "seeking_status",
  "email_notifications_enabled",
  "onboarding_completed_at",
];
const PROFILE_UPDATE = PROFILE_INSERT.filter((c) => c !== "id");
const PREFS_UPDATE = [
  "city_id",
  "university_id",
  "field_of_study",
  "budget_min",
  "budget_max",
  "move_in_date",
  "move_out_date",
  "preferred_neighborhood_ids",
  "roommates_wanted_min",
  "roommates_wanted_max",
];
const PREFS_INSERT = ["profile_id", ...PREFS_UPDATE];
// GRANT de columnas de authenticated sobre rooms (20261015120000):
// tests/unit/rooms-crud-static.test.ts comprueba que coinciden con la migración.
const ROOM_DATA_COLUMNS = [
  "title",
  "description",
  "city_id",
  "neighborhood_id",
  "price_month",
  "expenses_included",
  "deposit_amount",
  "available_from",
  "min_stay_months",
  "max_stay_months",
  "total_roommates",
  "total_rooms",
  "features",
  "pets_allowed",
  "smoking_allowed",
  "students_only",
  "house_rules",
  "roommate_preferences",
];
const ROOMS_INSERT = ["id", "owner_id", ...ROOM_DATA_COLUMNS];
const ROOMS_UPDATE = [...ROOM_DATA_COLUMNS, "status"];
// Catálogo cerrado de características (R6, chk_rooms_features_catalog).
const ROOM_FEATURE_KEYS = [
  "wifi",
  "heating",
  "air_conditioning",
  "elevator",
  "washing_machine",
  "dishwasher",
  "balcony",
  "furnished",
  "private_bathroom",
  "double_bed",
  "desk",
  "exterior",
];
// Valores por defecto de las columnas de rooms (20260925120000).
const ROOM_DEFAULTS = {
  description: null,
  neighborhood_id: null,
  approx_lat: null,
  approx_lng: null,
  expenses_included: false,
  deposit_amount: null,
  min_stay_months: null,
  max_stay_months: null,
  total_roommates: null,
  total_rooms: null,
  features: [],
  pets_allowed: false,
  smoking_allowed: false,
  students_only: false,
  house_rules: null,
  roommate_preferences: null,
  status: "draft",
  deleted_at: null,
  // 20261031120000: la pone el trigger trg_rooms_published_at.
  published_at: null,
};
// GRANT de anon sobre rooms (20261031120100): solo las columnas públicas.
// tests/unit/room-search-static.test.ts comprueba que coinciden con la migración.
const ANON_ROOM_COLUMNS = [
  "id",
  "title",
  "description",
  "city_id",
  "neighborhood_id",
  "price_month",
  "expenses_included",
  "deposit_amount",
  "available_from",
  "min_stay_months",
  "max_stay_months",
  "total_roommates",
  "total_rooms",
  "features",
  "pets_allowed",
  "smoking_allowed",
  "students_only",
  "house_rules",
  "roommate_preferences",
  "published_at",
];

let state;
function reset() {
  state = {
    users: new Map(), // id → { id, email }
    otps: new Map(), // token → { userId, challenge, redirect, used }
    codes: new Map(), // auth code → { userId, challenge, used }
    sessions: new Map(), // refresh token → { userId, revoked }
    outbox: [], // { to, link }
    profiles: new Map(),
    preferences: new Map(),
    responses: new Map(), // profile_id → compatibility_responses
    rooms: new Map(), // id → rooms (columnas que usa la app)
    images: new Map(), // id → room_images
    objects: new Map(), // ruta en room-images → { body, contentType }
    signTokens: new Map(), // token → { path, expiresAt }
    interests: [], // { from_user_id, to_user_id, room_id, created_at }
    matches: [], // { id, user_a_id, user_b_id, room_id, compatibility_score, created_at }
    conversations: [], // { id, match_id, closed_at, last_message_at, created_at }
    participants: [], // { conversation_id, user_id, last_read_at }
    messages: [], // { id, conversation_id, sender_id, content, client_token, created_at }
    blocks: [], // { blocker_id, blocked_id, created_at }
    interestLog: [], // { from_user_id, to_user_id, room_id, created_at }
    reports: [], // reports (columnas de la tabla)
    adminLogs: [], // admin_action_logs
    deletionRequests: new Map(), // user_id → { user_id, requested_at, completed_at }
    signupsOpen: true, // sesión 88: registro público de Auth (beta cerrada: false)
    log: [],
  };
}
reset();

// ---------------------------------------------------------------- JWT
const b64 = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
function signJwt(payload) {
  const body = `${b64({ alg: "HS256", typ: "JWT" })}.${b64(payload)}`;
  return `${body}.${createHmac("sha256", JWT_SECRET).update(body).digest("base64url")}`;
}
function verifyJwt(token) {
  const [header, payload, signature] = (token ?? "").split(".");
  if (!signature) return null;
  const expected = createHmac("sha256", JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest("base64url");
  if (expected !== signature) return null;
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
  if (claims.exp < Date.now() / 1000) return null;
  const session = state.sessions.get(claims.session_id);
  if (!session || session.revoked) return null;
  return claims;
}
function issueSession(userId) {
  const refresh = randomBytes(24).toString("base64url");
  state.sessions.set(refresh, { userId, revoked: false });
  const expiresIn = 3600;
  const expiresAt = Math.floor(Date.now() / 1000) + expiresIn;
  const user = publicUser(userId);
  return {
    access_token: signJwt({
      sub: userId,
      role: "authenticated",
      aud: "authenticated",
      exp: expiresAt,
      email: user.email,
      session_id: refresh,
    }),
    token_type: "bearer",
    expires_in: expiresIn,
    expires_at: expiresAt,
    refresh_token: refresh,
    user,
  };
}
function publicUser(userId) {
  const user = state.users.get(userId);
  return {
    id: user.id,
    aud: "authenticated",
    role: "authenticated",
    email: user.email,
    app_metadata: { provider: "email" },
    user_metadata: {},
    created_at: user.created_at,
  };
}
const s256 = (verifier) => createHash("sha256").update(verifier).digest("base64url");

// ---------------------------------------------------------------- HTTP
function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    "content-type": "application/json",
    "access-control-allow-origin": APP_ORIGIN,
    "access-control-allow-credentials": "true",
    ...headers,
  });
  res.end(body === undefined ? "" : JSON.stringify(body));
}
const pgError = (res, status, code, message) =>
  send(res, status, { code, message, details: null, hint: null });

function authError(res, status, errorCode, msg) {
  send(res, status, { code: status, error_code: errorCode, msg });
}

// ---------------------------------------------------------------- Auth
function handleAuth(req, res, url, body) {
  const path = url.pathname.replace("/auth/v1", "");
  if (path === "/otp" && req.method === "POST") {
    const email = String(body.email ?? "")
      .trim()
      .toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
      return authError(res, 400, "validation_failed", "invalid email");
    if (!body.code_challenge || body.code_challenge_method?.toLowerCase() !== "s256") {
      return authError(res, 400, "validation_failed", "PKCE requerido en E1");
    }
    let user = [...state.users.values()].find((u) => u.email === email);
    if (!user) {
      if (!state.signupsOpen)
        return authError(
          res,
          422,
          "signup_disabled",
          "Signups not allowed for this instance"
        );
      if (body.create_user === false)
        return authError(res, 422, "otp_disabled", "Signups not allowed for otp");
      user = { id: randomUUID(), email, created_at: new Date().toISOString() };
      state.users.set(user.id, user);
    }
    // Como Supabase: un redirect fuera de la lista vuelve a la Site URL.
    const requested = url.searchParams.get("redirect_to");
    const redirect = requested === ALLOWED_REDIRECT ? ALLOWED_REDIRECT : APP_ORIGIN;
    const token = randomBytes(16).toString("hex");
    state.otps.set(token, {
      userId: user.id,
      challenge: body.code_challenge,
      redirect,
      used: false,
    });
    state.outbox.push({
      to: email,
      link: `${SELF}/auth/v1/verify?token=${token}&type=magiclink&redirect_to=${encodeURIComponent(redirect)}`,
    });
    return send(res, 200, {});
  }
  if (path === "/verify" && req.method === "GET") {
    const otp = state.otps.get(url.searchParams.get("token"));
    const fallback =
      url.searchParams.get("redirect_to") === ALLOWED_REDIRECT
        ? ALLOWED_REDIRECT
        : APP_ORIGIN;
    if (!otp || otp.used) {
      const target = new URL(fallback);
      target.searchParams.set("error", "access_denied");
      target.searchParams.set("error_code", "otp_expired");
      target.searchParams.set(
        "error_description",
        "Email link is invalid or has expired"
      );
      return send(res, 303, undefined, { location: target.toString() });
    }
    otp.used = true;
    const code = randomUUID();
    state.codes.set(code, { userId: otp.userId, challenge: otp.challenge, used: false });
    const target = new URL(otp.redirect);
    target.searchParams.set("code", code);
    return send(res, 303, undefined, { location: target.toString() });
  }
  if (path === "/token" && req.method === "POST") {
    const grant = url.searchParams.get("grant_type");
    if (grant === "pkce") {
      const entry = state.codes.get(body.auth_code);
      if (!entry || entry.used)
        return authError(
          res,
          404,
          "flow_state_not_found",
          "invalid flow state, no valid flow state found"
        );
      entry.used = true;
      if (!body.code_verifier || s256(body.code_verifier) !== entry.challenge) {
        return authError(
          res,
          400,
          "bad_code_verifier",
          "code challenge does not match previously saved code verifier"
        );
      }
      return send(res, 200, issueSession(entry.userId));
    }
    if (grant === "refresh_token") {
      const session = state.sessions.get(body.refresh_token);
      if (!session || session.revoked)
        return authError(res, 400, "refresh_token_not_found", "Invalid Refresh Token");
      session.revoked = true;
      return send(res, 200, issueSession(session.userId));
    }
    return authError(res, 400, "unsupported_grant_type", "unsupported grant type");
  }
  if (path === "/user" && req.method === "GET") {
    const claims = verifyJwt((req.headers.authorization ?? "").replace(/^Bearer /, ""));
    if (!claims) return authError(res, 403, "bad_jwt", "invalid JWT");
    return send(res, 200, publicUser(claims.sub));
  }
  if (path === "/logout" && req.method === "POST") {
    const claims = verifyJwt((req.headers.authorization ?? "").replace(/^Bearer /, ""));
    if (claims) {
      // scope=global (el default de signOut): todas las sesiones del usuario.
      for (const session of state.sessions.values())
        if (session.userId === claims.sub) session.revoked = true;
    }
    return send(res, 204);
  }
  return authError(res, 404, "not_found", "not found");
}

// ---------------------------------------------------------------- REST
function parseSelect(url) {
  const select = url.searchParams.get("select");
  if (!select) return null;
  const columns = select.split(",").map((c) => c.trim());
  // Regla del proyecto: nunca select("*"). El mock la hace cumplir.
  if (columns.includes("*"))
    throw Object.assign(new Error("select=* no permitido en ROOMLY"), {
      status: 400,
      code: "E1SEL",
    });
  return columns;
}
/**
 * Compara como PostgreSQL un valor de la fila con el texto de un filtro: los
 * números como números y el resto como texto (fechas ISO, marcas de tiempo
 * del mismo formato y UUID en minúsculas ordenan igual como texto). `null` si
 * el valor es nulo: en SQL, cualquier comparación con NULL no se cumple.
 */
function compareValue(value, text) {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return value - Number(text);
  const a = String(value);
  return a < text ? -1 : a > text ? 1 : 0;
}
const unquote = (text) =>
  text.startsWith('"') && text.endsWith('"') ? text.slice(1, -1) : text;

/** ¿Cumple `value` el filtro PostgREST `raw` (eq., neq., lt/lte/gt/gte., is.null, not.is.null, in.(), cs.{})? */
function matches(value, raw, column) {
  for (const [op, test] of [
    ["lt.", (c) => c < 0],
    ["lte.", (c) => c <= 0],
    ["gt.", (c) => c > 0],
    ["gte.", (c) => c >= 0],
  ]) {
    if (raw.startsWith(op)) {
      const cmp = compareValue(value, unquote(raw.slice(op.length)));
      return cmp !== null && test(cmp);
    }
  }
  if (raw.startsWith("cs.{") && raw.endsWith("}")) {
    // `features @> {a,b}`: el array tiene todos los valores pedidos.
    const wanted = raw.slice(4, -1).split(",").filter(Boolean).map(unquote);
    return Array.isArray(value) && wanted.every((item) => value.includes(item));
  }
  if (raw.startsWith("eq.")) {
    if (value === null || value === undefined) return false;
    if (typeof value === "number") return value === Number(unquote(raw.slice(3)));
    return String(value) === unquote(raw.slice(3));
  }
  if (raw.startsWith("neq."))
    return value !== null && value !== undefined && String(value) !== raw.slice(4);
  if (raw === "is.null") return value === null || value === undefined;
  if (raw === "not.is.null") return value !== null && value !== undefined;
  if (raw.startsWith("in.(")) {
    const values = raw
      .slice(4, -1)
      .split(",")
      .map((v) => v.replace(/"/g, ""));
    return values.includes(String(value));
  }
  throw Object.assign(new Error(`filtro no soportado: ${column}=${raw}`), {
    status: 400,
    code: "E1FLT",
  });
}
/** Separa por comas de primer nivel (respeta paréntesis y comillas dobles). */
function splitTopLevel(text) {
  const parts = [];
  let depth = 0;
  let quoted = false;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"') quoted = !quoted;
    else if (!quoted && char === "(") depth += 1;
    else if (!quoted && char === ")") depth -= 1;
    else if (!quoted && depth === 0 && char === ",") {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}
/**
 * Árbol lógico de PostgREST (`or=(...)`, `and=(...)`): `and(...)`, `or(...)`
 * o una condición `columna.op.valor`. Devuelve la función que lo evalúa y
 * anota en `columns` las columnas que usa (para el GRANT de anon).
 */
function parseLogic(kind, inner, columns) {
  const children = splitTopLevel(inner).map((part) => {
    const nested = /^(and|or)\((.*)\)$/s.exec(part);
    if (nested) return parseLogic(nested[1], nested[2], columns);
    const dot = part.indexOf(".");
    if (dot <= 0)
      throw Object.assign(new Error(`condición no soportada: ${part}`), {
        status: 400,
        code: "E1FLT",
      });
    const column = part.slice(0, dot);
    const raw = part.slice(dot + 1);
    columns.push(column);
    return (row) => matches(row[column], raw, column);
  });
  return kind === "and"
    ? (row) => children.every((test) => test(row))
    : (row) => children.some((test) => test(row));
}
/** Columnas que lee, filtra u ordena una petición (para el GRANT por columnas de anon). */
function requestColumns(url) {
  const columns = [...(parseSelect(url) ?? ["*"])];
  for (const [key, raw] of url.searchParams) {
    if (key === "select" || key === "limit") continue;
    if (key === "order") {
      for (const entry of raw.split(",")) columns.push(entry.split(".")[0]);
    } else if (key === "or" || key === "and") {
      parseLogic(key, raw.slice(1, -1), columns);
    } else {
      columns.push(key);
    }
  }
  return columns;
}
function applyFilters(rows, url) {
  let out = rows;
  for (const [column, raw] of url.searchParams) {
    if (["select", "order", "limit", "columns"].includes(column)) continue;
    // Filtros sobre recursos embebidos: los aplica quien hace el embed.
    if (column.includes(".")) continue;
    if (column === "or" || column === "and") {
      const test = parseLogic(column, raw.slice(1, -1), []);
      out = out.filter(test);
      continue;
    }
    out = out.filter((row) => matches(row[column], raw, column));
  }
  // order=col[.asc|.desc][,col2...]: cada columna, en orden, como texto.
  const order = url.searchParams.get("order");
  if (order) {
    const keys = order.split(",").map((entry) => {
      const [column, direction] = entry.split(".");
      return { column, sign: direction === "desc" ? -1 : 1 };
    });
    out = [...out].sort((a, b) => {
      for (const { column, sign } of keys) {
        const cmp =
          typeof a[column] === "number" && typeof b[column] === "number"
            ? a[column] - b[column]
            : String(a[column]).localeCompare(String(b[column]));
        if (cmp !== 0) return sign * cmp;
      }
      return 0;
    });
  }
  const limit = url.searchParams.get("limit");
  if (limit !== null) out = out.slice(0, Number(limit));
  return out;
}
const project = (row, columns) =>
  columns ? Object.fromEntries(columns.map((c) => [c, row[c] ?? null])) : row;

function respondRows(req, res, rows, columns) {
  const projected = rows.map((row) => project(row, columns));
  if ((req.headers.accept ?? "").includes("vnd.pgrst.object")) {
    if (projected.length !== 1)
      return pgError(
        res,
        406,
        "PGRST116",
        "JSON object requested, multiple (or no) rows returned"
      );
    return send(res, 200, projected[0]);
  }
  // `select(..., { count: "exact" })`: PostgREST devuelve el total en
  // Content-Range (con `head: true` llega como HEAD y sin cuerpo).
  const headers = (req.headers.prefer ?? "").includes("count=exact")
    ? {
        "content-range": `${projected.length ? `0-${projected.length - 1}` : "*"}/${projected.length}`,
      }
    : {};
  return send(res, 200, req.method === "HEAD" ? undefined : projected, headers);
}

class DbError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const denied = (table) =>
  new DbError(403, "42501", `permission denied for table ${table}`);
const rlsDenied = (table) =>
  new DbError(
    403,
    "42501",
    `new row violates row-level security policy for table "${table}"`
  );

function checkColumns(table, payload, allowed) {
  for (const column of Object.keys(payload))
    if (!allowed.includes(column)) throw denied(table);
}

// trg_profiles_onboarding_completion (20260930120000).
function onboardingTrigger(profile) {
  if (profile.onboarding_completed_at === null) return;
  const prefs = state.preferences.get(profile.id);
  if (!prefs || prefs.city_id === null) {
    throw new DbError(
      400,
      "23514",
      "onboarding_incomplete: faltan las preferencias de vivienda con ciudad"
    );
  }
}
// Triggers de housing_preferences: ciudad (20260930140000), barrios (20260929120000), universidad (20260930140000).
function preferencesTriggers(next) {
  const profile = state.profiles.get(next.profile_id);
  if (next.city_id === null && profile?.onboarding_completed_at) {
    throw new DbError(
      400,
      "23514",
      "housing_city_required: con el onboarding completado la ciudad es obligatoria"
    );
  }
  if (next.city_id !== null && !REFERENCE.cities.some((c) => c.id === next.city_id)) {
    throw new DbError(
      409,
      "23503",
      'insert or update on table "housing_preferences" violates foreign key constraint "housing_preferences_city_id_fkey"'
    );
  }
  const ids = next.preferred_neighborhood_ids ?? [];
  if (ids.length > 0) {
    if (next.city_id === null)
      throw new DbError(
        400,
        "23514",
        "housing_neighborhoods: no se pueden elegir barrios sin ciudad"
      );
    for (const id of ids) {
      const neighborhood = REFERENCE.neighborhoods.find((n) => n.id === id);
      if (!neighborhood)
        throw new DbError(409, "23503", "housing_neighborhoods: algún barrio no existe");
      if (neighborhood.city_id !== next.city_id)
        throw new DbError(
          400,
          "23514",
          "housing_neighborhoods: algún barrio no pertenece a la ciudad elegida"
        );
    }
  }
  if (next.university_id !== null) {
    const university = REFERENCE.universities.find((u) => u.id === next.university_id);
    if (!university)
      throw new DbError(
        409,
        "23503",
        'insert or update on table "housing_preferences" violates foreign key constraint "housing_preferences_university_id_fkey"'
      );
    if (university.city_id && next.city_id !== university.city_id) {
      throw new DbError(
        400,
        "23514",
        "housing_university: la universidad no pertenece a la ciudad elegida"
      );
    }
  }
}

// trg_compatibility_responses_integrity (20261007120000), para todos los
// roles (también service_role), y las restricciones S1/S2 de la tabla.
function compatibilityTrigger(old, next) {
  if (!Number.isInteger(next.questionnaire_version))
    throw new DbError(
      400,
      "23502",
      'null value in column "questionnaire_version" of relation "compatibility_responses" violates not-null constraint'
    );
  if (next.questionnaire_version < 1)
    throw new DbError(
      400,
      "23514",
      'violates check constraint "chk_compatibility_responses_version"'
    );
  if (
    typeof next.answers !== "object" ||
    next.answers === null ||
    Array.isArray(next.answers)
  )
    throw new DbError(400, "23514", 'violates check constraint "chk_answers_is_object"');
  if (old && next.profile_id !== old.profile_id)
    throw new DbError(
      400,
      "23514",
      "compatibility_profile_locked: el perfil no se puede cambiar"
    );
  const profile = state.profiles.get(next.profile_id);
  if (!profile || profile.deleted_at !== null)
    throw new DbError(
      400,
      "23514",
      "account_deleted: la cuenta no existe o está desactivada"
    );
  if (old) {
    if (next.questionnaire_version < old.questionnaire_version)
      throw new DbError(
        400,
        "23514",
        "questionnaire_version_downgrade: la versión no puede bajar"
      );
    if (
      next.questionnaire_version === old.questionnaire_version &&
      old.completed_at !== null &&
      next.completed_at !== old.completed_at
    )
      throw new DbError(
        400,
        "23514",
        "questionnaire_completed_locked: ya completado en esta versión"
      );
  }
}

/** `select` con recursos embebidos: separa por comas de primer nivel. */
function parseEmbeddedSelect(select) {
  const parts = [];
  let depth = 0;
  let current = "";
  for (const char of select) {
    if (char === "(") depth += 1;
    if (char === ")") depth -= 1;
    if (char === "," && depth === 0) {
      parts.push(current.trim());
      current = "";
    } else current += char;
  }
  if (current.trim()) parts.push(current.trim());
  const columns = [];
  const embeds = [];
  for (const part of parts) {
    const match = /^([a-z_]+)(!inner)?\((.*)\)$/.exec(part);
    if (match)
      embeds.push({
        table: match[1],
        inner: Boolean(match[2]),
        columns: match[3].split(",").map((c) => c.trim()),
      });
    else columns.push(part);
  }
  if ([...columns, ...embeds.flatMap((e) => e.columns)].includes("*"))
    throw Object.assign(new Error("select=* no permitido en ROOMLY"), {
      status: 400,
      code: "E1SEL",
    });
  return { columns, embeds };
}

// Lectura cruzada de candidatos (solo service_role): profiles con
// housing_preferences y compatibility_responses embebidos (uno a uno, como
// objeto). `!inner` + filtro sobre el embebido = la fila solo sale si cumple.
const EMBED_SOURCES = {
  housing_preferences: (id) => state.preferences.get(id) ?? null,
  compatibility_responses: (id) => state.responses.get(id) ?? null,
};
function candidateRows(url) {
  const { columns, embeds } = parseEmbeddedSelect(url.searchParams.get("select") ?? "");
  const embeddedFilters = [...url.searchParams].filter(([key]) => key.includes("."));
  const rows = [];
  for (const profile of applyFilters([...state.profiles.values()], url)) {
    const row = project(profile, columns);
    let keep = true;
    for (const embed of embeds) {
      if (!(embed.table in EMBED_SOURCES))
        throw new DbError(400, "PGRST200", `no hay relación con ${embed.table}`);
      const source = EMBED_SOURCES[embed.table](profile.id);
      const passes =
        source !== null &&
        embeddedFilters
          .filter(([key]) => key.startsWith(`${embed.table}.`))
          .every(([key, raw]) =>
            matches(source[key.slice(embed.table.length + 1)], raw, key)
          );
      if (!passes && embed.inner) keep = false;
      row[embed.table] = passes ? project(source, embed.columns) : null;
    }
    if (keep) rows.push(row);
  }
  return rows;
}

const EMPTY_PREFS = {
  city_id: null,
  university_id: null,
  field_of_study: null,
  budget_min: null,
  budget_max: null,
  move_in_date: null,
  move_out_date: null,
  preferred_neighborhood_ids: [],
  roommates_wanted_min: null,
  roommates_wanted_max: null,
};

// ---------------------------------------------------------------- Fase 5.1
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const pairOf = (a, b) => (a < b ? [a, b] : [b, a]);
const findMatch = (a, b) => {
  const [x, y] = pairOf(a, b);
  return state.matches.find((m) => m.user_a_id === x && m.user_b_id === y);
};
const hasInterest = (from, to) =>
  state.interests.some((i) => i.from_user_id === from && i.to_user_id === to);
/** trg_interests_integrity: dos cuentas activas, con onboarding y no admin. */
const interestParty = (id) => {
  const p = state.profiles.get(id);
  return (
    p && p.deleted_at === null && p.onboarding_completed_at !== null && p.role !== "admin"
  );
};
function recordInterest(body) {
  const { p_from: from, p_to: to, p_score: score, p_room_id: roomId = null } = body;
  if (!UUID_RE.test(from ?? "") || !UUID_RE.test(to ?? "") || from === to)
    throw new DbError(
      400,
      "22004",
      "interest_invalid: faltan las personas o son la misma"
    );
  if (!Number.isInteger(score) || score < 0 || score > 100)
    throw new DbError(
      400,
      "22003",
      "interest_score_invalid: el score tiene que estar entre 0 y 100"
    );
  if (findMatch(from, to)) return "matched";
  let inserted = false;
  if (!hasInterest(from, to)) {
    // trg_interests_abuse_limits (20261128120000): bloqueo en cualquier
    // sentido y límites del registro (retirar no los reinicia).
    if (isBlockedPair(from, to))
      throw new DbError(
        400,
        "23514",
        "interest_party_invalid: alguna de las dos cuentas no puede enviar ni recibir intereses"
      );
    const since = Date.now() - 24 * 3600 * 1000;
    const sent = state.interestLog.filter(
      (i) => i.from_user_id === from && Date.parse(i.created_at) > since
    );
    if (sent.length >= 30)
      throw new DbError(400, "P0001", "rate_limit_exceeded: máximo 30 intereses en 24h");
    if (roomId && sent.filter((i) => i.room_id).length >= 10)
      throw new DbError(
        400,
        "P0001",
        "rate_limit_exceeded: máximo 10 intereses por habitación en 24h"
      );
    const month = Date.now() - 30 * 24 * 3600 * 1000;
    if (
      state.interestLog.filter(
        (i) =>
          i.from_user_id === from &&
          i.to_user_id === to &&
          Date.parse(i.created_at) > month
      ).length >= 3
    )
      throw new DbError(
        400,
        "P0001",
        "rate_limit_exceeded: demasiados intereses a la misma persona"
      );
    if (!interestParty(from) || !interestParty(to))
      throw new DbError(
        400,
        "23514",
        "interest_party_invalid: alguna de las dos cuentas no puede enviar ni recibir intereses"
      );
    const row = {
      from_user_id: from,
      to_user_id: to,
      room_id: roomId,
      created_at: new Date().toISOString(),
    };
    state.interests.push(row);
    state.interestLog.push({ ...row }); // trg_interests_log
    inserted = true;
  }
  if (!hasInterest(to, from)) return inserted ? "sent" : "already_sent";
  const [a, b] = pairOf(from, to);
  const match = {
    id: randomUUID(),
    user_a_id: a,
    user_b_id: b,
    room_id: null,
    compatibility_score: score,
    created_at: new Date().toISOString(),
  };
  state.matches.push(match);
  openMatchConversation(match);
  return "matched";
}

// ---------------------------------------------------------------- Fase 6
/** trg_matches_open_conversation: una conversación por match, con sus dos participantes. */
function openMatchConversation(match) {
  const id = randomUUID();
  state.conversations.push({
    id,
    match_id: match.id,
    closed_at: null,
    last_message_at: null,
    created_at: match.created_at,
  });
  for (const user of [match.user_a_id, match.user_b_id])
    state.participants.push({ conversation_id: id, user_id: user, last_read_at: null });
}
/** undo_match: borra el match y los dos intereses; trg_matches_close_conversation la cierra. */
function undoMatch(body) {
  const { p_user: user, p_other: other } = body;
  if (!UUID_RE.test(user ?? "") || !UUID_RE.test(other ?? "") || user === other)
    throw new DbError(
      400,
      "22004",
      "interest_invalid: faltan las personas o son la misma"
    );
  const match = findMatch(user, other);
  if (!match) return "not_found";
  state.matches = state.matches.filter((m) => m !== match);
  state.interests = state.interests.filter(
    (i) =>
      !(
        (i.from_user_id === user && i.to_user_id === other) ||
        (i.from_user_id === other && i.to_user_id === user)
      )
  );
  for (const c of state.conversations)
    if (c.match_id === match.id) {
      c.closed_at = new Date().toISOString();
      c.match_id = null;
    }
  return "undone";
}
// ---------------------------------------------------------------- sesión 83
const isBlockedPair = (a, b) =>
  state.blocks.some(
    (x) =>
      (x.blocker_id === a && x.blocked_id === b) ||
      (x.blocker_id === b && x.blocked_id === a)
  );
/** block_user: como undo_match, y además borra los intereses sueltos. */
function blockUser(body) {
  const { p_blocker: blocker, p_blocked: blocked } = body;
  if (!UUID_RE.test(blocker ?? "") || !UUID_RE.test(blocked ?? "") || blocker === blocked)
    throw new DbError(400, "22004", "block_invalid: faltan las personas o son la misma");
  if (state.profiles.get(blocker)?.deleted_at !== null)
    throw new DbError(
      400,
      "23514",
      "block_invalid: la cuenta que bloquea no está activa"
    );
  if (state.blocks.some((b) => b.blocker_id === blocker && b.blocked_id === blocked))
    return "already_blocked";
  const since = Date.now() - 24 * 3600 * 1000;
  if (
    state.blocks.filter(
      (b) => b.blocker_id === blocker && Date.parse(b.created_at) > since
    ).length >= 50
  )
    throw new DbError(400, "P0001", "rate_limit_exceeded: máximo 50 bloqueos en 24h");
  state.blocks.push({
    blocker_id: blocker,
    blocked_id: blocked,
    created_at: new Date().toISOString(),
  });
  if (findMatch(blocker, blocked)) undoMatch({ p_user: blocker, p_other: blocked });
  state.interests = state.interests.filter(
    (i) =>
      !(
        (i.from_user_id === blocker && i.to_user_id === blocked) ||
        (i.from_user_id === blocked && i.to_user_id === blocker)
      )
  );
  return "blocked";
}
function unblockUser(body) {
  const before = state.blocks.length;
  state.blocks = state.blocks.filter(
    (b) => !(b.blocker_id === body.p_blocker && b.blocked_id === body.p_blocked)
  );
  return state.blocks.length < before ? "unblocked" : "not_found";
}
const REPORT_INSERT = [
  "reporter_id",
  "reported_user_id",
  "reported_room_id",
  "reason",
  "description",
];
const REPORT_REASONS = [
  "spam",
  "fake_profile",
  "harassment",
  "inappropriate",
  "scam",
  "other",
];
/** reports_insert_own + CHECK + uq_reports_open_user + trg_reports_integrity. */
function insertReport(body, uid) {
  checkColumns("reports", body, REPORT_INSERT);
  if (body.reporter_id !== uid) throw rlsDenied("reports");
  if (state.profiles.get(uid)?.deleted_at !== null)
    throw new DbError(
      400,
      "23514",
      "report_invalid: la cuenta que reporta no está activa"
    );
  if (!REPORT_REASONS.includes(body.reason))
    throw new DbError(
      400,
      "23514",
      'new row violates check constraint "chk_reports_reason"'
    );
  if (typeof body.description === "string" && [...body.description].length > 1000)
    throw new DbError(
      400,
      "23514",
      'new row violates check constraint "chk_reports_description_length"'
    );
  if (body.reported_user_id === uid)
    throw new DbError(
      400,
      "23514",
      'new row violates check constraint "chk_reports_not_self"'
    );
  const since = Date.now() - 24 * 3600 * 1000;
  if (
    state.reports.filter((r) => r.reporter_id === uid && Date.parse(r.created_at) > since)
      .length >= 10
  )
    throw new DbError(400, "P0001", "rate_limit_exceeded: máximo 10 reportes en 24h");
  if (
    body.reported_user_id &&
    state.reports.some(
      (r) =>
        r.reporter_id === uid &&
        r.reported_user_id === body.reported_user_id &&
        ["pending", "in_review"].includes(r.status)
    )
  )
    throw new DbError(
      409,
      "23505",
      'duplicate key value violates unique constraint "uq_reports_open_user"'
    );
  // Fase 7: uno abierto por persona y anuncio (uq_reports_open_room); la FK a
  // rooms solo comprueba que existe.
  if (body.reported_room_id && !state.rooms.has(body.reported_room_id))
    throw new DbError(
      409,
      "23503",
      'insert or update on table "reports" violates foreign key constraint'
    );
  if (
    body.reported_room_id &&
    state.reports.some(
      (r) =>
        r.reporter_id === uid &&
        r.reported_room_id === body.reported_room_id &&
        ["pending", "in_review"].includes(r.status)
    )
  )
    throw new DbError(
      409,
      "23505",
      'duplicate key value violates unique constraint "uq_reports_open_room"'
    );
  const row = {
    id: randomUUID(),
    reported_user_id: null,
    reported_room_id: null,
    description: null,
    ...body,
    status: "pending",
    resolved_by: null,
    resolved_at: null,
    resolution_notes: null,
    created_at: new Date().toISOString(),
  };
  state.reports.push(row);
  return row;
}
function handleReports(req, res, url, body, uid, table, columns) {
  if (table === "reports") {
    if (req.method === "POST")
      return respondRows(req, res, [insertReport(body, uid)], columns);
    // reports_select_own y reports_admin_select; la persona reportada no ve nada.
    const visible = state.reports.filter(
      (r) => r.reporter_id === uid || isActiveAdmin(uid)
    );
    if (req.method === "GET")
      return respondRows(req, res, applyFilters(visible, url), columns);
    // 20261129120000: sin UPDATE para authenticated; el estado lo cambia
    // admin_set_report_status.
    throw denied(table);
  }
  // admin_action_logs: ningún cliente escribe (20261129120000); solo las
  // funciones admin_* añaden filas. admin_action_logs_admin_select para leer.
  if (req.method === "GET")
    return respondRows(
      req,
      res,
      isActiveAdmin(uid) ? applyFilters(state.adminLogs, url) : [],
      columns
    );
  throw denied(table);
}

/** room_interest_owner: dueña de una habitación activa, con la cuenta válida. */
function roomInterestOwner(body) {
  const room = state.rooms.get(body.p_room_id);
  if (!room || room.status !== "active" || room.deleted_at) return null;
  return interestParty(room.owner_id) ? room.owner_id : null;
}
const openConversation = (id) =>
  state.conversations.find((c) => c.id === id && c.closed_at === null && c.match_id);
const participates = (conversationId, uid) =>
  state.participants.some(
    (p) => p.conversation_id === conversationId && p.user_id === uid
  );
/** is_conversation_participant: abierta, con match y la persona dentro. */
const visibleConversation = (id, uid) =>
  Boolean(openConversation(id)) && participates(id, uid);
const MESSAGE_INSERT = ["conversation_id", "sender_id", "content", "client_token"];

/** messages_insert_participant + trg_messages_integrity + trg_messages_touch_conversation. */
function insertMessage(body, uid) {
  checkColumns("messages", body, MESSAGE_INSERT);
  const conversation = state.conversations.find((c) => c.id === body.conversation_id);
  if (conversation && conversation.closed_at !== null)
    throw new DbError(
      400,
      "23514",
      "message_conversation_closed: la conversación está cerrada"
    );
  const match = conversation && state.matches.find((m) => m.id === conversation.match_id);
  const active = (id) => {
    const p = state.profiles.get(id);
    return p && p.deleted_at === null;
  };
  if (
    !conversation ||
    !match ||
    !participates(conversation.id, body.sender_id) ||
    ![match.user_a_id, match.user_b_id].includes(body.sender_id) ||
    !active(match.user_a_id) ||
    !active(match.user_b_id)
  )
    throw new DbError(
      400,
      "23514",
      "message_sender_invalid: quien envía no está en un match vigente"
    );
  const content = typeof body.content === "string" ? body.content : "";
  if (content.trim().length === 0)
    throw new DbError(
      400,
      "23514",
      'new row for relation "messages" violates check constraint "chk_content_not_empty"'
    );
  if ([...content].length > 2000)
    throw new DbError(
      400,
      "23514",
      'new row for relation "messages" violates check constraint "chk_messages_content_length"'
    );
  const since = Date.now() - 60 * 1000;
  if (
    state.messages.filter(
      (m) => m.sender_id === body.sender_id && Date.parse(m.created_at) > since
    ).length >= 30
  )
    throw new DbError(400, "P0001", "rate_limit_exceeded: máximo 30 mensajes por minuto");
  // RLS (WITH CHECK): quien envía es la sesión y participa.
  if (body.sender_id !== uid || !visibleConversation(conversation.id, uid))
    throw rlsDenied("messages");
  if (
    body.client_token &&
    state.messages.some(
      (m) => m.sender_id === body.sender_id && m.client_token === body.client_token
    )
  )
    throw new DbError(
      409,
      "23505",
      'duplicate key value violates unique constraint "uq_messages_sender_token"'
    );
  const row = {
    id: randomUUID(),
    conversation_id: conversation.id,
    sender_id: body.sender_id,
    content,
    client_token: body.client_token ?? null,
    created_at: new Date().toISOString(),
  };
  state.messages.push(row);
  conversation.last_message_at = row.created_at;
  for (const p of state.participants)
    if (p.conversation_id === conversation.id && p.user_id === body.sender_id)
      p.last_read_at = row.created_at;
  return row;
}

function handleChat(req, res, url, body, uid, table, columns) {
  if (table === "conversations") {
    if (req.method !== "GET") throw denied(table);
    const own = state.conversations.filter((c) => visibleConversation(c.id, uid));
    return respondRows(req, res, applyFilters(own, url), columns);
  }
  if (table === "conversation_participants") {
    const visible = () =>
      state.participants.filter((p) => visibleConversation(p.conversation_id, uid));
    if (req.method === "GET")
      return respondRows(req, res, applyFilters(visible(), url), columns);
    if (req.method === "PATCH") {
      // GRANT UPDATE(last_read_at); participants_update_own.
      checkColumns(table, body, ["last_read_at"]);
      const targets = applyFilters(
        visible().filter((p) => p.user_id === uid),
        url
      );
      for (const p of targets) p.last_read_at = body.last_read_at;
      return respondRows(req, res, targets, columns);
    }
    throw denied(table);
  }
  // messages
  if (req.method === "GET") {
    const visible = state.messages.filter((m) =>
      visibleConversation(m.conversation_id, uid)
    );
    return respondRows(req, res, applyFilters(visible, url), columns);
  }
  if (req.method === "POST") {
    const row = insertMessage(body, uid);
    return respondRows(req, res, [row], columns);
  }
  throw denied(table); // sin UPDATE ni DELETE (y el trigger: message_immutable)
}
function withdrawInterest(body) {
  const { p_from: from, p_to: to } = body;
  if (!UUID_RE.test(from ?? "") || !UUID_RE.test(to ?? "") || from === to)
    throw new DbError(
      400,
      "22004",
      "interest_invalid: faltan las personas o son la misma"
    );
  if (findMatch(from, to)) return "matched";
  const before = state.interests.length;
  state.interests = state.interests.filter(
    (i) => !(i.from_user_id === from && i.to_user_id === to)
  );
  return state.interests.length < before ? "withdrawn" : "not_found";
}

// ---------------------------------------------------------------- sesión 87
/** request_account_deletion: desactiva la cuenta y anota la solicitud (idempotente). */
function requestAccountDeletion(body) {
  const user = body.p_user_id;
  if (!UUID_RE.test(user ?? ""))
    throw new DbError(400, "22004", "account_deletion_invalid");
  const profile = state.profiles.get(user);
  if (!profile) {
    if (state.deletionRequests.has(user)) return { status: "profile_absent", rooms: [] };
    throw new DbError(404, "P0002", "account_not_found");
  }
  const now = new Date().toISOString();
  if (profile.deleted_at === null) profile.deleted_at = now;
  if (!state.deletionRequests.has(user))
    state.deletionRequests.set(user, {
      user_id: user,
      requested_at: now,
      completed_at: null,
    });
  const rooms = [...state.rooms.values()]
    .filter((room) => room.owner_id === user)
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
    .map((room) => room.id);
  return { status: "pending", rooms };
}
/** delete_account_data: exige Storage vacío; borra lo propio y anonimiza el perfil. */
function deleteAccountData(body) {
  const user = body.p_user_id;
  const profile = state.profiles.get(user);
  if (!profile) {
    if (state.deletionRequests.has(user)) return { status: "profile_absent" };
    throw new DbError(403, "42501", "account_deletion_not_requested");
  }
  if (!state.deletionRequests.has(user))
    throw new DbError(403, "42501", "account_deletion_not_requested");
  if (profile.deleted_at === null)
    throw new DbError(403, "42501", "account_deletion_not_deactivated");
  const roomIds = new Set(
    [...state.rooms.values()].filter((r) => r.owner_id === user).map((r) => r.id)
  );
  const pending = [...state.objects.keys()].filter((path) =>
    roomIds.has(path.split("/")[0])
  );
  if (pending.length)
    throw new DbError(
      409,
      "55000",
      `account_deletion_storage_pending: ${pending.length} fotos`
    );
  const now = new Date().toISOString();
  state.messages = state.messages.filter((m) => m.sender_id !== user);
  state.participants = state.participants.filter((p) => p.user_id !== user);
  const gone = new Set(
    state.matches
      .filter((m) => m.user_a_id === user || m.user_b_id === user)
      .map((m) => m.id)
  );
  state.matches = state.matches.filter((m) => !gone.has(m.id));
  for (const c of state.conversations)
    if (gone.has(c.match_id)) {
      c.closed_at = now;
      c.match_id = null;
    }
  state.interests = state.interests.filter(
    (i) => i.from_user_id !== user && i.to_user_id !== user
  );
  state.interestLog = state.interestLog.filter(
    (i) => i.from_user_id !== user && i.to_user_id !== user
  );
  state.blocks = state.blocks.filter(
    (b) => b.blocker_id !== user && b.blocked_id !== user
  );
  state.responses.delete(user);
  state.preferences.delete(user);
  for (const id of roomIds) {
    state.rooms.delete(id);
    for (const [imageId, image] of state.images)
      if (image.room_id === id) state.images.delete(imageId);
  }
  Object.assign(profile, {
    full_name: "Cuenta eliminada",
    bio: null,
    avatar_url: null,
    date_of_birth: "1900-01-01",
    email_notifications_enabled: false,
  });
  return { status: "deleted" };
}
/** complete_account_deletion: solo cuando el perfil ya no existe. */
function completeAccountDeletion(body) {
  const user = body.p_user_id;
  if (state.profiles.has(user)) return false;
  const request = state.deletionRequests.get(user);
  if (!request) return false;
  request.completed_at ??= new Date().toISOString();
  return true;
}
/** auth.admin.deleteUser: borra el usuario, revoca sus sesiones y el perfil cae en cascada. */
function deleteAuthUser(res, id) {
  if (!state.users.has(id))
    return authError(res, 404, "user_not_found", "User not found");
  state.users.delete(id);
  for (const session of state.sessions.values())
    if (session.userId === id) session.revoked = true;
  state.profiles.delete(id);
  state.preferences.delete(id);
  state.responses.delete(id);
  return send(res, 200, { id });
}
/** export_own_messages(): los mensajes propios, también de chats cerrados. */
function exportOwnMessages(uid) {
  const own = state.messages.filter((m) => m.sender_id === uid);
  const firsts = new Map();
  for (const m of state.messages) {
    const first = firsts.get(m.conversation_id);
    if (!first || m.created_at < first) firsts.set(m.conversation_id, m.created_at);
  }
  const order = [...new Set(own.map((m) => m.conversation_id))].sort(
    (a, b) =>
      (firsts.get(a) ?? "").localeCompare(firsts.get(b) ?? "") || a.localeCompare(b)
  );
  return own
    .map((m) => {
      const c = state.conversations.find((x) => x.id === m.conversation_id);
      return {
        conversation_number: order.indexOf(m.conversation_id) + 1,
        conversation_closed: !c || c.closed_at !== null || c.match_id === null,
        created_at: m.created_at,
        content: m.content,
      };
    })
    .sort(
      (a, b) =>
        a.conversation_number - b.conversation_number ||
        a.created_at.localeCompare(b.created_at)
    );
}

function handleService(req, res, url, body, table) {
  // service_role (BYPASSRLS): solo lo que usa la app en el servidor.
  if (table === "rpc/request_account_deletion" && req.method === "POST")
    return send(res, 200, requestAccountDeletion(body));
  if (table === "rpc/delete_account_data" && req.method === "POST")
    return send(res, 200, deleteAccountData(body));
  if (table === "rpc/complete_account_deletion" && req.method === "POST")
    return send(res, 200, completeAccountDeletion(body));
  if (table === "account_deletion_requests" && req.method === "GET")
    return respondRows(
      req,
      res,
      applyFilters([...state.deletionRequests.values()], url),
      parseSelect(url)
    );
  if (table === "rpc/delete_own_room" && req.method === "POST") {
    return send(res, 200, deleteOwnRoom(body));
  }
  if (table === "rpc/record_interest" && req.method === "POST") {
    return send(res, 200, recordInterest(body));
  }
  if (table === "rpc/withdraw_interest" && req.method === "POST") {
    return send(res, 200, withdrawInterest(body));
  }
  if (table === "rpc/undo_match" && req.method === "POST") {
    return send(res, 200, undoMatch(body));
  }
  if (table === "rpc/room_interest_owner" && req.method === "POST") {
    return send(res, 200, roomInterestOwner(body));
  }
  if (table === "rpc/block_user" && req.method === "POST") {
    return send(res, 200, blockUser(body));
  }
  if (table === "rpc/unblock_user" && req.method === "POST") {
    return send(res, 200, unblockUser(body));
  }
  if (table === "user_blocks" && req.method === "GET") {
    return respondRows(req, res, applyFilters(state.blocks, url), parseSelect(url));
  }
  if (table === "profiles" && req.method === "GET") {
    return respondRows(req, res, candidateRows(url), null);
  }
  if (table === "compatibility_responses") {
    const columns = parseSelect(url);
    if (req.method === "GET")
      return respondRows(
        req,
        res,
        applyFilters([...state.responses.values()], url),
        columns
      );
    if (req.method === "POST") {
      if (state.responses.has(body.profile_id))
        throw new DbError(
          409,
          "23505",
          'duplicate key value violates unique constraint "compatibility_responses_pkey"'
        );
      const row = { completed_at: null, ...body, updated_at: new Date().toISOString() };
      compatibilityTrigger(null, row);
      state.responses.set(row.profile_id, row);
      return respondRows(req, res, [row], columns);
    }
    if (req.method === "PATCH") {
      const targets = applyFilters([...state.responses.values()], url);
      const updated = targets.map((old) => {
        const next = { ...old, ...body, updated_at: new Date().toISOString() };
        compatibilityTrigger(old, next);
        return next;
      });
      updated.forEach((row) => state.responses.set(row.profile_id, row));
      return respondRows(req, res, updated, columns);
    }
  }
  if (table === "rooms" && req.method === "GET") {
    return respondRows(
      req,
      res,
      applyFilters([...state.rooms.values()], url),
      parseSelect(url)
    );
  }
  if (table === "room_images") {
    const columns = parseSelect(url);
    if (req.method === "POST") {
      const row = { ...body, created_at: new Date().toISOString() };
      roomImagesTrigger(row);
      state.images.set(row.id, row);
      return respondRows(req, res, [row], columns);
    }
    if (req.method === "DELETE") {
      const targets = applyFilters([...state.images.values()], url);
      targets.forEach((image) => state.images.delete(image.id));
      return respondRows(req, res, targets, columns);
    }
  }
  throw new DbError(400, "E1SRV", `service_role no emulado para ${req.method} ${table}`);
}

// ---------------------------------------------------------------- Fase 4.2
const ownerActive = (ownerId) => state.profiles.get(ownerId)?.deleted_at === null;
/** public.is_admin(): rol admin y cuenta activa (solo si un test lo crea). */
const isActiveAdmin = (uid) => {
  const profile = state.profiles.get(uid);
  return profile?.role === "admin" && profile.deleted_at === null;
};
/** rooms_select_own, rooms_select_active_public con R7 y rooms_admin_select. */
const roomVisibleTo = (room, uid) =>
  room.owner_id === uid ||
  isActiveAdmin(uid) ||
  (room.status === "active" && room.deleted_at === null && ownerActive(room.owner_id));
const sortImages = (rows) =>
  [...rows].sort(
    (a, b) =>
      a.position - b.position ||
      a.created_at.localeCompare(b.created_at) ||
      a.id.localeCompare(b.id)
  );

/**
 * Restricciones de una fila de rooms, en el orden de PostgreSQL: NOT NULL y
 * CHECK al escribir la fila, y las FK al final de la sentencia. El mensaje
 * lleva el nombre de la restricción, como el de PostgreSQL.
 */
function roomConstraints(row) {
  for (const column of ["title", "city_id", "price_month", "available_from"])
    if (row[column] === null || row[column] === undefined)
      throw new DbError(
        400,
        "23502",
        `null value in column "${column}" of relation "rooms" violates not-null constraint`
      );
  const check = (name) =>
    new DbError(
      400,
      "23514",
      `new row for relation "rooms" violates check constraint "${name}"`
    );
  if (!(row.price_month > 0)) throw check("chk_price_positive");
  if (row.deposit_amount !== null && row.deposit_amount < 0)
    throw check("chk_deposit_nonneg");
  if (
    row.min_stay_months !== null &&
    row.max_stay_months !== null &&
    row.min_stay_months > row.max_stay_months
  )
    throw check("chk_stay_range");
  if (row.total_roommates !== null && row.total_roommates < 0)
    throw check("chk_rooms_total_roommates");
  if (row.total_rooms !== null && row.total_rooms < 1)
    throw check("chk_rooms_total_rooms");
  if (!row.features.every((key) => ROOM_FEATURE_KEYS.includes(key)))
    throw check("chk_rooms_features_catalog");
  if (new Set(row.features).size !== row.features.length)
    throw check("chk_rooms_features_unique");
  if (
    row.status === "active" &&
    (row.neighborhood_id === null ||
      row.total_roommates === null ||
      row.total_rooms === null)
  )
    throw check("chk_rooms_publishable");
  if (row.status === "active" && !row.published_at) throw check("chk_rooms_published_at");
  const fk = (name) =>
    new DbError(
      409,
      "23503",
      `insert or update on table "rooms" violates foreign key constraint "${name}"`
    );
  if (!REFERENCE.cities.some((city) => city.id === row.city_id))
    throw fk("rooms_city_id_fkey");
  if (row.neighborhood_id !== null) {
    const neighborhood = REFERENCE.neighborhoods.find(
      (n) => n.id === row.neighborhood_id
    );
    if (!neighborhood) throw fk("rooms_neighborhood_id_fkey");
    if (neighborhood.city_id !== row.city_id) throw fk("fk_rooms_neighborhood_city");
  }
}

// trg_rooms_moderation (H5, 20260926120000): solo un admin activo pone o
// quita `removed`.
function roomModeration(old, next, uid) {
  if (
    next.status !== old.status &&
    (old.status === "removed" || next.status === "removed") &&
    !isActiveAdmin(uid)
  )
    throw new DbError(
      403,
      "42501",
      "room_moderation: solo un admin puede cambiar el estado desde o hacia removed"
    );
}

/**
 * La propietaria con la cuenta activa (rooms_*_own, 4.0). Desde 20261129120000
 * un admin solo lee (rooms_admin_select): retira y restaura con admin_*.
 */
const canWriteRoom = (room, uid) => room.owner_id === uid && ownerActive(uid);

function handleUserRooms(req, res, url, body, uid, columns) {
  if (req.method === "GET") {
    const visible = [...state.rooms.values()].filter((room) => roomVisibleTo(room, uid));
    return respondRows(req, res, applyFilters(visible, url), columns);
  }
  if (req.method === "POST") {
    // GRANT por columnas: sin status (nace draft), deleted_at, approx_* ni fechas.
    checkColumns("rooms", body, ROOMS_INSERT);
    if (!canWriteRoom({ owner_id: body.owner_id }, uid)) throw rlsDenied("rooms");
    const now = new Date().toISOString();
    const row = {
      ...ROOM_DEFAULTS,
      ...body,
      id: body.id ?? randomUUID(),
      created_at: now,
      updated_at: now,
    };
    if (state.rooms.has(row.id))
      throw new DbError(
        409,
        "23505",
        'duplicate key value violates unique constraint "rooms_pkey"'
      );
    roomConstraints(row);
    state.rooms.set(row.id, row);
    return respondRows(req, res, [row], columns);
  }
  if (req.method === "PATCH") {
    // GRANT por columnas: sin id, owner_id, deleted_at, approx_* ni fechas.
    checkColumns("rooms", body, ROOMS_UPDATE);
    // USING de la RLS: las filas que no puede escribir no se tocan (0 filas).
    const targets = applyFilters(
      [...state.rooms.values()].filter((room) => canWriteRoom(room, uid)),
      url
    );
    const now = new Date().toISOString();
    const updated = targets.map((room) => {
      const next = { ...room, ...body, updated_at: now };
      roomModeration(room, next, uid);
      // trg_rooms_published_at (20261031120000): fecha nueva al pasar a
      // active; en cualquier otra escritura, la que tenía.
      next.published_at =
        next.status === "active" && room.status !== "active"
          ? new Date().toISOString()
          : room.published_at;
      roomConstraints(next);
      return next;
    });
    updated.forEach((room) => state.rooms.set(room.id, room));
    return respondRows(req, res, updated, columns);
  }
  // Desde 20261030120000 ningún cliente tiene DELETE: el borrado es
  // delete_own_room, solo con service_role.
  throw denied("rooms");
}

// delete_own_room (20261030120000), solo service_role: cuenta activa,
// propietaria, rutas canónicas; borra la habitación y la cascada se lleva
// sus filas de room_images (no los objetos). Devuelve las rutas.
const CANONICAL_PATH =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/;
function deleteOwnRoom(body) {
  const roomId = body.p_room_id;
  const userId = body.p_user_id;
  if (!roomId || !userId)
    throw new DbError(
      400,
      "22004",
      "room_delete_invalid: faltan la habitación o el usuario"
    );
  if (!ownerActive(userId))
    throw new DbError(
      403,
      "42501",
      "account_deleted: la cuenta no existe o está desactivada"
    );
  const room = state.rooms.get(roomId);
  if (!room || room.owner_id !== userId)
    throw new DbError(
      404,
      "P0002",
      "room_not_found: la habitación no existe o no es de esta cuenta"
    );
  const images = sortImages(
    [...state.images.values()].filter((i) => i.room_id === roomId)
  );
  if (
    images.some(
      (i) =>
        i.storage_path !== `${i.room_id}/${i.id}.webp` ||
        !CANONICAL_PATH.test(i.storage_path)
    )
  )
    throw new DbError(400, "23514", "room_delete_path_invalid: rutas no canónicas");
  state.rooms.delete(roomId);
  for (const image of images) state.images.delete(image.id);
  return images.map((i) => i.storage_path);
}

// trg_room_images_integrity (20261024120000), también para service_role.
function roomImagesTrigger(row) {
  const room = state.rooms.get(row.room_id);
  if (!room)
    throw new DbError(
      409,
      "23503",
      'insert or update on table "room_images" violates foreign key constraint "room_images_room_id_fkey"'
    );
  if (room.deleted_at !== null || room.status === "removed")
    throw new DbError(400, "23514", "room_not_writable: habitación retirada o eliminada");
  if (!ownerActive(room.owner_id))
    throw new DbError(400, "23514", "account_deleted: la cuenta está desactivada");
  if ([...state.images.values()].filter((i) => i.room_id === room.id).length >= 8)
    throw new DbError(400, "23514", "room_images_limit: como mucho 8 fotos");
  if (row.storage_path !== `${row.room_id}/${row.id}.webp`)
    throw new DbError(
      400,
      "23514",
      'violates check constraint "chk_room_images_storage_path"'
    );
}

const BUCKET = "room-images";
const BUCKET_MAX_BYTES = 5 * 1024 * 1024;
const storageError = (res, status, statusCode, error, message) =>
  send(res, status, { statusCode, error, message });

/**
 * Storage del bucket privado room-images. Escribir, firmar, borrar y listar
 * exigen service_role (sin políticas en storage.objects: ningún cliente
 * escribe ni lista). Las URL firmadas se sirven sin apikey hasta que caducan.
 */
function handleStorage(req, res, url, raw, isService) {
  const path = url.pathname.replace("/storage/v1", "");
  const signedPrefix = `/object/sign/${BUCKET}/`;
  if (req.method === "GET" && path.startsWith(signedPrefix)) {
    const objectPath = decodeURIComponent(path.slice(signedPrefix.length));
    const grant = state.signTokens.get(url.searchParams.get("token") ?? "");
    const object = state.objects.get(objectPath);
    if (!grant || grant.path !== objectPath || grant.expiresAt < Date.now() || !object)
      return storageError(res, 400, "403", "InvalidJWT", "invalid signature");
    res.writeHead(200, {
      "content-type": object.contentType,
      "cache-control": `max-age=${object.cacheControl}`,
    });
    return res.end(object.body);
  }
  if (!isService)
    return storageError(
      res,
      400,
      "403",
      "Unauthorized",
      "new row violates row-level security policy"
    );

  const json = () => (raw.length ? JSON.parse(raw.toString("utf8")) : {});
  if (req.method === "POST" && path === `/object/sign/${BUCKET}`) {
    const { expiresIn, paths } = json();
    return send(
      res,
      200,
      paths.map((objectPath) => {
        if (!state.objects.has(objectPath))
          return {
            path: objectPath,
            signedURL: null,
            error: "Either the object does not exist or you do not have access to it",
          };
        const token = randomBytes(16).toString("hex");
        state.signTokens.set(token, {
          path: objectPath,
          expiresAt: Date.now() + expiresIn * 1000,
        });
        return {
          path: objectPath,
          signedURL: `/object/sign/${BUCKET}/${objectPath}?token=${token}`,
          error: null,
        };
      })
    );
  }
  if (req.method === "POST" && path === `/object/list/${BUCKET}`) {
    const { prefix = "", limit = 100, offset = 0 } = json();
    const folder = prefix ? `${prefix.replace(/\/$/, "")}/` : "";
    const names = [...state.objects.keys()]
      .filter((objectPath) => objectPath.startsWith(folder))
      .map((objectPath) => objectPath.slice(folder.length))
      .sort()
      .slice(offset, offset + limit);
    return send(
      res,
      200,
      names.map((name) => ({ name, id: randomUUID(), metadata: {} }))
    );
  }
  if (req.method === "DELETE" && path === `/object/${BUCKET}`) {
    const { prefixes = [] } = json();
    const removed = prefixes.filter((objectPath) => state.objects.delete(objectPath));
    return send(
      res,
      200,
      removed.map((name) => ({ name, bucket_id: BUCKET }))
    );
  }
  const objectPrefix = `/object/${BUCKET}/`;
  if (req.method === "POST" && path.startsWith(objectPrefix)) {
    const objectPath = decodeURIComponent(path.slice(objectPrefix.length));
    const contentType = req.headers["content-type"];
    if (contentType !== "image/webp")
      return storageError(
        res,
        400,
        "415",
        "invalid_mime_type",
        `mime type ${contentType} is not supported`
      );
    if (raw.length > BUCKET_MAX_BYTES)
      return storageError(
        res,
        400,
        "413",
        "Payload too large",
        "The object exceeded the maximum allowed size"
      );
    if (state.objects.has(objectPath) && req.headers["x-upsert"] !== "true")
      return storageError(res, 400, "409", "Duplicate", "The resource already exists");
    const cacheControl =
      /max-age=(\d+)/.exec(req.headers["cache-control"] ?? "")?.[1] ?? "3600";
    state.objects.set(objectPath, { body: raw, contentType, cacheControl });
    return send(res, 200, { Key: `${BUCKET}/${objectPath}`, Id: randomUUID() });
  }
  return storageError(res, 404, "404", "not_found", "not found");
}

// ------------------------------------------------------------ Fase 7: admin_*
// 20261129120000: las políticas de admin son solo de lectura y toda escritura
// de moderación pasa por estas funciones (SECURITY DEFINER, EXECUTE solo de
// authenticated). Cada una comprueba is_admin() y escribe su registro en
// admin_action_logs en la misma operación. Mismos errores que la base de datos.
const adminFail = (status, code, message) => new DbError(status, code, message);
function adminRequire(uid) {
  if (!uid || !isActiveAdmin(uid))
    throw adminFail(
      403,
      "42501",
      "admin_forbidden: se necesita una cuenta de administración activa"
    );
  return uid;
}
function adminCleanReason(value, required) {
  const text = typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim() : "";
  if (!text) {
    if (required) throw adminFail(400, "22023", "admin_invalid: falta el motivo");
    return null;
  }
  const length = [...text].length;
  if (length < 3 || length > 1000)
    throw adminFail(
      400,
      "22023",
      "admin_invalid: el motivo debe tener entre 3 y 1000 caracteres"
    );
  return text;
}
function adminLog(adminId, action, targetType, targetId, notes) {
  state.adminLogs.push({
    id: randomUUID(),
    admin_id: adminId,
    action,
    target_type: targetType,
    target_id: targetId,
    notes,
    created_at: new Date().toISOString(),
  });
}
const openReportsFor = (pred) =>
  state.reports.filter((r) => ["pending", "in_review"].includes(r.status) && pred(r))
    .length;
const adminHistory = (targetType, targetId) =>
  state.adminLogs
    .filter((l) => l.target_type === targetType && l.target_id === targetId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 50)
    .map((l) => ({
      action: l.action,
      notes: l.notes,
      created_at: l.created_at,
      admin_name: state.profiles.get(l.admin_id)?.full_name ?? null,
    }));
const contains = (value, search) =>
  !search ||
  String(value ?? "")
    .toLowerCase()
    .includes(String(search).toLowerCase());
function checkPaging(body) {
  const limit = body.p_limit ?? 25;
  const offset = body.p_offset ?? 0;
  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100 ||
    !Number.isInteger(offset) ||
    offset < 0 ||
    offset > 10000
  )
    throw adminFail(400, "22023", "admin_invalid: filtros no válidos");
  return { limit, offset };
}
function page(rows, body) {
  const { limit, offset } = checkPaging(body);
  return rows
    .slice(offset, offset + limit)
    .map((r) => ({ ...r, total_count: rows.length }));
}
const byCreatedDesc = (a, b) =>
  b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id);

function adminListUsers(body) {
  const {
    p_search: q,
    p_status: s = "all",
    p_role: role = "all",
    p_onboarding: ob = "all",
  } = body;
  if (
    !["all", "active", "suspended"].includes(s) ||
    !["all", "user", "admin"].includes(role) ||
    !["all", "complete", "incomplete"].includes(ob)
  )
    throw adminFail(400, "22023", "admin_invalid: filtros no válidos");
  const rows = [...state.profiles.values()]
    .filter((p) => contains(p.full_name, q) || p.id === q)
    .filter((p) => s === "all" || (s === "active") === (p.deleted_at === null))
    .filter((p) => role === "all" || p.role === role)
    .filter(
      (p) => ob === "all" || (ob === "complete") === (p.onboarding_completed_at !== null)
    )
    .map((p) => ({
      id: p.id,
      full_name: p.full_name,
      role: p.role,
      seeking_status: p.seeking_status,
      created_at: p.created_at ?? new Date(0).toISOString(),
      onboarding_completed_at: p.onboarding_completed_at ?? null,
      deleted_at: p.deleted_at,
      open_reports: openReportsFor((r) => r.reported_user_id === p.id),
      rooms_count: [...state.rooms.values()].filter((r) => r.owner_id === p.id).length,
    }))
    .filter((p) => !body.p_reported || p.open_reports > 0)
    .sort(byCreatedDesc);
  return page(rows, body);
}
function lastSuspensionByAdmin(userId) {
  const last = state.adminLogs
    .filter(
      (l) =>
        l.target_id === userId &&
        ["user_suspended", "user_reactivated"].includes(l.action)
    )
    .at(-1);
  return last?.action === "user_suspended";
}
function adminGetUser(body) {
  const p = state.profiles.get(body.p_user_id);
  if (!p) throw adminFail(404, "P0002", "admin_not_found: la cuenta no existe");
  return {
    id: p.id,
    full_name: p.full_name,
    bio: p.bio ?? null,
    role: p.role,
    seeking_status: p.seeking_status,
    created_at: p.created_at ?? new Date(0).toISOString(),
    onboarding_completed_at: p.onboarding_completed_at ?? null,
    deleted_at: p.deleted_at,
    suspended_by_admin: p.deleted_at !== null && lastSuspensionByAdmin(p.id),
    deletion_requested_at:
      state.deletionRequests.get(p.id)?.completed_at === null
        ? state.deletionRequests.get(p.id).requested_at
        : null,
    has_questionnaire: state.responses.has(p.id),
    matches_count: state.matches.filter(
      (m) => m.user_a_id === p.id || m.user_b_id === p.id
    ).length,
    blocked_by_count: state.blocks.filter((b) => b.blocked_id === p.id).length,
    rooms: [...state.rooms.values()]
      .filter((r) => r.owner_id === p.id)
      .map((r) => ({
        id: r.id,
        title: r.title,
        status: r.status,
        created_at: r.created_at,
      })),
    reports_received: state.reports
      .filter((r) => r.reported_user_id === p.id)
      .sort(byCreatedDesc)
      .slice(0, 20)
      .map((r) => ({
        id: r.id,
        reason: r.reason,
        status: r.status,
        created_at: r.created_at,
        room_id: r.reported_room_id,
      })),
    reports_made_count: state.reports.filter((r) => r.reporter_id === p.id).length,
    history: adminHistory("user", p.id),
  };
}
const cityName = (id) => REFERENCE.cities.find((c) => c.id === id)?.name ?? null;
const neighborhoodName = (id) =>
  REFERENCE.neighborhoods.find((n) => n.id === id)?.name ?? null;
function adminListRooms(body) {
  const { p_search: q, p_status: s = "all" } = body;
  if (!["all", "draft", "active", "paused", "rented", "removed"].includes(s))
    throw adminFail(400, "22023", "admin_invalid: filtros no válidos");
  const rows = [...state.rooms.values()]
    .filter((r) => s === "all" || r.status === s)
    .map((r) => {
      const owner = state.profiles.get(r.owner_id);
      return {
        id: r.id,
        title: r.title,
        status: r.status,
        city_name: cityName(r.city_id),
        neighborhood_name: neighborhoodName(r.neighborhood_id),
        price_month: r.price_month,
        owner_id: r.owner_id,
        owner_name: owner?.full_name ?? "",
        owner_deactivated: owner?.deleted_at !== null,
        created_at: r.created_at,
        published_at: r.published_at ?? null,
        open_reports: openReportsFor((x) => x.reported_room_id === r.id),
      };
    })
    .filter((r) => contains(r.title, q) || contains(r.owner_name, q) || r.id === q)
    .filter((r) => !body.p_reported || r.open_reports > 0)
    .sort(byCreatedDesc);
  return page(rows, body);
}
function adminGetRoom(body) {
  const r = state.rooms.get(body.p_room_id);
  if (!r) throw adminFail(404, "P0002", "admin_not_found: la habitación no existe");
  const owner = state.profiles.get(r.owner_id);
  return {
    id: r.id,
    title: r.title,
    description: r.description ?? null,
    status: r.status,
    price_month: r.price_month,
    city_name: cityName(r.city_id),
    neighborhood_name: neighborhoodName(r.neighborhood_id),
    house_rules: r.house_rules ?? null,
    roommate_preferences: r.roommate_preferences ?? null,
    created_at: r.created_at,
    updated_at: r.updated_at,
    published_at: r.published_at ?? null,
    images_count: [...state.images.values()].filter((i) => i.room_id === r.id).length,
    owner: owner
      ? {
          id: owner.id,
          full_name: owner.full_name,
          deactivated: owner.deleted_at !== null,
        }
      : null,
    reports: state.reports
      .filter((x) => x.reported_room_id === r.id)
      .sort(byCreatedDesc)
      .slice(0, 20)
      .map((x) => ({
        id: x.id,
        reason: x.reason,
        status: x.status,
        description: x.description,
        created_at: x.created_at,
      })),
    history: adminHistory("room", r.id),
  };
}
function adminMetrics() {
  const profiles = [...state.profiles.values()];
  const rooms = [...state.rooms.values()];
  const count = (rows, pred) => rows.filter(pred).length;
  return {
    generated_at: new Date().toISOString(),
    users: {
      total: profiles.length,
      active: count(profiles, (p) => p.deleted_at === null),
      suspended: count(profiles, (p) => p.deleted_at !== null),
      admins: count(profiles, (p) => p.role === "admin"),
      onboarding_complete: count(profiles, (p) => p.onboarding_completed_at),
      new_7d: profiles.length,
      new_30d: profiles.length,
    },
    questionnaires: state.responses.size,
    rooms: Object.fromEntries([
      ["total", rooms.length],
      ...["draft", "active", "paused", "rented", "removed"].map((s) => [
        s,
        count(rooms, (r) => r.status === s),
      ]),
      ["published_7d", count(rooms, (r) => r.published_at)],
    ]),
    interests: {
      total: state.interests.length,
      last_7d: state.interests.length,
      with_room: count(state.interests, (i) => i.room_id),
    },
    matches: { total: state.matches.length, last_7d: state.matches.length },
    conversations: {
      open: count(state.conversations, (c) => c.closed_at === null),
      closed: count(state.conversations, (c) => c.closed_at !== null),
      active_7d: count(state.conversations, (c) => c.last_message_at),
    },
    messages: { last_7d: state.messages.length, last_30d: state.messages.length },
    blocks: state.blocks.length,
    reports: {
      ...Object.fromEntries(
        ["pending", "in_review", "resolved", "dismissed"].map((s) => [
          s,
          count(state.reports, (r) => r.status === s),
        ])
      ),
      last_7d: state.reports.length,
      avg_hours_to_close_30d: null,
    },
    admin_actions_7d: state.adminLogs.length,
  };
}
function adminSuspendUser(adminId, body) {
  const reason = adminCleanReason(body.p_reason, true);
  const p = state.profiles.get(body.p_user_id);
  if (!p) throw adminFail(404, "P0002", "admin_not_found: la cuenta no existe");
  if (p.id === adminId)
    throw adminFail(400, "23514", "admin_state: no puedes suspender tu propia cuenta");
  if (p.role === "admin")
    throw adminFail(
      400,
      "23514",
      "admin_state: no se suspende a otra cuenta de administración"
    );
  if (p.deleted_at !== null)
    throw adminFail(400, "23514", "admin_state: la cuenta ya está desactivada");
  p.deleted_at = new Date().toISOString();
  adminLog(adminId, "user_suspended", "user", p.id, reason);
  return "suspended";
}
function adminReactivateUser(adminId, body) {
  const reason = adminCleanReason(body.p_reason, true);
  const p = state.profiles.get(body.p_user_id);
  if (!p) throw adminFail(404, "P0002", "admin_not_found: la cuenta no existe");
  if (p.deleted_at === null)
    throw adminFail(400, "23514", "admin_state: la cuenta ya está activa");
  if (state.deletionRequests.get(p.id)?.completed_at === null)
    throw adminFail(
      400,
      "23514",
      "admin_state: la cuenta tiene una eliminación pendiente"
    );
  if (!lastSuspensionByAdmin(p.id))
    throw adminFail(
      400,
      "23514",
      "admin_state: solo se reactiva una cuenta suspendida desde el panel"
    );
  p.deleted_at = null;
  adminLog(adminId, "user_reactivated", "user", p.id, reason);
  return "reactivated";
}
function adminRemoveRoom(adminId, body) {
  const reason = adminCleanReason(body.p_reason, true);
  const r = state.rooms.get(body.p_room_id);
  if (!r) throw adminFail(404, "P0002", "admin_not_found: la habitación no existe");
  if (r.status === "removed")
    throw adminFail(400, "23514", "admin_state: la habitación ya está retirada");
  const before = r.status;
  r.status = "removed";
  r.updated_at = new Date().toISOString();
  adminLog(adminId, "room_removed", "room", r.id, `${reason} [antes: ${before}]`);
  return "removed";
}
function adminRestoreRoom(adminId, body) {
  const reason = adminCleanReason(body.p_reason, true);
  const r = state.rooms.get(body.p_room_id);
  if (!r) throw adminFail(404, "P0002", "admin_not_found: la habitación no existe");
  if (r.status !== "removed")
    throw adminFail(400, "23514", "admin_state: la habitación no está retirada");
  r.status = "paused";
  r.updated_at = new Date().toISOString();
  adminLog(adminId, "room_restored", "room", r.id, reason);
  return "paused";
}
function adminSetReportStatus(adminId, body) {
  const { p_status: status, p_measure: measure = "none" } = body;
  if (
    !["pending", "in_review", "resolved", "dismissed"].includes(status) ||
    !["none", "suspend_user", "remove_room"].includes(measure)
  )
    throw adminFail(400, "22023", "admin_invalid: estado o medida no válidos");
  const report = state.reports.find((r) => r.id === body.p_report_id);
  if (!report) throw adminFail(404, "P0002", "admin_not_found: el reporte no existe");
  const closed = ["resolved", "dismissed"].includes(report.status);
  if (
    report.status === status ||
    status === "pending" ||
    (closed && status !== "in_review")
  )
    throw adminFail(400, "23514", "admin_state: cambio de estado no permitido");
  if (measure !== "none" && status !== "resolved")
    throw adminFail(400, "23514", "admin_state: las medidas solo se aplican al resolver");
  if (
    (measure === "suspend_user" && !report.reported_user_id) ||
    (measure === "remove_room" && !report.reported_room_id)
  )
    throw adminFail(400, "23514", "admin_state: la medida no corresponde al reporte");
  const notes = adminCleanReason(
    body.p_notes,
    ["resolved", "dismissed"].includes(status) || closed
  );
  // Todo o nada, como la transacción: la medida se comprueba antes de escribir.
  const snapshot = structuredClone({
    reports: state.reports,
    logs: state.adminLogs,
    profiles: [...state.profiles.entries()],
    rooms: [...state.rooms.entries()],
  });
  try {
    const nowClosed = ["resolved", "dismissed"].includes(status);
    Object.assign(report, {
      status,
      resolution_notes: notes ?? report.resolution_notes,
      resolved_by: nowClosed ? adminId : null,
      resolved_at: nowClosed ? new Date().toISOString() : null,
    });
    adminLog(
      adminId,
      closed ? "report_reopened" : `report_${status}`,
      "report",
      report.id,
      notes
    );
    const why = notes ?? `Medida del reporte ${report.id}`;
    if (measure === "suspend_user")
      adminSuspendUser(adminId, { p_user_id: report.reported_user_id, p_reason: why });
    if (measure === "remove_room")
      adminRemoveRoom(adminId, { p_room_id: report.reported_room_id, p_reason: why });
  } catch (error) {
    state.reports = snapshot.reports;
    state.adminLogs = snapshot.logs;
    state.profiles = new Map(snapshot.profiles);
    state.rooms = new Map(snapshot.rooms);
    throw error;
  }
  return status;
}
const ADMIN_RPC = {
  admin_list_users: (_uid, body) => adminListUsers(body),
  admin_get_user: (_uid, body) => adminGetUser(body),
  admin_list_rooms: (_uid, body) => adminListRooms(body),
  admin_get_room: (_uid, body) => adminGetRoom(body),
  admin_metrics: () => adminMetrics(),
  admin_suspend_user: adminSuspendUser,
  admin_reactivate_user: adminReactivateUser,
  admin_remove_room: adminRemoveRoom,
  admin_restore_room: adminRestoreRoom,
  admin_set_report_status: adminSetReportStatus,
};
function handleAdminRpc(res, body, uid, name) {
  const admin = adminRequire(uid);
  return send(res, 200, ADMIN_RPC[name](admin, body ?? {}));
}

function handleRest(req, res, url, body, uid, isService) {
  const table = url.pathname.replace("/rest/v1/", "");
  if (isService && !(table in REFERENCE))
    return handleService(req, res, url, body, table);
  const columns = parseSelect(url);

  if (table in REFERENCE) {
    if (req.method !== "GET") throw denied(table);
    return respondRows(req, res, applyFilters(REFERENCE[table], url), columns);
  }
  if (
    table.startsWith("rpc/admin_") &&
    req.method === "POST" &&
    uid &&
    table.slice(4) in ADMIN_RPC
  )
    return handleAdminRpc(res, body, uid, table.slice(4));
  if (table === "rpc/export_own_messages" && req.method === "POST" && uid)
    return send(res, 200, exportOwnMessages(uid));
  if (table.startsWith("rpc/"))
    // Solo service_role tiene EXECUTE de las funciones que usa la app.
    throw new DbError(403, "42501", `permission denied for function ${table.slice(4)}`);
  if (!uid && table === "rooms") {
    // anon (20261031120100): SELECT solo de las 20 columnas públicas; leer,
    // filtrar u ordenar por cualquier otra (o `select=*`) es 42501. Filas:
    // rooms_select_active_public (R7). Ninguna escritura.
    if (req.method !== "GET") throw denied(table);
    if (requestColumns(url).some((column) => !ANON_ROOM_COLUMNS.includes(column)))
      throw denied(table);
    const visible = [...state.rooms.values()].filter((room) => roomVisibleTo(room, null));
    return respondRows(req, res, applyFilters(visible, url), columns);
  }
  if (!uid && table === "room_images") {
    // room_images_select_public: fotos de habitaciones públicas (R7).
    if (req.method !== "GET") throw denied(table);
    const visible = [...state.images.values()].filter((image) => {
      const room = state.rooms.get(image.room_id);
      return room && roomVisibleTo(room, null);
    });
    return respondRows(req, res, sortImages(applyFilters(visible, url)), columns);
  }
  if (!uid) throw denied(table); // anon: sin privilegios útiles en estas tablas

  if (table === "compatibility_responses") {
    // compatibility_responses_select_own; sin INSERT/UPDATE/DELETE (GRANT,
    // 20261007120000): authenticated nunca escribe aquí.
    if (req.method !== "GET") throw denied(table);
    const own = [...state.responses.values()].filter((r) => r.profile_id === uid);
    return respondRows(req, res, applyFilters(own, url), columns);
  }

  if (table === "interests" || table === "matches") {
    // interests_select_participant y matches_select_participant; sin INSERT,
    // UPDATE ni DELETE para authenticated (20261126120000). HEAD: conteo.
    if (req.method !== "GET" && req.method !== "HEAD") throw denied(table);
    const own =
      table === "interests"
        ? state.interests.filter((i) => i.from_user_id === uid || i.to_user_id === uid)
        : state.matches.filter((m) => m.user_a_id === uid || m.user_b_id === uid);
    return respondRows(req, res, applyFilters(own, url), columns);
  }

  if (["conversations", "conversation_participants", "messages"].includes(table))
    return handleChat(req, res, url, body, uid, table, columns);

  if (table === "user_blocks") {
    // user_blocks_select_own: solo los bloqueos que ha hecho; sin escritura.
    if (req.method !== "GET") throw denied(table);
    const own = state.blocks.filter((b) => b.blocker_id === uid);
    return respondRows(req, res, applyFilters(own, url), columns);
  }
  if (table === "reports" || table === "admin_action_logs")
    return handleReports(req, res, url, body, uid, table, columns);

  if (table === "rooms") return handleUserRooms(req, res, url, body, uid, columns);
  if (table === "room_images") {
    // room_images_select (R7): las fotos de las habitaciones que puede ver.
    // Sin INSERT, UPDATE ni DELETE para authenticated (20261024120000).
    if (req.method !== "GET") throw denied(table);
    const visible = [...state.images.values()].filter((image) => {
      const room = state.rooms.get(image.room_id);
      return room && roomVisibleTo(room, uid);
    });
    return respondRows(req, res, sortImages(applyFilters(visible, url)), columns);
  }

  if (table === "profiles") {
    // profiles_select_own_even_if_deleted: solo la fila propia, también
    // eliminada (Fase 2.9, H4: ya no existe profiles_select_authenticated).
    // profiles_admin_select: un admin activo (creado con /__test/make-admin)
    // lee todos los perfiles, como en la base de datos; escribir sigue
    // limitado a su fila (suspender es admin_suspend_user).
    const visible = () =>
      [...state.profiles.values()].filter((p) => p.id === uid || isActiveAdmin(uid));
    if (req.method === "GET")
      return respondRows(req, res, applyFilters(visible(), url), columns);
    if (req.method === "POST") {
      checkColumns(table, body, PROFILE_INSERT);
      // profiles_insert_own: id = auth.uid(), role user, sin deleted_at.
      if (body.id !== uid) throw rlsDenied(table);
      if (state.profiles.has(body.id))
        throw new DbError(
          409,
          "23505",
          'duplicate key value violates unique constraint "profiles_pkey"'
        );
      if (!body.seeking_status)
        throw new DbError(
          400,
          "23502",
          'null value in column "seeking_status" of relation "profiles" violates not-null constraint'
        );
      const row = {
        bio: null,
        instagram_handle: null,
        avatar_url: null,
        email_notifications_enabled: true,
        onboarding_completed_at: null,
        ...body,
        role: "user",
        deleted_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      onboardingTrigger(row);
      state.profiles.set(row.id, row);
      return respondRows(req, res, [row], columns);
    }
    if (req.method === "PATCH") {
      checkColumns(table, body, PROFILE_UPDATE);
      if (typeof body.bio === "string" && [...body.bio].length > 500) {
        throw new DbError(
          400,
          "23514",
          'new row violates check constraint "chk_profiles_bio_length"'
        );
      }
      if (
        typeof body.instagram_handle === "string" &&
        !/^[a-z0-9._]{1,30}$/.test(body.instagram_handle)
      ) {
        throw new DbError(
          400,
          "23514",
          'new row violates check constraint "chk_profiles_instagram_handle"'
        );
      }
      // profiles_update_own: dueño y cuenta activa (20260930130000).
      const targets = applyFilters(visible(), url).filter(
        (p) => p.id === uid && p.deleted_at === null
      );
      const updated = targets.map((p) => ({
        ...p,
        ...body,
        updated_at: new Date().toISOString(),
      }));
      updated.forEach(onboardingTrigger);
      updated.forEach((p) => state.profiles.set(p.id, p));
      return respondRows(req, res, updated, columns);
    }
  }

  if (table === "housing_preferences") {
    // housing_preferences_select_own.
    const own = () => [...state.preferences.values()].filter((p) => p.profile_id === uid);
    const activeOwner = () => state.profiles.get(uid)?.deleted_at === null;
    if (req.method === "GET")
      return respondRows(req, res, applyFilters(own(), url), columns);
    if (req.method === "POST") {
      checkColumns(table, body, PREFS_INSERT);
      if (!state.profiles.has(body.profile_id)) {
        throw new DbError(
          409,
          "23503",
          'insert or update on table "housing_preferences" violates foreign key constraint "housing_preferences_profile_id_fkey"'
        );
      }
      // housing_preferences_insert_own: dueño con cuenta activa.
      if (body.profile_id !== uid || !activeOwner()) throw rlsDenied(table);
      if (state.preferences.has(uid))
        throw new DbError(
          409,
          "23505",
          'duplicate key value violates unique constraint "housing_preferences_pkey"'
        );
      const row = {
        profile_id: uid,
        ...EMPTY_PREFS,
        ...body,
        updated_at: new Date().toISOString(),
      };
      preferencesTriggers(row);
      state.preferences.set(uid, row);
      return respondRows(req, res, [row], columns);
    }
    if (req.method === "PATCH") {
      checkColumns(table, body, PREFS_UPDATE);
      // housing_preferences_update_own: dueño con cuenta activa.
      const targets = activeOwner() ? applyFilters(own(), url) : [];
      const updated = targets.map((p) => ({
        ...p,
        ...body,
        updated_at: new Date().toISOString(),
      }));
      updated.forEach(preferencesTriggers);
      updated.forEach((p) => state.preferences.set(p.profile_id, p));
      return respondRows(req, res, updated, columns);
    }
  }
  throw new DbError(404, "42P01", `relation "public.${table}" does not exist`);
}

// ---------------------------------------------------------------- test hooks
/** Respuestas sembradas: `answer` (1 por defecto) en cada id de `ids`. */
function seededAnswers(params) {
  const answer = Number(params.get("answer") ?? "1");
  return Object.fromEntries(
    (params.get("ids") ?? "")
      .split(",")
      .filter(Boolean)
      .map((k) => [k, answer])
  );
}
/** Máximo de una columna `integer` de PostgreSQL. */
const PG_INTEGER_MAX = 2147483647;
/**
 * `version` de una siembra, que llega como texto de la URL. Dos reglas
 * distintas:
 *   - Valor: el rango de la columna `questionnaire_version` (`integer NOT
 *     NULL`, `CHECK >= 1`), de 1 a 2147483647.
 *   - Formato: una convención de este mock, no de PostgreSQL. Solo se acepta
 *     la forma decimal canónica, la que emiten los helpers de siembra
 *     (`String(version)`): sin signo, espacios ni ceros a la izquierda.
 *     PostgreSQL convertiría en 2 textos como '02', ' 2 ' o '+2'; el mock los
 *     rechaza a propósito.
 * Si falta o no cumple las dos reglas (vacía, "null", "0", "1.5"…), null: la
 * siembra responde 400 sin guardar nada. No se usa `Number()` sin más:
 * `Number(null)` y `Number("")` dan 0.
 */
function seedVersion(params) {
  const raw = params.get("version");
  if (raw === null || !/^[1-9][0-9]*$/.test(raw)) return null;
  const version = Number(raw);
  return version <= PG_INTEGER_MAX ? version : null;
}
function findUser(email) {
  return [...state.users.values()].find(
    (u) => u.email === String(email ?? "").toLowerCase()
  );
}
function handleTest(req, res, url) {
  const email = url.searchParams.get("email");
  switch (url.pathname) {
    case "/__test/reset":
      reset();
      return send(res, 200, { ok: true });
    case "/__test/outbox": {
      const mail = state.outbox
        .filter((m) => m.to === String(email).toLowerCase())
        .at(-1);
      return mail ? send(res, 200, mail) : send(res, 404, { error: "sin correo" });
    }
    case "/__test/deactivate": {
      // Operación de servidor (borrado de cuenta), fuera del alcance del cliente.
      const user = findUser(email);
      const profile = user && state.profiles.get(user.id);
      if (!profile) return send(res, 404, { error: "sin perfil" });
      profile.deleted_at = new Date().toISOString();
      return send(res, 200, { ok: true });
    }
    case "/__test/user": {
      const user = findUser(email);
      if (!user) return send(res, 404, { error: "sin usuario" });
      return send(res, 200, {
        id: user.id,
        profile: state.profiles.get(user.id) ?? null,
        preferences: state.preferences.get(user.id) ?? null,
        compatibility: state.responses.get(user.id) ?? null,
      });
    }
    case "/__test/log":
      return send(res, 200, state.log);
    case "/__test/make-admin": {
      // Solo para E1: en Supabase el rol lo cambia el servidor con
      // service_role (nunca un cliente). Convierte la cuenta en admin activo.
      const user = findUser(email);
      const profile = user && state.profiles.get(user.id);
      if (!profile) return send(res, 404, { error: "sin perfil" });
      profile.role = "admin";
      return send(res, 200, { id: user.id });
    }
    case "/__test/seed-room": {
      // Habitación de una usuaria con perfil (datos de servidor). Parámetros:
      // email, title, status (draft por defecto), photos (número de fotos ya
      // subidas, con su objeto) y complete=1 (barrio, compañeros y
      // dormitorios: lo que exige la publicación). Para la búsqueda pública
      // (sesión 71), opcionales: price, available_from, neighborhood (slug),
      // features (lista con comas), pets, smoking y students (1 o 0),
      // min_stay, max_stay, roommates, bedrooms, description, house_rules,
      // roommate_preferences y published_at (si es active y no se indica,
      // ahora, como el trigger).
      const user = findUser(email);
      if (!user || !state.profiles.get(user.id))
        return send(res, 404, { error: "sin perfil" });
      const q = url.searchParams;
      const id = randomUUID();
      const complete = q.get("complete") === "1";
      const now = new Date().toISOString();
      const status = q.get("status") ?? "draft";
      const int = (key, fallback) => (q.has(key) ? Number(q.get(key)) : fallback);
      const flag = (key, column) => (q.has(key) ? { [column]: q.get(key) === "1" } : {});
      const hood = q.has("neighborhood")
        ? REFERENCE.neighborhoods.find((n) => n.slug === q.get("neighborhood"))
        : REFERENCE.neighborhoods[0];
      const text = (key) => (q.has(key) ? { [key]: q.get(key) } : {});
      state.rooms.set(id, {
        ...ROOM_DEFAULTS,
        id,
        owner_id: user.id,
        title: q.get("title") ?? "Habitación E1",
        status,
        city_id: BCN,
        price_month: int("price", 450),
        available_from: q.get("available_from") ?? "2026-11-01",
        ...(complete
          ? {
              neighborhood_id: hood.id,
              total_roommates: int("roommates", 2),
              total_rooms: int("bedrooms", 3),
            }
          : {}),
        features: q.get("features") ? q.get("features").split(",") : [],
        min_stay_months: int("min_stay", null),
        max_stay_months: int("max_stay", null),
        ...flag("pets", "pets_allowed"),
        ...flag("smoking", "smoking_allowed"),
        ...flag("students", "students_only"),
        ...text("description"),
        ...text("house_rules"),
        ...text("roommate_preferences"),
        published_at: status === "active" ? (q.get("published_at") ?? now) : null,
        created_at: now,
        updated_at: now,
      });
      const photos = Number(q.get("photos") ?? "0");
      for (let n = 0; n < photos; n += 1) {
        const imageId = randomUUID();
        const storagePath = `${id}/${imageId}.webp`;
        state.images.set(imageId, {
          id: imageId,
          room_id: id,
          storage_path: storagePath,
          position: n,
          created_at: new Date(Date.now() + n).toISOString(),
        });
        state.objects.set(storagePath, {
          body: TINY_WEBP,
          contentType: "image/webp",
          cacheControl: "600",
        });
      }
      return send(res, 200, { id });
    }
    case "/__test/room": {
      // Estado de una habitación: su fila, sus fotos y los objetos de su carpeta.
      const id = url.searchParams.get("id") ?? "";
      return send(res, 200, {
        room: state.rooms.get(id) ?? null,
        images: [...state.images.values()].filter((image) => image.room_id === id),
        objects: [...state.objects.keys()].filter((objectPath) =>
          objectPath.startsWith(`${id}/`)
        ),
      });
    }
    case "/__test/seed-own-response": {
      // Test propio ya guardado (datos de servidor), p. ej. en una versión
      // anterior del cuestionario. Parámetros: email, version (obligatoria),
      // ids (separados por comas), answer (valor para todas), completed ("1").
      const user = findUser(email);
      if (!user || !state.profiles.get(user.id))
        return send(res, 404, { error: "sin perfil" });
      const q = url.searchParams;
      const version = seedVersion(q);
      if (version === null) return send(res, 400, { error: "version no válida" });
      const now = new Date().toISOString();
      state.responses.set(user.id, {
        profile_id: user.id,
        questionnaire_version: version,
        answers: seededAnswers(q),
        completed_at: q.get("completed") === "1" ? now : null,
        updated_at: now,
      });
      return send(res, 200, { ok: true });
    }
    case "/__test/interests": {
      // Fase 5.1: intereses y matches guardados (para comprobar el resultado).
      return send(res, 200, { interests: state.interests, matches: state.matches });
    }
    case "/__test/safety": {
      // Sesión 83: bloqueos, reportes y registro de admin guardados.
      return send(res, 200, {
        blocks: state.blocks,
        reports: state.reports,
        adminLogs: state.adminLogs,
      });
    }
    case "/__test/seed-chat": {
      // Sesión 87: un match con su conversación y un mensaje de cada persona
      // (a y b, por id). closed=1 la cierra como undo_match.
      const a = url.searchParams.get("a");
      const b = url.searchParams.get("b");
      if (!state.profiles.get(a) || !state.profiles.get(b))
        return send(res, 404, { error: "sin perfil" });
      const created = new Date().toISOString();
      const match = {
        id: randomUUID(),
        user_a_id: a < b ? a : b,
        user_b_id: a < b ? b : a,
        room_id: null,
        compatibility_score: 70,
        created_at: created,
      };
      state.matches.push(match);
      openMatchConversation(match);
      const conversation = state.conversations.at(-1);
      [
        [a, url.searchParams.get("fromA") ?? "Hola"],
        [b, url.searchParams.get("fromB") ?? "Hola también"],
      ].forEach(([sender, content], index) =>
        state.messages.push({
          id: randomUUID(),
          conversation_id: conversation.id,
          sender_id: sender,
          content,
          client_token: randomUUID(),
          created_at: new Date(Date.now() + index).toISOString(),
        })
      );
      if (url.searchParams.get("closed") === "1") {
        state.matches = state.matches.filter((m) => m !== match);
        conversation.closed_at = new Date().toISOString();
        conversation.match_id = null;
      }
      return send(res, 200, { conversation: conversation.id });
    }
    case "/__test/signups": {
      // Sesión 88: abre o cierra el registro público (open=0|1).
      state.signupsOpen = url.searchParams.get("open") !== "0";
      return send(res, 200, { open: state.signupsOpen });
    }
    case "/__test/request-deletion": {
      // Sesión 88: una eliminación pedida que se quedó a medias (por id).
      try {
        return send(
          res,
          200,
          requestAccountDeletion({ p_user_id: url.searchParams.get("id") })
        );
      } catch (error) {
        return send(res, 400, { code: error.code, message: error.message });
      }
    }
    case "/__test/account-deletion": {
      // Sesión 87: lo que queda de una cuenta (por id) tras eliminarla.
      const id = url.searchParams.get("id");
      return send(res, 200, {
        userExists: state.users.has(id),
        profile: state.profiles.get(id) ?? null,
        request: state.deletionRequests.get(id) ?? null,
        activeSessions: [...state.sessions.values()].filter(
          (session) => session.userId === id && !session.revoked
        ).length,
        rooms: [...state.rooms.values()].filter((room) => room.owner_id === id).length,
        objects: [...state.objects.keys()],
        messages: state.messages.map((m) => ({
          sender_id: m.sender_id,
          content: m.content,
        })),
        conversations: state.conversations.map((c) => ({
          id: c.id,
          closed: c.closed_at !== null || c.match_id === null,
        })),
        reports: state.reports.map((r) => ({
          reporter_id: r.reporter_id,
          reported_user_id: r.reported_user_id,
        })),
      });
    }
    case "/__test/chat": {
      // Fase 6: conversaciones, participantes y mensajes guardados.
      return send(res, 200, {
        conversations: state.conversations,
        participants: state.participants,
        messages: state.messages,
      });
    }
    case "/__test/seed-message": {
      // Fase 6: un mensaje de otra persona (por id), con las reglas del trigger.
      const from = url.searchParams.get("from");
      const conversationId = url.searchParams.get("conversation");
      try {
        return send(
          res,
          200,
          insertMessage(
            {
              conversation_id: conversationId,
              sender_id: from,
              content: url.searchParams.get("content") ?? "Hola",
              client_token: randomUUID(),
            },
            from
          )
        );
      } catch (error) {
        return send(res, 400, { code: error.code, message: error.message });
      }
    }
    case "/__test/seed-interest": {
      // Fase 5.1: un «Me interesa» ya enviado por otra persona (datos de
      // servidor). Parámetros: from (id) y to (email).
      const to = findUser(email);
      const from = url.searchParams.get("from");
      if (!to || !state.profiles.get(from))
        return send(res, 404, { error: "sin perfil" });
      try {
        return send(res, 200, {
          status: recordInterest({ p_from: from, p_to: to.id, p_score: 50 }),
        });
      } catch (error) {
        // Sesión 83: lo que rechaza la base de datos (bloqueo, límites).
        return send(res, 400, { code: error.code, message: error.message });
      }
    }
    case "/__test/seed-candidate": {
      // Otra persona que ya terminó onboarding y test (datos de servidor).
      // Parámetros: email, name, birth, role, deleted, budget_min, budget_max,
      // neighborhoods (ids separados por comas), version (obligatoria: la del
      // test guardado), ids y answer (valor para todas), bio e instagram.
      const q = url.searchParams;
      const version = seedVersion(q);
      if (version === null) return send(res, 400, { error: "version no válida" });
      const id = randomUUID();
      const now = new Date().toISOString();
      state.users.set(id, { id, email: String(email).toLowerCase(), created_at: now });
      state.profiles.set(id, {
        id,
        full_name: q.get("name") ?? "Candidata",
        date_of_birth: q.get("birth") ?? "2001-03-15",
        avatar_url: null,
        bio: q.get("bio"),
        instagram_handle: q.get("instagram"),
        seeking_status: "looking_for_room",
        role: q.get("role") ?? "user",
        email_notifications_enabled: true,
        onboarding_completed_at: now,
        created_at: now,
        updated_at: now,
        deleted_at: q.get("deleted") === "1" ? now : null,
      });
      const number = (key) => (q.get(key) === null ? null : Number(q.get(key)));
      state.preferences.set(id, {
        profile_id: id,
        ...EMPTY_PREFS,
        city_id: q.get("city") ?? BCN,
        budget_min: number("budget_min"),
        budget_max: number("budget_max"),
        preferred_neighborhood_ids: q.get("neighborhoods")
          ? q.get("neighborhoods").split(",")
          : [],
        university_id: q.get("university"),
        updated_at: now,
      });
      state.responses.set(id, {
        profile_id: id,
        questionnaire_version: version,
        answers: seededAnswers(q),
        completed_at: now,
        updated_at: now,
      });
      return send(res, 200, { id });
    }
    default:
      return send(res, 404, {});
  }
}

// ---------------------------------------------------------------- servidor
const server = createServer((req, res) => {
  const chunks = [];
  req.on("data", (chunk) => chunks.push(chunk));
  req.on("end", () => {
    const rawBuffer = Buffer.concat(chunks);
    const raw = rawBuffer.toString("utf8");
    const url = new URL(req.url, SELF);
    if (req.method === "OPTIONS") {
      return send(res, 204, undefined, {
        "access-control-allow-headers": "*",
        "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS",
      });
    }
    if (url.pathname.startsWith("/__test/")) return handleTest(req, res, url);

    const apikey = req.headers.apikey;
    const bearer = (req.headers.authorization ?? "").replace(/^Bearer /, "");
    state.log.push({
      method: req.method,
      path: url.pathname,
      apikeyIsAnon: apikey === MOCK_ANON_KEY,
      apikeyIsService: apikey === MOCK_SERVICE_ROLE_KEY,
      bearerRole:
        bearer === MOCK_ANON_KEY
          ? "anon"
          : bearer === MOCK_SERVICE_ROLE_KEY
            ? "service_role"
            : (verifyJwt(bearer)?.role ?? "none"),
    });
    // El enlace del email y las URL firmadas de Storage los abre el
    // navegador sin apikey, como en Supabase.
    const isVerifyLink = url.pathname === "/auth/v1/verify";
    const isSignedObject =
      req.method === "GET" &&
      url.pathname.startsWith(`/storage/v1/object/sign/${BUCKET}/`);
    const isService =
      apikey === MOCK_SERVICE_ROLE_KEY && bearer === MOCK_SERVICE_ROLE_KEY;
    if (!isVerifyLink && !isSignedObject && apikey !== MOCK_ANON_KEY && !isService)
      return authError(res, 401, "no_api_key", "Invalid API key");
    // La clave service_role solo vale para REST, Storage y, desde la sesión 87,
    // DELETE /auth/v1/admin/users/<id> (eliminar la cuenta propia).
    const adminUserDelete =
      req.method === "DELETE" &&
      /^\/auth\/v1\/admin\/users\/[0-9a-f-]{36}$/.test(url.pathname);
    if (
      isService &&
      !adminUserDelete &&
      !url.pathname.startsWith("/rest/v1/") &&
      !url.pathname.startsWith("/storage/v1/")
    )
      return authError(res, 401, "no_api_key", "service_role solo en REST y Storage");
    if (adminUserDelete && !isService)
      return authError(res, 403, "not_admin", "User not allowed");
    if (adminUserDelete) return deleteAuthUser(res, url.pathname.split("/").pop());
    if (url.pathname.startsWith("/storage/v1/")) {
      try {
        return handleStorage(req, res, url, rawBuffer, isService);
      } catch (error) {
        console.error(error);
        return storageError(res, 500, "500", "internal", "internal mock error");
      }
    }

    let body = {};
    try {
      body = raw ? JSON.parse(raw) : {};
    } catch {
      return pgError(res, 400, "PGRST102", "Invalid JSON");
    }
    try {
      if (url.pathname.startsWith("/auth/v1/")) return handleAuth(req, res, url, body);
      if (url.pathname.startsWith("/rest/v1/")) {
        const claims =
          bearer && bearer !== MOCK_ANON_KEY && !isService ? verifyJwt(bearer) : null;
        if (bearer && bearer !== MOCK_ANON_KEY && !isService && !claims)
          return pgError(res, 401, "PGRST301", "JWT expired");
        return handleRest(
          req,
          res,
          url,
          Array.isArray(body) ? body[0] : body,
          claims?.sub ?? null,
          isService
        );
      }
      return send(res, 404, {});
    } catch (error) {
      if (error instanceof DbError || error.status)
        return pgError(res, error.status, error.code, error.message);
      console.error(error);
      return pgError(res, 500, "XX000", "internal mock error");
    }
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`mock-supabase listo en ${SELF} (app ${APP_ORIGIN})`);
});
