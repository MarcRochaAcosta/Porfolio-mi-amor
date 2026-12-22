# Revisión de la web y mejoras · 20 de diciembre de 2026

Qué fallaba al compararla con los vídeos guardados (`referencias-instagram.md`), qué se ha hecho y qué queda.

## 1. La navegación se veía entrecortada

**Causa, medida en el navegador.** No era lentitud: la web iba a 55 cuadros por segundo. El 85 % de los cuadros enseñaba dos fotografías superpuestas, porque entre un fotograma y el siguiente se hacía un fundido. Eso se lee como doble imagen y tirón. Además, cada parada tenía un tramo largo de scroll en el que no pasaba nada.

| Mejora | Estado |
|---|---|
| Mover la imagen en vez de fundirla: cada punto se desplaza por donde va la cámara (`visor.js` + `flujo.webp`). Al adivinar un fotograma real a partir de sus vecinos, el error baja de 15,8 a 5,3 | Hecho |
| Scroll con inercia: la cámara acelera y frena, con velocidad máxima | Hecho |
| Al parar, la cámara descansa siempre en un fotograma nítido | Hecho |
| Menos scroll muerto en las paradas (de 0,7 a 0,4 pantallas) | Hecho |
| Imágenes descodificadas fuera del hilo principal y solo las cercanas | Hecho |

## 2. No daba la sensación de poder andar por la casa

**Causa.** Era una película: solo adelante y atrás. En NIDO y en las webs de omnyalab se mira alrededor, se elige adónde ir y el plano dice dónde estás.

| Mejora | Estado |
|---|---|
| En cada parada se mira alrededor arrastrando (360°) | Hecho |
| Puertas señaladas en el suelo: al tocarlas se pasa a la estancia de al lado | Hecho |
| "Recorrer por libre": 14 vistas, con plano, posición, dirección de la mirada y cambio de planta | Hecho |
| De día y de noche en salón, cocina, terraza y dormitorio principal | Hecho |
| La casa sin techo abre la estancia en 360° en lugar de una foto fija | Hecho |
| Noche en el resto de estancias | Pendiente, unos 9 minutos de render por vista |
| Cambiar acabados dentro de la vista de 360° | Idea |

## 3. La obra real se veía con mala calidad

**Causa.** Los tres renders que hay miden 990 píxeles de ancho y se estaban estirando a toda la pantalla; en los materiales, hasta un 300 %. Ampliarlos por software no añade detalle real.

| Mejora | Estado |
|---|---|
| Los renders se enseñan como mucho a 990 píxeles, su tamaño real | Hecho |
| La planta es el mapa: marca desde dónde está hecho cada render y se pulsa para verlo (la posición es aproximada, deducida de la imagen) | Hecho |
| Materiales recortados a tamaño casi real | Hecho |
| Fuera los restos amarillos de subrayado en la planta y en el render de las banquetas | Hecho |
| La cocina de `restaurante.fbx` sale de este proyecto y pasa a ser un proyecto propio: es original de Noa | Hecho |
| En la pantalla de elegir proyecto, el render sigue ampliado unas 1,6 veces | Solo se resuelve con mejores originales |

### Lo que más cambiaría la obra real (hace falta Noa)

1. **Los renders originales**, exportados a 3840 píxeles o más. Es lo más rápido y lo que más se nota.
2. **El modelo de Revit** (`.rvt` o `.fbx`) de este proyecto. Con él se puede hacer el mismo recorrido que en la Casa Ejemplo, pero con su obra.
3. Si no existe, se puede **reconstruir en Blender** a partir de la planta, la lámina de materiales y los renders. Sería una recreación, iría etiquetada como tal y necesita su visto bueno.

## 4. Sigue pendiente

- Nombre real del proyecto 01 y correo de contacto.
- Nombre real de la cocina con isla y si los materiales que le hemos puesto (madera, sillas petróleo, campana negra) son los suyos: el modelo no los trae.
- Visto bueno de Noa al texto de "Sobre mí".

## Tarde del 20 de diciembre: la cocina vuelve y la casa se abre

| Mejora | Estado |
|---|---|
| Cocina original construida por partes, renderizada con Blender, con fichas de 6 piezas | Hecho |
| Casa Ejemplo en una sola pantalla: fuera, planta alta y planta baja | Hecho |
| Estancias en ventana de 360° sobre la planta, con sus piezas dentro | Hecho |
| Fuera el paseo largo, la obra por fases, la casa sin techo suelta y los tres acabados | Hecho |

## Noche del 20 de diciembre: la cocina, de verdad, y una plantilla para los tres proyectos

| Mejora | Estado |
|---|---|
| La cocina se construye con la cámara quieta, del dibujo a la noche, en ocho fases (`fases.js`, `dev/tools/obra.py`) | Hecho |
| Dibujo a línea sacado de la geometría del propio modelo, no de un filtro | Hecho |
| Cada fase aparece por partes sobre la anterior, sin doble imagen ni flujo óptico | Hecho |
| Materiales con veta suave (sin rayas), luz de día, de tarde y de noche medidas | Hecho |
| Colores de la cocina (verde salvia, crema, cuarcita, roble y asientos terracota) | Propuesta: falta que Noa diga los suyos |
| Portada de cada proyecto con ficha de datos verdaderos | Hecho |
| Misma barra de pasos y mismo texto en los tres recorridos | Hecho |
| Detalles en tarjetas en los tres proyectos, con ficha lateral | Hecho |
| "Proyectos / nombre" arriba para volver | Hecho |
| "Sobre mí" con el dibujo de la cocina de Noa en lugar del salón inventado | Hecho |
| Rehacer la Casa Ejemplo con la cámara quieta | Idea, si se quiere más adelante |
| Las piezas aparecen una a una; lo que solo cambia de luz se funde a la vez, sin manchas | Hecho |
| La mesa y cada conjunto crecen desde el suelo como una sola pieza: nada flota | Hecho |
| Puntos de la cafetera y el grifo sobre la parte que se ve, no sobre las lámparas | Hecho |
| Si se arrastra la barra de desplazamiento mientras la página se mueve sola, manda el arrastre | Hecho |
| Velo de papel bajo el texto en la fase de dibujo: las letras no se cruzan con las líneas | Hecho |

## 21 de diciembre: botón «Siguiente»

| Mejora | Estado |
|---|---|
| Botón fijo «Siguiente» que pasa a la parte siguiente de cada vista (pasos del recorrido, detalles, siguiente proyecto; sobre mí y contacto en el inicio), con el nombre de lo que viene | Hecho |
| Dentro de un recorrido el salto es más pausado (1,3–2,4 s) para que se vea la transición; pulsaciones encadenadas; la rueda lo para | Hecho |
| Aro de progreso de la vista y flecha que invita a seguir tras 4 s quieto | Hecho |
| La barra de pasos deja sitio al botón; los puntos del proyecto 01 usan el mismo deslizamiento | Hecho |
| Las tarjetas de Detalles entran una tras otra al llegar | Hecho |

## 21 de diciembre (noche): revisión completa, la cocina más viva y la casa en obra

| Punto flojo encontrado | Qué se ha hecho |
|---|---|
| Los muebles y las piezas aparecían con un barrido borroso | Cada uno llega a su sitio con desenfoque de movimiento, y su sombra y su reflejo aparecen al posarse. Hay una foto real por llegada |
| La cocina de día se veía oscura y marrón, con la ventana quemada | Luz de día nueva, blancos neutros y jardín detrás del cristal |
| Los muros subían como una cortina | Se levantan ladrillo a ladrillo; la pintura va a rodillo y el parquet, lama a lama |
| La imagen era plana | Tiene relieve: con el ratón, lo cercano se mueve más que lo lejano |
| El dibujo ya estaba hecho al llegar | Se traza solo |
| La Casa Ejemplo solo se abría | Antes se construye entera, del solar al jardín, y enlaza sin corte con la apertura |
| La etiqueta de arriba a la derecha se cruzaba con las líneas | Va sobre una pastilla de vidrio |
| «Siguiente» tapaba el texto de «Sobre mí» y las tarjetas en el móvil | El texto deja sitio; en las tarjetas queda solo la flecha |
| Contacto tenía media pantalla vacía | El dibujo de la cocina de Noa, en línea clara |
| Los saltos entre fases iban deprisa por el medio | Paso constante; duran según lo que hay que ver |

## 22 de diciembre: los modelos en 3D, como un videojuego

| Mejora | Estado |
|---|---|
| Recorrer la cocina de Noa y la Casa Ejemplo en primera persona: andar, volar, subir la escalera, chocar con las paredes | Hecho |
| La obra avanza a tu alrededor con la rueda o la barra: ladrillos volando, grúa bajando los forjados, muebles que llegan, polvo y temblor | Hecho |
| Entrar en la misma fase que se está viendo en la web | Hecho |
| Luz calculada con Blender, sol y sombras en vivo, hora del día, noche con lámparas, estrellas y luciérnagas | Hecho |
| Exterior vivo: hierba con viento, árboles, setos, enredadera, nubes, pájaros | Hecho |
| Usar cosas: puerta, grifo, placa, cafetera, lámparas y fichas de las piezas | Hecho |
| Vista de dibujo a tinta, planito, fotos y sonido sintetizado | Hecho |
| Móvil: palanca y mirada con el dedo | Hecho en emulador; falta probarlo en un teléfono |
| Lo mismo con el proyecto 01 | Hace falta el modelo de Revit de Noa |

## 22 de diciembre (tarde): revisión de la navegación

| Punto flojo encontrado | Qué se ha hecho |
|---|---|
| En 3D solo se movía bien quien juega con teclado y ratón | Se pulsa un sitio y se va andando solo: rodea muebles, abre la puerta y sube la escalera |
| No se sabía adónde ir ni qué faltaba por ver | Mapa grande con estancias, piezas y lo ya visto, y paseo guiado que acaba de noche |
| Con el ratón atrapado no se podían usar la hora, la barra ni los botones | Escape suelta el ratón sin parar el juego; `Q` lo suelta y lo coge |
| En la Casa Ejemplo no se podía entrar al dormitorio principal, al vestidor, al balcón ni al aseo | Una cómoda tapaba una puerta y la otra estaba cerrada: ya se pasa por todas |
| Se podía atravesar un vidrio fino si se llegaba justo de frente, y usar cosas a través de una pared | Corregido |
| Volar bajando con Control podía cerrar la pestaña (Control + W) | Se baja con `C` |
| El cono del mapa señalaba al revés | Corregido |
| «Atrás» desde el 3D, la ficha o la vista de 360° sacaba del proyecto y dejaba el 3D encendido por debajo | Cierra lo que está encima y la página sigue donde estaba |
| Al recargar o volver atrás se perdía el sitio | Se vuelve a la misma altura |
| La barra de pasos solo se pulsaba | También se arrastra, como un vídeo |
| Las flechas no servían en el proyecto 01 | Flechas y espacio, en los tres proyectos |
| La ficha y la vista de 360° no llevaban al 3D | «Verla en 3D» y «Entrar en 3D» dejan delante de esa pieza o en esa estancia |
| La página seguía trabajando debajo del 3D | Descansa mientras tanto |
| Ajustes | Velocidad de la mirada, calidad de imagen, pantalla completa y mando de consola |

Pendiente: probarlo en un teléfono de verdad y con un mando de verdad.

Después, a petición de Marc, se quitan correr, saltar, los contadores de piezas y estancias y el sonido de «encontrada»: el recorrido es una visita, no un juego.

## 22 de diciembre (noche): más definición

| Punto flojo encontrado | Qué se ha hecho |
|---|---|
| En pantallas de 2560×1440 el 3D se pintaba a 1536 y se estiraba: borroso y con dientes de sierra | Se acumulan fotogramas a la resolución de la pantalla: bordes limpios y todo el detalle al parar |
| Las hojas eran un moteado | Hojas dibujadas al doble de tamaño y con bordes definidos, también con viento |
| De cerca, madera, muros y piedra se quedaban lisos | Fibra y grano finos que solo aparecen al acercarse |
| Sombras y reflejos blandos | Sombras el doble de finas con la obra quieta y reflejos al doble de resolución |
| En la planta baja de la casa la cámara temblaba siete centímetros en cada fotograma | Corregido (`piso`) |
| Al abrir un modelo, el navegador se quedaba parado unos 15 s | Unos 9 s: los materiales comparten programa y no se compilan dos veces |
| Los recorridos de la web se estiraban en pantallas grandes | Se amplían con enfoque al parar; en movimiento van igual de fluidos |
| Las fotos salían a la resolución de la ventana | Salen a 3840 píxeles de ancho |

Siguiente paso, con Blender: volver a sacar la película de la Casa Ejemplo a 1920 o más (ahora 1440×810).
