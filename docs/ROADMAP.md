# Roadmap — ROOMLY

Se trabaja fase a fase. No se empieza la siguiente si la anterior tiene
tests rotos. Cada fase: objetivo → criterios de aceptación → implementar →
testear → documentar → commit.

## Fase 0 — Arquitectura ✅ (esta entrega)

Diseño de arquitectura, esquema de base de datos, estructura de carpetas,
documentación. Sin código de aplicación.

## Fase 1 — Foundation ✅ COMPLETADA (2026-09-29)

**Objetivo**: proyecto Next.js real, conectado a un Supabase real, con
auth funcionando de extremo a extremo y CI básica.

**Estado real, punto por punto** (reconciliado el 2026-09-29, PROGRESS.md sesión 8):
- [x] Proyecto Next.js 16.3.6 + TypeScript + Tailwind v4 real (scaffold con `create-next-app`).
- [x] `lib/supabase/{client,server,admin}.ts`, `lib/env.ts`, `proxy.ts`, `types/database.ts`.
- [x] Login por magic link, callback con redirect seguro (`lib/auth/safe-redirect.ts`, H1), protección de `/admin` en 2 capas (`proxy.ts` + `app/admin/layout.tsx`).
- [x] Correcciones de seguridad/RLS (C1, C2, C3, H5, M2) en `20260926120000_security_fixes.sql`, con regresión en `tests/db` (58/58).
- [x] `npm run format:check`, `lint`, `typecheck`, `build` — pasan.
- [x] `npm run test` — pasa, 39/39.
- [x] Migración `middleware.ts` → `proxy.ts` (Next.js 16.3.6 la reconoce: `ƒ Proxy (Middleware)`, runtime Node.js).
- [x] Proyecto Supabase real (`roomly-validation`, Frankfurt) con migraciones aplicadas y RLS validada por rol: suite SQL 58/58, suite supabase-js 46/46 (`profiles`, `rooms`, `messages`/chat, `reports`), P0–P5 (ver `docs/SUPABASE_VALIDATION.md`).
- [x] Auth verificada contra Supabase real: AU2 (JWT reales), AU3 (callback/redirects seguros), AU4 (magic link de extremo a extremo, manual), AU5 (`/admin` sin sesión / sin admin / con admin).
- [x] CI verificado en GitHub Actions de verdad: `ci.yml` en verde en PR y en push a `master` (PRs #1, #2, #3).
- [x] Commit de Foundation (`d1089aa`).

**Diferido por decisión del usuario (no bloquea el cierre)**
- Google OAuth: el proveedor no está configurado en Supabase ni se ha verificado. Su botón de `/login` se retiró en la sesión 100 (llevaba a un error técnico de Supabase); se volverá a añadir al activar y verificar el proveedor.
- Apple OAuth: no existe.
- E2E con Playwright en CI → Fase 2, cuando existan flujos reales de usuario. `npx playwright install` no se ha ejecutado con red real; el smoke test solo ha pasado con el Chromium preinstalado del entorno cloud y una config temporal (ver `docs/TESTING.md`).

**Trasladado a Fase 2 por decisión del usuario**
- El criterio dice "Registro/login por magic link". El **login** por magic link está validado contra Supabase real (AU4). El **alta real de un usuario nuevo** no se validó: `roomly-validation` tiene los signups desactivados a propósito y el usuario de AU4 se creó desde el dashboard. Esa validación pasa a Fase 2, junto con el flujo de Registro y la creación de perfil tras el primer login (M6). Esto no significa que Fase 2 esté iniciada.

**Criterios de aceptación** (texto original, estado entre corchetes)
- `npm run dev` levanta la app sin errores. [✅ en el PC del usuario, durante AU4]
- Registro/login por magic link y por Google funcionan contra un proyecto
  Supabase real (región EU). [login magic link ✅ · alta de usuario nuevo: trasladada a Fase 2 · Google: diferido]
- Migraciones aplicadas, RLS activada y validada con al menos un test de
  integración por tabla sensible (`profiles`, `rooms`, `messages`). [✅]
- CI en GitHub Actions corriendo lint + typecheck + tests unitarios en
  cada PR. [✅]
- Layout base y navegación (sin diseño final todavía). [✅]

## Fase 2 — User ✅ COMPLETADA (2026-10-06)

Registro, login, recuperación de acceso, perfil (la foto queda fuera de
Fase 2, ver abajo), preferencias de vivienda, onboarding completo.

**Recibido de Fase 1**: validar contra Supabase real el alta de un
usuario nuevo por magic link (con signups activos) junto con la creación
de perfil tras el primer login (M6), y los E2E con Playwright. [✅ alta real
y perfil tras el primer login en el E2 real, run 15; E1 con Playwright en CI
(`e2e-local`)]

**Subfases** (plan aprobado el 2026-09-29, PROGRESS.md sesión 9):
- 2.0 Endurecimiento de datos y RLS/GRANT de `profiles` y
  `housing_preferences`, integridad de barrios con triggers, + tests de base
  de datos — ✅ completada (`feb08e4`, `test:db` 119/119 en local). Queda
  pendiente, para 2.8, aplicarla en `roomly-validation`, lo que requiere
  antes una estrategia de migración incremental (ver PROGRESS.md sesión 9).
- 2.1 Validación (Zod) y servicios de perfil/preferencias — ✅ completada
  (`dae21e5`, PROGRESS.md sesión 10): `lib/validation/{profile,housing-preferences}.ts`,
  `lib/services/{profile,housing-preferences}.ts`, sin UI ni Server Actions.
  **Onboarding completo** (decisión de producto): perfil con `full_name`,
  `date_of_birth` y `seeking_status` elegido, y fila de
  `housing_preferences` con `city_id`; el resto de preferencias es opcional.
- 2.2 Enrutamiento de Auth — ✅ completada (`bd1cef7`, PROGRESS.md sesión 11):
  destino único (`lib/auth/destination.ts`), guards de servidor
  (`lib/auth/session.ts`), `next` en cookie de corta duración sin cambios en
  Supabase (M6), callback con errores propios, logout, `/cuenta-desactivada`,
  páginas mínimas de `/bienvenida/{perfil,preferencias}` (solo el destino y
  su guard), `/admin` con rol admin **y** cuenta no eliminada, y `proxy.ts`
  protegiendo `/admin`, `/perfil`, `/ajustes`, `/bienvenida` y
  `/cuenta-desactivada` sin consultar la base de datos.
- 2.3 Onboarding en `/bienvenida/...` — ✅ completada (PROGRESS.md sesión 12):
  `/bienvenida/perfil` (nombre, fecha de nacimiento y `seeking_status` sin
  preselección) → `/bienvenida/preferencias` (ciudad obligatoria, resto
  opcional y sin techos) → `completeOnboarding` → `/`. Server Actions en
  `app/actions/onboarding.ts`, formularios HTML que funcionan sin
  JavaScript, datos de referencia en `lib/services/reference-data.ts`.
  Migración `20260930120000`: `seeking_status` sin DEFAULT y trigger que
  exige preferencias con ciudad para marcar el onboarding completo.
- Endurecimiento entre 2.3 y 2.4 — ✅ (PROGRESS.md sesión 13): decisión B
  de la auditoría de 2.3. Migración `20260930130000`: una cuenta con
  `deleted_at` no puede actualizar su perfil ni crear, actualizar o borrar
  sus preferencias, también por PostgREST (RLS). El punto A
  (`onboarding_completed_at` de una sola escritura) sigue pendiente, para
  2.8; el C se resolvió en 2.5.
- 2.4 Perfil propio en `/perfil` (sin perfiles de terceros: H3/H4) — ✅
  completada (PROGRESS.md sesión 14): consultar y editar `full_name`,
  `date_of_birth`, `seeking_status`, `bio` y `email_notifications_enabled`
  del perfil de la sesión, con `updateProfile` (2.1) y una Server Action.
  Sin perfil → onboarding; cuenta eliminada → `/cuenta-desactivada`;
  incompleto → editable, con aviso para terminar las preferencias. Sin
  migración.
- 2.5 Preferencias en `/preferencias` — ✅ completada (`d9430ac`, verificación
  reforzada en `b3ad249`; PROGRESS.md sesiones 15–17):
  consultar y editar las preferencias propias (ciudad, universidad,
  estudios, presupuesto, fechas, barrios y compañeros) con los servicios de
  2.1 y una Server Action; reutiliza el formulario del onboarding. Migración
  `20260930140000`: riesgo C resuelto (ciudad obligatoria y sin borrado del
  cliente tras el onboarding) y universidad ↔ ciudad en la base de datos.
- 2.6 Ajustes en `/ajustes` (sin borrado de cuenta: H6) — ✅ completada
  (PROGRESS.md sesión 19): avisos por email (`email_notifications_enabled`)
  y cerrar sesión (el `signOut` de 2.2, sin cambiar su alcance). El aviso
  sigue también en `/perfil` (2.4 no se reabre). Sin migración y sin botón
  ni endpoint de borrado.
- 2.7 Shell autenticado y estados de carga/error/vacío — ✅ **cerrada**
  (PROGRESS.md sesión 21; commit `1e6af49`).
  N3: `Nav` raíz estático (solo el logotipo; «Entrar» pasa a la página de
  inicio) y navegación de la cuenta en `app/(app)/layout.tsx` hacia
  `/perfil`, `/preferencias` y `/ajustes`, con el logout de 2.2. `error.tsx`
  y `global-error.tsx` sin detalles técnicos. `loading.tsx` (L1) se probó y
  se revirtió: rompía las páginas sin JavaScript; cada página conserva su
  guard. Sin estados vacíos nuevos. Consecuencia aceptada de N3: fuera de
  `/`, las páginas públicas (p. ej. la 404) no muestran «Entrar». Resultados:
  `npm test` 532/532, `test:db` 218/218, lint, typecheck, format y build en
  verde; Chromium con y sin JavaScript (shell 35/35 y regresión de 2.4–2.6).
- 2.8 Validación real del alta (entorno con signups) y E2E — ✅
  **COMPLETADA el 2026-10-06** (PROGRESS.md sesiones 22–30) en el proyecto
  Supabase `roomly-validation-2b` (ref `uwxb…`, marca `roomly-validation-2`),
  con el workflow manual `Supabase validation`. Decisiones del usuario:
  - **A + P1**: la validación real se hace en un proyecto **nuevo y vacío**,
    `roomly-validation-2`, que crea y configura el propietario. No se repara
    ni se migra `roomly-validation` (esto sustituye la «estrategia de
    migración incremental» pendiente desde 2.0).
  - **D2(a)**: marca de identidad nueva `roomly-validation-2`, comparación
    exacta en todas las guardas (las credenciales del proyecto antiguo no
    pasan).
  - **E3**: E1 (Playwright contra Supabase simulado, en el repo y en CI) y
    E2 (flujo real con email real, solo en el workflow manual), separados.
  - **D1(a)**: E2 con SMTP propio y buzón de prueba accesible por API
    (proveedor sin decidir, parametrizado); sin `generateLink`, sin tocar
    `/callback`.
  - **Runner**: aislamiento por archivo en `run-sql-suite.sh`, sin cambiar
    `tests/db/11`.

  Infraestructura: runner aislado, preflight P0–P6 exacto (38 políticas, 37
  desde H4 de la 2.9; 12 triggers, 10 funciones, GRANT de
  `housing_preferences`), E1 25/25, job `e2e-real` y adaptador del buzón
  de Mailtrap (`tests/e2e/real/mailboxes/mailtrap.mjs`, commit `ec7c3fc`).
  El punto A de 2.3 y H4 pasaron a la 2.9.

  **Evidencia estructural — run 13** (`37533380047`, sobre `f9f08ad`,
  `apply_migrations=true`, `run_e2e_real=false`):
  - guarda en verde;
  - las 9 migraciones y el seed, aplicados en una sola transacción;
  - P0–P6 en verde (37 políticas);
  - suite SQL 01–13 con roles reales: los 13 archivos en verde, cada uno
    revertido con ROLLBACK y sin restos;
  - supabase-js 46/46 y AU3/AU5 16/16.

  **E2 real — run 15** (`37543144825`, sobre `ec7c3fc`,
  `apply_migrations=false`, `run_e2e_real=true`):
  - la parte estructural, otra vez en verde, sin migraciones;
  - E2 1/1: formulario real → `signInWithOtp` → email real recibido en
    Mailtrap → enlace `/auth/v1/verify` validado → `/callback?code=` con
    PKCE → onboarding → `/perfil`, `/preferencias` y `/ajustes` guardados y
    releídos → logout → `/perfil` sin sesión vuelve a `/login`;
  - sin `generateLink` ni `token_hash`, y sin cambios en `/callback`;
  - limpieza: 1 usuario de prueba borrado, sin filas asociadas, y el buzón
    de Mailtrap vacío. No quedaron residuos.

  El registro público de Auth se abrió solo para la ventana del E2 y el
  propietario lo cerró después. El proyecto histórico `roomly-validation` y
  el retirado `qhwu…` (marca `roomly-retirado`) no se tocaron.

  **Historial de diagnóstico** (ningún run escribió nada en ningún
  proyecto; detalle en `docs/SUPABASE_VALIDATION.md`):
  - runs 3–5: apply-migrations se negó porque el esquema ya existía;
  - runs 6–11: la guarda rechazó el proyecto retirado `qhwu…`, al que
    apuntaban unos secrets antiguos de repositorio;
  - run 12: los secrets llegaron vacíos (estaban en otro Environment);
  - run 14: `E2E_MAILBOX_CONFIG` no era un JSON válido.

  Fuera de la 2.8: la cuenta desactivada no forma parte del E2. La cubren
  E1 (`deleted-account.spec.ts`, contra el Supabase simulado) y
  `tests/db/08`, en verde también en Supabase real.
- 2.9 Endurecimiento de integridad y privacidad — 📝 **subfase NUEVA,
  definida por el propietario el 2026-10-04; no formaba parte del plan
  original de la Fase 2** (que terminaba en 2.8). ✅ **COMPLETADA el
  2026-10-04** (PROGRESS.md sesiones 26–28): punto A en `20261004120000`
  (commit `73d6028`) y H4 en `20261004120100` (commit `f9f08ad`), validados
  después también en Supabase real (runs 13 y 15 de la 2.8). Alcance:
  1. **Punto A de 2.3**: `onboarding_completed_at`, una vez no nulo, no
     puede volver a `NULL` ni cambiar a otro timestamp. Decisión D1: para
     todos los roles (`authenticated`, admin y `service_role`), sin bypass;
     reiniciar un onboarding sería una decisión explícita nueva.
  2. **H4**: un usuario autenticado no puede leer `date_of_birth` (ni el
     resto de la fila) de otros perfiles. Decisión D2 (H4-1): eliminar
     `profiles_select_authenticated`; cada usuario lee solo su perfil, el
     admin todos (`profiles_admin_all`) y los datos públicos de otros salen
     de `public_profile_previews`. Contradice la regla genérica de Fase 0
     («`profiles` completo requiere sesión»): prevalece esta decisión
     específica de privacidad. Pasa de 38 a 37 políticas, y se actualiza la
     infraestructura de la 2.8 afectada (P3 de `preflight.sql`, sus
     expectativas, el mock de E1 y la documentación).

  **Objetivo cumplido**: los dos puntos del alcance están implementados
  con migraciones incrementales, sin tocar migraciones históricas, código
  de producto ni Supabase remoto. Una auditoría final comparó el catálogo
  antes y después de la 2.9: las únicas diferencias son la política
  eliminada y el cuerpo de `enforce_onboarding_completion`; GRANT, EXECUTE,
  triggers, columnas y la vista quedan idénticos.

  **Validaciones ejecutadas**:
  - En local: `test:db` 265/265, `npm test` 597/597, `test:infra` en verde
    y E1 25/25 (con el Chromium preinstalado, orientativo); lint,
    typecheck, `format:check` y build en verde.
  - Mutaciones detectadas: 3/3 del punto A y 5/5 de H4.
  - Casos límite (upsert `ON CONFLICT`, `MERGE`, joins): rechazados.
  - CI del PR #6 (run `37231766834`, sobre `f9f08ad`), en verde:
    `lint-typecheck-test-build` (597/597), `db-security` y `e2e-local`
    (25/25 con el Chromium oficial v1243 de Playwright).

  **Riesgos no bloqueantes** (documentados en `DATABASE.md` y
  `SECURITY.md`):
  - borrar y recrear un perfil (admin o `service_role`) reinicia en la
    práctica el onboarding;
  - un superusuario puede desactivar el trigger;
  - el mock de E1 no emula el bloqueo del punto A ni `profiles_admin_all`;
  - H3 sin cambios: la vista pública expone `role` a anon;
  - avisos de CI anteriores a la 2.9: acciones con Node.js 20 obsoleto y
    `npm audit` con 5 vulnerabilidades altas.

  **Pendiente en fases posteriores**:
  - H3;
  - cualquier reinicio administrativo de un onboarding (decisión nueva).

  La validación en Supabase real del punto A y H4, antes pendiente, se hizo
  en los runs 13 y 15 de la 2.8.

Fuera de Fase 2 por decisión del usuario: foto de perfil/Storage (M3) y
borrado de cuenta (H6). Una cuenta con `deleted_at` verá una pantalla de
cuenta desactivada (decisión de producto, se implementa en 2.2).

**Criterios de aceptación**: un usuario real puede completar
registro → perfil → preferencias sin errores, con validación Zod en
servidor, y los datos persisten correctamente separados entre `profiles`
y `housing_preferences`. [✅ E2 real, run 15 de la 2.8, en
`roomly-validation-2b`, con la RLS de las dos tablas validada en el mismo
proyecto (suite SQL 01–13 y supabase-js)]

**Cierre de la Fase 2 (2026-10-06)**: 2.0–2.9 completadas, con los tests en
verde en local, en CI y en Supabase real. Siguen fuera de alcance por
decisión del usuario: Google y Apple OAuth (diferidos), foto de perfil y
Storage (M3) y borrado de cuenta (H6).

## Fase 3 — Compatibility — ✅ CERRADA (2026-10-13)

Cuestionario de 25-30 preguntas (con guardado de progreso parcial —
mitiga el abandono a mitad, ver riesgos), almacenamiento en
`compatibility_responses`, motor de matching (`lib/matching/score.ts`),
pantalla de matches con explicación ("por qué encajáis" / "posibles
diferencias").

**Criterios de aceptación**: el motor de matching tiene cobertura de
tests casi total (es el diferencial del producto), es determinista
(mismos inputs → mismo score siempre), y los pesos son modificables
editando un único archivo.

**Especificación cerrada (2026-10-07)**: el propietario eligió las 18
decisiones bloqueantes (D1–D18, todas con la opción recomendada) y D6 = B.
El resumen está en `ROOMLY_MASTER_SPEC.md` §8–10 y §14, y el detalle en
`PROGRESS.md` (sesión 31).

Subfases, implementadas primero en local e integradas después en `master`
con el PR #7 (`f34b2c8`):
- **3.1 Base de datos y seguridad**:
  - migración `20261007120000_compatibility_responses_hardening.sql`: S1–S6,
    solo el servidor escribe, `authenticated` solo SELECT de su fila, `anon`
    sin acceso, trigger de cuentas eliminadas para todos los roles;
  - `lib/services/compatibility.ts`;
  - test estático de `createAdminClient`.
- **3.2 Cuestionario v1 (29 preguntas) y motor**: `lib/matching/*`.
- **3.3 Filtros duros**: `passesHardFilters`, sin índices nuevos.
- **3.4 Candidatos**: `lib/services/matching.ts`, una sola consulta cruzada
  con service_role, `CandidateDTO` con lista blanca, 20 por página.
- **3.5 Estados y navegación**: `questionnaireStatus`; onboarding → `/test`;
  `/explorar` sin test completado → 307 `/test`.
- **3.6 Tests**: unitarios, `tests/db/14`, preflight P3/P4/P6 y selftests,
  actualización incremental local, E1 (mock con service_role ficticio) y E2
  adaptado sin ejecutar.
- **3.7 Documentación.**

Cumplimiento de los criterios de aceptación:
- el motor tiene tests de casos, de propiedades (simetría, determinismo) y de
  mutaciones;
- los pesos y las constantes están en `lib/matching/weights.ts`;
- **cobertura «casi total»: aceptada por el propietario el 2026-10-13**
  (`PROGRESS.md`, sesión 39), con la medición de
  `npm run test:coverage:matching` (PR #21, merge `9f6d67a`). El detalle por
  archivo está en `docs/TESTING.md`, «Cobertura del motor de matching».
  - Cifras: líneas 100 % (212/212), funciones 100 % (58/58), ramas 98,38 %
    (244/248) y sentencias 99,61 % (258/259), con mutaciones del motor 7/7
    detectadas y 1030/1030 tests unitarios.
  - Las cuatro ramas sin cubrir son casos defensivos de `score.ts` que los
    cuestionarios actuales no producen. No se exige el 100 % de ramas ni se
    añaden tests artificiales para cubrirlas.
  - Esta aceptación solo resuelve el criterio de cobertura. No cierra la
    Fase 3 ni cambia los otros criterios ni la lista de «Pendiente».

**Cierre de la Fase 3 (2026-10-13)** (detalle y evidencias en `PROGRESS.md`,
sesión 41). Es un cierre técnico: **no** declara ROOMLY listo para personas
reales ni para el lanzamiento (ver «Pendiente tras el cierre», abajo).
- **Criterios de aceptación** (el texto de arriba no cambia; no se añaden
  criterios):
  - cobertura casi total: aceptada el 2026-10-13. Líneas 100 % (212/212),
    funciones 100 % (58/58), ramas 98,38 % (244/248) y mutaciones del motor
    7/7 (`docs/TESTING.md`);
  - determinismo: `tests/unit/matching-score.test.ts`, con las propiedades
    de determinismo y simetría y las mutaciones del motor;
  - pesos en un único archivo: `lib/matching/weights.ts`, comprobado en
    `describe("pesos")` del mismo test. El motor recibe los pesos como
    parámetro y los servicios importan `MATCH_WEIGHTS`.
- **Subfases 3.1–3.7:** implementadas e integradas en `master` desde el PR #7
  (`f34b2c8`), con la v2 del cuestionario (PR #13) y lo hecho después (PR
  #14–#23).
- **Pruebas:**
  - CI de `master` tras el PR #23 (run `38470161549`, CI #54, sobre
    `d237993`): 1030/1030 unitarios, build, E1 32/32 y `db-security`;
  - validación en Supabase real: los runs 16 y 18 (2026-10-09) y el 19
    (servicios, 2026-10-11).
- **Alcance aplicado:** el que fija «Alcance del cierre», abajo.
- **Fase 4:** no empieza con este cierre, sino cuando el propietario lo
  confirme expresamente.

**Hecho después de la implementación local** (2026-10-08 a 2026-10-10):
- **Integración en `master`:** PR #7 (implementación, `f34b2c8`), PR #8
  (marca `roomly-validation-3`, `f619812`), PR #9 y PR #10 (documentación de
  los runs, `6dae75f` y `de68ef1`), PR #11 (textos editoriales, `83654eb`) y
  PR #13 (cuestionario v2, `7550d71`).
- **CI de GitHub** (`lint-typecheck-test-build`, `db-security`, `e2e-local`):
  en verde en el head de cada uno de esos PR y después de cada merge. Tras el
  PR #13, el run `38089079771` sobre `7550d71`: 1013/1013 unitarios y E1
  30/30. Las CI posteriores están en «Hecho después de la v2».
- **Validación real** en el proyecto nuevo `roomly-validation-3`; `uwxb…`
  (`roomly-validation-2`) no se toca y la guarda lo rechaza. Detalle en
  `docs/SUPABASE_VALIDATION.md`.
  - Estructural: run 16 (`37994799026`, `f619812`, `apply_migrations=true`).
  - E2: run 18 (`37999470912`, `6dae75f`), con el onboarding terminando en
    `/test`. El run 17 falló por configuración, sin enviar emails ni crear
    usuarios.
  - D6 = B: el E2 no guarda el test ni abre `/explorar`; eso lo cubren en
    real la suite SQL 14 y la api-suite CRA1–CRA6.
- **Textos del cuestionario:** los cambios editoriales (E1–E19), los textos
  generales de `/test` (G1–G4) y la ayuda S5 de las visitas, dentro de la v1
  (PR #11). Son posteriores a los runs 16–18 y no han pasado por un run real.
- **Versión 2 del cuestionario (S1–S4)**, integrada en `master` el
  2026-10-10 con el PR #13 (`ef11777`, merge `7550d71`). Detalle en
  `PROGRESS.md`, sesión 37.
  - CI en verde en el head del PR (run `38088753365`) y después del merge
    (run `38089079771`): 1013/1013 unitarios, build, E1 30/30 y
    `db-security`.
  - Sin validación real contra Supabase: los runs 16–18 son anteriores a la
    v2.
  - El propietario eligió la opción A de la auditoría de impacto, con la
    lectura estricta de D15a.
  - La v1 queda como histórica, sin cambios; la v2 es la vigente
    (`CURRENT_QUESTIONNAIRE_VERSION = 2`).
  - Ocho ids nuevos con sufijo `_v2` (las cuatro parejas de S1–S4); las
    otras 21 preguntas son las mismas.
  - Un test de la v1 queda desactualizado. Se reutilizan sus 21 respuestas
    comunes; las de los ocho ids sustituidos no se copian.
  - Sin migración, y sin cambios en los pesos ni en las fórmulas del score.
  - La dirección de las diferencias de Ruido ya no usa el id fijo
    `noise_tolerance`: sale del cuestionario de cada versión, y sin esa
    pregunta el motor devuelve `invalid_questionnaire`.

**Hecho después de la v2** (2026-10-11 y 2026-10-12, PR #14–#19; detalle en
`PROGRESS.md`, sesión 38):
- **Documentación** (PR #14–#16): el estado de la v2, `docs/TESTING.md` y la
  evaluación de un run real de la v2.
  - Decisión del 2026-10-11, anterior al run 19: no se lanza un run real
    solo por los cambios de la v2, que no tocan migraciones, servicios,
    workflows ni tests reales.
  - La v2 no tuvo un run real dedicado solo a ella. Después, el run 19
    validó sus servicios (SVC 6/6 y GC 4/4, ver abajo).
  - Sigue pendiente validar en staging el runtime completo de Next.js y el
    hosting con la clave real.
- **Implementado e integrado:**
  - PR #17 (`92fb757`): SVC1–SVC5 y GC1–GC4 en la api-suite, y el registro
    de cada usuario de prueba para la limpieza antes del login.
  - PR #19 (`d4618cf`): `SUPABASE_SERVICE_ROLE_KEY` se valida y se lee en
    `lib/env.server.ts` (`server-only`), y `lib/env.ts` queda solo con la
    configuración pública. Antes, el nombre de la variable llegaba a un
    chunk público del build de E1.
    - D1 lo comprueba dentro de E1, también en la CI.
- **Validado en real, solo los servicios:** el run 19 (`38106687478`,
  `92fb757`, `apply_migrations=false`, `run_e2e_real=false`), documentado en
  el PR #18 (`5b9f2f8`).
  - Guarda, P0–P6, SQL 01–14 y AU3/AU5 16/16 en verde.
  - api-suite 62/62, con SVC 6/6 y GC 4/4.
  - `migrate` y E2 omitidos, como debían.
  - Valida `saveQuestionnaireAnswers` y `getCandidates`, llamados desde el
    runner. Son los casos de servicio de la v2:
    - SVC1–SVC4 guardan respuestas de la v2, incluido el paso de la v1 a la
      v2;
    - SVC5 rechaza un id de la v1 y una respuesta fuera de escala;
    - GC1–GC4 prueban candidatos de la v2 y los filtros reales de versión.
  - No valida el runtime completo de Next.js ni una aplicación desplegada
    con la clave real.
  - La limpieza la verificó el propio workflow, sin inspección remota
    independiente.
- **Integrado, sin una validación propia:**
  - D1 comprueba el build de E1 con la clave ficticia del mock. No valida el
    runtime desplegado, otros entornos ni la clave real.
  - No se ha validado un entorno de staging con la clave real, y el runtime
    completo de Next.js con la clave real tampoco.
    - El 2026-10-12, GitHub mostró en el PR #20 un Deploy Preview de Netlify
      (`lovely-tulumba-009360`), con un comentario y tres checks de
      Netlify. El repositorio no contiene configuración de Netlify.
    - Sin verificar: qué publica ese preview, qué variables usa y cómo se
      conectó la integración. No se puede afirmar que equivalga a un
      entorno de staging validado.
  - La combinación «Next.js en ejecución + cliente admin» sigue siendo un
    riesgo aceptado (`docs/SECURITY.md`).
- **CI:** en verde en el head de cada PR y después de cada merge. La última,
  el run `38204349293` sobre `d4618cf`: 1030/1030 unitarios, build, E1 32/32
  (con los 2 de D1) y `db-security`.

**Hecho después del PR #19** (2026-10-12 y 2026-10-13; detalle en
`PROGRESS.md`, sesión 39):
- PR #20 (`c90f9f1`): la sincronización de `PROGRESS.md`, `CLAUDE.md` y este
  archivo tras los PR #14–#19 (sesión 38).
- PR #21 (`9f6d67a`): `npm run test:coverage:matching`, la cobertura V8 de
  `lib/matching/` con los tests unitarios, sin umbral y fuera de la CI. Los
  resultados están en `docs/TESTING.md`.
- **CI:** en verde en el head y después del merge de los dos. La última, el
  run `38338233233` sobre `9f6d67a`: 1030/1030 unitarios, build, E1 32/32 y
  `db-security`.
- Decisión del 2026-10-13: el criterio de cobertura queda aceptado (ver
  «Cumplimiento de los criterios de aceptación»). La Fase 3 sigue NO
  CERRADA.

**Alcance del cierre** (decisión del propietario, 2026-10-13; detalle en
`PROGRESS.md`, sesión 40):
- **Condiciones de cierre:**
  - los tres criterios escritos (ver «Cumplimiento de los criterios de
    aceptación»);
  - las subfases 3.1–3.7;
  - y la documentación de cierre preparada.

  Las tres se cumplen y los criterios no cambian (ver «Cierre de la Fase
  3», arriba).
- **Regla 8 de `CLAUDE.md` y la lista «Pendiente»:** un punto de esta lista
  que el propietario clasifique como no bloqueante no impide el cierre por
  aparecer en ella.
- **No bloquean el cierre** y pasan a la Fase 8 o al backlog (sin asignar
  todavía):
  - la paginación del cuestionario;
  - señalar las preguntas sin responder;
  - una confirmación antes de finalizar. Si se implementa, debe seguir
    funcionando sin JavaScript y respetar las decisiones D7.
- **Texto «Por qué encajáis»:** el actual se acepta para el alcance de la
  Fase 3, mientras siga cumpliendo la especificación de las explicaciones
  (`ROOMLY_MASTER_SPEC.md` §10).
- **Antes de usar el producto con personas reales o de lanzarlo.** No son
  condiciones del cierre técnico y siguen sin resolver (`docs/SECURITY.md`,
  Fase 3):
  - datos de tabaco y vapeo: **REQUIERE REVISIÓN LEGAL**;
  - acceso operativo a las respuestas: revisar quién puede acceder al
    proyecto de Supabase y a la clave service_role, y con qué
    procedimientos;
  - Deploy Previews de Netlify: comprobar a qué proyecto de Supabase se
    conectan y si permiten registros reales.
    - Lo que se sabe, según el propietario: Auto Publishing está bloqueado
      y el proyecto de Netlify no muestra variables de entorno.
    - No se han revisado las variables compartidas del equipo, ni está
      verificado que las previews estén aisladas de Supabase.

**Pendiente tras el cierre** (ninguno bloqueó el cierre; cada punto, con su
decisión o autorización):
- Mejoras del test que necesitan código (paginación, señalar las preguntas
  sin responder y una confirmación al terminar): no bloquean el cierre; Fase
  8 o backlog.
- Backlog de seguridad y rendimiento (decisión del propietario del
  2026-10-12, que no se había registrado):
  - no se implementa ahora el limitador de `getCandidates`. Quedan en el
    backlog sus cifras, sujetas a revisión: 60 consultas cada 10 minutos y
    10 ediciones del test al día;
  - se pospone llevar a SQL los filtros de candidatos.
- Hallazgos de la sesión 37 sin corregir (`PROGRESS.md`, sesión 38):
  - el mensaje de una pestaña de `/test` abierta antes de la v2;
  - `getCandidates` omite en silencio los `not_comparable`;
  - la cabecera «borrador» de `questionnaire.ts`.
- Datos de tabaco y vapeo: **REQUIERE REVISIÓN LEGAL**, antes de usar el
  producto con personas reales.
- Acceso operativo a las respuestas: revisar quién accede al proyecto de
  Supabase y a la clave service_role, y con qué procedimientos, antes del
  lanzamiento.
- Deploy Previews de Netlify: a qué proyecto de Supabase se conectan y si
  permiten registros reales, antes de usarlas con personas reales.
- Si se añade a `cleanup.mjs` la comprobación de `compatibility_responses`.
- Validar el runtime completo de Next.js con la clave real en staging antes
  del primer despliegue. Cómo y cuándo, lo decide el propietario, con
  autorización.
- Sin E2 real desde el run 18 (v1, hasta `/test`): cualquier E2 nuevo, con
  autorización expresa.
- Las observaciones menores de la revisión de D1 (`PROGRESS.md`, sesión 38).
- `SUPABASE_SERVICE_ROLE_KEY` en el servidor de producción, antes de
  desplegar.
- Política de privacidad, términos y las demás cuestiones marcadas
  REQUIERE REVISIÓN LEGAL (`docs/SECURITY.md`, RGPD; Fase 9), antes de usar
  el producto con personas reales.
- Registro de Auth de `roomly-validation-3`: el propietario declaró el
  2026-10-09 que está cerrado; no está verificado de forma independiente.
- Cualquier run nuevo contra `roomly-validation-3`, siempre con
  `apply_migrations=false` y con autorización expresa.

Fuera de la Fase 3, pendiente operativo: rotar las claves de `uwxb…` y
pausarlo.

## Fase 4 — Rooms — ✅ CERRADA (2026-11-24)

CRUD de habitaciones, subida de fotos a Storage, búsqueda con filtros,
página de detalle (con la ubicación aproximada: solo barrio y ciudad, nunca
la dirección exacta ni coordenadas, según R2).

> Corrección de la sesión 71: el texto original decía «con dirección
> aproximada, nunca exacta, hasta match». R2 (alcance mínimo, 2026-10-15)
> decidió que en la Fase 4 la ubicación pública es solo el barrio y la
> ciudad; el mapa y las coordenadas siguen pendientes de R2.

**Criterios de aceptación**: búsqueda paginada, sin N+1 verificado con
tests, `room_addresses` nunca se serializa en ninguna respuesta pública.
- Estado (sesión 71): la búsqueda pública pagina por cursor; la ausencia de
  N+1 la comprueban los tests unitarios con 1 y 20 resultados;
  `room_addresses` no se consulta ni se nombra en el código de la aplicación
  (tests estáticos).
- Estado (2026-11-23, integrado en `master`): ver «Cumplimiento de los
  criterios de aceptación (Fase 4)», abajo.

**Cumplimiento de los criterios de aceptación (Fase 4)** (sobre `master`
`b67f008`; detalle en `PROGRESS.md`, sesión 77):
- **Búsqueda paginada: cumplido.** Cursor de 20 + 1, sin `count=exact`:
  `tests/unit/services-room-search.test.ts`,
  `tests/unit/public-rooms-pages.test.tsx` y E1
  (`tests/e2e/local/public-rooms.spec.ts`), en la CI de `master` (run
  `45245322252`). Son pruebas con el Supabase simulado; la búsqueda no se ha
  ejecutado contra PostgREST real.
- **Sin N+1 verificado con tests: cumplido.**
  `tests/unit/services-room-search.test.ts` («sin N+1: las mismas peticiones
  con 1 y con 20 resultados»), en la CI.
- **`room_addresses` nunca se serializa en ninguna respuesta pública:
  cumplido.**
  - Aplicación: `tests/unit/room-search-static.test.ts` y
    `tests/unit/rooms-crud-static.test.ts` (ningún archivo de la app la
    nombra).
  - Base de datos, en Supabase real (`roomly-validation-4`, run 28,
    `44842885713`): RO9 de la api-suite (otro usuario, el admin y anon no
    leen la dirección; la propietaria sí), `tests/db/23` (anon solo lee 20
    columnas de `rooms`), `tests/db/15` y P3 del preflight. La api-suite la
    ejecuta el runner, no la aplicación.
- **Tests en verde** (regla 8): CI de `master` (run `45245322252`, sobre
  `b67f008`).
- **Esquema instalado en un proyecto real:** run 27 (`42519140423`,
  `9ed20ed`), las 19 migraciones y el seed en una transacción, con P0–P6 en
  verde. Entre `9ed20ed` y `b67f008` solo cambian tests (PR #33) y
  documentación (PR #34).

**Alcance del cierre** (aceptado por el propietario el 2026-11-23; detalle en
`PROGRESS.md`, sesión 77). El propietario declaró el cierre técnico aparte,
con fecha 2026-11-24 (ver «Cierre de la Fase 4», abajo).
- **Condiciones de cierre:** los tres criterios escritos, la CI en verde, la
  instalación real del run 27 y la documentación de cierre. No se añaden
  criterios.
- **Fuera del cierre técnico, como tareas posteriores** (no bloquean):
  - el E2 real con la Fase 4, que no se ha ejecutado;
  - los pasos 4 (inspección de solo lectura), 7 (conciliación) y 8 (limpieza
    verificada) del procedimiento D2 de la 4.2, que queda incompleto. La
    conciliación y la limpieza son previas a retirar `roomly-validation-4`.
    La evidencia de borrado de Storage (IMG5 e IMG7) es de la API, no una
    verificación física de los archivos;
  - `roomly-validation-3` (actualizarlo o retirarlo);
  - «C-8»: según el supuesto del alcance aceptado, la exposición de
    `public_profile_previews` en el proyecto histórico de la Fase 1.
    **Abierto**, con prioridad alta; ese proyecto no se reactiva sin
    inspección o retirada.
- **Requisitos previos de otras actividades:**
  - B1 (la aprobación del Environment detiene de verdad un job) antes de
    cualquier run nuevo. No está demostrada con una evidencia identificada, y
    el run 28 se ejecutó sin ella;
  - el runtime de Next.js con la clave real, el despliegue y la medición de
    la subida de 4 MiB (R5), antes del primer despliegue.
- **Riesgos residuales aceptados:**
  - el recorrido del navegador por la Fase 4 no está probado contra Supabase
    real (sin E2), ni la búsqueda contra PostgREST real;
  - un run se puede despachar sin una segunda aprobación (B1); lo mitigan la
    guarda F1 y los inputs de confirmación;
  - posibles objetos o usuarios de prueba huérfanos en `roomly-validation-4`,
    un proyecto desechable y sin datos reales;
  - `roomly-validation-3` sin la 4.2–4.4 (anon conservaría el SELECT de tabla
    de `rooms`), sin datos reales;
  - «C-8», mientras siga abierto;
  - el límite del cuerpo de las peticiones del alojamiento, sin comprobar.
- **Tareas posteriores** (cada una con su autorización):
  1. alta: «C-8», inspeccionar (fases A–D del runbook) o retirar el proyecto
     histórico de la Fase 1 y rotar su clave;
  2. alta: B1, revisar la protección de los Environments `-3` y `-4` hasta
     ver un run en `waiting` que se rechaza sin ejecutar nada;
  3. media, después de B1: la conciliación antes y después, y la limpieza
     independiente en `-4` (0 inconsistencias, 0 usuarios `@test`, 0 objetos
     de prueba); después, rotar las claves y pausarlo;
  4. media: `roomly-validation-3`, actualizarlo (después de B1) o retirarlo;
  5. media, después de B1: el E2 con la Fase 4;
  6. antes del despliegue: el runtime real (staging), la clave en el servidor
     y la medición de los 4 MiB;
  7. opcional, después de B1: un caso de la api-suite para la búsqueda
     pública contra PostgREST real;
  8. backlog: el mapa (R2), la confirmación de la atribución (R1) y la
     revisión legal (Fase 3).
- El cierre técnico **no** autoriza el lanzamiento ni el uso con personas
  reales: siguen pendientes los requisitos previos de la Fase 3 y los de
  arriba.

**Cierre de la Fase 4 (2026-11-24)** (detalle en `PROGRESS.md`, sesión 78).
Es un cierre técnico: **no** autoriza el lanzamiento, el despliegue ni el uso
con personas reales.
- **Declaración expresa del propietario**, literal, escrita en el hilo del
  proyecto (2026-11-23, 23:48 UTC), con fecha de cierre 2026-11-24:
  «Declaro cerrada técnicamente la Fase 4 de ROOMLY con fecha 2026-11-24,
  según el alcance aceptado e integrado en `master` con el PR
  https://github.com/tackiie416/roomly/pull/35 (`9b666cd`). El cierre técnico
  no autoriza el lanzamiento ni el uso con personas reales; «C-8» y las
  tareas posteriores del alcance siguen abiertas.»
- **Criterios de aceptación:** cumplidos, según «Cumplimiento de los criterios
  de aceptación (Fase 4)», arriba. No se añaden criterios.
- **Pruebas:**
  - CI de `master` tras el PR #35 (run `45290318360`, sobre `9b666cd`):
    `lint-typecheck-test-build`, `db-security` y `e2e-local` en verde;
  - Supabase real: la instalación del run 27 (`42519140423`, P0–P6) y V1, el
    run 28 (`44842885713`), en `roomly-validation-4`.
- **Alcance aplicado:** el de «Alcance del cierre», arriba, sin cambios. Las
  exclusiones, los requisitos previos, los riesgos residuales y las ocho
  tareas posteriores siguen vigentes y abiertos. «C-8» **sigue abierto**, con
  prioridad alta.
- **Fase 5:** no empieza con este cierre, sino cuando el propietario lo
  confirme expresamente.

**Inicio** (2026-10-13): el propietario autorizó expresamente iniciar la Fase
4, tras una auditoría de su alcance (`PROGRESS.md`, sesión 42). El roadmap
original no define subfases; se añaden a medida que el propietario las
autoriza. Iniciar la Fase 4 no autoriza el lanzamiento: los requisitos
previos de la Fase 3 siguen pendientes.

Subfases:
- **4.0 Escrituras de habitaciones bloqueadas para cuentas desactivadas**:
  hecha en local y en la CI.
  - Migración `20261013120000_rooms_deleted_account_writes.sql`: la regla de
    las cuentas eliminadas de la Fase 2 (decisión B), que quedó pendiente
    para el resto de tablas, se aplica a `rooms`, `room_addresses` y
    `room_images`.
  - Tests: `tests/db/15_rooms_integrity.sql` y P3 del preflight (44
    políticas).
  - Sin CRUD, Storage ni búsqueda.
  - **Validada en Supabase real en el run 21 (2026-10-21)**; hasta entonces,
    sin validar. R8 la aplicó en `roomly-validation-3` y después pasaron el
    preflight (44 políticas), la suite SQL (con `15`), la api-suite y AU3/AU5.
    El E2 no se ejecutó (ver R8).
- **4.1 Datos e integridad, sin interfaz**: autorizada el 2026-10-15 con las
  decisiones R1, R2 (alcance mínimo), R6, R7 (publicación) y R9.
  Implementada y probada en local, incluida la carga de barrios oficiales
  (R1, 2026-10-16). Pendiente de la revisión y del merge del PR #26, que
  decide el propietario.
  - Migración `20261015120000_rooms_integrity_publication.sql`:
    - FK compuesta barrio ↔ ciudad;
    - catálogo cerrado de características, con su fuente única en
      `lib/validation/rooms.ts`;
    - CHECK de ocupación y de publicación;
    - GRANT por columnas en `rooms`: `status` fuera del INSERT, y
      `deleted_at`, las fechas, `approx_*`, `id` y `owner_id` reservados al
      servidor.
  - Migración de datos `20261016120000_barcelona_neighborhoods.sql` (R1): los
    73 barrios oficiales de Barcelona, idempotente, para instalaciones
    limpias y existentes.
  - Tests: `tests/db/16_rooms_publication.sql`,
    `tests/db/18_neighborhoods_catalog.sql`, P1 y P4 del preflight,
    `migration-upgrade-selftest` y `validation-infra`.
  - Decisión R7 sobre `status` (opción A, 2026-10-15): sin cambios en la
    migración; la fija `tests/db/17_rooms_status_transitions.sql` (ver R7).
  - Sin CRUD, Storage ni búsqueda.
  - **Validada en Supabase real en el run 21 (2026-10-21)**; hasta entonces,
    sin validar. R8 aplicó sus dos migraciones y después pasaron el preflight
    (P1 con los 73 barrios y las restricciones de `rooms`, P4 con su GRANT),
    la suite SQL `16`–`18` y RO1–RO9 de la api-suite. El E2 no se ejecutó
    (ver R8). La revisión y el merge del PR #26 siguen pendientes.
- **4.2 Fotos en Storage y visibilidad R7, con interfaz mínima de fotos**: decidida por el
  propietario el 2026-10-24 (Storage, limpieza de metadatos, R7, D17
  ampliada y R5) y el 2026-10-25 (D1–D4: bucket privado con URL firmadas,
  validación en un proyecto aislado, conciliación de solo lectura y N1, L3,
  L5 y L6_N2). **Reconstruida en local el 2026-10-29** en la rama
  `feature/phase4-2-rebuild`, en commits locales sin publicar: la
  implementación original se perdió con el contenedor sin haberse publicado
  (`PROGRESS.md`, sesión 63).
  - Migraciones `20261024120000_room_images_storage_visibility.sql` (R7,
    `room_images` solo del servidor, ruta canónica, posición, 8 fotos con
    subidas simultáneas, bloqueos para habitaciones retiradas o eliminadas y
    cuentas desactivadas, y el bucket) y
    `20261025120000_room_images_private_bucket.sql` (bucket privado, L6_N2).
    Quedaban 42 políticas, 14 triggers y 13 funciones (41 y 14 funciones
    desde la sesión 65, abajo).
  - Código: `lib/validation/room-images.ts`, `lib/images/sanitize-room-image.ts`
    (sharp 0.35.5 desde la sesión 64, dependencia directa) y
    `lib/services/room-images.ts`, el tercer servicio con service_role (D17).
  - Tests: `tests/db/19`, `20` y `concurrency_room_images.sh`; los unitarios
    del sanitizador, del servicio y de la validación; el preflight de la 4.2
    (P1–P4 y P6) con sus mutaciones; `migration-upgrade-selftest`; y la
    conciliación con su selftest.
  - R8 conserva su referencia: el preflight de llegada es la copia congelada
    `tests/supabase/phase4-final-preflight.sql` (`docs/SUPABASE_VALIDATION.md`,
    «Copia congelada del preflight de la 4.1»).
  - **Cierre local (sesión 64, 2026-10-29), autorizado por el propietario:**
    - dependencias sin alertas de `npm audit` (sharp 0.35.5, next 16.4.3,
      zod 4.6.7 y transitivas; `docs/SECURITY.md`, «Dependencias»);
    - Server Actions de subir y quitar fotos y de borrar una habitación, y
      `serverActions.bodySizeLimit` de 5 MB;
    - borrado seguro de habitaciones desde el servidor, con limpieza
      verificada de Storage (`lib/services/rooms.ts`);
    - interfaz mínima: `/habitaciones/[id]/fotos`, `/habitaciones/[id]/borrar`
      y `/habitaciones/borrada`;
    - tests unitarios, de páginas y E1 (`room-photos.spec.ts`), en commits
      locales sin publicar.
  - **Endurecimiento del borrado (sesión 65, 2026-10-30), autorizado por el
    propietario**, también en commits locales sin publicar:
    - migración `20261030120000_rooms_delete_server_only.sql`: los clientes
      ya no pueden borrar `rooms` (REVOKE de DELETE y TRUNCATE, sin
      `rooms_delete_own`). La función `delete_own_room` (SECURITY INVOKER,
      solo service_role) comprueba la cuenta y la propiedad, bloquea la
      habitación, valida las rutas y borra. Quedan 41 políticas, 14 triggers
      y 14 funciones;
    - `lib/services/rooms.ts` pasa a ser el cuarto servicio con service_role
      (D17 ampliada), solo para esa función. Storage se limpia solo con las
      rutas que devuelve;
    - la cascada desde `profiles` y `auth.users` sigue sin limpiar Storage
      (no hay borrado de cuenta, H6). La conciliación la detecta;
    - el cuerpo real de una subida de 4 MiB, medido en local: 4 195 232
      bytes. Cabe con margen en la referencia de 4,5 MB, así que se conserva
      la subida por Server Action. No está comprobado en Vercel ni en
      Netlify.
  - Sin CRUD de habitaciones: todavía no se crean ni editan desde la app, así
    que la interfaz de fotos solo se alcanza con una habitación ya existente.
    (Desde la sesión 68, el CRUD existe en local: ver la 4.3.)
  - **Sin validar en Supabase real** ni con la API de Storage real.
    `roomly-validation-3` sigue en la 4.1, y el preflight vigente ya no pasa
    contra él. La validación (D2) necesita su autorización.
  - **Publicada (2026-10-30, con autorización):** rama remota
    `feature/phase4-2-rebuild` en `181e57f` y PR #28 en borrador, apilado
    contra `claude/phase4-r8-upgrade-tool`. La CI de ese head (run
    `41114709970`) pasó en verde. Sin merge ni validación real.
- **4.3 CRUD de habitaciones propias** (sesión 68, 2026-10-30): autorizado
  por el propietario, **en local**, en la rama `feature/phase4-3-rooms-crud`
  (apilada sobre la 4.2), con commits sin publicar.
  - Crear en borrador, listar las propias, editarlas y cambiar su estado
    según R7 (opción A), sin migraciones y sin service_role (D17 sin
    cambios).
  - Rutas `/habitaciones`, `/habitaciones/nueva` y
    `/habitaciones/[id]/editar`, integradas con las fotos y el borrado de la
    4.2. Funcionan sin JavaScript.
  - Ubicación solo con ciudad y barrio (R2), con la atribución del catálogo
    de barrios (R1) en esas pantallas.
  - A un admin, una habitación ajena le da 404: el CRUD no es la moderación
    (Fase 7).
  - Tests unitarios, estáticos y E1 (`rooms-crud.spec.ts`). Sin validar en
    Supabase real ni en la CI.
  - Fuera de alcance: búsqueda, filtros y detalle público (R3, R4), el mapa
    (R2) y la moderación.

- **4.4 Búsqueda y detalle públicos** (sesión 71, 2026-10-31): autorizada
  por el propietario con R3 y R4 decididos (abajo), **en local**, en la rama
  `feature/phase4-4-public-search` (apilada sobre la 4.3, desde `ce803ae`),
  con commits sin publicar.
  - Seguridad de anon antes de abrir nada (migración
    `20261031120100_public_read_minimum.sql`):
    - `rooms`: anon pierde el SELECT de tabla (las 26 columnas, también
      `owner_id`, `approx_*`, `status`, `deleted_at` y las fechas) y sus
      REFERENCES y TRIGGER, y recibe SELECT solo de las 20 columnas de los
      DTO públicos. PUBLIC, sin privilegios. `authenticated` y R7, sin
      cambios;
    - `room_images_select` se divide en `room_images_select_public` (R7) y
      `room_images_select_own` (solo authenticated): la antigua leía
      `rooms.owner_id` en una subconsulta, que anon ya no puede leer. Pasan
      a ser 42 políticas;
    - **hallazgo grave corregido:** anon y authenticated tenían todos los
      privilegios sobre la vista `public_profile_previews`, que se puede
      actualizar y se ejecuta con los privilegios de su dueño. En local, un
      usuario autenticado se puso `role = 'admin'` y anon cambió el nombre
      de otra persona. Ahora anon y PUBLIC no tienen nada y authenticated
      solo SELECT. El fallo viene de `20260925120100` y está en `master` y,
      previsiblemente, en los proyectos de validación
      (`docs/SECURITY.md`, «Fase 4.4»).
  - Fecha de publicación (migración `20261031120000_rooms_published_at.sql`):
    `published_at`, que pone el trigger `trg_rooms_published_at` al insertar
    una activa o al pasar a `active` desde otro estado; una edición ordinaria
    no la cambia y nadie la escribe a mano. Las activas anteriores reciben
    `created_at` como aproximación documentada. `chk_rooms_published_at` y el
    índice parcial `idx_rooms_public_recent`. 15 triggers y 15 funciones.
  - Código: `lib/supabase/public.ts` (cliente de un visitante, sin sesión),
    `lib/validation/room-search.ts`, `lib/services/room-search.ts` y
    `listRoomCovers` en `lib/services/room-images.ts`. Sin service_role
    nuevo: el servicio de fotos solo firma las rutas que el visitante acaba
    de leer.
  - Rutas `/[city]/habitaciones` y `/[city]/habitaciones/[id]`, sin sesión,
    dinámicas (sin ISR), con formulario GET, los cuatro órdenes, paginación
    por cursor, 404 indistinguible, canónica y `noindex` en las variantes.
    Funcionan sin JavaScript.
  - Aviso en el formulario de publicación: no escribir teléfonos, correos,
    enlaces de contacto ni la dirección exacta. Nada lo filtra.
  - Tests: `tests/db/22` y `23`, el preflight vigente y sus mutaciones,
    `migration-upgrade-selftest` (UP5b), unitarios (validación, servicio,
    páginas, estáticos y N+1) y E1 (`public-rooms.spec.ts`). **Sin validar en
    Supabase real, en la CI ni en un despliegue**; el E2 no la cubre.
  - Fuera de alcance: relevancia, compatibilidad y distancia (R3), el mapa
    (R2), el contacto («Me interesa», Fase 5) y la moderación (Fase 7).

**Decisiones del propietario** (auditoría del 2026-10-13). Del 2026-10-15
son las de R1, R2 (alcance mínimo), R6, R7 (publicación y estado) y R9; las
demás siguen sin tomar:
- **R1.** Barrios de referencia: qué lista y de qué fuente. El seed no tiene
  barrios.
  - **Decidido (2026-10-15):** barrios oficiales de fuentes municipales,
    empezando por Open Data BCN, cargados con una migración de datos
    idempotente, sin coordenadas, y sin inventar barrios de otras ciudades.
  - Hecha en la 4.1: la coherencia barrio ↔ ciudad de `rooms`.
  - **Carga, implementada (2026-10-16, 4.1):** migración
    `20261016120000_barcelona_neighborhoods.sql`.
    - Fuente: © Ajuntament de Barcelona, Open Data BCN
      (`BarcelonaCiutat_Barris.json`, facilitado por el propietario),
      licencia CC BY 4.0.
    - Verificado por el propietario en datos.gob.es (sesión 69): el conjunto
      es «Unidades administrativas de la ciudad de Barcelona» (Ayuntamiento
      de Barcelona, Open Data BCN) y `BarcelonaCiutat_Barris.json` es uno de
      sus recursos; licencia CC BY 4.0. Identificadores y enlaces en
      `docs/DATABASE.md`.
    - 73 barrios de los 10 districtes, verificados en el archivo; nombre
      oficial y slug derivado, sin coordenadas.
    - Crea Barcelona si falta, con los valores del seed, y se detiene sin
      cambiar nada ante barrios incompatibles. Detalle en
      `docs/DATABASE.md`.
  - **Pendiente:** mostrar la atribución del Ajuntament en la interfaz donde
    se vean los barrios (decisión de producto) y otras ciudades, cuando se
    activen.
    - Desde la sesión 68 (4.3, en local) la muestran el alta, la edición y el
      listado de habitaciones. Siguen sin ella el onboarding y
      `/preferencias`, y falta confirmarla antes del lanzamiento.
    - **Hecha en local en la sesión 69:** un único componente, con los
      metadatos verificados, en el alta, la edición y el listado de
      habitaciones, en el onboarding y en `/preferencias`, también sin
      JavaScript. `/explorar` muestra nombres de barrios de los candidatos
      sin atribución: queda para decidir. La confirmación antes del
      lanzamiento (condición de D1) sigue siendo del propietario.
    - **Sesión 70:** también en `/explorar`, debajo de la lista, cuando
      alguna tarjeta muestra zonas (nombres de `neighborhoods`), con el
      mismo componente.
- **R2.** Ubicación aproximada: solo el barrio, o coordenadas difuminadas con
  mapa; el proveedor (Mapbox está recomendado, sin confirmar) y la
  distancia a la universidad, que no tiene coordenadas.
  - **Decidido (alcance mínimo, 2026-10-15):** en la Fase 4 solo la zona
    (barrio y ciudad), sin pedir ni guardar la dirección exacta desde la
    futura interfaz.
  - `approx_lat`/`approx_lng` quedan reservadas al servidor desde la 4.1.
  - Sesión 71 (4.4, en local): la búsqueda y el detalle públicos muestran
    solo el barrio y la ciudad. anon no puede leer `approx_lat` ni
    `approx_lng` (GRANT por columnas, `20261031120100`), y `room_addresses`
    no se consulta.
  - **Pendiente:** el mapa, el proveedor y la distancia.
- **R3.** Qué órdenes entran en la búsqueda. «Relevancia» no está definida, y
  «compatibilidad» exigiría usar service_role fuera de los dos servicios de
  D17.
  - Corrección de la sesión 71: cuando se escribió, D17 tenía dos servicios
    con service_role. Hoy son cuatro: `matching.ts`, `compatibility.ts`,
    `room-images.ts` (4.2) y `rooms.ts` (sesión 65), fijados por
    `tests/unit/admin-client-usage.test.ts`. El razonamiento no cambia: la
    compatibilidad seguiría exigiendo service_role fuera de ellos.
  - **Decidido (2026-10-31) e implementado en local (4.4):** cuatro órdenes:
    «Más recientes» (`published_at DESC, id DESC`, por defecto), precio
    ascendente, precio descendente y disponibilidad más próxima
    (`available_from`), todos con desempate por `id`. Sin relevancia,
    compatibilidad ni distancia.
  - Filtros de §13 (`ROOMLY_MASTER_SPEC.md`): ciudad (de la ruta), barrios
    de esa ciudad, precio máximo, fecha de entrada (disponible ese día o
    antes), meses de estancia (dentro del mínimo y el máximo, sin límite si
    no los tiene), características (todas las marcadas, `features @>`),
    mascotas y tabaco (sí, no o indiferente), solo estudiantes (activado:
    `students_only = true`; desactivado, sin condición), y dos filtros de
    cantidad distintos: dormitorios de la vivienda (`total_rooms`) y
    personas con las que se convivirá (`total_roommates`), como máximo.
  - Paginación por cursor: 20 por página, se piden 21, sin `count=exact`. No
    es una instantánea: un anuncio que cambia de precio o de fecha mientras
    alguien pasa páginas puede cambiar de sitio.
- **R4.** Búsqueda con sesión o pública.
  - **Decidido (2026-10-31) e implementado en local (4.4):** pública, sin
    sesión e indexable (§34), sin identidad de la propietaria (ni nombre, ni
    avatar, ni `owner_id`). Las páginas leen siempre como un visitante
    anónimo, también con sesión: la propietaria y el admin ven lo mismo que
    cualquiera.
- **R5.** Fotos: número máximo, tamaño, tipos MIME y compresión. Además, cómo
  probar las políticas de Storage, que `test:db` no cubre.
  - **Decidido (2026-10-24) e implementado en local (4.2):** 8 fotos por
    habitación; 4 MiB exactos en la aplicación y 5 MiB en el bucket; JPEG,
    PNG o WebP a la entrada, reconocidos por su contenido, y WebP de calidad
    80, a 2048 px como mucho y sin metadatos, a la salida.
  - Las tablas de Storage se prueban en local con el shim
    (`tests/db/19`); la API de Storage real, no.
  - `serverActions.bodySizeLimit` de 5 MB, con la Server Action (sesión 64,
    `tests/unit/next-config.test.ts`).
  - **Pendiente:** comprobar el límite del cuerpo de las peticiones del
    alojamiento, que no se ha podido consultar en esta sesión
    (`docs/SECURITY.md`, «Subida de archivos»).
- **R6.** Catálogo de `features`, cerrado o libre.
  - **Decidido e implementado (2026-10-15, 4.1):** catálogo cerrado de 12
    claves (`wifi`, `heating`, `air_conditioning`, `elevator`,
    `washing_machine`, `dishwasher`, `balcony`, `furnished`,
    `private_bathroom`, `double_bed`, `desk` y `exterior`), con sus
    etiquetas.
  - La base de datos rechaza las claves de fuera y las repetidas.
- **R7.** Si las habitaciones de una cuenta desactivada dejan de ser
  públicas, y qué exige pasar de `draft` a `active`. Hoy siguen siendo
  públicas, y la 4.0 no lo cambia.
  - **Publicación, decidida e implementada (2026-10-15, 4.1):** `active`
    exige, además de los campos obligatorios del esquema, un barrio de su
    ciudad y la ocupación, sin fotos todavía.
  - **Estado, decidido (opción A, 2026-10-15):** la propietaria actualiza
    `status`.
    - Al crear no lo fija: toda habitación nace `draft`.
    - Después la mueve entre `draft`, `active`, `paused` y `rented`; a
      `active`, solo completa.
    - No pone ni quita `removed`, que sigue siendo del admin y del servidor
      (trigger H5).
    - Siguen el bloqueo de cuentas desactivadas de la 4.0 y service_role sin
      cambios.
    - Sin función privilegiada nueva ni cambios en D17.
    - Lo fija `tests/db/17_rooms_status_transitions.sql`. No cambia los
      criterios de aceptación de la Fase 4.
  - **Visibilidad, decidida (2026-10-24) e implementada en local (4.2):** una
    habitación activa de una cuenta desactivada deja de ser pública, y sus
    fotos también; se oculta al leer, sin cambiar datos, y el admin activo
    sigue leyendo las fotos ocultas. Sin validar en Supabase real.
- **R8.** Cómo validar en Supabase real las migraciones de la Fase 4.
  `roomly-validation-3` ya tiene el esquema y `apply_migrations` no aplica
  migraciones sobre uno existente. Un run actual fallaría ya en P1 (situación
  anterior al run 21; desde entonces el proyecto tiene la Fase 4, ver abajo).
  - **Decidido (2026-10-17):** R8 antes de decidir el merge del PR #26.
    Primero se implementa y prueba en local una herramienta; todavía no se
    actualiza `roomly-validation-3` ni se crea `roomly-validation-4`.
  - **Herramienta preparada** (`tests/supabase/phase4-upgrade.sh`, entrada
    `phase4_upgrade` del workflow; sin ejecutar hasta el run 20, ver abajo):
    aplica solo las tres migraciones de la Fase 4 sobre el esquema de la
    Fase 3, con `dry_run` (siempre
    `ROLLBACK`) y `apply` (confirmación aparte). Detalle en
    `docs/SUPABASE_VALIDATION.md`.
  - **Revisión de seguridad (2026-10-17):** sin hallazgos críticos. Sus
    cuatro hallazgos menores ya están corregidos y probados en local: entrega
    de WARNING (`client_min_messages`, `R8-MSG` y avisos de éxito
    obligatorios), mensajes de resultado incierto en la pasada con `COMMIT`,
    SHA-256 del preflight vigente y `timeout-minutes: 20`.
  - **Segunda revisión (2026-10-17):** sin hallazgos críticos, altos ni
    medios. Sus hallazgos bajos B1–B5 están corregidos y probados en local:
    - el flujo se construye entero antes de conectar, desde copias
      verificadas, y las dos pasadas leen el mismo cuerpo;
    - el `COMMIT` solo cuenta si psql llega a la última línea del flujo;
    - las señales dan «nada confirmado» o «incierto» según la etapa;
    - procedimientos de recuperación y de cambio del SHA-256 en
      `docs/SUPABASE_VALIDATION.md`;
    - la documentación de la CI separa lo verificado en local del verde de
      la CI.
  - **Tercera revisión (2026-10-18):** un hallazgo medio y uno bajo,
    corregidos y probados en local:
    - M1: el validador compartido rechaza los meta-comandos de psql en
      cualquier posición de la línea, y lo que psql podría leer de otra
      manera (`\'` en una cadena, `$$` pegado a un nombre);
    - L1: una línea `ERROR:` con psql terminado en 0 ya no deja una pasada
      como válida.
  - **`dry_run` real (run 20, 2026-10-18):** «dry_run correcto»; la
    transacción terminó en `ROLLBACK`, sin efectos.
  - **Decisiones D1–D8 del propietario (2026-10-19, 23:59 UTC; el 20 en
    hora peninsular)** para el `apply`:
    licencia y atribución de los barrios aceptadas para el proyecto de
    validación, riesgo residual sin reversión sencilla aceptado, migraciones
    y archivos fijados congelados, controles adicionales en el Environment
    (opción B), reparto de la revisión del log, *Configure* de Netlify no
    necesaria ahora, claves copiadas de nuevo y `a8e5028` como SHA previsto.
    Detalle en `PROGRESS.md`, sesión 58.
  - **`apply` real (run 21, `39521485133`, `a8e5028`, 2026-10-21):**
    - lo lanzó el propietario, con su autorización expresa;
    - «apply correcto»: las tres migraciones de la Fase 4 están aplicadas en
      `roomly-validation-3`;
    - después pasaron el preflight, la suite SQL `01`–`18`, la api-suite
      62/62 y AU3/AU5;
    - `migrate` y el E2 se omitieron: el E2 no está validado con la Fase 4;
    - no hubo ninguna aprobación del Environment, aunque D4 las preveía, y
      la causa está sin determinar;
    - detalle en `docs/SUPABASE_VALIDATION.md` («Resultado: run 21»).
  - **Migraciones nuevas de la 4.4 (sesión 71):** `20261031120000` y
    `20261031120100` no forman parte de R8 ni de su congelación (D3): las
    copias fijadas (`phase3-baseline-preflight.sql`,
    `phase4-upgrade-baseline.sql`, `phase4-final-preflight.sql`) y los pins
    de `phase4-upgrade.sh` no cambian. Solo el preflight vigente
    (`tests/supabase/preflight.sql`) las conoce. Su validación en real
    seguirá D2 (instalación limpia en un proyecto aislado) y necesita su
    propia autorización; ningún run las ha ejecutado.
  - **Pendiente:**
    - revisar el Environment (por qué no hubo aprobaciones) antes de
      cualquier otro run;
    - la comprobación independiente de la limpieza;
    - el E2 con la Fase 4, con su autorización;
    - los PR #26 y #27 ya están integrados (`5cfcc83` y `5843ea1`,
      2026-11-05). La congelación de D3 sigue vigente.
- **R9.** Qué significa `total_roommates`, que el esquema marca como ambigua.
  - **Decidido e implementado (2026-10-15, 4.1):** `total_roommates` es el
    número de personas con las que convivirá quien entre, sin contarse a sí
    mismo (≥ 0), y `total_rooms` el de dormitorios de la vivienda (≥ 1).
  - Cada anuncio es una habitación, y los dos campos son obligatorios para
    publicar.

## Fase 5 — Interest

Favoritos, "me interesa", detección de interés mutuo → creación de match
desde el servidor (nunca desde el cliente).

Desde la Fase 3 (D14 y la especificación cerrada): «Ver perfil» de terceros y el botón
«Me interesa» de la tarjeta de `/explorar` llegan aquí; `/matches` queda para
los matches mutuos. Cuando exista «Ver perfil», el acceso solo debe permitirse
si quien mira pasa los filtros duros con esa persona o ya hay match, para
impedir enumerar perfiles por id.

**Criterios de aceptación**: test que verifica que un intento de INSERT
directo a `matches` desde un cliente autenticado (sin pasar por el
servicio) falla por RLS.

### Estado (2026-11-25): Fase 5.1 implementada en local, sin merge ni validación real

Autorizada por el propietario el 2026-11-25 («Autorizo expresamente a empezar
la Fase 5»). Detalle: `PROGRESS.md`, sesión 80.

- **Hecho (5.1, «Me interesa» y match mutuo):**
  - migración `20261126120000`: `interests` y `matches` sin escritura de
    clientes (authenticated solo SELECT de sus filas; anon nada), sin
    `interests_insert_own` ni `interests_delete_own` (40 políticas), triggers
    `trg_interests_integrity` y `trg_matches_integrity` (también para
    service_role) y las funciones `record_interest` y `withdraw_interest`
    (SECURITY INVOKER, EXECUTE solo de service_role, bloqueo por pareja y
    READ COMMITTED obligatorio);
  - `lib/services/interests.ts` (quinto servicio con service_role, solo para
    esas dos rpc) y `evaluateCounterparts` en `lib/services/matching.ts`:
    solo se envía un interés a quien saldría en `/explorar`, con el score del
    motor de TypeScript;
  - «Me interesa», «Hacer match» y «Retirar» en `/explorar`, y la página
    `/matches` (matches, recibidos y enviados), sin JavaScript;
  - **criterio de aceptación cumplido en local:** `tests/db/26` (IM1: INSERT
    directo de `authenticated` en `interests` y `matches` rechazado, 42501) y
    `tests/db/concurrency_interests.sh` (el match mutuo no se pierde con
    envíos simultáneos). Sin validar en Supabase real.
- **Hecho en la 5.2 (sesión 81, rama `claude/fase5-2-ver-perfil`, sin
  merge):** «Ver perfil» en `/explorar/<id>`, con la regla de acceso de arriba
  (404 indistinguible), y los dos puntos del backlog de la Fase 3 (preguntas
  sin responder señaladas y confirmación al terminar el test).
- **Pendiente de la Fase 5, con decisión del propietario:**
  - favoritos (`favorites`): excluidos por el propietario por ahora;
  - el interés con contexto de habitación y deshacer un match: hechos en la
    sesión 82 (Fase 6);
  - avisos por email de intereses o matches;
  - aplicar `20261126120000` en un proyecto real y validarla, con
    autorización (ver `docs/SUPABASE_VALIDATION.md`).

## Fase 6 — Chat

Conversaciones vía Supabase Realtime, mensajes, contador de no leídos,
bloquear, reportar.

**Estado (sesión 82, en local, sin merge ni validación real):** chat entre
matches (`20261127120000`): una conversación por match, `/mensajes` con no
leídos, paginación por cursor, envío sin duplicados, deshacer match (cierra
el chat) y Realtime opcional (`NEXT_PUBLIC_CHAT_REALTIME`, con «Actualizar»
como respaldo). También el interés por habitación de la Fase 5 («Me interesa
esta habitación», la identidad solo en `/matches`). El criterio de la RLS lo
cubren `tests/db/02` y `27`; «en tiempo real» depende de activar Realtime.
Pendientes: bloquear y reportar, la retención de los mensajes tras deshacer
un match y aplicar la migración en un proyecto real (con autorización).

**Sesión 83 (en local, rama `claude/fase6-bloqueo-reportes`, apilada sobre la
de la sesión 82; sin merge ni validación real):** bloquear y desbloquear
(desde «Ver perfil» y el chat; lista en `/ajustes/bloqueos`), reportar
(`/reportar/<id>`, con «Bloquear también») y la revisión de reportes en
`/admin/reportes`, con la migración `20261128120000`: `user_blocks`,
`interest_log`, límites de intereses por registro (por habitación, cuentas
nuevas y misma persona), integridad de `reports` y auditoría de admin solo
de añadir. Diseño de borrado de cuenta y conservación:
`docs/PRIVACY_RETENTION.md`. Siguen pendientes: los plazos de conservación
(decisión con legal), aplicar las migraciones en un proyecto real y las
acciones de admin sobre la cuenta reportada (Fase 7).

**Criterios de aceptación**: dos usuarios en un match pueden chatear en
tiempo real; un tercer usuario no puede leer esa conversación ni aunque
conozca el UUID (verificado con test de RLS).

## Fase 7 — Admin

Dashboard, gestión de usuarios, habitaciones, reportes, métricas básicas.

**Criterios de aceptación**: `/admin` inaccesible para un usuario no-admin
tanto por RLS como por el chequeo de servidor (dos tests independientes);
toda acción de moderación queda en `admin_action_logs`.

**Estado (sesión 84, 2026-11-27): implementada en local, en la rama
`claude/project-thread-5tguj4`, sin merge y sin validar en Supabase real.**
Autorizada por el propietario el 2026-11-27. No se declara cerrada: falta el
merge, la CI y, para el uso real, aplicar la migración con autorización.
- Migración `20261129120000_admin_moderation.sql`: políticas de admin solo de
  lectura y diez funciones `admin_*` (SECURITY DEFINER, `is_admin()`, registro
  en la misma transacción); `admin_action_logs` inmutable para todos los
  roles. Detalle en `docs/SECURITY.md`, «Fase 7 — Administración».
- Panel: `/admin` (resumen), `/admin/usuarios` y su ficha (buscar, filtrar,
  estado, reportes relacionados, suspender y reactivar),
  `/admin/habitaciones` y su ficha (buscar, filtrar, reportadas, retirar y
  restaurar), `/admin/reportes` (pendiente, en revisión, resuelto y
  descartado, con motivo, medida y responsable) y `/admin/metricas`
  (recuentos agregados). Sin JavaScript, con confirmación en el servidor.
- Cumplimiento de los criterios:
  - inaccesible para un no-admin por la base de datos: `tests/db/29` (AM1–AM3)
    y, en el servidor, `requireAdmin()` en cada página y acción
    (`admin-pages-static`, `admin-actions`, `services-admin` y E1
    `admin-panel.spec.ts`): dos capas probadas por separado;
  - toda acción de moderación queda en `admin_action_logs`: AM4–AM7 y E1.
- Pendiente de decisión: si una cuenta de admin con acciones registradas
  debe poder borrarse algún día (hoy no, por la FK de `admin_id`; afecta a
  H6). Reportar una habitación desde su ficha pública (hoy solo se reportan
  personas) queda para un PR posterior.

## Fase 8 — Polish

Responsive, accesibilidad, SEO técnico (metadata, sitemap, robots,
Open Graph), rendimiento, estados de error/carga/vacío, revisión de
seguridad completa.

## Fase 9 — Beta

Producción, analítica (PostHog), monitoring, backups, política de
privacidad y términos (con el DPO/legal — no los redacta Claude),
feedback. Lanzamiento a un grupo pequeño de usuarios en Barcelona.

---

## Roadmap post-MVP (referencia, sin fecha)

**V2**: grupos de piso, verificación telefónica y universitaria real,
favoritos avanzados, notificaciones push, app móvil (Expo).

**V3**: grupos para buscar piso, propietarios profesionales, verificación
de viviendas, premium, anuncios destacados.

**V4**: reservas, pagos (Stripe), contratos, seguros.

**V5**: universidades/residencias como clientes, empresas, expansión
internacional.

Nada de esto se construye antes de que el paso anterior tenga demanda
demostrada (sección 31 del brief).
