# Estrategia de testing — ROOMLY

## Pirámide

- **Unit (Vitest)**: lógica pura — sobre todo `lib/matching/score.ts`
  (casi cobertura total: es determinista y es el diferencial del
  producto), esquemas Zod, utilidades.
- **Integración (Vitest + Supabase)**: `lib/services/*` contra una base
  de datos real de test — incluye verificar políticas RLS actuando como
  distintos usuarios (JWT simulados por rol), no solo la lógica de
  negocio.
- **E2E (Playwright)**: los 3 flujos completos que pide el brief
  (sección 39).

## Estado actual (2026-10-11, Fase 3 integrada en `master` con la v2 del cuestionario; validada en Supabase real antes de la v2 y, en el run 19, los servicios SVC/GC; cerrada el 2026-10-13. La tabla incluye la Fase 4.2 reconstruida, solo en local, del 2026-10-29; la Fase 4, integrada en `master` y con validación real parcial, en «Fase 4 integrada en `master`»)

**Qué demuestra cada capa** (no confundirlas):
- `npm run test` (Vitest): lógica de la aplicación con un cliente Supabase
  **simulado**. Cuando un test depende de una regla de la base de datos
  (FKs, triggers de barrios, universidad o ciudad), el mock la **emula**:
  prueba que la aplicación traduce bien el error, no que la regla exista.
- `npm run test:db`: PostgreSQL 16 local de verdad, con todas las
  migraciones y un shim de Supabase (roles, `auth.uid()`). Es la única capa
  que demuestra RLS, GRANT, FKs y triggers. No es Supabase real.
- **E1** (`npm run test:e2e`, Fase 2.8): Playwright con la app real
  (`next build` + `next start`) contra el Supabase **simulado** del repo
  (`tests/e2e/support/mock-supabase.mjs`, que emula Auth con PKCE, RLS,
  GRANT y triggers de las tablas del flujo; desde la Fase 3 también
  `compatibility_responses` y, con una clave service_role ficticia, la
  lectura cruzada de candidatos). Sin red ni secrets; en CI (`e2e-local`).
  Prueba el flujo y el routing de la app, no la base de datos.
- **E2** (`npm run test:e2e:real`, Fase 2.8): el mismo flujo contra el
  proyecto real de validación con email real, solo desde el workflow manual.
  - **En verde en el run 15** (2026-10-06), en `roomly-validation-2b`
    (`uwxb…`).
  - Desde la Fase 3, el recorrido pasa por `/test`. **En verde en el run
    18** (2026-10-09), en `roomly-validation-3`.
- **api-suite** (`npm run test:supabase`, `tests/integration/`): supabase-js
  con JWT reales contra el proyecto real de validación, solo desde el
  workflow manual (job `api-suite`).
  - SVC1–SVC5 y GC1–GC4 llaman además a los dos servicios del servidor,
    `saveQuestionnaireAnswers` y `getCandidates`, con el JWT real del
    usuario y service_role inyectado en el runner, nunca en la app (D6 = B).
    **En verde por primera vez en el run 19** (2026-10-11,
    `roomly-validation-3`): SVC 6/6 y GC 4/4, dentro de una api-suite 62/62.
    Valida esos servicios, no el runtime completo de Next.js.
  - La CI no ejecuta esta suite: solo la compila (`typecheck`) y la analiza
    (`lint`). Un CI en verde no dice nada de su resultado.
- Chromium con scripts del scratchpad (2.3–2.7): `next start` contra un
  Supabase simulado con estado; no están en el repositorio. E1 los sustituye
  como suite reproducible.
- Supabase real: el checkpoint de Fase 1 en `roomly-validation` (histórico),
  la validación de la Fase 2 en `roomly-validation-2b`, con la parte
  estructural en el run 13 y el E2 en el run 15, y la validación de la Fase 3
  en `roomly-validation-3`: estructural en el run 16 y E2 en el run 18
  (2026-10-09; ver `docs/SUPABASE_VALIDATION.md`). La Fase 4, en el mismo
  proyecto: el `dry_run` de R8 en el run 20 (2026-10-18, sin efectos) y el
  `apply` en el run 21 (2026-10-21), seguido del preflight, la suite SQL, la
  api-suite y AU3/AU5. El E2 no se ha ejecutado con la Fase 4.


| Comprobación | Resultado | Dónde |
|---|---|---|
| `format:check`, `lint`, `typecheck`, `build` | ✅ también con el endurecimiento del borrado (sesión 65, en local el 2026-10-30; la CI no se ha ejecutado). Antes: ✅ (con el cierre local de la 4.2, sesión 64, en local el 2026-10-29: `build` con Next.js 16.4.3; la CI no se ha ejecutado para la 4.2) | local y CI |
| `npm run test` | ✅ 1302/1302 en 50 archivos, en local, con el endurecimiento del borrado (sesión 65, 2026-10-30; 13 nuevos sobre los 1289 de `464ca06`): `services-rooms` 34 → 43 (la función privilegiada solo después de la sesión, la cuenta y la propiedad; sus rechazos por SQLSTATE y prefijo; la FK sin cascada; resultados ambiguos; respuesta mal formada; solo las rutas devueltas), `rooms-actions` 10 → 11 (habitación con actividad asociada), `admin-client-usage` 13 → 15 (`rooms.ts` usa el cliente admin solo para `rpc("delete_own_room")`, nadie más la llama ni borra `rooms`) y `validation-infra` 74 → 75 (la migración `20261030120000` y el preflight). Antes: ✅ 1289/1289 en 50 archivos, en local, con el cierre local de la 4.2 (sesión 64, 2026-10-29; 103 nuevos sobre los 1186 de `64b90c5`): `room-images-actions` 32, `services-rooms` 34, `room-photos-pages` 14, `rooms-actions` 10, `next-config` 3, `sharp-dependency` +3 (versiones mínimas corregidas de next, zod y source-map-js; fija sharp 0.35.5), `admin-client-usage` +2 (la limpieza de una habitación borrada solo la llama `rooms.ts`, que no usa service_role ni Storage, y ningún otro archivo borra `rooms`) y `auth-destination` +5 (`/habitaciones` protegida). Antes: ✅ 1186/1186 en 45 archivos, en local, con la Fase 4.2 reconstruida (2026-10-29; 117 nuevos sobre los 1069 de la base `9391015`): `services-room-images` 59, `room-image-sanitize` 21, `validation-room-images` 8, `room-image-signature` 3, `room-image-sharp-globals` 2, `sharp-dependency` 3, `fake-supabase` 2, `admin-client-usage` +3 (y uno adaptado a los tres servicios) y `validation-infra` +16 (R8 con la copia congelada y L5, coherencia de las fotos, del bucket privado y de la conciliación). Antes: ✅ 1069/1069 en local con la tercera ronda de correcciones de R8 (M1 y L1; 1 nuevo en `validation-infra`: la comprobación de líneas `ERROR:` de `run_pass` va entre el código de salida y la línea final, y su rama devuelve 1, incierto, nunca 2). Antes: ✅ 1068/1068 en local con la segunda ronda de correcciones de R8 (B1–B5; 4 nuevos en `validation-infra`: el flujo construido antes de conectar desde copias verificadas y leído de un archivo, la última línea del flujo como condición del COMMIT y de «NO VÁLIDO», las señales con su etapa, y las secciones «Recuperación» y «Cambiar el SHA-256 del preflight vigente» que cita el script; dos existentes adaptadas a la nueva estructura, con aserciones equivalentes o más estrictas: sin ningún `cat "$ROOT/…"` y el orden cabecera, cuerpo y final). Antes: ✅ 1064/1064 en local con las correcciones de la revisión de R8 (4 nuevos en `validation-infra`: el preflight vigente fijado con su SHA-256 real y comprobado antes de conectar; `client_min_messages = notice`, los dos `R8-MSG`, los avisos de éxito obligatorios y ningún archivo del flujo que cambie `client_min_messages`; los mensajes de la pasada con `COMMIT` sin «nada aplicado»; `timeout-minutes: 20` en el job `phase4-upgrade`). Antes: ✅ 1060/1060 en local con la herramienta de R8 (8 nuevos en `validation-infra`: las tres migraciones fijadas y su SHA-256 real, el preflight congelado del run 19 y los archivos de estado de partida, ROLLBACK y confirmación de `apply`, sin CLI de Supabase ni Netlify o Vercel, la entrada `phase4_upgrade`, la guarda y los secrets del job, `dry_run` sin suites ni `migrate` ni E2, y el selftest en `test:infra` y en la CI; ver «R8: herramienta» abajo). Antes: ✅ 1052/1052 en local con la carga de barrios de R1 (5 nuevos en `validation-infra`: la lista de la migración, Barcelona igual que en el seed, la carga idempotente y sin borrados, la lista de `tests/db/18` y la huella de P1, `tests/db/18` y el selftest; ver «Fase 4.1 — R1» abajo). Antes: ✅ 1047/1047 en local con la 4.1 (15 nuevos: 10 de `validation-rooms`, el catálogo de características, sus esquemas Zod y la ocupación, y 5 de `validation-infra`, la coherencia de catálogo, GRANT y restricciones de `rooms` entre código, migración, preflight y `tests/db/16`). Antes: ✅ 1032/1032 en local con la 4.0 (2 nuevos en `validation-infra`: las políticas por comando de habitaciones y la comprobación de cuenta activa de P3). Antes: ✅ 1030/1030 en local con la configuración privada en `lib/env.server.ts` y D1 (5 nuevos sobre los 1025 de `master`; ver «D1» abajo; CI, en el PR). Antes: ✅ 1013/1013 con la v2 del cuestionario (S1–S4, integrada con el PR #13), 149 nuevos: motor 86 → 172 (los casos de la especificación con la v1 y con la v2, la lista exacta de cada versión, y v1 frente a v2 en el motor: `version_mismatch`, respuestas de la v1 sin puntuar en la v2), versiones del cuestionario 22 (`questionnaire-versions`, nuevo), dirección de Ruido por versión y cuestionarios rotos 19 (`matching-score-direction`, nuevo), cambio de versión 5 → 16 (paso real v1 → v2, sin `vi.mock`), estado del test y Zod 22 → 26, guards y Server Action 25 → 29, candidatos 25 → 27, filtros 33 → 34. Antes: ✅ 864/864 (2 de aislamiento de la marca `roomly-validation-3` en `validation-infra.test.ts`, PR #8; antes 862, Fase 3, 245 nuevos: motor 86 (`matching-score`: cuestionario exacto, pesos, similitud, conducta/tolerancia con `min`, presupuesto 0/75/150/151, barrios, renormalización, r6, umbrales, dirección, 500 pares de simetría, determinismo, entradas inválidas sin excepción, textos sin cifras), filtros 33, estado del test y Zod 22, servicio del test 36 + 5 de cambio de versión, servicio de candidatos 25 (consulta única, filtros SQL, defensa en profundidad, orden, paginación, lista blanca del DTO), guards y Server Action 25, test estático de service_role 6, proxy +3, infraestructura +2, shell +2; antes 617: 20 del adaptador de Mailtrap del E2 real, Fase 2.8; 65 de infraestructura de validación, Fase 2.8: identidad `roomly-validation-2`, preflight derivado de las migraciones, separación E1/E2, secrets por paso del workflow, lógica del E2 real y aviso de registro abierto aunque falle el buzón; 17 de shell y errores, Fase 2.7; 46 de ajustes, Fase 2.6: esquema y servicio de avisos, Server Action, página y logout; 39 de Fase 1 + 113 de Fase 2.1 + 131 de routing de Auth, Fase 2.2 + 64 de onboarding, Fase 2.3 + 69 de perfil propio, Fase 2.4 + 53 de preferencias, Fase 2.5: reglas del servicio, Server Action (también referencias inexistentes o incompatibles), página, formulario, datos de referencia y proxy) | local (1013/1013 con la v2 antes de su commit, 2026-10-10; 864/864 sobre `83654eb`, 2026-10-09); en CI (`lint-typecheck-test-build`), 1013/1013 con la v2: en el head del PR #13 (run `38088753365`), después de su merge (run `38089079771`, `7550d71`) y después del merge del PR #14 (run `38100362367`, `83d9687`). Antes de la v2, 864/864 sobre `83654eb` (run `38003093188`, después del merge del PR #11) y, en el PR #6, CI #11 (`f9f08ad`, 597) y CI #12 (`ec7c3fc`, 617) |
| `tests/supabase/auth-redirects.sh` | ✅ 16/16 (AU3a–g, AU5a–i) | local contra `next start` con Supabase simulado (Fases 2.2 y 2.3); en `roomly-validation` se ejecutaron las 6 anteriores |
| Flujo de onboarding en Chromium | ✅ con y sin JavaScript | local con `next start` y Supabase simulado con estado (Fase 2.3); no es la suite E2E |
| Flujo de `/perfil` en Chromium | ✅ 24/24 (12 con y 12 sin JavaScript, incluido el logout) | local con `next start` y Supabase simulado con estado (Fase 2.4); no es la suite E2E |
| Shell de Fase 2.7 en Chromium | ✅ 35/35 (20 con JavaScript y 15 sin él; sin JavaScript no aplican `aria-current` ni «Reintentar»): `/` con su contenido y «Entrar», sin sesión/sin perfil/eliminada en las tres rutas, nav con los tres enlaces y navegación entre ellas, perfil incompleto, error de servidor sin texto técnico, logout desde el nav; y regresión con el shell: `/perfil` 24/24, `/preferencias` 43/43, `/ajustes` 24/24, onboarding 2/2 | local con `next start` y Supabase simulado; scripts en el scratchpad de la sesión (no en el repositorio) |
| Flujo de `/ajustes` en Chromium | ✅ 24/24 (12 con y 12 sin JavaScript: sin sesión, sin perfil, eliminada, estado actual, desactivar/activar y recargar, mismo valor en `/perfil`, `full_name` inyectado, `?profile_id=` en la URL, eliminada con la página abierta, logout) + `/perfil` otra vez 24/24 | local con `next start` y Supabase simulado con estado (Fase 2.6); no es la suite E2E |
| Flujo de `/preferencias` en Chromium | ✅ 43/43 (22 con y 21 sin JavaScript; el filtro dinámico solo aplica con JavaScript; incluye crear preferencias con el onboarding ya completado) + regresión del onboarding 2/2 | local con `next start` y Supabase simulado con estado que emula los triggers (Fase 2.5); no es la suite E2E |
| `npm run test:db` (PostgreSQL local con shim) | ✅ 812/812 en local con el endurecimiento del borrado (sesión 65, 2026-10-30): `21_rooms_server_delete` 36 y `concurrency_room_delete.sh` 7 (dos sesiones de verdad, solo local); `15` pasa de 78 a 80; `10`, `13`, `14` y `20`, con 41 políticas; `15`, `16` y `19` borran con `delete_own_room`. Antes: ✅ 767/767 en local también con el cierre local de la 4.2 (sesión 64: sin cambios en SQL ni en `tests/db`). ✅ 767/767 en local con la Fase 4.2 reconstruida (2026-10-29): `19_room_images_storage` 76, `20_rooms_visibility_r7` 32 y `concurrency_room_images.sh` 5 (dos sesiones de verdad, solo local); `15` pasa de 75 a 78 (las fotos las escribe el servidor y R7 oculta la habitación de una cuenta desactivada); `10`, `13` y `14`, con 42 políticas. Antes: ✅ 651/651 con la carga de barrios de R1 (`18_neighborhoods_catalog`, 22 aserciones; ver «Fase 4.1 — R1» abajo). Antes: ✅ 629/629 con la decisión R7 (opción A) sobre `status` (`17_rooms_status_transitions`, 160 aserciones; ver «Fase 4.1 — R7» abajo). Antes: ✅ 469/469 con la 4.1 (`16_rooms_publication`, 88 aserciones; `03` pasa de 13 a 14 y `15` de 73 a 75, porque crean borradores completos y los publican con un UPDATE; ver «Fase 4.1» abajo). Antes: ✅ 378/378 con la 4.0 (`15_rooms_integrity`, 73 aserciones, 71 hasta las correcciones de la auditoría del PR #25; PX4, PV10 y CR9 pasan de 37 a 44 políticas; ver «Fase 4.0» abajo). Antes: ✅ 305/305, también con la v2 del cuestionario (2026-10-10, sin cambios en la base de datos) (Fase 3.1: `14_compatibility_responses`, 40 aserciones CR1–CR20; antes 265, incluye `05`/`06` de Fase 2.0, `07` de Fase 2.3 y del punto A de la 2.9, `08` de cuentas eliminadas, `09` de Fase 2.4, `10` de Fase 2.5, `11` de ownership aislado, `12` de Fase 2.6 y `13` de H4, Fase 2.9) | local; en CI (`db-security`, paso `tests/db/run.sh`) en verde sobre `83654eb` (run `38003093188`) y en los PR #7–#11; antes, sobre `f9f08ad` (PR #6, run `37231766834`) |
| `npm run test:e2e` (E1, Playwright) | ✅ 41/41 en local con el endurecimiento del borrado (sesión 65, 2026-10-30), con el Chromium preinstalado (orientativo): `upload-size` 5 (el cuerpo real de una foto de 4 MiB, con y sin JavaScript; un byte de más; más de 5 MB; y un 413 simulado por el proxy local, no por una plataforma), y el mock con `rpc/delete_own_room` solo para service_role y el DELETE de `rooms` denegado al usuario. Antes: ✅ 36/36 en local con el cierre local de la 4.2 (sesión 64, 2026-10-29), con el Chromium preinstalado (orientativo): `room-photos` 4 (la propietaria ve, sube, ve rechazado un archivo falso, quita una foto y borra la habitación sin restos; otra persona recibe 404 y no borra con un id inyectado; cuenta desactivada; subir y quitar sin JavaScript), con el mock ampliado a `rooms`, `room_images` y la API de Storage. Antes: ✅ 32/32 en local con la Fase 4.2 reconstruida (2026-10-29), con el Chromium preinstalado (`PLAYWRIGHT_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`; orientativo, el de referencia es el de la CI, que no se ha ejecutado para la 4.2). Ninguna ruta usa todavía las fotos. Antes: ✅ 32/32 en local con D1 (`no-service-key-in-client`, 2 tests; ver «D1» abajo; CI, en el PR). Antes: ✅ 30/30 con la v2 del cuestionario (S1–S4, integrada con el PR #13), en local y en CI: candidatos sembrados con la versión vigente, una candidata solo con el test v1 que no aparece, un escenario nuevo (test v1 completado → aviso en `/test`, las 21 respuestas comunes marcadas y las 8 nuevas sin responder, borrador de la v2 con una pendiente y completado en la v2) y la regresión de la versión de las siembras del mock (`mock-seed-version`, 2 tests: 13 versiones no válidas → 400 sin sembrar ni cambiar nada; 1, 2 y 2147483647 se siembran). Antes: ✅ 27/27 en local (Fase 3: `compatibility-flow`: onboarding → `/test`, guardar a medias y retomar, `/explorar` → `/test` sin test, completar → `/explorar` con candidatos solo del DTO (sin admin, eliminada ni presupuesto lejano, sin fecha de nacimiento ni presupuesto exacto), paginación, editar sin cambiar la fecha, service_role solo para candidatos y escritura del test; y el test sin JavaScript; los demás specs, con el destino `/test`). Antes: ✅ 25/25 (también tras H4 de la 2.9, con el mock devolviendo solo la fila propia de `profiles`): rutas protegidas sin sesión (con y sin JavaScript, y 307 sin contenido), alta de estudiante por magic link → `/callback` PKCE → onboarding → `/perfil` → `/preferencias` → `/ajustes` → logout (sesión anterior inservible), enlace en otro navegador o reutilizado, `/callback` con código inventado o error, `next` tras el login, cuenta eliminada (rutas, formulario abierto, nuevo login), `profile_id`/`id` ajenos en URL y formularios, formularios sin JavaScript, smoke | local con el Chromium preinstalado **1194** vía `PLAYWRIGHT_CHROMIUM_EXECUTABLE` (Playwright 1.63 espera 1243: combinación no soportada oficialmente); en CI (`e2e-local`), con el Chromium que instala el workflow, 30/30 con la v2: en el head del PR #13 (run `38088753365`), después de su merge (run `38089079771`) y después del merge del PR #14 (run `38100362367`). Antes de la v2, 27/27 sobre `83654eb` (run `38003093188`) y 25/25 sobre `f9f08ad` con el Chromium oficial v1243 (PR #6, run `37231766834`) |
| Mutaciones de la app contra E1 | ✅ 4/4 detectadas (cuenta eliminada → home, ajustes sin esquema estricto, logout sin `signOut`, `/preferencias` sin ciudad obligatoria) | local, restauradas por hash |
| `tests/supabase/guard-selftest.sh` | ✅ 28/28 (marca `roomly-validation-3`; las anteriores y variantes no pasan; aislamiento: con la marca `roomly-validation-2` la guarda, migraciones, P0 y suite SQL abortan) | local; en CI (`db-security`) desde 2.8 |
| `tests/supabase/sql-suite-selftest.sh` | ✅ 89/89 con la sesión 65 (2026-10-30): los 21 archivos, 41 políticas al terminar y 800 = 800 aserciones de los archivos SQL. Antes: ✅ 89/89 con la Fase 4.2 (2026-10-29): las mismas comprobaciones, con los 20 archivos, 42 políticas al terminar y la comparación limitada a las aserciones de los archivos SQL (762 = 762), porque `run.sh` añade las 5 de concurrencia, que la suite remota no puede ejecutar. Antes: ✅ 89/89 desde la tercera revisión de R8 (antes 78/78). D3, nuevo: 9 entradas con meta-comandos a mitad de línea (`\connect`, `\set ON_ERROR_STOP 0`, `\!`, `\gset`, y tras una cadena, un identificador o un cuerpo `$$`) o con `$$` pegado a un nombre (ocultaría un `COMMIT` o un meta-comando), rechazadas antes de conectar; `\'` dentro de una cadena, rechazado por su motivo propio; y un control: las barras invertidas de comentarios, cadenas, identificadores y cuerpos `$$` se aceptan, se ejecutan y ninguna como meta-comando. Contra el validador de `3e4cdee`, D3 falla en 10. Antes: `run-sql-suite.sh` real 01–18 con las mismas aserciones que `run.sh` (651 desde R1; 629 desde la decisión R7; 469 desde la 4.1; 378 desde la 4.0; 305 desde la Fase 3.1; 265 tras H4 de la 2.9; 240 tras el punto A; eran 218), una sesión aislada por archivo (18; el número se cuenta), 44 políticas al terminar (37 hasta la 4.0), sin restos, rollback de bloque, sin fugas de rol/GUC, 31 formas de control de transacción rechazadas antes de conectar, 16 identificadores `"..."`/cadenas `E'...'` que intentan ocultar un control (incluido el caso de la auditoría final) rechazados y los legítimos aceptados, WARNING → fallo, fallo a mitad sin restos, 11 sin reescribir falla, marcas anteriores (`roomly-validation` y `roomly-validation-2`) rechazadas | local; en CI (`db-security`) desde 2.8 |
| Mutaciones del runner | ✅ 4/4 detectadas (sin reescritura a SAVEPOINT, WARNING no falla, COMMIT permitido, COMMIT en vez de ROLLBACK) + validador tras la auditoría final: 2/2 con efecto detectadas (sin estado de identificador `"..."`, sin rechazo de `E'...'`); 2 sin efecto observable (quitar la `""` escapada es equivalente; quitar el error de identificador sin cerrar lo cubre «sentencia final sin `;`») | local, restaurado por hash |
| Mutaciones de la limpieza del E2 | ✅ 2/2 detectadas (aviso de registro abierto sin captura del fallo del buzón; error de los ajustes que tapa el original) | local, restaurado por hash |
| Mutaciones del punto A de la 2.9 contra `test:db` | ✅ 3/3 detectadas (sin la migración, bloqueo solo del paso a `NULL`, función `SECURITY DEFINER`) | local, migración restaurada y comprobada con `cmp` |
| Mutaciones de H4 (2.9) contra `test:db` | ✅ 5/5 detectadas: sin la migración; `profiles_select_authenticated` recreada; otra política SELECT `using (true)`; la política propia, con su nombre, pero `using (auth.uid() is not null)`; `public_profile_previews` con `date_of_birth` | local, con migraciones temporales borradas y la de H4 comprobada por hash |
| `tests/supabase/preflight-selftest.sh` | ✅ 121/121 con la sesión 65 (2026-10-30): 113 mutaciones, 14 nuevas de `20261030120000`: en P1, falta la función; en P3, vuelve `rooms_delete_own`; en P4, DELETE o TRUNCATE para authenticated o anon, DELETE para PUBLIC, EXECUTE de la función para authenticated, anon o PUBLIC, y service_role sin DELETE o sin EXECUTE; en P6, la función pasa a SECURITY DEFINER o con otro `search_path`. Antes: ✅ 107/107 con la Fase 4.2 (2026-10-29): P0–P6 pasan con el esquema de la 4.2 y 99 mutaciones (40 nuevas de la 4.2 y 2 obsoletas quitadas, las de las políticas de escritura de `room_images`; ver `docs/SUPABASE_VALIDATION.md`, «Preflight P0–P6»). Antes: ✅ 69/69 desde R1 (65/65 con la 4.1, antes 50/50): P0–P6 pasan con el esquema actual y 61 mutaciones (4 de R1, en P1: falta un barrio oficial, uno renombrado, su slug cambiado y un barrio de más en Barcelona; 15 de la 4.1: en P1, faltan restricciones de `rooms`, una sin validar, la FK barrio ↔ ciudad sobre otras columnas y el catálogo con una clave de más; en P4, `status` en el INSERT, `deleted_at`, `approx_lat` u `owner_id` en el UPDATE, UPDATE de tabla completa, sin UPDATE de `status`, `anon` con INSERT o sin SELECT y `service_role` sin UPDATE; 6 de habitaciones, Fase 4.0: vuelve `rooms_owner_write`, falta `room_addresses_select_own` y cuatro escrituras sin la comprobación de cuenta activa; 8 de `compatibility_responses`, Fase 3.1; la marca `roomly-validation-2` en P0, Fase 3) fallan cada una en su check | local; en CI (`db-security`) desde 2.8 |
| `tests/supabase/migration-upgrade-selftest.sh` (Fase 3.1; 4.0; 4.1; R1) | ✅ 41 líneas `ok` con la sesión 65 (2026-10-30): UP5 con 41 políticas y UP14 (4, después de aplicar `20261030120000` sobre los datos existentes: la propietaria sigue viendo su habitación anterior, ya no la borra desde el cliente (42501), el servidor la borra con `delete_own_room` y recibe la ruta de su foto anterior, y no queda la habitación ni la fila de la foto). Antes: ✅ 36 líneas `ok` con la Fase 4.2 (2026-10-29): la 4.2 sobre los datos existentes (UP11–UP13: la foto anterior se conserva y sigue pública, la habitación activa de una cuenta desactivada deja de serlo sin cambiar sus datos, y la propietaria ya no escribe fotos desde el cliente), sus tres rechazos (fotos incompatibles, otro bucket `room-images` y su nombre en otro bucket), los diez de `20261025120000` (L6_N2) y su idempotencia. Antes: ✅ 26 líneas `ok` desde R1: 15 aserciones (UP1–UP10), los datos de partida, las 4 migraciones nuevas aplicadas, el rechazo de la 4.1, el de R1, la carga repetida y 3 de la instalación limpia. **R1:** el barrio oficial de los datos anteriores conserva su id y Barcelona queda con exactamente los 73 (UP10); con un barrio inventado, un slug oficial con otro nombre y un nombre oficial con otro slug, la carga se detiene en `neighborhoods_r1_precheck` sin dejar nada; aplicarla otra vez no cambia ningún barrio; en otra base de datos, las migraciones solas crean Barcelona y sus 73 barrios, el seed después no duplica nada, y la carga repetida tampoco. Antes, con la 4.1, 13 aserciones (UP1–UP9) y el rechazo de la 4.1 (antes 10/10): con una habitación activa sin barrio y otra con características fuera del catálogo, la 4.1 se detiene en `rooms_4_1_precheck` sin dejar nada; con datos válidos, conserva la habitación activa completa y el borrador incompleto (UP8) e impone sus reglas a la habitación anterior (UP9). Antes: migraciones de la Fase 2 con datos y después las nuevas; filas conservadas y sujetas a S4/S5 y al bloqueo de cuentas eliminadas; desde la 4.0, habitaciones anteriores conservadas: la de una cuenta activa se sigue editando y la de una desactivada ya no (UP6–UP7) | local; en CI (`db-security`) en verde desde el PR #7; el último, sobre `83654eb` (run `38003093188`) |
| `tests/supabase/phase4-upgrade-selftest.sh` (R8) | ✅ 79/79 con la copia congelada del preflight de la 4.1 (2026-10-29, etapa 0 de la 4.2): G3, G4, G6, g10, g14, I, L, N y V2 usan la copia; C comprueba la llegada con ella, con psql en solo lectura; g18 (el preflight vigente cambiado no afecta), g19 (sin la copia no conecta) y g20 (sin el vigente, el flujo se construye igual). Contra el `phase4-upgrade.sh` de la base, falla en 6 comprobaciones y se detiene. Antes: ✅ 76/76 desde la tercera ronda (antes 67/67, 45/45 y 31/31). Nuevos en la tercera: meta-comandos a mitad de línea y `$$` pegado a un nombre en archivos fijados, rechazados sin llamar a psql, con un control de barras invertidas legítimas; una línea `ERROR:` con psql terminado en 0 («NO CONFIRMADO… incierto» con COMMIT, «ensayo FALLIDO» en el ensayo) y un control de falsos positivos (el texto «ERROR:» en un aviso o un resultado). Contra el código de `3e4cdee` falla en 9. Nuevos en la segunda: el flujo se construye entero antes de conectar (un archivo que desaparece o cambia después de su SHA-256, control de transacciones o meta-comandos con el SHA-256 al día, un `cat` que omite una parte, un `commit;` dentro de `$$`: todos rechazados sin llamar a psql); archivos retirados entre las dos pasadas sin efecto en la segunda; entradas cortadas antes del `COMMIT` o del `ROLLBACK`; «apply NO VÁLIDO» con el `COMMIT` ejecutado; SIGINT y SIGTERM al grupo de procesos en cada pasada; una sola línea `RESULTADO:` por caso, la suya. Antes: entradas incompatibles rechazadas sin conectar; `dry_run` sin efectos (misma huella de esquema y datos); `apply` en dos pasadas y el preflight vigente después; segunda aplicación rechazada; otra marca o ninguna; seis estados de partida inesperados; SHA-256 distinto (una migración, el preflight congelado o el vigente) antes de conectar, con un psql falso que demuestra que no se le llama; error a mitad, preflight vigente que falla y WARNING, todos sin dejar nada; el WARNING llega también con `client_min_messages = error` en la base de datos, y una migración que lo sube se rechaza (`R8-MSG`); un aviso de éxito que falta hace fallar la pasada; un error o la conexión perdida solo en la pasada con `COMMIT` dan «NO CONFIRMADO… incierto»; ninguna salida con la contraseña ni la cadena de conexión | local, con bases de datos temporales. En CI (`db-security`) del PR #27: el paso pasó en el run #63 (versión de 31) y en el #64 (versión de 45, sobre `2278cf7`), sin poder leer sus logs: el número de comprobaciones ejecutadas en CI no está verificado directamente |
| `tests/supabase/room-images-reconcile-selftest.sh` (4.2) | ✅ 19/19 (2026-10-30, sesión 65): con el caso de la cascada desde `auth.users` (se borran el perfil, la habitación y la fila de la foto; el objeto queda y el informe lo da como `objeto_sin_fila`, con salida 1). Antes: ✅ 17/17 (2026-10-29): clasificación de los cinco casos con el resultado esperado byte a byte, el par correcto y otro bucket ignorados, informe idéntico con la misma referencia, el umbral, sin escrituras (huella de los datos), sin la URL; tres escrituras añadidas al SQL fallan por la transacción de solo lectura; 0 con solo pares correctos; 2 sin Storage, con un rol al que la RLS podría ocultar filas, sin conexión (sin la URL ni la contraseña) y con cuatro entradas no válidas. Control: sin las dos capas de solo lectura del script, fallan los tres casos de escritura | local; en CI (`db-security`), añadido, sin ejecutar todavía |
| Controles de la sesión 65 (2026-10-30) | ✅ migración `20261030120000`, contra `tests/db/21` y `concurrency_room_delete.sh`: 7/7 detectadas (sin el REVOKE, EXECUTE para authenticated, sin los dos filtros de propietaria, sin la comprobación de rutas, sin la de la cuenta, sin la del aislamiento, y solo la primera ruta). Quitar solo el filtro de propietaria del bloqueo sobrevive, porque el DELETE vuelve a filtrar y exige una fila. Control CD3: sin el FOR UPDATE se pierde la ruta. Servicio, contra `services-rooms`, `rooms-actions` y `services-room-images`: 12/12 detectadas (sin la cuenta activa antes del cliente admin, sin la comprobación previa de propiedad, ambiguo sin mirar si sigue, limpieza siempre completa, respuesta sin validar, FK sin su error propio, limpieza con la habitación viva, sin filtrar rutas canónicas, sin listado final, rutas no canónicas que no cuentan, borrar lo listado en vez de lo devuelto y Storage antes que la base de datos) | local, con los archivos restaurados y comprobados (`cmp` y md5) |
| Controles de la sesión 64 (2026-10-29) | ✅ borrado de habitaciones: 7/7 mutaciones detectadas por `services-rooms` (sin comprobar que la habitación ya no existe, limpieza siempre completa, sin el listado final, borrar nombres no canónicos, DELETE ambiguo sin comprobar, objetos antes que la fila y DELETE sin filtrar por `owner_id`). Acciones de fotos: 3/3 (sin el rechazo de claves al quitar, sin tratar el campo vacío y sin los errores generales). `sharp-dependency`: con el `package.json` y el lockfile de `64b90c5`, fallan 5 | local, con los archivos restaurados y comprobados (`cmp`) |
| Controles de la Fase 4.2 (2026-10-29) | ✅ servicio de fotos: 9/9 mutaciones detectadas por `services-room-images` (firma sin try/catch, caducidad calculada después de firmar, rutas no canónicas firmadas, URL de rutas no pedidas aceptadas, código sin comprobar su tipo, objeto borrado ante cualquier error, borrado sin comprobar la ruta, fila antes que el objeto y sin comprobar la cuenta activa). La de las URL de rutas no pedidas sobrevivió al principio y llevó a añadir su caso. (El mensaje del commit `2056be1` dice «diez» por error.) Sanitizador: sharp antes de la firma (N1), `sharp.cache(false)` al importar (L3) y sin `type_mismatch` hacen fallar sus tests. Concurrencia: sin el bloqueo, quedan 9 fotos (CC5). `validation-infra`: contra el `phase4-upgrade.sh` de la base, fallan 5 tests. `sharp-dependency`: con el `package.json` y el lockfile de la base, fallan 2 | local, con los archivos restaurados y comprobados (`cmp`) |
| Mutaciones de la herramienta de R8 contra su selftest | ✅ 14/14 detectadas: `dry_run` que confirma, sin SHA-256, sin el preflight congelado, sin R8-BASE, `apply` en una sola pasada, sin comprobar entradas, sin el preflight vigente, sin la guarda, que imprime la conexión, sin `ON_ERROR_STOP`, WARNING que no falla, confirmación laxa, E2 permitido y migraciones que confirman a mitad. Todas comprobadas con `bash -n` y detectadas por la comprobación que corresponde. **Correcciones de la revisión: 5/5 detectadas** (cada una revierte una corrección): sin `set local client_min_messages`, sin comprobar los avisos de éxito, el mensaje antiguo «nada aplicado» en la pasada con `COMMIT`, el preflight vigente sin SHA-256 y sin el `R8-MSG` final. **Segunda ronda (B1–B3): 12/12 detectadas**: la copia sin volver a comprobar su SHA-256, sin `roomly_sql_transform`, sin rechazar bloques `begin;`/`rollback;`, `concat_verified` sin comprobar, sin exigir un único `ROLLBACK`/`COMMIT`, sin la última línea del flujo, sin el trap de SIGINT, la etapa con COMMIT sin marcar, el trap sin salir, el flujo releído entre pasadas, «NO VÁLIDO» comunicado como incierto y el mensaje antiguo. Además, el selftest de 67 contra el script de `2278cf7` falla en 16 comprobaciones, las de los casos nuevos. **Tercera ronda (M1 y L1): 6/6 detectadas**: sin rechazar la barra invertida fuera de literales, sin rechazar `\'` en una cadena, sin rechazar `$$` pegado a un nombre (las tres por `sql-suite-selftest`, y la primera y la tercera también por el de R8), sin comprobar las líneas `ERROR:`, comunicándolas como NO VÁLIDO y sin anclar la búsqueda (el control de falsos positivos falla) | local, sobre copias en el scratchpad (el repositorio no se toca) |
| Mutaciones de R1 contra `test:db` y el selftest de actualización | ✅ 10/10 detectadas: sin la comprobación previa, comprobación previa solo por slug, falta un barrio, un nombre cambiado, un barrio de más, Barcelona con otros valores que el seed, la carga sin `on conflict`, el seed sin `on conflict`, barrios con coordenadas y sin la migración. `validation-infra` detecta además las que cambian la lista, Barcelona o el seed | local, sobre copias en el scratchpad (el repositorio no se toca) |
| Mutaciones de R7 (opción A) contra `tests/db/17` | ✅ 14/14 detectadas solo con `17`: sin el trigger de moderación, deshabilitado, que solo bloquee entrar en `removed`, que solo bloquee salir, que bloquee también a un admin, que bloquee a `service_role`; sin `chk_rooms_publishable`, publicar solo con barrio; `status` en el INSERT, sin UPDATE de `status`; sin el bloqueo de cuentas desactivadas, o solo en el `WITH CHECK`; `anon` con UPDATE de `status`; `service_role` sin UPDATE. Las 7 que detecta primero la estructura (ST0) las detecta también el comportamiento (ST1 o ST4) si se quita ST0 | local, sobre copias de la migración y del test en el scratchpad (el repositorio no se toca) |
| Mutaciones de la Fase 4.1 contra `test:db` | ✅ 16/16 detectadas: sin el CHECK de catálogo, con una clave de más, sin el de duplicados, sin el de `total_roommates`, `total_rooms` ≥ 0, publicar solo con barrio, publicación neutralizada (`or true`, sin quitar el texto), sin la FK barrio ↔ ciudad, `status` en el INSERT, `deleted_at`/`approx_*` en el UPDATE, `owner_id` en el UPDATE, `anon` vuelve a escribir, UPDATE de tabla completa, sin UPDATE de `status`, sin la migración; y sin la comprobación previa, que detecta `migration-upgrade-selftest`. Las neutralizaciones que conservan el texto las detecta el comportamiento (RT4, RP2, RP3), no la estructura. Las 11 de la 4.0 siguen detectándose con los tests de la 4.1 | local, sobre copias de la migración en el scratchpad (el repositorio no se toca) |
| Mutaciones de la Fase 4.0 contra `test:db` | ✅ 11/11 detectadas: la comprobación de cuenta activa neutralizada (`or true`, sin quitar el texto) en el UPDATE y el INSERT de `rooms`, el INSERT de `room_addresses` y el DELETE de `room_images`; vuelve `rooms_owner_write`; UPDATE de `rooms` sin propiedad; dirección legible por todos; UPDATE de `room_images` sin la comprobación; sin la migración; y, tras la auditoría del PR #25, un rechazo 42501 que no viene de la RLS (trigger de INSERT) en la fila de `anon` de RI3 o en la de D de RD2, que solo detectan las repeticiones RI3-control y RX2 (con el test anterior pasaban). `15_rooms_integrity` falla en las once | local, sobre copias de la migración en el scratchpad (el repositorio no se toca) |
| Mutaciones de la Fase 3.1 contra `test:db` | ✅ 5/5 detectadas (sin S4, UPDATE devuelto a `authenticated`, sin bloqueo de cuentas eliminadas, SELECT para `anon`, bajar de versión permitido) | local, sobre una copia de la migración en el scratchpad |
| Mutaciones del motor (Fase 3.2) | ✅ 7/7 detectadas (media en vez de `min`, Jaccard, dato ausente como neutro, sin r6, dirección por suma en vez de signos concordantes, sin tope de diferencias, umbral de fortaleza exclusivo) | local, `score.ts` restaurado y comprobado con `diff` |
| `npm run test:coverage:matching` (cobertura V8 de `lib/matching/`) | ✅ medida, sin umbral: líneas 100 % (212/212), funciones 100 % (58/58), ramas 98,38 % (244/248) y sentencias 99,61 % (258/259), con los 1030 unitarios (ver «Cobertura del motor de matching» abajo) | local (2026-10-13), también desde un `npm ci` limpio; la CI no lo ejecuta |
| Migraciones + seed en Supabase real | ✅ las 9 migraciones y el seed, en una transacción (run 13) · ✅ las 10 migraciones y el seed, en una transacción (run 16, Fase 3) · ✅ las 3 migraciones de la Fase 4 (`20261013120000`, `20261015120000` y `20261016120000`) sobre el esquema de la Fase 3, con R8: un ensayo con ROLLBACK y después el mismo cuerpo con COMMIT, «RESULTADO: apply correcto» (run 21, `39521485133`, `a8e5028`). Antes, el `dry_run` del run 20 (`39176175018`, `1543718`) terminó en ROLLBACK, sin efectos | `roomly-validation-2b` (`uwxb…`) · `roomly-validation-3` |
| Preflight P0–P6 en Supabase real | ✅ 37 políticas, 12 triggers, 10 funciones (runs 13 y 15) · ✅ marca `roomly-validation-3`, 18 tablas, 37 políticas, 13 triggers, 11 funciones (run 16; en verde en los runs 17, 18 y 19) · ✅ con la Fase 4: 18 tablas, los 73 barrios oficiales y las restricciones de `rooms` de la 4.1 (P1), 44 políticas (P3), el GRANT de `rooms` (P4), 13 triggers y 11 funciones (P6); job `preflight` del run 21, después del COMMIT. También dentro de la transacción de R8, en los runs 20 y 21 | `roomly-validation-2b` · `roomly-validation-3` |
| Suite SQL `tests/db` con roles reales | ✅ 58/58 (`01`–`04`, **histórico**) · ✅ `01`–`13` (los 13 archivos, cada uno revertido, sin restos; runs 13 y 15) · ✅ 305/305 en `01`–`14` (los 14 archivos, cada uno revertido; las 15 comprobaciones del runner, sin restos; runs 16 y 18) · ✅ los 14 archivos completados con el mensaje de éxito y la comprobación final sin restos (run 19; el runner aborta ante cualquier aserción fallida, y las 305 son las de la suite, no un recuento sacado del log) · ✅ `01`–`18`, con la Fase 4: los 18 archivos, cada uno revertido; 651 líneas `ok -` en el log, el mismo número que `test:db` en local, ninguna `not ok` ni WARNING, y la comprobación final sin restos (run 21; `15`–`18`, por primera vez en real) | `roomly-validation` (Fase 1) · `roomly-validation-2b` · `roomly-validation-3` |
| `npm run test:supabase` (supabase-js, JWT reales) | ✅ 46/46 (histórico) · ✅ 46/46 (run 13; en verde en el 15) · ✅ 52/52, con CRA1–CRA6 (runs 16 y 18) · ✅ **62/62**, con las 10 nuevas de los servicios del servidor: SVC1–SVC4, los dos casos de SVC5 y GC1–GC4 (run 19, `38106687478`, `92fb757`; su primer run real). Antes del run, en local, sin red y con un `fetch` falso, se comprobó que la config de integración resuelve `server-only` y que la observación de GC4/SVC4 captura la petición y la respuesta cruda con postgrest-js sin cambiarlas; eso no fue una validación real · ✅ **62/62** con la Fase 4 (run 21, `39521485133`, `a8e5028`): «Tests 62 passed (62)»; RO1–RO9, por primera vez contra el esquema de la 4.1 | `roomly-validation` · `roomly-validation-2b` · `roomly-validation-3` |
| AU3 / AU5 sin sesión (`auth-redirects.sh`) | ✅ 6/6 (histórico) · ✅ 16/16 (run 13; en verde en el 15) · ✅ 16/16 (runs 16 y 18) · ✅ 16/16 (run 19) · ✅ 16/16 con la Fase 4 (run 21) | `roomly-validation` y local tras `proxy.ts` · `roomly-validation-2b` · `roomly-validation-3` |
| AU4 magic link / AU5 con sesión | ✅ manual (histórico; login de un usuario creado en el dashboard) | `roomly-validation`, PC del propietario |
| E2 real (alta por magic link con email real) | ✅ 1/1, run 15 (`37543144825`, `ec7c3fc`): `signInWithOtp` → email en Mailtrap → `/auth/v1/verify` → `/callback?code=` con PKCE → onboarding → `/perfil` → `/preferencias` → `/ajustes` → logout; limpieza sin residuos (1 usuario borrado, buzón vacío). Run 14: falló antes de enviar nada por `E2E_MAILBOX_CONFIG` mal formado · ✅ 1/1, run 18 (`37999470912`, `6dae75f`, Fase 3): el mismo recorrido, con el onboarding terminando en `/test` («Test de convivencia»); limpieza: 1 usuario borrado, sin datos asociados, y mensajes del buzón borrados. Run 17 (`37998858090`): falló a los 267 ms, antes de abrir `/login`, por `E2E_MAILBOX_CONFIG` no válido; sin emails ni usuarios · ⏭️ **sin ejecutar con la Fase 4**: en el run 21, `e2e-real` se omitió (`run_e2e_real=false`) | workflow manual, job `e2e-real`, `roomly-validation-2b` · `roomly-validation-3` |
| Adaptador de Mailtrap (`tests/unit/mailtrap-mailbox.test.ts`) | ✅ 20/20 sin red; mutaciones 3/3 detectadas (sin decodificar `&amp;`, sin filtrar el destinatario, otra cabecera de autenticación) | local y CI |
| Ensayo del spec de E2 contra el mock | ✅ 1/1, y 5 fallos esperados (sin adaptador, buzón simulado en Actions, adaptador fuera de `tests/e2e`, id de ejecución inválido, enlace de otro origen) sin email ni enlace en la salida | local, adaptador `tests/e2e/support/mock-mailbox.mjs`; no es la validación real |
| CI `ci.yml` en GitHub Actions | ✅ `lint-typecheck-test-build`, `db-security` y `e2e-local` en verde en los PR #4, #5 y #6 (`e2e-local` 25/25; CI #11 sobre `f9f08ad` y CI #12 sobre `ec7c3fc`). Fase 3: en verde en el head de los PR #7–#14 (CI #16, #18, #20, #22, #24, #26, #28 y #30) y después de cada merge en `master` (CI #17, #19, #21, #23, #25, #27, #29 y #31). Con la v2 del cuestionario (PR #13): CI #28 y #29, y la última, CI #31 (run `38100362367`, `83d9687`, tras el PR #14): 1013/1013 unitarios y E1 30/30. Antes de la v2, CI #25 (run `38003093188`, `83654eb`): 864/864 unitarios y E1 27/27 | GitHub |

**Fase 3 en Supabase real: validación estructural y E2 en verde**, en
`roomly-validation-3`, el 2026-10-09:
- **run 16** (`37994799026`, `f619812`): estructural, con la suite SQL 14 y
  la api-suite CRA1–CRA6 por primera vez en real;
- **run 18** (`37999470912`, `6dae75f`): E2 1/1 con destino `/test`, y la
  parte estructural otra vez en verde;
- **run 17:** falló por configuración del buzón, sin efectos.

Ninguno tuvo reintentos. La limpieza del run 18 avisó de que el registro
público seguía abierto: su cierre manual es del propietario y el workflow no
lo verifica. El propietario declaró el 2026-10-09 que lo cerró; no está
verificado de forma independiente.

Los textos editoriales del PR #11 (`83654eb`) son posteriores a estos runs y
no han pasado por un run real; la CI de `83654eb` está en verde.

La **v2 del cuestionario** (S1–S4) está integrada en `master` con el PR #13
(merge `7550d71`, 2026-10-10).
- **CI de GitHub:** en verde en el head del PR #13, después de su merge y
  después del merge del PR #14 (`83d9687`). Corre contra PostgreSQL local y
  el Supabase simulado (filas de `npm run test`, E1 y CI).
- **Validación real contra Supabase:** los runs 16–18 son anteriores a la
  v2. Desde el run 19, los servicios del servidor la ejecutan en real (SVC y
  GC, ver abajo). El recorrido en el navegador (E2) y el runtime de Next.js
  con el cliente admin no han pasado por ningún run real con la v2.

**Servicios del servidor (SVC/GC) en Supabase real: run 19** (`38106687478`,
`92fb757`, 2026-10-11), con `apply_migrations=false` y `run_e2e_real=false`:
- guarda, P0–P6, suite SQL 01–14, api-suite 62/62 (incluidos SVC 6/6 y
  GC 4/4, por primera vez en real) y AU3/AU5 16/16, todo en verde;
  migraciones y E2 omitidos por los parámetros;
- el teardown terminó sin errores y sus comprobaciones finales no
  encontraron filas de prueba en `profiles`, `housing_preferences` ni
  `compatibility_responses`. Es evidencia del propio workflow, sin una
  inspección remota independiente;
- valida los servicios `saveQuestionnaireAnswers` y `getCandidates`, no el
  runtime completo de Next.js. Sigue pendiente la combinación «Next.js en
  ejecución + cliente admin».

Detalle en `docs/SUPABASE_VALIDATION.md` («Resultado: run 19, servicios del
servidor (SVC/GC)»). Los tests unitarios y E1 siguen corriendo contra el
Supabase simulado en la CI; la api-suite real solo corre en el workflow
manual.

**La Fase 3 se cerró el 2026-10-13** (`docs/ROADMAP.md`, «Cierre de la
Fase 3»). Es un cierre técnico: el runtime de Next.js desplegado con la
clave real sigue sin validar, y quedan pendientes otros requisitos antes de
usar el producto con personas reales. En las filas de Supabase real de esta tabla, lo marcado
con los runs 16–19 es de la Fase 3, lo del run 21 (y el `dry_run` del run 20),
de la Fase 4, y el resto, de las Fases 1 y 2.

**Fase 4 en Supabase real: run 21** (`39521485133`, `a8e5028`, 2026-10-21),
el `apply` de R8 en `roomly-validation-3`, lanzado por el propietario:
- R8 aplicó las tres migraciones de la Fase 4 («apply correcto»);
- después, en verde: el preflight P0–P6 con la Fase 4, la suite SQL
  `01`–`18`, la api-suite 62/62 (RO1–RO9 contra la 4.1) y AU3/AU5 16/16;
- `migrate` y `e2e-real` se omitieron por los parámetros: **el E2 no está
  validado con la Fase 4**;
- la limpieza solo la comprueba el propio workflow (la suite SQL y el
  teardown de la api-suite): no hay una inspección independiente;
- no hubo ninguna aprobación del Environment, aunque estaban previstas. Las
  pruebas corrieron igual, pero el control previsto no funcionó;
- no valida el runtime completo de Next.js con la clave real.

Detalle, con los niveles de evidencia, en `docs/SUPABASE_VALIDATION.md`
(«Resultado: run 21, `apply` de R8 (Fase 4)»). Los bloques «Fase 4.0» y
«Fase 4.1» de abajo describen el estado anterior al run 21.

**Fase 4.0 (2026-10-13): sin validación real** hasta el run 21 (ver arriba).
- La migración `20261013120000` y `15_rooms_integrity` solo han corrido en
  local y en la CI.
- Desde ella, el preflight espera 44 políticas y la suite SQL tiene 15
  archivos. `roomly-validation-3` tiene las 37 anteriores, así que un run
  nuevo contra ese proyecto fallaría en P3.
- Su workflow no aplica migraciones a un esquema que ya existe. Cómo validar
  en real las migraciones de la Fase 4 lo decide el propietario (R8).

**Fase 4.1 (2026-10-15): sin validación real** hasta el run 21 (ver arriba).
- La migración `20261015120000` y `16_rooms_publication` solo han corrido en
  local y en la CI. La suite SQL pasa a 16 archivos, y P1 y P4 del preflight
  exigen las restricciones y el GRANT de la 4.1, que `roomly-validation-3`
  tampoco tiene.
- `17_rooms_status_transitions` (la decisión R7 sobre `status`), igual: solo
  en local y en la CI. Con él, la suite SQL tiene 17 archivos.
- La carga de barrios oficiales (R1, `20261016120000`) y
  `18_neighborhoods_catalog`, igual: solo en local y en la CI. La suite SQL
  tiene 18 archivos, y P1 exige los 73 barrios, que `roomly-validation-3` no
  tiene.
- La api-suite (RO1–RO9) crea borradores completos y los publica con un
  UPDATE, con un barrio oficial de Barcelona. Ni RO ni la api-suite se han
  ejecutado con la 4.1.

Las secciones siguientes son el registro histórico de cada sesión; lo que
dicen como "pendiente" puede estar ya superado por esta tabla.

## Sesión 96 (2026-12-05): `tests/db/31` compatible con Supabase real, en local

- El paso 11 de staging (suite SQL en Supabase real) falló en
  `31_account_deletion.sql`: el test hacía un DELETE directo en
  `storage.objects`, que Supabase prohíbe. Ahora usa un UPDATE solo ante ese
  error (`AD5-prep`). Probado en local con un trigger que imita el de Supabase.
- `tests/unit/db-tests-storage-delete-static.test.ts`: ningún archivo de
  `tests/db` hace un DELETE o TRUNCATE directo en `storage.*` fuera de
  `$$…$$`.
- Los resultados de `test`, `test:db`, `test:infra`, lint, typecheck y
  `format:check` están en `PROGRESS.md`, sesión 96, y en el PR.

## Sesión 95 (2026-12-04): `messages` fuera de Realtime, en local

- Migración correctiva `20261203120000_messages_realtime_off.sql` (27
  migraciones). El shim de `tests/db` crea ahora la publicación
  `supabase_realtime` vacía, como Supabase, para que el bloque de Realtime de
  `20261127120000` y la corrección se ejecuten también en local.
- `tests/db/34_realtime_publication.sql` (RTP1–RTP5, solo lee el catálogo;
  corre también en `run.sh rls` de staging): la publicación existe, no es FOR
  ALL TABLES, `messages` ni ninguna otra tabla de `public` está publicada y la
  RLS de `messages` sigue igual. Comprobado en local que falla (RTP3) si se
  aplican las migraciones sin la correctiva.
- `tests/db/realtime_publication.sh` (RPL1–RPL4, solo local, transacciones
  con ROLLBACK): retira `messages`, es idempotente, no toca otras tablas
  publicadas y se detiene ante FOR ALL TABLES.
- `test:db` en verde (1282 líneas `ok`), `test:infra` en verde (584),
  `test` 2038/2038, lint, typecheck, `format:check` y build en verde.
- Nada contra Supabase real, Netlify ni ningún despliegue.

## Sesión 93, continuación (2026-11-29): ref declarado en toda conexión, en local

- `staging-selftest.sh` 75/75: ref no declarado, vacío o distinto rechazado
  también en solo lectura (guarda, preflight, `--verify`); la sesión de solo
  lectura rechaza escribir («read-only transaction»).
- `staging-write-confirm-static.test.ts` 5/5.
- Ensayo local de los pasos 1–7 del runbook (§5) contra un proyecto
  simulado. Nada contra Supabase real, Netlify ni ningún despliegue.

## Sesión 93 (2026-11-29): ref de staging obligatorio para escribir, en local

- `staging-selftest.sh` 70/70 contra PostgreSQL local (antes 61): escribir
  sin `DEPLOY_STAGING_SUPABASE_REF` falla, directo y por `run.sh`, y no deja
  nada; `check-config` sin él aborta antes de comprobar.
- `staging-write-confirm-static.test.ts` 4/4.
- `test` 2037/2037, `test:infra` en verde (571 líneas `ok`), lint,
  typecheck y `format:check` en verde. Sin cambios de la app: `test:db` y E1
  no se repitieron en local (los ejecuta la CI).
- Nada contra Supabase real, Netlify ni ningún despliegue.

## Sesión 92 (2026-11-29): guardas de staging y runbook, en local

- `test` 2036/2036 (nuevo: `staging-write-confirm-static.test.ts`).
- `test:infra` en verde (562 líneas `ok`). `staging-selftest.sh` prueba ahora:
  - que los scripts que escriben exigen `STAGING_WRITE_CONFIRM` aunque se
    llamen directamente;
  - la guarda con `DEPLOY_PRODUCTION_SUPABASE_REF` y
    `DEPLOY_STAGING_SUPABASE_REF`;
  - `run.sh rls`: todos los archivos de `tests/db` contra la base simulada de
    staging, sin restos;
  - `run.sh reconcile`.
- lint, typecheck y `format:check` en verde. Sin cambios de la app: `test:db`
  y E1 no se repitieron en local (los ejecuta la CI).
- Nada contra Supabase real, Netlify ni ningún despliegue.

## Sesión 91 (2026-11-29): staging, Netlify y defectos de la beta, en local

- `test` 2033/2033 (nuevos: `oversized-upload.test.ts`,
  `netlify-config-check.test.ts`, casos en `auth-proxy.test.ts` y
  `deploy-config-check.test.ts`).
- `test:db` en verde (1272 líneas `ok`), `test:infra` en verde (547, con la
  verificación de la limpieza y `run.sh` en `staging-selftest.sh`).
- E1 78/78 en local (Chromium preinstalado, orientativo): `upload-size` 6
  (con espera a la hidratación y el caso sin JavaScript de más de 5 MB), y
  `accessibility` 6 (páginas de detalle con textos sin espacios).
- Causa de los fallos locales de `upload-size`: el test enviaba antes de la
  hidratación (POST HTML en vez de la Server Action). En la CI no aparecía.
- lint, typecheck, `format:check` y `npm audit` (0) en verde. Smoke tests:
  sin despliegue, no ejecutados. Nada contra Supabase real ni Netlify.

## Sesión 89 (2026-11-29): previews de Netlify y minimización tras eliminar la cuenta, en local

- `test` 1988/1988 (nuevos: `deploy-preview-check.test.ts` y
  `netlify-previews-proposal.test.ts`).
- `test:db` en verde, 1272 líneas `ok` (nuevo: `33_deletion_minimization.sql`,
  DM1–DM3).
- `test:infra` en verde (530 líneas `ok`).
- lint, typecheck, `format:check` y build en verde.
- La guarda de previews, a mano: sin plataforma no comprueba nada; con
  `CONTEXT=deploy-preview` y una service_role ficticia falla con 1 error.
- E1 no se ha ejecutado en local (sin cambios de interfaz); lo ejecuta la CI.
- Nada contra Supabase real, Netlify ni ningún despliegue.

## Sesión 79 (2026-11-25): Next.js 16.4.6 y verificación de la limpieza, en local

| Comprobación | Resultado |
|---|---|
| `lint`, `typecheck`, `format:check` | ✅ |
| `test` | ✅ 1569/1569 (1564 + 5 de `validation-infra` para la verificación de la limpieza) |
| `build` | ✅ con `next` 16.4.6. Con 16.4.3, `SecurityFatalError` (vulnerabilidad conocida) |
| `test:db` | ✅ todos los tests de seguridad |
| `test:infra` | ✅ todos los selftests, con `validation-cleanup-check-selftest.sh` (18 casos) |
| E1 | ✅ 55/55 con Chromium preinstalado (orientativo). El límite de 5 MB sigue dando 500 sin ejecutar la acción |

Sin Supabase real ni runs. La CI del PR es la referencia.

## Fase 4 integrada en `master` (PR #26–#33) — resultados (2026-11-23)

| Capa | Dónde | Resultado |
|---|---|---|
| Unitarios, lint, typecheck y build | CI de `master`, run `45245322252` (`b67f008`) | Verde |
| `db-security` (`tests/db` y los ocho selftests) | Mismo run | Verde |
| E1 (Supabase simulado) | Mismo run, `e2e-local` | Verde |
| Instalación limpia y P0–P6 | Supabase real, `roomly-validation-4`, run 27 (`9ed20ed`) | Verde; la suite SQL falló en `tests/db/19`, corregido con el PR #33 |
| Suite SQL completa, api-suite 71/71 (con IMG1–IMG7) y AU3/AU5 | Supabase real, `roomly-validation-4`, run 28 (`154a0f1`) | Verde |
| E2 (real) con la Fase 4 | — | **No ejecutado** |
| Runtime de Next.js con la clave real | — | **No validado** |
| Conciliación de fotos y limpieza independiente | — | **Sin ejecutar** |

No confundir las capas: E1 y los unitarios usan el Supabase simulado; la
api-suite usa Supabase real desde el runner, sin la aplicación; IMG5 e IMG7
comprueban Storage con su API, no los archivos físicos. El alcance del cierre
técnico de la Fase 4 está en `docs/ROADMAP.md`.

## Guardas de vistas, privilegios por defecto y runbook del incidente (sesión 73, 2026-10-31; solo en local)

Misma rama local `hotfix/public-profile-previews-write-lockdown`, sobre
`700bb60`. PostgreSQL 16.15 local con el shim de `tests/db`. Nada remoto.

**Suites** (con el código final de la sesión):

| Comando | Antes (`700bb60`) | Sesión 73 |
|---|---|---|
| `npm run test:db` | 409 | **428** (`25_views_security`: 19) |
| `npm run test:infra` | 177 | **238**: preflight 57 → 64 (6 mutaciones P5 y 1 variante aceptada), `default-privileges-selftest` 18, `incident-runbook-selftest` 36 |
| `npm run test` | 38 archivos, 1040 | 39 archivos, **1052/1052** (`views-security-static`, 12) |
| `lint`, `typecheck`, `format:check` | en verde | en verde |

**El hotfix sigue bloqueando los 12 intentos sobre la vista** (el mismo
script de explotación de la sesión 72, sobre el código final):
- sin `20261014120000`: 6 escrituras permitidas (A se pone admin; A y anon
  cambian nombres o roles ajenos; anon y A borran perfiles), 2 lecturas
  permitidas, 2 inserciones con el privilegio pero rechazadas por el NOT
  NULL de `date_of_birth`, y el rol solo con PUBLIC rechazado;
- con el hotfix: **12/12 con 42501**, y el control por la tabla `profiles`
  también 42501. Lo mismo comprueban LK1–LK5 de `tests/db/24`.

**Guardas generales de vistas** (reglas en `docs/SECURITY.md`, «Guardas
generales de vistas»):
- `tests/db/25_views_security.sql` (VW0–VW8): una función de prueba recorre
  todas las vistas y vistas materializadas de `public` con privilegios
  efectivos (`has_table_privilege`, `has_any_column_privilege`) y la ACL
  (PUBLIC incluido). Controles, cada uno deshecho al terminar:
  - vista definer nueva con ALL: se detecta por tres motivos, y A de verdad
    se pone admin por ella;
  - vista definer con solo SELECT: se detecta, y A ve por ella el perfil de B
    que la RLS de la tabla le oculta (un SELECT «inocuo» no está protegido
    por la RLS);
  - vista invoker con escritura de clientes: se detecta aunque los GRANT y la
    RLS de `profiles` frenen el intento (42501, 0 filas, solo su propio
    nombre);
  - el patrón aprobado (invoker, REVOKE y SELECT explícito): no se señala y
    lee con la RLS;
  - INSERT para PUBLIC, UPDATE por columna para anon y una vista
    materializada legible por anon: se detectan.
- P5 del preflight: la misma regla, con seis mutaciones nuevas en
  `preflight-selftest.sh` y una variante aceptada que debe pasar el
  preflight completo.
- Test estático `tests/unit/views-security-static.test.ts` (12 tests, con
  autotests del detector). Demostración con migraciones temporales, una por
  caso, borradas después:

  | Migración temporal | Reglas que fallan |
  |---|---|
  | vista definer nueva sin REVOKE | 1 (security_invoker) y 2 (REVOKE) |
  | vista invoker sin REVOKE | 2 |
  | vista invoker con `grant select, update on public.rooms, public.<vista> to anon` | 3 (escritura en un GRANT con varias relaciones) |
  | `grant update ("full_name") on table "public"."public_profile_previews" to "authenticated"` | 3 y las dos del test del hotfix |
  | `grant service_role to authenticated` | 4c (pertenencia) |
  | `alter default privileges … grant all on tables to anon` | 4b y la del test del hotfix |
  | `grant select on all tables in schema public to authenticated` | 4a y la del test del hotfix |
  | vista materializada sin REVOKE | 1 y 2 |
  | control: vista invoker correcta | ninguna regla (solo cambia el recuento de vistas, que obliga a revisar cualquier vista nueva) |

  Es heurístico: no ve SQL dinámico ni concesiones hechas fuera de las
  migraciones. La garantía son los privilegios efectivos de `tests/db/25` y
  P5.

**Propuesta de privilegios por defecto** (`tests/supabase/default-privileges-proposal.sql`,
sin aplicar; `default-privileges-selftest.sh`, 18 comprobaciones en bases
efímeras):
- A. aplicada después de las migraciones: ningún objeto existente cambia (93
  entradas), ni los privilegios por defecto de otro rol creador; los objetos
  nuevos de `postgres` (tabla, vista, secuencia, función) no dan nada a
  PUBLIC, anon ni authenticated; service_role conserva lo suyo; un GRANT
  explícito funciona; lo que crea otro rol sigue con sus privilegios por
  defecto; repetirla no cambia nada; los helpers de `roomly_test` ya tienen
  EXECUTE explícito y la suite `tests/db` completa (17 archivos) pasa encima
  sin ajustes.
- B. cinco estados de partida inesperados (entrada global, destinatario de
  más, revocación parcial, service_role sin lo suyo, otro rol) abortan sin
  cambiar nada.
- C. con la propuesta **delante** de las migraciones, 60 objetos pierden
  privilegios que hoy solo dan los privilegios por defecto (las 18 tablas,
  las funciones de `public` y las de pgcrypto local). Por eso solo vale como
  migración posterior a todas las existentes.
- Primera ejecución: una comprobación esperaba que la suite necesitara un
  EXECUTE explícito añadido; era falso (`tests/db/helpers.sql:71` ya lo
  concede) y se cambió por la comprobación de que no hace falta.

**Runbook del incidente** (`incident-runbook-selftest.sh`, 36
comprobaciones; detalle en `docs/INCIDENT_PUBLIC_PROFILE_PREVIEWS.md`,
sección 10.2): captura y verificación sin errores ni escrituras en tres
esquemas (Fase 1; el estado de `roomly-validation-3`, hasta `20261016120000`,
sin el hotfix; todas las migraciones), detección antes y después, contención
con `--single-transaction`, otro concedente, privilegios por rol, Q8 en un
clúster temporal con `pg_stat_statements` precargada y Q11 con las columnas de
Supabase. Si no hay `initdb` utilizable, la parte del clúster temporal se
omite con un aviso (no se ha comprobado si el runner de GitHub lo tiene).

**Coexistencia con la Fase 4.4, repetida con las guardas** (copia temporal
del árbol de `feature/phase4-4-public-search` con `git archive`, sin tocar la
rama; borrada al terminar):
- encima: el hotfix, `tests/db/24` y `25`, los tests estáticos, los
  autotests nuevos, merges de 3 vías de `preflight.sql`,
  `preflight-selftest.sh`, `package.json` y `ci.yml` (conflictos de «los dos
  añaden en el mismo sitio», resueltos conservando los dos lados) y los
  ajustes de PV8 y PR5 de la sesión 72;
- resultados: `test:db` **936/936**; `test:infra` **416**, más
  `default-privileges-selftest` 18 e `incident-runbook-selftest` 36; `tsc` en
  verde; unitarios **1556/1556 solo después de ajustar un test de R8** (ver el
  punto 3 de abajo);
- **corrección a la sesión 72:** aquella comprobación de la copia no ejecutó
  los unitarios, y su `test:infra` (402) no incluía las mutaciones P4 del
  hotfix en el preflight. Por eso no detectó el test de R8.

### Ajustes al integrar la Fase 4.4 (aplicados en `master`)

Esta lista se escribió como pendiente en la sesión 73. Los seis ajustes de
código están en `master` (comprobado el 2026-11-23 en `b67f008`):

1. `tests/db/13`, PV8: anon y authenticated reciben 42501 al leer la vista.
2. `tests/db/23`, PR5: authenticated ya no lee la vista (42501).
3. `tests/unit/validation-infra.test.ts`: el test de R8 excluye el hotfix
   (`R8_EXCLUDED_HOTFIX`), sin cambiar los pins ni las huellas de R8.
4. `tests/integration/supabase-validation.test.ts`: PR10 con 42501 y PR10b
   (pasó en real en el run 28).
5. `package.json` (`test:infra`) y `ci.yml`: los ocho `*-selftest.sh` en los
   dos sitios.
6. `tests/supabase/preflight.sql`: P4 con el hotfix y con `rooms` y
   `room_images` de la 4.4.
7. Documentación: se actualizó con el PR #34 y con el del alcance del cierre
   de la Fase 4 (`PROGRESS.md`, sesión 77).

## Hotfix `public_profile_previews` (2026-10-31; solo en local)

Rama local `hotfix/public-profile-previews-write-lockdown`, desde `master`
(`7818a15`). Todo en local, con PostgreSQL 16 y el shim de `tests/db`.

**Antes y después del hotfix** (base temporal, cada intento con el rol real
de PostgreSQL dentro de una subtransacción que se deshace):

| Intento | `master` | Con `20261014120000` |
|---|---|---|
| authenticated se pone `role = 'admin'` por la vista | **permitido** (1 fila) | 42501 |
| authenticated cambia el nombre de otra persona | **permitido** | 42501 |
| anon cambia el nombre de otra persona | **permitido** | 42501 |
| anon pone `role = 'admin'` a otra persona | **permitido** | 42501 |
| anon borra un perfil ajeno | **permitido** | 42501 |
| authenticated borra un perfil ajeno | **permitido** | 42501 |
| anon / authenticated insertan | privilegio concedido; falla por NOT NULL (23502) | 42501 |
| anon / authenticated leen | permitido | 42501 |
| rol solo con PUBLIC actualiza o lee | 42501 | 42501 |
| control: authenticated se pone admin por la tabla `profiles` | 42501 | 42501 |

**Suites** (con el código final de la rama):

| Comando | `master` | Con el hotfix |
|---|---|---|
| `npm run test:db` | 378 | **409** (`24`: 30; PV8: +1) |
| `npm run test:infra` | 169 | **177** (7 mutaciones de P4; la migración en `migration-upgrade-selftest`) |
| `npm run test` | — | 38 archivos, **1040/1040** (con `public-profile-previews-lockdown`, 8) |
| `lint`, `typecheck`, `format:check` | — | en verde |

- **Sin el hotfix** (las migraciones de `master` con los tests nuevos):
  `test:db` falla en PV8 y en LK0, como debe.
- **Test estático:** detecta una migración temporal que vuelve a conceder
  UPDATE a anon, otra que cambia los privilegios por defecto y otra que vuelve
  a crear la vista (las tres, borradas después).
- **Sin otros cambios de permisos:** instantánea de 183 entradas (ACL de
  relaciones de `public`, `auth` y `storage`, de columnas y de funciones,
  políticas y privilegios por defecto) antes y después: solo cambian la ACL y
  el comentario de la vista.
- **Coexistencia con la Fase 4.4** (copia temporal de
  `feature/phase4-4-public-search` con el hotfix y `tests/db/24`; la rama no
  se ha tocado):
  - en orden de nombre (`master` → hotfix → 4.1 → 4.2 → 4.4) se aplican
    todas las migraciones y `tests/db/24` pasa entero;
  - fallan dos tests de esa rama que exigen que authenticated lea la vista
    (PV8 de `13` y PR5 de `23`). Con ese ajuste, en la copia, `test:db` da
    917/917 y `test:infra` (también R8 y la conciliación) 402;
  - el estado final de la vista es «ningún privilegio de clientes» con el
    hotfix delante de la 4.1, después de la 4.1 (como `roomly-validation-3`)
    y después de toda la 4.4.
- **Dependencias:** `node_modules` era el de la rama 4.4 (`next` 16.4.3,
  `vitest` 5.0.5); `master` declara `next` 16.3.6. No se reinstaló para no
  usar la red. `.next` (generado por el build de la 4.4) se borró antes de
  `typecheck`.
- **No ejecutado:** la CI, la api-suite (PR10 y PR10b solo corren en el
  workflow manual contra un proyecto real), Supabase real y E1 (el hotfix no
  cambia la aplicación).

## Fase 4.4 — búsqueda y detalle públicos (2026-10-31, sesión 71; solo en local)

Rama local `feature/phase4-4-public-search` (desde `ce803ae`). Resultados de
esta sesión, con el código final:

| Comando | Resultado |
|---|---|
| `npm run format:check` | sin cambios pendientes |
| `npm run lint` | sin errores |
| `npm run typecheck` | sin errores |
| `npm run test` | 60 archivos, **1536/1536** (antes 1432) |
| `npm run test:db` | **886/886** (antes 812), con `22` y `23` |
| `npm run test:infra` | **401/401** (antes 377) |
| `npm run build` | correcto; `/[city]/habitaciones` y su detalle, dinámicas (ƒ) |
| E1 (`npx playwright test`) | **55/55** (antes 49), con `public-rooms.spec.ts` (6) |

- **Base de datos** (`test:db`, PostgreSQL 16 local con el shim):
  - `22_rooms_published_at.sql` (PA0–PA11): estructura, trigger, CHECK,
    índice, sin escritura de clientes; publicar, pausar y re-publicar (fecha
    nueva), editar (sin cambios), H5 (rechaza sin tocar la fecha; un admin
    que re-publica una retirada, fecha nueva), service_role y el CHECK con el
    trigger desactivado;
  - `23_public_read_minimum.sql` (PR0–PR6): las 20 columnas de anon y nada
    más, sin PUBLIC; anon no lee, filtra ni ordena por las demás; R7 sigue
    decidiendo filas y fotos; CRUD de la propietaria intacto; la vista sin
    anon ni escritura (incluido el escalado `role = 'admin'`); ninguna otra
    vista ni función SECURITY DEFINER nueva al alcance de anon;
  - cuentas actualizadas en `10`, `13`, `14`, `15`, `16`, `19`, `20` y `21`.
- **Infraestructura** (`test:infra`): preflight vigente con 22 mutaciones
  nuevas o reescritas (4 de P1, 3 de P3, una de ellas sustituye a la de
  `room_images_select`, 11 de P4 y 4 de P6); `sql-suite-selftest` con 42
  políticas; UP5b en `migration-upgrade-selftest` (relleno histórico de
  `published_at` sin tocar `updated_at`). En una ejecución de la suite SQL en
  modo remoto (cada archivo en un `BEGIN…ROLLBACK`) se vio que `now()` no
  avanza dentro de la transacción: el trigger usa `clock_timestamp()`.
- **Mutaciones comprobadas** (en copias temporales o con el cambio
  revertido): sin la migración de lectura mínima fallan `23` y las cuentas;
  sin la de `published_at` fallan `16`, `22` y `23`; firmar las portadas
  habitación a habitación hace fallar la prueba de N+1; copiar la fila
  entera en la tarjeta hace fallar la de la lista blanca.
- **Unitarios**: `validation-room-search` (28: esquema estricto, órdenes,
  cursor y URL), `services-room-search` (43: consultas, filtros, cuatro
  órdenes con desempate, cursores, DTO, portadas, errores y caducidad de la
  firma, 404 y la **prueba de N+1**: 4 consultas del visitante y 1 firma con
  1 y con 20 resultados, y ninguna lectura de tablas con service_role),
  `services-room-images` (`listRoomCovers`), `public-rooms-pages` (17: render,
  404, metadatos, paginación, aviso del formulario) y `room-search-static`
  (10: el GRANT de anon es exactamente lo que usa el servicio, también en el
  mock; sin identidad, dirección, estado ni ISR).
- **E1** (`public-rooms.spec.ts`, contra el mock, que emula el GRANT por
  columnas de anon y R7): búsqueda sin sesión como anon (service_role solo
  firma), paginación sin repetidas ni perdidas, cambio de orden con precios
  repetidos, filtros sin JavaScript, parámetros manipulados, detalle con
  fotos firmadas, 404 indistinguible, la misma vista para la propietaria y
  el admin (sin borradores), publicar desde la gestión y `published_at`
  estable tras una edición, y el aviso del formulario. E1 usa el Chromium
  preinstalado (`PLAYWRIGHT_CHROMIUM_EXECUTABLE`): resultado orientativo.
- **No ejecutado:** la CI, Supabase real (ni la suite SQL ni la api-suite
  contra un proyecto), el E2 y un despliegue. Ningún resultado de esta
  sección valida PostgREST real (por ejemplo, el `or=(and(...))` anidado o la
  comparación de `uuid` en el cursor): lo emulan el mock y los tests.

## R1 — atribución en `/explorar` (2026-10-31, sesión 70; solo en local)

- `npm run test`: 1432/1432 en 56 archivos (1424 antes). Nuevo
  `explore-page.test.tsx` (8), con el guard y el servicio simulados:
  - con zonas en alguna tarjeta, una sola atribución, debajo de la lista,
    con los tres enlaces;
  - sin zonas, sin candidatos, sin compañeros o con la página fuera de
    rango, ninguna;
  - la página importa el componente compartido y no copia el texto;
  - el resto (tarjetas, puntuación, presupuesto, explicación, paginación y
    error genérico) sigue igual.

  Una mutación que quita la atribución hace fallar el primero.
- E1: 49/49, orientativo. En `compatibility-flow.spec.ts`:
  - el flujo existente comprueba que, sin zonas, no hay atribución;
  - un test nuevo siembra un candidato con Gràcia y Sants y ve la
    atribución, con sus tres enlaces, con y sin JavaScript.
- `lint`, `typecheck` y `format:check`, en verde. Sin cambios de SQL: no se
  repiten `test:db` ni `test:infra`.

## R1 — atribución del catálogo de barrios (2026-10-31, sesión 69; solo en local)

En la rama local `feature/phase4-3-rooms-crud`. **Nada se ha ejecutado en la
CI ni en Supabase real.**

- `npm run test`: 1424/1424 en 55 archivos (1412 antes). Nuevos:
  - `neighborhoods-attribution.test.tsx` (11): el texto exacto; el conjunto
    y el recurso con su nombre correcto, sin llamar «conjunto» al archivo;
    los tres enlaces (ficha de datos.gob.es, descarga original del recurso
    en Open Data BCN y CC BY 4.0 en español); los identificadores del
    conjunto y del recurso; que la adaptación descrita es la de la migración
    `20261016120000` (solo nombre y slug; ni distritos ni geometrías); que es
    HTML sin estado; que ningún otro archivo de la app repite la fuente o la
    licencia ni conserva la redacción antigua; y que aparece dentro del
    fieldset de los barrios del `PreferencesForm` (onboarding, con y sin
    ciudad, y `/preferencias`);
  - `preferences-page.test.tsx` (+1): la página `/preferencias` la muestra.
  - `rooms-crud-pages.test.tsx` comprueba el texto nuevo en las pantallas de
    habitaciones.
- E1: 48/48, orientativo, con el Chromium preinstalado. Nuevo en
  `no-javascript.spec.ts`: la atribución en `/bienvenida/preferencias` y en
  `/preferencias` sin JavaScript, dentro del grupo de los barrios y con sus
  tres enlaces. `student-flow.spec.ts` la ve en `/preferencias` con
  JavaScript, y `rooms-crud.spec.ts`, con el texto nuevo.
- `test:db` 812/812 y `test:infra` 377/377 (sin cambios de SQL); `lint`,
  `typecheck`, `format:check` y `build`, en verde.

## Fase 4.3 — CRUD de habitaciones propias (2026-10-30, sesión 68; solo en local)

Sobre `f074ecc`, en la rama local `feature/phase4-3-rooms-crud`. **Nada se ha
ejecutado en Supabase real ni en la CI.**

- `npm run test`: 1412/1412 en 54 archivos (1302 antes). Nuevos o ampliados:
  - `services-rooms-crud.test.ts` (36): los servicios reales sobre el mundo
    en memoria (`tests/unit/helpers/room-world.ts`), que emula el GRANT por
    columnas leído de la migración, la RLS de la 4.0, los CHECK, la FK
    ciudad-barrio, H5 y `order()`. Propietaria, otra persona, admin, cuenta
    desactivada, publicación, retiradas, payload ⊆ GRANT y sin service_role;
  - `rooms-crud-actions.test.ts` (26) y `rooms-crud-pages.test.tsx` (14):
    redirecciones, 404, claves inyectadas, errores sin texto de PostgreSQL y
    el formulario sin dirección exacta, con la atribución;
  - `rooms-crud-static.test.ts` (10): ningún archivo de la app nombra
    `room_addresses`; las columnas escritas (y las del mock de E1) están en el
    GRANT de la migración; un INSERT y dos UPDATE exactos; nunca `.upsert(`;
    solo `lib/services/rooms.ts` escribe en `rooms`;
  - `validation-rooms.test.ts` (+13), `room-photos-pages.test.tsx` (+2) y
    `shell.test.tsx` (el enlace «Habitaciones»).
- `test:db`: 812/812; `test:infra`: 377/377 (sin cambios de SQL).
- E1: 47/47, orientativo, con el Chromium preinstalado. `rooms-crud.spec.ts`
  (6): el flujo del anunciante (crear borrador, subir una foto, publicar
  incompleta y completa, editar, pausar, alquilar y borrar), el mismo flujo
  sin JavaScript, otra persona y un admin (404 y `roomId` ajeno inyectado),
  campos manipulados, cuenta desactivada y sin sesión. Comprueba en el
  registro del mock que el CRUD nunca usa service_role.
  - El mock emula ahora el INSERT y el UPDATE de `rooms` por
    `authenticated` y tiene un gancho de prueba para crear un admin
    (`/__test/make-admin`). No relaja ninguna comprobación anterior.
  - La primera ejecución completa dio 46/47: `student-flow.spec.ts` fijaba
    la lista del nav sin «Habitaciones». Actualizado; la repetición pasó
    entera.
- `lint`, `typecheck`, `format:check` y `build`, en verde.

## Fase 4.2 — auditoría final del borrado y del límite de subida (2026-10-30, sesión 66; solo en local)

Repetición completa sobre `17f7e8d`, con la documentación de esta sesión
ya escrita. Cifras de esta ejecución, no copiadas de la anterior. **Nada se
ha ejecutado en Supabase real, en la CI ni en Vercel o Netlify.**

- **Dependencias:** `package.json` y el lockfile no cambian desde `464ca06`.
  `npm ci` en un directorio temporal instala 426 paquetes, deja el lockfile
  idéntico y las mismas versiones que el repositorio (next 16.4.3, sharp
  0.35.5, zod 4.6.7). `npm audit --json`: 0 vulnerabilidades en 516
  dependencias. Solo hay un aviso de `npm` por `eslint` 9.39.5 obsoleto.
- `npm run test`: 1302/1302 en 50 archivos.
- `test:db`: 812/812, con `21_rooms_server_delete` 36,
  `concurrency_room_delete.sh` 7 y `concurrency_room_images.sh` 5.
- `test:infra`: 377/377 (28, 89, 121, 41, 79 y 19).
- E1: 41/41, orientativo, con el Chromium preinstalado. `upload-size` 5/5,
  con la misma medición:
  - 4 195 232 bytes con JavaScript (margen de 304 768, un 6,77 %, frente a
    4 500 000);
  - 4 195 116 sin JavaScript;
  - 500 de Next.js con 6 292 382 bytes;
  - el 413, del proxy local.
- `lint`, `typecheck`, `format:check` y `build` (Next.js 16.4.3), en verde.
- **Auditoría del bloqueo:**
  - `trg_room_images_integrity` toma FOR NO KEY UPDATE sobre la fila de
    `rooms` antes de cada INSERT o UPDATE de una foto, y la FK, FOR KEY
    SHARE;
  - `delete_own_room` toma FOR UPDATE antes de leer las rutas y lo mantiene
    hasta el COMMIT. Choca con los dos, así que no cabe ninguna foto nueva
    entre la lectura de las rutas y el borrado;
  - lo prueban CD1, CD2 y el control CD3, sin cambios.
- **R8:** las seis huellas que fija `phase4-upgrade.sh` coinciden, también la
  copia congelada (`38ef7a3b…`).
- **Sin restos:**
  - solo queda la base `postgres`;
  - los roles son los del shim, que ya existían;
  - `/tmp`, idéntico a antes de las suites, después de quitar dos archivos
    vacíos que había creado Chromium en esta ejecución.

## Fase 4.2 — endurecimiento del borrado y tamaño real de la subida (2026-10-30, sesión 65; solo en local)

Sobre el cierre local de la sesión 64 (`464ca06`), con commits locales
nuevos. **Nada de esto se ha ejecutado en Supabase real, con la API de
Storage real, en la CI ni en Vercel o Netlify.**

- **Base de datos** (`test:db` 812/812):
  - `tests/db/21_rooms_server_delete.sql` (36). Los rechazos se identifican
    por su motivo real, no por el idioma del servidor ni por un fixture
    inválido: `expect_denied` exige un 42501 sin prefijo de ROOMLY y
    `expect_fk_violation`, el nombre de la restricción.
    - DS0: estructura (REVOKE, sin `rooms_delete_own`, SECURITY INVOKER,
      `search_path` vacío, EXECUTE solo de service_role, que conserva DELETE);
    - DS1 y DS2: authenticated (propietaria y admin) y anon no pueden borrar
      ni truncar;
    - DS3: authenticated y anon no pueden llamar a la función;
    - DS4: otra usuaria no borra una habitación ajena (`room_not_found:`);
    - DS5: una cuenta desactivada o sin perfil no borra
      (`account_deleted:`);
    - DS6: parámetros nulos;
    - DS8: una ruta no canónica aborta todo, sin borrar nada (con el CHECK de
      la 4.2 quitado dentro de un bloque revertido);
    - DS9: una FK sin cascada (un reporte) impide el borrado;
    - DS10: la propietaria activa borra con el flujo autorizado, y las rutas
      devueltas son las de las filas, canónicas y en orden. La cascada se
      lleva `room_images`, `room_addresses` y `favorites`, y no toca
      `storage.objects`;
    - DS11: una habitación retirada y sin fotos devuelve `{}`.
  - `tests/db/concurrency_room_delete.sh` (7, dos sesiones de verdad sobre
    una base de datos nueva; la suite remota no puede ejecutarlo):
    - CD0: fuera de READ COMMITTED, la función se niega;
    - CD1: con una subida abierta, el borrado espera y devuelve también su
      ruta;
    - CD2: con el borrado abierto, la subida espera y se rechaza
      (`room_not_writable`);
    - CD3: el control, sin el FOR UPDATE (la función se cambia y se
      restaura, comprobada por md5), pierde la ruta de la foto nueva.
  - Adaptados: `15` (78 → 80), `16` y `19` (borran con la función), y `10`,
    `13`, `14` y `20` (41 políticas).
- **Infraestructura** (`test:infra` 377/377: 28, 89, 121, 41, 79 y 19): el
  preflight con 14 mutaciones nuevas, UP14 en
  `migration-upgrade-selftest`, y el caso de la cascada desde `auth.users`
  en el selftest de la conciliación.
- **Unitarios** (1302/1302 en 50 archivos): `services-rooms` 43,
  `rooms-actions` 11, `admin-client-usage` 15 y `validation-infra` 75. El
  mundo en memoria (`tests/unit/helpers/room-world.ts`) deniega el DELETE de
  `rooms` al cliente del usuario e imita `delete_own_room` en el cliente
  admin, con sus rechazos y sus fallos inyectables.
- **E1** 41/41 (orientativo, con el Chromium preinstalado). El mock solo
  acepta `rpc/delete_own_room` con service_role, y deniega el DELETE de
  `rooms` al usuario. `upload-size.spec.ts` (5) mide con un proxy HTTP local
  que cuenta los bytes del cuerpo:
  - con JavaScript: 4 195 232 bytes por una foto de 4 194 304 (928 de más),
    con un margen de 304 768 bytes (6,77 %) frente a 4 500 000;
  - sin JavaScript: 4 195 116 bytes;
  - un byte de más: rechazado sin consultas de habitaciones ni privilegiadas;
  - más de 5 MB: Next.js 16.4.3 responde 500 sin ejecutar la acción;
  - un 413 simulado por el proxy local, no por Next.js ni por una plataforma
    desplegada: error genérico y nada guardado.
  - La foto de prueba (`tests/support/exact-size-jpeg.mjs`) es un JPEG
    válido para sharp, con el tamaño exacto pedido.
- **Controles negativos:** 7 mutaciones de la migración y 12 del servicio,
  detectadas. La única que sobrevive (quitar solo el filtro de propietaria
  del bloqueo) la cubre el segundo filtro del DELETE (ver la tabla).
- **Huellas:** las tres migraciones de R8, `phase3-baseline-preflight.sql`,
  `phase4-upgrade-baseline.sql` y la copia congelada
  `phase4-final-preflight.sql` (`38ef7a3b…`), sin cambios. Ninguna migración
  anterior ha cambiado.
- **Frente a `464ca06`:** unitarios 1289 → 1302, `test:db` 767 → 812,
  `test:infra` 356 → 377 y E1 36 → 41.
- **Sin probar:** `rpc("delete_own_room")` por PostgREST y los privilegios
  por defecto de Supabase, la API de Storage real, el tamaño de la subida en
  un despliegue real y el E2 real con la Fase 4.

## Fase 4.2 — cierre local: dependencias, Server Actions, interfaz y borrado (2026-10-29, sesión 64; solo en local)

Sobre los 8 commits de la sesión 63 (`64b90c5`), con commits locales nuevos.
**Nada de esto se ha ejecutado en Supabase real, con la API de Storage real
ni en la CI.**

- **Dependencias:** `npm audit --json` pasa de 8 paquetes vulnerables (1
  crítico, 4 altos y 3 moderados) a 0. `npm ci` en un directorio temporal
  reproduce la instalación sin cambiar el lockfile. Detalle por alerta en
  `docs/SECURITY.md`, «Dependencias».
- **Unitarios** (1289/1289 en 50 archivos):
  - `room-images-actions` (32): las acciones con los servicios reales y sharp
    sobre un mundo en memoria (`tests/unit/helpers/room-world.ts`). Sin
    sesión, cuenta desactivada, sin perfil, habitación ajena, más de 4 MiB
    (sin leer los bytes), 4 MiB exactos, formatos no admitidos, MIME
    falsificado (un PNG que dice ser JPEG y un texto), habitación retirada o
    eliminada, 8 fotos, campo vacío, claves del navegador e id no válido:
    ninguno crea el cliente admin ni toca Storage. Subida válida (WebP en la
    ruta canónica, sin el nombre del archivo), la novena rechazada, fallo de
    Storage (mensaje genérico, aviso solo con la ruta) y del trigger.
    Quitar: autorización, ruta inyectada, éxito (fila y después objeto) y
    fallo;
  - `services-rooms` (34): `deleteOwnRoom` con autorización, éxito (también
    del huérfano), sin fotos, retirada, fallos de la base de datos
    (definitivo, ambiguo con la habitación viva, confirmado y sin comprobar),
    la RLS sin filas, fallo de Storage, limpieza parcial, listados fallidos y
    un nombre no canónico; `removeDeletedRoomObjects` no borra nada de una
    habitación que existe; `getRoomPhotos` y `getOwnRoomForDeletion` por rol;
  - `rooms-actions` (10), `room-photos-pages` (14: qué controles ve cada
    rol, 404, cuenta desactivada, sin URL públicas ni rutas en los
    formularios), `next-config` (3) y los ampliados `sharp-dependency`,
    `admin-client-usage` y `auth-destination`.
- **E1** 36/36 (orientativo, con el Chromium preinstalado), con
  `room-photos.spec.ts` (4) contra el mock ampliado: URL firmadas que caducan
  y se sirven sin apikey, escritura de Storage solo con service_role, y el
  trigger de `room_images`. La imagen subida pasa por sharp en el servidor y
  se carga de verdad en el navegador (`naturalWidth`).
- **`test:db`** 767 y **`test:infra`** 356 (28, 89, 107, 36, 79 y 17): los
  mismos que en `64b90c5`, porque esta sesión no cambia SQL, migraciones ni
  scripts. Bases de datos locales y temporales, sin restos: al terminar solo
  queda `postgres`. Los roles `anon`, `authenticated` y `service_role`
  (`nologin`) los crea el shim si faltan, y se conservan entre ejecuciones,
  como antes.
- **Huellas:** las tres migraciones de R8, `phase3-baseline-preflight.sql`,
  `phase4-upgrade-baseline.sql` y la copia congelada
  `phase4-final-preflight.sql` (`38ef7a3b…`) sin cambios.
- **Frente a la base `9391015`:** unitarios 1069 → 1289, `test:db` 651 → 767
  y `test:infra` 288 → 356.
- **Sin probar:** la API de Storage real (`list`, `remove`, versiones de
  objetos), el runtime de Next.js desplegado con la clave real, el límite del
  cuerpo de las peticiones del alojamiento, la CI de la rama (no se ha
  publicado) y el E2 real con la Fase 4.

## Fase 4.2 — fotos en Storage, limpieza y R7 (2026-10-29, reconstruida; solo en local)

La implementación original se perdió sin publicarse y se reconstruyó desde
su diseño (`PROGRESS.md`, sesión 63). Los recuentos de abajo son de esta
reconstrucción, ejecutados de nuevo; los de la versión perdida no valen.
**Nada de esto se ha ejecutado en Supabase real ni en la CI.**

- **Base de datos** (`test:db`, PostgreSQL 16 local con el shim):
  - `19_room_images_storage` (76): estructura (políticas, GRANT, CHECK,
    trigger, función, bucket y RLS de Storage), ningún cliente escribe en
    `room_images` (con un control: una política abierta no basta, el GRANT
    lo impide), ruta canónica y posición (también para service_role), un
    UPDATE solo cambia la posición, el límite de 8 (también dentro de un
    INSERT de varias filas, con un control sin el trigger), habitaciones
    retiradas o eliminadas y cuentas desactivadas (el servidor sí borra),
    lectura pública, propia y del admin (con un control sin su política), el
    borrado en cascada, `storage.objects` sin listado ni escritura de
    clientes, y ST0/ST1 del bucket privado (con un control que lo haría
    público con una política abierta). Los objetos del test van bajo
    `roomly-test-19/`;
  - `20_rooms_visibility_r7` (32): R7 con cuentas activas, desactivada y
    reactivada, la función frente a lo que revela un SELECT, un admin
    desactivado y dos controles (la política anterior a la 4.2 y sin
    EXECUTE);
  - `concurrency_room_images.sh` (5): dos sesiones de verdad que compiten por
    la octava foto; la segunda espera el bloqueo y se rechaza. El control
    quita el bloqueo de la función (y la restaura, comprobada por md5) y
    quedan 9. Tres ejecuciones seguidas, estables y de menos de 1,2 s;
  - adaptados: `15` (78), `10`, `13` y `14` (42 políticas). Dos helpers
    nuevos en `helpers.sql`: el prefijo del error de un trigger y el nombre
    del CHECK incumplido, sin depender del idioma del servidor.
- **Unitarios:** el servicio (59, con 9 mutaciones detectadas), el
  sanitizador (21, con imágenes generadas con GPS, XMP e ICC), N1 con sharp
  espiado (3), L3 (2), la validación (8), `sharp` como dependencia directa
  (3), el fake de Supabase (2), `admin-client-usage` con tres servicios y
  `validation-infra` (coherencia de constantes, migraciones, preflight, R8 y
  conciliación).
- **Infraestructura** (`test:infra`, 356 líneas `ok`): guarda 28, runner SQL
  89 (762 = 762), preflight 107 (99 mutaciones), actualización 36, R8 79 y
  conciliación 17.
- **E1** 32/32 con el Chromium preinstalado (orientativo). `lint`,
  `typecheck`, `format:check`, `build` y `git diff --check`, en verde.
- **Sin probar:** la API de Storage real (subida, URL firmadas, CDN), las
  tablas de Storage reales de Supabase (sus dueños, sus triggers), el pooler
  con `default_transaction_read_only`, el runtime de Next.js con la clave
  real, y la CI de la rama (no se ha publicado).

## R8 — herramienta de actualización de la Fase 4 (2026-10-17, solo en local)

`tests/supabase/phase4-upgrade.sh` aplica a `roomly-validation-3` las tres
migraciones de la Fase 4 sobre el esquema de la Fase 3. **En la fecha de esta
sección no se había ejecutado contra ningún proyecto.** Después corrió contra
`roomly-validation-3` en `dry_run` (run 20, 2026-10-18, sin efectos) y en
`apply` (run 21, 2026-10-21, «apply correcto»; ver «Fase 4 en Supabase real:
run 21», arriba). El procedimiento y sus límites están en
`docs/SUPABASE_VALIDATION.md` («Fase 4: herramienta de actualización»).
- **Qué se prueba** (`tests/supabase/phase4-upgrade-selftest.sh`, 76
  comprobaciones, en `test:infra`):
  - simula el proyecto con el rol de pooler `postgres.<ref>` y la marca,
    como los demás selftests, y clona para cada caso una base de datos local
    con el esquema de la Fase 3 (migraciones hasta `20261007120000` y seed);
  - A: combinaciones de entradas, rechazadas antes de la guarda. Un psql falso
    en el `PATH` deja constancia de cada llamada; su control comprueba que sí
    se le llama con entradas y archivos correctos;
  - B–D: `dry_run` sin efectos (con los dos `R8-MSG`), `apply` (con el
    preflight vigente después) y una segunda aplicación rechazada;
  - E–F: otra marca o ninguna, y seis estados de partida inesperados;
  - G: una migración, el preflight congelado o el vigente con otro SHA-256,
    rechazados antes de conectar (el psql falso no recibe ninguna llamada).
    Tampoco conecta, desde la segunda ronda de correcciones:
    - si un archivo desaparece o recibe un `commit;` justo después de su
      comprobación (un `sha256sum` envoltorio lo cambia);
    - si un archivo fijado, con el SHA-256 al día, contiene `commit;`, un
      bloque `begin;`/`rollback;` o `\connect`;
    - si un `cat` omite una parte sin dar error;
    - si una línea `commit;` va dentro de un cuerpo `$$`;
    - desde la tercera ronda, si un archivo fijado lleva un meta-comando a
      mitad de línea (`\connect`, `\set ON_ERROR_STOP 0`, `\!`) o `$$`
      pegado a un nombre. Control: las barras invertidas de un comentario,
      una cadena, un identificador y un cuerpo `$$` se aceptan;
  - N: el flujo se construye antes de conectar. Un psql envoltorio retira el
    preflight vigente y la tercera migración después de la pasada de ensayo, y
    la segunda pasada sigue completa («apply correcto»). Otro corta la entrada
    justo antes del `COMMIT` («NO CONFIRMADO… incierto», nunca «NO VÁLIDO») o
    del `ROLLBACK` («ensayo FALLIDO»);
  - H–J: un error en la segunda migración, un preflight vigente que falla y un
    WARNING; en los tres, la huella del esquema no cambia. El WARNING se
    detecta también con `client_min_messages = error` en la base de datos, y
    una migración que sube `client_min_messages` se rechaza (`FALLO R8-MSG`);
  - L: sin el `ok - P6:` del preflight vigente, la pasada falla aunque psql
    termine bien;
  - M: fallos solo en la pasada con `COMMIT`. Una secuencia (no se revierte)
    distingue las dos pasadas para provocar un error en la segunda, y un
    trigger diferido termina su propio backend al ejecutarse el `COMMIT`. Los
    dos dan «apply NO CONFIRMADO… incierto» y piden el preflight, nunca «nada
    aplicado»;
  - V: un WARNING o un aviso que falta solo en la segunda pasada da «apply NO
    VÁLIDO», con el `COMMIT` ejecutado (73 barrios) y salida con error;
  - O: una línea `ERROR:` con psql terminado en 0. El psql envoltorio
    antepone `\set ON_ERROR_STOP 0` en una pasada e inserta `select 1 / 0;`
    justo antes de su `ROLLBACK` o `COMMIT`: psql sigue, imprime la línea
    final y termina con 0. En la pasada con `COMMIT` da «NO CONFIRMADO…
    incierto» (y en local la huella no cambia: ese `COMMIT` fue un
    `ROLLBACK`), y en la de ensayo, «ensayo FALLIDO». Control: «ERROR:» dentro
    de un aviso y de un resultado no hace fallar la pasada;
  - S: SIGINT al grupo de procesos durante la pasada con `COMMIT` da
    «INTERRUMPIDO… incierto», y SIGTERM durante el ensayo, «nada confirmado».
    El selftest lanza la herramienta con `setsid` y `env --default-signal=INT`:
    un proceso en segundo plano de un script arranca con SIGINT ignorado, y
    bash no deja capturarlo;
  - R: cada resultado tiene una sola línea `RESULTADO:`, la de su clase;
  - K: ninguna salida contiene la contraseña ni la cadena de conexión.
- **Cómo se compara:** una huella md5 de políticas, restricciones, triggers,
  GRANT de tabla y de columnas de `rooms`, ciudades, barrios y dueños de las
  tablas, antes y después.
- **Mutaciones:** 14/14 de la versión inicial, 5/5 de la primera ronda de
  correcciones, 12/12 de la segunda y 6/6 de la tercera (ver la tabla).
- **Límites:** PostgreSQL 16 y un rol superusuario. No reproduce los avisos
  de privilegios de un rol no superusuario como el de Supabase, ni el Session
  pooler. La conexión perdida durante el `COMMIT` se simula terminando el
  propio backend, no con un corte de red o del pooler. Las señales se
  envían en local al grupo de procesos; qué envía GitHub Actions al cancelar
  un job no se ha comprobado, y un SIGKILL no se puede capturar.

## Fase 4.1 — R1: barrios oficiales de Barcelona (2026-10-16, en local)

Migración de datos `20261016120000_barcelona_neighborhoods.sql`, con los 73
barrios del archivo oficial (© Ajuntament de Barcelona, Open Data BCN, CC BY
4.0; detalle en `docs/DATABASE.md`).
- **Verificación del archivo** (en el scratchpad, sin versionar el JSON):
  - JSON válido, 73 objetos con 6 campos;
  - 73 `codi_barri` (`01`–`73`) en los 10 districtes;
  - geometrías cerradas, que suman 101,70 km², dentro del término municipal;
  - las 73 filas de la migración coinciden exactamente con el archivo
    (código, nombre y slug derivado).
- **Qué se prueba:**
  - `tests/db/18_neighborhoods_catalog.sql` (22 aserciones):
    - NB0–NB1: la lista del test, Barcelona y el seed después de las
      migraciones;
    - NB2–NB4: los 73 exactos, sin coordenadas, sin duplicados por nombre y
      con la huella de P1;
    - NB5: lectura abierta, sin escrituras de usuarios ni de `anon`, con un
      control del admin;
    - NB6: un barrio oficial con las reglas de la 4.1 (publicar, barrio ↔
      ciudad) y con las preferencias.
  - P1 del preflight: los 73 por número y huella, con 4 mutaciones nuevas en
    `preflight-selftest`.
  - `migration-upgrade-selftest`: instalación existente, carga rechazada,
    carga repetida e instalación limpia, con y sin seed.
  - `validation-infra`: la lista de la migración, Barcelona igual que en el
    seed, la carga sin borrados, la lista de `tests/db/18` y la huella.
- **Por qué no se exige «solo 73» en `tests/db/18`:** en local, `run.sh`
  ejecuta los archivos sobre la misma base de datos, y otras pruebas dejan
  barrios sintéticos en Barcelona. Lo exigen P1, contra el proyecto de
  validación, y el selftest, sobre bases de datos sin esos barrios.
- **Mutaciones locales:** 10/10 detectadas (ver la tabla).

## Fase 4.1 — R7: transiciones de `status` (2026-10-15, en local)

Decisión expresa del propietario (opción A, 2026-10-15): la propietaria
actualiza `status`, dentro de los límites de la base de datos. Sin cambios en
la migración: el test fija la matriz efectiva que ya resultaba de la 4.0, H5
y la 4.1 (`docs/DATABASE.md`, «Estado de la habitación»).
- **Qué se prueba** (`tests/db/17_rooms_status_transitions.sql`, 160
  aserciones):
  - **ST0, permisos y fixtures:**
    - `status`: `authenticated`, solo en el UPDATE; `anon` no escribe;
      `service_role`, tabla completa;
    - el trigger de moderación, activo, y `chk_rooms_publishable`;
    - `room_status` con exactamente los 5 estados de la matriz: un estado
      nuevo obliga a revisarla;
    - las habitaciones C y DR completas e I incompleta, en `draft`, con un
      barrio sintético propio del test (no es un barrio real; R1);
    - la propietaria desactivada ve su habitación, y el admin la de O.
  - **ST1, matriz:** 6 casos × 20 transiciones entre `draft`, `active`,
    `paused`, `rented` y `removed`:
    - propietaria activa, con su habitación completa y con la incompleta;
    - admin activo;
    - propietaria desactivada;
    - `service_role`, con la completa y con la incompleta.
    Cada celda parte de un estado que fija el dueño de las tablas y se
    intenta en una subtransacción que se deshace. Las 4 celdas `active → …`
    de la incompleta no pueden ni prepararse (`chk_rooms_publishable`), en
    los dos casos.
  - **ST2, flujo persistido de la propietaria:** publica, pausa, reactiva,
    edita otro campo y marca como alquilada. Activa, no puede dejarla sin
    `total_rooms`, `total_roommates` ni barrio, ni marcarla `removed` con un
    UPDATE directo, y los rechazos no cambian la fila.
  - **ST3, moderación persistida:** el admin la retira; la propietaria no la
    reactiva ni la pasa a `draft`; el admin la devuelve a `paused` y la
    propietaria la reactiva.
  - **ST4, GRANT:** el cliente no fija `status` al crear (ni `draft` ni
    `active`); la misma fila sin `status` entra y nace `draft`. `anon` ve la
    habitación activa, pero no cambia su estado ni crea habitaciones.
  - **ST5, controles:**
    - sin el trigger (dentro de `begin;`/`rollback;`), la propietaria
      pondría `removed`; después vuelve a estar activo;
    - reactivada, D publicaría su habitación;
    - completada, I se publica, y pausada puede volver a quedar incompleta.
- **Por qué las negativas fallan por la regla, sin depender del idioma de
  los mensajes:**
  - H5: `42501` con el mensaje propio `room_moderation:`;
  - publicación: `23514` con `constraint_name = chk_rooms_publishable`
    (`get stacked diagnostics`);
  - GRANT: `42501` sin ese prefijo, y la misma fila sin `status` entra;
  - cuenta desactivada: 0 filas sobre una fila que ve, y 1 fila al
    reactivarla;
  - cada rechazo se acepta en otra celda, con otro actor o en los controles.
- **Mutaciones locales:** 14/14 detectadas solo con `17` (ver la tabla).
- **Comportamiento actual que el test no fija** (no forma parte de la
  decisión; Fase 7): con la habitación en `removed`, la propietaria puede
  editar las demás columnas y borrarla. Comprobado en una base de datos de
  prueba del scratchpad, sin cambios en el repositorio.

## Fase 4.1 — integridad, catálogo, ocupación y publicación de habitaciones (2026-10-15, en local)

- **Qué se prueba** (`tests/db/16_rooms_publication.sql`, 88 aserciones):
  - **RS1–RS5, estructura:**
    - las 8 CHECK de `rooms`, validadas;
    - la FK compuesta y su clave única, comparadas por catálogo, sin depender
      del texto de `pg_get_constraintdef`;
    - el catálogo exacto de la base de datos;
    - las columnas exactas de INSERT y UPDATE de `authenticated`;
    - `anon` solo con SELECT y `service_role` con la tabla completa.
  - **RC1–RC9, catálogo (R6):**
    - acepta las 12 claves a la vez, el array vacío y un subconjunto;
    - rechaza (`23514`) una clave desconocida, otras mayúsculas, una
      repetida, `NULL` y los nombres de las columnas booleanas;
    - también como `service_role`.
  - **RT1–RT6, ocupación (R9):** un borrador sin ocupación se guarda; 0
    compañeros y 1 dormitorio son válidos; negativos y `total_rooms = 0`, no,
    tampoco como servidor.
  - **RN1–RN9, barrio ↔ ciudad (R1):** rechaza (`23503`) el barrio de otra
    ciudad al crear, al cambiar el barrio y al cambiar solo la ciudad, también
    como servidor. Acepta un cambio coherente de los dos y un borrador sin
    barrio. Un admin renombra un barrio en uso, pero no lo mueve de ciudad ni
    lo borra.
  - **RP1–RP13, publicación (R7):**
    - un borrador incompleto se guarda y nace `draft`;
    - no se publica sin barrio, sin `total_roommates` o sin `total_rooms`, y
      una habitación activa no los pierde;
    - pausada puede quedar incompleta, pero no se reactiva sin completarla;
    - el cliente no fija `status` al crear;
    - ni un admin ni el servidor publican una habitación incompleta;
    - una cuenta desactivada no publica su borrador completo.
  - **RG1–RG7, columnas reservadas:**
    - `deleted_at`, `approx_*`, las fechas, `owner_id` e `id`, rechazados
      (`42501`), y también el upsert que reescribe `owner_id`;
    - los datos del anuncio y el estado, sí;
    - un admin modera, pero no hace el borrado lógico;
    - `anon` no edita.
  - **RK1–RK7, control negativo:** dentro de `begin;`/`rollback;` se retiran
    las restricciones y se concede `deleted_at`. Las escrituras rechazadas
    entran, y después todo vuelve a estar como antes.
- **Por qué las negativas fallan por la regla:**
  - cada rechazo exige su SQLSTATE, y el log muestra la restricción concreta
    (`chk_rooms_*`, `fk_rooms_neighborhood_city` o el GRANT);
  - cada negativa va precedida de una escritura válida sobre la misma fila,
    y las de CHECK y FK se repiten como `service_role`.
- **Ajustes:**
  - `03` y `15` crean borradores completos y los publican con un UPDATE;
  - la aserción H5 de `03` que combinaba `status` con `deleted_at` usa ahora
    columnas permitidas, para que su `42501` siga siendo del trigger;
  - el borrado lógico de RD2 (`15`) espera el `42501` del GRANT.
- **Infraestructura:** P1 (restricciones y catálogo) y P4 (GRANT de `rooms`)
  del preflight, con 15 mutaciones nuevas; `migration-upgrade-selftest`
  (UP8–UP9 y el rechazo con datos inválidos); `validation-infra`; y la
  api-suite (RO1 y RO6), sin ejecutar entonces. (Después, en real en el run
  21: RO1–RO9 en verde.)
- **Mutaciones locales:** 16/16 de la 4.1 y 11/11 de la 4.0 detectadas (ver
  la tabla).

## Fase 4.0 — escrituras de habitaciones con la cuenta desactivada (2026-10-13, en local)

- **Qué se prueba** (`tests/db/15_rooms_integrity.sql`, 73 aserciones):
  - RI0, estructura:
    - `authenticated` conserva INSERT, UPDATE y DELETE en las tres tablas;
    - las 14 políticas de habitaciones por nombre y comando;
    - cada política de escritura es de `authenticated` y exige propiedad y
      `deleted_at IS NULL` en todas sus expresiones;
    - `room_id` cualificado;
    - ninguna política de lectura consulta `profiles`.
  - RI1: un propietario activo crea, edita y borra habitaciones, direcciones
    e imágenes.
  - RI2–RI4: otro usuario no escribe en las filas ajenas, y ni él ni `anon`
    leen la dirección exacta conociendo el `room_id`.
  - RD0–RD5: una cuenta que se desactiva a mitad del test, con el mismo JWT,
    no escribe en ninguna de las tres tablas, pero sigue leyendo sus filas.
  - RE1: una cuenta desactivada desde el principio no crea habitaciones.
  - RX1–RX3: el admin y `service_role` conservan lo que podían hacer.
  - RL1–RL2: la lectura no cambia. Una habitación activa de una cuenta
    desactivada sigue siendo pública: ocultarla es R7, pendiente.
- **Por qué las negativas fallan por permisos:**
  - `authenticated` conserva el GRANT (RI0), así que su 42501 al insertar es
    de la RLS: el mensaje es «new row violates row-level security policy».
    El GRANT de `anon` no se comprueba: su 42501 (RI3) puede venir del GRANT
    o de la RLS, y en los dos casos no escribe;
  - cada INSERT rechazado se repite con los mismos datos y entra: lo repite
    la dueña si su cuenta está activa (RI2-control y RI3-control) y, si no,
    `service_role` (RX2). Un 42501 que no viniera de la RLS (por ejemplo, de
    un trigger) haría fallar la repetición;
  - antes de cada UPDATE o DELETE con 0 filas se comprueba que la fila es
    visible para quien lo intenta. Para la dirección ajena se abre la
    lectura con una política temporal en `begin;`/`rollback;`, como en
    `tests/db/11`.
- **Control negativo dentro del test (RI9):** se añaden, también temporales,
  políticas con la condición de antes de la 4.0 (solo propiedad), y la
  cuenta desactivada vuelve a escribir en las tres tablas. Al terminar se
  comprueba que no queda ninguna política `zz_test` y que las tablas siguen
  con sus 14 políticas.
- **Mutaciones locales:** 11/11 detectadas, sobre copias de la migración en
  el scratchpad (ver la tabla). Cuatro neutralizan la comprobación con
  `or true` sin quitar su texto, así que las detecta el comportamiento (RD2,
  RD3 y RD4) y no la guarda estática. Las dos últimas, añadidas tras la
  auditoría del PR #25, rechazan con 42501 desde un trigger la fila de
  `anon` (RI3) o la de D (RD2): solo las detectan las repeticiones
  (RI3-control y RX2), y con el test anterior pasaban.
- **Infraestructura:**
  - el preflight P3 espera 44 políticas y comprueba la cuenta activa en las
    escrituras de habitaciones, con 6 mutaciones nuevas en su selftest;
  - `sql-suite-selftest` y `migration-upgrade-selftest` (UP5–UP7) usan los
    nuevos recuentos;
  - `validation-infra` deriva las 44 de las migraciones.
- **Límites:**
  - PostgreSQL 16 local con el shim, no Supabase real (ver arriba);
  - no cubre Storage, que no existe todavía;
  - el mock de E1 no tiene habitaciones: no hace falta, porque la
    aplicación todavía no las usa.

## Cobertura del motor de matching (2026-10-13, en local)

- **Comando:** `npm run test:coverage:matching` (`vitest.coverage.config.ts`).
  - Ejecuta los mismos tests que `npm run test`: los 37 archivos de
    `tests/unit/`, 1030 tests.
  - Mide con V8 (`@vitest/coverage-v8` 5.0.2, la misma versión que
    `vitest`) solo `lib/matching/`, con todos sus archivos, también los que
    ningún test carga.
  - Saca una tabla en la consola y `coverage/matching/coverage-summary.json`,
    que no se versiona.
- **Sin umbrales:** solo mide. La CI no lo ejecuta ni falla por un
  porcentaje. El propietario aceptó el 2026-10-13 la cobertura medida (abajo),
  junto con las mutaciones del motor 7/7, como suficiente para el criterio
  «cobertura de tests casi total» de la Fase 3, sin exigir el 100 % de ramas.
  Solo resuelve ese criterio: la Fase 3 sigue NO CERRADA (`PROGRESS.md`,
  sesión 39, y `docs/ROADMAP.md`).
- **Resultado** (2026-10-13, sobre `c90f9f1` más este comando; igual desde
  un `npm ci` limpio):

  | Archivo | Líneas | Funciones | Ramas | Sentencias |
  |---|---|---|---|---|
  | **`lib/matching/` (total)** | **100 % (212/212)** | **100 % (58/58)** | **98,38 % (244/248)** | **99,61 % (258/259)** |
  | `explanations.ts` | 100 % (10/10) | 100 % (3/3) | 100 % (12/12) | 100 % (12/12) |
  | `filters.ts` | 100 % (20/20) | 100 % (10/10) | 100 % (44/44) | 100 % (30/30) |
  | `questionnaire-status.ts` | 100 % (14/14) | 100 % (4/4) | 100 % (15/15) | 100 % (18/18) |
  | `questionnaire.ts` | 100 % (17/17) | 100 % (4/4) | 100 % (8/8) | 100 % (17/17) |
  | `score.ts` | 100 % (148/148) | 100 % (37/37) | 97,63 % (165/169) | 99,44 % (178/179) |
  | `types.ts` | 0/0 | 0/0 | 0/0 | 0/0 |
  | `weights.ts` | 100 % (3/3) | 0/0 | 0/0 | 100 % (3/3) |

- **Lo que queda sin cubrir** (`score.ts`): cuatro ramas defensivas que los
  cuestionarios registrados no alcanzan (lo comprueba
  `questionnaire-versions`).
  - `:141-142`: una pregunta de conducta sin su pareja y su `continue`, la
    única sentencia sin cubrir.
  - `:252`: una tolerancia sin `toleranceOf`.
  - `:348`: peso total 0.

  No se han añadido tests para cubrirlas.
- **Límites de la medición:**
  - Solo cuenta los tests unitarios. No instrumenta E1 (la app compilada
    contra el mock), `test:db` ni la api-suite real.
  - V8 mide lo que se ejecuta, no lo que se comprueba: una línea cubierta
    puede no tener ninguna aserción. La otra evidencia son las mutaciones
    del motor (7/7, arriba).
  - Los tests de servicios y de rutas también ejecutan el motor y suman a
    la cobertura. La medición no separa qué parte viene de los tests propios
    del motor.
  - `types.ts` solo tiene tipos (0/0): la tabla de la consola lo muestra
    como 0 y el JSON como 100 %.
  - Medido en la nube de Claude Code (Node 22.22.2), no en la CI.

## D1 — la clave service_role fuera de los bundles públicos (2026-10-12, en local)

- **Por qué**: `lib/env.ts` lo importa también el cliente del navegador
  (`lib/supabase/client.ts`) y tenía, a nivel de módulo, el esquema Zod de
  `SUPABASE_SERVICE_ROLE_KEY`. El build de E1 lo metía en un chunk de
  `.next/static`: el **nombre** de la variable, no su valor.
- **Separación**: la validación y `getServiceRoleKey()` pasan a
  `lib/env.server.ts` (`import "server-only"`). Solo lo importa
  `lib/supabase/admin.ts`, y `lib/env.ts` queda solo con la configuración
  pública. El comportamiento del cliente admin y los mensajes de error no
  cambian.
- **Tests estáticos**:
  - `admin-client-usage`: la clave solo la leen `lib/env.server.ts` y
    `lib/supabase/admin.ts`; `lib/env.ts` no la menciona; solo el cliente
    admin importa `lib/env.server`, de cualquier forma; ningún componente de
    cliente lo importa; `lib/env.server.ts` empieza por `server-only`.
  - `env`: `lib/env.ts` solo exporta `getPublicEnv` y `formatEnvIssues`.
  - `validation-infra`: la regla que prohíbe la clave en los specs de E1
    sigue igual para todos menos D1. D1, la única excepción, tiene la suya,
    más estricta:
    - solo puede mencionar service_role en la importación de la clave
      ficticia, su uso como aguja y el nombre de la variable;
    - importaciones fijas: `fs` de solo lectura, `path`, Playwright y, de
      `mock-config.mjs`, solo esa clave;
    - sin `process`, red, fixtures de navegador, escritura en disco ni
      consola.
- **D1** (`tests/e2e/local/no-service-key-in-client.spec.ts`, 2 tests): corre
  dentro de E1, sobre el build que hace el `webServer` con las variables
  ficticias. Comprueba la estructura del build:
  - `.next/BUILD_ID` válido y citado por `build-manifest.json`
    (`static/<BUILD_ID>/_buildManifest.js`);
  - `.next/static` con archivos y chunks de JavaScript, y todo lo que lista
    el manifiesto entre lo inspeccionado;
  - HTML prerenderizado;
  - nada comprimido ni enlaces simbólicos.

  Después lee byte a byte, sin decodificar, todo `.next/static` y el HTML y
  los RSC prerenderizados de `.next/server/{app,pages}`. Busca el valor
  ficticio de la clave y el nombre de la variable, en UTF-8 y en UTF-16 (LE y
  BE), y solo informa del tipo de coincidencia y de la ruta relativa.
- **Qué no es**: un control estático de exposición accidental sobre el build
  de E1. No mira el HTML que se genera en cada petición, ni otros entornos,
  ni la clave real, ni Supabase. La validación con la clave real en un
  entorno desplegado (staging) sigue pendiente.
- **Resultados en local** (cloud de Claude Code, Chromium 1194; orientativo):
  - `format:check`, `lint` y `typecheck` limpios; `npm run test` 1030/1030;
  - E1 32/32, con los 2 de D1;
  - en el build de E1, ni el valor ni el nombre aparecen en los 24 archivos
    de `.next/static` ni en los 22 HTML y RSC prerenderizados. El nombre sí
    está en el código de servidor (`.next/server/chunks`), como debe.
- **Controles negativos** (temporales y restaurados):
  - D1 sobre una copia del build: falla con el valor o el nombre en un chunk,
    en el HTML, en un RSC anidado, en UTF-16 en un binario de media o en un
    manifiesto, y con un archivo nuevo. También falla con `.next/static`
    vacío, sin `BUILD_ID` o con el de otro build, sin un chunk del
    manifiesto, con un archivo comprimido o con un enlace simbólico. En
    ninguno de esos casos la salida ni `test-results` contienen el valor.
  - D1 sobre el build real: con el esquema de la clave de vuelta en
    `lib/env.ts`, falla y señala el chunk.
  - Build: importar `lib/env.server` desde `lib/supabase/client.ts` lo hace
    fallar (`server-only`).
  - `validation-infra` falla en 17 casos: el spec de D1 con `process.env`,
    `fetch`, las fixtures `page` o `request`, la URL del mock importada,
    `import()`, `require`, `node:net`, la clave en `Authorization: Bearer`,
    `auth.admin`, `@supabase/supabase-js`, la clave escrita en el spec, una
    mención más, `writeFileSync` o `console`; otro spec de E1 con la clave; y
    D1 con otro nombre de archivo.
  - `admin-client-usage` y `env` fallan en 8 casos: el esquema de vuelta en
    `lib/env.ts`, `lib/env.ts` reexportando la configuración privada, el
    cliente del navegador importándola (con `from`, solo por efecto o con
    `import()`), `lib/env.server.ts` sin `server-only`, el cliente admin
    leyendo `process.env` y otro módulo leyendo la clave.

## Fase 3 — versión 2 del cuestionario (S1–S4, 2026-10-10, en local)

- **Versiones** (`tests/unit/questionnaire-versions.test.ts`, nuevo):
  - registro de la 1 a la vigente (2), sin huecos, y cada versión con sus
    preguntas de dirección;
  - un id que está en dos versiones es la misma pregunta: enunciado, ayuda,
    escala, etiquetas, tipo, categoría y pareja;
  - la v2 sustituye exactamente ocho ids, en su posición, por su `_v2`. Los
    nuevos no chocan con ningún id histórico y los sustituidos no vuelven;
  - las cuatro parejas de la v2 son recíprocas y ninguna pregunta apunta a un
    id sustituido;
  - la v1 conserva el enunciado, las etiquetas y la pareja de sus ocho
    preguntas sustituidas, y la v2 tiene los textos de S1–S4.
- **Motor** (`matching-score.test.ts`):
  - los casos de la especificación corren con la v1 y con la v2. En la v2,
    los ids sustituidos se escriben con su `_v2`;
  - cada versión tiene su lista exacta (29 preguntas, pares y unidades);
  - la versión vigente es la 2 y la v1 sigue registrada;
  - v1 frente a v2 da `version_mismatch`, y unas respuestas de la v1 con la
    versión 2 dan `incomplete_answers`;
  - en la v2, las claves de la v1 que guarde una fila no intervienen.
- **Dirección de Ruido** (`matching-score-direction.test.ts`, nuevo):
  - `directionQuestionIds` da `noise_tolerance` en la v1 y
    `noise_tolerance_v2` en la v2;
  - diez cuestionarios rotos dan `null` (sin tolerancia, dos tolerancias,
    pareja no recíproca, sin horas de silencio…);
  - con versiones rotas en el registro simulado, `calculateCompatibility`
    devuelve `invalid_questionnaire` y nunca un resultado `ok`.
  - **Mutación:** volver al id fijo `noise_tolerance` hace fallar 3 tests.
- **Paso de la v1 a la v2** (`services-compatibility-versions.test.ts`, ya sin
  `vi.mock`):
  - un test v1 completado o en borrador es `outdated` y trae solo las 21
    respuestas comunes;
  - con los ocho ids nuevos se completa en la misma escritura (versión 2);
    sin ellos, o con siete, queda como borrador;
  - las respuestas a los ocho ids de la v1 se rechazan;
  - de una fila de una versión posterior no se usan las respuestas ni se
    escribe nada.
- **Rutas y Server Action** (`questionnaire-routes.test.ts`):
  - un test v1 completado no redirige en `/test`, que lo trae como
    `outdated`, y en `/explorar` lleva a `/test`;
  - un formulario antiguo con los ids de la v1 se rechaza sin escribir;
  - solo respuestas comunes → borrador con «Te faltan 8 preguntas».
- **Estado, filtros y candidatos:**
  - con la versión vigente real, el test v1 es `outdated` y no es elegible;
  - el esquema rechaza los ocho ids de la v1;
  - una fila marcada como v2 con respuestas de la v1 no se puntúa.
- **E1** (`compatibility-flow.spec.ts`):
  - las siembras del mock exigen una versión válida y, si falta o no lo es,
    responden 400 sin sembrar nada (`mock-seed-version.spec.ts`):
    - valor: el rango de la columna (`integer`, `CHECK >= 1`), de 1 a
      2147483647;
    - formato: decimal canónico, una convención del mock (PostgreSQL
      convertiría `02`, ` 2 ` o `+2` en 2; el mock los rechaza);
  - un endpoint de test nuevo, `/__test/seed-own-response`, deja el test
    propio en la v1;
  - el escenario del test v1 completado recorre el aviso, las respuestas
    reutilizadas, el borrador y el completado en la v2.
- Sin cambios en `tests/db`, `tests/supabase` ni la api-suite: usan versiones
  literales en la base de datos y no dependen del cuestionario.

## Fase 3 — compatibilidad (2026-10-07, implementación local)

- **Motor** (`tests/unit/matching-score.test.ts`):
  - la lista exacta de las 29 preguntas (id, tipo, escala, categoría y
    pareja) es la de la especificación cerrada;
  - casos de la especificación: tabla de conducta/tolerancia, presupuesto
    0/75/150/151, barrios, renormalización, umbrales, dirección;
  - propiedades con un generador determinista: simetría en 500 pares,
    determinismo con claves reordenadas, 100 consigo mismo si la persona es
    coherente;
  - 7 mutaciones detectadas.
- **Servicios** con clientes simulados:
  - el cliente del usuario solo lee y el admin solo escribe (test) o solo
    hace la lectura cruzada (candidatos);
  - el cambio de versión se prueba con una v2 simulada (`vi.mock`).
- **Base de datos**: `tests/db/14` y la actualización incremental
  (`migration-upgrade-selftest.sh`).
- **E1**: el mock emula `compatibility_responses` (lectura propia; escritura
  solo con la clave service_role ficticia, con S1–S6 y cuentas eliminadas) y
  la consulta embebida de candidatos.
  - El registro de peticiones del mock es común a todos los specs: los specs
    que lo inspeccionan solo miran lo de su propio test.
- **E2**: solo se adaptó el código (onboarding → `/test`); no se ha
  ejecutado.

## Fase 2.8 — infraestructura de validación (2026-09-30)

- **Runner SQL remoto**: una sesión y una transacción por archivo; el
  `begin;`/`rollback;` de `tests/db/11` (y de `12` desde la 2.9) se reescribe en el flujo a
  SAVEPOINT (el archivo no cambia); control de transacción inesperado →
  aborta antes de conectar; WARNING → fallo. Ver
  `docs/SUPABASE_VALIDATION.md`.
- **Preflight P0–P6**: 38 políticas exactas (37 desde H4, Fase 2.9) por (tabla, política, comando),
  12 triggers, 10 funciones propias con su seguridad, GRANT de
  `housing_preferences`; marca `roomly-validation-3`.
- **E1**: `playwright.config.ts` + `tests/e2e/local/` + mock en
  `tests/e2e/support/`. **E2**: `playwright.real.config.ts` +
  `tests/e2e/real/` + job `e2e-real`; sin trace, vídeo, capturas ni report.
- **Playwright**: la versión instalada (1.63) no se toca. CI y desarrollo
  local usan su navegador (`npx playwright install chromium`, 1243). Solo
  en un entorno que no pueda descargarlo (el cloud de Claude Code) se usa
  `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium-1194/chrome-linux/chrome`;
  ese resultado es orientativo y el de referencia es el de CI.
- La build de E1 deja en `.next` una app apuntando al mock: tras
  `npm run test:e2e`, volver a hacer `npm run build` antes de `npm run start`
  contra otro Supabase.
- Hallazgo menor al escribir E1: `@supabase/ssr` no borra la cookie
  `…-code-verifier` tras el canje en `/callback`. No es un riesgo propio (el
  código ya no se puede canjear dos veces y sin el verifier no hay sesión;
  E1 lo prueba), y no se ha cambiado nada.

## Migración `middleware.ts` → `proxy.ts` (2026-09-29)

- `npm run build` con Next.js 16.3.6: `ƒ Proxy (Middleware)`, sin aviso
  de deprecación. `.next/server/functions-config-manifest.json` registra el
  proxy con `runtime: "nodejs"` y el mismo `matcher`; antes se compilaba
  para Edge (`server/edge/…`).
- Validación local (`next start` + Supabase **simulado** en
  `localhost:54321`, nunca `roomly-validation`):
  - `/admin` y `/admin/...` sin sesión → 307 a `/login?next=…`.
  - Sesión con rol no admin → 307 a `/`; con rol admin → 200 y panel.
  - Token caducado → el proxy pide `refresh_token` y responde con
    `Set-Cookie` (también en rutas públicas): el refresco de sesión sigue
    funcionando en Node.js.
  - Callback sin `code` o con `code` inválido → `/login?error=auth_callback_failed`.
  - `tests/supabase/auth-redirects.sh` → 6/6.
- No verificado tras el cambio contra Supabase real (el propietario decidió
  no repetir pruebas que escriben en `roomly-validation`). La lógica es la
  misma que se validó allí como `middleware.ts`.

## Resultados reales — Fase 1, sesión de Foundation (2026-09-25)

Nada de esto es teórico: son comandos ejecutados de verdad en el sandbox.

- **`npm run lint`** → pasa.
- **`npm run typecheck`** → falló primero, con un error real y concreto:
  `types/database.ts` no incluía el campo `Relationships` que exige
  `GenericTable`/`GenericView` de `@supabase/postgrest-js` — sin él, la
  inferencia de tipos de Supabase colapsa a `never` en cualquier
  `.from(tabla).select()`, y el error solo se ve donde de verdad se usa
  (apareció en `app/admin/layout.tsx`, al leer `profile.role`). Corregido
  añadiendo `Relationships: []` a las 18 tablas y a la vista. Confirmado
  leyendo el código fuente instalado en
  `node_modules/@supabase/postgrest-js/src/types/common/common.ts`, no
  adivinado. Reejecutado → pasa.
- **`npm run test`** → pasa, 7/7 (`env.test.ts`, `cn.test.ts`).
- **`npm run build`** → pasa, genera las 6 rutas esperadas. Aviso real
  encontrado (no cosmético del todo): Next.js 16.0.0 deprecó la
  convención `middleware.ts` en favor de `proxy.ts` (**migrado el
  2026-09-29**, ver arriba) — confirmado leyendo
  `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md`,
  incluido en el propio paquete instalado. `middleware.ts` sigue
  funcionando (deprecado, no eliminado), pero la migración a `proxy.ts`
  queda pendiente — ver `docs/ROADMAP.md`, Fase 1.
- **`npx playwright install`** → **no ejecutado todavía en ninguna
  sesión con acceso de red real.** En el sandbox de desarrollo se sabe
  que fallará (el CDN de navegadores de Playwright no está en la lista
  de dominios permitidos), pero eso es una inferencia de la
  configuración de red documentada, no una ejecución confirmada esta
  vez. Quien continúe el proyecto (Claude Code local, con red real) debe
  ejecutarlo de verdad y sustituir esta nota por el resultado real.
- **Tests de integración / RLS contra una base de datos real**: no
  ejecutados en esa sesión. Superado: ver "Validación contra Supabase
  real" más abajo.

## Tests de seguridad/RLS — `tests/db/` (desde 2026-09-26)

Tests de regresión de los hallazgos de la auditoría inicial (C1, C2, C3,
H5, M2 — ver `docs/SECURITY.md`). Corren contra **PostgreSQL real**, sin
Supabase: `tests/db/run.sh` crea una base de datos temporal, aplica
`tests/db/supabase_shim.sql` (roles `anon`/`authenticated`/`service_role`,
`auth.users`, `auth.uid()` leyendo `request.jwt.claims` y los privilegios
por defecto de Supabase), **todas** las migraciones en orden y el seed, y
ejecuta cada `tests/db/NN_*.sql`. Sin dependencias nuevas (ni pgTAP): los
helpers de `tests/db/helpers.sql` lanzan una excepción al fallar una
aserción y el runner sale con exit 1.

```
PGHOST=... PGPORT=... PGUSER=postgres npm run test:db
```

| Archivo | Protege contra |
|---|---|
| `01_profiles_role.sql` | crear o convertir el propio perfil en admin (INSERT, UPDATE, upsert) |
| `02_chat_rls.sql` | fuga de mensajes entre conversaciones, escritura en conversaciones ajenas, recursión RLS (y una guarda estática que detecta la tautología `x.conversation_id = x.conversation_id` en `pg_policies`) |
| `03_rooms_moderation.sql` | reactivar una habitación que un admin marcó `removed` |
| `04_reports_insert.sql` | crear reportes con campos de resolución |
| `05_housing_preferences.sql` (Fase 2.0) | escribir, ver o reasignar preferencias ajenas; upsert; presupuesto y compañeros negativos o con mínimo > máximo (y que valores altos se aceptan: no hay techos); textos; FKs de ciudad/universidad; barrios inexistentes, `NULL`, de otra ciudad o sin ciudad (también en listas largas); array vacío aceptado; borrar/mover/cambiar el id de un barrio en uso (como servidor y como admin); `anon` sin acceso |
| `06_profiles_constraints.sql` (Fase 2.0) | límites de `full_name`/`bio`/`avatar_url`, `chk_min_age`, y `role`/`deleted_at` siguen protegidos |
| `07_onboarding_integrity.sql` (Fase 2.3 y punto A de la 2.9) | perfil sin `seeking_status` (ya no hay default); `flexible` explícito aceptado; marcar `onboarding_completed_at` sin preferencias, sin ciudad o en el INSERT; completar el de otro; ejecutar la función del trigger directamente; el servidor tampoco se lo salta. Desde la 2.9 (OB5b, OB11–OB14): que, ya completado, alguien pueda volver a `NULL` o cambiar la fecha (posterior, anterior, un microsegundo, junto con otro campo) siendo el propio usuario, un admin, `service_role` (también tras borrar las preferencias) o el dueño de las tablas; que se rechace reescribir la misma fecha o editar otros campos; que la fecha original no se conserve; que la función deje de ser `SECURITY INVOKER`, pierda el `search_path` vacío o recupere `EXECUTE` para `anon`/`authenticated` |
| `12_settings_notifications.sql` (Fase 2.6) | que una cuenta activa deje de poder activar o desactivar su aviso por email, o que el cambio no persista (se relee el valor); que pueda cambiar el de otra **en las dos direcciones** (A→B y B→A, también junto con otro campo), comprobando antes que la fila ajena es **visible** —desde la 2.9 (H4) gracias a una política SELECT temporal dentro de un bloque `begin;`/`rollback;`, como en `11`—, así que el 0 solo lo explica la condición de dueño de `profiles_update_own`; que la fila atacada quede intacta; que el aviso quede nulo; que cambiarlo complete el onboarding; que tras los bloques quede la política temporal o B vea la fila de A con la lectura normal (ST12) |
| `13_profiles_privacy.sql` (Fase 2.9, H4) | que un usuario autenticado lea el perfil de otro (por id, por `date_of_birth` u otras columnas); que pierda la lectura de su propio perfil, también eliminado; que un admin activo deje de leer todos, incluida la fecha de nacimiento, o que uno eliminado los lea; que anon lea alguno; que `public_profile_previews` deje de devolver el nombre de otros, muestre cuentas eliminadas o exponga `date_of_birth` (columnas exactas); desde el hotfix `20261014120000`, PV8 exige que anon y authenticated **no** lean la vista (42501) y comprueba su definición como dueño; que `profiles` no tenga exactamente sus 4 políticas o haya otra que dé lectura; que no sean 44 políticas en `public` (37 hasta la 4.0) |
| `24_public_profile_previews_lockdown.sql` (hotfix `20261014120000`) | que PUBLIC, anon o authenticated recuperen cualquier privilegio de tabla o de columna sobre `public_profile_previews` (`has_table_privilege`, `has_any_column_privilege`, ACL de la vista y de sus columnas, `information_schema.role_table_grants`); que anon cambie el nombre o el rol de otra persona, borre, inserte o lea por la vista; que un usuario autenticado se ponga `role = 'admin'`, cambie o borre un perfil ajeno, inserte o lea; que un rol que solo tiene PUBLIC actualice o lea (solo en local, con superusuario); que el rechazo no se deba a los privilegios (LK5: con los privilegios concedidos a propósito y deshechos después, las mismas sentencias sí afectan a la fila); que el hotfix amplíe `profiles` (columnas de INSERT y UPDATE, RLS, 4 políticas). Cada intento exige 42501. El número 24 deja libres el 16–23 de las ramas de la Fase 4 |
| `15_rooms_integrity.sql` (Fase 4.0) | que una cuenta desactivada, también a mitad de sesión con el mismo JWT, cree, modifique o borre habitaciones, direcciones exactas o imágenes; que otro usuario escriba en filas ajenas aunque las vea; que otro usuario o `anon` lean la dirección exacta, o que la propietaria desactivada deje de leer las suyas; que `anon` cree habitaciones; que un propietario activo, un admin activo o `service_role` pierdan lo que podían hacer; que cambie la lectura pública (una habitación activa de una cuenta desactivada sigue siendo pública, R7); que las tres tablas no tengan exactamente sus 14 políticas, o que una de escritura no sea de `authenticated`, no exija propiedad y cuenta activa en todas sus expresiones o no cualifique `room_id`; que una de lectura consulte `profiles`. Cada rechazo exige 42501 y cada INSERT rechazado se repite con los mismos datos y entra; RI9 comprueba que, con la condición anterior a la 4.0, la cuenta desactivada volvería a escribir |
| `18_neighborhoods_catalog.sql` (Fase 4.1, R1) | que falte, sobre o cambie (slug o nombre) alguno de los 73 barrios oficiales de Barcelona, o que tengan coordenadas; que Barcelona no exista una sola vez con los valores del seed o que el seed no termine después de la migración; que otro barrio de Barcelona repita el nombre de uno oficial con otro slug; que la huella no sea la de P1; que un usuario sin rol admin o `anon` añada, renombre o borre barrios; que un barrio oficial no sirva para publicar una habitación de Barcelona, o sirva para una de Madrid; que las preferencias no lo acepten con su ciudad, o lo acepten con otra; que se borre uno en uso. No exige que Barcelona tenga solo 73: en local, las demás pruebas dejan barrios sintéticos (eso lo exigen P1 y el selftest) |
| `17_rooms_status_transitions.sql` (Fase 4.1, R7) | que la propietaria activa deje de poder mover su habitación entre `draft`, `active`, `paused` y `rented`, o que pueda entrar o salir de `removed`, también con un UPDATE directo; que publique o reactive una habitación incompleta, o que una activa quede incompleta; que el cliente fije `status` al crear; que una cuenta desactivada cambie el estado; que un admin activo o `service_role` pierdan alguna transición; que `anon` escriba. Cada celda distingue el trigger, el CHECK, el GRANT y la RLS, y los controles prueban que los fixtures aceptan lo que se rechaza |
| `16_rooms_publication.sql` (Fase 4.1) | que una habitación tenga un barrio de otra ciudad (al crear, al cambiar el barrio o solo la ciudad) o que un barrio en uso cambie de ciudad o se borre; que `features` acepte claves fuera del catálogo, repetidas, con otras mayúsculas o `NULL`, o deje de aceptar alguna de las 12 o el array vacío; que la ocupación admita negativos o `total_rooms = 0`; que se publique o quede `active` una habitación sin barrio u ocupación, o que un borrador deje de poder estar incompleto; que el cliente fije `status` al crear, o escriba `deleted_at`, las fechas, `approx_lat`/`approx_lng`, `id` u `owner_id`; que `anon` escriba o `service_role` pierda la tabla completa; que una cuenta desactivada publique. Las reglas valen también para un admin y `service_role`. RK comprueba que, sin cada restricción, la escritura rechazada entraría |
| `11_housing_preferences_ownership.sql` | UPDATE o DELETE de la fila de otro usuario **con esa fila visible**: dentro de una transacción con `ROLLBACK` se añade una política de SELECT temporal abierta, así que el resultado ya no lo explica la lectura, solo la condición de dueño de `housing_preferences_update_own`/`_delete_own`; control positivo (el dueño sí puede en la misma situación) y comprobación final de que la política temporal no queda |
| `10_preferences_integrity.sql` (Fase 2.5) | con el onboarding completado: quitar la ciudad (cliente y servidor), crear preferencias sin ciudad, borrarlas desde el cliente; que antes del onboarding todo siga siendo opcional y borrable; que el servidor pierda el borrado o la cascada del perfil; universidad de otra ciudad (y al cambiar solo la ciudad), universidad sin ciudad aceptada, FK intacta; barrio de otra ciudad; estructura de triggers, funciones y política |
| `09_own_profile_update.sql` (Fase 2.4) | que una cuenta activa deje de poder escribir alguno de los campos de `/perfil`; que `id`, `created_at` o `updated_at` pasen a ser actualizables; editar un perfil ajeno; vaciar `seeking_status` o `email_notifications_enabled`; `bio` de más de 500 |
| `08_deleted_account_writes.sql` (decisión B) | una cuenta eliminada que actualiza su perfil o crea, actualiza o borra sus preferencias por PostgREST (con el mismo JWT de antes de eliminarse); que la lectura propia o ajena cambie; que el admin o `service_role` pierdan sus escrituras; que vuelva una política `FOR ALL` en `housing_preferences` |

`expect_error` exige un SQLSTATE concreto: un "fallo por el motivo
equivocado" (p. ej. recursión infinita en vez de rechazo por RLS) hace
fallar el test en vez de pasar por accidente.

**Fase 2.7 (2026-09-30, cerrada)**: sin tests DB nuevos (no
cambia nada de base de datos; `test:db` sigue 218/218). `tests/unit/shell.test.tsx`
(17): `Nav` raíz estático y sin imports de sesión/Supabase, contenido de `/`
y «Entrar», enlaces exactos del shell, `aria-current`, logout con el
`SignOutButton`, layout sin consultas, ausencia de `loading.tsx`, y
`error.tsx`/`global-error.tsx` con un error de texto técnico deliberado
(render y código fuente). Mutaciones (6, todas detectadas): `error.message`
en `error.tsx`, digest en `global-error.tsx`, stack en un atributo, «Entrar»
en el `Nav` raíz, import de Supabase en el `Nav` raíz y un enlace a
`/matches` en el shell.

**L1 (`app/(app)/loading.tsx` + guard en el layout), probado y revertido**:
los redirects seguían siendo 307 (comprobado con `curl`), pero el contenido
de `/perfil`, `/preferencias` y `/ajustes` llegaba por streaming dentro de
un `<div hidden>` que solo muestra JavaScript: sin JavaScript solo se veía
«Cargando…». Por eso no hay `loading.tsx` en `(app)`.

Los scripts de Chromium de 2.4–2.6 se adaptaron al shell sin rebajar
ninguna comprobación: el botón «Cerrar sesión» de cada página se busca
dentro de `<main>` (ahora también hay uno en el nav) y los campos inyectados
van al formulario de la página (`main form`), no al primer `<form>`.

**Resultado real (2026-09-30, Fase 2.6)**: 218/218 aserciones (204 + 14 de
`12`; 8 en `4c40595` y 6 más en la verificación posterior: persistencia
releída y dirección B→A). Mutación en una copia local: `profiles_update_own`
sin la condición de dueño → fallan `ST6` (`12`), `OP5` (`09`) y `07`; en otra
copia sin `ST6`, falla `ST10` (B→A) mientras `ST9` confirma que la fila es
visible. Mutación de código: sin `.eq("id", userId)` en el UPDATE de
`updateProfile` → fallan 5 tests (2 de `/ajustes`). Mutaciones de código (3,
todas detectadas por `npm test`): esquema de ajustes no estricto; la acción
llamando a `updateProfile` (aceptaría `full_name`/`bio` desde `/ajustes`);
sin guard en la acción (lo detecta "eliminada entre el guard y la
escritura").

**Resultado real (2026-09-30, ownership aislado)**: 204/204 aserciones
(192 + 12 de `11`). Por qué hacía falta: `HP5b`/`HP5c` (`05`) pasan aunque
la política de UPDATE/DELETE no compruebe el dueño, porque la de SELECT ya
oculta la fila ajena. Mutaciones en copias locales (con una migración
extra), todas detectadas por `11` mientras `HP5b`/`HP5c` siguen en verde:
- UPDATE sin la condición de dueño (en `USING` y `WITH CHECK`) → `OWN1`
  (1 fila afectada en vez de 0);
- UPDATE sin la condición solo en `USING` → el `WITH CHECK` sigue
  exigiendo el dueño y la escritura se rechaza con `42501`; `OWN1` falla
  porque cambia el comportamiento (error en vez de 0 filas), no porque se
  cuele una escritura;
- DELETE sin la condición de dueño → `OWN3` (1 fila borrada en vez de 0).

**Resultado real (2026-09-30, Fase 2.5)**: 192/192 aserciones (168 + 24 de
`10`). Mutación en copias locales (5, todas detectadas): sin el trigger de
ciudad → `PC1`; política de DELETE sin la condición de onboarding → `PC3`;
sin el trigger de universidad → `PU1`; trigger de ciudad solo en UPDATE →
`PC5`; trigger de universidad sin dejar paso a la FK de ciudad → `HP9` (de
2.0). Mutaciones de código (9, todas detectadas por `npm run test`): sin la
regla de ciudad tras el onboarding, sin la de ciudad activa, sin la de
universidad en el servicio, onboarding siempre "sin completar", acción sin
INSERT cuando no existen, ciudad siempre obligatoria en la página, esquema
de edición no estricto, sin guard en la acción (lo detecta "eliminada entre
el guard y la escritura") y cuenta eliminada no bloqueada en el servicio.
Refuerzo posterior (sesión 16), todas detectadas: sin filtro por usuario en
la lectura (`getHousingPreferences`) y en el UPDATE; `profile_id` aceptado
en el esquema de entrada; y, en copias de la base de datos, sin el trigger de
barrios (`HP11`, `PN1`), con la política de SELECT abierta (`HP5a`) y con la
de UPDATE abierta (la detecta `08`; `HP5b` sigue protegido porque el UPDATE
también aplica la política de SELECT a las filas que lee).

**Resultado real (2026-09-30, Fase 2.4)**: 168/168 aserciones (158 + 10 de
`09`). Mutación en una copia local: con una migración extra que concede
UPDATE sobre `id`, `created_at` y `updated_at` falla `OP3`. `OP2` (`id`)
sigue pasando en esa mutación porque el `WITH CHECK` de
`profiles_update_own` (`auth.uid() = id`) también lo rechaza con `42501`:
son dos barreras independientes.

Mutaciones de código de Fase 2.4 (8, todas detectadas por `npm run test`):
sin guard en la Server Action; sin la comprobación de `deleted_at` en
`updateProfile`; `profileUpdateSchema` no estricto; el guard dejando pasar
cuentas eliminadas; casilla sin marcar tratada como marcada; vacío omitido
en vez de `null` (la descripción no se borraría); un campo `role` en el
formulario; el UPDATE sin filtrar por el usuario de la sesión. La del guard
de la acción solo la detecta el caso "cuenta eliminada entre el guard y la
escritura": el resto lo sigue parando el servicio (defensa en profundidad).

**Resultado real (2026-09-30, cuentas eliminadas)**: 158/158 aserciones
(136 + 22 de `08`). Mutación en copias locales (6, todas detectadas): sin
`deleted_at is null` en `profiles_update_own` falla `DD1`; sin la
comprobación de perfil activo en la política de INSERT falla `DE1`, en la
de UPDATE `DD2` y en la de DELETE `DD3`; sin la migración falla `DD1`; y si
la lectura de preferencias también exigiera cuenta activa falla `DD4`.

**Resultado real (2026-09-30, Fase 2.3)**: 136/136 aserciones (119 + 17 de
`07`). Mutación en copias locales: con el default de `seeking_status` de
vuelta falla `OB0`; sin el trigger de completitud, o deshabilitado, falla
`OB3`.

**Resultado real (2026-09-29, Fase 2.0)**: 119/119 aserciones (58 + 50 de
`05` + 11 de `06`) en PostgreSQL 16 local. Mutación en copias locales:
- sin la migración de Fase 2.0 fallan `05` y `06`;
- sin el trigger de `housing_preferences` falla `HP11`;
- sin el trigger de `neighborhoods` falla `HP-inv1`;
- con la función inversa como `SECURITY INVOKER` falla `HP-inv4`.

**Resultado real (2026-09-26)**: 58/58 aserciones en verde en PostgreSQL
16.13, por socket local y por TCP (como el servicio `postgres:16` de CI).
**Validación de que los tests saben fallar** (pruebas de mutación en una
copia fuera del repo): sin la migración de correcciones fallan los 4
archivos, y reintroducir por separado cada vulnerabilidad (INSERT de role,
tautología en `messages`, política recursiva, INSERT de mensajes sin
comprobar participante, borrar el trigger de `rooms`, INSERT de reportes
sin restringir) pone rojo su test correspondiente.

**Limitación**: el shim no es Supabase. Por eso la misma suite se ejecutó
también en `roomly-validation` con roles reales (58/58, `01`–`04`, Fase 1).
La suite `01`–`13` pasó en Supabase real, en `roomly-validation-2b`, en los
runs 13 y 15 (Fase 2.8), y la `01`–`14` (305/305), en `roomly-validation-3`,
en el run 16 (Fase 3).

## Validación contra Supabase real (checkpoint previo a Fase 1, histórico)

Desde la Fase 2.8 la validación real usa un proyecto nuevo,
`roomly-validation-2b` (marca `roomly-validation-2`, P0–P6, suite 01–13 y
E2), completada en los runs 13 y 15. Lo que sigue es el checkpoint de Fase 1.

**Ejecutada** (2026-09-28, run `36493446123`): guarda F1 y P0–P5 ✅, suite
SQL 58/58, supabase-js 46/46, AU3/AU5 6/6. AU4/AU5 con sesión, manual,
2026-09-29 ✅. Teardown verificado (0 usuarios / 0 filas).

Lo que el shim no puede demostrar (roles y `auth.uid()` reales, dueño de
tablas, privilegios por defecto de Supabase, PostgREST/supabase-js, Auth)
se valida contra un proyecto desechable `roomly-validation` con el
workflow manual `.github/workflows/supabase-validation.yml`: P1–P5
(`tests/supabase/preflight.sql`), la misma suite `tests/db` con roles reales
y `ROLLBACK`, `npm run test:supabase` (supabase-js con JWT reales) y
`tests/supabase/auth-redirects.sh`. Nunca corre en push ni en PR. Detalle,
matriz y secrets: `docs/SUPABASE_VALIDATION.md`.

## Resultados reales — auditoría inicial en Claude Code (2026-09-26)

- `npm ci` → ok (418 paquetes). `format:check` → **fallaba** en
  `types/database.ts` (el CI habría salido rojo en su primer run);
  corregido con Prettier (solo formato), ahora pasa.
- `lint`, `typecheck` → pasan. `test` → 39/39 (7 anteriores + 32 de
  `tests/unit/safe-redirect.test.ts`, el validador del parámetro `next`
  del callback; con la lógica anterior fallan 24 de esos 32).
- `build` → pasa también con `NEXT_PUBLIC_SUPABASE_*` vacías (como en CI
  sin secrets). Seguía el aviso de `middleware` → `proxy` (resuelto el
  2026-09-29).
- `test:db` → 58/58 (ver arriba).
- `test:e2e` → **con la configuración del repo falla en el entorno de
  Claude Code en la nube**: Playwright 1.63 busca `chromium-1243` y ese
  entorno trae preinstalado `chromium-1194` (no se permite `playwright
  install`). No es un fallo del proyecto y no se ha cambiado la config
  para ocultarlo. Con una config temporal fuera del repo que apunta al
  Chromium preinstalado, el smoke test pasa 2/2. Necesita
  `NEXT_PUBLIC_SUPABASE_URL`/`ANON_KEY` definidas (aunque sean ficticias):
  el proxy (entonces `middleware.ts`) las valida en cada petición.

## Limitación conocida de los entornos

Ni el sandbox original ni el entorno cloud de Claude Code pueden
descargar navegadores de Playwright (`playwright install`); el entorno
cloud trae `chromium-1194` y Playwright 1.63 espera `chromium-1243`. Desde
la Fase 2.8, E1 se ejecuta en ese entorno con
`PLAYWRIGHT_CHROMIUM_EXECUTABLE` (resultado orientativo) y en CI con el
navegador que corresponde (resultado de referencia). El entorno de Claude
tampoco alcanza Supabase: la validación real y el E2 real se ejecutan desde
el workflow manual.

RLS ya no depende solo del shim: se validó en `roomly-validation` con
roles, `auth.uid()` y PostgREST reales (ver arriba).

## Los 3 flujos E2E obligatorios

1. **Estudiante**: registro → onboarding → test → ver matches → contactar.
2. **Room provider**: registro → publicar habitación → recibir interés →
   match → conversar.
3. **Admin**: login → revisar un reporte → bloquear un usuario → verificar
   que queda registrado en `admin_action_logs`.

## Qué se testea explícitamente por RLS (no solo por lógica de negocio)

- Un usuario no puede leer `room_addresses.address_exact` de una
  habitación que no es suya.
- Un usuario no puede leer una conversación de la que no es participante,
  aunque conozca el UUID.
- Un usuario reportado no puede ver quién lo reportó.
- Un INSERT directo a `matches` desde un cliente autenticado (sin pasar
  por el servicio) falla.
- `/admin` es inaccesible para un rol `user`, verificado dos veces:
  a nivel de RLS y a nivel de comprobación de servidor.

## Filosofía de cobertura

Sin objetivo de porcentaje fijo. Prioridad a rutas críticas (auth,
matching, permisos, más adelante pagos) sobre cobertura vanidosa. El
motor de matching es la excepción: ahí sí se busca cobertura casi total,
porque es el diferencial del producto y es 100% determinista, así que no
hay excusa para no testearlo a fondo.

## Datos de test

Fixtures explícitos, nunca datos inventados fuera de tests/fixtures. Si
un test falla, se investiga la causa real — nunca se borra o se
deshabilita para que pase (regla explícita del brief, sección 39).

## CI

GitHub Actions (`.github/workflows/ci.yml`), en cada PR y en cada push
a `master` (antes el trigger de push apuntaba a `main`, rama que no
existe en este repositorio):
- `lint-typecheck-test-build`: `npm ci`, `format:check`, `lint`,
  `typecheck`, `test`, `build`.
- `db-security`: `tests/db/run.sh` contra un servicio `postgres:16` y,
  desde 2.8, los auto-tests `guard-selftest.sh`, `sql-suite-selftest.sh` y
  `preflight-selftest.sh`.
- `e2e-local` (desde 2.8): `npx playwright install --with-deps chromium` y
  `npm run test:e2e` (E1, sin secrets); sube el report solo si falla.

El workflow se ha ejecutado en GitHub Actions de verdad: 6 runs, todos en
verde (PR y push a `master` de los PRs #1, #2 y #3), antes de la Fase 2; los
jobs de 2.8 aún no han corrido en GitHub. La validación contra Supabase real
tiene su propio workflow manual (`supabase-validation.yml`, Environment
`roomly-validation-3`, con el job `e2e-real`), que nunca corre en push ni en
PR.

La CI tampoco ejecuta `npm run test:supabase` (la api-suite real, SVC/GC
incluidos). `lint` y `typecheck` cubren `tests/integration/` y
`vitest.integration.config.ts`, pero esas pruebas solo corren en el
workflow manual.

## Fase 5.1 — «Me interesa» y match mutuo (sesión 80, en local)

- `tests/db/26_interests_matches.sql` (IM0–IM9): privilegios y políticas,
  INSERT directo de clientes rechazado (criterio de aceptación de la Fase 5),
  triggers para service_role, `record_interest` y `withdraw_interest`, rate
  limit y contexto de habitación.
- `tests/db/concurrency_interests.sh` (CI0–CI2, solo local, en `test:db`):
  envíos simultáneos con dos sesiones; con el control sin el bloqueo, la
  carrera pierde el match.
- Unitarios: `services-interests`, `interests-actions`, `matches-page`,
  `explore-page` (estados de las tarjetas) y `admin-client-usage` (quinto
  servicio, solo las dos rpc).
- E1: `tests/e2e/local/interests-flow.spec.ts` (enviar, match mutuo,
  `/matches`, retirar, y sin JavaScript). El mock emula `interests`,
  `matches` y las dos rpc.
- Resultados en local (orientativos frente a la CI): `test` 1635/1635,
  `test:db` 990 comprobaciones en verde, `test:infra` en verde, `build` en
  verde y E1 56/57. El que falla, `upload-size.spec.ts` («más de 5 MB»),
  falla también en local sobre el commit anterior, sin estos cambios, y pasa
  en la CI del PR #38: es del entorno local (Chromium preinstalado), no de la
  Fase 5.

## Fase 6 — Chat entre matches (sesión 82, en local)

- `tests/db/27_chat.sql` (CH0–CH8): catálogo y privilegios, conversación
  automática, envío, duplicados (23505), longitud, vacíos, suplantación,
  mensajes inmutables, terceros, service_role también bloqueado,
  `room_interest_owner`, interés por habitación, cuenta desactivada, deshacer
  y cerrar, volver a hacer match y rate limit. `tests/db/02` se adaptó.
- `tests/db/concurrency_chat.sh` (CC1–CC2): mensaje frente a `undo_match`.
- Preflight: 21 triggers y 25 funciones.
- Unitarios: `services-chat` (26), `chat-actions`, `chat-pages` (10) y los de
  intereses ampliados (`undoMatch`, `sendRoomInterest`).
- E1: `chat-flow.spec.ts` (match → chat, enviar, mensaje de la otra persona
  con «Actualizar», 404 para terceros, deshacer el match cierra el chat, e
  interés por habitación) y `student-flow` con «Mensajes» en la navegación.
  El mock emula las tres tablas, el trigger y las dos rpc nuevas.

## Cuentas suspendidas, enumeración y herramientas de staging (sesión 88, en local)

- `tests/db/32_suspended_account_deletion.sql` (SD0–SD5): una cuenta
  suspendida por un admin pide y completa la eliminación; con la eliminación
  pendiente, reactivarla da 23514; la suspensión y el reporte se conservan;
  reactivar después da P0002.
- E1: `admin-panel.spec.ts` (suspendida → «Eliminación pendiente», sin botón
  de reactivar, y eliminación desde `/cuenta-desactivada`) y
  `login-enumeration.spec.ts` (con el registro cerrado, misma respuesta con y
  sin cuenta). El mock tiene `/__test/signups` y `/__test/request-deletion`.
- E1 `accessibility.spec.ts` (`@axe-core/playwright`): WCAG 2.1 A y AA sin
  infracciones y sin scroll horizontal en 22 páginas (públicas, con sesión y
  de admin), a 1280 px y a 375 px. Comprueba que no hay redirección y que axe
  evaluó más de 10 reglas en cada página. No sustituye una revisión manual.
- `scripts/staging/staging-selftest.sh` (en `test:infra` y en el job
  `db-security` de la CI): 28 comprobaciones de la guarda de staging, el dry
  run, `--apply`, el preflight y los datos ficticios, con proyectos simulados
  en PostgreSQL local.

Resultados en local: `test` 1957/1957, `test:db` 1262 ok, `test:infra` 529
ok, smoke 6/6, lint, typecheck, format y build en verde. E1: 74/75 con
`accessibility.spec.ts`. El fallo es uno de `upload-size.spec.ts` (el 413
simulado), que depende del entorno local; la CI del PR #46 pasó E1 entero
sobre `1c93fb2`. `npm audit`: 0
vulnerabilidades. Nada se ha ejecutado contra un Supabase real.

## Eliminación de cuenta, exportación y staging (sesión 87, en local)

Resultados en este entorno (2026-11-28), sin Supabase real:

- `test` 1949/1949 (81 archivos), `lint`, `typecheck`, `format:check` y
  `build` en verde.
- `test:db` 1249 `ok`, 0 fallos, con `tests/db/31_account_deletion.sql`
  (AD0–AD8: privilegios y catálogo, clientes rechazados, sin solicitud,
  solicitud idempotente, Storage antes que las filas, qué se borra y qué se
  conserva, completar tras borrar en Auth, `export_own_messages` y reportes
  sin FK). Ajustados: el recuento de políticas (43) en `tests/db/10`, `13`,
  `14`, `20` y `21`; `tests/db/28` (BR0: `enforce_reports_integrity` ahora es
  SECURITY DEFINER) y `tests/db/30` (PS0 ya no espera las FK de `reports`).
- `test:infra` 500 `ok`, 0 fallos (preflight de 21 tablas, 43 políticas, 27
  triggers y 51 funciones).
- Unitarios nuevos: `services-account-deletion` (orden, idempotencia,
  Storage antes que datos y Auth, ids que no son UUID, la limpieza de Storage
  solo de la carpeta propia y nunca «completa» sin verificar),
  `account-deletion-actions`, `deploy-config-check` (25) y los cambios de
  `services-data-export` (los mensajes, solo con la rpc). El cliente
  simulado (`tests/unit/helpers/fake-supabase.ts`) registra ahora `rpc`.
- E1: 68/69 con el Chromium preinstalado. El nuevo
  `account-deletion.spec.ts` (3) pasa: exportación con los mensajes propios
  de un chat abierto y otro cerrado sin los de la otra persona; eliminación
  con la confirmación del servidor, fotos fuera del bucket, usuario y
  sesiones fuera de Auth, chat cerrado para la otra persona y rutas privadas
  de vuelta al login; y eliminación desde una cuenta desactivada. El fallo es
  el `upload-size.spec.ts` de más de 5 MB, inestable en este entorno y en
  verde en la CI.
- Smoke tests de despliegue (`npm run test:smoke`, nuevo, fuera de la CI):
  6/6 contra el build de producción local con el mock. **Nunca contra un
  despliegue.** Procedimiento: `docs/STAGING.md`.

## Auditoría con actor seudónimo (sesión 85, en local)

- `tests/db/30_admin_audit_pseudonym.sql` (PS0–PS4, 13): sin FK en
  `admin_id` ni `resolved_by` y con los triggers de solo añadir; un admin
  que suspendió, reactivó y cerró un reporte se borra desde Auth; sus tres
  filas del registro y el reporte quedan idénticos; la ficha del panel sigue
  mostrando sus acciones sin nombre; ni el dueño de la tabla reescribe el
  actor y service_role ya no añade filas.
- `tests/db/29` (AM8): service_role ya no tiene UPDATE en el registro
  (42501 por privilegio).
- Preflight P4: service_role sin INSERT, UPDATE ni TRUNCATE en
  `admin_action_logs` y sin FK en las dos columnas del actor.

## Fase 7 — Administración (sesión 84, en local)

- `tests/db/29_admin_moderation.sql` (AM0–AM9, 85 comprobaciones):
  catálogo (políticas solo de lectura, privilegios, EXECUTE de las diez
  funciones solo para authenticated, helpers sin EXECUTE de clientes); los
  seis actores que no son admin (usuario normal, persona reportada, admin
  desactivado, JWT sin `sub`, anon y service_role) rechazados en las diez
  funciones; usuarios normales y el admin bloqueados en las tablas;
  suspender y reactivar (no a uno mismo ni a otro admin, no una cuenta
  desactivada por otra vía); retirar y restaurar; transiciones de reportes,
  medidas y atomicidad; registro inmutable también para service_role y el
  dueño de la tabla; filtros, búsqueda sin comodines, sin datos personales y
  métricas.
- Adaptados a las políticas de solo lectura: `03`, `04`, `07`, `08`, `13`,
  `15`, `16`, `17`, `20`, `21`, `22` y `28` (las escrituras del admin desde el
  cliente dan 0 filas o 42501, y la moderación usa las funciones).
- Preflight: 20 tablas, 42 políticas, 27 triggers y 47 funciones
  (`validation-infra.test.ts`).
- Unitarios: `services-admin` (guard en cada operación, validación, una sola
  rpc, errores traducidos, métricas sin datos personales), `admin-actions`
  (guard primero, solo los campos del formulario, avisos),
  `admin-pages-static` (cada página llama a `requireAdmin()` y no usa el
  cliente admin ni escribe tablas), `services-safety` (la resolución de
  reportes es una sola llamada a `admin_set_report_status`) y
  `admin-client-usage` (`admin.ts` solo llama a las diez funciones).
- E1: `admin-panel.spec.ts` (quien no es admin no entra en ninguna sección y
  nada cambia; un admin busca, suspende y reactiva una cuenta, el servidor
  exige la casilla, no se ofrece suspenderse a sí mismo e ids inventados dan
  404; retira y restaura una habitación, que deja de ser pública, con su
  registro, y ve las métricas). El mock emula las diez funciones, las
  políticas de solo lectura y el registro inmutable. `safety-flow.spec.ts`
  adaptado al nuevo formulario de reportes.
- api-suite (solo el workflow manual, **sin ejecutar con la Fase 7**): RE7,
  RE9, RO4, RO7 y RO8 adaptados; las acciones de admin con éxito no se
  ejecutan en real porque su registro es inmutable.
- En local: `test` 1864/1864 (76 archivos), `test:db` y `test:infra` en
  verde, E1 63/64 con el fallo intermitente conocido de `upload-size.spec.ts`
  (al repetirlo, 5/5), lint, typecheck, format y build en verde. Orientativo:
  la referencia es la CI.

### Reportar un anuncio (sesión 84, rama `claude/reportar-habitacion`)

- Unitarios: `services-room-report` (11: público y ajeno, 404
  indistinguible, sin consultas con un id no válido, campos del GRANT,
  duplicado, límite y motivos de la lista de anuncios) y `safety-actions`
  (`reportRoomAction`: guard, campos inyectados, avisos y 404).
- E1: `room-report.spec.ts` (enlace en la ficha pública que lleva al login
  sin sesión, reporte y duplicado, 404 para un borrador, un id inventado y
  el anuncio propio, y resolución del admin retirando la habitación, con
  `report_resolved` y `room_removed`). El mock aplica `uq_reports_open_room`.

## Fase 6 — Bloqueos, reportes y límites contra el abuso (sesión 83, en local)

- `tests/db/28_blocks_reports.sql` (BR0–BR7, 61 comprobaciones): catálogo y
  privilegios (nadie escribe en `user_blocks` ni lee `interest_log`, la
  persona bloqueada no ve el bloqueo, funciones solo de service_role),
  bloqueo en los dos sentidos (intereses, matches y mensajes rechazados,
  también para service_role; el bloqueo borra el match y los intereses y
  cierra el chat), desbloquear sin restaurar, límites del registro (retirar
  y reenviar no los salta; 10 por habitación; 3 para cuentas de menos de
  24 h; 3 a la misma persona en 30 días), reportes (duplicados, motivos,
  longitud, a una misma, persona reportada sin lectura, inmutabilidad,
  resolución con la cuenta del admin, 10 en 24 h, cuenta desactivada),
  `admin_action_logs` solo de añadir y las purgas preparadas.
- `tests/db/concurrency_blocks.sh` (CB1–CB2): bloqueo frente a interés y
  frente a match.
- Preflight: 20 tablas, 42 políticas, 25 triggers y 33 funciones.
- Unitarios: `services-safety` (29), `safety-actions`, `safety-pages`, y
  `services-matching`, `services-interests` y `admin-client-usage`
  adaptados (lectura de bloqueos y seis rpc en `interests.ts`).
- E1: `safety-flow.spec.ts` (bloquear desde el chat cierra el chat, oculta a
  la persona y deshace el match, y desbloquear no lo restaura; reportar desde
  «Ver perfil» sin duplicados, 404 para desconocidos, revisión y resolución
  de un admin con su registro, y «Bloquear también»). El mock emula
  `user_blocks`, las dos rpc, los límites del registro, `reports` y
  `admin_action_logs`. `chat-flow`, `compatibility-flow` e
  `interests-flow` adaptados (mismo aviso del interés por habitación y la
  lectura de `user_blocks` con service_role).
- En local, `upload-size.spec.ts` (los dos tests de más de 5 MB y del 413
  simulado) falló de forma intermitente sin cambios en esa zona: la página
  mostró la respuesta sin el error genérico. La referencia es la CI.

## Fase 5.2 — «Ver perfil» y backlog del test (sesión 81, en local)

- Unitarios:
  - `services-interests`, con `getPersonPage`: el DTO con sus claves exactas,
    `not_found` indistinguible, el acceso con match y el fallo cerrado;
  - `person-page`, `questionnaire-form` (preguntas sin responder),
    `explore-page` (confirmación del test) e `interests-actions` (vuelta al
    perfil).
- E1:
  - `interests-flow.spec.ts`: el perfil, su HTML sin datos privados, el 404
    de alguien que no pasa los filtros, de un id inexistente y de uno no
    válido, y «Me interesa» y «Retirar» desde el perfil;
  - `compatibility-flow.spec.ts`: las preguntas señaladas y la confirmación.
- Lección: un `loading.tsx` encima de una página que llama a `notFound()`
  hace que el 404 salga como 200, y sin JavaScript deja el contenido oculto.
  E1 lo detectó y se retiró.

