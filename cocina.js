/* Cocina del piso Diagonal: el modelo de Revit de Noa. Planta, maqueta y alzado salen de sus piezas (dev/tools/planos.py cocina); después, la obra pieza a pieza
   dentro del marco de los renders (fases.js; una foto por llegada, dev/tools/obra.py). La forma es suya; acabados y luz, recreados. */
import { Fases } from "./fases.js?v=5";
import ESTADOS from "./assets/fases/estados.js?v=2";

const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const PIEZAS = [
  { id: "isla", name: "Isla con mesa", at: [-0.62, 1.08, -0.1], specs: [["Isla", "114 × 150 cm, 87 cm de alto"], ["Mesa", "85 × 125 cm, apoyada en la isla"], ["Placa", "Electrolux CPE644RCC, 60 cm"]] },
  { id: "sillas", name: "Sillas Penne", at: [-1.05, 0.72, 1.55], specs: [["Marca", "Lammhults"], ["Unidades", "4, con reposabrazos"], ["Medidas", "50 × 51 × 79 cm"]] },
  { id: "lampara", name: "Lámpara Absis", at: [-0.62, 1.64, 1.28], specs: [["Modelo", "LuxCambra Absis Linear 2 Large"], ["Tipo", "Colgante lineal de 2 pantallas"]] },
  { id: "campana", name: "Campana de isla", at: [-0.42, 2.05, -0.1], specs: [["Modelo", "Electrolux Pro Series, 90CIV"], ["Ancho", "90 cm"], ["Acabado", "Negro"]] },
  { id: "grifo", name: "Grifo Mencía", at: [1.6, 1.24, -0.16], specs: [["Modelo", "Roca Mencía 5A7409CN0"], ["Caño", "Giratorio, apertura en frío"], ["Fregadero", "hansgrohe S510-F635, negro grafito"]] },
  { id: "cafetera", name: "Cafetera", at: [1.64, 1.2, -1.35], specs: [["Marca", "La Pavoni"], ["Sitio", "Bajo la tira de luz"]] },
];
/* ficha técnica: las familias colocadas en su modelo, con su referencia (dev/models/restaurante.fbx y ULTIMO CUINA INDV.rvt) */
const TEC = [
  { t: "Equipamiento", n: "Familias colocadas en su modelo de Revit, con su referencia.", c: ["Elemento", "Modelo", "Referencia", "Uds."], f: [
    ["Horno", "Häfele Sense Series", "495.10.035", "1"], ["Microondas", "Häfele ETNA", "495.10.041", "1"], ["Placa", "Electrolux vitrocerámica, 60 cm", "CPE644RCC", "1"], ["Campana", "Electrolux Pro Series de isla, 90 cm", "90CIV", "1"], ["Fregadero", "hansgrohe S510-F635, cubetas 18/45 cm", "43315170", "1"], ["Grifo", "Roca Mencía, caño giratorio, apertura en frío", "5A7409CN0", "1"],
    ["Sillas", "Lammhults Penne, con reposabrazos", "Penne Armchair", "4"], ["Lámpara", "LuxCambra Absis", "Linear 2 Large", "1"], ["Tira de luz", "Empotrada, 1,20 m", "", "3"], ["Cafetera", "La Pavoni", "", "1"], ["Bases de enchufe", "Simon 82 Detail, schuko 16 A", "75432", "8"], ["Base en placa de 4", "Simon 27 Play, schuko 16 A", "27432", "1"], ["Ventana", "Gealan S9000, oscilobatiente con fijo inferior", "0,80 × 2,20 m", "1"], ["Puerta", "De una hoja", "0,90 × 2,10 m", "1"]] },
  { t: "Materiales del modelo", n: "Los que ella asignó en Revit. Las imágenes de esta página usan acabados recreados, no estos.", c: ["Código", "Descripción"], f: [["M01", "Tablero de partículas revestido con melamina"], ["M03", "Madera maciza con acabado protector"], ["M04", "Vidrio lacado negro brillante"], ["M05", "Revestimiento cerámico de baja absorción de agua"], ["M07", "Material metálico macizo o chapado"]] },
  { t: "Medidas", n: "Medidas sobre su modelo.", f: [["Superficie", "Unos 19 m²"], ["Isla", "114 × 150 × 87 cm"], ["Mesa", "85 × 125 cm"], ["Bancada", "3,8 m"], ["Suelo", "Parquet, 32 cm de espesor total"]] },
];
const CAM = { p: [-3.15, 1.78, 3.55], t: [0.75, 1.0, -0.95], f: 39 };   // las de dev/tools/obra.py
/* dónde cae en la imagen (0–1) un punto en metros, con la cámara {p, t, f} */
export function proyecta({ p, t, f }, at, ar) { const sub = (a, b) => a.map((v, i) => v - b[i]), cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], u = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], w = u(sub(t, p)), r = u(cr(w, [0, 1, 0])), k = cr(r, w), q = sub(at, p), z = d(q, w), h = Math.tan((f * Math.PI) / 360); return [0.5 + d(q, r) / z / h / ar / 2, 0.5 - d(q, k) / z / h / 2]; }

/* la obra dentro del marco: escena.js dice en qué fase va (0 dibujo … 7 noche); al final, las piezas se pueden tocar */
function obra(el, marco, V, abre) {
  const pins = marco.querySelector(".pins"), c = new Fases(el, { dir: "assets/fases", n: 8, mapa: [[0, 0], [1, 7]], V: "?v=7", reduced: matchMedia("(prefers-reduced-motion: reduce)").matches, estados: ESTADOS, cv: marco.querySelector("canvas"), marco: true, pinta: (f) => marco.classList.toggle("at-fin", f > 6.88) });
  pins.innerHTML = PIEZAS.map((p, i) => `<button type="button" class="pin" data-pieza="${p.id}" aria-label="Ver ${p.name}" style="--d:${i * 70}ms"><i></i><span>${p.name}</span></button>`).join("");
  c.coloca = () => $$(".pin", pins).forEach((n, i) => { const at = PIEZAS[i].at, [x, y] = c.sitio(proyecta(CAM, at, 16 / 9), Math.hypot(...at.map((v, k) => v - CAM.p[k]))); n.style.transform = `translate(${x}px, ${y}px)`; });
  return c;
}
const PAPEL = ["#eee4d5", "#faf5ec"], IMG = ["", 1920, 1080], VISTA = [-315, 355, 41], F = (fase, o) => ({ img: IMG, vista: VISTA, fase, ...o });
export const COCINA = {
  nota: "Acabados y luz recreados", obra, fichas: PIEZAS, tec: TEC,
  maqueta: { datos: "cocina", caja: [-243, -243, 224, 246], alt: 239, tintas: { 0: ["#2a2420", 1.25], 1: ["#5d5248", 0.9], 2: ["#3b3026", 1], 3: ["#3b3026", 1], 4: ["#3b3026", 0.9], 5: ["#3b3026", 0.9], 6: ["#8b7e70", 0.8], 7: ["#3b3026", 0.9], 9: ["#b8664a", 1] },
    mats: [["#f1e8da", "#4a3f37", "#f1e8da", "#4a3f37"], [...PAPEL, "#6f7f5a", "#82936b"], [...PAPEL, "#ece2d2", "#f5eee2"], [...PAPEL, "#eae4da", "#f6f2ea"], ["#e7dccb", "#f3eadc", "#c1935f", "#d6ad7a"], ["#e7d5c8", "#efdfd3", "#b4573a", "#c4694a"], ["#d8cdbd", "#e6ddcf", "#2c2623", "#3b3430"], ["#ddd8ce", "#ece8df", "#aaa59b", "#c4bfb5"], ["#d9cdba", "#e8decf", "#94643f", "#b98a5c"], ["#dfe3dc", "#eceee7", "#a9c4c6", "#c2d8d8"], ["#e9e2d6", "#f7f2ea", "#e9e2d6", "#fbf8f2"]] },
  pasos: [
    { n: "Planta", h: "La planta", p: "Unos 19 m²: una bancada junto a la ventana, la columna del horno en la esquina y la isla en el centro.", e: { ver: { 7: 0 }, lin: { 7: 0 } } },
    { n: "Volumen", h: "Se levanta", p: "Las mismas piezas de su modelo de Revit, a su altura. La mesa se apoya en la isla.", e: { az: -42, el: 33, sube: 1, ver: { 7: 1 }, lin: { 7: 1 } } },
    { n: "Equipos", h: "Los equipos", p: "Cada pieza es una familia de catálogo, con su marca y su referencia.", nota: 1, e: { az: -36, el: 37, mate: 1 } },
    { n: "Alzado", h: "El alzado", p: "La bancada, de frente: 3,78 m con el fregadero y la ventana. Medidas tomadas en su modelo, en metros.", largo: 1.25, e: { caja: [-240, -243, 220, 246], alt: 268, pie: -48, az: -90, el: 0, ver: { 3: 0, 4: 0, 7: 0 }, lin: { 3: 0, 4: 0, 7: 0, 9: 1 } } },
    F(0, { n: "Dibujo", h: "El dibujo", p: "La cocina a línea, antes de poner un solo ladrillo.", e: { caja: [-330, -243, 224, 370], alt: 239, pie: 0, az: 0, el: 90, mate: 0, ver: { 3: 1, 4: 1 }, lin: { 3: 1, 4: 1, 9: 0 } } }),
    F(1, { n: "Obra", h: "La obra", p: "Tabiques de ladrillo, solera de hormigón y el hueco de la ventana.", largo: 1.1 }),
    F(3, { n: "Suelo", h: "Paredes y suelo", p: "Yeso y pintura; después, el parquet, fila a fila.", largo: 1.9 }),
    F(4, { n: "Muebles", h: "Los muebles", p: "Llegan la columna de horno, la bancada, los muebles altos y la isla.", largo: 1.7 }),
    F(5, { n: "Piezas", h: "Las piezas", p: "Placa, campana, fregadero y grifo. La mesa y cuatro sillas Penne de Lammhults.", largo: 2.2 }),
    F(7, { n: "Noche", h: "De noche", p: "Con las dos pantallas Absis y la tira de luz. Toca una pieza para ver su ficha.", largo: 1.3 })],
  etiquetas: [
    { paso: 2, at: [110, -150, 236], t: "Horno", d: "Häfele 495.10.035" }, { paso: 2, at: [-66, -10, 196], t: "Campana", d: "Electrolux 90CIV", s: "i" }, { paso: 2, at: [-60, 5, 88], t: "Placa", d: "Electrolux CPE644RCC", s: "i" }, { paso: 2, at: [161, -16, 128], t: "Grifo", d: "Roca Mencía 5A7409CN0" }, { paso: 2, at: [-62, 128, 140], t: "Lámpara", d: "LuxCambra Absis" }, { paso: 2, at: [-20, 160, 76], t: "Sillas", d: "Lammhults Penne" }],
};
