# CLAUDE.md · Portfolio de Noa Giménez Sevillano

Contexto completo del proyecto para seguir trabajando en Claude Code sin perder nada.
Migrado desde una sesión de Claude (claude.ai) en diciembre de 2026. Léelo entero antes de tocar nada.

---

## 1. Quién, qué y cómo trabajamos

- **Clienta:** Noa Giménez Sevillano, diseñadora de interiores y directora de proyectos de obra de interiorismo. Es estudiante: **nunca inventar clientes, cifras, obras ni datos biográficos**. Nada recreado, y lo procesado con IA se dice a la vista.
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
  1. Reel de **omnyalab** "Floor plans are dead": villa en Dubái; la planta 2D es el mapa con puntos por estancia, se entra a cada sala, día/noche, cambio de planta, vista exterior. → hoy, el plano que se levanta y se queda de mapa.
  2. Reel de **samanastudios** "3D Websites in 2027" (web de muebles "NIDO"): portada crema minimalista con logo y botón circular; recorrido 3D muy suave por una galería cálida (arena, terracota, arcos, alfombras); al pulsar un objeto la pantalla se divide: escena a la izquierda y ficha del producto (foto, nombre, características) a la derecha. → **es el estilo actual de la web.** Lo quiere "con ese lujo de detalle y esa navegación tan smooth".

## 2. Datos reales disponibles (lo único verdadero)

- Nombre: Noa Giménez Sevillano. **Estudia** el Ciclo Superior de Proyectos y Dirección de Obras de Decoración (en los cajetines, «1r PIDOD A · EASDP Deià»; el nombre completo lo confirma el portfolio de una compañera de clase que mandó ella el 25 de diciembre).
- **Material original** (24 de diciembre de 2026): carpeta `Portfolio-20261224T091503Z-1-001/` (2 GB, en `.gitignore`: **no subirla**; lleva nombres de compañeras). Contenido:
  - **ABP3 Cuina** (feb. 2026, 1.º): solo Revit 2025 (aquí no hay Revit). `ULTIMO CUINA INDV.rvt` es individual y es la misma cocina que `dev/models/restaurante.fbx`. El piso es en equipo (tres personas; los nombres, en los cajetines). **No hay ningún render suyo de esta cocina**: ni en la copia, ni en su Drive (la carpeta «Renders» del ABP3 está vacía), ni guardado dentro de los .rvt (mirado el 24 de diciembre). Los «RENDER Cuina» son de la vivienda flexible. Su .rvt individual tiene montada una lámina con las plantas y los alzados: falta que la exporte a PDF.
  - **ABP4 Cafeteria** (abr. 2026, 1.º, individual): 5 renders, detalle y secciones de la barra, Revit. Es el antiguo «proyecto 01». No escribir «restaurante» ni «restauración».
  - **ABP5 Elements de jardí** (mayo 2026, 1.º, en equipo de tres): 7 renders, planta y secciones.
  - **ABP2 Habitatge Flexible** (dic. 2026): 4 renders; replanteo, derribo e iluminación en equipo de tres; las secciones del baño son solo de Noa.
- **La copia que mandó Marc era solo la primera parte de la descarga del Drive** (carpeta «Portfolio», compartida con Marc; se ve con el conector de Google Drive). Lo que faltaba se bajó el 24 de diciembre, con su permiso, a `Portfolio-20261224-drive/` (también en `.gitignore`): 7 renders, 14 PDF y el panel A1 del patio. `busca()` en `planos.py` mira en las dos carpetas. Quedan sin bajar solo copias de lo mismo («Detall barra_recover…») y .rvt antiguos. La carpeta «ABP1 Espai comercial (2n)» se ve vacía.
- **Los 16 renders de vivienda y cafetería llevan dentro la marca de OpenAI** (C2PA, `trainedAlgorithmicMedia`): en la web se dice «Imagen procesada con IA». Las dos vistas de la cocina de la vivienda no coinciden entre sí en campana y armarios. Los del patio no la llevan.
- Las compañeras no salen con nombre hasta que den permiso: la web dice «proyecto en equipo» y las láminas van sin cajetín.
- **Pendiente de Noa:** correo (sin él, Contacto no se enseña), foto, permiso de las compañeras, renders antes de la IA, planos y vistas de la cocina en PDF, dos frases suyas por proyecto y el material de la encimera de la cafetería (el código M05 está en la lámina A104, pero su descripción no aparece en el modelo).
- **Datos leídos de sus modelos de Revit** (aquí no hay Revit: se descomprimen los flujos del .rvt y se buscan los textos): cada material lleva su descripción seguida de su código (`M01`…). M09 cambió de «fragmentos de mármol» a «Dekton de 2 cm» en la versión más nueva (23 de abril): vale la nueva. Los equipos de la cocina son las familias colocadas en el FBX, con su referencia.
- **Más diferencias entre sus láminas** (24 de diciembre): la barra acota 3,53 m de largo y 1,12 de alto en la sección 4 y 3,59 y 1,15 en la 2; el mueble del baño, 1,57 m en la planta y 1,61 en la sección 2; la hoja «planols seccions 2» pone 1:30 y está a 1:20; la tercera vista de la antropometría dice «despatx» y es el baño (no se ha puesto). El espejo del baño mide 1,20 × 0,70 m: la web decía 0,95, que es la altura de su borde sobre la encimera.
- **Erratas de sus láminas, ya avisadas a Marc:** en la A109 la L1 pone 2 W y son 12 W según el catálogo de Kreon (la web pone 12 W y lo dice); las láminas «Detall barra» (1) y (2) dicen 1:20 pero están ploteadas a 1:30 (la web no les pone escala); la repisa de la barra acota 1,19 m en la sección 1 y 1,15 m en la 2 (se usa 1,15).

## 3. Estado actual de la web

Live: https://marcrochaacosta.github.io/Porfolio-mi-amor/
Estudio de las webs guardadas en Instagram: `docs/referencias-instagram.md`. Skill: `.claude/skills/recorrido-interiorismo`.

**Desde el 24 de diciembre de 2026 solo hay obra real** (petición de Marc: «quita todo lo que no sea real… que sea una presentación sobre todo de lo que es… movimiento en 3D y en scroll, sin sobredimensionar»). Se retiraron la Casa Ejemplo, los paseos en 3D, las vistas de 360° y `proyecto-01.html`; están en el historial de git (hasta el commit 7007abb).

### Vistas y plantilla
`inicio` (portada, elegir, sobre mí), `cafe` (`#cafeteria`), `viv` (`#vivienda`), `patio` (`#patio`), `cocina` (`#cocina`). En la página solo existe lo de la vista activa (`data-v`, `show()` en `app.js`).
- **Portada:** nombre y botón circular, sin tocar, más dos líneas que dicen quién es, qué estudia y que son los proyectos del ciclo (`.intro__quien`; petición de Noa, 25 de diciembre).
- `.elige`: cuatro paneles. Al pulsar, la imagen **vuela** del panel al marco de la portada del proyecto (`vuela()`), y al volver se recoge.
- **Portada de la cocina**: como no hay renders, son vistas de su modelo en papel sobre terracota (`cocina-v-*.webp`). Cuando lleguen los suyos, se cambian en `PROY` (`app.js`).
- Todos los proyectos: portada `.ph` (texto sobre crema e imagen enmarcada), recorrido, detalles `.det`, **planos y dibujos `.lam`** (seis elegidos en grande, `sel`; las imágenes extra, `ver: 1`; y el resto tras «Ver los N planos»; visor con rueda, pellizco y arrastre) y siguiente `.sig`.
- **Las imágenes no se estiran**: los renders miden unos 1.500 px y Marc tiene 2560; van enmarcados a su tamaño real como mucho (`medida()` en `escena.js`). A pantalla completa solo va lo vectorial.
- Botón «Siguiente», barra de pasos arrastrable, flechas y espacio, «Atrás» que cierra primero lo de encima y recarga que vuelve al mismo sitio.

### Tono: que se vea el proyecto, sin tanta explicación (Noa, 25 de diciembre)
Lo que pidió Noa, que es quien manda en su portfolio:
- Al entrar, que se explique quién es y **que se entienda que estudia** y que son proyectos de clase. Cada portada lo dice («Trabajo de clase, individual / en equipo»).
- **Sin ficha técnica**: «si hay una planta donde se vea la luminaria, perfecto, pero no hace falta una ficha donde se explique qué luminaria es». Tampoco códigos, referencias de catálogo ni potencias en los textos.
- «Es más que nada que se vea el proyecto y se entienda, pero no hace falta tanta explicación»: una frase corta por paso, sin pasos de cotas.
- Sigue en pie: **nada inventado**, lo procesado con IA se dice y lo hecho en equipo también. Las fichas técnicas con todos sus datos y fuentes, y los pasos «Replanteo», «Medidas» y «Sección», están en el historial de git (commit 9f24caa).
- **Dibujos de elaboración** (petición de Marc, 24 de diciembre): 59 vistas en `assets/dibujos`, sacadas de los PDF de Noa por capas y en SVG (`dev/tools/dibujos.py`): estado previo, derribo, obra nueva, replanteo, distribución, superficies, iluminación, ampliaciones, alzados y secciones. Las de la vivienda comparten marco: en el visor, al pasarlas, encajan una sobre otra. Solo se cambia color y grosor de línea. La distribución de la vivienda sale de la A105, casada por sus muros con la A103. La planta de la cafetería está redibujada sobre su lámina A102 y las vistas de la cocina salen de su modelo, y la web lo dice en cada una.
- Los alzados del patio y de la cocina se ven sin cotas; las cotas siguen en las maquetas (grupos 8 a 11) y en los dibujos.

### Módulos
- `proyectos.js` — **datos y textos** de cafetería, vivienda y patio: pasos (cámara, qué se levanta, color, noche, render y desde dónde está hecho), etiquetas, fichas y láminas con su número, escala y fecha. Cada paso hereda del anterior lo que no dice.
- `axo.js` — `Axo`: dibuja en WebGL, sin librerías, las maquetas de papel: volúmenes que se levantan por grupos, trazos que se dibujan solos, puertas que corren, luz de noche el cono del punto de vista y los números de las cotas (en un lienzo aparte, solo con la vista plana y sin que se pisen). Grupos 0–7 para la maqueta; 8 a 11, para cotas y secciones. Siempre axonométrica: desde arriba es el plano.
- `escena.js` — `Escena`: scroll → paso (muelle), cámara encajada en su hueco (`libre` o `mini` cuando hay render), renders que se descubren y textos. De un alzado a otro, la maqueta se inclina mientras gira.
- `cocina.js` — la cocina, **con el mismo formato que las demás y sin la obra por fases** (petición de Marc, 24 de diciembre: «que no se construya como habíamos hecho, hazlo como el resto»): planta, volumen, equipos, dos alzados y el conjunto. **Nada recreado**: muebles, suelo y paredes van en papel y solo tienen color las familias que lo llevan en su Revit (equipos en negro, sillas de madera con patas claras; comprobado en las miniaturas del .rvt). La obra por fases (`fases.js`, `assets/fases`) está en el historial de git, hasta el commit 8ab69fa.
- `contacto.js` — `MAIL` vacío: la sección y el enlace están ocultos. **Al poner el correo aparecen solos.**
- `app.js` — vistas, historial, fichas, láminas, vuelo y «Siguiente».
- Caché: `V` en `app.js` para imágenes y planos; `?v=` en cada import.

### Sistema de diseño (no cambiar sin motivo)
- Fuentes: **Instrument Serif** (display), **Schibsted Grotesk** (texto), Caveat (manuscrita, poco uso).
- Paleta: crema `#efe8dc`, papel `#f7f2ea`, tinta `#2a2420`, gris cálido `#8b7e70`, **terracota `#b8664a`**, petróleo `#2a7a8f`.
- Easing `cubic-bezier(.2,.7,.2,1)`; vidrio esmerilado (backdrop-filter) en tarjetas y menú; respeta `prefers-reduced-motion`.

## 4. Herramientas

```
python dev/tools/planos.py vivienda|cafeteria|patio|cocina|todo   # de sus PDF a assets/planos/*.json y la luz de la vivienda (hoja de control en TMP/planos)
python dev/tools/dibujos.py vivienda|vivienda_mas|cafeteria|cafeteria_mas|patio|panel|piso|cocina|todo   # vistas de sus CAD por capas → assets/dibujos
python dev/tools/imagenes.py renders|mas|detalles|laminas|og|todo   # de su carpeta a assets/obra-real
python dev/tools/web.py [d g m] [cafe viv patio cocina] [fps]    # prueba completa con capturas en TMP/web4; no necesita servidor. g = la pantalla de Marc
```

- Origen en `NOA_OBRA` (por defecto, la carpeta que mandó). Hace falta `pymupdf shapely mapbox_earcut opencv-python scipy`.
- **Vivienda**: todo automático. Los tres planos se casan entre sí por sus muros (escalas en `vivienda()`); muros nuevos = los que «Obra nova» pinta en rojo; muebles y luminarias salen de sus capas; la luz se calcula con sombras de los muros (rojo zona de día, verde habitaciones, azul baños).
- **Cafetería**: la barra sale del vector del detalle 1:20; el resto está medido sobre la lámina A102 (2,296 cm por píxel, la barra acota 3,59 m). Las alturas, de las secciones.
- **Patio**: medido sobre la planta 1:500 y las secciones 1:100. Los bordes del camino de madera se leen del PDF.
- `patio-noche` está casada con `patio-dia` (misma vista) para poder pasar de una a otra.
- **Cocina, maqueta:** `volcado.py cocina` saca las piezas del FBX a TMP/blender, `blender -b --factory-startup -P dev/blender/papel.py` las aligera y `planos.py cocina` las pasa a `assets/planos/cocina.json`.
- **Cocina, imágenes** (`dibujos.py cocina`: planos, portada y fichas): usan las piezas sin aligerar. Antes, con `NOA_FINO=1`, pasar `papel.py` en Blender 4.5 portátil (`%LOCALAPPDATA%/Programs/noa-blender`) y `planos.py cocina`; deja `TMP/planos/cocina_fina.json`. `volcado.py` necesita un servidor en la raíz (puerto 5301). `obra.py` es de la versión por fases y ya no se usa.
- `node --check` en cada JS antes de publicar.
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
- 24 de diciembre de 2026: llega el material real. Fuera todo lo inventado; cuatro proyectos. Los planos de Noa están en vectores y por capas, y de ahí sale la idea: cada proyecto se levanta desde su propio plano y ese plano se queda de mapa al lado de los renders.
- 24 de diciembre de 2026 (tarde): Marc pide más detalle técnico para profesionales, sin inventar nada. Se añaden replanteo, secciones, alzado y ficha técnica con fuentes, y se quitan de la maqueta del patio arbustos, farolas y balizas, que estaban colocados a ojo por los renders.
- 24 de diciembre de 2026 (noche): Marc pide que la cocina deje de construirse por fases y vaya como el resto, y renders reales de Noa en su portada. Se quita la obra (y con ella los acabados y la luz recreados) y, al no existir renders suyos de esa cocina, la portada son vistas de su modelo.
- 25 de diciembre de 2026: comentarios de Noa por WhatsApp (los pasó Marc). Presentarla al entrar, dejar claro que estudia y quitar información: fuera las fichas técnicas, textos de una línea y seis planos por proyecto con el resto detrás de un botón. Le gustó del portfolio de una compañera que al entrar explica quién es; quiere mirar más ejemplos antes de darlo por cerrado.

## 6. Siguientes mejoras

- Lo pendiente de Noa (sección 2). En cuanto haya renders suyos de la cocina o su lámina en PDF, ponerlos en la portada y en el recorrido.
- Cafetería: la planta del recorrido podría salir de su Revit si exporta la A102 de abril en vectores (ahora está redibujada sobre la imagen).
- Probar en un teléfono de verdad.

## 7. Archivos de documentación anteriores

`PRODUCT.md`, `DESIGN.md`, `README.md` y `docs/mejoras.md` tienen notas de versiones previas. Este CLAUDE.md es la referencia vigente.
