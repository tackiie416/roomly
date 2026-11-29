# Deploy Previews de Netlify: lo comprobado, el riesgo y cómo cerrarlo

Sesión 89 (2026-11-29). Investigación **de solo lectura**: Claude no ha
iniciado sesión en Netlify, no ha cambiado nada en el sitio, no ha
desplegado y no se ha conectado a ningún Supabase.

## 1. Lo comprobado (con evidencia)

- **El repositorio no configura Netlify:** no hay `netlify.toml`,
  `_redirects`, `_headers` ni ningún workflow que despliegue. Toda la
  configuración del build (comando, variables, contextos) está en el panel.
- **El sitio `lovely-tulumba-009360` construye un Deploy Preview por PR.** En
  el PR #46 (head `abb222c`, 2026-11-28), sus checks fueron «Header rules» y
  «Redirect rules» (`success`) y «Pages changed» (`neutral`, con el resumen
  «No generated pages and 8 assets changed»). El enlace de los checks lleva
  al panel (`app.netlify.com/projects/lovely-tulumba-009360/deploys/…`), que
  necesita sesión.
- **Ni el preview ni el dominio del sitio son públicos.** Abiertos el
  2026-11-29 sin sesión de Netlify, `deploy-preview-46--lovely-tulumba-009360.netlify.app`
  y `lovely-tulumba-009360.netlify.app` redirigen a la página «Team
  protection» de Netlify («This site is private», solo cuentas invitadas).
  Por tanto, un visitante anónimo no llega a la app ni a sus bundles.
- Desde ese navegador, sin sesión, la página de protección no contiene
  ninguna URL `*.supabase.co` ni nada con forma de clave. Eso solo dice algo
  de la página de protección, **no** del build del preview.
- Dato del propietario (no verificado por Claude): Auto Publishing bloqueado
  y, en el preview revisado en la contención del incidente, sin variables de
  Supabase (`docs/SECURITY.md`, «Contención»).

## 2. Lo que no se ha podido comprobar

- **Con qué variables se construyen los previews** (del sitio, del contexto
  `deploy-preview` o compartidas del equipo) y, por tanto, **a qué backend
  apuntan**: producción no existe todavía, pero podría ser un proyecto de
  validación (`roomly-validation-3`/`-4`), el histórico de la Fase 1, `uwxb…`
  o ninguno. Se necesita el panel, y Claude no inicia sesión ni lee secretos.
- Si las variables compartidas del equipo llegan a los previews, y si alguna
  es `SUPABASE_SERVICE_ROLE_KEY`.
- Quién es miembro del equipo de Netlify (todos ellos ven los previews).
- Qué genera de verdad el build: «No generated pages» sugiere que no se
  publican páginas estáticas, lo normal en una app de Next.js con rutas
  dinámicas, pero no demuestra si el runtime de Next.js funciona en Netlify.

**Conclusión: el aislamiento de los previews no está demostrado.** El riesgo
está acotado por la protección del equipo (no es público), pero no es cero:
cualquier miembro invitado del equipo, o cualquiera si la protección se
desactiva, usaría un build cuyo backend no conocemos. Si ese build tuviera
la clave service_role de un proyecto con datos, o apuntara a un proyecto de
validación con el registro abierto, se podrían crear cuentas reales o leer
datos por las funciones del servidor.

## 3. Decisión: opción A (2026-11-29)

El propietario adoptó la **opción A** el 2026-11-29: Deploy Previews
desactivados hasta tener un proyecto de Supabase aislado solo para previews.

**En el repositorio (sesión 90, PR propio, sin fusionar hasta que el
propietario lo autorice):** `netlify.toml` en la raíz hace fallar a propósito
el build de `deploy-preview` y `branch-deploy`, con un mensaje que apunta a
este documento. No tiene `[build]` ni `[context.production]`: producción
sigue con el comando del panel. Lo fija `tests/unit/netlify-previews-proposal.test.ts`.
Efecto esperado: desde el merge, cada PR nuevo recibe un Deploy Preview
**fallido** (check rojo de Netlify) y no se publica nada. El preview del propio
PR que añade el archivo ya falla así, y eso es la comprobación de que funciona.

**En el panel (lo hace el propietario; Claude no tiene acceso ni inicia
sesión):** el archivo no evita que Netlify reciba el PR ni que lo intente
construir. Para que ni siquiera lo intente:

1. Entrar en Netlify con la cuenta propietaria y abrir el proyecto
   `lovely-tulumba-009360`.
2. Ir a la configuración del proyecto → «Build & deploy» → «Continuous
   deployment» → «Branches and deploy contexts» → «Configure».
3. En «Deploy Previews», elegir «None» (no construir previews de los PR).
4. En «Branch deploys», elegir que se despliegue solo la rama de producción.
5. Guardar.
6. Comprobar: en el siguiente PR, el bot de Netlify no debe comentar un
   preview listo; si lo intenta antes del cambio del panel, el build debe
   fallar con «Deploy Previews desactivados en ROOMLY».
7. Mientras estás ahí, sin copiar valores: revisar los **nombres** de las
   variables del proyecto y las compartidas del equipo y sus contextos
   (punto 2 de abajo), y los miembros del equipo.

Las etiquetas del panel son las conocidas por Claude y **no se han podido
comprobar** desde este entorno (sin red hacia netlify.com): si alguna ha
cambiado, el ajuste es el de Deploy Previews del apartado de despliegue
continuo. **Hasta que el propietario lo confirme, no se puede afirmar que los
previews estén desactivados en el panel.**

**Estado a 2026-11-29 (sesión 92): el cambio del panel sigue PENDIENTE.** El
PR #49 recibió un Deploy Preview que Netlify intentó construir y que falló
en el build, con los checks «deploy-preview», «Header rules», «Pages changed»
y «Redirect rules» en rojo. Eso demuestra dos cosas: la protección del
repositorio funciona y el panel sigue construyendo previews. El bloqueo no
se da por resuelto hasta que el propietario confirme los pasos 3 y 4 y un PR
posterior no reciba ningún intento de preview. Mientras tanto, esos checks
rojos de Netlify son esperados y no bloquean el merge (la referencia es
`ci.yml`).

## 3.1 Recomendaciones originales (sesión 89)

Recomendado, en este orden:

1. **Desactivar los Deploy Previews y las branch deploys** mientras no haya un
   proyecto de Supabase solo para previews:
   - en el panel (configuración de build y despliegue del sitio: Deploy
     Previews «None» y Branch deploys solo de la rama de producción, o
     ninguna); y/o
   - con `netlify.toml` (opción A de `docs/netlify/netlify.toml.proposed`):
     el build de esos contextos falla a propósito y no se publica nada. El
     archivo está fuera de la raíz a propósito: copiarlo a la raíz cambia el
     comportamiento de Netlify desde el primer PR que lo contenga, y eso
     necesita autorización.
2. **Revisar las variables** del sitio y del equipo: ninguna de
   `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_VALIDATION_*`, `STAGING_DB_URL` ni
   `E2E_MAILBOX_CONFIG` debe llegar a un preview. Mirar solo los nombres y el
   alcance (contextos), sin copiar valores a ningún sitio.
3. **Mantener la protección del equipo** («Team protection» o contraseña) y
   revisar los miembros invitados.
4. Cuando haya previews con backend (opción B): un proyecto de Supabase
   propio, sin datos reales y con el registro cerrado, cuyo ref vaya en
   `PREVIEW_ALLOWED_SUPABASE_REFS` (solo para los contextos de preview), y la
   guarda en el comando de build.

## 4. La guarda de los previews (`--target=preview`, `--target=auto`)

`scripts/deploy-config-check.mjs` (sesión 89; tests en
`tests/unit/deploy-preview-check.test.ts`). Solo mira las variables del
proceso: no se conecta a nada y nunca imprime un valor ni un ref.

- `--target=auto`: con `CONTEXT` de Netlify o `VERCEL_ENV` de Vercel elige
  `production` o `preview` (un contexto desconocido cuenta como preview); sin
  plataforma (local, CI) no comprueba nada y sale con 0.
- `--target=preview` falla si el build tiene:
  - `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_VALIDATION_SERVICE_ROLE_KEY`,
    `SUPABASE_VALIDATION_DB_URL`, `SUPABASE_VALIDATION_ANON_KEY`,
    `STAGING_DB_URL` o `E2E_MAILBOX_CONFIG`;
  - en cualquier variable, una clave `sb_secret_…` o un JWT con el rol
    `service_role`;
  - un Supabase que no sea `https://<ref>.supabase.co`, que no esté en
    `PREVIEW_ALLOWED_SUPABASE_REFS`, o que sea `uwxb…`, uno de
    `DEPLOY_FORBIDDEN_SUPABASE_REFS`, `DEPLOY_PRODUCTION_SUPABASE_REF` o
    `DEPLOY_STAGING_SUPABASE_REF` (aunque esté en la allow-list);
  - una clave anon sin URL, o de otro proyecto, o sin el rol anon.
- Sin Supabase, pasa con un aviso: el preview no tiene backend, que es el
  estado más seguro.

**Límite:** la guarda solo protege si el comando de build la ejecuta (opción
B de la propuesta). Hoy el build lo define el panel, y no la ejecuta.

## 5. Comprobación del repositorio: `npm run check:netlify-config` (sesión 91)

`scripts/netlify-config-check.mjs` (tests en
`tests/unit/netlify-config-check.test.ts`, que también corren en la CI sobre
el `netlify.toml` real). Sin red: solo lee archivos y nunca imprime valores.
Falla (código 1) si:

- falta `netlify.toml` en la raíz, o le falta `[context.deploy-preview]` o
  `[context.branch-deploy]`;
- el `command` de esos contextos no termina en `exit 1`, lleva `||`, `;`,
  tuberías o sustituciones (`$(…)`, comillas invertidas), o construye o
  ejecuta la app (`npm`, `npx`, `node`, `next`, `build` fuera de las
  comillas del `echo`);
- hay otra clave en esos contextos, claves fuera de una sección u otra
  sección (`[build]`, `[context.production]`, `[context.<rama>]`…): la opción
  A no cambia producción;
- define variables de entorno o contiene algo que parece una clave;
- hay otro `netlify.toml` en el repositorio: si el panel tuviera un «Base
  directory», Netlify leería ese y no el de la raíz.

**Lo que no comprueba** (lo confirma el propietario en el panel): que Deploy
Previews esté en «None», el «Base directory» real, las variables del equipo y
que el sitio de producción siga construyendo con el comando del panel.
