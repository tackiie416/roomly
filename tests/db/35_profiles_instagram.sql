-- Sesión 105 — Instagram en el perfil (20261213120000): formato del CHECK,
-- GRANT por columna para el propio perfil y sin abrir la lectura de perfiles
-- ajenos ni la escritura de role.

reset role;
insert into auth.users (id, email) values
  ('61000000-0000-0000-0000-00000000000a', 'ig-a@test'),
  ('61000000-0000-0000-0000-00000000000b', 'ig-b@test');

set role authenticated;
select roomly_test.login('61000000-0000-0000-0000-00000000000a');

select roomly_test.expect_affected(
  $$insert into public.profiles (id, full_name, date_of_birth, seeking_status, instagram_handle)
    values ('61000000-0000-0000-0000-00000000000a', 'Ana', '2000-01-01', 'looking_for_room',
            'ana.perez_')$$,
  1, 'IG1: el propio perfil se crea con un usuario de Instagram válido');

select roomly_test.expect_affected(
  $$update public.profiles set instagram_handle = repeat('a', 30)
    where id = '61000000-0000-0000-0000-00000000000a'$$,
  1, 'IG2: 30 caracteres (el máximo) se aceptan');

select roomly_test.expect_affected(
  $$update public.profiles set instagram_handle = null
    where id = '61000000-0000-0000-0000-00000000000a'$$,
  1, 'IG3: se puede quitar (null)');

select roomly_test.expect_error(
  $$update public.profiles set instagram_handle = repeat('a', 31)
    where id = '61000000-0000-0000-0000-00000000000a'$$,
  '23514', 'IG4: más de 30 caracteres se rechaza');
select roomly_test.expect_error(
  $$update public.profiles set instagram_handle = 'Ana'
    where id = '61000000-0000-0000-0000-00000000000a'$$,
  '23514', 'IG5: mayúsculas se rechazan (se guarda en minúsculas)');
select roomly_test.expect_error(
  $$update public.profiles set instagram_handle = '@ana'
    where id = '61000000-0000-0000-0000-00000000000a'$$,
  '23514', 'IG6: con @ se rechaza (solo el usuario)');
select roomly_test.expect_error(
  $$update public.profiles set instagram_handle = 'https://evil.com/x'
    where id = '61000000-0000-0000-0000-00000000000a'$$,
  '23514', 'IG7: una URL se rechaza');
select roomly_test.expect_error(
  $$update public.profiles set instagram_handle = ''
    where id = '61000000-0000-0000-0000-00000000000a'$$,
  '23514', 'IG8: la cadena vacía se rechaza (vacío es null)');

-- Escribir role junto al nuevo campo sigue prohibido (GRANT por columna).
select roomly_test.expect_error(
  $$update public.profiles set instagram_handle = 'ana', role = 'admin'
    where id = '61000000-0000-0000-0000-00000000000a'$$,
  '42501', 'IG9: role sigue fuera del UPDATE de authenticated');

-- Otra persona no puede escribir ni leer el campo de A (RLS, H4).
select roomly_test.login('61000000-0000-0000-0000-00000000000b');
select roomly_test.expect_affected(
  $$update public.profiles set instagram_handle = 'robado'
    where id = '61000000-0000-0000-0000-00000000000a'$$,
  0, 'IG10: B no puede cambiar el Instagram de A');
select roomly_test.ok(
  (select count(*) = 0 from public.profiles
   where id = '61000000-0000-0000-0000-00000000000a'),
  'IG11: B no lee el perfil de A (la lectura cruzada sigue siendo del servidor)');

reset role;
select roomly_test.ok(
  has_column_privilege('authenticated', 'public.profiles', 'instagram_handle', 'UPDATE')
  and has_column_privilege('authenticated', 'public.profiles', 'instagram_handle', 'INSERT')
  and not has_column_privilege('anon', 'public.profiles', 'instagram_handle', 'UPDATE')
  and not has_column_privilege('anon', 'public.profiles', 'instagram_handle', 'INSERT'),
  'IG12: authenticated escribe instagram_handle; anon no');
select roomly_test.ok(
  (select role = 'user' from public.profiles
   where id = '61000000-0000-0000-0000-00000000000a'),
  'IG13: role sigue siendo user');
