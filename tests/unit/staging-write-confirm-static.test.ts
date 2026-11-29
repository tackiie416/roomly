import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Sesión 92 — la segunda confirmación de staging no es decorativa: todo
// script de scripts/staging/ que escribe en la base de datos (COMMIT o
// --single-transaction sobre STAGING_DB_URL) llama a
// roomly_staging_require_write_confirm después de la guarda. El selftest
// (staging-selftest.sh) lo prueba en ejecución; esto evita que un script
// nuevo se olvide.

const DIR = "scripts/staging";
const scripts = readdirSync(DIR).filter(
  (f) => f.endsWith(".sh") && f !== "staging-selftest.sh"
);

describe("scripts de staging", () => {
  it("todos los que se conectan cargan la guarda", () => {
    for (const file of scripts) {
      const text = readFileSync(join(DIR, file), "utf8");
      // run.sh no se conecta: solo llama a los otros scripts.
      if (!text.includes("STAGING_DB_URL") || file === "guard.sh" || file === "run.sh")
        continue;
      expect(text, file).toMatch(/source "\$ROOT\/scripts\/staging\/guard\.sh"/);
    }
  });

  it("los que escriben exigen STAGING_WRITE_CONFIRM en el propio script", () => {
    const writers = scripts.filter((file) => {
      const text = readFileSync(join(DIR, file), "utf8");
      return /echo "commit;"|--single-transaction/.test(text);
    });
    expect(writers.sort()).toEqual(["apply-migrations.sh", "seed-demo.sh"]);
    for (const file of writers) {
      expect(readFileSync(join(DIR, file), "utf8"), file).toContain(
        "roomly_staging_require_write_confirm"
      );
    }
  });

  it("la confirmación es un texto exacto, distinto de STAGING_CONFIRM", () => {
    const guard = readFileSync(join(DIR, "guard.sh"), "utf8");
    expect(guard).toContain('ROOMLY_STAGING_WRITE_CONFIRM="escribir-en-roomly-staging"');
    expect(guard).toMatch(
      /"\$\{STAGING_WRITE_CONFIRM:-\}" != "\$ROOMLY_STAGING_WRITE_CONFIRM"/
    );
  });

  it("escribir exige el ref de staging declarado (sesión 93)", () => {
    const guard = readFileSync(join(DIR, "guard.sh"), "utf8");
    const fn = guard.slice(guard.indexOf("roomly_staging_require_write_confirm() {"));
    expect(fn).toMatch(/DEPLOY_STAGING_SUPABASE_REF/);
    const run = readFileSync(join(DIR, "run.sh"), "utf8");
    expect(run).toMatch(/check-config\)\n\s+require_staging_ref/);
    expect(run).toMatch(
      /require_write_confirm\(\) \{[\s\S]*?require_staging_ref[\s\S]*?\n\}/
    );
  });

  it("toda conexión exige el ref declarado y las de lectura son de solo lectura (sesión 93)", () => {
    const guard = readFileSync(join(DIR, "guard.sh"), "utf8");
    const main = guard.slice(
      0,
      guard.indexOf("roomly_staging_require_write_confirm() {")
    );
    expect(main).toMatch(/falta DEPLOY_STAGING_SUPABASE_REF/);
    expect(main).not.toMatch(/if \[ -n "\$\{DEPLOY_STAGING_SUPABASE_REF:-\}" \]/);
    for (const file of ["preflight.sh", "seed-demo.sh", "reconcile.sh"]) {
      const text = readFileSync(join(DIR, file), "utf8");
      if (file === "reconcile.sh") continue; // la solo lectura está en room-images-reconcile.sh
      expect(text, file).toContain("default_transaction_read_only=on");
    }
  });
});
