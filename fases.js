/* Fases: una obra con la cámara quieta (assets/fases). Hay una foto por fase y, entre dos fotos, un mapa que dice cuándo cambia cada píxel:
   así los muros suben, el yeso avanza, el parquet se coloca fila a fila y cada mueble crece desde el suelo. Lo genera dev/tools/obra.py.
   El scroll lleva la posición (0 = dibujo … n-1 = acabada) con un muelle; mapa = [[alturas de pantalla, fase], …], los tramos iguales son pausas. */
import { pide } from "./visor.js?v=2";

const ease = (t) => t * t * (3 - 2 * t);
export const esAlto = () => innerWidth / innerHeight < 0.8;

const VS = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }";
const FS = `precision highp float;
uniform sampler2D A, B, M; uniform vec2 res; uniform vec4 caja; uniform float t, w, brillo, fundido, zoom;
void main() {
  vec2 q = gl_FragCoord.xy / res; q.y = 1. - q.y; vec2 uv = (q - caja.xy) / caja.zw; uv = (uv - .5) / zoom + .5;
  vec3 a = texture2D(A, uv).rgb, b = texture2D(B, uv).rgb;
  vec2 mg = texture2D(M, uv).rg; float m = mg.r, g = fundido > .5 ? 0. : mg.g, tt = t * (1. + 2. * w) - w, todo = t * t * (3. - 2. * t);
  float k = mix(todo, smoothstep(m - w, m + w, tt), g);   // g: 1 en las piezas (cada píxel en su momento); 0 donde solo cambia la luz (se funde todo a la vez)
  float cambia = clamp(length(b - a) * 5., 0., 1.) * g;   // el brillo del frente, solo donde algo aparece de verdad
  vec3 c = mix(a, b, k) + brillo * cambia * exp(-pow((tt - m) / (w * 1.3), 2.)) * vec3(1., .84, .62) * .2;
  gl_FragColor = vec4(c, 1.);
}`;

export class Fases {
  constructor(el, { dir, n, mapa, V, reduced, pasos = {}, pinta = () => {} }) {
    Object.assign(this, { el, dir: dir.replace(/\/$/, ""), n, mapa, V, reduced, pasos, pinta }); this.cv = el.querySelector("canvas"); this.pin = el.querySelector(".cine__pin");
    this.cur = this.vel = this.goal = 0; this.need = true; this.vuelta = 0; this.tex = new Map(); this.gl = this.iniciaGL(); if (!this.gl) this.ctx = this.cv.getContext("2d", { alpha: false }); this.formato();
  }
  iniciaGL() {
    const gl = this.cv.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false }); if (!gl) return null;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0); this.u = {}; ["A", "B", "M", "res", "caja", "t", "w", "brillo", "fundido", "zoom"].forEach((k) => (this.u[k] = gl.getUniformLocation(pr, k)));
    gl.uniform1i(this.u.A, 0); gl.uniform1i(this.u.B, 1); gl.uniform1i(this.u.M, 2); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.tex.clear(); }); this.cv.addEventListener("webglcontextrestored", () => { this.gl = this.iniciaGL(); this.need = true; });
    const z = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, z); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([128, 0, 0])); this.vacio = z; return gl;
  }
  formato() {   // dos juegos: horizontal 16:9 y vertical 1:2
    const alto = esAlto(); if (alto === this.alto) return false; this.alto = alto; this.ar = alto ? 0.5 : 16 / 9; this.base = `${this.dir}/${alto ? "v/" : ""}`;
    this.id = (this.id || 0) + 1; this.blobs = new Map(); this.tareas = {}; this.tex.forEach((t) => this.gl && this.gl.deleteTexture(t.t)); this.tex.clear(); (this.bits || new Map()).forEach((b) => b.close && b.close()); this.bits = new Map(); this.need = true; return true;
  }
  url(k) { return `${this.base}s${k}.webp${this.V}`; }
  mapaUrl(k) { return `${this.base}m${k}.webp${this.V}`; }
  /* carga(8): lo justo para empezar (el dibujo, la acabada y lo que hay al lado); carga(): todo */
  carga(salto = 1) {
    if (this.tareas[salto]) return this.tareas[salto]; const id = this.id, ya = salto === 8 ? Promise.resolve() : this.carga(8);
    const lista = salto === 8 ? [`s0`, `s${this.n - 1}`, `s1`, `m1`] : [...Array(this.n).keys()].flatMap((k) => [`s${k}`, ...(k && !(this.pasos[k] || {}).fundido ? [`m${k}`] : [])]);   // las fases que se funden no llevan mapa
    return (this.tareas[salto] = ya.then(async () => { let i = 0; const cola = lista.filter((k) => !this.blobs.has(k));
      const obrero = async () => { while (i < cola.length && id === this.id) { const k = cola[i++], u = k[0] === "s" ? this.url(+k.slice(1)) : this.mapaUrl(+k.slice(1)); const b = await pide(u).then((r) => (r.ok ? r.blob() : null)).catch(() => null); if (b && id === this.id) { this.blobs.set(k, b); this.need = true; } } };
      await Promise.all(Array.from({ length: 4 }, obrero)); if (salto === 1 && id === this.id) this.el.classList.add("is-full"); }));
  }
  /* textura de una foto (s) o de un mapa (m), descodificada fuera del hilo principal; solo se guardan las cercanas */
  textura(k) {
    const t = this.tex.get(k); if (t) return t.listo ? t.t : null; const b = this.blobs.get(k); if (!b) return null; const id = this.id, e = { listo: false, t: null }; this.tex.set(k, e);
    createImageBitmap(b, { colorSpaceConversion: "none" }).then((im) => { if (id !== this.id || this.tex.get(k) !== e) return im.close();
      if (this.gl) { const gl = this.gl, x = gl.createTexture(), f = gl.RGB; gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, f, f, gl.UNSIGNED_BYTE, im);
        [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((w) => gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE)); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((w) => gl.texParameteri(gl.TEXTURE_2D, w, gl.LINEAR)); im.close(); e.t = x; }
      else e.t = im;
      e.listo = true; this.need = true; }, () => this.tex.delete(k)); return null;
  }
  limpia() { const c = Math.round(this.cur); for (const [k, e] of this.tex) { const i = +k.slice(1), lejos = k[0] === "s" ? Math.abs(i - c) > 2 && i !== 0 : Math.abs(i - 0.5 - c) > 2; if (lejos && e.listo) { this.gl ? this.gl.deleteTexture(e.t) : e.t.close && e.t.close(); this.tex.delete(k); } } }
  medida() { const d = Math.min(devicePixelRatio || 1, innerWidth > 820 ? 1.5 : 2); this.W = this.pin.clientWidth; this.H = this.pin.clientHeight; this.cv.width = Math.round(this.W * d); this.cv.height = Math.round(this.H * d); this.d = d;
    const h = Math.max(this.H, this.W / this.ar), w = h * this.ar; this.caja = { x: (this.W - w) / 2, y: (this.H - h) / 2, w, h }; this.el.style.height = `${(this.mapa[this.mapa.length - 1][0] + 1) * this.H}px`; this.need = true; }
  fase(y) { const s = y / this.H, M = this.mapa; if (s <= 0) return M[0][1]; for (let i = 1; i < M.length; i++) { const [a, f] = M[i - 1], [b, g] = M[i]; if (s <= b) { const t = (s - a) / (b - a); return f + (g - f) * (0.5 * ease(t) + 0.5 * t); } } return M[M.length - 1][1]; }
  get y() { return -this.el.getBoundingClientRect().top; }
  get zoom() { return 1 + 0.035 * (this.cur / (this.n - 1)); }       // la cámara se acerca muy poco a lo largo de la obra
  salta() { this.medida(); this.cur = this.goal = this.fase(this.y); this.vel = 0; this.need = true; }
  /* la obra acabada se desmonta sola hasta el dibujo; si se toca el scroll, manda el scroll */
  desmonta(seg = 3.2) { if (this.reduced) return; this.cur = this.n - 1; this.vel = -1; this.need = true; this.vuelta = { t: -0.35, seg, y: scrollY }; }
  dibuja() {
    const i = Math.min(this.n - 2, Math.floor(this.cur)), t = this.cur - i, c = this.caja, cerca = (k) => { for (let d = 0; d < this.n; d++) for (const j of [k - d, k + d]) { const x = j >= 0 && j < this.n && this.textura(`s${j}`); if (x) return x; } return null; };
    let a = this.textura(`s${i}`), b = t > 0.001 ? this.textura(`s${i + 1}`) : null, m = b ? this.textura(`m${i + 1}`) : null; this.textura(`s${Math.min(this.n - 1, i + 2)}`); this.textura(`m${Math.min(this.n - 1, i + 2)}`); if (i > 0) this.textura(`s${i - 1}`);
    const p = this.pasos[i + 1] || {}, fundido = p.fundido || (b && !m && !this.gl); if (!a) { a = cerca(t > 0.5 ? i + 1 : i); b = null; } if (!a) return; if (b && !m && !fundido) b = null;
    if (!this.gl) { const x = this.ctx; x.setTransform(this.d, 0, 0, this.d, 0, 0); x.globalAlpha = 1; x.drawImage(a, c.x, c.y, c.w, c.h); if (b) { x.globalAlpha = ease(t); x.drawImage(b, c.x, c.y, c.w, c.h); x.globalAlpha = 1; } return; }
    const gl = this.gl, u = this.u; gl.viewport(0, 0, this.cv.width, this.cv.height); [a, b || a, m || this.vacio].forEach((x, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, x); });
    gl.uniform2f(u.res, this.cv.width, this.cv.height); gl.uniform4f(u.caja, c.x / this.W, c.y / this.H, c.w / this.W, c.h / this.H); gl.uniform1f(u.t, b ? t : 0); gl.uniform1f(u.w, p.suave || 0.035); gl.uniform1f(u.brillo, p.brillo ?? 1); gl.uniform1f(u.fundido, fundido ? 1 : 0); gl.uniform1f(u.zoom, this.zoom);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  paso(dt) {
    const antes = this.cur; this.goal = this.fase(this.y);
    if (this.vuelta) { const v = this.vuelta; if (Math.abs(scrollY - v.y) > 3) this.vuelta = 0; else { v.t += dt / v.seg; const t = Math.max(0, Math.min(1, v.t)); this.cur = (this.n - 1) * (1 - (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)); this.vel = -30; if (t >= 1) { this.vuelta = 0; this.vel = 0; } } }
    else if (this.reduced) this.cur = this.goal;
    else { const w = 7.5, n = 4, h = dt / n; for (let j = 0; j < n; j++) { this.vel = Math.max(-6, Math.min(6, this.vel + (w * w * (this.goal - this.cur) - 2 * w * this.vel) * h)); this.cur += this.vel * h; } this.cur = Math.max(0, Math.min(this.n - 1, this.cur)); if (Math.abs(this.goal - this.cur) < 0.0008 && Math.abs(this.vel) < 0.01) { this.cur = this.goal; this.vel = 0; } }
    if (Math.abs(antes - this.cur) > 1e-5 || this.need) { this.need = false; this.dibuja(); this.pinta(this.cur); this.limpia(); }
  }
}
