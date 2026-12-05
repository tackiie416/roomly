-- Sesión 95 (RTP1–RTP5) — `messages` fuera de la publicación de Realtime
-- (20261203120000_messages_realtime_off.sql). Solo lee el catálogo, así que
-- vale igual en local (con la publicación del shim) y en un Supabase real
-- (`run.sh rls` de staging). Este archivo debe fallar si:
--   - no existe `supabase_realtime` o es FOR ALL TABLES;
--   - `public.messages`, o cualquier otra tabla de `public`, está publicada
--     para Realtime (el runbook de staging pide la publicación sin tablas de
--     la app; activar Realtime es una decisión explícita con su migración);
--   - la corrección ha tocado la RLS de `messages`.
-- El comportamiento de la migración (idempotente, retira solo `messages`,
-- se detiene ante FOR ALL TABLES) lo prueba tests/db/realtime_publication.sh,
-- solo en local.

reset role;

select roomly_test.ok(
  exists (select 1 from pg_publication where pubname = 'supabase_realtime'),
  'RTP1: existe la publicación supabase_realtime');

select roomly_test.ok(
  not coalesce((select puballtables from pg_publication where pubname = 'supabase_realtime'), false),
  'RTP2: supabase_realtime no es FOR ALL TABLES');

select roomly_test.ok(
  not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'),
  'RTP3: public.messages no está en supabase_realtime');

select roomly_test.ok(
  not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public'),
  'RTP4: ninguna tabla de public está en supabase_realtime');

select roomly_test.ok(
  (select c.relrowsecurity from pg_class c where c.oid = 'public.messages'::regclass)
  and exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'messages'
      and policyname = 'messages_select_participant' and cmd = 'SELECT'),
  'RTP5: messages sigue con la RLS activa y su política de lectura');
