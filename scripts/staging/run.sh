#!/usr/bin/env bash
# Punto de entrada único de staging (sesión 91). Cada paso es un script de
# scripts/staging/ con su guarda; este solo los encadena en el orden del
# runbook (docs/STAGING.md, §3.2) y añade una segunda confirmación para lo que
# escribe en la base de datos.
#
#   bash scripts/staging/run.sh plan          # imprime los pasos; no se conecta a nada
#   bash scripts/staging/run.sh check-config  # variables de la app (sin red)
#   bash scripts/staging/run.sh verify        # guarda + preflight P0–P6 + limpieza (solo lee)
#   bash scripts/staging/run.sh rls           # suite SQL de tests/db, cada archivo con ROLLBACK
#   bash scripts/staging/run.sh reconcile     # conciliación de fotos (solo lee)
#   bash scripts/staging/run.sh install       # dry run de la instalación limpia (ROLLBACK)
#   bash scripts/staging/run.sh install --apply   # COMMIT: exige STAGING_WRITE_CONFIRM
#   bash scripts/staging/run.sh seed          # datos ficticios: exige STAGING_WRITE_CONFIRM
#   bash scripts/staging/run.sh cleanup       # borra lo ficticio y verifica: exige STAGING_WRITE_CONFIRM
#
# STAGING_WRITE_CONFIRM debe ser exactamente "escribir-en-roomly-staging" y
# se escribe a mano para cada sesión de trabajo con autorización del
# propietario. No hay ningún paso que despliegue, cree proyectos, toque Auth,
# Storage o la configuración de Supabase, ni use claves de la API.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
WRITE_CONFIRM="escribir-en-roomly-staging"

# Comprobación temprana, antes de conectarse. La que cuenta está en los
# scripts que escriben (guard.sh, roomly_staging_require_write_confirm).
require_write_confirm() {
  if [ "${STAGING_WRITE_CONFIRM:-}" != "$WRITE_CONFIRM" ]; then
    echo "ERROR: este paso escribe en staging. Define STAGING_WRITE_CONFIRM=${WRITE_CONFIRM} (con autorización). Abortado." >&2
    exit 1
  fi
  require_staging_ref
}

# Sesión 93: escribir y comprobar la configuración de la app exigen el ref de
# staging declarado, para que las herramientas y la app usen el mismo proyecto.
require_staging_ref() {
  if [ -z "$(echo "${DEPLOY_STAGING_SUPABASE_REF:-}" | tr -d '[:space:]')" ]; then
    echo "ERROR: declara DEPLOY_STAGING_SUPABASE_REF (el ref de staging). Abortado." >&2
    exit 1
  fi
}

step="${1:-}"
shift || true
case "$step" in
  plan)
    cat <<'PLAN'
Runbook de staging (docs/STAGING.md, §3.2). Nada de esto se ha ejecutado contra un proyecto real.
  0. Propietario: crear el proyecto, marcarlo (COMMENT ON DATABASE postgres IS 'roomly-staging'),
     configurar Auth (redirects, SMTP, registro) y las variables de la plataforma.
  1. run.sh check-config        variables de la app, sin red
  2. run.sh install             dry run de migraciones + seed (ROLLBACK)
  3. run.sh install --apply     instalación limpia (STAGING_WRITE_CONFIRM)
  4. run.sh verify              guarda + P0–P6 + limpieza
  5. run.sh rls                 suite SQL de tests/db (RLS y permisos), antes del seed
  6. run.sh seed                datos ficticios (STAGING_WRITE_CONFIRM)
  7. Despliegue (propietario) y npm run test:smoke con SMOKE_BASE_URL
  8. run.sh reconcile; pruebas de docs/STAGING_RUNBOOK.md; run.sh reconcile
  9. run.sh cleanup             borra lo ficticio y verifica (STAGING_WRITE_CONFIRM)
PLAN
    ;;
  check-config)
    require_staging_ref
    # Solo con las variables de la app: las de las herramientas (STAGING_DB_URL…)
    # son normales en esta máquina y la comprobación las rechazaría.
    env -u STAGING_DB_URL -u STAGING_CONFIRM -u STAGING_WRITE_CONFIRM -u E2E_MAILBOX_CONFIG \
      -u SUPABASE_VALIDATION_DB_URL -u SUPABASE_VALIDATION_SERVICE_ROLE_KEY \
      -u SUPABASE_VALIDATION_ANON_KEY \
      node "$ROOT/scripts/deploy-config-check.mjs" --target=staging
    ;;
  verify)
    bash "$ROOT/scripts/staging/preflight.sh"
    bash "$ROOT/scripts/staging/seed-demo.sh" --verify
    ;;
  rls)
    bash "$ROOT/scripts/staging/sql-suite.sh"
    ;;
  reconcile)
    bash "$ROOT/scripts/staging/reconcile.sh" "$@"
    ;;
  install)
    case "${1:-}" in
      "") bash "$ROOT/scripts/staging/apply-migrations.sh" ;;
      --apply) require_write_confirm; bash "$ROOT/scripts/staging/apply-migrations.sh" --apply ;;
      *) echo "uso: $0 install [--apply]" >&2; exit 2 ;;
    esac
    ;;
  seed)
    require_write_confirm
    bash "$ROOT/scripts/staging/seed-demo.sh"
    ;;
  cleanup)
    require_write_confirm
    bash "$ROOT/scripts/staging/seed-demo.sh" --cleanup
    ;;
  *)
    echo "uso: $0 {plan|check-config|verify|rls|reconcile|install [--apply]|seed|cleanup}" >&2
    exit 2
    ;;
esac
