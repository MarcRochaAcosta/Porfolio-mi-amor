/* Las dos obras que avanzan con el scroll: la cocina original de Noa, fase a fase con la cámara quieta (fases.js), y la Casa Ejemplo, que se abre planta a planta (cine.js). */
import { Cine, proyecta } from "./cine.js?v=1";
import { Fases } from "./fases.js?v=1";
import { maquetaPose } from "./recorrido.js?v=4";
import { HOUSE } from "./plano.js?v=7";
import { abreCasa } from "./casa360.js?v=3";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const cambia = (box, n, h, p) => { [[".cine__n", n], ["h3", h], ["h3 + p", p]].forEach(([s, t]) => { const e = $(s, box); e.textContent = t; e.classList.remove("swap"); void e.offsetWidth; e.classList.add("swap"); }); };
const pasos = (box, nombres, x) => { box.innerHTML = `<i></i>` + nombres.map((t, i) => `<button type="button" data-paso="${i}" style="--x:${x(i)}%"><span>${t}</span></button>`).join(""); };
const marca = (box, k, f) => { $$("button", box).forEach((b, i) => b.setAttribute("aria-current", i === k ? "step" : "false")); $("i", box).style.transform = `scaleX(${f})`; };

/* ---------- cocina: una foto por fase (dev/tools/obra.py); marcas y medidas, las del propio modelo de Revit ---------- */
export const CAPS = [["Dibujo", "El dibujo", "Todo empieza a línea: la cocina entera dibujada antes de poner un solo ladrillo."], ["Obra", "La obra", "Tabiques de ladrillo, solera de hormigón y el sol entrando por el hueco de la ventana."],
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

export function initObras({ V, reduced, glideTo, abreFicha }) {
  const obras = {};
  const pausas = (c, l) => l.map((v) => () => c.el.offsetTop + v * c.H);   // dónde hay que dejar el scroll para cada parada

  /* ---------- cocina: del dibujo a la noche ---------- */
  { const el = $(".cine--cocina"), txt = $(".cine__txt", el), bar = $(".cine__pasos", el), pins = $(".pins", el), N = CAPS.length; let k0 = -1;
    const MAPA = [[0, 0], [0.3, 0], [1.05, 1], [1.3, 1], [2.0, 2], [2.25, 2], [3.15, 3], [3.4, 3], [4.2, 4], [4.45, 4], [5.25, 5], [5.5, 5], [6.0, 6], [6.25, 6], [6.75, 7], [7.4, 7]];
    const c = (obras.cocina = new Fases(el, { dir: "assets/fases", n: N, mapa: MAPA, V, reduced, pasos: { 1: { brillo: 1.2, suave: 0.04 }, 2: { brillo: 0.5 }, 3: { suave: 0.01, brillo: 0.6 }, 4: { suave: 0.014, brillo: 0.6 }, 5: { suave: 0.014, brillo: 0.6 }, 6: { fundido: 1 }, 7: { fundido: 1 } }, pinta(f) {
      const k = Math.min(N - 1, Math.round(f - 0.15)); el.classList.toggle("is-dibujo", f < 0.5); el.classList.toggle("is-noche", f > 6.5); el.classList.toggle("at-fin", f > N - 1.12);
      if (k !== k0) { k0 = k; cambia(txt, `${String(k + 1).padStart(2, "0")} / ${String(N).padStart(2, "0")}`, CAPS[k][1], CAPS[k][2]); } marca(bar, k, f / (N - 1)); } }));
    pasos(bar, CAPS.map((x) => x[0]), (i) => (i / (N - 1)) * 100);
    c.paradas = pausas(c, [0, 1.15, 2.1, 3.25, 4.3, 5.35, 6.1, 7.05]); c.nombres = CAPS.map((x) => x[0]);   // en medio de cada pausa del mapa
    bar.addEventListener("click", (e) => { const b = e.target.closest("[data-paso]"); if (b) glideTo(c.paradas[+b.dataset.paso]()); });
    pins.innerHTML = PIEZAS.map((p, i) => `<button type="button" class="pin" data-pieza="${p.id}" aria-label="Ver ${p.name}" style="--d:${i * 70}ms"><i></i><span>${p.name}</span></button>`).join("");
    c.coloca = () => { const P = CAM[c.alto ? "v" : "h"], b = c.caja, z = 1.035; $$(".pin", pins).forEach((n, i) => { const q = proyecta(P, PIEZAS[i].at, c.ar).map((v) => 0.5 + (v - 0.5) * z); n.px = b.x + q[0] * b.w; n.py = b.y + q[1] * b.h; n.style.transform = `translate(${n.px}px, ${n.py}px)`; }); };
    pins.addEventListener("click", (e) => { const n = e.target.closest("[data-pieza]"); if (n) abreFicha("cocina", n.dataset.pieza, n); });
  }

  /* ---------- casa: por fuera, planta alta, planta baja ---------- */
  { const el = $(".cine--casa"), txt = $(".cine__txt", el), bar = $(".cine__pasos", el), fijas = $(".cine__fijas", el), dots = $(".cine__dots", el), luz = $(".luz input", el), HORAS = ["day", "set", "night"]; let lv = -1, t = 0;
    const NIV = [{ id: "x", f: 0, n: "Fuera", h: "Por fuera", p: "Dos plantas, fachada de cal y jardín. Baja y la casa se abre." }, { id: "u", f: 54, n: "Planta alta", h: "Planta alta", p: "Entra en una estancia y mira a tu alrededor." }, { id: "g", f: 96, n: "Planta baja", h: "Planta baja", p: "Entra en una estancia y mira a tu alrededor." }];
    const c = (obras.casa = new Cine(el, { nombre: "casa", n: 97, V, reduced, mapa: [[0, 0], [0.2, 0], [2.3, 54], [3, 54], [4.7, 96], [5.5, 96]], pinta(f) {
      const k = f < 30 ? 0 : f < 76 ? 1 : 2, en = k && Math.abs(f - NIV[k].f) < 0.6; if (k !== lv) { lv = k; cambia(txt, `${String(k + 1).padStart(2, "0")} / 03`, NIV[k].h, NIV[k].p); el.classList.toggle("is-planta", !!k); if (k) monta(); }
      marca(bar, k, f / 96); el.classList.toggle("at-planta", !!en); } }));
    pasos(bar, NIV.map((x) => x.n), (i) => (NIV[i].f / 96) * 100);
    c.paradas = pausas(c, [0, 2.65, 5.1]); c.nombres = NIV.map((x) => x.n);
    const src = (h) => `assets/maqueta/${c.alto ? "v/" : ""}${NIV[lv].id}-${h}.webp${V}`;
    const enciende = () => { const im = $$("img", fijas); if (im[0]) { im[1].style.opacity = clamp(t * 2); im[2].style.opacity = clamp(t * 2 - 1); } luz.setAttribute("aria-valuetext", t < 0.25 ? "Día" : t < 0.75 ? "Atardecer" : "Noche"); };
    /* puntos de cada estancia sobre la planta; al pasar por encima, una muestra de lo que hay dentro */
    const monta = () => { fijas.innerHTML = HORAS.map((h) => `<img src="${src(h)}" alt="" decoding="async">`).join(""); $$("img", fijas).forEach((i) => i.decode().catch(() => {})); enciende(); const id = NIV[lv].id, P = maquetaPose(id, c.alto), y = id === "u" ? 2.8 : 0;
      dots.innerHTML = HOUSE.levels.find((l) => l.id === id).rooms.filter((r) => r.id !== "vestidor").map((r) => { const q = proyecta(P, [(r.x + r.w / 2) / 50, y + 0.4, (r.y + r.h / 2) / 50], c.alto ? 2 / 3 : 16 / 9); return `<button type="button" class="dot ${q[1] < 0.42 ? "abajo" : ""}" data-room="${r.id}" data-x="${q[0]}" data-y="${q[1]}" aria-label="Entrar en ${r.name.toLowerCase()}"><i></i><span><img src="assets/casa/${r.id}-day.webp${V}" alt="" loading="lazy">${r.name}</span></button>`; }).join(""); c.coloca(); };
    c.coloca = () => { const b = c.caja, w = c.alto ? (b.h * 2) / 3 : b.w, x = (c.W - w) / 2; Object.assign(fijas.style, { left: `${x}px`, top: `${b.y}px`, width: `${w}px`, height: `${b.h}px` }); $$(".dot", dots).forEach((d) => { d.style.left = `${clamp(x + d.dataset.x * w, 26, c.W - 26)}px`; d.style.top = `${Math.min(b.y + d.dataset.y * b.h, c.H - (c.alto ? 260 : 150))}px`; }); };
    c.cambio = () => { if (lv > 0) monta(); };
    luz.addEventListener("input", () => { t = luz.value / 100; enciende(); });
    bar.addEventListener("click", (e) => { const b = e.target.closest("[data-paso]"); if (b) glideTo(c.paradas[+b.dataset.paso]()); });
    $("[data-abrir]", el).addEventListener("click", () => glideTo(c.paradas[1]()));
    dots.addEventListener("click", (e) => { const d = e.target.closest("[data-room]"); if (d) abreCasa(d.dataset.room, V, t > 0.5); });
  }
  return obras;
}
