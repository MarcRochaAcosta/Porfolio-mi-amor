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
  - `assets/projects/p1-planta.jpg` (planta A102, 983×689), `p1-materiales.jpg` (581×411).
  - `assets/projects/p1-render-{barra,mesa,banquetas}-hd.jpg` — renders originales (~990 px) escalados a 2800 px con EDSR (no añaden detalle real).
- **Cocina con isla** (original de Noa, confirmado por Marc el 20 de diciembre de 2026; nombre real pendiente):
  - `assets/models/restaurante.fbx` — modelo exportado de Revit (cocina con isla, campana, fregadero, mesa, sillas turquesa, lámparas colgantes, puerta, ventana).
- **Pendiente de la clienta (preguntar de nuevo cuando toque):** nombre real del proyecto 01, email real (ahora placeholder `hola@nombre-apellido.example`), retrato, formación y software, proyectos 02–05, renders originales en alta, más modelos 3D reales (Revit/FBX) para hacer recorridos de proyectos reales.

## 3. Estado actual de la web

Live: https://marcrochaacosta.github.io/Porfolio-mi-amor/
Revisión con las mejoras hechas y pendientes: `docs/mejoras.md`. Estudio de las webs guardadas en Instagram, con lo que se tomó de cada una: `docs/referencias-instagram.md`. Skill del proyecto: `.claude/skills/recorrido-interiorismo`.

### `index.html` + `app.js` + `secciones.js` + `site.css` — web principal
**Es un portfolio: antes de ver nada se elige proyecto** (petición de Marc). Hay cuatro vistas y en la página solo existe lo de la activa (`data-v` en cada sección, `show()` en `app.js`): `inicio` (portada, elegir proyecto, sobre mí), `p1` (`#proyecto-1`), `cocina` (`#cocina`) y `casa` (`#casa-ejemplo`). Contacto está en todas. Cada proyecto acaba en `.sig`, la puerta al siguiente.
- `.elige`: paneles a pantalla completa. Al pulsar, el panel crece hasta ser el primer plano exacto del proyecto (sin corte); al volver, se recoge. La primera imagen de `PROY[k].imgs()` debe coincidir con ese primer plano.
- **Todos los proyectos siguen la misma plantilla** (petición de Marc, 20 de diciembre): portada `.ph` (la primera imagen de `PROY[k].imgs()`, kicker "0N / 03 · etiqueta", título, entradilla y ficha `dl` solo con datos verdaderos), recorrido (texto abajo a la izquierda con contador `.cine__n`, `h3` y frase; la misma barra `.cine__pasos`; etiqueta arriba a la derecha), detalles `.det` (tarjetas que abren la ficha lateral; datos en `FICHAS` de `app.js`) y siguiente `.sig`. Arriba, la miga `.top__miga` "Proyectos / nombre".
- **Botón «Siguiente»** (`#sigue`, petición de Marc, 21 de diciembre): fijo abajo a la derecha, al final de la barra de pasos (que le deja sitio). Lleva a la parte siguiente de la vista: en cada proyecto, cada paso del recorrido → Detalles → Siguiente proyecto; en el inicio, Sobre mí → Contacto. Las paradas salen de `paradasVista()` en `app.js` (`c.paradas`/`c.nombres` de cada obra y `secc.p1` de `secciones.js`). Se oculta en la portada, en la portada de cada proyecto (ahí manda `.ph__baja`), con la ficha abierta y en la última parada. Dentro de un recorrido desliza más despacio para que se vea la transición; varias pulsaciones se encadenan; la rueda o el dedo lo paran. El aro marca cuánto se ha visto y, tras 4 s quieto, la flecha invita a seguir. Las tarjetas de Detalles entran una tras otra al llegar.
- Para añadir un proyecto: entrada en `PROY` y en `FICHAS`, un `<a class="pj" data-ir="…">` en `.elige` y sus secciones con `data-v`, copiando la plantilla.

1. **Portada** (no tocar, petición expresa): crema, nombre en Instrument Serif, botón circular `.orb` "Ver los proyectos".
2. **Proyecto 01** (`.p1`, material real): mesa con planta, lámina y render; al bajar, el render se abre a **990 px como máximo (su tamaño real: no estirarlo)** y la planta queda al lado como mapa, con el punto de vista de cada render (posición aproximada). Después, materiales (`.mats`). Botón: visor `<dialog id="work">`.
3. **Cocina con isla** (`.cine--cocina`, **modelo original de Noa**, `restaurante.fbx`): obra con la **cámara quieta**, en ocho fases: dibujo (se traza solo), obra (ladrillo a ladrillo), paredes (a rodillo), suelo (lama a lama), muebles, piezas, tarde y noche. **Cada mueble y cada pieza llega de verdad**: hay una foto por llegada (16 llegadas entre muebles y piezas), la pieza baja o entra a su sitio con desenfoque y su sombra aparece al posarse. Al mover el ratón la imagen tiene profundidad. Al final, 6 piezas pulsables con ficha (`PIEZAS` en `obras.js`; marcas y medidas salen del modelo). Materiales y luz son **propuesta** nuestra: el FBX no los trae.
4. **Casa Ejemplo** (`.cine--casa`): primero **se construye igual que la cocina** (petición de Marc, 21 de diciembre), en ocho fases vistas desde el camino: dibujo, solar (replanteo con líneas de luz), cimientos, estructura, muros, tejado, fachada y jardín (`assets/levanta`). El último estado es el fotograma 0 de la película, así que sin corte la cámara sube, se va el tejado (planta alta) y se aparta la planta alta (planta baja), 97 fotogramas. En cada planta: un punto por estancia, regulador de luz y ventana de 360° (`casa360.js`). Son dos motores y dos lienzos en la misma sección (`obra` y `cine` en `obras.js`; `turno()` decide quién pinta).
   **Los dos modelos se recorren en 3D como un videojuego** (petición de Marc, 22 de diciembre): botones `[data-mundo]` en la portada de cada proyecto y «Entrar aquí en 3D» en el recorrido, que entra en la misma fase que se está viendo. Ver `mundo.js`.
5. **Sobre mí** y **Contacto** (`.enc`): preguntas de una en una que abren un correo ya escrito (mailto; la web no envía ni guarda nada).

Las imágenes tienen versión vertical en `v/`. Caché: constante `V` de `app.js`. Todo lo de la Casa Ejemplo lleva la etiqueta "obra de ejemplo". `assets/recorrido/f*`, `assets/obra/o1…o6` y `assets/cocina` ya no se usan ni se publican.

### `proyecto-01.html` — web anterior conservada (main.js, world.js, folder.js, ciudad.js…)
- `#proyecto-1`: recorrido 3D en tiempo real del FBX real (world.js, capítulos por scroll 0–6, `window.__world.set(p)`).
- `#trabajos`: "barrio en miniatura" (folder.js + ciudad.js): parcelas, tráfico, peatones, grúa, parque, plaza, día/noche, tilt-shift CSS, la casa con tejado que se levanta. **Sustituido en la web principal por el recorrido**, pero sigue accesible aquí.

### Módulos compartidos
- `recorrido.js` — datos de la Casa Ejemplo: `ITEMS` (piezas), `PANOS` y `PASOS` (360° y puertas), `maquetaPose` (cámaras en planta), `KEYS`/`poseAt` (cámaras de las panorámicas) y lo que usa `dev/` para renderizar.
- `cine.js` — `Cine`: película que avanza con el scroll (pausas en `mapa`, muelle, descarga por pasadas, `desmonta()`), y `proyecta()`.
- `obras.js` — la cocina (sobre `Fases`) y la casa (sobre `Cine`), con sus textos y la barra de pasos.
- `fases.js` — `Fases`: obra con la cámara quieta. Una foto por **estado** y tres maneras de pasar al siguiente (`t` en `estados.js`): `mapa` (cada píxel en su momento; **rojo = cuándo**, **verde = cuánto manda**), `cae` (la pieza llega: `d` = desde dónde, `k` escala, `g` giro, `c` centro, `z` cercanía; `m*` es su silueta y `p*`, si hace falta, la pieza sin nada delante) y `funde` (solo luz). `z*` es el relieve: con el ratón, lo cercano se mueve más. `trazo` ordena cómo se dibuja la línea. Los datos los escribe `monta()` de `dev/tools/obra.py` en `assets/{fases,levanta}/estados.js`: **no tocar a mano**; si cambian, subir `?v=` en `obras.js`.
- `mundo.js` (+ `mundo-guia.js` ir a sitios y paseo, `mundo-nitidez.js` imagen, `mundo-fuera.js` exterior, `mundo-son.js` sonido, `mundo.css`) — los modelos en primera persona, en tiempo real, con three.js r182; se descargan solo al entrar (cocina ~6 MB, casa ~11 MB). `abreMundo("cocina"|"casa", { fase, hora })`.
  - **Una variable, `obra`** (0 = dibujo … n = acabada), mueve todo: cada pieza sabe cuándo llega y desde dónde (tabla `piezas` del `.json`, leída por el shader). Tipos: 0 está, 1 llega volando, 2 ladrillo a ladrillo, 3 sube, 4 lama a lama, 5 puerta. Rueda del ratón o barra = construir; en 0 el mundo es un dibujo a tinta.
  - **Luz:** cielo, rebote del sol y lámparas calculados con Cycles en un mapa de luz (`assets/mundo/<cuál>_l_{dia,noche,vacio}.webp`; día en raíz cuadrada, noche en raíz cúbica); el sol y sus sombras, en vivo según la hora; reflejos por sondas (una por planta).
  - **Choques:** rejilla de 8 cm hecha con la propia geometría; cada casilla sabe desde cuándo y hasta cuándo es sólida. También dibuja el planito.
  - **Moverse sin ser jugador** (`mundo-guia.js`, 22 de diciembre): se pulsa el suelo o una pieza y se va andando (A* sobre la rejilla: rodea muebles, abre la puerta, sube la escalera; si a pie no se puede, vuela); mapa grande (`M`) hecho con lo construido, con estancias y piezas; paseo guiado (`T`, paradas en `PASEOS`); dónde se aparece en cada sitio, en `SITIOS`. Escape va de menos a más: suelta el ratón, cierra ficha o mapa, deja el paseo, abre ajustes y sale. También mando de consola.
  - `retoques` (en `MUNDOS`): cambios sobre el modelo ya exportado para que se pase por todas las puertas de la casa (la cómoda del distribuidor y la puerta del aseo). Si algún día se corrige en `casa3d.js`, quitarlos.
  - **Nitidez** (`mundo-nitidez.js`, 22 de diciembre): la pantalla de Marc es de 2560×1440 y el mundo se veía estirado. Ahora se pinta a la mitad y se acumula a la resolución de la pantalla (cada fotograma mira medio píxel más allá; lo acumulado se recoloca con la distancia). La vegetación escribe alfa 0 para que se descuente su vaivén: si se cambia el viento en `mundo-fuera.js`, cambiar igual `brisa`. Hay dos juegos de lienzos (`jgs`): pantalla entera al estar quieto y otro menor al moverse. Ojo con los nombres en `Mundo`: `hm` es la hora a la que se va y `J` los datos del modelo.
  - Los materiales comparten programa (`customProgramCacheKey`): lo que cambie de uno a otro va en `defines` o en un uniform propio (`uGr`), nunca escrito dentro del shader. Todas las capturas de reflejos, del mismo tamaño (`tamRef`), y se compila con el destino `rt` puesto; si no, se compila todo dos veces y la carga se dispara.
  - Medir siempre con ventana 2048×1080 y `device_scale_factor=1.25`: a 1280×800 todo parece ir bien.
  - Calidad: `nivel` 0 táctil, 1 normal, 2 gráfica potente (`?nivel=` para probar); mide un fotograma al cargar y ajusta la resolución una vez.
  - En la cocina, lo de Noa son los dos muros, el suelo y la cocina; vidrio, cubierta, tarima y jardín son nuestros y se dice al entrar.
- **Navegación de la página** (`app.js`): «Atrás» cierra primero lo que haya encima (`abreCapa`/`finCapa`: ficha, láminas, 360°, 3D) y después cambia de vista, a la misma altura; al recargar se vuelve al mismo sitio. Para cambiar la dirección se usa `empuja()`, no `pushState` directo. Enlaces directos al 3D: `#cocina-3d` y `#casa-ejemplo-3d`. La barra de pasos se arrastra como un vídeo; flechas y espacio van de parada en parada en los tres proyectos. De la ficha de una pieza y de la vista de 360° se pasa a ese mismo sitio en 3D (`data-pieza`, `data-sala`).
- `secciones.js` — proyecto 01 y contacto.
- **Imágenes de la web en pantallas grandes**: `NITIDA` en `visor.js` las amplía con lectura cúbica y enfoque, solo al parar (`fino`), para no perder fluidez; la usan `fases.js`, `cine.js` y la vista de 360°.
- `visor.js` — `Visor` (película con movimiento y panorámica, en WebGL), `Mirada` (arrastrar para mirar) y `mapaBits`.
- `casa360.js` — "Recorrer por libre": `abreCasa(id, V, deNoche)`, con puertas, plano y día/noche. Las posiciones de cámara (`PANOS`) y las puertas (`PASOS`) están en `recorrido.js`.
- `casa3d.js` — Casa Ejemplo levantada desde los datos del plano: `buildHouse(HOUSE)` con muros con huecos (sin chaflán para no ver juntas), forjados, escalera, visillos, mobiliario detallado (cantos redondeados `rboxGeo`, sofá modular, camas, mesas con patas, biblioteca abierta con libros, lavabos de cerámica, plantas con hojas, cuadros abstractos, armario con puertas), materiales con texturas de `textures.js`. Exporta `rboxGeo(w,h,d,r,k)`.
- `plano.js` — explorador de plano (planta como navegación, puntos por estancia, render de cada estancia día/noche desde `assets/casa/<id>-{day,night}.jpg?v=2`, cono de cámara, plano que se dibuja, cambio de planta, arrastrar para mirar). Datos `HOUSE` (2 plantas, 14 estancias, 50 px = 1 m) y `PLANO_P1` (planta A102 real con 3 puntos). Exporta `ROOM_CAMS`. Ya solo se abre desde `proyecto-01.html`; la principal usa sus datos.
- `textures.js` — texturas procedurales (yeso, parquet, madera, mármol, tejido, alfombra…).

### Sistema de diseño (no cambiar sin motivo)
- Fuentes: **Instrument Serif** (display), **Schibsted Grotesk** (texto), Caveat (manuscrita, poco uso).
- Paleta: crema `#efe8dc`, papel `#f7f2ea`, tinta `#2a2420`, gris cálido `#8b7e70`, **terracota `#b8664a`**, petróleo `#2a7a8f`.
- Easing `cubic-bezier(.2,.7,.2,1)`; vidrio esmerilado (backdrop-filter) en tarjetas y menú; respeta `prefers-reduced-motion`.

## 4. Renders con Blender

Blender 4.5 LTS portátil en `%LOCALAPPDATA%/Programs/noa-blender` (u otra ruta en `NOA_BLENDER`), Cycles con la NVIDIA MX130 y reducción de ruido. La casa se sigue modelando en `casa3d.js` / `dev/escena.js` (three.js) y se exporta. Con `python -m http.server 5301` en la raíz (hace falta `pip install playwright opencv-python`):

```
python dev/tools/volcado.py         # exporta mallas, texturas, luces y cámaras a TMP/blender
python dev/tools/linea.py           # fase 0 de la obra: dibujo a línea (three.js)
python dev/tools/blender.py ev      # fotómetro: exposición suavizada del recorrido
python dev/tools/blender.py fijas   # fijas; admite filtros: obra/ maqueta/ cocina/ casa/ h/s- h/i-
python dev/tools/blender.py film h  # fotogramas (y luego v): 1 de cada 2, el intermedio por flujo óptico
python dev/tools/blender.py panos   # vistas de 360° (6144×3072 y v/ 4096×2048), unos 9 min cada una
python dev/tools/blender.py prof    # distancia de cada punto en cada fotograma, para el mapa de movimiento
python dev/tools/flujo.py           # mapa de movimiento: repetir SIEMPRE que cambien los fotogramas
python dev/tools/volcado.py cocina                    # exporta la cocina original por piezas
python dev/tools/obra.py prueba d v                   # cocina con la cámara quieta: pruebas a poca resolución (FASES=1,5,6,7, EVP, N)
python dev/tools/obra.py datos h|v                    # posición, normal y pieza (EXR; hace falta python -m pip install OpenEXR)
python dev/tools/obra.py fotos h|v                    # 21 fotos, una por llegada, unos 4–5 min cada una; REVERSO=1 DEV=CPU: un segundo Blender empieza por el final
python dev/tools/obra.py mapas h|v                    # dibujo, fotos, mapas, siluetas y relieve → assets/fases (hoja en TMP/prueba)
python dev/tools/obra.py planos                       # primeros planos de las 6 piezas → assets/fases/i-*.webp
python dev/tools/texturas.py [nombres]                # texturas propias, repetibles, con relieve y rugosidad → assets/mundo/tex
python dev/tools/mundo.py geo cocina|casa             # geometría y tiempos de los modelos en 3D (segundos) → assets/mundo
python dev/tools/mundo.py luz cocina|casa             # además calcula la luz (cocina 7 min, casa 25); borra TMP/mundo/<cuál>/luz_* para repetirla
python dev/tools/juego.py [d m g w]                   # prueba del juego (d escritorio, m móvil), de ir a sitios, mapa y paseo (g) y de atrás, recargar, teclas y enlaces (w). dev/mundo.html?q=casa para abrirlo suelto
python dev/tools/levanta.py prueba h|v [estados]      # la casa en obra a poca resolución (TMP/prueba/lv_h.jpg)
python dev/tools/levanta.py fotos|datos|mapas h|v     # sus fotos (2 min cada una con DEV=CPU), datos y mapas → assets/levanta
python dev/tools/peliculas.py prueba casa             # Casa Ejemplo: hojas de prueba en TMP/prueba: mirarlas antes de la tanda larga
python dev/tools/peliculas.py film casa h|v           # su película → assets/cine/casa
python dev/tools/peliculas.py flujo casa              # su mapa de movimiento: repetir SIEMPRE que cambien los fotogramas
python dev/tools/instalar.py        # copia a assets/ solo si está todo
python dev/tools/site2.py [sinfps] [d|m]   # prueba en escritorio y móvil (sinfps mientras Blender usa la gráfica; d o m, solo uno); capturas en TMP/web
```

- Intermedios en `%TEMP%/noa` (`dev/tools/comun.py`). Cada paso continúa donde se cortó; para repetir una imagen, bórrala de `TMP/raw` y `TMP/out`.
- `dev/blender/noa.py` es el script que corre dentro de Blender: materiales, sol, cielo, refuerzo de luz en ventanas, exposición y modos (recorrido, maqueta, obra, cocina, estancia).
- `dev/blender/obra.py` es el de la cocina en obra: materiales procedurales (parquet, yeso, ladrillo, hormigón, laca, cuarcita, roble), cerramientos que solo dan luz, pasillo tras la puerta, luz de día/tarde/noche y pases de datos.
- `dev/blender/levanta.py` lo ejecuta `noa.py` con `LEVANTA=1`: separa el jardín por piezas y añade tierra, replanteo, losa, pilares, forjados, puntales y acopios. Si cambia el fotograma 0 de la película hay que repetir `mapas`.
- `PRUEBA=1 python dev/tools/blender.py fijas <filtro>` saca las imágenes a un tercio en `TMP/prueba`: **mirarlas siempre antes de una tanda larga**.
- Si la gráfica se corta, `blender.py` reinicia Blender y sigue. El recorrido entero son unas 4 h por formato en la MX130.
- Los fotogramas intermedios que salen deformados por el flujo óptico (puertas, giros) se renderizan de verdad (umbral en `film`).
- Si se mueve un mueble, `VISTO="x,z,radio,alto"` al lanzar `noa.py` dice qué imágenes lo ven, para repetir solo esas.
- Dos caras en el mismo plano salen **negras** en Cycles.
- Si cambias `casa3d.js`, `escena.js` o `recorrido.js`: repetir todo y subir `V` en `app.js`. Si cambias `KEYS` cambian los fotogramas.
- Para las pruebas, el servidor `python -m http.server` se queda corto (solo 5 conexiones en cola y la web pide muchas imágenes a la vez: salen `ERR_CONNECTION_REFUSED` sueltos). Mejor un `ThreadingHTTPServer` con `request_queue_size = 128`.
- `python dev/tools/demo.py` sirve en el puerto 5302 la web con lo que ya esté renderizado.
- `PROVISIONAL=carpeta python dev/tools/site2.py` prueba la web con imágenes de relleno si aún faltan renders.
- `dev/cover.html`, `cov3.py`, `foto.js`, `post.py` y `rec_prev.py` son del motor anterior (three.js): portada del FBX y previsualización rápida del camino.
- `node --check` en cada JS antes de publicar. Los imports llevan `?v=N`: **súbelo al cambiar un módulo**.
- **GitHub Pages**: `.github/workflows/pages.yml` copia una lista fija de archivos + `assets/`. **Un JS/CSS nuevo hay que añadirlo ahí.** `dev/` y `docs/` no se publican.

## 5. Historial de decisiones (lo que se probó y se descartó)

- Libro/cuaderno 3D para "Trabajos": rechazado dos veces.
- Mesa de maquetas con el FBX en miniatura → luego barrio en miniatura con vida (ciudad.js) → **sustituido por el recorrido estilo NIDO** (el usuario eligió "toda la web" y "máximo realismo: recorrido pre-renderizado").
- Portada antigua con 3 renders a pantalla completa → sustituida por la portada crema estilo NIDO.
- Fondo gris en planos: no le gustó. Texto "restauración": no es un restaurante, eliminado.
- Tirones en animaciones: se quitaron cambios de resolución adaptativa y se precompilan shaders (`warm()` en world.js).
- Diciembre 2026: rediseño completo salvo la portada tras estudiar sus guardados. El explorador de plano sale de la principal (lo sustituye la casa sin techo) y el render pasa de three.js a Blender.

- 20 de diciembre de 2026: se deja de fundir fotogramas (doble imagen), la casa se recorre en 360° y los renders reales se enseñan a su tamaño. `restaurante.fbx` no es el espacio del proyecto 01, pero **sí es obra original de Noa**: va como proyecto propio.
- 20 de diciembre de 2026 (tarde): Marc echó de menos la construcción por partes de la cocina (quitarla fue un error) y no le gustó la Casa Ejemplo como recorrido largo más cuatro secciones. Se sustituye por la casa que se abre por plantas y las estancias en ventana.
- 20 de diciembre de 2026 (noche): la cocina por partes con la cámara girando "se ve muy mal, nada parecido a lo que tenía pensado" (fondo gris, todo de la misma madera, piezas flotando). Se rehace con la **cámara quieta** y obra real por fases, y los tres proyectos pasan a la misma plantilla. La película antigua (`assets/cine/cocina`) ya no se publica.

- 21 de diciembre de 2026: a Marc le gusta la construcción de la cocina y la quiere más dinámica, y la casa construida igual. Las piezas pasan de aparecer con un barrido a llegar volando (reel *Dormitorio*), la luz de día se rehace (salía oscura y marrón) y la Casa Ejemplo se levanta desde el solar (reel *Del plano a la piscina*).
- 22 de diciembre de 2026: Marc pide moverse libremente por los modelos en 3D como en un videojuego, también durante la obra. Se hace con `mundo.js`. Al calcular la luz no pueden estar a la vez la malla original y la del mapa (se tapan y sale negro), y los metales se calculan como mates.
- 22 de diciembre de 2026 (noche): **sin correr ni saltar ni marcadores de juego** ("que no sea tan videojuego"). Se anda a paso tranquilo; encender y usar cosas, el mapa, el paseo y volar se quedan.

## 6. Problemas conocidos / siguientes mejoras

- Siguiente gran paso: el mismo recorrido para el **proyecto 01 real** cuando Noa mande su modelo (o una recreación en Blender, etiquetada y con su visto bueno), y sustituir la Casa Ejemplo por obra real.
- Falta el **nombre real del proyecto 01**: se ve en grande al elegir proyecto.
- El correo de contacto sigue siendo provisional: cambiarlo en `index.html` y en `MAIL` de `secciones.js`.
- El barrio (`proyecto-01.html#trabajos`) y `world.js` siguen con el 3D en tiempo real anterior.

## 7. Archivos de documentación anteriores

`PRODUCT.md`, `DESIGN.md`, `README.md` tienen notas de versiones previas (v3 scroll world, v5 solo material real). Este CLAUDE.md es la referencia vigente.
