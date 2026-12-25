/* Los cuatro proyectos de Noa: pasos del recorrido, fichas y láminas. Todo sale de su material (planos, modelos de Revit y renders); nada inventado.
   Pasos: n nombre en la barra · h título · p frase · img [archivo en assets/obra-real, ancho, alto] · vista [x, y, hacia dónde mira en grados] del render, en cm del plano · tr cómo entra el render
          e lo que cambia en la maqueta: caja que se encuadra (cm), az y el de la cámara, y por grupo sube (0–1), mate (papel → color), ver, lin; abre (puertas), noche. Lo que no se dice se hereda del paso anterior.
   Las medidas que no están acotadas en los planos se han medido sobre ellos (dev/tools/planos.py).
   laminas: grupos de dibujos [archivo, título, de dónde sale]; con extensión están en assets/dibujos (dev/tools/dibujos.py) y sin ella en assets/obra-real
   sel: los planos que se ven de entrada, con su título corto; los demás salen con «Ver todos». ver: 1 en un grupo lo deja siempre a la vista. */
const PAPEL = ["#eee4d5", "#faf5ec"];
const M = (...c) => c.map((x) => (x.length === 4 ? x : [...PAPEL, ...x]));

export const CAFE = {
  nota: "Imagen procesada con IA",   // los renders de vivienda y cafetería llevan dentro la marca de OpenAI
  maqueta: { datos: "cafeteria", caja: [-765, -484, 767, 487], alt: 300, tintas: { 0: ["#2a2420", 1.25], 1: ["#3b2a20", 1], 2: ["#3b3026", 1], 3: ["#3b3026", 0.9], 4: ["#3b3026", 0.8], 5: ["#3b2a20", 1], 6: ["#8b7e70", 0.8], 7: ["#8b7e70", 0.8], 8: ["#2a2420", 1], 9: ["#b8664a", 1] },
    mats: M(["#f1e8da", "#4a3f37", "#e9dece", "#4a3f37"], ["#6b4632", "#80573f"], ["#6c8748", "#7c9856"], ["#41593f", "#56704f"], ["#7f966a", "#96ab80"], ["#2c2623", "#3b3430"], ["#d3932a", "#e9b04a"], ["#d9cdba", "#e8decf", "#7d5137", "#bd8a66"], ["#dfe3dc", "#eceee7", "#a9c4c6", "#c2d8d8"], ["#ddd8ce", "#ece8df"], ["#d5d6c3", "#d5d6c3", "#457a37", "#457a37"], ["#74412c", "#8a5238"], ["#e7dccb", "#f3eadc", "#c08a5a", "#cd9d6b"]) },
  pasos: [
    { n: "Planta", h: "La planta", p: "Una sola sala, con la barra al fondo y un banco que dobla la esquina.", e: { ver: { 5: 0, 4: 0 }, lin: { 4: 0, 5: 0 } } },
    { n: "Volumen", h: "Se levanta", p: "La misma planta, a su altura.", e: { az: -45, el: 34, sube: 1, ver: { 4: 1, 5: 0 }, lin: { 4: 1 } } },
    { n: "Materiales", h: "Los materiales", p: "Madera oscura, ladrillo encalado, verde y amarillo.", e: { az: -38, el: 38, mate: 1 } },
    { n: "La barra", h: "La barra", p: "Una curva de madera y, encima, un mueble que la repite.", e: { caja: [-440, -480, 200, -180], alt: 333, az: -32, el: 26, ver: { 0: 0, 2: 0, 3: 0, 4: 0, 5: 1, 6: 0 }, lin: { 0: 0, 2: 0, 3: 0, 4: 0, 5: 1, 6: 0, 7: 0 }, sube: 1, gros: 1.3 } },
    { n: "Entrada", h: "Desde la entrada", p: "La curva se ve entera al entrar.", img: ["cafe-barra", 1538, 1023], vista: [516, -87, -86], e: { caja: [-765, -484, 767, 487], az: 0, el: 90, mate: 0, ver: { 0: 1, 1: 1, 2: 1, 3: 1, 4: 0, 5: 0, 6: 1 }, lin: { 0: 1, 1: 1, 2: 1, 3: 1, 4: 0, 5: 0, 6: 1, 7: 1, 8: 0, 9: 0 }, gros: 0.8 } },
    { n: "Detrás", h: "Detrás de la barra", p: "La zona de trabajo, con la vitrina y las baldas.", img: ["cafe-detras", 1535, 1025], vista: [-312, -340, 94] },
    { n: "Sala", h: "La sala", p: "El banco verde sigue la pared.", img: ["cafe-sala", 1456, 1080], vista: [480, 60, -26] },
    { n: "Fondo", h: "El fondo", p: "La mesa alta, el banco y el jardín vertical.", img: ["cafe-bancos", 1529, 1029], vista: [411, 418, 14] },
    { n: "Fachada", h: "Desde la calle", p: "De noche, el escaparate enseña el local entero.", img: ["cafe-fachada", 1529, 850], vista: [0, 600, 0], e: { caja: [-765, -484, 767, 640] } }],
  etiquetas: [
    { paso: 2, at: [-60, -465, 212], t: "Baldas", s: "i" }, { paso: 2, at: [-40, -200, 70], t: "Barra", s: "i" }, { paso: 2, at: [395, -420, 92], t: "Banco" }, { paso: 2, at: [622, -57, 76], t: "Mesas" }, { paso: 2, at: [356, 345, 104], t: "Taburetes" }, { paso: 2, at: [-600, -468, 250], t: "Ladrillo", s: "i" }],
  fichas: [
    { id: "barra", name: "Barra curva", specs: [["Material", "Madera oscura"], ["Encima", "Un mueble con la misma curva"]], ir: 4 },
    { id: "banco", name: "Banco corrido", specs: [["Material", "Tejido verde"], ["Dónde", "Dobla la esquina de la sala"]], ir: 6 },
    { id: "mesa", name: "Mesas verdes", specs: [["Material", "Dekton"]], ir: 6 },
    { id: "taburete", name: "Taburetes", specs: [["Material", "Lino amarillo"], ["Dónde", "En la mesa alta y en la redonda"]], ir: 7 },
    { id: "ladrillo", name: "Ladrillo encalado", specs: [["Dónde", "En las paredes"], ["Apliques", "Sobre discos de madera"]], ir: 6 },
    { id: "verde", name: "Jardín vertical", specs: [["Dónde", "En la esquina del banco"], ["Luz", "Un aro alrededor"]], ir: 7 }],
  sel: [["cafe-10-planta.svg", "La planta"], ["lam-materiales-a104", "Los materiales"], ["cafe-7-seccion-2.svg", "La barra, en sección"], ["cafe-1-barra-modulos.svg", "La barra, en planta"], ["cafe-3-alzado-exterior.svg", "La barra, de frente"], ["cafe-12-marzo-planta.svg", "La primera versión"]],
  laminas: [
    { t: "Distribución y materiales", l: [["cafe-10-planta.svg", "Planta", "Redibujada en vectores sobre su lámina A102"], ["lam-planta-a102", "Distribución", "Lámina A102"], ["cafe-11-superficies.svg", "Superficies", "Medidas sobre la A102"], ["lam-materiales-a104", "Materiales", "Lámina A104, con los códigos de Revit"]] },
    { t: "La barra", n: "Plantas y alzados de su detalle en AutoCAD, abril de 2026.", l: [["cafe-1-barra-modulos.svg", "Planta con los módulos", "Detalle de barra"], ["cafe-2-barra-cubierta.svg", "Planta desde arriba", "Detalle de barra"], ["cafe-3-alzado-exterior.svg", "Alzado hacia la sala", "Detalle de barra"], ["cafe-4-alzado-interior.svg", "Alzado hacia dentro", "Módulos, baldas y mueble alto"], ["cafe-5-bancada.svg", "Bancada de pared", "Puertas, cajones y fregadero"]] },
    { t: "Secciones", n: "A 1:20, acotadas en metros.", l: [["cafe-9-situacion.svg", "Por dónde corta cada una", "Planta de situación"], ["cafe-6-seccion-1.svg", "Sección 1", "Transversal, 1:20"], ["cafe-7-seccion-2.svg", "Sección 2", "Longitudinal, 1:20"], ["cafe-17-seccion-3.svg", "Sección 3", "Transversal, por el centro"], ["cafe-18-seccion-4.svg", "Sección 4", "Longitudinal, desde la sala"], ["cafe-8-seccion-5.svg", "Sección 5", "Desde la sala, 1:20"]] },
    { t: "Cómo evolucionó", n: "La versión del 28 de marzo de 2026, antes de la mesa redonda y del banco en esquina, y un primer estudio de la barra.", l: [["cafe-12-marzo-planta.svg", "Planta de marzo", "A102 · 1:25"], ["cafe-13-marzo-seccion-3.svg", "Sección por el banco", "A103 · 1:50"], ["cafe-14-marzo-seccion-4.svg", "Sección por la barra", "A103 · 1:50"], ["cafe-15-marzo-seccion-5.svg", "Sección transversal", "A103 · 1:50"], ["cafe-16-primer-estudio.svg", "Primer estudio de la barra", "Planta y dos alzados"]] },
    { t: "Más imágenes", ver: 1, n: "Procesadas con IA, como las del recorrido.", l: [["cafe-mesa", "La mesa redonda", "Con la barra a la izquierda"], ["cafe-ventana", "La mesa alta", "Junto al escaparate, al atardecer"]] }],
};

export const VIV = {
  nota: "Imagen procesada con IA",
  maqueta: { datos: "vivienda", caja: [-723, -782, 745, 779], alt: 125, luz: "vivienda-luz.webp", canal: ([, y, t]) => (/^L(8|9|10)$/.test(t) ? 2 : /^L[234]$/.test(t) || (t === "L1" && y < -222) ? 0 : 1),
    tintas: { 0: ["#2a2420", 1.1], 1: ["#8f4a33", 1.1], 2: ["#8f4a33", 0.9], 3: ["#a08f7c", 0.8], 4: ["#5d5248", 0.8], 5: ["#d79a1c", 1.8], 6: ["#b9aa95", 0.7], 7: ["#b8664a", 1], 8: ["#b8664a", 0.55], 9: ["#2a2420", 1] },
    mats: [["#e9dfd0", "#4a3f37", "#e9dfd0", "#4a3f37"], ["#f0ded2", "#b8664a", "#f0ded2", "#b8664a"], ["#dcab8f", "#e6bfa6", "#dcab8f", "#e6bfa6"], ["#d9cdb9", "#e9e0d0", "#d9cdb9", "#e9e0d0"], ["#4a3f37", "#4a3f37", "#4a3f37", "#4a3f37"]] },
  pasos: [
    { n: "Antes", h: "El punto de partida", p: "Un piso sin tabiques: solo los muros de fuera y los pilares.", e: { ver: { 1: 0, 2: 0 }, lin: { 1: 0, 2: 0, 3: 0, 7: 0 } } },
    { n: "Obra nueva", h: "Los tabiques nuevos", p: "Separan la zona de día de las habitaciones y los baños.", e: { caja: [-723, -782, 745, 779], az: -22, el: 50, sube: 1, ver: { 1: 1, 2: 1 }, lin: { 1: 1, 2: 1, 3: 0, 5: 0, 8: 0 }, gros: 1 } },
    { n: "Puertas", h: "Once correderas", p: "Abiertas, unas estancias se prolongan en otras.", e: { caja: [-723, -700, 745, 740], az: 14, el: 47, abre: 1, lin: { 3: 1 } } },
    { n: "Luz", h: "La luz", p: "Cada lámpara, en su sitio de la planta.", e: { caja: [-723, -782, 745, 779], az: -26, el: 54, noche: 1, abre: 0.55 }, largo: 1.35 },
    { n: "Sala", h: "La sala", p: "Un biombo de aros de madera separa el sofá sin cerrar la estancia.", img: ["viv-sala", 1494, 1052], vista: [65, -470, -86], e: { az: 0, el: 90, noche: 0, abre: 0 } },
    { n: "Comedor", h: "El comedor", p: "La mesa sale de la isla.", img: ["viv-comedor", 1494, 1053], vista: [-83, -387, 90] },
    { n: "Cocina", h: "La cocina", p: "Un solo frente de madera reúne horno, vitrina y botellero.", img: ["viv-cocina", 1494, 1052], vista: [-33, -482, 106] },
    { n: "Baño", h: "El baño", p: "El mueble de lavabo y, al fondo, la ducha.", img: ["viv-bano", 1494, 1052], vista: [185, 200, 0] },
    { n: "Ducha", h: "La ducha", p: "Con banco de obra y paredes acanaladas.", img: ["viv-ducha", 1448, 1086], vista: [250, -40, -48] }],
  fichas: [
    { id: "frente", name: "Frente de cocina", specs: [["Reúne", "Horno, vitrina y botellero"]], ir: 6 },
    { id: "mesa", name: "Mesa e isla", specs: [["Cómo", "La mesa sale de la isla"], ["Encima", "Tres lámparas en línea"]], ir: 5 },
    { id: "lavabo", name: "Lavabo", specs: [["Mueble", "Suspendido, con dos senos"]], ir: 7 },
    { id: "estante", name: "Estantería con luz", specs: [["Dónde", "Junto a la ducha"]], ir: 7 },
    { id: "ducha", name: "Ducha", specs: [["Grifería", "Dorada"], ["Paredes", "Acanaladas"]], ir: 8 },
    { id: "banco", name: "Banco de ducha", specs: [["Dónde", "De lado a lado de la ducha"]], ir: 8 }],
  sel: [["viv-6-distribucion.svg", "La distribución"], ["viv-3-obra-nueva.svg", "La obra nueva"], ["viv-8-iluminacion.svg", "La iluminación"], ["viv-15-bano-planta.svg", "El baño, en planta"], ["viv-14-seccion-2.svg", "El baño, en sección"], ["viv-18-detalle-inodoro.svg", "Detalle constructivo"]],
  laminas: [
    { t: "El proceso, capa a capa", n: "La misma planta con las capas de su AutoCAD encendidas de una en una. Ábrelas y pásalas una tras otra: encajan entre sí.", l: [["viv-1-estado-previo.svg", "Estado previo", "A102 · lo que ya estaba"], ["viv-2-derribo.svg", "Derribo", "A102 · la carpintería que se quita"], ["viv-3-obra-nueva.svg", "Obra nueva", "A102 · tabiques y correderas"], ["viv-4-tabiques.svg", "Tabiques", "A103 · en terracota, los nuevos"], ["viv-5-replanteo.svg", "Replanteo acotado", "A103 · 1:50"], ["viv-6-distribucion.svg", "Distribución", "A105 · 1:50, la propuesta"], ["viv-7-superficies.svg", "Superficies útiles", "Medidas sobre la A103"], ["viv-8-iluminacion.svg", "Iluminación", "A109 · diez tipos de luminaria"]] },
    { t: "Ampliaciones", n: "Partes de la planta de propuesta, lámina A105.", l: [["viv-9-cocina.svg", "Cocina y comedor", "Planta"], ["viv-10-banos.svg", "Baños y aseo", "Planta"], ["viv-11-dormitorios.svg", "Dormitorios", "Planta"], ["viv-12-juegos.svg", "Zona de juegos", "Planta"]] },
    { t: "El baño, en detalle", n: "Trabajo individual, a 1:20.", l: [["viv-15-bano-planta.svg", "Planta acotada", "A102 · 1:20"], ["viv-13-seccion-1.svg", "Sección 1", "A101 · 1:20"], ["viv-14-seccion-2.svg", "Sección 2", "A101 · 1:20"], ["viv-16-seccion-3.svg", "Sección 3", "A102 · 1:20"], ["viv-17-seccion-4.svg", "Sección 4", "A102 · 1:20"], ["viv-18-detalle-inodoro.svg", "Pared del inodoro", "Detalle de la cisterna · 1:20"], ["viv-19-detalle-mueble.svg", "Espejo y mueble", "Detalle de fijación · 1:20"]] },
    { t: "Antropometría", n: "En equipo, lámina A108, a 1:50.", l: [["viv-20-antropometria-cocina-1.svg", "Fregadero", "Cocina, de frente"], ["viv-21-antropometria-cocina-2.svg", "Isla y mesa", "Cocina, a lo largo"], ["viv-22-antropometria-despacho-1.svg", "Despacho doble", "Mesa de 2,78 m"], ["viv-23-antropometria-despacho-2.svg", "Despacho sencillo", "Mesa de 1,83 m"]] },
    { t: "Más imágenes", ver: 1, n: "Procesadas con IA, como las del recorrido.", l: [["viv-mesa", "La mesa", "Con el frente de armarios al fondo"], ["viv-isla", "La isla", "Desde la cocina hacia la sala"], ["viv-bano-mueble", "El baño", "Mueble, inodoro y ducha"], ["viv-ducha-frente", "La ducha", "Hornacina y estantería con luz"]] },
    { t: "Láminas originales", l: [["lam-obra-nueva", "Obra nueva y derribo", "A102 · 1:100 · A3 · diciembre de 2026"], ["lam-replanteo", "Replanteo", "A103 · 1:50 · A2 · diciembre de 2026"], ["lam-iluminacion", "Iluminación", "A109 · 1:50 · A2 · diciembre de 2026"], ["lam-bano", "Secciones del baño", "A101 · 1:20 · A3 · diciembre de 2026"]] }],
};

export const PATIO = {
  maqueta: { datos: "patio", caja: [-1827, -1199, 1817, 1196], alt: 380, sol: [0.5, -0.34], tintas: { 0: ["#5d5248", 0.9], 1: ["#5d5248", 0.9], 2: ["#4a3f37", 0.8], 3: ["#4a3223", 0.8], 4: ["#4a4238", 0.8], 5: ["#8b7e70", 0.6], 6: ["#8b7e70", 0.9], 7: ["#a99c8a", 1], 8: ["#b8664a", 1] },
    mats: M(["#efe7da", "#fbf7f0", "#e6ded1", "#fbf8f2"], ["#ab7142", "#cf9861"], ["#cfc6b8", "#e6dfd3"], ["#b9b0a2", "#c9c1b3"], ["#d6ccb8", "#e9e1d1", "#8f9a5c", "#c3c78c"], ["#e6dccd", "#f3ebdf", "#b06ba6", "#c983bd"], ["#dcdac6", "#e6e4d2", "#5f8a4a", "#74a05b"], ["#d99a2b", "#e8ae45"], ["#d8cdbd", "#e6ddcf", "#2c2623", "#3b3430"], ["#d9cfbf", "#e2d9c9", "#aaa193", "#b8afa1"], ["#dedbc8", "#e6e4d2", "#6d9c50", "#86b266"]) },
  pasos: [
    { n: "Planta", h: "La planta", p: "Gradas a un lado, la escuela al otro y un eje en medio.", e: { ver: { 4: 0 }, lin: { 4: 0 } } },
    { n: "Volumen", h: "Se levanta", p: "Dos pérgolas marcan el centro del patio.", e: { az: -30, el: 42, sube: 1, ver: 1, lin: { 4: 1, 7: 0 } } },
    { n: "Jardín", h: "El jardín", p: "Enredadera, flores y un árbol en cada banco.", e: { az: -48, el: 36, mate: 1 } },
    { n: "Alzado", h: "El alzado", p: "El patio, visto de lado.", largo: 1.2, e: { az: 0, el: 0, alt: 640, pie: -100, hueco: "ancho", ver: { 0: 0, 5: 0 }, lin: { 0: 0, 5: 0 } } },
    { n: "Pérgola", h: "Bajo la pérgola", p: "El paso central, con bancos que salen de las jardineras.", img: ["patio-pergola", 1920, 1353], vista: [1171, 0, -90], e: { az: 0, el: 90, alt: 380, mate: 0, ver: { 0: 1, 5: 1 }, lin: { 0: 1, 5: 1, 8: 0 } } },
    { n: "Mesas", h: "Las mesas", p: "De madera y hormigón, a los dos lados del eje.", img: ["patio-mesas", 1320, 929], vista: [-1016, 698, 78] },
    { n: "Bancos", h: "Bancos con árbol", p: "El banco rodea la jardinera y el árbol le da sombra.", img: ["patio-banco", 1920, 1353], vista: [-540, -660, 100] },
    { n: "De día", h: "De día", p: "El eje completo, desde las gradas hasta la escuela.", img: ["patio-dia", 1920, 1360], vista: [-1228, 0, 90] },
    { n: "De noche", h: "Y de noche", p: "La misma vista cuando oscurece.", img: ["patio-noche", 1920, 1360], vista: [-1228, 0, 90], tr: "noche", largo: 1.5, e: { noche: 0.94 } },
    { n: "Camino", h: "El camino", p: "Una franja de madera bordea el patio.", img: ["patio-camino", 1920, 1353], vista: [-99, -766, 84] }],
  fichas: [
    { id: "pergola", name: "Pérgolas", specs: [["Cuántas", "Dos, sobre el eje"], ["Encima", "Enredadera y guirnaldas de luz"]], ir: 4 },
    { id: "mesa", name: "Mesas con bancos", specs: [["Cuántas", "Ocho"], ["Material", "Madera y hormigón"]], ir: 5 },
    { id: "banco", name: "Bancos con árbol", specs: [["Forma", "Triangular, con jardinera"]], ir: 6 },
    { id: "jardinera", name: "Jardineras", specs: [["Banco", "De madera, volado"]], ir: 4 },
    { id: "camino", name: "Camino de madera", specs: [["Dónde", "Junto a los dos muros"], ["Luz", "Balizas bajas"]], ir: 9 },
    { id: "farola", name: "Farolas", specs: [["Dónde", "Junto a las pérgolas"]], ir: 6 }],
  sel: [["patio-2-planta.svg", "La planta"], ["patio-1-conjunto.svg", "El patio y la escuela"], ["patio-7-seccion-12.webp", "Sección a lo largo"], ["patio-6-seccion-11.webp", "Sección a lo ancho"], ["patio-3-pergolas.svg", "Las pérgolas"], ["patio-10-panel.webp", "El panel"]],
  laminas: [
    { t: "Planta", n: "De su lámina A104, mayo de 2026.", l: [["patio-1-conjunto.svg", "Patio y escuela", "A104 · 1:500"], ["patio-2-planta.svg", "El patio", "Ampliación de la A104"], ["patio-5-gradas.svg", "Gradas y plaza", "Ampliación de la A104"], ["patio-3-pergolas.svg", "Pérgolas y jardineras", "Ampliación de la A104"], ["patio-4-mesas.svg", "Mesa y banco con árbol", "Ampliación de la A104, con las lamas"]] },
    { t: "Secciones", n: "De su lámina A105, a 1:100, con las sombras de Revit.", l: [["patio-6-seccion-11.webp", "Sección 11", "Transversal, por una pérgola"], ["patio-7-seccion-12.webp", "Sección 12", "Longitudinal, de las gradas a la escuela"], ["patio-8-detalle-pergola.webp", "La pérgola", "Ampliación de la sección 11"], ["patio-9-detalle-gradas.webp", "Las gradas", "Ampliación de la sección 12"]] },
    { t: "Panel", n: "El proyecto resumido en una hoja, en catalán.", l: [["patio-10-panel.webp", "Panel A1", "En equipo, mayo de 2026"]] }],
};
