/* Las dos obras que avanzan con el scroll: la cocina original de Noa y la Casa Ejemplo. Las dos se construyen igual, pieza a pieza y con la cámara quieta (fases.js);
   la casa, además, al terminarse se abre planta a planta (cine.js). */
import { Cine, proyecta } from "./cine.js?v=2";
import { Fases } from "./fases.js?v=2";
import COCINA from "./assets/fases/estados.js?v=2";
import CASA from "./assets/levanta/estados.js?v=1";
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
/* ---------- Casa Ejemplo: la obra por fuera (dev/tools/levanta.py) ---------- */
export const OBRA = [["Dibujo", "El dibujo", "La casa a línea, vista desde el camino, antes de mover un metro de tierra."], ["Solar", "El solar", "La casa se marca sobre el terreno, a tamaño real."], ["Cimientos", "Los cimientos", "Losa de hormigón, esperas de los pilares y material a pie de obra."],
  ["Estructura", "La estructura", "Pilares y forjados, planta a planta, con los puntales puestos."], ["Muros", "Los muros", "Ladrillo, hilada a hilada. Los huecos quedan abiertos."], ["Tejado", "El tejado", "La casa se cubre y llegan las ventanas."],
  ["Fachada", "La fachada", "Mortero de cal, contraventanas de roble y la puerta."], ["Jardín", "El jardín", "Césped, setos y buganvilla. Sigue bajando y la casa se abre."]];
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
    const MAPA = [[0, 0], [0.3, 0], [1.15, 1], [1.4, 1], [2.2, 2], [2.45, 2], [3.4, 3], [3.65, 3], [5.15, 4], [5.4, 4], [7.5, 5], [7.75, 5], [8.25, 6], [8.5, 6], [9.0, 7], [9.65, 7]];
    const c = (obras.cocina = new Fases(el, { dir: "assets/fases", n: N, mapa: MAPA, V, reduced, estados: COCINA, pinta(f) {
      const k = Math.min(N - 1, Math.ceil(f - 0.12)); el.classList.toggle("is-dibujo", f < 0.3); el.classList.toggle("is-noche", f > 5.5); el.classList.toggle("at-fin", f > N - 1.12);
      if (k !== k0) { k0 = k; cambia(txt, `${String(k + 1).padStart(2, "0")} / ${String(N).padStart(2, "0")}`, CAPS[k][1], CAPS[k][2]); } marca(bar, k, f / (N - 1)); } }));
    pasos(bar, CAPS.map((x) => x[0]), (i) => (i / (N - 1)) * 100);
    c.paradas = pausas(c, [0, 1.28, 2.33, 3.53, 5.28, 7.63, 8.38, 9.3]); c.nombres = CAPS.map((x) => x[0]);   // en medio de cada pausa del mapa
    bar.addEventListener("click", (e) => { const b = e.target.closest("[data-paso]"); if (b) glideTo(c.paradas[+b.dataset.paso]()); });
    pins.innerHTML = PIEZAS.map((p, i) => `<button type="button" class="pin" data-pieza="${p.id}" aria-label="Ver ${p.name}" style="--d:${i * 70}ms"><i></i><span>${p.name}</span></button>`).join("");
    c.coloca = () => { const P = CAM[c.alto ? "v" : "h"]; $$(".pin", pins).forEach((n, i) => { const at = PIEZAS[i].at; [n.px, n.py] = c.sitio(proyecta(P, at, c.ar), Math.hypot(...at.map((v, k) => v - P.p[k]))); n.style.transform = `translate(${n.px}px, ${n.py}px)`; }); };
    pins.addEventListener("click", (e) => { const n = e.target.closest("[data-pieza]"); if (n) abreFicha("cocina", n.dataset.pieza, n); });
  }

  /* ---------- casa: se levanta del dibujo al jardín y, acabada, se abre: planta alta y planta baja ----------
     Son dos motores en la misma sección: la obra (Fases) y, donde termina, la película (Cine). El último estado de una es el primer fotograma de la otra. */
  { const el = $(".cine--casa"), txt = $(".cine__txt", el), bar = $(".cine__pasos", el), fijas = $(".cine__fijas", el), dots = $(".cine__dots", el), luz = $(".luz input", el), HORAS = ["day", "set", "night"], M = OBRA.length, T = M + 2; let lv = 0, k0 = -1, t = 0;
    const NIV = [{ id: "x", f: 0 }, { id: "u", f: 54 }, { id: "g", f: 96 }], TX = [...OBRA, ["Alta", "Planta alta", "Entra en una estancia y mira a tu alrededor."], ["Baja", "Planta baja", "Entra en una estancia y mira a tu alrededor."]];
    const di = (k, fr) => { if (k !== k0) { k0 = k; cambia(txt, `${String(k + 1).padStart(2, "0")} / ${T}`, TX[k][1], TX[k][2]); } marca(bar, k, fr / (T - 1)); };
    let c = { enObra: true };
    const obra = new Fases(el, { dir: "assets/levanta", n: M, V, reduced, estados: CASA, cv: $(".cine__obra", el), plano: true, mapa: [[0, 0], [0.3, 0], [1.15, 1], [1.4, 1], [2.1, 2], [2.35, 2], [3.75, 3], [4.0, 3], [4.9, 4], [5.15, 4], [6.0, 5], [6.25, 5], [7.15, 6], [7.4, 6], [8.6, 7], [8.8, 7]],
      pinta(f) { if (!c.enObra) return; el.classList.toggle("is-dibujo", f < 0.3); el.classList.toggle("at-casa", f > M - 1.15); di(Math.min(M - 1, Math.ceil(f - 0.12)), f); } });
    const cine = new Cine(el, { nombre: "casa", n: 97, V: "?v=5", reduced, cv: $(".cine__film", el), desde: obra.largo, mapa: [[0, 0], [0.2, 0], [2.3, 54], [3, 54], [4.7, 96], [5.5, 96]], pinta(f) {
      if (c.enObra) return; const k = f < 30 ? 0 : f < 76 ? 1 : 2, en = k && Math.abs(f - NIV[k].f) < 0.6; if (k !== lv) { lv = k; el.classList.toggle("is-planta", !!k); if (k) monta(); }
      el.classList.remove("is-dibujo"); el.classList.toggle("at-casa", !k && f < 6); di(M - 1 + k, M - 1 + (f < 54 ? f / 54 : 1 + (f - 54) / 42)); el.classList.toggle("at-planta", !!en); } });
    c = obras.casa = { el, obra, cine, enObra: true,
      get H() { return cine.H; }, get W() { return cine.W; }, get caja() { return cine.caja; }, get alto() { return cine.alto; }, get y() { return -el.getBoundingClientRect().top; }, get cur() { return this.enObra ? obra.cur : M - 1 + cine.cur / 48; }, get goal() { return this.enObra ? obra.goal : M - 1 + cine.goal / 48; },
      url: (i) => cine.url(i), carga: (s) => (s === 8 ? Promise.all([obra.carga(8), cine.carga(8)]) : obra.carga(s).then(() => cine.carga(s))), medida() { obra.medida(); cine.medida(); }, formato() { const a = obra.formato(), b = cine.formato(); return a || b; },
      turno() {   // quién pinta: la obra hasta que está acabada; la película, hasta que vuelve a su primer fotograma
        const lim = obra.largo * this.H, o = this.enObra === false ? this.y < lim - 1 && cine.cur < 0.05 : this.y < lim - 1 || obra.cur < M - 1.002;
        if (o !== this.enObra) { this.enObra = o; el.classList.toggle("is-obra", o); obra.need = cine.need = true; if (o) { lv = 0; el.classList.remove("is-planta", "at-planta"); } } },
      salta() { obra.salta(); cine.salta(); this.enObra = this.y < obra.largo * this.H - 1; el.classList.toggle("is-obra", this.enObra); obra.need = cine.need = true; if (this.enObra) { lv = 0; el.classList.remove("is-planta", "at-planta"); } this.coloca(); },
      paso(dt) { this.turno(); if (this.enObra) { obra.paso(dt); if (this.y > (obra.largo - 1.6) * this.H) { cine.cerca(); if (cine.need) { cine.need = false; cine.dibuja(); } } } else cine.paso(dt); } };
    el.classList.add("is-obra"); pasos(bar, TX.map((x) => x[0]), (i) => (i / (T - 1)) * 100);
    c.paradas = pausas(c, [0, 1.28, 2.23, 3.88, 5.03, 6.13, 7.28, obra.largo - 0.05, obra.largo + 2.65, obra.largo + 5.1]); c.nombres = TX.map((x, i) => (i < M ? x[0] : x[1]));
    const src = (h) => `assets/maqueta/${c.alto ? "v/" : ""}${NIV[lv].id}-${h}.webp${V}`;
    const enciende = () => { const im = $$("img", fijas); if (im[0]) { im[1].style.opacity = clamp(t * 2); im[2].style.opacity = clamp(t * 2 - 1); } luz.setAttribute("aria-valuetext", t < 0.25 ? "Día" : t < 0.75 ? "Atardecer" : "Noche"); };
    /* puntos de cada estancia sobre la planta; al pasar por encima, una muestra de lo que hay dentro */
    const monta = () => { fijas.innerHTML = HORAS.map((h) => `<img src="${src(h)}" alt="" decoding="async">`).join(""); $$("img", fijas).forEach((i) => i.decode().catch(() => {})); enciende(); const id = NIV[lv].id, P = maquetaPose(id, c.alto), y = id === "u" ? 2.8 : 0;
      dots.innerHTML = HOUSE.levels.find((l) => l.id === id).rooms.filter((r) => r.id !== "vestidor").map((r) => { const q = proyecta(P, [(r.x + r.w / 2) / 50, y + 0.4, (r.y + r.h / 2) / 50], c.alto ? 2 / 3 : 16 / 9); return `<button type="button" class="dot ${q[1] < 0.42 ? "abajo" : ""}" data-room="${r.id}" data-x="${q[0]}" data-y="${q[1]}" aria-label="Entrar en ${r.name.toLowerCase()}"><i></i><span><img src="assets/casa/${r.id}-day.webp${V}" alt="" loading="lazy">${r.name}</span></button>`; }).join(""); c.coloca(); };
    c.coloca = () => { const b = c.caja, w = c.alto ? (b.h * 2) / 3 : b.w, x = (c.W - w) / 2; Object.assign(fijas.style, { left: `${x}px`, top: `${b.y}px`, width: `${w}px`, height: `${b.h}px` }); $$(".dot", dots).forEach((d) => { d.style.left = `${clamp(x + d.dataset.x * w, 26, c.W - 26)}px`; d.style.top = `${Math.min(b.y + d.dataset.y * b.h, c.H - (c.alto ? 260 : 150))}px`; }); };
    c.cambio = () => { if (lv > 0) monta(); };
    luz.addEventListener("input", () => { t = luz.value / 100; enciende(); });
    bar.addEventListener("click", (e) => { const b = e.target.closest("[data-paso]"); if (b) glideTo(c.paradas[+b.dataset.paso]()); });
    $("[data-abrir]", el).addEventListener("click", () => glideTo(c.paradas[M](), 2600));
    dots.addEventListener("click", (e) => { const d = e.target.closest("[data-room]"); if (d) abreCasa(d.dataset.room, V, t > 0.5); });
  }
  return obras;
}
