/* Cocina del piso Diagonal: el modelo de Revit de Noa. Planta, maqueta, alzados y medidas salen de sus piezas (dev/tools/planos.py cocina) y las imágenes, de la misma maqueta
   (dev/tools/dibujos.py cocina). No hay renders suyos de esta cocina: muebles, suelo y paredes van en papel, y solo tienen color las familias que lo llevan en su Revit. */
const PIEZAS = [
  { id: "isla", name: "Isla con mesa", ir: 3, specs: [["Isla", "114 × 150 cm, 87 cm de alto"], ["Mesa", "85 × 125 cm, apoyada en la isla"], ["Placa", "Electrolux CPE644RCC, 60 cm"]] },
  { id: "sillas", name: "Sillas Penne", ir: 3, specs: [["Marca", "Lammhults"], ["Unidades", "4, con reposabrazos"], ["Medidas", "50 × 51 × 79 cm"]] },
  { id: "lampara", name: "Lámpara Absis", ir: 3, specs: [["Modelo", "LuxCambra Absis Linear 2 Large"], ["Tipo", "Colgante lineal de 2 pantallas"]] },
  { id: "campana", name: "Campana de isla", ir: 3, specs: [["Modelo", "Electrolux Pro Series, 90CIV"], ["Ancho", "90 cm"], ["Acabado", "Negro"]] },
  { id: "grifo", name: "Grifo Mencía", ir: 3, specs: [["Modelo", "Roca Mencía 5A7409CN0"], ["Caño", "Giratorio, apertura en frío"], ["Fregadero", "hansgrohe S510-F635, negro grafito"]] },
  { id: "cafetera", name: "Cafetera", ir: 3, specs: [["Marca", "La Pavoni"], ["Sitio", "Bajo la tira de luz"]] },
];
/* ficha técnica: las familias colocadas en su modelo, con su referencia (dev/models/restaurante.fbx y ULTIMO CUINA INDV.rvt) */
const TEC = [
  { t: "Equipamiento", d: "cocina-5-axonometria.webp", n: "Familias colocadas en su modelo de Revit, con su referencia.", c: ["Elemento", "Modelo", "Referencia", "Uds."], f: [
    ["Horno", "Häfele Sense Series", "495.10.035", "1"], ["Microondas", "Häfele ETNA", "495.10.041", "1"], ["Placa", "Electrolux vitrocerámica, 60 cm", "CPE644RCC", "1"], ["Campana", "Electrolux Pro Series de isla, 90 cm", "90CIV", "1"], ["Fregadero", "hansgrohe S510-F635, cubetas 18/45 cm", "43315170", "1"], ["Grifo", "Roca Mencía, caño giratorio, apertura en frío", "5A7409CN0", "1"],
    ["Sillas", "Lammhults Penne, con reposabrazos", "Penne Armchair", "4"], ["Lámpara", "LuxCambra Absis", "Linear 2 Large", "1"], ["Tira de luz", "Empotrada, 1,20 m", "", "3"], ["Cafetera", "La Pavoni", "", "1"], ["Bases de enchufe", "Simon 82 Detail, schuko 16 A", "75432", "8"], ["Base en placa de 4", "Simon 27 Play, schuko 16 A", "27432", "1"], ["Ventana", "Gealan S9000, oscilobatiente con fijo inferior", "0,80 × 2,20 m", "1"], ["Puerta", "De una hoja", "0,90 × 2,10 m", "1"]] },
  { t: "Materiales del modelo", n: "Los que ella asignó en Revit, con su código.", c: ["Código", "Descripción"], f: [["M01", "Tablero de partículas revestido con melamina"], ["M03", "Madera maciza con acabado protector"], ["M04", "Vidrio lacado negro brillante"], ["M05", "Revestimiento cerámico de baja absorción de agua"], ["M07", "Material metálico macizo o chapado"]] },
  { t: "Medidas", d: "cocina-2-alzado-bancada.webp", n: "Medidas sobre su modelo.", f: [["Superficie", "Unos 19 m²"], ["Isla", "114 × 150 × 87 cm"], ["Mesa", "85 × 125 cm"], ["Bancada", "3,8 m"], ["Suelo", "Parquet, 32 cm de espesor total"]] },
];
const PAPEL = ["#eee4d5", "#faf5ec"], P4 = [...PAPEL, ...PAPEL], NEGRO = [...PAPEL, "#2c2623", "#3b3430"];
const LEJOS = { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }, SIN = (...g) => ({ ...LEJOS, ...Object.fromEntries(g.map((k) => [k, 0])) }), COTA = (k) => Object.fromEntries([8, 9, 10, 11].map((g) => [g, g === k ? 1 : 0])), VE = (k, ...g) => ({ ver: SIN(...g), lin: { ...SIN(...g), ...COTA(k) } });
export const COCINA = {
  nota: "Color: el de cada familia en su Revit", fichas: PIEZAS, tec: TEC,
  laminas: [
    { t: "Vistas del modelo", n: "Dibujadas desde las piezas de su modelo de Revit y medidas en él, en metros.", l: [["cocina-1-planta.webp", "Planta", "Con la isla, la mesa y la bancada"], ["cocina-2-alzado-bancada.webp", "Alzado de la bancada", "Fregadero, muebles altos y ventana"], ["cocina-3-alzado-horno.webp", "Alzado del horno", "Columna, microondas y puerta"], ["cocina-4-alzado-isla.webp", "Isla y mesa", "Campana, lámpara y sillas"], ["cocina-5-axonometria.webp", "Axonometría", "Todas las piezas a línea"]] },
    { t: "El piso", n: "Hecho en equipo, a 1:50. En color, la zona de la cocina. Son del 13 de febrero, anteriores al modelo individual, que cambia alguna medida.", l: [["cocina-6-piso.svg", "Elementos constructivos", "Lámina CO 1 · 1:50"], ["cocina-7-piso-electricidad.svg", "Electricidad e iluminación", "Lámina CO 2 · 1:50"], ["cocina-8-cocina-en-el-piso.svg", "La cocina en el piso", "Ampliación de la CO 2"]] }],
  maqueta: { datos: "cocina", caja: [-243, -243, 224, 246], alt: 239, tintas: { 0: ["#2a2420", 1.25], 1: ["#5d5248", 0.9], 2: ["#3b3026", 1], 3: ["#3b3026", 1], 4: ["#3b3026", 0.9], 5: ["#3b3026", 0.9], 6: ["#8b7e70", 0.8], 7: ["#3b3026", 0.9], 8: ["#b8664a", 1], 9: ["#b8664a", 1], 10: ["#b8664a", 1], 11: ["#b8664a", 1] },
    /* muro · mueble · columna · encimera · mesa y puerta · madera de las sillas · negro de catálogo · horno y microondas · suelo · vidrio · lo demás */
    mats: [["#f1e8da", "#4a3f37", "#f1e8da", "#4a3f37"], P4, P4, P4, ["#e7dccb", "#f3eadc", "#e7dccb", "#f3eadc"], ["#e7d5c8", "#efdfd3", "#8a5a3e", "#a06d4d"], NEGRO, NEGRO, ["#d9cdba", "#e8decf", "#d9cdba", "#e8decf"], ["#dfe3dc", "#eceee7", "#dfe3dc", "#eceee7"], ["#e9e2d6", "#f7f2ea", "#e9e2d6", "#fbf8f2"]] },
  pasos: [
    { n: "Planta", h: "La planta", p: "Unos 19 m²: una bancada junto a la ventana, la columna del horno en la esquina y la isla en el centro.", e: { ver: { 7: 0 }, lin: { 7: 0 } } },
    { n: "Medidas", h: "Las medidas", p: "4,09 × 4,62 m entre paredes. La isla mide 1,14 × 1,50 m y la mesa la alarga 1,25 m. Medidas tomadas en su modelo.", e: { caja: [-275, -243, 250, 275], ...VE(8, 7) } },
    { n: "Volumen", h: "Se levanta", p: "Las mismas piezas de su modelo de Revit, a su altura. La mesa se apoya en la isla.", e: { caja: [-243, -243, 224, 246], az: -42, el: 33, sube: 1, ...VE(0) } },
    { n: "Equipos", h: "Los equipos", p: "Cada pieza es una familia de catálogo, con su marca y su referencia.", nota: 1, e: { az: -36, el: 37, mate: 1 } },
    { n: "Bancada", h: "La bancada", p: "De frente: 3,78 m con el fregadero, los muebles altos y la ventana. Medidas tomadas en su modelo, en metros.", largo: 1.25, e: { caja: [-240, -243, 220, 246], alt: 268, pie: -48, az: -90, el: 0, ...VE(9, 3, 4, 7) } },
    { n: "Horno", h: "La columna", p: "Horno y microondas a 59 y 127 cm del suelo, dentro de una columna de 1,44 m. A la izquierda, la puerta.", largo: 1.25, e: { caja: [-262, -243, 256, 246], az: 0, ...VE(10, 3, 4, 7) } },
    { n: "Isla", h: "La isla", p: "La placa y su campana, y la mesa para cuatro bajo la lámpara. La encimera queda a 87 cm y la mesa, a 84.", largo: 1.25, e: { caja: [-140, -130, 20, 220], alt: 250, az: -90, ...VE(11, 0, 1, 2, 5) } },
    { n: "Conjunto", h: "El conjunto", p: "Catorce tipos de familia colocados en 19 m². Las fichas y los planos, debajo.", nota: 1, largo: 1.25, e: { caja: [-200, -243, 224, 210], alt: 239, pie: 0, az: -52, el: 27, ...VE(0) } }],
  etiquetas: [
    { paso: 3, at: [85, -155, 160], t: "Microondas", d: "Häfele ETNA 495.10.041" }, { paso: 3, at: [-66, -10, 196], t: "Campana", d: "Electrolux 90CIV", s: "i" }, { paso: 3, at: [-60, 5, 88], t: "Placa", d: "Electrolux CPE644RCC", s: "i" }, { paso: 3, at: [161, -16, 128], t: "Grifo", d: "Roca Mencía 5A7409CN0" }, { paso: 3, at: [-62, 128, 140], t: "Lámpara", d: "LuxCambra Absis" }, { paso: 3, at: [-20, 160, 76], t: "Sillas", d: "Lammhults Penne" }],
};
