#!/usr/bin/env node
/**
 * Comprobación de la configuración de Netlify del repositorio (sesión 91),
 * sin conectarse a Netlify. Verifica que la opción A (docs/NETLIFY_PREVIEWS.md,
 * §3) sigue activa en el código:
 *
 *   - netlify.toml de la raíz existe y sus contextos `deploy-preview` y
 *     `branch-deploy` tienen un `command` que termina en `exit 1`, sin `||`,
 *     `;` ni nada después, y sin construir la app (`npm`, `next`, `build`);
 *   - no hay otras secciones que cambien producción ([build],
 *     [context.production], [context.<rama>]) ni variables de entorno o
 *     valores que parezcan claves;
 *   - no hay otro netlify.toml en el repositorio (si el panel tuviera un
 *     «Base directory», Netlify leería ese y no el de la raíz).
 *
 *   node scripts/netlify-config-check.mjs   (npm run check:netlify-config)
 *
 * Lo que NO puede comprobar: el ajuste del panel (Deploy Previews: «None»),
 * el «Base directory» real ni las variables del equipo. Eso lo confirma el
 * propietario en el panel.
 */
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const BLOCKED_CONTEXTS = ["deploy-preview", "branch-deploy"];

/** Quita comentarios (# fuera de comillas) y líneas vacías. */
function activeLines(text) {
  const out = [];
  for (const raw of text.split(/\r?\n/)) {
    let inSingle = false;
    let inDouble = false;
    let line = "";
    for (const ch of raw) {
      if (ch === "'" && !inDouble) inSingle = !inSingle;
      else if (ch === '"' && !inSingle) inDouble = !inDouble;
      else if (ch === "#" && !inSingle && !inDouble) break;
      line += ch;
    }
    if (line.trim()) out.push(line.trim());
  }
  return out;
}

/** Secciones y sus pares clave = valor (TOML mínimo: lo que usa este archivo). */
function parseSections(text) {
  const sections = new Map();
  let current = "";
  sections.set(current, []);
  for (const line of activeLines(text)) {
    const header = line.match(/^\[\[?\s*([^\]]+?)\s*\]\]?$/);
    if (header) {
      current = header[1];
      if (!sections.has(current)) sections.set(current, []);
      else sections.get(current).push({ key: "__duplicate__", value: "" });
      continue;
    }
    const pair = line.match(/^([A-Za-z0-9_.-]+)\s*=\s*(.*)$/);
    sections
      .get(current)
      .push(pair ? { key: pair[1], value: pair[2] } : { key: "", value: line });
  }
  return sections;
}

/** El valor de una cadena TOML básica ("…" o '…'), o null. */
function stringValue(value) {
  const m = value.match(/^"((?:[^"\\]|\\.)*)"$/) ?? value.match(/^'([^']*)'$/);
  return m ? m[1] : null;
}

/**
 * Errores de un netlify.toml de la raíz frente a la opción A. Nunca incluye
 * valores en los mensajes.
 * @param {string} text
 * @returns {string[]}
 */
export function checkNetlifyToml(text) {
  const errors = [];
  const sections = parseSections(text);

  if (sections.get("").length > 0)
    errors.push("hay claves fuera de una sección: cambiarían todos los contextos");

  for (const name of sections.keys()) {
    if (name === "") continue;
    if (!BLOCKED_CONTEXTS.some((context) => name === `context.${context}`))
      errors.push(
        `[${name}]: sección no permitida (la opción A no cambia producción ni otros contextos)`
      );
  }

  for (const context of BLOCKED_CONTEXTS) {
    const entries = sections.get(`context.${context}`);
    if (!entries) {
      errors.push(
        `[context.${context}]: falta; ese contexto se construiría con el comando del panel`
      );
      continue;
    }
    if (entries.some((entry) => entry.key === "__duplicate__"))
      errors.push(`[context.${context}]: sección repetida`);
    const commands = entries.filter((entry) => entry.key === "command");
    if (commands.length !== 1) {
      errors.push(`[context.${context}]: debe tener exactamente un command`);
      continue;
    }
    for (const entry of entries)
      if (entry.key !== "command")
        errors.push(
          `[context.${context}]: clave no permitida (${entry.key || "línea no reconocida"})`
        );
    const command = stringValue(commands[0].value);
    if (command === null) {
      errors.push(`[context.${context}]: command no es una cadena simple`);
      continue;
    }
    if (!/(^|&&\s*)exit\s+1\s*$/.test(command))
      errors.push(`[context.${context}]: command debe terminar en «exit 1»`);
    if (/\|\||;|\|(?!\|)|`|\$\(/.test(command.replace(/'[^']*'/g, "")))
      errors.push(
        `[context.${context}]: command no puede llevar ||, ;, tuberías ni sustituciones`
      );
    if (/\b(npm|npx|pnpm|yarn|next|node|build)\b/.test(command.replace(/'[^']*'/g, "")))
      errors.push(`[context.${context}]: command no puede construir ni ejecutar la app`);
  }

  if (/environment/i.test(activeLines(text).join("\n")))
    errors.push("no debe definir variables de entorno");
  if (
    /SUPABASE|SERVICE_ROLE|SECRET|KEY|eyJ[A-Za-z0-9_-]{10,}|sb_(secret|publishable)_/.test(
      activeLines(text).join("\n")
    )
  )
    errors.push("contiene algo que parece una variable o una clave");

  return errors;
}

/** Otros netlify.toml del repositorio, fuera de la raíz (sin node_modules ni .git). */
export function findNestedNetlifyToml(root) {
  const found = [];
  const skip = new Set([
    "node_modules",
    ".git",
    ".next",
    "test-results",
    "playwright-report",
  ]);
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (skip.has(entry.name)) continue;
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name === "netlify.toml" && dir !== root)
        found.push(relative(root, path));
    }
  };
  walk(root);
  return found;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
  const file = join(root, "netlify.toml");
  const errors = existsSync(file)
    ? checkNetlifyToml(readFileSync(file, "utf8"))
    : [
        "netlify.toml de la raíz: no existe (los previews se construirían con el comando del panel)",
      ];
  for (const nested of findNestedNetlifyToml(root))
    errors.push(
      `${nested}: otro netlify.toml; con un «Base directory» en el panel, Netlify leería ese`
    );
  for (const error of errors) console.error(`ERROR: ${error}`);
  if (errors.length > 0) {
    console.error(
      `\n${errors.length} error(es): la opción A de Netlify no está activa en el repositorio.`
    );
    process.exit(1);
  }
  console.log(
    "netlify.toml: opción A activa (previews y branch deploys fallan a propósito, producción sin cambios).\n" +
      "El ajuste del panel (Deploy Previews: «None») no se puede comprobar desde aquí."
  );
}
