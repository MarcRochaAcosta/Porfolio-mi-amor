/* Texturas procedurales (sin descargas): color + relieve (normal) + rugosidad, generadas en canvas. */
import * as THREE from "./assets/vendor/three.module.min.js";

const lcg = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const sstep = (t) => t * t * (3 - 2 * t);

/* campo de altura fractal, repetible */
export function heightField(N, base, oct, seed = 1) {
  const r = lcg(seed * 977 + 13), out = new Float32Array(N * N); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const f = base * (1 << o), g = new Float32Array(f * f); for (let i = 0; i < g.length; i++) g[i] = r();
    for (let y = 0; y < N; y++) { const fy = (y / N) * f, y0 = Math.floor(fy), ty = sstep(fy - y0), ya = y0 % f, yb = (y0 + 1) % f;
      for (let x = 0; x < N; x++) { const fx = (x / N) * f, x0 = Math.floor(fx), tx = sstep(fx - x0), xa = x0 % f, xb = (x0 + 1) % f;
        const v = (g[ya * f + xa] * (1 - tx) + g[ya * f + xb] * tx) * (1 - ty) + (g[yb * f + xa] * (1 - tx) + g[yb * f + xb] * tx) * ty; out[y * N + x] += v * amp; } }
    tot += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
export function normalFrom(h, N, strength = 2) {
  const c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), im = g.createImageData(N, N), d = im.data;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const L = h[y * N + ((x - 1 + N) % N)], R = h[y * N + ((x + 1) % N)], U = h[((y - 1 + N) % N) * N + x], D = h[((y + 1) % N) * N + x];
    let nx = (L - R) * strength, ny = (U - D) * strength, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * N + x) * 4; d[i] = (nx * 0.5 + 0.5) * 255; d[i + 1] = (ny * 0.5 + 0.5) * 255; d[i + 2] = (nz * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}
function grayFrom(h, N, lo, hi, tint = [1, 1, 1]) {
  const c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), im = g.createImageData(N, N), d = im.data;
  for (let i = 0; i < N * N; i++) { const v = lo + (hi - lo) * h[i]; d[i * 4] = v * tint[0]; d[i * 4 + 1] = v * tint[1]; d[i * 4 + 2] = v * tint[2]; d[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
}
function heightOfCanvas(c, N) { const d = c.getContext("2d").getImageData(0, 0, N, N).data, h = new Float32Array(N * N); for (let i = 0; i < N * N; i++) h[i] = d[i * 4] / 255; return h; }
const tex = (canvas, srgb, rep = [1, 1]) => { const t = new THREE.CanvasTexture(canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

export function buildTextures() {
  const T = {};
  /* yeso: grano fino, apenas visible, cambia la luz */
  { const N = 512, h1 = heightField(N, 6, 5, 3), h2 = heightField(N, 64, 2, 4); const h = h1.map((v, i) => v * 0.6 + h2[i] * 0.4);
    T.plaster = { map: tex(grayFrom(h1, N, 232, 255, [1, 0.985, 0.96]), true, [3, 2]), normal: tex(normalFrom(h, N, 1.1), false, [3, 2]) }; }

  /* parqué: tablillas con veta, nudos, juntas biseladas */
  { const N = 1024, col = document.createElement("canvas"), ht = document.createElement("canvas"), rg = document.createElement("canvas"); col.width = col.height = ht.width = ht.height = rg.width = rg.height = N;
    const c = col.getContext("2d"), hh = ht.getContext("2d"), rr = rg.getContext("2d"); const r = lcg(11);
    c.fillStyle = "#c4a070"; c.fillRect(0, 0, N, N); hh.fillStyle = "#808080"; hh.fillRect(0, 0, N, N); rr.fillStyle = "#999"; rr.fillRect(0, 0, N, N);
    const pw = N / 8; const tones = [[196, 158, 110], [204, 168, 120], [188, 150, 102], [199, 163, 116], [182, 146, 98]];
    for (let col_i = 0; col_i < 8; col_i++) { let y = -r() * 380; while (y < N) { const len = 330 + r() * 420, t = tones[(r() * tones.length) | 0], x0 = col_i * pw;
      c.fillStyle = `rgb(${t[0]},${t[1]},${t[2]})`; c.fillRect(x0 + 1.5, y + 1.5, pw - 3, len - 3);
      hh.fillStyle = "#909090"; hh.fillRect(x0 + 2, y + 2, pw - 4, len - 4);
      for (let k = 0; k < 46; k++) { const gx = x0 + 3 + r() * (pw - 6), a = 0.05 + r() * 0.16, wob = (r() - 0.5) * 6; c.strokeStyle = `rgba(${70 + r() * 40},${42 + r() * 25},20,${a})`; c.lineWidth = 0.6 + r() * 1.6; c.beginPath(); c.moveTo(gx, y + 3); c.bezierCurveTo(gx + wob, y + len * 0.3, gx - wob, y + len * 0.65, gx + wob * 0.5, y + len - 3); c.stroke();
        hh.strokeStyle = `rgba(0,0,0,${a * 0.9})`; hh.lineWidth = 0.8; hh.beginPath(); hh.moveTo(gx, y + 3); hh.bezierCurveTo(gx + wob, y + len * 0.3, gx - wob, y + len * 0.65, gx + wob * 0.5, y + len - 3); hh.stroke(); }
      if (r() < 0.35) { const kx = x0 + 18 + r() * (pw - 36), ky = y + 40 + r() * (len - 80); for (let q = 4; q > 0; q--) { c.strokeStyle = `rgba(80,48,22,${0.12 + q * 0.04})`; c.lineWidth = 1.4; c.beginPath(); c.ellipse(kx, ky, q * 3.2, q * 6.5, 0, 0, 7); c.stroke(); hh.strokeStyle = "rgba(0,0,0,.14)"; hh.beginPath(); hh.ellipse(kx, ky, q * 3.2, q * 6.5, 0, 0, 7); hh.stroke(); } }
      rr.fillStyle = `rgb(${130 + r() * 60},${130 + r() * 60},${130 + r() * 60})`; rr.fillRect(x0 + 2, y + 2, pw - 4, len - 4);
      y += len; } }
    c.strokeStyle = "rgba(40,24,10,.5)"; c.lineWidth = 2; hh.strokeStyle = "#202020"; hh.lineWidth = 4; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * pw, 0); c.lineTo(i * pw, N); c.stroke(); hh.beginPath(); hh.moveTo(i * pw, 0); hh.lineTo(i * pw, N); hh.stroke(); }
    T.floor = { map: tex(col, true, [3.2, 2.1]), normal: tex(normalFrom(heightOfCanvas(ht, N), N, 3.2), false, [3.2, 2.1]), rough: tex(rg, false, [3.2, 2.1]) }; }

  /* madera fina de mueble: veta vertical */
  { const N = 512, col = document.createElement("canvas"), ht = document.createElement("canvas"); col.width = col.height = ht.width = ht.height = N; const c = col.getContext("2d"), hh = ht.getContext("2d"), r = lcg(5);
    c.fillStyle = "#b98a5a"; c.fillRect(0, 0, N, N); hh.fillStyle = "#808080"; hh.fillRect(0, 0, N, N);
    for (let k = 0; k < 220; k++) { const x = r() * N, a = 0.05 + r() * 0.18, w = 0.5 + r() * 2.2, wob = (r() - 0.5) * 14; c.strokeStyle = `rgba(${70 + r() * 40},${40 + r() * 20},18,${a})`; c.lineWidth = w; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + wob, N * 0.33, x - wob, N * 0.66, x + wob * 0.4, N); c.stroke(); hh.strokeStyle = `rgba(0,0,0,${a})`; hh.lineWidth = w; hh.beginPath(); hh.moveTo(x, 0); hh.bezierCurveTo(x + wob, N * 0.33, x - wob, N * 0.66, x + wob * 0.4, N); hh.stroke(); }
    T.wood = { map: tex(col, true, [1, 1]), normal: tex(normalFrom(heightOfCanvas(ht, N), N, 2), false, [1, 1]) }; }

  /* tejido: trama cruzada, tintable por color del material */
  { const N = 256, col = document.createElement("canvas"), ht = document.createElement("canvas"); col.width = col.height = ht.width = ht.height = N; const c = col.getContext("2d"), hh = ht.getContext("2d"), r = lcg(9); const step = 4;
    c.fillStyle = "#e8e8e8"; c.fillRect(0, 0, N, N); hh.fillStyle = "#808080"; hh.fillRect(0, 0, N, N);
    for (let y = 0; y < N; y += step) for (let x = 0; x < N; x += step) { const over = ((x / step + y / step) % 2) === 0, j = r() * 24;
      c.fillStyle = `rgb(${over ? 238 - j : 214 - j},${over ? 238 - j : 214 - j},${over ? 238 - j : 214 - j})`; c.fillRect(x, y, step, step);
      hh.fillStyle = over ? "#b0b0b0" : "#606060"; hh.fillRect(x, y, step - 0.5, step - 0.5); }
    const fz = heightField(N, 16, 3, 21); const base = heightOfCanvas(ht, N); const mix = base.map((v, i) => v * 0.8 + fz[i] * 0.3);
    T.fabric = { map: tex(col, true, [6, 6]), normal: tex(normalFrom(mix, N, 2.4), false, [6, 6]) }; }

  /* cuero / bouclé grueso */
  { const N = 512, h = heightField(N, 40, 3, 31), h2 = heightField(N, 8, 3, 32); const m = h.map((v, i) => v * 0.7 + h2[i] * 0.3);
    T.leather = { map: tex(grayFrom(h2, N, 196, 255), true, [2, 2]), normal: tex(normalFrom(m, N, 2.8), false, [2, 2]) }; }

  /* mármol: venas */
  { const N = 512, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), r = lcg(41); const base = heightField(N, 3, 5, 42);
    const im = g.createImageData(N, N), d = im.data; for (let i = 0; i < N * N; i++) { const v = Math.abs(Math.sin(base[i] * 22 + (i % N) * 0.012)); const vein = Math.pow(1 - v, 14); const t = 236 - vein * 90 - base[i] * 14; d[i * 4] = t; d[i * 4 + 1] = t - 2; d[i * 4 + 2] = t - 6; d[i * 4 + 3] = 255; } g.putImageData(im, 0, 0);
    T.marble = { map: tex(c, true, [1, 1]) }; }

  /* alfombra rayada tejida */
  { const N = 512, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), r = lcg(51);
    g.fillStyle = "#cdbfa8"; g.fillRect(0, 0, N, N); const bands = [["#c3b49b", 6], ["#6f8f94", 10], ["#cdbfa8", 4], ["#b98a6e", 7], ["#cdbfa8", 28]]; let y = 0; while (y < N) for (const [cl, h] of bands) { g.fillStyle = cl; g.fillRect(0, y, N, h); y += h + 6; }
    const h = heightField(N, 128, 2, 52); T.rug = { map: tex(c, true, [1, 1]), normal: tex(normalFrom(h, N, 2.2), false, [1, 1]) }; }

  /* hoja: nervadura suave */
  { const N = 256, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"); g.fillStyle = "#5f8458"; g.fillRect(0, 0, N, N); g.strokeStyle = "rgba(210,235,190,.45)"; g.lineWidth = 3; g.beginPath(); g.moveTo(N / 2, 0); g.lineTo(N / 2, N); g.stroke(); g.lineWidth = 1.5; for (let y = 20; y < N; y += 22) { g.beginPath(); g.moveTo(N / 2, y); g.lineTo(0, y - 26); g.moveTo(N / 2, y); g.lineTo(N, y - 26); g.stroke(); }
    T.leaf = { map: tex(c, true, [1, 1]) }; }


  /* ladrillo visto encalado (1.2 m x 0.6 m por repetición) */
  { const N = 1024, col = document.createElement("canvas"), ht = document.createElement("canvas"); col.width = col.height = ht.width = ht.height = N; const c = col.getContext("2d"), hh = ht.getContext("2d"), r = lcg(77);
    c.fillStyle = "#cfc6b6"; c.fillRect(0, 0, N, N); hh.fillStyle = "#303030"; hh.fillRect(0, 0, N, N);
    const rows = 8, bh = N / rows, bw = N / 4;
    for (let y = 0; y < rows; y++) for (let x = -1; x < 5; x++) { const ox = (y % 2) * bw / 2, bx = x * bw + ox, by = y * bh, g = 218 + r() * 26, tone = r();
      c.fillStyle = `rgb(${g},${g - 6 - tone * 8},${g - 20 - tone * 14})`; c.fillRect(bx + 5, by + 5, bw - 10, bh - 10);
      for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(120,100,80,${r() * 0.12})`; c.fillRect(bx + 5 + r() * (bw - 14), by + 5 + r() * (bh - 14), 2 + r() * 8, 1 + r() * 3); }
      hh.fillStyle = `rgb(${150 + r() * 70},0,0)`.replace(/rgb\((\d+),0,0\)/, (m, v) => `rgb(${v},${v},${v})`); hh.fillRect(bx + 5, by + 5, bw - 10, bh - 10); }
    const fz = heightField(N, 24, 4, 78); const base = heightOfCanvas(ht, N); const mix = base.map((v, i) => v * 0.85 + fz[i] * 0.25);
    T.brick = { map: tex(col, true, [1, 1]), normal: tex(normalFrom(mix, N, 4.0), false, [1, 1]) }; }

  /* sombra de contacto (AO falso) */
  { const N = 128, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), gr = g.createRadialGradient(N / 2, N / 2, N * 0.05, N / 2, N / 2, N / 2); gr.addColorStop(0, "rgba(0,0,0,.55)"); gr.addColorStop(0.6, "rgba(0,0,0,.22)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, N, N); const t = new THREE.CanvasTexture(c); T.blob = t; }

  /* acero cepillado: vetas horizontales finas */
  { const N = 512, r = lcg(71), h = new Float32Array(N * N), slow = heightField(N, 2, 2, 72); const row = new Float32Array(N); for (let y = 0; y < N; y++) row[y] = r();
    for (let y = 0; y < N; y++) { const a = row[y], b = row[(y + 1) % N], c = row[(y + 2) % N]; for (let x = 0; x < N; x++) h[y * N + x] = 0.55 * (a * 0.5 + b * 0.3 + c * 0.2) + 0.45 * slow[y * N + x]; }
    T.steel = { map: tex(grayFrom(h, N, 196, 238, [0.98, 1, 1.02]), true, [1, 1]), normal: tex(normalFrom(h, N, 0.5), false, [1, 1]), rough: tex(grayFrom(h, N, 70, 125), false, [1, 1]) }; }
  /* granito grafito: motas finas */
  { const N = 512, h = heightField(N, 160, 2, 81), h2 = heightField(N, 8, 3, 82); const m = h.map((v, i) => v * 0.7 + h2[i] * 0.3);
    T.granite = { map: tex(grayFrom(m, N, 22, 78, [1, 1, 1.04]), true, [1, 1]), normal: tex(normalFrom(m, N, 0.6), false, [1, 1]) }; }
  /* plástico mate con grano muy fino */
  { const N = 256, h = heightField(N, 96, 2, 91);
    T.plastic = { map: tex(grayFrom(h, N, 238, 255, [1, 1, 0.98]), true, [1, 1]), normal: tex(normalFrom(h, N, 0.35), false, [1, 1]) }; }
  return T;
}
