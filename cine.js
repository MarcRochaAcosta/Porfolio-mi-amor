/* Cine: una película renderizada (assets/cine) que avanza con el scroll dentro de una sección anclada.
   Entre fotogramas la imagen se desplaza por su mapa de movimiento (visor.js); la posición sigue al scroll con un muelle.
   mapa = [[alturas de pantalla, fotograma], …]: los tramos con el mismo fotograma son pausas. */
import { Visor, mapaBits, pide } from "./visor.js?v=2";

const pad = (n) => String(n).padStart(3, "0"), ease = (t) => t * t * (3 - 2 * t);
export const esAlto = () => innerWidth / innerHeight < 0.8;       // pantalla vertical: tiene su propia película

export class Cine {
  constructor(el, { nombre, n, mapa, V, reduced, pinta = () => {} }) {
    Object.assign(this, { el, nombre, n, mapa, V, reduced, pinta }); this.cv = el.querySelector("canvas"); this.pin = el.querySelector(".cine__pin");
    this.visor = new Visor(this.cv); this.ctx = this.visor.ok ? null : this.cv.getContext("2d", { alpha: false });
    this.cur = this.vel = this.goal = 0; this.need = true; this.vuelta = 0; this.formato();
  }
  formato() {   // dos juegos: horizontal 16:9 y vertical 1:2
    const alto = esAlto(); if (alto === this.alto) return false; this.alto = alto; this.ar = alto ? 0.5 : 16 / 9; this.dir = `assets/cine/${this.nombre}/${alto ? "v/" : ""}`;
    this.id = (this.id || 0) + 1; (this.bits || []).forEach((b) => b.close()); this.bits = new Map(); this.pidiendo = new Set(); this.datos = new Array(this.n).fill(null); this.fase = 0; this.tareas = {}; if (this.visor.ok) { this.visor.vacia(); this.visor.setFlujo(null); } this.need = true; return true;
  }
  url(i) { return `${this.dir}f${pad(i)}.webp${this.V}`; }
  /* descarga por pasadas: primero uno de cada 8, después uno de cada 2 y después todos; carga(8) solo hace la primera */
  carga(salto = 1) {
    if (this.tareas[salto]) return this.tareas[salto]; const id = this.id, antes = salto === 8 ? Promise.resolve() : this.carga(salto === 2 ? 8 : 2);
    if (salto === 2 && this.visor.ok) Promise.all([pide(`${this.dir}flujo.json${this.V}`).then((r) => r.json()), mapaBits(`${this.dir}flujo.webp${this.V}`)]).then(([m, im]) => { if (id === this.id) { this.visor.setFlujo(im, m); this.need = true; } im.close(); }).catch(() => {});
    return (this.tareas[salto] = antes.then(async () => { const cola = [...Array(this.n).keys()].filter((i) => (i % salto === 0 || i === this.n - 1) && !this.datos[i]); let k = 0;
      const obrero = async () => { while (k < cola.length && id === this.id) { const i = cola[k++], b = await pide(this.url(i)).then((r) => (r.ok ? r.blob() : null)).catch(() => null); if (id === this.id) this.datos[i] = b; } }; await Promise.all(Array.from({ length: 6 }, obrero)); if (salto === 1 && id === this.id) this.el.classList.add("is-full"); }));
  }
  cerca() {   // descodifica fuera del hilo principal solo lo que está cerca, más lejos hacia donde se avanza
    const c = Math.round(this.cur), atras = this.vel < -0.5, a = atras ? 8 : 22, b = atras ? 22 : 8, id = this.id, R = [];
    for (let d = 0; d <= 22; d++) R.push(...(d ? [c + (atras ? -d : d), c + (atras ? d : -d)] : [c]));
    for (const i of R) { if (this.pidiendo.size >= 6) break; if (i < 0 || i >= this.n || i > c + a || i < c - b || this.bits.has(i) || this.pidiendo.has(i) || !this.datos[i]) continue;
      this.pidiendo.add(i); createImageBitmap(this.datos[i], { colorSpaceConversion: "none" }).then((im) => { this.pidiendo.delete(i); if (id !== this.id) return im.close(); this.bits.set(i, im); if (Math.abs(i - this.cur) < 3 || this.bits.size === 1) this.need = true; }, () => this.pidiendo.delete(i)); }
    for (const [i, im] of this.bits) if (Math.abs(i - c) > 34) { im.close(); this.bits.delete(i); }
  }
  medida() { const d = Math.min(devicePixelRatio || 1, innerWidth > 820 ? 1.5 : 2); this.W = this.pin.clientWidth; this.H = this.pin.clientHeight; this.cv.width = Math.round(this.W * d); this.cv.height = Math.round(this.H * d); this.d = d;
    const h = Math.max(this.H, this.W / this.ar), w = h * this.ar; this.caja = { x: (this.W - w) / 2, y: (this.H - h) / 2, w, h }; this.el.style.height = `${(this.mapa[this.mapa.length - 1][0] + 1) * this.H}px`; this.need = true; }
  fotograma(y) { const s = y / this.H, M = this.mapa; if (s <= 0) return M[0][1]; for (let i = 1; i < M.length; i++) { const [a, f] = M[i - 1], [b, g] = M[i]; if (s <= b) { const t = (s - a) / (b - a); return f + (g - f) * (0.45 * ease(t) + 0.55 * t); } } return M[M.length - 1][1]; }
  get y() { return -this.el.getBoundingClientRect().top; }
  salta() { this.medida(); this.cur = this.goal = this.fotograma(this.y); this.vel = 0; this.need = true; }
  /* la obra acabada se desmonta hasta el primer fotograma; si se toca el scroll, manda el scroll */
  desmonta(seg = 3) { if (this.reduced) return; this.cur = this.n - 1; this.vel = -1; this.need = true; this.vuelta = { t: -0.5, seg, y: scrollY }; }
  dibuja() {
    const i = Math.min(this.n - 1, Math.floor(this.cur)), t = this.cur - i, a = this.bits.get(i), b = this.bits.get(Math.min(this.n - 1, i + 1)), c = this.caja; let im = (t > 0.5 && b) || a; for (let d = 1; !im && d < 40; d++) im = this.bits.get(i - d) || this.bits.get(i + d); if (!im) return;
    if (this.ctx) { this.ctx.setTransform(this.d, 0, 0, this.d, 0, 0); return this.ctx.drawImage(im, c.x, c.y, c.w, c.h); }
    const o = { caja: [c.x / this.W, c.y / this.H, c.w / this.W, c.h / this.H], pan: 0 }; this.visor.dibuja(a && b && t > 0.002 && this.visor.flujo ? { ...o, a, b, i, t } : { ...o, a: im });
  }
  paso(dt) {
    const antes = this.cur; this.goal = this.fotograma(this.y); this.quieto = this.goal === this.gAnt ? (this.quieto || 0) + dt : 0; this.gAnt = this.goal; if (this.quieto > 0.12) this.goal = Math.round(this.goal);   // al parar, descansa en un fotograma entero
    if (this.vuelta) { const v = this.vuelta; if (Math.abs(scrollY - v.y) > 3) this.vuelta = 0; else { v.t += dt / v.seg; const t = Math.max(0, Math.min(1, v.t)); this.cur = (this.n - 1) * (1 - (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)); this.vel = -30; if (t >= 1) { this.vuelta = 0; this.vel = 0; } } }
    else if (this.reduced) this.cur = this.goal;
    else { const w = 9, n = 4, h = dt / n; for (let j = 0; j < n; j++) { this.vel = Math.max(-80, Math.min(80, this.vel + (w * w * (this.goal - this.cur) - 2 * w * this.vel) * h)); this.cur += this.vel * h; } this.cur = Math.max(0, Math.min(this.n - 1, this.cur)); if (Math.abs(this.goal - this.cur) < 0.004 && Math.abs(this.vel) < 0.05) { this.cur = this.goal; this.vel = 0; } }
    this.cerca(); if (Math.abs(antes - this.cur) > 1e-4 || this.need) { this.need = false; this.dibuja(); this.pinta(this.cur); }
  }
}
/* dónde cae en la imagen un punto del espacio, visto por una cámara; corre = desplazamiento de objetivo, en altos de imagen */
const resta = (a, b) => a.map((v, i) => v - b[i]), por = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], uno = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function proyecta(P, X, ar, corre = [0, 0]) { const z = uno(resta(P.t, P.p)), x = uno(cruz(z, [0, 1, 0])), y = cruz(x, z), d = resta(X, P.p), f = por(d, z), th = Math.tan((P.f * Math.PI) / 360); return [0.5 + por(d, x) / (f * th * ar) / 2 - corre[0] / ar, 0.5 - por(d, y) / (f * th) / 2 + corre[1]]; }
