# QA del lote UX (O1) y rediseño — sesión 101 (2026-12-11)

Informe de la tarea «Deploy staging + QA UX exhaustivo O1». Distingue lo
**ejecutado** (con evidencia) de lo **bloqueado**. Detalle de sesión:
`PROGRESS.md`, sesión 101.

## Alcance y referencias

- Código probado: `master` en `0659e4a` (merge del PR #61, con `c067abf`) más
  los cambios de esta sesión en la rama `claude/qa-o1-staging` (**sin
  commit**, por instrucción del propietario).
- Staging: `https://roomly-staging.netlify.app`. Producción, fuera de alcance.

## Despliegue de staging: BLOQUEADO

- Desde la sesión cloud no se alcanza staging: el proxy rechaza
  `roomly-staging.netlify.app` (403, política de red del entorno). Se creó un
  entorno personal `roomly` que sí lo permite, pero una sesión en marcha no
  puede cambiarse a él: sirve para sesiones nuevas.
- GitHub no tiene estados ni despliegues de Netlify para `0659e4a`: **no hay
  evidencia** de que staging sirva ese commit. La sesión no tiene acceso a
  Netlify y no lo ha tocado.
- Pasos para el propietario: ver «Pasos de despliegue y verificación», abajo.

## Pruebas ejecutadas (local, con evidencia)

| Prueba | Comando | Resultado |
| --- | --- | --- |
| Formato | `npm run format:check` | PASS |
| Lint | `npm run lint` | PASS |
| Tipos | `npm run typecheck` | PASS |
| Unitarias | `npm run test` | PASS 2091/2091 (89 archivos) |
| Build de producción | `npm run build` (dentro de E1) | PASS |
| Seguridad de BD (RLS, grants, triggers) | `npm run test:db` (PostgreSQL 16 local) | PASS («todos los tests de seguridad pasan») |
| Infraestructura (guarda F1, preflight, staging…) | `npm run test:infra` | PASS (tras escuchar en `127.0.0.1`; ver nota) |
| E2E E1 (mock + build de producción) | `npm run test:e2e` | PASS 83/83 (Chromium preinstalado; orientativo, la CI es la referencia) |
| QA exploratorio (axe, teclado, consola, red, barrios, callback) | spec fuera del repositorio, mismo arranque que E1 | 246/248 (los 2 restantes, intencionados: ya no hay modo oscuro) |
| Smoke anónimo contra staging | `npm run test:smoke` | **BLOQUEADO** (sin acceso de red) |
| Login real con magic link en staging | manual (Mailtrap) | **BLOQUEADO** (requiere al propietario) |

Nota sobre `test:infra`: el primer intento falló porque el PostgreSQL temporal
solo escuchaba por socket y el autotest de la guarda conecta por TCP a
`127.0.0.1`. Era del entorno, no del código: con TCP pasa entero (en la CI ya
pasaba).

### QA exploratorio (detalle)

Contra el build de producción local con el Supabase simulado, en claro y con el
sistema en oscuro, a 375, 768 y 1280 px:

- axe (WCAG 2.1 A/AA): 102/102 sin infracciones (portada, login, login con
  error, búsqueda, 404, onboarding con y sin error, `/test`, `/perfil`,
  `/preferencias`, `/ajustes`, `/matches`, `/mensajes`, `/habitaciones`,
  `/habitaciones/nueva`, `/explorar`).
- Scroll horizontal: 102/102 sin desbordes.
- Foco visible con teclado: 11/11 elementos recorridos en `/login`, onboarding
  y preferencias.
- Buscador de barrios: 11/11 (parcial, varios resultados, mayúsculas y tildes,
  espacios, sin resultados, vacío, selección múltiple, quitar, Enter, sin
  ciudad, cambiar de ciudad).
- Login/callback (mock): la URL final no conserva `?code=` (3/3) y los destinos
  son correctos (alta nueva → onboarding; perfil completo → `/explorar`).
- Consola y red: sin errores; solo el 404 esperado de una ruta inexistente.
- Capturas de evidencia: generadas en el scratchpad de la sesión (no se
  versionan).

## Problemas encontrados y correcciones

| # | Problema | Causa | Corrección | Prueba |
| --- | --- | --- | --- | --- |
| B1 | Enter en el buscador de barrios enviaba el formulario: en el onboarding terminaba el paso y llevaba a `/test` | Envío implícito de formularios al pulsar Enter en un campo | `onKeyDown` evita el Enter en el buscador (`neighborhood-picker.tsx`) | E1 `preferences-ux.spec.ts` |
| B2 | Contraste insuficiente en modo oscuro (botones, un texto de `/ajustes`), sobre todo en móvil | Paleta oscura | Rediseño en tema claro único (decisión del propietario: «no negro plasma») | axe en E1 y en el QA exploratorio |
| B3 | La cabecera y la portada habrían precargado páginas dinámicas en cada vista (consultas a Supabase en segundo plano) | `next/link` precarga por defecto | `prefetch={false}` en los enlaces a la búsqueda y a `/login` | test estático en `shell.test.tsx` (comprobado con mutación) y E1 que cuentan peticiones |
| B4 | Campos «inestables» al pulsarlos en las pruebas | `scroll-behavior: smooth` | Retirado (además puede marear) | E1 `rooms-crud.spec.ts` |

B3 y B4 los introdujo el rediseño de esta misma sesión y los detectó E1 antes
de entregar.

## Rediseño visual (UX-6, petición del propietario)

Inspirado en las **convenciones** de los buscadores de viajes y alojamiento
(buscador protagonista, azul de confianza, naranja para buscar, tarjetas con
sombra y microinteracciones), **sin** reproducir logos, colores corporativos
exactos, textos ni imágenes de ninguna marca. Funciona sin JavaScript (D7) y
no cambia la lógica, los datos ni la seguridad.

- Tokens nuevos en `app/globals.css` (contraste AA comprobado en cada par).
- Primitivas: `Button` (variantes `primary`, `cta`, `secondary`, `ghost` y
  `buttonClasses` para enlaces), `Card` y `Input`.
- Cabecera con logotipo propio, «Buscar habitaciones» y «Entrar».
- Portada con buscador GET, búsquedas rápidas por precio, ventajas reales y
  «Cómo funciona».
- Navegación de la cuenta en pestañas, tarjetas de habitación con elevación al
  pasar el ratón y página de búsqueda en tarjeta.

## Pendientes y riesgos

- Desplegar en staging y verificarlo allí (bloqueado; pasos abajo).
- O1 en staging real: re-comprobar que un login nuevo termina sin `?code=`.
- Rediseño del resto de pantallas interiores (ya heredan tokens y
  primitivas, pero no tienen un diseño propio), UX-2, «Otros» en barrios,
  FEAT-1 y UX-5: siguen pendientes de decisión.
- Limpieza §9 de las cuentas QA A y B (no tocadas).

## Pasos de despliegue y verificación (propietario)

1. Integrar estos cambios en `master` (commit, PR y merge, con autorización):
   el despliegue de `0659e4a` sin ellos no incluye el rediseño.
2. Netlify → sitio `roomly-staging` → Deploys → Trigger deploy → «Deploy
   site» (o «Clear cache and deploy site»). Comprobar que el deploy publicado
   indica `master@<sha>` del merge.
3. En la máquina del propietario:
   `SMOKE_BASE_URL=https://roomly-staging.netlify.app npm run test:smoke`.
   Deben pasar 7/7; el test «la versión desplegada incluye el lote UX» es la
   huella de esta versión (portada nueva, tema claro, sin botón de Google, sin
   errores de consola).
4. Login manual con una cuenta QA: la URL final no debe contener `?code=`.
5. Alternativa: abrir una sesión nueva de Claude Code en el entorno `roomly`,
   que sí alcanza staging, para repetir allí el QA exploratorio.
