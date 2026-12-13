-- Sesión 105: red social en el perfil (decisión del propietario, 2026-12-13).
--
-- Un usuario de Instagram opcional, visible en «Ver perfil» (/explorar/<id>)
-- para quien vería a esa persona en /explorar o ya tiene match con ella. La
-- lectura cruzada sigue siendo solo del servidor (lib/services/matching.ts,
-- columnas explícitas): no se abre ninguna lectura de perfiles ajenos.
--
-- Se guarda solo el nombre de usuario (sin «@» ni URL): la app construye el
-- enlace a instagram.com, así que nunca se enlaza a otro dominio. Mismo
-- formato que Instagram: letras, números, puntos y guiones bajos, hasta 30.

alter table public.profiles
  add column instagram_handle text;

alter table public.profiles
  add constraint chk_profiles_instagram_handle
  check (instagram_handle is null or instagram_handle ~ '^[a-z0-9._]{1,30}$');

comment on column public.profiles.instagram_handle is
  'Usuario de Instagram opcional (minúsculas, sin @). Visible en «Ver perfil» (sesión 105).';

-- El cliente lo escribe en su propio perfil, como bio: GRANT por columna
-- (role, deleted_at y demás siguen fuera; ver 20260926120000).
grant insert (instagram_handle) on public.profiles to authenticated;
grant update (instagram_handle) on public.profiles to authenticated;

-- Borrado de cuenta (sesión 87): delete_account_data deja el perfil
-- anonimizado hasta que Auth lo borra en cascada. Ahora también vacía
-- instagram_handle (un dato identificativo). Mismo cuerpo que en
-- 20261201120000, con esa única línea añadida; mismos privilegios.
create or replace function public.delete_account_data(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted_at timestamptz;
  v_pending int;
  v_counts jsonb := '{}'::jsonb;
  n int;
begin
  if p_user_id is null then
    raise exception using errcode = '22004', message = 'account_deletion_invalid: falta la cuenta';
  end if;

  if current_setting('transaction_isolation') <> 'read committed' then
    raise exception using
      errcode = 'P0001',
      message = 'account_deletion_isolation: la eliminación necesita READ COMMITTED';
  end if;

  select p.deleted_at into v_deleted_at
  from public.profiles p where p.id = p_user_id for update;
  if not found then
    if exists (select 1 from public.account_deletion_requests d where d.user_id = p_user_id) then
      return jsonb_build_object('status', 'profile_absent');
    end if;
    raise exception using errcode = 'P0002', message = 'account_not_found: la cuenta no existe';
  end if;

  if not exists (
    select 1 from public.account_deletion_requests d
    where d.user_id = p_user_id and d.completed_at is null
  ) then
    raise exception using
      errcode = '42501',
      message = 'account_deletion_not_requested: no hay una solicitud pendiente';
  end if;
  if v_deleted_at is null then
    raise exception using
      errcode = '42501',
      message = 'account_deletion_not_deactivated: la cuenta sigue activa';
  end if;

  -- Bloquea sus habitaciones (una subida en curso termina antes o falla
  -- después) y comprueba que el servidor ya vació sus carpetas de Storage.
  perform 1 from public.rooms r where r.owner_id = p_user_id for update;
  select count(*) into v_pending
  from storage.objects o
  where o.bucket_id = 'room-images'
    and split_part(o.name, '/', 1) in (
      select r.id::text from public.rooms r where r.owner_id = p_user_id
    );
  if v_pending > 0 then
    raise exception using
      errcode = '55000',
      message = format(
        'account_deletion_storage_pending: %s fotos siguen en Storage; no se ha borrado nada',
        v_pending
      );
  end if;

  delete from public.messages m where m.sender_id = p_user_id;
  get diagnostics n = row_count;
  v_counts := v_counts || jsonb_build_object('messages', n);

  delete from public.conversation_participants cp where cp.user_id = p_user_id;
  get diagnostics n = row_count;
  v_counts := v_counts || jsonb_build_object('conversation_participants', n);

  delete from public.matches m where m.user_a_id = p_user_id or m.user_b_id = p_user_id;
  get diagnostics n = row_count;
  v_counts := v_counts || jsonb_build_object('matches', n);

  delete from public.interests i where i.from_user_id = p_user_id or i.to_user_id = p_user_id;
  get diagnostics n = row_count;
  v_counts := v_counts || jsonb_build_object('interests', n);

  delete from public.interest_log l where l.from_user_id = p_user_id or l.to_user_id = p_user_id;
  get diagnostics n = row_count;
  v_counts := v_counts || jsonb_build_object('interest_log', n);

  delete from public.user_blocks b where b.blocker_id = p_user_id or b.blocked_id = p_user_id;
  get diagnostics n = row_count;
  v_counts := v_counts || jsonb_build_object('user_blocks', n);

  delete from public.favorites f where f.user_id = p_user_id;
  get diagnostics n = row_count;
  v_counts := v_counts || jsonb_build_object('favorites', n);

  delete from public.notifications x where x.user_id = p_user_id;
  get diagnostics n = row_count;
  v_counts := v_counts || jsonb_build_object('notifications', n);

  delete from public.compatibility_responses c where c.profile_id = p_user_id;
  get diagnostics n = row_count;
  v_counts := v_counts || jsonb_build_object('compatibility_responses', n);

  delete from public.housing_preferences h where h.profile_id = p_user_id;
  get diagnostics n = row_count;
  v_counts := v_counts || jsonb_build_object('housing_preferences', n);

  delete from public.rooms r where r.owner_id = p_user_id;
  get diagnostics n = row_count;
  v_counts := v_counts || jsonb_build_object('rooms', n);

  update public.profiles p
  set full_name = 'Cuenta eliminada',
      bio = null,
      instagram_handle = null,
      avatar_url = null,
      date_of_birth = date '1900-01-01',
      email_notifications_enabled = false
  where p.id = p_user_id;

  return jsonb_build_object('status', 'deleted', 'counts', v_counts);
end;
$$;

revoke all on function public.delete_account_data(uuid) from public, anon, authenticated;
grant execute on function public.delete_account_data(uuid) to service_role;
