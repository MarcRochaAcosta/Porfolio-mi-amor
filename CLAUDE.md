# CLAUDE.md · Portfolio de Noa Giménez Sevillano

Contexto completo del proyecto para seguir trabajando en Claude Code sin perder nada.
Migrado desde una sesión de Claude (claude.ai) en diciembre de 2026. Léelo entero antes de tocar nada.

---

## 1. Quién, qué y cómo trabajamos

- **Clienta:** Noa Giménez Sevillano, diseñadora de interiores y directora de proyectos de obra de interiorismo. Es estudiante / perfil junior: **nunca inventar clientes, cifras, obras ni datos biográficos**. Lo inventado (Casa Ejemplo) debe ir siempre marcado como "obra de ejemplo".
- **Quien pide los cambios:** Marc (repo `MarcRochaAcosta/Porfolio-mi-amor`). Escribe en español informal, rápido y con erratas. **Responder siempre en español.**
- **"Publica" / "dale" / "metele"** = hacer commit y push a `main` (GitHub Pages despliega solo).
  - Push: `git -c push.negotiate=true push origin HEAD`
  - Los commits terminan con:
    ```
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
    Claude-Session: https://claude.ai/code/session_01Q6zdxLWmCNkDcQUTz5oosx
    ```
- **Estilo de trabajo que le gusta:** actuar sin pedir permiso para cosas claras, enseñar el resultado publicado, ser honesto con los límites (p. ej. "esto se ve 3D, no llega a un render real"). Prefiere ambición visual: "hiperrealista", "lujo de detalle", "navegación smooth".
- **Referencias que ha mandado (Instagram, cuenta `kernove.cb`, pestaña Guardados → "Todas las publicaciones"):**
  1. Reel de **omnyalab** "Floor plans are dead": villa en Dubái; la planta 2D es el mapa con puntos por estancia, se entra a cada sala, día/noche, cambio de planta, vista exterior. → inspiró `plano.js`.
  2. Reel de **samanastudios** "3D Websites in 2027" (web de muebles "NIDO"): portada crema minimalista con logo y botón circular; recorrido 3D muy suave por una galería cálida (arena, terracota, arcos, alfombras); al pulsar un objeto la pantalla se divide: escena a la izquierda y ficha del producto (foto, nombre, características) a la derecha. → **es el estilo actual de la web.** Lo quiere "con ese lujo de detalle y esa navegación tan smooth".

## 2. Datos reales disponibles (lo único verdadero)

- Nombre: Noa Giménez Sevillano.
- **Proyecto 01** (nombre real pendiente; ahora "Proyecto de interiorismo", NO es restaurante: no usar "restauración"):
  - `assets/models/restaurante.fbx` — modelo real exportado de Revit (cocina con isla, campana, fregadero, mesa, sillas turquesa, lámparas colgantes, puerta, ventana).
  - `assets/projects/p1-planta.jpg` (planta A102, 983×689), `p1-materiales.jpg` (581×411).
  - `assets/projects/p1-render-{barra,mesa,banquetas}-hd.jpg` — renders originales (~990 px) escalados a 2800 px con EDSR (no añaden detalle real).
- **Pendiente de la clienta (preguntar de nuevo cuando toque):** nombre real del proyecto 01, email real (ahora placeholder `hola@nombre-apellido.example`), retrato, formación y software, proyectos 02–05, renders originales en alta, más modelos 3D reales (Revit/FBX) para hacer recorridos de proyectos reales.

## 3. Estado actual de la web (publicada)

Live: https://marcrochaacosta.github.io/Porfolio-mi-amor/

### `index.html` + `app.js` + `site.css` (+ `plano.css`) — web principal, estilo NIDO
1. **Portada**: crema `#efe8dc`, "Noa / *Giménez Sevillano*" (Instrument Serif), kicker "Interiorismo · Dirección de obra", botón circular `.orb` con texto girando "Recorrer la casa", barra de carga de fotogramas abajo.
2. **Recorrido pre-renderizado por la Casa Ejemplo** guiado por el scroll:
   - 368 fotogramas JPEG (`assets/recorrido/fNNN.jpg` 1440 px q72; `assets/recorrido/m/fNNN.jpg` 1280 px q64 para móvil), dibujados en `<canvas id="film">` con cover-fit, **lerp del scroll** (`1 - exp(-dt*7.5)`) y **fundido entre fotogramas vecinos**.
   - Mapa scroll→fotograma con **pausas** (HOLD = 0.7 vh) en cada parada: `jardin, entrada, salon, cocina, terraza, casa`. En la pausa aparece la imagen en alta calidad `assets/recorrido/s-<parada>.jpg` (fundido `stillA`), la tarjeta `.stopcard` y los **pins** proyectados desde coordenadas 3D (función `project()` en app.js, frame 16:9).
   - **Ficha en pantalla dividida** (`#sheet`): al pulsar pin o chip, `body.split` → el escenario se recorta/desplaza a la izquierda (clip-path + `--shift`) y entra la ficha a la derecha con primer plano `assets/recorrido/i-<id>.jpg` y especificaciones. En móvil sube desde abajo (66dvh). Flechas para pasar de pieza; Esc cierra.
   - Rail de pasos a la derecha (`#steps`), teclas ↑↓/←→/PageUp/Down saltan entre paradas (`glideTo` con easing).
   - Última parada "La casa entera": botón **Explorar el plano** → abre `plano.js` (explorador de plano de la Casa Ejemplo).
3. **Después del recorrido** (`.after`, cream, sube sobre el escenario): lista **Proyectos** (01 Proyecto de interiorismo → `<dialog id="work">` visor dividido con renders/planta/materiales y enlace a `proyecto-01.html#proyecto-1`; 02 Casa Ejemplo → vuelve al recorrido; 03 Próximamente), **Sobre mí**, **Contacto** (fondo tinta).

### `proyecto-01.html` — web anterior conservada (main.js, world.js, folder.js, ciudad.js…)
- `#proyecto-1`: recorrido 3D en tiempo real del FBX real (world.js, capítulos por scroll 0–6, `window.__world.set(p)`).
- `#trabajos`: "barrio en miniatura" (folder.js + ciudad.js): parcelas, tráfico, peatones, grúa, parque, plaza, día/noche, tilt-shift CSS, la casa con tejado que se levanta. **Sustituido en la web principal por el recorrido**, pero sigue accesible aquí.

### Módulos compartidos
- `recorrido.js` — **fuente de verdad del recorrido**: `KEYS` (puntos clave de cámara en metros: `p`, `t`, `f`, `stop`), `STOPS` (textos), `ITEMS` (piezas pulsables: `at` 3D, `specs`, `cam` del primer plano), `poseAt(u)` (Catmull-Rom con easing), `buildFrames(6,10)` (u de cada fotograma; **si cambias KEYS cambia el número de fotogramas y hay que re-renderizar todo**).
- `casa3d.js` — Casa Ejemplo levantada desde los datos del plano: `buildHouse(HOUSE)` con muros con huecos (sin chaflán para no ver juntas), forjados, escalera, visillos, mobiliario detallado (cantos redondeados `rboxGeo`, sofá modular, camas, mesas con patas, biblioteca abierta con libros, lavabos de cerámica, plantas con hojas, cuadros abstractos, armario con puertas), materiales con texturas de `textures.js`. Exporta `rboxGeo(w,h,d,r,k)`.
- `plano.js` — explorador de plano (planta como navegación, puntos por estancia, render de cada estancia día/noche desde `assets/casa/<id>-{day,night}.jpg?v=2`, cono de cámara, plano que se dibuja, cambio de planta, arrastrar para mirar). Datos `HOUSE` (2 plantas, 14 estancias, 50 px = 1 m) y `PLANO_P1` (planta A102 real con 3 puntos). Exporta `ROOM_CAMS`.
- `textures.js` — texturas procedurales (yeso, parquet, madera, mármol, tejido, alfombra…).

### Sistema de diseño (no cambiar sin motivo)
- Fuentes: **Instrument Serif** (display), **Schibsted Grotesk** (texto), Caveat (manuscrita, poco uso).
- Paleta: crema `#efe8dc`, papel `#f7f2ea`, tinta `#2a2420`, gris cálido `#8b7e70`, **terracota `#b8664a`**, petróleo `#2a7a8f`.
- Easing `cubic-bezier(.2,.7,.2,1)`; vidrio esmerilado (backdrop-filter) en tarjetas y menú; respeta `prefers-reduced-motion`.

## 4. Pipeline de render fotográfico (offline, en el navegador)

No hay GPU: se usa Chrome headless con **SwiftShader** vía Playwright (`/usr/bin/google-chrome --no-sandbox --use-gl=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`). Servidor local: `python3 -m http.server 5301` en la raíz del repo (se cae a menudo: comprobar con `pgrep -f "http.server 5301"`).

- `dev/foto.js` — **render por acumulación**: N muestras promediadas en un RT float; por muestra mueve sol (jitter = sombras suaves), una luz direccional desde una dirección del cielo ponderada por coseno con sombras (luz de cielo que solo entra por las ventanas), una luz puntual de "rebote" aleatoria dentro de la estancia con sombras, y jitter subpíxel (Halton) = antialiasing. Autoexposición por luminancia log-media o `exposure` fija. Tone mapping **AgX**. **Importante:** `renderer.getContext().finish()` + `setTimeout` en cada muestra, si no el proceso GPU se cuelga (contexto perdido / imágenes negras).
- `dev/recorrido.html` — escena del recorrido (casa + jardín con setos podados, caminos de losas, zócalo, alféizares, puerta de roble abierta, aplique, maceteros, árboles, casas vecinas). `window.frame(u, N, {exposure, noimg})`, `window.still(pose, N)`. Param `sm` = tamaño del mapa de sombras del sol (2048 fotogramas, 4096 stills).
- `dev/casa.html` — renders de estancias para el plano: `window.shot(planta, estancia, "day"|"night", N)`.
- `dev/cover.html` — renders del FBX real del proyecto 01 (`?v=a|b|c|d&w=&h=`, `window.go(N)`); vistas a (cocina interior), b (sección noche), d (sección día) = portada antigua `assets/cover/cover-{1,2,3}.jpg`.
- `dev/tools/` (Python, Playwright + OpenCV):
  - `post.py` — revelado: elimina "luciérnagas" (mediana selectiva por componentes pequeños), bloom, viñeta, curva S, grano. `post(src, dst, night, width, quality)`.
  - `frames.py exp` (pasada rápida de exposición → `/tmp/frames/exp.json`, suavizada para que no parpadee) y `frames.py run` (fotogramas definitivos N=8, 1600×900, recarga la página cada 25). ~6 s/fotograma → ~40 min.
  - `stills.py [nombres]` — paradas HQ (`s-*`, N=40, 1920×1080, misma exposición que su fotograma) y primeros planos (`i-*`, 1400×1050).
  - `encode.py` — recomprime `/tmp/frames/r*.jpg` a los dos juegos web.
  - `casa.py [estancias]` — renders del plano (N=48; `N`/`T` por entorno). Una página nueva por imagen.
  - `cov3.py a:64 d:64 b:64` — portada del FBX.
  - `rec_prev.py u1,u2,... W H N prefijo` — previsualización rápida del camino (úsala siempre antes de un render largo).
  - `site2.py` — prueba de la web (paradas, plano, fps) en escritorio y móvil.
  - Las rutas temporales son `/tmp/frames` y `/tmp/rnd` (crear con `mkdir -p`).
- Comprobar sintaxis de los JS con `node --check archivo.js` antes de publicar (un error deja la página en blanco).
- Caché: los imports llevan `?v=N` (app.js importa `recorrido.js?v=1`, `plano.js?v=4`; index carga `site.css?v=1`, `app.js?v=1`). **Sube la versión al cambiar un módulo** o el navegador servirá el antiguo.
- **GitHub Pages**: `.github/workflows/pages.yml` copia una **lista fija de archivos** (index.html, proyecto-01.html, site.css, app.js, plano.css, recorrido.js, styles.css, main.js, world.js, textures.js, plans.js, folder.js, plano.js, ciudad.js, casa3d.js, scroll-conductor.js, favicon.svg, .nojekyll) + `assets/`. **Si creas un JS/CSS nuevo, añádelo ahí** o no se publicará. `dev/` no se publica.

## 5. Historial de decisiones (lo que se probó y se descartó)

- Libro/cuaderno 3D para "Trabajos": rechazado dos veces.
- Mesa de maquetas con el FBX en miniatura → luego barrio en miniatura con vida (ciudad.js) → **sustituido por el recorrido estilo NIDO** (el usuario eligió "toda la web" y "máximo realismo: recorrido pre-renderizado").
- Portada antigua con 3 renders a pantalla completa → sustituida por la portada crema estilo NIDO.
- Fondo gris en planos: no le gustó. Texto "restauración": no es un restaurante, eliminado.
- Tirones en animaciones: se quitaron cambios de resolución adaptativa y se precompilan shaders (`warm()` en world.js).

## 6. Problemas conocidos / siguientes mejoras

- Al ir del salón a la terraza (fotogramas ~200–235) las lámparas colgantes del comedor pasan muy cerca de la cámara: ajustar `KEYS[8]`/`KEYS[9]` en recorrido.js (o subir lámparas) y re-renderizar.
- Árboles y exterior aún se ven "3D" (blobs). Mejorar: copas con hojas instanciadas, cielo con nubes, césped con hierba, profundidad de campo.
- Peso: ~32 MB escritorio / ~21 MB móvil. Opción: WebP/AVIF, o vídeo all-keyframe para escritorio.
- Renders de estancias del plano: aseo, escalera y vestidor tienen encuadre flojo; terraza/balcón de noche parecen hora azul.
- Siguiente gran paso: hacer el mismo recorrido NIDO para el **proyecto 01 real** a partir de `restaurante.fbx` (o de los modelos reales que mande Noa), y sustituir la Casa Ejemplo por obra real en cuanto haya material.
- El barrio (`proyecto-01.html#trabajos`) y `world.js` usan tone mapping AgX con exposición 1.5/1.55.

## 7. Archivos de documentación anteriores

`PRODUCT.md`, `DESIGN.md`, `README.md` tienen notas de versiones previas (v3 scroll world, v5 solo material real). Este CLAUDE.md es la referencia vigente.
