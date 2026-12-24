---
name: recorrido-interiorismo
description: Diseñar o ampliar webs de interiorismo, arquitectura o muebles con recorrido por scroll, planos que se levantan en maqueta, alzados acotados y renders enmarcados. Usar al tocar el portfolio de Noa (index.html, app.js, site.css, proyectos.js, escena.js, axo.js, dev/) o al crear una web parecida.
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
8. **Honestidad**: solo obra real; lo recreado o procesado con IA se dice a la vista. Nada de clientes, cifras, plazos ni datos de Noa que no haya dado ella.

## Patrones disponibles

| Patrón | Dónde | Cuándo |
|---|---|---|
| El plano se levanta: maqueta de papel sacada de los PDF por capas, que se queda de mapa junto a los renders | `axo.js`, `escena.js`, `proyectos.js`, `dev/tools/planos.py` | Todo proyecto con planos |
| Encender la vivienda: luz calculada desde el plano de iluminación | `planos.py` → `luz()`, paso «Luz» de la vivienda | Cuando hay plano de luminarias |
| Misma vista de día y de noche | `imagenes.py` (las casa), `tr: "noche"` | Cuando hay dos renders del mismo punto |
| Proyecto sin renders: planta, medidas, volumen, equipos y alzados que giran | `cocina.js`, `escena.js`, `dev/tools/dibujos.py` | Contar un proyecto solo con su modelo, sin recrear acabados |
| La imagen vuela del panel a la portada | `app.js` → `vuela()` | Entrar y salir de un proyecto |
| Ficha lateral y láminas con lupa | `app.js` → `abreFicha`, `abreWork` | Piezas, materiales y planos |

Las imágenes se enseñan a su tamaño real como mucho, enmarcadas; a pantalla completa solo va lo vectorial.

## Antes de dar algo por bueno

`node --check` en cada JS, `python dev/tools/web.py d g m` y mirar las capturas. Archivo nuevo → añadirlo a `.github/workflows/pages.yml`. Módulo cambiado → subir su `?v=`.
