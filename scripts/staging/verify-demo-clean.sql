-- Verificación de la limpieza de staging (sesión 91). Solo lee. Falla
-- (RAISE EXCEPTION) si queda cualquier fila con un id de demostración
-- (prefijo de0000de-…) en CUALQUIER columna uuid de public, en auth.users o
-- en storage.objects (por la ruta). Así una tabla nueva queda cubierta sin
-- tocar este archivo. Nunca muestra filas: solo el nombre de la tabla y la
-- columna, y cuántas quedan.
--
-- Excepción: `reports` y `admin_action_logs` conservan por diseño el UUID como
-- seudónimo tras borrar una cuenta (docs/PRIVACY_RETENTION.md), y
-- `admin_action_logs` es inmutable para todos los roles. Si en staging se
-- probó la moderación con cuentas de demostración, ahí quedan filas: se
-- informan con un NOTICE, no hacen fallar la verificación y la limpieza no
-- las borra (el plazo de conservación es una decisión legal pendiente).
do $$
declare
  col record;
  remaining bigint;
  problems text := '';
  kept text := '';
begin
  for col in
    select c.table_schema, c.table_name, c.column_name
    from information_schema.columns c
    join information_schema.tables t
      on t.table_schema = c.table_schema and t.table_name = c.table_name
    where c.table_schema = 'public' and c.data_type = 'uuid' and t.table_type = 'BASE TABLE'
    order by c.table_name, c.column_name
  loop
    execute format('select count(*) from %I.%I where %I::text like %L',
      col.table_schema, col.table_name, col.column_name, 'de0000de-%')
      into remaining;
    if remaining > 0 and col.table_name in ('reports', 'admin_action_logs') then
      kept := kept || format(' %s.%s=%s', col.table_name, col.column_name, remaining);
    elsif remaining > 0 then
      problems := problems || format(' %s.%s=%s', col.table_name, col.column_name, remaining);
    end if;
  end loop;
  if kept <> '' then
    raise notice 'conservado por diseño (UUID como seudónimo):%', kept;
  end if;

  select count(*) into remaining from auth.users
  where id::text like 'de0000de-%' or email like '%@roomly.invalid';
  if remaining > 0 then
    problems := problems || format(' auth.users=%s', remaining);
  end if;

  if to_regclass('storage.objects') is not null then
    execute $q$select count(*) from storage.objects where name like 'de0000de-%'$q$
      into remaining;
    if remaining > 0 then
      problems := problems || format(' storage.objects=%s', remaining);
    end if;
  end if;

  if problems <> '' then
    raise exception 'quedan datos de demostración:%', problems;
  end if;
  raise notice 'limpieza verificada: ningún dato de demostración';
end
$$;
