#!/usr/bin/env bash
# Auto-test de las herramientas de staging (sesión 88) contra un PostgreSQL
# LOCAL, nunca contra Supabase. Simula proyectos con el usuario postgres.<ref>
# (como tests/supabase/guard-selftest.sh) y comprueba que:
#   - la guarda rechaza: variables que faltan, STAGING_CONFIRM distinto, ref
#     inválido o prohibido (uwxb… y DEPLOY_FORBIDDEN_SUPABASE_REFS), URL de
#     otro proyecto, base de datos sin marca, con una marca de validación o
#     con otra; y solo acepta la marca exacta roomly-staging;
#   - la guarda de VALIDACIÓN rechaza la marca roomly-staging (los proyectos
#     no se mezclan);
#   - apply-migrations.sh en dry run no deja nada; con --apply instala todo;
#     se niega a reinstalar;
#   - preflight.sh pasa P0–P6 sobre la instalación limpia;
#   - seed-demo.sh carga solo datos ficticios, es idempotente, y --cleanup
#     los borra sin tocar nada más;
#   - (sesión 91) --verify detecta cualquier resto de demostración, también en
#     Storage, y run.sh exige STAGING_WRITE_CONFIRM para todo lo que escribe;
#   - (sesión 92) los scripts que escriben exigen STAGING_WRITE_CONFIRM aunque
#     se llamen directamente, y la guarda respeta DEPLOY_PRODUCTION_SUPABASE_REF
#     y DEPLOY_STAGING_SUPABASE_REF.
# Todo se borra al terminar.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ADMIN=(psql -X -q -v ON_ERROR_STOP=1 --no-psqlrc -d postgres)
HOST="${PGHOST:-localhost}"
case "$HOST" in /*) HOST=127.0.0.1 ;; esac
PORT="${PGPORT:-5432}"
PW="$(od -An -N16 -tx1 /dev/urandom | tr -d ' \n')"
STG_REF="ssssssssssssssssssss"
VAL_REF="vvvvvvvvvvvvvvvvvvvv"
OLD_REF="uwxbaaaaaaaaaaaaaaaa"
SUFFIX="$$"
STG_DB="stg_ok_${SUFFIX}"
VAL_DB="stg_val_${SUFFIX}"
OLD_DB="stg_old_${SUFFIX}"

WINPSQL_DIR=""
cleanup() {
  if [ -n "$WINPSQL_DIR" ]; then rm -rf "$WINPSQL_DIR"; fi
  "${ADMIN[@]}" -c "drop database if exists ${STG_DB}" -c "drop database if exists ${VAL_DB}" \
    -c "drop database if exists ${OLD_DB}" \
    -c "drop role if exists \"postgres.${STG_REF}\"" -c "drop role if exists \"postgres.${VAL_REF}\"" \
    -c "drop role if exists \"postgres.${OLD_REF}\"" >/dev/null 2>&1 || true
}
trap cleanup EXIT
cleanup
for ref in "$STG_REF" "$VAL_REF" "$OLD_REF"; do
  "${ADMIN[@]}" -c "create role \"postgres.${ref}\" login superuser password '${PW}'" >/dev/null
done
"${ADMIN[@]}" -c "create database ${STG_DB} owner \"postgres.${STG_REF}\"" \
  -c "create database ${VAL_DB} owner \"postgres.${VAL_REF}\"" \
  -c "create database ${OLD_DB} owner \"postgres.${OLD_REF}\"" \
  -c "comment on database ${VAL_DB} is 'roomly-validation-4'" \
  -c "comment on database ${OLD_DB} is 'roomly-staging'" >/dev/null
# Antes de marcarla: la base de staging sin marca.
db_url() { echo "postgresql://postgres.$1:${PW}@${HOST}:${PORT}/$2"; }
export PGSSLMODE=disable

failed=0
expect() {
  local want="$1" label="$2"
  shift 2
  local got
  if "$@" >/dev/null 2>&1; then got=pass; else got=fail; fi
  if [ "$got" = "$want" ]; then
    echo "   ok - ${label}"
  else
    echo "   FALLO - ${label} (esperado ${want}, obtenido ${got})"
    failed=1
  fi
}
with() { env -u STAGING_PROJECT_REF -u STAGING_DB_URL -u STAGING_CONFIRM -u STAGING_SUPABASE_URL \
  -u DEPLOY_FORBIDDEN_SUPABASE_REFS -u DEPLOY_PRODUCTION_SUPABASE_REF -u DEPLOY_STAGING_SUPABASE_REF \
  -u STAGING_WRITE_CONFIRM "$@"; }

echo "== guarda de staging"
STG_URL="$(db_url "$STG_REF" "$STG_DB")"
expect fail "sin variables" with bash -c "source $ROOT/scripts/staging/guard.sh"
expect fail "sin STAGING_CONFIRM" with STAGING_PROJECT_REF="$STG_REF" DEPLOY_STAGING_SUPABASE_REF="$STG_REF" STAGING_DB_URL="$STG_URL" \
  bash -c "source $ROOT/scripts/staging/guard.sh"
expect fail "STAGING_CONFIRM distinto" with STAGING_PROJECT_REF="$STG_REF" DEPLOY_STAGING_SUPABASE_REF="$STG_REF" STAGING_DB_URL="$STG_URL" \
  STAGING_CONFIRM="roomly-validation-4" bash -c "source $ROOT/scripts/staging/guard.sh"
expect fail "ref inválido" with STAGING_PROJECT_REF="corto" DEPLOY_STAGING_SUPABASE_REF="corto" STAGING_DB_URL="$STG_URL" \
  STAGING_CONFIRM=roomly-staging bash -c "source $ROOT/scripts/staging/guard.sh"
expect fail "URL de la BD de otro proyecto" with STAGING_PROJECT_REF="$STG_REF" DEPLOY_STAGING_SUPABASE_REF="$STG_REF" \
  STAGING_DB_URL="$(db_url "$VAL_REF" "$VAL_DB")" STAGING_CONFIRM=roomly-staging \
  bash -c "source $ROOT/scripts/staging/guard.sh"
expect fail "STAGING_SUPABASE_URL de otro proyecto" with STAGING_PROJECT_REF="$STG_REF" DEPLOY_STAGING_SUPABASE_REF="$STG_REF" \
  STAGING_DB_URL="$STG_URL" STAGING_SUPABASE_URL="https://${VAL_REF}.supabase.co" \
  STAGING_CONFIRM=roomly-staging bash -c "source $ROOT/scripts/staging/guard.sh"
expect fail "base de datos sin marca" with STAGING_PROJECT_REF="$STG_REF" DEPLOY_STAGING_SUPABASE_REF="$STG_REF" STAGING_DB_URL="$STG_URL" \
  STAGING_CONFIRM=roomly-staging bash -c "source $ROOT/scripts/staging/guard.sh"
expect fail "proyecto con marca de validación" with STAGING_PROJECT_REF="$VAL_REF" DEPLOY_STAGING_SUPABASE_REF="$VAL_REF" \
  STAGING_DB_URL="$(db_url "$VAL_REF" "$VAL_DB")" STAGING_CONFIRM=roomly-staging \
  bash -c "source $ROOT/scripts/staging/guard.sh"
expect fail "ref uwxb… prohibido aunque lleve la marca" with STAGING_PROJECT_REF="$OLD_REF" DEPLOY_STAGING_SUPABASE_REF="$OLD_REF" \
  STAGING_DB_URL="$(db_url "$OLD_REF" "$OLD_DB")" STAGING_CONFIRM=roomly-staging \
  bash -c "source $ROOT/scripts/staging/guard.sh"
"${ADMIN[@]}" -c "comment on database ${STG_DB} is 'roomly-staging-2'" >/dev/null
expect fail "marca parecida pero no exacta" with STAGING_PROJECT_REF="$STG_REF" DEPLOY_STAGING_SUPABASE_REF="$STG_REF" STAGING_DB_URL="$STG_URL" \
  STAGING_CONFIRM=roomly-staging bash -c "source $ROOT/scripts/staging/guard.sh"
"${ADMIN[@]}" -c "comment on database ${STG_DB} is 'roomly-staging'" >/dev/null
export STAGING_PROJECT_REF="$STG_REF" STAGING_DB_URL="$STG_URL" STAGING_CONFIRM=roomly-staging
# Sesión 93 (tras el PR #51): el ref declarado es obligatorio en toda conexión.
expect fail "ref no declarado (DEPLOY_STAGING_SUPABASE_REF ausente): la guarda lo para" \
  env -u DEPLOY_STAGING_SUPABASE_REF bash -c "source $ROOT/scripts/staging/guard.sh"
expect fail "ref declarado vacío: la guarda lo para" env DEPLOY_STAGING_SUPABASE_REF="  " \
  bash -c "source $ROOT/scripts/staging/guard.sh"
expect fail "ref desconocido (declarado otro): la guarda lo para" env DEPLOY_STAGING_SUPABASE_REF="$VAL_REF" \
  bash -c "source $ROOT/scripts/staging/guard.sh"
export DEPLOY_STAGING_SUPABASE_REF="$STG_REF"
expect fail "ref en DEPLOY_FORBIDDEN_SUPABASE_REFS" env DEPLOY_FORBIDDEN_SUPABASE_REFS="otro, ssss" \
  bash -c "source $ROOT/scripts/staging/guard.sh"
expect pass "control: staging con la marca exacta" bash -c "source $ROOT/scripts/staging/guard.sh"
expect fail "la guarda de validación rechaza roomly-staging" env SUPABASE_VALIDATION_PROJECT_REF="$STG_REF" \
  SUPABASE_VALIDATION_DB_URL="$STG_URL" SUPABASE_VALIDATION_MARKER=roomly-staging \
  bash -c "source $ROOT/tests/supabase/guard.sh"

PSQL_STG=(psql -X -q -At -v ON_ERROR_STOP=1 --no-psqlrc -d "$STG_URL")
# El shim de Supabase (auth, storage, roles) hace de proyecto recién creado.
"${PSQL_STG[@]}" -f "$ROOT/tests/db/supabase_shim.sql" >/dev/null 2>&1 || true

echo "== migraciones"
expect pass "dry run" bash "$ROOT/scripts/staging/apply-migrations.sh"

# Sesión 94: Windows con Git Bash. pwd da /c/Users/…, y el psql.exe nativo no
# abre esas rutas: el paso 6 del runbook falló así el 2026-12-03. Este psql de
# imitación delega en el real, pero rechaza cualquier ruta absoluta de bash que
# le llegue como argumento (-f, --file) o en un \i/\ir del script, como haría
# psql.exe. Los scripts de staging que abren archivos deben pasar con él, y
# también ejecutados desde otro directorio de trabajo.
WINPSQL_DIR="$(mktemp -d)"
REAL_PSQL="$(command -v psql)"
cat >"$WINPSQL_DIR/psql" <<WINPSQL
#!/usr/bin/env bash
reject() { echo "psql (imitación de Windows): \$1: No such file or directory" >&2; exit 2; }
reads_stdin=1
prev=""
for a in "\$@"; do
  case "\$prev" in
    -f|--file) [ "\$a" = "-" ] || { case "\$a" in /*) reject "\$a" ;; esac; reads_stdin=0; } ;;
    -c|--command) reads_stdin=0 ;;
  esac
  case "\$a" in
    --file=-) ;;
    --file=/*) reject "\${a#--file=}" ;;
    --file=*|--command=*) reads_stdin=0 ;;
  esac
  prev="\$a"
done
if [ "\$reads_stdin" -eq 1 ]; then
  buf="\$(mktemp)"
  trap 'rm -f "\$buf"' EXIT
  cat >"\$buf"
  bad="\$(grep -E '^[[:space:]]*\\\\ir?[[:space:]]+/' "\$buf" | head -n 1 || true)"
  [ -z "\$bad" ] || reject "\$bad"
  "$REAL_PSQL" "\$@" <"\$buf"
  exit \$?
fi
exec "$REAL_PSQL" "\$@"
WINPSQL
chmod +x "$WINPSQL_DIR/psql"
winpsql() { (cd / && PATH="$WINPSQL_DIR:$PATH" "$@"); }
probe_sql="$(mktemp)"
probe="$(mktemp)"
echo "select 1;" >"$probe_sql"
printf '\\i %s\n' "$probe_sql" >"$probe"
expect pass "control: el psql real acepta un \\i con ruta absoluta" \
  psql -X -q --no-psqlrc -d "$STG_URL" -f - <"$probe"
expect fail "control: la imitación de psql.exe rechaza un \\i con ruta absoluta" \
  winpsql psql -X -q --no-psqlrc -d "$STG_URL" -f - <"$probe"
expect fail "control: la imitación de psql.exe rechaza -f con ruta absoluta" \
  winpsql psql -X -q --no-psqlrc -d "$STG_URL" -f "$probe_sql"
expect pass "control: la imitación de psql.exe acepta el SQL por la entrada estándar" \
  winpsql psql -X -q --no-psqlrc -d "$STG_URL" -f - <"$probe_sql"
rm -f "$probe" "$probe_sql"
expect pass "dry run con psql de Windows (sin rutas absolutas) y desde otro directorio" \
  winpsql bash "$ROOT/scripts/staging/apply-migrations.sh"
expect pass "el dry run no dejó nada" test \
  "$("${PSQL_STG[@]}" -c "select to_regclass('public.profiles') is null")" = t
expect pass "el dry run no deja nada" test "$("${PSQL_STG[@]}" -c "select to_regclass('public.profiles') is null")" = t
expect fail "un argumento desconocido aborta" bash "$ROOT/scripts/staging/apply-migrations.sh" --yes
expect fail "otro proyecto: aborta antes de conectar a nada" env STAGING_DB_URL="$(db_url "$VAL_REF" "$VAL_DB")" \
  bash "$ROOT/scripts/staging/apply-migrations.sh" --apply
expect pass "la base de validación sigue vacía" test \
  "$(psql -X -q -At --no-psqlrc -d "$(db_url "$VAL_REF" "$VAL_DB")" -c "select count(*) from pg_tables where schemaname = 'public'")" = 0
# Sesión 92: la segunda confirmación la exige el propio script, no solo run.sh.
expect fail "--apply directo sin STAGING_WRITE_CONFIRM" env -u STAGING_WRITE_CONFIRM \
  bash "$ROOT/scripts/staging/apply-migrations.sh" --apply
expect fail "--apply directo con otra confirmación" env STAGING_WRITE_CONFIRM=roomly-staging \
  bash "$ROOT/scripts/staging/apply-migrations.sh" --apply
expect pass "sin confirmación no se instaló nada" test "$("${PSQL_STG[@]}" -c "select to_regclass('public.profiles') is null")" = t
expect fail "ref de producción declarado: la guarda lo para" env DEPLOY_PRODUCTION_SUPABASE_REF="$STG_REF" \
  bash "$ROOT/scripts/staging/apply-migrations.sh"
expect fail "ref de staging declarado distinto: la guarda lo para" env DEPLOY_STAGING_SUPABASE_REF="$VAL_REF" \
  bash "$ROOT/scripts/staging/apply-migrations.sh"
expect pass "ref de staging declarado igual: pasa (dry run)" env DEPLOY_STAGING_SUPABASE_REF=" ${STG_REF^^} " \
  bash "$ROOT/scripts/staging/apply-migrations.sh"
export STAGING_WRITE_CONFIRM=escribir-en-roomly-staging
# Sesión 93: para escribir hace falta además el ref de staging declarado.
expect fail "--apply sin DEPLOY_STAGING_SUPABASE_REF" env -u DEPLOY_STAGING_SUPABASE_REF \
  bash "$ROOT/scripts/staging/apply-migrations.sh" --apply
expect fail "--apply con DEPLOY_STAGING_SUPABASE_REF vacío" env DEPLOY_STAGING_SUPABASE_REF=" " \
  bash "$ROOT/scripts/staging/apply-migrations.sh" --apply
expect pass "sin el ref declarado no se instaló nada" test "$("${PSQL_STG[@]}" -c "select to_regclass('public.profiles') is null")" = t
export DEPLOY_STAGING_SUPABASE_REF="$STG_REF"
expect pass "--apply instala todo" bash "$ROOT/scripts/staging/apply-migrations.sh" --apply
expect pass "las migraciones y el seed están" test \
  "$("${PSQL_STG[@]}" -c "select count(*) > 0 from public.cities where slug = 'barcelona'")" = t
expect fail "no reinstala sobre un esquema existente" bash "$ROOT/scripts/staging/apply-migrations.sh" --apply

echo "== preflight"
expect pass "P0–P6 en la instalación limpia" bash "$ROOT/scripts/staging/preflight.sh"
expect fail "preflight sin el ref declarado: la guarda lo para" env -u DEPLOY_STAGING_SUPABASE_REF \
  bash "$ROOT/scripts/staging/preflight.sh"
# Sesión 93: preflight y --verify van en una sesión de solo lectura.
expect pass "la sesión de solo lectura de preflight/--verify rechaza escribir" bash -c \
  "PGOPTIONS='-c default_transaction_read_only=on' psql -X -q --no-psqlrc -d '$STG_URL' \
   -c 'create table public.ro_probe (x int)' 2>&1 | grep -q 'read-only transaction'"

echo "== suite SQL y conciliación en staging (sesión 92)"
rls_out="$(mktemp)"
expect pass "run.sh rls: tests/db completo, cada archivo con ROLLBACK" bash -c "bash $ROOT/scripts/staging/run.sh rls >$rls_out 2>&1"
expect pass "la suite ejecutó los archivos de tests/db" test "$(grep -c "^== " "$rls_out")" -ge "$(ls "$ROOT"/tests/db/[0-9]*.sql | wc -l)"
rm -f "$rls_out"
expect pass "la suite no deja usuarios ni perfiles" test "$("${PSQL_STG[@]}" -c "
  select (select count(*) from auth.users) = 0 and (select count(*) from public.profiles) = 0")" = t
expect fail "rls en otro proyecto: la guarda lo para" env STAGING_DB_URL="$(db_url "$VAL_REF" "$VAL_DB")" \
  bash "$ROOT/scripts/staging/run.sh" rls
expect pass "run.sh reconcile sin fotos: sin inconsistencias" bash "$ROOT/scripts/staging/run.sh" reconcile

echo "== datos ficticios"
expect fail "seed-demo directo sin STAGING_WRITE_CONFIRM" env -u STAGING_WRITE_CONFIRM \
  bash "$ROOT/scripts/staging/seed-demo.sh"
expect fail "--cleanup directo sin STAGING_WRITE_CONFIRM" env -u STAGING_WRITE_CONFIRM \
  bash "$ROOT/scripts/staging/seed-demo.sh" --cleanup
expect pass "sin confirmación no se cargó nada" test "$("${PSQL_STG[@]}" -c "select count(*) from public.profiles")" = 0
expect pass "--verify no necesita confirmación (solo lee)" env -u STAGING_WRITE_CONFIRM \
  bash "$ROOT/scripts/staging/seed-demo.sh" --verify
expect fail "seed-demo sin DEPLOY_STAGING_SUPABASE_REF" env -u DEPLOY_STAGING_SUPABASE_REF \
  bash "$ROOT/scripts/staging/seed-demo.sh"
expect fail "--cleanup sin DEPLOY_STAGING_SUPABASE_REF" env -u DEPLOY_STAGING_SUPABASE_REF \
  bash "$ROOT/scripts/staging/seed-demo.sh" --cleanup
expect fail "--verify sin el ref declarado: la guarda lo para" env -u DEPLOY_STAGING_SUPABASE_REF \
  bash "$ROOT/scripts/staging/seed-demo.sh" --verify
expect pass "seed-demo" bash "$ROOT/scripts/staging/seed-demo.sh"
expect pass "seed-demo es idempotente (con psql de Windows, desde otro directorio)" \
  winpsql bash "$ROOT/scripts/staging/seed-demo.sh"
expect pass "4 perfiles y 3 habitaciones activas, todo ficticio" test "$("${PSQL_STG[@]}" -c "
  select (select count(*) from public.profiles) = 4
     and (select count(*) from public.profiles where id::text not like 'de0000de-%') = 0
     and (select count(*) from auth.users where email not like '%@roomly.invalid') = 0
     and (select count(*) from public.rooms where status = 'active' and id::text like 'de0000de-%') = 3")" = t
"${PSQL_STG[@]}" -c "insert into auth.users (id, email) values ('11111111-1111-4111-8111-111111111111', 'otra@test')" >/dev/null
expect pass "--cleanup" bash "$ROOT/scripts/staging/seed-demo.sh" --cleanup
expect pass "--cleanup borra solo lo ficticio" test "$("${PSQL_STG[@]}" -c "
  select (select count(*) from public.profiles) = 0
     and (select count(*) from public.rooms) = 0
     and (select count(*) from auth.users) = 1")" = t
expect pass "preflight sigue en verde tras limpiar" bash "$ROOT/scripts/staging/preflight.sh"

echo "== verificación de la limpieza (sesión 91)"
expect pass "--verify en limpio" bash "$ROOT/scripts/staging/seed-demo.sh" --verify
expect pass "--verify con psql de Windows, desde otro directorio" \
  winpsql bash "$ROOT/scripts/staging/seed-demo.sh" --verify
"${PSQL_STG[@]}" -c "insert into storage.objects (bucket_id, name) values ('room-images', 'de0000de-0000-4000-8000-0000000000a1/x.webp')" >/dev/null
expect fail "--verify detecta un objeto de Storage de demostración" bash "$ROOT/scripts/staging/seed-demo.sh" --verify
"${PSQL_STG[@]}" -c "delete from storage.objects where name like 'de0000de-%'" >/dev/null
"${PSQL_STG[@]}" -c "insert into auth.users (id, email) values ('de0000de-0000-4000-8000-0000000000ff', 'huerfano@ejemplo.test')" >/dev/null
expect fail "--verify detecta un usuario de demostración" bash "$ROOT/scripts/staging/seed-demo.sh" --verify
"${PSQL_STG[@]}" -c "delete from auth.users where id::text like 'de0000de-%'" >/dev/null
expect pass "seed-demo de nuevo" bash "$ROOT/scripts/staging/seed-demo.sh"
expect fail "--verify falla con los datos cargados" bash "$ROOT/scripts/staging/seed-demo.sh" --verify
expect pass "--cleanup borra y verifica" bash "$ROOT/scripts/staging/seed-demo.sh" --cleanup

echo "== run.sh (sesión 91)"
expect pass "plan sin variables ni conexión" with bash "$ROOT/scripts/staging/run.sh" plan
expect fail "un paso desconocido aborta" bash "$ROOT/scripts/staging/run.sh" deploy
expect pass "verify (solo lee)" bash "$ROOT/scripts/staging/run.sh" verify
expect fail "install (dry run) se niega sobre un esquema existente" bash "$ROOT/scripts/staging/run.sh" install
expect fail "install --apply sin STAGING_WRITE_CONFIRM" env -u STAGING_WRITE_CONFIRM \
  bash "$ROOT/scripts/staging/run.sh" install --apply
expect fail "seed sin STAGING_WRITE_CONFIRM" env -u STAGING_WRITE_CONFIRM bash "$ROOT/scripts/staging/run.sh" seed
expect fail "seed con una confirmación distinta" env STAGING_WRITE_CONFIRM=si \
  bash "$ROOT/scripts/staging/run.sh" seed
expect pass "seed no escribió nada sin confirmación" test \
  "$("${PSQL_STG[@]}" -c "select count(*) from public.profiles")" = 0
expect pass "seed con STAGING_WRITE_CONFIRM" env STAGING_WRITE_CONFIRM=escribir-en-roomly-staging \
  bash "$ROOT/scripts/staging/run.sh" seed
expect fail "cleanup sin STAGING_WRITE_CONFIRM" env -u STAGING_WRITE_CONFIRM bash "$ROOT/scripts/staging/run.sh" cleanup
expect pass "cleanup con STAGING_WRITE_CONFIRM" env STAGING_WRITE_CONFIRM=escribir-en-roomly-staging \
  bash "$ROOT/scripts/staging/run.sh" cleanup
expect fail "seed sin DEPLOY_STAGING_SUPABASE_REF (run.sh)" env -u DEPLOY_STAGING_SUPABASE_REF \
  STAGING_WRITE_CONFIRM=escribir-en-roomly-staging bash "$ROOT/scripts/staging/run.sh" seed
expect pass "check-config sin DEPLOY_STAGING_SUPABASE_REF aborta antes de comprobar" env -u DEPLOY_STAGING_SUPABASE_REF \
  bash -c "if out=\$(bash $ROOT/scripts/staging/run.sh check-config 2>&1); then exit 1; fi; grep -q 'declara DEPLOY_STAGING_SUPABASE_REF' <<<\"\$out\""
expect pass "seed sin el ref no escribió nada" test \
  "$("${PSQL_STG[@]}" -c "select count(*) from public.profiles")" = 0
expect fail "seed en otro proyecto (validación): la guarda lo para" env STAGING_WRITE_CONFIRM=escribir-en-roomly-staging \
  STAGING_DB_URL="$(db_url "$VAL_REF" "$VAL_DB")" bash "$ROOT/scripts/staging/run.sh" seed

if [ "$failed" -ne 0 ]; then
  echo "RESULTADO: staging-selftest FALLIDO" >&2
  exit 1
fi
echo "RESULTADO: herramientas de staging verificadas en local"
