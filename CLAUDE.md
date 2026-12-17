# CLAUDE.md

Instrucciones permanentes de este repositorio. Léeme antes de cualquier
cambio importante. Si eres Claude Code arrancando este proyecto por
primera vez: lee también `ROOMLY_MASTER_SPEC.md` y `HANDOFF.md` antes de
tocar nada — `HANDOFF.md` explica de dónde viene este proyecto y qué
verificar primero.

## Qué es ROOMLY

Plataforma para encontrar compañeros de piso compatibles y formar grupos
de convivencia, empezando por estudiantes en Barcelona. El diferencial no
es "otro portal de habitaciones" — es compatibilidad de convivencia +
confianza + formación de grupos, calculado de forma determinista y
explicable, nunca con IA generativa.

Flujo del MVP: **estudiante → perfil → test → match → habitación →
contacto**. Especificación de producto completa (por qué existe cada
decisión, no solo cuál): `ROOMLY_MASTER_SPEC.md`.

## Estado actual — no asumas que esto está terminado

**Fase 0 (arquitectura): completada**, con revisión crítica aplicada
(sobreingeniería, seguridad, escalabilidad — ver `docs/DATABASE.md` y
`docs/ARCHITECTURE.md`).

**Fase 1 (Foundation): completada (2026-09-29).** Hecho y verificado:
Next.js 16 + TypeScript + Tailwind, Supabase Auth + SSR, magic link, `/admin` en dos capas, redirects seguros, correcciones de
seguridad/RLS, CI en verde en GitHub Actions, 39/39 tests, validación
contra un Supabase real (checkpoint en el proyecto antiguo
`roomly-validation`, histórico: SQL 58/58, supabase-js 46/46, AU2–AU5) y
migración a `proxy.ts` (runtime Node.js).
- **Trasladado a Fase 2**: el alta real de un usuario nuevo por magic
  link (el login sí se validó; el registro estaba desactivado). Es parte de
  la 2.8, validado en el run 15. Ver `docs/ROADMAP.md`.

**Fase 2 (User): completada (2026-10-06).** Su criterio de aceptación (un
usuario real completa registro → perfil → preferencias) lo demuestra el E2
real de la 2.8 (run 15, ver abajo). 2.0 completada (endurecimiento de datos y
RLS/GRANT de `profiles` y `housing_preferences`, integridad de barrios con
triggers; `test:db` 119/119 en local) y 2.1 completada (validación Zod y
servicios de perfil y preferencias en `lib/validation/*` y
`lib/services/*`), 2.2 completada (routing de Auth: `lib/auth/*`, guards de
servidor, `next` en cookie, `/cuenta-desactivada`, logout) y 2.3 completada
(onboarding en `/bienvenida/{perfil,preferencias}` con Server Actions;
`seeking_status` sin DEFAULT y trigger que exige preferencias con ciudad
para completar; `test` 347/347). Después de 2.3, las escrituras de cuentas
con `deleted_at` se bloquean también en RLS (`profiles_update_own` y
`housing_preferences`; `test:db` 158/158). 2.4 completada (perfil propio en
`/perfil`: `requireOwnProfile`, `app/actions/profile.ts`; `test` 416/416,
`test:db` 168/168). 2.5 completada (preferencias en `/preferencias`;
ciudad obligatoria y sin borrado del cliente tras el onboarding, universidad
↔ ciudad en la base de datos; `test` 469/469, `test:db` 192/192). 2.6
completada (ajustes en `/ajustes`: avisos por email y cerrar sesión) y 2.7
cerrada (shell autenticado y errores sin detalles técnicos, `1e6af49`;
`test` 532/532, `test:db` 218/218).

**2.8 (validación real del alta y E2E): completada (2026-10-06)** en el
proyecto Supabase `roomly-validation-2b` (ref `uwxb…`, marca
`roomly-validation-2`), mediante el workflow manual `Supabase validation`:
- **Validación estructural real: run 13** (`37533380047`, `f9f08ad`,
  `apply_migrations=true`). Guarda, las 9 migraciones y el seed en una
  transacción, P0–P6 (37 políticas), suite SQL 01–13 con roles reales,
  supabase-js 46/46 y AU3/AU5 16/16.
- **E2 real: run 15** (`37543144825`, `ec7c3fc`, que contiene el adaptador
  de Mailtrap; `apply_migrations=false`). `signInWithOtp` → email real en
  Mailtrap → `/auth/v1/verify` → `/callback?code=` con PKCE → onboarding →
  `/perfil` → `/preferencias` → `/ajustes` → logout, 1/1. Sin
  `generateLink` ni `token_hash`. La limpieza no dejó usuarios, filas ni
  mensajes de prueba.
- El registro público de Auth se abrió solo para la ventana del E2 y el
  propietario lo cerró después.
- Los runs 3–12 y 14 fallaron sin escribir nada; son diagnóstico, no
  resultado (`docs/SUPABASE_VALIDATION.md`, «Resultado de la Fase 2.8»).
- No borrar ni alterar la infraestructura de la 2.8. Cualquier run nuevo,
  E2, apertura del registro o cambio en Supabase remoto requiere
  autorización explícita. El proyecto `uwxb…` sigue activo (rotar claves y
  pausarlo es un pendiente operativo aparte).

**2.9 (endurecimiento de integridad y privacidad): subfase NUEVA, definida
por el propietario el 2026-10-04 (no formaba parte del roadmap original).
COMPLETADA (2026-10-04): punto A (`20261004120000`, commit `73d6028`) y H4
(`20261004120100`, commit `f9f08ad`); `test:db` 265/265 y CI en verde en el
PR #6.** Validada también en Supabase real en los runs 13 y 15 de la 2.8.
Alcance: punto
A de 2.3 (`onboarding_completed_at` de una sola escritura, para todos los
roles) y H4 (eliminar `profiles_select_authenticated`). Decisiones en
`docs/ROADMAP.md`. Claude no toca Supabase remoto, ni hace commit, push o
PR, sin autorización explícita.

**Fase 3 (Compatibility): CERRADA (2026-10-13).** Implementada, integrada
en `master` y validada en Supabase real. El cierre es técnico: **no** declara
ROOMLY listo para personas reales ni para el lanzamiento (ver «Antes de usar
el producto con personas reales o de lanzarlo», abajo). Evidencias y PR del
cierre: `docs/ROADMAP.md` («Cierre de la Fase 3») y `PROGRESS.md`, sesión 41.
- Especificación cerrada por el propietario: D1–D18, todas con la opción
  recomendada, y D6 = B. Resumen en `ROOMLY_MASTER_SPEC.md` §8–10 y §14;
  detalle en `PROGRESS.md`, sesión 31.
- **Integrado y validado:**
  - PR #7 (`f34b2c8`): implementación.
    - Migración `20261007120000`: el servidor es el único que escribe en
      `compatibility_responses` y el trigger aplica S1–S6.
    - Cuestionario v1 (29 preguntas) y motor en `lib/matching/*`.
    - Servicios `lib/services/{compatibility,matching}.ts`, los únicos que
      usan service_role.
    - Páginas `/test` y `/explorar`; el onboarding termina en `/test`.
  - PR #8 (`f619812`): marca, Environment y `confirm_project`
    `roomly-validation-3`; la guarda rechaza `uwxb…` (`roomly-validation-2`).
  - Validación real en el proyecto nuevo `roomly-validation-3` (PR #9
    `6dae75f` y PR #10 `de68ef1` la documentan):
    - **run 16** (`37994799026`, `f619812`, `apply_migrations=true`): las 10
      migraciones y el seed en una transacción; P0–P6 (18 tablas, 37
      políticas, 13 triggers, 11 funciones); SQL 01–14 305/305; supabase-js
      52/52, con CRA1–CRA6; AU3/AU5 16/16;
    - **run 18** (`37999470912`, `6dae75f`, `apply_migrations=false`,
      `run_e2e_real=true`): guarda, P0–P6, SQL 01–14, supabase-js y AU3/AU5
      otra vez en verde, y E2 1/1 hasta `/test`. El job `migrate` se omitió:
      este run no volvió a aplicar las migraciones ni el seed. La limpieza
      borró el usuario de prueba y los mensajes del buzón;
    - el run 17 falló por configuración (`E2E_MAILBOX_CONFIG`) sin enviar
      emails ni crear usuarios;
    - D6 = B: la app del workflow no recibe service_role, así que el E2 no
      guarda el test ni abre `/explorar`; eso lo cubren en real la suite SQL
      14 y CRA1–CRA6.
  - PR #11 (`83654eb`): textos editoriales del cuestionario (E1–E19), textos
    generales de `/test` (G1–G4) y la ayuda S5 en las preguntas de visitas
    (campo opcional `help`, solo de presentación).
    - Dentro de la v1: mismos ids, orden, escalas, categorías, parejas y
      pesos, y `CURRENT_QUESTIONNAIRE_VERSION = 1`.
    - Solo cambia textos de la interfaz y no ha pasado por un run real (los
      runs 16 y 18 son anteriores).
  - Tests: `test` 864/864 en local sobre `83654eb`. CI de `master` tras el
    PR #11 (run `38003093188`): 864/864 unitarios, E1 27/27 y `db-security`
    (`tests/db` y los selftests) en verde. En local, `test:db` 305/305 y
    `test:infra` son de la sesión 32 de `PROGRESS.md`.
  - Evidencia verificada (PR, merges, CI y runs reales): `PROGRESS.md`,
    sesión 36.
  - Registro de Auth de `roomly-validation-3`: el propietario declaró el
    2026-10-09 que está cerrado. Claude no lo ha verificado; la limpieza del
    run 18 avisó de que seguía abierto.
- **Versión 2 del cuestionario (S1–S4): integrada en `master` (PR #13,
  merge `7550d71`, 2026-10-10). No tuvo un run real dedicado solo a ella;
  después, el run 19 validó sus servicios (SVC 6/6 y GC 4/4).** El
  propietario eligió la opción A de la auditoría de impacto, con la lectura
  estricta de D15a.
  - La v1 queda como histórica, sin cambios. La v2 es la vigente
    (`CURRENT_QUESTIONNAIRE_VERSION = 2`), con las mismas 29 preguntas,
    orden, escalas, categorías y pesos.
  - Ocho ids nuevos con sufijo `_v2`: las cuatro parejas de S1–S4
    (`noise_*`, `party_*`, `guests_overnight_*` y `pets_*`). Las otras 21
    preguntas son las mismas en las dos versiones.
  - Un test de la v1 queda `outdated` y `/explorar` lleva a `/test` hasta
    completar la v2. Se reutilizan sus 21 respuestas comunes; las de los ocho
    ids sustituidos no se copian. Sin migración.
  - La dirección de Ruido sale del cuestionario de cada versión
    (`directionQuestionIds`, en `lib/matching/score.ts`); si falta esa
    pregunta, el motor devuelve `invalid_questionnaire`.
  - CI de GitHub en verde en el head del PR (run `38088753365`) y después
    del merge (run `38089079771`, sobre `7550d71`): 1013/1013 unitarios,
    build, E1 30/30 y `db-security`. En local, antes del commit, también
    `test:db` 305/305 y `test:infra`. Detalle: `PROGRESS.md`, sesión 37.
  - Validación real de la v2:
    - Los runs 16 y 18 son anteriores a la v2.
    - Decisión del 2026-10-11 (PR #16, `07f7d23`,
      `docs/SUPABASE_VALIDATION.md`): no lanzar un run real solo por los
      cambios de la v2.
    - Después, el run 19 ejecutó en `roomly-validation-3` los casos de
      servicio de la v2, con la api-suite 62/62 (ver abajo):
      - SVC1–SVC4 guardan respuestas de la v2, incluido el paso de la v1 a
        la v2;
      - SVC5 rechaza un id de la v1 y una respuesta fuera de escala;
      - GC1–GC4 prueban candidatos de la v2 y los filtros reales de
        versión.
    - Sin probar en real: el recorrido de la v2 en el navegador, el runtime
      completo de Next.js y una aplicación desplegada con la clave real.
      Siguen pendientes de staging.
- **Después de la v2: PR #14–#19 (2026-10-11 y 2026-10-12).**
  - PR #14–#16 (`83d9687`, `fed61a8`, `07f7d23`): solo documentación. Son el
    estado de la v2, `docs/TESTING.md` y la evaluación de un run real de la
    v2.
  - PR #17 (`92fb757`): SVC1–SVC5 y GC1–GC4 en la api-suite
    (`tests/integration/`), que solo ejecuta el workflow manual.
    `createTestUser` apunta cada usuario de prueba para la limpieza antes del
    login.
  - **Run 19** (`38106687478`, `92fb757`, `apply_migrations=false`,
    `run_e2e_real=false`). El PR #18 (`5b9f2f8`) lo documenta.
    - Guarda, P0–P6, SQL 01–14 y AU3/AU5 16/16 en verde.
    - api-suite 62/62, con SVC 6/6 y GC 4/4.
    - `migrate` y E2 omitidos, como debían.
    - Valida en real `saveQuestionnaireAnswers` y `getCandidates`, llamados
      desde el runner. **No valida el runtime completo de Next.js**, y la
      combinación «Next.js en ejecución + cliente admin» sigue siendo un
      riesgo aceptado.
    - La limpieza la verificó el propio workflow, sin inspección remota
      independiente.
  - PR #19 (`d4618cf`): la configuración privada pasa a `lib/env.server.ts`
    (`server-only`); `lib/env.ts` queda solo con la pública. Antes, el nombre
    `SUPABASE_SERVICE_ROLE_KEY` llegaba a un chunk público del build de E1.
    - **D1** (`tests/e2e/local/no-service-key-in-client.spec.ts`) corre
      dentro de E1, también en la CI.
    - Comprueba el build de E1 con la clave ficticia del mock. No valida el
      runtime desplegado ni otros entornos, ni la clave real.
  - CI de `master` tras el PR #19 (run `38204349293`): 1030/1030 unitarios,
    build, E1 32/32 (con los 2 de D1) y `db-security` en verde.
  - Evidencia verificada: `PROGRESS.md`, sesión 38.
- **Alcance del cierre** (decisión del propietario, 2026-10-13; detalle en
  `docs/ROADMAP.md`, «Alcance del cierre», y `PROGRESS.md`, sesión 40):
  - se cierra con los tres criterios escritos y las subfases 3.1–3.7
    cumplidos y la documentación de cierre preparada (`PROGRESS.md`, sesión
    41). No se añadieron criterios;
  - no bloquean el cierre (Fase 8 o backlog): la paginación, señalar las
    preguntas sin responder y una confirmación al terminar. Si se
    implementan, deben funcionar sin JavaScript y respetar D7;
  - se acepta el texto actual de «Por qué encajáis» de `/explorar` (lo
    comprueba E1), mientras cumpla `ROOMLY_MASTER_SPEC.md` §10.
- **Antes de usar el producto con personas reales o de lanzarlo.** No son
  condiciones del cierre técnico y siguen sin resolver (`docs/SECURITY.md`,
  Fase 3):
  - datos de tabaco y vapeo: **REQUIERE REVISIÓN LEGAL**;
  - acceso operativo a las respuestas: el servidor las lee para calcular, y
    quien opere la base de datos podría verlas. Falta revisar quién accede
    al proyecto de Supabase y a la clave service_role, y con qué
    procedimientos;
  - Deploy Previews de Netlify: comprobar a qué proyecto de Supabase se
    conectan y si permiten registros reales.
    - Según el propietario, Auto Publishing está bloqueado y el proyecto no
      muestra variables de entorno.
    - Las variables compartidas del equipo no se han revisado.
  - el runtime de Next.js desplegado con la clave real de Supabase, sin
    validar (staging; ver «Trabajo técnico pendiente», abajo);
  - `SUPABASE_SERVICE_ROLE_KEY` solo en el servidor, cuando se prepare el
    entorno de lanzamiento (ver «Tareas operativas», abajo);
  - la política de privacidad, los términos y las demás cuestiones marcadas
    REQUIERE REVISIÓN LEGAL (ver «Pendiente de decisión humana»).
- **Trabajo técnico pendiente, con su autorización:**
  - validar el runtime completo de Next.js con la clave real en un entorno
    de staging antes del primer despliegue. Cómo y cuándo, lo decide el
    propietario;
  - las observaciones menores de la revisión de D1 (`PROGRESS.md`, sesión
    38);
  - si se añade a `cleanup.mjs` la comprobación de
    `compatibility_responses`. Hoy verifica `profiles` y
    `housing_preferences`; esa tabla cae en cascada desde `profiles`.
- **Tareas operativas (intervención o autorización expresa del
  propietario):**
  - `SUPABASE_SERVICE_ROLE_KEY` en el servidor de producción antes de
    desplegar, según `docs/SECURITY.md` y `docs/ENVIRONMENT.md`: solo en el
    servidor, nunca en `NEXT_PUBLIC_*`. Claude no la configura ni la ve.
  - `uwxb…`: rotar sus claves y pausarlo.
  - Runs nuevos contra `roomly-validation-3`: siempre con
    `apply_migrations=false`, y cada run, E2 o apertura del registro, con
    autorización explícita.
- **Fase 4 (Rooms): CERRADA (2026-11-24).** Empezó el 2026-10-13 con la
  autorización expresa del propietario. El cierre es técnico: **no** autoriza
  el lanzamiento, el despliegue ni el uso con personas reales. El propietario
  lo declaró expresamente, con fecha de cierre 2026-11-24, según el alcance
  aceptado el 2026-11-23 e integrado con el PR #35 (`9b666cd`; CI de
  `master`, run `45290318360`, en verde). Detalle: `docs/ROADMAP.md`,
  «Alcance del cierre» y «Cierre de la Fase 4», y `PROGRESS.md`, sesiones 77
  y 78. La Fase 5 no empieza sin su confirmación expresa. Fuera del cierre, y
  abiertas, como tareas posteriores: el E2 con la Fase 4 (no ejecutado), la
  inspección, la conciliación y la limpieza verificada de
  `roomly-validation-4`, `roomly-validation-3` y «C-8» (abierto). Requisitos
  previos: B1 antes de cualquier run nuevo; runtime, despliegue y 4 MiB antes
  del primer despliegue.
  - **Integración en `master` (verificada en Git el 2026-11-23; sesión 76 de
    `PROGRESS.md`).** Los PR de la Fase 4 y el hotfix ya no están «en local»:
    - PR #29, hotfix de `public_profile_previews`: merge `e18435e`
      (2026-11-04);
    - PR #26, 4.1: merge `5cfcc83` (2026-11-05);
    - PR #27, R8: merge `5843ea1` (2026-11-05);
    - PR #28, 4.2 (fotos): merge `6fe9a47` (2026-11-05);
    - PR #30, 4.3 (CRUD): merge `4eb6d6f` (2026-11-05);
    - PR #31, 4.4 (búsqueda y detalle públicos): merge `3bc7b4b`
      (2026-11-05);
    - PR #32, guarda F1 con la allow-list `roomly-validation-3`/`-4` (D2):
      merge `9ed20ed` (2026-11-08);
    - PR #33, `tests/db/19` y `tests/db/helpers.sql` adaptados a la
      restricción de Supabase que prohíbe borrar directamente en las tablas
      de Storage: merge `154a0f1` (2026-11-09). Solo cambia tests.
    - `master` (`154a0f1`) tiene 19 migraciones. **Integrar no es validar
      ni cerrar:** los criterios de aceptación de la Fase 4 se comprobaron
      después (`docs/ROADMAP.md`, «Cumplimiento de los criterios de
      aceptación (Fase 4)»), y el propietario declaró el cierre técnico, con
      fecha 2026-11-24.
  - **Validación real de la Fase 4 en `roomly-validation-4`: evidencias
    parciales.** Lo que dicen la API de GitHub Actions y los logs, leídos
    el 2026-11-23 (sin conectar con Supabase):
    - run 25 (`42127037909`, `3bc7b4b`, 2026-11-05): `failure`. La guarda
      terminó sin ejecutar ningún paso y los demás jobs se omitieron. La
      causa no se ha determinado;
    - run 26 (`42128834666`, `3bc7b4b`, 2026-11-05): `cancelled`. La guarda
      se canceló sin ejecutar ningún paso, unos 7 minutos después de empezar.
      No se sabe si estaba esperando una aprobación;
    - **run 27** (`42519140423`, `9ed20ed`, 2026-11-08): `failure`. La
      guarda verificó `roomly-validation-4` y `migrate` aplicó las 19
      migraciones y el seed en una transacción. Después, P0–P6 pasaron. La
      suite SQL falló en `19_room_images_storage.sql` («Direct deletion from
      storage tables is not allowed. Use the Storage API instead.»), y la
      transacción de ese archivo se revirtió. La api-suite, AU3/AU5 y el E2
      se omitieron. **No es una validación completa, y menos aún un E2E:**
      solo prueba la instalación limpia y P0–P6;
    - **run 28** (`44842885713`, `154a0f1`, 2026-11-21, lanzado por
      `tackiie416`): `success` en `roomly-validation-4`, con
      `apply_migrations=false`, `run_e2e_real=false` y
      `phase4_upgrade=none`. Pasaron la guarda, P0–P6, la suite SQL completa
      (cada archivo con ROLLBACK, «sin usuarios de test» al terminar), la
      api-suite 71/71 (con IMG1–IMG7 y la API de Storage real) y AU3/AU5.
      `migrate`, R8 y el E2 se omitieron: el esquema viene del run 27
      (`9ed20ed`), y entre los dos commits solo cambian tests;
    - **V1 (autorizada con D5) = run 28: confirmada el 2026-11-23** con la
      API de Actions y los logs (sesión 76 de `PROGRESS.md`). Datos del run:
      - `workflow_dispatch` de `supabase-validation.yml`, lanzado por
        `tackiie416`;
      - `master` en `154a0f1a6891a3fce8c0c23071e8fde459eed700`, con
        `run_attempt` 1;
      - la tupla autorizada coincide entera: `confirm_project` es
        `roomly-validation-4`, con `apply_migrations=false`,
        `phase4_upgrade=none`, `run_e2e_real=false` y `confirm_phase4_upgrade`
        vacío. La API no conserva los inputs del despacho: salen de los
        valores de `inputs.*` impresos en el log de la guarda;
      - cada job declara `environment: ${{ inputs.confirm_project }}`, y la
        variable `SUPABASE_VALIDATION_MARKER` del Environment valía
        `roomly-validation-4`. Ningún job quedó a la espera de una
        aprobación: todos empezaron unos 4 s después de crearse;
      - V1 ejecutada no significa la Fase 4 validada: pasaron sus jobs, pero
        `migrate` y el E2 no formaban parte de la tupla y los pendientes de
        abajo siguen abiertos. Del V1 de
        `docs/INCIDENT_PUBLIC_PROFILE_PREVIEWS.md` (otra cosa) no se dice
        nada;
    - siguen sin evidencia: el E2 con la Fase 4, la conciliación de fotos
      antes y después de las suites (ningún job del workflow la ejecuta), una
      comprobación independiente de la limpieza, el runtime completo de
      Next.js con la clave real y un despliegue (incluido el tamaño de la
      subida de 4 MiB en Vercel o Netlify). Tampoco se ha determinado el
      comportamiento de las aprobaciones del Environment (runs 21, 22, 25 y
      26);
    - `roomly-validation-3` sigue con la Fase 4 hasta la 4.1 (run 21): no hay
      evidencia de que tenga las migraciones de la 4.2 a la 4.4;
    - `docs/SUPABASE_VALIDATION.md`, `docs/ROADMAP.md` y `docs/TESTING.md`
      registran los runs 23–28 y los merges desde el PR #35 (`9b666cd`).
  - Más abajo se conserva el historial de cada subfase. Las frases «en local»
    y «sin publicar» describen el estado de entonces. El estado actual es el
    de este bloque.
  - La 4.0 (escrituras de habitaciones bloqueadas para cuentas
    desactivadas) está integrada en `master` (PR #25, `7818a15`). Se validó
    en Supabase real en el run 21 (R8, 2026-10-21; ver abajo).
  - La 4.1 (datos e integridad, sin interfaz), autorizada el 2026-10-15 con
    R1, R2 (alcance mínimo), R6, R7 (publicación) y R9, está integrada en
    `master` (PR #26, merge `5cfcc83`, 2026-11-05) y validada en Supabase
    real en el run 21 (R8):
    - migración `20261015120000`: barrio ↔ ciudad, catálogo cerrado de
      características (`lib/validation/rooms.ts`), ocupación, requisitos para
      `active` y GRANT por columnas en `rooms`;
    - migración de datos `20261016120000` (R1): los 73 barrios oficiales de
      Barcelona (© Ajuntament de Barcelona, Open Data BCN, CC BY 4.0),
      idempotente, que crea Barcelona si falta y se detiene ante barrios
      incompatibles; el seed inserta las ciudades con `on conflict`;
    - R7 sobre `status`: opción A del propietario (la propietaria lo cambia
      entre `draft`, `active`, `paused` y `rented`; `removed` es del admin),
      fijada por `tests/db/17`.
  - Siguen pendientes R3, R4 y el resto de R2. R5 y la visibilidad de R7
    están en la 4.2, integrada en `master` con el PR #28 (abajo). De R8 quedan los pendientes
    posteriores al run 21 (abajo). Cada subfase necesita su autorización
    (`docs/ROADMAP.md`, Fase 4).
  - **4.2 (fotos en Storage, limpieza de metadatos y R7): integrada en
    `master` con el PR #28 (merge `6fe9a47`, 2026-11-05).** Historial:
    reconstruida en local el 2026-10-29, en la rama `feature/phase4-2-rebuild` (desde
    `9391015`, la punta del PR #27), con commits locales **sin publicar**. La
    implementación original se perdió con el contenedor sin haberse
    publicado (`PROGRESS.md`, sesión 63).
    - Migraciones `20261024120000` (R7, `room_images` solo del servidor,
      ruta `room_id/id.webp`, 8 fotos, bucket) y `20261025120000` (bucket
      privado, L6_N2): 42 políticas, 14 triggers y 13 funciones (41 y 14
      funciones desde `20261030120000`, sesión 65, abajo);
    - `lib/services/room-images.ts` (tercer servicio con service_role, URL
      firmadas de 600 s), `lib/images/sanitize-room-image.ts` (sharp 0.35.5,
      N1 y L3) y `lib/validation/room-images.ts`;
    - R8 comprueba su llegada con la copia congelada
      `tests/supabase/phase4-final-preflight.sql`: el preflight vigente ya es
      el de la 4.2 y **fallaría contra `roomly-validation-3`**, que sigue en
      la 4.1;
    - **cierre local (sesión 64, autorizado por el propietario)**, también en
      commits locales sin publicar:
      - dependencias: sharp 0.35.5, next 16.4.3 y zod 4.6.7, entre otras;
        `npm audit` sin alertas (`docs/SECURITY.md`, «Dependencias»);
      - Server Actions `app/actions/room-images.ts` (subir y quitar fotos) y
        `app/actions/rooms.ts` (borrar una habitación), y
        `serverActions.bodySizeLimit` de 5 MB en `next.config.ts`;
      - borrado seguro de habitaciones: `lib/services/rooms.ts` y
        `removeDeletedRoomObjects`, que limpia y verifica Storage. Si quedan
        objetos, el resultado lo dice;
      - interfaz mínima: `/habitaciones/[id]/fotos`, `/habitaciones/[id]/borrar`
        y `/habitaciones/borrada`. Sin CRUD de habitaciones;
    - **endurecimiento del borrado (sesión 65, autorizado por el
      propietario)**, también en commits locales sin publicar:
      - migración `20261030120000`: los clientes ya no pueden borrar `rooms`
        (sin DELETE ni TRUNCATE, sin `rooms_delete_own`). La app borra con
        `delete_own_room` (SECURITY INVOKER, solo service_role), que
        comprueba la cuenta y la propiedad, bloquea la habitación, valida las
        rutas y las devuelve. `lib/services/rooms.ts` es el cuarto servicio
        con service_role, solo para esa función;
      - la cascada desde `profiles` y `auth.users` sigue sin limpiar Storage
        (no hay borrado de cuenta, H6): riesgo residual aceptado por el
        propietario el 2026-10-30. La conciliación la detecta, pero no borra;
      - el cuerpo real de una subida de 4 MiB, medido en local con la Server
        Action: 4 195 232 bytes. Se conserva la subida por Server Action.
        **No está comprobado en Vercel ni en Netlify**;
    - en local: `test` 1302, `test:db` 812, `test:infra` 377 y E1 41/41
      (orientativo). **Sin validar en Supabase real, con la API de Storage
      real ni en la CI**, ni en un despliegue. Era el estado de entonces:
      después pasaron la CI del PR #28 y el run 28 (IMG1–IMG7). El
      despliegue sigue sin validar;
    - publicar la rama y validarla (D2, en un proyecto aislado) necesitan la
      decisión o la autorización del propietario;
    - **publicada el 2026-10-30, con autorización** (`PROGRESS.md`, sesión
      68): rama remota `feature/phase4-2-rebuild` en `181e57f` y PR #28 en
      borrador, apilado contra `claude/phase4-r8-upgrade-tool`, con la CI en
      verde (run `41114709970`). Integrada después (PR #28, `6fe9a47`). Su
      validación real es parcial (bloque de integración, arriba).
  - **4.3 (CRUD de habitaciones propias): integrada en `master` con el PR
    #30 (merge `4eb6d6f`, 2026-11-05).** Historial: en local en la sesión
    68, en la rama `feature/phase4-3-rooms-crud`, apilada sobre la 4.2:
    - `/habitaciones`, `/habitaciones/nueva` y `/habitaciones/[id]/editar`:
      crear en borrador, listar, editar y cambiar el estado según R7 (opción
      A), integrado con las fotos y el borrado. Funciona sin JavaScript;
    - con el cliente del usuario, sin service_role ni migraciones (D17 sin
      cambios). A un admin, una habitación ajena le da 404;
    - ubicación solo con ciudad y barrio (R2), con la atribución de los
      barrios (R1) en esas pantallas y, desde la sesión 69, también en el
      onboarding y en `/preferencias` (y en `/explorar` desde la sesión 70,
      cuando alguna tarjeta muestra zonas): un único componente
      (`components/rooms/neighborhoods-attribution.tsx`) con la procedencia
      verificada en datos.gob.es (conjunto «Unidades administrativas de la
      ciudad de Barcelona», recurso `BarcelonaCiutat_Barris.json`, CC BY
      4.0; `docs/DATABASE.md`);
    - en local: `test` 1412, `test:db` 812, `test:infra` 377 y E1 47/47
      (orientativo). Sin validar en Supabase real ni en la CI (era el
      estado de entonces: después pasaron la CI del PR #30 y el run 28, que
      no prueba la interfaz del CRUD en un navegador real);
    - fuera de alcance: búsqueda, filtros, detalle público (R3, R4) y
      moderación (la búsqueda y el detalle llegan en la 4.4, abajo).
  - **4.4 (búsqueda y detalle públicos): integrada en `master` con el PR
    #31 (merge `3bc7b4b`, 2026-11-05).** Historial: en local en la sesión
    71, en la rama `feature/phase4-4-public-search` (apilada sobre la 4.3,
    desde `ce803ae`). R3 y R4 decididos por el propietario el 2026-10-31:
    - **hallazgo grave corregido en local:** anon y authenticated tenían
      todos los privilegios sobre la vista actualizable
      `public_profile_previews`, y con ellos se escribía en `profiles` sin
      RLS (un usuario se ponía `role = 'admin'`). Viene de la Fase 0, está en
      `master` y, previsiblemente, en los proyectos reales. Lo corrige
      `20261031120100` (anon y PUBLIC sin nada; authenticated solo SELECT);
      aplicarlo en real necesita autorización (`docs/SECURITY.md`, «Fase
      4.4»);
    - `20261031120100` también deja a anon solo SELECT de 20 columnas de
      `rooms` (sin `owner_id`, `approx_*`, `status`, `deleted_at` ni
      fechas internas) y divide `room_images_select` en `_public` (R7) y
      `_own`: 42 políticas;
    - `20261031120000`: `rooms.published_at` con el trigger
      `trg_rooms_published_at` (fecha nueva al publicar o re-publicar; las
      ediciones no la cambian; las activas históricas, con `created_at`),
      `chk_rooms_published_at` e índice parcial. 15 triggers y 15 funciones;
    - `/[city]/habitaciones` y `/[city]/habitaciones/[id]`: sin sesión, sin
      identidad de la propietaria, filtros GET sin JavaScript, cuatro órdenes
      (más recientes, precio ascendente y descendente, disponibilidad), cursor
      de 20 + 1, 404 indistinguible, dinámicas (sin ISR) y `noindex` en las
      variantes. Leen siempre con `createPublicClient()` (anon, sin sesión),
      también con sesión: la propietaria y el admin no ven borradores;
    - `lib/services/room-search.ts` sin service_role: las fotos las firma
      `room-images.ts` (`listRoomCovers`, `listRoomImages`) después de que el
      visitante las lea;
    - en local: `test` 1536, `test:db` 886, `test:infra` 401 y E1 55/55
      (orientativo). **Sin validar en Supabase real, en la CI ni en un
      despliegue**; el E2 no la cubre. Era el estado de entonces: después
      pasaron la CI del PR #31 y el run 28 (suite SQL con `tests/db/22` y
      `23`). El despliegue y el E2 siguen sin validar;
    - las dos migraciones no tocan las copias congeladas de R8 (D3) ni sus
      pins; su validación en real seguirá D2, con autorización.
  - R8 (decisión del 2026-10-17: antes de decidir el merge del PR #26): la
    herramienta `tests/supabase/phase4-upgrade.sh` (entrada `phase4_upgrade`
    del workflow, `dry_run` y `apply`), probada en local, se ejecutó contra
    `roomly-validation-3`:
    - **run 20** (`39176175018`, 2026-10-18): `dry_run`, terminado en
      ROLLBACK, sin efectos;
    - **run 21** (`39521485133`, `a8e5028`, 2026-10-21), lanzado por el
      propietario: `apply`, «apply correcto». Las tres migraciones de la
      Fase 4 están aplicadas. Después, en verde: el preflight, la suite SQL
      `01`–`18`, la api-suite 62/62 (RO1–RO9 contra la 4.1) y AU3/AU5.
      `migrate` y el E2 se omitieron: **el E2 no está validado con la Fase
      4**;
    - pendiente: no hubo ninguna aprobación del Environment, aunque D4 las
      preveía (causa sin determinar; hay que revisarlo antes de cualquier
      otro run). La limpieza no tiene una comprobación independiente. Los PR
      #26 y #27 ya están integrados (`5cfcc83` y `5843ea1`, 2026-11-05). La
      congelación de D3 sigue vigente;
    - desde esos merges, `master` lleva ventaja a `roomly-validation-3`, que
      no tiene evidencia de las migraciones de la 4.2 a la 4.4. Cada run,
      `dry_run` o `apply`, necesita autorización explícita
      (`docs/SUPABASE_VALIDATION.md`, «Resultado: run 21»).
- **Hotfix de seguridad `public_profile_previews` (2026-10-31): integrado en
  `master` con el PR #29 (merge `e18435e`, 2026-11-04)**, desde la rama
  `hotfix/public-profile-previews-write-lockdown`: migración `20261014120000`
  (`d76220c`) y, en la sesión 73, guardas generales de vistas, propuesta de
  privilegios por defecto sin aplicar y runbook del incidente revisado
  (`docs/INCIDENT_PUBLIC_PROFILE_PREVIEWS.md`).
  - Se propagó a las ramas de la Fase 4 antes de sus merges (`ffb03d4`,
    `fd88531`, `d6fdf48`, `ed341c2` y `38dffb1`).
  - Contención (sesiones 74 y 75, ejecutada por el propietario a mano): en
    los dos proyectos de validación activos se aplicó `20261014120000` y la
    verificación del runbook dio correcto. El proyecto histórico de la Fase
    1 sigue pausado, sin inspeccionar ni corregir. **No puede descartarse
    una explotación anterior.** El inventario está des-identificado a
    propósito (sesión 75): no añadas qué proyecto está en cada estado. No
    digas que un proyecto está a salvo sin haberlo verificado.
  - En `roomly-validation-4`, el run 28 pasó PR10b (un usuario no se pone
    `role = 'admin'` ni borra perfiles por la vista).
  - En `master`, los tests ya esperan el rechazo: PV8 en `tests/db/13` y la
    lectura de la vista en `tests/db/23` (42501). Desde el PR #35
    (`9b666cd`), esa sección de `docs/TESTING.md` se titula «Ajustes al
    integrar la Fase 4.4 (aplicados en `master`)».
- **Fase 5 (Interest): EMPEZADA el 2026-11-25** con la autorización expresa
  del propietario. La 5.1 («Me interesa» y match mutuo) está implementada en
  la rama `claude/project-thread-1vffj7`, **sin merge y sin validar en
  Supabase real** (`PROGRESS.md`, sesión 80; `docs/ROADMAP.md`, Fase 5):
  - migración `20261126120000`: `interests` y `matches` sin escritura de
    clientes (40 políticas), triggers de integridad también para
    service_role y `record_interest`/`withdraw_interest` (EXECUTE solo de
    service_role). No reabras la escritura de clientes;
  - `/explorar` con «Me interesa» y la página `/matches`, sin JavaScript;
  - 5.2 (sesión 81, rama `claude/fase5-2-ver-perfil`, apilada sobre la 5.1):
    «Ver perfil» en `/explorar/<id>` (solo si quien mira vería a esa persona
    en `/explorar` o hay match; si no, 404 indistinguible), sin migraciones
    ni servicio nuevo con service_role. No le añadas campos sin decisión:
    nunca el email, la fecha de nacimiento ni los presupuestos exactos;
  - pendientes de decisión: favoritos.
  - PR #38 y #39 integrados en `master` (`7a2101b` y `6bb12e0`, CI en verde).
- **Fase 6 (Chat): EMPEZADA el 2026-11-26** (sesión 82, rama
  `claude/project-thread-1vffj7`, sin merge y sin validar en Supabase real):
  migración `20261127120000` (una conversación por match, abierta y cerrada
  por triggers; mensajes con GRANT por columnas, `client_token` y
  `trg_messages_integrity` para todos los roles; `undo_match` y
  `room_interest_owner`, solo service_role), `/mensajes`, deshacer match e
  interés por habitación (identidad solo en `/matches`). `chat.ts` no usa
  service_role; no se lo des. Preflight: 21 triggers y 25 funciones.
  Pendientes: la retención de mensajes. Aplicar la migración en un proyecto real necesita autorización; hasta entonces el preflight vigente
    falla contra `roomly-validation-4`.
  - Sesión 83 (rama `claude/fase6-bloqueo-reportes`, apilada sobre la de la
    sesión 82, sin merge ni validación real): migración `20261128120000`
    (`user_blocks`, `interest_log`, límites de intereses por registro,
    integridad de `reports`, `admin_action_logs` solo de añadir y purgas
    preparadas sin uso), bloquear/desbloquear (`/ajustes/bloqueos`), reportar
    (`/reportar/<id>`) y `/admin/reportes`. `reports.ts` no usa
    service_role; no se lo des. La persona bloqueada nunca puede leer quién
    la bloqueó: no abras la lectura de `user_blocks`. Preflight: 20 tablas,
    42 políticas, 25 triggers y 33 funciones. Diseño de borrado y
    conservación, sin decidir: `docs/PRIVACY_RETENTION.md`. No ejecutes las
    purgas ni las programes sin autorización.
  - Integradas en `master` el 2026-11-27 con autorización: PR #40 (sesiones
    80–82, merge `7ec6a61`) y PR #41 (sesión 83, merge `ada4833`), con la CI
    en verde. Siguen sin validar en Supabase real.
- **Fase 7 (Admin): EMPEZADA el 2026-11-27** con la autorización expresa del
  propietario (sesión 84, rama `claude/project-thread-5tguj4`, sin merge y
  sin validar en Supabase real; `docs/SECURITY.md`, «Fase 7 —
  Administración»):
  - migración `20261129120000`: las políticas de admin son solo de lectura
    (`*_admin_select`) y toda moderación pasa por diez funciones `admin_*`
    (SECURITY DEFINER, `is_admin()`, registro en la misma transacción,
    EXECUTE solo de authenticated). `admin_action_logs` es inmutable para
    todos los roles. No devuelvas a un admin la escritura directa ni
    escribas el registro desde la app;
  - `lib/services/admin.ts` **no usa service_role**; no se lo des;
  - panel `/admin/{usuarios,habitaciones,reportes,metricas}`, sin
    JavaScript, con motivo y confirmación en el servidor;
  - un admin no se suspende a sí mismo ni a otro admin. Preflight: 27
    triggers y 47 funciones;
  - integrada en `master` el 2026-11-27 con autorización (PR #42, merge
    `b3860f3`) junto con reportar un anuncio (PR #43, merge `5aad7f3`). Sin
    aplicar en Supabase real;
  - sesión 85 (decisión del propietario del 2026-11-27): la auditoría se
    mantiene íntegra e inmutable, pero haber actuado como admin no bloquea
    el borrado de la cuenta. `20261130120000` quita las FK de
    `admin_action_logs.admin_id` y `reports.resolved_by` (el UUID queda como
    seudónimo) y el INSERT/UPDATE de service_role en el registro. No
    vuelvas a hacerlas FK ni uses `set null`/`cascade` sobre la auditoría.
- **Descargar mis datos** (sesión 86, integrada con el PR #44, `59e6054`):
  `GET /ajustes/mis-datos` y `lib/services/data-export.ts`, solo con el
  cliente del usuario. No le des service_role ni le añadas datos o ids de
  otras personas, notas de moderación ni `room_addresses`
  (`docs/PRIVACY_RETENTION.md`, punto 2). Desde la sesión 87 (sin merge) los
  mensajes propios salen con `rpc("export_own_messages")`, también de chats
  cerrados; no leas `messages` directamente ni devuelvas mensajes ajenos.
- **Eliminar la cuenta** (sesión 87, rama `claude/project-thread-5tguj4`, sin
  merge y **sin aplicar en Supabase real**; criterios provisionales del
  propietario del 2026-11-28, puntos legales en
  `docs/PRIVACY_RETENTION.md`, sección 3): migración `20261201120000`,
  `/ajustes/eliminar-cuenta` y `lib/services/account-deletion.ts`. Orden
  fijo: solicitud y desactivación → Storage → `delete_account_data` →
  `auth.admin.deleteUser` → completar. No cambies el orden ni borres filas
  antes de vaciar Storage. `reports` ya no tiene FK de persona ni de
  habitación (los reportes se conservan con el UUID como seudónimo): no las
  vuelvas a añadir ni uses cascadas sobre ellos. Preflight: 21 tablas, 43
  políticas, 27 triggers y 51 funciones.
- **Cuentas suspendidas** (sesión 88, rama `claude/project-thread-5tguj4`,
  sin merge y sin aplicar en real): `20261202120000`. Una cuenta suspendida
  puede eliminarse; con una eliminación pendiente, `admin_reactivate_user` se
  niega. No conviertas la suspensión en una barrera para eliminar la cuenta.
  Con el registro cerrado, el login responde igual con y sin cuenta
  (`isSignupClosedError`): no reveles qué emails están registrados.
- **Herramientas de staging** (sesión 88, solo en local):
  `scripts/staging/` (guarda con la marca `roomly-staging` y
  `STAGING_CONFIRM`, migraciones con dry run, preflight y datos ficticios),
  probadas por `scripts/staging/staging-selftest.sh` en `test:infra`. Nunca
  ejecutadas contra un proyecto real; hacerlo necesita autorización.
- **Deploy Previews de Netlify** (sesión 89): no son públicos (Team
  protection), pero su backend no está demostrado
  (`docs/NETLIFY_PREVIEWS.md`). La propuesta para desactivarlos o aislarlos
  está en `docs/netlify/netlify.toml.proposed`. Sesión 90: el propietario
  adoptó la opción A (2026-11-29) y `netlify.toml` de la raíz hace fallar los
  previews y las branch deploys sin tocar producción; el ajuste del panel lo
  hace el propietario. No digas que están desactivados en el panel sin su
  confirmación, ni los reactives sin un Supabase solo para previews.
  `check:deploy-config` tiene `--target=preview` y `--target=auto`.
- **Sesión 91** (integrada con el PR #49, `80a6af1`): el proxy
  redirige (303) a `/habitaciones/<id>/fotos?error=foto-demasiado-grande` un
  envío sin JavaScript de más de 5 MB, que Next.js respondía con un 500 en
  blanco (`lib/uploads/oversized-upload.ts`); `overflow-wrap: anywhere` en
  `body` para textos de usuario sin espacios; `scripts/staging/run.sh` (lo
  que escribe exige `STAGING_WRITE_CONFIRM`) y `seed-demo.sh --verify`;
  `check:deploy-config` separa staging y producción por ref;
  `npm run check:netlify-config`. Nada se ha ejecutado contra un proyecto
  real.
- **Sesión 92**: PR #49 integrado (`80a6af1`). `STAGING_WRITE_CONFIRM` la
  exigen los scripts que escriben, no solo `run.sh`; `run.sh rls` y
  `run.sh reconcile`; runbook del primer staging en
  `docs/STAGING_RUNBOOK.md`. Nunca ejecutado contra un proyecto real. No
  quites la confirmación de los scripts ni la dejes solo en `run.sh`.
- **Sesión 93**: PR #50 integrado (`55bce8f`). Escribir en staging y
  `run.sh check-config` exigen también `DEPLOY_STAGING_SUPABASE_REF`; no lo
  vuelvas opcional. Checklist del propietario:
  `docs/STAGING_OWNER_CHECKLIST.md`. Nada ejecutado contra un proyecto real.
  Tras el PR #51 (`d2976bd`): la guarda exige ese ref en **toda** conexión y
  el preflight y `--verify` van en sesión de solo lectura. Primera conexión
  paso a paso: `docs/STAGING_RUNBOOK.md` §5 (sin escribir; la escritura
  necesita otra autorización).
- **Sesión 95** (rama `claude/project-thread-kxh886`, sin merge):
  `20261203120000` retira `messages` de `supabase_realtime`, que
  `20261127120000` añadía en todo proyecto de Supabase. Son 27 migraciones.
  No vuelvas a publicar tablas en Realtime sin una decisión explícita, una
  migración nueva y la RLS probada con Realtime: `NEXT_PUBLIC_CHAT_REALTIME`
  no protege nada. El dry run de staging del 2026-12-04 (26 migraciones) no
  vale para escribir: hay que repetir los pasos 6 y 7.
- **Sesión 96** (PR #57, `5f7582c`): primer staging real. El propietario
  ejecutó desde su Windows los pasos 1–12 del runbook: 27 migraciones y seed
  aplicados (`a15124c`), P0–P6, la suite SQL `01`–`34` y la conciliación en
  verde (`5f7582c`). `tests/db/31` ya no borra directamente en Storage, y
  `db-tests-storage-delete-static.test.ts` lo vigila: no vuelvas a hacer un
  DELETE directo en `storage.*` en `tests/db`. Pasos 13–14 (seed de demostración) también hechos. Pendiente: §7–§9;
  despliegue y runtime sin validar. Evidencias: `PROGRESS.md`, sesión 96.
- **Sesiones 97–99**: smoke §7 6/6 y Grupos A y B de §8 en verde en
  staging, ejecutados por el propietario (`PROGRESS.md`).
- **Sesión 100** (rama `claude/ux-fase1`, sin merge): lote UX, fase 1.
  `color-scheme` y tokens `--danger`/`--accent-foreground` (contraste AA en
  los dos temas; no uses `text-white` sobre `--accent` ni rojos sueltos), axe
  también en modo oscuro, fechas de mudanza no anteriores a hoy, buscador de
  barrios (mejora progresiva, sin `name`), botón de Google retirado y un
  perfil completo vuelve a `/explorar` (`SIGNED_IN_HOME_PATH`), no a la
  portada. Pendiente de decisión: UX-2, «Otros» de barrios, FEAT-1, UX-5, UX-6.
- **Sesión 101** (rama `claude/qa-o1-staging`, sin commit): rediseño en tema
  claro único (sustituye al modo oscuro de la sesión 100, por decisión del
  propietario), tokens de marca en `app/globals.css` y `buttonClasses`. Los
  enlaces a páginas dinámicas desde la cabecera o la portada llevan
  `prefetch={false}` (si no, cada vista consulta Supabase; lo vigila
  `shell.test.tsx`). Sin `scroll-behavior: smooth`. Enter en el buscador de
  barrios ya no envía el formulario. QA: `docs/QA_UX_SESION_101.md`.
- **Sesión 102** (integrada con el PR #63, `7dcac77`): O1. El
  proxy reenvía a `/callback` cualquier GET con `?code=` (o `?error_code=`)
  fuera de `/callback`, copiando solo ese parámetro
  (`lib/auth/stray-auth-code.ts`), y `sanitizeNext` quita `code`, `error`,
  `error_code` y `error_description` de `next`. No canjees códigos en otro
  sitio que no sea `/callback`, no copies otros parámetros al reenviar ni
  registres el código. Sin validar en staging real.
- **Sesión 103** (rama `claude/rediseno-estilo-app`, sin merge): rediseño de
  estilo app juvenil, tema claro (crema, tinta, violeta, coral para buscar y
  lima de marcador; contraste en `app/globals.css`). Mascota propia «Roomy»
  (`components/brand/mascot.tsx`, siempre `aria-hidden`) y logotipo con las
  «oo» como ojos (`components/brand/logo.tsx`, nombre en `sr-only`). Clases
  `.display`, `.marker`, `.marquee`, `.float`, `.glow`; con «reducir
  movimiento» las animaciones infinitas se paran. Inspirado en convenciones de
  apps para estudiantes: no copies marca, ilustraciones ni textos de nadie. El
  móvil de la portada es un ejemplo y lo dice.
- **Sesión 105** (rama `claude/perfil-red-social`, apilada sobre las sesiones
  103 y 104, sin merge ni aplicar en real): `profiles.instagram_handle`
  (`20261213120000`), visible en «Ver perfil» por decisión del propietario.
  Solo el usuario (CHECK); el enlace lo construye la página hacia
  instagram.com. No guardes URLs ni otros dominios. Si añades otro campo
  identificativo a `profiles`, vacíalo también en `delete_account_data`.
- **Sesión 106** (rama `claude/test-pantalla-completa`, apilada, sin merge):
  `/test` a pantalla completa (capa fija con `scroll-snap`, una pregunta por
  pantalla; sigue siendo un único formulario que funciona sin JavaScript) y
  barra inferior con emoji en el móvil (`AppNavLinks` `dock`/`chips`). En
  `/test` la capa tapa la navegación: se sale con «✕».
- **Sesión 107** (rama `claude/dinamismo-sonido`, sin merge): capa de
  interacción (`components/fx/*`, `lib/fx/sound.ts`): `data-reveal`,
  `data-tilt`, `data-parallax` y `data-sfx`, sonidos de Web Audio
  silenciables y `Celebrate` en el match y en el test. Todo decorativo y como
  mejora progresiva: nunca ocultes contenido sin `html.js`, ni hagas sonar
  nada sin un gesto del usuario o sin respetar el silencio.
- **Sesión 109** (rama `claude/formularios-animados`, sin merge):
  formularios vivos con CSS global y `PageTitle` (mascota y titular con el
  mismo texto). Cualquier animación que se reproduzca al cargar o que pueda
  coincidir con un clic va bajo `html.js`: sin JavaScript, Playwright (y los
  usuarios) necesitan elementos quietos.
- **Sesión 111** (rama `claude/rediseno-premium`, sin merge): sin emojis de
  teclado en `app/` ni `components/` (iconos propios de
  `components/ui/icon.tsx`; lo vigila `design-system-static.test.tsx`),
  onboarding guiado (`OnboardingShell`) y validación en tiempo real
  (`useLiveValidation`) solo como mejora progresiva: la regla real es la del
  servidor. No uses fotos de bancos de imágenes: sin foto, `NeighborhoodCover`.
- **Sesión 115** (rama `claude/app-social`, sin merge): Matches, Explorar y
  Ajustes con el kit `components/social/social-ui.tsx`. Avatar de iniciales,
  nunca fotos inventadas. La atribución de los barrios ya no va bajo las
  tarjetas de `/explorar`: vive en `/creditos`, enlazada desde el pie global
  (`components/site-footer.tsx`). No la quites de `/creditos` ni de los
  formularios del catálogo. Sin `loading.tsx` en páginas con guard: rompería
  sus 307.
- **Staging** (sesión 87, preparación sin ejecutar): `docs/STAGING.md`,
  `npm run check:deploy-config` y `npm run test:smoke`. No conectes ni
  modifiques Netlify, Vercel ni Supabase sin autorización.
- **Diferido por decisión del usuario**: Google OAuth y Apple OAuth.
- Antes de hacer nada, ejecuta `git status` y compáralo con `PROGRESS.md`
  — no asumas que un commit existe porque el código existe en disco.

Detalle exacto, sin adornar: `PROGRESS.md` (última entrada) y
`docs/ROADMAP.md`. `HANDOFF.md` es histórico.

## Cómo verificar antes de afirmar que algo funciona

Esto no es una formalidad — ya pasó una vez en este proyecto:
`types/database.ts` compilaba sin quejarse hasta que se usaba de verdad,
y entonces `tsc` señaló un error real (faltaba el campo `Relationships`
que exige `@supabase/postgrest-js`, y sin él las queries resolvían a
`never` en vez de fallar donde debían). La lección: **"no da error" no es
lo mismo que "funciona".**

Antes de decir que algo está listo:

1. Ejecuta el comando de verdad (`lint`, `typecheck`, `test`, `build`,
   `test:e2e`) — no lo des por hecho por analogía con código parecido.
2. Si algo falla, lee el error completo antes de suponer la causa. Si el
   error viene de una librería (Supabase, Next.js...), busca primero en
   `node_modules/<paquete>` el código o la documentación real instalada
   — es más fiable que la memoria de entrenamiento, sobre todo para
   versiones recientes (ej.: Next.js 16 renombró `middleware` a `proxy`,
   un cambio posterior a muchos conocimientos previos).
3. No se puede verificar contra Supabase/Playwright real sin red — dilo
   explícitamente en vez de asumir que "debería funcionar".
4. Nunca digas "todo funciona" sin haber ejecutado la comprobación. Si no
   se pudo ejecutar, di exactamente por qué.

## Stack

- **Frontend/Backend**: Next.js 16 + TypeScript (App Router), Server
  Actions como capa de transporte, nunca de lógica de negocio.
- **UI**: Tailwind CSS v4 (config vía `@theme` en `app/globals.css`, sin
  `tailwind.config.js`).
- **DB/Auth/Storage/Realtime**: Supabase (PostgreSQL + RLS), vía
  `@supabase/ssr` (browser/server) y `@supabase/supabase-js` (admin).
- **Validación**: Zod en todo input de Server Action/Route Handler —
  nunca confiar solo en validación de cliente. Ver `lib/env.ts` para el
  patrón de validación perezosa de variables de entorno.
- **Mapas**: Mapbox (recomendado sobre Google Maps por coste — solo
  necesitamos pines aproximados, no búsqueda de negocios; confirmar con
  el usuario, no bloqueante).
- **Email**: Resend.
- **Analítica**: PostHog (región EU), captura cliente + servidor.
- **Pagos**: Stripe — no se integra hasta que exista demanda real.
- **Testing**: Vitest (unit/integración) + Playwright (E2E).
- **Calidad de código**: ESLint (`eslint-config-next` + `eslint-config-prettier`)
  + Prettier (`.prettierrc.json`).
- **Hosting**: Vercel.
- **Mobile (futuro, no MVP)**: React Native + Expo, reutilizando
  `lib/services/*` vía una API REST fina (`app/api/v1/*`) que se añade
  cuando haga falta — nunca antes.

## Estructura

Árbol completo y razonamiento en `docs/ARCHITECTURE.md`. Regla de oro:
**Server Actions delgadas → `lib/services/*` con la lógica real →
`lib/supabase/*` para acceso a datos.** Nunca lógica de negocio dentro de
un archivo de `app/actions/` (esa carpeta existe en el esqueleto; los
primeros servicios reales son `lib/services/{profile,housing-preferences}.ts`,
de la Fase 2.1).

Rutas de usuario (`app/(marketing)`, `app/(auth)`, `app/(app)`...) en
español, para que coincidan con las URLs de SEO. Código interno (`lib/`,
`components/`, nombres de archivo) en inglés.

## Comandos (reales, en `package.json`)

```
npm run dev          # servidor de desarrollo
npm run build         # build de producción
npm run start          # servir el build
npm run lint            # ESLint
npm run typecheck        # tsc --noEmit
npm run test               # Vitest, una vez
npm run test:watch          # Vitest, modo watch
npm run test:coverage:matching # cobertura V8 de lib/matching/ con los tests unitarios (sin umbral; ver docs/TESTING.md)
npm run test:db              # tests de seguridad/RLS contra PostgreSQL local (ver docs/TESTING.md)
npm run test:supabase         # validación contra el Supabase de validación (solo vía workflow manual, ver docs/SUPABASE_VALIDATION.md)
npm run test:e2e              # E1: Playwright contra el Supabase simulado (necesita `npx playwright install chromium`)
npm run test:e2e:real         # E2: alta real contra roomly-validation-3 (solo desde el workflow manual)
npm run check:deploy-config   # comprueba las variables de un despliegue sin conectarse (docs/STAGING.md)
npm run check:netlify-config  # la opción A de Netlify sigue activa en el repositorio (docs/NETLIFY_PREVIEWS.md §5)
npm run test:smoke            # smoke tests de solo lectura contra SMOKE_BASE_URL (docs/STAGING.md)
npm run test:infra            # auto-tests de guarda, runner SQL, preflight, actualización, R8, conciliación de fotos (4.2), verificación de la limpieza, propuesta de privilegios por defecto y runbook del incidente, contra PostgreSQL local
npm run format                  # Prettier --write
npm run format:check             # Prettier --check
```

## Reglas de desarrollo

1. **Nunca** lógica de negocio en un Server Action — solo orquestación
   fina que llama a `lib/services/*`.
2. **Nunca** `SELECT *` donde pueda haber una columna sensible (sobre todo
   `room_addresses.address_exact`) — proyectar columnas explícitamente.
3. **Nunca** confiar solo en RLS ni solo en validación de cliente — las
   dos capas, siempre. Para columnas especialmente sensibles
   (`profiles.role`, `conversation_participants.conversation_id`), RLS
   tampoco basta sola — ver la corrección de escalado de privilegios en
   `docs/SECURITY.md` antes de tocar cualquier política `UPDATE`.
4. **Nunca** N+1: listados con relaciones usan `select` anidado de
   Supabase o un join explícito, nunca un fetch dentro de un bucle.
5. **Nunca** commitear `.env*` (ya está en `.gitignore`) ni exponer
   `SUPABASE_SERVICE_ROLE_KEY` al cliente — `lib/supabase/admin.ts` usa
   `import "server-only"` precisamente para que esto falle en build si
   alguien se equivoca.
6. El algoritmo de matching vive en `lib/matching/score.ts` como función
   pura — nunca en SQL/triggers, nunca llamando a un LLM.
7. Antes de tocar el esquema de base de datos, leer `docs/DATABASE.md`
   completo, no solo el SQL — el razonamiento importa tanto como el
   resultado.
8. No pasar a la siguiente fase del roadmap si la anterior tiene tests
   rotos o pasos de su checklist sin cerrar. Un punto de la lista
   «Pendiente» de una fase que el propietario clasifique como no bloqueante
   no impide el cierre por aparecer en esa lista (Fase 3: `docs/ROADMAP.md`,
   «Alcance del cierre»).
9. Nada de microservicios, colas, Kubernetes, ni bases de datos
   adicionales sin que aparezca una razón de negocio concreta — no
   "por si acaso".
10. Si algo escrito por una sesión anterior parece incompleto o
    inconsistente con la documentación, investígalo — no lo des por
    bueno ni lo "arregles" silenciosamente sin dejar rastro en
    `PROGRESS.md`.

## Git — reglas explícitas

- Historial real, no lo reescribas: nunca `git push --force`, nunca
  `git reset --hard` sobre commits ya hechos, nunca borrar ramas.
- Antes de cualquier commit: `git status`, `git diff` completo, y
  comprobación explícita de que no hay secretos (`.env*`, claves,
  tokens) en lo que se va a commitear.
- Commits pequeños y descriptivos, en español, seleccionando este
  proyecto ya lo ha hecho así (ver `git log`) — sigue el mismo estilo.
- No hagas `git push` salvo que el usuario lo pida explícitamente.
- Antes de cualquier acción destructiva (borrar archivos en bloque,
  reescribir migraciones ya commiteadas, etc.), pide confirmación
  explícita en vez de asumir.

## Cómo trabajar por fases

Cada fase de `docs/ROADMAP.md`: objetivo → criterios de aceptación →
implementar → testear de verdad (no solo escribir el test) → documentar
(`PROGRESS.md`, y `ROADMAP.md`/`TESTING.md`/`SECURITY.md`/`ENVIRONMENT.md`
si algo relevante cambió) → revisar `git diff` → commit. No avances
automáticamente a la siguiente fase — para y espera confirmación,
incluso si técnicamente "podrías" seguir.

## Prioridades ante conflicto

Seguridad y bugs críticos → flujo principal del producto → experiencia de
usuario → funcionalidad nueva. Ante la duda entre "más simple" y "más
preparado para el futuro", elige más simple — el propio historial de este
proyecto tiene varios ejemplos de tablas/columnas que se quitaron por
sobreingeniería (`docs/DATABASE.md`, "Revisión crítica").

## Seguridad (resumen — detalle en `docs/SECURITY.md`)

- RLS activada en **todas** las tablas de `public`, incluidas las de
  referencia (con política de lectura abierta explícita, no por omisión).
- `profiles`: cada usuario lee solo su perfil y un admin activo todos (Fase
  2.9, H4: se eliminó `profiles_select_authenticated`; sustituye a la regla
  de Fase 0 «`profiles` completo requiere sesión»). No reabras la lectura de
  perfiles ajenos.
  - Hasta el hotfix de abajo, los datos públicos de otros usuarios salían de
    la vista `public_profile_previews` (id/nombre/avatar/rol); la sesión 71
    (`20261031120100`, 4.4 en local) ya le había quitado a anon y PUBLIC todo
    privilegio y dejado a authenticated solo el SELECT. **Ya no es
    una vía autorizada:** desde el hotfix ningún cliente la lee, así que hoy
    no hay ninguna vía de cliente para datos de otras personas. Cómo darlos
    en el futuro (Fase 5, `/[ciudad]/companeros-de-piso`) lo decide el
    propietario, con otro objeto que cumpla la regla de vistas, nunca
    reabriendo esta.
  - **Hotfix `20261014120000` (2026-10-31, en local):** la vista es
    `security_invoker = false` y actualizable, y por ella se escribía en
    `profiles` sin RLS. PUBLIC, anon y authenticated ya no tienen ningún
    privilegio sobre ella. **Nunca** se los devuelvas ni vuelvas a crear la
    vista sin una decisión de seguridad explícita
    (`tests/unit/public-profile-previews-lockdown.test.ts`,
    `docs/SECURITY.md`).
- **Vistas (sesión 73):** toda vista nueva de `public` es
  `security_invoker = true`, revoca todo a PUBLIC, anon y authenticated en su
  misma migración y concede después solo lectura explícita. Nunca escritura
  de clientes sobre una vista, aunque la RLS la frenara; las vistas
  materializadas, sin privilegios de clientes. Las excepciones necesitan una
  decisión de seguridad documentada (`VIEW_EXCEPTIONS` en
  `tests/unit/views-security-static.test.ts`). Lo comprueban
  `tests/db/25_views_security.sql` y P5 del preflight (privilegios
  efectivos) y el test estático (heurístico: no ve SQL dinámico).
- **Objetos nuevos con GRANT explícito:** no cuentes con los privilegios por
  defecto de Supabase. Restringirlos es una propuesta probada en local y
  **sin aplicar** (`tests/supabase/default-privileges-proposal.sql`);
  convertirla en migración necesita la autorización del propietario.
- Dirección exacta de habitación aislada en `room_addresses`, solo
  legible por el propietario.
- `matches`/`conversations`/`conversation_participants` no aceptan INSERT
  de cliente — se crean solo desde el servidor.
- `compatibility_responses` (Fase 3.1): `authenticated` solo **lee** su
  fila; no tiene INSERT, UPDATE ni DELETE, y `anon` no tiene nada.
  - Solo escribe el servidor (`lib/services/compatibility.ts`, service_role),
    tras validar con Zod contra el cuestionario en código.
  - El trigger `trg_compatibility_responses_integrity` aplica S1–S6 y el
    bloqueo de cuentas eliminadas **también a service_role**: el bloqueo
    RLS de cuentas eliminadas no le afecta, por BYPASSRLS.
  - No reabras la escritura de `authenticated`.
- **service_role solo en seis servicios** (desde la sesión 87, también
  `lib/services/account-deletion.ts`: solo sus tres rpc y
  `auth.admin.deleteUser`) (Fase 3, D17; ampliada en la 4.2,
  en la sesión 65 y en la Fase 5.1): `lib/services/matching.ts` (lectura cruzada de
  candidatos, columnas explícitas, `CandidateDTO` con lista blanca, y desde
  la sesión 83 los bloqueos de quien mira, en los dos sentidos),
  `lib/services/compatibility.ts` (escritura del test), desde la 4.2
  `lib/services/room-images.ts` (escritura de fotos en Storage y en
  `room_images`, y firma de URL de las filas que el usuario acaba de leer) y,
  desde la sesión 65, `lib/services/rooms.ts` (solo
  `rpc("delete_own_room")`, después de comprobar la sesión, la cuenta y la
  propiedad con el cliente del usuario) y, desde la Fase 5.1,
  `lib/services/interests.ts` (solo `rpc("record_interest")`,
  `rpc("withdraw_interest")`, desde la Fase 6 `rpc("undo_match")` y
  `rpc("room_interest_owner")`, y desde la sesión 83 `rpc("block_user")` y
  `rpc("unblock_user")`, después de comprobar con `evaluateCounterparts`
  que la otra persona saldría en `/explorar`).
  - `tests/unit/admin-client-usage.test.ts` falla si otro archivo lo usa.
  - El estado propio se lee siempre con el cliente del usuario.
  - Las respuestas y `categoryScores` nunca salen del servidor.
- `profiles.role` y `conversation_participants.conversation_id` están
  fuera del privilegio `UPDATE` del rol `authenticated` a nivel de
  `GRANT`/`REVOKE` (no solo RLS) — corrección de un escalado de
  privilegios real encontrado en revisión. No lo reviertas sin entender
  por qué existe. Desde `20260926120000_security_fixes.sql`, `role` y
  `deleted_at` también están fuera del `INSERT` (antes cualquiera podía
  crearse su perfil como admin), y cambiar un rol solo se hace desde el
  servidor con `service_role`, ni siquiera un admin desde el cliente.
- `rooms` (Fase 4.1): GRANT por columnas para `authenticated`, sin INSERT ni
  UPDATE de tabla completa.
  - `status` no está en el INSERT: toda habitación nace `draft`.
  - `deleted_at`, `created_at`, `updated_at`, `approx_lat` y `approx_lng` no
    están en ninguno de los dos, e `id` y `owner_id` tampoco en el UPDATE.
  - `anon` solo tiene SELECT; desde la 4.4 (`20261031120100`, en local),
    solo de 20 columnas públicas: nunca `owner_id`, `approx_*`, `status`,
    `deleted_at` ni las fechas internas. No le devuelvas el SELECT de tabla.
  - Publicar sigue siendo un UPDATE de `status`, acotado por la RLS de la 4.0,
    el trigger de moderación (H5) y `chk_rooms_publishable`.
  - No lo reviertas ni añadas una operación privilegiada para `status` sin
    una decisión explícita (afecta a D17).
  - El CRUD de la 4.3 (sesión 68) escribe solo con el cliente del usuario:
    las columnas del formulario (`ROOM_WRITABLE_COLUMNS`) más `owner_id` de
    la sesión al crear, y `status` aparte. INSERT y UPDATE separados, nunca
    `upsert`; `tests/unit/rooms-crud-static.test.ts` comprueba que todo está
    dentro del GRANT y que ningún archivo de la app nombra `room_addresses`.
    Los límites de longitud de los textos solo están en la aplicación
    (`docs/SECURITY.md`, «CRUD de habitaciones propias»).
- `room_images` y Storage (Fase 4.2, integrada con el PR #28): ningún cliente escribe
  fotos (sin políticas de escritura ni GRANT en `room_images`, y ninguna
  política en `storage.objects`). El bucket `room-images` es privado y las
  fotos se sirven con URL firmadas. El trigger `trg_room_images_integrity`
  aplica la ruta, el límite de 8, las habitaciones retiradas o eliminadas y
  las cuentas desactivadas **también a service_role**. No abras la escritura
  de clientes ni hagas público el bucket sin una decisión explícita.
  - Lectura (sesión 71, PR #31): `room_images_select_public` (R7, todos
    los roles) y `room_images_select_own` (solo authenticated). Ninguna
    política de lectura que se aplique a anon puede leer `rooms.owner_id`
    en una subconsulta: anon no tiene SELECT en esa columna.
  - Borrado de habitaciones (sesiones 64 y 65): desde `20261030120000`,
    `anon`, `authenticated` y PUBLIC no tienen DELETE ni TRUNCATE sobre
    `rooms`. La app solo borra con `deleteOwnRoom` → `delete_own_room`
    (EXECUTE solo de service_role, SECURITY INVOKER), que comprueba la cuenta
    y la propiedad con la habitación bloqueada y devuelve las rutas de sus
    fotos. `removeDeletedRoomObjects` borra solo esas rutas, si son
    canónicas y la habitación ya no existe, y nunca informa de una limpieza
    completa sin verificarla. No devuelvas DELETE a los clientes ni hagas la
    función SECURITY DEFINER o llamable por ellos sin una decisión explícita
    (`docs/SECURITY.md`, «Borrado de habitaciones»).
  - La cascada desde `profiles` (borrar una cuenta en Auth, o un perfil como
    admin o service_role) borra habitaciones y filas de fotos sin limpiar
    Storage. Es un **riesgo residual aceptado** por el propietario
    (2026-10-30), una limitación conocida y no una protección: la
    conciliación detecta los objetos huérfanos, pero es de solo lectura y no
    los borra. No añadas triggers que llamen a Storage desde PostgreSQL ni
    amplíes `service_role` para este caso.
  - Si algún día se implementa el borrado de cuenta (H6), tendrá que limpiar
    y verificar los objetos de Storage de las habitaciones de la cuenta
    **antes** de eliminar el perfil o de dejar que se produzca la cascada
    (`docs/SECURITY.md`, «Cascadas desde profiles y Auth»). Esto es un
    requisito de diseño, no una autorización: H6 sigue fuera del alcance
    actual y necesita su propia decisión.
- Las políticas del chat usan `public.is_conversation_participant()`
  (`SECURITY DEFINER`, sin parámetro de usuario). Nunca escribas una
  subconsulta de RLS con columnas sin cualificar: Postgres resuelve el
  nombre contra la tabla más interna y la condición puede volverse una
  tautología (pasó aquí con `messages`).
- `tests/db/` contiene tests de regresión de seguridad que deben pasar
  siempre (`npm run test:db`, también en CI).
- Rate limit a nivel de base de datos (trigger) sobre `interests`, además
  del check en la app.
- Fase 7: un admin lee con `*_admin_select` y modera solo con las
  funciones `admin_*`, que registran cada acción en `admin_action_logs`
  (inmutable). Sin service_role en el camino del admin.
- `/admin` se protege en RLS **y** en el servidor (`requireAdmin()` de
  `lib/auth/session.ts`: rol admin y cuenta no eliminada) — nunca solo
  ocultando el enlace en el cliente. Los guards van en **cada página**, no
  solo en el layout: Next.js renderiza la página en paralelo y su contenido
  viajaría en el cuerpo del redirect (ver `docs/SECURITY.md`, Fase 2.2).

## Testing

Ver `docs/TESTING.md` para resultados reales de la última sesión.
Prioridad: algoritmo de matching (casi cobertura total cuando exista, es
el diferencial del producto; desde la Fase 3, `tests/unit/matching-*` con
casos, propiedades y mutaciones), RLS por rol, y los 3 flujos E2E
obligatorios (estudiante, room provider, admin). La conexión con
Supabase real se verificó en la Fase 1 (`roomly-validation`, histórico), la
de Fase 2 en `roomly-validation-2b` (`uwxb…`), runs 13 y 15, y la de Fase 3
en `roomly-validation-3`, runs 16 y 18. Los servicios del servidor (SVC/GC)
se validaron en el run 19, sin el runtime completo de Next.js
(`docs/SUPABASE_VALIDATION.md`). Las migraciones de la Fase 4 se aplicaron
en ese mismo proyecto con R8 en el run 21 (`apply`), seguido del preflight,
la suite SQL `01`–`18`, la api-suite y AU3/AU5, sin E2. En
`roomly-validation-4` (instalación limpia, D2), el run 27 aplicó las 19
migraciones y pasó P0–P6, pero falló en `tests/db/19`. El run 28 (`154a0f1`)
pasó la suite SQL completa, la api-suite 71/71 con IMG1–IMG7 y AU3/AU5, sin
`migrate` ni E2. Es una evidencia parcial: la Fase 4 se cerró el 2026-11-24
con el alcance aceptado, que deja fuera el E2 (ver «Estado actual»). Lo que
sigue describe las pruebas locales de cada subfase. La 4.2 (`tests/db/19`,
`20`, `21`, `concurrency_room_images.sh` y `concurrency_room_delete.sh`, el
preflight de la 4.2 y la conciliación) se probó primero en local, y el
tamaño de la subida, con E1 (`upload-size.spec.ts`); sus Server Actions, la interfaz y
el borrado, con tests unitarios y E1 (`room-photos.spec.ts`, contra el
Storage simulado del mock). El CRUD de la 4.3 (sesión 68), con tests
unitarios y estáticos y E1 (`rooms-crud.spec.ts`, con el INSERT y el UPDATE
de `rooms` emulados en el mock). La búsqueda y el detalle
públicos de la 4.4 (sesión 71), con `tests/db/22` y `23`, el preflight
vigente, tests unitarios (con la prueba de N+1 de 1 frente a 20 resultados)
y E1 (`public-rooms.spec.ts`, con el GRANT por columnas de anon y R7
emulados en el mock). E2E: E1
(`npm run test:e2e`, Supabase simulado; desde el PR #19 incluye D1 sobre el
build de E1) corre en local y
en CI; el entorno cloud de Claude Code no puede descargar el navegador de
Playwright 1.63 y usa el Chromium preinstalado con
`PLAYWRIGHT_CHROMIUM_EXECUTABLE` (resultado orientativo; el de CI es el de
referencia). E2 (real) solo se
ejecuta desde el workflow manual; pasó en el run 15 (Fase 2) y en el run 18
(Fase 3, hasta `/test`), no se ha ejecutado con la Fase 4, y cada ejecución
nueva requiere autorización.

## Alcance del MVP — qué NO construir todavía

Pagos, contratos, seguros, KYC de terceros, videollamadas, IA generativa
para matching o recomendaciones, sistema de reputación avanzado,
multi-idioma completo, grupos de piso completos, app móvil, panel
empresarial complejo. Todo esto tiene hueco en el esquema/arquitectura
para añadirse después sin reescritura — ver `docs/ROADMAP.md` y
`ROOMLY_MASTER_SPEC.md` §"Explícitamente fuera del MVP".

## Funcionalidades terminadas

Fase 0 completa. Fase 1 completada. Fase 2 completada (2026-10-06): alta
e inicio de sesión por magic link, onboarding, perfil propio, preferencias
de vivienda, ajustes, logout, cuenta desactivada e integridad y privacidad
de la 2.9. En Supabase real se validaron la RLS y los triggers (suite SQL
01–13) y el alta completa (E2); la cuenta desactivada, en E1 y en
`tests/db/08`.

Fase 3, integrada en `master` y validada en Supabase real (runs 16 y 18; los
servicios del servidor, en el run 19), **cerrada el 2026-10-13** (cierre
técnico, no de lanzamiento): test de convivencia
(`/test`, con guardado parcial y los textos editoriales de la v1; la v2 de
S1–S4, integrada con el PR #13, sin un run real dedicado solo a ella y con
sus servicios validados en real en el run 19: SVC 6/6 y GC 4/4) y
candidatos compatibles con explicación (`/explorar`). El E2 real llega hasta
`/test`. Guardar el test y `/explorar` los cubren en real la suite SQL y la
api-suite (D6 = B), y desde el run 19 también los servicios
`saveQuestionnaireAnswers` y `getCandidates` (SVC/GC). El runtime completo
de Next.js con la clave real no está validado.
Desde la Fase 5.1 (sesión 80, sin merge) hay «Me interesa» y matches
(`/matches`), desde la 5.2 «Ver perfil» y desde la Fase 6 (sin merge) el chat;
todavía no hay admin real.

Fase 4, integrada en `master` (PR #26–#33), con sus criterios de aceptación
cumplidos y validación real parcial, **cerrada el 2026-11-24** (cierre
técnico, no de lanzamiento; ver «Estado actual»):
- 4.2 (PR #28): la gestión de fotos de una habitación propia y su borrado
  seguro, solo desde el servidor (sesiones 64 y 65);
- 4.3 (PR #30): el CRUD de habitaciones propias (crear en borrador, listar,
  editar y cambiar el estado);
- 4.4 (PR #31): la búsqueda y el detalle públicos de habitaciones
  (`/[city]/habitaciones`), sin sesión.

Su validación real es parcial: los runs 27 y 28 en `roomly-validation-4`, sin
E2, sin el runtime completo de Next.js y sin un despliegue.

## Funcionalidades pendientes

Las Fases 5 a 9 — ver `docs/ROADMAP.md` —, las tareas posteriores al cierre
de la Fase 4 y los pendientes que deja la Fase 3 (ver «Estado actual»): sus
requisitos previos al uso con personas reales y su backlog. Siguen fuera de alcance, por decisión
del usuario: Google y Apple OAuth (diferidos), foto de perfil (M3) y
borrado de cuenta (H6).

## Pendiente de decisión humana (no lo decide Claude)

- Datos legales de la empresa (razón social, NIF, dirección, DPO) para
  Términos y Privacidad — marcado como REQUIERE REVISIÓN LEGAL en
  `docs/DATABASE.md`/`docs/SECURITY.md`.
- Dominio de producción.
- Si ya existen cuentas de Supabase/Vercel/Google Cloud (para OAuth) o
  hay que crearlas guiadas.
- Confirmar o corregir las recomendaciones técnicas reversibles: magic
  link vs. contraseña, Mapbox vs. Google Maps.
- Cuándo retomar Google OAuth y Apple OAuth (diferidos).
- Fase 3: cerrada el 2026-10-13 (ver «Estado actual»). Siguen pendientes,
  antes de usar el producto con personas reales:
  - la revisión legal de los datos de tabaco y vapeo (REQUIERE REVISIÓN
    LEGAL);
  - la del acceso operativo a las respuestas;
  - la comprobación de los Deploy Previews de Netlify.
  - Ya no está pendiente si la v2 necesitaba un run real dedicado: el
    2026-10-11 se decidió que no (`docs/SUPABASE_VALIDATION.md`).
  - Después, el run 19 ejecutó en real sus casos de servicio (SVC 6/6 y GC
    4/4), así que no hace falta repetir una validación real solo por la v2.
- Cómo y cuándo validar el runtime de Next.js con la clave real en staging,
  antes del primer despliegue.
- La migración `middleware.ts` → `proxy.ts` ya está hecha; el proxy corre
  en Node.js (no Edge). Su impacto en Vercel se medirá al desplegar.
- Fase 4, tareas posteriores al alcance del cierre (2026-11-23), cada una con
  su autorización:
  - «C-8» (prioridad alta): inspeccionar o retirar el proyecto histórico de la
    Fase 1 y rotar su clave. Sigue abierto. **Su significado está pendiente
    de confirmación del propietario:**
    - hecho: no aparece en el repositorio antes del PR #35; lo introdujo el
      propietario el 2026-11-23 («C-8 y los proyectos de validación
      vulnerables conocidos»);
    - hipótesis: que sea la exposición de `public_profile_previews` en el
      proyecto histórico (supuesto S-1 del alcance aceptado), o el octavo de
      los criterios C1–C8, que no se han encontrado;
    - lagunas: el estado real del proyecto histórico (nadie lo ha
      inspeccionado), si hubo explotación y a qué proyecto apuntan los
      Deploy Previews y las demás integraciones;
  - B1 (prioridad alta): demostrar que la aprobación del Environment detiene
    un job, antes de cualquier run nuevo;
  - la conciliación y la limpieza independiente de `roomly-validation-4`,
    antes de retirarlo;
  - si `roomly-validation-3` recibe las migraciones de la 4.2 a la 4.4, o se
    retira;
  - el E2 con la Fase 4.
- Fase 4.2 (historial; integrada después con el PR #28): cuándo se publicaba
  la rama y cómo se validaba (D2, un proyecto aislado); y la documentación de
  los runs 23 y 24, que estaba en el stash perdido y no se ha recuperado
  (`PROGRESS.md`, sesión 63).
  - Estrategia de publicación definida por el propietario (2026-10-30),
    **sin ejecutar** (`PROGRESS.md`, sesión 67):
    - rama remota nueva `feature/phase4-2-rebuild`;
    - PR apilado contra `claude/phase4-r8-upgrade-tool` (el PR #27), no
      contra `master`, para que su diff tenga solo los commits de la 4.2 y
      no los 16 heredados de los PR #26 y #27.
  - El push, la rama remota y el PR necesitan una autorización separada.
  - Ejecutada el 2026-10-30 con esa autorización: PR #28 en borrador
    (`PROGRESS.md`, sesión 68). Integrado el 2026-11-05 (`6fe9a47`).
- Fase 4.3 (CRUD): ya integrada (PR #30, `4eb6d6f`). La atribución de los barrios en el onboarding y
  en `/preferencias` (sesión 69) y en `/explorar` (sesión 70) entró con ella.
- Desde la sesión 65 (el DELETE directo de `rooms` ya está cerrado, con
  `20261030120000`):
  - repetir en un despliegue (staging) la medición del cuerpo de una subida
    de 4 MiB: en local son 4 195 232 bytes. El límite de Vercel o Netlify no
    se ha podido consultar ni comprobar. Si fuera menor, bajar
    `ROOM_IMAGE_MAX_BYTES` (R5) o cambiar de modelo de subida
    (`docs/SECURITY.md`, «Tamaño real de la subida»).
- Fase 4.4 (búsqueda y detalle públicos; integrada con el PR #31, sesión 71):
  - la corrección de `public_profile_previews`: el hotfix `20261014120000`
    se aplicó a mano en los dos proyectos activos (sesión 74). El histórico
    de la Fase 1 sigue sin inspeccionar, y no puede descartarse que alguien
    escribiera antes a través de la vista. `20261031120100` está en
    `roomly-validation-4` (run 27). Ningún otro proyecto real tiene evidencia
    de esa migración;
  - si authenticated conserva el SELECT de la vista o se borra (H4: la app
    no la usa);
  - si se revocan a anon los privilegios por defecto de Supabase que
    conserva en las demás tablas (frenados por la RLS; TRUNCATE, REFERENCES
    y TRIGGER no los expone PostgREST);
  - si la búsqueda acepta parámetros de seguimiento (`utm_*`, `fbclid`): hoy
    el esquema estricto los rechaza;
  - la rama y su PR ya están integrados (PR #31, `3bc7b4b`). Sus dos
    migraciones están en `roomly-validation-4` (run 27) y la suite SQL pasó
    en el run 28. Falta lo que se indica en «Estado actual».
