#!/usr/bin/env bash
# Suite SQL de tests/db (RLS, GRANT, triggers y funciones) contra staging
# (sesión 92), con los roles reales de Supabase. Reutiliza el runner de la
# validación (tests/supabase/sql-suite-lib.sh): una sesión por archivo, cada
# una en BEGIN … ROLLBACK, con la marca comprobada dentro de la sesión, y una
# comprobación final de que no queda nada. Escribe solo dentro de esas
# transacciones revertidas, así que no exige STAGING_WRITE_CONFIRM.
#
# Ejecutarlo ANTES de seed-demo: algunos tests cuentan filas y los datos de
# demostración los harían fallar sin que haya un defecto.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
# shellcheck source=scripts/staging/guard.sh
source "$ROOT/scripts/staging/guard.sh"
export PGSSLMODE="${PGSSLMODE:-require}"
# La sesión de cada test vuelve a comprobar la marca exacta de staging.
export ROOMLY_VALIDATION_MARKER="$ROOMLY_STAGING_MARKER"
# shellcheck source=tests/supabase/sql-suite-lib.sh
source "$ROOT/tests/supabase/sql-suite-lib.sh"

roomly_sql_run_suite "$STAGING_DB_URL" "$ROOT"/tests/db/[0-9]*.sql
echo "RESULTADO: suite SQL completa en staging (cada archivo revertido con ROLLBACK)"
