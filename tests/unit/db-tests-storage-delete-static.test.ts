import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Sesión 96. Los archivos `tests/db/[0-9]*.sql` corren también en Supabase
 * real (`run.sh rls` de staging y el workflow de validación), donde el trigger
 * de plataforma de Storage rechaza cualquier DELETE directo en
 * `storage.objects` o `storage.buckets` («Direct deletion from storage tables
 * is not allowed»). El shim local no lo reproduce, así que un DELETE así pasa
 * en local y rompe la suite en real (run 27 con `tests/db/19`; paso 11 de
 * staging con `tests/db/31`).
 *
 * Este test falla si un archivo hace un DELETE directo en Storage fuera de:
 *   - una cadena `$$…$$` (lo que se pasa a `roomly_test.expect_blocked` para
 *     comprobar que un cliente NO puede borrar), o
 *   - un bloque `do $$ … $$` que captura ese mismo error de Supabase.
 * Heurístico: no interpreta SQL dinámico.
 */
const DB_DIR = join(process.cwd(), "tests", "db");
const files = readdirSync(DB_DIR).filter((f) => /^\d.*\.sql$/.test(f));

function stripCommentsAndDollarQuotes(sql: string): string {
  return sql.replace(/--[^\n]*/g, "").replace(/\$\$[\s\S]*?\$\$/g, "$$$$");
}

describe("tests/db: sin DELETE directo en Storage fuera de bloques controlados", () => {
  it("encuentra los archivos de la suite", () => {
    expect(files.length).toBeGreaterThan(30);
  });

  it.each(files)("%s", (file) => {
    const sql = stripCommentsAndDollarQuotes(readFileSync(join(DB_DIR, file), "utf8"));
    expect(sql).not.toMatch(/\b(delete\s+from|truncate)\s+(table\s+)?storage\./i);
  });

  it("detecta un DELETE directo (control)", () => {
    const bad = "reset role;\ndelete from storage.objects where name = 'x';\n";
    expect(stripCommentsAndDollarQuotes(bad)).toMatch(/\bdelete\s+from\s+storage\./i);
  });

  it("acepta el DELETE dentro de $$…$$ (control)", () => {
    const ok = "select roomly_test.expect_blocked($$delete from storage.objects$$, 'x');";
    expect(stripCommentsAndDollarQuotes(ok)).not.toMatch(/\bdelete\s+from\s+storage\./i);
  });
});
