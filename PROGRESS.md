# PROGRESS.md

Log de sesiones. Cada entrada nueva va arriba. Formato de cada entrada:
**qué se hizo · qué queda · problemas encontrados · decisiones técnicas ·
próximos pasos.**

---

## 2026-12-18 — Sesión 116: toda la app con la energía del test

Petición del propietario: que Compañeros compatibles, Matches, Mensajes, Tus
habitaciones, Tu perfil, Tus preferencias y Ajustes tengan la misma vida que
el test. Solo presentación; sin cambios de lógica, datos ni migraciones.
Rama `claude/app-viva`, un commit por apartado, sin merge.

Compañeros compatibles, Matches y Ajustes ya se rediseñaron en la sesión 115
(PR #80, en `master`). Staging no lo muestra porque no hay créditos en
Netlify: las capturas del propietario son de la versión anterior.

- `/mensajes`:
  - lista de chats con avatar de iniciales, nombre, compatibilidad, hora del
    último mensaje y «Nuevo»;
  - estado vacío con la mascota y llamadas a Matches y Explorar;
  - sigue sin mostrar el texto de los mensajes.
- `/habitaciones`:
  - «Nueva habitación» protagonista;
  - tarjetas en rejilla con la portada del barrio, el estado como insignia,
    el precio, chips y botones; «Borrar» se ve distinto de las demás
    acciones;
  - estado vacío con los tres pasos para crear la primera;
  - sin fotos reales en el listado: firmarlas exige service_role, y esta
    página no lo usa (`rooms-crud-pages.test.tsx`).
- `/perfil`:
  - «Así te ven» (vista previa en directo) y «Perfil completado»;
  - bloques, «¿Qué estás buscando?» como tarjetas, contador en «Sobre ti» y
    validación en tiempo real;
  - sin foto de perfil: M3 sigue fuera de alcance.
- `/preferencias`:
  - dos columnas desde `lg`;
  - deslizadores de presupuesto como mejora progresiva (`budget-slider.tsx`,
    sin `name`: escriben en `budget_min` y `budget_max`) y una explicación
    del rango;
  - el onboarding sigue en una columna.
- Sin skeleton loading, por lo mismo que en la sesión 115: los 307 de los
  guards de cada página.

Comprobado en local: `format:check`, lint, typecheck, `test` 2166/2166 y E1
90/90. Capturas en móvil y escritorio, sin errores de consola. **Sin
desplegar.**

---

## 2026-12-17 — Sesión 115: Matches, Compañeros compatibles y Ajustes como app social

Petición del propietario: que estas tres pantallas dejen de ser texto en
tarjetas blancas y se sientan como una app social joven. Solo presentación;
sin cambios de lógica, datos ni migraciones. Rama `claude/app-social`, un
commit por pantalla, sin merge. **El propietario se ha quedado sin créditos
en Netlify:** no se puede desplegar staging hasta que se recarguen.

- Kit `components/social/social-ui.tsx`:
  - `Avatar`: iniciales con un degradado estable por id; nunca fotos
    inventadas;
  - `CompatRing`: anillo con color por tramo y arco que se dibuja con
    `html.js`;
  - `Chip`, `ChipGroup`, `SectionHeader` (con contador), `EmptyState` (con la
    mascota y una llamada a la acción) y `Notice`.
- «Me interesa» y «Hacer match» pasan a botón principal con corazón;
  «Retirar» queda como secundario y cada estado tiene su etiqueta. Mismos
  textos, `data-testid` y formularios.
- `/explorar`: tarjetas con avatar, anillo y chips; «Ver perfil» como botón;
  estados vacíos con mascota.
- **Atribución de los barrios:** sale de `/explorar` y pasa a `/creditos`,
  enlazada desde un pie global nuevo (`components/site-footer.tsx`). Sigue
  junto a los formularios del catálogo (onboarding, `/preferencias`,
  habitaciones) y en «Ver perfil».
- `/matches`: atajos a cada sección con contador, cabeceras con icono,
  tarjetas sociales, «Abrir chat» destacado, «Deshacer match» discreto y tres
  estados vacíos propios.
- `/ajustes`: cabecera oscura con avatar y «Editar tu perfil», y grupos de
  filas con icono, título, descripción y flecha. Mismos enlaces, descarga y
  cierre de sesión.
- **Sin skeleton loading:** un `loading.tsx` convertiría los redirects 307 de
  los guards de cada página en redirecciones tras una respuesta 200 en
  streaming. Las tarjetas entran animadas al aparecer.

Comprobado en local: `format:check`, lint, typecheck, `test` 2165/2165 y E1
90/90. El test de la atribución de `/explorar` ahora recorre pie →
`/creditos`, también sin JavaScript. Capturas en móvil y escritorio, sin
errores de consola. **Sin desplegar ni validar en staging.**

---

## 2026-12-17 — Sesión 114: O1 cerrado en staging y smoke 7/7

**Hechos (staging, ejecutado por el propietario; Claude no se conectó a
staging):**
- Smoke tests contra `https://roomly-staging.netlify.app`, con la copia local
  en `9fc61a8`: **7/7, dos veces seguidas**. Tiempos de las páginas públicas:
  `/` 3,5–3,8 s, `/login` 0,6–0,8 s, `/registro` 0,9 s y
  `/barcelona/habitaciones` 2,5–3,8 s.
- Network de la búsqueda tras el PR #77: 17 peticiones, sin las precargas
  `de0000de-…` de cada tarjeta. La última precarga (`habitaciones?_rsc=`, del
  enlace «Quitar filtros») se quitó en el PR #78 (`9fdcf4f`). No se ha vuelto
  a comprobar en Network después de desplegarlo.
- **O1:** login real por magic link en una ventana de incógnito, con el enlace
  abierto una sola vez. La URL final es `https://roomly-staging.netlify.app/explorar`,
  limpia, sin `?code=` ni `?error=`. `/explorar` es una ruta protegida: sin
  sesión redirige a `/login`, así que la sesión quedó iniciada. Con esto se da
  por cerrado O1 (PR #63, #72 y #73).

**Sigue pendiente:**
- la latencia de staging, de 2–4 s por página en la portada y la búsqueda
  (causa NO_VERIFICABLE desde la sesión);
- el script `hud?variant=public`, que no está en el repositorio y se ve en
  Network;
- el despliegue de producción, que no está autorizado.

---

## 2026-12-16 — Sesión 113 (2): búsqueda desde la portada y precargas

**Hecho (staging, el propietario):** tras el PR #76, smoke 6/7. El test 7
esperó 90 s a la búsqueda con `waitUntil: "load"`. A mano, en Chrome, la
búsqueda desde la portada **sí abre** `/barcelona/habitaciones?precio_max=600`
(primero se informó de lo contrario y después se corrigió). En la Consola no
hay errores de la app (solo avisos de una extensión). Network: DOMContentLoaded
2,25 s y Finish 4,15 s, con varias precargas `?_rsc=` de detalles de habitación
de 1,2–1,5 s cada una. `curl` de la búsqueda con filtros: 200 en 3,0 s, sin
redirección.

**Cambios (rama `claude/smoke-commit-y-prefetch`, sin merge):**
- `prefetch={false}` en todos los enlaces de la búsqueda y del detalle
  públicos (`public-search-prefetch-static.test.ts`), como en la cabecera y
  la portada.
- Test 7 del smoke: espera a la respuesta (`waitUntil: "commit"`) y comprueba
  que el filtro llega (`#precio_max` = 600). Por qué el evento «load» no llegó
  en Playwright en staging: NO_VERIFICABLE desde la sesión.
- Contra un build local con el mock: smoke 7/7; `test` 2160/2160 y lint en
  verde.

---

## 2026-12-16 — Sesión 113: smoke tests de staging y latencia

**Hecho (staging, ejecutado por el propietario):** tras desplegar `06628ba`,
`npm run test:smoke` dio 5/7. Fallaron «páginas públicas» (más de 30 s) y la
huella del lote UX: tras pulsar «Buscar habitaciones», la URL seguía en `/` a
los 5 s. Tiempos medidos con `curl` (solo lectura): `/` 2,0 s, `/login`
4,0 s, `/registro` 0,8 s (307) y `/barcelona/habitaciones` 3,7 s y 2,7 s.

**Lectura:** las páginas funcionan, pero cada respuesta de staging tarda
2–4 s, y la URL no cambia hasta que la búsqueda empieza a responder. En local,
el mismo build responde en unos 0,2 s. La causa de la latencia en Netlify
(arranque en frío, región de la función o consultas a Supabase) no se puede
determinar desde la sesión: NO_VERIFICABLE.

**Cambio (rama `claude/smoke-tolerancia-latencia`, sin merge):**
`playwright.smoke.config.ts` con 90 s por test y 20 s por `expect`; las
páginas públicas se abren con `domcontentloaded` e imprimen su tiempo (sin
hacer fallar el test); la huella espera la navegación a la vez que el clic.
Contra un build local de producción con el mock: 7/7. La latencia de staging
queda como pendiente aparte.

---

## 2026-12-15 — Sesión 112: portada, buscar piso y perfil separados

Petición del propietario: separar el buscador y el perfil, quitar la letra
pequeña, mover «Based in Barcelona», fundir la cabecera con el hero y quitar
la sección «Un test para cada manía de convivencia». Solo la portada y la
cabecera; sin cambios de lógica, datos ni migraciones. Rama
`claude/landing-iteracion`, un commit por tarea, sin merge.
La referencia krillion.io sigue sin poder consultarse desde la sesión.

- Sección del test fuera: `TOPICS`, `Topics` y la cinta `.marquee` del CSS.
  El test de convivencia sigue igual en `/test`.
- Cabecera de cristal (`components/nav.tsx`, `z-30`, blanco al 75 % con
  desenfoque) y hero que sube por detrás (`.hero-bleed`) con un degradado de
  la misma familia que se desvanece (`.aurora-soft`).
- Hero solo con el titular y dos llamadas (`#buscar`, `#perfil`). Cada
  bloque tiene su sección: el buscador (mismo formulario GET, mismos campos y
  atajos, ahora dentro de la tarjeta) y el perfil, en una banda propia con el
  móvil de ejemplo («Ejemplo» como etiqueta dentro de la pantalla).
- Sin letra pequeña al final de las tarjetas de funciones: lo importante pasa
  a ser la descripción principal.
- «Based in Barcelona», una sola vez, en una franja al final de la portada.

Comprobado en local: `format:check`, lint, typecheck, `test` 2157/2157 y E1
90/90; capturas en escritorio y móvil, foco de teclado visible, sin scroll
horizontal ni errores de consola. **Sin desplegar ni validar en staging.**

---

## 2026-12-14 — Sesión 111: rediseño premium, onboarding guiado y sin emojis

Petición del propietario: más acabado profesional (referencia de nivel:
krillion.io, que **no se pudo consultar**: el dominio no está permitido en la
red de la sesión), sin emojis de teclado, onboarding inmersivo y ninguna
imagen de barrio con marca de agua. Sin cambios de lógica, datos ni
migraciones. Rama `claude/rediseno-premium`, sin merge.

**Imágenes con marca de agua:** el repositorio no contiene ninguna foto de
banco de imágenes ni ninguna imagen de barrios (ni en `public/` ni en el
código ni en el seed de demostración). Las únicas fotos son las que sube cada
persona a su anuncio (Storage), que el código no puede ni debe retocar. Si en
staging hay fotos con marca de agua, se subieron a mano a un anuncio y se
quitan desde `/habitaciones/<id>/fotos`. Para las habitaciones sin foto hay
ahora una portada generada por código (`NeighborhoodCover`).

**Qué cambia**
- `components/ui/icon.tsx`: iconos de línea propios (SVG, `aria-hidden`,
  `currentColor`), sin dependencias. Sustituyen a todos los emojis de `app/` y
  `components/`: barra inferior, fichas, sonido, categorías del test, portada,
  «Por qué encajáis» (check y aviso), Instagram y el confeti (ahora formas de
  colores). `tests/unit/design-system-static.test.tsx` falla si vuelve un
  emoji.
- `app/globals.css` y `app/layout.tsx`: tipografía Inter (next/font, alojada
  por Next.js), sombras en capas, `--success`, `--ring`, `--ease`, foco de
  teclado único (`:focus-visible`), degradado sutil de fondo, tarjetas de
  opción, bloques de formulario, campo con «€», `fieldset { min-inline-size:
  0 }` (dos fechas desbordaban el móvil) y animaciones de paso bajo `html.js`.
- Onboarding: `OnboardingShell` (recorrido de 3 pasos con el actual marcado,
  barra que avanza desde el paso anterior y entrada deslizada),
  `useLiveValidation` (validación en tiempo real como mejora progresiva, con
  mensajes amables, mínimo ≤ máximo y marca de correcto; la regla real sigue
  en el servidor), radios como tarjetas con icono y preferencias en bloques
  («Dónde», «Presupuesto y fechas», «Zonas», «Con quién»). Mismos nombres de
  campos, acciones y botones («Continuar», «Terminar»).
- Avisos de éxito con `--success` en perfil, habitaciones, fotos y ajustes.

**Comprobado en local:** `format:check`, lint, typecheck, `test` 2155/2155 y
E1 90/90 (incluida la accesibilidad con axe en escritorio y móvil). Capturas
revisadas en escritorio y móvil (portada, onboarding con errores y correcto,
preferencias, barra inferior y búsqueda sin foto). **Sin desplegar ni validar
en staging.**

---

## 2026-12-14 — Sesión 110 (2): Netlify copia la query en las redirecciones

**Hecho comprobado (staging, ejecutado por el propietario):** tras desplegar
`f5c0dc8` (PR #72), el login en incógnito iniciaba sesión y terminaba en
`/explorar?error=link_expired#error=access_denied&error_code=otp_expired…`.
Prueba sin efectos: `curl` a `https://roomly-staging.netlify.app/registro?prueba=1`
→ `307 …/login?prueba=1`. En local, el mismo build de Next.js responde
`307 /login` (prueba con un spec temporal, borrado). **Netlify añade la query
de la petición a una redirección cuyo destino no tiene query.** Con destino
con query (`/login?error=…`) no añade nada (la URL observada solo tenía ese
parámetro).

**Causa del O1 original (ahora explicada):** `/callback?code=X` → 307
`/explorar` llegaba como `/explorar?code=X`; el proxy (PR #63) lo devolvía a
`/callback`, el código ya usado fallaba y de ahí salían
`auth_callback_failed` y, al reabrir el enlace, `otp_expired`. La hipótesis
del «doble canje» de la entrada anterior queda sustituida por esta.

**Corrección (rama `claude/callback-sin-query-netlify`, sin merge):** cuando
el destino de `/callback` no tiene query, responde 200 con `Refresh: 0`, meta
refresh y un enlace (funciona sin JavaScript), `Cache-Control: no-store` y
`Referrer-Policy: no-referrer`; con query sigue el 307. Un `?error=` de
Supabase con sesión ya válida también va al destino. Tests:
`auth-callback.test.ts` 27/27, `test` 2151/2151, lint y typecheck en verde, E1
90/90 en local. **Sin probar en staging.** Otras redirecciones a rutas sin
query (por ejemplo, `/login` con sesión) siguen recibiendo la query de
Netlify; solo es estético, y no se tocan aquí.

---

## 2026-12-14 — Sesión 110: migración de Instagram en staging y canje repetido en `/callback`

**Staging (ejecutado por el propietario desde su Windows, Git Bash; Claude no
se conectó a Supabase ni a Netlify).** Valores, URL y refs omitidos.

| Paso | Quién | Commit | Resultado | Evidencia |
| --- | --- | --- | --- | --- |
| guarda | P | `044fe15` | ok | `guard: destino verificado como roomly-staging` (4 refs de validación prohibidos) |
| ensayo de `20261213120000` | P | `044fe15` | ok | `begin` + migración + `rollback`, sin `ERROR` |
| aplicación de `20261213120000` | P (autorizado) | `044fe15` | ok | `psql --single-transaction -f …`, sin `ERROR` |
| comprobación | P | `044fe15` | ok | columna `profiles.instagram_handle` presente (`1`) |
| `run.sh verify` | P | `044fe15` | ok (esperado) | «P0–P6 superadas en staging»; `--verify` falla a propósito por los datos de demostración de la sesión 96 |
| despliegue | P | `044fe15` | ok | según el propietario, el deploy publicado es master con el PR #71 |
| smoke | P | `044fe15` | **7/7** | `npm run test:smoke` contra `https://roomly-staging.netlify.app` |
| login (O1) | P | `044fe15` | parcial | en una ventana de incógnito, el enlace inicia sesión y la URL ya no lleva `?code=`, pero termina en `/explorar?error=auth_callback_failed` |

**Diagnóstico (inferido, no verificado en staging):** la sesión se inicia,
así que un canje funcionó; el aviso sale de un segundo canje del mismo
código, que falla por ser de un solo uso: `/callback` → `/login?error=…` →
`/login` ve la sesión y redirige a `/explorar`. Que el `?error=` siga en la
URL final apunta a que la plataforma conserva la query en esa redirección
(no comprobado). Por qué llega dos veces el código: NO_VERIFICABLE desde aquí
(sin acceso a los logs de Netlify).

**Corrección (rama `claude/callback-sesion-existente`, sin merge):** si
`exchangeCodeForSession` falla pero las cookies de la petición ya traen una
sesión válida, `/callback` va al destino normal (`resolveDestination`, con el
`next` de la cookie) sin aviso. Sin sesión, sigue igual
(`/login?error=…`). Un `?error=` de Supabase no se canjea ni cambia. Tests:
`tests/unit/auth-callback.test.ts` (+7), `test` 2148/2148 antes de los
nuevos, lint y typecheck en verde, E1 `callback-pkce` y `student-flow` 9/9.
**O1 sigue sin cerrar en staging** hasta repetir el login con este cambio
desplegado.

---

## 2026-12-14 — Sesión 109: formularios, campos y cabeceras animados

PR #69 y #70 fusionados con la autorización del propietario (`1718ac8` y
`65a5688`; CI de `master` en verde). Petición: «los formularios, las
cabeceras y los campos tienen que ser mucho más animados». Rama
`claude/formularios-animados`, desde `master` (`65a5688`).

**Hecho**, para todos los formularios a la vez y sin tocar su lógica (CSS
global en `app/globals.css` y piezas compartidas):
- Campos: borde violeta al pasar el ratón; al escribir, se elevan con un halo
  violeta, el cursor es violeta y la etiqueta (o la leyenda) se ilumina.
- Casillas y opciones: más grandes, con rebote al marcarlas; la opción
  elegida, en violeta y negrita.
- `FieldError` y `FormError` entran con una sacudida (el error general, en
  una caja). Hay clase `.pop-in` para los avisos.
- `SubmitButton`: destello, clic sonoro y tres puntos que saltan al guardar.
- `Card` entra deslizándose. Los desplegables giran la flecha, que no entra
  en el nombre accesible (`content: "▸" / ""`).
- `components/ui/page-title.tsx`: mascota en una pose propia, titular grande
  con el mismo texto de antes y una barra de color que se dibuja. Está en
  perfil, preferencias, ajustes, onboarding (con «Paso 1/2 de 2»), login,
  explorar, matches, mensajes, tus habitaciones y nueva habitación.

**Problema encontrado y corregido.** Sin JavaScript, la entrada de las
tarjetas y el rebote de una casilla ya marcada al cargar hacían que Playwright
nunca diera por quietos el botón o la casilla: 6 E1 sin JavaScript fallaban
por tiempo. Las animaciones que pueden coincidir con un clic (`.card-in`,
`.shake`, `.pop-in` y el rebote de las casillas) solo existen con `html.js`.
Sin JavaScript, la página se ve igual pero quieta. La entrada de las tarjetas
dura ahora 0,4 s.

**Tests (local).** Unitarios en verde, con 3 nuevos en `shell.test.tsx`:
`PageTitle`, las reglas solo con JavaScript y la flecha accesible. E1 90/90,
con axe. Lint, typecheck y formato en verde.

---

## 2026-12-14 — Sesión 108: búsqueda de habitaciones inmersiva y la mascota en lugar de emojis

Petición del propietario: que la búsqueda de habitaciones tenga la estética
de la portada, con inmersión y dinamismo, y que los «emojis» sean la mascota
haciendo algo. Rama `claude/busqueda-inmersiva`, apilada sobre
`claude/dinamismo-sonido` (PR #69).

**Hecho.**
- Mascota: cinco poses nuevas en `components/brand/mascot.tsx`: `search`
  (lupa), `sleep` (ojos cerrados y «zZ»), `camera`, `shield` y `box`.
- `/[city]/habitaciones`:
  - cabecera con aurora, titular grande con la ciudad resaltada y la mascota
    buscando, más dos mini mascotas con paralaje;
  - filtros en una tarjeta de cristal que aparece al hacer scroll; campos con
    borde violeta al pasar o enfocar; «Buscar» en píldora con destello y
    sonido;
  - sin resultados, la mascota dormida (mismo texto y `data-testid`);
  - paginación en píldoras.
- `PublicRoomCard`: entra en cascada (`revealDelay`) y se inclina con un
  brillo; el precio va sobre la foto y la foto hace zoom; sin foto, la
  mascota buscando.
- Portada: los emojis de las siete tarjetas de funciones y las pegatinas del
  móvil pasan a ser la mascota en su pose. Las etiquetas de texto (temas del
  test) conservan su emoji.

**Tests (local).** Unitarios 2138/2138: `public-rooms-pages.test.tsx`
compara el titular sin etiquetas, porque la ciudad va en un `<span>`. E1
90/90 y lint, typecheck y formato en verde.

---

## 2026-12-13 — Sesión 107: vida e interacción (movimiento, sonidos y confeti)

Petición del propietario: «la interfaz sigue viéndose cutre». Quiere
dinamismo al pasar el ratón, una web «ultra profesional y futurista», sonidos
al responder el test y al hacer match, y el móvil más de juego. Rama
`claude/dinamismo-sonido`, desde `master` (`6d27945`).

**Hecho.**
- `components/fx/interactions.tsx` (montado en el layout raíz), todo como
  mejora progresiva:
  - `[data-reveal]` aparece al hacer scroll; solo se oculta con `html.js`;
  - `[data-tilt]` se inclina hacia el cursor, con un brillo que lo sigue;
  - `[data-parallax]` se mueve con el ratón;
  - `[data-sfx="click"]` suena al pulsar.
- `app/globals.css`, con las animaciones paradas si se pide reducir el
  movimiento:
  - emojis que saltan (`.emoji` dentro de `.group`) y destello en botones
    (`.shine`);
  - fondo «aurora» y barra que se llena;
  - «escribiendo…» y confeti;
  - rebote de la opción elegida en el test y saludo de la pestaña activa.
- Sonidos (`lib/fx/sound.ts`):
  - sintetizados con Web Audio, sin archivos ni sonidos de terceros;
  - pop al responder, arpegio al completar el test, fanfarria de match y
    clic;
  - botón 🔊/🔇 en la cabecera; la preferencia se guarda en `localStorage`,
    con try/catch.
- `Celebrate`: confeti de emojis y sonido al hacer match (`?aviso=match` en
  `/explorar`, «Ver perfil» y `/matches`) y al terminar el test
  (`/explorar?test=completado`). Es decorativo (`aria-hidden`).
- Portada:
  - aurora y pegatinas con paralaje alrededor del móvil, que además se
    inclina;
  - sección nueva «Hecho para convivir», con siete tarjetas de funciones que
    ya existen y demos animadas de ejemplo;
  - pasos y tarjetas finales que aparecen al hacer scroll, botones con
    destello y sonido.
- Barra inferior: el emoji salta y suena un clic.

**Tests (local).**
- Unitarios 2138/2138:
  - `fx-sound.test.tsx`: notas, silencio, sin Web Audio y piezas
    decorativas;
  - `shell.test.tsx`: aparecer solo con `html.js` y funciones reales.
- E1 90/90: el match y el test terminado muestran `celebrate`; axe en verde.
- Lint, typecheck y formato en verde.

**Pendiente.** Perfil y pantallas interiores como un juego (tarjeta de
jugador, nivel y logros), en otra rama. Lo anterior de la cola sigue igual.

---

## 2026-12-13 — Sesión 106: test a pantalla completa, barra inferior y «Based in Barcelona»

Rama `claude/test-pantalla-completa`, apilada sobre `claude/perfil-red-social`
(PR #67).

Peticiones del propietario:
- que el test muestre una pregunta por pantalla;
- una app móvil «como un juego», con una barra inferior con emoji;
- la marca «Based in Barcelona».

Decisiones del mismo día:
- idiomas: español e inglés;
- universidades por países, empezando por España;
- Stripe, construido y probado en simulación hasta que lleguen las claves.

**Hecho.**
- `/test`:
  - una capa fija a pantalla completa con `scroll-snap` obligatorio: la
    presentación, una pantalla por pregunta y la pantalla final;
  - barra superior fija con salir («✕»), progreso y «Guardar y seguir luego»;
  - con JavaScript, salta a la siguiente pregunta pendiente;
  - sigue siendo un único formulario con radios reales: sin JavaScript
    funciona igual, porque el `scroll-snap` es CSS.
- Navegación de la cuenta:
  - en el móvil, una barra inferior fija con cinco pestañas con emoji
    (Explorar, Matches, Mensajes, Habitaciones y Perfil); la activa crece;
  - Test, Preferencias, Ajustes y «Cerrar sesión», en fichas arriba;
  - en el ordenador, todo en la barra superior;
  - el layout deja espacio abajo en el móvil.
- Portada: la ficha del titular dice «📍 Based in Barcelona».

**Tests (local).**
- Unitarios 2114/2114: pantallas, `scroll-snap`, nombres distintos de los dos
  botones de guardar y el nuevo orden de la navegación.
- E1 86/86:
  - `student-flow` comprueba el orden nuevo de los enlaces;
  - en `rooms-crud`, se sale del test con «✕» antes de usar la barra;
  - axe, en escritorio y en móvil.
- Lint, typecheck y formato en verde.

**Pendiente**, cada parte en su rama:
- multilingüe ES/EN;
- universidades de España;
- Stripe simulado;
- foto de perfil;
- centro de ayuda y tickets;
- pantallas interiores.

---

## 2026-12-13 — Sesión 105: Instagram en el perfil

Rama `claude/perfil-red-social`, apilada sobre `claude/cuestionario-juvenil`
(PR #66) y `claude/rediseno-estilo-app` (PR #65). Decisión del propietario:
visible en «Ver perfil» (no solo tras el match).

**Hecho.**
- Migración `20261213120000`:
  - `profiles.instagram_handle` con `chk_profiles_instagram_handle`;
  - GRANT de INSERT y UPDATE por columna para `authenticated`;
  - `delete_account_data` redefinida para vaciarlo al eliminar la cuenta.
- Validación (`instagramHandleSchema`): acepta «usuario», «@usuario» o el
  enlace al perfil, y guarda el usuario en minúsculas. Vacío lo quita.
- Campo en `/perfil`. `getPersonProfile` lo lee con columnas explícitas y lo
  vuelve a validar; «Ver perfil» enlaza siempre a instagram.com.
- Entra en «Descargar mis datos».
- El mock de E1 conoce el GRANT y el CHECK. Docs: DATABASE, SECURITY,
  PRIVACY_RETENTION y CLAUDE.md.

**Tests (local).**
- Unitarios 2111/2111: validación, la página «Ver perfil» y las claves del
  DTO.
- `test:db` en verde: `tests/db/35` IG1–IG13, LK6 con 8 columnas y AD5
  también sin Instagram.
- `test:infra` en verde.
- E1 86/86, con `profile-instagram.spec.ts`.
- Lint, typecheck y formato en verde.

**Sin aplicar en Supabase real** (staging ni validación): aplicarla necesita
la autorización del propietario.

---

## 2026-12-13 — Sesión 104: cuestionario de estilo app

Rama `claude/cuestionario-juvenil`, apilada sobre `claude/rediseno-estilo-app`
(PR #65, que da los estilos). Petición del propietario: que el test no sea
«un formulario seco».

**Hecho.**
- `/test`: cabecera oscura con la mascota estudiando y etiquetas (minutos,
  número de preguntas, «sin respuestas buenas ni malas»). Se conserva el texto
  explicativo.
- `QuestionnaireForm`:
  - una tarjeta por pregunta, agrupadas por tema con emoji (`CATEGORY_THEME`,
    solo presentación);
  - opciones grandes en píldora y escalas 1–5 como círculos;
  - marca lima en las respondidas y barra de progreso fija con `role=progressbar`;
  - con JavaScript, el progreso y «Sin responder» se actualizan al momento,
    avanza a la siguiente pendiente y avisa «¡Todo respondido!».
- Sin cambios de datos: mismos ids, escalas, versión, Server Action y guardado
  a medias. Sigue siendo un único formulario con radios reales (D7: funciona
  sin JavaScript, lo prueba E1).

**Tests (local).** Unitarios 2095/2095 y E1 84/84, con uno nuevo: progreso en
vivo, nada guardado hasta pulsar y aviso final. Lint, typecheck y formato en
verde.

**Pendiente**, en este orden, cada parte en su rama:
- red social en el perfil;
- foto de perfil;
- centro de ayuda y tickets;
- precios con Stripe (1 mes gratis y después 5 €/mes);
- pantallas interiores.

---

## 2026-12-13 — Sesión 103: rediseño de estilo app (portada, marca y componentes)

Petición del propietario: perfil más personal (red social y foto), chat tras
el match, cuestionario juvenil y un diseño «muy parecido» a una app de estudio
para jóvenes que dio como referencia (sin su paleta). Decisiones del
propietario (2026-12-13): red social visible en «Ver perfil»; foto visible
para quien te ve en `/explorar`; añadir el dominio de referencia a la red del
entorno (aprobado; se vio con capturas); orden: **rediseño primero**, cada
parte en su rama y PR, sin merge. El chat tras el match ya existe (Fase 6,
`/mensajes`).

**Hecho** (rama `claude/rediseno-estilo-app`, desde `master` `ffed44a`):
- Se toman las **convenciones** de la referencia, no su identidad:
  - titulares enormes y apretados con una palabra resaltada y punto final;
  - mascota y logotipo en minúsculas con punto;
  - cabecera en píldora, cinta de etiquetas en movimiento y pasos numerados
    con halo;
  - tarjetas muy redondeadas y botones en píldora.
- Mascota, logotipo, dibujos y textos propios: «Roomy», una casa con cara, y
  «roomly.» con las «oo» como ojos.
- Tema claro (el propietario descartó el «negro plasma»): crema, tinta,
  violeta, coral y lima. Contraste AA calculado y anotado en `globals.css`.
- Portada:
  - buscador GET sin cambios de contrato;
  - móvil de ejemplo marcado como «Ejemplo ilustrativo»;
  - cinta con las categorías reales del test;
  - cinco pasos que solo describen lo que existe;
  - dos tarjetas finales con la mascota.
- Las pantallas interiores heredan los tokens. Su rediseño propio queda para
  después.

**Tests (local).** Unitarios 2095/2095 (4 nuevos de marca en `shell.test.tsx`)
y E1 82/82. En `preferences-ux.spec.ts` cambia el color de fondo esperado.
Lint, typecheck y formato en verde.

**Pendiente**, cada parte en su rama:
- cuestionario juvenil;
- red social en el perfil (visible en «Ver perfil»);
- foto de perfil (migración, Storage y service_role: autorización aparte para
  aplicarla en real);
- rediseño de las pantallas interiores.
## 2026-12-13 — Sesión 102: O1, el login terminaba en `/explorar?code=…`

Tarea del propietario: corregir O1 de forma robusta, con tests y un PR sin
merge. Rama `claude/o1-auth-code-callback`, desde `master` (`ffed44a`, merge
del PR #62).

**Evidencia real (staging, login del propietario).** Primer intento:
`/login?error=auth_callback_failed` (el enlace se abrió en otra ventana, sin
la cookie PKCE; las instrucciones de la sesión lo inducían). Segundo intento,
todo en la misma ventana: entra con sesión, pero la URL final es
`/explorar?code=…`: **O1 falla**. Esta sesión no llega a staging (entorno
Default, proxy 403); los smoke tests de staging siguen sin ejecutar (7/7
pasan contra un build local de `ffed44a`).

**Causa.**
- Confirmada en el código: una ruta protegida abierta sin sesión con
  `?code=` (p. ej. `/explorar?code=X`) llevaba a `/login?next=/explorar?code=X`;
  `sanitizeNext` conservaba la query, el formulario la guardaba en la cookie
  `next` y, tras el siguiente login, `/callback` redirigía a
  `/explorar?code=X`.
- Hipótesis, sin verificar (no hay acceso a Auth de staging): el `code` llega
  fuera de `/callback` porque Supabase no acepta `redirect_to=/callback` y
  usa la Site URL. El mock de E1 reproduce ese comportamiento.

**Corrección.**
- `lib/auth/stray-auth-code.ts` + `proxy.ts`: un GET/HEAD fuera de
  `/callback` con `code` (o `error_code`) se reenvía a `/callback` con solo
  ese parámetro (sin `next`, `error_description` ni nada más; `error_code`
  raro → `unknown`; `code` vacío o > 512 → sin code). Antes de la protección
  de rutas, para que el código no llegue a `next`. `/callback` no se reenvía
  (sin bucles) y el destino es una ruta fija del origen (sin open redirect).
- `sanitizeNext` quita `code`, `error`, `error_code` y `error_description`:
  ni `resolveDestination` ni `loginPath` devuelven ya un código.

**Tests (en local).** Unitarios 2108/2108 (nuevos en `auth-proxy`,
`auth-destination` y `auth-callback`; los del proxy y de `sanitizeNext`
fallan con el código de `master`), E1 87/87 (4 nuevos en
`callback-pkce.spec.ts`: `/explorar?code=` y `/?code=` canjean y terminan en
`/bienvenida/perfil`; sin sesión y code inválido → `/login?error=…` sin code ni
next; con sesión, un code caducado no deja code), lint, typecheck, formato y
build.

**Pendiente.** Merge (autorización aparte), deploy de staging y repetir el
login real: O1 no está validado en staging. Revisar en Supabase de staging
Site URL y Redirect URLs (`docs/STAGING_RUNBOOK.md` §2).

---

## 2026-12-11 — Sesión 101: QA de O1/lote UX, corrección del buscador y rediseño visual (sin commit)

Tarea del propietario: desplegar staging con el merge del PR #61 (`0659e4a`),
QA exhaustivo de O1/UX y correcciones. A mitad, pidió además un rediseño
inspirado en buscadores de viajes («no negro plasma»). Rama
`claude/qa-o1-staging` (desde `0659e4a`), **sin commit, sin push y sin merge**
por instrucción del propietario. Informe completo:
`docs/QA_UX_SESION_101.md`.

**Despliegue: bloqueado.** El proxy del entorno rechaza
`roomly-staging.netlify.app` (403). Se creó, con aprobación del propietario,
el entorno personal `roomly`, que permite ese host, pero esta sesión no puede
cambiarse a él. GitHub no tiene estados de Netlify para `0659e4a`: no hay
evidencia de qué commit sirve staging. Sin acceso a Netlify; no se tocó.

**Hecho (con evidencia, en local).**
- Batería de la CI sobre `master`: formato, lint, tipos, unit, build,
  `test:db` y `test:infra` en verde (el primer `test:infra` falló porque el
  PostgreSQL temporal no escuchaba por TCP; era del entorno).
- QA exploratorio (spec fuera del repo, mismo arranque que E1): axe en claro y
  con el sistema en oscuro a tres tamaños, teclado, consola, red, buscador de
  barrios, callback y destinos. Halló **B1**: Enter en el buscador de barrios
  enviaba el formulario (terminaba el onboarding). Corregido
  (`neighborhood-picker.tsx`) y cubierto en E1.
- **Rediseño (UX-6)**: tema claro único (se retira el modo oscuro de la sesión
  100), paleta azul/naranja con contraste AA comprobado, `Button` con
  variantes y `buttonClasses`, `Card`/`Input` blancos, cabecera con logotipo
  propio y enlaces, portada con buscador GET y búsquedas rápidas, pestañas en
  la navegación de la cuenta, tarjetas de habitación con elevación. Tomado de
  las **convenciones** del sector, sin copiar marca, colores exactos, textos
  ni imágenes de terceros. Sin cambios de lógica, datos ni seguridad.
- Dos fallos que introdujo el rediseño, detectados por E1 antes de entregar:
  la precarga de `next/link` lanzaba consultas a Supabase en cada vista
  (`prefetch={false}` en los enlaces a la búsqueda y a `/login`, con test
  estático comprobado por mutación) y `scroll-behavior: smooth` hacía
  inestables los campos (retirado).
- Smoke §7: nuevo test «huella» de la versión desplegada (portada nueva, tema
  claro, sin Google, sin errores de consola).

**Verificación final (local).** `test` 2091/2091; lint, tipos y formato
limpios; E1 83/83 (orientativo; la CI es la referencia); QA exploratorio
246/248 (los 2 restantes comprobaban el modo oscuro retirado).

**Decisiones.** Sin modo oscuro (propietario). La cabecera enlaza «Buscar
habitaciones» y «Entrar» (antes solo el logotipo); sigue sin leer la sesión ni
enlazar páginas de cuenta.

**Qué queda.** Commit/PR/merge (autorización), despliegue en Netlify y smoke
7/7 contra staging (propietario), O1 en real (login sin `?code=`), rediseño de
las pantallas interiores, UX-2, «Otros» de barrios, FEAT-1, UX-5 y limpieza
§9.

---

## 2026-12-11 — Sesión 100: lote UX, fase 1 (auditoría + arreglos sin decisión pendiente)

Autorizado por el propietario («haz todos los UX y FEAT… y lo que veas que
necesita detección de errores o incoherencia»; «haz la opción que creas más
conveniente»). Se hizo por fases: **fase 0** (auditoría de solo lectura) y
**fase 1** (arreglos de bajo riesgo y sin decisión de producto pendiente). Las
fases 2–3 (UX-2, «Otros» de UX-4, FEAT-1, UX-5, UX-6) quedan para después,
porque tocan datos/esquema, privacidad o el diseño general. Rama
`claude/ux-fase1`, apilada sobre `5b8c060` (sesiones 98–99). Sin migraciones,
sin tocar Supabase, Netlify ni staging, sin push.

**Hecho (fase 1).**
- **UX-1 — desplegables ilegibles en modo oscuro.** Causa: la página no
  declaraba `color-scheme`, así que la lista del `<select>` y el calendario se
  pintaban con el tema claro del sistema y el texto claro del modo oscuro
  (`app/globals.css`: `color-scheme: light dark` y colores explícitos para
  `select option`). Afectaba a todos los desplegables (onboarding,
  habitaciones, búsqueda, admin).
- **Contraste AA en modo oscuro (hallazgo de la auditoría).** El rojo de los
  errores (`red-600`/`red-700`) daba 3,9:1 sobre el fondo oscuro (4,4:1 sobre
  `--surface` claro) y el texto blanco de los botones principales 2,9:1 sobre
  el verde oscuro. Nuevos tokens `--danger` y `--accent-foreground` (≥ 5,9:1 en
  los dos temas) en los 9 textos de error y los 5 elementos sobre `--accent`
  (botón principal, «Buscar», «Nueva habitación», burbuja propia del chat y
  contador de no leídos). E1 solo pasaba axe en modo claro: nuevo test de axe
  en modo oscuro (`accessibility.spec.ts`), que fue el que detectó lo de los
  botones.
- **UX-3 — fechas de mudanza anteriores a hoy.** Rechazadas en
  `checkRanges` (`lib/validation/housing-preferences.ts`) con mensaje en su
  campo, en el onboarding y en `/preferencias`, comparando con el día en UTC
  como la edad mínima. Solo en la aplicación: un CHECK con `current_date` no es
  inmutable y rompería las filas guardadas. Los inputs llevan `min` (el
  calendario no ofrece días pasados, también sin JavaScript).
- **Fecha de nacimiento (coherencia):** `max` en los dos formularios (onboarding
  y `/perfil`), para que el calendario no ofrezca fechas de menores o futuras;
  la regla sigue siendo del servidor y de `chk_min_age`.
- **UX-4 (parte sin decisión) — buscador de barrios**
  (`components/onboarding/neighborhood-picker.tsx`): filtra sin mayúsculas ni
  tildes y cuenta los elegidos. Mejora progresiva (D7): sin JavaScript se ven
  todas las casillas, como antes; el buscador no tiene `name` (no viaja en el
  formulario estricto) y una casilla oculta y marcada se sigue enviando
  (`hidden`, nunca `disabled`). **«Otros» no se implementa**: choca con el
  catálogo cerrado de 73 barrios (FK, R1, triggers) y necesita decisión.
- **Botón «Continuar con Google» retirado** de `/login`: Google OAuth está
  diferido y el proveedor no está configurado; en staging el botón llevaba a un
  error técnico de Supabase. `docs/ROADMAP.md` lo recoge; se vuelve a añadir al
  activar y verificar el proveedor.
- **Portada sin salida (caso B6 de la sesión 99).** Un perfil completo que
  volvía a entrar iba a la portada pública, que no enlaza la app.
  `resolveDestination` lleva ahora a `SIGNED_IN_HOME_PATH` (`/explorar`, que a
  su vez lleva a `/test` si falta el cuestionario); afecta también a los guards
  que reenviaban a un perfil completo (`/bienvenida/*`, `/cuenta-desactivada`,
  `/admin` sin permiso, `/login` con sesión). `next` sigue igual. La portada
  pierde el texto de relleno «Foundation — Fase 1 en construcción» y enlaza la
  búsqueda pública `/barcelona/habitaciones`.
- **Tests con fechas fijas ya pasadas** (`2026-10-01`…) en fixtures de
  preferencias: ahora relativas a hoy, para que no caduquen.

**Diagnosticado sin cambios de código.**
- **O1 (`?code=` en la URL tras el login, sesión 98).** Solo `login-form` y el
  refresco del chat crean el cliente de navegador, y el proxy no reenvía
  parámetros: un `/bienvenida/perfil?code=…` no lo produce la app, sino Supabase
  redirigiendo a la *Site URL* (entonces mal configurada, I2). Ese `code` nunca
  se canjea. Encaja con que, tras corregir la Site URL, la cuenta B (nueva, sin
  sesión previa) entrase por `/callback`. **Pendiente: una re-comprobación del
  propietario** (un login nuevo debe acabar sin `?code=`). [I] por lectura de
  código; [NV] la configuración real.
- **«Disponible desde» de una habitación en el pasado:** se mantiene. Significa
  «disponible ya»; rechazarlo rompería la edición de anuncios existentes.
- **Páginas legales (privacidad, términos):** no existen ni se enlazan. Ya era
  un pendiente de REVISIÓN LEGAL; no lo resuelve código.
- Enlaces internos: todos apuntan a rutas existentes.

**Verificación (local).** `test` 2088/2088 (89 archivos); `lint`, `typecheck` y
`format:check` limpios; E1 83/83 con el Chromium preinstalado (resultado
orientativo; el de referencia es la CI): la última ejecución completa dio
82/83 y el fallo era el selector de un test nuevo (corregido y repetido:
`accessibility.spec.ts` 7/7). Nuevo `tests/e2e/local/preferences-ux.spec.ts`
(buscador, fechas, esquema de color, re-entrada) y
`tests/unit/neighborhood-picker.test.tsx`. **Sin validar en staging**: el
propietario puede comprobarlo tras desplegar (con autorización aparte).

**Qué queda (fases 2–3, cada una con su decisión).** UX-2 (deep-research de
universidades + migración de datos), «Otros» de UX-4, FEAT-1 (redes sociales,
decisión de privacidad), UX-5 (`/test` más ameno) y UX-6 (rediseño), además de
la re-comprobación de O1 y la limpieza §9.

---

## 2026-12-11 — Sesión 99: Grupo B de §8 (onboarding + cuestionario V2 de A y B) ejecutado en staging por el propietario (PASS)

Ejecución del **Grupo B** del runbook de staging (§8: onboarding + cuestionario
V2 de dos cuentas A y B) contra el runtime desplegado
`https://roomly-staging.netlify.app`. Las pruebas manuales de navegador las
ejecutó el **propietario (P)**; esta sesión (C) **no** ejecutó el flujo (el
sandbox cloud no alcanza el host ni Mailtrap): C guió paso a paso y **registró**
los resultados que comunicó P. Fecha: 2026-12-11 (hora exacta por confirmar).
Prerrequisito confirmado por P: `SUPABASE_SERVICE_ROLE_KEY` presente en Netlify
solo en el servidor (y, en la práctica, el guardado del test en A y B lo
corrobora).

**Evidencias — §8 Grupo B (runbook §10)**

| Paso | Fecha y hora | Quién | Commit | Resultado | Evidencia (sin datos personales) |
| --- | --- | --- | --- | --- | --- |
| §8 Grupo B — flujos de A y B | 2026-12-11 (hora por confirmar) | P (ejecuta en su navegador; C guía/registra) | `2e01477` (comunicado por P; no verificado por C) | A y B completos; aislamiento observacional OK | detalle por subprueba abajo |

**Resultado individual (comunicado por P):**
- **A** — onboarding (perfil + preferencias, Barcelona obligatoria → `/test`): **PASS**.
- **A** — cuestionario V2 **29/29** → `/explorar`: **PASS**.
- **A** — persistencia (`/perfil`, `/preferencias`, `/test` completado): **PASS**.
- **B** — onboarding: **PASS**.
- **B** — cuestionario V2 **29/29**: **PASS**.
- **B** — persistencia: **PASS**.
- **Aislamiento observacional** (A ve solo A; B ve solo B): **PASS**.
  - **Solo observacional:** no se afirma «aislamiento cruzado por RLS probado en
    staging»; esa garantía está respaldada por código y `tests/db/{11,13,14}`
    [V][T], y se prueba a fondo en grupos posteriores.

**Aclaraciones (ninguna es fallo).**
- Al re-entrar como A (perfil ya completo), `/login` redirige a la **home** y
  «se queda ahí»: comportamiento correcto (destino «completo» → home,
  `lib/auth/destination.ts`). Desde ahí se navega a `/perfil`, `/preferencias`,
  `/test`, donde **persisten** los datos de A.
- Fricción puntual del magic link («está mal») = enlace caducado/reusado;
  resuelto pidiendo uno nuevo y pulsándolo directo desde Mailtrap.

**Trazabilidad.**
- Resultados **comunicados por P** (ejecutados en su navegador); C no los ejecutó
  ni los verificó de forma independiente.
- **Commit servido:** `2e01477` comunicado por P (sesión 97); **NO VERIFICADO**
  por C. Sin re-despliegue de código entre §7 y el Grupo B.

**Estado operativo.**
- **Signup: CERRADO** (confirmado por P tras crear B).
- **Cuentas QA A y B:** creadas y pobladas (perfil + preferencias + test v2) →
  **limpieza §9 pendiente**, con autorización aparte.

**Hallazgos de producto registrados durante la ejecución (para trabajo APARTE,
con autorización, rama y tests; no implementados en esta sesión).**
- **UX-1** — contraste bajo en los desplegables del onboarding
  (`components/onboarding/*`).
- **UX-2** — faltan universidades de Barcelona: `supabase/seed.sql` solo siembra
  6 (UB, UAB, UPC, UPF, ESADE, URL); se pide incluir adscritas, privadas y
  concertadas (requiere deep-research + migración de datos; constraint
  universidad↔ciudad en `20260930140000`).
- **UX-3** — las fechas de mudanza **no** validan «anterior a hoy»
  (`lib/validation/housing-preferences.ts` solo valida salida ≥ entrada); se pide
  aviso.
- **UX-4** — barrios: se pide **buscador** + opción **«Otros»**; «Otros» choca
  con el catálogo cerrado de 73 barrios oficiales (FK + atribución R1 +
  integridad) → decisión de diseño.
- **UX-5** — `/test` poco atractivo: hacerlo más ameno/motivador, respetando D7
  (sin JavaScript) y sin tocar ids/escala/pesos de V2.
- **UX-6** — rediseño general moderno/dinámico (target joven), como mejora
  progresiva (D7), accesible y sin alterar lógica (matching determinista, RLS,
  datos).
- **FEAT-1** — redes sociales (Instagram, etc.) para contacto: campo nuevo en
  perfil con **decisión de privacidad** (cuándo se revela; probablemente solo
  tras match, como el chat), validación y moderación; encaje con el alcance MVP.

**Criterio final: GRUPO B = PASS** (ejecución manual de P; A y B completos,
persistencia y aislamiento observacional correctos). Pendientes: limpieza §9
(autorización aparte) y el lote UX-1…UX-6 + FEAT-1 (trabajo propio).

---

## 2026-12-09 — Sesión 98: Grupo A de §8 (magic link, callback y auth) ejecutado en staging por el propietario

Primera ejecución del **Grupo A** del runbook de staging (§8: alta/login por
magic link, callback y autenticación) contra el runtime desplegado
`https://roomly-staging.netlify.app`. Las pruebas manuales de navegador las
ejecutó el **propietario (P)**; esta sesión (C) **no** ejecutó el flujo (el
sandbox cloud no alcanza el host ni Mailtrap): C guió los pasos, **interpretó
las capturas** que pegó P y **diagnosticó con el código**
(`app/(auth)/callback/route.ts`, `lib/auth/{destination,safe-redirect,login-errors}.ts`,
`lib/supabase/client.ts`). Fecha: 2026-12-09 (hora UTC exacta por confirmar).

**Evidencias — §8 Grupo A (runbook §10)**

| Paso | Fecha y hora | Quién | Commit | Resultado | Evidencia (sin email/token/enlace) |
| --- | --- | --- | --- | --- | --- |
| §8 Grupo A — alta y login | 2026-12-09 (hora por confirmar) | P (ejecuta en su navegador; C interpreta/diagnostica) | `2e01477` (comunicado por P; no verificado por C) | 6 PASS · 1 PASS funcional con observación · 1 NOT TESTED | detalle por subprueba abajo |

**Resultado individual (8 subpruebas):**
- **1. Anti-enumeración** (signup cerrado, email sin cuenta): **PASS** — «enlace
  enviado» sin envío real; Mailtrap vacío.
- **2. Alta — envío del magic link**: **PASS** (tras resolver I1).
- **3. Recepción en Mailtrap**: **PASS** — correo con enlace a
  `…/auth/v1/verify…redirect_to=…/callback`.
- **4. Callback y sesión**: **PASS funcional** — sesión iniciada y aterrizaje en
  el onboarding (`/bienvenida/perfil`, «Crea tu perfil»); ver observación **O1**.
- **5. Reutilización del enlace**: **PASS** — aviso genérico «El enlace ha
  caducado o ya se ha usado. Pide uno nuevo.», sin detalles técnicos.
- **6. `next` interno → `/explorar`**: **NOT TESTED (fuera de alcance)** — por
  diseño, una cuenta con onboarding incompleto va siempre al onboarding e ignora
  `next` (`resolveDestination` solo respeta `next` con perfil `complete`,
  `lib/auth/destination.ts`); verlo requeriría completar el perfil (Grupo B). No
  se convierte en PASS pese a existir tests locales (`safe-redirect.test.ts`,
  `auth-destination.test.ts`).
- **7. `next` externo `//evil.com`**: **PASS** — el usuario permaneció en
  `roomly-staging.netlify.app` (aterrizó en el onboarding), nunca en `evil.com`;
  ver **O1**.
- **8. Logout**: **PASS** — «Cerrar sesión» devuelve a `/login` sin sesión.

**Problemas y observaciones.**
- **I1 — SMTP no entregaba:** el envío del magic link fallaba (`send_failed`) y
  Mailtrap quedaba vacío. Causa: **puerto SMTP**. P lo corrigió (cambió de
  puerto) y la recepción quedó validada (subpruebas 2 y 3).
- **I2 — Enlaces hacia `/bienvenida/perfil`:** los magic links no entraban por
  `/callback`. Causa: **Site URL** mal configurada (no era la raíz). P la
  corrigió a `https://roomly-staging.netlify.app`; tras ello el error de un
  enlace caducado pasa a `/login?error=link_expired` (lo genera el servidor
  `/callback`), lo que confirma el routing correcto.
- **O1 — `?code=` en la URL de destino tras el callback:** en los aterrizajes de
  éxito la barra conserva `…/bienvenida/perfil?code=…`. P observó que podría
  tratarse de un **canje de código en el cliente** (el navegador detecta
  `?code=`) en lugar del redirect limpio del servidor `/callback` (que no deja
  `code`). Queda como **observación técnica pendiente de investigar**, **no**
  como vulnerabilidad confirmada ni como fallo funcional demostrado. Impacto
  aparente bajo: la protección de `next` actúa en `/login` (por eso `//evil.com`
  no escapó) y el `code` es de un solo uso. **No se investiga ni se corrige en
  esta tarea.**

**Trazabilidad.**
- **Resultados de las 8 subpruebas:** **comunicados por P** (ejecutados en su
  navegador; C interpretó las capturas). No ejecutados ni verificados de forma
  independiente por C.
- **Comprobado directamente por C (solo lectura del código):** que
  `auth_callback_failed`/`link_expired` solo los genera el servidor `/callback`;
  que `resolveDestination` solo respeta `next` con perfil completo; que
  `getSafeRedirectPath` rechaza `//host`; que el cliente de navegador usa
  `detectSessionInUrl` por defecto (base del diagnóstico de O1).
- **Commit servido:** `2e01477` es el que **P comunicó** para el deploy de
  staging (sesión 97); **C no lo ha verificado** de forma independiente. Entre
  §7 y el Grupo A no hubo re-despliegue de código (I1/I2 fueron cambios de
  configuración en Supabase/Netlify, no del build).

**Estado operativo (no modificado por esta sesión).**
- La **cuenta ficticia de QA** (`qa-grupoa@roomly-staging.test`) **sigue
  creada**.
- La **limpieza §9 está pendiente** y requiere **autorización independiente** (no
  ejecutada).
- El **registro público (signup) sigue abierto** hasta que **P confirme su
  cierre** (la subprueba 1 pide cerrarlo al terminar); esta sesión **no** afirma
  que esté cerrado.
- La **Prueba 6** (`next` interno) **no se ejecutó**: queda fuera del alcance
  ejecutado (requiere perfil completo, Grupo B).

**Qué queda (cada uno con su autorización).** Investigar **O1**; completar el
resto de §8 (onboarding + test, `/explorar`/matches/chat, CRUD y detalle
público, bloqueo/reporte, admin, descargar datos y eliminar cuenta, carga de
4 MiB); **limpieza §9**; cierre del signup; `next` interno (Grupo B). Nada de
esto se ejecuta aquí.

---

## 2026-12-09 — Sesión 97: smoke test §7 del runtime de staging desplegado (6/6)

Primera validación del **runtime desplegado** de staging (runbook §7.2). El
propietario (P) ejecutó el smoke desde su máquina (Windows / Git Bash) y pegó
la salida; esta sesión (C) **no pudo ejecutarlo** (la red del sandbox cloud no
alcanza el host, el *request fixture* de Playwright no pasa por el proxy) y solo
**leyó e interpretó** la salida pegada. Fecha: 2026-12-09 (fecha de la sesión;
la hora UTC exacta no aparece en la salida del smoke, por confirmar).

**Evidencias — §7 (deploy + smoke)**

| Paso | Fecha y hora | Quién | Commit | Resultado | Evidencia (salida resumida, id del deploy) |
| --- | --- | --- | --- | --- | --- |
| §7 deploy | 2026-12-09 (hora por confirmar) | P | `2e01477` | ok | Netlify «Published deploy for roomly-staging — Production: master@2e01477»; id del deploy por anotar (lo tiene P). Tras resolver I1 e I2 |
| §7 smoke | 2026-12-09 (hora por confirmar) | P (ejecutado en su máquina; C leyó/interpretó) | `2e01477` | **6/6** | `npm run test:smoke` contra `https://roomly-staging.netlify.app`, anónimo y de solo lectura: `6 passed` |

**Resultado individual del smoke (6/6, todas `ok`):**
- a) **Cabeceras de seguridad** (home): CSP `frame-ancestors 'none'` + `object-src 'none'`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS, sin `x-powered-by`.
- b) **Páginas públicas** (home, `/login`, `/registro`, búsqueda de Barcelona) → 200.
- c) **Rutas privadas** sin sesión → redirigen a `/login`, sin contenido privado.
- d) **Sin open redirect**: un `next` externo no sale del dominio.
- e) **Anuncio inexistente** → 404.
- f) **La `service_role` no llega al navegador**: ningún script contiene `SUPABASE_SERVICE_ROLE_KEY` ni clave `sb_secret_…`.

**Problemas encontrados (I1 e I2, resueltos por P; el smoke los destapó).**
- **I1 — Visibilidad de Netlify:** la producción estaba privada (401 en todas las
  rutas). Se cambió «Visitor access» a *Customize → «Previews only»*: producción
  pública, previews privados (coherente con la opción A de `netlify.toml`).
- **I2 — Variables de entorno ausentes:** el deploy no tenía
  `NEXT_PUBLIC_SUPABASE_URL` ni `NEXT_PUBLIC_SUPABASE_ANON_KEY`; la app mostró su
  error de validación de entorno (`lib/env.ts`, fallo en voz alta). P las añadió
  en Netlify y re-desplegó con «Clear cache and deploy site» (rebuild necesario:
  las `NEXT_PUBLIC_*` se incrustan en build).

**Trazabilidad.**
- **Comprobado directamente por esta sesión (C):** `origin/master =
  2e014779a5b5b7e355a884e2c2819838ef4d67ed`; PR #59 integrado y CI de `master`
  en verde; smoke confirmado anónimo y de solo lectura por lectura de
  `playwright.smoke.config.ts` y `tests/e2e/smoke/deploy-smoke.spec.ts`.
- **Comunicado por P (no verificado de forma independiente por esta sesión):**
  que el deploy sirve exactamente `2e01477`, la URL de staging, el id del deploy
  y la salida 6/6 (ejecutada por P en su máquina).

**Qué queda (cada uno con su autorización).** El smoke **no** valida: el §8
autenticado (alta/login por magic link, onboarding+test, `/explorar`/matches/
chat, CRUD de habitación y detalle público, bloqueo/reporte, admin, descargar
datos y eliminar cuenta), la carga de **4 MiB** (§8) ni la **limpieza §9**.
Requisito previo del §8: añadir en Supabase Auth el redirect
`https://roomly-staging.netlify.app/callback` y configurar SMTP. La producción
de staging queda **pública** (datos de prueba).

---

## 2026-12-05 — Sesión 96: staging instalado y `tests/db/31` compatible con Supabase real

Ejecución del runbook de staging por el propietario, desde su Windows (Git
Bash, psql 18.6), con la salida pegada en el hilo. Claude no se conectó a
Supabase. Valores, URL y refs omitidos a propósito.

**Evidencias (runbook §10)**

| Paso | Fecha (UTC) | Quién | Commit | Resultado | Evidencia |
| --- | --- | --- | --- | --- | --- |
| bloque 0 | 2026-12-05 | P | `a15124c` | ok | `HEAD` `a15124c…`; psql 18.6; 2 archivos sin seguimiento (`paso6.txt`, `paso7.txt`), ningún cambio del repositorio |
| paso 4 | 2026-12-05 | P | — | omitido | no hay proyecto de producción (lista de proyectos: staging y los cuatro de validación, en pausa); `DEPLOY_FORBIDDEN_SUPABASE_REFS` con 4 refs |
| pasos 6–7 | 2026-12-05 | P | `a15124c` | ok | 27 migraciones y seed, «dry run correcto», exit 0 (único `NOTICE`: `pgcrypto` ya existe); preflight: P0 ok, «hay 0» tablas, exit 1 (esperado) |
| paso 8 | 2026-12-05 00:15 | P | `a15124c` | autorizado | escritura en staging para el paso 9 |
| paso 9 | 2026-12-05 | P | `a15124c` | ok | 27 migraciones y seed, «migraciones y seed aplicados en una sola transacción», exit 0 |
| paso 10 | 2026-12-05 | P | `a15124c` | ok | «P0–P6 superadas en staging» (21 tablas, 43 políticas, 27 triggers, 51 funciones), «no queda ningún dato de demostración», exit 0. Servidor PostgreSQL 17.12 |
| paso 11 (1.º) | 2026-12-05 | P | `a15124c` | **falló** | `01`–`30` ok; `31_account_deletion.sql` falló tras AD4 con «Direct deletion from storage tables is not allowed» y se revirtió; `32`–`34` no se ejecutaron; exit 1 |
| PR #57 | 2026-12-05 | C | `5f7582c` | integrado | corrección de `tests/db/31` (abajo), CI en verde |
| paso 11 (2.º) | 2026-12-05 | P | `5f7582c` | ok | `HEAD` `5f7582c…`, 0 cambios; `01`–`34` en verde (1288 líneas `ok`, sin `FALLÓ`, `WARNING` ni `ERROR`), con `AD5-prep` y RTP1–RTP5; «suite SQL completa en staging (cada archivo revertido con ROLLBACK)», exit 0. Primera vez que `24`–`34` pasan en un Supabase real |
| paso 12 | 2026-12-05 | P | `5f7582c` | ok | conciliación de `room-images`: 0 en las cinco categorías; «sin inconsistencias confirmadas (0 reciente(s) y 0 sin fecha sin concluir). No se ha cambiado nada.», exit 0 |
| paso 13 | 2026-12-05 | P | `5f7582c` | ok | autorizado por el propietario; `HEAD` `5f7582c…`, «hecho: seed-demo.sql», exit 0 |
| paso 14 | 2026-12-05 | P | `5f7582c` | ok (esperado) | «P0–P6 superadas en staging»; `--verify` falla a propósito: «quedan datos de demostración: housing_preferences.profile_id=4 profiles.id=4 rooms.id=3 rooms.owner_id=3 auth.users=4», exit 3 |

**Causa del fallo del paso 11:** el propio test, no la aplicación. Para
simular que el servidor ya vació Storage, `tests/db/31` hacía `delete from
storage.objects` como `postgres`, y en Supabase el trigger de plataforma lo
prohíbe (lo mismo que `tests/db/19` en el run 27). `delete_account_data`
solo **cuenta** los objetos de Storage; la app los borra con la API
(`removeAccountRoomObjects`). El flujo real de eliminación no queda probado
por esto en real, pero tampoco roto.

**Qué se hizo**
- `tests/db/31`: intenta el DELETE y, solo ante ese error de Supabase, saca el
  objeto de la carpeta de la habitación con un UPDATE (para
  `delete_account_data` equivale a borrarlo); cualquier otro error falla. Nueva
  aserción `AD5-prep`. Probado en local con un trigger que imita el de
  Supabase: AD4–AD5 en verde.
- `tests/unit/db-tests-storage-delete-static.test.ts`: falla si un archivo de
  `tests/db` hace un DELETE o TRUNCATE directo en `storage.*` fuera de `$$…$$`
  (comprobado que detecta la versión anterior de `31`).

**Qué queda**
- §7 (despliegue y smoke tests), §8 (pruebas en el navegador) y §9
  (limpieza de los datos de demostración), cada uno con su autorización.
  Staging tiene ahora 4 cuentas, 4 perfiles y 3 habitaciones ficticios
  (`de0000de-…`).
- Staging verificado en base de datos no es staging validado: faltan el
  runtime de Next.js con la clave real, el despliegue y el límite de 4 MiB.

---

## 2026-12-04 — Sesión 95: `messages` fuera de la publicación de Realtime

Decisión del propietario (2026-12-04, opción A): migración correctiva nueva,
sin editar la histórica. Sin conectar con Supabase ni con otros servicios,
sin `install --apply` ni `STAGING_WRITE_CONFIRM`.

**Contexto (primera conexión de staging, pasos 6 y 7 sobre `36c4fd7`)**
- Según la salida que el propietario pegó desde su Windows (Git Bash, psql
  18): paso 6, las 26 migraciones y el seed, «dry run correcto», exit 0, con
  un único `NOTICE` inocuo (`pgcrypto` ya existía); paso 7, `ok - P0` con la
  marca exacta y `FALLO P1: … hay 0` tablas (lo esperado antes de instalar).
  Servidor: PostgreSQL 17.12. No se pegó la salida del bloque 0 (`HEAD` y
  `psql --version`), así que el SHA de su copia consta solo de palabra.
- El paso 4 (staging ≠ producción) no tiene evidencia: ni ejecutado ni
  anotado como omitido.
- Ese dry run es de 26 migraciones: no vale para escribir con este cambio.

**Qué se hizo**
- Hallazgo: `20261127120000` (bloque 8) añade `public.messages` a
  `supabase_realtime` si la publicación existe, es decir, en todo proyecto de
  Supabase. Contradecía el runbook (§1.4) y el checklist del propietario, y
  `NEXT_PUBLIC_CHAT_REALTIME=false` no lo evitaba (solo decide si la página
  se suscribe). Ninguna otra migración toca publicaciones.
- `20261203120000_messages_realtime_off.sql`: retira `messages` si está; no
  hace nada si no está o si no existe la publicación; se detiene si es FOR
  ALL TABLES. No toca otras tablas, la RLS, los GRANT, funciones ni
  triggers: los recuentos del preflight no cambian.
- Tests: `tests/db/34_realtime_publication.sql`,
  `tests/db/realtime_publication.sh` y la publicación vacía en el shim
  (`docs/TESTING.md`, sesión 95).
- Documentación: runbook (§1.4, 27 migraciones en los pasos 6 y 9, nota de
  repetir los pasos 6 y 7), checklist del propietario, `docs/SECURITY.md`
  (Fase 6, Realtime), `docs/ENVIRONMENT.md`, `docs/STAGING.md` y el
  comentario de `lib/env.ts`.

**Qué queda**
- Revisión y merge del PR (autorización del propietario).
- Repetir los pasos 6 y 7 sobre el SHA nuevo (27 migraciones), con la salida
  del bloque 0, y resolver el paso 4.
- La autorización de escritura (§5b), con el ref y el SHA nuevo.

---

## 2026-12-03 — Sesión 94: rutas de Windows en los scripts de staging

A petición del propietario, tras la primera conexión de staging (runbook §5,
pasos 2–7, solo lectura). Sin conectar con Supabase ni con otros servicios.

**Qué se hizo**
- Problema: el paso 6 (`run.sh install`, dry run) falló en Windows con Git
  Bash y `psql.exe` (PostgreSQL 18) con «No such file or directory» en
  `20260925120000_initial_schema.sql`. `apply-migrations.sh` escribía
  `\ir $ROOT/supabase/migrations/…`, y `$ROOT` salía de `pwd`, que en Git
  Bash es `/c/Users/…`; `psql.exe` no abre esas rutas. Con `begin;` y
  `ON_ERROR_STOP`, no se aplicó nada (el paso 7 dio 0 tablas). La guarda, el
  preflight, la suite SQL y la conciliación no se ven afectados: pasan el SQL
  con `-c` o por la entrada estándar.
- Revisión de todos los usos de `\i`, `\ir` y rutas pasadas a `psql` en
  `scripts/staging/` y en lo que reutiliza de `tests/supabase/`
  (`sql-suite-lib.sh`, `preflight.sql`, `room-images-reconcile.sh`): solo
  `apply-migrations.sh` (`\ir` absoluto, el fallo real) y `seed-demo.sh`
  (`-f` con ruta absoluta, que hoy funciona solo porque Git Bash convierte
  los argumentos; fallaría con `MSYS_NO_PATHCONV=1`).
- Arreglo, sin cambiar el comportamiento en Linux:
  - `apply-migrations.sh`: `\i supabase/migrations/<archivo>` relativo a la
    raíz, con `psql` ejecutado desde la raíz y el script por la entrada
    estándar. Mismas líneas `migración: …`, misma transacción única.
  - `seed-demo.sh`: `-f - <archivo` (lo abre bash) en la carga, `--cleanup`
    y `--verify`. Sigue con `--single-transaction`.
- `staging-selftest.sh`: un `psql` de imitación que delega en el real pero
  rechaza rutas absolutas en `-f`/`--file` y en `\i`/`\ir`, como
  `psql.exe`, con cuatro controles. Con él, y desde otro directorio de
  trabajo: dry run, `seed-demo` y `--verify`. Con los scripts anteriores,
  esos tres casos fallan (comprobado en local).
- En local: `staging-selftest` en verde y `npm run test:infra` completo en
  verde (PostgreSQL 16). No se ha probado en Windows real: lo comprueba la
  repetición del paso 6.
- `tests/supabase/apply-migrations.sh` (workflow de validación, Linux) no se
  toca: no forma parte de staging.

**Qué queda**
- Revisión y merge del PR (autorización del propietario).
- Repetir el paso 6 (y el 7) desde Git Bash con la autorización de conexión
  vigente. La escritura (sección 6) sigue necesitando su propia autorización.

---

## 2026-11-29 — Sesión 93 (cierre): merge del PR #52 y preparación técnica congelada

Con la autorización del propietario (merge del PR #52 y cierre de la
preparación técnica; sin operaciones externas).

**Qué se hizo**
- PR #52 integrado con un merge normal (`8d846dc`), con la CI obligatoria en
  verde (lint, typecheck, tests y build; E1; `db-security`).
- En local, sobre `master`: `test:infra` en verde (576 líneas `ok`, con
  `staging-selftest` 75/75) y `test:db` en verde («todos los tests de
  seguridad pasan»). `test` 2038/2038 sobre el mismo árbol.
- Runbook, solo documentación: cada paso de la sección 6 tiene comando,
  si escribe, resultado esperado y criterio de parada, igual que la sección 5
  (que gana la columna «Parar si»). Sección 5b nueva: la autorización de
  conexión y la de escritura como dos decisiones separadas, con lo que
  permite y lo que no cada una. Tabla de evidencias con los pasos 1–14.
- Checklist del propietario: estado real (ninguna casilla marcada, ningún
  proyecto de staging, panel de Netlify sin cambiar).
- **La preparación técnica queda congelada.** No se añaden más cambios a
  las herramientas de staging hasta la primera conexión autorizada.

**Qué queda**
- El propietario completa el checklist y autoriza la conexión (runbook §5b).
- B1, C-8, el panel de Netlify y las decisiones legales.

---

## 2026-11-29 — Sesión 93 (continuación): merge del PR #51 y procedimiento del primer staging

Con la autorización del propietario (merge del PR #51, validación final de
las guardas y procedimiento paso a paso; sin conectar ningún proyecto, sin
`install --apply`, migraciones, seed, cleanup ni despliegues remotos, sin B1
ni C-8).

**Qué se hizo**
- PR #51 integrado con un merge normal (`d2976bd`), tras comprobar la CI
  obligatoria en verde y el diff (solo las guardas y su documentación).
- Validación de las guardas contra la lista del propietario. Dos huecos
  corregidos:
  - **ref desconocido:** los pasos de solo lectura (`verify`, `rls`,
    `reconcile`, el dry run) aceptaban cualquier ref con la marca, sin
    `DEPLOY_STAGING_SUPABASE_REF`. Ahora la guarda lo exige en toda conexión
    y rechaza un ref no declarado o vacío;
  - **solo lectura real:** el preflight y `--verify` solo leían por
    contenido. Ahora abren la sesión con `default_transaction_read_only=on`,
    como la conciliación.
  - El mensaje del ref de producción dice ahora «validación, histórico o
    producción».
- `staging-selftest.sh` 75/75 (antes 70); `staging-write-confirm-static`
  5/5. Ensayo local de los pasos 1–7 contra un proyecto simulado, con las
  salidas reales copiadas al runbook.
- `docs/STAGING_RUNBOOK.md` §5 nuevo: primera conexión paso a paso
  (configuración, ref, marca, staging ≠ producción, preflight, dry run,
  inspección y petición de autorización), con el comando y el resultado
  esperado de cada paso. Las secciones siguientes se renumeran (6–10).
  `docs/STAGING_OWNER_CHECKLIST.md`: la autorización en dos tiempos
  (conexión y escritura).

**Qué queda**
- El PR de esta continuación, sin merge hasta que se autorice.
- El checklist del propietario y la autorización de la conexión.

---

## 2026-11-29 — Sesión 93: merge del PR #50 y preparación final de staging

Con la autorización del propietario del 2026-11-29 (merge del PR #50 y
preparación final de staging; sin crear proyectos, sin `install --apply`,
sin migraciones ni seed remotos, sin desplegar y sin tocar Auth ni Storage).

**Qué se hizo**
- PR #50 integrado con un merge normal (`55bce8f`), tras revisar el diff
  (15 archivos, sin secretos) y la CI obligatoria en verde. CI de `master`
  tras el merge: run 129, en verde. Los checks de Netlify del PR fallan a
  propósito (opción A): el panel sigue construyendo previews.
- Revisión de las guardas de `install --apply`, seed y cleanup:
  - **defecto corregido:** el ref de staging declarado
    (`DEPLOY_STAGING_SUPABASE_REF`) era opcional. Sin él, nada ataba el
    proyecto donde escriben las herramientas al que usa la app desplegada
    (`check:deploy-config` solo los compara si está declarado). Ahora lo
    exigen `roomly_staging_require_write_confirm` (en los propios scripts
    que escriben) y `run.sh` en los pasos que escriben y en `check-config`.
    Los pasos de solo lectura (`verify`, `rls`, `reconcile`, `--verify`) no
    lo necesitan;
  - `staging-selftest.sh`: 70 casos (antes 61), con `--apply`, `seed-demo` y
    `--cleanup` directos sin el ref, `run.sh seed` sin el ref y
    `check-config` sin el ref (comprueba el mensaje), y que sin el ref no se
    escribe nada;
  - `staging-write-confirm-static.test.ts`: un caso nuevo.
- Búsqueda de secretos: archivos versionados, todo el historial de Git
  (líneas añadidas) y artefactos de la CI (solo el informe de E1 al fallar,
  con el mock). Sin JWT, claves `sb_secret_`/`sk_live_`, tokens de GitHub ni
  cadenas de conexión con contraseña. `.env.example` sin valores.
- `docs/STAGING_OWNER_CHECKLIST.md`: el checklist corto del propietario
  (Netlify, proyecto en la UE, verificar el ref, la marca, Auth y redirects,
  variables por nombre y revisiones de seguridad previas a la primera
  instalación). Enlazado desde el runbook.

**Qué queda**
- Todo lo del checklist del propietario; ninguna casilla está marcada.
- La primera instalación y el despliegue, con su autorización.
- B1, C-8 y las decisiones legales, sin cambios y bloqueados.

**Problemas encontrados**
- Ninguno nuevo fuera del defecto de arriba.

**Próximos pasos**
1. Revisar y, si se autoriza, integrar el PR de esta sesión.
2. El propietario completa `docs/STAGING_OWNER_CHECKLIST.md` y autoriza los
   pasos del runbook §5.

---

## 2026-11-29 — Sesión 92: merge del PR #49 y preparación del primer staging

Con la autorización del propietario del 2026-11-29 (merge del PR #49, cierre
técnico y preparación de staging; sin crear proyectos, sin migraciones
remotas, sin deploy y sin merges posteriores sin autorización).

**Qué se hizo**
- **PR #49 fusionado** (merge normal `80a6af1`), después de revisar su diff
  (22 archivos, sin secretos ni cambios inesperados) con la CI en verde en
  `cf8fb9d`. CI de `master` después del merge: run 127, en verde. No quedan
  PR abiertos ni cambios locales. Los checks rojos de Netlify del PR son la
  opción A (`docs/NETLIFY_PREVIEWS.md` §3, estado de la sesión 92): el panel
  sigue construyendo previews.
- **Revisión de `scripts/staging/run.sh`: la segunda confirmación era
  decorativa.** `STAGING_WRITE_CONFIRM` solo la comprobaba `run.sh`. Si se
  llamaba directamente a `apply-migrations.sh --apply` o a `seed-demo.sh`,
  bastaba `STAGING_CONFIRM`. Ahora la exigen esos scripts
  (`roomly_staging_require_write_confirm` en `guard.sh`), y lo prueban el
  selftest y `tests/unit/staging-write-confirm-static.test.ts`.
- **Guarda:** rechaza también `DEPLOY_PRODUCTION_SUPABASE_REF`. Si
  `DEPLOY_STAGING_SUPABASE_REF` está declarado, solo acepta ese ref.
- **Nuevos pasos:**
  - `run.sh rls` (`scripts/staging/sql-suite.sh`): la suite de `tests/db` con
    el runner de la validación, cada archivo en una transacción revertida,
    con la marca `roomly-staging` comprobada en cada sesión y una
    comprobación final de que no queda nada;
  - `run.sh reconcile` (`scripts/staging/reconcile.sh`): la conciliación de
    fotos, de solo lectura.
  - Los dos están probados en local en `staging-selftest.sh`.
- **`docs/STAGING_RUNBOOK.md`:** la secuencia exacta del primer staging
  (requisitos, proyecto, Auth y redirects, variables por nombre, qué
  garantizan las guardas, base de datos, despliegue y smoke, pruebas
  manuales de alta, flujos, fotos y 4 MiB, limpieza, rollback y la tabla de
  evidencias).
- **`docs/LAUNCH_CHECKLIST.md`:** estado real de la beta (qué está validado
  solo en local y qué no) y las decisiones legales, separando las que
  bloquean la beta.

**Resultados en local:** `staging-selftest.sh` en verde, con la suite SQL
completa contra la base simulada de staging; `test` y lint, typecheck y
`format:check` en verde (cifras en `docs/TESTING.md`). No hay cambios de la
app: E1 sin ejecutar en local (lo ejecuta la CI). Nada contra Supabase real,
Netlify ni ningún despliegue.

**Qué queda:** lo del propietario en `docs/STAGING_RUNBOOK.md` §0–3 y §6; el
panel de Netlify; B1, C-8 y las decisiones legales.

---

## 2026-11-29 — Sesión 91: staging reproducible y preparación de la beta cerrada (en local)

Encargo del propietario del 2026-11-29 («Fase final»), con sus restricciones:
sin proyectos nuevos, sin migraciones remotas, sin B1 ni C-8, sin `uwxb…` ni
`roomly-validation-2`, sin deploy, sin datos reales y sin merges sin
autorización.

**Qué se hizo**
- **Fallos locales de E1 `upload-size`: carrera del test y defecto real.**
  Evidencia: la CI pasaba 75/75 a la primera; en local, el spec completo
  fallaba y aislado pasaba. Con un registro de hidratación se vio que
  `submitWithoutClientCheck` enviaba el formulario antes de que React lo
  hidratara: el navegador hacía un POST HTML (sin `Next-Action`) y la página
  quedaba en blanco con «Internal Server Error». Es decir:
  - la carrera era del test (ahora espera a la hidratación);
  - lo que dejaba ver era un **defecto real**: sin JavaScript, una foto de más
    de 5 MB (límite de `bodySizeLimit`) daba ese 500 en blanco. Corregido en
    `proxy.ts` con `lib/uploads/oversized-upload.ts`: un POST sin
    `Next-Action` a `/habitaciones/<uuid>/fotos` con `Content-Length` mayor que
    5 MiB recibe un 303 a la misma página con `?error=foto-demasiado-grande`,
    que muestra «no puede superar los 4 MB». Ni lee el cuerpo ni consulta la
    sesión: la página aplica sus guards. Pruebas:
    `tests/unit/oversized-upload.test.ts`, `auth-proxy.test.ts` y un E1 nuevo
    sin JavaScript.
- **Móvil: desbordamiento con textos sin espacios (defecto real).** Un
  enlace pegado en la descripción, las normas, la bio o un título de 90
  caracteres desbordaba la página: 580 px de scroll horizontal en la ficha
  pública a 375 px, y 77 px en `/reportar/habitacion/<id>` en escritorio.
  Corregido con `overflow-wrap: anywhere` en `body`. El E1 de accesibilidad
  audita ahora también las páginas de detalle (chat, «Ver perfil», fotos,
  edición y borrado de una habitación, reportes, detalle del admin, registro,
  cuenta eliminada, búsqueda y ficha pública), con axe y sin scroll
  horizontal, en escritorio y en móvil.
- **Staging** (solo en local, `staging-selftest.sh`):
  - `scripts/staging/verify-demo-clean.sql` y `seed-demo.sh --verify`
    (`--cleanup` también verifica): cualquier columna uuid de `public`,
    `auth.users` y `storage.objects`. `reports` y `admin_action_logs` solo dan
    un aviso: conservan el UUID por diseño;
  - `scripts/staging/run.sh`, con los pasos `plan`, `check-config`, `verify`,
    `install [--apply]`, `seed` y `cleanup`. Lo que escribe exige
    `STAGING_WRITE_CONFIRM=escribir-en-roomly-staging`, además de la guarda;
  - `check:deploy-config`: con `DEPLOY_STAGING_SUPABASE_REF` y
    `DEPLOY_PRODUCTION_SUPABASE_REF`, staging y producción no comparten
    proyecto. Además, las variables de las herramientas (`STAGING_DB_URL`,
    `E2E_MAILBOX_CONFIG` y `SUPABASE_VALIDATION_*`) son un error en el entorno
    de la app;
  - `docs/STAGING.md`: §3.2 (runbook) y §9 (matriz local/staging por flujo).
- **Netlify:** `scripts/netlify-config-check.mjs`
  (`npm run check:netlify-config`, tests en `netlify-config-check.test.ts`).
  Falla si la opción A deja de estar activa o si hay otro `netlify.toml`.
  `docs/NETLIFY_PREVIEWS.md` §5. El panel sigue sin confirmar.
- **Revisión de flujos:** en los registros del servidor solo hay tres
  `console.warn`, con UUID o rutas de Storage: ningún email, token ni
  mensaje. Los Server Actions validan en los servicios (esquemas estrictos).
  El chat pagina con cursor y limita a 30 mensajes por minuto. No se tocó el
  cuestionario v1 ni el v2.

**Resultados en local** (Chromium preinstalado para E1, orientativo):
lint, typecheck y `format:check` en verde; `test` 2033/2033; `test:db` en
verde (1272 líneas `ok`); `test:infra` en verde (547); E1 78/78 con el build de
producción, `upload-size` incluido en el spec completo; `npm audit` sin
vulnerabilidades. Smoke: sin URL de despliegue, no se ejecutó.

**Qué queda** (necesita al propietario): crear y marcar el proyecto de
staging y configurar su Auth; desplegar; las pruebas de `docs/STAGING.md`
§6, incluido el límite real de 4 MiB; confirmar Deploy Previews en «None»;
B1, C-8 y las decisiones legales (`docs/PRIVACY_RETENTION.md`).

**Decisiones técnicas**
- El 303 solo en el envío sin JavaScript. Con JavaScript, el formulario ya
  avisa antes de enviar, y un 303 a un fetch de React rompería el cliente.
- Un `reset` del esquema de staging no se implementa a propósito: empezar de
  cero es crear un proyecto nuevo.

---

## 2026-11-29 — Sesión 90: merge del PR #47 y opción A de Netlify

Con la autorización del propietario del 2026-11-29 (merge del PR #47 con la
CI en verde; opción A: desactivar los Deploy Previews; sin merges de PR
posteriores).

**Qué se hizo**
- PR #47: merge normal `e8d3950` con la CI del head `093fa97` en verde.
- Opción A: `netlify.toml` en la raíz. Los contextos `deploy-preview` y
  `branch-deploy` fallan a propósito; sin `[build]` ni producción. Tests en
  `tests/unit/netlify-previews-proposal.test.ts`.
- `docs/NETLIFY_PREVIEWS.md` §3: la decisión, el efecto esperado y los pasos
  del panel para el propietario. Claude no tiene acceso al panel: **no se
  puede afirmar que los previews estén desactivados allí**. En el PR #48 los
  checks de Netlify fallan, como se esperaba (el log no se ha podido leer).
- CI: `ci.yml` con `permissions: contents: read`, `concurrency` que solo
  cancela en PR y el build sin los secrets `NEXT_PUBLIC_SUPABASE_*` (no los
  necesitaba). `tests/unit/ci-workflow-hardening.test.ts` lo fija.
- CI de `master` tras el merge del #47 en verde (run 122, `46279639084`).
- E1 en local: 73/75; fallan los dos casos de `upload-size.spec.ts` que
  dependen del entorno (el de 5 MB muestra el «Internal Server Error» del
  servidor en vez de la página de error). En la CI pasan; resultado
  orientativo.

**Qué queda (propietario)**
- Fusionar el PR de esta sesión y aplicar el ajuste del panel (Deploy
  Previews «None»), y confirmarlo.

---

## 2026-11-29 — Sesión 89: merge del PR #46, Deploy Previews de Netlify y minimización tras eliminar la cuenta

Con la autorización del propietario del 2026-11-29 (merge del PR #46 si la CI
seguía en verde y el diff no traía cambios inesperados; después, trabajo
autónomo sin servicios externos, sin migraciones remotas, sin desplegar y sin
merges de PR nuevos).

**Qué se hizo**
- PR #46: diff revisado (30 archivos, coincide con la descripción, sin
  secretos) y CI del head `abb222c` en verde; merge normal `365fd3b`. CI de
  `master` después del merge en verde (run 120, `46278241358`: los tres
  jobs).
- Deploy Previews de Netlify, solo lectura: el repositorio no configura
  Netlify; el preview del PR #46 y el dominio del sitio redirigen a «Team
  protection» (no son públicos). El backend y las variables de los previews
  **no se han podido comprobar** (necesita el panel; Claude no inicia sesión
  ni lee secretos). Aislamiento no demostrado: `docs/NETLIFY_PREVIEWS.md`.
- Solución preparada, sin activar: `docs/netlify/netlify.toml.proposed`
  (opción A: los previews fallan a propósito; opción B: guarda antes del
  build) y `--target=preview`/`--target=auto` en
  `scripts/deploy-config-check.mjs` (sin service_role ni secretos de
  validación; Supabase solo con `PREVIEW_ALLOWED_SUPABASE_REFS`).
- Privacidad: `tests/db/33_deletion_minimization.sql` (DM1–DM3: tras
  eliminar una cuenta suspendida no queda su email, nombre ni bio en ninguna
  columna de `public`; `account_deletion_requests` solo guarda id y fechas;
  sin lista negra, la misma dirección se vuelve a registrar sin heredar la
  suspensión). `docs/PRIVACY_RETENTION.md` 3.1: requisitos técnicos y
  decisiones legales por separado, con lo conservado columna a columna.
- Tests: `tests/unit/deploy-preview-check.test.ts` y
  `tests/unit/netlify-previews-proposal.test.ts`.

**Resultados en local:** ver `docs/TESTING.md`, sesión 89.

**Qué queda (propietario)**
- Revisar en el panel de Netlify las variables de los previews y del equipo
  (solo nombres y contextos) y elegir la opción A o B.
- Legal: si el texto libre de reportes y auditoría se recorta al eliminar la
  cuenta (opción preparada, sin implementar).

**Problemas encontrados**
- El proxy de este entorno no deja llegar a `*.netlify.app`; la comprobación
  se hizo con el navegador del propietario, sin sesión de Netlify.

---

## 2026-11-28 — Sesión 88: merge del PR #45, eliminación de cuentas suspendidas, enumeración en el login y herramientas de staging

Con la autorización del propietario del 2026-11-28 (merge del PR #45 si sus
checks estaban en verde; seguir con la preparación de la beta sin servicios
externos, sin migraciones remotas, sin desplegar y sin merges de PR nuevos).

**Qué se hizo**
- PR #45: merge `e8b1090` con la CI en verde; CI de `master` después del
  merge en verde (run 117).
- Migración `20261202120000_suspended_account_deletion.sql` (en local, sin
  aplicar en ningún Supabase real): `admin_get_user` devuelve
  `deletion_requested_at` y `admin_reactivate_user` se niega con una
  eliminación pendiente. Panel: «Eliminación pendiente» en lugar de
  reactivar. Preflight sin cambios (solo reemplaza funciones).
- `docs/PRIVACY_RETENTION.md`: la limitación de las cuentas suspendidas se
  sustituye por el diseño actual (la suspensión no impide eliminar; qué se
  conserva, REQUIERE REVISIÓN LEGAL, sin plazos).
- Login: con el registro cerrado, un email sin cuenta recibe la misma
  respuesta que uno registrado (`isSignupClosedError`).
- `scripts/staging/`: `guard.sh`, `apply-migrations.sh` (dry run por
  defecto), `preflight.sh`, `seed-demo.sh`, `seed-demo.sql` y
  `cleanup-demo.sql`, con `staging-selftest.sh` en `test:infra`. P0 del
  preflight acepta `roomly-staging` solo si se pide expresamente.
- Accesibilidad: `tests/e2e/local/accessibility.spec.ts` con
  `@axe-core/playwright` 4.14.0 (WCAG 2.1 A y AA y sin scroll horizontal en
  22 páginas, a 1280 y 375 px). Pasó sin cambios en la interfaz; la revisión
  manual sigue pendiente.
- CI: `staging-selftest.sh` en el job `db-security`.
- Documentación: `docs/STAGING.md` (sección 3.1, 26 migraciones),
  `docs/SECURITY.md`, `docs/TESTING.md`, `docs/LAUNCH_CHECKLIST.md` y
  `CLAUDE.md`.

**Resultados** (detalle en `docs/TESTING.md`): `test` 1957/1957, `test:db`
1262 ok, `test:infra` 529 ok, smoke 6/6, E1 74/75 en local (el fallo es de
`upload-size.spec.ts` y depende del entorno; en la CI del PR #46 pasó), lint,
typecheck, format, build y `npm audit` en verde.

**Qué queda**
- Revisión legal: si un reporte abierto debe retrasar la eliminación y si se
  guarda algo para impedir el re-registro (hoy no se guarda nada).
- Ejecutar las herramientas de staging contra un proyecto real, con
  autorización.

**Problemas encontrados**
- El slug de Gràcia es `la-vila-de-gracia`; el seed de demostración usaba
  otro.
- En E1, `getByRole("alert")` también encuentra el anunciador de rutas de
  Next.js: la comprobación se limita a `main`.

---

## 2026-11-28 — Sesión 87: merge del PR #44, eliminación de cuenta, exportación con chats cerrados y preparación de staging

Con la autorización del propietario del 2026-11-28 (merge del PR #44 si sus
checks estaban en verde; seguir con la eliminación de cuentas con criterios
provisionales, la exportación y la preparación de staging sin servicios
reales; sin migraciones remotas ni merges de PR nuevos).

**Qué se hizo**
- PR #44: merge `59e6054` con la CI en verde; CI de `master` después del
  merge en verde (run 115).
- Migración `20261201120000_account_deletion.sql` (en local, sin aplicar en
  ningún Supabase real):
  - `account_deletion_requests` (RLS con política de denegación, sin
    privilegios de clientes) y `request_account_deletion`,
    `delete_account_data` y `complete_account_deletion` (SECURITY DEFINER,
    EXECUTE solo de service_role, idempotentes; Storage antes que las filas);
  - `reports` sin FK de persona ni habitación: los reportes se conservan con
    el UUID como seudónimo. `trg_reports_integrity` (ahora SECURITY DEFINER)
    sigue exigiendo que el destino exista al reportar, y `delete_own_room`
    sigue rechazando borrar una habitación reportada;
  - `export_own_messages()` para la exportación (solo los mensajes propios,
    también de chats cerrados, con un número de conversación).
- App: `/ajustes/eliminar-cuenta` (sin JavaScript, «ELIMINAR» y casilla,
  validados en el servidor), `/cuenta-eliminada`, enlaces desde `/ajustes` y
  `/cuenta-desactivada`. `lib/services/account-deletion.ts` (sexto servicio
  con service_role, solo las tres rpc y `auth.admin.deleteUser`) y
  `removeAccountRoomObjects` en `room-images.ts`.
- «Descargar mis datos», versión 2 del formato: mensajes de chats cerrados y
  notas de limitaciones en el JSON; sigue sin service_role.
- Staging, sin tocar servicios: `docs/STAGING.md` (aislamiento, variables,
  checklist de despliegue, pruebas manuales de Auth, redirects, RLS, Storage
  y 4 MiB, rollback, comprobación de seguridad),
  `npm run check:deploy-config` (`scripts/deploy-config-check.mjs`),
  `npm run test:smoke` (`playwright.smoke.config.ts`, solo lecturas anónimas)
  y `scripts/make-upload-fixtures.mjs`.
- Documentación: `docs/PRIVACY_RETENTION.md` (sección 3 reescrita, puntos
  legales), `docs/SECURITY.md`, `docs/TESTING.md`, `docs/LAUNCH_CHECKLIST.md`
  y `CLAUDE.md`.

**Resultados** (detalle en `docs/TESTING.md`): `test` 1949/1949, `test:db`
1249 ok, `test:infra` 500 ok, E1 68/69 (el fallo es el `upload-size`
inestable conocido), smoke 6/6 en local, lint, typecheck, format y build en
verde.

**Qué queda**
- Revisión legal de lo que se conserva al eliminar una cuenta y de sus plazos
  (`docs/PRIVACY_RETENTION.md`, secciones 5 y 6).
- Aplicar `20261201120000` (y las de las Fases 5–7) en staging, con
  autorización; validar allí el runtime completo y la subida de 4 MiB.

**Problemas encontrados**
- Sin las FK, el trigger de reportes no podía comprobar el destino con la RLS
  de quien reporta: se hizo SECURITY DEFINER.
- Una tabla con RLS y sin políticas la rechaza P5 del preflight: se añadió
  una política de denegación explícita (43 políticas).
- En un archivo `"use server"` solo se pueden exportar funciones async (el
  build falló con una constante exportada).

**Decisiones técnicas**
- La eliminación es inmediata y reintentable, no programada: si un paso
  falla, la cuenta queda desactivada y la solicitud pendiente.
- Los mensajes que otras personas escribieron a la cuenta eliminada se
  quedan en el chat cerrado (son también suyos); los propios se borran.

---

## 2026-11-27 — Sesión 86: descargar mis datos (RGPD)

Con la autorización del propietario para seguir hacia la beta (prioridad:
privacidad y ciclo de vida de los datos). En la rama
`claude/project-thread-5tguj4`, encima del PR #44. Sin migraciones y sin
tocar Supabase real.

- `GET /ajustes/mis-datos` (Route Handler) y `lib/services/data-export.ts`:
  JSON adjunto (`roomly-mis-datos-AAAA-MM-DD.json`, `no-store`, `nosniff`)
  con el cliente del usuario, columnas explícitas y una consulta por tabla en
  paralelo (más una de fotos si tiene habitaciones). Sin sesión, al login;
  sin perfil, al onboarding; con la cuenta desactivada, también descarga.
- Minimización: sin ids ni datos de terceros, sin notas de moderación, sin
  mensajes de chats cerrados y sin `room_addresses` (la regla R2 de
  `tests/unit/rooms-crud-static.test.ts` sigue igual: la app no la nombra).
  Detalle: `docs/PRIVACY_RETENTION.md`, punto 2.
- Enlace «Descargar mis datos» en `/ajustes` («Privacidad y seguridad»),
  como `<a download>` (no `<Link>`: no se precarga).
- Mock de E1: `count=exact` con `Content-Range` y HEAD en `interests`.
- Pruebas en local: `lint`, `typecheck`, `format:check`, `test` 1891/1891
  (7 nuevos en `tests/unit/services-data-export.test.ts`), `build` y E1 64/66
  con `data-export.spec.ts` en verde; los 2 fallos son
  `upload-size.spec.ts`, intermitentes en local y anteriores a esta sesión.
  `test:db` y `test:infra` no cambian (sin SQL).
- Pendiente de decisión: si la descarga incluye los mensajes propios de chats
  cerrados (REQUIERE REVISIÓN LEGAL).
- Configuración: `next.config.ts` añade cabeceras de seguridad a todas las
  rutas (CSP sin scripts: `frame-ancestors`, `base-uri`, `form-action` y
  `object-src`; `X-Frame-Options`, `nosniff`, `Referrer-Policy`,
  `Permissions-Policy`, HSTS) y quita `X-Powered-By`
  (`docs/SECURITY.md`, «Cabeceras HTTP»). E1 64/66 otra vez, con los mismos
  dos fallos de `upload-size.spec.ts`.
- Dependencias: `npm audit` sin alertas; no se actualiza nada
  (`docs/SECURITY.md`, «Dependencias»).
- `docs/LAUNCH_CHECKLIST.md`: lista de lo que falta antes de staging, de la
  beta cerrada y del lanzamiento, con quién lo decide. Recoge pendientes ya
  documentados; no cierra ninguno.

## 2026-11-27 — Sesión 85: merges de #42 y #43 y auditoría con actor seudónimo

**Contexto.** El propietario autorizó los merges de #42 y #43 y decidió
sobre la auditoría: se mantiene íntegra e inmutable, pero haber actuado
como admin no debe bloquear el borrado futuro de una cuenta; el actor se
seudonimiza, se minimizan los datos y no se borra ningún registro existente
sin política. Después, seguir con el trabajo de la beta.

**Qué se hizo.**
- Merges: PR #42 (`b3860f3`) y PR #43 (`5aad7f3`, con la base cambiada a
  `master` antes del merge), con la CI de `master` en verde después de cada uno.
- Migración `20261130120000_admin_audit_pseudonymous_actor.sql` (en local,
  sin aplicar): `admin_action_logs.admin_id` y `reports.resolved_by` dejan
  de ser FK (el UUID queda como seudónimo), service_role pierde INSERT,
  UPDATE y TRUNCATE en el registro, y las fichas del panel usan LEFT JOIN
  para seguir mostrando las acciones de un admin borrado. Ninguna fila
  existente cambia.
- Interfaz: el historial dice «Cuenta de administración eliminada».
- `docs/PRIVACY_RETENTION.md`: punto 6 del diseño del borrado y los puntos
  que requieren revisión legal.

**Problema encontrado.** service_role conservaba INSERT y UPDATE en
`admin_action_logs` por los privilegios por defecto (la Fase 7 solo los
quitó a los clientes). Con la FK no podía inventar un admin inexistente;
sin ella sí. Corregido en la misma migración, y `docs/SECURITY.md` ya no
dice que service_role no escribe el registro sin matizarlo.

**Tests (en local).** `test:db` en verde con `tests/db/30` (13) y AM8
adaptado; `test:infra` en verde; `test` 1884/1884.

**Qué queda.** El resto del borrado de cuenta (H6) sigue sin implementar:
los reportes hechos o recibidos y los mensajes necesitan una política
(REQUIERE REVISIÓN LEGAL).

---

## 2026-11-27 — Sesión 84: merges de #40 y #41 y Fase 7 (administración)

**Contexto.** El propietario autorizó el merge de los PR #40 y #41 con la CI
en verde y empezar la Fase 7 completa (usuarios, habitaciones, reportes,
métricas y UX), con seguridad en el servidor y en la base de datos. Sin
Supabase remoto, sin migraciones reales, sin secretos ni despliegues, y sin
merge de PR nuevos.

**Qué se hizo.**
- Merges: PR #40 (`7ec6a61`) y PR #41 (`ada4833`, actualizado contra
  `master` antes), con la CI de `master` en verde después de cada uno.
- Rama `claude/project-thread-5tguj4`, desde `master` (`ada4833`).
- Migración `20261129120000_admin_moderation.sql` (en local, **sin aplicar
  en ningún proyecto real**): políticas de admin solo de lectura; diez
  funciones `admin_*` SECURITY DEFINER con `is_admin()` y registro en la
  misma transacción; `admin_action_logs` con catálogo cerrado e inmutable
  para todos los roles; sin UPDATE de `reports` ni DELETE de `profiles` para
  clientes. Detalle: `docs/SECURITY.md` y `docs/DATABASE.md`, «Fase 7».
- Servidor: `lib/services/admin.ts` (sin service_role), `lib/validation/admin.ts`,
  `app/actions/admin.ts`; `resolveReport` usa `admin_set_report_status`, con
  medida opcional.
- Interfaz, sin JavaScript y con confirmación en el servidor: `/admin`,
  `/admin/usuarios` (+ ficha), `/admin/habitaciones` (+ ficha),
  `/admin/reportes` y `/admin/metricas`, con estados vacíos, de error y de
  envío (`useFormStatus`), filtros por GET y paginación.

**Tests (en local).** `test` 1864/1864 (76 archivos); `test:db` en verde con
`tests/db/29` (85) y 12 archivos adaptados; `test:infra` en verde; E1 63/64
con `admin-panel.spec.ts` (3) en verde y el fallo intermitente conocido de
`upload-size.spec.ts` (5/5 al repetirlo). Lint, typecheck, format y build en
verde. La CI es la referencia.

**Problemas encontrados.**
- Las políticas `*_admin_all` (Fase 0) dejaban a un admin editar perfiles y
  habitaciones ajenas, y cambiar reportes, sin regla ni registro. Corregido
  con las políticas de solo lectura y las funciones.
- `enforce_admin_action_logs_append_only` tenía EXECUTE de service_role por
  defecto (AM0). Revocado.
- Con un registro inmutable y `admin_id` sin cascada, una cuenta de admin que
  ha actuado no se puede borrar. La api-suite real ya no ejecuta acciones de
  admin con éxito (RO4, RO7 y RE9 adaptados); se prueban en `tests/db/29`.
- `upload-size.spec.ts`: el mismo fallo intermitente local de la sesión 83.

**Decisiones técnicas.** Sin service_role en el camino del admin; suspender
reutiliza `deleted_at`; restaurar deja la habitación en `paused`; reactivar
solo lo suspendido desde el panel; nadie se suspende a sí mismo ni a otro
admin; sin `loading.tsx` (rompe las páginas sin JavaScript).

**Después del PR #42 (CI en verde): reportar un anuncio.** Rama
`claude/reportar-habitacion`, apilada sobre la de la Fase 7, sin migraciones:
`reportableRoom` y `reportRoom` en `lib/services/reports.ts` (sin
service_role), `reportRoomAction`, la página `/reportar/habitacion/<id>`
(motivos propios de anuncios) y el enlace «Reportar el anuncio» en la ficha
pública. Tests: `services-room-report` (11), `safety-actions` ampliado y E1
`room-report.spec.ts`; `public-rooms` y `safety-flow` siguen en verde.

**Qué queda / próximos pasos.** Revisión y merge de los PR (necesitan
autorización); aplicar la migración en un proyecto real (autorización);
decidir si un admin con acciones registradas debe poder borrarse (H6).

---

## 2026-11-26 — Sesión 83: bloquear, reportar, límites contra el abuso de intereses y diseño de privacidad

**Contexto.** El propietario pidió no hacer merge del PR #40 todavía y seguir
con el trabajo independiente: bloquear y reportar, reducir la enumeración de
propietarias (no basta el límite de 30 al día), y el diseño de borrado y
conservación de datos sin inventar una política legal ni borrar nada. Sin
Supabase remoto, sin migraciones reales, sin secretos ni despliegues.

**Qué se hizo.** Rama `claude/fase6-bloqueo-reportes`, apilada sobre
`claude/project-thread-1vffj7` (PR #40).
- Migración `20261128120000_blocks_reports_abuse_limits.sql` (en local,
  **sin aplicar en ningún proyecto real**):
  - `user_blocks` (solo lectura de los propios) y `block_user` /
    `unblock_user` (solo service_role, con el bloqueo por pareja): bloquear
    borra el match (cierra el chat) y los intereses;
  - `trg_interests_abuse_limits` y `trg_matches_not_blocked`: nada entre
    personas bloqueadas, en ningún sentido y para ningún rol;
  - `interest_log` y límites por registro: 30 en 24 h, 10 por habitación en
    24 h (3 para cuentas de menos de 24 h) y 3 a la misma persona en 30 días;
  - `reports`: motivos, longitud, sin autorreportes, un reporte abierto por
    persona, 10 en 24 h, inmutable salvo la resolución, que fija el admin con
    su cuenta; `admin_action_logs` solo de añadir;
  - `purge_interest_log` y `purge_closed_conversation_messages` preparadas,
    solo service_role, sin uso.
- Servidor: `blockUser`, `unblockUser`, `listBlockedPeople` y
  `knownCounterpart` en `lib/services/interests.ts` (dos rpc más, sin nuevo
  servicio con service_role); exclusión de bloqueos en
  `lib/services/matching.ts`; `lib/services/reports.ts` sin service_role.
- Interfaz, sin JavaScript: «Bloquear» y «Reportar» en «Ver perfil» y en el
  chat, `/reportar/<id>` (con «Bloquear también»), `/ajustes/bloqueos` y
  `/admin/reportes` (abiertos y cerrados, resolver con notas).
- El aviso de un interés por habitación ya no distingue nuevo de repetido.
- `docs/PRIVACY_RETENTION.md`: inventario de datos personales, diseño del
  borrado de cuenta (H6) y opciones de conservación de mensajes, con las
  decisiones pendientes.

**Tests (en local).** `test` 1798/1798 (73 archivos); `test:db` en verde, con
`tests/db/28_blocks_reports.sql` (BR0–BR7, 61) y `concurrency_blocks.sh`
(CB1–CB2); `test:infra` en verde (preflight con 20 tablas, 42 políticas, 25
triggers y 33 funciones); E1 en local con `safety-flow.spec.ts` (2) y los
flujos adaptados en verde (orientativo); `upload-size.spec.ts` falló de forma
intermitente (sin cambios en esa zona). Lint, typecheck, format y build en
verde.

**Problemas encontrados.**
- Las FK de `reports` (Fase 0) no tienen cascada: un perfil con reportes no
  se puede borrar en Auth (23503). No se cambia sin decisión; documentado en
  `docs/PRIVACY_RETENTION.md`.
- `admin_action_logs` dependía de los privilegios por defecto y su política
  es FOR ALL: un admin podía editar o borrar la auditoría. Corregido (solo
  SELECT e INSERT de columnas).
- El trigger de reportes rechazaba con su propio error un reporte en nombre
  de otra persona; ahora deja que la RLS lo rechace (42501).

**Decisiones técnicas.**
- Bloquear se comporta como deshacer el match y además impide cualquier
  relación nueva; para la persona bloqueada es una cuenta no disponible.
- Solo se reporta a alguien que ya conoces por la app.
- Sin límite de intereses recibidos (no castigar habitaciones populares).

**Próximos pasos.** PR apilado con la CI en verde; decisiones del
propietario sobre los plazos de conservación y las FK de `reports`; aplicar
las migraciones de las Fases 5 y 6 en `roomly-validation-4` (con
autorización).

## 2026-11-26 — Sesión 82: merges de #38 y #39, Fase 6 (chat entre matches) e interés por habitación

**Contexto.** El propietario autorizó expresamente el merge del PR #38 y,
después, el del #39, y pidió la Fase 6 completa en local, más el interés por
habitación con la identidad solo para las dos personas. Sin Supabase remoto,
sin secretos, sin despliegues y sin datos reales.

**Qué se hizo.**
- Merges, con el método normal y sin force push:
  - PR #38 (`7a2101b`); CI de `master` en verde (run `45729318986`);
  - antes, el #39 se reapuntó a `master` para que borrar la rama base no lo
    cerrara; su rama se actualizó, su CI pasó y se integró (`6bb12e0`); CI de
    `master` en verde (run `45729617505`).
- Migración `20261127120000_chat_between_matches.sql` (en local, **sin
  aplicar en ningún proyecto real**):
  - una conversación por match (`uq_conversations_match`), abierta por
    `trg_matches_open_conversation` al crearse el match, con sus dos
    participantes, y cerrada (`closed_at`) por
    `trg_matches_close_conversation` al borrarse. Las conversaciones antiguas
    sin match quedan cerradas; las de los matches existentes se crean;
  - `is_conversation_participant` exige además la conversación abierta y con
    match: una conversación cerrada no se lee ni se escribe desde ningún
    cliente;
  - privilegios: anon y PUBLIC, nada en las tres tablas; authenticated,
    SELECT, `UPDATE(last_read_at)` de su participación e
    `INSERT(conversation_id, sender_id, content, client_token)` de mensajes;
  - `trg_messages_integrity` (también para service_role): mensajes
    inmutables, conversación abierta (FOR SHARE, serializa con
    `undo_match`), remitente participante del match vigente, las dos cuentas
    activas y 30 mensajes por minuto. `chk_messages_content_length` (2000) y
    `uq_messages_sender_token` (un reenvío no duplica);
  - `undo_match` y `room_interest_owner`, EXECUTE solo de service_role.
  - Realtime: `messages` en la publicación `supabase_realtime` si existe.
- Servidor:
  - `lib/services/chat.ts`, **sin service_role**: lista de conversaciones con
    no leídos, conversación con paginación por cursor (50 por página) y
    marcado de lectura, y envío con `client_token`;
  - `lib/services/interests.ts`: `undoMatch` y `sendRoomInterest` (dos rpc
    más en el mismo servicio con service_role, D17 sin ampliar el número de
    servicios); los intereses ligados a una habitación se ven en `/matches`
    sin los filtros duros, solo entre las dos personas.
- Interfaz, sin JavaScript: `/mensajes` y `/mensajes/<id>` (404
  indistinguible), «Mensajes» en la navegación, «Abrir chat» y «Deshacer
  match» en `/matches` y en el chat, y «Me interesa esta habitación» en el
  detalle público, que sigue sin leer la sesión ni mostrar a la propietaria.
  Realtime opcional con `NEXT_PUBLIC_CHAT_REALTIME` (por defecto `false`);
  el respaldo es «Actualizar».

**Tests (en local).** `test` 1734/1734 (70 archivos); `test:db` en verde, con
`tests/db/27_chat.sql` (CH0–CH8) y `concurrency_chat.sh` (CC1–CC2), y
`tests/db/02` adaptado; `test:infra` en verde (preflight con 21 triggers y 25
funciones); E1 59/59 (orientativo, Chromium preinstalado), con
`chat-flow.spec.ts` (2). Lint, typecheck y format en verde.

**Problemas encontrados.**
- «Actualizar» era un `<Link>` al mismo chat y, con la caché del router de
  Next.js, no traía los mensajes nuevos. E1 lo detectó; ahora es un
  formulario GET (carga completa, también sin JavaScript).
- Una vez falló en local el test del 413 simulado de `upload-size.spec.ts`;
  al repetirlo pasó (sin cambios en esa zona).

**Decisiones técnicas.**
- Los mensajes se conservan al deshacer un match, pero ningún cliente puede
  leerlos. Cuánto tiempo se guardan es una decisión pendiente (RGPD).
- El interés por habitación revela a quien publica a cualquier persona con
  cuenta y el test hecho, por diseño del requisito. Se limita con el rate
  limit de 30 intereses en 24 h y con `not_found` indistinguible.

**Próximos pasos.** PR de la Fase 6 con la CI en verde; aplicar
`20261126120000` y `20261127120000` en `roomly-validation-4` necesita
autorización; reportar y bloquear (resto de la Fase 6) y avisos por email.

## 2026-11-26 — Sesión 81: Fase 5.2 («Ver perfil») y backlog del test

**Contexto.** El propietario pidió seguir con la Fase 5 sin favoritos, con
ramas y PR apilados y sin merge. Rama `claude/fase5-2-ver-perfil`, apilada
sobre `claude/project-thread-1vffj7` (PR #38). Sin migraciones nuevas.

**Qué se hizo:**
- **«Ver perfil»** en `/explorar/<id>`:
  - `getPersonProfile` (`lib/services/matching.ts`) y `getPersonPage`
    (`lib/services/interests.ts`). No hay servicio nuevo con service_role.
  - Regla de acceso de la Fase 5: solo si quien mira vería a esa persona en
    `/explorar`, o si ya hay match (entonces, con el score guardado). En
    cualquier otro caso, 404 indistinguible: id no válido, inexistente, no
    elegible o uno mismo.
  - `PersonProfileDTO`: el `CandidateDTO`, «Sobre ti», «Estudios», qué busca
    y el mes de entrada. Nunca el email, la fecha de nacimiento, los
    presupuestos exactos, las respuestas ni `categoryScores`.
  - «Sobre ti» y «Estudios» avisan en sus formularios de que esas personas
    los verán. No hay usuarios reales, así que nadie los escribió sin el
    aviso.
  - «Me interesa» y «Retirar» también desde el perfil (`volver=perfil`, solo
    con un UUID válido). Enlaces «Ver perfil» en `/explorar` y `/matches`.
- **UX:**
  - la navegación se reparte en varias líneas en móvil y marca
    `aria-current` también en las subrutas;
  - márgenes de móvil en `/explorar`, `/matches`, el perfil y `/test`.
  - Se probó `loading.tsx` y se retiró: con streaming, el 404 del perfil
    salía como 200 y, sin JavaScript, el contenido se quedaba oculto (E1 lo
    detectó).
- **Backlog de la Fase 3** (no bloqueante, `docs/ROADMAP.md`, «Alcance del
  cierre»), sin JavaScript y sin tocar D7:
  - las preguntas sin responder se señalan, con un enlace a la primera;
  - al completar el test, `/explorar?test=completado` lo confirma.

**No se hizo, y por qué:**
- el interés ligado a una habitación: la página pública no revela quién la
  publica (R4), y enviar un interés a esa persona revelaría su identidad. Lo
  tiene que decidir el propietario;
- favoritos: excluidos por el propietario;
- la Fase 6 (chat): por `CLAUDE.md` no se empieza otra fase sin su
  confirmación, y la 5 no está integrada ni validada en real.

**Pruebas:** ver `docs/TESTING.md`, «Fase 5.2».

---

## 2026-11-25 — Sesión 80: Fase 5.1, «Me interesa» y match mutuo

**Contexto.** El propietario autorizó expresamente empezar la Fase 5
(«Autorizo expresamente a empezar la Fase 5 ("Me interesa" y match)»), con
PR listos para revisión y sin merge. No autoriza Supabase remoto, migraciones
remotas, secretos, despliegues ni uso con personas reales.

**Qué se hizo (5.1):**
- **Hallazgo de seguridad corregido.** `interests_insert_own` (Fase 0) dejaba
  a cualquier usuario autenticado crear por PostgREST un interés hacia
  cualquier perfil, también desactivado, admin o que no pasaba los filtros
  duros. Lo cierra la migración `20261126120000`:
  - sin escritura de clientes en `interests` y `matches` (authenticated solo
    SELECT; anon nada); se eliminan `interests_insert_own` e
    `interests_delete_own` (de 42 a 40 políticas);
  - `trg_interests_integrity` y `trg_matches_integrity`, también para
    service_role (17 triggers);
  - `record_interest` y `withdraw_interest` (19 funciones), SECURITY
    INVOKER, EXECUTE solo de service_role, con bloqueo por pareja y READ
    COMMITTED obligatorio.
- `lib/services/matching.ts`: `evaluateCounterparts` (las reglas de
  `/explorar` para un conjunto de ids), con `getCandidates` reescrito sobre
  las mismas piezas y sin cambio de comportamiento.
- `lib/services/interests.ts` (quinto servicio con service_role, solo las dos
  rpc): `sendInterest`, `withdrawInterest`, `getInterestOverview` y
  `getInterestStates`. `ServiceErrorCode` gana `rate_limited`.
- `app/actions/interests.ts` (`expressInterest`, `retractInterest`),
  `components/interests/interest-actions.tsx`, avisos de lista cerrada
  (`lib/interests/notices.ts`), «Me interesa» en `/explorar` y la página
  `/matches`, añadida a las rutas protegidas y a la navegación.
- Tests: `tests/db/26`, `tests/db/concurrency_interests.sh` (en `test:db`),
  unitarios nuevos y actualizados, E1 `interests-flow.spec.ts` (mock con
  intereses, matches y las dos rpc) y la api-suite IN1–IN3 (solo en el
  workflow manual). Preflight, selftests y conteos actualizados.

**Decisiones técnicas (reversibles, tomadas por Claude):**
- interés entre personas desde `/explorar`; el contexto de habitación lo
  admite la base de datos, pero no hay interfaz;
- solo se envía un interés a quien saldría en `/explorar` (mismo
  `not_found` para lo inexistente y lo no elegible);
- el score del match lo calcula el motor en el servidor;
- un interés se retira solo antes del match; deshacer un match queda para la
  Fase 6;
- favoritos y «Ver perfil» fuera de la 5.1 (necesitan decisión).

**Pruebas en local:** `lint`, `typecheck` y `format:check` en verde; `test`
1635/1635; `test:db` en verde (990 comprobaciones, con CI0–CI2); `test:infra`
en verde; `build` en verde (`/matches` dinámica); E1 56/57. El que falla,
`upload-size.spec.ts` («más de 5 MB»), también falla en local sin estos
cambios y pasa en la CI del PR #38: es del entorno local.

**Qué queda:** favoritos, «Ver perfil», interés con habitación en la
interfaz, avisos por email, y aplicar y validar `20261126120000` en un
proyecto real (autorización del propietario; hasta entonces el preflight
vigente falla contra `roomly-validation-4`). Alojamiento: Netlify está
conectado al repositorio (Deploy Previews de `lovely-tulumba-009360`) y
Vercel no (`docs/ENVIRONMENT.md`, «Alojamiento»).

---

## 2026-11-25 — Sesión 79: Next.js 16.4.6, verificación de la limpieza y registro de los PR #36 y #37

**Contexto.** El propietario pidió acelerar el final de ROOMLY con autonomía
para el trabajo local de bajo riesgo: tests, correcciones, documentación,
commits y PR. No autoriza merge, Supabase remoto, secretos, validaciones
externas, despliegues ni resolver «C-8» por suposición.

**Registro de los PR posteriores al cierre (verificado en GitHub y Git):**
- PR #36: registro del cierre técnico, commit `ec4c37b`, merge
  `50377a68e08736127fb40f6d13bd883cac083158`. CI de `master`: run
  `45293801308`, 3/3 en verde.
- PR #37: estado del hotfix y «C-8» pendiente de definición, commit `cec7bcd`,
  merge `a3a547894810bfc154a2f3411ad94d48d031e550`, el 2026-11-24 a las
  22:48 UTC. Solo cambia `CLAUDE.md`, `docs/SECURITY.md` y
  `docs/INCIDENT_PUBLIC_PROFILE_PREVIEWS.md`. CI de `master`: run
  `45504346756`, 3/3 en verde (`lint-typecheck-test-build`, `db-security` y
  `e2e-local`).
- Desde el run 28 (`154a0f1`) hasta `a3a5478` solo cambian documentos, y desde
  el run 27 (`9ed20ed`) no cambia ninguna migración. El esquema de
  `roomly-validation-4` sigue correspondiendo a `master`. No ha habido ningún
  run de validación después del 28.

**Defecto corregido: `next build` ya no terminaba.** Con `next` 16.4.3, el
build se detiene con `SecurityFatalError`, porque la versión tiene una
vulnerabilidad conocida. Son siete avisos moderados, corregidos en 16.4.6. La
siguiente CI de `master` habría fallado sin ningún cambio de código.
- `next` y `eslint-config-next` pasan a 16.4.6. `npm audit fix`, sin
  `--force`, corrige además `minimatch`, una dependencia transitiva de
  desarrollo. `npm audit` queda con 0 vulnerabilidades.
- Detalle y aplicabilidad: `docs/SECURITY.md`, «Dependencias», revisión del
  2026-11-25.

**Herramienta nueva: verificación de la limpieza (paso 8 de D2), de solo
lectura.**
- `tests/supabase/validation-cleanup-check.{sh,sql}`, con su selftest de 18
  casos en `test:infra` y en la CI, y 5 comprobaciones estáticas en
  `validation-infra`.
- Exige la marca de la allow-list antes de leer nada y solo muestra
  contadores. Sale con 0 si está limpio, con 1 si quedan restos y con 2 si no
  se puede verificar.
- Uso, y los comandos para cerrar los pasos 7 y 8 en `roomly-validation-4`
  con la fecha de referencia `2026-11-25T00:00:00Z`: ver
  `docs/SUPABASE_VALIDATION.md`, «Verificación de la limpieza». Los ejecuta
  el propietario: necesitan la URL de la base de datos.

**Pruebas en local:**
- `lint`, `typecheck` y `format:check` en verde;
- `test`: 1569/1569;
- `build` en verde con 16.4.6 (con 16.4.3 fallaba);
- `test:db`, todos los tests de seguridad;
- `test:infra`, todos los selftests, con el de la limpieza;
- E1 55/55, con Chromium preinstalado (orientativo).

**Discrepancias registradas, sin cambiar:**
- las etiquetas «C-3» a «C-7» y «D-1» que usa el propietario no aparecen en
  ninguna fuente del repositorio ni del proyecto. Como en la sesión 77, el
  cierre se mide con los criterios escritos;
- el hosting previsto es Vercel (`CLAUDE.md`, «Stack»), pero los PR generan
  Deploy Previews en Netlify, y no hay configuración de ninguno de los dos en
  el repositorio.

**Qué no cambia.** Ni migraciones, ni código de la aplicación, ni secretos,
Environments o proyectos de Supabase. No se ha ejecutado ningún run. Siguen
abiertos «C-8», B1, el E2 con la Fase 4, los pasos 7 y 8 de `-4`, `-3`, los
requisitos previos del despliegue y del uso con personas reales, y las Fases
5 a 9.

---

## 2026-11-24 — Sesión 78: cierre técnico de la Fase 4 (solo documentación)

**Declaración expresa del propietario.** Escrita en el hilo del proyecto el
2026-11-23 a las 23:48 UTC, con fecha de cierre 2026-11-24. Texto literal:

> «Declaro cerrada técnicamente la Fase 4 de ROOMLY con fecha 2026-11-24,
> según el alcance aceptado e integrado en `master` con el PR
> https://github.com/tackiie416/roomly/pull/35 (`9b666cd`). El cierre técnico
> no autoriza el lanzamiento ni el uso con personas reales; «C-8» y las
> tareas posteriores del alcance siguen abiertas.»

En el mismo mensaje autorizó aplicar este registro y crear un commit local, y
excluyó expresamente el push, el PR, el merge, el despliegue y cualquier
validación contra servicios externos. La declaración no autoriza nada más.

**Evidencia comprobada antes de la declaración (2026-11-23, solo lectura):**
- PR #35 integrado: merge `9b666cdd3c580c9b43323f1ca766d6c3e437cf22`, con los
  padres `b67f008` y `376b177`. Su árbol es idéntico al del head del PR y,
  respecto a `b67f008`, solo cambian `CLAUDE.md`, `PROGRESS.md`,
  `docs/ROADMAP.md`, `docs/SUPABASE_VALIDATION.md` y `docs/TESTING.md`.
- CI de `master` sobre `9b666cd` (run `45290318360`, primer intento):
  `success`, con `lint-typecheck-test-build`, `db-security` y `e2e-local` en
  verde.
- Los tres criterios de `docs/ROADMAP.md`, V1 (run 28, `44842885713`) y la
  instalación del run 27 (`42519140423`), según la sesión 77.

**Qué cambia (solo documentación):**
- `docs/ROADMAP.md`: la cabecera de la Fase 4 pasa a «✅ CERRADA
  (2026-11-24)» y se añade «Cierre de la Fase 4 (2026-11-24)», con la
  declaración literal, las pruebas y el alcance aplicado. De «Alcance del
  cierre» solo cambia la frase que decía que la fase no estaba cerrada.
- `CLAUDE.md`: el estado de la Fase 4, «Testing», «Funcionalidades
  terminadas» y «Funcionalidades pendientes» reflejan el cierre. De
  «Pendiente de decisión humana» se quita solo la declaración; las tareas
  posteriores se conservan.
- Esta entrada.

**Qué no cambia.** Código, tests, workflows, configuración, secretos,
Environments y proyectos de Supabase. No se ha ejecutado ningún run. Siguen
vigentes y **abiertos**, sin cambios:
- «C-8», con prioridad alta;
- B1, requisito previo de cualquier run nuevo;
- el E2 real con la Fase 4, que no se ha ejecutado;
- la conciliación y la limpieza verificada de `roomly-validation-4` (pasos 4,
  7 y 8 del procedimiento D2 de la 4.2);
- la decisión sobre `roomly-validation-3` (actualizarlo o retirarlo);
- antes del primer despliegue: el runtime de Next.js con la clave real, la
  clave en el servidor y la medición de los 4 MiB;
- los riesgos residuales aceptados y las ocho tareas posteriores de «Alcance
  del cierre» (`docs/ROADMAP.md`);
- antes del uso con personas reales: los requisitos previos de la Fase 3,
  incluidas las revisiones legales y la comprobación de a qué proyecto de
  Supabase se conectan los Deploy Previews de Netlify.

El cierre técnico **no** autoriza el despliegue, el lanzamiento ni el uso con
personas reales. La Fase 5 requiere una confirmación expresa e independiente
del propietario.

**Próximos pasos** (cada uno con su autorización): «C-8» y B1 (prioridad
alta); después, el resto de las tareas posteriores.

---

## 2026-11-23 — Sesión 77: alcance del cierre técnico de la Fase 4 (solo documentación; la Fase 4 no está cerrada)

**Contexto.** Los criterios «C1–C8» y las decisiones «D1–D7» mencionados
durante el trabajo de la Fase 4 no aparecen en ninguna fuente recuperable: el
historial de Git de las 22 ramas remotas, los PR y comentarios de GitHub y el
registro de la sesión. El cierre se mide con los criterios escritos de
`docs/ROADMAP.md`, como en la Fase 3.

**Decisión del propietario (2026-11-23).** Aceptó expresamente («acepto»), en
el hilo del proyecto, el texto de aceptación del paquete de cierre
(`paquete-cierre-fase4.md`, versión del 2026-11-23, sobre `b67f008`; está en
los archivos del proyecto, no en el repositorio). Lo que acepta:
- los criterios obligatorios: los tres de `docs/ROADMAP.md`, la CI de `master`
  en verde (run `45245322252`), la instalación real del run 27 y la
  documentación de cierre (este cambio), con los límites de su evidencia;
- las exclusiones: el E2 real con la Fase 4 (no ejecutado), los pasos 4, 7 y 8
  del procedimiento D2 de la 4.2 (que queda incompleto), `roomly-validation-3`
  y «C-8»; y que el run 28 se ejecutó sin B1 demostrada;
- los requisitos previos: B1 antes de cualquier run nuevo; el runtime, el
  despliegue y la medición de los 4 MiB antes del primer despliegue;
- las tareas posteriores y los riesgos residuales (`docs/ROADMAP.md`, «Alcance
  del cierre» de la Fase 4);
- «C-8», como supuesto del paquete (la exposición de `public_profile_previews`
  en el proyecto histórico de la Fase 1), **sigue abierto**, con prioridad
  alta;
- el cierre técnico no autoriza el lanzamiento;
- un PR solo de documentación con estos cinco archivos, sin merge hasta su
  revisión.

**Esta aceptación no declara cerrada la Fase 4.** El propietario la declarará
aparte, en un mensaje expreso.

**Evidencia** (sobre `master` `b67f008`):
- búsqueda paginada y sin N+1: tests unitarios y E1 en la CI (run
  `45245322252`), con el Supabase simulado;
- `room_addresses`: tests estáticos y, en Supabase real (run 28), RO9,
  `tests/db/23`, `tests/db/15` y P3;
- run 27: instalación limpia y P0–P6; run 28 (V1): suite SQL completa,
  api-suite 71/71 y AU3/AU5.

**Qué se cambió** (solo documentación):
- `docs/ROADMAP.md`: «Cumplimiento de los criterios de aceptación (Fase 4)» y
  «Alcance del cierre»; el pendiente de R8 sobre los PR #26 y #27.
- `docs/SUPABASE_VALIDATION.md`: estado del 2026-11-23, «Resultado: runs
  23–28, Fase 4», B1 **ya no figura como demostrada** (el texto anterior citaba
  un run en `waiting` sin identificarlo) y el estado de los pasos del
  procedimiento D2.
- `docs/TESTING.md`: los ajustes de la 4.4, como aplicados, y la tabla de
  resultados de la Fase 4 integrada.
- `CLAUDE.md`: el estado de la Fase 4 y los pendientes de decisión humana.
- Esta entrada.

**Qué no se cambió:** código, migraciones, tests, workflows, configuración,
secretos, Environments y proyectos de Supabase. Ningún run nuevo. Las copias
congeladas de R8 (D3) y sus pins.

**Próximos pasos (cada uno con su autorización):** «C-8» y B1 (prioridad
alta); después, la conciliación y la limpieza de `-4`, `roomly-validation-3` y
el E2; antes del despliegue, staging y los 4 MiB.

---

## 2026-11-23 — Sesión 76: estado documental de la Fase 4 tras los merges (solo documentación)

**Contexto.** `CLAUDE.md` seguía describiendo la 4.2–4.4 y el hotfix de
`public_profile_previews` como «en local, sin publicar», y la última entrada de
este archivo (sesión 75) es anterior a los merges. El propietario autorizó una
actualización **solo documental** de `CLAUDE.md` y `PROGRESS.md`, en rama y PR
propios, sin merge.

**Comprobación inicial.**
- Rama `claude/project-thread-vzrx2t` con el árbol limpio, en `154a0f1`, igual
  que `origin/master`.
- No hay ningún PR abierto.
- 19 migraciones en `supabase/migrations/`.

**Merges verificados en Git** (commit de merge en `origin/master`; fecha de
GitHub, en UTC):

| PR | Contenido | Merge | Fecha |
|---|---|---|---|
| #29 | hotfix `public_profile_previews` (`20261014120000`) | `e18435e` | 2026-11-04 |
| #26 | Fase 4.1 | `5cfcc83` | 2026-11-05 |
| #27 | R8 | `5843ea1` | 2026-11-05 |
| #28 | Fase 4.2, fotos | `6fe9a47` | 2026-11-05 |
| #30 | Fase 4.3, CRUD | `4eb6d6f` | 2026-11-05 |
| #31 | Fase 4.4, búsqueda y detalle públicos | `3bc7b4b` | 2026-11-05 |
| #32 | guarda F1, allow-list `-3`/`-4` (D2) | `9ed20ed` | 2026-11-08 |
| #33 | `tests/db/19` y `helpers.sql` frente a la restricción de borrado directo de Storage | `154a0f1` | 2026-11-09 |

- El hotfix se propagó a las ramas 4.x antes de sus merges (`ffb03d4`,
  `fd88531`, `d6fdf48`, `ed341c2` y `38dffb1`).
- La CI de los PR #28, #30 y #31 estaba en verde (lint, typecheck, test y
  build, `db-security` y `e2e-local`).

**Validación real: lo que hay y lo que no.** Fuente: la API de GitHub Actions y
los logs de los jobs, leídos el 2026-11-23. Claude no se conectó a Supabase ni
lanzó ningún workflow.
- Runs 23 y 24 (2026-10-23, rama `claude/phase4-r8-upgrade-tool`): `failure`.
  Siguen sin documentar (sesión 63).
- Run 25 (`42127037909`, `3bc7b4b`): `failure`. La guarda terminó sin ejecutar
  ningún paso y el resto se omitió. Causa sin determinar.
- Run 26 (`42128834666`, `3bc7b4b`): `cancelled`. La guarda se canceló sin
  ejecutar ningún paso. No se sabe si esperaba una aprobación.
- **Run 27** (`42519140423`, `9ed20ed`, 2026-11-08): `failure`.
  - La guarda verificó `roomly-validation-4`.
  - `migrate` aplicó las 19 migraciones y el seed en una transacción, y
    P0–P6 pasaron.
  - La suite SQL falló en `19_room_images_storage.sql` («Direct deletion from
    storage tables is not allowed. Use the Storage API instead.»), y ese
    archivo se revirtió.
  - La api-suite, AU3/AU5 y el E2 se omitieron.
  - **No es una validación completa ni un E2E.** El PR #33 corrige el test.
- **Run 28** (`44842885713`, `154a0f1`, 2026-11-21, lanzado por
  `tackiie416`): `success` en `roomly-validation-4`.
  - Entradas: `apply_migrations=false`, `run_e2e_real=false`,
    `phase4_upgrade=none`.
  - En verde: la guarda, P0–P6, la suite SQL completa (cada archivo con
    ROLLBACK; al terminar, «sin usuarios de test»), la api-suite 71/71 (con
    IMG1–IMG7, la API de Storage real y PR10b del hotfix) y AU3/AU5.
  - `migrate`, R8 y el E2 se omitieron. El esquema es el del run 27, y entre
    `9ed20ed` y `154a0f1` solo cambian tests.
- **V1 y D5: V1 CONFIRMADA en el run 28** (segunda comprobación de esta misma
  sesión, por encargo del propietario). En el primer borrador del PR #34 constaba
  como pendiente, porque el repositorio no registra ni la tupla de D5 ni el
  nombre V1. El propietario dio después la tupla autorizada, y se contrastó así:
  - **Evento, actor y estado** (`get_workflow_run`): `workflow_dispatch` de
    `.github/workflows/supabase-validation.yml`, lanzado por `tackiie416` (actor
    y triggering_actor), `run_attempt` 1, `completed`/`success`. Duró del
    2026-11-21T00:18:02Z al 00:26:04Z.
  - **SHA y rama:** `master`, `154a0f1a6891a3fce8c0c23071e8fde459eed700`, que es
    el SHA esperado.
  - **Inputs.** La API REST del run no conserva los inputs de un
    `workflow_dispatch`. Salen del log del job «Guarda de destino», que imprime
    el `env` de cada paso. Según el workflow, ese `env` es `${{ inputs.* }}` sin
    transformar:
    - `CONFIRM`/`ROOMLY_CONFIRM_PROJECT=roomly-validation-4`;
    - `APPLY_MIGRATIONS=false`;
    - `PHASE4_UPGRADE=none`;
    - `RUN_E2E_REAL=false`;
    - `PHASE4_UPGRADE_CONFIRM` vacío.

    Coinciden los cinco con la tupla autorizada. El workflow del run es el
    mismo que el de esta rama: no hay diff en `.github/`.
  - **Environment:** cada job declara `environment: ${{ inputs.confirm_project
    }}`. La variable del Environment `SUPABASE_VALIDATION_MARKER` valía
    `roomly-validation-4`, y la guarda imprimió «destino verificado como
    roomly-validation-4 (coherencia local + marca del proyecto)». La
    configuración del Environment no se ha leído.
  - **Jobs:**
    - en verde: la guarda, P0–P6, la suite SQL, la api-suite (71/71, con
      IMG1–IMG7) y AU3/AU5;
    - omitidos: `migrate` y `phase4-upgrade`, por sus condiciones `if`, y
      `e2e-real` (`run_e2e_real=false`);
    - ninguno falló.
  - **Aprobaciones:** ningún job esperó una. Todos empezaron unos 4 s después
    de crearse. Esta sesión no ha determinado si eso es lo que se pretendía con
    los Required reviewers (B1, pendiente desde los runs 21 y 22).
  - **Lo que V1 no es:** que sus jobs pasaran no valida la Fase 4 entera. La
    tupla no incluía `migrate` (el esquema es el del run 27) ni el E2, y los
    pendientes de abajo siguen abiertos. Que D5 esté autorizada no significaba
    que se hubiera despachado: el despacho es el run 28.
- Siguen sin evidencia:
  - el E2 con la Fase 4;
  - la conciliación de fotos antes y después de las suites (el workflow no
    tiene ningún job que la ejecute);
  - una comprobación independiente de la limpieza;
  - el runtime de Next.js con la clave real;
  - un despliegue, incluido el tamaño real de la subida de 4 MiB;
  - el comportamiento de las aprobaciones del Environment.
- `roomly-validation-3` sigue sin evidencia de las migraciones de la 4.2 a la
  4.4.

**Qué se cambió.** Solo `CLAUDE.md` y esta entrada.
- En «Estado actual», un bloque nuevo con la integración y la validación
  parcial.
- Las subfases 4.1–4.4, R8 y el hotfix figuran como integradas. Su historial
  «en local» se conserva y se marca como el estado de entonces.
- Se actualizaron «Seguridad», «Testing», «Funcionalidades terminadas» (la Fase
  4 integrada, pero sin validar ni cerrar) y «Pendiente de decisión humana».
- Se conservan las decisiones, los riesgos aceptados y los pendientes vigentes.

**Qué no se cambió.**
- Ni código, ni migraciones, ni tests, ni workflows, ni configuración.
- Ni secretos ni Environments.
- Nada en Supabase, en Mailtrap ni en `roomly-validation-2`.
- La v1 del cuestionario.
- `docs/SUPABASE_VALIDATION.md`, `docs/ROADMAP.md` y `docs/TESTING.md` siguen
  sin los runs 23–28 ni los merges. Su sección «Ajustes pendientes al integrar
  la Fase 4.4» sigue escrita como pendiente, aunque los tests de `master` ya
  esperan el rechazo (PV8 en `tests/db/13`, `tests/db/23`).

**Fase 4: no está cerrada.** Sus criterios de cierre no se han comprobado.

**Próximos pasos (cada uno con su autorización):**
1. Decidir qué falta, después de V1 (run 28), para dar por buena la
   validación real de la Fase 4.
2. Actualizar `docs/SUPABASE_VALIDATION.md`, `docs/ROADMAP.md` y
   `docs/TESTING.md`.
3. Decidir el E2 con la Fase 4, la conciliación y el destino de
   `roomly-validation-3`.

---

## 2026-11-04 — Sesión 75: inventario de contención des-identificado (misma rama del hotfix, PR #29)

**Qué se hizo.** Tras la revisión de seguridad del PR #29, se corrigió la
inconsistencia del inventario del runbook (la tabla aún marcaba los proyectos
activos como «sin inspeccionar») y se **des-identificó** el estado: el
inventario y la sección de contención de `docs/INCIDENT_PUBLIC_PROFILE_PREVIEWS.md`
pasan a describir **tres estados** —corregido y verificado / pausado y no
inspeccionado / pendiente de investigar— **sin nombres ni referencias de
proyecto**, para no señalar en un repo público qué proyecto histórico sigue sin
parchear. La correspondencia concreta queda fuera del repositorio, en poder del
propietario.

**Qué no se cambió.** La migración y sus tests; `master`; los PR #26/#27/#28;
las ramas 4.x. No se afirma que los tres proyectos estén corregidos: dos
activos sí (verificados), el histórico sigue pausado y sin inspeccionar, y no
puede descartarse una explotación anterior.

**Nota de alcance.** Este cambio des-identifica el estado NUEVO (inventario y
contención). Otras referencias a proyectos preexistentes siguen en la
documentación y en `master`; su retirada completa (o pasar el repo a privado)
es una decisión aparte del propietario, ya señalada en la revisión de
seguridad.

**Documentación:** `docs/INCIDENT_PUBLIC_PROFILE_PREVIEWS.md` (sección 9 y
«Resultado de la contención»); `docs/SECURITY.md` y esta entrada, revisados para
coherencia.

---

## 2026-11-04 — Sesión 74: contención real en los proyectos activos y registro (misma rama del hotfix)

**Qué se hizo.** El propietario ejecutó a mano, desde los paneles de Supabase
(Claude no se conectó: sin conector ni credenciales en la sesión), la
inspección de solo lectura y la contención. En los **dos proyectos de
validación activos** la captura confirmó la vista `security_invoker = false`
sin el hotfix y con `anon`/`authenticated` pudiendo escribir por ella
(**vulnerabilidad confirmada en real**); se aplicó `20261014120000` en ambos y
la verificación posterior (V1 y V2 del runbook) dio **correcto** en los dos.
Esta sesión solo **registra** el resultado en la documentación; no toca la
migración ni sus tests.

**Qué queda.** El **proyecto histórico de la Fase 1** está pausado (límite del
plan), sin inspeccionar ni corregir. Falta revisar integraciones (p. ej.
Lovable) y decidir la rotación de claves (higiene, no urgente). La validación
automatizada real (CI del PR, api-suite) sigue pendiente.

**Indicios.** Ninguno de explotación en las comprobaciones disponibles
(proyectos sin datos y sin historial útil de `pg_stat_statements`); **no puede
descartarse una explotación anterior.** Netlify sin variables de Supabase en el
Deploy Preview revisado; repo público sin claves.

**Evidencia.** Las salidas de las consultas y sus SHA-256 están fuera del
repositorio, en poder del propietario. En la documentación no se incluyen
identificadores de proyecto, datos personales, salidas SQL ni hashes.

**Decisión.** Se registra la contención (este commit) y se publica la rama del
hotfix con su PR en borrador contra `master`. Sin merge, sin tocar `master` ni
las ramas de la Fase 4.

**Documentación:** `docs/INCIDENT_PUBLIC_PROFILE_PREVIEWS.md` («Resultado de la
contención»), `docs/SECURITY.md` («Contención») y esta entrada.

---

## 2026-10-31 — Sesión 73: endurecimiento preventivo de vistas y preparación del hotfix (en commits locales sin publicar; misma rama que la sesión 72)

**Contexto.** Después del hotfix (sesión 72) y de una auditoría solo de
análisis de los privilegios por defecto y del plan de respuesta, el
propietario pidió extender las guardas a todas las vistas, preparar (sin
aplicar) el endurecimiento de los privilegios por defecto, revisar el runbook
Q0–Q12 en local y corregir la documentación. Autorizado: cambios locales en
esta rama, tests locales, documentación y commits locales. No autorizado:
push, PR, merge, fetch, workflows remotos, conexión a Supabase, SQL remoto,
aplicar el hotfix en proyectos reales, modificar la rama 4.4, migrar los
privilegios por defecto y pausar, borrar o rotar claves de proyectos.

**Punto de partida (verificado):** rama
`hotfix/public-profile-previews-write-lockdown` en `700bb60`, árbol limpio;
`d76220c` y `700bb60` presentes; `master` en `7818a15`;
`feature/phase4-4-public-search` en `48e4fea`.

**Qué se hizo**
- **Guardas generales de vistas** (`b53bc08`): `tests/db/25_views_security.sql`
  (VW0–VW8, privilegios efectivos y ACL con PUBLIC), P5 del preflight con seis
  mutaciones y una variante aceptada, test estático
  `views-security-static.test.ts` con el parser compartido
  `tests/unit/helpers/sql-privileges.ts` (GRANT con varias relaciones, por
  columnas, con comillas; REVOKE; privilegios por defecto; pertenencias).
  Reglas: `docs/SECURITY.md`, «Guardas generales de vistas».
- **Privilegios por defecto, solo propuesta** (`9ffaa42`):
  `tests/supabase/default-privileges-proposal.sql` (fuera de las
  migraciones) y su autotest. Falla de forma segura ante cualquier estado
  inesperado. Recomendación: `docs/SECURITY.md`, «Privilegios por defecto:
  propuesta sin aplicar».
- **Runbook revisado** (`cf4e8cb`): las consultas pasan a
  `tests/supabase/incident-*.sql` (captura obligatoria, dos opcionales y
  verificación) y `incident-runbook-selftest.sh` las ejecuta en local.
  Documento: `docs/INCIDENT_PUBLIC_PROFILE_PREVIEWS.md` (fases A–E, evidencias
  privadas, inventario, revisión de Q0–Q12).
- **Documentación** (este commit): SECURITY, DATABASE, TESTING, CLAUDE.md y
  el runbook. Se añade `roomly-validation` (Fase 1) a los proyectos
  potencialmente afectados (faltaba en la sesión 72) y se corrige la frase de
  CLAUDE.md que presentaba `public_profile_previews` como la vía para datos de
  otros. Se conserva el texto anterior, marcado como versión de la sesión 72.

**Estado del incidente** (sin cambios desde la sesión 72 en lo remoto):
reproducido solo en local; potencialmente afectados `roomly-validation`,
`roomly-validation-2b` (`uwxb…`) y `roomly-validation-3`; inspeccionados de
verdad, ninguno; evidencia de explotación real, ninguna, ni a favor ni en
contra; sin registros históricos no se puede demostrar quién usó la vista ni
qué cambió. Ningún proyecto se da por seguro.

**Resultados** (detalle en `docs/TESTING.md`, sesión 73)
- `test:db` 428/428 (409 antes), `test:infra` 238 (177 antes), unitarios
  1052/1052 en 39 archivos (1040 antes), `lint`, `typecheck` y
  `format:check` en verde.
- El script de explotación de la sesión 72, sobre el código final: con el
  hotfix, 12/12 intentos sobre la vista con 42501; sin él, 6 escrituras y 2
  lecturas permitidas.
- Las guardas estáticas detectan 8 migraciones temporales indebidas (vista
  definer, invoker sin REVOKE, escritura en un GRANT con varias relaciones,
  UPDATE por columnas con comillas, pertenencia, privilegios por defecto,
  «all tables» y vista materializada).
- Coexistencia con la 4.4 en una copia temporal (`git archive`, rama sin
  tocar): `test:db` 936/936, `test:infra` 416 más 18 y 36 de los autotests
  nuevos, unitarios 1556/1556 tras el ajuste de R8 descrito abajo.

**Problemas encontrados**
- El autotest de la propuesta suponía que la suite `tests/db` necesitaría un
  EXECUTE explícito sin el EXECUTE global de PUBLIC. Era falso:
  `tests/db/helpers.sql` ya lo concede. Se cambió la comprobación.
- Los primeros archivos nuevos iban en subdirectorios de `tests/supabase`, y
  `validation-infra.test.ts` lee esa carpeta como si solo hubiera archivos.
  Se aplanaron (`incident-*.sql`, `default-privileges-proposal.sql`) en vez
  de tocar ese test; así también los cubre su comprobación de marcas.
- **Corrección a la sesión 72:** su comprobación de coexistencia no ejecutó
  los unitarios de la copia. Con el hotfix, un test de R8 de la 4.4 («las 3
  primeras migraciones posteriores a la Fase 3») falla, porque
  `20261014120000` pasa a ser la segunda. Los pins y huellas de R8 no
  cambian; el ajuste mínimo (excluir el hotfix del cálculo) está probado solo
  en la copia y lo decide el propietario.
- El autotest del runbook modelaba «sin hotfix» como todas las migraciones
  menos el hotfix; con la 4.4 eso no es el estado de ningún proyecto real
  (`20261031120100` ya retira la escritura). Ahora usa el estado de
  `roomly-validation-3` (hasta `20261016120000`).

**Qué queda (necesita autorización del propietario)**
- Todo lo de la sesión 72: revisión, push, PR y merge del hotfix; aplicarlo en
  los proyectos según el runbook; integrarlo en las ramas de la Fase 4 con
  los siete ajustes de `docs/TESTING.md` («Ajustes pendientes al integrar la
  Fase 4.4»), incluido el del test de R8.
- Ejecutar Q6 (solo lectura) en cada proyecto antes de decidir si la
  propuesta de privilegios por defecto se convierte en migración.
- Decidir cómo dar en el futuro datos públicos de otras personas (Fase 5).
- Si el clúster temporal del autotest del runbook funciona en el runner de
  GitHub (si no hay `initdb`, esa parte se omite con aviso).

**Sin cambios:** las migraciones (incluida `20261014120000`, misma huella
`eb53f350…`), la rama 4.4 y las demás ramas, los PR, las copias congeladas de
D3, sus huellas y los pins de R8. No hubo push, PR, merge, fetch, workflows ni
conexión a Supabase o a ningún proyecto real.

---

## 2026-10-31 — Sesión 72: hotfix de seguridad, `public_profile_previews` sin privilegios de clientes (en commits locales sin publicar; rama propia desde `master`)

> Las sesiones 44–71 están en las ramas de la Fase 4 aún sin fusionar (PR
> #26, #27 y #28, y las ramas locales de la 4.3 y la 4.4). Esta entrada va en
> una rama desde `master`, así que aquí no aparecen.

**Contexto.** En la sesión 71 (rama 4.4) se encontró que la vista
`public_profile_previews` permitía escribir en `profiles` saltándose la RLS.
El propietario pidió un hotfix mínimo y aislado desde `master`, sin tocar la
rama 4.4 ni los PR. Autorizado: rama local desde `master`, migración, tests,
documentación, pruebas locales y commits locales. No autorizado: push, PR,
merge, fetch, workflows, Supabase, SQL remoto ni aplicar la migración en
proyectos reales.

**Punto de partida**
- `master` = `origin/master` (referencia local, sin fetch) = `7818a15`.
- `feature/phase4-4-public-search` intacta en `48e4fea`, con sus seis
  commits.
- Rama nueva `hotfix/public-profile-previews-write-lockdown` desde `master`.

**Vulnerabilidad** (detalle en `docs/SECURITY.md`, «Hotfix: escritura en
`profiles` a través de `public_profile_previews`»)
- Origen: `20260925120100` (Fase 0). Vista `security_invoker = false`,
  actualizable, dueño `postgres`.
- La migración solo concedía `select`, pero los privilegios por defecto de
  Supabase daban ALL a anon y authenticated.
- Una escritura por la vista se comprueba con los privilegios del dueño: sin
  RLS ni GRANT por columnas.
- Reproducido en local con las migraciones de `master`: authenticated se pone
  `role = 'admin'`; anon y authenticated cambian nombres o roles ajenos y
  **borran** perfiles ajenos.
- Auditoría: es la única vista de `public` en todas las ramas; ninguna otra
  con la misma combinación.

**Qué se hizo**
- Migración `20261014120000_public_profile_previews_write_lockdown.sql`:
  `revoke all` a PUBLIC, anon y authenticated (también la lectura: ningún
  código la usa), un comentario en la vista y una comprobación que hace
  fallar la migración si queda algún privilegio efectivo.
- Timestamp entre `20261013120000` (último de `master`) y `20261015120000`
  (primero sin fusionar), para que vaya antes de todas las migraciones de la
  Fase 4.1–4.4.
- Tests:
  - `tests/db/24_public_profile_previews_lockdown.sql` (LK0–LK7);
  - PV8 de `tests/db/13` (ahora exige el rechazo);
  - P4 del preflight vigente y 7 mutaciones;
  - PR10 y PR10b de la api-suite (sin ejecutar);
  - test estático `tests/unit/public-profile-previews-lockdown.test.ts`.
- Documentación: `docs/SECURITY.md`, `docs/DATABASE.md`, `docs/TESTING.md`,
  esta entrada y una línea en `CLAUDE.md` (Seguridad).

**Commits locales** (sin publicar): `d76220c` (migración y tests) y el de
la documentación.

**Verificación** (local)
- Antes y después: 6 escrituras permitidas en `master`; las 12 sobre la
  vista rechazadas con 42501 con el hotfix (tabla en `docs/TESTING.md`).
- `test:db` 409 (378 en `master`); `test:infra` 177 (169); `test` 1040/1040;
  `lint`, `typecheck` y `format:check` en verde.
- Sin el hotfix, los tests nuevos fallan (PV8 y LK0). El test estático detecta
  tres migraciones temporales de regresión.
- Instantánea de privilegios antes y después: solo cambia la vista.
- Coexistencia con la 4.4 en una copia temporal: las migraciones se aplican en
  orden; el estado final es el mismo en los tres órdenes probados; al
  integrar hay que ajustar PV8 de `13` y PR5 de `23` de esa rama (con el
  ajuste, 917/917 y `test:infra` 402).

**Problemas encontrados**
- El primer control LK5 falló: un UPDATE con `WHERE` necesita también SELECT
  de las columnas que filtra. El control concede SELECT y UPDATE, como tenían
  anon y authenticated antes del hotfix.
- `typecheck` falló por `.next/types/validator.ts`, generado por el build de
  la 4.4 (rutas que no existen en `master`). Se borró `.next` (artefacto
  ignorado por git).
- `node_modules` es el de la 4.4 (`next` 16.4.3; `master` pide 16.3.6). No se
  reinstaló para no usar la red.

**Qué queda (necesita autorización del propietario)**
- Revisión del hotfix; push, PR y merge.
- Aplicarlo en `roomly-validation-3` y decidir sobre `roomly-validation-2b`.
- Comprobar en los proyectos reales los privilegios de la vista y si hay
  rastros de uso. **No hay evidencia todavía de explotación real**, ni
  comprobación de que no la haya.
- Integrarlo en las ramas de la Fase 4 (ajuste de dos tests de la 4.4).
- Si se restringen los privilegios por defecto de Supabase en `public`
  (defensa en profundidad).

**Sin cambios:** `feature/phase4-4-public-search` y las demás ramas, los PR
#26, #27 y #28, y la configuración de Supabase. No hubo push, PR, merge,
fetch, workflows ni conexión a Supabase.

---

## 2026-10-31 — Sesión 71: búsqueda y detalle públicos de habitaciones, 4.4 (Fase 4 EN CURSO; en commits locales sin publicar, en una rama nueva apilada sobre la del CRUD; PR #26, #27 y #28 sin fusionar)

**Contexto.** El propietario decidió R3 y R4 (2026-10-31) y autorizó
implementar la búsqueda y el detalle públicos en una rama local nueva,
`feature/phase4-4-public-search`, apilada sobre la del CRUD
(`feature/phase4-3-rooms-crud`, sin tocarla), desde `ce803ae`. Autorizado:
la rama, código, tests, migraciones, documentación, suites locales y
commits locales. No autorizado: push, PR, merge, workflows, Supabase, SQL o
migraciones remotas, cambiar D2, D3 o fases posteriores, relevancia o
compatibilidad.

**Hallazgo grave (corregido en local).** La auditoría de anon encontró que
la vista `public_profile_previews` (`20260925120100`, `security_invoker =
false`, actualizable) tenía todos los privilegios para anon y
authenticated. Un UPDATE sobre la vista escribe en `profiles` sin RLS ni
GRANT por columnas: en local, un usuario autenticado se puso `role =
'admin'` y anon cambió el nombre de otra persona. Está en `master` y,
previsiblemente, en los proyectos de validación (no comprobado). La
migración `20261031120100` lo corrige; aplicarla en real necesita
autorización.

**Qué se hizo**
- Seguridad de anon (`20261031120100_public_read_minimum.sql`): anon pasa
  de SELECT de tabla en `rooms` (26 columnas, REFERENCES y TRIGGER) a SELECT
  de 20 columnas; PUBLIC sin nada; `room_images_select` se divide en
  `_public` (R7) y `_own` (solo authenticated); la vista, sin anon ni
  PUBLIC y con solo SELECT para authenticated. 42 políticas.
- `published_at` (`20261031120000_rooms_published_at.sql`): trigger con
  `clock_timestamp()` al publicar o re-publicar; las ediciones no la
  cambian; histórico con `created_at`; `chk_rooms_published_at` e índice
  parcial. 15 triggers y 15 funciones.
- Servicio y validación: `lib/supabase/public.ts`,
  `lib/validation/room-search.ts`, `lib/services/room-search.ts` y
  `listRoomCovers` en `lib/services/room-images.ts`.
- Páginas `/[city]/habitaciones` y `/[city]/habitaciones/[id]` y los
  componentes `public-room-card.tsx` y `public-room-search-form.tsx`.
- Aviso en el formulario de publicación sobre los datos de contacto y la
  dirección exacta.
- Tests de base de datos (`22`, `23` y cuentas de otros ocho archivos),
  preflight vigente y sus mutaciones, UP5b, unitarios, estáticos y E1
  (`public-rooms.spec.ts`), con el mock ampliado.
- Documentación: `docs/ROADMAP.md` (4.4, R2, R3, R4, R8 y la corrección de
  la ubicación aproximada y de «dos servicios» de D17), `docs/SECURITY.md`,
  `docs/DATABASE.md`, `docs/ARCHITECTURE.md`, `docs/TESTING.md`,
  `ROOMLY_MASTER_SPEC.md` (notas en §11, §12, §13 y §34), `CLAUDE.md` y esta
  entrada.

**Commits locales** (sin publicar): `f6bb90c` (migraciones y tests de base
de datos), `741e0e2` (servicio, validación y cliente público), `6b626fb`
(páginas, aviso y tests de páginas), `99cb220` (mock y E1), `999dc26`
(`noindex` en la búsqueda de una ciudad sin habitaciones) y el de la
documentación.

**Verificación** (en local, con el código final)
- `npm run test`: 1536/1536 en 60 archivos.
- `npm run test:db`: 886/886. `npm run test:infra`: 401/401.
- `npm run build`: correcto; las dos rutas públicas son dinámicas.
- E1: 55/55, orientativo (Chromium preinstalado).
- `lint`, `typecheck` y `format:check`: en verde.
- Mutaciones: sin cada migración fallan sus tests; firmar portada a portada
  rompe la prueba de N+1; copiar la fila en la tarjeta rompe la lista
  blanca.

**Problemas encontrados**
- En una ejecución de la suite SQL en modo remoto, PA6 falló: dentro de una
  transacción `now()` no avanza. El trigger pasó a `clock_timestamp()`.
- Un `role="status"` (atributo ARIA) hacía saltar el test estático que busca
  `"status"`; el patrón lo excluye.
- El comentario de `20261031120100` dice que las condiciones de una política
  sobre la propia tabla no exigen privilegio de columna «comprobado en
  tests/db/22». Lo comprueba `tests/db/23` (PR2). La migración ya está
  commiteada y no se ha reescrito: corregir el comentario necesita la
  confirmación del propietario.

**Decisiones técnicas**
- Las páginas públicas leen siempre con un cliente anónimo sin sesión, también
  si hay sesión. Así R7 y el GRANT de anon los aplica la base de datos a
  todo el mundo. Con el cliente de la sesión, la propietaria vería sus
  borradores y el admin cualquier habitación, y solo un filtro de la
  aplicación lo impediría. Es el cliente «normal» del visitante, sin
  privilegios; para una persona autenticada difiere de la letra del encargo
  («el cliente que corresponda al usuario autenticado») y se elige porque da
  la garantía pedida («siempre las restricciones públicas, también a la
  propietaria y al admin») en la base de datos.
- `clock_timestamp()` en el trigger: la suite SQL remota ejecuta cada archivo
  en una sola transacción, donde `now()` no avanza.
- Un único `or=(and(...))` para la estancia y el cursor, en vez de varios
  `or` (evita depender de cómo combina PostgREST parámetros repetidos).
- Solo «Página siguiente» y «Volver a la primera página»: la página anterior
  con keyset exige la consulta inversa.
- Una ciudad activa sin habitaciones publicadas lleva `noindex` (§34: sin
  páginas vacías indexadas).
- Parámetros desconocidos rechazados, también `utm_*` y `fbclid`
  (esquema estricto pedido); aceptarlos es una decisión de producto.

**Qué queda / riesgos**
- Sin validar en Supabase real, en la CI ni en un despliegue; el E2 no la
  cubre. PostgREST real (el `or` anidado, la comparación de `uuid`) solo
  está emulado.
- Aplicar `20261031120100` en los proyectos reales (el fallo de la vista) y
  revisar si se usó: necesita autorización.
- Retirar también el SELECT de authenticated sobre la vista, o borrarla:
  decisión pendiente (H4).
- anon conserva los privilegios por defecto de Supabase en las demás tablas
  (frenados por la RLS; TRUNCATE, REFERENCES y TRIGGER no los expone
  PostgREST): revocarlos sería defensa en profundidad, pendiente de decisión.
- Los textos libres no se filtran; solo hay un aviso.
- El cursor no es una instantánea.
- R8: las dos migraciones no tocan las copias congeladas (D3) ni los pins;
  su validación en real seguirá D2, con autorización.
- Publicar la rama, con su autorización.

**Sin cambios:** la rama del CRUD, los PR existentes, D2, D3, los pins de R8
y la configuración de Supabase. No hubo push, PR, merge, workflows ni
conexión a Supabase.

---

## 2026-10-31 — Sesión 70: atribución de los barrios en /explorar (Fase 4 EN CURSO; en commits locales sin publicar, en la rama del CRUD; PR #26, #27 y #28 sin fusionar)

**Contexto.** La sesión 69 dejó como pendiente que `/explorar` muestra
nombres de barrios de los candidatos sin atribución. El propietario autorizó
completarla, reutilizando el componente compartido.

**Procedencia de esos nombres** (comprobado en el código):
1. `getCandidates` (`lib/services/matching.ts`) toma los
   `preferred_neighborhood_ids` de cada candidato de la página.
2. Lee sus nombres con el cliente del usuario:
   `from("neighborhoods").select("id, name").in("id", …)`.
3. `pickNeighborhoods` elige hasta 3.

Los triggers de `housing_preferences` exigen que esos barrios existan y
sean de la ciudad elegida. Hoy la única ciudad con barrios es Barcelona, y
sus barrios son exactamente los 73 de R1 (`20261016120000`; P1 lo
comprueba). Así que son nombres del catálogo y corresponde atribuirlos.

**Qué se hizo**
- `app/(app)/explorar/page.tsx`: `NeighborhoodsAttribution` debajo de la
  lista, solo si alguna tarjeta muestra zonas. Una sola vez por página, no en
  cada tarjeta. No cambian la búsqueda, los filtros, el orden, la
  paginación, la compatibilidad ni la visibilidad de candidatos.
- `components/rooms/neighborhoods-attribution.tsx`: solo el comentario con
  la lista de pantallas. El texto, los metadatos y la descripción de la
  transformación no cambian.
- Tests: `explore-page.test.tsx` (8) y dos comprobaciones en
  `compatibility-flow.spec.ts`: sin zonas no hay atribución, y un test nuevo
  con zonas, con y sin JavaScript.
- Documentación: `docs/DATABASE.md`, `docs/ROADMAP.md`, `docs/SECURITY.md`,
  `docs/TESTING.md`, `CLAUDE.md` y esta entrada.

**Verificación** (en local)
- `npm run test`: 1432/1432 en 56 archivos.
- E1: 49/49, orientativo.
- `lint`, `typecheck` y `format:check`: en verde.

**Pendiente** (sin cambios)
- La limitación de los barrios sin JavaScript en el onboarding y en
  `/preferencias`.
- Comparar el archivo facilitado con el recurso publicado.
- La confirmación antes del lanzamiento (D1).
- Publicar la rama, con su autorización.

**Sin cambios:** el CRUD, las migraciones, R8, las políticas y la
configuración de Supabase. No hubo push, PR, merge, workflows ni conexión a
Supabase.

---

## 2026-10-31 — Sesión 69: atribución del catálogo de barrios, verificada y unificada (Fase 4 EN CURSO; en commits locales sin publicar, en la rama del CRUD; PR #26, #27 y #28 sin fusionar)

**Contexto.**
- Primer intento (sin cambios): la procedencia no se pudo verificar desde
  el entorno. La política de red rechaza `opendata-ajuntament.barcelona.cat`
  y `datos.gob.es`, y el repositorio no guardaba la URL de la ficha. Se paró
  antes de editar.
- Después, el propietario verificó la procedencia y la licencia en el
  registro del catálogo oficial de datos.gob.es y facilitó los metadatos.

**Metadatos verificados por el propietario** (Claude no ha podido abrir esas
páginas desde el entorno):
- conjunto: «Unidades administrativas de la ciudad de Barcelona», publicado
  por el Ayuntamiento de Barcelona (servicio de datos abiertos Open Data
  BCN). Ficha:
  https://datos.gob.es/es/catalogo/l01080193-unidades-administrativas-de-la-ciudad-de-barcelona;
- identificador del conjunto en Open Data BCN:
  `808daafa-d9ce-48c0-925a-fa5afdb1ed41`;
- recurso utilizado: `BarcelonaCiutat_Barris.json`, identificador
  `75197dfe-0306-4c5e-9643-34948af07fb6`, creado el 2023-06-07 y
  actualizado el 2024-11-12 según la ficha. Descarga original:
  https://opendata-ajuntament.barcelona.cat/data/dataset/808daafa-d9ce-48c0-925a-fa5afdb1ed41/resource/75197dfe-0306-4c5e-9643-34948af07fb6/download;
- licencia: CC BY 4.0, https://creativecommons.org/licenses/by/4.0/deed.es.

**Corrección de la redacción anterior** (las entradas históricas no se
cambian):
- La sesión 68 llamó «conjunto `BarcelonaCiutat_Barris`» al archivo y
  enlazó la portada del portal.
- D1 (sesión 58) habla de «la ficha de datos.gob.es del conjunto
  `BarcelonaCiutat_Barris.json`».
- `BarcelonaCiutat_Barris.json` es el recurso, no el conjunto. D1 no
  cambia: su licencia y sus condiciones son las mismas.

**Comprobación de la adaptación** contra la migración `20261016120000` y el
esquema:
- solo se insertan `name` (`nom_barri`, tal cual) y `slug` (derivado);
- el `id` lo genera `gen_random_uuid()`;
- `codi_barri` solo queda en la migración como traza;
- no se usan los distritos ni las geometrías.

El texto acordado lo describe sin afirmar nada que el código contradiga.

**Qué se hizo**
- `components/rooms/neighborhoods-attribution.tsx`, el único componente de
  atribución:
  - el texto acordado;
  - `NEIGHBORHOODS_SOURCE` con los metadatos;
  - los tres enlaces: conjunto → ficha, recurso → descarga original y
    «CC BY 4.0» → licencia en español;
  - sin estado ni JavaScript.
- `components/onboarding/preferences-form.tsx`: el mismo componente dentro
  del fieldset de los barrios, así que aparece en el onboarding
  (`/bienvenida/preferencias`) y en `/preferencias`, con o sin ciudad
  elegida. No cambia la lógica de selección.
- Las pantallas de habitaciones (alta, edición y listado) ya lo usaban y
  ahora muestran el texto nuevo. El CRUD no cambia.
- Tests: `neighborhoods-attribution.test.tsx` (11) y uno más en
  `preferences-page.test.tsx`. Se adaptaron las comprobaciones de
  `rooms-crud-pages`, `rooms-crud.spec`, `student-flow.spec` y
  `no-javascript.spec` (nuevo test sin JavaScript).
- Documentación: `docs/DATABASE.md` (procedencia, identificadores,
  licencia, adaptación y dónde se muestra), `docs/ROADMAP.md` (R1),
  `docs/SECURITY.md`, `docs/TESTING.md`, `CLAUDE.md` y esta entrada.

**Verificación** (en local)
- `npm run test`: 1424/1424 en 55 archivos.
- `test:db`: 812/812.
- `test:infra`: 377/377.
- E1: 48/48, orientativo.
- `lint`, `typecheck`, `format:check` y `build`: en verde.

**Pendiente**
- `/explorar` muestra los nombres de los barrios preferidos de los
  candidatos sin atribución. No estaba en el encargo: queda para decidir.
- Sigue aparte la limitación de `/preferencias` y del onboarding sin
  JavaScript: los barrios se filtran por ciudad en el navegador, así que
  sin JavaScript solo se ven los de la ciudad inicial (sesión 68,
  discrepancia 1). No se ha tocado.
- El archivo que facilitó el propietario no se ha vuelto a descargar ni a
  comparar con el recurso publicado.
- La confirmación antes del lanzamiento (condición de D1) sigue siendo del
  propietario.

**Sin cambios:** el CRUD, las migraciones, R8, las políticas y las
decisiones registradas. No hubo push, PR, workflows ni conexión a
Supabase.

---

## 2026-10-30 — Sesión 68: CRUD de habitaciones propias, en local (Fase 4 EN CURSO; CRUD en commits locales sin publicar, apilado sobre la 4.2; PR #26, #27 y #28 sin fusionar)

**Contexto.** Después de la sesión 67, y con la autorización expresa del
propietario:
- se publicó la 4.2: rama remota `feature/phase4-2-rebuild` en `181e57f`
  (`git push origin HEAD:refs/heads/feature/phase4-2-rebuild`) y PR #28 en
  borrador, apilado contra `claude/phase4-r8-upgrade-tool` (`9391015`). La CI
  de ese head (run `41114709970`) terminó en verde: 1302 unitarios, E1 41 y
  `db-security`. Las entradas anteriores dicen «sin publicar» porque se
  escribieron antes; no se han tocado;
- se hizo una auditoría y un plan de la Fase 4 (solo lectura);
- el propietario autorizó el CRUD de habitaciones propias (este encargo).

**Alcance autorizado:** crear una habitación en borrador, listar las propias,
leer las propias para editarlas, editarlas, cambiar su estado según R7 e
integrarlo con las fotos y el borrado de la 4.2, con formularios que
funcionen sin JavaScript. **Fuera:** búsqueda, filtros, detalle público,
moderación, Fase 5 en adelante, H6 y migraciones nuevas. No ha hecho falta
ninguna migración.

**Rama:** `feature/phase4-3-rooms-crud`, local, creada desde `181e57f` (la
punta del PR #28). Commits locales, sin publicar: `a9d2db5` (validación y
servicios), `a925221` (acciones, páginas y formularios), `cd16a12` (mock y
E1), `f074ecc` (el nav del flujo del estudiante) y el de esta documentación.

**Qué se hizo**
- `lib/validation/rooms.ts`: esquemas estrictos de alta y edición
  (`roomCreateSchema`, `roomUpdateSchema`), cambio de estado
  (`roomStatusChangeSchema`, solo `draft`, `active`, `paused` y `rented`),
  `missingPublicationFields`, `ROOM_WRITABLE_COLUMNS`, `ROOM_FORM_FIELDS` y
  límites de texto (título 120, descripción 2000, normas y preferencias
  1000). Precio entero > 0, fianza ≥ 0, estancias ≥ 1 y mínima ≤ máxima,
  «solo estudiantes» obligatorio y explícito, catálogo cerrado y ocupación de
  la 4.1. Rechazan `id`, `owner_id`, `status`, `deleted_at`, `approx_*`, las
  fechas y cualquier clave de más.
- `lib/services/rooms.ts`: `listOwnRooms`, `getOwnRoomForEdit`,
  `createOwnRoom`, `updateOwnRoom` y `changeOwnRoomStatus`, siempre con el
  cliente del usuario. `owner_id` sale de la sesión; INSERT y UPDATE por
  separado; las lecturas y escrituras filtran por `id`, `owner_id` y
  `deleted_at is null`. Una ciudad nueva tiene que estar activa (la guardada
  se conserva). Publicar o editar una publicada comprueba antes lo que exige
  `chk_rooms_publishable`; una retirada (`removed`) no se edita ni cambia de
  estado. Los errores de la base de datos se traducen por SQLSTATE y nombre
  de restricción, sin devolver su texto.
- `app/actions/rooms.ts`: `createRoom`, `updateRoom` y `changeRoomStatus`,
  delgadas, con el guard en cada una. El alta redirige a
  `/habitaciones/[id]/fotos?creada=1`.
- Páginas `/habitaciones`, `/habitaciones/nueva` y
  `/habitaciones/[id]/editar`, cada una con su guard. Una habitación ajena da
  404, también a un admin; una retirada se muestra sin formularios, con sus
  fotos y el borrado.
- Componentes `components/rooms/room-form.tsx`, `room-status-forms.tsx` y
  `neighborhoods-attribution.tsx`. Barrios agrupados por ciudad en un único
  `<select>`. La atribución del catálogo (© Ajuntament de Barcelona, Open
  Data BCN, conjunto `BarcelonaCiutat_Barris`, CC BY 4.0, con los enlaces y
  la aclaración de que no implica aval) aparece en el alta, la edición y el
  listado con barrios.
- Integración: enlace «Habitaciones» en la navegación; la página de fotos
  enlaza a «Datos y estado» y al listado y muestra el aviso de creada; la
  confirmación del borrado vuelve a `/habitaciones`.
- `lib/services/reference-data.ts`: `listLocationOptions` (ciudades activas,
  la guardada si ya no lo está, y sus barrios, sin N+1).
- Mock de E1: INSERT y UPDATE de `rooms` con el GRANT por columnas, la RLS
  de la 4.0 (también `rooms_admin_all`), NOT NULL, CHECK, FK y H5; admins
  solo con el gancho de prueba `/__test/make-admin`; `seed-room` crea filas
  completas; `order=` con `.desc`.
- Tests: `services-rooms-crud` (36), `rooms-crud-actions` (26),
  `rooms-crud-pages` (14), `rooms-crud-static` (10), 13 más en
  `validation-rooms`, 2 en `room-photos-pages` y el del nav en `shell`. E1:
  `rooms-crud.spec.ts` (6).

**Decisiones técnicas**
- La misma forma para crear y editar, con semántica de formulario completo:
  un campo vacío se envía como `null` y borra el valor.
- `students_only` con dos radios (sí o no), sin valor por defecto: el
  esquema de la base de datos pide que el formulario lo pregunte.
- El cambio de estado va en formularios pequeños, uno por estado de destino,
  con `roomId` y `status` ocultos y la misma acción. No se exigen fotos para
  publicar (R7).
- Ningún cambio en D17: el CRUD no usa service_role. `lib/services/rooms.ts`
  sigue usando el cliente admin solo para `delete_own_room`
  (`admin-client-usage.test.ts`, sin cambios), y E1 comprueba en el registro
  del mock que las peticiones del CRUD a `rooms` llevan el JWT del usuario.

**Discrepancias encontradas** (regla 10; ninguna se ha «arreglado» en
silencio)
1. El formulario de preferencias filtra los barrios por ciudad en el
   navegador: sin JavaScript solo muestra los de la ciudad inicial. No se
   cambia (fuera del alcance). El de habitaciones usa grupos por ciudad, que
   funcionan igual sin JavaScript; la FK compuesta sigue siendo la barrera.
2. La atribución CC BY 4.0 no aparecía en ninguna pantalla. Ahora está en
   las de habitaciones, pero **sigue faltando en el onboarding y en
   `/preferencias`**, que también muestran barrios. Queda pendiente para el
   propietario. El repositorio no guarda la URL exacta del conjunto: se
   enlaza el portal de Open Data BCN y la licencia, y hay que confirmarlo
   antes del lanzamiento (condición de D1).
3. El mock de E1 no tenía admins. Se añade un gancho de prueba, sin cambiar
   ninguna comprobación existente.
4. La base de datos no limita la longitud de los textos de `rooms`: los
   límites solo los aplica la aplicación. Una escritura directa por
   PostgREST podría guardar textos más largos. Se documenta como limitación;
   no se crea una migración, porque no es imprescindible para el CRUD.
5. La base de datos deja a la propietaria editar las demás columnas de una
   habitación retirada (límite de moderación de la Fase 7). La aplicación lo
   bloquea; la base de datos no.
6. Un admin activo puede escribir cualquier habitación por PostgREST
   (`rooms_admin_all`, Fase 0). El CRUD no lo usa: a un admin, una
   habitación ajena le da 404. La moderación es de la Fase 7.
7. Una petición manipulada que omita un campo en la edición conserva su
   valor guardado (UPDATE parcial de columnas permitidas y validadas). El
   formulario HTML siempre los envía todos.
8. Las habitaciones con `deleted_at` (que hoy nadie pone desde la app) no
   aparecen en el CRUD.

**Verificación** (en local, sobre `f074ecc`)
- `npm run test`: 1412/1412 en 54 archivos (1302 antes).
- `test:db`: 812/812; `test:infra`: 377/377. Sin cambios de SQL ni de
  migraciones: mismas cifras que en la sesión 66.
- E1: 47/47, orientativo, con el Chromium preinstalado (41 de antes y 6 de
  `rooms-crud.spec.ts`). La primera ejecución completa dio 46/47: el flujo
  del estudiante fijaba la lista del nav sin «Habitaciones». Se actualizó el
  spec (`f074ecc`) y la repetición pasó entera.
- `lint`, `typecheck`, `format:check` y `build` (Next.js 16.4.3, con las seis
  rutas de `/habitaciones`), en verde.

**Pendiente**
- Publicar la rama y abrir su PR (apilado sobre el PR #28), con
  autorización; su CI.
- La atribución en el onboarding y en `/preferencias`, y confirmarla antes
  del lanzamiento.
- R3 y R4 (búsqueda y detalle público), el resto de R2 (mapa) y la
  moderación (Fase 7), cada uno con su decisión.
- Lo que sigue sin validar en real: la 4.2 (D2) y el CRUD, el E2 con la Fase
  4 y el runtime de Next.js con la clave real.

**Sin cambios:** migraciones, permisos, D17, la conciliación y lo validado en
real. No hubo push, PR, workflows ni conexión a Supabase, y los PR #26, #27 y
#28 no se han tocado.

---

## 2026-10-30 — Sesión 67: riesgo residual de las cascadas aceptado y estrategia de publicación (Fase 4 EN CURSO; 4.2 solo en local, en commits locales sin publicar; PR #26 y #27 sin fusionar)

**Contexto.** La auditoría de publicación de la sesión 66 (sin cambios, solo
lectura) no encontró defectos de seguridad en el código. Solo encontró un
bloqueo documental: la decisión del propietario sobre las cascadas no estaba
registrada, y la documentación la presentaba como pendiente.

**Decisión del propietario (2026-10-30), cerrada.** Riesgo residual
aceptado:
- una eliminación externa en `auth.users` o en `profiles` puede borrar en
  cascada habitaciones y filas de `room_images` sin borrar sus objetos de
  Storage;
- la conciliación detecta esos objetos, pero es estrictamente de solo
  lectura y no los borra;
- no se añaden triggers que llamen a Storage desde PostgreSQL;
- no se implementa ahora el borrado de cuenta ni se amplía `service_role`
  para este caso;
- el futuro H6 tendrá que limpiar y verificar Storage antes de eliminar el
  perfil o de dejar que se produzca la cascada;
- mientras H6 no exista, es una limitación conocida y visible, no una
  protección implementada.

Con esta decisión queda cerrado el punto 3 de los pendientes de la sesión
65 (el borrado de cuenta y el DELETE de `profiles`). El DELETE de `profiles`
de un admin activo queda dentro del riesgo aceptado y no se cambia. H6 sigue
fuera del alcance actual.

**Estrategia de publicación** (definida por el propietario, **sin
ejecutar**):
- rama remota nueva `feature/phase4-2-rebuild`;
- PR apilado sobre el PR #27, contra `claude/phase4-r8-upgrade-tool`
  (`9391015`), no contra `master`. Su base tiene que seguir siendo esa rama,
  para que el diff contenga solo los 21 commits de la 4.2 (desde `9391015`)
  y no los 16 heredados de los PR #26 y #27;
- el push, la rama remota y el PR necesitan una autorización separada.

**Qué se hizo** (un commit local, solo de documentación)
- `docs/SECURITY.md`: la cascada aparece como riesgo residual aceptado, en
  los riesgos de la 4.2 y en «Cascadas desde profiles y Auth», con el
  requisito para H6. Deja de presentarse como «Pendiente de decisión».
- `docs/DATABASE.md`: el comportamiento actual de las claves foráneas,
  separando el borrado ordinario de una habitación por el servidor de la
  eliminación externa de una cuenta, y el riesgo aceptado.
- `CLAUDE.md`:
  - en «Seguridad», el riesgo aceptado y el requisito de diseño para H6,
    que no autoriza a implementarlo;
  - en «Pendiente de decisión humana», se quita el punto de las cascadas y
    se añade la estrategia de publicación;
  - en «Estado actual», la línea de la cascada.
- Esta entrada. Las sesiones anteriores no se han tocado.

No cambia código, migraciones, permisos, tests ni la conciliación.

**Verificación** (en local, después de editar)
- `npm run test`: 1302/1302 en 50 archivos.
- `npm run test:infra`: 377/377 (28, 89, 121, 41, 79 y 19).
- `lint`, `typecheck`, `format:check` y `git diff --check`: en verde, sin
  salida de `git diff --check`.
- `test:db` y E1 no se repiten: no cambia ningún archivo SQL, de tests ni
  de código (812/812 y 41/41 en la sesión 66, sobre el mismo código).
- Sin restos: solo la base `postgres`, los roles del shim y `/tmp` igual que
  antes.
- Ninguna mención de la cascada o de H6 como decisión pendiente, ni de una
  limpieza de Storage implementada para las cascadas externas.

**Sin cambios:** lo que sigue sin validar en real (sesiones 65 y 66). No hubo
push, PR, workflows ni acceso a Supabase remoto, y los PR #26 y #27 no se han
tocado.

---

## 2026-10-30 — Sesión 66: auditoría final del borrado y del límite de subida (Fase 4 EN CURSO; 4.2 solo en local, en commits locales sin publicar; PR #26 y #27 sin fusionar)

**Petición del propietario** (2026-10-30): continuar desde el último estado,
auditar la migración del borrado y la prueba de tamaño, completar la
documentación, repetir toda la verificación y hacer commits locales. Siguen
las restricciones: sin push, PR, merge, workflows, Supabase remoto, cambios
en secretos, Environments, Auth o servicios externos, ni despliegues.

**Línea de partida** (comprobada): rama `feature/phase4-2-rebuild`, HEAD
`49e5ce8`, árbol limpio, nada staged y ningún proceso de pruebas en marcha.
La documentación de la sesión 65 ya estaba en `49e5ce8`. PostgreSQL local
estaba parado por un reinicio del contenedor y se arrancó otra vez.

**Qué se hizo** (commits locales `17f7e8d` y el de esta documentación)
1. **Auditoría de `20261030120000`**, sin cambios de código: el diff
   completo, los privilegios, la función y la relación de bloqueos.
   - `trg_room_images_integrity` toma FOR NO KEY UPDATE sobre la habitación,
     y la FK de una foto nueva, FOR KEY SHARE.
   - `delete_own_room` toma FOR UPDATE antes de leer las rutas y lo mantiene
     hasta el COMMIT. Choca con los dos, así que no cabe ninguna foto entre
     la lectura de las rutas y el borrado.
   - La función es VOLATILE: en READ COMMITTED, cada sentencia ve lo
     confirmado mientras esperaba el bloqueo.
   - Cada punto pedido tiene su test:
     - DS0–DS3: anon y authenticated no borran ni llaman a la función;
       EXECUTE es solo de service_role;
     - el servicio toma la identidad de `auth.getUser()` y la pasa a la
       función («el usuario de la llamada es el de la sesión, nunca otro»);
       un `ownerId` del navegador se rechaza;
     - DS4 y DS5: propiedad y cuenta activa;
     - DS10 y DS8: rutas de las filas reales, y rollback con una ruta
       incompatible;
     - CD1–CD3: concurrencia;
     - limpieza parcial: pendiente, nunca completa.
2. **`upload-size.spec.ts`** (`17f7e8d`): el comentario del proxy decía que
   su 413 era «como haría Vercel o Netlify», y el título del quinto caso,
   «413 de la plataforma». Ahora dice que el 413 lo genera el proxy local. Las
   aserciones no cambian; los cinco casos pasan.
3. **Documentación** (este commit):
   - el 413 simulado, sin atribuirlo a Next.js ni a una plataforma
     (`SECURITY`, `TESTING` y esta entrada);
   - el margen exacto, 304 768 bytes (6,77 %), en `SECURITY` y
     `ENVIRONMENT`;
   - en `SUPABASE_VALIDATION`, lo probado en local separado de lo pendiente
     en real y de lo pendiente de despliegue. R8 no cubre la 4.2: ninguna de
     sus migraciones está aplicada en un proyecto real.

**Verificación** (en local, repetida entera; detalle en `docs/TESTING.md`)
- `npm ci` en un directorio temporal: 426 paquetes y el lockfile idéntico.
  `npm audit --json`: 0 vulnerabilidades en 516 dependencias.
- `test` 1302/1302, `test:db` 812/812, `test:infra` 377/377 y E1 41/41
  (orientativo), con `upload-size` 5/5 y la misma medición: 4 195 232
  bytes.
- `lint`, `typecheck`, `format:check` y `build`, en verde.
- Las seis huellas de R8 coinciden, también `38ef7a3b…`. Desde `464ca06`
  solo se añade `20261030120000`.
- Sin restos: solo la base `postgres`, los roles del shim que ya existían y
  `/tmp` como antes, después de quitar dos archivos vacíos de Chromium de
  esta ejecución.

**Problemas encontrados:** solo la redacción del 413 en el spec y en la
documentación, corregida. Ningún fallo de pruebas.

**Sin validar:** lo mismo que en la sesión 65. No hubo push, PR, merge,
workflows, acceso a Supabase remoto ni despliegues, y los PR #26 y #27 no
se han tocado.

**Pendiente:** los puntos de la sesión 65, sin cambios. Publicar la rama y
validarla en real necesitan otra autorización.

---

## 2026-10-30 — Sesión 65: endurecimiento del borrado de habitaciones y tamaño real de la subida (Fase 4 EN CURSO; 4.2 solo en local, en commits locales sin publicar; PR #26 y #27 sin fusionar)

**Autorización del propietario** (2026-10-30), sobre HEAD `464ca06` y sin
reescribir nada:
- cerrar el DELETE directo de `rooms` por PostgREST con una operación del
  servidor, ampliando D17 lo mínimo;
- auditar las cascadas desde `profiles`;
- medir el cuerpo HTTP real de una subida de 4 MiB;
- documentar todo y hacer commits locales pequeños.

Siguen las restricciones: sin push ni PR, sin workflows, sin Supabase remoto,
sin cambiar servicios externos ni sus paneles, sin SECURITY DEFINER si no es
imprescindible y sin alterar migraciones históricas.

**Línea de partida** (comprobada): HEAD `464ca06`, árbol limpio, rama
`feature/phase4-2-rebuild` sin upstream.

**Qué se hizo** (commits locales `9516d15`, `7c0441d`, `ec688b6`, `1f136e9` y
el de esta documentación)
1. **Migración `20261030120000_rooms_delete_server_only.sql`** (`9516d15`).
   - Inspección previa: GRANT y RLS de `rooms`, sus triggers, el criterio de
     cuenta activa (decisión B de la 4.0), las acciones y servicios, las FK
     (con y sin cascada) y las convenciones de las migraciones.
   - REVOKE de DELETE y TRUNCATE a PUBLIC, anon y authenticated, sin tocar
     service_role. Se elimina `rooms_delete_own` (41 políticas).
   - `delete_own_room(p_room_id, p_user_id) returns text[]`: SECURITY
     INVOKER, `search_path` vacío, EXECUTE solo para service_role. Comprueba
     el aislamiento, la cuenta activa (FOR SHARE) y la propiedad (FOR
     UPDATE), valida las rutas de las filas reales de `room_images`, borra
     con una sola fila y devuelve las rutas. Ante cualquier fallo, no borra
     nada.
   - Tests: `tests/db/21` (36) y `tests/db/concurrency_room_delete.sh` (7);
     los cambios de `10`, `13`–`16`, `19` y `20`; dos helpers que no dependen
     del idioma del servidor (`expect_denied` y `expect_fk_violation`); el
     preflight (P1, P3, P4 y P6) con 14 mutaciones nuevas; UP14; y
     `validation-infra`. `types/database.ts` declara la función.
2. **Servicio** (`7c0441d`).
   - `deleteOwnRoom`: la sesión, la cuenta y la propiedad, con el cliente del
     usuario, antes de crear el cliente admin. Después, solo
     `rpc("delete_own_room")`. Los rechazos definitivos se traducen por
     SQLSTATE y prefijo (también `conflict`, la FK sin cascada, con su
     mensaje en la acción). Los ambiguos se comprueban mirando si la
     habitación sigue.
   - `removeDeletedRoomObjects` borra solo las rutas devueltas y canónicas,
     ya no lo que lista. El listado final decide si la limpieza es completa.
   - `rooms.ts` pasa a la lista de `admin-client-usage`, que fija que usa el
     cliente admin solo para esa rpc. El mundo en memoria y el mock de E1
     imitan la función y deniegan el DELETE al usuario.
3. **Auditoría de las cascadas** (`ec688b6`).
   - `auth.users` → `profiles` → `rooms` → `room_images` en cascada, sin
     limpiar Storage. ROOMLY no tiene borrado de cuenta (H6), así que no hay
     un flujo que adaptar.
   - No se toca Auth ni se añaden triggers con llamadas HTTP. El selftest de
     la conciliación prueba que detecta los objetos que deja (19).
4. **Tamaño real de la subida** (`1f136e9`).
   - `tests/e2e/local/upload-size.spec.ts` (5) y
     `tests/support/exact-size-jpeg.mjs` (un JPEG válido del tamaño exacto).
   - 4 195 232 bytes con JavaScript y 4 195 116 sin él, por una foto de
     4 194 304. Margen de 304 768 bytes (6,77 %) frente a 4 500 000.
   - Un byte de más se rechaza sin consultas de habitaciones ni privilegiadas.
     Por encima de 5 MB, Next.js 16.4.3 responde 500, no 413. Un 413
     simulado por el proxy local (no por Next.js ni por una plataforma) da el
     error genérico. Los cinco casos del spec pasan.
   - Conclusión: se conserva la subida por Server Action, sin subida firmada
     a un bucket temporal.
5. **Documentación** (este commit): `docs/SECURITY.md`, `DATABASE.md`,
   `TESTING.md`, `SUPABASE_VALIDATION.md`, `ARCHITECTURE.md`, `ROADMAP.md`,
   `ENVIRONMENT.md` y `CLAUDE.md`.

**Verificación** (en local; detalle en `docs/TESTING.md`)
- `npm run test`: 1302/1302 en 50 archivos (1289 en `464ca06`).
- `test:db`: 812 (767), en bases de datos nuevas, también la concurrencia.
- `test:infra`: 377 (356): 28, 89, 121, 41, 79 y 19.
- E1: 41/41 (36), orientativo, con el Chromium preinstalado.
- `lint`, `typecheck`, `format:check` y `build`, en verde.
- Controles negativos: 7 mutaciones de la migración y 12 del servicio,
  detectadas. Quitar solo el filtro de propietaria del bloqueo sobrevive: el
  DELETE vuelve a filtrar por `owner_id` y exige una fila (quitar los dos lo
  detecta DS4).
- Huellas de R8: las tres migraciones, `phase3-baseline-preflight.sql`,
  `phase4-upgrade-baseline.sql` y la copia congelada (`38ef7a3b…`), sin
  cambios. En `supabase/` solo se añade `20261030120000`.
- Sin restos: al terminar solo queda la base `postgres`.

**Problemas encontrados**
- Los mensajes de «permission denied» dependen del idioma del servidor, y la
  suite remota no admite `commit` ni cambiar el aislamiento. Por eso los
  helpers comparan SQLSTATE y restricción, y la prueba de REPEATABLE READ
  está en el script de concurrencia, que solo corre en local.
- La sesión 64 decía que Next.js responde 413 por encima de
  `bodySizeLimit`. La medición muestra 500 en las acciones con `fetch` (un
  TODO de `action-handler.js` de 16.4.3). Corregido en `docs/SECURITY.md`.
- Sigue sin poderse consultar la documentación de Vercel y Netlify (sin red
  a esos dominios). El límite de 4,5 MB es la referencia del propietario, sin
  comprobar.
- Tras un reinicio del contenedor, PostgreSQL local estaba parado. Se
  arrancó otra vez sin perder nada.

**Decisiones técnicas**
- SECURITY INVOKER: service_role ya tiene DELETE y BYPASSRLS, y otro rol
  que la llamara fallaría por privilegios.
- `rooms_delete_own` se elimina en lugar de dejarla sin efecto. Se conserva
  `rooms_admin_all`, que el admin sigue usando para leer y moderar.
- Se exige READ COMMITTED, para que la lista de rutas no use una instantánea
  anterior al bloqueo.
- No se revoca el DELETE de `profiles` (un admin activo puede borrar un
  perfil, como documenta `docs/DATABASE.md`): es una decisión de la Fase 7 o
  de H6, fuera del alcance pedido.

**Sin validar:** `rpc("delete_own_room")` por PostgREST y los privilegios
por defecto de Supabase, la API de Storage real, el tamaño de la subida en un
despliegue, la CI de la rama y el E2 real con la Fase 4. No hubo push, PR,
workflows ni acceso a Supabase remoto o a paneles externos.

**Pendiente** (cada punto con su autorización o decisión)
1. Revisar los commits locales y decidir si se publica la rama.
2. Repetir la medición de la subida contra un despliegue (staging), con el
   límite vigente de la plataforma.
3. Decidir el borrado de cuenta (H6) y si se quita el DELETE de `profiles`:
   hoy la cascada desde `profiles` deja objetos que solo detecta la
   conciliación.
4. La validación real de la 4.2 en un proyecto aislado (D2), con los casos
   de Storage de la api-suite y los de `delete_own_room` (por `rpc` y con el
   JWT de un usuario).
5. Sin cambios: el CRUD de habitaciones, la documentación de los runs 23 y
   24, los PR #26 y #27, la congelación de D3, el Environment, el E2 con la
   Fase 4 y el runtime de Next.js con la clave real.

---

## 2026-10-29 — Sesión 64: cierre local de la Fase 4.2 — dependencias, Server Actions, interfaz y borrado seguro (Fase 4 EN CURSO; 4.2 solo en local, en commits locales sin publicar; PR #26 y #27 sin fusionar)

**Autorización del propietario** (2026-10-29): continuar sobre los 8 commits
de la sesión 63 en `feature/phase4-2-rebuild`, con commits locales pequeños
y revisados:
- corregir las dependencias vulnerables;
- completar la Server Action de subida, la interfaz de fotos y el borrado
  seguro de habitaciones, con sus pruebas y su documentación.

Siguen las restricciones: sin push ni PR, sin cambios en los PR #26 y #27,
sin workflows, sin Supabase remoto y sin tocar secretos, Environments ni
servicios externos.

**Línea de partida** (comprobada antes de empezar): HEAD `64b90c5`, árbol
limpio y sin upstream. Los 8 commits anteriores se conservan, y `2056be1` no
se reescribe (su mensaje dice «diez» mutaciones; fueron 9, y está documentado
en `docs/TESTING.md`).

**Qué se hizo** (commits locales `1526658`, `f1a836f`, `f1e0dff`, `9124fc0` y
el de esta documentación)
1. **Dependencias** (`1526658`).
   - `npm audit --json` antes: 8 paquetes vulnerables (1 crítico, 4 altos y 3
     moderados). Después: 0.
   - Avisos oficiales consultados (GitHub Advisory Database) y versiones
     consultadas en el registro de npm:
     - `next` 16.3.6 → 16.4.3, la última 16.x estable. Las críticas
       GHSA-2464-fhr4-w9xw y GHSA-673q-mjm6-r5xr y la alta
       GHSA-p3m5-59mp-jv5r (≤ 16.4.0) se corrigen en 16.4.1, el 14 de
       octubre;
     - `sharp` 0.35.4 → 0.35.5, directa y exacta (GHSA-wq5f-xc86-pv6w, con
       librsvg 2.63.2). Sin `sharp.block()`: L3 sigue igual;
     - `zod` 4.6.5 → 4.6.7;
     - transitivas: `source-map-js` 1.2.2 y `vite` 8.3.5. De desarrollo:
       `vitest` y `@vitest/coverage-v8` 5.0.5.
   - `react` y `react-dom` siguen en 19.2.8, sin `overrides` ni
     `npm audit fix --force`.
   - `npm ci` en un directorio temporal reproduce la instalación sin cambiar
     el lockfile.
   - Tabla por alerta, con su aplicabilidad, en `docs/SECURITY.md`,
     «Dependencias». `sharp-dependency.test.ts` fija las versiones mínimas.
2. **Server Actions de fotos** (`f1a836f`).
   - `uploadRoomPhoto` y `deleteRoomPhoto`, delgadas. Del navegador solo
     llegan ids y la foto.
   - Más de 4 MiB se rechaza antes de cualquier consulta, sin leer los bytes.
   - `requireActiveProfile` como guard. `/habitaciones` pasa a las rutas
     protegidas del proxy.
   - `experimental.serverActions.bodySizeLimit = "5mb"` (comprobado en la
     documentación y el código de Next.js 16.4.3 instalados: es global y se
     aplica mientras se lee el cuerpo).
3. **Borrado seguro de habitaciones** (`f1e0dff`).
   - `lib/services/rooms.ts`, sin service_role: comprueba antes de cambiar
     nada, borra la fila con el cliente del usuario y después delega los
     objetos.
   - `removeDeletedRoomObjects`, en el servicio de fotos: comprueba con
     service_role que la habitación ya no existe, borra solo rutas canónicas
     de su carpeta y verifica con un listado final.
   - Fallos parciales: nunca informa de una limpieza completa sin
     verificarla, y ante un DELETE ambiguo no toca Storage.
   - Inventario de las rutas de borrado en `docs/SECURITY.md`, «Borrado de
     habitaciones».
4. **Interfaz mínima y E1** (`9124fc0`).
   - Páginas `/habitaciones/[id]/fotos`, `/habitaciones/[id]/borrar` y
     `/habitaciones/borrada`, y `components/rooms/room-photo-forms.tsx`.
     Funcionan sin JavaScript.
   - El mock de E1 emula `rooms`, `room_images` y la API de Storage del
     bucket privado.

**Verificación** (en local; detalle en `docs/TESTING.md`)
- `npm run test`: 1289/1289 en 50 archivos (antes 1186 en `64b90c5`; 1069 en
  la base `9391015`).
- `test:db`: 767 (sin cambios en SQL), con la concurrencia en una base nueva.
- `test:infra`: 356 (28, 89, 107, 36, 79 y 17).
- E1: 36/36, orientativo, con el Chromium preinstalado.
- `lint`, `typecheck`, `format:check` y `build` (Next.js 16.4.3), en verde.
- Controles negativos: 7 mutaciones del borrado, 3 de las acciones y el
  lockfile anterior contra `sharp-dependency`. Todos fallan como deben.
- Huellas de R8 (las tres migraciones, `phase3-baseline-preflight.sql`,
  `phase4-upgrade-baseline.sql` y la copia congelada `38ef7a3b…`) sin
  cambios. Nada cambia en `supabase/`, `tests/supabase/`, `tests/db/` ni
  `.github/`.
- Sin restos: al terminar solo queda la base `postgres`. Los roles del shim
  se conservan, como antes.

**Problemas encontrados**
- No se pudo consultar la documentación de Vercel ni de Netlify: el entorno
  no tiene acceso de red a esos dominios. El límite del cuerpo del
  alojamiento queda sin comprobar (`docs/SECURITY.md`, «Subida de
  archivos»).
- Las rutas de borrado fuera de la app (el DELETE directo por PostgREST y la
  cascada desde `profiles`) siguen sin limpiar Storage. No se ha cambiado el
  esquema: cerrarlas es un cambio de contrato que necesita una decisión.

**Decisiones técnicas**
- Borrar la fila primero y los objetos después, porque un fallo deja como
  mucho objetos huérfanos inaccesibles, nunca filas sin objeto.
- La confirmación del borrado es una página aparte con redirección, porque
  la de la habitación ya no existe tras borrarla. `?fotos=pendientes` solo
  elige el mensaje.
- `<img>` en vez de `next/image` para las URL firmadas.
- La gestión de fotos es solo de la propietaria y del admin activo (solo
  lectura): no es la ficha pública.

**Sin validar:** la API de Storage real, el runtime de Next.js desplegado
con la clave real, el límite del alojamiento, la CI de la rama y el E2 real
con la Fase 4. No hubo push, workflows ni cambios en los PR #26 y #27, ni
acceso a Supabase remoto.

**Pendiente** (cada punto con su autorización o decisión)
1. Revisar los commits locales y decidir si se publica la rama.
2. Comprobar el límite del cuerpo de las peticiones del alojamiento.
3. Decidir si se cierra el DELETE directo de `rooms`.
4. La validación real de la 4.2 en un proyecto aislado (D2), con los casos de
   Storage de la api-suite, también `removeDeletedRoomObjects`.
5. El CRUD de habitaciones, que necesita su propia autorización.
6. Sin cambios: la documentación de los runs 23 y 24, los PR #26 y #27, la
   congelación de D3, el Environment, el E2 con la Fase 4 y el runtime de
   Next.js con la clave real.

---

## 2026-10-29 — Sesión 63: Fase 4.2 reconstruida en local tras perderse la original (Fase 4 EN CURSO; 4.2 solo en local, en commits locales sin publicar; PR #26 y #27 sin fusionar)

**Contexto: qué se perdió**
- Las sesiones 61 y 62 (2026-10-24 y 2026-10-25) implementaron la Fase 4.2
  en la rama local `feature/phase4-storage-r7`: los commits `936ce11`,
  `0194d29`, `976d80e` y `d523d46` y los cambios sin commit de D1–D4. La
  sesión 60, la documentación de los runs 23 y 24, estaba en el stash
  `e76aaedd…`. **Nada de eso se publicó.** Al reciclarse el contenedor se
  perdió todo.
- Se comprobó por GitHub, con una consulta de solo lectura autorizada, que
  no existe nada de eso en remoto. Esas tres sesiones no están en este
  archivo: esta entrada las sustituye, y por eso empieza en la 63.
- **Lo que no se ha recuperado:** la documentación de los runs 23 y 24 (el
  stash). Los runs existen en GitHub, pero este repositorio no los registra,
  y esta sesión no los ha revisado.

**Autorizaciones del propietario** (2026-10-29)
- La recuperación local: `fetch` solo de `claude/phase4-r8-upgrade-tool` y la
  rama `feature/phase4-2-rebuild` en su punta, `9391015` (PR #27), sin
  upstream.
- La implementación local completa de la 4.2, por etapas, con un commit
  local por etapa revisada y con sus pruebas en verde. Sin push, PR, merge
  ni cambios en los PR #26 y #27; sin Supabase remoto, workflows, secretos ni
  servicios externos.
- Decisiones: la copia congelada de R8 (D3, abajo), las dos migraciones
  separadas y con sus nombres, `sharp` 0.35.4 como dependencia directa,
  `order()` del fake con todas las llamadas, la conciliación tal como estaba
  (puede salir con 0 aunque haya objetos sin fecha), recuentos nuevos (los
  antiguos no valen) y los componentes sin código reconstruidos desde el
  diseño, sin presentarlos como recuperados.

**Línea de partida** (verificada antes de empezar): `9391015`, 16 de 16
huellas y 6 de 6 pines de R8; `test` 1069 en 38 archivos, `test:db` 651,
`test:infra` en verde (guarda 28, runner SQL 89, preflight 69, actualización
26 y R8 76), y `lint`, `typecheck`, formato y `build` en verde.

**Qué se reconstruyó y de dónde**
- **Recuperado del registro de la sesión anterior** (el texto de los
  archivos, tal como estaba en la conversación, revisado y probado de
  nuevo): `lib/images/sanitize-room-image.ts`, `lib/validation/room-images.ts`,
  `lib/services/room-images.ts` (la versión posterior a la auditoría),
  `20261025120000_room_images_private_bucket.sql`, la conciliación (SQL,
  script y selftest), los tests de N1 y L3, los fakes del test del servicio,
  y parte de la documentación (`docs/DATABASE.md` de la 4.2).
- **Reescrito desde el diseño documentado** (lo que solo se conservaba como
  descripción): `20261024120000_room_images_storage_visibility.sql`,
  `tests/db/19` y `20`, `concurrency_room_images.sh`, la adaptación de
  `tests/db/15`, el preflight de la 4.2 y sus mutaciones, los casos de la
  4.2 de `migration-upgrade-selftest`, la mayoría de los tests del
  sanitizador y del servicio, y la documentación restante.
- **Cambios sobre lo recuperado**, pequeños y del lado seguro:
  - en el servicio, un mensaje de error que no es una cadena ya no puede
    lanzar al traducirlo (el riesgo que había quedado anotado), y al borrar
    solo se toca la ruta canónica de la fila;
  - en el sanitizador, la comprobación final va en un try/catch;
  - la `20261024120000` también se detiene, con su motivo, si otro bucket se
    llama `room-images` (antes era un riesgo residual: fallaba sin
    explicación).

**Qué se hizo, por etapas** (commits locales, sin publicar)
- **Etapa 0, `5f499a9`:** `tests/supabase/phase4-final-preflight.sql`, copia
  byte a byte del preflight de `9391015` (SHA-256 `38ef7a3b…`, blob
  `7f28f5d9…`). `PHASE4_FINAL_PREFLIGHT` apunta a ella con el mismo SHA-256;
  cambian solo la ruta del pin, la etiqueta de su sección y los textos de los
  resultados inciertos (L5). Selftest de R8 a 79 (g18, g19 y g20 nuevos),
  `validation-infra` con el SHA-256 y el blob literales, y
  «Copia congelada del preflight de la 4.1» en
  `docs/SUPABASE_VALIDATION.md`, que sustituye a «Cambiar el SHA-256 del
  preflight vigente». Controles: contra el script de la base, el selftest
  falla en 6 comprobaciones y `validation-infra` en 5 tests.
- **Etapa 1, `269ec49`:** schema `storage` en el shim (solo metadatos, con la
  RLS activa sin políticas e índices únicos de Supabase), `order()` del fake
  con todas las llamadas y `sharp` 0.35.4 directo (el lockfile solo deja de
  marcarlo opcional; `npm ci` en un directorio limpio lo instala y procesa un
  WebP).
- **Etapas 2–3, `cd31db3`:** la `20261024120000`, `tests/db/19` (66 entonces),
  `20` (32) y la concurrencia (5); `15`, `10`, `13` y `14` adaptados, dos
  helpers nuevos, y la parte de la 24 del preflight (P1–P4 y P6) con sus
  mutaciones, `migration-upgrade-selftest` y `sql-suite-selftest`. Van juntas
  porque, por separado, el commit de la migración dejaba `test:db` y
  `test:infra` en rojo.
- **Etapa 4, `dd7e48f`:** validación y sanitizador, con sus tests y la
  coherencia en `validation-infra`; y el comentario de
  `lib/validation/rooms.ts` que llamaba «Fase 4.2» al CRUD (regla 10).
- **Etapa 5, `2056be1`:** el servicio, sus tests y `admin-client-usage` con
  tres servicios. **El mensaje de ese commit dice «diez mutaciones»: fueron
  nueve** (no se reescribe el historial; el número correcto está en
  `docs/TESTING.md`).
- **Etapas 6–7, `2484325`:** la `20261025120000`, ST0 y ST1 en `tests/db/19`,
  P1 y P3 del preflight para el bucket privado y L6_N2, sus mutaciones, y los
  diez rechazos de L6_N2 con la idempotencia en `migration-upgrade-selftest`.
- **Etapa 8, `f9ae92f`:** la conciliación de solo lectura, en `test:infra` y en
  la CI (`db-security`), y sus tests en `validation-infra`.
- **Etapa 9 (este commit):** documentación: `docs/DATABASE.md`,
  `SECURITY.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `SUPABASE_VALIDATION.md` y
  `TESTING.md`, `CLAUDE.md` y esta entrada.

**Verificación (local, 2026-10-29)**
- `test` ✅ 1186/1186 en 45 archivos; `test:db` ✅ 767/767; `test:infra` ✅ 356
  (guarda 28, runner SQL 89 con 762 = 762, preflight 107 con 99 mutaciones,
  actualización 36, R8 79 y conciliación 17).
- E1 ✅ 32/32 con el Chromium preinstalado (orientativo). `lint`,
  `typecheck`, `format:check`, `build` y `git diff --check` ✅.
- Controles negativos: los de R8 (arriba); N1, L3 y `type_mismatch` en el
  sanitizador; 9 mutaciones del servicio, todas detectadas; la concurrencia
  sin el bloqueo (9 fotos); la conciliación sin sus capas de solo lectura;
  `sharp-dependency` con el `package.json` de la base. Todos los archivos se
  restauraron y se comprobaron con `cmp`.
- Las tres migraciones de R8 y los archivos fijados (`75a5a3b1…`,
  `c0a8cb51…`, `5ea9dae6…`, `2c33c4a1…`, `7c8909b9…` y `38ef7a3b…`), sin
  cambios.
- Todas las bases de datos y roles temporales se borraron.
- **Sin ejecutar:** la CI (la rama no está publicada), el E2 y nada en
  Supabase real.

**Problemas encontrados**
- `npm audit` marca `sharp` 0.35.4 con GHSA-wq5f-xc86-pv6w (alta, en
  librsvg, corregida en 0.35.5). Ya estaba en la base, como dependencia
  opcional de `next`. Se mantiene la versión decidida y queda para el
  propietario (`docs/SECURITY.md`). El mismo `npm audit` marca alertas de
  `next` 16.3.6, anteriores a la 4.2, que no se han revisado aquí.
- En los tests SQL: un UUID sin letras no prueba las mayúsculas; una vista
  temporal sin `security_invoker` se salta la RLS (era del superusuario); y
  un UPDATE con WHERE necesita también una política SELECT (el control de
  ST1). Corregidos en el propio test.
- Una mutación del preflight (FORCE RLS) no tenía sentido con un
  superusuario, que no ve limitadas sus filas: se quitó; el caso del rol sin
  BYPASSRLS ya lo cubre.
- Una mutación del servicio sobrevivía (aceptar URL de rutas no pedidas): le
  faltaba un caso, que se añadió.
- «D3» nombra dos decisiones distintas: la congelación de R8 y la
  conciliación de la 4.2. La documentación las distingue.

**Riesgos residuales:** los de `docs/SECURITY.md` («Fase 4.2», «Riesgos
residuales»): una URL firmada filtrada sirve hasta 10 minutos; la firma de
los bytes no valida el archivo entero; el borrado de habitaciones desde el
cliente deja objetos huérfanos; y nada se ha probado con la API de Storage ni
con las tablas de Storage reales de Supabase.

**Pendiente** (cada punto con su autorización o decisión)
1. Revisar los commits locales y decidir si se publica la rama.
2. La versión de `sharp` (0.35.5).
3. La validación real de la 4.2 en un proyecto aislado (D2,
   `docs/SUPABASE_VALIDATION.md`), con sus requisitos previos: publicar la
   rama, demostrar la aprobación del Environment, adaptar la guarda y
   escribir los casos de Storage de la api-suite.
4. La Server Action con `bodySizeLimit`, la interfaz, y el borrado de
   habitaciones por el servidor.
5. La documentación de los runs 23 y 24, perdida con el stash.
6. Sin cambios: los PR #26 y #27, la congelación de D3, el Environment, la
   limpieza de `roomly-validation-3`, el E2 con la Fase 4 y el runtime de
   Next.js con la clave real.

---

## 2026-10-21 — Sesión 59: R8, publicación de la documentación y prueba de la protección del Environment (run 22) (Fase 4 EN CURSO; protección de aprobación NO demostrada; PR #26 y #27 sin fusionar)

**Contexto**
- Tras la sesión 58, el propietario autorizó por separado:
  - las correcciones de la revisión del diff, y el commit local `eedcadb`;
  - el push;
  - una investigación de solo lectura de la anomalía de las aprobaciones del
    run 21;
  - una única prueba controlada, el run 22.

**Publicación** (verificado directamente)
- Push normal, sin force, de los siete commits locales (`750f280` a
  `eedcadb`). Con `git ls-remote`, la rama remota estaba en `a8e5028` antes y
  quedó en `eedcadb0f98914b7512fa2d3f1faa53688d39c30` después.
- No se publicó ninguna otra rama: el PR #26 sigue en `179972c` y `master`, en
  `7818a15`.
- La CI #68 (`pull_request`, sobre `eedcadb`) terminó en `success`, según la
  API.

**Investigación de solo lectura (antes del run 22)**
- **Verificado directamente:**
  - los ocho jobs del workflow declaran `environment: roomly-validation-3`
    como texto fijo. Ningún secret se usa fuera de esos jobs, y la primera
    conexión a Supabase es el tercer paso de `guard`;
  - el repositorio es público y de una cuenta personal;
  - solo hay deployments en `roomly-validation-2` y `roomly-validation-3`,
    31 en cada uno, y ninguno de los 62 pasó nunca por un estado de espera;
  - los deployments del run 21 usan exactamente `roomly-validation-3`;
  - `/approvals` y `/pending_deployments` del run 21 dan `[]`, como las
    aprobaciones del run 20.
- **Sin poder leer:** el proxy de esta sesión bloquea las rutas de
  Environments (configuración, ramas y reglas de protección), de permisos de
  colaboradores y de permisos de Actions. No es una respuesta de GitHub, así
  que no prueba que las reglas existan ni que no existan.

**Run 22** (`39677301625`, `eedcadb`, rama `claude/phase4-r8-upgrade-tool`;
2026-10-21, de las 21:15:32 a las 21:15:42 UTC; lanzado por Claude con el
conector, con autorización para una única ejecución)
- **Entradas, con dos confirmaciones incorrectas a propósito:**
  `confirm_project=prueba-proteccion-no-conectar`,
  `apply_migrations=false`, `run_e2e_real=false`, `phase4_upgrade=none` y
  `confirm_phase4_upgrade=prueba-proteccion`.
- **Comprobaciones previas:**
  - rama y SHA, local y remoto, en `eedcadb`, con el árbol limpio;
  - el workflow, idéntico al de `a8e5028`;
  - ningún run activo ni en cola;
  - en local, sin red, los dos primeros pasos de `guard` fallan con estas
    entradas.
- **Observado** (API y log del job `guard`, `119490383165`):
  - `guard` se creó a las 21:15:34 y empezó a las 21:15:36, **sin esperar
    aprobación**;
  - el deployment `7237488734` pasó de `in_progress` a `failure` sin ningún
    estado de espera;
  - `/approvals` y `/pending_deployments` dan `[]`, consultados cuando
    `guard` ya había terminado;
  - el checkout, en verde; «Entradas compatibles» en `failure`, con «ERROR:
    confirm_phase4_upgrade solo se admite con phase4_upgrade=apply» y
    «RESULTADO: … NO ejecutada (nada aplicado)»;
  - **omitidos:** el paso de confirmación del proyecto y el de secrets y
    conexión;
  - el paso que falló no recibe ninguna variable de Supabase, y el log no
    tiene ninguna línea `guard:` ni de `psql`;
  - los otros siete jobs, `skipped`;
  - ninguna migración, ningún E2E, ninguna conexión a Supabase y ningún dato
    tocado.
- **Conclusión:** la protección de aprobación del Environment **no está
  demostrada y se considera ineficaz** hasta que una prueba posterior muestre
  un job realmente pendiente de aprobación. Lo que frenó el run fueron las
  barreras del propio workflow.
- **Causa: desconocida.** Hipótesis abiertas, ninguna confirmada:
  - la regla de revisores, sin guardar o no activa;
  - una regla en otro Environment de nombre parecido;
  - el bypass de administradores;
  - un cambio no observado.

  No se puede afirmar ninguna, porque la configuración real no se ha podido
  leer.

**Problemas encontrados**
- La pausa de aprobación prevista en D4 sigue sin funcionar (arriba).
- La política de red de este entorno bloquea `docs.github.com`, así que los
  nombres de la interfaz de GitHub no se han podido contrastar con la
  documentación actual.

**Qué se hizo**
- `docs/SUPABASE_VALIDATION.md`:
  - un estado nuevo en la cabecera;
  - la sección «Resultado: run 22, prueba de la protección del Environment»;
  - notas de actualización en la causa de la anomalía del run 21 y en el
    primer pendiente posterior al run 21.
- Esta entrada.
- Sin commit ni push. Sin cambios en el código, el workflow, los secrets, el
  Environment ni Supabase.

**Pendiente**
1. **Configuración:** que el propietario revise y, si hace falta, corrija
   `roomly-validation-3` en Settings → Environments, compruebe que se
   mantiene al recargar y comunique los valores.
2. **Prueba posterior:** con su autorización y las mismas entradas inocuas.
   Solo cierra la incidencia si el run queda en espera, con `guard` pendiente
   de revisión y sin ningún paso ejecutado. Después, el propietario la
   rechaza.
3. **Cualquier otro run** contra `roomly-validation-3`: hasta entonces, sin
   contar con una pausa de aprobación.
4. **Sin cambios respecto a la sesión 58:** la limpieza en Supabase, el E2
   con la Fase 4, el runtime de Next.js con la clave real y los merges de los
   PR #26 y #27.
5. **Commit y push de esta documentación:** cada uno, con su autorización.

---

## 2026-10-21 — Sesión 58: R8, `apply` real (run 21) y su documentación (Fase 4 EN CURSO; las tres migraciones aplicadas en `roomly-validation-3`; PR #26 y #27 sin fusionar)

**Contexto**
- Tras la sesión 57 quedaban las decisiones del propietario y las
  precondiciones del `apply`.
- En esta sesión, por orden:
  - las decisiones D1–D8;
  - la auditoría final, de solo lectura, y las confirmaciones del
    propietario;
  - la autorización del `apply` y el run 21, que lanzó el propietario;
  - la auditoría posterior, de solo lectura;
  - esta documentación, autorizada solo en local y sin commit.

**Decisiones del propietario D1–D8** (2026-10-19, 23:59 UTC, que en hora
peninsular es el 20 de octubre; no autorizaban el `apply`):
- **D1, licencia y atribución de los barrios:** aceptada la opción A para el
  proyecto de validación.
  - La ficha de datos.gob.es del conjunto `BarcelonaCiutat_Barris.json`
    (Ajuntament de Barcelona, Open Data BCN) declara CC BY 4.0.
  - Condiciones:
    - mantener la atribución, la identificación del conjunto, el enlace a la
      fuente y el enlace a CC BY 4.0;
    - indicar que los datos se han adaptado a ROOMLY, cuando corresponda;
    - no sugerir que el Ayuntamiento avala ROOMLY;
    - antes del lanzamiento público, confirmar la atribución donde se
      muestren los datos.
  - La ficha prueba la licencia declarada. No se ha vuelto a descargar ni a
    comparar el archivo original.
- **D2, sin una vía de reversión sencilla:** riesgo residual aceptado.
  - Solo para `roomly-validation-3`, como proyecto desechable y sin datos que
    conservar.
  - No se extiende a producción ni permite improvisar recuperaciones.
  - No se repite el `apply` automáticamente. Un timeout, una cancelación o la
    falta de la línea `RESULTADO:` no demuestran un rollback.
- **D3, congelación:** las tres migraciones, los seis archivos fijados y el
  preflight congelado no cambian hasta revisar el resultado y decidir el
  siguiente paso del PR #26. Esta decisión no fusiona el PR #26.
- **D4, Environment, opción B:**
  - ramas limitadas a `claude/phase4-r8-upgrade-tool`, sin `master`;
  - aprobación explícita del propietario antes de los jobs protegidos, con
    «Prevent self-review» desactivado. Es una pausa deliberada, no una
    revisión independiente;
  - la configura el propietario. Si GitHub no lo permite, se para.
- **D5, revisión del log:**
  - el propietario lanza, confirma el SHA, observa y decide;
  - Claude lee el log de R8, lo compara con la documentación, clasifica el
    resultado y prepara la documentación;
  - no se declara un éxito por el estado general del workflow.
- **D6, *Configure* de Netlify:** no hace falta ahora. Es no bloqueante según
  los permisos declarados.
- **D7, claves:** volver a copiar `SUPABASE_VALIDATION_ANON_KEY` y
  `SUPABASE_VALIDATION_SERVICE_ROLE_KEY` desde el panel de
  `roomly-validation-3`, a mano y sin mostrar los valores.
- **D8, SHA previsto:** `a8e5028`, sin publicar los seis commits locales de
  documentación.

**Auditoría final y confirmaciones** (2026-10-20 y 2026-10-21)
- **Comprobado directamente por Claude** (2026-10-21, 00:25 UTC, justo antes
  del lanzamiento):
  - la rama remota en `a8e5028`, con la CI de ese commit en verde (3/3);
  - ninguna ejecución activa ni en cola;
  - las tres migraciones previstas y los seis archivos fijados con su
    SHA-256;
  - la frase de confirmación;
  - los ocho jobs con el Environment `roomly-validation-3`;
  - los seis commits locales, sin publicar.
- **Que Claude no podía comprobar:** las reglas del Environment, porque la
  API devuelve HTTP 403.
- **Confirmado por el propietario** (2026-10-21, de las 00:21 a las 00:22
  UTC, en respuestas a preguntas cerradas):
  - D4, aplicada como se pidió;
  - D7, hecha: las dos claves, del mismo proyecto y del tipo esperado;
  - Supabase: proyecto activo, registro cerrado, 0 usuarios, nada que
    conservar y la URL Configuration sin cambios;
  - el aislamiento revisado y su disponibilidad.

**Autorización y lanzamiento**
- El propietario autorizó expresamente el `apply` (2026-10-21, 00:24 UTC),
  con:
  - las entradas exactas y las aprobaciones en orden;
  - la orden de parar si Claude no podía garantizar las pausas.
- **Claude no lo lanzó:** no podía garantizar las pausas (HTTP 403). Le pidió
  al propietario que lo lanzara desde Actions, que comprobara que el run se
  quedaba esperando y que lo cancelara si `guard` empezaba sin pedir
  aprobación.
- **El propietario lanzó el run 21.** Claude lo supo cuando ya había
  terminado: el siguiente mensaje del propietario (00:33 UTC) traía las
  líneas de la api-suite.

**Run 21** (`39521485133`, sobre `a8e50289991b508fcdc121918b96ad13ae4e557d`;
2026-10-21, de las 00:28:02 a las 00:32:40 UTC, un intento)
- **Del log y de la API** (verificado directamente; los logs se leyeron el
  2026-10-21 con `get_job_logs`):
  - **Entradas:** el paso de R8 recibió `PHASE4_UPGRADE: apply`,
    `APPLY_MIGRATIONS: false`, `RUN_E2E_REAL: false` y la frase de
    confirmación. La confirmación del proyecto pasó en la guarda.
  - **`guard`:** destino verificado como `roomly-validation-3`.
  - **R8:**
    - los SHA-256, verificados;
    - el cuerpo común, `0c9cadd0597a…`, el mismo que en el run 20;
    - la primera pasada llegó hasta `== R8 · rollback hecho`, seguida de
      «ensayo limpio»;
    - la segunda llegó hasta `== R8 · commit hecho`;
    - «RESULTADO: apply correcto: las 3 migraciones de la Fase 4 aplicadas y
      P0–P6 superadas antes del COMMIT»;
    - sin WARNING, ERROR ni FALLO. Las cuatro líneas `tail: … Broken pipe`
      son el ruido ya conocido.
  - **Migraciones aplicadas:** `20261013120000` (4.0), `20261015120000` (4.1)
    y `20261016120000` (R1).
  - **`preflight`:** «RESULTADO: P0–P6 superadas», con los 73 barrios, las
    restricciones de la 4.1, 44 políticas, 13 triggers y 11 funciones.
  - **`sql-suite`:**
    - los 18 archivos, cada uno revertido;
    - 651 líneas `ok -` (como `test:db` en local) y ninguna `not ok`;
    - «sin roomly_test, sin políticas temporales, sin usuarios de test»;
    - «RESULTADO: suite SQL completa en Supabase real…».
  - **`api-suite`:** «Tests 62 passed (62)». RO1–RO9 corren por primera vez
    contra la 4.1.
  - **`auth-redirects`:** 16 líneas `ok` (AU3a–g y AU5a–i) y «RESULTADO:
    AU3/AU5 (sin sesión) superados».
  - **`migrate` y `e2e-real`:** `skipped`. **El E2 no está validado con la
    Fase 4.**
  - **`npm ci`:** «9 high severity vulnerabilities», sin relación con R8.
- **Anomalía: no hubo ninguna aprobación del Environment.**
  - **Verificado por la API:**
    - `/approvals` responde `[]`;
    - los jobs empiezan 2–3 s después de crearse, como en el run 20;
    - los deployments no pasan por ningún estado de espera.
  - **Inferencia:** no se aplicó ninguna regla de *required reviewers*. D4 no
    fue efectiva, aunque se había confirmado aplicada.
  - **Causa:** sin determinar. La configuración no se puede leer por la API
    (HTTP 403).
  - **Impacto:** no hubo la parada prevista antes del `COMMIT`. Después se
    comprobó que el run ejecutó el SHA revisado y el mismo cuerpo SQL.
- **Inferencias:**
  - las dos claves corresponden al proyecto: la api-suite usa las dos y pasó
    62/62;
  - el teardown de la api-suite no falló: Vitest lo contaría como un fallo
    del archivo;
  - un segundo `apply` no aplicaría nada: así está diseñado y lo prueba el
    selftest local, no un run real.
- **Pendiente de verificar:** la limpieza. Falta comprobar 0 usuarios y las
  tablas vacías, salvo `neighborhoods` (73), `cities` (9) y `universities`
  (7). No hay una inspección independiente.

**Estado de los PR** (comprobado directamente el 2026-10-21, en la auditoría
posterior):
- PR #26: abierto, head `179972c`, base `master`, `mergeable_state=clean`,
  CI en verde y sin revisiones;
- PR #27: en borrador, head `a8e5028`, base la rama del PR #26, `clean`, CI en
  verde y sin revisiones;
- ninguno aprobado ni fusionado.

**Problemas encontrados**
- Las aprobaciones del Environment no fueron efectivas (arriba). El control
  falló, aunque el contenido aplicado era el revisado.

**Decisiones técnicas (de documentación)**
- En `docs/SUPABASE_VALIDATION.md`, la descripción general de la herramienta
  quedaba bajo el título «Run 20». Ahora tiene un título propio
  («Funcionamiento, pruebas y precondiciones»), para no quedar bajo el run 21.
  No cambia su texto.
- Los textos que decían que el `apply` no se había ejecutado se conservan,
  con una nota de actualización. Solo se reescribieron las líneas de estado
  (cabeceras, títulos y filas de las tablas de resultados).

**Qué se hizo (documentación, solo en local y sin commit)**
- `docs/SUPABASE_VALIDATION.md`:
  - el estado de la cabecera;
  - la sección «Resultado: run 21, `apply` de R8 (Fase 4)» y la subsección
    «Run 21: `apply` real»;
  - las filas de la matriz;
  - las notas en el aviso de la Fase 4, el run 20 y las incertidumbres;
  - «Pendientes después del run 21» y el Procedimiento.
- `docs/TESTING.md`: las filas de Supabase real, el bloque «Fase 4 en
  Supabase real: run 21» y las notas de la 4.0, la 4.1 y R8.
- `docs/ROADMAP.md`: la 4.0 y la 4.1, validadas en real en el run 21; R8, con
  los runs 20 y 21, D1–D8 y sus pendientes.
- `CLAUDE.md`: el estado de la Fase 4 y de R8, y el párrafo de Testing.
- Tras la revisión del diff, con autorización aparte:
  - `docs/SECURITY.md` y `docs/DATABASE.md`: una nota de actualización junto
    a cada «Sin validar en Supabase real (R8)» de la 4.0 y la 4.1. La
    afirmación histórica de la Fase 3.1 en `docs/DATABASE.md` no cambia;
  - el SHA de `master` (`7818a15`) se comprobó en la referencia remota con
    `git ls-remote`, en modo lectura;
  - la fecha de D1–D8 se escribe igual en todos los documentos: 2026-10-19,
    23:59 UTC (el 20 en hora peninsular).
- Sin cambios en el código ejecutable, las migraciones ni los archivos
  fijados (D3).
- Ninguna operación externa: solo lecturas de la API y de los logs de GitHub,
  y `git ls-remote`. Ni workflows, ni Supabase, ni el Environment, ni push.

**Pendiente**
1. **Aprobaciones del Environment:** revisarlas, solo mirando, y decidir
   antes de cualquier otro run.
2. **Limpieza:** la comprobación independiente en el panel de Supabase.
3. **E2 con la Fase 4:** con su autorización.
4. **Runtime de Next.js con la clave real:** en staging.
5. **PR #26 y #27:** la revisión y el merge. La congelación de D3 sigue
   vigente.
6. **Commit y push:** el commit de esta documentación y el push de ese commit
   y de los seis commits locales, cada uno con su autorización.
7. **Aparte, sin relación con R8:** el aviso de `npm audit`.
- **Siguiente etapa:** las decisiones del propietario sobre el Environment y
  la limpieza, y después sobre los PR.

---

## 2026-10-19 — Sesión 57: R8, auditoría de permisos de la app de Netlify en GitHub (Fase 4 EN CURSO; PR #26 y #27 sin fusionar; `apply` NO autorizado)

**Contexto**
- Quedaba pendiente si la app de Netlify, que aparece entre las apps con
  acceso a `roomly`, puede escribir en el código o administrar el
  repositorio.
- Auditoría de solo lectura. Las rutas de instalaciones de la API no son
  accesibles desde el entorno de Claude: `user/installations` está bloqueada
  y `repos/…/installation` devuelve 401, porque exige un token de la app.

**Observado directamente por la API**
- Los *check runs* de Netlify llevan adjunto un objeto `app` (app `Netlify`,
  de la organización `netlify`, actualizada el 2025-07-17). Se leyeron en los
  del head del PR #26. Sus permisos declarados:

  | Permiso | Nivel declarado |
  |---|---|
  | `contents` | `read` |
  | `metadata` | `read` |
  | `checks` | `write` |
  | `statuses` | `write` |
  | `pull_requests` | `write` |
  | `issues` | `write` |
  | `emails` | `read` |

- No declara permisos de workflows, administración, secrets, Environments ni
  Actions, ni un permiso explícito de deployments.
- La app ha publicado checks, estados y comentarios en `roomly`; lo más
  reciente, en el PR #26, el 2026-10-16 a las 19:58 UTC.

**Comunicado por el propietario** (revisión de accesos, sesión 56)
- Netlify aparece entre las apps con acceso al repositorio.

**Inferencia**
- Sin `contents: write` ni permiso de workflows, ese conjunto declarado no le
  da las capacidades necesarias para modificar el código ni los workflows.
- Los permisos de escritura que declara (checks, estados, issues y pull
  requests) sirven para publicar resultados, comentar y editar PR; no son
  escritura de código.

**Sin verificar en la instalación**
- Si la instalación cubre todos los repositorios o solo algunos.
- Quién instaló o autorizó la app.
- Si hay solicitudes de permisos nuevos pendientes.
- La lista exacta de permisos concedidos a la instalación.
- Que la API no permita ver la instalación no demuestra que falten permisos.

**Resultado**
- App de Netlify: **no bloqueante según los permisos declarados y la
  comprobación actual; alcance y configuración efectivos de la instalación no
  verificados directamente.** No es una garantía permanente.

**Qué se hizo**
- Documentado en `docs/SUPABASE_VALIDATION.md` («Incertidumbres antes de
  ejecutar», R8) y en esta entrada. Los registros del run 20, de Netlify, de
  Vercel, de Auth y usuarios, de los secrets y de Lovable no cambian.
- Ninguna acción externa: ni workflows, ni Supabase, ni cambios de permisos o
  de configuración.

**Pendiente**
- Opcional y de bajo riesgo: revisar la página *Configure* de la instalación
  de Netlify (alcance de repositorios, quién la instaló, permisos pendientes).
- Justo antes de cualquier ejecución futura:
  - que no haya ejecuciones activas ni en cola, y que la cabeza de la rama
    sea el commit revisado;
  - que el proyecto siga activo, el registro siga cerrado y siga habiendo 0
    usuarios;
  - que ningún despliegue ni entorno local use las credenciales de
    `roomly-validation-3`.
- Decisiones del propietario:
  - mantener las reglas actuales del Environment o añadir controles;
  - la licencia y la atribución de los barrios;
  - aceptar expresamente que no hay una vía de reversión sencilla para el
    `apply`;
  - congelar las migraciones del PR #26;
  - quién revisará y documentará el log del `apply`.
- El `apply`, con su autorización aparte; el push de los commits locales; y
  el merge de los PR #26 y #27.
- **Siguiente etapa:** cerrar las decisiones y las precondiciones pendientes
  de R8.

---

## 2026-10-19 — Sesión 56: R8, revisión de secrets, accesos de GitHub y Lovable (Fase 4 EN CURSO; PR #26 y #27 sin fusionar; `apply` NO autorizado)

**Contexto**
- Precondiciones del `apply`: los secrets del Environment, los posibles
  duplicados, los accesos al repositorio y sus protecciones.
- Desde el entorno de Claude, las rutas de la API de Environments, secrets y
  variables devuelven HTTP 403 a través del proxy. El propietario hizo las
  comprobaciones en el panel de GitHub, con la guía de Claude.

**Observado por el propietario** («verificado por el propietario»)
- Los cinco secrets requeridos (`SUPABASE_VALIDATION_PROJECT_REF`,
  `_DB_URL`, `_URL`, `_ANON_KEY` y `_SERVICE_ROLE_KEY`) están en el
  Environment `roomly-validation-3`, junto con `E2E_EMAIL_TEMPLATE` y
  `E2E_MAILBOX_CONFIG`, todos actualizados «last week».
- No hay secrets ni variables a nivel de repositorio, así que no hay
  duplicados, y no hay secrets de organización aplicables.
- El Environment no tiene reglas de ramas ni required reviewers. Es la
  configuración observada, no una prueba de que esos controles sobren.
- El único colaborador es el propietario; no hay invitaciones pendientes ni
  deploy keys. No hay protecciones de rama ni rulesets.
- Apps con acceso: Claude (con escritura; esta sesión solo publica con
  autorización expresa), Netlify y `lovable.dev`.
- Lovable:
  - la app `lovable.dev` tenía acceso a todos los repositorios, con
    *Contents: read and write*;
  - había un proyecto de Lovable conectado a `roomly`, sin Supabase
    conectado y sin publicar;
  - el propietario desinstaló o suspendió la app en GitHub;
  - Lovable no aparece autorizado en la organización de Supabase.

**Comprobado por Claude**
- Los cinco nombres coinciden con los del workflow y `docs/ENVIRONMENT.md`.
- Log del run 20: los cinco aparecen como `***` en la guarda, que comprobó el
  formato del ref, la URL y la conexión de BD frente a ese ref y la marca. De
  `_ANON_KEY` y `_SERVICE_ROLE_KEY` solo comprueba que no estén vacías. El log
  no indica el ámbito de cada valor.
- CI #67: `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` llegan
  vacías al build, así que no hay secrets de repositorio con esos nombres.
- API de GitHub: el repositorio es de una cuenta personal
  (`owner.type = User`); `master` y las ramas de los PR #26 y #27 no tienen
  protección ni rulesets.
- En el repositorio no hay ramas, commits ni autores de Lovable.

**Inferencia**
- Ningún secret se ha actualizado después del run 20, así que los valores
  actuales son los que usó ese run.

**Sin poder verificar**
- Que `_ANON_KEY` y `_SERVICE_ROLE_KEY` correspondan al proyecto: solo lo
  prueba la api-suite, después del COMMIT del `apply`.
- La desinstalación o suspensión de Lovable: Claude no la ha visto. Una app
  suspendida se puede reactivar.

**Resultado**
- GitHub (secrets, accesos y protecciones): verificado por el propietario.
- Lovable: sin acceso a `roomly` según la comprobación del propietario; no
  bloqueante según el estado comunicado. Hay que repetir la comprobación
  antes de cualquier `apply` si recupera el acceso.
- Permisos de la app de Netlify: **pendiente**, ni bloqueante ni no
  bloqueante.

**Qué se hizo**
- Documentado en `docs/SUPABASE_VALIDATION.md` («Incertidumbres antes de
  ejecutar», R8) y en esta entrada. Las secciones del run 20, de Netlify, de
  Vercel y de Auth no cambian.
- Ninguna acción externa: ni workflows, ni Supabase, ni cambios en GitHub,
  Netlify, Vercel o Lovable por parte de Claude.

**Pendiente**
- Los permisos efectivos de la app de Netlify en GitHub y quién los
  concedió.
- Justo antes de cualquier ejecución futura:
  - que no haya ejecuciones activas ni en cola;
  - que la cabeza de la rama sea el commit revisado, porque no hay protección
    de rama;
  - que el proyecto siga activo, el registro siga cerrado y siga habiendo 0
    usuarios;
  - que ningún despliegue conectado use `roomly-validation-3`: Netlify,
    Vercel, previews, Lovable y entornos locales.
- Decisiones del propietario:
  - mantener el Environment sin reglas de ramas ni required reviewers, o
    añadir controles;
  - la licencia y la atribución del conjunto oficial de barrios;
  - la ausencia de una vía de reversión sencilla para las migraciones;
  - congelar las migraciones del PR #26 para R8;
  - quién revisará el log del `apply` y documentará su resultado.
- El `apply`, con su autorización aparte; el push de los commits locales; y
  el merge de los PR #26 y #27.
- **Siguiente comprobación recomendada:** los permisos efectivos de la app
  de Netlify en GitHub.

---

## 2026-10-19 — Sesión 55: R8, revisión manual de Auth y usuarios de Supabase (Fase 4 EN CURSO; PR #26 y #27 sin fusionar; `apply` NO autorizado)

**Contexto**
- Precondición del `apply`: identidad, estado, Auth, usuarios, URL
  Configuration e integraciones de `roomly-validation-3`.
- Claude no tiene acceso a Supabase. Preparó una checklist de solo lectura y
  el propietario la hizo en el panel el 2026-10-19.

**Observado por el propietario** (panel de Supabase; «verificado por el
propietario»)
- Identidad y estado: un único proyecto de validación llamado
  `roomly-validation-3`, activo, en el plan Free y en la región de
  Frankfurt. Su referencia coincide con la del registro privado del
  propietario.
- Auth:
  - el registro público de usuarios nuevos está desactivado y los accesos
    anónimos también;
  - el único proveedor habilitado es Email. Es un ajuste distinto del
    registro: permite iniciar sesión por email, no registrarse;
  - no hay hooks, proveedores de terceros ni SSO;
  - el correo sale por el SMTP sandbox de Mailtrap.
- Usuarios: **0**. No hay ninguno que clasificar ni limpiar.
- URL Configuration: Site URL `http://localhost:3000` y una única Redirect
  URL permitida, `http://localhost:3000/callback`.
- Integraciones: ninguna configurada en el proyecto. No dice nada de
  servicios externos sin inspeccionar.

**Contrastado por Claude**
- En el log del run 20, la guarda aceptó la marca `roomly-validation-3` en
  la base de datos a la que apuntan los secrets (sesión 52). Prueba la marca,
  no por sí sola que sea el proyecto del panel: la coincidencia de la
  referencia la comprobó el propietario.

**Inferencia, no ejecutada**
- La configuración observada es compatible con las suites que corren después
  del `apply`: la api-suite crea sus usuarios con service_role sin necesitar
  el registro abierto, y AU2 comprueba esa lista de redirecciones.
- Desde el run 19 no se ha ejecutado ninguna suite.

**Resultado**
- Auth y usuarios de `roomly-validation-3`: **verificado por el propietario**
  a fecha de 2026-10-19. Las precondiciones de R8 siguen sin estar cerradas.

**Qué se hizo**
- Documentado en `docs/SUPABASE_VALIDATION.md` («Incertidumbres antes de
  ejecutar», R8) y en esta entrada. Las conclusiones del run 20, de Netlify y
  de Vercel no cambian.
- Ninguna acción externa: ni workflows, ni Supabase, ni cambios de
  configuración.

**Pendiente** (nada se da por resuelto por inferencia)
- GitHub:
  - los cinco secrets del Environment (declarados por el propietario el
    2026-10-18, no verificados por Claude);
  - posibles duplicados en el repositorio u organización, incluidos los
    `NEXT_PUBLIC_SUPABASE_*` de `ci.yml`;
  - las reglas del Environment y los permisos de escritura.
- Los colaboradores, las invitaciones y las deploy keys.
- Justo antes de cualquier ejecución futura:
  - que no haya ejecuciones activas ni en cola;
  - que el proyecto siga activo, el registro siga cerrado y siga habiendo 0
    usuarios;
  - volver a revisar el aislamiento de Netlify, Vercel, las previews y los
    entornos locales.
- Decisiones del propietario:
  - la licencia y la atribución del conjunto oficial de barrios;
  - la ausencia de una vía de reversión sencilla para las migraciones;
  - congelar las migraciones del PR #26 y los controles del Environment;
  - quién revisará el log del `apply` y documentará su resultado.
- El `apply`, con su autorización aparte; el push de los commits locales; y
  el merge de los PR #26 y #27.
- **Siguiente comprobación recomendada:** los secrets del Environment de
  GitHub y sus posibles duplicados, solo con nombres y fechas, sin valores.

---

## 2026-10-19 — Sesión 54: R8, comprobación de aislamiento en Vercel (Fase 4 EN CURSO; PR #26 y #27 sin fusionar; `apply` NO autorizado)

**Contexto**
- Precondición de aislamiento del `apply`: si algún proyecto, despliegue o
  integración de Vercel usa variables de Supabase que apunten a
  `roomly-validation-3`.
- Claude no tiene acceso a Vercel: no hay conector (`ListConnectors` sin
  resultados), ni CLI, ni credenciales en el entorno. El panel de Vercel no se
  ha inspeccionado.

**Comunicado por el propietario**
- Vercel no aparece en *Installed GitHub Apps* ni en *Authorized OAuth Apps*
  de su cuenta de GitHub.
- No recuerda haber creado una cuenta de Vercel.

**Comprobado por Claude**
- En el repositorio:
  - no hay configuración de Vercel (`vercel.json`, `.vercel`, dependencias
    `@vercel/*` ni menciones en los workflows) ni URLs de Supabase en el
    código;
  - `lib/env.ts` exige `NEXT_PUBLIC_SUPABASE_URL` y
    `NEXT_PUBLIC_SUPABASE_ANON_KEY`, sin valores por defecto;
  - la documentación presenta Vercel como hosting previsto, no como algo
    configurado.
- En la API de GitHub:
  - ningún deployment, estado, check ni comentario de Vercel. Los
    deployments son solo de los Environments `roomly-validation-2` y
    `roomly-validation-3`, y el único bot que comenta es `netlify[bot]`;
  - las rutas de GitHub Apps instaladas y de webhooks del repositorio no son
    accesibles desde el entorno de Claude (403 del proxy).

**Inferencia**
- No hay evidencia actual de que el repositorio esté conectado a Vercel
  mediante la cuenta de GitHub examinada.

**Sin poder verificar**
- No se ha accedido al panel de Vercel.
- No se descartan una cuenta independiente, un despliegue manual con la CLI
  ni un tercero que despliegue el repositorio (público) desde su propia
  cuenta. Que la app de GitHub no aparezca no demuestra que no haya
  despliegues de esos tipos.

**Resultado**
- Vercel: **no bloqueante según la comprobación actual.** **No está
  verificado.** Hay que revisar esta clasificación antes de cualquier `apply`
  si aparece una integración o un despliegue nuevos.

**Qué se hizo**
- Documentado en `docs/SUPABASE_VALIDATION.md` («Incertidumbres antes de
  ejecutar», R8) y en esta entrada. Las conclusiones del run 20 y de Netlify
  no cambian.
- Ninguna acción externa: ni workflows, ni Supabase, ni Vercel, ni Netlify.

**Pendiente** (nada de esto se da por resuelto por analogía con Netlify o
Vercel)
- Supabase: que el proyecto sea el correcto y esté activo; el estado de Auth,
  el registro de usuarios, los usuarios existentes, las URL de redirección y
  las integraciones.
- GitHub:
  - los cinco secrets requeridos en el Environment (declarados por el
    propietario el 2026-10-18, no verificados por Claude);
  - posibles duplicados a nivel de repositorio u organización, incluidos los
    `NEXT_PUBLIC_SUPABASE_*` de `ci.yml`;
  - las reglas del Environment y los permisos de escritura.
- Los colaboradores, las invitaciones y las deploy keys.
- Que no haya ejecuciones activas ni en cola durante la ventana del `apply`.
- Que ninguna preview ni despliegue use `roomly-validation-3`: volver a
  confirmarlo justo antes del `apply`.
- Decisiones del propietario:
  - la licencia y la atribución del conjunto oficial de barrios;
  - el reconocimiento expreso de que no hay una vía de reversión sencilla
    para el `apply`;
  - congelar las migraciones del PR #26 y los controles del Environment;
  - quién revisará y documentará el log del `apply`.
- El `apply`, con su autorización aparte; el push de los commits locales; y
  el merge de los PR #26 y #27.
- **Siguiente precondición recomendada:** revisar a mano el Auth y los
  usuarios existentes de `roomly-validation-3`.

---

## 2026-10-19 — Sesión 53: R8, comprobación manual de Netlify (Fase 4 EN CURSO; PR #26 y #27 sin fusionar; `apply` NO autorizado)

**Contexto**
- Precondición de aislamiento del `apply`: a qué proyecto de Supabase se
  conectan los Deploy Previews de Netlify.
- Claude no tiene acceso a Netlify: no hay conector (`ListConnectors` sin
  resultados), ni CLI, ni credenciales en el entorno. El propietario hizo la
  comprobación en el panel, con la guía de Claude, y le comunicó el
  resultado.

**Observado por el propietario** (panel de Netlify, sitio
`lovely-tulumba-009360`)
- Las variables de entorno del proyecto están vacías, en todos los
  contextos.
- No hay extensiones instaladas ni asociadas.
- Las variables compartidas del equipo no están disponibles en el plan
  actual. Es información comunicada, no una inspección independiente.
- Rama de producción `master`; Branch deploys, solo `master`; Deploy
  Previews, para los PR contra `master`.

**Comprobado por Claude**
- En el repositorio:
  - no hay URLs de Supabase en el código, ni `netlify.toml`, ni archivos
    `.env` que Next.js cargue en el build. `.env.example` no se carga
    automáticamente;
  - `lib/env.ts` exige `NEXT_PUBLIC_SUPABASE_URL` y
    `NEXT_PUBLIC_SUPABASE_ANON_KEY`, sin valores por defecto.
- En la API de GitHub: estados `deploy-preview` de ese sitio en los PR
  #20–#26.

**Inferencia**
- Con la configuración observada, los previews no tienen un destino de
  Supabase configurado. Las peticiones que necesitan esas variables fallan en
  la validación del entorno (`getPublicEnv()`, también desde `proxy.ts`)
  antes de llegar a ningún proyecto.
- El build no las necesita, así que un preview puede salir «ready»
  igualmente.

**Resultado**
- Netlify: **no bloqueante según la comprobación actual.** No es una
  garantía permanente ni una validación de Vercel.

**Qué se hizo**
- Documentado en `docs/SUPABASE_VALIDATION.md` («Incertidumbres antes de
  ejecutar», R8) y en esta entrada. Ninguna acción externa: ni workflows, ni
  Supabase, ni cambios en Netlify.

**Pendiente**
- Antes del `apply`: volver a comprobar que las variables de Netlify siguen
  ausentes, porque se siguen construyendo previews para cada PR contra
  `master`.
- Sin comprobar:
  - Vercel;
  - el Auth, los usuarios y las URL de redirección de `roomly-validation-3`;
  - los secrets del repositorio, incluidos los `NEXT_PUBLIC_SUPABASE_*` de
    `ci.yml`;
  - los colaboradores y los permisos de escritura. Según la API, no hay
    protección de rama ni rulesets.
- Decisiones del propietario: la licencia del dataset de barrios, la falta
  de una vía de reversión tras el `apply`, congelar las migraciones del PR
  #26 y los controles del Environment.
- El `apply`, con su autorización aparte; el push de los commits locales; y
  el merge de los PR #26 y #27.

---

## 2026-10-19 — Sesión 52: R8, log del run 20 leído (Fase 4 EN CURSO; PR #26 y #27 sin fusionar; `apply` NO autorizado)

**Contexto**
- Después de la sesión 51 (push de `a8e5028`, solo documentación), en el
  chat y sin cambios en el repositorio:
  - una revisión de solo lectura de las precondiciones del `apply`;
  - una guía manual para comprobarlas en los paneles de GitHub, Supabase,
    Netlify y Vercel.
- El propietario pidió «hazlo tú y ejecuta». La orden era ambigua y el
  `apply` es irreversible, así que Claude preguntó qué ejecutar. El
  propietario eligió **documentar el log del run 20**, con un commit local y
  sin push.

**Qué se hizo**
- Leído el log del run 20 con el conector de GitHub (`get_job_logs`), jobs
  «Guarda de destino» (`117819202723`) y «R8 — …» (`117819232941`). El
  2026-10-18, `gh api` no seguía la redirección al almacenamiento de logs.
- Documentado en `docs/SUPABASE_VALIDATION.md` (R8: «Run 20», «Lo que no se
  había podido probar en local» y «Procedimiento») y en esta entrada.
- No se lanzó ningún workflow ni se conectó con Supabase, Netlify ni Vercel.

**Lo que muestra el log**
- Guarda: entradas válidas para `dry_run` y destino verificado como
  `roomly-validation-3`.
- Paso de R8, en orden:
  - SHA-256 verificados y flujo construido antes de conectar, con el cuerpo
    común `0c9cadd0597a…`;
  - la guarda F1;
  - `ok - R8-MSG`;
  - el preflight congelado, P0–P6 en `ok` (37 políticas);
  - `ok - R8-BASE`;
  - las tres migraciones;
  - el preflight vigente, P0–P6 en `ok` (73 barrios, 44 políticas);
  - `ok - R8-MSG`;
  - `== R8 · rollback hecho` y «RESULTADO: dry_run correcto».
- PostgreSQL 17.11. Ninguna línea `WARNING:`, `ERROR:` ni `FALLO` en el paso.
- Lo que la sesión 51 infería del éxito del paso, ahora consta en el log.

**Observaciones**
- En los dos preflights, las líneas informativas `P1 info`, `P2 info` y
  `P5 info`, esperadas.
- Seis líneas `tail: … Broken pipe` al construir el flujo. En
  `concat_verified`, `head -c` deja de leer cuando tiene sus bytes y `tail`
  recibe EPIPE; `cmp` compara la salida de `head`, así que la comprobación no
  se ve afectada. Es ruido en el log. Se podría silenciar o comparar con
  desplazamiento; no se ha tocado el código.

**Pendiente** (del informe de precondiciones, solo en el chat; nada de esto
está comprobado)
- Netlify: según los estados de GitHub, el sitio `lovely-tulumba-009360`
  publicó Deploy Previews en los PR #20–#26, todos contra `master`. No se
  sabe a qué proyecto de Supabase se conectan.
- Vercel, el Auth y los usuarios de Supabase, sus URL de redirección, los
  secrets del repositorio (incluidos los `NEXT_PUBLIC_SUPABASE_*` de
  `ci.yml`) y los colaboradores: los comprueba el propietario en sus paneles.
- Según la API, ni `master` ni las ramas de los PR #26 y #27 tienen
  protección ni rulesets.
- Decisiones del propietario: la licencia del dataset de barrios, la falta
  de una vía de reversión tras el `apply`, congelar las migraciones del PR
  #26 y los controles del Environment.
- El `apply`, con su autorización aparte, y el merge de los PR #26 y #27.

---

## 2026-10-18/19 — Sesión 51: R8, `dry_run` real (run 20) y su documentación (Fase 4 EN CURSO; PR #26 y #27 sin fusionar; `apply` NO autorizado)

**Contexto**
- Cerrada la revisión estática de M1/L1 (sesión 50, HEAD `1543718`), el
  propietario completó los prerrequisitos del `dry_run` por los paneles
  privados (no observables desde el entorno de Claude) y autorizó
  **expresamente** lanzar el `dry_run` («lánzalo tú»).
- Comprobaciones del propietario el 2026-10-18 (vía capturas que él revisó):
  - formulario de Actions desde `claude/phase4-r8-upgrade-tool`: las cinco
    entradas presentes, `phase4_upgrade` con `dry_run`;
  - Environment `roomly-validation-3`: «No restriction», sin required
    reviewers, los cinco secretos presentes en el Environment;
  - Supabase: el proyecto estaba **en pausa**; lo reactivó (Restore) y quedó
    activo; registro público de Auth **desactivado**;
  - Netlify: **no comprobado** (se procedió sin verificarlo; el `dry_run` no
    escribe, pero queda pendiente antes del `apply`).

**Qué se hizo**
- **Lanzado el `dry_run`** vía API (`mcp__github__actions_run_trigger`), con
  `confirm_project=roomly-validation-3`, `apply_migrations=false`,
  `run_e2e_real=false`, `phase4_upgrade=dry_run`, `confirm_phase4_upgrade`
  vacío, sobre `claude/phase4-r8-upgrade-tool` (head_sha `1543718`).
- **Run 20** (id `39176175018`, workflow_dispatch): `completed/success`,
  ~23 s. URL:
  https://github.com/tackiie416/roomly/actions/runs/39176175018
- **Documentado** en `docs/SUPABASE_VALIDATION.md` (sección R8: subsección
  «Run 20», ajuste de «Lo que no se había podido probar en local»,
  «Incertidumbres» y «Procedimiento») y en esta entrada, distinguiendo
  niveles de evidencia.

**Niveles de evidencia del run 20**
- **Demostrado por el estado del workflow/jobs (observado vía API):** `guard`
  `success` (conectó al proyecto reactivado y aceptó su marca
  `roomly-validation-3`); `phase4-upgrade` `success` (la transacción que
  termina en ROLLBACK); `migrate`, `preflight`, `sql-suite`, `api-suite`,
  `auth-redirects` y `e2e-real` `skipped`.
- **Respaldado por líneas del log:** **nada.** El log no se pudo obtener
  desde el entorno de Claude (redirección a hosts externos, confirmada por
  dos vías; las anotaciones del check-run solo traen avisos genéricos de
  GitHub —Node 20, ubuntu-latest—). Las líneas internas (`dry_run correcto`,
  `ok - R8-MSG` ×2, `ok - R8-BASE`, `ok - P6:` ×2, sin WARNING/ERROR) **no se
  han observado**; se leen en la UI.
- **Inferido del código, no observado:** el paso de R8 solo es `success` por
  el camino «dry_run correcto», que exige que pasen esas comprobaciones y el
  ROLLBACK. Por la lógica de fallo cerrado (verificada en local y con
  mutaciones), el éxito del paso implica que pasaron; es inferencia, no
  lectura del log.

**Lo que el run 20 NO valida (explícito)**
- `dry_run` **no equivale** a haber aplicado las migraciones: la transacción
  se revierte, el proyecto sigue en el estado de la Fase 3, no se escribió
  nada.
- El **`apply` no se ha autorizado ni ejecutado**.
- Las suites omitidas (`preflight` como job, suite SQL, api-suite, AU3/AU5,
  E2) quedaron `skipped`: **no validadas** por este run. (El preflight vigente
  P0–P6 sí corre dentro de la transacción del `dry_run`, pero los jobs
  posteriores no.)
- El runtime completo de Next.js con la clave real sigue sin validar.

**Problemas / discrepancias**: ninguna. HEAD `1543718` sin cambios; árbol
limpio; el run 20 es sobre ese mismo SHA.

**Límites de evidencia**
- El log del run no es legible desde el entorno de Claude; el detalle textual
  depende de leerlo en la UI de GitHub.
- La configuración del Environment y el formulario de Actions los verificó el
  propietario, no Claude (la API de Environments da 403 por el proxy).
- Netlify sin comprobar.

**Pendiente**
- Decidir si se autoriza el `apply` (autorización aparte), con su propia
  checklist (incluida la comprobación de Netlify).
- Nota operativa: el proyecto quedó reactivado; si no se usa, el propietario
  puede volver a pausarlo.
- El merge de los PR #26 y #27.

---

## 2026-10-18 — Sesión 50: R8, tercera ronda de correcciones (M1 y L1), solo en local (Fase 4 EN CURSO; PR #26 y #27 sin fusionar)

**Contexto**
- **Tercera revisión de seguridad del PR #27** (solo lectura, sobre
  `3e4cdee`):
  - un hallazgo medio, M1: el validador compartido solo rechazaba los
    meta-comandos de psql al principio de la línea, y psql los ejecuta en
    cualquier posición (comprobado en local con `\echo`,
    `\set ON_ERROR_STOP 0` y `\!`). No era explotable con los seis archivos
    fijados, que no contienen ninguno;
  - un hallazgo bajo, L1: una línea `ERROR:` con psql terminado en 0 no hacía
    fallar la pasada.
- **El propietario autoriza** corregir solo M1 y L1, con pruebas, en un
  commit nuevo. No autoriza workflows manuales, conexiones con Supabase,
  migraciones remotas, merges, el `dry_run` ni el `apply`.
- **Estado de Git al empezar:** rama `claude/phase4-r8-upgrade-tool`, HEAD
  `3e4cdee`, igual que `origin`, árbol limpio.

**Qué se hizo**
- **M1** (`tests/supabase/sql-suite-lib.sh`, el validador que usan la suite
  SQL remota y R8):
  - se rechaza toda barra invertida fuera de cadenas, identificadores
    `"..."`, comentarios `--` y cuerpos `$$`. En SQL no tiene otro uso, y
    dentro de esos contextos psql la trata como texto (comprobado en local);
  - como la regla depende de reconocer bien esos contextos, se rechaza
    también lo ambiguo:
    - `\'` dentro de una cadena: con `standard_conforming_strings`
      desactivado, no cerraría la cadena;
    - **`$$` pegado a un nombre:** para psql, `x$$` es un identificador, no el
      principio de un cuerpo `$$`. Lo encontré al revisar los contextos, y lo
      comprobé en local: el validador anterior aceptaba
      `select 1 as x$$; commit; select 2 as y$$;` (un `COMMIT` oculto), y psql
      ejecuta lo que hay entre los dos;
  - límite documentado: no analiza la interpolación de variables de psql
    (`:nombre`). Los seis archivos de R8 no tienen ninguna.
  - Los 20 archivos de `tests/db` y los seis del flujo de R8 siguen pasando.
- **L1** (`tests/supabase/phase4-upgrade.sh`, `run_pass`):
  - con psql terminado en 0, una línea que empiece por `ERROR:` hace fallar
    la pasada con el código 1: incierto con `COMMIT`, y «ensayo FALLIDO» en
    la primera pasada;
  - no se usa el código 2, porque «NO VÁLIDO» afirma que el `COMMIT` se
    ejecutó, y un `COMMIT` sobre una transacción abortada es un `ROLLBACK`;
  - la búsqueda está anclada al principio de la línea: las filas de
    resultados empiezan por un espacio, y los avisos, por `NOTICE`.
  - El mensaje «NO CONFIRMADO» dice ahora «falló, mostró un ERROR o no llegó
    al final».
- **Pruebas:**
  - **`sql-suite-selftest`, de 78 a 89 comprobaciones** (sección D3):
    - 9 entradas rechazadas antes de conectar: `\connect`,
      `\set ON_ERROR_STOP 0`, `\!` y `\gset` a mitad de línea; un
      meta-comando tras una cadena, un identificador y un cuerpo `$$`; y dos
      con `$$` pegado a un nombre;
    - `\'` dentro de una cadena, con su motivo propio, porque el validador
      anterior también lo rechazaba, pero como «cadena sin cerrar»;
    - un control: las barras invertidas de comentarios, cadenas,
      identificadores y cuerpos `$$` se aceptan y se ejecutan, y ninguna como
      meta-comando (un `\echo` ejecutado aparecería en el log).
  - **Selftest de R8, de 67 a 76 comprobaciones:**
    - G: meta-comandos a mitad de línea en una migración, el preflight
      vigente y R8-BASE, y `$$` pegado a un nombre, todos con el SHA-256 al
      día y rechazados sin llamar a psql. Además, el control de las barras
      invertidas legítimas, que llega a la guarda;
    - O: el psql envoltorio, con un gancho nuevo, antepone
      `\set ON_ERROR_STOP 0` e inserta `select 1 / 0;` justo antes del final.
      - Con `COMMIT` da «NO CONFIRMADO… incierto», y en local la huella no
        cambia: ese `COMMIT` fue un `ROLLBACK`.
      - En el ensayo, «ensayo FALLIDO».
      - El control, con «ERROR:» dentro de un aviso y de un resultado, da
        «apply correcto»;
    - R: los registros nuevos, en su clase.
  - **`validation-infra`:** 1 prueba nueva. La comprobación de `ERROR:` va
    entre el código de salida y la línea final, y su rama devuelve 1.
  - Ninguna aserción existente se ha quitado.
- **Documentación:** `docs/SUPABASE_VALIDATION.md` (el validador de la suite
  y de R8, la condición nueva de una pasada, la fila «NO CONFIRMADO», lo
  probado en local, las mutaciones y la CI #65), `docs/TESTING.md`,
  `docs/ROADMAP.md` (R8) y esta entrada.
- **No se ha ejecutado ningún workflow manual** ni se ha conectado con
  Supabase. Todo se probó contra el PostgreSQL 16 local.

**Resultados** (en local, PostgreSQL 16)
- `sql-suite-selftest` 89/89 y `phase4-upgrade-selftest` 76/76.
- `test:infra` en verde: guarda 28, `sql-suite-selftest` 89,
  `preflight-selftest` 69, `migration-upgrade-selftest` 26 y
  `phase4-upgrade-selftest` 76.
- `test:db` 651/651, sin cambios. `npm run test` 1069/1069 (1 nuevo).
- `lint`, `typecheck`, `format:check`, `git diff --check` y `bash -n` de los
  cuatro scripts modificados, sin errores. `shellcheck` no está instalado.
- **Contra el código de `3e4cdee`:** `sql-suite-selftest` falla en 10 (D3) y
  el de R8, en 9: los casos nuevos.
- **Mutaciones: 6/6 detectadas**, sobre copias en el scratchpad:
  - sin la regla de la barra invertida, sin la de `\'`, sin la de `$$` pegado
    a un nombre;
  - sin la comprobación de `ERROR:`, con su rama devolviendo 2, y con la
    búsqueda sin anclar (la detecta el control de falsos positivos).

**Límites**
- Los de las sesiones 47–49 siguen: PostgreSQL 17, un rol no superusuario, el
  Session pooler, el estado real de `roomly-validation-3`, el Environment,
  las entradas nuevas desde una rama y las señales de Actions.
- El validador no analiza la interpolación de variables de psql.
- `\'` y `$$` pegado a un nombre se rechazan aunque, con la configuración
  habitual, serían inofensivos: es la opción conservadora.
- Los logs de la CI siguen sin poder leerse desde el entorno de Claude.

**Pendiente**
- La CI del PR #27 con este commit.
- La decisión del propietario sobre las comprobaciones manuales, el
  `dry_run` y después el `apply`, cada uno con su autorización.
- La licencia del dataset y el merge de los PR #26 y #27.

---

## 2026-10-17/18 — Sesión 49: R8, segunda ronda de correcciones (B1–B5) de la herramienta, solo en local (Fase 4 EN CURSO; PR #26 y #27 sin fusionar)

**Contexto**
- **Segunda revisión de seguridad del PR #27** (solo lectura, sobre
  `2278cf7`): sin hallazgos críticos, altos ni medios, y cinco bajos (B1–B5).
  Además, una frase de `docs/SUPABASE_VALIDATION.md` podía leerse como si
  las 45 comprobaciones estuvieran verificadas en CI.
- **El propietario autoriza** corregirlos, con pruebas, en un commit nuevo de
  la misma rama. No autoriza workflows manuales, conexiones con Supabase,
  migraciones remotas, merges ni el `dry_run`.
- **Estado de Git al empezar:** rama `claude/phase4-r8-upgrade-tool`, HEAD
  `2278cf7` (PR #27, draft), árbol limpio, igual que `origin`.

**Qué se hizo** (`tests/supabase/phase4-upgrade.sh`)
- **B1, el flujo se construye entero antes de conectar:**
  - cada archivo fijado se copia a un directorio temporal, y su SHA-256 se
    vuelve a comprobar sobre la copia (se conservan las comprobaciones
    anteriores);
  - `roomly_sql_transform` sobre cada copia, y se rechazan además los bloques
    `begin;`/`rollback;`;
  - un cuerpo común y un archivo por pasada (cabecera + cuerpo + final),
    comprobados byte a byte por `concat_verified`, con un único `ROLLBACK` o
    `COMMIT`, en la penúltima línea;
  - psql lee ese archivo (`<archivo`): ya no hay un generador que pueda
    fallar a mitad y seguir enviando el `COMMIT`. En bash, `set -e` no actúa
    dentro de `stream | psql || status=$?`, comprobado en local;
  - en `dry_run` no se construye el archivo con `COMMIT`.
- **Marca de final:** una pasada solo vale si psql llega a
  `== R8 · <final> hecho`, que solo imprime si el `ROLLBACK` o el `COMMIT`
  terminaron bien. Sin ella, la pasada con `COMMIT` da «incierto». «NO VÁLIDO»
  queda reservado al caso en que el `COMMIT` se ejecutó.
- **B3, señales:** traps de HUP, INT y TERM con la etapa.
  - Durante la pasada con `COMMIT`: «apply INTERRUMPIDO… incierto».
  - Antes: «INTERRUMPIDO… nada confirmado».
  - Sale con 128 + el número de la señal.
- **B4, mensajes:** los de resultado incierto y NO VÁLIDO dicen que no se repita
  `apply` y remiten a «Recuperación».
- **Documentación** (`docs/SUPABASE_VALIDATION.md`):
  - el paso del flujo y la tabla de resultados, incluido el log sin
    `RESULTADO:`;
  - **«Recuperación»** (B3–B4):
    - las interrupciones: que falte la línea no demuestra un `ROLLBACK`, y la
      sesión del servidor puede seguir viva;
    - `dry_run`, la validación normal con `phase4_upgrade=none` (que lanza las
      suites si el preflight pasa) y `apply`, que no sirve para investigar;
    - el orden para investigar;
  - **«Cambiar el SHA-256 del preflight vigente»** (B5): revisar el diff, el
    comando del validador (probado en local), cambiar solo la línea
    `PHASE4_FINAL_PREFLIGHT`, pruebas y nueva revisión del diff;
  - **CI:** se separan las 67 comprobaciones locales del verde de la CI #64
    (sobre `2278cf7`, versión de 45), cuyo log no se pudo leer.
  - También `docs/TESTING.md`, `docs/ROADMAP.md` (R8) y esta entrada.
- **Selftest** (de 45 a 67 comprobaciones; ninguna aserción quitada):
  - G: un `sha256sum` envoltorio retira el preflight vigente o le añade
    `commit;` a una migración justo después de comprobarlo;
  - G: `commit;`, un bloque `begin;`/`rollback;` o `\connect` con el SHA-256
    al día; un `cat` que omite una parte; un `commit;` dentro de `$$`. Todo
    rechazado sin llamar a psql;
  - N: un psql envoltorio retira archivos entre las pasadas (la segunda
    sigue completa), o corta la entrada antes del `COMMIT` o del `ROLLBACK`;
  - V: «apply NO VÁLIDO» con un WARNING o un aviso que falta solo en la
    segunda pasada, y el `COMMIT` ejecutado (73 barrios);
  - S: SIGINT durante la pasada con `COMMIT` y SIGTERM durante el ensayo, al
    grupo de procesos;
  - R: una sola línea `RESULTADO:` por caso, la de su clase.
- **`validation-infra`:** 4 pruebas nuevas (B1, B2, B3, y las secciones de la
  documentación que cita el script). Dos existentes adaptadas a la nueva
  estructura, con aserciones equivalentes o más estrictas: ningún
  `cat "$ROOT/…"`, y el orden cabecera, cuerpo y final.
- **No se ha ejecutado ningún workflow manual** ni se ha conectado con
  Supabase. Todo se probó contra el PostgreSQL 16 local.

**Problemas encontrados** (en mis propias pruebas, corregidos)
- **SIGINT en segundo plano:** un proceso lanzado en segundo plano desde un
  script no interactivo arranca con SIGINT ignorado, y bash no deja capturar
  una señal ignorada al arrancar. El primer diseño del caso S no habría
  probado nada. El selftest lanza la herramienta con
  `env --default-signal=INT`, comprobado en local. En Actions, el paso
  arranca el script en primer plano. No verificado.
- **Aserción demasiado amplia en V2:** `! logged … 'WARNING'` encontraba la
  palabra en el propio mensaje de NO VÁLIDO. Ahora busca `WARNING: ` (las
  líneas del servidor).
- **El código de salida 1** en una copia de diagnóstico venía de su trap de
  salida modificado. El selftest real termina con 0. Los archivos de PGID ya
  no terminan en `.log` y no entran en el recuento del caso K.

**Resultados** (en local, PostgreSQL 16)
- `phase4-upgrade-selftest` 67/67, y los logs de G, N, V, S y R revisados en
  una copia.
- `test:infra` en verde: guarda 28, `sql-suite-selftest` 78,
  `preflight-selftest` 69, `migration-upgrade-selftest` 26 y
  `phase4-upgrade-selftest` 67.
- `test:db` 651/651, sin cambios. `npm run test` 1068/1068 (4 nuevos).
- `lint`, `typecheck`, `format:check`, `git diff --check` y `bash -n` de los
  dos scripts, sin errores. `shellcheck` no está instalado en el entorno.
- **Mutaciones: 12/12 detectadas**, sobre copias en el scratchpad.
- **El selftest nuevo contra el script de `2278cf7`** falla en 16 de 67
  comprobaciones, las de los casos nuevos.

**Límites** (no se han podido probar)
- Los de las sesiones 47 y 48 siguen: PostgreSQL 17, un rol no superusuario,
  el Session pooler, el estado real de `roomly-validation-3`, el
  Environment y las entradas nuevas desde una rama.
- Qué señales envía GitHub Actions al cancelar un job o agotar
  `timeout-minutes`, y con qué margen. Un SIGKILL no deja línea `RESULTADO:`.
- La pérdida de conexión durante el `COMMIT` se sigue simulando terminando el
  propio backend.
- Los logs de la CI siguen sin poder leerse desde el entorno de Claude.

**Pendiente**
- La CI del PR #27 con este commit.
- La decisión del propietario sobre el `dry_run` y después el `apply`, cada
  uno con su autorización.
- La licencia del dataset y el merge de los PR #26 y #27.

---

## 2026-10-17 — Sesión 48: R8, correcciones de la revisión de seguridad de la herramienta, solo en local (Fase 4 EN CURSO; PR #26 y #27 sin fusionar)

**Contexto**
- **Revisión de seguridad del PR #27** (solo lectura, sesión anterior): sin
  hallazgos críticos y cuatro menores. El propietario autoriza corregirlos,
  con pruebas, en un commit nuevo de la misma rama. No autoriza workflows,
  conexiones con Supabase, migraciones remotas ni merges.
- **Estado de Git al empezar:** rama `claude/phase4-r8-upgrade-tool`, HEAD
  `9dd333d` (PR #27, draft, sobre el PR #26), árbol limpio.

**Qué se hizo** (`tests/supabase/phase4-upgrade.sh`, con sus pruebas)
1. **Entrega de WARNING:**
   - `set local client_min_messages = notice` justo después del `begin`. En
     local, con `client_min_messages = error` en la base de datos, un WARNING
     anterior al `set local` no llegaba a psql;
   - `R8-MSG`, al empezar y antes del `ROLLBACK` o el `COMMIT`: falla si el
     valor no es `notice`. Así una migración que lo suba se detecta;
   - `EXPECTED_NOTICES`: cada pasada tiene que mostrar, en orden y como
     líneas NOTICE del servidor, `R8-MSG`, el `P6` del preflight congelado,
     `R8-BASE`, el `P6` del vigente y `R8-MSG`. Si falta alguno, la pasada
     falla aunque psql termine bien. Los WARNING siguen haciendo fallar.
2. **Mensajes de la pasada con `COMMIT`:**
   - un fallo ya no dice «nada aplicado» ni «se ha revertido». Dice «apply NO
     CONFIRMADO… incierto», el código de salida de psql y que se compruebe el
     estado con el preflight vigente antes de repetir;
   - con WARNING o sin los avisos, pero con psql terminado bien: «apply NO
     VÁLIDO», porque el `COMMIT` sí se ejecutó;
   - la primera pasada dice «nada confirmado»: no envía `COMMIT`, y todo su
     contenido está fijado por SHA-256.
3. **SHA-256 del preflight vigente:** `PHASE4_FINAL_PREFLIGHT`, comprobado
   antes de conectar junto con los otros cinco archivos, y aparte del
   preflight congelado. Cómo actualizarlo: comentario en el script y
   `docs/SUPABASE_VALIDATION.md`.
4. **`timeout-minutes: 20`** en el job `phase4-upgrade`.
- **Selftest** (`phase4-upgrade-selftest.sh`, de 31 a 45 comprobaciones):
  - un psql falso en el `PATH`, con su control: demuestra que las entradas
    rechazadas y los SHA-256 distintos no llegan a llamar a psql;
  - G: el preflight vigente cambiado se rechaza antes de conectar;
  - I: el caso existente vuelve a fijar el SHA-256 de su preflight cambiado;
  - J: el WARNING con `client_min_messages = error` en la base de datos, el
    `dry_run` limpio en esa misma base de datos, y una migración que sube
    `client_min_messages` (`FALLO R8-MSG`);
  - L: sin el `P6` del vigente, la pasada falla;
  - M: un error solo en la segunda pasada (una secuencia distingue las
    pasadas) y la conexión perdida durante el `COMMIT` (un trigger diferido
    termina su propio backend). Los dos dan «NO CONFIRMADO… incierto».
- **`validation-infra`:** 4 pruebas nuevas (preflight vigente fijado,
  `client_min_messages` y avisos, mensajes de la pasada con `COMMIT`,
  `timeout-minutes: 20` en el job correcto). Ninguna aserción existente se ha
  quitado.
- **Documentación:** `docs/SUPABASE_VALIDATION.md` (pasos, resultados y qué
  hacer con un resultado incierto, el selftest y sus límites),
  `docs/TESTING.md`, `docs/ROADMAP.md` (R8) y esta entrada.
- **No se ha ejecutado ningún workflow** ni se ha conectado con ningún
  proyecto Supabase. Todo se probó contra el PostgreSQL 16 local.

**Problemas encontrados** (en mis propias pruebas, corregidos)
- **`repin` del selftest reescribía dos SHA-256:** su patrón
  `preflight.sql <hash>"` coincidía también con
  `phase3-baseline-preflight.sql <hash>"`. Los casos I y L fallaban porque el
  script rechazaba el árbol antes de conectar (fallo cerrado, no un falso
  verde). Ahora el nombre va precedido de `"` o `/`, y `repin` aborta si no
  encuentra exactamente una entrada.

**Resultados** (en local, PostgreSQL 16)
- `phase4-upgrade-selftest` 45/45. Logs de L, M y J revisados en una copia en
  el scratchpad: cada caso falla por el motivo esperado.
- `test:infra` en verde: guarda 28, `sql-suite-selftest` 78,
  `preflight-selftest` 69, `migration-upgrade-selftest` 26 y
  `phase4-upgrade-selftest` 45.
- `test:db` 651/651, sin cambios. `npm run test` 1064/1064 (4 nuevos).
- `lint`, `typecheck`, `format:check`, `git diff --check` y `bash -n` de los
  dos scripts, sin errores. `shellcheck` no está instalado en el entorno.
- **Mutaciones de las correcciones: 5/5 detectadas**, sobre copias en el
  scratchpad: sin `set local client_min_messages`, sin comprobar los avisos,
  el mensaje antiguo, el preflight vigente sin SHA-256 y sin el `R8-MSG`
  final.

**Límites** (no se han podido probar)
- Los de la sesión 47 siguen: PostgreSQL 17, un rol no superusuario, el
  Session pooler, el estado real de `roomly-validation-3`, el Environment y
  las entradas nuevas desde una rama.
- La pérdida de conexión durante el `COMMIT` se simula terminando el propio
  backend. No es un corte de red ni del pooler.
- Que `R8-MSG` y los avisos de éxito lleguen a través del pooler de Supabase:
  lo mostrará el `dry_run`.

**Pendiente**
- La CI del PR #27 con este commit.
- La decisión del propietario sobre el `dry_run` y después el `apply`, cada
  uno con su autorización.
- La licencia del dataset y el merge de los PR #26 y #27.

---

## 2026-10-17 — Sesión 47: R8, herramienta de actualización de la Fase 4, solo en local (Fase 4 EN CURSO; PR #26 sin fusionar)

**Contexto**
- **Decisiones del propietario:**
  - R8 antes de decidir el merge del PR #26;
  - todavía no se actualiza `roomly-validation-3` ni se crea
    `roomly-validation-4`;
  - la licencia sigue pendiente de verificación oficial;
  - autoriza el código de la herramienta y sus pruebas, pero no ejecutar
    workflows ni conectar con Supabase.
- **Estado de Git al empezar:**
  - PR #26 abierto, HEAD `179972c`, base `master` = `7818a15`, CI #62 en
    verde;
  - árbol limpio.
  - Rama nueva `claude/phase4-r8-upgrade-tool` sobre `179972c`, para revisar
    la herramienta aparte del PR #26.
- **Discrepancia:** la tarea nombraba la segunda migración como
  `20261015120000_rooms_status_transitions.sql`, que no existe. El archivo
  real es `20261015120000_rooms_integrity_publication.sql`
  (`rooms_status_transitions` es el test `tests/db/17`). La herramienta fija el
  real.

**Qué se hizo**
- **`tests/supabase/phase4-upgrade.sh`** (`dry_run`, `apply` y
  `--check-inputs`):
  - entradas: `apply_migrations` y `run_e2e_real` deben ser `false`, y `apply`
    exige `confirm_phase4_upgrade` = `aplicar-fase4-en-roomly-validation-3`;
  - SHA-256 fijados de las tres migraciones y de los dos archivos de estado de
    partida, sin conectar;
  - la guarda F1 de siempre;
  - una sola sesión y transacción (`lock_timeout` de 10 s), con este orden:
    - el preflight congelado de la Fase 3;
    - `R8-BASE`;
    - las tres migraciones;
    - el preflight vigente;
    - `ROLLBACK` o `COMMIT`.
  - Salida filtrada (`roomly_sql_filter_output`), sin la conexión.
- **`apply` en dos pasadas:** un WARNING de Postgres no es un error y solo se
  ve al leer la salida. La primera pasada termina en `ROLLBACK` y debe salir
  limpia; solo entonces se repite con `COMMIT`.
- **`tests/supabase/phase3-baseline-preflight.sql`:** copia exacta de
  `f2c12c9:tests/supabase/preflight.sql`, el que pasó en el run 19 (blob
  `7155e796…`).
- **`tests/supabase/phase4-upgrade-baseline.sql`** (`R8-BASE`, solo lectura):
  - ningún objeto de la 4.1 (restricciones, clave única, GRANT por columnas);
  - 0 habitaciones, direcciones, imágenes y barrios;
  - 9 ciudades y 7 universidades;
  - sin usuarios de prueba ni `roomly_test`;
  - tablas del rol que conecta.
- **Workflow:**
  - entradas `phase4_upgrade` (`none`, `dry_run`, `apply`; por defecto `none`)
    y `confirm_phase4_upgrade`;
  - la guarda las valida antes de leer secrets;
  - job `phase4-upgrade`, solo con `PROJECT_REF` y `DB_URL`;
  - con `dry_run` no corren el preflight ni las suites, y `migrate` y el E2
    quedan excluidos de la actualización.
  - Etiquetas corregidas, solo texto: «Suite SQL tests/db, todos los
    archivos» y la api-suite con CRA, SVC y GC.
- **`tests/supabase/phase4-upgrade-selftest.sh`** (31 comprobaciones), en
  `test:infra` y en la CI (`db-security`).
- **`validation-infra`:** 8 pruebas nuevas, y dos existentes adaptadas al
  nuevo job (el orden de jobs y los `needs` del preflight). El selftest nuevo
  entra en la lista de los que usan la marca anterior como caso negativo.
- **Documentación:** `docs/SUPABASE_VALIDATION.md` (entradas, job, selftest,
  herramienta, límites, incertidumbres y procedimiento),
  `docs/TESTING.md`, `docs/ROADMAP.md` (R8), `CLAUDE.md` y esta entrada.
- **No se ha ejecutado ningún workflow** ni se ha conectado con ningún
  proyecto Supabase.

**Problemas encontrados** (en mis propias pruebas, corregidos)
- **El primer selftest era inválido:** `clone` se llamaba dentro de `$(...)`,
  el contador no sobrevivía y todos los casos usaban la misma base de datos.
  Ahora `clone` asigna una variable global y aborta si no puede crear la
  base de datos.
- **El caso K buscaba en todo el directorio de trabajo:** encontraba la
  plantilla `postgresql://` en las copias del árbol de los casos G–J. Ahora
  busca solo en las salidas (`*.log`) y nombra el archivo si encuentra algo.
- **Mutaciones mal formadas:**
  - la primera ronda usaba `sed -E` con patrones de BRE, y `||` vacío
    reescribía todas las líneas; se rehízo con sustituciones literales;
  - T12 y T13 dejaban un error de sintaxis (`true || \` seguido de `|| die`).
  - Se corrigieron, y el runner comprueba ahora `bash -n` antes de contar una
    mutación como detectada.

**Resultados** (en local, PostgreSQL 16)
- `phase4-upgrade-selftest` 31/31.
- `test:infra` en verde: guarda 28, `sql-suite-selftest` 78,
  `preflight-selftest` 69, `migration-upgrade-selftest` 26 y
  `phase4-upgrade-selftest` 31.
- `test:db` 651/651, sin cambios. `npm run test` 1060/1060 (8 nuevos).
- `lint`, `typecheck`, `format:check`, `git diff --check` y `bash -n` de los
  dos scripts, sin errores. `shellcheck` no está instalado en el entorno.
- **Mutaciones de la herramienta: 14/14 detectadas**, todas sintácticamente
  válidas y detectadas por la comprobación que corresponde:
  - `dry_run` que confirma, sin SHA-256, sin el preflight congelado, sin
    R8-BASE;
  - `apply` en una pasada, sin comprobar entradas, sin el preflight vigente,
    sin la guarda;
  - que imprime la conexión, sin `ON_ERROR_STOP`, WARNING que no falla;
  - confirmación laxa, E2 permitido y migraciones que confirman a mitad.

**Límites** (no se han podido probar)
- Supabase real y PostgreSQL 17: el selftest usa un rol superusuario, así que
  no reproduce los avisos de privilegios de un rol como el de Supabase.
- El Session pooler, que debe mantener la sesión durante la transacción.
- El estado real de `roomly-validation-3`.
- Las reglas del Environment (ramas permitidas, revisores): la API no es
  accesible desde el entorno.
- Si `workflow_dispatch` acepta entradas nuevas definidas solo en una rama.
  Los runs 13 y 15 prueban que usa la definición de jobs de la rama, pero
  no sus entradas.

**Pendiente**
- Revisión de la herramienta (PR aparte) y decisión del propietario sobre
  cada `dry_run` o `apply`.
- La licencia del dataset, sin verificar en una fuente oficial.
- El merge del PR #26, después de R8.

---

## 2026-10-16 — Sesión 46: R1, carga de los barrios oficiales de Barcelona (Fase 4 EN CURSO; 4.1 implementada, PR #26 sin fusionar)

**Contexto**
- **Estado de Git y del PR al empezar:**
  - rama `claude/phase4-1-rooms-integrity`, HEAD `4cda7f4`, árbol limpio;
  - PR #26 abierto, sin conflictos, CI #61 en verde, base `master` =
    `7818a15`.
- **El archivo:**
  - el propietario lo indicó en `tmp/BarcelonaCiutat_Barris.json`, pero esa
    ruta no existía en el contenedor, ni en ninguna rama remota, ni como
    adjunto del PR;
  - el dominio de Open Data BCN seguía rechazado por el proxy (403). Se
    informó y se paró dos veces sin inventar nada;
  - después, el propietario lo subió a la sesión; se copió al scratchpad
    (sha256 `038ccc3e…07990`) y no se versiona.

**Verificación del archivo**
- JSON válido: un array de 73 objetos con los mismos 6 campos
  (`codi_districte`, `nom_districte`, `codi_barri`, `nom_barri`,
  `geometria_etrs89`, `geometria_wgs84`). Sin metadatos de licencia ni de
  versión.
- **Son barrios:**
  - 73 `codi_barri` distintos, `01`–`73` sin huecos;
  - repartidos en los 10 districtes: 4, 6, 8, 3, 6, 5, 11, 13, 7 y 10;
  - geometrías `POLYGON`/`MULTIPOLYGON` cerradas, que suman 101,70 km² y caen
    dentro del término municipal;
  - no son distritos (10) ni áreas estadísticas.
- **Nombres:** en catalán y en NFC, sin espacios sobrantes. Fuera de
  `[A-Za-z0-9]` solo aparecen el espacio, el apóstrofo, la coma, el guion y
  `à ç é í ò ó`.
- **Licencia:** CC BY 4.0, como indicó el propietario. No se ha podido
  comprobar en el portal, que sigue bloqueado.

**Qué se hizo**
- **Migración de datos** `20261016120000_barcelona_neighborhoods.sql`:
  - un único bloque `do` con los 73 barrios (código, slug y nombre);
  - crea Barcelona con los valores del seed si no existe;
  - se detiene sin escribir si Barcelona tiene barrios que no coinciden
    exactamente con uno oficial (`neighborhoods_r1_precheck:`);
  - inserta con `on conflict (city_id, slug) do nothing`, y al terminar
    comprueba que están los 73;
  - sin coordenadas ni distrito, y sin cambios de esquema, políticas,
    triggers, funciones ni permisos.
- **Slug:** se deriva del nombre (minúsculas, sin acentos y `-` entre
  tramos). Los 73 son distintos.
- **Seed:** las ciudades se insertan con `on conflict (slug) do nothing`, y
  la cabecera explica el orden.
- **Tests:**
  - `tests/db/18_neighborhoods_catalog.sql` (22), nuevo;
  - P1 del preflight, con la huella y 4 mutaciones;
  - `migration-upgrade-selftest`:
    - el barrio de los datos anteriores pasa a ser uno oficial;
    - la carga rechazada, la carga repetida, UP10 y la instalación limpia,
      con y sin seed;
  - 5 pruebas en `validation-infra`;
  - el mensaje de RO en la api-suite (sin ejecutar).
- **Documentación:**
  - `docs/DATABASE.md`, con la fuente, la atribución, la licencia, el
    contenido verificado, el orden y la idempotencia;
  - `docs/SECURITY.md`, `docs/TESTING.md` y `docs/ROADMAP.md`;
  - `CLAUDE.md`: la línea de R1 decía que faltaba la carga, y se añade la
    opción A de R7;
  - `docs/SUPABASE_VALIDATION.md`, en la parte vigente:
    - la suite 01–18 (651);
    - el preflight P1 y P4 de la 4.1 y R1;
    - los recuentos de los selftests;
    - el aviso de la Fase 4 (un run actual fallaría ya en P1);
    - RO6 con el GRANT;
    - una sección de R8.
  - Los resultados de los runs 13–19 no se tocan.

**Decisiones técnicas** (para revisar)
- **Barrios de más en Barcelona:** la carga se detiene, aunque no
  contradigan ningún oficial, para no mezclar barrios oficiales con otros ni
  dejar duplicados. No borra ni transforma nada.
- **Sin columna para el código oficial** (`codi_barri`): queda en la
  migración para trazar cada fila. Guardarlo sería un cambio de esquema que
  la 4.1 no necesita.
- **La migración crea Barcelona:** así la carga funciona sin seed, como en un
  despliegue que solo aplica migraciones.
- **`tests/db/18` no exige «solo 73»:** en local quedan barrios sintéticos
  de otras pruebas. Lo exigen P1 y el selftest.

**Resultados** (en local, con el PostgreSQL 16 del entorno)
- `test:db` 651/651 (antes 629): el `18` con 22 aserciones.
- `test:infra` en verde:
  - guarda 28;
  - `sql-suite-selftest` 78/78 («651 = 651», 18 archivos, con el runner
    real);
  - `preflight-selftest` 69/69 (61 mutaciones);
  - `migration-upgrade-selftest` con 26 líneas `ok`.
- `npm run test` 1052/1052. `lint`, `typecheck`, `format:check` y
  `git diff --check`: ver el final de la sesión, antes del commit.
- **Mutaciones**, sobre copias en el scratchpad: 10/10 de R1 detectadas.
- La comprobación de que las 73 filas de la migración coinciden con el
  archivo se hizo con un script del scratchpad; el archivo no se versiona.

**Observaciones** (sin cambios)
- Los formularios de preferencias muestran todos los barrios de la ciudad:
  Barcelona pasa de 0 a 73 opciones, ordenadas por nombre (con artículo:
  «el Raval», «la Barceloneta»…).
- Un admin activo puede escribir `neighborhoods` desde el cliente (Fase 0).
- La atribución CC BY 4.0 en la interfaz es una decisión de producto
  pendiente.

**Pendiente**
- CI del PR #26, y su revisión y merge (decide el propietario).
- **R8:** sin validación real. `roomly-validation-3` no tiene las migraciones
  de la Fase 4, y un run actual fallaría en P1.
- La visibilidad de R7, R3, R4, R5 y el resto de R2, sin decidir. No se
  avanza a la 4.2 sin autorización.

---

## 2026-10-15 — Sesión 45: decisión R7 sobre `rooms.status` (opción A) y su matriz de tests (Fase 4 EN CURSO; 4.1 NO terminada)

**Contexto**
- El propietario confirmó de forma expresa la opción A de R7 para
  `rooms.status`:
  - la propietaria autenticada lo actualiza;
  - el INSERT no lo admite, así que toda habitación nace `draft`;
  - se mueve entre `draft`, `active`, `paused` y `rented`, y `active` exige
    barrio válido, barrio de su ciudad y ocupación;
  - la propietaria no pone ni quita `removed`; la moderación sigue protegida
    por el trigger existente;
  - siguen el bloqueo de cuentas desactivadas de la 4.0 y service_role sin
    cambios;
  - sin ampliar D17 ni añadir una función privilegiada.
- **Estado de Git al empezar:** rama `claude/phase4-1-rooms-integrity`, HEAD
  `1045d3e` (PR #26 abierto, base `7818a15`, CI #60 en verde), árbol limpio.
- R1 sigue bloqueado: el proxy del entorno rechaza
  `opendata-ajuntament.barcelona.cat` (`connect_rejected`, también en el
  segundo intento de la sesión anterior). No se ha cargado ningún barrio.

**Qué se hizo**
- **Sin cambios en la migración** ni en el código de la aplicación. La matriz
  efectiva, medida antes en una base de datos de prueba, ya coincidía con la
  opción A, así que no hubo que tocar la lógica.
- **`tests/db/17_rooms_status_transitions.sql`** (160 aserciones), nuevo:
  - ST0: permisos efectivos sobre `status`, el trigger y el CHECK, los 5
    valores de `room_status` y fixtures válidos, con un barrio sintético
    propio del test (no es un barrio real);
  - ST1: matriz de 6 casos × 20 transiciones (propietaria con habitación
    completa e incompleta, admin, propietaria desactivada y `service_role`
    con las dos);
  - ST2: flujo persistido de la propietaria (publica, pausa, reactiva, edita
    y marca como alquilada; no la deja incompleta ni la marca `removed`);
  - ST3: moderación persistida (el admin retira y devuelve a `paused`; la
    propietaria no la recupera);
  - ST4: GRANT al crear y `anon`;
  - ST5: controles: sin el trigger, la propietaria pondría `removed`;
    reactivada, D publicaría; completada, I se publica.
  - Cada rechazo se clasifica por su motivo sin depender del idioma del
    servidor: el mensaje propio `room_moderation:` (H5), `constraint_name`
    (`chk_rooms_publishable`), el `42501` del GRANT con su control positivo,
    y 0 filas sobre una fila visible (RLS de la 4.0).
- `tests/supabase/run-sql-suite.sh`: comentario 01–17.
- **Documentación:** `docs/DATABASE.md` («Estado de la habitación», con la
  tabla de transiciones y el límite de la moderación), `docs/SECURITY.md` (la
  excepción de `status`, la propiedad y la moderación), `docs/TESTING.md`
  (sección, filas de resultados, «Protege contra» y mutaciones),
  `docs/ROADMAP.md` (R7, sin cambiar criterios) y esta entrada. `CLAUDE.md`
  no se ha tocado: no contradice la decisión.
- En `docs/TESTING.md`, la fila de `sql-suite-selftest` decía «una sesión
  aislada por archivo (15)» desde la 4.0; ahora dice 17, el número que cuenta
  el selftest.

**Problemas encontrados**
- Primera versión del test: el control de D (5b) falló porque la matriz
  dejaba cada habitación en el último estado de partida (`removed`). Era un
  fallo del fixture, no de la lógica: la matriz devuelve cada habitación a
  `draft` al terminar su caso y una aserción lo comprueba.

**Observaciones** (comportamiento actual, sin cambios; para la Fase 7)
- La moderación efectiva es solo `removed`. Si un admin «oculta» con
  `paused`, como describe `docs/ARCHITECTURE.md`, la propietaria puede
  reactivarla.
- H5 solo vigila `status`. Comprobado en una base de datos de prueba del
  scratchpad: con la habitación en `removed`, la propietaria sigue editando
  sus demás columnas y puede borrarla. El test no lo fija, porque no forma
  parte de la decisión.

**Resultados** (en local, con el PostgreSQL 16 del entorno)
- `test:db` 629/629 (antes 469): `17` con 160; `03`, `15` y `16` sin cambios
  (14, 75 y 88).
- `test:infra` en verde: guarda; `sql-suite-selftest` 78/78 («629 = 629», 17
  archivos, también `17` con el runner real); `preflight-selftest` 65/65;
  `migration-upgrade-selftest`.
- `npm run test` 1047/1047; `lint`, `typecheck`, `format:check` y
  `git diff --check`, sin errores.
- **Mutaciones**, sobre copias en el scratchpad y ejecutando solo `17`: 14/14
  detectadas (trigger quitado, deshabilitado, que solo bloquee entrar o
  salir, que bloquee al admin o a `service_role`; sin CHECK o publicar solo
  con barrio; `status` en el INSERT o fuera del UPDATE; sin el bloqueo de
  cuentas desactivadas o solo en el `WITH CHECK`; `anon` con UPDATE;
  `service_role` sin UPDATE). Las 7 que detecta primero ST0 también las
  detecta el comportamiento si se quita ST0.
- `build` y E1 no se ejecutaron en local (no cambia código de la aplicación);
  los ejecuta la CI.

**Pendiente** (la 4.1 no está terminada)
- **R1:** incorporar el dataset oficial de barrios. Hay que verificar sus
  campos y su licencia, e implementar la carga idempotente para instalaciones
  limpias y existentes (con el orden migraciones → seed). La red del entorno
  lo sigue bloqueando. El PR #26 no es fusionable sin R1.
- Sin validar en Supabase real (R8).
- `docs/SUPABASE_VALIDATION.md`, sin actualizar (ver la sesión 44).
- La visibilidad de R7, R3, R4, R5 y el resto de R2, sin decidir.

---

## 2026-10-15 — Sesión 44: Fase 4.1, datos e integridad de habitaciones, sin interfaz (Fase 4 EN CURSO)

**Contexto**
- El propietario autorizó la 4.1 con sus decisiones R1, R2 (alcance mínimo),
  R6 (catálogo de 12 claves con etiquetas), R7 (publicación) y R9, más la
  protección de las columnas que gestiona el servidor.
- **Estado de Git al empezar:** `master` = `origin/master` = `7818a15`
  (merge del PR #25), árbol limpio y sin PR abiertos. Rama nueva
  `claude/phase4-1-rooms-integrity`.
- Leídos `docs/DATABASE.md` completo (regla 7), `CLAUDE.md`,
  `docs/ROADMAP.md`, `docs/SECURITY.md`, `ROOMLY_MASTER_SPEC.md` y
  `docs/SUPABASE_VALIDATION.md`. Revisados las migraciones, la RLS y los GRANT
  de `rooms`, y todos los tests que la usan (`03`, `15`, la api-suite, P3, el
  selftest de actualización y `validation-infra`).

**R1: catálogo de barrios bloqueado por la red**
- La política de red del entorno deniega `opendata-ajuntament.barcelona.cat`
  (403 del proxy). La herramienta de lectura web tampoco resolvió ese host,
  `datos.gob.es` ni otros.
- No se verificaron la fuente, la licencia ni la versión, y **no se cargó ningún
  barrio** (nada inventado). El propietario puede permitir el dominio en la
  configuración de red del entorno.
- Al escribir la migración de datos habrá que resolver el orden: en un proyecto
  nuevo las migraciones van antes que `supabase/seed.sql`, que es quien crea
  Barcelona.

**Qué se hizo**
- **Migración** `supabase/migrations/20261015120000_rooms_integrity_publication.sql`
  (incremental, declarativa):
  - comprobación previa: si alguna habitación incumple las reglas nuevas, se
    detiene (`rooms_4_1_precheck:`) sin borrar ni transformar nada;
  - barrio ↔ ciudad: FK compuesta `fk_rooms_neighborhood_city` y la clave
    única `neighborhoods_id_city_id_key`;
  - R6: `chk_rooms_features_catalog` y `chk_rooms_features_unique` (sin
    funciones; el array vacío se acepta);
  - R9: `chk_rooms_total_roommates` (≥ 0) y `chk_rooms_total_rooms` (≥ 1),
    con comentarios de columna nuevos;
  - R7: `chk_rooms_publishable` (`active` exige barrio y ocupación);
  - GRANT por columnas en `rooms` y `anon` sin escrituras.
  - Siguen 18 tablas, 44 políticas, 13 triggers y 11 funciones.
- **Código:** `lib/validation/rooms.ts` (`ROOM_FEATURES` como fuente única,
  `roomFeaturesSchema`, los esquemas de ocupación y
  `ROOM_PUBLICATION_REQUIRED_FIELDS`), sin usar todavía.
- **Tests:**
  - `tests/db/16_rooms_publication.sql` (88 aserciones), nuevo;
  - `03` y `15` crean borradores completos y los publican con un UPDATE;
  - la aserción H5 de `03` ya no mezcla `deleted_at`, para que su `42501`
    siga siendo del trigger; RD2 (`15`) espera el `42501` del GRANT;
  - P1 y P4 del preflight, y 15 mutaciones nuevas en `preflight-selftest`;
  - `migration-upgrade-selftest`: datos válidos para la 4.1, UP8–UP9 y el
    rechazo con datos inválidos;
  - `validation-infra`: 5 pruebas de coherencia nuevas; `validation-rooms`,
    10 nuevas;
  - api-suite (RO1 y RO6), ajustada pero sin ejecutar.
- **Documentación:** `docs/DATABASE.md`, `docs/SECURITY.md` (incluida la nota
  de H5), `docs/TESTING.md`, `docs/ROADMAP.md`, `CLAUDE.md` y esta entrada.

**Decisiones técnicas** (para revisar)
- **`status`:** fuera del INSERT, pero en el UPDATE. Publicar, pausar y
  moderar los acotan la RLS de la 4.0, el trigger H5 y el CHECK nuevo.
  Reservarlo también al servidor exigiría una operación privilegiada nueva, y
  afecta a D17: no se ha diseñado ni implementado.
- **`deleted_at`:** reservado. El propietario retira su anuncio con `paused`
  o borrándolo, y un admin desde el cliente ya no hace el borrado lógico, que
  será del servidor (como en `profiles`).
- **`anon`:** pierde INSERT, UPDATE y DELETE en `rooms`, que la RLS ya le
  impedía.
- **Duplicados:** la base de datos los rechaza; Zod los quita.
- **Sin requisitos de producto nuevos:** por ejemplo, el título solo exige
  `NOT NULL`.

**Resultados** (en local, con el PostgreSQL 16 del entorno)
- `test:db` 469/469 (antes 378): el `16` con 88, el `03` con 14 y el `15` con
  75.
- `test:infra` en verde:
  - guarda;
  - `sql-suite-selftest` 78/78 («469 = 469», 16 archivos);
  - `preflight-selftest` 65/65 (57 mutaciones);
  - `migration-upgrade-selftest`, con el rechazo de la 4.1.
- `npm run test` 1047/1047.
- `lint`, `typecheck`, `format:check` y `git diff --check`, sin errores.
- **Mutaciones**, sobre copias en el scratchpad:
  - 16/16 de la 4.1 (15 en `test:db` y la de la comprobación previa en el
    selftest de actualización);
  - las 11 de la 4.0 y de la auditoría del PR #25 siguen detectándose.
- `build` y E1 no se ejecutaron en local: no cambia código de la aplicación.
  Los ejecuta la CI.

**Límites y pendiente**
- **Sin validar en Supabase real** (R8). La api-suite necesita además un barrio
  de Barcelona cargado (R1).
- `docs/SUPABASE_VALIDATION.md` no se actualizó, porque la tarea limitaba la
  documentación a otros archivos. Siguen describiendo el estado anterior:
  - las filas de P1 y P4;
  - los recuentos del `preflight-selftest`;
  - la suite SQL «01–15»;
  - la dependencia de RO de los barrios.
- Quedan los privilegios `TRUNCATE`, `REFERENCES` y `TRIGGER` por defecto en
  `rooms`, que no son alcanzables desde PostgREST.
- La visibilidad de R7, R3, R4, R5 y el resto de R2, sin decidir. No se avanza
  a la 4.2 sin autorización.

---

## 2026-10-15 — Sesión 43: correcciones de la auditoría del PR #25 (Fase 4 EN CURSO)

**Contexto**
- Auditoría final de solo lectura del PR #25 (4.0) sobre `641e379`: apto
  para fusionar, sin bloqueantes, con tres discrepancias menores (M3–M5). El
  propietario pidió corregirlas en la misma rama antes del merge.
- **Estado de Git al empezar:** PR #25 abierto, HEAD `641e379` en local y en
  GitHub, base `master` = `f2c12c9`, sin conflictos, sin reviews y CI #57 en
  verde.

**Qué se hizo**
- **M3, `tests/db/15_rooms_integrity.sql`:** la sesión 42, el comentario del
  test y `docs/TESTING.md` decían que cada INSERT rechazado se repite con los
  mismos datos y entra. No era así en dos casos: el de `anon` en RI3 y el de
  D en RD2. Además, el comentario atribuía todas las repeticiones a
  `service_role`, y las de RI2 las hace la dueña.
  - Se añaden las dos repeticiones: RI3-control (la dueña A crea la misma
    fila) y, en RX2, `service_role` crea la habitación nueva de D. No se toca
    ninguna aserción negativa, y todas siguen exigiendo 42501.
  - El comentario dice ahora quién repite cada caso y que el GRANT de `anon`
    no se comprueba: su 42501 puede venir del GRANT o de la RLS.
  - Pasa de 71 a 73 aserciones (`test:db`, 378). Las filas nuevas usan los
    ids `15…` del propio archivo, y ninguna aserción posterior cuenta
    habitaciones de A o de D.
- **M4, `docs/TESTING.md`, tabla «Protege contra»:** la fila del `13` dice 44
  políticas (37 hasta la 4.0), y hay una fila nueva para el `15`. La del `14`
  ya faltaba antes y no se añade (queda fuera del alcance pedido).
- **M5, `docs/SUPABASE_VALIDATION.md`:** el aviso de la Fase 4.0 pasa detrás
  del bloque histórico de las 35 políticas, cuya última frase había quedado
  separada. Dice que el esquema esperado tiene 44 políticas, que
  `roomly-validation-3` sigue con el anterior, que un run actual con
  `apply_migrations=false` fallaría en P3 y omitiría los jobs posteriores, y
  que el preflight es de solo lectura.
- Recuentos vigentes, de 71 a 73 y de 376 a 378: `docs/TESTING.md` y la
  matriz de `docs/SUPABASE_VALIDATION.md`. La sesión 42 no se toca: registra
  lo que había en `641e379`.

**Resultados** (en local, PostgreSQL 16 del entorno)
- Línea base sobre `641e379`: `test:db` 376/376.
- Con las correcciones:
  - `test:db` 378/378 (el `15` con 73);
  - `test:infra` en verde: guard, `sql-suite-selftest` 78/78 («378 = 378»),
    `preflight-selftest` 50/50 y `migration-upgrade-selftest`, sin cambios;
  - `npm run test` 1032/1032;
  - `lint`, `typecheck`, `format:check` y `git diff --check`, sin errores.
- **Mutaciones contra `test:db`:** 11/11 detectadas, sobre copias en el
  scratchpad sin tocar el repositorio.
  - Las 9 de la sesión 42 siguen detectándose.
  - Dos nuevas simulan un rechazo 42501 que no viene de la RLS (un trigger
    de INSERT) en la fila de `anon` (RI3) o en la de D (RD2). Con el test de
    `641e379` pasaban; con el nuevo fallan RI3-control y la repetición de
    RX2.

**Límites**
- Sin cambios en la migración, la RLS, el preflight, los workflows, el código
  de la aplicación ni las dependencias.
- Sigue sin validarse en Supabase real (R8). No se ha lanzado ningún run.

**Pendiente (Fase 4 EN CURSO)**
- La CI del nuevo HEAD y la decisión de merge del PR #25.
- Las decisiones R1–R9 del propietario antes de proponer la 4.1.

---

## 2026-10-13 — Sesión 42: inicio de la Fase 4 y 4.0, escrituras de habitaciones bloqueadas para cuentas desactivadas (Fase 4 EN CURSO)

**Contexto**
- Tras el cierre técnico de la Fase 3 (PR #24, merge `f2c12c9`, CI #56 en
  verde), el propietario autorizó expresamente iniciar la Fase 4. Iniciarla
  no autoriza el lanzamiento: los requisitos previos de la Fase 3 siguen
  pendientes.
- **Auditoría de solo lectura del alcance**, sin cambios en el repositorio:
  - la Fase 4 (`docs/ROADMAP.md`) no tiene subfases;
  - sus criterios: búsqueda paginada, sin N+1 verificado con tests, y
    `room_addresses` nunca en una respuesta pública;
  - ya existen las tablas, la RLS, el trigger de moderación,
    `tests/db/03` y RO1–RO9;
  - no hay servicios, UI, Storage, búsqueda ni barrios en el seed;
  - quedan nueve decisiones del propietario, R1–R9, ahora en
    `docs/ROADMAP.md`, Fase 4, y ninguna está tomada.
- Primera tarea recomendada y **autorizada: 4.0**. Aplica una regla ya
  documentada (`docs/SECURITY.md` y la sesión 13: la misma regla «cuando
  tengan flujo») y no depende de R1–R9.
- **Estado de Git al empezar:** `master` = `origin/master` = `f2c12c9`, con
  el árbol limpio, sin PR abiertos y sin ramas con commits fuera de
  `master`.

**Estudio previo**
- `docs/DATABASE.md` leído completo (regla 7).
- **Patrón a seguir:** `20260930130000` (decisión B). Allí,
  `housing_preferences_own` (FOR ALL) se dividió en SELECT, con la misma
  condición, e INSERT, UPDATE y DELETE `to authenticated`, con
  `exists (... profiles p ... p.deleted_at is null)`.
- **Sin recursión:**
  - las políticas de `profiles` no consultan tablas de habitaciones;
  - las de `rooms` no consultan `room_addresses` ni `room_images`;
  - `is_admin()` es SECURITY DEFINER;
  - el usuario lee su propio perfil aunque esté eliminado.
- **Infraestructura que fija el esquema:**
  - P3 compara (tabla, política, comando) y el total de 37;
  - `validation-infra` deriva las políticas de las migraciones con una
    expresión regular;
  - el total de 37 también lo fijan `tests/db/10` (PX4), `13` (PV10) y
    `14` (CR9), `migration-upgrade-selftest` (UP5), `sql-suite-selftest` y
    `preflight-selftest`.
- **Lección de `tests/db/11`:** un UPDATE o DELETE con 0 filas solo prueba
  algo si la fila es visible para quien lo intenta.

**Qué se hizo**
- **Migración** `supabase/migrations/20261013120000_rooms_deleted_account_writes.sql`
  (aditiva; no edita ninguna anterior):
  - `rooms_owner_write`, `room_addresses_owner_only` y
    `room_images_owner_write` (FOR ALL) se sustituyen por
    `rooms_{insert,update,delete}_own`, `room_addresses_select_own` (la
    misma condición de lectura) más `room_addresses_{insert,update,delete}_own`,
    y `room_images_{insert,update,delete}_own`, todas `to authenticated`;
  - las de escritura exigen la propiedad de siempre y el perfil del
    propietario sin `deleted_at`; el UPDATE, en USING y WITH CHECK;
  - **sin cambios** en la lectura, `rooms_admin_all`, la moderación, GRANT,
    funciones, triggers y `service_role`. No se añade ningún uso del cliente
    admin;
  - **no oculta** las habitaciones de cuentas desactivadas (R7);
  - pasan a ser 44 políticas (37 − 3 + 10), 13 triggers y 11 funciones.
- **`tests/db/15_rooms_integrity.sql`** (71 aserciones):
  - estructura (RI0);
  - propietario activo (RI1);
  - otro usuario y `anon`, sin escritura ni lectura de la dirección (RI2–RI4);
  - cuenta que se desactiva a mitad del test, con el mismo JWT (RD0–RD5);
  - cuenta desactivada desde el principio (RE1);
  - admin y `service_role` intactos (RX1–RX3);
  - lectura sin cambios (RL1–RL2);
  - control negativo temporal con la condición anterior a la 4.0 (RI9).

  Cada INSERT rechazado se repite con los mismos datos y entra. Cada 0
  filas va precedido de la comprobación de que la fila es visible.
- **Recuentos:** PX4, PV10, CR9 y UP5 pasan de 37 a 44, con la nota «37
  hasta la 4.0».
- **Infraestructura:**
  - `preflight.sql` P3: la lista exacta de 44 y una comprobación de que
    cada escritura de habitaciones exige `deleted_at IS NULL` en todas sus
    expresiones;
  - `preflight-selftest.sh`: 6 mutaciones nuevas y el total final de 44;
  - `sql-suite-selftest.sh`: 44 políticas;
  - `migration-upgrade-selftest.sh`: UP6–UP7, con habitaciones anteriores
    a la migración;
  - `run-sql-suite.sh`: solo el comentario, 01–15;
  - `validation-infra.test.ts`: 44, las 14 políticas de habitaciones y la
    comprobación de P3.
- **Documentación:**
  - `docs/DATABASE.md`, `docs/SECURITY.md`, `docs/TESTING.md`,
    `docs/ROADMAP.md` (Fase 4 en curso, 4.0 y R1–R9) y esta entrada;
  - fuera de la lista pedida, con la explicación dada antes de editar:
    - `docs/SUPABASE_VALIDATION.md`: la descripción de P3 y el aviso de que
      un run contra `roomly-validation-3` fallaría en P3 hasta resolver R8;
    - `CLAUDE.md`: solo la línea «Fase 4: no empezada», que contradecía a
      `docs/ROADMAP.md`.
- No se tocó código de la aplicación, el mock de E1, workflows ni
  dependencias.

**Resultados** (en local, en la nube de Claude Code, con el PostgreSQL 16
del entorno)
- Línea base sobre `master`: `test:db` 305/305 y `test:infra` en verde.
- Con la 4.0:
  - `test:db` 376/376 (305 + 71);
  - `test:infra` en verde: guard, `sql-suite-selftest` 78/78 («376 = 376»),
    `preflight-selftest` 50/50 (42 mutaciones) y
    `migration-upgrade-selftest` 10/10;
  - `npm run test` 1032/1032 (2 nuevos en `validation-infra`);
  - `lint`, `typecheck`, `format:check` y `git diff --check`, sin errores.
  - `build` y E1 no se ejecutaron en local (no cambia código de la
    aplicación); los ejecuta la CI.
- **Mutaciones contra `test:db`:** 9/9 detectadas, sobre copias en el
  scratchpad sin tocar el repositorio.
  - Cuatro neutralizan la comprobación de cuenta activa con `or true` sin
    quitar su texto. Las detecta el comportamiento (RD2, RD3 y RD4), no la
    guarda estática.
  - Las otras cinco: vuelve `rooms_owner_write`; UPDATE sin propiedad;
    dirección legible por todos; UPDATE de imágenes sin la comprobación;
    sin la migración.
  - `15_rooms_integrity` falla en las nueve.
- Entorno: para ejecutar las suites se creó el rol `root` (superusuario) en
  el PostgreSQL local de la sesión. No forma parte del repositorio.

**Límites y riesgos**
- **Sin validar en Supabase real.** `roomly-validation-3` tiene las 37
  políticas anteriores, y su workflow no aplica migraciones a un esquema que
  ya existe. Un run nuevo fallaría en P3 hasta resolver R8. No se ha lanzado
  ninguno.
- Las habitaciones activas de una cuenta desactivada siguen siendo públicas
  (R7).
- No cubre Storage, que todavía no existe.
- El mock de E1 no tiene habitaciones: la aplicación aún no las usa.

**Pendiente (Fase 4 EN CURSO)**
- La CI y la revisión del PR de la 4.0, sin merge.
- Las decisiones R1–R9 del propietario (`docs/ROADMAP.md`, Fase 4) antes de
  proponer la 4.1.
- Los requisitos previos al uso con personas reales (sesión 41), sin
  cambios.

---

## 2026-10-13 — Sesión 41: cierre de la Fase 3 (Fase 3 CERRADA; cierre técnico, no de lanzamiento)

**Contexto**
- Decisión del propietario: cerrar formalmente la Fase 3 con el alcance de
  la sesión 40 (PR #23), si una comprobación previa confirmaba los requisitos
  de cierre del repositorio.
- **Estado de Git al empezar:** `master` = `origin/master` = `d237993`
  (merge del PR #23), con el árbol limpio y sin PR abiertos.

**Comprobación previa** (git, código, tests y API de GitHub, 2026-10-13)
- **Condiciones de cierre** (`docs/ROADMAP.md`, «Alcance del cierre»): los
  tres criterios escritos, las subfases 3.1–3.7 y la documentación de
  cierre.
- **Criterios de aceptación** (`docs/ROADMAP.md:261-264`, sin cambios):

  | Criterio | Evidencia |
  |---|---|
  | Cobertura casi total | Aceptada el 2026-10-13 (sesión 39): líneas 100 % (212/212), funciones 100 % (58/58), ramas 98,38 % (244/248), sentencias 99,61 % (258/259) y mutaciones del motor 7/7 (`docs/TESTING.md`) |
  | Determinismo | `tests/unit/matching-score.test.ts`: «determinismo» (`:828`) y «simetría» con 500 pares (`:808`), más las mutaciones del motor (sesión 31) |
  | Pesos en un único archivo | `lib/matching/weights.ts` (`MATCH_WEIGHTS`), comprobado en `describe("pesos")` (`:275`). `score.ts` recibe los pesos como parámetro, y `filters.ts` y `lib/services/matching.ts` los importan de `weights.ts` |

- **Subfases 3.1–3.7:** existen todos sus artefactos en `master`:
  - la migración `20261007120000`, `lib/services/compatibility.ts` y
    `admin-client-usage` (3.1);
  - `lib/matching/{questionnaire,score,weights,explanations,types}.ts`
    (3.2) y `filters.ts` (3.3);
  - `lib/services/matching.ts` (3.4);
  - `questionnaire-status.ts`, los guards `requireQuestionnaire` y
    `requireCompletedQuestionnaire`, `/test` y `/explorar` como rutas
    protegidas y el onboarding terminando en `/test` (3.5);
  - `tests/db/14`, los selftests, el spec `compatibility-flow` de E1, D1 y
    CRA/SVC/GC en la api-suite (3.6);
  - la documentación (3.7).
- **Tests:** ninguno roto. CI de `master` tras el PR #23 (CI #54, run
  `38470161549`, sobre `d237993`): 1030/1030 unitarios y build, E1 32/32 y
  `db-security` en verde.
- **Hallazgos de la sesión 37 sin corregir:** ninguno es un fallo crítico.
  - Uno es un mensaje de UX ante una pestaña antigua.
  - Otro está protegido por un test en CI (`questionnaire-versions`).
  - El tercero es un comentario.

  No son condiciones de cierre y pasan al backlog.
- **Contradicciones con el cierre:**
  - la sección «Estado actual» de `docs/TESTING.md` decía que la Fase 3
    seguía abierta. Se corrige;
  - las frases «La Fase 3 sigue abierta» de `docs/SUPABASE_VALIDATION.md`
    están en registros fechados (run 19 y evaluación de la v2, 2026-10-11).
    Son históricas y no se tocan.
- **Resultado:** se cumplen las condiciones. Ninguna discrepancia impide el
  cierre.

**PR de la Fase 3** (todas las CI en verde)
- Implementación y validación real:
  - PR #7 (`f34b2c8`): implementación;
  - PR #8 (`f619812`): marca `roomly-validation-3`;
  - PR #9 y #10: runs 16 y 18;
  - PR #11: textos;
  - PR #13 (`7550d71`): v2.
- PR #14–#19: documentación de la v2; SVC/GC y run 19 (PR #17 y #18);
  `lib/env.server.ts` y D1 (PR #19).
- PR #20 (`c90f9f1`): sincronización documental.
- PR #21 (`9f6d67a`): medición de la cobertura.
- PR #22 (`743c93d`): aceptación del criterio de cobertura.
- PR #23 (`d237993`, head `c9310ac`, CI #53 `38345072125` y CI #54
  `38470161549`): alcance del cierre.

**Decisión** (2026-10-13)
- **La Fase 3 queda CERRADA.**
  - Los tres criterios escritos se cumplen, sin cambios ni criterios nuevos.
  - Las subfases 3.1–3.7 están implementadas.
  - La documentación de cierre es este PR.
- **Alcance aplicado** (sesión 40):
  - la paginación, señalar las preguntas sin responder y la confirmación al
    terminar no bloquean y pasan a la Fase 8 o al backlog. Si se implementan,
    deben funcionar sin JavaScript y respetar D7;
  - se acepta el texto actual de «Por qué encajáis», mientras cumpla
    `ROOMLY_MASTER_SPEC.md` §10.
- **Backlog de seguridad y rendimiento**, decidido por el propietario el
  2026-10-12 y registrado ahora:
  - el limitador de `getCandidates`, sin implementar. Sus cifras, sujetas a
    revisión: 60 consultas cada 10 minutos y 10 ediciones del test al día;
  - llevar a SQL los filtros de candidatos, pospuesto.
- **Es un cierre técnico.** No declara ROOMLY listo para personas reales ni
  para el lanzamiento.
- **La Fase 4 no empieza** hasta que el propietario lo confirme
  expresamente.

**Qué se hizo** (solo documentación, sin commit al escribir esta entrada)
- `docs/ROADMAP.md`:
  - la Fase 3 pasa a «✅ CERRADA (2026-10-13)», con el bloque «Cierre de la
    Fase 3». Los criterios y «Cumplimiento» no cambian;
  - «Alcance del cierre» ya no dice que falte la documentación;
  - «Pendiente» pasa a «Pendiente tras el cierre», con el backlog de
    seguridad y rendimiento, los hallazgos de la sesión 37 y la política de
    privacidad y los términos.
- `CLAUDE.md`:
  - en «Estado actual», la Fase 3 como cerrada (cierre técnico), los
    requisitos previos completos y la Fase 4 como no empezada;
  - «Funcionalidades terminadas», «Funcionalidades pendientes» y el punto de
    la Fase 3 de «Pendiente de decisión humana».

  Las reglas de desarrollo y «Cómo trabajar por fases» no cambian.
- `docs/TESTING.md`: solo el título y una frase de «Estado actual», que
  decían que la Fase 3 seguía abierta.
- `PROGRESS.md`: esta entrada. Las anteriores no se tocan.
- No se tocó código, tests, migraciones, dependencias, workflows ni hosting.
  `docs/SECURITY.md` no cambia.
- Sin validaciones contra Supabase real, despliegues ni accesos a Netlify.

**Pendiente antes de usar el producto con personas reales o de lanzarlo**
(sin resolver; no se ha hecho ninguna de estas revisiones ni está validado
ningún staging)
1. Datos de tabaco y vapeo: **REQUIERE REVISIÓN LEGAL**.
2. Accesos operativos al proyecto de Supabase y a la clave service_role, y
   sus procedimientos.
3. Deploy Previews de Netlify: a qué proyecto de Supabase se conectan y si
   permiten registros reales.
   - Según el propietario, Auto Publishing está bloqueado y el proyecto no
     muestra variables de entorno.
   - Las variables compartidas del equipo no se han revisado.
4. El runtime de Next.js desplegado con la clave real de Supabase (staging).
5. `SUPABASE_SERVICE_ROLE_KEY` solo en el servidor, cuando se prepare el
   entorno de lanzamiento.
6. La política de privacidad, los términos y las demás cuestiones marcadas
   REQUIERE REVISIÓN LEGAL: plazo de borrado, edad mínima y transferencias.

**Otros pendientes, sin bloqueo** (`docs/ROADMAP.md`, «Pendiente tras el
cierre»)
- Las mejoras del test.
- El backlog de seguridad y rendimiento.
- Los hallazgos de la sesión 37.
- `cleanup.mjs` y las observaciones de D1.
- Un E2 nuevo, el registro de Auth y los runs nuevos, con autorización.
- Rotar las claves de `uwxb…` y pausarlo.
- Marcar `NEXT_PHASE_AUDIT.md` como histórico.

---

## 2026-10-13 — Sesión 40: alcance del cierre de la Fase 3 (Fase 3 NO cerrada)

**Contexto**
- Después del PR #22 (merge `743c93d`, CI #52 en verde: 1030/1030
  unitarios, E1 32/32 y `db-security`), los tres criterios de aceptación de
  la Fase 3 constan como cumplidos (`docs/ROADMAP.md`, «Cumplimiento de los
  criterios de aceptación»).
- Una auditoría de solo lectura revisó los seis puntos que `CLAUDE.md` y
  `docs/ROADMAP.md` listaban como «decisiones funcionales pendientes».
  Hechos que encontró:
  - ninguno de los seis es un criterio de aceptación
    (`docs/ROADMAP.md:261-264`);
  - se añadieron el 2026-10-09 (`ea0afb1`, sesión 36), sin que conste quién
    los propuso ni que bloqueen el cierre;
  - la sesión 35 ya dejaba la paginación, las preguntas sin responder y la
    confirmación «fuera de alcance, porque necesitan cambios funcionales»;
  - los dos puntos legales no estaban marcados «REQUIERE REVISIÓN LEGAL» en
    `docs/SECURITY.md` ni en `docs/DATABASE.md`;
  - `docs/SECURITY.md` decía de la Fase 3 «Todavía sin validar en Supabase
    real», aunque ya la validaron los runs 16, 18 y 19.
- Con esa auditoría, el propietario decidió el alcance del cierre.
- **Estado de Git al empezar:** `master` = `origin/master` = `743c93d`
  (merge del PR #22), con el árbol limpio.

**Qué hay hoy** (código y tests de `743c93d`)
- **`/test`:**
  - las 29 preguntas en un solo formulario, que funciona sin JavaScript;
  - guardado parcial, con recuentos («Llevas N de 29», «Te faltan N
    preguntas»), pero sin marcar cuáles faltan;
  - con las 29 respuestas válidas se completa y lleva a `/explorar`, sin
    confirmación (D7.1).
- **`/explorar`:** «Por qué encajáis» (✓) y «Posibles diferencias» (⚠) por
  categoría y sin cifras; E1 comprueba los dos títulos.
  - Por cálculo, no por un test: con el cuestionario actual, Fumar solo vale
    0, 0,5 o 1, así que cada tarjeta tiene al menos una razón.
- **Tabaco y vapeo:**
  - `smoke_own` y `smoke_tolerance` son obligatorias y se guardan en claro
    en `compatibility_responses.answers`;
  - solo su dueño las lee (CR5, CR7 y CR9) y nunca salen en el DTO;
  - la frase de Fumar puede dejar intuir la respuesta del otro (D11);
  - la app no tiene política de privacidad, términos ni consentimiento;
  - tras un borrado lógico, las respuestas se conservan.
- **Acceso operativo:**
  - dentro de la app está acotado y probado: CR5–CR9, `admin-client-usage`
    y el DTO;
  - fuera de ella, quien tenga acceso al proyecto de Supabase o a la clave
    service_role puede leer las respuestas;
  - no hay cifrado por columna ni registro de lecturas.

**Decisiones del propietario (2026-10-13)**
- **Condiciones de cierre:** la Fase 3 se puede cerrar con:
  - los tres criterios escritos;
  - las subfases 3.1–3.7;
  - la documentación de cierre preparada.

  Los criterios no cambian.
- **Regla 8 de `CLAUDE.md`:** un punto de la lista «Pendiente» que el
  propietario clasifique como no bloqueante no impide el cierre por aparecer
  en ella.
- **No bloquean el cierre; Fase 8 o backlog, sin asignar todavía:**
  1. la paginación del cuestionario;
  2. señalar las preguntas sin responder;
  3. una confirmación antes de finalizar. Si se implementa, debe seguir
     funcionando sin JavaScript y respetar las decisiones D7.
- **4. Texto «Por qué encajáis»:** el actual se acepta para el alcance de la
  Fase 3, mientras siga cumpliendo `ROOMLY_MASTER_SPEC.md` §10. No hay
  redacción nueva.
- **Antes de usar el producto con personas reales o de lanzarlo.** No son
  condiciones automáticas del cierre técnico:
  - **5.** datos de tabaco y vapeo: **REQUIERE REVISIÓN LEGAL**. Sin
    resolver; ningún test técnico la resuelve;
  - **6.** acceso operativo: falta revisar quién puede acceder al proyecto y
    a la clave service_role, y con qué procedimientos. No se ha hecho
    ninguna auditoría operativa.

**Netlify** (hechos conocidos, sin acceso de Claude al panel)
- Según el propietario:
  - Auto Publishing está bloqueado;
  - el proyecto de Netlify no muestra variables de entorno configuradas.
- No se han revisado las variables compartidas del equipo. No está
  verificado que las previews estén aisladas de Supabase.
- Pendiente antes de usar ese entorno con personas reales: comprobar a qué
  proyecto de Supabase se conectan las previews y si permiten registros
  reales.

**Qué se hizo** (solo documentación, sin commit al escribir esta entrada)
- `docs/ROADMAP.md`, en la Fase 3:
  - el bloque «Alcance del cierre»;
  - en «Pendiente», los puntos 1–3 como no bloqueantes y los puntos 5, 6 y
    Netlify como previos al uso con personas reales. El punto 4 sale de la
    lista porque está decidido.

  El texto de los criterios no cambia.
- `CLAUDE.md`:
  - en «Estado actual», el alcance del cierre y los requisitos previos, en
    lugar de las «decisiones funcionales pendientes»;
  - la aclaración de la regla 8;
  - el punto de la Fase 3 en «Pendiente de decisión humana».
- `docs/SECURITY.md`:
  - la Fase 3 distingue lo validado en Supabase real (runs 16 y 18 del
    2026-10-09, y run 19 del 2026-10-11, con SVC 6/6 y GC 4/4) del runtime
    de Next.js desplegado con la clave real, que sigue sin validar;
  - los dos requisitos previos al uso con personas reales;
  - el tabaco y el vapeo, en la lista de «REQUIERE REVISIÓN LEGAL» del
    apartado RGPD.
- `PROGRESS.md`: esta entrada. Las anteriores no se tocan.
- No se tocó código, tests, migraciones, workflows, configuración de hosting
  ni otros documentos.

**Pendiente (Fase 3 NO cerrada)**
- **Para cerrar:** la documentación de cierre, en un PR aparte y con la
  decisión expresa del propietario.
- **Antes de usar el producto con personas reales o de lanzarlo:**
  - la revisión legal de los datos de tabaco y vapeo;
  - la revisión del acceso operativo;
  - la comprobación de los Deploy Previews de Netlify;
  - validar en staging el runtime de Next.js con la clave real;
  - `SUPABASE_SERVICE_ROLE_KEY` en el servidor de producción.
- El resto de la lista «Pendiente» de `docs/ROADMAP.md` sigue igual:
  - `cleanup.mjs`;
  - las observaciones de D1;
  - un E2 nuevo;
  - el registro de Auth;
  - los runs nuevos;
  - y, fuera de esa lista, rotar las claves de `uwxb…`.
- No se avanza a la Fase 4.

---

## 2026-10-13 — Sesión 39: cobertura del motor de matching y aceptación de su criterio (Fase 3 NO cerrada)

**Contexto**
- Después de la sesión 38 se integraron el PR #20 (la sincronización
  documental de esa sesión) y el PR #21 (la medición de la cobertura del
  motor).
- Uno de los tres criterios de aceptación de la Fase 3 (`docs/ROADMAP.md`)
  es «el motor de matching tiene cobertura de tests casi total». Hasta el PR
  #21 no había una medición, y el propietario no había decidido qué cifra
  bastaba.
- Esta entrada registra la medición y la decisión del propietario sin
  reescribir las sesiones anteriores.
- **Estado de Git al empezar:** `master` = `origin/master` = `9f6d67a`
  (merge del PR #21), con el árbol limpio.

**Estado verificado** (API de GitHub y git, 2026-10-13)

| PR | Contenido | Head | CI del head | Merge | CI del merge |
|---|---|---|---|---|---|
| #20 | Sincronización tras los PR #14–#19 (sesión 38) | `c53d9e1` | CI #46 (`38310180659`) | `c90f9f1` | CI #47 (`38319934344`) |
| #21 | `npm run test:coverage:matching` | `efc4542` | CI #48 (`38337063312`) | `9f6d67a` | CI #49 (`38338233233`) |

- Todas las CI terminaron en verde y al primer intento. El PR #20 tuvo un
  head anterior, corregido tras su revisión: `37ede7d` (CI #45,
  `38307105971`), también en verde.
- Recuentos sacados de los logs de las CI #47, #48 y #49: 1030/1030
  unitarios y E1 32/32. En `db-security`, la API da los jobs en verde; el
  recuento no se extrajo.
- **Netlify:**
  - El PR #21 recibió, como el #20, un Deploy Preview de
    `lovely-tulumba-009360`: un comentario, el estado `deploy-preview` y tres
    checks. No se abrió.
  - Tras los merges de los PR #20 y #21, `master` no muestra estados ni
    checks de Netlify.
  - El propietario comprobó a mano que Auto Publishing está bloqueado.
    Claude no ha accedido a Netlify ni lo ha verificado.
  - Sigue sin verificar qué publica el Deploy Preview, con qué variables y
    cómo se conectó la integración (sesión 38).
- **Validación real:** ninguna desde el run 19.

**Medición de la cobertura** (PR #21; el detalle por archivo, las ramas sin
cubrir y los límites están en `docs/TESTING.md`, «Cobertura del motor de
matching»)
- **Comando:** `npm run test:coverage:matching` (`vitest.coverage.config.ts`,
  con `@vitest/coverage-v8` 5.0.2).
  - Ejecuta los 1030 tests unitarios de `npm run test` y mide con V8 solo
    `lib/matching/`.
  - No tiene umbrales. La CI no lo ejecuta ni falla por un porcentaje.
- **Resultado:** medido en local (nube de Claude Code), con las mismas cifras
  desde un clon limpio con `npm ci`.

  | Métrica | Resultado |
  |---|---|
  | Líneas | 100 % (212/212) |
  | Funciones | 100 % (58/58) |
  | Ramas | 98,38 % (244/248) |
  | Sentencias | 99,61 % (258/259) |

- **Sin cubrir:** cuatro ramas de `score.ts` (`:141-142`, `:252` y `:348`).
  Son casos defensivos que los cuestionarios actuales no producen.
- **Evidencia complementaria:** las mutaciones del motor, 7/7 detectadas
  (sesión 31, en local, antes de la v2; `docs/TESTING.md`).

**Decisión del propietario (2026-10-13)**
- **La evidencia actual satisface el criterio de aceptación «cobertura de
  tests casi total» de la Fase 3.** Las cifras:
  - líneas 100 % (212/212);
  - funciones 100 % (58/58);
  - ramas 98,38 % (244/248);
  - sentencias 99,61 % (258/259);
  - mutaciones del motor 7/7 detectadas;
  - tests unitarios 1030/1030.
- No se exige el 100 % de ramas. Las cuatro restantes son casos defensivos
  de `score.ts`, y no se añaden tests artificiales para cubrirlas.
- **Alcance: solo resuelve ese criterio.**
  - No cierra la Fase 3, que sigue NO CERRADA.
  - No cambia el texto de los criterios ni el estado de los otros dos
    (determinismo y pesos en un único archivo) en `docs/ROADMAP.md`.
  - No añade ni quita pendientes, ni convierte en bloqueante ninguna mejora
    que no lo fuera. Qué bloquea el cierre lo sigue decidiendo el
    propietario.
- La medición se puede repetir con `npm run test:coverage:matching`.

**Qué se hizo** (solo documentación, sin commit al escribir esta entrada)
- `PROGRESS.md`: esta entrada. Las anteriores no se tocan.
- `docs/ROADMAP.md`, en la Fase 3:
  - la aceptación, en «Cumplimiento de los criterios de aceptación»;
  - un bloque con los PR #20 y #21.

  No cambian el texto de los criterios, la lista de pendientes ni el orden
  de las fases.
- No se tocó código, tests, configuración, workflows, dependencias ni otros
  documentos. `docs/TESTING.md` ya tenía las cifras y no cambia.

**Pendiente (Fase 3 NO cerrada)**
- Igual que en la sesión 38 («Pendiente») y en `docs/ROADMAP.md`
  («Pendiente»), sin cambios. Entre otros:
  - las decisiones funcionales del propietario: las mejoras del test, el
    texto «Por qué encajáis» y la revisión legal;
  - validar el runtime de Next.js en staging con la clave real antes del
    primer despliegue;
  - la revisión de la integración de Netlify, el trabajo técnico autorizable
    y las tareas operativas.
- No se avanza a la Fase 4 ni se adelanta la Fase 5a: el orden de las fases
  y su cierre los decide el propietario.

---

## 2026-10-12 — Sesión 38: sincronización documental tras los PR #14–#19 (Fase 3 NO cerrada)

**Contexto**
- La sesión 37 se escribió antes del commit de la v2 del cuestionario. Su
  pendiente «commit, push, PR y CI de la v2» se cumplió con el PR #13
  (merge `7550d71`), que `CLAUDE.md` y `docs/ROADMAP.md` ya recogían.
- Después se integraron los PR #14–#19. `CLAUDE.md` y `docs/ROADMAP.md`
  seguían en el estado posterior al PR #13 (última CI citada: `38089079771`,
  1013/1013) y no mencionaban SVC/GC, el run real 19 ni D1.
- Esta entrada registra esos PR sin reescribir las sesiones anteriores.
- **Estado de Git al empezar:** `master` = `origin/master` = `d4618cf`
  (merge del PR #19), con el árbol limpio.

**Estado verificado** (API de GitHub y git, 2026-10-12)
- **Integración en `master`.** La tabla recoge el último head de cada PR.
  Todas las CI terminaron en verde y al primer intento:

  | PR | Contenido | Head | CI del head | Merge | CI del merge |
  |---|---|---|---|---|---|
  | #14 | Estado de la v2 en `CLAUDE.md` y `docs/ROADMAP.md` | `af05f3b` | CI #30 (`38089510066`) | `83d9687` | CI #31 (`38100362367`) |
  | #15 | `docs/TESTING.md` tras la v2 | `5fb72ff` | CI #32 (`38100845853`) | `fed61a8` | CI #33 (`38101880347`) |
  | #16 | Evaluación de la validación real de la v2 | `5a1fa1e` | CI #35 (`38103526320`) | `07f7d23` | CI #36 (`38103833777`) |
  | #17 | SVC1–SVC5 y GC1–GC4 en la api-suite | `f8d39c3` | CI #38 (`38106135419`) | `92fb757` | CI #39 (`38106349851`) |
  | #18 | Resultados del run 19 | `19cf09b` | CI #41 (`38109617548`) | `5b9f2f8` | CI #42 (`38110579813`) |
  | #19 | `lib/env.server.ts` y D1 | `f8c5bbb` | CI #43 (`38194786210`) | `d4618cf` | CI #44 (`38204349293`) |

  - Los PR #16, #17 y #18 tuvieron un head anterior, corregido tras su
    revisión: `607f302` (CI #34), `c9a6187` (CI #37) y `34fb946` (CI #40),
    los tres en verde.
- **Recuentos sacados de los logs:**

  | CI | Unitarios | E1 |
  |---|---|---|
  | CI #31 | 1013/1013 (ya en `docs/TESTING.md`) | 30/30 |
  | CI #42 | 1025/1025 (los 12 nuevos son `integration-test-users`, del PR #17) | 30/30 |
  | CI #44 | 1030/1030 | 32/32 (los 2 nuevos son D1) |

  - En `db-security`, la API da todos los pasos en verde. El recuento de
    aserciones no se extrajo de los logs.
  - De las CI #33, #36 y #39 solo se comprobó el resultado de los jobs.
- **Validación real:** el único run nuevo es el 19. No hay ninguno
  posterior.

**Qué aportó cada PR**
- **#14 y #15:** documentación del estado de la v2 tras el PR #13, en
  `CLAUDE.md`, `docs/ROADMAP.md` y `docs/TESTING.md`.
- **#16:** evaluación documental en `docs/SUPABASE_VALIDATION.md`. No fue un
  run.
  - Decisión del 2026-10-11, anterior al run 19: **no se ejecuta un run real
    solo por los cambios de la v2.** La v2 no toca migraciones, servicios,
    workflows ni tests reales.
  - En ese momento, la v2 no tenía ninguna prueba contra Supabase real.
    Después, el run 19 validó sus servicios (SVC 6/6 y GC 4/4, ver abajo).
    La v2 no ha tenido un run real dedicado solo a ella.
  - Corregida tras su revisión (`5a1fa1e`).
- **#17:** los casos SVC1–SVC5 y GC1–GC4 en
  `tests/integration/supabase-validation.test.ts`. SVC5 tiene dos casos.
  - `tests/integration/test-users.ts` añade `createTestUser`. El id de cada
    usuario de prueba queda apuntado para el teardown antes del login. Es la
    corrección tras la revisión (`f8d39c3`), con su regresión en
    `tests/unit/integration-test-users.test.ts` (12 tests).
  - Alias de `server-only` en `vitest.integration.config.ts`.
  - La CI ordinaria no ejecuta la api-suite: solo el workflow manual.
- **#18:** documentación del run 19 en `docs/SUPABASE_VALIDATION.md` y
  `docs/TESTING.md`. Tras la revisión se separaron los recuentos
  (`19cf09b`): SVC 6/6 y GC 4/4 dentro de una api-suite 62/62.
- **#19:** la configuración privada separada y D1 (ver abajo).

**Run real 19** (detalle en `docs/SUPABASE_VALIDATION.md`, «Resultado: run
19, servicios del servidor (SVC/GC)»)

| Dato | Valor |
|---|---|
| URL | https://github.com/tackiie416/roomly/actions/runs/38106687478 |
| Commit validado | `92fb757948e1cf9cc53321da1cc6efb5a596c59a` (`master`, merge del PR #17) |
| Parámetros | `confirm_project=roomly-validation-3`, `apply_migrations=false`, `run_e2e_real=false` |
| Lanzamiento | Manual (`workflow_dispatch`), una sola vez, con autorización expresa del propietario. Del 2026-10-11 02:54:57 a 02:58:05 UTC, primer intento |

- **Jobs:**
  - guard: en verde.
  - migrate: omitido, como debía.
  - preflight: P0–P6 en verde.
  - sql-suite: `tests/db/01`–`14` completados en Supabase real.
    - Las 305 aserciones son las de la suite y el código revisado.
    - **No** se contaron en el log, porque no se pudo descargar entero.
  - api-suite: **62/62**. Son las 52 anteriores más 10 nuevas:
    - **SVC 6/6:** SVC1–SVC4 y los dos casos de SVC5;
    - **GC 4/4.**
  - auth-redirects: AU3/AU5 16/16.
  - e2e-real: omitido, como debía. No se abrió el registro ni se enviaron
    emails.
- **Qué se probó de verdad:**
  - los servicios `saveQuestionnaireAnswers` y `getCandidates`;
  - llamados desde el runner, con el JWT real del usuario y service_role
    inyectado en el runner;
  - son los casos de servicio de la v2:
    - SVC1–SVC4 guardan respuestas de la v2, incluido el paso de la v1 a la
      v2;
    - SVC5 rechaza, sin escribir, un id de la v1 y una respuesta fuera de
      escala;
    - GC1–GC4 trabajan con candidatos de la v2 y los filtros reales de
      versión. GC2 excluye el test v1 y el borrador v2;
  - GC4 comprobó en la respuesta cruda de PostgREST los filtros reales
    (`!inner`, versión y test completado).
  - No valida el runtime completo de Next.js ni una aplicación desplegada
    con la clave real.
- **Limpieza:**
  - el teardown terminó sin errores, sin «Teardown incompleto»;
  - no quedaron filas de los usuarios de prueba en `profiles`,
    `housing_preferences` ni `compatibility_responses`.
  - Lo comprueba **el propio workflow**: no hubo inspección remota
    independiente del proyecto.
- **Qué no cubre:**
  - el runtime completo de Next.js;
  - el recorrido en el navegador, porque E2 se omitió. El último E2 real es
    el del run 18, con la v1 y hasta `/test`;
  - la combinación «Next.js en ejecución + cliente admin», que sigue siendo
    un riesgo aceptado (`docs/SECURITY.md`).
- `uwxb…` (`roomly-validation-2`) no se tocó.

**Configuración privada aparte y D1** (PR #19)
- **Problema:** `lib/env.ts` lo importa también el cliente del navegador
  (`lib/supabase/client.ts`). Tenía, a nivel de módulo, el esquema Zod de
  `SUPABASE_SERVICE_ROLE_KEY`, y el build de E1 metía el **nombre** de la
  variable en un chunk público de `.next/static`. El valor no llegaba.
- **Cambio:**
  - `lib/env.server.ts` (nuevo, `import "server-only"`) con el esquema y
    `getServiceRoleKey()`;
  - `lib/env.ts`, solo con la configuración pública;
  - `lib/supabase/admin.ts` importa del módulo privado.

  No cambian el comportamiento del cliente admin ni los mensajes de error.
- **Tests estáticos:**
  - `admin-client-usage`:
    - la clave solo la leen `lib/env.server.ts` y `lib/supabase/admin.ts`;
    - solo el cliente admin importa el módulo privado, y ningún componente
      de cliente lo hace;
    - `lib/env.server.ts` empieza por `server-only`.
  - `env`: `lib/env.ts` solo exporta `getPublicEnv` y `formatEnvIssues`.
  - `validation-infra`: la regla que prohíbe la clave en los specs de E1 no
    cambia, salvo para D1. Esa excepción es la opción A, autorizada por el
    propietario. D1 tiene su propia regla, más estricta:
    - importaciones fijas;
    - sin `process`, red, fixtures de navegador ni escritura.
- **D1** (`tests/e2e/local/no-service-key-in-client.spec.ts`, 2 tests dentro
  de E1):
  - comprueba que el build esté completo (`BUILD_ID`, `build-manifest.json`,
    chunks y HTML prerenderizado);
  - después lee byte a byte `.next/static` y el HTML y los RSC
    prerenderizados;
  - busca el valor ficticio de la clave y el nombre de la variable;
  - solo informa del tipo de coincidencia y de la ruta relativa.
- **Resultados:**
  - en CI #43 y #44: 1030/1030 y E1 32/32, con D1 en verde;
  - los controles negativos fueron **locales** (sesión de Claude Code,
    detalle en `docs/TESTING.md`, «D1»). La CI solo ejecuta el caso
    positivo.
    - D1 falló en 13 de 13 casos sobre una copia del build.
    - Con el esquema de vuelta en `lib/env.ts`, D1 falló en el build real.
    - Importar el módulo privado desde el cliente hizo fallar el build.
    - `validation-infra` falló en 17 de 17 casos, y `admin-client-usage` y
      `env` en 8 de 8.
- **Límites:**
  - D1 es un control estático de exposición accidental sobre el build de E1,
    con una clave ficticia;
  - no inspecciona el HTML que se genera en cada petición, ni otros
    entornos, ni la clave real.
- **Observaciones menores de la revisión, sin corregir:**
  - D1 no inspecciona los `.body` prerenderizados;
  - `code()` quita lo que va después de `//` también dentro de cadenas;
  - la regla de importaciones no ve un `import()` con plantilla de texto;
  - `docs/TESTING.md` dice «CI, en el PR» en las filas de 1030/1030 y 32/32.

**Qué demuestra cada cosa** (no confundirlas)
- **CI (`ci.yml`):** local y simulada. Ejecuta los unitarios y el build, E1
  contra el Supabase simulado y `db-security` contra PostgreSQL local. No
  toca Supabase real.
- **Run 19:** validación real **de servicios** (SVC/GC) desde el runner. No
  es una validación del producto completo.
- **Runtime completo de Next.js con la clave real (staging): pendiente.**
  No se ha validado un entorno de staging con la clave real.
  - Hecho observado el 2026-10-12 en GitHub: el PR #20 recibió un comentario
    de Netlify que anunciaba un Deploy Preview listo
    (`lovely-tulumba-009360`), y tres checks de Netlify.
  - El repositorio no contiene configuración de Netlify.
  - Sin verificar:
    - qué código publica ese preview;
    - qué variables usa;
    - cómo se conectó la integración.
  - No se puede afirmar que ese preview equivalga a un entorno de staging
    validado.
- **D1:** el build de E1 con una clave ficticia. No demuestra la seguridad
  de todos los entornos.
- **Limpieza del run 19:** verificada por el propio workflow, sin
  inspección remota independiente.

**Qué se hizo** (solo documentación, sin commit al escribir esta entrada)
- `PROGRESS.md`: esta entrada. Las anteriores no se tocan.
- `CLAUDE.md`: el resumen del estado actual de la Fase 3, «Testing»,
  «Funcionalidades terminadas» y «Pendiente de decisión humana». No cambian
  las reglas de seguridad, D6 = B ni las reglas de avance entre fases.
- `docs/ROADMAP.md`: el estado de la Fase 3, lo hecho después de la
  implementación y la lista de pendientes. El orden de las fases no cambia.
- La revisión del PR #20 encontró dos imprecisiones, ya corregidas en esta
  misma entrada y en los otros dos archivos:
  - varias frases daban a entender que la v2 nunca había pasado por
    Supabase real;
  - se afirmaba que no había ningún entorno desplegado, sin tener en cuenta
    el Deploy Preview de Netlify.
- No se tocó código, tests, workflows, migraciones ni otros documentos.

**Pendiente (Fase 3 NO cerrada)**
- **Decisiones funcionales del propietario** (sin cambios):
  - mejoras del test que necesitan código: paginación, señalar las preguntas
    sin responder y una confirmación al terminar;
  - el texto «Por qué encajáis»;
  - revisión legal de los datos de tabaco y del acceso operativo a las
    respuestas.
- **Validación:**
  - el runtime de Next.js en staging con la clave real, antes del primer
    despliegue. Lo decide y lo autoriza el propietario;
  - sin E2 real desde el run 18 (v1, hasta `/test`): cualquier E2 nuevo,
    con autorización expresa.
- **Integración de Netlify:** revisar qué publica el Deploy Preview, con qué
  variables y quién la conectó es una tarea aparte, con su propia
  autorización. En esta sesión no se abrió la vista previa ni se consultó
  Netlify.
- **Trabajo técnico, con autorización:**
  - la comprobación de `compatibility_responses` en `cleanup.mjs`;
  - las observaciones menores de D1.
- **Hallazgos de la sesión 37, sin corregir.** Ningún PR #14–#19 tocó esos
  archivos:
  - la pestaña de `/test` abierta antes de la v2;
  - `getCandidates` omite en silencio los `not_comparable`
    (`lib/services/matching.ts:323`);
  - la cabecera de `questionnaire.ts` sigue diciendo «borrador».
- **Tareas operativas:**
  - `SUPABASE_SERVICE_ROLE_KEY` en el servidor de producción;
  - rotar las claves de `uwxb…` y pausarlo;
  - cualquier run nuevo contra `roomly-validation-3`, siempre con
    `apply_migrations=false` y con autorización expresa.
- Marcar `NEXT_PHASE_AUDIT.md` como histórico (sesión 36): sigue sin hacer.
- No se avanza a la Fase 4 ni se adelanta la Fase 5a: el orden de las fases
  y su cierre los decide el propietario.

---

## 2026-10-10 — Sesión 37: versión 2 del cuestionario, S1–S4 (Fase 3 NO cerrada)

**Contexto**
- Una auditoría de impacto de solo lectura comparó tres opciones para
  S1–S4:
  - A: v2 antes del lanzamiento;
  - B: mantener la v1 y aplazar;
  - C: descartar.
- El propietario autorizó el 2026-10-10 la opción A, con la lectura estricta
  de D15a. La autorización cubre la implementación y sus pruebas, no commit,
  push, PR ni cambios en servicios externos.
- **Estado inicial de Git:**
  - rama `claude/gifted-noether-y98vc6` en `ea0afb1`, limpia;
  - una por detrás de `origin/master` (`21df385`, merge del PR #12);
  - actualizada por fast-forward a `21df385`.

**Qué se hizo** (sin commit al escribir esta entrada)
- **`lib/matching/questionnaire.ts`:**
  - la v1 (`QUESTIONNAIRE_V1`) queda como histórica, sin cambios;
  - la v2 (`QUESTIONNAIRE_V2`) toma las 29 preguntas de la v1, en el mismo
    orden, y sustituye ocho;
  - `CURRENT_QUESTIONNAIRE_VERSION = 2` y `QUESTIONNAIRES = { 1, 2 }`.

  | v1 | v2 | Cambio |
  |---|---|---|
  | `noise_own`, `noise_tolerance` | `noise_own_v2`, `noise_tolerance_v2` | S1: el extremo 5 es «Mucho» (antes «Bastante»); misma escala y orientación |
  | `party_own`, `party_tolerance` | `party_own_v2`, `party_tolerance_v2` | S2: la tolerancia es a las fiestas que organiza un compañero; la conducta cambia de id por su pareja |
  | `guests_overnight_own`, `guests_overnight_tolerance` | `…_own_v2`, `…_tolerance_v2` | S3: alguien invitado por ti / por un compañero se queda a dormir en casa |
  | `pets_own`, `pets_tolerance` | `pets_own_v2`, `pets_tolerance_v2` | S4: «¿Vas a tener alguna mascota en el piso?», con los ejemplos «(pez, roedor, pájaro…)» en las dos; la tolerancia cambia de id por su pareja |

  - Las otras 21 preguntas son los mismos objetos en las dos versiones.
  - Los pesos, las categorías, las escalas, los valores y el orden no
    cambian.
- **`lib/matching/score.ts` y `types.ts`:**
  - `directionQuestionIds(questionnaire)` saca del cuestionario que se
    compara las preguntas de la dirección:
    - la tolerancia de la única pareja de Ruido, recíproca con su conducta;
    - `schedule_bedtime`, `schedule_wakeup` y `rules_quiet_hours`, de
      similitud y en su categoría.
  - Si falta alguna, `calculateCompatibility` devuelve `not_comparable` con
    el motivo nuevo `invalid_questionnaire`. Sigue sin lanzar.
  - Las fórmulas del score y el contrato de las explicaciones no cambian.
- **Sin cambios:** los servicios `compatibility` y `matching`,
  `questionnaire-status`, la validación, los filtros, las explicaciones, los
  pesos, las páginas, las migraciones y `tests/db`, `tests/supabase` y la
  api-suite. Todos leen la versión vigente o usan versiones literales en la
  base de datos.
- **Tests unitarios:** 864 → 1013. Detalle en `docs/TESTING.md`, «Fase 3 —
  versión 2 del cuestionario».
  - Nuevos: `questionnaire-versions.test.ts` (22) y
    `matching-score-direction.test.ts` (19).
  - `matching-score.test.ts` corre los casos del motor con la v1 y con la
    v2 (86 → 172).
  - `services-compatibility-versions.test.ts` prueba el paso real de la v1 a
    la v2, sin `vi.mock` (5 → 16).
  - Ajustados a la versión vigente, sin quitar aserciones:
    `services-compatibility` (36), `questionnaire-status` (22 → 26),
    `questionnaire-routes` (25 → 29), `services-matching` (25 → 27) y
    `matching-filters` (33 → 34).
- **E1:**
  - `mock-supabase.mjs`: `seed-candidate` y el endpoint de test nuevo
    `/__test/seed-own-response` (que deja el test propio en una versión
    anterior) exigen una versión válida (ver «Auditorías previas al commit»);
  - `helpers.ts`: `seedCandidate({ version })` y `seedOwnResponse`;
  - `compatibility-flow.spec.ts`:
    - usa la versión y los ids vigentes;
    - una candidata solo con el test v1 no aparece;
    - escenario nuevo del test v1 completado.
- **Documentación:** `CLAUDE.md`, `ROOMLY_MASTER_SPEC.md` (§8–10),
  `docs/ROADMAP.md`, `docs/TESTING.md` y esta entrada.

**Paso de la v1 a la v2** (lo demuestran los tests)
- Un test v1, completado o en borrador, es `outdated`.
  - `/explorar` lleva a `/test`, que avisa («Hemos actualizado el test…»).
  - El formulario trae las 21 respuestas comunes y deja sin responder los
    ocho ids nuevos.
- Las respuestas a los ocho ids de la v1 no se copian a sus `_v2`, ni se
  aceptan del cliente:
  - el esquema estricto las rechaza;
  - un formulario antiguo que las envíe se rechaza entero sin escribir.
- La primera escritura de la v2 sigue D7:
  - con los ocho nuevos, se completa en la misma escritura;
  - sin ellos, o con parte, queda como borrador;
  - el mensaje dice cuántas faltan.
- De una fila de una versión posterior no se usan las respuestas ni se
  escribe nada (D7.5).
- El motor no compara versiones distintas (`version_mismatch`). Unas
  respuestas de la v1 con la versión 2 dan `incomplete_answers`, así que
  nunca se puntúan. F5 y la consulta excluyen el test v1 de los candidatos.
- Sin migración: el CHECK `>= 1` y el trigger (S3/S5) ya permiten subir a la
  versión 2. Lo prueban CR14–CR16 y CRA5.

**Resultados locales** (2026-10-10, rama de trabajo sin commit)
- `npm run test`: 1013/1013.
- `npm run test:db`: 305/305.
  - El cluster local de PostgreSQL 16 estaba parado. Se arrancó con
    `pg_ctlcluster` y se ejecutó como el usuario `postgres`, por la
    autenticación peer.
- `test:infra`: guarda 28, runner SQL 78, preflight 44, actualización
  incremental 8; los cuatro en verde, como en la sesión 32.
- E1: 30/30 con el Chromium preinstalado 1194, contra el Supabase simulado
  (28, más los 2 de `mock-seed-version` que se añadieron tras la auditoría).
  Es orientativo; el de referencia es el de CI.
- `format:check`, `lint`, `typecheck` y `build`: en verde. El build se
  repitió después de E1.
- **Mutación:** volver al id fijo `noise_tolerance` en la dirección hace
  fallar 3 tests (uno de `matching-score-direction` y dos de
  `matching-score`). Se restauró, y los 191 tests de esos dos archivos pasan.
- No se ejecutó nada contra Supabase real ni E2, y no hay CI de estos
  cambios.

**Auditorías previas al commit (solo lectura) y correcciones autorizadas**
- La primera auditoría encontró que las siembras del mock de E1
  (`/__test/seed-candidate` y `/__test/seed-own-response`) no exigían la
  versión, aunque sus comentarios y esta entrada lo afirmaban.
  - `Number(q.get("version"))` convertía una versión ausente, vacía o de
    solo espacios en 0, y `Number.isInteger(0)` la daba por buena: se
    sembraba la versión 0.
  - También aceptaba valores que la columna no admite: «0» y «-1» (los
    rechaza `CHECK >= 1`), «1e0» (PostgreSQL no lo convierte en `integer`) y
    valores mayores que 2147483647 (fuera del rango de `integer`).
- **Corrección** (solo en el mock): `seedVersion` aplica dos reglas
  distintas.
  - **Valor:** el rango de `questionnaire_version` (`integer NOT NULL`,
    `CHECK >= 1`), de 1 a 2147483647.
  - **Formato:** la forma decimal canónica, sin signo, espacios ni ceros a la
    izquierda.
    - Es una convención del mock, acorde con lo que emiten los helpers de
      siembra (`String(version)`), no una exigencia de PostgreSQL.
    - PostgreSQL convierte en 2 textos como `'02'`, `' 2 '` o `'+2'`; el mock
      los rechaza a propósito.
  - Si no se cumplen las dos, la siembra responde 400 antes de guardar nada.
- **Regresión permanente** (`tests/e2e/local/mock-seed-version.spec.ts`, 2
  tests de E1 contra el mock en marcha):
  - 13 versiones no válidas en cada endpoint (`+2`, `02` y ` 2 ` por formato):
    400, y ni se crea el usuario ni cambia el test guardado;
  - se siembran 1, 2 y 2147483647 (el máximo de `integer`), con su valor
    exacto.
  - Contra la versión anterior del mock fallan los 2 tests; contra la
    corregida pasan.
- **Segunda auditoría:** la primera redacción atribuía el formato canónico a
  la columna y presentaba «02» y « 2 » como defectos del mock anterior, y el
  spec no probaba ni 2147483647 ni `+2`. Se corrigió la redacción (mock, spec
  y esta entrada) y se añadieron los dos casos, sin cambiar la validación.
- Sin cambios en el cuestionario, el motor, las migraciones ni el código de
  producción.

**Hallazgos, sin corregir**
- **Pestaña de `/test` abierta antes del despliegue de la v2:** envía ids de
  la v1 y recibe «Campo no permitido» sin guardar nada. Recargar lo
  resuelve. No corrompe datos, pero el mensaje no explica el motivo;
  mejorarlo es una decisión de producto.
- **`getCandidates` omite en silencio los resultados `not_comparable`:**
  - un cuestionario registrado sin sus preguntas de dirección dejaría
    `/explorar` vacío;
  - lo impide el test que exige esas preguntas a cada versión registrada
    (`questionnaire-versions`), que falla en CI;
  - que el servicio falle cerrado ante `invalid_questionnaire` quedó fuera de
    esta autorización.
- La cabecera de `questionnaire.ts` sigue llamando «borrador» a los textos,
  aunque los editoriales ya se aprobaron en el PR #11. No se tocó.

**Pendiente (Fase 3 NO cerrada)**
- **Con autorización:** commit, push, PR y CI de la v2. Después, decidir si
  necesita un run real: el E2 real llega hasta `/test`, y la suite SQL 14 y
  CRA1–CRA6 no dependen del cuestionario.
- **Decisiones funcionales del propietario:**
  - mejoras del test que necesitan código: paginación, señalar las preguntas
    sin responder y una confirmación al terminar;
  - el texto «Por qué encajáis»;
  - revisión legal de los datos de tabaco y del acceso operativo a las
    respuestas.
- **Trabajo técnico, con autorización:** la comprobación de
  `compatibility_responses` en `cleanup.mjs`.
- **Tareas operativas:**
  - `SUPABASE_SERVICE_ROLE_KEY` en el servidor de producción;
  - rotar las claves de `uwxb…` y pausarlo;
  - cualquier run nuevo contra `roomly-validation-3`, siempre con
    `apply_migrations=false`.
- Marcar `NEXT_PHASE_AUDIT.md` como histórico (sesión 36).

---

## 2026-10-09 — Sesión 36: sincronización documental de la Fase 3 tras el PR #11 (Fase 3 NO cerrada)

**Contexto**
- El PR #11 (textos del cuestionario, sesión 35) se fusionó en `master`
  (`83654eb`).
- `CLAUDE.md`, `docs/ROADMAP.md`, `docs/TESTING.md` y §8 de
  `ROOMLY_MASTER_SPEC.md` seguían describiendo la Fase 3 como
  implementación local, sin CI ni validación real, o con los textos
  pendientes.

**Estado verificado de la Fase 3** (API de GitHub y git, 2026-10-09)
- **Integración en `master`**, cada PR con su CI en el head y después del
  merge, todas en verde y al primer intento:

  | PR | Contenido | Head | CI del head | Merge | CI del merge |
  |---|---|---|---|---|---|
  | #7 | Implementación | `1c56f14` | CI #16 (`37841102492`) | `f34b2c8` | CI #17 (`37842633590`) |
  | #8 | Marca `roomly-validation-3` | `5a3815b` | CI #18 (`37844991557`) | `f619812` | CI #19 (`37849765647`) |
  | #9 | Documentación del run 16 | `234e171` | CI #20 (`37995842507`) | `6dae75f` | CI #21 (`37996437980`) |
  | #10 | Documentación de los runs 17 y 18 | `ba9c041` | CI #22 (`38000510505`) | `de68ef1` | CI #23 (`38000936759`) |
  | #11 | Textos editoriales (E1–E19, G1–G4, S5) | `92429b7` | CI #24 (`38002378653`) | `83654eb` | CI #25 (`38003093188`) |

  - CI #25, en sus logs: 864/864 unitarios y E1 27/27. En `db-security`
    pasaron `tests/db/run.sh` y los cuatro selftests (la API da el resultado
    de cada paso; el recuento de aserciones no se extrajo).
  - El primer run del PR #7 (`37677719363`, sobre `27beca6`) se quedó
    colgado en su primer intento y falló en el segundo por dos defectos de
    test, corregidos en `1c56f14`; no forma parte de la tabla.
- **Validación real en `roomly-validation-3`** (workflow manual, `master`,
  primer intento cada uno):
  - **run 16** (`37994799026`, `f619812`, `apply_migrations=true`): los 6
    jobs que se ejecutan en verde y el E2 omitido. Es la validación
    estructural.
  - **run 17** (`37998858090`, `6dae75f`): falló el job del E2 por
    configuración (`E2E_MAILBOX_CONFIG`); los demás jobs, en verde, y
    migrate omitido.
  - **run 18** (`37999470912`, `6dae75f`, `run_e2e_real=true`): todos en
    verde y migrate omitido. Es el E2 real, que llega hasta `/test`.
  - No hay ningún run de validación real posterior al 18.
- **Qué demuestra cada cosa:**
  - la CI corre contra PostgreSQL local y el Supabase simulado;
  - los runs 16 y 18 son los únicos contra Supabase real;
  - el E2 real (run 18) no guarda el test ni abre `/explorar` (D6 = B);
  - los textos del PR #11 no han pasado por un run real.
- **En local, esta sesión:** `npm test` 864/864 sobre `83654eb`. No se
  repitieron `test:db`, `test:infra` ni E1; sus últimos resultados locales
  son de las sesiones 32 y 35.
- **Registro de Auth de `roomly-validation-3`:** la sesión 34 lo dejó como
  pendiente de confirmar. El propietario declaró el 2026-10-09, después de
  esa sesión, que está cerrado. No está verificado de forma independiente.

**Qué se hizo** (solo documentación, sin commit al escribir esta entrada)
- `CLAUDE.md`: «Estado actual» de la Fase 3, separando lo integrado y
  validado de las decisiones funcionales, el trabajo técnico y las tareas
  operativas pendientes; también «Testing», «Funcionalidades terminadas» y
  «Pendiente de decisión humana».
- `docs/ROADMAP.md`: estado de la Fase 3, lo hecho después de la
  implementación local y la lista de pendientes.
- `docs/TESTING.md`: estado actual, `npm run test` 862 → 864, las filas de CI
  de `test:db`, E1, `migration-upgrade-selftest.sh` y `ci.yml`, y el
  registro de Auth.
- `ROOMLY_MASTER_SPEC.md` §8: los textos editoriales, integrados; S1–S4,
  abiertos.
- No se tocó código, tests, el cuestionario, migraciones ni otros
  documentos.

**Pendiente (Fase 3 NO cerrada)**
- **Decisiones funcionales del propietario:**
  1. S1–S4 y su versionado: id nuevo y versión 2, o descartarlos. Mientras
     S4 no se aplique, `pets_own` y `pets_tolerance` usan ejemplos distintos.
  2. Mejoras del test que necesitan código: paginación, señalar las
     preguntas sin responder y una confirmación al terminar. Sin implementar
     en `83654eb`.
  3. El texto «Por qué encajáis» de `/explorar` (lo comprueba E1).
  4. Revisión legal de los datos de tabaco y del acceso operativo a las
     respuestas.
- **Trabajo técnico, con autorización:** la comprobación de
  `compatibility_responses` en `cleanup.mjs`, que hoy verifica `profiles` y
  `housing_preferences`.
- **Tareas operativas, con intervención o autorización del propietario:**
  1. `SUPABASE_SERVICE_ROLE_KEY` en el servidor de producción; no existe
     despliegue y no se puede verificar desde el repositorio.
  2. Rotar las claves de `uwxb…` y pausarlo.
  3. Cualquier run nuevo contra `roomly-validation-3`, siempre con
     `apply_migrations=false`.

**Hallazgo, sin corregir**
- `NEXT_PHASE_AUDIT.md` es una auditoría histórica: su última actualización
  es del 2026-10-07.
  - Su cabecera ya dice que las secciones 1, 2, 4 y 5 son la foto anterior a
    la implementación; por ejemplo, la sección 2 describe `lib/matching/`
    como vacío.
  - Su sección 6 («Estado tras la implementación local», 2026-10-07) sigue
    listando como pendientes la CI en un PR, la validación real, el E2 y los
    textos, ya hechos, y no está marcada como superada.
  - Conviene decidir si se marca entero como histórico y remite a
    `PROGRESS.md` y `docs/ROADMAP.md`.

---

## 2026-10-09 — Sesión 35: textos del cuestionario, mejoras editoriales (Fase 3 NO cerrada)

**Contexto**
- Auditoría previa de solo lectura de los textos del cuestionario v1:
  29 preguntas.
  - IDs, orden, escalas, categorías, tipos y parejas coinciden con la
    especificación.
  - Los cambios propuestos se clasificaron en editoriales (E1–E19, G1–G4) y
    semánticos (S1–S5); ninguno técnico.
- El propietario aprobó E1–E19, G1–G4 y S5, y excluyó S1–S4.

**Qué se hizo**
- **`lib/matching/questionnaire.ts`:** solo textos y etiquetas visibles.
  - Preguntas: E1 `clean_common_standard`, E2 `clean_frequency`,
    E3 `kitchen_after_cooking`, E4 `share_basics`,
    E5 `rules_cleaning_rota`, E6 `schedule_bedtime` (formato horario),
    E7 `schedule_wakeup`, E8 `noise_own` (solo el texto),
    E9 `noise_tolerance` (solo el texto), E10 `rules_quiet_hours`.
  - Más preguntas: E11 «Cada semana o más» (etiqueta común a `party_own` y
    `party_tolerance`), E12 `smoke_own`, E13 `smoke_tolerance`,
    E14 `pets_tolerance`, E15 `study_at_home`,
    E16 `remote_calls_common_tolerance` (alineada con su conducta),
    E17 `communication_style`, E18 `conflict_approach`, E19 `rules_explicit`
    (el orden del texto sigue al de la escala).
  - **S5:** la misma ayuda bajo `guests_own` y `guests_tolerance`: «Sin
    contar quien se queda a dormir: eso va en otra pregunta.».
  - Sin cambios: `clean_dishes`, `guests_overnight_own`,
    `guests_overnight_tolerance`, `pets_own`, `remote_calls_common_own`,
    `social_with_flatmates` y `privacy_time_alone`.
- **`lib/matching/types.ts` y `components/questionnaire/questionnaire-form.tsx`:**
  - campo opcional `help` en `Question`, solo presentación (no se guarda,
    valida ni puntúa);
  - el formulario lo muestra bajo el enunciado y lo enlaza con
    `aria-describedby`. Es el único cambio fuera de los textos, necesario
    para S5.
- **`app/(app)/test/page.tsx`:**
  - G1: introducción. Compatibilidad orientativa, que no garantiza la
    convivencia; las demás personas no ven las respuestas, solo un
    porcentaje y frases generales.
  - G2: instrucciones. Responder todo, guardado parcial, escalas 1–5 y
    responder pensando en el piso si aún no se vive en él.
  - G3: aviso de versión actualizada.
- **`lib/validation/compatibility.ts`:** G4, «Elige una opción».
- **Textos sin cambios:**
  - los que comprueban E1 y E2: título «Test de convivencia», «Guardar
    respuestas», «Guardar cambios», «Guardando…», «Llevas N de 29
    preguntas…», «Progreso guardado…» y «Ya has completado el test…»;
  - los errores generales.

**Contrato técnico, comprobado**
- Comparación programática del cuestionario antes y después: **idénticos**
  la versión (1), las 29 preguntas, IDs, orden, categorías, tipos, escalas,
  parejas y claves de etiqueta.
- Sin cambios en `CURRENT_QUESTIONNAIRE_VERSION`, el motor, los pesos, las
  migraciones, el esquema ni la reutilización de respuestas.
- Ningún test se modificó.

**Resultados locales**
- `test` 864/864; lint, typecheck, `format:check` y build en verde.
- E1 27/27 en local (Supabase simulado, sin servicios externos).
- Una aserción temporal, no commiteada, confirmó que la ayuda S5 aparece
  bajo las preguntas 14 y 15 con su `aria-describedby`. Confirmó también que
  se ven la introducción y las instrucciones.

**Pendiente (Fase 3 NO cerrada)**
1. **S1–S4, sin aplicar**, y la decisión de versionado: si requieren id nuevo
   y versión 2 del cuestionario, o se descartan.
   - S1: extremo de la escala de ruido.
   - S2: tolerancia a fiestas organizadas por un compañero.
   - S3: quién invita a quien se queda a dormir.
   - S4: tener o traer una mascota al piso.
   - Con S4 sin aplicar, `pets_own` sigue con «Pequeña (pez, roedor…)»
     mientras `pets_tolerance` (E14) ya cita «pez, roedor, pájaro…».
2. Fuera de alcance, porque necesitan cambios funcionales: paginación,
   marcar las preguntas sin responder y confirmación al terminar.
3. `SUPABASE_SERVICE_ROLE_KEY` en el servidor de producción.
4. Actualizar `CLAUDE.md` («Estado actual»).
5. El pendiente operativo de `uwxb…`, sin tocar.

---

## 2026-10-09 — Sesión 34: E2 real de la Fase 3 en `roomly-validation-3`, runs 17 y 18 (Fase 3 NO cerrada)

**Contexto**
- El PR #9 (documentación del run 16) se fusionó en `master` (`6dae75f`).
- Auditoría de solo lectura del E2: nombres exactos de los secrets y de la
  variable, el recorrido, la preparación y la limpieza. Conclusión: el E2
  no necesitaba cambios de código, solo configuración manual del
  propietario.
- El propietario configuró, sin compartir valores:
  - el SMTP de Mailtrap en `roomly-validation-3`, reutilizando el sandbox de
    la 2.8, porque su plan no permite otro;
  - `E2E_EMAIL_TEMPLATE` y `E2E_MAILBOX_CONFIG` (secrets) y
    `E2E_MAILBOX_ADAPTER` (variable) en el Environment
    `roomly-validation-3`.
  - Abrió el registro de Auth para cada ventana del E2 y autorizó cada run
    de forma explícita.

**Qué se hizo**
- **Run 17** (`37998858090`, `master` @ `6dae75f`):
  - `confirm_project=roomly-validation-3`, `apply_migrations=false`,
    `run_e2e_real=true`;
  - según la API de GitHub, del 2026-10-09 22:22:29 UTC al 22:25:49 UTC,
    primer intento.
  - Guard, P0–P6, la suite SQL, la api-suite y AU3/AU5 en verde; migrate,
    omitido.
  - **E2: falló a los 267 ms con «E2E_MAILBOX_CONFIG no es un JSON
    válido»**, al cargar el adaptador del buzón y antes de abrir `/login`.
    **No se pidió ningún magic link, no se envió ningún email y no se creó
    ningún usuario.**
  - Preparación: «Auth con email y registro activos» y «0 usuario(s) de
    prueba borrado(s)».
  - Limpieza: «0 usuario(s) de prueba borrado(s), sin datos asociados» y
    aviso de registro abierto; después falló al vaciar el buzón por el mismo
    motivo.
  - Es el mismo fallo que el run 14 de la 2.8. El propietario corrigió el
    secret y no se repitió el run sin autorización.
- **Run 18** (`37999470912`, `master` @ `6dae75f`):
  - los mismos parámetros que el 17;
  - según la API de GitHub, del 2026-10-09 22:29:12 UTC al 22:33:02 UTC,
    primer intento; **todo en verde**.
  - **guard:** destino verificado como `roomly-validation-3`.
  - **migrate:** omitido, como debía.
  - **preflight:** P0–P6 superadas.
  - **sql-suite:** 305/305 en 14 archivos, más las 15 comprobaciones del
    runner, sin restos.
  - **api-suite:** 52/52, con CRA1–CRA6.
  - **auth-redirects:** AU3/AU5 16/16.
  - **e2e-real:**
    - preparación: «Auth con email y registro activos» y 0 restos;
    - spec 1/1 (20,8 s): `/login` → `signInWithOtp` → email real en
      Mailtrap → enlace a `/auth/v1/verify` validado → `/callback?code=` con
      PKCE → onboarding → **`/test`** («Test de convivencia») → `/perfil` →
      `/preferencias` → `/ajustes` → logout;
    - sin service_role en la app ni en Playwright, sin guardar el test y sin
      `/explorar`.
  - **Limpieza:** «1 usuario(s) de prueba borrado(s), sin datos asociados» y
    «mensajes del buzón de prueba borrados».
  - Avisó de que **el registro público seguía abierto**. El cierre manual
    posterior corresponde al propietario y **esta sesión no lo ha
    verificado**.
- **Documentación:**
  - «Resultado de la Fase 3: E2 real» en `docs/SUPABASE_VALIDATION.md`, con
    el plan de la Fase 3 al día;
  - filas de Supabase real en `docs/TESTING.md`;
  - esta entrada.

**Qué no se tocó**
- `uwxb…` (`roomly-validation-2`), su Environment y sus secrets.
- Ningún secret, Environment, configuración de Supabase ni de Mailtrap: la
  configuración y el secret corregido son del propietario.
- Ni código, ni migraciones, ni tests, ni workflows.

**Hallazgo, sin corregir porque necesitaría cambiar código**
- La verificación de `cleanup.mjs` comprueba `profiles` y
  `housing_preferences`, pero no `compatibility_responses`.
- No afecta a este E2: no escribe en esa tabla y, además, cae en cascada
  desde `profiles`.
- Una consulta de solo lectura en el SQL Editor lo cubre (ver la auditoría
  previa al run).

**Estado de la Fase 3**
- La validación real está completa: estructural en el run 16 y E2 en el
  run 18.
- **La Fase 3 NO está cerrada.** Queda:
  1. confirmar que el registro de Auth de `roomly-validation-3` está
     cerrado;
  2. textos finales del cuestionario;
  3. `SUPABASE_SERVICE_ROLE_KEY` en el servidor de producción;
  4. actualizar `CLAUDE.md` («Estado actual») con los runs 16–18, que esta
     tarea no tocaba;
  5. el pendiente operativo de `uwxb…` (rotar claves y pausar), sin tocar.

---

## 2026-10-09 — Sesión 33: primera validación real de la Fase 3 en `roomly-validation-3` (Fase 3 NO cerrada)

**Contexto**
- El PR #8 (marca `roomly-validation-3`) se fusionó en `master` (`f619812`)
  con los tres checks en verde.
- El propietario creó a mano, después del merge:
  - el proyecto `roomly-validation-3`, con su marca y su configuración de
    Auth;
  - el GitHub Environment `roomly-validation-3`, con sus secrets.
  - Lo creó él, no Claude: esta sesión no tiene acceso a Supabase, y la API
    de GitHub no le deja listar Environments ni secrets.

**Qué se hizo**
- **Comprobación previa:**
  - `master` contiene `f619812`;
  - el workflow solo se lanza a mano y tiene tres inputs: `confirm_project`,
    `apply_migrations` y `run_e2e_real`;
  - los 7 jobs usan `environment: roomly-validation-3`, y la guarda, la P0
    y la confirmación exigen esa marca;
  - la clave service_role nunca llega a la app ni a Playwright;
  - los secrets no se pudieron listar (403): los verificó el job `guard`,
    sin imprimir nada, antes de cualquier escritura.
- **Run 16** (`37994799026`):
  - lanzado con autorización explícita: `workflow_dispatch` sobre `master`,
    con `confirm_project=roomly-validation-3`, `apply_migrations=true` y
    `run_e2e_real=false`;
  - según la API de GitHub, del 2026-10-09 21:39:57 UTC al 21:43:41 UTC,
    en el primer intento, sin fallos ni reintentos.
  - **guard:** destino verificado como `roomly-validation-3` (coherencia
    local + marca del proyecto).
  - **migrate:** las 10 migraciones y `seed.sql`, en una transacción.
  - **preflight:** P0–P6 superadas; 18 tablas, 37 políticas, 13 triggers y
    11 funciones (PostgreSQL 17.11).
  - **sql-suite:** 305/305 en 14 archivos (40 del 14), cada uno revertido;
    las 15 comprobaciones del runner, en verde y sin restos.
  - **api-suite:** 52/52, con CRA1–CRA6 por primera vez en Supabase real.
  - **auth-redirects:** AU3/AU5 16/16.
  - **e2e-real:** omitido (`run_e2e_real=false`).
- **Documentación:** «Resultado de la Fase 3» en
  `docs/SUPABASE_VALIDATION.md`, filas de Supabase real en
  `docs/TESTING.md` y esta entrada.

**Qué no se tocó**
- `uwxb…` (`roomly-validation-2`), su Environment y sus secrets.
- Ningún otro proyecto, secret, Environment, SMTP ni configuración de
  Supabase.
- Sin E1 ni E2, y sin abrir el registro.
- Ni código, ni migraciones, ni tests, ni workflows.

**Qué queda (Fase 3 NO cerrada)**
1. E2 con destino `/test` en `roomly-validation-3`:
   - SMTP de Mailtrap;
   - `E2E_EMAIL_TEMPLATE`, `E2E_MAILBOX_CONFIG` y `E2E_MAILBOX_ADAPTER` en
     el Environment;
   - una ventana de registro;
   - run con `apply_migrations=false` y `run_e2e_real=true`;
   - cada paso con su autorización.
2. Textos finales del cuestionario.
3. `SUPABASE_SERVICE_ROLE_KEY` en el servidor de producción.
4. Pendiente operativo de `uwxb…` (rotar claves y pausar), sin tocar.
5. `CLAUDE.md` («Estado actual») todavía no recoge el run 16. Este cambio se
   limitó a los tres documentos autorizados.

---

## 2026-10-08 — Sesión 32: marca `roomly-validation-3` para la validación real de la Fase 3 (Fase 3 NO cerrada)

**Contexto**
- El PR #7 (Fase 3 local + corrección de E1) se fusionó en `master`
  (`f34b2c8`), con los tres checks en verde.
- El propietario autorizó `roomly-validation-3` como marca, GitHub
  Environment y valor de `confirm_project` del proyecto nuevo.

**Qué se hizo** (solo infraestructura de validación y documentación)
- **Marca funcional `roomly-validation-3`:**
  - `tests/supabase/guard.sh`;
  - P0 de `tests/supabase/preflight.sql`;
  - `supabase-validation.yml`: `environment:` de los 7 jobs,
    `confirm_project` y comentarios. Los nombres del job y del paso de la
    suite SQL dicen ahora 01–14.
- **Aislamiento de `uwxb…` (marca `roomly-validation-2`), con tests:**
  - `guard-selftest.sh` (22 → 28): la guarda rechaza unos secrets
    coherentes de un proyecto con esa marca. Contra él abortan
    `apply-migrations` (sin crear nada), `run-preflight`, `run-sql-suite` y
    `preflight.sql` sin la guarda.
  - `preflight-selftest.sh` (43 → 44): mutación de P0 con esa marca.
  - `sql-suite-selftest.sh` (75 → 78): caso H con esa marca, en la suite y
    en la P0 de cada sesión.
  - `tests/unit/validation-infra.test.ts`: la marca nueva en guarda, P0 y
    workflow; `roomly-validation-2` no aparece en ningún punto de entrada
    ejecutable (workflows, `tests/supabase/` salvo los auto-tests,
    `tests/e2e/real/`, api-suite, `playwright.real.config.ts`); los
    auto-tests contienen los casos de aislamiento.
- **Comentarios y mensajes:** api-suite, `cleanup.mjs`, `mailtrap.mjs`,
  `student-real.spec.ts` y `ci.yml`.
- **Documentación:**
  - `docs/SUPABASE_VALIDATION.md`: proyecto P1, marca, Environment,
    `confirm_project`, recuentos de los auto-tests y plan de la Fase 3;
  - `docs/ENVIRONMENT.md`, `docs/SECURITY.md`, `docs/TESTING.md` y
    `docs/ROADMAP.md`: las líneas que describen la marca o el Environment
    actuales;
  - `CLAUDE.md`: la descripción de `test:e2e:real`;
  - textos desfasados: «7 migraciones» → 10 y la suite «01–13» → «01–14»
    (305 aserciones), solo donde describen el estado actual.

**Problemas encontrados**
- `docs/SUPABASE_VALIDATION.md` y `docs/TESTING.md` decían que
  `guard-selftest.sh` tenía 19 comprobaciones; en realidad eran 22 desde
  las 3 de diagnóstico del PR #5. Corregido con el recuento nuevo (28).

**Decisiones técnicas**
- Las referencias históricas a `roomly-validation-2` / `roomly-validation-2b`
  se mantienen, porque describen el proyecto anterior y los runs 13 y 15:
  - los resultados de la 2.8 (9 migraciones, suite 01–13);
  - este log;
  - `CLAUDE.md`, `NEXT_PHASE_AUDIT.md`, `docs/ROADMAP.md`,
    `docs/DATABASE.md` y `docs/TESTING.md`.
  Ninguna participa en una guarda, un Environment ni un workflow.
- El Environment `roomly-validation-2` y sus secrets no se tocan: el
  workflow ya no los usa.

**Resultados locales**
- `test:infra` en verde: guarda 28, runner SQL 78, preflight 44,
  actualización incremental 8.
- `tests/unit/validation-infra.test.ts` 28/28; `test` 864/864 (862 + los
  2 tests nuevos de aislamiento); `test:db` 305/305; lint, typecheck,
  format y build en verde; los dos workflows se parsean como YAML válido y
  los 7 jobs declaran `environment: roomly-validation-3`.
- E1 no se ejecutó en local: este cambio no toca la app ni sus specs (lo
  ejecuta la CI).
- Sin red: nada contra Supabase real.

**Qué queda (Fase 3 NO cerrada)**
1. Merge de este cambio (`workflow_dispatch` solo existe en `master`).
2. El propietario crea el proyecto `roomly-validation-3` (Free, Frankfurt),
   su marca, Auth (Site URL y Redirect URLs de `localhost:3000`, registro
   desactivado), el Environment `roomly-validation-3` y sus secrets.
3. Run con `apply_migrations=true` y `run_e2e_real=false`; después, el E2
   con destino `/test`. Cada uno con su autorización.
4. Textos finales del cuestionario y `SUPABASE_SERVICE_ROLE_KEY` en
   producción.
5. Pendiente operativo de `uwxb…` (rotar claves y pausar), sin tocar.

---

## 2026-10-07 — Sesión 31: Fase 3 — implementación local (NO cerrada)

**Contexto**
- El PR #6 se fusionó en `master` (`ae5258b`) después de la sesión 30.
- El propietario cerró la especificación de la Fase 3 tras varias rondas de
  propuesta y auditoría sin código: **D1–D18, todas con la opción
  recomendada, y D6 = B**.
- Autorizó la implementación local; no autorizó proyectos Supabase nuevos,
  E2 real, cambios en `uwxb…` ni push.

**Decisiones aplicadas** (especificación cerrada)

*Acceso y escritura*
- **D17**: service_role solo en el servidor, en dos servicios.
- **D18**: el servidor es el único que escribe en `compatibility_responses`.

*Versionado*
- **D15a**: un id nunca cambia de significado, escala, tipo, categoría ni
  pareja.
- **D15b**: al cambiar de versión se reutilizan las respuestas por id.
- **D7**: reglas S1–S6 con los casos D7.1–D7.5.

*Motor*
- **D1**: las parejas conducta/tolerancia valen `min`.
- **D3**: un dato ausente excluye la categoría y se renormaliza.
- **D8**: `BUDGET_GAP_REF = 150`.

*Filtros*
- **D9**: filtro por número de compañeros.
- **D2**: `0` significa «sin compañeros».
- **D10**: los admins no son candidatos.

*Cuestionario y explicaciones*
- **D4**: se elimina `study_silence_need` y `remote_work_calls` pasa a ser la
  pareja `remote_calls_common_own`/`_tolerance`.
- **D16**: los temas de convivencia van dentro de Personalidad (5 %).
- **D11**: se acepta el riesgo residual de las explicaciones.

*Navegación y presentación*
- **D13**: `/explorar`.
- **D5**: siempre `/test` tras el onboarding, sin `next`.
- **D12**: `full_name`.
- **D14**: sin «Ver perfil».

*Validación*
- **D6 = B**: la app del workflow no recibe service_role.

**Qué se hizo**
- **3.1 Base de datos y seguridad**
  - Migración `20261007120000_compatibility_responses_hardening.sql`:
    - S1: versión sin DEFAULT y ≥ 1;
    - S2: `completed_at` admite NULL y no tiene DEFAULT;
    - `anon` sin privilegios; `authenticated` solo SELECT;
    - la política FOR ALL se sustituye por
      `compatibility_responses_select_own` (siguen 37);
    - el trigger `trg_compatibility_responses_integrity` aplica S3, S4 y S6
      y el bloqueo `account_deleted:` a todos los roles. SECURITY INVOKER,
      `search_path` vacío, EXECUTE revocado.
  - `lib/services/compatibility.ts` (`server-only`): lee con el cliente del
    usuario y escribe con `createAdminClient()`; `profile_id` sale de
    `getSessionUserId()`; Zod estricto; versión `CURRENT`; combina lo guardado
    con lo nuevo; D7.1–D7.5.
  - `tests/unit/admin-client-usage.test.ts`.
  - `types/database.ts`: `completed_at` admite NULL. Insert/Update describen
    la escritura del servidor, porque `authenticated` ya no escribe.
- **3.2 Motor** (`lib/matching/`):
  - `questionnaire.ts`: v1, 29 preguntas, `CURRENT_QUESTIONNAIRE_VERSION = 1`;
  - `weights.ts`: pesos de §9, `version`, constantes y orden fijo;
  - `score.ts`: `calculateCompatibility`, r6 y redondeo con la mitad hacia
    arriba, simétrico, `not_comparable` sin excepciones;
  - `explanations.ts`: plantillas por perspectiva, sin cifras;
  - `types.ts`.
- **3.3** `lib/matching/filters.ts`: `passesHardFilters` (ciudad, fechas,
  presupuesto con hueco ≤ 150, compañeros con `máx = 0`) e
  `isEligibleCandidate`. Sin índices nuevos.
- **3.4** `lib/services/matching.ts` (`server-only`):
  - datos propios con el cliente del usuario;
  - **una** consulta cruzada con service_role (`profiles` con
    `housing_preferences!inner` y `compatibility_responses!inner`), columnas
    explícitas y filtros en SQL;
  - después, defensa en profundidad, filtros duros y score en Node;
  - `CandidateDTO` con lista blanca; 20 por página, por score y luego por id;
  - nombres de universidad y barrios solo para la página.
- **3.5** Estados y navegación:
  - `lib/matching/questionnaire-status.ts`: `questionnaireStatus` (la única
    función de estado) y la reutilización por id;
  - guards `requireQuestionnaire` y `requireCompletedQuestionnaire`
    (`lib/auth/session.ts`);
  - Server Action `app/actions/compatibility.ts`; páginas
    `app/(app)/test` y `app/(app)/explorar`;
  - formulario `components/questionnaire/`, que funciona sin JavaScript;
  - `PROTECTED_PREFIXES` con `/test` y `/explorar`; nav con «Explorar» y
    «Test»; el onboarding redirige a `/test`.
  - Se quitó el `.gitkeep` de `app/(app)/explorar`.
- **3.6 Tests**
  - Unitarios: +245, 862 en total.
  - `tests/db/14_compatibility_responses.sql`: 40 aserciones; `test:db`
    305/305.
  - Preflight P3/P4/P6 con 8 mutaciones nuevas en su selftest.
  - `sql-suite-selftest` cuenta los archivos en vez de fijar el número.
  - Nuevo `migration-upgrade-selftest.sh`, en `test:infra` y en CI.
  - api-suite: CRA1–CRA6, sin ejecutar.
  - E1: mock con clave service_role ficticia, `compatibility_responses` y
    consulta embebida; spec `compatibility-flow`; destino `/test` en
    helpers y specs.
  - E2: solo se adaptó el código (`/test`), sin ejecutarlo.
- **3.7** Documentación: `ROOMLY_MASTER_SPEC.md`, `ARCHITECTURE.md`
  (incluido el «todo indexado», corregido), `ROADMAP.md`,
  `NEXT_PHASE_AUDIT.md`, `DATABASE.md`, `SECURITY.md`, `ENVIRONMENT.md`,
  `SUPABASE_VALIDATION.md`, `TESTING.md` y `CLAUDE.md`.

**Resultados (local)**
- `typecheck`, `lint`, `format:check` y `build`: ✅.
- `test`: 862/862.
- `test:db`: 305/305.
- `test:infra`: ✅ (guard, runner 75, preflight 43, actualización 6/6).
- E1: 27/27 con el Chromium preinstalado 1194, resultado orientativo.
- Mutaciones detectadas:
  - migración: 5/5 (sin S4, UPDATE devuelto a `authenticated`, sin bloqueo
    de cuentas eliminadas, SELECT para `anon`, bajar de versión permitido);
  - motor: 7/7.

**Problemas encontrados y cómo se resolvieron (sin cambiar decisiones de
producto)**
- **Clave service_role en E1.** Un test estático prohibía el texto
  `SERVICE_ROLE_KEY` en `playwright.config.ts`, pero la especificación
  prevé «E1 con mock en modo service_role».
  - Se afinó el test: E1 solo puede pasar la clave **ficticia**
    `MOCK_SERVICE_ROLE_KEY`, y E2 conserva la prohibición estricta.
- **Consulta de candidatos.** Se eligió una sola consulta con recursos
  embebidos en vez de varias con `.in(ids)`, para no tener listas de ids que
  crezcan con el número de candidatos. Es una decisión técnica, no de
  producto.
- **Registro común del mock.** El registro de peticiones del mock es común a
  todos los specs; los dos que lo inspeccionan solo miran lo de su propio
  test.
- **Tres errores de mis propios tests**, corregidos (no del código):
  - un seed con 5 en escalas 1–3: no comparable, así que se omite bien;
  - un umbral probado en una categoría que el tope de 3 dejaba fuera;
  - el id de candidato tratado como dato oculto, aunque forma parte del DTO.

**Qué queda (Fase 3 NO cerrada)**
1. Push y CI en verde en un PR, con autorización.
2. Validación real en un proyecto Supabase **nuevo**: crearlo, con su marca,
   Environment y secrets, y adaptar guard, preflight, selftests y workflow.
   `uwxb…` no se toca y ya no encaja con el código de la Fase 3.
3. E2 con destino `/test`, en ese proyecto.
4. Textos y etiquetas finales del cuestionario.
5. `SUPABASE_SERVICE_ROLE_KEY` en el servidor de producción.
6. Pendiente operativo de `uwxb…` (rotar claves, pausar), sin tocar.

---

## 2026-10-06 — Sesión 30: E2 real en verde y cierre de la 2.8 y de la Fase 2 (solo documentación)

**Qué se hizo**
- **Run 14** (`37541867043`, `ec7c3fc`, `apply_migrations=false`,
  `run_e2e_real=true`):
  - estructural en verde;
  - el E2 falló a los 276 ms, al cargar el adaptador y antes de enviar
    ningún email: «E2E_MAILBOX_CONFIG no es un JSON válido»;
  - la limpieza: 0 usuarios;
  - sin residuos ni escrituras.

  El propietario creó de nuevo el secret con un token nuevo de Mailtrap.
- **Run 15** (`37543144825`, `ec7c3fc`, mismos parámetros): **todo en
  verde**.
  - Estructural: guarda, P0–P6, SQL 01–13, supabase-js y AU3/AU5.
  - **E2 real 1/1 (22,1 s):** `/login` → `signInWithOtp` → email real en
    Mailtrap → enlace `/auth/v1/verify` validado → `/callback?code=` con
    PKCE → onboarding → `/perfil`, `/preferencias` y `/ajustes`, guardados y
    releídos → logout → `/perfil` sin sesión vuelve a `/login`.
  - Sin `generateLink` ni `token_hash`.
  - Limpieza: «1 usuario(s) de prueba borrado(s), sin datos asociados» y
    «mensajes del buzón de prueba borrados». Sin residuos.
- **Registro de Auth:** el propietario lo abrió a mano solo para la ventana
  del E2 (runs 14 y 15) y lo cerró a mano después del run 15. El workflow
  avisó de que seguía abierto, como está previsto.
- **Proyecto validado:** `roomly-validation-2b` (ref `uwxb…`, marca
  `roomly-validation-2`). El histórico `roomly-validation` y el retirado
  `qhwu…` no se tocaron.
- **Cierre documental:**
  - la **2.8 queda completada**: estructural en el run 13 y E2 real en el
    run 15;
  - la **Fase 2 queda completada**: 2.0–2.9 cerradas y el criterio de
    aceptación demostrado por el run 15;
  - los runs 3–12 y 14 quedan como diagnóstico en
    `docs/SUPABASE_VALIDATION.md`;
  - `NEXT_PHASE_AUDIT.md` se actualiza: se corrigen las conclusiones sobre
    la Fase 2 abierta y se conservan el análisis de la Fase 3 y las
    discrepancias vigentes;
  - en `TESTING.md` se corrigen las frases antiguas sobre CI;
  - las cabeceras de las sesiones 22 y 23 se anotan sin reescribir su
    contenido.
- **CI del PR #6:** en verde en `f9f08ad` (CI #11) y en `ec7c3fc` (CI #12).

**Qué queda**
- Fusionar el PR #6 en `master`, con autorización aparte.
- Pendiente operativo: rotar claves y pausar o borrar
  `roomly-validation-2b`. Sigue activo, con el esquema, el seed y el SMTP de
  Mailtrap, y se tratará en una acción de seguridad específica.
- Fuera de alcance por decisión del usuario: Google y Apple OAuth, foto de
  perfil (M3) y borrado de cuenta (H6).
- La Fase 3 no se empieza sin confirmación explícita.

---

## 2026-10-06 — Sesión 29: Fase 2.8 — validación estructural real en verde y adaptador del buzón (2.8 sigue ABIERTA)

**Qué se hizo**
- Causa del bloqueo de la 2.8: el workflow leía 5 secrets **de repositorio**
  antiguos (proyecto retirado `qhwu…`). Luego los nuevos se crearon en un
  Environment equivocado, llamado `SUPABASE_VALIDATION_PROJECT_REF`.
  - El propietario borró los de repositorio y los creó en
    `roomly-validation-2` con los datos de `roomly-validation-2b` (`uwxb…`).
  - Run 11: la guarda llegó a `qhwu…`. Run 12: los secrets llegaron vacíos.
    Ninguno de los dos escribió nada.
- **Run 13 (`37533380047`), sobre `f9f08ad`, en verde:**
  - guarda superada;
  - las 9 migraciones y el seed aplicados en una transacción en `uwxb…`;
  - P0–P6 (37 políticas), suite SQL 01–13 (los 13 archivos, cada uno
    revertido, sin restos), supabase-js 46/46 y AU3/AU5 16/16;
  - E2 no ejecutado. El proyecto retirado y el histórico, sin tocar.
- E2 real preparado sin ejecutarlo. Proveedor elegido: **Mailtrap Email
  Sandbox** (SMTP más API).
  - Adaptador nuevo: `tests/e2e/real/mailboxes/mailtrap.mjs`.
  - Tests nuevos: `tests/unit/mailtrap-mailbox.test.ts`, 20, sin red.
  - Mutaciones detectadas: 3/3 (sin decodificar `&amp;`, sin filtrar el
    destinatario, otra cabecera de autenticación).
  - API comprobada en el SDK oficial `mailtrap-nodejs`; la documentación
    de Mailtrap no era accesible desde el entorno.
- Configurado por el propietario:
  - SMTP de Mailtrap en `uwxb…`;
  - secrets `E2E_EMAIL_TEMPLATE` y `E2E_MAILBOX_CONFIG`, y la variable
    `E2E_MAILBOX_ADAPTER`, en `roomly-validation-2`.

**Qué queda**
- Abrir temporalmente el registro en `uwxb…`.
- Lanzar el workflow con `apply_migrations=false` y `run_e2e_real=true` (el
  esquema ya existe).
- Cerrar el registro después.
- La 2.8 sigue ABIERTA hasta que el E2 real pase.

---

## 2026-10-04 — Sesión 28: auditoría final, CI y cierre de la Fase 2.9 (solo documentación)

**Qué se hizo**
- Auditoría final de la 2.9 (punto A `73d6028`, H4 `f9f08ad`), en local:
  - comparación del catálogo antes y después (migraciones de `f4f0f7f`
    frente a `HEAD`): solo cambian la política eliminada (38 → 37) y el
    cuerpo de `enforce_onboarding_completion`; GRANT de tabla y de
    columna, EXECUTE, triggers, columnas y la vista quedan idénticos;
  - casos límite rechazados: upsert `ON CONFLICT DO UPDATE` y `MERGE` con
    `onboarding_locked`, y un join no devuelve perfiles ajenos;
  - sin restos (`zz_test_*`, `roomly_test`, usuarios `@test`, bases
    `roomly_*`), sin secretos, sin `service_role` ni `select("*")` nuevos y
    sin cambios en `app/`, `lib/`, `components/` ni `types/`.
- Push autorizado de la rama (`d79c35d..f9f08ad`, sin force). `ci.yml` no se
  dispara con un push a esta rama, así que se abrió el PR #6 (borrador,
  hacia `master`, sin fusionar) solo para ejecutar CI.
- CI del PR #6, run `37231766834` (CI #11), sobre `f9f08ad` (merge de prueba
  `ea20735` con `master` `cb88647`), en verde:
  - `lint-typecheck-test-build`: `format:check`, lint, typecheck,
    `npm test` 597/597 y build en verde;
  - `db-security`: `tests/db/run.sh`, `guard-selftest.sh`,
    `sql-suite-selftest.sh` y `preflight-selftest.sh` en verde;
  - `e2e-local`: 25/25 con el Chromium oficial (Chrome for Testing
    153.0.8010.12, chromium v1243), instalado por
    `npx playwright install --with-deps chromium`.
- Corrección documental:
  - la sesión 27 ya no dice «sin commit»;
  - la 2.9 queda **COMPLETADA** en `ROADMAP.md` y `CLAUDE.md`;
  - `TESTING.md` recoge los resultados de CI.
- Estado al cerrar: SHA validado
  `f9f08ad4fef9d518a36ab26f1eeaecfdf3d68998`, local igual a remoto, working
  tree limpio antes de este commit documental.

**Qué queda**
- La 2.8 sigue APARCADA/BLOQUEADA, con la validación en Supabase real
  pendiente; ahí también se validarán en real el punto A y H4.
- La Fase 2 sigue abierta.
- El PR #6 sigue abierto solo para CI.
- Riesgos no bloqueantes, en `ROADMAP.md` (2.9).
- No se ha tocado Supabase remoto ni lanzado `Supabase validation`, ni ha
  habido E2, signup ni SMTP.

---

## 2026-10-04 — Sesión 27: Fase 2.9, H4 — privacidad de `profiles` (commit `f9f08ad`; CI en verde en la sesión 28)

**Qué se hizo**
- Migración incremental `20261004120100_profiles_privacy.sql`: solo
  `drop policy "profiles_select_authenticated"` (decisión D2, H4-1).
  - No toca migraciones históricas, ni INSERT, UPDATE, DELETE ni GRANT.
  - No añade tablas, columnas ni políticas.
  - Pasan de **38 a 37 políticas**.
- Comportamiento:
  - un usuario autenticado lee solo su perfil, también eliminado
    (`profiles_select_own_even_if_deleted`);
  - un admin activo lee todos (`profiles_admin_all`);
  - anon no lee ninguno;
  - los datos públicos de otros salen de `public_profile_previews`, sin
    `date_of_birth`.
  - Sustituye a la regla de Fase 0 «`profiles` completo requiere sesión».
- Tests de base de datos:
  - `13_profiles_privacy.sql` nuevo (PV1–PV10, 22 aserciones);
  - `12` reescrito: ST5–ST10 aíslan la condición de dueño de
    `profiles_update_own` con una política SELECT temporal en bloques
    `begin;`/`rollback;`, como `11`; nuevo ST12 comprueba que no queda nada
    abierto y que con la lectura normal B no ve a A;
  - notas en `07` (OB7) y `09` (OP5): su 0 se debe ya a la lectura;
  - `10` PX4 pasa a 37 políticas.
- Infraestructura de la 2.8 ajustada, sin cambiar su comportamiento ni sus
  guardas:
  - P3 de `tests/supabase/preflight.sql` a 37;
  - `preflight-selftest.sh` a 37;
  - `sql-suite-selftest.sh` a 13 archivos y 37 políticas;
  - comentarios de `run-sql-suite.sh` y `sql-suite-lib.sh`;
  - nombres de los pasos del workflow (01–13);
  - `tests/unit/validation-infra.test.ts` a 37;
  - el mock de E1 solo devuelve la fila propia.
- Mutaciones contra `test:db`, 5/5 detectadas:
  - sin la migración;
  - `profiles_select_authenticated` recreada;
  - otra política SELECT `using (true)`;
  - la política propia, con su nombre, pero permisiva;
  - la vista pública con `date_of_birth`.
- Docs: `DATABASE.md`, `SECURITY.md`, `TESTING.md`,
  `SUPABASE_VALIDATION.md`, `ARCHITECTURE.md`, `ROADMAP.md` y `CLAUDE.md`.

**Resultados**
- `npm run test:db`: 265/265.
- `npm test`: 597/597.
- `npm run test:infra`: en verde (13 archivos, 265 = 265, 37 políticas).
- `npm run test:e2e` (E1): 25/25, con el Chromium preinstalado 1194.
- lint, typecheck, `format:check`, build y `git diff --check`: en verde.

**Qué queda** (actualizado en la sesión 28)
- H4 quedó en el commit `f9f08ad`, validado en CI en el PR #6. La 2.9 se
  cierra en la sesión 28.
- La validación en Supabase real sigue pendiente dentro de la 2.8
  (aparcada/bloqueada).
- No se tocó Supabase remoto.

---

## 2026-10-04 — Sesión 26: Fase 2.9, punto A — `onboarding_completed_at` de una sola escritura

**Qué se hizo**
- Migración incremental `20261004120000_onboarding_write_once.sql`, sin
  tocar migraciones históricas. Solo redefine con `create or replace`
  `public.enforce_onboarding_completion()`, la función del trigger
  existente `trg_profiles_onboarding_completion`. Ese trigger ya cubría
  `BEFORE INSERT OR UPDATE OF onboarding_completed_at`, así que no hay
  trigger, función, tabla, columna ni política nuevos, y no cambian RLS ni
  GRANT.
- Regla: una vez no nulo, `profiles.onboarding_completed_at` no cambia.
  - timestamp → `NULL`: rechazado (`23514` `onboarding_locked:`);
  - timestamp → otro timestamp: rechazado;
  - el mismo timestamp: permitido.
- Para todos los roles (decisión D1): `authenticated`, admin,
  `service_role` y el dueño de las tablas. **Sin bypass administrativo.**
- Seguridad de la función: sigue `SECURITY INVOKER`, con `search_path`
  vacío y `EXECUTE` revocado a `PUBLIC`, `anon` y `authenticated` (el
  `revoke` se repite).
- `completeOnboarding` no cambia: ya escribe solo
  `WHERE onboarding_completed_at IS NULL`.
- `tests/db/07_onboarding_integrity.sql`:
  - OB5b ya no espera «volver a NULL está permitido», sino el rechazo;
  - nuevos OB11–OB14: el propio usuario, un admin (con control positivo),
    `service_role` (también tras borrar las preferencias) y el dueño de las
    tablas; mismo valor permitido; editar otros campos con el onboarding
    completo; fecha original conservada; propiedades de seguridad de la
    función y un único trigger activo.
- Mutaciones contra `test:db`, 3/3 detectadas y restauradas:
  - sin la migración;
  - bloqueo solo del paso a `NULL`;
  - función `SECURITY DEFINER`.
- Docs: `DATABASE.md` y `SECURITY.md` (secciones «Fase 2.9»; deja de ser
  riesgo aceptado lo de la 2.3), `TESTING.md`, `ROADMAP.md` y `CLAUDE.md`.

**Resultados**
- `npm run test:db`: 240/240 (antes 218).
- `npm test`: 597/597.
- `npm run test:infra`: en verde; el runner SQL de la 2.8 ve las mismas
  240 aserciones.
- lint, typecheck, `format:check` y build: en verde.
- No ejecutado: E1, porque no cambia nada que use.

**Límites conocidos** (fuera del alcance del punto A)
- Borrar el perfil y recrearlo (solo admin o `service_role`) reinicia en
  la práctica el onboarding.
- Desactivar el trigger desde un superusuario queda fuera del alcance.
- El mock de E1 no se modifica: no emula el bloqueo, pero la aplicación
  nunca reinicia un onboarding y el comportamiento de E1 no cambia.

**Qué queda**
- H4, la segunda parte de la 2.9: **sin empezar**, pendiente de
  autorización.
- La 2.8 sigue APARCADA/BLOQUEADA.
- No se ha tocado Supabase remoto, ni se ha hecho push ni PR.

---

## 2026-10-04 — Sesión 25: corrección del estado de la 2.8 y definición de la 2.9 (solo documentación)

**Qué se hizo**
- Corregido el estado que dejó `d79c35d` (que no se reescribe: este es un
  commit nuevo encima):
  - la **2.8 está APARCADA/BLOQUEADA, con la validación real pendiente**;
    no está cerrada ni completada;
  - la **Fase 2 sigue ABIERTA**: su criterio de aceptación (un usuario real
    completa registro → perfil → preferencias) depende de esa validación.
- Motivo del bloqueo:
  - la infraestructura de validación está implementada y CI está en verde;
  - el Environment `roomly-validation-2` sigue resolviendo al proyecto
    retirado (`roomly-retirado`) en vez de a `roomly-validation-2b`;
  - el run 10 lo detuvo la guarda antes de cualquier escritura: **no hubo
    cambios remotos en Supabase** en ninguno de los runs 3–10.
- **2.9 definida como subfase nueva** por el propietario. No existía una
  2.9 en el roadmap ni en el historial (auditado con `git grep` y
  `git log -S`). Alcance: punto A de 2.3 y H4, con las decisiones D1 y D2
  en `docs/ROADMAP.md`. **Solo definida: sin migraciones, RLS, tests,
  preflight ni E1 cambiados.**

**Qué queda**
- 2.8: bloqueada hasta que se corrijan los secrets. Sin más runs, E2,
  signup ni SMTP por ahora.
- 2.9: implementar cuando el propietario lo autorice.
  - Migraciones nuevas: redefinir `enforce_onboarding_completion()` y
    `drop policy profiles_select_authenticated`.
  - Tests de base de datos: `07`, `12` reescrito y `13` nuevo.
  - P3 de `preflight.sql` a 37 políticas, mock de E1 y documentación.
- No se ha tocado Supabase remoto, ni se ha hecho push ni PR.

---

## 2026-10-04 — Sesión 24: runs remotos 3–10 y aparcamiento de la 2.8 (corregido en la sesión 25)

**Qué se hizo**
- PR #4 y PR #5 fusionados con merge commit; `master` en `cb88647`. El PR #5
  añade a la guarda un diagnóstico, de solo lectura y sin datos sensibles,
  para cuando la marca no coincide: los 4 primeros caracteres del ref, la
  base de datos, la marca y el número de tablas en `public`. Tiene
  auto-test en `guard-selftest.sh`.
- Workflow manual `Supabase validation`, runs 3–10, todos fallidos de forma
  segura sin escribir nada en ningún proyecto:
  - runs 3–5: apply-migrations se negó porque «el esquema ya existe»;
  - runs 6–10: la guarda rechazó la marca.
  - Diagnóstico del run 10 (id 37227755623, sobre `cb88647`): ref
    `qhwu…`, base `postgres`, marca `'roomly-retirado'`, 18 tablas en
    `public`, es decir, el proyecto **retirado**.
  - El proyecto vacío `roomly-validation-2b` tiene la marca
    `roomly-validation-2` y 0 tablas (comprobado por el propietario en su
    SQL Editor).
- **Decisión del propietario: no seguir intentándolo por ahora.** El commit
  `d79c35d` la registró como «cerrada con la validación real diferida»;
  eso era incorrecto y lo corrige la sesión 25: la 2.8 está
  **APARCADA/BLOQUEADA**, no cerrada.

**Qué queda (diferido)**
- Corregir los cinco secrets del Environment `roomly-validation-2` con los
  datos de `roomly-validation-2b`. El ref, la URL y la cadena de conexión
  del run 10 eran coherentes entre sí y del proyecto retirado.
- Ejecutar el workflow completo: migraciones, P0–P6, SQL 01–12,
  supabase-js y AU3/AU5.
- Elegir SMTP y buzón, con su adaptador, y ejecutar el E2 real.
- Siguen abiertos el punto A de 2.3 y H4.

**Problemas encontrados**
- Los secrets no se pueden leer desde aquí: la API de Environments y
  secrets responde 403 a través del proxy. La causa exacta de que apunten
  al proyecto retirado no está determinada.
- El código del workflow usa `environment: roomly-validation-2` en todos
  los jobs, y la guarda no tiene ningún proyecto escrito en el código.

**Consecuencia**
- Sin verificar en Supabase real:
  - el alta real por magic link;
  - las migraciones y la RLS de Fase 2.
- Lo verificado en local y en CI, con el PostgreSQL + shim y E1, sigue
  siendo válido.

**Próximos pasos**
- La Fase 3 **no** se empieza sin confirmación explícita.

---

## 2026-10-01 — Sesión 23: auditoría final de la 2.8 y correcciones (anotada entonces «EN PROGRESO, sin commit»; commit posterior `03c4349`, 2.8 completada en la sesión 30)

Sobre los cambios de la sesión 22, todavía sin commit (HEAD sigue en
`1e6af49`). Primero, auditoría final de solo lectura; después, con
autorización, solo las correcciones de su sección B. **La Fase 2.8 no está
cerrada:** la infraestructura local queda preparada, pero la validación
remota sigue pendiente. No se ha tocado Supabase remoto.

**Hallazgos de la auditoría, corregidos**
1. **Runner SQL: falso negativo del validador.** Reproducido en local: un
   identificador entre comillas dobles con un apóstrofo
   (`select 1 as "it's";`) desincronizaba el análisis y ocultaba un
   `COMMIT` posterior. `sql-suite-lib.sh` analiza ahora los identificadores
   `"..."` (con `""` escapada) y rechaza las cadenas `E'...'`, cuyos
   escapes `\'` no analiza. El resto de reglas no cambia, y
   `tests/db/11` tampoco. Nuevo caso D2 en `sql-suite-selftest.sh`:
   16 rechazos, incluido el caso exacto de la auditoría, y una
   comprobación de que los identificadores legítimos se aceptan.
2. **Limpieza del E2: el aviso de registro abierto dependía del buzón.**
   Ahora `withSignupCheck` (`e2e-real-lib.mjs`) comprueba el registro
   después del borrado y del buzón, pase lo que pase con ellos, y relanza
   el error original. La fase `before` queda igual. Hay 6 tests unitarios
   nuevos.
3. **Email de ejemplo con dominio real** en un test: `@gmail.com` →
   `@example.com`, sin cambiar el sentido del test.
4. **Cabecera de `sql-suite-selftest.sh`:** enumera A–H y D2.
5. **Documentación sincronizada:**
   - `CLAUDE.md`: 2.6 y 2.7 cerradas, 2.8 en progreso, E1/E2,
     `roomly-validation-2` y validación real pendiente;
   - `docs/ENVIRONMENT.md`: entorno local, CI y validación remota
     separados, con las variables reales;
   - `docs/ROADMAP.md`: la 2.7 ya está en `1e6af49`;
   - `docs/SECURITY.md`: sección de la 2.8;
   - `docs/SUPABASE_VALIDATION.md`: SMTP sin seguimiento ni reescritura de
     enlaces, y descripción del validador;
   - `docs/TESTING.md` y `docs/ARCHITECTURE.md` (árbol de `tests/e2e`).

**Resultados (local)**
- `diff --check`, format, lint, typecheck y build en verde.
- `npm test`: 597/597 (591 + 6).
- `test:db`: 218/218.
- Auto-tests: guard 19/19, runner **75/75** (58 + 17) con la suite real
  01–12 en 218 = 218, y preflight 35/35.
- E1: 25/25.
- **Mutaciones**, restauradas por hash:
  - validador: 2/2 con efecto detectadas;
  - limpieza: 2/2;
  - 2 sin efecto observable en el validador: la `""` escapada es
    equivalente, y el error de identificador sin cerrar ya lo cubre
    «sentencia final sin `;`».

**Qué queda**
- Nada local bloqueante conocido.
- Pendientes, del propietario:
  1. autorizar el commit;
  2. elegir SMTP y buzón (el SMTP sin seguimiento ni reescritura de
     enlaces) y encargar el adaptador;
  3. crear y configurar `roomly-validation-2` y su Environment;
  4. ejecutar el workflow y el E2 real.
- `npx playwright install` todavía no lo ha ejecutado nadie: lo hará el
  job `e2e-local` de CI tras el push.

---

## 2026-09-30 — Sesión 22: Fase 2.8 — infraestructura de validación (anotada entonces «EN PROGRESO, sin commit»; commit posterior `03c4349`, 2.8 completada en la sesión 30)

Sobre `1e6af49`. Decisiones del usuario tras la segunda auditoría:
- **Supabase real, opción A:** la validación remota la ejecuta el propietario.
- **P1:** proyecto nuevo y vacío.
- **E3:** E1 local y E2 real, separados.
- **Runner:** el conflicto con `tests/db/11` se resuelve en el runner.
- **Red:** no se abre la red del entorno de Claude.
- **D1(a):** SMTP propio y buzón por API, con el proveedor sin decidir.
- **D2(a):** marca nueva `roomly-validation-2`.

No se ha tocado Supabase remoto, no se ha creado el proyecto ni se ha
configurado SMTP; sin commit, push ni PR.

**Qué se hizo**
- **Runner SQL** (`tests/supabase/sql-suite-lib.sh`, usado por
  `run-sql-suite.sh`):
  - una sesión de `psql` y una transacción por archivo, con identidad y
    sesión limpia comprobadas al empezar y rol/claims/`roomly_test`
    comprobados tras el `ROLLBACK`;
  - comprobación final de restos en otra sesión;
  - el `begin;`/`rollback;` de `tests/db/11` se reescribe en el flujo a
    SAVEPOINT; **11 no se modifica**;
  - cualquier otro control de transacción o meta-comando aborta antes de
    conectar;
  - los WARNING se muestran y hacen fallar. También `run-preflight.sh`
    deja de ocultarlos.
- **Preflight P0–P6**:
  - marca nueva;
  - P3 compara las **38 políticas** por (tabla, política, comando) en los
    dos sentidos, en vez de contar 35;
  - P4 añade los GRANT de `housing_preferences`;
  - P6 nuevo: 12 triggers activos, 10 funciones propias con SECURITY
    DEFINER/`search_path` exactos, y EXECUTE revocado según las
    migraciones;
  - solo lectura: CTE en vez de tablas temporales.
  - Todo derivado del catálogo de un PostgreSQL con las 7 migraciones y
    contrastado con su SQL.
- **Identidad `roomly-validation-2`** en `guard.sh`, `preflight.sql`, cada
  sesión del runner (vía `guard.sh`), el workflow (confirmación y
  Environment) y la suite de integración (mensajes). La antigua
  `roomly-validation` no pasa.
- **E1**:
  - `playwright.config.ts` levanta `next build` + `next start` y el mock
    `tests/e2e/support/mock-supabase.mjs`. El mock implementa Auth con
    PKCE, OTP/verify y logout global, y las 5 tablas con RLS, GRANT,
    triggers y H4 emulados. Rechaza `select=*` y solo escucha en
    127.0.0.1.
  - Specs en `tests/e2e/local/`, con `smoke.spec.ts` movido allí sin
    cambiar sus tests.
- **E2**:
  - `playwright.real.config.ts`: sin webServer, trace, vídeo, capturas,
    report ni instantánea de página, y sin reintentos.
  - `tests/e2e/real/student-real.spec.ts`: el flujo completo con email
    real.
  - `e2e-real-lib.mjs`: dirección única, patrón de limpieza, validación
    del enlace y carga del adaptador de buzón.
  - `cleanup.mjs before|after`, con `service_role` solo ahí.
  - `tests/e2e/support/mock-mailbox.mjs`, solo para ensayar el spec contra
    el mock.
- **Workflows**:
  - `supabase-validation.yml`:
    - todos los jobs pasan al Environment `roomly-validation-2`;
    - input `run_e2e_real`;
    - job `e2e-real`, tras `sql-suite`, con el email enmascarado, la
      preparación, la app con URL + anon, Playwright sin `service_role`, y
      la limpieza `if: always()`;
    - ningún artefacto.
  - `ci.yml`: los tres auto-tests en `db-security`, y el job `e2e-local`
    (instala el Chromium de la versión actual y sube el report solo si
    falla).
- **`package.json`:** `test:e2e:real` y `test:infra`. **`.gitignore` y
  ESLint:** `test-results-real`.
- **Tests nuevos:**
  - `tests/unit/validation-infra.test.ts` e `e2e-real-lib.test.ts`
    (59 en total);
  - `tests/supabase/sql-suite-selftest.sh` (58) y `preflight-selftest.sh`
    (35);
  - `guard-selftest.sh` ampliado a 19.
- **Documentación:** `docs/SUPABASE_VALIDATION.md` reescrito, con P1, E1/E2,
  el runner, las 38 políticas y los requisitos del magic link, y el
  checkpoint de Fase 1 como histórico. `docs/TESTING.md` y
  `docs/ROADMAP.md` actualizados (119 → 218, `01`–`06` → `01`–`12`,
  35 → 38 políticas exactas, Playwright).

**Resultados reales (local)**
- `format:check`, `lint`, `typecheck` y `build` en verde.
- `npm test`: 591/591 (532 + 59).
- `test:db`: 218/218.
- Auto-tests: `guard-selftest` 19/19, `sql-suite-selftest` 58/58 y
  `preflight-selftest` 35/35.
  - `run-sql-suite.sh` real contra PostgreSQL local con la marca: 12
    archivos y **218 aserciones, las mismas que `run.sh`**, sin restos.
  - Siguen las 38 políticas y el preflight pasa después.
  - El test 11 en crudo dentro de la transacción del runner falla, con el
    WARNING que antes se ocultaba.
- **E1:** 25/25, con el Chromium 1194 preinstalado vía
  `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. Playwright 1.63 espera 1243: la
  combinación no está soportada oficialmente y el resultado de referencia
  será el de CI.
- **Mutaciones**, restauradas por hash:
  - runner, 4/4: sin SAVEPOINT, WARNING que no falla, COMMIT permitido,
    COMMIT en vez de ROLLBACK;
  - app contra E1, 4/4: eliminada → home, ajustes sin esquema estricto,
    logout sin `signOut`, `/preferencias` sin ciudad obligatoria;
  - preflight, 27/27 (en su auto-test).
- **Ensayo del spec de E2 contra el mock** con el buzón simulado: 1/1.
  Cinco fallos esperados sin email ni enlace en la salida; tras un fallo
  solo queda `.last-run.json`.
- **No ejecutado:** nada contra Supabase real, CI en GitHub (sin push) ni
  el E2 real.

**Problemas encontrados**
- El conflicto del runner con el test 11 era peor de lo que se veía: el
  `WARNING` quedaba oculto por el filtro `sed`.
- El preflight contaba 35 políticas y no comprobaba nada de Fase 2.
- Una mutación mía no compilaba (se repitió bien). Un error de tipos mío en
  un test nuevo hacía fallar el build de E1 (corregido).
- `@supabase/ssr` no borra la cookie `…-code-verifier` tras el canje:
  quité una aserción que suponía lo contrario. Sin riesgo propio.
- Playwright escribe `error-context.md` con el árbol de la página (donde
  estaría el email) aunque las capturas estén desactivadas. Se desactiva
  en E2 con `PLAYWRIGHT_NO_COPY_PROMPT`.

**Decisiones técnicas**
- Reescritura a SAVEPOINT en el flujo, en vez de SAVEPOINT en el test.
- El adaptador del buzón se carga por configuración (ruta dentro de
  `tests/e2e/`, con secret opaco), sin proveedor inventado.
- El cierre del registro tras el E2 no se automatiza: haría falta un token
  de la Management API con acceso a toda la cuenta. La limpieza lo avisa.
- Los secrets pasan al Environment. Si faltaran allí y el job cayera en los
  secrets del repositorio del proyecto antiguo, la guarda lo rechaza por la
  marca.

**Pasos manuales pendientes (propietario)**
1. Elegir el proveedor de SMTP y el de buzón de prueba (con API), y
   encargar su adaptador (`tests/e2e/real/mailboxes/…`, interfaz en
   `e2e-real-lib.mjs`).
2. Crear `roomly-validation-2` (Free, Frankfurt). En su SQL Editor:
   `comment on database postgres is 'roomly-validation-2';` y comprobarlo.
3. Auth:
   - Site URL `http://localhost:3000`;
   - Redirect URLs exactamente `http://localhost:3000/callback`;
   - email activo;
   - SMTP propio;
   - registro público **desactivado**.
4. GitHub → Settings → Environments → `roomly-validation-2` (con
   aprobación manual):
   - secrets `SUPABASE_VALIDATION_{PROJECT_REF,URL,ANON_KEY,SERVICE_ROLE_KEY,DB_URL}`
     del proyecto nuevo, `E2E_EMAIL_TEMPLATE` y `E2E_MAILBOX_CONFIG`;
   - variable `E2E_MAILBOX_ADAPTER`.
5. Hacer merge/push de estos cambios a `master`: `workflow_dispatch` solo
   existe desde la rama por defecto.
6. Primera ejecución del workflow: `confirm_project=roomly-validation-2`,
   `apply_migrations=true`, `run_e2e_real=false`. Revisar P0–P6, SQL 01–12,
   supabase-js y AU3/AU5.
7. Abrir el registro, lanzar con `apply_migrations=false` y
   `run_e2e_real=true`, y **cerrar el registro** en cuanto termine (la
   limpieza avisa si sigue abierto).
8. Rotar las claves y retirar los secrets de repositorio de
   `roomly-validation`, y pausarlo o borrarlo.

**Qué queda / riesgos**
- 2.8 **no está cerrada**: faltan la validación real y el E2 real (pasos
  de arriba) y ver CI en verde en GitHub.
- El mock de E1 puede divergir de la base de datos real; lo compensan
  `tests/db` y E2.
- El registro queda abierto a internet durante la ventana del E2.
- Cada migración futura exige recrear el proyecto P1.
- Siguen abiertos el punto A de 2.3 y H4.
- **Documentos fuera del alcance de esta tarea, sin tocar:** `CLAUDE.md`
  («Ajustes es 2.6»), `docs/ENVIRONMENT.md` (habla de `roomly-validation`)
  y la entrada 2.7 de `docs/ROADMAP.md` («cambios aún sin commit sobre
  `bf32252`», ya commiteados en `1e6af49`) están desactualizados.

---

## 2026-09-30 — Sesión 21: Fase 2.7 — shell y estados (CERRADA)

**Cerrada** tras la revisión del usuario. Los cambios siguen **sin commit**
(sobre `bf32252`) hasta que el usuario lo autorice; sin push ni cambios en
Supabase remoto.

**Decisiones de cierre del usuario**
- N3 se mantiene tal cual: `Nav` raíz estático, sin consulta de sesión, y
  «Entrar» solo en la página de inicio. Consecuencia aceptada: las páginas
  públicas secundarias (incluida la 404) no tienen necesariamente «Entrar»;
  no es trabajo de 2.7.
- L1 se mantiene revertido (sin `app/(app)/loading.tsx` ni
  `requireAppShell`); las protecciones de cada página no cambian.
- `error.tsx` y `global-error.tsx` se quedan como están.
- Los riesgos de abajo no bloquean 2.7: son de otras fases o trabajo
  posterior.

**Decisiones del usuario** (tras la auditoría): N3 para la navegación y L1
para la carga, condicionado a evidencia.

**Qué hay**
- `components/nav.tsx`: cabecera global estática, solo el logotipo; no lee
  la sesión (las páginas públicas siguen estáticas: `/`, `/registro`, 404).
- `app/page.tsx`: añade «Entrar» → `/login`; el resto sin cambios
  (incluido "Foundation — Fase 1 en construcción.").
- `app/(app)/layout.tsx` + `components/app-nav.tsx` +
  `components/app-nav-links.tsx`: navegación de la cuenta hacia `/perfil`,
  `/preferencias` y `/ajustes` (`aria-current` en la actual) y el
  `SignOutButton` de 2.2. Sin consultas y sin guard propio: cada página
  conserva el suyo; sin sesión redirige `proxy.ts`.
- `app/error.tsx` y `app/global-error.tsx`: mensaje genérico y
  «Reintentar»; nunca `error.message`, stack, digest ni el objeto `error`.
- Estados vacíos: ninguno nuevo; el único real es el de `/preferencias`
  (2.5) y se conserva. Las carpetas `.gitkeep` de `(app)` no tienen UI.

**L1 probado y revertido**: con `app/(app)/loading.tsx` y un guard
(`requireAppShell`) en el layout, los redirects seguían siendo 307, pero el
contenido de las tres páginas llegaba en un `<div hidden>` que solo
muestra JavaScript: sin JavaScript solo se veía «Cargando…» (regresión de
2.4–2.6). Se eliminaron los dos; `lib/auth/session.ts` queda como en
`bf32252`.

**Resultados reales**: `npm test` 532/532 (515 + 17), `npm run test:db`
218/218, `lint`, `typecheck`, `format:check` y `build` en verde. Chromium
local (Supabase simulado): shell 35/35, `/perfil` 24/24, `/preferencias`
43/43, `/ajustes` 24/24, onboarding 2/2, con y sin JavaScript. `curl`: 307
sin sesión, sin perfil y con cuenta eliminada en las tres rutas, sin nav en
el cuerpo; 200 con el shell con sesión; `/` prerenderizada. Mutaciones: 6,
todas detectadas.

**Limitación documentada**: sin JavaScript, un error de servidor devuelve
un 500 con solo la cabecera visible (Next.js pinta `error.tsx` al
hidratar). No se muestra nada técnico.

**Riesgos y puntos abiertos** (aceptados, no se resuelven en 2.7): dos botones «Cerrar sesión» en las páginas de
la cuenta (nav y página; quitar el de la página tocaría 2.4–2.6); las
páginas usan `min-h-[calc(100vh-65px)]` y, con el nav, sobresalen unos
píxeles; el `Nav` raíz ya no ofrece «Entrar» fuera de `/` (p. ej. en la
404). Siguen los de fases anteriores (logout global, H4, carrera onboarding
↔ ciudad, perfil completado sin preferencias, ciudad activa, preflight
35/38, punto A de 2.3, Supabase real, mascotas/tabaco/solo estudiantes,
push).

---

## 2026-09-30 — Sesión 20: verificación de la Fase 2.6 (`4c40595`)

Sin cambios de código productivo, RLS ni migraciones; `4c40595` no se toca.

- `tests/db/12_settings_notifications.sql` reforzado (+6 aserciones): el
  cambio legítimo de A se relee (persiste), B ve la fila de A (SELECT no la
  oculta) y aun así no puede cambiar su aviso (ni junto con otro campo), y
  la fila de A queda intacta. Antes solo se probaba A→B y se contaban filas
  afectadas.
- Mutaciones: `profiles_update_own` sin dueño → `ST6`, y `ST10` por separado
  (copia sin `ST6`); UPDATE de `updateProfile` sin `.eq("id", userId)` → 5
  tests unitarios, 2 de `/ajustes`.
- Revisión de `app/actions/settings.ts`: usuario de `auth.getUser()`, solo
  `email_notifications_enabled`, esquema estricto, UPDATE filtrado por la
  sesión, errores propios; sin `upsert`, `service_role` ni `select("*")`;
  una sola implementación de logout (`app/actions/auth.ts`).
- Navegación: no existe navegación entre pantallas autenticadas (el `nav`
  es estático y el shell es 2.7; `/perfil` y `/preferencias`, cerradas, solo
  enlazan al onboarding). No se añade ningún enlace: `/ajustes` se abre por
  su ruta y enlaza a `/perfil`.
- Resultados: `npm test` 515/515, `npm run test:db` 218/218, `lint`,
  `typecheck`, `format:check` y `build` en verde; Chromium `/perfil` 24/24 y
  `/ajustes` 24/24 (con y sin JavaScript); ningún 307 de `/ajustes` con
  contenido.

---

## 2026-09-30 — Sesión 19: Fase 2.6 — ajustes

**Alcance** (auditoría previa y decisión del usuario): el plan aprobado de
Fase 2 define 2.6 como "Ajustes — notificaciones por email y logout —
`(app)/ajustes` — sin botón ni endpoint de borrado". Contradicción
encontrada: el aviso ya se edita en `/perfil` (2.4) y el logout existe desde
2.2. Decisión del usuario: crear `/ajustes` con los dos, **mantener
temporalmente** `email_notifications_enabled` también en `/perfil` (2.4 no
se reabre), no cambiar el alcance del logout y dejar fuera el borrado (H6).

**Qué se hizo** (sin migraciones, RLS ni cambios en `/perfil`)
- `lib/validation/profile.ts`: `notificationSettingsSchema` (estricto, solo
  `email_notifications_enabled`).
- `lib/services/profile.ts`: `updateNotificationSettings` (valida con ese
  esquema y delega en `updateProfile`).
- `lib/auth/session.ts`: `SETTINGS_PATH` y `/ajustes` como `currentPath` de
  `requireOwnProfile`.
- `app/actions/settings.ts`: `submitNotificationSettings` (éxito "Ajustes
  guardados."; errores propios o genéricos; sin sesión, sin perfil o
  eliminada → redirección).
- `components/settings/notifications-form.tsx` y
  `app/(app)/ajustes/page.tsx` (guard en la página; avisos y "Cerrar sesión"
  con el `SignOutButton` de 2.2; enlace a `/perfil`). Retirado el `.gitkeep`
  de `app/(app)/ajustes`.
- Navegación: no hay navegación autenticada (el shell es 2.7), así que
  `/ajustes` no se enlaza desde el `nav` global; solo se llega por URL.
- Tests: `tests/unit/settings.test.tsx` (27), casos nuevos en
  `validation-profile` y `services-profile`,
  `tests/db/12_settings_notifications.sql` (8).

**Resultados reales**: `npm test` 515/515 (469 + 46), `npm run test:db`
212/212 (204 + 8), `lint`, `typecheck`, `format:check` y `build` en verde.
Chromium con `next start` y Supabase simulado: `/ajustes` 24/24 con y sin
JavaScript (incluye mismo valor en `/perfil`, `full_name` inyectado
rechazado, `?profile_id=` en la URL, cuenta eliminada con la página abierta y
logout) y `/perfil` 24/24 otra vez (2.4 sin cambios). Ningún 307 de
`/ajustes` lleva contenido. Mutaciones: 1 de base de datos y 3 de código,
todas detectadas.

**Documentado expresamente**
- `email_notifications_enabled` permanece temporalmente disponible tanto en
  `/perfil` como en `/ajustes` para no reabrir retrospectivamente la Fase
  2.4.
- El alcance del logout no se modifica en Fase 2.6.
- El borrado de cuenta H6 continúa fuera de alcance.

**Riesgos pendientes** (sin cambios): alcance del logout (global o por
dispositivo); H4; carrera onboarding ↔ ciudad; perfil completado sin fila de
preferencias; ciudad activa solo en la aplicación; `preflight.sql` P3 (35
frente a 38 políticas); punto A de la auditoría de 2.3; nada probado contra
Supabase real; mascotas, tabaco y "solo estudiantes"; cuándo hacer push.

**Qué queda**: 2.7 (shell autenticado y estados). No empezada.

---

## 2026-09-30 — Sesión 18: ownership aislado de `housing_preferences`

Solo tests de base de datos y documentación: sin cambios de código
productivo, políticas ni migraciones. `d9430ac` y `b3ad249` intactos.

**Limitación que se cierra**: `HP5b`/`HP5c` (`05`) no aislaban la condición
de dueño de `housing_preferences_update_own`/`_delete_own`. PostgreSQL
aplica también la política de SELECT a las filas que lee el `WHERE` de un
UPDATE o DELETE, así que la fila ajena era invisible y el resultado era 0
filas con o sin esa condición (ya visto con la mutación M1d, sesión 16).

**Qué se hizo**: `tests/db/11_housing_preferences_ownership.sql` (12
aserciones). Dentro de una transacción con `ROLLBACK`, como superusuario, se
crea una política de SELECT temporal abierta; A comprueba que **ve** la fila
de B (`OWN0`/`OWN2`) y aun así su UPDATE (`OWN1`) y su DELETE (`OWN3`)
afectan a 0 filas y la fila queda intacta. Control positivo: en la misma
situación B sí puede, así que las demás condiciones (cuenta activa,
onboarding sin completar) se cumplen y la única diferencia es el dueño. Al
final (`OWN4`) se comprueba que la política temporal no existe, que siguen 4
políticas, que la fila de B está como al principio y que A vuelve a no verla.

**Mutaciones** (copias locales con una migración extra; nada persistente):
UPDATE sin dueño en `USING` y `WITH CHECK` → falla `OWN1`; UPDATE sin dueño
solo en `USING` → el `WITH CHECK` sigue rechazando con `42501` (la fila no
cambia) y `OWN1` falla por el cambio de comportamiento; DELETE sin dueño →
falla `OWN3`. En las tres, `HP5b`/`HP5c` siguen en verde: por eso hacía
falta este archivo.

**Resultados reales**: `npm run test:db` 204/204 (192 + 12), `npm test`
469/469, `lint`, `typecheck`, `format:check` y `build` en verde.

**Riesgos pendientes** (sin cambios, no se tocan aquí): carrera onboarding
↔ ciudad; perfil completado sin fila de preferencias; ciudad activa solo en
la aplicación; `preflight.sql` P3 con 35 políticas (hay 38); punto A de la
auditoría de 2.3; nada probado contra Supabase real; decisión sobre
mascotas, tabaco y "solo estudiantes"; alcance del logout; cuándo hacer push.

**Qué queda**: 2.6 (ajustes). No empezada.

---

## 2026-09-30 — Sesión 17: cierre formal de la Fase 2.5 y auditoría de transición

Sin cambios de código productivo, tests ni base de datos: solo comprobación
y correcciones de documentación. Commits de 2.5: `d9430ac` (implementación)
y `b3ad249` (verificación reforzada), ninguno modificado.

**Reproducido**: `npm test` 469/469, `npm run test:db` 192/192 (ejecutado
como `postgres` con `PGHOST=/var/run/postgresql`), `lint`, `typecheck`,
`format:check` y `build` en verde. Estructura en una base temporal con todas
las migraciones: 18 tablas, 0 sin RLS, 38 políticas; en
`housing_preferences`, 4 políticas (select/insert/update/delete) y los
triggers `city_required`, `neighborhoods`, `university` y `updated_at`
activos; FKs de `city_id`, `university_id` y `profile_id`. Las 36 funciones
de `public` sin `search_path` son todas de `pgcrypto`; ninguna propia.

**Auditoría** (sin fallos de seguridad; nada que reabrir):
- Código productivo sin `upsert`, `select("*")` ni `service_role`
  (`createAdminClient` no se importa en ningún sitio); `profile_id` solo
  sale de `auth.getUser()`.
- Observación sin cambio: `createHousingPreferences` hace
  `insert({ profile_id: userId, ...fields })`; si `fields` trajera
  `profile_id` lo sobrescribiría. No es explotable: el esquema `strict` lo
  rechaza (mutación M2 detectada) y `WITH CHECK auth.uid() = profile_id`
  lo bloquea en la base de datos (`HP3`). Invertir el orden sería una
  defensa extra si se decide tocar el servicio.
- Tests que no aíslan lo que su nombre sugiere: `HP5b`/`HP5c` pasan
  también con la política de UPDATE/DELETE abierta, porque la de SELECT
  oculta la fila ajena. Documentado en `docs/SECURITY.md` y
  `docs/TESTING.md`; no es un hueco de protección hoy.

**Documentación corregida**: en `docs/TESTING.md`, la fila de Chromium de
`/perfil` había perdido su columna "Dónde" (quedó pegada a la de
`/preferencias` al editar en `d9430ac`); la fila de `roomly-validation` decía
"sin `05`–`07`" y "Fase 2.0 y 2.3"; se añade qué demuestra cada capa (mock,
PostgreSQL local, Chromium en el scratchpad). En `docs/SECURITY.md`, las
limitaciones de 2.5. En `docs/ROADMAP.md`, los commits de 2.5.

**Riesgos pendientes** (sin cambios): carrera onboarding ↔ ciudad; perfil
completado sin fila de preferencias por el servidor; ciudad activa solo en
la aplicación; `preflight.sql` P3 con 35 políticas; punto A de la auditoría
de 2.3; nada de Fase 2 probado contra Supabase real. Pendiente de decisión:
mascotas, tabaco y "solo estudiantes" como preferencias (hoy solo son
columnas de `rooms`).

**Qué queda**: 2.6 (ajustes). No empezada.

---

## 2026-09-30 — Sesión 16: refuerzo de las verificaciones de 2.5

Sin cambios de código productivo, de base de datos ni de documentación de
diseño: solo verificación. `d9430ac` no se toca (commit nuevo, sin amend).

**Mutaciones pendientes, ejecutadas de verdad** (cada archivo restaurado y
comprobado con hash; las de base de datos, en copias locales con una
migración extra):
- Sin filtro por usuario en el servicio: en la lectura
  (`getHousingPreferences`) fallan 2 tests (página y servicio); en el UPDATE,
  2 (acción y servicio). En la base de datos, con la política de SELECT
  abierta falla `HP5a` (y `08`); con la de UPDATE abierta falla `08` (`DD2`),
  mientras `HP5b` sigue en verde porque el UPDATE también aplica la política
  de SELECT a las filas que lee: dos capas, no un test vacío (la fila ajena
  existe).
- `profile_id` aceptado en el esquema de entrada: fallan 6 tests (acción de
  preferencias, acción del onboarding, servicio y validación).
- Sin el trigger de barrios (2.0): fallan `05` (`HP11`, primero) y `10`
  (`PN1`). La regla de barrios solo vive en la base de datos (la aplicación
  traduce su error); por eso no la detecta la suite unitaria, que la emula.

**Tests nuevos de la Server Action** (`tests/unit/preferences-actions.test.ts`,
+5): `city_id` inexistente (al actualizar y al crear), `university_id`
inexistente, barrio inexistente, y ciudad/universidad/barrio incompatibles
entre sí. Todos comprueban error de campo propio, sin éxito, sin cambios
guardados, sin `revalidatePath` y sin texto de Supabase. El mock en memoria
emula ahora también las FKs de ciudad y universidad.

**Chromium**: escenario nuevo en el flujo de `/preferencias` (perfil con el
onboarding completado y sin fila de preferencias → estado vacío con ciudad
obligatoria → crear → `city_id` guardado y onboarding intacto → recargar →
quitar la ciudad sigue rechazado), con y sin JavaScript. El script vive en el
scratchpad de la sesión (Supabase simulado con estado), no en el repositorio:
no es la suite E2E de 2.8.

**Resultados reales**: `test` 469/469 (464 + 5), `test:db` 192/192 (sin
cambios), `lint`, `typecheck`, `format:check` y `build` en verde; Chromium
43/43 (35 + 4 comprobaciones nuevas en cada modo) y regresión del onboarding
2/2.

**Qué queda**: 2.6 (ajustes). No empezada.

---

## 2026-09-30 — Sesión 15: Fase 2.5 — preferencias de vivienda

**Alcance pedido**: `/preferencias` para consultar y editar las
preferencias propias con los servicios existentes; resolver el riesgo C de
la auditoría de 2.3 en la aplicación y en la base de datos; validar en el
servidor universidad, barrios y ciudad. Sin 2.6, sin cambios remotos.

**Comprobaciones previas**
- `housing_preferences` tiene: `city_id`, `university_id`,
  `field_of_study`, `budget_min/max`, `move_in_date/move_out_date`,
  `preferred_neighborhood_ids`, `roommates_wanted_min/max`. **Mascotas,
  tabaco y "solo estudiantes" no existen ahí**: son columnas de `rooms`
  (`pets_allowed`, `smoking_allowed`, `students_only`). No se han inventado
  ni añadido (ver "Pendiente de decisión").
- Solo `cities` tiene `is_active`.
- Privacidad (H4): la lectura de `housing_preferences` sigue siendo solo del
  dueño; no hay consultas de preferencias ajenas.

**Qué se hizo**
- Migración `20260930140000_phase2_preferences_integrity.sql`:
  `trg_housing_preferences_city_required` (ciudad obligatoria con el
  onboarding completado, todos los roles), `housing_preferences_delete_own`
  recreada (el cliente no borra tras completar; la cascada y el servidor
  sí) y `trg_housing_preferences_university` (universidad de la ciudad). 38
  políticas, sin cambios de GRANT. Razonamiento en `docs/DATABASE.md`.
- `lib/services/housing-preferences.ts`: `checkPreferenceRules` sustituye a
  `checkUniversityCity` (ciudad obligatoria tras el onboarding, ciudad nueva
  activa, universidad de la ciudad); `requireActiveProfile` devuelve si el
  onboarding está completado; errores de los triggers nuevos → errores de
  campo.
- `lib/services/reference-data.ts`: `listCitiesByIds` (mostrar la ciudad
  guardada aunque ya no esté activa).
- `lib/auth/session.ts`: `requireOwnProfile(currentPath)` y
  `OWN_PREFERENCES_PATH`; `lib/auth/protected-routes.ts` y `proxy.ts`:
  `/preferencias` exige sesión.
- `app/(app)/preferencias/page.tsx`, `app/actions/housing-preferences.ts`
  (`submitOwnPreferences`: UPDATE o, si no existen, INSERT; éxito
  "Preferencias guardadas."; nunca escribe en `profiles`) y
  `lib/validation/preferences-form.ts`.
- `components/onboarding/preferences-form.tsx`: props opcionales
  `submitAction`, `submitLabel`, `cityRequired` y mensaje de éxito; por
  defecto, el comportamiento de 2.3 sin cambios.
- Tests: `tests/db/10_preferences_integrity.sql` (24),
  `tests/unit/preferences-actions.test.ts`,
  `tests/unit/preferences-page.test.tsx`, casos nuevos en
  `services-housing-preferences`, `services-reference-data`,
  `onboarding-forms` y `auth-proxy`.

**Resultados reales**: `test` 464/464 (416 + 48), `test:db` 192/192
(168 + 24), `lint`, `typecheck`, `format:check` y `build` en verde. Chromium
local con Supabase simulado que emula los triggers: 35/35 con y sin
JavaScript (sin sesión, sin perfil, eliminada, incompleto sin preferencias,
filtro ciudad → barrios/universidades, guardar sin ciudad antes del
onboarding, completo con datos, edición, error de rango, quitar la ciudad
tras el onboarding, `profile_id`/universidad/barrio/ciudad inactiva
inyectados, `?profile_id=` en la URL, eliminada con la página abierta,
logout) y regresión del onboarding 2/2. Ningún 307 de `/preferencias` lleva
contenido. Mutaciones: 5 de base de datos y 9 de código, todas detectadas.

**Cambios en fases cerradas (necesarios, con motivo)**
- `tests/db/05` (`HP-barrios`): el fixture que dejaba `city_id = null` con
  una universidad de Barcelona ahora vacía también `university_id`. Ese
  estado ya lo rechazaba la aplicación desde 2.3 y ahora también la base de
  datos; lo que prueba el test no cambia.
- El trigger de universidad deja pasar las ciudades inexistentes para que
  sea la FK quien las rechace (`23503`): sin eso fallaba `HP9` de 2.0.
- `checkUniversityCity` (2.3) se integra en `checkPreferenceRules`; el
  formulario de 2.3 gana props opcionales (sin cambiar su comportamiento,
  comprobado con sus tests y en Chromium).

**Decisiones propias**
- DELETE bloqueado con RLS y no con trigger ni `REVOKE` (cascada del perfil
  y borrado antes del onboarding). Ciudad obligatoria con trigger (depende
  de `profiles`, cubre el INSERT y da un error propio).
- `/preferencias` no completa el onboarding (nunca toca
  `onboarding_completed_at`): con el onboarding sin terminar todo es
  opcional y se enlaza a `/bienvenida/preferencias`.
- Ciudad inactiva: se rechaza al elegirla; la ya guardada se conserva y se
  muestra.
- Un campo que no llega en el formulario no se toca (misma semántica que
  2.3 y 2.4); el navegador siempre los envía todos.

**Riesgos pendientes**
- Carrera entre completar el onboarding y quitar la ciudad en dos
  peticiones simultáneas (cada trigger lee el estado de la otra tabla sin
  bloqueo): muy improbable y solo afecta al propio usuario.
- La regla de ciudad activa es solo de la aplicación: por PostgREST se
  puede guardar una ciudad inactiva (solo afecta al propio usuario).
- El servidor puede dejar un perfil completado sin fila de preferencias
  (borrado de cuenta futuro); aceptado y documentado.
- Nada de 2.5 se ha probado contra Supabase real (2.8). `preflight.sql` P3
  sigue esperando 35 políticas (se actualiza al aplicar las migraciones de
  Fase 2 en `roomly-validation`). El punto A de la auditoría de 2.3 sigue
  pendiente.

**Pendiente de decisión**: si mascotas, tabaco y "solo estudiantes" deben
ser preferencias de búsqueda (nuevas columnas en `housing_preferences`) o
solo filtros de habitaciones (Fase 4).

**Qué queda**: 2.6 (ajustes). No empezada.

---

## 2026-09-30 — Sesión 14: Fase 2.4 — perfil propio

**Alcance pedido**: `/perfil` para consultar y editar solo el perfil de la
sesión, reutilizando servicios y validaciones. Campos editables:
`full_name`, `date_of_birth`, `bio`, `seeking_status` y
`email_notifications_enabled`. Sin 2.5, sin ajustes de 2.6, sin perfiles de
terceros (H3/H4), sin migraciones y sin tocar Supabase remoto.

**Qué se hizo**
- `lib/auth/session.ts`: `requireOwnProfile()` (+ `OWN_PROFILE_PATH`,
  `EditableProfileState`). Sin sesión → `/login?next=/perfil`; sin perfil →
  `/bienvenida/perfil`; cuenta eliminada → `/cuenta-desactivada`;
  incompleto y completo → se puede editar.
- `app/(app)/perfil/page.tsx`: guard en la propia página (no hay layout de
  `(app)`), formulario con los datos guardados y, si el onboarding no está
  terminado, aviso con enlace a `/bienvenida/preferencias`. La ruta no tiene
  ningún parámetro de perfil; `perfil/[id]` sigue vacía.
- `app/actions/profile.ts`: `submitOwnProfile` (guard → `FormData` →
  `updateProfile` de 2.1 → estado). Éxito: "Cambios guardados." y los
  valores guardados; `revalidatePath("/perfil")`. Errores: de campo,
  generales ("Campo no permitido: …") o genérico, nunca texto de Supabase;
  sin sesión, sin perfil o eliminada → redirección.
- `components/profile/own-profile-form.tsx`: formulario HTML + Server Action
  (funciona sin JavaScript), etiquetas asociadas, `aria-invalid` /
  `aria-describedby`, estado de guardado (`useFormStatus`), éxito con
  `role="status"`, vuelve a rellenarse con lo enviado si hay errores.
  Reutiliza los controles y las opciones de `seeking_status` de
  `components/onboarding/*`.
- `lib/validation/own-profile-form.ts`: campos del formulario y
  `ownProfileFormValues` (perfil → valores), sin E/S.
- `lib/validation/profile.ts`: `profileUpdateSchema` acepta
  `email_notifications_enabled` (booleano; ver desviaciones).
- `lib/validation/form-data.ts`: tipo de campo `checkbox` (marcada `on` →
  `true`; ausente → `false`; cualquier otro valor se deja para que la
  validación lo rechace).
- `lib/services/profile.ts`: solo un comentario que quedó obsoleto con la
  sesión 13 (RLS ya bloquea la edición de cuentas eliminadas).
- Tests: `tests/unit/profile-actions.test.ts`,
  `tests/unit/own-profile-form.test.tsx`, casos nuevos en
  `auth-session`, `services-profile`, `validation-profile` y
  `validation-form-data`; `tests/db/09_own_profile_update.sql` (10
  aserciones, sin migración).

**Resultados reales**: `test` 416/416 (347 + 69), `test:db` 168/168
(158 + 10), `lint`, `typecheck`, `format:check` y `build` en verde. Flujo en
Chromium con `next start` y Supabase simulado con estado, con y sin
JavaScript (24/24): sin sesión, sin perfil y eliminada redirigen; incompleto
muestra el aviso; completo carga los datos; guardar muestra el éxito y
persiste; menor de 18 da error de campo sin guardar y conserva lo escrito;
un `role` inyectado se rechaza; la cuenta eliminada con la página abierta
acaba en `/cuenta-desactivada` sin cambios; el logout desde `/perfil` borra
la sesión y `/perfil` vuelve a pedir login. Con `curl`, ningún 307 de
`/perfil` lleva el formulario en el cuerpo, y `/perfil?profile_id=<otro>`
carga el perfil propio (la única consulta a `profiles` filtra por el id de
la sesión).

**Revisión de cierre** (antes del commit): `email_notifications_enabled`
está en el esquema, el `FormData`, la acción y la UI, con tests de los
tres; `seeking_status` ausente no se toca (test de validación y de
acción); `requireOwnProfile` y `/perfil` solo leen por el id de
`auth.getUser()`, con test de un `profile_id`/`id` ajeno en la URL; cuenta
eliminada bloqueada en página, acción, servicio y RLS (`08` sigue en
verde); `id`, `role`, `deleted_at`, `created_at`, `updated_at` y
`onboarding_completed_at` rechazados desde el formulario (tests de acción) y
por GRANT/RLS (`01`, `06`, `09`). Sin `upsert`, `select("*")`,
`service_role`, cambios de RLS ni de `public_profile_previews`. Mutaciones: 8 de código y 1 de
base de datos, todas detectadas (detalle en `docs/TESTING.md`).

**Desviaciones y decisiones propias**
- `email_notifications_enabled` no estaba en `profileUpdateSchema` (2.1),
  aunque el GRANT de UPDATE ya lo incluía. Como el alcance de 2.4 lo lista
  como editable, se añade al esquema (booleano, sin `null`). No es un ajuste
  completo de 2.6: es la columna ya existente.
- Campos ausentes = sin cambios (el esquema de edición es parcial): si
  alguien quita a mano el radio de `seeking_status`, no se toca la columna;
  nunca se envía `null`. El formulario siempre llega con el valor actual.
- `toFormState` se duplica en `app/actions/profile.ts` en vez de extraerlo
  de `app/actions/onboarding.ts`, para no modificar 2.3.
- Controles de formulario y opciones de `seeking_status` importados de
  `components/onboarding/*`; moverlos a un sitio común queda para el shell
  (2.7).
- Sin `loading.tsx`: crearía un límite de Suspense y los guards dejarían de
  responder con un 307 limpio.
- La navegación no enlaza todavía a `/perfil` (shell autenticado: 2.7).

**Riesgos pendientes**
- Si la cuenta se elimina entre la lectura del servicio y el UPDATE, RLS no
  actualiza ninguna fila y se muestra el error genérico (no la redirección);
  la siguiente navegación lleva a `/cuenta-desactivada`.
- `date_of_birth` es editable por el usuario (lo pide el alcance); solo lo
  limita `chk_min_age`. H4 (cualquier usuario autenticado lee
  `date_of_birth` de todos) sigue abierto, igual que antes: 2.4 no lo empeora
  ni lo resuelve.
- Nada de 2.4 se ha probado contra Supabase real (2.8).
- Siguen igual: puntos A y C de la auditoría de 2.3, y P3 de
  `tests/supabase/preflight.sql` (35 políticas).

**Qué queda**: 2.5 (preferencias). No empezada.

---

## 2026-09-30 — Sesión 13: bloquear escrituras de cuentas eliminadas (decisión B)

**Decisión del usuario** (tras la auditoría de cierre de 2.3): `deleted_at
IS NOT NULL` = cuenta completamente desactivada. No puede modificar su
perfil ni crear, modificar o borrar `housing_preferences`, y la protección
tiene que estar en la base de datos, sin depender de que el JWT caduque. Sin
borrado de cuenta, RGPD ni cambios en el logout. Los puntos A y C de la
auditoría no se tocan.

**Qué se hizo** (sin tocar código de la aplicación, tipos ni migraciones
anteriores)
- Migración `20260930130000_block_deleted_account_writes.sql`:
  - `profiles_update_own`: `USING`/`WITH CHECK` con `profiles.deleted_at is
    null`.
  - `housing_preferences_own` (`FOR ALL`) → `housing_preferences_select_own`
    (condición idéntica a la anterior) + `insert_own`/`update_own`/
    `delete_own`, que exigen el perfil de la sesión con `deleted_at` nulo
    (subconsulta con RLS: falla cerrada; sin recursión).
  - Sin cambios en GRANT, funciones, triggers, `profiles_insert_own` ni
    `profiles_admin_all`. 18 tablas, 38 políticas (antes 35), RLS en todas.
- `tests/db/08_deleted_account_writes.sql` (22 aserciones): cuenta activa
  escribe perfil y preferencias; cuenta eliminada (con el mismo JWT de
  antes de eliminarse) no actualiza su perfil ni actualiza, borra o crea
  preferencias; la lectura propia y ajena no cambia; un admin sigue
  editando perfiles y `service_role` actualiza, borra y crea; estructura
  de políticas.
- Documentación: `docs/DATABASE.md`, `docs/SECURITY.md`, `docs/TESTING.md`,
  `docs/ROADMAP.md` y la línea de estado de `CLAUDE.md`.

**Resultados reales**: `test:db` 158/158 (136 + 22), `test` 347/347,
`lint`, `typecheck`, `format:check` y `build` en verde. Mutaciones en copias
locales (6, todas detectadas): sin `deleted_at is null` en
`profiles_update_own` → `DD1`; sin la comprobación en INSERT → `DE1`, en
UPDATE → `DD2`, en DELETE → `DD3`; sin la migración → `DD1`; lectura
restringida también → `DD4`.

**Pendiente**
- `tests/supabase/preflight.sql` (P3) espera 35 políticas: es lo correcto
  para `roomly-validation` hoy (solo migraciones de Fase 1). Al aplicar allí
  las migraciones de Fase 2 (2.8) hay que actualizarlo a 38 en el mismo
  paso. No se ha tocado Supabase remoto.
- La misma regla para el resto de tablas que escribe un usuario
  (`compatibility_responses`, `favorites`, `interests`, `messages`,
  `rooms`...) cuando tengan flujo (Fase 3+).
- Revocar sesiones al eliminar una cuenta: fuera de alcance (borrado de
  cuenta, H6).
- Puntos A (`onboarding_completed_at` de una sola escritura, 2.8) y C
  (preferencias tras completar, 2.5): sin cambios.

**Qué queda**: 2.4 (perfil propio). No empezada.

---

## 2026-09-30 — Sesión 12: Fase 2.3 — onboarding

**Decisiones del usuario** (tras la revisión de solo lectura de 2.2):
- `seeking_status`: opción A — sin DEFAULT, sigue NOT NULL, siempre enviado
  explícitamente; radios sin preselección.
- `onboarding_completed_at`: opción 1 — trigger de integridad; la lógica
  sigue en `completeOnboarding`.
- Onboarding completo = perfil válido (nombre, fecha, `seeking_status`
  elegido) + fila de `housing_preferences` con `city_id`; el resto es
  opcional. Al terminar se va a `/` (no se conserva `next`).

**Qué se hizo**
- Migración `20260930120000_phase2_onboarding_integrity.sql`:
  - `profiles.seeking_status`: `drop default`.
  - `trg_profiles_onboarding_completion`
    (`BEFORE INSERT OR UPDATE OF onboarding_completed_at`): si pasa a no
    nulo, exige `housing_preferences` del mismo perfil con `city_id`; si no,
    `23514` (`onboarding_incomplete:`). `SECURITY INVOKER` (solo lee la fila
    propia, que RLS permite; sin recursión), `search_path` vacío, `EXECUTE`
    revocado a `PUBLIC`, `anon` y `authenticated`. Sin cambios en RLS ni
    GRANT; siguen 18 tablas y 35 políticas.
- `lib/validation/form-data.ts`: `FormData` → objeto (vacío → omitido o
  `null`, números solo si el texto es numérico, listas, campos repetidos o
  archivos se dejan para que la validación los rechace; claves inesperadas
  se conservan para que el esquema `strict` las rechace, salvo las internas
  de Next.js `$ACTION_*`) y `formDataValues` (solo campos conocidos, para
  volver a rellenar el formulario).
- `lib/validation/housing-preferences.ts`:
  `housingPreferencesOnboardingSchema` (el de crear, con `city_id`
  obligatorio).
- `lib/services/reference-data.ts`: ciudades activas, universidades y
  barrios de esas ciudades (una consulta cada uno, sin N+1, proyección
  explícita, sin service_role).
- `lib/services/profile.ts`: `completeOnboarding` traduce el error del
  trigger a un error de campo.
- `lib/services/housing-preferences.ts`: `checkUniversityCity` rechaza
  (antes de escribir, en crear y en actualizar) una universidad que no es
  de la ciudad elegida, comparando con el valor guardado si el input solo
  trae uno de los dos campos. Una universidad sin ciudad vale con cualquier
  ciudad. La base de datos no lo impone (a diferencia de los barrios, que ya
  tienen trigger desde 2.0), y el filtro del formulario no bastaba.
- `app/actions/onboarding.ts`: `submitOnboardingProfile` (guard del paso →
  `createProfile` → `/bienvenida/preferencias`) y
  `submitOnboardingPreferences` (guard → esquema de onboarding →
  `createHousingPreferences` → `completeOnboarding` → `/`). Errores de
  servicio → redirección (sin sesión, eliminado, sin perfil) o errores de
  campo / mensaje genérico; nunca texto de Supabase.
- `components/onboarding/{profile-form,preferences-form,form-controls}.tsx`
  (`useActionState` + `useFormStatus`; formularios HTML que funcionan sin
  JavaScript; radios de `seeking_status` sin preselección; universidad y
  barrios filtrados por la ciudad elegida) y las páginas de
  `/bienvenida/{perfil,preferencias}` (la segunda rellena el formulario con
  lo ya guardado).
- Carpetas vacías antiguas `app/(onboarding)/{perfil,preferencias}`
  retiradas; `test` movida a `app/(onboarding)/bienvenida/test` (Fase 3).
- Tipos: `profiles.Insert.seeking_status` obligatorio. Fixtures: los 17
  INSERT de perfiles de `tests/db/01`–`06` y los de la suite de integración
  envían `seeking_status` (dependían del default).

**Resultados reales**: `test` 347/347 (283 anteriores + 64 nuevos);
`test:db` 136/136 (119 anteriores + 17 de `07_onboarding_integrity.sql`);
`format`, `lint`, `typecheck`, `build` en verde; `auth-redirects.sh` 16/16.
Prueba local con `next start`, Supabase simulado con estado y Chromium,
**con y sin JavaScript**: `no_profile → /bienvenida/perfil →
/bienvenida/preferencias → /`, sin radio preseleccionado, errores del
servidor que conservan lo escrito, sin ciudad no se guarda ni se completa,
reanudar tras abandonar rellena lo guardado, volver al paso 1 con perfil
lleva al paso 2, perfil completo o cuenta eliminada no entran al onboarding;
ningún redirect lleva contenido protegido en el cuerpo. Mutaciones que
hacen fallar sus tests: volver a poner el default, quitar o deshabilitar el
trigger, ciudad no obligatoria, `onboarding_completed_at` aceptado desde el
formulario, sin guard de paso, sin `completeOnboarding`, radio
preseleccionado, sin la comprobación de universidad y ciudad (4 tests).
Los fixtures de `tests/db` solo añaden `seeking_status` a los INSERT: los
tests negativos exigen un SQLSTATE concreto (p. ej. `42501`), así que
siguen fallando por la razón que prueban y no por el NOT NULL.

**Desviaciones respecto al prompt**
- Los campos se llaman como las columnas reales (`move_in_date`,
  `move_out_date`, `roommates_wanted_min/max`), no `available_from/until`
  ni `roommates_min/max`: no se renombra el esquema.
- Las páginas de servidor leen datos de referencia y preferencias guardadas
  a través de los servicios (lecturas, igual que los guards); toda escritura
  va por Server Action.
- `components/onboarding/form-controls.tsx` (errores de campo, error
  general, botón con estado pendiente) compartido por los dos formularios.

**Riesgos pendientes**
- El trigger protege la escritura de `onboarding_completed_at`, no lo
  contrario: un usuario puede, vía PostgREST, borrar sus preferencias o
  vaciar `city_id` después de completar (solo le afecta a él). No se ha
  añadido protección inversa (fuera de la decisión tomada).
- La lista de ciudades es la de `is_active`, pero el servidor no rechaza
  una ciudad inactiva enviada a mano (no es una regla decidida).
- El seed no tiene barrios: el selector sale vacío en local/validación.
- `authenticated` conserva el GRANT de INSERT/UPDATE sobre
  `onboarding_completed_at` (necesario para completar sin service_role ni
  `SECURITY DEFINER`, que se descartaron). Por PostgREST un usuario puede
  completar directamente (siempre con preferencias con ciudad, lo impone el
  trigger), reescribir su timestamp o volver a ponerlo a nulo. La
  idempotencia la da `completeOnboarding` (`.is(null)`), no la base de
  datos. Solo le afecta a él.
- Cuentas eliminadas: la política `profiles_update_own` (anterior a 2.3) no
  mira `deleted_at`, ni la de `housing_preferences`; el bloqueo es de la
  aplicación (guards, acciones y servicios). Por PostgREST una cuenta
  eliminada con sesión válida aún podría escribir sus filas. Decidir si se
  cierra en base de datos (p. ej. en 2.6, junto al borrado de cuenta).
- La comprobación de universidad y ciudad es de la aplicación
  (lectura previa + escritura, sin transacción): no protege de PostgREST
  directo ni de una carrera entre pestañas.
- Nada de 2.3 se ha probado contra Supabase real (pendiente para 2.8,
  junto con la migración incremental a `roomly-validation`).

**Qué queda**: 2.4 (perfil propio). No empezada.

---

## 2026-09-29 — Sesión 11: Fase 2.2 — enrutamiento de autenticación

**Decisiones del usuario**: `next` viaja en una cookie de corta duración
(opción B, sin cambios remotos en Supabase); `emailRedirectTo` sigue siendo
exactamente `/callback`.

**Qué se hizo** (sin formularios de onboarding, perfil, preferencias ni
ajustes; sin migraciones, RLS ni CI; sin tocar Supabase remoto)
- `lib/auth/destination.ts` (función pura, fuente única de destinos):
  `resolveDestination(state, next)` — `no_profile` → `/bienvenida/perfil`,
  `incomplete` → `/bienvenida/preferencias`, `complete` → `next` saneado o
  `/`, `deleted` → `/cuenta-desactivada`. `sanitizeNext` reutiliza
  `getSafeRedirectPath` (sin modificarlo) y excluye `/login`, `/callback`,
  `/registro`, `/bienvenida/*` y `/cuenta-desactivada`, también con barra
  final, mayúsculas o codificación (`/%6cogin`). `loginPath()`.
- `lib/auth/next-cookie.ts`: cookie `roomly_next` (1 h, `SameSite=Lax`,
  `Path=/`, `Secure` en https), solo con la ruta ya saneada; se vuelve a
  sanear al leerla y el callback la borra siempre.
- `lib/auth/login-errors.ts`: códigos propios (`auth_callback_failed`,
  `link_expired`, `rate_limited`, `invalid_email`, `send_failed`) con
  mensajes fijos en español. Nunca se muestra `error.message` ni se reenvía
  `error_description`.
- `lib/auth/session.ts` (`server-only`): `getCurrentProfileState()` con
  `cache()` de React sobre `getProfileState` (2.1); guards
  `requireCompleteProfile`, `requireOnboardingStep`,
  `requireDeletedAccount` y `requireAdmin`. Si el estado no se puede leer
  (error de base de datos) lanzan un error genérico en vez de redirigir.
- `lib/services/profile.ts`: `isActiveAdmin()` (lectura mínima de `role` y
  `deleted_at`; `OwnProfile` sigue sin `role`).
- `app/(auth)/login/page.tsx` pasa a componente de servidor (`searchParams`
  asíncrono, `next` y `error` saneados, redirección por estado si ya hay
  sesión) + `components/auth/login-form.tsx` (cliente; escribe la cookie).
- `app/(auth)/callback/route.ts`: `error`/`error_code` → código propio;
  sin `code` o canje fallido → `auth_callback_failed` (`link_expired` si el
  enlace caducó); tras el canje, `getProfileState` + cookie +
  `resolveDestination`. Ya no acepta `next` por query. Comentario de D14
  corregido (las cookies de sesión NO son HttpOnly).
- `app/actions/auth.ts` (`signOut`, Server Action) y
  `components/auth/sign-out-button.tsx`.
- `app/cuenta-desactivada/page.tsx` (sin reactivación) y páginas mínimas
  `app/(onboarding)/bienvenida/{perfil,preferencias}/page.tsx` (solo el
  destino y su guard; el formulario es de 2.3). Las carpetas vacías antiguas
  `app/(onboarding)/{perfil,preferencias,test}` siguen sin tocar.
- `/admin`: `requireAdmin` en el layout **y** en la página.
- `proxy.ts`: bloquea a anónimos en `/admin`, `/perfil`, `/ajustes`,
  `/bienvenida` y `/cuenta-desactivada` (`lib/auth/protected-routes.ts`,
  por prefijo exacto: `/administracion` ya no cuenta como `/admin`). Sigue
  sin consultar la base de datos.
- `tests/supabase/auth-redirects.sh`: AU3f–g (errores de Supabase) y
  AU5b–i (rutas protegidas nuevas, `/login` sin bucle).

**Problema encontrado y corregido en esta fase**: con el guard solo en
`app/admin/layout.tsx`, Next.js renderiza la página en paralelo y el
contenido de `/admin/page.tsx` viajaba en el cuerpo del 307 a cualquier
usuario autenticado no admin (comprobado con `curl`). Sin datos expuestos
hoy (el panel es estático), pero lo habría expuesto en Fase 7. Ya existía
con el guard de Fase 1. Corregido llamando a `requireAdmin()` también en la
página; regla registrada en `docs/SECURITY.md`.

**Resultados reales**: `test` 283/283 (152 anteriores + 131 nuevos);
`format`, `lint`, `typecheck`, `build` y `test:db` 119/119 en verde;
`auth-redirects.sh` 16/16 en local. Prueba local con `next start` y un
Supabase simulado (nunca `roomly-validation`): cada estado (sin perfil,
incompleto, completo, eliminado, admin activo, admin incompleto, admin
eliminado) llega a su destino en `/bienvenida/*`, `/cuenta-desactivada`,
`/admin` y `/login?next=`; ningún redirect lleva contenido protegido en el
cuerpo; como mucho una llamada a Auth en el servidor por petición. Con
Chromium: el login guarda la cookie solo con `next` válido, muestra
mensajes propios (también ante un 429 real con texto crudo) y la petición
OTP sale con `redirect_to` = `/callback`; el logout cierra la sesión y borra
las cookies. Nueve mutaciones del código de Auth hacen fallar sus tests.

**Decisiones técnicas**
- Un admin con el onboarding sin completar sí entra a `/admin`:
  `requireAdmin` exige rol y cuenta no eliminada, no onboarding (los admins
  se crean desde el servidor).
- `signOut()` usa el alcance por defecto de supabase-js (`global`: cierra
  las sesiones de todos los dispositivos).
- Si el estado del perfil no se puede leer tras el canje, el callback manda
  a `/login?error=auth_callback_failed`; `/login` no redirige en ese caso,
  así que no hay bucle.

**Qué queda**: 2.3 (onboarding). No empezada.

---

## 2026-09-29 — Sesión 10: Fase 2.1 — validación y servicios de perfil y preferencias

**Decisión de producto (usuario)**: el onboarding está completo cuando hay
perfil con `full_name`, `date_of_birth` y `seeking_status` elegido, y una
fila de `housing_preferences` con `city_id`. Universidad, estudios,
presupuesto, fechas, barrios y compañeros son opcionales en el MVP.

**Qué se hizo** (sin UI, sin Server Actions, sin tocar Auth, `proxy.ts`,
migraciones ni Supabase remoto)
- `lib/validation/common.ts`, `profile.ts` y `housing-preferences.ts` (Zod
  4, esquemas `strict`):
  - perfil: `full_name` (trim + espacios colapsados, 1–100), `date_of_birth`
    (ISO real, no futura, ≥ 18 años calculado en UTC como `current_date`,
    incluido el 29 de febrero), `bio` (≤ 500, vacío → `null`),
    `seeking_status` (enum exacto, **sin valor por defecto**). Rechaza `id`,
    `role`, `deleted_at`, timestamps, `onboarding_completed_at` y
    `avatar_url`. `profileUpdateSchema` exige al menos un campo.
  - preferencias: UUIDs normalizados, `field_of_study` ≤ 120, presupuesto y
    compañeros enteros ≥ 0 con mínimo ≤ máximo **sin techo**, fechas con
    entrada ≤ salida, barrios deduplicados **sin límite de cantidad** y que
    exigen ciudad. Rechaza `profile_id`. La existencia de ciudad,
    universidad y barrios la sigue comprobando PostgreSQL.
  - Longitudes contadas como `char_length` (code points), no como UTF-16.
  - Los enteros se limitan al rango de `integer` de PostgreSQL: es el tipo de
    la columna, no un límite de producto.
- `lib/services/result.ts`, `profile.ts` y `housing-preferences.ts` (con
  `import "server-only"`):
  - `getProfileState` (`no_profile` / `deleted` / `incomplete` con
    `hasPreferences` / `complete`), `createProfile`, `updateProfile`,
    `completeOnboarding`, `getHousingPreferences`,
    `createHousingPreferences` y `updateHousingPreferences`.
  - Usuario siempre de `auth.getUser()`; sin service_role; proyecciones
    explícitas (sin `role`, nunca `*`); sin upsert (INSERT y, con `23505`,
    UPDATE de campos permitidos; con perfil eliminado, `deleted` sin tocar
    nada).
  - Errores de base de datos traducidos a `fieldErrors` en español
    (constraints, FKs y trigger de barrios), `42501` → `forbidden`, resto →
    `unknown`. Nunca se devuelve el mensaje de Supabase.
  - `completeOnboarding` fija `onboarding_completed_at` solo si sigue nulo
    (dos peticiones simultáneas no pisan el timestamp) y es idempotente.
- `vitest.config.ts`: alias de `server-only` a su propio `empty.js` (el que
  Next.js usa en servidor). Sin dependencias nuevas.
- Correcciones documentales de la auditoría (A.4): cabecera de
  `types/database.ts` (tipos manuales, todas las migraciones),
  `docs/ARCHITECTURE.md` (`/bienvenida/...`, `/perfil` propio),
  `docs/SUPABASE_VALIDATION.md` (119 aserciones, `05`/`06` sin ejecutar en
  remoto), `docs/ROADMAP.md` (2.0 cerrada en `feb08e4`) y
  `docs/DATABASE.md` (ciudad y universidad en `housing_preferences`;
  comentarios de migraciones inexactos).

**Decisiones técnicas registradas**
- `seeking_status`: la base de datos no distingue el default `flexible` de
  una elección real. La elección explícita se garantiza en la entrada
  (`profileCreateSchema` lo exige sin default); la UI de 2.3 no debe
  preseleccionarlo. No hay migración para marcarlo.
- Nuevo código de error `not_found` en `ServiceResult`:
  `updateHousingPreferences` sin fila que actualizar (las preferencias no
  existen todavía). No cambia la semántica de los demás.
- Coherencia universidad–ciudad (`universities.city_id` frente a
  `housing_preferences.city_id`): **no se comprueba en 2.1**. La base de
  datos no la exige, un UPDATE parcial necesitaría leer la ciudad guardada,
  y no es una regla de producto decidida. Se valora en 2.5 junto al
  selector de universidad.
- Los servicios reciben el cliente Supabase como parámetro (el de
  `lib/supabase/server.ts`, comprobado con `tsc`), lo que permite testearlos
  con un cliente simulado.

**Resultados reales**: `test` 152/152 (39 anteriores + 61 de esquemas + 52
de servicios); `format`, `lint`, `typecheck`, `build` y `test:db` 119/119
en verde. Pruebas de mutación en los servicios (reactivar una cuenta
eliminada, no exigir ciudad, INSERT sin `profile_id` de la sesión, editar
un perfil eliminado, completar sin condición `is null`): cada una hace
fallar su test.

**Qué queda**: 2.2 (enrutamiento de Auth, `?next=`, logout, pantalla de
cuenta desactivada). No empezada.

---

## 2026-09-29 — Sesión 9: Fase 2.0 — endurecimiento de datos y RLS de preferencias

**Decisiones del usuario para Fase 2** (tras la auditoría): ciudad y
universidad siguen en `housing_preferences`; foto/Storage y borrado de cuenta
fuera de Fase 2; nada de perfiles de terceros (H3/H4); `?next=` (M6) en 2.2;
PKCE sin cambios; onboarding en `/bienvenida/...` y `/perfil` para el perfil
propio; cuenta con `deleted_at` → pantalla de cuenta desactivada; tipos
manuales; alta real y E2E en 2.8; no tocar `roomly-validation`.

**Qué se hizo** (solo base de datos, tests, tipos y docs)
- Migración nueva `20260929120000_phase2_data_hardening.sql`:
  - `profiles`: `chk_profiles_full_name` (1–100 tras `btrim`),
    `chk_profiles_bio_length` (≤ 500), `chk_profiles_avatar_url` (`https://`,
    ≤ 2048).
  - `housing_preferences`: `field_of_study` (1–120); `budget_max` ≥ 0 (con
    los ya existentes `budget_min` ≥ 0 y mínimo ≤ máximo); compañeros ≥ 0
    con mínimo ≤ máximo.
  - **Sin techos, por decisión del usuario**: se propusieron topes de
    presupuesto, de compañeros y de número de barrios, y se eliminaron
    porque la especificación no los define. Cualquier límite futuro será
    una decisión explícita de producto.
  - GRANT por columnas en `housing_preferences`: `anon` sin privilegios;
    `authenticated` inserta columnas de datos y actualiza las mismas sin
    `profile_id`. Política `housing_preferences_own` recreada `to
    authenticated` con `using` y `with check` explícitos (siguen 35).
  - Integridad de `preferred_neighborhood_ids` con triggers (decisión del
    usuario, sin tabla intermedia): `trg_housing_preferences_neighborhoods`
    rechaza barrios inexistentes, `NULL`, de otra ciudad o sin ciudad;
    `trg_neighborhoods_not_referenced` (`SECURITY DEFINER`) impide borrar,
    cambiar de `id` o mover de ciudad un barrio en uso, sin cascadas. Un
    CHECK no puede expresarlo (sin subconsultas) y no hay FKs sobre arrays
    (comprobado en PostgreSQL 16).
- Tests nuevos: `tests/db/05_housing_preferences.sql` (50 aserciones,
  incluidas las que comprueban que valores altos de presupuesto,
  compañeros y número de barrios se aceptan) y
  `tests/db/06_profiles_constraints.sql` (11).
- Pruebas de mutación (copias locales, nunca en remoto): sin la migración
  fallan `05` y `06`; sin `trg_housing_preferences_neighborhoods` falla
  `HP11`; sin `trg_neighborhoods_not_referenced` falla `HP-inv1`; con la
  función inversa como `SECURITY INVOKER` falla `HP-inv4` (el admin no ve
  las preferencias ajenas y el borrado pasaría).
- `types/database.ts`: `profiles.Insert` ya no admite `role`, `deleted_at`,
  `created_at` ni `updated_at` (reflejo del GRANT de INSERT);
  `housing_preferences.Insert` sin `updated_at` y `Update` sin `profile_id`.
- Docs: `docs/DATABASE.md` y `docs/SECURITY.md` (§"Fase 2.0"),
  `docs/ROADMAP.md`, `docs/TESTING.md`, `CLAUDE.md`, `README.md`.

**Resultados reales**: `test:db` 119/119 en PostgreSQL 16 local (58
anteriores + 61 nuevas). 18 tablas, 35 políticas, RLS en todas, ninguna
función de `public` sin `search_path` fijo. `format`, `lint`, `typecheck`,
`test` 39/39 y `build` en verde. No se ha ejecutado nada contra
`roomly-validation`.

**Validación remota: pendiente, sin resolver en esta sesión**
- La migración `20260929120000` **no está aplicada** en `roomly-validation`.
- `tests/supabase/apply-migrations.sh` aplica todo el esquema desde cero y
  se niega si ya existe: **no debe usarse** (ni forzarse) sobre un esquema
  existente.
- Con el workflow actual, la suite SQL remota fallaría en `05`/`06`, y
  `preflight.sql` (P1–P5) no conoce los objetos nuevos. Antes de 2.8 hace
  falta una estrategia de migración incremental.

**Fuera de 2.0**: Storage, borrado, Auth, callback, UI, servicios, CI.

---

## 2026-09-29 — Sesión 8: AU4/AU5 manuales, migración `middleware.ts` → `proxy.ts` y cierre de Fase 1

**Qué se hizo**
- **AU4 y AU5 manuales** contra `roomly-validation`, ejecutados por el
  propietario en su PC (`npm run dev` + `.env.local` con URL y clave
  pública). Resultado confirmado por el propietario, paso a paso:
  `/admin` sin sesión → `/login?next=…`; mensaje "Revisa tu correo";
  el enlace del email (mismo navegador, PKCE) inicia sesión; cookie
  `sb-…-auth-token` presente; `/admin` con sesión sin admin → `/`; tras
  asignar `admin` desde el SQL Editor (lo ejecutó el propietario), `/admin`
  muestra el panel. Teardown: 0 usuarios / 0 profiles.
- **Migración `middleware.ts` → `proxy.ts`** (Next.js 16.3.6, según
  `node_modules/next/dist/docs/.../upgrading/version-16.md` y `proxy.md`):
  renombrado del archivo y del export `middleware()` → `proxy()`. Sin
  codemod y sin cambios de lógica, `matcher`, imports ni Supabase.
  - Build: `ƒ Proxy (Middleware)`, sin aviso de deprecación.
    `functions-config-manifest.json` registra `/_middleware` con
    `runtime: "nodejs"` y el mismo `matcher`; `middleware-manifest.json`
    ya no tiene entradas Edge. Antes era Edge (`server/edge/…`).
  - No hay `export const runtime` (en `proxy` no se puede configurar).
  - Validación local con `next start` y un Supabase **simulado** en
    `localhost:54321` (sin tocar `roomly-validation`): `/admin` sin sesión
    → 307 `/login?next=%2Fadmin`; sesión con rol no admin → 307 `/`;
    rol admin → 200 con el panel; token caducado → el proxy llama a
    `/auth/v1/token?grant_type=refresh_token` y devuelve `Set-Cookie`
    (en `/admin` y en `/`); callback sin `code` o con `code` inválido →
    `/login?error=auth_callback_failed`; `tests/supabase/auth-redirects.sh`
    6/6 (AU3a–e, AU5a).
  - Comentarios que citaban `middleware` actualizados
    (`app/admin/layout.tsx`, `lib/supabase/server.ts`, cabecera de
    `proxy.ts`). Solo comentarios.
- **Reconciliación documental** de Fase 1: `docs/ROADMAP.md`,
  `docs/TESTING.md`, `docs/ENVIRONMENT.md`, `docs/ARCHITECTURE.md`,
  `docs/SUPABASE_VALIDATION.md`, `CLAUDE.md`, `README.md`, `HANDOFF.md`
  (aviso de documento histórico) y `ROOMLY_MASTER_SPEC.md` (nota de la
  decisión 16). Se corrigen afirmaciones obsoletas: "nunca ejecutado
  contra Supabase real", "CI nunca ejecutado en GitHub", "Foundation sin
  commitear", "7/7 tests" y la migración a `proxy` como pendiente.

**Resultados reales**: `format` sin cambios · `lint` ✅ · `typecheck` ✅ ·
`test` 39/39 ✅ · `build` ✅. CI (`ci.yml`) en GitHub: 6 runs, todos
`success` (PR y push a `master` de los PRs #1, #2 y #3), comprobado vía API.

**Decisiones del usuario**
- Google OAuth y Apple OAuth: **diferidos**.
- E2E/Playwright en CI: **diferido a Fase 2**, cuando existan flujos
  reales de usuario.
- No se repite ninguna prueba que escriba en `roomly-validation`.
- El alta real de un usuario nuevo por magic link **no se validó**
  (signups desactivados en `roomly-validation`; el usuario de AU4 se creó
  desde el dashboard). Se **traslada a Fase 2**, junto con Registro y la
  creación de perfil tras el primer login (M6). El login sí está validado.
- Con eso, **Fase 1 (Foundation) queda completada** en `docs/ROADMAP.md`.

**Consecuencia conocida (no bloqueante)**: el proxy pasa de Edge a
Node.js. En Vercel se ejecutará como función Node y no como Edge
Middleware (latencia/región/coste por petición pueden cambiar). Se medirá
cuando haya despliegue.

**Qué queda**
- Hallazgos abiertos de la auditoría, sin cambios y fuera del checklist de
  Fase 1: H3, H4, H6, H7, M1, M3, M4, M6, L2, D14, PR8.

**Próximos pasos**: esperar confirmación del usuario antes de empezar
Fase 2. Fase 2 **no** se ha iniciado.

---

## 2026-09-28 — Sesión 7: validación contra Supabase real completada (checkpoint previo a Fase 1 cerrado)

**Qué se hizo**
- Proyecto de validación `roomly-validation` (Frankfurt, PostgreSQL 17.6),
  con la marca de identidad F1 escrita y leída desde el propio proyecto.
  Migraciones + seed aplicados por el propietario; P0–P5 en verde.
- Workflow `Supabase validation` llevado a `master` (PR #2, `9ce2b8d`). El
  run #1 terminó `success` pero con las suites **skipped** (un job omitido en
  la cadena de `needs` arrastraba a los demás); corregido con 3 condiciones
  `if` en el workflow (`241a274`, PR #3, merge `50c8d24`).
- Run #2 (`36493446123`, sobre `50c8d24`, `apply_migrations=false`): todos
  los jobs ejecutados, ninguno skipped salvo `migrate` (intencionado).

**Resultados reales**
- Guarda F1 ✅ · P0–P5 ✅.
- Suite SQL (`tests/db`, roles reales, `ROLLBACK`): **58/58**.
- Suite supabase-js (PostgREST + JWT reales de usuarios de Auth): **46/46**.
- AU3/AU5 (redirects de la app): **6/6**.
- C1, C2, C3, H5 y M2 validados contra Supabase real. Sin vulnerabilidades
  nuevas en el alcance auditado.
- Teardown: la suite terminó sin errores y la comprobación independiente
  posterior en el SQL Editor dio 0 usuarios de prueba y 0 filas en
  profiles, rooms, conversations, messages y reports.

**Hallazgos registrados (sin cambios)**
- PR8: `upsert()` de `profiles` lo rechaza Supabase (`42501`): restricción de
  diseño para Fase 2 (INSERT + UPDATE o creación desde servidor); no se
  relajan permisos.
- H3 confirmado en real: `anon` lee `public_profile_previews` con `role`.
  Sigue pendiente de decisión, igual que H6, H7, Storage y `middleware` →
  `proxy` (este último, resuelto en la sesión 8).

**Próximos pasos**: cerrar los puntos que quedan del checklist de Fase 1
(`docs/ROADMAP.md`) antes de empezar Fase 2. No se ha empezado ninguna fase.

---

## 2026-09-26 — Sesión 6: preparación de la validación contra Supabase real (checkpoint previo a Fase 1)

**Qué se hizo** (solo tests/infraestructura/docs; sin cambios de producto,
migraciones ni RLS)
- `tests/supabase/`: guarda de destino (`guard.sh`), aplicación única y
  transaccional de migraciones + seed, P1–P5 (`preflight.sql`), suite
  `tests/db` con roles reales dentro de `BEGIN … ROLLBACK`, y AU3/AU5 contra
  la app local.
- `tests/integration/supabase-validation.test.ts` +
  `vitest.integration.config.ts` (`npm run test:supabase`, fuera de
  `npm run test`): PR1–PR12, CH1–CH11, RO1–RO9, RE1–RE9, AU2 con JWT reales;
  `service_role` solo para preparar/limpiar y PR11/RO7; teardown respetando
  H6.
- Workflow manual `.github/workflows/supabase-validation.yml`.
- `docs/SUPABASE_VALIDATION.md` (configuración, secrets, matriz, pasos
  manuales AU4/AU5, D14).

**Verificado en local** (PostgreSQL 16 simulando el proyecto): migraciones
aplicadas una vez y rechazo de la segunda aplicación; P1–P5 en verde (y P2/P4
detectan un FORCE RLS y un GRANT de tabla completo reintroducidos); suite SQL
58/58 sin dejar rastro tras el ROLLBACK; la guarda rechaza URL/DB de otro
proyecto y variables ausentes; AU3/AU5 en verde contra `next start` y en rojo
sin app. La suite supabase-js **no** se ha ejecutado todavía: necesita el
proyecto real.

**Problema encontrado y corregido en la propia infraestructura**: P5
marcaba como falso positivo las funciones de la extensión `pgcrypto`;
ahora excluye las funciones que pertenecen a extensiones (como el linter de
Supabase).

**Hallazgo nuevo registrado (INFO, sin corregir)**: D14 — cookies de sesión
de `@supabase/ssr` con `httpOnly: false`; el comentario "HTTP-only" del
callback es inexacto (ver `docs/SUPABASE_VALIDATION.md`).

**Revisión de la infraestructura (F1–F5), corregido con autorización**
- F1 (MEDIUM): la guarda solo comprobaba coherencia local de los secrets.
  Ahora exige la marca `COMMENT ON DATABASE postgres IS 'roomly-validation'`
  leída del propio proyecto en todos los puntos de entrada (guard.sh, P0,
  suite SQL, migraciones, suite supabase-js), sin fallback. Auto-test
  `tests/supabase/guard-selftest.sh`: 16/16, y detecta la guarda mutada.
- F2: limpieza solo de emails `^roomly-val-[0-9a-f]{8}-[a-z]@example\.com$`.
- F3: solo conversaciones registradas por la ejecución (o, de ejecuciones
  interrumpidas, con exclusivamente participantes de prueba).
- F4: `expectOk` exige `error === null`.
- F5: RO3/RO5/RO6 exigen `42501` + mensaje `room_moderation:` del trigger.

**Pendiente**: crear `roomly-validation`, poner la marca de identidad
(confirmar que `postgres` puede hacer `comment on database`), crear los
secrets, llevar el workflow a `master` (requisito de `workflow_dispatch`) y
ejecutar. Resultados reales: se añadirán aquí.

---

## 2026-09-26 — Sesión 5: auditoría inicial en Claude Code + correcciones de seguridad y CI autorizadas

**Qué se hizo**
- Auditoría inicial completa (documentación + código + SQL). Por primera
  vez se aplicaron las migraciones en un PostgreSQL 16 real (con un shim
  mínimo de Supabase): aplican limpias, 18 tablas / 35 políticas / 15
  índices / RLS en las 18. Cada hallazgo se demostró con un ataque real.
- Correcciones autorizadas por el usuario, en una **migración nueva**
  (`supabase/migrations/20260926120000_security_fixes.sql`, las dos
  anteriores intactas):
  - **C1 (CRITICAL)**: cualquier usuario podía crear su propio perfil con
    `role = 'admin'` (la corrección de la sesión 3 solo cubría `UPDATE`).
    → `GRANT INSERT` por columnas + `with check (role = 'user')`.
  - **C2 (CRITICAL)**: `messages_*` tenía `cp.conversation_id =
    cp.conversation_id` (el `conversation_id` sin cualificar se resolvía
    contra la subconsulta): acceso a todas las conversaciones.
  - **C3 (CRITICAL)**: recursión infinita en
    `participants_select_own_conversations` — el chat entero fallaba.
    → C2+C3: función `public.is_conversation_participant(uuid)`
    (`SECURITY DEFINER`, `search_path` vacío, sin parámetro de usuario).
  - **H5 (HIGH)**: el propietario podía reactivar una habitación
    `removed` por un admin. → trigger `trg_rooms_moderation`.
  - **M2 (MEDIUM)**: se podían crear reportes ya resueltos. → `GRANT
    INSERT` por columnas + `with check`.
- **H1 (HIGH)**: open redirect en `app/(auth)/callback/route.ts`
  (`next=@evil.com` → `evil.com`). → `lib/auth/safe-redirect.ts` + 32
  tests unitarios.
- **H2 (HIGH)**: CI solo se disparaba en push a `main` (la rama es
  `master`) y `format:check` fallaba en `types/database.ts`. → trigger a
  `master`, formato corregido, nuevo job `db-security`.
- Tests de regresión de seguridad en `tests/db/` (`npm run test:db`):
  58 aserciones, validadas con pruebas de mutación (cada vulnerabilidad
  reintroducida pone rojo su test).
- Docs actualizadas solo donde las correcciones las afectan:
  `docs/SECURITY.md`, `docs/DATABASE.md`, `docs/TESTING.md`, `CLAUDE.md`.

**Resultados reales**: `format:check`, `lint`, `typecheck` ✅ · `test`
39/39 ✅ · `build` ✅ (también con env vacía) · `test:db` 58/58 ✅ ·
`test:e2e`: falla con la config del repo por la versión de Chromium del
entorno cloud (1194 instalado, 1243 requerido); con Chromium preinstalado
2/2 ✅. Detalle en `docs/TESTING.md`.

**Decisiones técnicas**
- `removed` pasa a ser estado exclusivo de moderación: el propietario
  tampoco puede fijarlo él mismo (tiene `paused` y el soft-delete).
- Consecuencia de C1 (ya existía para UPDATE, ahora también para INSERT):
  cambiar `role`/`deleted_at` solo se hace con `service_role` desde el
  servidor, nunca desde el cliente, tampoco siendo admin.
- `next dev` (Next 16.3) añade un bloque `nextjs-agent-rules` a
  `CLAUDE.md` cuando detecta un agente de IA; se revirtió manualmente, no
  se ha decidido todavía si desactivarlo (`agentRules: false`) o aceptarlo.

**Qué sigue abierto (de la auditoría, NO corregido a propósito, pendiente de decisión)**
- H3: `public_profile_previews` expone a `anon` nombre, avatar, id y
  `role` de todos los usuarios.
- H4: cualquier usuario autenticado lee `date_of_birth` de todos.
- H6: borrar una cuenta falla por FKs sin `ON DELETE` (`messages`,
  `reports`, `admin_action_logs`, `conversations.match_id`...).
- H7: no existe modelo de bloqueo entre usuarios ni baneo por admin.
- M1: el rate limit de `interests` se elude borrando y reinsertando.
- M3: Storage (buckets/políticas) solo documentado. M4: escritura directa
  vía PostgREST salta Zod; sin límites de longitud en BD. M6: login ignora
  `?next=` y no hay creación de perfil tras el primer login.
- L1 `middleware` → `proxy`; L2 bloque de `next dev` en `CLAUDE.md`.
- Contradicción documental no reconciliada: HANDOFF/ROADMAP/CLAUDE.md
  dicen que Foundation está sin commitear, pero está en `d1089aa`.

**Próximos pasos**: revisión de estas correcciones por el usuario, push
(solo con su autorización), y decisión sobre los puntos abiertos antes de
cerrar Fase 1. Fase 1 NO se ha empezado a cerrar en esta sesión.

---

## 2026-09-25 — Sesión 4: Fase 1 (Foundation) en progreso — interrumpida antes de terminar la verificación, transferencia a Claude Code local

**Qué se hizo**
- Leídos `CLAUDE.md`, `ARCHITECTURE.md`, `DATABASE.md`, `SECURITY.md`, `ROADMAP.md`, `PROGRESS.md` antes de tocar nada (tal como pedía el Prompt 02).
- Scaffold real de Next.js 16.3.6 + React 19.2.8 + TypeScript + Tailwind v4 generado con `create-next-app` (no inventado), fusionado con la estructura de carpetas de Fase 0 sin perder `CLAUDE.md`/`docs/`/`supabase/`.
- Dependencias instaladas de verdad: `@supabase/ssr`, `@supabase/supabase-js`, `zod`, `server-only`, `clsx`, `tailwind-merge`, `vitest`, `@vitejs/plugin-react`, `@playwright/test`, `prettier`, `eslint-config-prettier`. Conflicto real de peer dependency entre `vitest@5` y `@types/node@20` encontrado y corregido subiendo a `^22`.
- Implementado: `lib/env.ts` (validación Zod perezosa), `lib/supabase/{client,server,admin}.ts`, `middleware.ts` (sesión + primera capa de protección de `/admin`), `app/admin/layout.tsx` (segunda capa: rol real), `types/database.ts` (escrito a mano desde el SQL), login con magic link + Google, callback route, `app/(auth)/registro` como alias, layout/home/404/error, componentes UI mínimos (`Button`/`Input`/`Card`), nav base, `vitest.config.ts` + 2 tests reales, `playwright.config.ts` + 1 spec de humo, ESLint+Prettier integrados, workflow de CI en `.github/workflows/ci.yml`.
- Verificación ejecutada, en orden, con resultados **reales**:
  1. `npm run lint` → **paso** (exit 0).
  2. `npm run typecheck` → **falló primero**: `types/database.ts` no incluía el campo `Relationships` que exige `GenericTable`/`GenericView` de `@supabase/postgrest-js` (confirmado leyendo el código fuente real instalado en `node_modules/@supabase/postgrest-js/src/types/common/common.ts`, no adivinado) — sin él, cualquier `.from(tabla).select()` resuelve a `never` en vez de dar un error claro donde se usa. Corregido añadiendo `Relationships: []` a las 18 tablas y a la vista. Reejecutado → **paso** (exit 0).
  3. `npm run test` → **paso**, 7/7 tests (`tests/unit/env.test.ts`, `tests/unit/cn.test.ts`).
  4. `npm run build` → **paso** (exit 0), generó las 6 rutas esperadas (`/`, `/_not-found`, `/admin`, `/callback`, `/login`, `/registro`). Con un aviso relevante: **Next.js 16 ha deprecado la convención `middleware.ts` en favor de `proxy.ts`** (confirmado leyendo `node_modules/next/dist/docs/.../proxy.md`, la documentación real incluida en el paquete instalado — no memoria de entrenamiento, que no cubre Next.js 16). Se estaba evaluando si renombrar cuando la conversación se desvió a preparar esta transferencia.

**Qué queda pendiente — exactamente, sin adornar**
- **`npx playwright install` nunca se llegó a ejecutar en esta sesión.** Se sabe por sesiones anteriores que el CDN de navegadores de Playwright no está en la lista de dominios permitidos de este sandbox, pero esta sesión concreta no lo confirmó empíricamente.
- **Decisión sobre `middleware.ts` → `proxy.ts` sin tomar.** Next.js 16.0.0 lo deprecó (no lo eliminó); el build sigue funcionando con `middleware.ts` tal cual, pero es deuda técnica desde el primer commit de Foundation si no se migra pronto.
- **Esta actualización de PROGRESS.md/ROADMAP.md/ENVIRONMENT.md/TESTING.md se hace ahora, pero no se completó el resto del checklist de cierre de Fase 1**: no se ha hecho `git diff` de revisión final, no se ha hecho comprobación formal de secretos previa a commit (sí se hizo una búsqueda de secretos amplia como parte de la propia tarea de transferencia, ver `HANDOFF.md`), y **no se ha creado el commit de Foundation**.
- Los 36 archivos de Foundation (todo lo implementado arriba) **siguen sin commitear** — aparecen como `Untracked files` en `git status`. Esto es intencional: el propio Prompt 02 pedía crear el commit "únicamente si las comprobaciones relevantes han pasado", y el checklist no se cerró del todo (playwright, decisión proxy, revisión final).
- Auth/RLS: todo el código compila y pasa build, pero **nunca se ha ejecutado contra un proyecto Supabase real** — cero garantía de que funcione hasta que exista un proyecto real y credenciales.

**Decisión de esta sesión**: en vez de continuar cerrando Fase 1 en este sandbox, el usuario pidió preparar una transferencia completa y fiel del proyecto a Claude Code local (ver `HANDOFF.md`) para continuar allí, con acceso real a red/Supabase/Playwright que este sandbox no tiene. No se ha inventado ningún resultado no ejecutado para "cerrar" Fase 1 artificialmente.

**Próximos pasos (para quien continúe, aquí o en Claude Code)**
1. Ejecutar `npx playwright install` de verdad y documentar el resultado real.
2. Decidir y, si procede, migrar `middleware.ts` → `proxy.ts` (Next.js 16).
3. Cerrar el checklist de Fase 1: `git diff`, comprobación de secretos, commit de Foundation.
4. Crear un proyecto Supabase real (región EU), aplicar las migraciones, y validar auth/RLS de extremo a extremo — el primer punto verdaderamente bloqueante para dar Fase 1 por completada según sus propios criterios de aceptación (`docs/ROADMAP.md`).

---

## 2026-09-25 — Sesión 3: comprobación final de coherencia, arquitectura confirmada

**Qué se hizo**
- Usuario confirma la arquitectura tal cual (incluido el mapeo de
  nombres de la sesión 2). Auditoría de coherencia entre
  `ARCHITECTURE.md`, `DATABASE.md`, `SECURITY.md`, `ROADMAP.md` y el SQL,
  releyendo ambas migraciones y `seed.sql` desde el sandbox antes de
  tocar nada.
- 5 problemas reales encontrados y corregidos directamente en el SQL:
  3 columnas de filtro que faltaban en `rooms` (`pets_allowed`,
  `smoking_allowed`, `students_only` — sección 13 del brief), 3 índices
  que faltaban (`idx_rooms_features`, `idx_favorites_room`,
  `idx_conversation_participants_user`), y un escalado de privilegios
  real en dos políticas RLS (`profiles_update_own`,
  `participants_update_own` sin `with check` — cualquier usuario podía
  auto-promocionarse a admin). Corregido con restricciones de columna
  (`GRANT`/`REVOKE`), independientes de RLS. Reforzado también el
  `INSERT` de `admin_action_logs`.
- Documentado cada hallazgo en `docs/DATABASE.md` y `docs/SECURITY.md`
  (sección "Comprobación de coherencia final" en ambos).
- Sin cambios de naming, sin tablas nuevas, sin funcionalidad añadida —
  tal como se pidió explícitamente.

**Qué queda**
- Confirmación final del usuario para ejecutar el "Prompt 02" (Fase 1).

**Problemas encontrados**: los 5 de arriba — el de escalado de
privilegios era el único con severidad real; el resto son índices y
columnas de filtro que faltaban, sin riesgo de seguridad.

**Decisiones técnicas**: ninguna decisión de arquitectura cambiada;
correcciones puntuales de schema/RLS.

**Próximos pasos**
1. Ejecutar Prompt 02 / Fase 1: `create-next-app`, proyecto Supabase
   real, aplicar migraciones (ya con las 5 correcciones), autenticación,
   CI.

---

## 2026-09-25 — Sesión 2: arquitectura contra el stack/esquema pedidos explícitamente

**Qué se hizo**
- Releído el repo completo (`CLAUDE.md`, `ROADMAP.md`, `PROGRESS.md`,
  `README.md`, y también `ARCHITECTURE.md`/`DATABASE.md`/`SECURITY.md`
  antes de editarlos) — confirmado que el estado de la sesión 1 persiste
  íntegro en el sandbox.
- `ARCHITECTURE.md`: añadidas secciones explícitas que faltaban —
  Separación frontend/backend, Autorización (separada de
  Autenticación), Administración, Notificaciones, Analytics (PostHog,
  captura cliente+servidor, funnel). Corregida una referencia obsoleta
  al árbol de carpetas. Añadida nota sobre ESLint/Prettier.
- `DATABASE.md`: añadido mapeo explícito entre los nombres de tabla
  pedidos ahora (`users`, `preferences`, `verification_status`) y las
  decisiones ya tomadas en la sesión 1 (`auth.users`+`profiles`,
  `housing_preferences`, sin tabla de verificación) — con opción
  explícita de revertir si se prefiere.
- `SECURITY.md`: añadida tabla que mapea cada uno de los 5 requisitos de
  RLS pedidos explícitamente a las políticas concretas que lo cumplen.
- `CLAUDE.md`: añadidos ESLint/Prettier al stack documentado.
- El esquema SQL no se ha tocado — ya cubría todo lo pedido; solo hacía
  falta documentarlo de forma más explícita y reconciliar el naming.

**Qué queda**
- Confirmación del usuario sobre el mapeo de nombres de tabla (mantener
  `auth.users`+`profiles`/`housing_preferences`/sin `verification_status`,
  o forzar los nombres literales).
- Confirmación para empezar Fase 1.

**Problemas encontrados**
- Ninguno nuevo.

**Decisiones técnicas**
- Ninguna decisión de esquema cambiada; se documentaron con más detalle
  las ya tomadas en la sesión 1.

**Próximos pasos**
1. Usuario confirma la arquitectura final (incluido el mapeo de
   nombres) o pide ajustes puntuales.
2. Si confirma: Fase 1.

---

## 2026-09-25 — Sesión 1: Fase 0 (arquitectura)

**Qué se hizo**
- Inspección del entorno: Node v22.22.2, npm 10.9.7, Python 3.12.3,
  git 2.43.0, Ubuntu 24.04. Sin pnpm/yarn/Docker instalados.
- Verificación de conectividad: registro npm accesible (confirmado con
  `npm view next` → 16.3.6), git funciona contra GitHub real
  (`git ls-remote` correcto). Supabase, Vercel y el CDN de navegadores de
  Playwright están bloqueados por la configuración de red de este sandbox.
- Diseño completo de arquitectura, esquema de base de datos (2 migraciones
  + seed) y estructura de carpetas.
- **Revisión crítica de CTO aplicada antes de entregar** (no después): se
  eliminaron 2 tablas por sobreingeniería (`verifications`,
  `notification_preferences`), se corrigieron 3 riesgos de seguridad
  (RLS de `profiles` demasiado abierta, falta de rate limit en
  `interests`, ausencia de una tabla separada para direcciones exactas),
  y se hizo explícito el mecanismo de escalabilidad del matching. Detalle
  completo en `docs/DATABASE.md` y `docs/ARCHITECTURE.md`.
- Documentación creada: `README.md`, `CLAUDE.md`, este archivo,
  `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/ROADMAP.md`,
  `docs/TESTING.md`, `docs/SECURITY.md`, `docs/ENVIRONMENT.md`.
- `.gitignore` y `.env.example` creados desde el primer commit.
- Repositorio git inicializado con el primer commit.

**Qué queda**
- Confirmación del usuario para empezar Fase 1.
- Fase 1 en sí: `create-next-app`, proyecto Supabase real, aplicar las
  migraciones, autenticación funcionando, CI básica.

**Problemas encontrados**
- Este sandbox no tiene salida de red hacia `supabase.com`, `vercel.com`
  ni el CDN de Playwright. Se puede escribir/testear código (unit,
  integración con mocks) aquí, pero aprovisionar Supabase real, hacer
  deploy a Vercel, y correr tests E2E con Playwright necesitará
  credenciales del usuario, o ejecutarse desde su máquina/GitHub Actions.
- Probar políticas RLS de verdad requiere una base de datos Postgres real
  (Supabase local con Docker, no disponible aquí, o un proyecto de test) —
  las políticas del borrador son eso, un borrador, hasta que se validen
  con tests de integración por rol en Fase 1.

**Decisiones técnicas** (detalle y justificación en los docs correspondientes)
- `auth.users` + `profiles` en vez de una tabla `users` propia.
- Capa de servicios (`lib/services/*`) separada de Server Actions, para
  reutilizar lógica de negocio cuando exista la app móvil sin duplicar
  backend.
- Motor de matching como función TypeScript pura, pesos en config
  versionada en git (no en tabla, no todavía).
- Chat vía Supabase Realtime, sin infraestructura de websockets propia.
- Magic link recomendado como método "email" (menos superficie de
  ataque); Mapbox recomendado sobre Google Maps (coste).
- Edad mínima 18 como constraint técnico por defecto — REQUIERE REVISIÓN LEGAL.
- Soft-delete es una herramienta de producto, no de cumplimiento RGPD —
  el borrado real/anonimización requiere un job aparte, REQUIERE REVISIÓN LEGAL
  para el plazo exacto.

**Próximos pasos**
1. Usuario confirma (o pide cambios sobre) esta arquitectura.
2. Si confirma: Fase 1 — `create-next-app`, guiar al usuario en la
   creación del proyecto Supabase (región EU), aplicar migraciones,
   autenticación, CI en GitHub Actions.
