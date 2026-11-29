#!/usr/bin/env bash
# Conciliación de las fotos en staging (sesión 92): solo lectura, después de
# la guarda. Envuelve tests/supabase/room-images-reconcile.sh (tres niveles de
# solo lectura). Salida: 0 sin inconsistencias, 1 con inconsistencias, 2 no
# verificable. Se ejecuta antes y después de las pruebas de fotos.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
# shellcheck source=scripts/staging/guard.sh
source "$ROOT/scripts/staging/guard.sh"
export PGSSLMODE="${PGSSLMODE:-require}"
ROOMLY_RECONCILE_DB_URL="$STAGING_DB_URL" exec bash "$ROOT/tests/supabase/room-images-reconcile.sh" "$@"
