# Runbook del primer staging real

Sesión 92 (2026-11-29). Es la secuencia exacta para montar y validar el
primer staging cuando el propietario cree el proyecto. El detalle y el porqué
de cada pieza están en `docs/STAGING.md`, y aquí no se repiten.

**Estado:** preparado y probado solo en local
(`scripts/staging/staging-selftest.sh`, en `npm run test:infra` y en la CI).
**Nada de esto se ha ejecutado contra un proyecto real.** Ningún paso de
Claude crea proyectos, despliega, cambia Auth, Storage, secrets ni la
configuración de un servicio.

Quién hace cada paso: **P** es el propietario, en los paneles y con sus
credenciales. **C** es Claude o el propietario, desde una terminal con las
variables cargadas y con autorización explícita para ese paso.

Las casillas se marcan en una copia de la tabla de evidencias (sección 10),
nunca en este archivo.

## 0. Requisitos previos (no se empieza sin ellos)

La lista corta de lo que hace el propietario a mano, con casillas, está en
`docs/STAGING_OWNER_CHECKLIST.md` (sesión 93).

- [ ] `master` con la CI en verde en el commit que se va a desplegar. Anotar
      el SHA.
- [ ] (P) Netlify: Deploy Previews en «None» y Branch deploys en «None» en el
      panel (`docs/NETLIFY_PREVIEWS.md` §3). Hasta confirmarlo, el
      `netlify.toml` de la raíz los hace fallar. Comprobación del
      repositorio: `npm run check:netlify-config`.
- [ ] (P) Dominio o subdominio de staging decidido (`https://<staging>`).
- [ ] (P) Un buzón de prueba para el alta. Puede ser el sandbox de Mailtrap,
      que ya se usa en validación, u otro que no entregue a nadie real.
- [ ] B1 y C-8 no bloquean staging, porque staging no usa el workflow de
      validación ni el proyecto histórico. **Siguen abiertos.**

## 1. Crear el proyecto de Supabase (P)

1. Crear un proyecto **nuevo**, en región EU. Nunca reutilizar `uwxb…`, el
   histórico de la Fase 1 ni `roomly-validation-3`/`-4`. Anotar el ref (20
   caracteres).
2. En el SQL editor, una sola vez:
   `comment on database postgres is 'roomly-staging';`
   Sin esa marca exacta, ninguna herramienta de `scripts/staging/` hace nada.
3. **No** crear el bucket `room-images` a mano ni añadir políticas de
   Storage. Los crean las migraciones `20261024120000` y `20261025120000`
   (bucket privado, 5 MiB, solo `image/webp`, ninguna política en
   `storage.objects`). Si el bucket ya existiera con otros valores, la
   migración se detiene.
4. Realtime: no activar `messages` en `supabase_realtime`. El chat funciona
   con «Actualizar» (`NEXT_PUBLIC_CHAT_REALTIME=false`).

## 2. Auth y redirects (P)

| Ajuste | Valor |
| --- | --- |
| Site URL | `https://<staging>` |
| Redirect URLs | exactamente `https://<staging>/callback`, sin comodines ni `localhost` |
| Proveedor Email | activo, con magic link (PKCE). Sin contraseñas ni OAuth (diferidos) |
| Plantilla del magic link | la de Supabase por defecto (`{{ .ConfirmationURL }}`). No cambiarla por un enlace con `token_hash` |
| SMTP | propio (Resend EU, o el sandbox de Mailtrap para las pruebas), con **click/link tracking desactivado**: un enlace reescrito no llega a `/callback` |
| Registro público (signups) | **cerrado**; se abre solo durante la ventana de la prueba de alta (sección 8) y se vuelve a cerrar |
| Duración del JWT | valorar bajarla de 1 h (`docs/PRIVACY_RETENTION.md`, JWT residual tras eliminar una cuenta) |

## 3. Variables (solo nombres; los valores nunca van al repositorio ni a un chat)

**En la plataforma (la app de staging):**

| Variable | Ámbito |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | build y servidor: `https://<ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | build y servidor: la anon/publishable del mismo proyecto |
| `SUPABASE_SERVICE_ROLE_KEY` | **solo servidor**, como variable secreta; nunca en previews ni en branch deploys |
| `NEXT_PUBLIC_SITE_URL` | `https://<staging>` |
| `NEXT_PUBLIC_CHAT_REALTIME` | `false` |

No pueden estar en la plataforma, y `check:deploy-config` las rechaza:
`STAGING_DB_URL`, `E2E_MAILBOX_CONFIG` y `SUPABASE_VALIDATION_*`.

**En la terminal de quien ejecuta `scripts/staging/`:**

| Variable | Para qué |
| --- | --- |
| `STAGING_PROJECT_REF` | ref del proyecto |
| `STAGING_DB_URL` | conexión a la base de datos (secreta). Debe contener `postgres.<ref>:` o `@db.<ref>.supabase.co` |
| `STAGING_CONFIRM` | el texto exacto `roomly-staging` |
| `STAGING_WRITE_CONFIRM` | el texto exacto `escribir-en-roomly-staging`, solo para los pasos que escriben, y se quita al terminar |
| `DEPLOY_STAGING_SUPABASE_REF` | el ref de staging. La guarda solo acepta ese proyecto. **Obligatoria** (sesión 93) en toda conexión y en `check-config` |
| `DEPLOY_PRODUCTION_SUPABASE_REF` | el ref de producción, si existe. La guarda lo rechaza |
| `DEPLOY_FORBIDDEN_SUPABASE_REFS` | los refs de validación y el histórico, separados por comas (`uwxb…` siempre está prohibido) |
| `SMOKE_BASE_URL` | `https://<staging>`, para los smoke tests |

## 4. Qué garantizan las guardas (revisado en las sesiones 92 y 93)

Se comprueba en `staging-selftest.sh`, con un PostgreSQL local que simula
varios proyectos:

- `guard.sh` se ejecuta en **cada** script que se conecta. Aborta antes de
  escribir si falta alguna variable, si `STAGING_CONFIRM` no es exacto, si el
  ref no tiene formato de ref o es `uwxb…`, uno de
  `DEPLOY_FORBIDDEN_SUPABASE_REFS` o `DEPLOY_PRODUCTION_SUPABASE_REF`, si
  falta `DEPLOY_STAGING_SUPABASE_REF` o si no coincide con él (sesión 93: en
  toda conexión, también las de solo lectura; un ref no declarado se
  rechaza). También aborta si la URL es de
  otro ref, o si la base de datos no lleva la marca exacta `roomly-staging`
  (una marca de validación también aborta).
- La segunda confirmación (`STAGING_WRITE_CONFIRM`) la exigen **los propios
  scripts que escriben**: `apply-migrations.sh --apply`, `seed-demo.sh` y
  `seed-demo.sh --cleanup`. `run.sh` la comprueba antes, pero no es la única
  barrera: llamar a esos scripts directamente no la salta.
- `install` sin `--apply` es un dry run: todo se aplica en una transacción
  que termina en ROLLBACK. `--apply` hace un único COMMIT y se niega si el
  esquema ya existe.
- `rls` y `reconcile` no exigen la segunda confirmación. `rls` escribe solo
  dentro de transacciones revertidas, con la marca comprobada en cada
  sesión y una comprobación final de que no queda nada. `reconcile` es de
  solo lectura en tres niveles.
- `verify` (preflight y `--verify`) abre la sesión con
  `default_transaction_read_only=on` (sesión 93): una escritura accidental
  falla en la base de datos.
- Todo falla cerrado: variable ausente, vacía o con otro valor, conexión o
  consulta fallida y argumento desconocido terminan en error antes de
  escribir.
- Ninguna herramienta imprime valores de variables, URL ni claves.

Lo que **no** pueden garantizar: que la persona marque el proyecto
equivocado con `roomly-staging`. Por eso, desde la sesión 93, toda conexión
(también llamando a los scripts directamente) y `run.sh check-config` exigen
`DEPLOY_STAGING_SUPABASE_REF` declarado. Es la misma variable con la que `check:deploy-config` comprueba la
app, así que las herramientas y la app quedan atadas al mismo proyecto.
Declarar también `DEPLOY_PRODUCTION_SUPABASE_REF` en cuanto exista
producción. Lo que tiene que hacer el propietario antes de autorizar:
`docs/STAGING_OWNER_CHECKLIST.md`.

## 5. Primera conexión, paso a paso (sin escribir nada)

Sesión 93. Empieza solo cuando el propietario haya completado
`docs/STAGING_OWNER_CHECKLIST.md` y autorizado **la conexión** al proyecto.
Ninguno de los pasos 1–7 escribe nada que persista. Si un paso no da el
resultado esperado, se para ahí y se informa; no se pasa al siguiente.
Ensayado en local contra un proyecto simulado (sesión 93); nunca contra uno
real.

Variables en la terminal (sección 3): `STAGING_PROJECT_REF`,
`STAGING_DB_URL`, `STAGING_CONFIRM=roomly-staging`,
`DEPLOY_STAGING_SUPABASE_REF` (igual que el ref),
`DEPLOY_FORBIDDEN_SUPABASE_REFS` y, si existe,
`DEPLOY_PRODUCTION_SUPABASE_REF`. **Nunca** `STAGING_WRITE_CONFIRM` en los
pasos 1–7.

| # | Qué | Comando | Resultado esperado |
| --- | --- | --- | --- |
| 1 | Configuración de la app (sin red) | `bash scripts/staging/run.sh check-config`, con las 5 variables de la app de la sección 3 en el entorno | `Configuración de staging correcta (0 aviso(s)). No se ha conectado a ningún servicio.` Sin `DEPLOY_STAGING_SUPABASE_REF` aborta con «declara DEPLOY_STAGING_SUPABASE_REF» |
| 2 | Project ref | `bash -c 'source scripts/staging/guard.sh'` | No da «no tiene formato de project ref», «falta DEPLOY_STAGING_SUPABASE_REF», «no es el proyecto declarado» ni «STAGING_DB_URL no corresponde» |
| 3 | Marca `roomly-staging` | el mismo comando del paso 2 (la guarda lee la marca) | última línea: `guard: destino verificado como roomly-staging`. Si no, «el destino no lleva la marca» o «no se pudo verificar la identidad del destino» |
| 4 | Staging ≠ producción | `DEPLOY_PRODUCTION_SUPABASE_REF=<ref de producción> bash -c 'source scripts/staging/guard.sh'` (si aún no hay producción, se omite y se anota) | el paso 3 sigue verde con el ref de producción declarado. Si los dos coinciden, aborta con «es un proyecto prohibido (validación, histórico o producción)» |
| 5 | Preflight (identidad) | `bash scripts/staging/preflight.sh` | en un proyecto vacío: `ok - P0: destino roomly-staging…` y después `FALLO P1: se esperaban 21 tablas en public, hay 0` y `RESULTADO: preflight de staging FALLIDO`. **Es lo esperado antes de instalar**: solo cuenta que P0 pase. Si P1 encuentra tablas, el proyecto no está vacío: parar |
| 6 | Dry run de la instalación | `bash scripts/staging/run.sh install` | una línea `migración: …` por cada una de las 26 migraciones, `seed: supabase/seed.sql` y `dry run correcto: todo se aplicó y se deshizo (ROLLBACK). Nada ha cambiado.` Si el esquema ya existe, aborta sin tocar nada |
| 7 | Inspección del dry run | `bash scripts/staging/preflight.sh` otra vez | idéntico al paso 5 (`hay 0` tablas): el ROLLBACK no dejó nada. Revisar también la salida del paso 6 por si hay `WARNING`/`NOTICE` inesperados (por ejemplo, del bucket `room-images` o de extensiones de Supabase) y anotarlos en la tabla de la sección 10 |
| 8 | **Pedir autorización** | ninguno | Claude informa de los resultados 1–7 y pide autorización expresa para `install --apply` sobre ese ref y ese SHA. Sin ella, no se define `STAGING_WRITE_CONFIRM` |

Notas:

- Si el pooler de Supabase rechazara `PGOPTIONS` (preflight, `--verify` y
  `reconcile` abren la sesión de solo lectura con
  `-c default_transaction_read_only=on`), el paso 5 fallaría por conexión,
  no por P0: usar la cadena de conexión directa (`@db.<ref>.supabase.co`) o
  la del pooler en modo sesión. No se ha comprobado en un proyecto real.
- El dry run se ejecuta en el proyecto real, dentro de una transacción que
  termina en ROLLBACK. Toma bloqueos mientras dura; en un proyecto recién
  creado no afecta a nadie.

## 6. Base de datos, después de la autorización (C, con autorización para cada paso que escribe)

```
bash scripts/staging/run.sh plan                    # sin conexión
bash scripts/staging/run.sh check-config            # variables de la app, sin red
bash scripts/staging/run.sh install                 # dry run de las 26 migraciones y el seed
STAGING_WRITE_CONFIRM=escribir-en-roomly-staging \
  bash scripts/staging/run.sh install --apply       # instalación limpia, un COMMIT
bash scripts/staging/run.sh verify                  # guarda + P0–P6 + limpieza
bash scripts/staging/run.sh rls                     # tests/db completo, con ROLLBACK (antes del seed)
bash scripts/staging/run.sh reconcile               # fotos: debe salir 0
STAGING_WRITE_CONFIRM=escribir-en-roomly-staging \
  bash scripts/staging/run.sh seed                  # datos ficticios
```

Resultados esperados:

- el preflight (P0–P6) da 21 tablas, 43 políticas, 27 triggers y 51
  funciones;
- `rls` ejecuta cada archivo de `tests/db` y termina con «suite SQL completa
  en staging». Los archivos 24 a 33 **nunca han pasado en un Supabase real**:
  un fallo puede ser una diferencia de Supabase (como pasó con `tests/db/19`
  en el run 27) y se investiga antes de seguir.

## 7. Desplegar y smoke tests (P despliega, C comprueba)

1. (P) Configurar las variables de la sección 3 en el sitio de staging y
   desplegar el SHA anotado. Nunca en producción.
2. (C) `SMOKE_BASE_URL=https://<staging> npm run test:smoke`. Es de solo
   lectura y anónimo: cabeceras, páginas públicas, rutas privadas a
   `/login`, `/callback` sin redirecciones fuera del dominio, 404 y ninguna
   service_role en el JS.

## 8. Pruebas manuales en el navegador (C o P, con cuentas de prueba)

Cada prueba se anota en la tabla de la sección 10. Se usan solo emails del
buzón de prueba, y ningún dato real.

**Alta, login y correo** (P abre el registro durante la ventana):

- [ ] alta por magic link: llega el email, el enlace va a
      `https://<ref>.supabase.co/auth/v1/verify…redirect_to=https://<staging>/callback`
      y termina en el onboarding;
- [ ] logout y nuevo login con `next=/explorar`; un `next` externo se queda
      en el dominio; un enlace usado dos veces da un aviso sin detalles;
- [ ] con el registro cerrado, el login de un email sin cuenta responde
      igual que con cuenta;
- [ ] (P) cerrar el registro al acabar.

**Flujos principales** (cuentas A, B y un admin creado con el SQL editor,
`docs/SECURITY.md`):

- [ ] onboarding y cuestionario completo de A y B (v2 vigente);
- [ ] `/explorar`: A ve a B y su «Por qué encajáis»; «Ver perfil» sin email,
      fecha de nacimiento ni presupuestos exactos;
- [ ] «Me interesa» mutuo, `/matches`, chat en los dos sentidos y
      «Ver mensajes anteriores»;
- [ ] habitación de B: crear en borrador, editar, publicar y verla en
      `/barcelona/habitaciones` sin sesión. El borrador da 404 a A y a
      anónimos;
- [ ] interés por habitación: la identidad solo aparece en `/matches`;
- [ ] bloquear y desbloquear: el chat se cierra y ninguno ve al otro en
      `/explorar`;
- [ ] reportar a una persona y un anuncio; el admin lo resuelve en
      `/admin/reportes` y la acción queda en `admin_action_logs`;
- [ ] suspender y reactivar desde `/admin/usuarios`. Con una eliminación
      pendiente, la reactivación se niega;
- [ ] «Descargar mis datos» de A: sin ids ni mensajes de B;
- [ ] eliminar la cuenta de B (con una habitación con fotos y un chat): no
      puede entrar, sus fotos ya no están en el bucket, A ve el chat
      cerrado y `account_deletion_requests` tiene `completed_at`.

**Fotos y límite de 4 MiB** (`node scripts/make-upload-fixtures.mjs`):

- [ ] `run.sh reconcile` antes de empezar: debe salir 0;
- [ ] `normal-1MiB.jpg` y `limite-4MiB.jpg` se guardan. En local, el cuerpo
      de 4 MiB son 4 195 232 bytes. **Anotar si la plataforma lo corta**
      (413 o una página de error de la plataforma);
- [ ] `limite-4MiB-mas-1.jpg`: la app muestra su aviso;
- [ ] sin JavaScript, una foto de más de 5 MB: vuelve con «no puede superar
      los 4 MB» (`?error=foto-demasiado-grande`);
- [ ] las URL de las fotos son firmadas y caducan a los 600 s, y la URL
      pública del bucket da error;
- [ ] borrar la habitación: sus objetos desaparecen del bucket;
- [ ] `run.sh reconcile` después: debe salir 0.

**Móvil y accesibilidad:** los mismos flujos a 375 px, más una pasada con
teclado y con lector de pantalla (axe no lo cubre).

## 9. Limpieza y rollback

- Datos ficticios: `STAGING_WRITE_CONFIRM=… bash scripts/staging/run.sh cleanup`.
  Borra y verifica. Las cuentas de prueba creadas por el alta se eliminan
  desde la app («Eliminar la cuenta»), para que también se limpie Storage.
  Nunca se borran desde el SQL editor.
- Después, `run.sh verify` y `run.sh reconcile`.
- Rollback del código, de las migraciones y de la configuración:
  `docs/STAGING.md` §7. Las migraciones no tienen «down»: deshacer una es
  una migración nueva. Empezar de cero es crear otro proyecto.

## 10. Registro de evidencias

Una tabla por ejecución, en `PROGRESS.md`, sin URL de la base de datos,
claves, emails ni capturas con datos personales:

| Paso | Fecha y hora | Quién | Commit | Resultado | Evidencia (salida resumida, id del deploy) |
| --- | --- | --- | --- | --- | --- |
| 1–2 proyecto y Auth | | P | — | | ref anotado fuera del repo |
| 5 install (dry run) | | C | | | «dry run correcto» |
| 5 install --apply | | C | | | «aplicados en una sola transacción» |
| 5 verify | | C | | | «P0–P6 superadas en staging» |
| 5 rls | | C | | | «suite SQL completa en staging» |
| 5 reconcile | | C | | | código 0 |
| 6 deploy | | P | | | id del deploy |
| 6 smoke | | C | | | N/N |
| 7 alta y login | | C/P | | | |
| 7 flujos principales | | C/P | | | |
| 7 fotos y 4 MiB | | C/P | | | bytes medidos, ¿corte de la plataforma? |
| 8 limpieza | | C | | | «no queda ningún dato de demostración» |
