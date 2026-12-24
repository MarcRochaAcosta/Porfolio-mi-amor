/* Cocina del piso Diagonal: el modelo de Revit de Noa, del dibujo a la noche, con la cámara quieta (fases.js). Una foto por fase (dev/tools/obra.py); marcas y medidas, las del modelo. */
import { Fases } from "./fases.js?v=4";
import { cambia, pasos, marca, dos } from "./escena.js?v=1";
import COCINA from "./assets/fases/estados.js?v=2";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const CAPS = [["Dibujo", "El dibujo", "Todo empieza a línea: la cocina entera dibujada antes de poner un solo ladrillo."], ["Obra", "La obra", "Tabiques de ladrillo, solera de hormigón y el sol entrando por el hueco de la ventana."],
  ["Paredes", "Paredes y techo", "Yeso y pintura en blanco cálido, pared a pared. Se coloca la ventana."], ["Suelo", "El suelo", "Parquet, fila a fila, como dice su modelo. Después, la puerta y los enchufes."],
  ["Muebles", "Los muebles", "Columna de horno, una bancada de 3,8 m bajo la ventana, muebles altos y la isla."], ["Piezas", "Las piezas", "Placa, campana, fregadero y grifo. La mesa y cuatro sillas Penne de Lammhults."],
  ["Tarde", "La tarde", "Se encienden las dos pantallas Absis y la tira de luz bajo los muebles altos."], ["Noche", "De noche", "Toca una pieza para verla de cerca."]];
export const PIEZAS = [
  { id: "isla", name: "Isla con mesa", at: [-0.62, 1.08, -0.1], specs: [["Isla", "114 × 150 cm, 87 cm de alto"], ["Mesa", "85 × 125 cm, apoyada en la isla"], ["Placa", "Electrolux de 60 cm"]] },
  { id: "sillas", name: "Sillas Penne", at: [-1.05, 0.72, 1.55], specs: [["Marca", "Lammhults"], ["Unidades", "4, con reposabrazos"], ["Medidas", "50 × 51 × 79 cm"]] },
  { id: "lampara", name: "Lámpara Absis", at: [-0.62, 1.64, 1.28], specs: [["Marca", "LuxCambra"], ["Tipo", "Colgante lineal de 2 pantallas"]] },
  { id: "campana", name: "Campana de isla", at: [-0.42, 2.05, -0.1], specs: [["Marca", "Electrolux"], ["Ancho", "90 cm"], ["Acabado", "Negro"]] },
  { id: "grifo", name: "Grifo Mencía", at: [1.6, 1.24, -0.16], specs: [["Marca", "Roca"], ["Caño", "Alto y giratorio"], ["Fregadero", "Doble cubeta, negro grafito"]] },
  { id: "cafetera", name: "Cafetera", at: [1.64, 1.2, -1.35], specs: [["Marca", "La Pavoni"], ["Sitio", "Bajo la tira de luz"]] },
];
const CAM = { h: { p: [-3.15, 1.78, 3.55], t: [0.75, 1.0, -0.95], f: 39 }, v: { p: [-2.7, 1.72, 3.2], t: [0.15, 0.95, -0.9], f: 70 } };   // las de dev/tools/obra.py
/* dónde cae en la imagen (0–1) un punto en metros, con la cámara {p, t, f} */
export function proyecta({ p, t, f }, at, ar) { const sub = (a, b) => a.map((v, i) => v - b[i]), cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], u = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], w = u(sub(t, p)), r = u(cr(w, [0, 1, 0])), k = cr(r, w), q = sub(at, p), z = d(q, w), h = Math.tan((f * Math.PI) / 360); return [0.5 + d(q, r) / z / h / ar / 2, 0.5 - d(q, k) / z / h / 2]; }

export function initCocina({ V, reduced, glideTo, abreFicha }) {
  const el = $(".cine--cocina"), txt = $(".cine__txt", el), bar = $(".cine__pasos", el), pins = $(".pins", el), N = CAPS.length; let k0 = -1;
  const MAPA = [[0, 0], [0.3, 0], [1.15, 1], [1.4, 1], [2.2, 2], [2.45, 2], [3.4, 3], [3.65, 3], [5.15, 4], [5.4, 4], [7.5, 5], [7.75, 5], [8.25, 6], [8.5, 6], [9.0, 7], [9.65, 7]];
  const c = new Fases(el, { dir: "assets/fases", n: N, mapa: MAPA, V, reduced, estados: COCINA, pinta(f) {
    const k = Math.min(N - 1, Math.ceil(f - 0.12)); el.classList.toggle("is-dibujo", f < 0.3); el.classList.toggle("is-noche", f > 5.5); el.classList.toggle("at-fin", f > N - 1.12);
    if (k !== k0) { k0 = k; cambia(txt, `${dos(k + 1)} / ${dos(N)}`, CAPS[k][1], CAPS[k][2]); } marca(bar, k, f / (N - 1)); } });
  pasos(bar, (c.nombres = CAPS.map((x) => x[0]))); c.paradas = [0, 1.28, 2.33, 3.53, 5.28, 7.63, 8.38, 9.3].map((v) => () => c.el.offsetTop + v * c.H);   // en medio de cada pausa del mapa
  bar.addEventListener("click", (e) => { const b = e.target.closest("[data-paso]"); if (b) glideTo(c.paradas[+b.dataset.paso]()); });
  pins.innerHTML = PIEZAS.map((p, i) => `<button type="button" class="pin" data-pieza="${p.id}" aria-label="Ver ${p.name}" style="--d:${i * 70}ms"><i></i><span>${p.name}</span></button>`).join("");
  c.coloca = () => { const P = CAM[c.alto ? "v" : "h"]; $$(".pin", pins).forEach((n, i) => { const at = PIEZAS[i].at; [n.px, n.py] = c.sitio(proyecta(P, at, c.ar), Math.hypot(...at.map((v, k) => v - P.p[k]))); n.style.transform = `translate(${n.px}px, ${n.py}px)`; }); };
  pins.addEventListener("click", (e) => { const n = e.target.closest("[data-pieza]"); if (n) abreFicha("cocina", n.dataset.pieza, n); });
  return c;
}
