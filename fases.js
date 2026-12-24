/* Fases: una obra con la cámara quieta. Hay una foto por estado (cada muro, cada mueble y cada pieza que llega) y el scroll lleva de una a otra.
   Tres maneras de pasar de un estado al siguiente:
     mapa  → cada píxel cambia en su momento (los muros suben ladrillo a ladrillo, el rodillo pinta, el parquet se coloca lama a lama)
     cae   → la pieza llega volando a su sitio, con desenfoque de movimiento; su sombra aparece al posarse
     funde → solo cambia la luz (tarde, noche)
   Además cada foto lleva su relieve: al mover el ratón, lo cercano se desplaza más que lo lejano y la imagen tiene profundidad.
   Lo generan dev/tools/obra.py y levanta.py: assets/<obra>[/v]/ s* fotos · m* mapas o siluetas · p* piezas sueltas · z* relieve · trazo, y estados.js con los datos.
   mapa = [[alturas de pantalla, fase], …]; los tramos con la misma fase son pausas. La posición sigue al scroll con un muelle. */
async function pide(url) {   // si el servidor falla un momento, lo vuelve a intentar
  for (let k = 1; ; k++) { const r = await fetch(url).catch((e) => { if (k > 2) throw e; return null; }); if (r && (r.ok || r.status === 404 || k > 2)) return r; await new Promise((f) => setTimeout(f, 500 * k)); } }
/* las imágenes son más pequeñas que muchas pantallas: se amplían con lectura cúbica y un enfoque que se modera solo donde ya hay contraste, en vez de estirarlas sin más */
const NITIDA = `vec3 nitida(sampler2D s, vec2 uv, vec2 t, float k, float fino){   /* fino: 0 en movimiento (lectura normal, barata), 1 al parar */
  vec3 simple = texture2D(s, uv).rgb; if (fino <= 0.) return simple;
  vec2 p = uv * t, c = floor(p - .5) + .5, f = p - c, w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w = w1 + w2, a = (c - 1.) / t, b = (c + w2 / w) / t, d = (c + 2.) / t; float q = w.x * w.y;
  vec3 o = texture2D(s, b).rgb, n = texture2D(s, vec2(b.x, a.y)).rgb, z = texture2D(s, vec2(b.x, d.y)).rgb, e = texture2D(s, vec2(a.x, b.y)).rgb, g = texture2D(s, vec2(d.x, b.y)).rgb, r = o * q + n * w.x * w0.y + z * w.x * w3.y + e * w0.x * w.y + g * w3.x * w.y; r /= q + w.x * (w0.y + w3.y) + w.y * (w0.x + w3.x);
  vec3 mi = min(o, min(min(n, z), min(e, g))), ma = max(o, max(max(n, z), max(e, g))); float l = dot(ma, vec3(.3, .59, .11)), m = dot(mi, vec3(.3, .59, .11)), x = sqrt(clamp(min(m + .04, 1.04 - l) / max(l, .05), 0., 1.)) * k; r += (r - (n + z + e + g) * .25) * x; return mix(simple, clamp(r, mi - .02, ma + .02), fino); }`;

const ease = (t) => t * t * (3 - 2 * t), ss = (a, b, x) => ease(Math.min(1, Math.max(0, (x - a) / (b - a))));
export const esAlto = () => innerWidth / innerHeight < 0.8;

const VS = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }";
const FS = `precision highp float;
uniform sampler2D A, B, M, ZA, ZB, O, P; uniform vec2 res, par, d, dv, c; uniform vec4 caja; uniform float t, w, brillo, modo, zoom, hondo, ar, sc, gi, zc, trazo; uniform vec2 tam; uniform float fino;
${NITIDA}
const float FOCO = .32;
vec2 mira(sampler2D z, vec2 uv) {   // desplaza cada punto según lo cerca que está (dos pasadas: la segunda ya mira donde toca)
  float h = texture2D(z, uv).r; vec2 q = (uv - .5) / (1. + hondo * h) + .5 + par * (h - FOCO); h = texture2D(z, q).r; return (uv - .5) / (1. + hondo * h) + .5 + par * (h - FOCO);
}
float suelta(vec2 uv, vec2 dd, out vec2 q) {   // silueta de la pieza que llega, en el sitio por el que va
  vec2 p = (uv - .5) / (1. + hondo * zc) + .5 + par * (zc - FOCO) - c - dd; p.x *= ar; float s = sin(gi), k = cos(gi); p = vec2(k * p.x + s * p.y, -s * p.x + k * p.y) / sc; p.x /= ar; q = p + c;
  vec2 e = step(vec2(0.), q) * step(q, vec2(1.)); return texture2D(M, q).r * e.x * e.y;
}
void main() {
  vec2 q = gl_FragCoord.xy / res; q.y = 1. - q.y; vec2 uv = (q - caja.xy) / caja.zw; uv = (uv - .5) / zoom + .5;
  vec2 ua = mira(ZA, uv); vec3 a = nitida(A, ua, tam, .5, fino), f;
  if (trazo < 1.) {   // el dibujo se traza solo; la punta del lápiz va en terracota
    float o = texture2D(O, ua).r, x = trazo * 1.12 - o, tinta = clamp((.86 - dot(a, vec3(.3, .59, .11))) * 1.6, 0., 1.); vec3 papel = vec3(.965, .937, .894);
    a = mix(papel, mix(a, mix(papel, vec3(.72, .4, .29), min(1., tinta * 1.5)), exp(-pow(x / .05, 2.))), smoothstep(-.012, .012, x));
  }
  if (t <= 0.) f = a;
  else {
    vec2 ub = mira(ZB, uv); vec3 b = nitida(B, ub, tam, .5, fino); float todo = t * t * (3. - 2. * t);
    if (modo > 1.5) f = mix(a, b, todo);
    else if (modo > .5) {
      float en = texture2D(M, ub).r, sombra = smoothstep(.34, .84, t); f = mix(a, b, sombra * (1. - en)); vec3 s = vec3(0.); float al = 0.;
      for (int i = 0; i < 6; i++) { vec2 qq; float m = suelta(uv, d + dv * (float(i) / 5. - .5), qq); s += texture2D(P, qq).rgb * m; al += m; }
      if (al > 0.) f = mix(f, s / al, al / 6. * smoothstep(0., .16, t)); f = mix(f, b, smoothstep(.86, 1., t));
    } else {
      vec2 mg = texture2D(M, ub).rg; float m = mg.r, g = mg.g, tt = t * (1. + 2. * w) - w, k = mix(todo, smoothstep(m - w, m + w, tt), g);   // g: 1 donde cada píxel tiene su momento; 0 donde solo cambia la luz
      f = mix(a, b, k) + brillo * clamp(length(b - a) * 5., 0., 1.) * g * exp(-pow((tt - m) / (w * 1.3), 2.)) * vec3(1., .84, .62) * .2;
    }
  }
  gl_FragColor = vec4(f, 1.);
}`;
const U = ["A", "B", "M", "ZA", "ZB", "O", "P", "res", "par", "d", "dv", "c", "caja", "t", "w", "brillo", "modo", "zoom", "hondo", "ar", "sc", "gi", "zc", "trazo", "tam", "fino"];

export class Fases {
  /* estados: { h: [{ id, f, t, … }], v: […] } · cv: su canvas · desde: alturas de pantalla antes de empezar · plano: al acabar, la imagen queda exacta (enlaza con la película) */
  constructor(el, { dir, n, mapa, V, reduced, estados, cv, desde = 0, plano = false, marco = false, pasos = {}, pinta = () => {} }) {
    Object.assign(this, { el, dir: dir.replace(/\/$/, ""), n, mapa, V, reduced, est: estados, desde, plano, marco, pasos, pinta }); this.cv = cv || el.querySelector("canvas"); this.pin = el.querySelector(".cine__pin");
    this.cur = this.vel = this.goal = 0; this.need = true; this.tex = new Map(); this.trazo = reduced ? 1 : 0; this.px = this.py = this.qx = this.qy = 0; this.da = [0, 0]; this.gl = this.iniciaGL(); this.ctx = this.gl ? null : this.cv.getContext("2d", { alpha: false }); this.formato();
    if (!reduced) this.pin.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { this.qx = (e.clientX / innerWidth) * 2 - 1; this.qy = (e.clientY / innerHeight) * 2 - 1; } }, { passive: true });
  }
  get largo() { return this.mapa[this.mapa.length - 1][0]; }
  iniciaGL() {
    const gl = this.cv.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false }); if (!gl) return null;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0); this.u = {}; U.forEach((k) => (this.u[k] = gl.getUniformLocation(pr, k))); U.slice(0, 7).forEach((k, i) => gl.uniform1i(this.u[k], i)); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (!this.oye) { this.oye = true; this.cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.tex.clear(); }); this.cv.addEventListener("webglcontextrestored", () => { this.gl = this.iniciaGL(); this.need = true; }); }
    const z = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, z); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([82, 0, 0])); this.vacio = z; return gl;   // 82/255 = FOCO: sin relieve, nada se desplaza
  }
  formato() {   // dos juegos: horizontal y vertical 1:2
    const alto = !this.marco && esAlto(); if (alto === this.alto) return false; this.alto = alto; this.ar = alto ? 0.5 : 16 / 9; this.base = `${this.dir}/${alto ? "v/" : ""}`; const d = this.est[alto ? "v" : "h"]; this.E = d.e; this.zn = d.zn; this.zf = d.zf; this.im = new Map();
    this.id = (this.id || 0) + 1; (this.sube || []).forEach((e) => e.im && e.im.close()); this.sube = []; this.blobs = new Map(); this.tareas = {}; this.tex.forEach((t) => (this.gl ? this.gl.deleteTexture(t.t) : t.t && t.t.close && t.t.close())); this.tex.clear(); this.need = true; return true;
  }
  url(k) { return `${this.base}s${k}.webp${this.V}`; }
  /* carga(8): lo justo para empezar (el dibujo y la primera fase); carga(): todo, en el orden en que se ve */
  carga(salto = 1) {
    if (this.tareas[salto]) return this.tareas[salto]; const id = this.id, ya = salto === 8 ? Promise.resolve() : this.carga(8), de = (e, i) => [`s${e.id}`, `z${e.id}`, ...(i && e.t !== "funde" ? [`m${e.id}`] : []), ...(e.p ? [`p${e.id}`] : [])];
    const lista = salto === 8 ? ["trazo", ...this.E.slice(0, 2).flatMap(de)] : this.E.flatMap(de);
    return (this.tareas[salto] = ya.then(async () => { let i = 0; const cola = lista.filter((k) => !this.blobs.has(k));
      const obrero = async () => { while (i < cola.length && id === this.id) { const k = cola[i++], b = await pide(`${this.base}${k}.webp${this.V}`).then((r) => (r.ok ? r.blob() : null)).catch(() => null); if (b && id === this.id) { this.blobs.set(k, b); this.need = true; } } };
      await Promise.all(Array.from({ length: 6 }, obrero)); if (salto === 1 && id === this.id) this.el.classList.add("is-full"); }));
  }
  /* textura de una imagen, descodificada fuera del hilo principal; solo se guardan las cercanas */
  textura(k) {
    const t = this.tex.get(k); if (t) return t.listo ? t.t : null; const b = this.blobs.get(k); if (!b) return null; const id = this.id, e = { listo: false, t: null }; this.tex.set(k, e);
    createImageBitmap(b, { colorSpaceConversion: "none" }).then((im) => { if (id !== this.id || this.tex.get(k) !== e) return im.close();
      if (k[0] === "s") this.tam = [im.width, im.height]; e.im = im; this.sube.push(e); }, () => this.tex.delete(k)); return null;
  }
  /* sube a la gráfica una imagen por fotograma: varias a la vez darían un tirón */
  monta(e) {
    const im = e.im; e.im = null; if (!this.gl) e.t = im;
    else { const gl = this.gl, x = gl.createTexture(), f = gl.RGB; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, f, f, gl.UNSIGNED_BYTE, im);
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((w) => gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE)); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((w) => gl.texParameteri(gl.TEXTURE_2D, w, gl.LINEAR)); im.close(); e.t = x; }
    e.listo = true; this.need = true;
  }
  tramo(f) { const E = this.E; let i = 0; while (i < E.length - 2 && f >= E[i + 1].f) i++; return [i, Math.min(1, Math.max(0, (f - E[i].f) / (E[i + 1].f - E[i].f)))]; }   // entre qué dos estados se está
  limpia() { const [c] = this.tramo(this.cur), ix = this.ix || (this.ix = {}); if (this.ixE !== this.E) { this.ixE = this.E; this.E.forEach((e, i) => (ix[e.id] = i)); }
    for (const [k, e] of this.tex) { if (k === "trazo") { if (c > 1 && e.listo) this.tira(k, e); continue; } const i = ix[k.slice(1)]; if ((i < c - 2 || i > c + 4) && e.listo) this.tira(k, e); } }
  tira(k, e) { this.gl ? this.gl.deleteTexture(e.t) : e.t.close && e.t.close(); this.tex.delete(k); }
  medida() { const d = Math.min(devicePixelRatio || 1, innerWidth > 820 ? 1.5 : 2); const q = this.marco ? this.cv : this.pin; this.W = q.clientWidth; this.H = q.clientHeight; const a = Math.round(this.W * d), b = Math.round(this.H * d); if (this.cv.width !== a || this.cv.height !== b) { this.cv.width = a; this.cv.height = b; } this.d = d;
    const h = Math.max(this.H, this.W / this.ar), w = h * this.ar; this.caja = { x: (this.W - w) / 2, y: (this.H - h) / 2, w, h }; if (!this.plano && !this.marco) this.el.style.height = `${(this.largo + 1) * this.H}px`; this.need = true; }
  fase(y) { const s = y / this.H, M = this.mapa; if (s <= 0) return M[0][1]; for (let i = 1; i < M.length; i++) { const [a, f] = M[i - 1], [b, g] = M[i]; if (s <= b) { const t = (s - a) / (b - a); return f + (g - f) * (0.35 * ease(t) + 0.65 * t); } } return M[M.length - 1][1]; }
  get y() { return -this.el.getBoundingClientRect().top - this.desde * this.H; }
  salta() { this.medida(); this.cur = this.goal = this.fase(this.y); this.vel = 0; if (this.cur > 0.3) this.trazo = 1; this.need = true; }
  get suelto() { return this.plano ? 1 - ss(this.n - 1.6, this.n - 1.02, this.cur) : 1; }   // cuánto relieve hay: si enlaza con una película, acaba en cero
  get zoom() { return 1 + this.suelto * (0.022 + 0.02 * (this.cur / (this.n - 1))); }        // la cámara se acerca muy poco a lo largo de la obra
  /* dónde se ve en pantalla un punto de la imagen (0–1) que está a tantos metros */
  sitio([u, v], dist) { const h = Math.min(1, Math.max(0, (1 / dist - 1 / this.zf) / (1 / this.zn - 1 / this.zf))), z = this.zoom, k = 1 + 0.03 * this.suelto * (this.cur / (this.n - 1)) * h, b = this.caja, P = this.par || [0, 0]; u = 0.5 + (u - 0.5 - P[0] * (h - 0.32)) * k * z; v = 0.5 + (v - 0.5 - P[1] * (h - 0.32)) * k * z; return [b.x + u * b.w, b.y + v * b.h]; }
  dibuja() {
    const E = this.E, [i, t] = this.tramo(this.cur), e = E[i + 1], T = (k) => this.textura(k), c = this.caja, cerca = (k) => { for (let d = 0; d < E.length; d++) for (const j of [k - d, k + d]) { const x = j >= 0 && j < E.length && T(`s${E[j].id}`); if (x) return [x, E[j].id]; } return [null]; };
    let a = T(`s${E[i].id}`), ia = E[i].id, b = T(`s${e.id}`), m = e.t === "funde" ? null : T(`m${e.id}`); [2, 3].forEach((k) => { const s = E[i + k]; if (s) { T(`s${s.id}`); T(`z${s.id}`); if (s.t !== "funde") T(`m${s.id}`); if (s.p) T(`p${s.id}`); } }); if (i > 0) { T(`s${E[i - 1].id}`); T(`z${E[i - 1].id}`); if (E[i].t !== "funde") T(`m${E[i].id}`); }
    const hay = t > 0.001 && b && (m || e.t === "funde" || !this.gl); if (!a || (t > 0.999 && b)) { if (b && (!a || t > 0.999)) { a = b; ia = e.id; } else [a, ia] = cerca(i); } if (!a) return; const mezcla = hay && ia === E[i].id;
    if (!this.gl) { const x = this.ctx; x.setTransform(this.d, 0, 0, this.d, 0, 0); x.globalAlpha = 1; x.drawImage(a, c.x, c.y, c.w, c.h); if (mezcla) { x.globalAlpha = ease(t); x.drawImage(b, c.x, c.y, c.w, c.h); x.globalAlpha = 1; } return; }
    const gl = this.gl, u = this.u, S = this.suelto, o = i === 0 && this.trazo < 1 ? T("trazo") : null; gl.viewport(0, 0, this.cv.width, this.cv.height);
    [a, b || a, m || this.vacio, T(`z${ia}`) || this.vacio, T(`z${e.id}`) || this.vacio, o || this.vacio, (e.p && T(`p${e.id}`)) || b || a].forEach((x, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, x); });
    /* la pieza que llega: dónde va ahora y cuánto se ha movido desde el último fotograma (el desenfoque) */
    let D = [0, 0], G = 0, K = 1; if (mezcla && e.t === "cae") { const p = Math.min(1, t / 0.86), q = Math.pow(1 - p, 2.4); D = [e.d[0] * q, e.d[1] * q]; G = ((e.g || 0) * q * Math.PI) / 180; K = 1 + ((e.k || 1) - 1) * q; }
    const ig = this.ultimo === e.id, dv = ig ? [D[0] - this.da[0], D[1] - this.da[1]].map((x) => Math.max(-0.035, Math.min(0.035, x))) : [0, 0]; this.da = D; this.ultimo = mezcla ? e.id : ""; this.estela = Math.abs(dv[0]) + Math.abs(dv[1]) > 1e-4;
    const am = this.alto ? 0.016 : 0.013, vaiven = Math.sin(this.cur * 1.15) * 0.55; this.par = [(this.px * 0.9 + vaiven) * am * S, (this.py * 0.6) * am * S * (this.alto ? 0.5 : 1)];
    gl.uniform2f(u.res, this.cv.width, this.cv.height); gl.uniform4f(u.caja, c.x / this.W, c.y / this.H, c.w / this.W, c.h / this.H); gl.uniform1f(u.t, mezcla ? t : 0); gl.uniform1f(u.w, e.w || 0.035); gl.uniform1f(u.brillo, e.b || 0); gl.uniform1f(u.modo, e.t === "funde" ? 2 : e.t === "cae" ? 1 : 0); gl.uniform1f(u.zoom, this.zoom); gl.uniform1f(u.hondo, 0.03 * S * (this.cur / (this.n - 1))); gl.uniform2f(u.par, ...this.par); gl.uniform1f(u.ar, this.ar);
    gl.uniform1f(u.fino, this.fino || 0); gl.uniform2f(u.tam, ...(this.tam || [1920, 1080])); gl.uniform2f(u.d, ...D); gl.uniform2f(u.dv, ...dv); gl.uniform2f(u.c, ...(e.c || [0.5, 0.5])); gl.uniform1f(u.sc, K); gl.uniform1f(u.gi, G); gl.uniform1f(u.zc, e.z ?? 0.32); gl.uniform1f(u.trazo, o ? this.trazo : i === 0 && !this.reduced && this.trazo < 1 ? 0 : 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); this.pintada = true;
  }
  paso(dt) {
    { let n = this.pintada ? 1 : 99; while (n-- > 0 && this.sube.length) this.monta(this.sube.shift()); }
    const antes = this.cur, y = this.marco ? (this.ve ? 0 : -9e9) : this.y; this.goal = this.marco ? this.pon || 0 : this.fase(y);   // marco: la fase la manda escena.js
    if (this.reduced || this.marco) { this.vel = (this.goal - this.cur) / Math.max(dt, 0.001); this.cur = this.goal; }
    else { const w = 7.5, n = 4, h = dt / n; for (let j = 0; j < n; j++) { this.vel = Math.max(-6, Math.min(6, this.vel + (w * w * (this.goal - this.cur) - 2 * w * this.vel) * h)); this.cur += this.vel * h; } this.cur = Math.max(0, Math.min(this.n - 1, this.cur)); if (Math.abs(this.goal - this.cur) < 0.0008 && Math.abs(this.vel) < 0.01) { this.cur = this.goal; this.vel = 0; } }
    /* el dibujo empieza a trazarse cuando asoma, y se vuelve a trazar si se sale y se vuelve */
    if (!this.reduced) { if (y < -this.H * 0.98) this.trazo = 0; else if (this.trazo < 1 && y > -this.H * 0.55 && this.tex.get("trazo")?.listo) { this.trazo = Math.min(1, this.trazo + dt / 2.6 + (this.cur > 0.05 ? dt * 3 : 0)); this.need = true; } }
    const k = 1 - Math.exp(-dt * 5); if (Math.abs(this.qx - this.px) + Math.abs(this.qy - this.py) > 0.002) { this.px += (this.qx - this.px) * k; this.py += (this.qy - this.py) * k; if (this.suelto > 0) { this.need = true; this.mueve = true; } }
    { const f = Math.abs(this.vel) < 0.03 ? Math.min(1, (this.fino || 0) + dt * 4) : 0; if (f !== this.fino) { this.fino = f; this.need = true; } }   // al parar, la imagen se afina en un cuarto de segundo
    if (Math.abs(antes - this.cur) > 1e-5 || this.need || this.estela) { this.need = false; this.dibuja(); this.pinta(this.cur); this.limpia(); if (this.mueve || antes !== this.cur) { this.mueve = false; this.coloca && this.coloca(); } }
  }
}
