#!/usr/bin/env bash
# Carga (o borra, con --cleanup) los datos ficticios de staging, en una
# transacción y después de la guarda de staging (sesión 88).
#   bash scripts/staging/seed-demo.sh            # carga
#   bash scripts/staging/seed-demo.sh --cleanup  # borra y verifica (sesión 91)
#   bash scripts/staging/seed-demo.sh --verify   # solo verifica, sin escribir
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
file="$ROOT/scripts/staging/seed-demo.sql"
verify=0
case "${1:-}" in
  "") ;;
  --cleanup) file="$ROOT/scripts/staging/cleanup-demo.sql"; verify=1 ;;
  --verify) file=""; verify=1 ;;
  *) echo "uso: $0 [--cleanup|--verify]" >&2; exit 2 ;;
esac
# shellcheck source=scripts/staging/guard.sh
source "$ROOT/scripts/staging/guard.sh"
if [ -n "$file" ]; then roomly_staging_require_write_confirm; fi
export PGSSLMODE="${PGSSLMODE:-require}"
if [ -n "$file" ]; then
  # «-f -» lee el SQL de la entrada estándar (lo abre bash): psql no recibe
  # ninguna ruta, que en Windows con Git Bash sería /c/Users/… (sesión 94).
  psql -X -q -v ON_ERROR_STOP=1 --no-psqlrc -d "$STAGING_DB_URL" --single-transaction -f - <"$file"
  echo "hecho: $(basename "$file")"
fi
if [ "$verify" -eq 1 ]; then
  # Solo lectura: falla si queda algún dato de demostración en cualquier tabla.
  PGOPTIONS="${PGOPTIONS:-} -c default_transaction_read_only=on" \
    psql -X -q -v ON_ERROR_STOP=1 --no-psqlrc -d "$STAGING_DB_URL" \
    -f - <"$ROOT/scripts/staging/verify-demo-clean.sql"
  echo "verificado: no queda ningún dato de demostración"
fi
