# Entorno — ROOMLY

Plantilla de variables en `.env.example` (raíz del repo). Ninguna con
valor real — eso vive solo en `.env.local` (gitignored) y en las
variables de entorno de Vercel para producción/preview.

| Variable | Pública (`NEXT_PUBLIC_*`) | De dónde sale |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Sí | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sí | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | **No — server-only** | Supabase → Project Settings → API. Nunca en un componente cliente. Desde la Fase 3 la necesita el servidor de la app en ejecución (`/explorar` y guardar el test); solo la leen `lib/env.server.ts` (`server-only`) y `lib/supabase/admin.ts`. `lib/env.ts` solo tiene la configuración pública, porque también lo importa el cliente. |
| `NEXT_PUBLIC_SITE_URL` | Sí | URL de producción/preview; afecta redirects OAuth y canonical SEO |
| `NEXT_PUBLIC_CHAT_REALTIME` | No (`false`) | Fase 6: `true` activa el refresco del chat con Supabase Realtime; solo si el proyecto tiene `messages` en la publicación `supabase_realtime`. Desde la sesión 95 no la tiene (`20261203120000` la retira): activarlo necesita una migración nueva y la RLS probada con Realtime. La variable solo decide si la página se suscribe, no protege nada. Sin ella, el chat funciona con «Actualizar» |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Sí | Cuenta Mapbox → tokens (pendiente de confirmar Mapbox vs. Google Maps) |
| `RESEND_API_KEY` | No | Dashboard de Resend |
| `NEXT_PUBLIC_POSTHOG_KEY` / `_HOST` | Sí | Proyecto PostHog (región EU) |

Variables de Stripe quedan comentadas en `.env.example` — no se usan
hasta Fase V4 (pagos), no antes.

## Entorno local

`package.json` ya existe (Fase 1). Pasos reales. Los pasos 1–4 se
verificaron en el PC del propietario (Windows, Git Bash) durante AU4/AU5,
contra el proyecto antiguo `roomly-validation` (Fase 1, histórico; ya no se
usa).

1. `npm install` (Node 22 recomendado — es lo que hay en el sandbox donde
   se desarrolló; no verificado con otras versiones de Node).
2. Copiar `.env.example` a `.env.local` y rellenar, como mínimo,
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y
   `NEXT_PUBLIC_SITE_URL`, con un proyecto Supabase real (región EU).
   - La app no necesita `SUPABASE_SERVICE_ROLE_KEY` para login, onboarding,
     `/perfil`, `/preferencias`, `/ajustes`, `/admin` ni para **abrir** `/test`.
   - **Desde la Fase 3 sí la necesita (server-only)** para `/explorar` (lectura
     cruzada de candidatos) y para **guardar** el test, porque
     `authenticated` ya no escribe en `compatibility_responses`. Sin ella, esas
     dos acciones muestran el error genérico (fallo cerrado).
   - En producción irá en las variables de servidor de Vercel, nunca como
     `NEXT_PUBLIC_*`. Es una decisión posterior, sin configurar todavía.
   - No hay proyecto de producción. La validación de la Fase 2 se hizo en
     `roomly-validation-2b` (`uwxb…`, ver `docs/SUPABASE_VALIDATION.md`).
3. `npm run dev`: verificado en la Fase 1; levanta la app y sirve login,
   callback y `/admin`.
4. Para los proveedores de Auth: `NEXT_PUBLIC_SUPABASE_URL`/`ANON_KEY`
   bastan para magic link; Google OAuth necesita además configurar el
   proveedor Google en el dashboard de Supabase Auth (Client ID/Secret de
   Google Cloud) — **no configurado: diferido por decisión del
   usuario** (igual que Apple OAuth).
5. E2E local (E1, Fase 2.8): `npx playwright install chromium` y
   `npm run test:e2e`.
   - Instala el Chromium que corresponde a la versión instalada de
     `@playwright/test` (1.63, Chromium 1243).
   - E1 no usa `.env.local`: `playwright.config.ts` levanta el Supabase
     simulado y hace `next build` + `next start` con su propia URL y claves
     ficticias. Son la anon y, desde la Fase 3, la service_role
     `MOCK_SERVICE_ROLE_KEY` de `tests/e2e/support/mock-config.mjs`, que solo
     acepta el mock y solo lee el servidor de la app.
   - Esa build deja `.next` apuntando al mock: después hay que volver a
     hacer `npm run build` antes de `npm run start` contra otro Supabase.
   - En CI, el job `e2e-local` instala el Chromium oficial
     (`npx playwright install --with-deps chromium`).
6. Auto-tests de infraestructura contra PostgreSQL local (también en CI):
   `PGHOST=... PGUSER=postgres npm run test:infra`. Necesita un usuario
   que pueda crear bases de datos y roles, igual que `npm run test:db`.

### Variable opcional de Playwright

| Variable | Dónde se lee | Uso |
|---|---|---|
| `PLAYWRIGHT_CHROMIUM_EXECUTABLE` | `playwright.config.ts`, `playwright.real.config.ts` | Ruta a un Chromium ya instalado, **solo** si el de Playwright no se puede descargar. En el entorno cloud de Claude Code: `/opt/pw-browsers/chromium-1194/chrome-linux/chrome`. Es una combinación no soportada oficialmente, así que su resultado es orientativo. **No se define en CI.** |

## Comandos disponibles (reales, en `package.json`)

`dev` · `build` · `start` · `lint` · `typecheck` · `test` · `test:watch`
· `test:db` · `test:supabase` · `test:e2e` · `test:e2e:real` ·
`test:infra` · `format` · `format:check`.

## CI y validación remota (no son el entorno local)

- **CI (`.github/workflows/ci.yml`)**, en cada PR y en cada push a
  `master`:
  - lint, typecheck, test y build;
  - `db-security`: `test:db` y los auto-tests contra `postgres:16`;
  - `e2e-local`: E1, sin ningún secret de Supabase de validación.
- **Validación remota (`.github/workflows/supabase-validation.yml`)**:
  - solo manual, contra `roomly-validation-3` (Fase 3; el proyecto
    anterior, `uwxb…` con la marca `roomly-validation-2`, lo rechaza la
    guarda);
  - los secrets viven **solo** en el GitHub Environment
    `roomly-validation-3`;
  - no se ponen en `.env.local` ni en el repo;
  - detalle en `docs/SUPABASE_VALIDATION.md`.

| Variable | Tipo | La usa | Notas |
|---|---|---|---|
| `SUPABASE_VALIDATION_PROJECT_REF` | secret | guard, migraciones, preflight, suite SQL, api-suite, E2 | Ref del proyecto (actúa de guarda) |
| `SUPABASE_VALIDATION_URL` | secret | guard, api-suite, app (como `NEXT_PUBLIC_SUPABASE_URL`), E2 | `https://<ref>.supabase.co` |
| `SUPABASE_VALIDATION_ANON_KEY` | secret | api-suite, app (como `NEXT_PUBLIC_SUPABASE_ANON_KEY`), limpieza del E2 | Pública |
| `SUPABASE_VALIDATION_SERVICE_ROLE_KEY` | secret | guard, api-suite, preparación y limpieza del E2 | **Privilegiada**: nunca llega a la app ni a Playwright. Se mantiene en la Fase 3 (D6 = B): la escritura del test se valida en la suite SQL y la api-suite, no con la app del workflow |
| `SUPABASE_VALIDATION_DB_URL` | secret | guard, migraciones, preflight, suite SQL, api-suite, preparación y limpieza del E2 | **Privilegiada**: Session pooler con contraseña |
| `E2E_EMAIL_TEMPLATE` | secret | E2 (spec, preparación, limpieza) | Dirección del buzón de prueba con `{id}` |
| `E2E_MAILBOX_CONFIG` | secret | adaptador del buzón (`tests/e2e/real/mailboxes/mailtrap.mjs`) | **Privilegiada** (acceso al buzón). JSON `{"accountId":"…","inboxId":"…","apiToken":"…"}`, `accountId` opcional |
| `E2E_MAILBOX_ADAPTER` | variable | E2 | Ruta del adaptador, dentro de `tests/e2e/`: `tests/e2e/real/mailboxes/mailtrap.mjs` |
| `E2E_RUN_ID` | la pone el workflow | E2 | `e2e-<run_id>-<intento>`; no se configura |
| `E2E_APP_URL` | la pone el workflow | E2 | `http://localhost:3000` |

## Alojamiento: lo verificado y lo que no (sesión 80, 2026-11-25)

Hechos comprobados desde el repositorio y la API de GitHub, sin entrar en
ningún panel:
- La documentación da Vercel como alojamiento previsto (`CLAUDE.md`,
  `docs/ARCHITECTURE.md`, `README.md`). **No hay ningún proyecto de Vercel
  conectado:** no hay `vercel.json` ni checks de Vercel en los PR.
- **Netlify sí está conectado al repositorio:** cada PR recibe los checks
  «Header rules», «Redirect rules» y «Pages changed» del sitio
  `lovely-tulumba-009360`, es decir, un Deploy Preview. Ejemplo: el PR #38,
  con los tres checks el 2026-11-25. No hay `netlify.toml`: la configuración
  del build está en el panel de Netlify.
- Ningún workflow de GitHub despliega (`ci.yml` y `supabase-validation.yml`).

Sesión 89 (2026-11-29, solo lectura, sin sesión de Netlify): el preview del
PR #46 y el dominio `lovely-tulumba-009360.netlify.app` redirigen a «Team
protection» (sitio privado, solo cuentas invitadas): no son públicos. Su
backend sigue sin conocerse; análisis, riesgo y propuesta (desactivar o
aislar con la guarda `--target=preview`) en `docs/NETLIFY_PREVIEWS.md`.

Sin verificar (necesita el panel de Netlify, y lo revisa el propietario):
- con qué variables de entorno se construyen los Deploy Previews, a qué
  proyecto de Supabase apuntan y si permiten registros reales;
- si Auto Publishing sigue bloqueado (dato del propietario) y si hay un
  dominio de producción publicado;
- el límite real del cuerpo de las peticiones en Netlify (ver abajo).

Mientras no se decida, el primer despliegue sigue pendiente de decisión
(«Pendiente de decisión humana» en `CLAUDE.md`): Vercel, como dice la
documentación, o Netlify, que es lo que hay conectado.

Preparación de un staging aislado (variables sin valores, comprobación con
`npm run check:deploy-config`, despliegue, smoke tests y rollback):
`docs/STAGING.md` (sesión 87, sin ejecutar).

## CI de GitHub (sesión 90)

`ci.yml` no usa ningún secret: el build se hace sin Supabase (validación
perezosa en `lib/env.ts`), E1 usa el Supabase simulado y `tests/db`, un
PostgreSQL efímero. El token del workflow es de solo lectura
(`permissions: contents: read`). Lo fija
`tests/unit/ci-workflow-hardening.test.ts`. Los secrets del repositorio
`NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`, si existen, ya
no los usa ningún workflow: el propietario puede borrarlos (Claude no toca
secretos). Los de `supabase-validation.yml` no cambian.

## Runtime del proxy

`proxy.ts` (antes `middleware.ts`) se ejecuta en **Node.js**: es el único
runtime que Next.js 16 admite en `proxy` y no se configura. En Vercel será
una función Node, no Edge Middleware; es una consecuencia conocida del
cambio y no bloquea nada. Las variables `NEXT_PUBLIC_SUPABASE_*` se leen en
tiempo de ejecución.

## Tamaño del cuerpo de las peticiones (Fase 4.2, sesiones 64 y 65)

- `next.config.ts` fija `experimental.serverActions.bodySizeLimit = "5mb"`,
  para que quepa una foto de habitación de 4 MiB con el multipart. Vale para
  todas las Server Actions. Por encima, Next.js 16.4 no ejecuta la acción y
  responde 500, no 413 (16.4.3 y, desde la sesión 79, 16.4.6, medido en E1).
- `proxy.ts` copia el cuerpo hasta `experimental.proxyClientMaxBodySize`, 10
  MB por defecto, sin cambiar.
- **Medido en local (sesión 65):** una foto de 4 194 304 bytes da un cuerpo
  de 4 195 232 bytes con JavaScript y de 4 195 116 sin él
  (`tests/e2e/local/upload-size.spec.ts`, con el build de producción). Frente
  al umbral de comparación de 4 500 000 bytes, el margen con JavaScript es de
  304 768 bytes (6,77 %). Es una medición local: no se ha comprobado en
  Vercel ni en Netlify.
- **Ajuste externo, sin comprobar en un despliegue:** el alojamiento (Vercel,
  o un Deploy Preview de Netlify) aplica su propio límite al cuerpo de las
  peticiones de sus funciones.
  - La referencia de unos 4,5 MB es la que dio el propietario. Desde este
    entorno no se ha podido consultar la documentación de esas plataformas
    (sin acceso de red a sus dominios), y no se ha tocado ningún panel.
  - Antes del primer despliegue hay que repetir la medición contra staging,
    con el límite vigente de la plataforma (`docs/SECURITY.md`, «Tamaño real
    de la subida»).
