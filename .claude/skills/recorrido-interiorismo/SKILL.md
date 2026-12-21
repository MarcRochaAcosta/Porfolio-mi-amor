---
name: recorrido-interiorismo
description: Diseñar o ampliar webs de interiorismo, arquitectura o muebles con recorrido por scroll, obra por fases, casa sin techo, cambio de acabados e imágenes renderizadas con Blender. Usar al tocar el portfolio de Noa (index.html, app.js, site.css, recorrido.js, casa3d.js, dev/) o al crear una web parecida.
---

# Recorrido de interiorismo

Destilado de las 17 webs guardadas por Marc (`docs/referencias-instagram.md`). Léelo si vas a proponer secciones nuevas.

## Reglas de diseño

1. **La imagen manda.** A sangre, con el texto apoyado en una zona tranquila. Una tarjeta solo si el texto no se lee de otra forma.
2. **Una idea por pantalla**: título de dos a cinco palabras y una frase.
3. **La cámara no corta.** Se desliza, se queda quieta o funde. Para comparar (obra, acabados, hora del día) el encuadre es *exactamente* el mismo.
4. **Color**: crema, arena, roble, terracota y un verde. El petróleo solo como acento mínimo. Nunca gris frío ni neón.
5. **No secuestrar el scroll**: scroll nativo, suavizado solo al dibujar. Teclado, toque y `prefers-reduced-motion` siempre.
6. **Nunca se pierde el sitio**: lo que se abre deja ver de dónde viene; Escape cierra y el foco vuelve.
7. **En móvil se reencuadra**, no se recorta: hay render vertical propio de todo lo que va a pantalla completa.
8. **Honestidad**: lo inventado lleva "obra de ejemplo" a la vista. Nada de clientes, cifras, plazos ni datos de Noa que no haya dado ella.

## Patrones disponibles

| Patrón | Dónde | Cuándo |
|---|---|---|
| Obra con la cámara quieta: una foto por fase y un mapa por transición (cada píxel cambia en su momento) | `fases.js`, `obras.js` → cocina, `dev/tools/obra.py` | Contar un proyecto desde su modelo, como *Del plano a la piscina* |
| Plantilla de proyecto: portada con ficha, recorrido, detalles y siguiente | `index.html` (`.ph`, `.det`, `.sig`), `app.js` → `FICHAS` | Todo proyecto nuevo, siempre igual |
| Vivienda que se abre por plantas, puntos por estancia y regulador de luz | `obras.js` → casa | Enseñar una vivienda entera en una pantalla |
| Estancia en ventana de 360° sobre la planta desenfocada | `casa360.js` | Entrar sin perder el sitio |
| Ficha lateral con foto a sangre, datos y "verla en su sitio" | `app.js` → `abreFicha(proyecto, id)` | Piezas y materiales |
| Preguntas de una en una que acaban en un correo | `secciones.js` → `encargo` | Contacto |

## Renders

Motor: Blender 4.5 LTS portátil (`%LOCALAPPDATA%/Programs/noa-blender`, o `NOA_BLENDER`). Flujo, con el servidor `python -m http.server 5301` en la raíz:

```
python dev/tools/volcado.py          # exporta la casa de three.js (mallas, texturas, luces, cámaras)
python dev/tools/linea.py            # fase 0 de la obra, dibujo a línea
python dev/tools/blender.py ev       # fotómetro del recorrido
python dev/tools/blender.py fijas    # fijas; admite filtro: obra/ maqueta/ cocina/ casa/ h/s- h/i-
python dev/tools/blender.py film h   # fotogramas (h y v)
python dev/tools/instalar.py         # copia a assets/ solo si está todo
```

- Obra de la cocina (cámara quieta): `volcado.py cocina`, luego `dev/tools/obra.py prueba d v` (mirar), `datos h|v`, `fotos h|v`, `mapas h|v` y `planos`. Los datos son EXR: `python -m pip install OpenEXR`.
- La cámara de una obra por fases **no se mueve**: lo que cambia es la obra. Mismo encuadre, misma exposición en las fases de día; la tarde y la noche, con su propia luz.
- Si cambia `casa3d.js`, `recorrido.js` o `dev/escena.js`, hay que repetir desde `volcado.py` y subir `V` en `app.js`.
- Prueba siempre antes a 800×450 y 14 muestras. Cada paso continúa donde se cortó si los archivos siguen en la carpeta temporal.
- **Superficies coincidentes salen negras** en Cycles: nunca dos caras en el mismo plano.
- Los interiores necesitan refuerzo de luz en los huecos y exposición medida; sin eso salen oscuros.
- El vidrio va sin refracción y transparente para las sombras; si no, aparecen franjas negras.

## Antes de dar algo por bueno

`node --check` en cada JS, `python dev/tools/site2.py` (escritorio y móvil) y mirar las capturas. Archivo nuevo → añadirlo a `.github/workflows/pages.yml`. Módulo cambiado → subir su `?v=`.
