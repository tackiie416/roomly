-- Sesión 95 (2026-12-04): `messages` fuera de la publicación de Realtime.
--
-- Por qué: `20261127120000_chat_between_matches.sql` (bloque 8) añade
-- `public.messages` a `supabase_realtime` si la publicación existe, y en un
-- proyecto de Supabase existe siempre. Eso contradice el runbook de staging
-- (§1.4: «no activar `messages` en `supabase_realtime`») y el checklist del
-- propietario («sin tablas añadidas»). `NEXT_PUBLIC_CHAT_REALTIME=false` no lo
-- evita: solo decide si la página del chat se suscribe; cualquier sesión con la
-- anon key podría suscribirse a los cambios de `messages`, protegida solo por
-- la RLS de lectura, que nunca se ha comprobado con Realtime en un proyecto
-- real (docs/SECURITY.md, «Fase 6»). Decisión del propietario (2026-12-04):
-- migración correctiva nueva; la histórica no se edita.
--
-- Qué hace (idempotente y fail-closed):
--   - si no existe la publicación `supabase_realtime` (PostgreSQL local sin
--     Supabase), no hace nada;
--   - si es FOR ALL TABLES, se detiene: no se puede retirar una tabla de una
--     publicación así, y publicaría todas las de `public`;
--   - si `public.messages` está en ella, la retira; si no está, no hace nada.
-- No toca ninguna otra tabla de la publicación, ni la RLS, ni los GRANT, ni
-- crea funciones o triggers (los recuentos del preflight no cambian).
--
-- Volver a activar Realtime para el chat será una decisión explícita, con su
-- propia migración y la RLS de `messages` probada con Realtime antes.

do $$
declare
  pub record;
begin
  select p.oid, p.puballtables into pub
  from pg_publication p
  where p.pubname = 'supabase_realtime';

  if not found then
    raise notice 'messages_realtime_off: no existe la publicación supabase_realtime; nada que hacer';
    return;
  end if;

  if pub.puballtables then
    raise exception using
      errcode = 'P0001',
      message = 'messages_realtime_off: supabase_realtime es FOR ALL TABLES; '
                'no se puede retirar public.messages. Abortado sin cambios.';
  end if;

  if exists (
    select 1 from pg_publication_tables pt
    where pt.pubname = 'supabase_realtime'
      and pt.schemaname = 'public'
      and pt.tablename = 'messages'
  ) then
    alter publication supabase_realtime drop table public.messages;
  end if;
end;
$$;
