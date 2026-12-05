# Staging aislado: preparación, despliegue, smoke tests y rollback

Sesión 87 (2026-11-28). **Preparación sin ejecutar:** nada de esto se ha
hecho contra un servicio real. Claude no ha conectado ni tocado Netlify,
Vercel ni Supabase, y no ha desplegado nada. Cada paso marcado (P) lo hace el
propietario, y los marcados (C) los puede hacer Claude solo con autorización
expresa (`CLAUDE.md`: cada run, migración remota o apertura del registro).
La lista corta de decisiones está en `docs/LAUNCH_CHECKLIST.md`.

## 1. Qué es «staging aislado»

- Un **proyecto de Supabase nuevo**, solo para staging, en región EU. Nunca
  `uwxb…` (Fase 2), el histórico de la Fase 1, `roomly-validation-3` ni
  `roomly-validation-4`: los de validación se crean y se limpian con el
  workflow manual y no deben recibir tráfico de una app desplegada.
- Un **sitio de la plataforma de alojamiento solo para staging**, con su
  dominio (por ejemplo `staging.<dominio>`), sin Auto Publishing hacia
  producción y con sus propias variables de entorno.
- **Deploy Previews:** que no compartan las variables de staging ni de
  producción. Lo más simple es que no tengan `SUPABASE_SERVICE_ROLE_KEY` y
  apunten a un proyecto sin datos reales, o que estén desactivados
  (`docs/ENVIRONMENT.md`, «Alojamiento»).
- **Sin datos reales:** solo cuentas de prueba creadas para staging. El
  registro público de Auth, cerrado salvo en las ventanas de prueba.

## 2. Variables de entorno (sin valores)

| Variable | Dónde | Regla |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | build y servidor | `https://<ref>.supabase.co` del proyecto de staging |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | build y servidor | clave anon (o `sb_publishable_…`) del **mismo** proyecto |
| `SUPABASE_SERVICE_ROLE_KEY` | **solo servidor** (variable secreta de la plataforma, nunca en el build del cliente) | service_role (o `sb_secret_…`) del mismo proyecto. Claude no la ve ni la configura |
| `NEXT_PUBLIC_SITE_URL` | build y servidor | `https://` del dominio de staging, sin ruta |
| `NEXT_PUBLIC_CHAT_REALTIME` | build | `false`. Desde la sesión 95, `messages` no está en `supabase_realtime` (`20261203120000`) |
| `PREVIEW_ALLOWED_SUPABASE_REFS` | solo previews (opcional) | refs de los proyectos declarados para previews; sin él, un preview con Supabase falla la guarda (`docs/NETLIFY_PREVIEWS.md`) |
| `DEPLOY_PRODUCTION_SUPABASE_REF`, `DEPLOY_STAGING_SUPABASE_REF` | al comprobar (opcional) | refs que un preview nunca puede usar, aunque estén en la allow-list. Desde la sesión 91, también para `--target=staging` y `--target=production`: staging solo puede usar el suyo y nunca el de producción, y al revés |
| `DEPLOY_FORBIDDEN_SUPABASE_REFS` | solo al comprobar (opcional) | refs (o prefijos) que nunca deben usarse, separados por comas: los de validación y el histórico |
| `NODE_ENV` | la pone la plataforma | `production` |

Las de mapas, email, analítica y pagos de `.env.example` no las usa todavía
ninguna funcionalidad; no hace falta definirlas en staging.

### Comprobación sin conectarse a nada

```
DEPLOY_FORBIDDEN_SUPABASE_REFS=<refs de validación> \
  npm run check:deploy-config -- --target=staging
```

`scripts/deploy-config-check.mjs` (tests en
`tests/unit/deploy-config-check.test.ts`) lee las variables del proceso y
nunca imprime un valor. Falla (código 1) si:

- falta una variable obligatoria;
- la URL de Supabase no es https, es local, tiene ruta o es de un proyecto
  prohibido (`uwxb…` siempre, más los de `DEPLOY_FORBIDDEN_SUPABASE_REFS`);
- las claves son iguales, una tiene el rol equivocado o son de otro proyecto
  (cuando son JWT, por su `ref`), o la pública es una clave secreta;
- alguna `NEXT_PUBLIC_*` contiene la clave service_role, un JWT de
  service_role, una `sb_secret_…` o lleva `SERVICE`/`SECRET` en el nombre;
- `NEXT_PUBLIC_SITE_URL` no es https, es local, tiene ruta o es la de
  Supabase; en `--target=production`, si parece un dominio de staging;
- (sesión 91) con `DEPLOY_STAGING_SUPABASE_REF` o
  `DEPLOY_PRODUCTION_SUPABASE_REF`, staging usa otro proyecto que el suyo o
  el de producción, o producción el de staging;
- (sesión 91) el entorno de la app tiene alguna variable de las
  herramientas: `STAGING_DB_URL`, `E2E_MAILBOX_CONFIG` o
  `SUPABASE_VALIDATION_*`. En la máquina de quien ejecuta `scripts/staging/`
  es normal tenerlas: por eso `scripts/staging/run.sh check-config` las
  quita antes de comprobar.

Con claves en formato no reconocido o una URL de Supabase propia solo avisa.
Se ejecuta en el entorno de build de la plataforma (como paso previo al
build) o en una máquina con las variables cargadas, nunca pegando claves en un
chat.

## 3. Supabase de staging (P, con C autorizado para las migraciones)

1. (P) Crear el proyecto en región EU; anotar el ref.
2. (P) Auth:
   - Site URL y Redirect URLs: solo `https://<staging>/callback` (y nada
     de `localhost`);
   - SMTP propio (Resend, EU) o el de Supabase solo para pruebas;
   - registro público cerrado salvo en las ventanas de prueba;
   - caducidad del JWT: valorar bajarla de 1 h (afecta al JWT residual tras
     eliminar una cuenta, `docs/PRIVACY_RETENTION.md`).
3. (P) Marcar la base de datos del proyecto, una sola vez, desde el SQL
   editor: `comment on database postgres is 'roomly-staging';`. Sin esa marca
   exacta las herramientas de staging no hacen nada, y la guarda de
   validación (`tests/supabase/guard.sh`) rechaza `roomly-staging`: un
   proyecto de staging no puede usarse para runs de validación ni al revés.
4. (C, autorizado) Aplicar **todas** las migraciones de `master` y el seed
   con `scripts/staging/apply-migrations.sh` (sección 3.1). Hoy son 26, desde
   la Fase 0 hasta `20261202120000_suspended_account_deletion.sql`.
5. (C) Preflight P0–P6 con `scripts/staging/preflight.sh` (21 tablas, 43
   políticas, 27 triggers, 51 funciones). La suite SQL de `tests/db` usa
   transacciones con ROLLBACK, pero crea y borra usuarios de prueba: solo en
   staging vacío y con autorización.
6. (P) Bucket `room-images`: privado (lo crea la migración; comprobar en el
   panel que no se ha hecho público).
7. (P) Primer admin: cambiar el rol desde el SQL editor (service_role), nunca
   desde la app.

### 3.1. Herramientas de staging (`scripts/staging/`, sesión 88)

Preparadas y probadas solo en local (`scripts/staging/staging-selftest.sh`,
dentro de `npm run test:infra`). **Nunca se han ejecutado contra un proyecto
real**; la primera ejecución necesita autorización.

Variables (se cargan en la shell de quien ejecuta, nunca en el repositorio
ni en un chat):

| Variable | Obligatoria | Qué es |
| --- | --- | --- |
| `STAGING_PROJECT_REF` | sí | ref del proyecto de staging (20 caracteres `a-z0-9`) |
| `STAGING_DB_URL` | sí | cadena de conexión del pooler o directa; secreta. Debe contener `postgres.<ref>:` o `@db.<ref>.supabase.co` |
| `STAGING_CONFIRM` | sí | confirmación manual: el texto exacto `roomly-staging` |
| `STAGING_SUPABASE_URL` | no | si se da, debe ser `https://<ref>.supabase.co` |
| `DEPLOY_FORBIDDEN_SUPABASE_REFS` | no | refs prohibidos, separados por comas, además de `uwxb…` |

La guarda (`scripts/staging/guard.sh`) aborta si falta algo, si el ref no
coincide con la URL, si el ref está prohibido o si la base de datos no tiene
la marca exacta `roomly-staging` (una marca de validación también aborta).

```
bash scripts/staging/apply-migrations.sh          # dry run: todo en una transacción que termina en ROLLBACK
bash scripts/staging/apply-migrations.sh --apply  # aplica; se niega si public.profiles ya existe
bash scripts/staging/preflight.sh                 # P0–P6 con expected_marker=roomly-staging
bash scripts/staging/seed-demo.sh                 # datos ficticios (idempotente)
bash scripts/staging/seed-demo.sh --cleanup       # borra solo los datos ficticios y verifica (sesión 91)
bash scripts/staging/seed-demo.sh --verify        # solo verifica la limpieza, sin escribir (sesión 91)
```

**Verificación de la limpieza (sesión 91).** `verify-demo-clean.sql` solo
lee y falla si queda un id `de0000de-…` en **cualquier** columna uuid de
`public` (una tabla nueva queda cubierta sola), en `auth.users` (también por
el dominio `@roomly.invalid`) o en `storage.objects` (por la ruta). Excepción:
`reports` y `admin_action_logs` conservan el UUID como seudónimo por diseño y
el registro de admin es inmutable; si en staging se probó la moderación con
las cuentas de demostración, esas filas se informan con un aviso, no hacen
fallar la verificación y la limpieza no las borra (su plazo es una decisión
legal pendiente, `docs/PRIVACY_RETENTION.md`).

### 3.2. Runbook: `scripts/staging/run.sh` (sesión 91)

La secuencia completa del primer staging, con Auth, variables, pruebas y la
tabla de evidencias, está en `docs/STAGING_RUNBOOK.md` (sesión 92). Desde la
sesión 92, `STAGING_WRITE_CONFIRM` la exigen también los scripts que escriben,
no solo `run.sh`.

Un único punto de entrada que encadena los scripts de arriba en orden. Cada
paso conserva su guarda; lo que escribe en la base de datos exige además
`STAGING_WRITE_CONFIRM=escribir-en-roomly-staging`, escrito a mano en cada
sesión de trabajo autorizada. Probado solo en local
(`staging-selftest.sh`); nunca contra un proyecto real.

| Paso | Comando | Escribe | Se conecta |
| --- | --- | --- | --- |
| 0 | Propietario: crear el proyecto, `COMMENT ON DATABASE postgres IS 'roomly-staging'`, Auth (redirects, SMTP, registro cerrado), variables de la plataforma | — | — |
| 1 | `run.sh plan` | no | no |
| 2 | `run.sh check-config` (variables de la app, sin las de las herramientas) | no | no |
| 3 | `run.sh install` (dry run, ROLLBACK) | no | sí |
| 4 | `run.sh install --apply` | sí (`STAGING_WRITE_CONFIRM`) | sí |
| 5 | `run.sh verify` (guarda + P0–P6 + limpieza) | no | sí |
| 5b | `run.sh rls` (suite SQL de `tests/db`, cada archivo con ROLLBACK; antes del seed) y `run.sh reconcile` (fotos, solo lectura) — sesión 92 | solo dentro de transacciones revertidas | sí |
| 6 | `run.sh seed` | sí (`STAGING_WRITE_CONFIRM`) | sí |
| 7 | Propietario: desplegar; después `SMOKE_BASE_URL=… npm run test:smoke` | — | sí (solo lectura anónima) |
| 8 | Pruebas manuales de la sección 6 | según la prueba | sí |
| 9 | `run.sh cleanup` (borra lo ficticio y verifica) | sí (`STAGING_WRITE_CONFIRM`) | sí |

No hay ningún paso que cree proyectos, despliegue, cambie Auth, Storage o la
configuración de Supabase, ni use claves de la API: eso queda en manos del
propietario. Un `reset` completo del esquema no existe a propósito: empezar
de cero es crear un proyecto nuevo.

Datos de demostración (`seed-demo.sql`): 4 personas ficticias con ids
`de0000de-…` y emails `demo-0N@roomly.invalid` (dominio reservado, nunca
entrega correo), sin contraseña ni forma de entrar, y 3 habitaciones activas
en Barcelona, sin dirección exacta ni fotos. Nada procede de datos reales.
`cleanup-demo.sql` borra solo esos ids y ese dominio.

Recuperación: el dry run y `--apply` son una única transacción, así que un
fallo no deja el esquema a medias. Si `--apply` terminó y hay que empezar de
cero, lo más seguro en staging es crear un proyecto nuevo (no hay «down»).

## 4. Checklist de despliegue

Antes:

- [ ] `master` con la CI en verde en el commit que se va a desplegar.
- [ ] `npm audit --omit=dev` sin alertas altas.
- [ ] `npm run check:deploy-config -- --target=staging` sin errores, con las
      variables del sitio de staging.
- [ ] Migraciones del commit aplicadas y preflight en verde (sección 3). Si
      el despliegue trae una migración nueva: aplicarla **antes** del código
      solo si es compatible con la versión anterior; si no, ventana de
      mantenimiento.
- [ ] Anotar el despliegue actual que funciona (id del deploy de la
      plataforma y commit): es el destino del rollback.

Durante:

- [ ] Build con `NODE_ENV=production` (`npm run build`), Node 22.
- [ ] Publicar en el sitio de staging, nunca en producción.

Después:

- [ ] Smoke tests (sección 5) contra la URL de staging.
- [ ] Pruebas manuales de la sección 6 que toquen el cambio.
- [ ] Revisar los registros del servidor: ningún `[room-images]` ni
      `[account-deletion]` inesperado, ningún error 500.

## 5. Smoke tests

```
SMOKE_BASE_URL=https://<staging> npm run test:smoke
```

`playwright.smoke.config.ts` y `tests/e2e/smoke/deploy-smoke.spec.ts`. Solo
peticiones anónimas de lectura (no inicia sesión, no envía formularios, no
crea usuarios): cabeceras de seguridad (CSP `frame-ancestors`, X-Frame-Options,
nosniff, Referrer-Policy, Permissions-Policy, HSTS si es https, sin
`x-powered-by`), home, login, registro y búsqueda pública con 200, cada ruta
privada redirige a `/login` sin sesión, `/callback` no redirige fuera del
dominio, un anuncio inexistente da 404 y ningún JS del navegador contiene la
clave service_role. Sin trace, vídeo ni capturas. No está en la CI.
Comprobado en local contra el build de E1 (sesión 87); nunca contra un
despliegue.

## 6. Pruebas manuales en staging (preparadas, sin ejecutar)

Con cuentas de prueba, en una ventana con el registro abierto. Anotar
resultado y fecha en `PROGRESS.md`.

**Auth y redirects**

- [ ] Alta por magic link: el email llega, el enlace abre
      `https://<staging>/callback?code=…` y termina en el onboarding.
- [ ] Login de una cuenta existente con `next=/explorar`: vuelve a
      `/explorar`. Con `next=https://otro.ejemplo` o `//otro.ejemplo`: se
      queda en el dominio.
- [ ] Un enlace caducado o usado dos veces: aviso sin detalles técnicos.
- [ ] Logout: las rutas privadas vuelven a pedir login.
- [ ] Cuenta desactivada: solo ve `/cuenta-desactivada`, descargar sus datos
      y eliminar la cuenta.

**RLS y privacidad (dos cuentas, A y B)**

- [ ] A no ve el perfil, las preferencias ni el test de B por ninguna URL;
      `/explorar/<id de B>` da 404 si B no le saldría en `/explorar`.
- [ ] Borrador de B: 404 para A y para anónimos en la búsqueda y el detalle.
- [ ] Chat: A no abre `/mensajes/<id>` de una conversación ajena (404).
- [ ] Tras bloquear o deshacer el match, el chat queda cerrado para los dos.
- [ ] `/admin` con una cuenta normal: fuera. Con el admin: lectura y
      moderación, y cada acción en `admin_action_logs`.
- [ ] «Descargar mis datos» de A: sin ids ni mensajes de B; con sus mensajes
      de chats cerrados.

**Storage y subida de 4 MiB**

- [ ] `node scripts/make-upload-fixtures.mjs` genera `limite-4MiB.jpg`
      (4 194 304 bytes), `limite-4MiB-mas-1.jpg` y `normal-1MiB.jpg`.
- [ ] Subir `normal-1MiB.jpg` y `limite-4MiB.jpg` a una habitación de
      prueba: las dos se guardan. En local el cuerpo de la de 4 MiB son
      4 195 232 bytes (`upload-size.spec.ts`). Si la plataforma corta la
      petición (413 u otro error antes de llegar a la app), bajar
      `ROOM_IMAGE_MAX_BYTES` o cambiar el modelo de subida
      (`docs/SECURITY.md`, «Tamaño real de la subida»).
- [ ] `limite-4MiB-mas-1.jpg`: la app la rechaza con su aviso.
- [ ] Sin JavaScript, una foto de más de 5 MB: la página vuelve con el aviso
      «no puede superar los 4 MB» (`?error=foto-demasiado-grande`, sesión
      91), no con un «Internal Server Error». Si la plataforma corta antes
      (413), el navegador muestra la página de error de la plataforma: anotar
      cuál.
- [ ] Las URL de las fotos son firmadas y caducan (600 s); la ruta pública
      del bucket da error.
- [ ] Borrar la habitación: sus objetos desaparecen del bucket.
- [ ] Conciliación de Storage antes y después
      (`tests/supabase/room-images-reconcile.sql`, solo lectura).

**Eliminación de cuenta**

- [ ] Con una cuenta de prueba con una habitación con fotos y un chat:
      eliminarla, comprobar que no puede entrar, que sus fotos ya no están en
      el bucket, que la otra persona ve el chat cerrado y que
      `account_deletion_requests` tiene `completed_at`.

## 7. Rollback

**Código** (lo más común; sin tocar la base de datos):

1. En la plataforma, volver a publicar el despliegue anotado antes (Vercel:
   «Promote»/«Instant Rollback»; Netlify: «Publish deploy» del anterior).
   No hace falta rebuild.
2. Smoke tests (sección 5) contra staging.
3. Revertir en Git con un commit de reversión (`git revert`), nunca
   reescribiendo `master`.

**Migraciones:** las migraciones de este repositorio no tienen «down». Por
eso:

- el código anterior debe seguir funcionando con el esquema nuevo (añadir
  antes que quitar). Si una migración no lo cumple, se despliega en una
  ventana con el código ya preparado;
- una migración que falla dentro de su transacción no deja nada aplicado;
- deshacer una ya aplicada es una **migración nueva** que la compense,
  revisada y probada en local (`test:db`, `test:infra`) y aplicada con
  autorización; nunca editar a mano el esquema remoto;
- antes de una migración en staging, una copia (Supabase: backup o PITR) y
  anotar su hora. Restaurarla es la última opción y la decide el
  propietario: es irreversible para todo lo escrito después.

**Configuración:** si el fallo es una variable, corregirla, volver a pasar
`check:deploy-config` y redeplegar. Si una clave pudo filtrarse: rotarla en
Supabase (P) antes que nada.

## 8. Comprobación de la configuración de seguridad

- [ ] `check:deploy-config` sin errores.
- [ ] Smoke tests en verde (cabeceras, rutas privadas, sin service_role en
      el JS).
- [ ] En Supabase: RLS activada en todas las tablas de `public` (lo comprueba
      el preflight P2–P5), bucket privado, registro cerrado fuera de las
      ventanas de prueba.
- [ ] La plataforma no expone `SUPABASE_SERVICE_ROLE_KEY` a los Deploy
      Previews ni a builds de ramas.
- [ ] HSTS presente por https (sin `preload` hasta el dominio definitivo).
- [ ] Ningún log del servidor imprime emails, tokens ni cuerpos de
      peticiones.

## 9. Qué se prueba en local y qué necesita staging (sesión 91)

E1 es Playwright contra el build de producción y el Supabase simulado
(`tests/e2e/local/`); `test:db` es PostgreSQL 16 local con la RLS, los
triggers y las funciones reales. Ninguno de los dos prueba Auth real, el
correo, Storage real, la plataforma ni la clave service_role real.

| Flujo | En local (spec o suite) | Qué añade staging (sección 6) |
| --- | --- | --- |
| Registro y login por magic link, `next`, logout | E1 `student-flow`, `callback-pkce`, `login-enumeration`, `protected-routes`; E2 real en validación (runs 15 y 18) | correo real, redirects de Auth configurados en el proyecto, cookies en el dominio real |
| Onboarding y cuestionario (v2 vigente; v1 histórica e inmutable) | E1 `student-flow`, `compatibility-flow`, `no-javascript`; `test:db` 14 | runtime de Next.js con la clave real |
| Perfil, preferencias, visibilidad | E1 `ownership`, `interests-flow` («Ver perfil»); `test:db` 02–13 | — |
| Explorar e intereses, matches | E1 `compatibility-flow`, `interests-flow`; `test:db`, concurrencia de intereses | service_role real en `matching.ts` e `interests.ts` |
| Chat: límites, paginación, cierre | E1 `chat-flow`; `test:db`, concurrencia del chat | Realtime, si se activa |
| Habitaciones: CRUD, búsqueda pública | E1 `rooms-crud`, `public-rooms` | — |
| Fotos y 4 MiB | E1 `room-photos`, `upload-size` (proxy local que mide el cuerpo); `test:db` 19–21 | **límite real de la plataforma** y Storage real |
| Bloqueos y reportes (personas y anuncios) | E1 `safety-flow`, `room-report`; `test:db`, concurrencia de bloqueos | — |
| Moderación y permisos de admin | E1 `admin-panel`; `test:db` (funciones `admin_*`) | — |
| Exportación de datos | E1 `data-export`; `test:db` | — |
| Eliminación de cuenta y suspensión | E1 `account-deletion`, `deleted-account`; `test:db` 31–33 | `auth.admin.deleteUser` y Storage reales |
| Accesibilidad y móvil (375 px) | E1 `accessibility` (axe y sin scroll horizontal, también con textos sin espacios) | revisión manual con lector de pantalla y teclado |
| Cabeceras, rutas privadas, sin service_role en el JS | E1 `smoke`, `no-service-key-in-client` | `npm run test:smoke` contra el despliegue |

