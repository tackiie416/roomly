#!/usr/bin/env node
/**
 * Comprobación de la configuración de un despliegue (staging o producción),
 * sesión 87. No se conecta a ningún servicio: solo mira las variables de
 * entorno del proceso. Nunca imprime un valor; cada problema nombra la
 * variable y la regla (docs/STAGING.md).
 *
 *   node scripts/deploy-config-check.mjs --target=staging
 *   node scripts/deploy-config-check.mjs --target=production
 *   node scripts/deploy-config-check.mjs --target=preview
 *   node scripts/deploy-config-check.mjs --target=auto
 *
 * `preview` (sesión 89) es para los Deploy Previews y las branch deploys:
 * nunca la clave service_role ni secretos de validación, y Supabase solo si
 * su ref está en la allow-list explícita PREVIEW_ALLOWED_SUPABASE_REFS (y no
 * es el de staging ni el de producción). Sin Supabase también vale: el
 * preview no tiene backend. `auto` elige el target con las variables de la
 * plataforma (Netlify: CONTEXT; Vercel: VERCEL_ENV) y, fuera de ellas, no
 * comprueba nada (`docs/NETLIFY_PREVIEWS.md`).
 *
 * Sale con 1 si hay algún error. Las advertencias no hacen fallar.
 *
 * Reglas (las comprueba tests/unit/deploy-config-check.test.ts):
 *   - Supabase: URL https de un proyecto (`<ref>.supabase.co`), nunca local
 *     ni un proyecto de validación prohibido (`uwxb…`, y los de
 *     DEPLOY_FORBIDDEN_SUPABASE_REFS); la clave anon y la service_role son del
 *     mismo proyecto que la URL cuando son JWT, cada una con su rol, y
 *     distintas;
 *   - ninguna NEXT_PUBLIC_* lleva la clave service_role ni una clave secreta;
 *   - NEXT_PUBLIC_SITE_URL https, sin ruta, y no localhost;
 *   - NEXT_PUBLIC_CHAT_REALTIME, "true" o "false".
 */

/** Prefijos de refs que nunca pueden ser staging ni producción (CLAUDE.md). */
const BUILTIN_FORBIDDEN_REF_PREFIXES = ["uwxb"];

const REQUIRED = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_SITE_URL",
];

/** Payload de un JWT, sin verificar la firma; `null` si no es un JWT. */
function jwtPayload(value) {
  const parts = String(value).split(".");
  if (parts.length !== 3) return null;
  try {
    const json = Buffer.from(parts[1], "base64url").toString("utf8");
    const payload = JSON.parse(json);
    return payload && typeof payload === "object" ? payload : null;
  } catch {
    return null;
  }
}

function isLocalHost(hostname) {
  return (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    /^127\./.test(hostname) ||
    hostname === "0.0.0.0" ||
    hostname === "[::1]" ||
    /^10\./.test(hostname) ||
    /^192\.168\./.test(hostname)
  );
}

function parseUrl(value) {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

/** Variables que nunca deben llegar al build de un preview. */
const PREVIEW_FORBIDDEN_VARS = [
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_VALIDATION_SERVICE_ROLE_KEY",
  "SUPABASE_VALIDATION_DB_URL",
  "SUPABASE_VALIDATION_ANON_KEY",
  "STAGING_DB_URL",
  "E2E_MAILBOX_CONFIG",
];

/**
 * Variables de herramientas que no deben llegar al entorno de la app
 * desplegada (staging o producción). Se comprueban solo en la plataforma, con
 * las variables de la app: en la máquina de la persona que ejecuta
 * scripts/staging/ es normal tenerlas (sesión 91).
 */
const TOOLING_ONLY_VARS = [
  "SUPABASE_VALIDATION_SERVICE_ROLE_KEY",
  "SUPABASE_VALIDATION_DB_URL",
  "SUPABASE_VALIDATION_ANON_KEY",
  "STAGING_DB_URL",
  "E2E_MAILBOX_CONFIG",
];

const splitRefs = (value) =>
  String(value ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

/**
 * Target según la plataforma, sin conectarse: Netlify pone CONTEXT
 * (production, deploy-preview, branch-deploy, dev) y Vercel VERCEL_ENV
 * (production, preview, development). `null` si no hay plataforma (local o
 * CI): entonces no hay nada que comprobar.
 * Un CONTEXT o VERCEL_ENV desconocido se trata como preview (lo más
 * restrictivo para un despliegue que no es producción).
 *
 * @param {Record<string, string | undefined>} env
 * @returns {"production" | "preview" | null}
 */
export function detectDeployTarget(env) {
  const netlify = env.NETLIFY === "true" || env.CONTEXT !== undefined;
  if (netlify && env.CONTEXT) {
    if (env.CONTEXT === "production") return "production";
    if (env.CONTEXT === "dev") return null;
    return "preview";
  }
  if (env.VERCEL_ENV) {
    if (env.VERCEL_ENV === "production") return "production";
    if (env.VERCEL_ENV === "development") return null;
    return "preview";
  }
  if (netlify) return "preview";
  return null;
}

/**
 * Reglas de un Deploy Preview o branch deploy (sesión 89). No puede
 * demostrar a qué base de datos llegará el preview: solo que el build no
 * lleva claves de servidor y que, si lleva Supabase, es un proyecto que el
 * propietario ha declarado de previews.
 *
 * @param {Record<string, string | undefined>} env
 * @returns {{ errors: string[], warnings: string[] }}
 */
function checkPreviewConfig(env) {
  const errors = [];
  const warnings = [];
  for (const name of PREVIEW_FORBIDDEN_VARS)
    if (env[name] && String(env[name]).trim())
      errors.push(`${name}: un preview no puede tener esta variable`);

  for (const [name, value] of Object.entries(env)) {
    if (!value) continue;
    if (/^sb_secret_/.test(value))
      errors.push(`${name}: un preview no puede llevar una clave secreta de Supabase`);
    const payload = jwtPayload(value);
    if (payload?.role === "service_role")
      errors.push(`${name}: un preview no puede llevar un JWT con el rol service_role`);
  }

  const rawUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!rawUrl) {
    if (anon) errors.push("NEXT_PUBLIC_SUPABASE_ANON_KEY: hay clave sin URL de Supabase");
    warnings.push(
      "NEXT_PUBLIC_SUPABASE_URL: sin Supabase; el preview no tendrá backend (es lo más seguro)"
    );
    return { errors, warnings };
  }
  const url = parseUrl(rawUrl);
  const match =
    url?.protocol === "https:" &&
    url.pathname === "/" &&
    !url.search &&
    url.hostname.match(/^([a-z0-9]{20})\.supabase\.co$/);
  if (!match) {
    errors.push(
      "NEXT_PUBLIC_SUPABASE_URL: en un preview debe ser https://<ref>.supabase.co para poder comprobar el proyecto"
    );
    return { errors, warnings };
  }
  const ref = match[1];
  const allowed = splitRefs(env.PREVIEW_ALLOWED_SUPABASE_REFS);
  const forbidden = [
    ...BUILTIN_FORBIDDEN_REF_PREFIXES,
    ...splitRefs(env.DEPLOY_FORBIDDEN_SUPABASE_REFS),
    ...splitRefs(env.DEPLOY_PRODUCTION_SUPABASE_REF),
    ...splitRefs(env.DEPLOY_STAGING_SUPABASE_REF),
  ];
  if (forbidden.some((prefix) => ref.startsWith(prefix)))
    errors.push(
      "NEXT_PUBLIC_SUPABASE_URL: el preview apunta a un proyecto prohibido (validación, histórico, staging o producción)"
    );
  else if (!allowed.includes(ref))
    errors.push(
      "NEXT_PUBLIC_SUPABASE_URL: el proyecto no está en PREVIEW_ALLOWED_SUPABASE_REFS; no se puede demostrar que el preview está aislado"
    );
  if (!anon) errors.push("NEXT_PUBLIC_SUPABASE_ANON_KEY: falta");
  else {
    const payload = jwtPayload(anon);
    if (payload && payload.role !== "anon")
      errors.push("NEXT_PUBLIC_SUPABASE_ANON_KEY: el JWT no tiene el rol anon");
    if (payload?.ref && payload.ref !== ref)
      errors.push("NEXT_PUBLIC_SUPABASE_ANON_KEY: es de otro proyecto de Supabase");
  }
  return { errors, warnings };
}

/**
 * @param {Record<string, string | undefined>} env
 * @param {{ target: "staging" | "production" | "preview" }} options
 * @returns {{ errors: string[], warnings: string[] }}
 */
export function checkDeployConfig(env, { target }) {
  const errors = [];
  const warnings = [];
  if (target === "preview") return checkPreviewConfig(env);
  if (target !== "staging" && target !== "production")
    return { errors: [`--target debe ser staging, production o preview`], warnings };

  for (const name of REQUIRED)
    if (!env[name] || !String(env[name]).trim()) errors.push(`${name}: falta`);

  // Supabase URL y ref.
  let ref = null;
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL
    ? parseUrl(env.NEXT_PUBLIC_SUPABASE_URL)
    : null;
  if (env.NEXT_PUBLIC_SUPABASE_URL && !supabaseUrl)
    errors.push("NEXT_PUBLIC_SUPABASE_URL: no es una URL");
  if (supabaseUrl) {
    if (supabaseUrl.protocol !== "https:")
      errors.push("NEXT_PUBLIC_SUPABASE_URL: debe ser https");
    if (isLocalHost(supabaseUrl.hostname))
      errors.push("NEXT_PUBLIC_SUPABASE_URL: apunta a una máquina local");
    if (supabaseUrl.pathname !== "/" || supabaseUrl.search)
      errors.push("NEXT_PUBLIC_SUPABASE_URL: debe ser solo el origen, sin ruta");
    const match = supabaseUrl.hostname.match(/^([a-z0-9]{20})\.supabase\.co$/);
    if (match) ref = match[1];
    else
      warnings.push(
        "NEXT_PUBLIC_SUPABASE_URL: no es <ref>.supabase.co; no se puede comprobar el proyecto"
      );
  }
  const forbidden = [
    ...BUILTIN_FORBIDDEN_REF_PREFIXES,
    ...String(env.DEPLOY_FORBIDDEN_SUPABASE_REFS ?? "")
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean),
  ];
  if (ref && forbidden.some((prefix) => ref.startsWith(prefix)))
    errors.push(
      "NEXT_PUBLIC_SUPABASE_URL: es un proyecto prohibido para despliegues (validación o histórico)"
    );

  // Sesión 91: staging y producción nunca comparten proyecto. Con los refs
  // declarados (opcionales), staging solo puede usar el suyo y nunca el de
  // producción, y producción nunca el de staging.
  const productionRefs = splitRefs(env.DEPLOY_PRODUCTION_SUPABASE_REF);
  const stagingRefs = splitRefs(env.DEPLOY_STAGING_SUPABASE_REF);
  if (ref && target === "staging") {
    if (productionRefs.includes(ref))
      errors.push("NEXT_PUBLIC_SUPABASE_URL: staging apunta al proyecto de producción");
    if (stagingRefs.length > 0 && !stagingRefs.includes(ref))
      errors.push(
        "NEXT_PUBLIC_SUPABASE_URL: no es el proyecto declarado en DEPLOY_STAGING_SUPABASE_REF"
      );
  }
  if (ref && target === "production") {
    if (stagingRefs.includes(ref))
      errors.push("NEXT_PUBLIC_SUPABASE_URL: producción apunta al proyecto de staging");
    if (productionRefs.length > 0 && !productionRefs.includes(ref))
      errors.push(
        "NEXT_PUBLIC_SUPABASE_URL: no es el proyecto declarado en DEPLOY_PRODUCTION_SUPABASE_REF"
      );
  }

  // Sesión 91: credenciales de herramientas (validación, staging por psql,
  // buzón del E2) que la app desplegada nunca necesita.
  for (const name of TOOLING_ONLY_VARS)
    if (env[name] && String(env[name]).trim())
      errors.push(
        `${name}: es de las herramientas de validación o staging; no debe estar en la app`
      );

  // Claves.
  const anon = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service = env.SUPABASE_SERVICE_ROLE_KEY;
  if (anon && service && anon === service)
    errors.push("NEXT_PUBLIC_SUPABASE_ANON_KEY: es igual a la clave service_role");
  if (anon) {
    if (/^sb_secret_/.test(anon))
      errors.push("NEXT_PUBLIC_SUPABASE_ANON_KEY: es una clave secreta, no la pública");
    const payload = jwtPayload(anon);
    if (payload) {
      if (payload.role !== "anon")
        errors.push("NEXT_PUBLIC_SUPABASE_ANON_KEY: el JWT no tiene el rol anon");
      if (ref && payload.ref && payload.ref !== ref)
        errors.push("NEXT_PUBLIC_SUPABASE_ANON_KEY: es de otro proyecto de Supabase");
    } else if (!/^sb_publishable_/.test(anon))
      warnings.push(
        "NEXT_PUBLIC_SUPABASE_ANON_KEY: formato no reconocido (ni JWT ni sb_publishable_)"
      );
  }
  if (service) {
    if (/^sb_publishable_/.test(service))
      errors.push("SUPABASE_SERVICE_ROLE_KEY: es la clave pública, no la de servidor");
    const payload = jwtPayload(service);
    if (payload) {
      if (payload.role !== "service_role")
        errors.push("SUPABASE_SERVICE_ROLE_KEY: el JWT no tiene el rol service_role");
      if (ref && payload.ref && payload.ref !== ref)
        errors.push("SUPABASE_SERVICE_ROLE_KEY: es de otro proyecto de Supabase");
    } else if (!/^sb_secret_/.test(service))
      warnings.push(
        "SUPABASE_SERVICE_ROLE_KEY: formato no reconocido (ni JWT ni sb_secret_)"
      );
  }

  // Ninguna variable pública con un secreto.
  for (const [name, value] of Object.entries(env)) {
    if (!name.startsWith("NEXT_PUBLIC_") || !value) continue;
    if (name.includes("SERVICE") || name.includes("SECRET"))
      errors.push(`${name}: una variable NEXT_PUBLIC_* no puede llevar un secreto`);
    if (service && value === service)
      errors.push(`${name}: contiene la clave service_role`);
    if (/^sb_secret_/.test(value)) errors.push(`${name}: contiene una clave secreta`);
    const payload = jwtPayload(value);
    if (payload?.role === "service_role")
      errors.push(`${name}: contiene un JWT con el rol service_role`);
  }

  // Sitio.
  const site = env.NEXT_PUBLIC_SITE_URL ? parseUrl(env.NEXT_PUBLIC_SITE_URL) : null;
  if (env.NEXT_PUBLIC_SITE_URL && !site)
    errors.push("NEXT_PUBLIC_SITE_URL: no es una URL");
  if (site) {
    if (site.protocol !== "https:") errors.push("NEXT_PUBLIC_SITE_URL: debe ser https");
    if (isLocalHost(site.hostname))
      errors.push("NEXT_PUBLIC_SITE_URL: apunta a una máquina local");
    if (site.pathname !== "/" || site.search || site.hash)
      errors.push("NEXT_PUBLIC_SITE_URL: debe ser solo el origen, sin ruta");
    if (supabaseUrl && site.hostname === supabaseUrl.hostname)
      errors.push("NEXT_PUBLIC_SITE_URL: es la URL de Supabase, no la de la app");
    if (
      target === "production" &&
      /(^|[.-])(staging|preview|test)([.-]|$)/.test(site.hostname)
    )
      errors.push("NEXT_PUBLIC_SITE_URL: parece un dominio de staging en producción");
  }

  const realtime = env.NEXT_PUBLIC_CHAT_REALTIME;
  if (
    realtime !== undefined &&
    realtime !== "" &&
    realtime !== "true" &&
    realtime !== "false"
  )
    errors.push('NEXT_PUBLIC_CHAT_REALTIME: debe ser "true" o "false"');

  if (env.NODE_ENV && env.NODE_ENV !== "production")
    warnings.push("NODE_ENV: un despliegue debe construirse con NODE_ENV=production");

  return { errors, warnings };
}

function main() {
  const arg = process.argv.find((value) => value.startsWith("--target="));
  let target = arg ? arg.slice("--target=".length) : "";
  if (target === "auto") {
    const detected = detectDeployTarget(process.env);
    if (!detected) {
      console.log(
        "Sin plataforma de despliegue (ni CONTEXT de Netlify ni VERCEL_ENV): nada que comprobar."
      );
      return;
    }
    target = detected;
    console.log(`Target detectado: ${target}.`);
  }
  const { errors, warnings } = checkDeployConfig(process.env, { target });
  for (const warning of warnings) console.warn(`aviso: ${warning}`);
  for (const error of errors) console.error(`error: ${error}`);
  if (errors.length) {
    console.error(
      `\n${errors.length} error(es): la configuración de ${target || "?"} no es válida.`
    );
    process.exit(1);
  }
  console.log(
    `Configuración de ${target} correcta (${warnings.length} aviso(s)). No se ha conectado a ningún servicio.`
  );
}

if (import.meta.url === `file://${process.argv[1]}`) main();
