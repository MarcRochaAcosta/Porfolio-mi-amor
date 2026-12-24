/* Escena: el recorrido de un proyecto. La maqueta de papel (axo.js) ocupa el fondo y, al llegar a los renders, se queda de mapa con el punto desde el que está hecho cada uno.
   Un número, `cur`, dice en qué paso se está (0 … n−1, con decimales entre paso y paso); sigue al scroll con un muelle. Los pasos y sus textos están en proyectos.js.
   Misma interfaz que fases.js, para que app.js trate igual a los cuatro proyectos. */
import { Axo } from "./axo.js?v=3";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const P2 = (v) => v ?? 0, G = 10, grupo = (o, d) => Array.from({ length: G }, (_, i) => (typeof o === "number" ? o : (o && o[i]) ?? d));
export const cambia = (box, n, h, p) => { [[".cine__n", n], ["h3", h], ["h3 + p", p]].forEach(([s, t]) => { const e = $(s, box); e.textContent = t; e.classList.remove("swap"); void e.offsetWidth; e.classList.add("swap"); }); };
export const pasos = (box, nombres) => { box.innerHTML = `<i></i>` + nombres.map((t, i) => `<button type="button" data-paso="${i}" style="--x:${(i / (nombres.length - 1)) * 100}%"><span>${t}</span></button>`).join(""); };
export const marca = (box, k, f) => { $$("button", box).forEach((b, i) => b.setAttribute("aria-current", i === k ? "step" : "false")); $("i", box).style.transform = `scaleX(${f})`; };
export const dos = (n) => String(n).padStart(2, "0");
const DIA = [239, 232, 220], NOCHE = [34, 25, 19];

export class Escena {
  constructor(el, P, { V, reduced, glideTo }) {
    const n = P.pasos.length; Object.assign(this, { el, P, V, reduced, n }); this.pin = $(".cine__pin", el); this.txt = $(".cine__txt", el); this.bar = $(".cine__pasos", el); this.marco = $(".marco", el); this.etq = $(".etqs", el); this.nota = $(".marco__n", el); this.cotas = $(".cotas", el); this.nota.textContent = P.nota || ""; this.cur = this.goal = this.vel = 0; this.k0 = -1; this.trazo = reduced ? 1 : 0; this.need = true;
    const m = P.maqueta; this.axo = new Axo($("canvas", el), { datos: `assets/planos/${m.datos}.json${V}`, mats: m.mats, tintas: m.tintas, sol: m.sol, luz: m.luz && `assets/planos/${m.luz}${V}`, canal: m.canal });
    /* cada paso hereda del anterior lo que no dice */
    let a = { caja: m.caja, alt: m.alt, pie: 0, hueco: "libre", az: 0, el: 90, sube: { 8: 1, 9: 1 }, mate: {}, ver: { 8: 0, 9: 0 }, lin: { 8: 0, 9: 0 }, abre: 0, noche: 0, enc: [0, 0, 0], gros: 1 }; this.E = P.pasos.map((p) => { const e = { ...a, ...p.e }; for (const k of ["sube", "mate", "ver", "lin"]) e[k] = typeof (p.e || {})[k] === "number" ? grupo(p.e[k]).map((v, j) => (j > 7 ? a[k][j] ?? (k === "sube" ? 1 : 0) : v)) : grupo({ ...a[k], ...((p.e || {})[k] || {}) }, { sube: 0, mate: 0, ver: 1, lin: 1 }[k]); a = { ...e }; return { ...e, img: p.img, vista: p.vista, fase: p.fase }; });
    /* alturas de pantalla: una pausa en cada paso y una transición entre uno y otro */
    this.mapa = [[0, 0]]; let y = 0; P.pasos.forEach((p, i) => { if (i) { y += p.largo || 0.95; this.mapa.push([y, i]); } y += i === n - 1 ? 0.6 : 0.34; this.mapa.push([y, i]); }); this.largo = y;
    let F = null; this.ims = P.pasos.map((p, i) => { if (!p.img) return null; if (p.fase !== undefined) { if (!F) { F = document.createElement("div"); F.className = "marco__r marco__obra"; F.dataset.tr = "sube"; F.innerHTML = `<canvas aria-hidden="true"></canvas><div class="pins"></div>`; this.marco.append(F); this.obra = P.obra(this.el, F, V); this.f0 = i; } return F; } const d = document.createElement("div"); d.className = "marco__r"; d.innerHTML = `<img alt="${p.alt || p.h}" decoding="async" width="${p.img[1]}" height="${p.img[2]}">`; this.marco.append(d); return d; });
    if (P.etiquetas) this.etq.innerHTML = P.etiquetas.map((e) => `<div class="etq etq--${e.s || "d"}" data-paso-e="${e.paso}"><i></i><p><b>${e.t}</b>${e.d ? `<span>${e.d}</span>` : ""}</p></div>`).join("");
    pasos(this.bar, (this.nombres = P.pasos.map((p) => p.n))); this.paradas = this.nombres.map((_, i) => () => this.el.offsetTop + (this.mapa[i * 2][0] + (i === n - 1 ? 0.35 : i ? 0.17 : 0)) * this.H);
    this.bar.addEventListener("click", (e) => { const b = e.target.closest("[data-paso]"); if (b) glideTo(this.paradas[+b.dataset.paso]()); }); this.formato();
    /* con el ratón, la maqueta gira un poco: se nota que es un objeto */
    this.gx = this.gy = this.qx = this.qy = 0; if (!reduced) this.pin.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { this.qx = (e.clientX / innerWidth) * 2 - 1; this.qy = (e.clientY / innerHeight) * 2 - 1; } }, { passive: true });
  }
  src(p) { const [n] = p.img; return `assets/obra-real/${n}.webp${this.V}`; }
  formato() { const alto = innerWidth / innerHeight < 0.8; if (alto === this.alto) return false; this.alto = alto; return true; }
  carga(s = 1) {
    this.c8 ||= Promise.all([this.axo.carga().then(() => (this.need = true))]); if (s === 8) return this.c8;
    return (this.c1 ||= this.c8.then(async () => { for (let i = 0; i < this.n; i++) { const d = this.ims[i], p = this.P.pasos[i]; if (!d || p.fase !== undefined) continue; const im = $("img", d), w = Math.round(p.img[1] / 2); im.sizes = "(max-width: 820px) 100vw, 62vw"; im.srcset = `assets/obra-real/${p.img[0]}-m.webp${this.V} ${w}w, ${this.src(p)} ${p.img[1]}w`; im.src = this.src(p); await im.decode().catch(() => {}); } if (this.obra) await this.obra.carga(); this.el.classList.add("is-full"); }));
  }
  medida() {
    this.W = this.pin.clientWidth; this.H = this.pin.clientHeight; const W = this.W, H = this.H, m = Math.max(20, Math.min(60, W * 0.04)), d = Math.min(devicePixelRatio || 1, W > 820 ? 1.5 : 2); this.axo.tam(W, H, d); this.el.style.height = `${(this.largo + 1) * H}px`;
    const chico = W < 821; if (chico) { const h = Math.min(H * 0.4, W / 1.42); this.R = { ancho: [10, 128, W - 20, H - 128 - Math.max(250, H * 0.33)], libre: [10, 128, W - 20, H - 128 - Math.max(250, H * 0.33)], mini: [m, 84 + h + 18, W - 2 * m, Math.max(90, H - (84 + h + 18) - 292)], marco: [0, 84, W, h] }; }
    else { const col = Math.max(290, Math.min(440, W * 0.25)), x = m + col + Math.max(36, W * 0.03), y = Math.max(88, H * 0.1); this.R = { ancho: [m, 96, W - 2 * m, H * 0.46], libre: [W * 0.3, 88, W * 0.7 - m, H - 88 - 124], mini: [m, y, col, Math.max(150, H - y - Math.max(360, H * 0.4))], marco: [x, y, W - x - m, H - y - 118] }; }
    /* cada render se enseña como mucho a su tamaño real: así se ve nítido */
    const [x, y, w, h] = this.R.marco, dp = devicePixelRatio || 1; this.ims.forEach((e, i) => { if (!e) return; const [, iw, ih] = this.P.pasos[i].img, top = chico ? 9e9 : (iw / dp) * 1.12, k = Math.min(w / iw, h / ih, top / iw), a = chico ? w : iw * k, b = chico ? h : ih * k; Object.assign(e.style, { left: `${chico ? 0 : x + (w - a)}px`, top: `${y + (chico ? 0 : (h - b) / 2)}px`, width: `${a}px`, height: `${b}px` }); }); if (this.obra) { this.obra.medida(); this.obra.coloca(); } this.need = true; this.k0 = -1;
  }
  fase(y) { const s = y / this.H, M = this.mapa; if (s <= 0) return 0; for (let i = 1; i < M.length; i++) { const [a, f] = M[i - 1], [b, g] = M[i]; if (s <= b) return b > a ? f + (g - f) * ((s - a) / (b - a)) : g; } return this.n - 1; }
  get y() { return -this.el.getBoundingClientRect().top; }
  salta() { this.medida(); this.cur = this.goal = this.fase(this.y); this.vel = 0; if (this.cur > 0.3) this.trazo = 1; this.need = true; }
  coloca() {}
  /* qué cámara encaja la caja de un paso en su hueco de la pantalla */
  encaje(E) {
    const [x0, y0, x1, y1] = E.caja, z0 = E.el < 10 ? E.pie || 0 : 0, z = E.el > 85 ? 0 : (E.alt || 0) - z0, a = (E.az * Math.PI) / 180, e = (E.el * Math.PI) / 180, w = Math.abs(Math.cos(a)) * (x1 - x0) + Math.abs(Math.sin(a)) * (y1 - y0), h = (Math.abs(Math.sin(a)) * (x1 - x0) + Math.abs(Math.cos(a)) * (y1 - y0)) * Math.sin(e) + z * Math.cos(e), r = this.R[E.img ? "mini" : E.hueco || "libre"], esc = Math.min(r[2] / w, r[3] / h), iz = E.img && this.W > 820; return { c: [(x0 + x1) / 2, (y0 + y1) / 2, z0 + z / 2], az: E.az, el: E.el, esc, s: [iz ? r[0] + (w * esc) / 2 : r[0] + r[2] / 2, iz ? r[1] + (h * esc) / 2 : r[1] + r[3] / 2] };
  }
  dibuja() {
    const f = this.cur, i = Math.min(this.n - 2, Math.floor(f)), u = f - i, A = this.E[i], B = this.E[i + 1], t = ss(0.02, A.img && B.img ? 0.7 : B.img ? 0.8 : 0.98, u), a = this.encaje(A), b = this.encaje(B), L = (k, q = t) => mix(A[k], B[k], q), LG = (k, q = t) => A[k].map((v, j) => mix(v, B[k][j], q));
    const libre = 1 - mix(A.img ? 1 : 0, B.img ? 1 : 0, t), tilt = libre * ss(90, 70, mix(a.el, b.el, t)) , C = { c: a.c.map((v, j) => mix(v, b.c[j], t)), az: mix(a.az, b.az, t) + this.gx * 3.2 * tilt, el: Math.min(90, mix(a.el, b.el, t) - this.gy * 1.6 * tilt), esc: Math.exp(mix(Math.log(a.esc), Math.log(b.esc), t)), s: a.s.map((v, j) => mix(v, b.s[j], t)) }; this.axo.mira(C);
    const no = L("noche", ss(0, 0.62, u)), fondo = DIA.map((v, j) => mix(v, NOCHE[j], no)), en = B.noche > A.noche ? [ss(0.3, 0.62, u), ss(0.48, 0.8, u), ss(0.64, 0.96, u)] : A.noche > B.noche ? [1, 1, 1].map((v) => v - ss(0, 0.6, u)) : [1, 1, 1];
    const va = A.vista, vb = B.vista, V = va && vb ? va.map((v, j) => (j === 2 ? va[2] + (((vb[2] - va[2] + 540) % 360) - 180) * ss(0.1, 0.8, u) : mix(v, vb[j], ss(0.1, 0.8, u)))) : vb || va, al = va && vb ? 1 : vb ? ss(0.6, 0.95, u) : va ? 1 - ss(0, 0.3, u) : 0, rad = 0.2 * Math.max(this.P.maqueta.caja[2] - this.P.maqueta.caja[0], 1000);
    const corte = B.lin.some((v, j) => (j > 7 || B.el < 10) && v > 0.5 && A.lin[j] < 0.5) && B.el < 10;   // al llegar a una sección, la maqueta aguanta mientras gira
    this.axo.pinta({ sube: LG("sube", ss(0.08, 1, u) * 0.999 + (u >= 1 ? 0.001 : 0)), mate: LG("mate", ss(0.05, 0.95, u)), ver: LG("ver", corte ? ss(0.42, 0.78, u) : ss(0.02, 0.4, u)).map((v, j) => (i === 0 && u < 0.5 && j !== 6 ? v * ss(0.5, 1, this.trazo) : v)), lin: LG("lin", corte ? ss(0.4, 0.78, u) : ss(0.02, 0.5, u)), abre: L("abre", ss(0.25, 0.95, u)), trz: A.lin.map((v, j) => (j > 7 && v < 0.5 && B.lin[j] > 0.5 ? ss(0.3, 1, u) : 1)), noche: no, enc: en, fondo: fondo.map((v) => v / 255), sombra: ss(88, 64, C.el), gros: L("gros"), trazo: i === 0 && u < 0.5 ? this.trazo * 1.0001 : 1, cono: V ? [V[0], V[1], V[2], rad, al] : null });
    const plana = Math.max(ss(84, 90, C.el), ss(7, 1, C.el)); this.axo.textos(this.cotas, LG("lin", ss(0.6, 0.98, u)).map((v, j) => (j > 7 ? v * plana : 0)), no > 0.5 ? "#e8cfae" : "#8f4a33");
    this.el.style.setProperty("--fondo", `rgb(${fondo.map(Math.round).join()})`); this.el.classList.toggle("is-noche", no > 0.5);
    /* renders: el que llega se descubre encima del anterior */
    if (this.obra) { const w = i + 1 > this.f0 ? 1 : i + 1 === this.f0 ? ss(0.4, 0.98, u) : 0, e = this.ims[this.f0], fa = P2(A.fase), fb = P2(B.fase); e.style.visibility = w > 0.001 ? "visible" : "hidden"; e.style.setProperty("--w", w.toFixed(4)); this.obra.ve = w > 0.5; this.obra.pon = i < this.f0 ? 0 : mix(fa, fb, u); }
    this.ims.forEach((e, j) => { if (!e || this.P.pasos[j].fase !== undefined) return; let w = 0, sale = 0; if (j === i + 1 && B.img) w = A.img ? ss(0.12, 0.88, u) : ss(0.4, 0.98, u); else if (j === i && A.img) { w = 1; if (!B.img) w = 1 - ss(0, 0.5, u); else if (this.P.pasos[j + 1].tr !== "noche") sale = ss(0.12, 0.88, u); }
      const tr = this.P.pasos[j].tr || (this.E[j - 1] && this.E[j - 1].img ? "lado" : "sube"), vis = w > 0.001 && sale < 0.999 && !(j === i && B.img && u > 0.999); e.style.visibility = vis ? "visible" : "hidden"; if (!vis) return; e.style.zIndex = j; e.dataset.tr = tr; e.style.setProperty("--w", w.toFixed(4)); e.style.setProperty("--s", sale.toFixed(4)); });
    const k = Math.min(this.n - 1, Math.round(f)); if (k !== this.k0) { this.k0 = k; const p = this.P.pasos[k]; cambia(this.txt, `${dos(k + 1)} / ${dos(this.n)}`, p.h, p.p); this.el.classList.toggle("con-render", !!p.img); this.el.classList.toggle("con-nota", !!(p.img || p.nota)); this.el.dataset.paso = k; if (!p.img && p.nota) this.nota.style.top = this.W > 820 ? `${this.H - 142}px` : "150px"; if (p.img) this.nota.style.top = `${parseFloat(this.ims[k].style.top) + parseFloat(this.ims[k].style.height) + 9}px`; } marca(this.bar, k, (f / (this.n - 1)).toFixed(4));
    if (this.P.etiquetas) $$(".etq", this.etq).forEach((e, j) => { const q = this.P.etiquetas[j], v = Math.abs(f - q.paso) < 0.16; e.classList.toggle("on", v); if (!v && !e.dataset.ya) return; e.dataset.ya = 1; const [x, y] = this.axo.pantalla(q.at); e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; });
  }
  paso(dt) {
    const y = this.y, antes = this.cur; this.goal = this.fase(y);
    if (this.reduced) this.cur = this.goal; else { const w = 7.5, h = dt / 4; for (let j = 0; j < 4; j++) { this.vel = clamp(this.vel + (w * w * (this.goal - this.cur) - 2 * w * this.vel) * h, -6, 6); this.cur += this.vel * h; } this.cur = clamp(this.cur, 0, this.n - 1); if (Math.abs(this.goal - this.cur) < 0.0006 && Math.abs(this.vel) < 0.008) { this.cur = this.goal; this.vel = 0; } }
    if (!this.reduced) { if (y < -this.H * 0.98) this.trazo = 0; else if (this.trazo < 1 && y > -this.H * 0.5 && this.axo.listo) { this.trazo = Math.min(1, this.trazo + dt / 2.8 + (this.cur > 0.05 ? dt * 3 : 0)); this.need = true; } }
    const k = 1 - Math.exp(-dt * 4); if (Math.abs(this.qx - this.gx) + Math.abs(this.qy - this.gy) > 0.003) { this.gx += (this.qx - this.gx) * k; this.gy += (this.qy - this.gy) * k; if (!this.E[Math.round(this.cur)].img) this.need = true; }
    if (Math.abs(antes - this.cur) > 1e-5 || this.need || this.axo.need) { this.need = false; this.dibuja(); }
    if (this.obra && this.cur > this.f0 - 1) this.obra.paso(dt);
  }
}
