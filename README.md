# Portfolio — Interiorismo y dirección de obra

Web estática (HTML, CSS y JS puro, sin dependencias). Abre `index.html` en el navegador o sirve la carpeta con cualquier servidor estático.

## Qué sustituir

- **Nombre, email, teléfono, Instagram y ciudad**: `index.html`.
- **Proyectos**: array `PROJECTS` al inicio de `script.js`. Para usar fotos reales, añade `"images": ["assets/casa-olivo-1.jpg", ...]` a cada proyecto y guarda las imágenes en `assets/`.
- **Imagen principal y retrato**: sustituye los bloques `.ph-hero` y `.ph-portrait` por `<img>`.
- **Colores y tipografías**: variables al inicio de `styles.css`.

## Skills de Emil Kowalski

Las 20 skills de `emilkowalski/skills` están instaladas en `.claude/skills/` (se cargan solas en Claude Code). Se aplicaron: `review-animations`, `remove-animations`, `choreograph`, `gestures`, `mobile-native`, `break-ui` y `apple-design`. Para probar datos extremos en local: `python3 -m http.server` y abrir `/?stress=full`, `empty`, `one` o `many` (`dev/stress.js`, solo carga en localhost).

## Criterios de movimiento

Basados en la filosofía de Emil Kowalski (`emil-design-eng`): curvas `ease-out` propias, duraciones por debajo de 300 ms, solo `transform` y `opacity`, feedback `scale(0.97)` al pulsar, hover solo en dispositivos con puntero, y `prefers-reduced-motion` respetado.
