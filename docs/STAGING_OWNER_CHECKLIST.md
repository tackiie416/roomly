# Checklist del propietario antes del primer staging

Lo que hace a mano el propietario antes de autorizar la primera instalación
(sesión 93). Ninguno de estos pasos se da por hecho: cada casilla la marca el
propietario cuando lo ha hecho. El procedimiento completo y lo que ejecuta
Claude después están en `docs/STAGING_RUNBOOK.md`.

**Estado a 2026-11-29 (sesión 93):** la preparación técnica está congelada
tras el PR #52. Ninguna casilla de esta lista está marcada; ningún proyecto de
staging existe ni se ha conectado. El panel de Netlify sigue construyendo
previews (checks fallidos en los PR #49–#52).

Nunca pegues un valor (clave, contraseña, URL de la base de datos) en el
repositorio, en un chat ni en un issue. Aquí solo aparecen nombres.

## 1. Netlify

- [ ] Proyecto `lovely-tulumba-009360` → configuración → «Build & deploy» →
      «Continuous deployment» → «Branches and deploy contexts» → «Configure»:
      **Deploy Previews: None** y **Branch deploys: solo la rama de
      producción**. Pasos exactos: `docs/NETLIFY_PREVIEWS.md` §3.
- [ ] Comprobarlo: el siguiente PR no debe recibir checks de Netlify
      («Redirect rules», «Header rules», «Pages changed»). Hasta hoy los
      recibe (PR #49 y #50), así que el panel **no** está cambiado.
- [ ] No borrar `netlify.toml` de la raíz: sigue siendo la segunda barrera.

## 2. Crear el proyecto de Supabase de staging

- [ ] Proyecto **nuevo**, región **EU** (Frankfurt o Irlanda), con un nombre
      que diga staging.
- [ ] Contraseña de la base de datos generada y guardada solo en tu gestor de
      contraseñas.
- [ ] No reutilizar `uwxb…`, el proyecto histórico de la Fase 1 ni
      `roomly-validation-3`/`-4`.

## 3. Identificar y verificar el project ref

- [ ] Project Settings → General → **Project ID** (el ref, 20 caracteres en
      minúsculas y números). Anótalo para ti.
- [ ] La URL del proyecto (Project Settings → API) es exactamente
      `https://<ref>.supabase.co`, con ese mismo ref.
- [ ] El ref no empieza por `uwxb` y no es el de ningún proyecto de
      validación ni del histórico.
- [ ] La cadena de conexión (Connect → Session pooler o Direct) contiene
      `postgres.<ref>:` o `@db.<ref>.supabase.co`. Si no, la guarda la
      rechazará.

## 4. Marcar el proyecto

- [ ] En el SQL editor del proyecto de staging, y solo en ese:

  ```sql
  comment on database postgres is 'roomly-staging';
  ```

- [ ] Comprobarlo en el mismo editor. Debe devolver `roomly-staging`:

  ```sql
  select shobj_description(oid, 'pg_database')
  from pg_database where datname = current_database();
  ```

- [ ] No crear tablas, el bucket `room-images` ni políticas de Storage: los
      crean las migraciones.
- [ ] Database → Publications → `supabase_realtime`: sin tablas añadidas.
      Las migraciones la dejan igual: `20261127120000` añade `messages` y
      `20261203120000` la retira en la misma transacción (sesión 95).

## 5. Auth y redirects

- [ ] Authentication → URL Configuration → **Site URL**: `https://<staging>`.
- [ ] **Redirect URLs**: exactamente `https://<staging>/callback`. Sin
      comodines y sin `localhost`.
- [ ] Sign In / Providers: **Email** activo (magic link). Sin contraseña,
      Google ni Apple.
- [ ] **Allow new users to sign up: desactivado.** Se abre solo durante la
      prueba de alta del runbook (§8) y se vuelve a cerrar.
- [ ] Emails → plantilla del magic link: la de Supabase por defecto.
- [ ] SMTP propio (Resend EU, o el sandbox de Mailtrap para las pruebas),
      con el **seguimiento de clics desactivado**.

## 6. Variables (solo nombres)

En el sitio de staging (Netlify o Vercel), **solo en el contexto de
producción de ese sitio**, nunca en previews ni branch deploys:

| Variable | Nota |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | la anon/publishable del mismo proyecto |
| `SUPABASE_SERVICE_ROLE_KEY` | secreta, **solo servidor**. Nunca con prefijo `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_SITE_URL` | `https://<staging>` |
| `NEXT_PUBLIC_CHAT_REALTIME` | `false` |

No deben estar en el sitio: `STAGING_DB_URL`, `E2E_MAILBOX_CONFIG` ni
ninguna `SUPABASE_VALIDATION_*`.

En la terminal de quien ejecuta `scripts/staging/`, nunca en el sitio:
`STAGING_PROJECT_REF`, `STAGING_DB_URL` (secreta), `STAGING_CONFIRM`,
`DEPLOY_STAGING_SUPABASE_REF` (desde la sesión 93, **obligatoria** en toda
conexión y en `check-config`), `DEPLOY_FORBIDDEN_SUPABASE_REFS` y, si ya
existe, `DEPLOY_PRODUCTION_SUPABASE_REF`. `STAGING_WRITE_CONFIRM` solo
durante un paso que escribe, con tu autorización para ese paso.

## 7. Revisiones de seguridad antes de autorizar la primera instalación

- [ ] La organización de Supabase y la cuenta de Netlify o Vercel tienen
      2FA, y sabes quién más es miembro de cada una (afecta a la revisión
      pendiente del acceso operativo a las respuestas).
- [ ] La clave service_role de staging solo está en tu gestor de contraseñas
      y en la variable secreta del servidor.
- [ ] El sitio de staging no es el de producción ni comparte variables con
      él. Si usas variables compartidas del equipo de Netlify, revísalas.
- [ ] Ningún dato real: solo los ficticios del seed (`@roomly.invalid`) y
      cuentas de prueba tuyas, con un buzón que no entregue a nadie real.
- [ ] `master` con la CI en verde en el SHA que se va a instalar y
      desplegar. Anótalo.
- [ ] Decidido quién ejecuta cada paso del runbook (§5 en adelante) y que
      cada paso que escribe tiene su autorización expresa.

Cuando estén todas marcadas, la autorización va en dos tiempos:

1. **Conexión** al ref anotado para los pasos 1–7 del runbook (§5): solo
   comprobaciones, el preflight y el dry run, sin nada que persista.
2. Con sus resultados, **escritura**: `install --apply`, `verify`, `rls`,
   `reconcile` y `seed` sobre ese ref y ese SHA (§6), y después el
   despliegue del SHA anotado (§7).
