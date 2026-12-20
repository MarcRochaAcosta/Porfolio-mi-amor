/* Las dos obras que se recorren como película: la cocina original de Noa, por partes, y la Casa Ejemplo, que se abre planta a planta. */
import { Cine, proyecta, esAlto } from "./cine.js?v=1";
import { maquetaPose } from "./recorrido.js?v=4";
import { HOUSE } from "./plano.js?v=7";
import { abreCasa } from "./casa360.js?v=3";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const cambia = (box, h, p) => { [["h2", h], ["p", p]].forEach(([s, t]) => { const n = $(s, box); n.textContent = t; n.classList.remove("swap"); void n.offsetWidth; n.classList.add("swap"); }); };

/* ---------- cocina: capítulos por fotograma y piezas del modelo de Revit (marcas y medidas, las del propio modelo) ---------- */
const CAPS = [[0, "La planta", "Todo empieza a línea: la isla, los muebles en L y los pasos entre ellos."], [13, "Los muros", "Suben las dos paredes, con la puerta y la ventana en su sitio."], [31, "El mobiliario", "Columna de horno, encimera, muebles altos y la isla con su mesa."], [55, "Las piezas", "Placa, campana, fregadero y grifo. Después, las sillas y la lámpara."], [80, "La luz", "Dos pantallas sobre la mesa y una tira bajo el mueble alto."], [101, "De noche", "Toca una pieza para verla de cerca."]];
export const PIEZAS = [
  { id: "isla", name: "Isla con mesa", at: [-0.62, 1.08, -0.1], specs: [["Isla", "114 × 150 cm, 87 cm de alto"], ["Mesa", "85 × 125 cm, apoyada en la isla"], ["Placa", "Electrolux de 60 cm"]] },
  { id: "sillas", name: "Sillas Penne", at: [-1.05, 0.72, 1.55], specs: [["Marca", "Lammhults"], ["Unidades", "4, con reposabrazos"], ["Medidas", "50 × 51 × 79 cm"]] },
  { id: "lampara", name: "Lámpara Absis", at: [-0.62, 1.64, 1.28], specs: [["Marca", "LuxCambra"], ["Tipo", "Colgante lineal de 2 pantallas"]] },
  { id: "campana", name: "Campana de isla", at: [-0.42, 2.05, -0.1], specs: [["Marca", "Electrolux"], ["Ancho", "90 cm"], ["Acabado", "Negro"]] },
  { id: "grifo", name: "Grifo Mencía", at: [1.6, 1.4, -0.16], specs: [["Marca", "Roca"], ["Caño", "Alto y giratorio"], ["Fregadero", "Doble cubeta, negro grafito"]] },
  { id: "cafetera", name: "Cafetera", at: [1.64, 1.32, -1.35], specs: [["Marca", "La Pavoni"], ["Sitio", "Bajo la tira de luz"]] },
];
const orbita = (t, az, el, r, f) => { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; return { t, f, p: [t[0] + r * Math.cos(e) * Math.sin(a), t[1] + r * Math.sin(e), t[2] + r * Math.cos(e) * Math.cos(a)] }; };
const FINAL = { h: [orbita([0, 1.1, 0.1], -40, 15, 8.6, 38), [-0.16, 0]], v: [orbita([0, 0.3, 0], -42, 18, 15.2, 44), [0, -0.05]] };   // cámara del último fotograma (dev/tools/peliculas.py)

export function initObras({ V, reduced, glideTo, abreFicha }) {
  const obras = {};
  const pausas = (c, l) => l.map((v) => () => c.el.offsetTop + v * c.H);   // dónde hay que dejar el scroll para cada parada

  /* ---------- cocina ---------- */
  { const el = $("#cocina"), txt = $(".cine__txt", el), pasos = $(".cine__pasos", el), pins = $(".pins", el); let k0 = -1;
    const c = (obras.cocina = new Cine(el, { nombre: "cocina", n: 113, V, reduced, mapa: [[0, 0], [0.25, 0], [4.8, 112], [5.6, 112]], pinta(f) {
      const k = CAPS.reduce((a, [g], i) => (f >= g ? i : a), 0); el.classList.toggle("is-noche", f > 102); el.classList.toggle("at-fin", f > 110.5); $("i", pasos).style.transform = `scaleX(${f / 112})`;
      if (k !== k0) { k0 = k; cambia(txt, CAPS[k][1], CAPS[k][2]); $$("button", pasos).forEach((b, i) => b.setAttribute("aria-current", i === k ? "step" : "false")); } } }));
    pasos.innerHTML = `<i></i>` + CAPS.map(([f, t], i) => `<button type="button" data-cap="${i}" style="--x:${(f / 112) * 100}%"><span>${t}</span></button>`).join("");
    c.paradas = pausas(c, CAPS.map(([f], i) => (i === 0 ? 0 : i === CAPS.length - 1 ? 5.2 : 0.25 + ((f + 8) / 112) * 4.55)));
    pasos.addEventListener("click", (e) => { const b = e.target.closest("[data-cap]"); if (b) glideTo(c.paradas[+b.dataset.cap]()); });
    pins.innerHTML = PIEZAS.map((p, i) => `<button type="button" class="pin" data-pieza="${p.id}" aria-label="Ver ${p.name}" style="--d:${i * 70}ms"><i></i><span>${p.name}</span></button>`).join("");
    c.coloca = () => { const [P, s] = FINAL[c.alto ? "v" : "h"], b = c.caja; $$(".pin", pins).forEach((n, i) => { const q = proyecta(P, PIEZAS[i].at, c.ar, s); n.px = b.x + q[0] * b.w; n.py = b.y + q[1] * b.h; n.style.transform = `translate(${n.px}px, ${n.py}px)`; }); };
    pins.addEventListener("click", (e) => { const n = e.target.closest("[data-pieza]"); if (n) abreFicha(n.dataset.pieza, n); });
  }

  /* ---------- casa: por fuera, planta alta, planta baja ---------- */
  { const el = $("#casa-ejemplo"), txt = $(".cine__txt", el), seg = $(".seg", el), fijas = $(".cine__fijas", el), dots = $(".cine__dots", el), luz = $(".luz input", el), HORAS = ["day", "set", "night"]; let lv = -1, t = 0;
    const NIV = [{ id: "x", f: 0, h: "Casa Ejemplo", p: "Una vivienda inventada de dos plantas. Baja y la casa se abre." }, { id: "u", f: 54, h: "Planta alta", p: "Entra en una estancia y mira a tu alrededor." }, { id: "g", f: 96, h: "Planta baja", p: "Entra en una estancia y mira a tu alrededor." }];
    const c = (obras.casa = new Cine(el, { nombre: "casa", n: 97, V, reduced, mapa: [[0, 0], [0.2, 0], [2.3, 54], [3, 54], [4.7, 96], [5.5, 96]], pinta(f) {
      const k = f < 30 ? 0 : f < 76 ? 1 : 2, en = k && Math.abs(f - NIV[k].f) < 0.6; if (k !== lv) { lv = k; cambia(txt, NIV[k].h, NIV[k].p); $$("button", seg).forEach((b, i) => b.setAttribute("aria-pressed", String(i === k))); el.classList.toggle("is-planta", !!k); if (k) monta(); }
      el.classList.toggle("at-planta", !!en); } }));
    c.paradas = pausas(c, [0, 2.65, 5.1]);
    const src = (h) => `assets/maqueta/${c.alto ? "v/" : ""}${NIV[lv].id}-${h}.webp${V}`;
    const enciende = () => { const im = $$("img", fijas); if (im[0]) { im[1].style.opacity = clamp(t * 2); im[2].style.opacity = clamp(t * 2 - 1); } luz.setAttribute("aria-valuetext", t < 0.25 ? "Día" : t < 0.75 ? "Atardecer" : "Noche"); };
    /* puntos de cada estancia sobre la planta; al pasar por encima, una muestra de lo que hay dentro */
    const monta = () => { fijas.innerHTML = HORAS.map((h) => `<img src="${src(h)}" alt="" decoding="async">`).join(""); $$("img", fijas).forEach((i) => i.decode().catch(() => {})); enciende(); const id = NIV[lv].id, P = maquetaPose(id, c.alto), y = id === "u" ? 2.8 : 0;
      dots.innerHTML = HOUSE.levels.find((l) => l.id === id).rooms.filter((r) => r.id !== "vestidor").map((r) => { const q = proyecta(P, [(r.x + r.w / 2) / 50, y + 0.4, (r.y + r.h / 2) / 50], c.alto ? 2 / 3 : 16 / 9); return `<button type="button" class="dot ${q[1] < 0.42 ? "abajo" : ""}" data-room="${r.id}" data-x="${q[0]}" data-y="${q[1]}" aria-label="Entrar en ${r.name.toLowerCase()}"><i></i><span><img src="assets/casa/${r.id}-day.webp${V}" alt="" loading="lazy">${r.name}</span></button>`; }).join(""); c.coloca(); };
    c.coloca = () => { const b = c.caja, w = c.alto ? (b.h * 2) / 3 : b.w, x = (c.W - w) / 2; Object.assign(fijas.style, { left: `${x}px`, top: `${b.y}px`, width: `${w}px`, height: `${b.h}px` }); $$(".dot", dots).forEach((d) => { d.style.left = `${clamp(x + d.dataset.x * w, 26, c.W - 26)}px`; d.style.top = `${Math.min(b.y + d.dataset.y * b.h, c.H - (c.alto ? 250 : 120))}px`; }); };
    c.cambio = () => { if (lv > 0) monta(); };
    luz.addEventListener("input", () => { t = luz.value / 100; enciende(); });
    seg.addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) glideTo(c.paradas[+b.dataset.k]()); });
    $("[data-abrir]", el).addEventListener("click", () => glideTo(c.paradas[1]()));
    dots.addEventListener("click", (e) => { const d = e.target.closest("[data-room]"); if (d) abreCasa(d.dataset.room, V, t > 0.5); });
  }
  return obras;
}
