/* Cocina del piso Diagonal: el modelo de Revit de Noa. Planta, maqueta, alzados y medidas salen de sus piezas (dev/tools/planos.py cocina) y las imágenes, de la misma maqueta
   (dev/tools/dibujos.py cocina). No hay renders suyos de esta cocina: muebles, suelo y paredes van en papel, y solo tienen color las familias que lo llevan en su Revit. */
const PAPEL = ["#eee4d5", "#faf5ec"], P4 = [...PAPEL, ...PAPEL], NEGRO = [...PAPEL, "#2c2623", "#3b3430"];
const LEJOS = { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }, SIN = (...g) => ({ ...LEJOS, ...Object.fromEntries(g.map((k) => [k, 0])) }), COTA = (k) => Object.fromEntries([8, 9, 10, 11].map((g) => [g, g === k ? 1 : 0])), VE = (k, ...g) => ({ ver: SIN(...g), lin: { ...SIN(...g), ...COTA(k) } });
export const COCINA = {
  nota: "",
  fichas: [
    { id: "isla", name: "Isla con mesa", specs: [["Isla", "Con la placa de cocción"], ["Mesa", "Para cuatro, apoyada en la isla"]], ir: 2 },
    { id: "sillas", name: "Sillas", specs: [["Marca", "Lammhults"]], ir: 2 },
    { id: "lampara", name: "Lámpara", specs: [["Marca", "LuxCambra"], ["Tipo", "Colgante, de dos pantallas"]], ir: 2 },
    { id: "campana", name: "Campana de isla", specs: [["Marca", "Electrolux"]], ir: 2 },
    { id: "grifo", name: "Fregadero y grifo", specs: [["Fregadero", "hansgrohe"], ["Grifo", "Roca"]], ir: 2 },
    { id: "cafetera", name: "Cafetera", specs: [["Dónde", "En la bancada, bajo los muebles altos"]], ir: 2 }],
  sel: [["cocina-1-planta.webp", "La planta"], ["cocina-5-axonometria.webp", "El conjunto"], ["cocina-6-piso.svg", "La cocina en el piso"], ["cocina-2-alzado-bancada.webp", "La bancada"], ["cocina-3-alzado-horno.webp", "El horno"], ["cocina-4-alzado-isla.webp", "La isla"]],
  laminas: [
    { t: "Vistas del modelo", n: "Dibujadas desde el modelo de Revit.", l: [["cocina-1-planta.webp", "Planta", "Con la isla, la mesa y la bancada"], ["cocina-2-alzado-bancada.webp", "Alzado de la bancada", "Fregadero, muebles altos y ventana"], ["cocina-3-alzado-horno.webp", "Alzado del horno", "Columna, microondas y puerta"], ["cocina-4-alzado-isla.webp", "Isla y mesa", "Campana, lámpara y sillas"], ["cocina-5-axonometria.webp", "Axonometría", "Todas las piezas a línea"]] },
    { t: "El piso", n: "Hecho en equipo, a 1:50. En color, la zona de la cocina.", l: [["cocina-6-piso.svg", "Elementos constructivos", "Lámina CO 1 · 1:50"], ["cocina-7-piso-electricidad.svg", "Electricidad e iluminación", "Lámina CO 2 · 1:50"], ["cocina-8-cocina-en-el-piso.svg", "La cocina en el piso", "Ampliación de la CO 2"]] }],
  maqueta: { datos: "cocina", caja: [-243, -243, 224, 246], alt: 239, tintas: { 0: ["#2a2420", 1.25], 1: ["#5d5248", 0.9], 2: ["#3b3026", 1], 3: ["#3b3026", 1], 4: ["#3b3026", 0.9], 5: ["#3b3026", 0.9], 6: ["#8b7e70", 0.8], 7: ["#3b3026", 0.9], 8: ["#b8664a", 1], 9: ["#b8664a", 1], 10: ["#b8664a", 1], 11: ["#b8664a", 1] },
    /* muro · mueble · columna · encimera · mesa y puerta · madera de las sillas · negro de catálogo · horno y microondas · suelo · vidrio · lo demás */
    mats: [["#f1e8da", "#4a3f37", "#f1e8da", "#4a3f37"], P4, P4, P4, ["#e7dccb", "#f3eadc", "#e7dccb", "#f3eadc"], ["#e7d5c8", "#efdfd3", "#8a5a3e", "#a06d4d"], NEGRO, NEGRO, ["#d9cdba", "#e8decf", "#d9cdba", "#e8decf"], ["#dfe3dc", "#eceee7", "#dfe3dc", "#eceee7"], ["#e9e2d6", "#f7f2ea", "#e9e2d6", "#fbf8f2"]] },
  pasos: [
    { n: "Planta", h: "La planta", p: "La bancada junto a la ventana y la isla en el centro.", e: { ver: { 7: 0 }, lin: { 7: 0 } } },
    { n: "Volumen", h: "Se levanta", p: "Las piezas del modelo, a su altura.", e: { caja: [-243, -243, 224, 246], az: -42, el: 33, sube: 1, ...VE(0) } },
    { n: "Equipos", h: "Los equipos", p: "Cada cosa en su sitio.", e: { az: -36, el: 37, mate: 1 } },
    { n: "Bancada", h: "La bancada", p: "De frente, con el fregadero y la ventana.", largo: 1.25, e: { caja: [-240, -243, 220, 246], alt: 243, pie: -24, az: -90, el: 0, ...VE(0, 3, 4, 7) } },
    { n: "Isla", h: "La isla", p: "La placa bajo la campana y la mesa bajo la lámpara.", largo: 1.25, e: { caja: [-140, -130, 20, 220], alt: 243, ...VE(0, 0, 1, 2, 5) } },
    { n: "Conjunto", h: "El conjunto", p: "La cocina entera.", largo: 1.25, e: { caja: [-200, -243, 224, 210], alt: 239, pie: 0, az: -52, el: 27, ...VE(0) } }],
  etiquetas: [
    { paso: 2, at: [85, -155, 160], t: "Microondas" }, { paso: 2, at: [-66, -10, 196], t: "Campana", s: "i" }, { paso: 2, at: [-60, 5, 88], t: "Placa", s: "i" }, { paso: 2, at: [161, -16, 128], t: "Fregadero" }, { paso: 2, at: [-62, 128, 140], t: "Lámpara" }, { paso: 2, at: [-20, 160, 76], t: "Sillas" }],
};
