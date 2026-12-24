/* Axo: las maquetas de papel. Dibuja en WebGL (sin librerías) los volúmenes y trazos que dev/tools/planos.py saca de los planos de Noa.
   Vista siempre axonométrica: de frente desde arriba es el plano; al inclinarse, los muros se levantan.
   Todo depende de un estado (cámara, cuánto se ha levantado cada grupo, color, noche…) que pone escena.js según el scroll; solo se pinta cuando cambia.
   assets/planos/<nombre>.json: p volúmenes { g grupo, m material, z [de, a], t cuándo, r anillos, i triángulos, d recorrido si es corredera } · x triángulos sueltos · h trazos en 3D · l trazos en planta · luces. En cm, con y hacia abajo. */
const NG = 12, rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const COMUN = `precision highp float; uniform mat4 M; uniform float sube[${NG}], K; uniform float abre;
float paso1(float v, float t) { float q = clamp(v * (1. + K) - t * K, 0., 1.); return q * q * (3. - 2. * q); }
float deg(float g, float a[${NG}]) { float r = 0.; for (int i = 0; i < ${NG}; i++) if (abs(g - float(i)) < .5) r = a[i]; return r; }
vec3 lugar(vec3 p, vec4 k) { float s = max(paso1(deg(k.x, sube), k.y), .004); return vec3(p.x + k.z * abre, p.y, p.z > 0. ? p.z * s : p.z); }
`;
const VM = COMUN + `attribute vec3 p, n, ca, cb; attribute vec4 k; uniform float mate[${NG}], ver[${NG}]; uniform vec2 sol; uniform float sombra; varying vec3 vn, va, vb, vp; varying float vv;
void main() { vec3 q = lugar(p, k); vn = n; float m = paso1(deg(k.x, mate), k.y); va = ca; vb = mix(ca, cb, m); vp = q; vv = deg(k.x, ver); if (sombra > .01) q = vec3(q.xy + sol * max(q.z, 0.), 7.); if (vv < .002 || (sombra > .01 && k.w > .5)) { gl_Position = vec4(9., 9., 9., 1.); return; } gl_Position = M * vec4(q, 1.); }`;
const FM = `precision highp float; varying vec3 vn, va, vb, vp; varying float vv; uniform vec2 sol; uniform float sombra, noche, liso; uniform sampler2D luz; uniform vec4 lc; uniform vec3 enc, fondo;
void main() {
  if (sombra > .01) { gl_FragColor = vec4(.36, .2, .08, .16 * sombra * (1. - noche) * vv); return; }
  vec3 n = normalize(vn); float top = step(.5, abs(n.z)), k = mix(.62 + .38 * dot(n.xy, -normalize(sol)), 1., top) * mix(mix(.6, 1., smoothstep(0., 70., vp.z)), 1., top); vec3 c = vb * mix(vec3(.86, .775, .68), vec3(1.), clamp(max(k, liso), 0., 1.));   /* la sombra es cálida, nunca gris */
  if (noche > .001) {
    vec2 u = (vp.xy + n.xy * 16. * (1. - top) - lc.xy) / lc.zw; vec3 L = texture2D(luz, vec2(u.x, 1. - u.y)).rgb * enc; float l = 1. - exp(-1.05 * (L.r + L.g + L.b * .92)); l *= mix(mix(1.15, .62, smoothstep(0., 130., vp.z)), step(vp.z, 60.), top);
    vec3 no = c * (vec3(.17, .135, .125) + vec3(1.24, .93, .58) * l) + vec3(.05, .02, 0.) * l * l; c = mix(c, no, noche);
  }
  gl_FragColor = vec4(mix(fondo, c, vv), 1.);
}`;
const VL = COMUN + `attribute vec3 p, r, c; attribute vec4 k; attribute vec4 e; uniform vec2 res; uniform float gros; uniform float lin[${NG}], trz[${NG}]; varying float vs, vu, vo, va, vt; varying vec3 vc;
void main() { vec4 a = M * vec4(lugar(p, k), 1.), b = M * vec4(lugar(r, k), 1.); vec2 A = a.xy * res, B = b.xy * res, d = B - A; float L = length(d); d = L > .001 ? d / L : vec2(1., 0.); float w = (gros * k.w + 1.) * .5; vec4 q = e.y < .5 ? a : b;
  q.xy += (vec2(-d.y, d.x) * e.x * w + d * (e.y < .5 ? -.35 : .35)) * 2. / res * vec2(1.); q.z -= .0009; vs = e.x * w; vu = e.y; vo = e.z; vc = c; va = deg(k.x, lin); vt = deg(k.x, trz); gl_Position = va < .004 ? vec4(9., 9., 9., 1.) : q; }`;
const FL = `precision highp float; varying float vs, vu, vo, va, vt; varying vec3 vc; uniform float gros, trazo, noche; uniform vec3 tinta;
void main() { float tr = trazo * vt, q = clamp((tr * 1.35 - vo) / .35, 0., 1.); if (vu > q) discard; float a = va * clamp((gros * .5 + .5) - abs(vs), 0., 1.); vec3 c = mix(vc, tinta, noche * .85); if (tr < 1.) c = mix(c, vec3(.72, .4, .29), smoothstep(.12, 0., q - vu) * step(q, .999)); gl_FragColor = vec4(c, a * mix(1., .5, noche)); }`;
const VP = `precision highp float; attribute vec3 p; attribute float c; uniform mat4 M; uniform float esc, noche; uniform vec3 enc; varying float va; void main() { gl_Position = M * vec4(p, 1.); gl_Position.z -= .02; va = noche * (c < .5 ? enc.r : c < 1.5 ? enc.g : enc.b); gl_PointSize = clamp(esc * 78., 6., 120.); }`;
const FP = `precision highp float; varying float va; void main() { float d = length(gl_PointCoord - .5) * 2.; float n = smoothstep(.17, .08, d) * .8 + .3 * pow(max(0., 1. - d), 2.6); gl_FragColor = vec4(vec3(1., .86, .6) * n * va, 0.); }`;
const VC = `precision highp float; attribute vec2 p; uniform mat4 M; uniform vec4 v; void main() { float c = cos(v.z), s = sin(v.z); gl_Position = M * vec4(v.xy + vec2(c * p.x - s * p.y, s * p.x + c * p.y) * v.w, 9., 1.); gl_Position.z -= .0012; }`;
const FC = `precision highp float; uniform vec4 col; void main() { gl_FragColor = col; }`;

export class Axo {
  /* mats: por cada material, [papel, papel de la tapa, color, color de la tapa]; tinta: por grupo, color de línea y grosor */
  constructor(cv, { datos, mats, tintas, luz, canal, sol = [0.42, -0.3], K = 0.9 }) {
    Object.assign(this, { cv, datos, mats, tintas, urlLuz: luz, canal, sol, K }); this.need = true; this.listo = false; this.pide = null;
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.listo = false; }); cv.addEventListener("webglcontextrestored", () => { this.D && this.monta(); this.need = true; });
  }
  carga() { return (this.pide ||= fetch(this.datos).then((r) => r.json()).then(async (D) => { this.D = D; if (this.urlLuz) { const im = new Image(); im.src = this.urlLuz; await im.decode().then(() => (this.imLuz = im), () => 0); } this.monta(); })); }
  prog(v, f) { const g = this.gl, sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(o)); return o; }, p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, v)); g.attachShader(p, sh(g.FRAGMENT_SHADER, f)); g.linkProgram(p); const u = {}, a = {}; for (let i = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i--; ) { const n = g.getActiveUniform(p, i).name.replace("[0]", ""); u[n] = g.getUniformLocation(p, n); } for (let i = g.getProgramParameter(p, g.ACTIVE_ATTRIBUTES); i--; ) { const n = g.getActiveAttrib(p, i).name; a[n] = g.getAttribLocation(p, n); } return { p, u, a }; }
  monta() {
    const g = (this.gl = this.gl || this.cv.getContext("webgl", { alpha: true, antialias: true, stencil: true, premultipliedAlpha: true })); if (!g) return; const D = this.D;
    const P = [], N = [], KK = [], CA = [], CB = [], LP = [], LR = [], LK = [], LC = [], LE = []; let nv = 0, nl = 0; const cache = {}, col = (h) => (cache[h] ||= rgb(h));
    const [x0, y0, x1, y1] = D.caja, an = x1 - x0, al = y1 - y0, ord = (x, y) => Math.min(1, Math.max(0, ((x - x0) / an) * 0.62 + ((-y - y0) / al) * 0.38));
    const v = (x, y, z, n, k, c) => { P.push(x, y, z); N.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); KK.push(...k); CA.push(...col(c[0]), 255); CB.push(...col(c[1]), 255); nv++; };
    const linea = (a, b, g_, t, d = 0, m = 1, c) => { const T = this.tintas[g_] || ["#2a2420", 1], cc = col(c || T[0]), o = ord((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); for (const [s, e] of [[-1, 0], [1, 0], [-1, 1], [-1, 1], [1, 0], [1, 1]]) { LP.push(...a); LR.push(...b); LK.push(g_, t, d, m * T[1]); LC.push(...cc, 255); LE.push(s, e, o, 0); nl++; } };
    for (const p of D.p) {
      const [z0, z1] = p.z, k = [p.g, p.t, p.d || 0, z0 < 0 ? 1 : 0], [pa, pt, ca, ct] = this.mats[p.m], V = p.r.flatMap((r) => { const o = []; for (let i = 0; i < r.length; i += 2) o.push([r[i], -r[i + 1]]); return o; });
      for (const i of p.i) v(V[i][0], V[i][1], z1, [0, 0, 1], k, [pt, ct]);
      let base = 0; for (const r of p.r) { const n = r.length / 2, d = (i) => { const a = V[base + (i % n)], b = V[base + ((i + 1) % n)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
        for (let i = 0; i < n; i++) { const a = V[base + i], b = V[base + ((i + 1) % n)], e = d(i), f = d(i + n - 1), no = [-e[1], e[0], 0], c = [pa, ca];
          for (const [q, z] of [[a, z0], [b, z0], [b, z1], [a, z0], [b, z1], [a, z1]]) v(q[0], q[1], z, no, k, c);
          linea([...a, z1], [...b, z1], p.g, p.t, k[2]); if (z0 >= 0) { linea([...a, z0], [...b, z0], p.g, p.t, k[2], 0.7); if (e[0] * f[0] + e[1] * f[1] < 0.9) linea([...a, z0], [...a, z1], p.g, p.t, k[2]); } }
        base += n; }
    }
    for (const t of D.x || []) { const k = [t.g, t.t, 0, t.s ? 1 : 0], [pa, pt, ca, ct] = this.mats[t.m];   /* c: pieza cerrada, con las caras bien orientadas · s: sin sombra */ for (let i = 0; i < t.v.length; i += 9) { const q = [0, 3, 6].map((j) => [t.v[i + j], -t.v[i + j + 1], t.v[i + j + 2]]), a = q[1].map((w, j) => w - q[0][j]), b = q[2].map((w, j) => w - q[0][j]); let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const l = Math.hypot(...n) || 1; n = n.map((w) => w / l); if (!t.c && n[2] < 0) n = n.map((w) => -w); const c = t.c && n[2] > 0.9 ? [pt, ct] : [pa, ca]; for (const w of q) v(...w, n, k, c); } }
    for (const [g_, m, t, L, w = 1.1] of D.h || []) for (const f of L) for (let i = 0; i + 5 < f.length; i += 3) linea([f[i], -f[i + 1], f[i + 2]], [f[i + 3], -f[i + 4], f[i + 5]], g_, t, 0, w);
    for (const l of D.l || []) for (const f of l.v) for (let i = 0; i + 3 < f.length; i += 2) linea([f[i], -f[i + 1], -0.01 + (l.z || 0) * 0], [f[i + 2], -f[i + 3], -0.01], l.g, 0);
    const buf = (T, a) => { const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new T(a), g.STATIC_DRAW); return b; };
    this.malla = { n: nv, b: { p: [buf(Float32Array, P), 3, g.FLOAT], n: [buf(Int8Array, N), 4, g.BYTE], k: [buf(Float32Array, KK), 4, g.FLOAT], ca: [buf(Uint8Array, CA), 4, g.UNSIGNED_BYTE], cb: [buf(Uint8Array, CB), 4, g.UNSIGNED_BYTE] } };
    this.tra = { n: nl, b: { p: [buf(Float32Array, LP), 3, g.FLOAT], r: [buf(Float32Array, LR), 3, g.FLOAT], k: [buf(Float32Array, LK), 4, g.FLOAT], c: [buf(Uint8Array, LC), 4, g.UNSIGNED_BYTE], e: [buf(Float32Array, LE), 4, g.FLOAT] } };
    if (D.luces) this.pts = { n: D.luces.length, b: { p: [buf(Float32Array, D.luces.flatMap(([x, y, t]) => [x, -y, t === "L3" ? 100 : t === "L6" || t === "L7" ? 70 : 118])), 3, g.FLOAT], c: [buf(Float32Array, D.luces.map((l) => this.canal(l))), 1, g.FLOAT] } };
    const co = [], F = 0.5; for (let i = 0; i < 14; i++) { const a = -F + (2 * F * i) / 14, b = a + (2 * F) / 14; co.push(0, 0, Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b)); } this.nc = co.length / 2; for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12, b = ((i + 1) * Math.PI) / 12, r = 0.085; co.push(0, 0, Math.sin(a) * r, Math.cos(a) * r, Math.sin(b) * r, Math.cos(b) * r); } this.cono = { n: co.length / 2, b: { p: [buf(Float32Array, co), 2, g.FLOAT] } };
    const tx = g.createTexture(); g.bindTexture(g.TEXTURE_2D, tx); if (this.imLuz) g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, this.imLuz); else g.texImage2D(g.TEXTURE_2D, 0, g.RGB, 1, 1, 0, g.RGB, g.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0])); [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]].forEach(([a, b]) => g.texParameteri(g.TEXTURE_2D, a, b)); this.tx = tx;
    this.pm = this.prog(VM, FM); this.pl = this.prog(VL, FL); this.pp = this.pts && this.prog(VP, FP); this.pc = this.prog(VC, FC); this.listo = true; this.need = true;
  }
  tam(W, H, d) { this.W = W; this.H = H; const a = Math.round(W * d), b = Math.round(H * d); this.d = d; if (this.cv.width !== a || this.cv.height !== b) { this.cv.width = a; this.cv.height = b; } this.need = true; }
  /* cámara: { c centro en cm [x, y, z] (y del plano), az, el en grados, esc píxeles por cm, s centro en pantalla } */
  mira(C) {
    const a = (C.az * Math.PI) / 180, e = (C.el * Math.PI) / 180, sa = Math.sin(a), ca = Math.cos(a), se = Math.sin(e), ce = Math.cos(e), R = [ca, sa, 0], U = [-sa * se, ca * se, ce], F = [-sa * ce, ca * ce, -se], c = [C.c[0], -C.c[1], C.c[2]], dot = (u) => u[0] * c[0] + u[1] * c[1] + u[2] * c[2], kx = (2 * C.esc) / this.W, ky = (2 * C.esc) / this.H, kz = 1 / 9000, ox = (C.s[0] / this.W) * 2 - 1, oy = 1 - (C.s[1] / this.H) * 2;
    this.C = C; this.M = new Float32Array([R[0] * kx, U[0] * ky, F[0] * kz, 0, R[1] * kx, U[1] * ky, F[1] * kz, 0, R[2] * kx, U[2] * ky, F[2] * kz, 0, ox - dot(R) * kx, oy - dot(U) * ky, -dot(F) * kz, 1]);
  }
  pantalla([x, y, z]) { const m = this.M, X = x, Y = -y; return [((m[0] * X + m[4] * Y + m[8] * z + m[12] + 1) / 2) * this.W, ((1 - (m[1] * X + m[5] * Y + m[9] * z + m[13])) / 2) * this.H]; }
  /* números de las cotas, en un lienzo aparte: solo cuando la vista es plana (planta o alzado) y sin que se pisen */
  textos(cv, alfa, color) {
    const T = this.D && this.D.tx, W = this.W, H = this.H, d = this.d; if (!T) return; const hay = alfa.some((a) => a > 0.02); if (!hay && !this.conTextos) return; this.conTextos = hay; if (cv.width !== this.cv.width || cv.height !== this.cv.height) { cv.width = this.cv.width; cv.height = this.cv.height; } const x = cv.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); if (!hay) return;
    const tam = Math.max(10, Math.min(13, this.C.esc * 14)); x.font = `500 ${tam}px "Schibsted Grotesk", sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = color; const P = [];
    for (const [g, t, r, ...p] of T) { if (alfa[g] < 0.02) continue; const [a, b] = this.pantalla(p), w = x.measureText(t).width / 2 + 2, h = tam / 2 + 1, c = r ? [a - h, b - w, a + h, b + w] : [a - w, b - h, a + w, b + h]; if (P.some((q) => c[0] < q[2] && c[2] > q[0] && c[1] < q[3] && c[3] > q[1])) continue; P.push(c); x.globalAlpha = alfa[g]; x.save(); x.translate(a, b); if (r) x.rotate(-Math.PI / 2); x.fillText(t, 0, 0); x.restore(); }
    x.globalAlpha = 1;
  }
  une(q, b) { const g = this.gl; for (let i = 0; i < 8; i++) g.disableVertexAttribArray(i); for (const n in q.a) { const [bu, s, t] = b[n]; g.bindBuffer(g.ARRAY_BUFFER, bu); g.enableVertexAttribArray(q.a[n]); g.vertexAttribPointer(q.a[n], s, t, t !== g.FLOAT, 0, 0); } }
  /* E: { sube, mate, ver, lin (por grupo), trazo, abre, noche, enc, fondo, cono: [x, y, ángulo, radio, alfa] } */
  pinta(E) {
    const g = this.gl; if (!g || !this.listo || g.isContextLost()) return; g.viewport(0, 0, this.cv.width, this.cv.height); g.clearColor(0, 0, 0, 0); g.clearStencil(0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT | g.STENCIL_BUFFER_BIT);
    const comun = (u) => { g.uniformMatrix4fv(u.M, false, this.M); if (u.sube) g.uniform1fv(u.sube, E.sube); if (u.K) g.uniform1f(u.K, this.K); if (u.abre) g.uniform1f(u.abre, E.abre); if (u.noche) g.uniform1f(u.noche, E.noche); if (u.enc) g.uniform3fv(u.enc, E.enc); };
    let q = this.pm; g.useProgram(q.p); this.une(q, this.malla.b); comun(q.u); g.uniform1fv(q.u.mate, E.mate); g.uniform1fv(q.u.ver, E.ver); g.uniform2fv(q.u.sol, this.sol); g.uniform1f(q.u.sombra, 0); g.uniform1f(q.u.liso, E.liso || 0); g.uniform3fv(q.u.fondo, E.fondo); const l = this.D.luz || [0, 0, 1, 1]; g.uniform4f(q.u.lc, l[0], -l[3], l[2] - l[0], l[3] - l[1]); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tx); g.uniform1i(q.u.luz, 0);
    g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.disable(g.BLEND); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(1, 2); g.drawArrays(g.TRIANGLES, 0, this.malla.n); g.disable(g.POLYGON_OFFSET_FILL);
    g.enable(g.BLEND); g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false);
    if (E.noche < 0.98 && E.sombra > 0.02) { g.enable(g.STENCIL_TEST); g.stencilFunc(g.EQUAL, 0, 255); g.stencilOp(g.KEEP, g.KEEP, g.INCR); g.uniform1f(q.u.sombra, E.sombra); g.drawArrays(g.TRIANGLES, 0, this.malla.n); g.disable(g.STENCIL_TEST); }
    if (E.cono && E.cono[4] > 0.01) { q = this.pc; g.useProgram(q.p); this.une(q, this.cono.b); g.uniformMatrix4fv(q.u.M, false, this.M); const [x, y, an, r, al] = E.cono; g.uniform4f(q.u.v, x, -y, (-an * Math.PI) / 180, r); g.disable(g.DEPTH_TEST); g.uniform4f(q.u.col, 0.722, 0.4, 0.29, 0.42 * al); g.drawArrays(g.TRIANGLES, 0, this.nc); g.uniform4f(q.u.col, 0.722, 0.4, 0.29, al); g.drawArrays(g.TRIANGLES, this.nc, this.cono.n - this.nc); g.enable(g.DEPTH_TEST); }
    q = this.pl; g.useProgram(q.p); this.une(q, this.tra.b); comun(q.u); g.uniform1fv(q.u.lin, E.lin); g.uniform1fv(q.u.trz, E.trz); g.uniform2f(q.u.res, this.cv.width, this.cv.height); g.uniform1f(q.u.gros, (E.gros || 1) * this.d); g.uniform1f(q.u.trazo, E.trazo); g.uniform3f(q.u.tinta, 0.93, 0.82, 0.68); g.drawArrays(g.TRIANGLES, 0, this.tra.n);
    if (this.pts && E.noche > 0.01) { q = this.pp; g.useProgram(q.p); this.une(q, this.pts.b); comun(q.u); g.uniform1f(q.u.esc, this.C.esc * this.d); g.blendFunc(g.ONE, g.ONE); g.drawArrays(g.POINTS, 0, this.pts.n); }
    g.depthMask(true); this.need = false;
  }
}
