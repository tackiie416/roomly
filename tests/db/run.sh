#!/usr/bin/env bash
# Tests de seguridad/RLS contra un PostgreSQL local (sin Supabase real).
#
# Crea una base de datos temporal, aplica el shim de Supabase, TODAS las
# migraciones de supabase/migrations en orden, el seed, y ejecuta cada
# tests/db/[0-9]*.sql y, después, tests/db/concurrency_room_images.sh,
# tests/db/concurrency_room_delete.sh, tests/db/concurrency_interests.sh,
# tests/db/concurrency_chat.sh y tests/db/concurrency_blocks.sh (dos sesiones a la vez)
# y tests/db/realtime_publication.sh. Cualquier aserción
# fallida corta con exit != 0.
#
# Conexión: variables estándar de libpq (PGHOST, PGPORT, PGUSER,
# PGPASSWORD). El usuario debe poder crear bases de datos y roles.
#   Ejemplo local:  PGHOST=/var/run/postgresql PGUSER=postgres npm run test:db
#   En CI: servicio postgres:16 (ver .github/workflows/ci.yml).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DB="roomly_rls_test_$$"
PSQL=(psql -X -q -v ON_ERROR_STOP=1 --no-psqlrc)

cleanup() { "${PSQL[@]}" -d postgres -c "drop database if exists ${DB}" >/dev/null 2>&1 || true; }
trap cleanup EXIT

"${PSQL[@]}" -d postgres -c "create database ${DB}" >/dev/null

echo "== Preparando ${DB}"
"${PSQL[@]}" -d "$DB" -f "$ROOT/tests/db/supabase_shim.sql"
for migration in "$ROOT"/supabase/migrations/*.sql; do
  echo "   migración: $(basename "$migration")"
  "${PSQL[@]}" -d "$DB" -f "$migration"
done
"${PSQL[@]}" -d "$DB" -f "$ROOT/supabase/seed.sql" >/dev/null
"${PSQL[@]}" -d "$DB" -f "$ROOT/tests/db/helpers.sql"

failed=0
for test_file in "$ROOT"/tests/db/[0-9]*.sql; do
  name="$(basename "$test_file")"
  echo "== ${name}"
  # pipefail: si psql falla (aserción o error SQL), el pipeline falla.
  if ! "${PSQL[@]}" -d "$DB" -f "$test_file" 2>&1 \
    | sed -n 's/^psql:[^:]*:[0-9]*: //; s/^NOTICE:  /   /p; s/^ERROR:  /   ERROR: /p'; then
    failed=1
    echo "   >> ${name} FALLÓ"
  fi
done

# Fase 4.2: el límite de fotos con dos sesiones simultáneas (solo local).
echo "== concurrency_room_images.sh"
if ! bash "$ROOT/tests/db/concurrency_room_images.sh" "$DB"; then
  failed=1
  echo "   >> concurrency_room_images.sh FALLÓ"
fi

# Sesión 65: borrar una habitación mientras se sube una foto (solo local).
echo "== concurrency_room_delete.sh"
if ! bash "$ROOT/tests/db/concurrency_room_delete.sh" "$DB"; then
  failed=1
  echo "   >> concurrency_room_delete.sh FALLÓ"
fi

# Fase 5.1: dos personas se envían «Me interesa» a la vez (solo local).
echo "== concurrency_interests.sh"
if ! bash "$ROOT/tests/db/concurrency_interests.sh" "$DB"; then
  failed=1
  echo "   >> concurrency_interests.sh FALLÓ"
fi

# Fase 6: deshacer un match mientras se envía un mensaje (solo local).
echo "== concurrency_chat.sh"
if ! bash "$ROOT/tests/db/concurrency_chat.sh" "$DB"; then
  failed=1
  echo "   >> concurrency_chat.sh FALLÓ"
fi

# Fase 6 (sesión 83): bloquear mientras se crea un match (solo local).
echo "== concurrency_blocks.sh"
if ! bash "$ROOT/tests/db/concurrency_blocks.sh" "$DB"; then
  failed=1
  echo "   >> concurrency_blocks.sh FALLÓ"
fi

# Sesión 95: la corrección de Realtime, con la publicación alterada dentro de
# transacciones revertidas (solo local).
echo "== realtime_publication.sh"
if ! bash "$ROOT/tests/db/realtime_publication.sh" "$DB"; then
  failed=1
  echo "   >> realtime_publication.sh FALLÓ"
fi

if [ "$failed" -ne 0 ]; then
  echo "RESULTADO: hay tests de seguridad fallidos"
  exit 1
fi
echo "RESULTADO: todos los tests de seguridad pasan"
