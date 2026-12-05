#!/usr/bin/env bash
# Sesión 95 — comportamiento de 20261203120000_messages_realtime_off.sql.
#
# Lo lanza tests/db/run.sh sobre su base de datos temporal, después de los
# tests SQL: uso, realtime_publication.sh <base de datos>. Solo local: altera
# la publicación dentro de transacciones que siempre terminan en ROLLBACK.
#
# Debe fallar si la migración:
#   - RPL1: no retira public.messages cuando está publicada (como la deja
#     20261127120000 en un proyecto de Supabase);
#   - RPL2: no es idempotente (aplicarla dos veces da error o cambia algo);
#   - RPL3: retira o añade otras tablas de la publicación;
#   - RPL4: no se detiene ante una publicación FOR ALL TABLES.
set -euo pipefail

DB="${1:?uso: realtime_publication.sh <base de datos>}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
MIGRATION="supabase/migrations/20261203120000_messages_realtime_off.sql"
PSQL=(psql -X -q -v ON_ERROR_STOP=1 --no-psqlrc -d "$DB")

ok() { echo "   ok - $1"; }
fail() {
  echo "   ERROR: $1" >&2
  exit 1
}

# Lista ordenada de las tablas publicadas en supabase_realtime.
published() {
  echo "select coalesce(string_agg(schemaname || '.' || tablename, ',' order by 1), '')
        from pg_publication_tables where pubname = 'supabase_realtime';"
}

# RPL1–RPL3: messages y cities publicadas; la migración, dos veces.
out="$(cd "$ROOT" && {
  echo "begin;"
  echo "alter publication supabase_realtime add table public.messages, public.cities;"
  echo "\\i $MIGRATION"
  echo "\\pset tuples_only on"
  echo "\\pset format unaligned"
  published
  echo "\\i $MIGRATION"
  published
  echo "rollback;"
} | "${PSQL[@]}" 2>&1)" || fail "la migración falló con messages publicada: $out"
first="$(echo "$out" | sed -n '1p')"
second="$(echo "$out" | sed -n '2p')"
[ "$first" = "public.cities" ] \
  || fail "RPL1/RPL3: tras la migración se esperaba solo public.cities, hay «$first»"
ok "RPL1: retira public.messages de supabase_realtime"
ok "RPL3: no toca las demás tablas publicadas (public.cities sigue)"
[ "$second" = "public.cities" ] \
  || fail "RPL2: la segunda aplicación cambió la publicación («$second»)"
ok "RPL2: aplicarla dos veces no da error ni cambia nada"

# RPL4: FOR ALL TABLES se rechaza sin cambios.
if out="$(cd "$ROOT" && {
  echo "begin;"
  echo "drop publication supabase_realtime;"
  echo "create publication supabase_realtime for all tables;"
  echo "\\i $MIGRATION"
  echo "rollback;"
} | "${PSQL[@]}" 2>&1)"; then
  fail "RPL4: con FOR ALL TABLES la migración debía detenerse"
fi
echo "$out" | grep -q "supabase_realtime es FOR ALL TABLES" \
  || fail "RPL4: falló por otro motivo: $out"
ok "RPL4: con FOR ALL TABLES se detiene sin cambios"

# La base de pruebas queda como estaba: ninguna tabla de public publicada.
after="$(cd "$ROOT" && published | "${PSQL[@]}" -At)"
[ -z "$after" ] || fail "la publicación no quedó vacía tras las pruebas («$after»)"
ok "la publicación queda sin tablas tras las pruebas (ROLLBACK)"
