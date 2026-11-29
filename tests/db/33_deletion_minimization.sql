-- Sesión 89 — minimización tras eliminar una cuenta (también suspendida) y
-- sin listas negras. Este archivo debe fallar si:
--   - después de eliminar una cuenta queda su email o su nombre en alguna
--     columna de texto o jsonb de `public` (incluidos los reportes, la
--     auditoría y las solicitudes);
--   - `account_deletion_requests` gana columnas además del id seudónimo y
--     las fechas (por ejemplo, el email o un hash suyo para impedir
--     re-registros: sería una retención nueva sin decisión legal);
--   - la misma dirección no puede volver a registrarse y completar un
--     perfil (no hay lista negra).
--
-- X: cuenta que se suspende, se reporta y se elimina. R: la reporta. M: admin.

reset role;
insert into auth.users (id, email) values
  ('33000000-0000-0000-0000-00000000000a', 'minimizacion-x@test'),
  ('33000000-0000-0000-0000-00000000000b', 'minimizacion-r@test'),
  ('33000000-0000-0000-0000-0000000000ad', 'minimizacion-m@test');
insert into public.profiles (id, full_name, date_of_birth, seeking_status, bio) values
  ('33000000-0000-0000-0000-00000000000a', 'Nombreunico Xeliminada', '2001-01-01', 'looking_for_room', 'Bio única de X'),
  ('33000000-0000-0000-0000-00000000000b', 'Reporta R', '2001-01-01', 'looking_for_room', null),
  ('33000000-0000-0000-0000-0000000000ad', 'Admin M', '1990-01-01', 'looking_for_room', null);
update public.profiles set role = 'admin' where id = '33000000-0000-0000-0000-0000000000ad';
insert into public.reports (id, reporter_id, reported_user_id, reason) values
  ('33300000-0000-0000-0000-000000000001', '33000000-0000-0000-0000-00000000000b',
   '33000000-0000-0000-0000-00000000000a', 'scam'),
  ('33300000-0000-0000-0000-000000000002', '33000000-0000-0000-0000-00000000000a',
   '33000000-0000-0000-0000-00000000000b', 'harassment');

set role authenticated;
select roomly_test.login('33000000-0000-0000-0000-0000000000ad');
select roomly_test.ok(
  public.admin_suspend_user('33000000-0000-0000-0000-00000000000a', 'Motivo sin datos personales') = 'suspended',
  'DM-prep: el admin suspende a X');
reset role;

-- Eliminación completa, en el orden de la app (Storage no aplica: sin fotos).
set role service_role;
select roomly_test.ok(
  public.request_account_deletion('33000000-0000-0000-0000-00000000000a') ->> 'status' = 'pending',
  'DM-prep: X (suspendida) pide la eliminación');
select roomly_test.ok(
  public.delete_account_data('33000000-0000-0000-0000-00000000000a') ->> 'status' = 'deleted',
  'DM-prep: se borran sus datos');
reset role;
delete from auth.users where id = '33000000-0000-0000-0000-00000000000a';
set role service_role;
select roomly_test.ok(
  public.complete_account_deletion('33000000-0000-0000-0000-00000000000a'),
  'DM-prep: solicitud completada');
reset role;

-- DM1: ni el email ni el nombre ni la bio quedan en ninguna columna de public.
do $$
declare
  c record;
  n bigint;
  hits text := '';
begin
  for c in
    select table_name, column_name
    from information_schema.columns
    where table_schema = 'public'
      and data_type in ('text', 'character varying', 'jsonb', 'json', 'citext')
      and table_name in (select table_name from information_schema.tables
                         where table_schema = 'public' and table_type = 'BASE TABLE')
  loop
    execute format(
      'select count(*) from public.%I where %I::text ilike any (array[%L, %L, %L])',
      c.table_name, c.column_name,
      '%minimizacion-x@test%', '%Nombreunico%', '%Bio única de X%')
    into n;
    if n > 0 then
      hits := hits || format(' %s.%s', c.table_name, c.column_name);
    end if;
  end loop;
  perform roomly_test.ok(hits = '',
    'DM1: tras eliminarla no queda su email, nombre ni bio en public (encontrado:' || hits || ')');
end $$;

-- DM2: lo que se conserva es solo el UUID seudónimo y fechas/categorías.
select roomly_test.ok(
  (select array_agg(column_name::text order by column_name)
   from information_schema.columns
   where table_schema = 'public' and table_name = 'account_deletion_requests')
  = array['completed_at', 'requested_at', 'user_id'],
  'DM2: account_deletion_requests solo guarda el id y las fechas (sin email ni hash)');
select roomly_test.ok(
  (select count(*) = 2 from public.reports
   where '33000000-0000-0000-0000-00000000000a' in (reporter_id, reported_user_id)),
  'DM2: los dos reportes se conservan con el UUID como seudónimo');
select roomly_test.ok(
  not exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and (column_name ilike '%email%' and table_name <> 'profiles'
           or column_name ilike '%hash%')),
  'DM2: ninguna columna de public se llama email o hash (salvo la preferencia de avisos del perfil)');

-- DM3: sin lista negra, la misma dirección vuelve a registrarse.
insert into auth.users (id, email) values
  ('33000000-0000-0000-0000-0000000000a2', 'minimizacion-x@test');
set role authenticated;
select roomly_test.login('33000000-0000-0000-0000-0000000000a2');
select roomly_test.expect_affected(
  $$insert into public.profiles (id, full_name, date_of_birth, seeking_status)
    values ('33000000-0000-0000-0000-0000000000a2', 'Vuelve X', '2001-01-01', 'looking_for_room')$$,
  1, 'DM3: la misma dirección crea un perfil nuevo');
reset role;
select roomly_test.ok(
  (select deleted_at is null from public.profiles where id = '33000000-0000-0000-0000-0000000000a2'),
  'DM3: la cuenta nueva está activa: la suspensión anterior no se hereda');
