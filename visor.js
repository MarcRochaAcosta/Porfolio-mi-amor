/* Visor: dibuja con la gráfica (WebGL) las dos cosas que hacen la navegación continua:
   - película: entre dos fotogramas no mezcla dos fotos, desplaza cada punto por donde se mueve (assets/recorrido/flujo.webp)
   - vista 360°: una panorámica que se mira arrastrando, con la misma cámara que el fotograma de la parada
   Las dos se funden entre sí, así que pasar del paseo a mirar alrededor no tiene corte. */
/* las imágenes son más pequeñas que muchas pantallas: se amplían con lectura cúbica y un enfoque que se modera solo donde ya hay contraste, en vez de estirarlas sin más */
export const NITIDA = `vec3 nitida(sampler2D s, vec2 uv, vec2 t, float k, float fino){   /* fino: 0 en movimiento (lectura normal, barata), 1 al parar */
  vec3 simple = texture2D(s, uv).rgb; if (fino <= 0.) return simple;
  vec2 p = uv * t, c = floor(p - .5) + .5, f = p - c, w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w = w1 + w2, a = (c - 1.) / t, b = (c + w2 / w) / t, d = (c + 2.) / t; float q = w.x * w.y;
  vec3 o = texture2D(s, b).rgb, n = texture2D(s, vec2(b.x, a.y)).rgb, z = texture2D(s, vec2(b.x, d.y)).rgb, e = texture2D(s, vec2(a.x, b.y)).rgb, g = texture2D(s, vec2(d.x, b.y)).rgb, r = o * q + n * w.x * w0.y + z * w.x * w3.y + e * w0.x * w.y + g * w3.x * w.y; r /= q + w.x * (w0.y + w3.y) + w.y * (w0.x + w3.x);
  vec3 mi = min(o, min(min(n, z), min(e, g))), ma = max(o, max(max(n, z), max(e, g))); float l = dot(ma, vec3(.3, .59, .11)), m = dot(mi, vec3(.3, .59, .11)), x = sqrt(clamp(min(m + .04, 1.04 - l) / max(l, .05), 0., 1.)) * k; r += (r - (n + z + e + g) * .25) * x; return mix(simple, clamp(r, mi - .02, ma + .02), fino); }`;
const VS = `attribute vec2 a; varying vec2 v; void main(){ v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;
const FS = `precision highp float; varying vec2 v;
uniform sampler2D A, B, M, P; uniform float t, esc, mezcla, pan, fino; uniform vec4 caja, celda; uniform vec2 px; uniform vec3 rx, ry, rz; uniform vec2 tg, tam, tamP;
${NITIDA}
vec2 mov(vec2 q){ q = clamp(q, px * .5, 1. - px * .5); vec2 c = vec2(celda.x + q.x * celda.z, celda.y + q.y * celda.w);
  return (vec2(texture2D(M, c).r, texture2D(M, c + vec2(celda.z, 0.)).r) * 255. - 128.) / 127. * esc; }
void main(){ vec2 s = vec2(v.x, 1. - v.y); vec3 c = vec3(0.);
  if (pan < 1.) { vec2 q = (s - caja.xy) / caja.zw;
    if (mezcla > .5) { vec2 m = mov(q); m = mov(q - m * t); m = mov(q - m * t); float k = smoothstep(.15, .85, t);
      vec2 a = q - m * t, b = q + m * (1. - t); float fa = step(abs(a.x - .5), .5) * step(abs(a.y - .5), .5), fb = step(abs(b.x - .5), .5) * step(abs(b.y - .5), .5);   /* lo que sale del borde lo pone la otra imagen */
      k = mix(k, 1. - fa, abs(fa - fb)); c = mix(nitida(A, a, tam, .5, fino), nitida(B, b, tam, .5, fino), k); }
    else c = nitida(A, q, tam, .5, fino); }
  if (pan > 0.) { vec2 q = (s - caja.xy) / caja.zw, n = vec2(q.x * 2. - 1., 1. - q.y * 2.) * tg; vec3 d = normalize(rz + rx * n.x + ry * n.y); float lon = atan(d.x, -d.z) / 6.2831853 + .5, lat = .5 - asin(clamp(d.y, -1., 1.)) / 3.1415927;
    c = mix(c, nitida(P, vec2(lon, lat), tamP, .45, 1.), pan); }
  gl_FragColor = vec4(c, 1.); }`;

export class Visor {
  constructor(canvas) {
    this.cv = canvas; const gl = (this.gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" })); this.ok = !!gl; if (!gl) return;
    const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
    this.u = {}; for (const n of ["A", "B", "M", "P", "t", "esc", "mezcla", "pan", "caja", "celda", "px", "rx", "ry", "rz", "tg", "tam", "tamP", "fino"]) this.u[n] = gl.getUniformLocation(p, n);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, "a"); const at = gl.getAttribLocation(p, "a"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    ["A", "B", "M", "P"].forEach((n, i) => gl.uniform1i(this.u[n], i)); this.max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    this.tex = new Map(); this.libres = []; this.ultimo = 0;
    this.negro = this.textura(new Uint8Array([239, 232, 220, 255]), 1, 1); this.flujo = null; this.pano = null;
  }
  /* sube una imagen a la gráfica; las texturas de fotogramas se reutilizan */
  textura(src, w, h, o) {
    const gl = this.gl, x = o || gl.createTexture(); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else if (o && o.w === src.width && o.h === src.height) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGB, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    x.w = src.width; x.h = src.height; for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x;
  }
  cuadro(im) {   // textura de un fotograma, con las seis últimas guardadas
    let x = this.tex.get(im); if (x) { this.tex.delete(im); this.tex.set(im, x); return x; }
    let vieja = null; if (this.tex.size >= 6) { const [k] = this.tex.keys(); vieja = this.tex.get(k); this.tex.delete(k); }
    x = this.textura(im, 0, 0, vieja); this.tex.set(im, x); return x;
  }
  vacia() { for (const x of this.tex.values()) this.gl.deleteTexture(x); this.tex.clear(); }
  setFlujo(im, meta) { if (this.flujo) this.gl.deleteTexture(this.flujo); this.flujo = im ? this.textura(im) : null; this.meta = meta; }
  setPano(im) { if (this.pano) this.gl.deleteTexture(this.pano); this.pano = im ? this.textura(im) : null; }
  medida(w, h) { if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } }
  /* a, b = fotogramas; i = número del primero; t = 0–1 entre ellos; caja = encuadre (x, y, ancho, alto en fracción de pantalla)
     vista = { rumbo, yaw, pitch, f }, en radianes; pan = 0 película, 1 panorámica */
  dibuja({ a, b, i, t = 0, cruz = false, caja = [0, 0, 1, 1], pan = 0, fino = 1, vista }) {
    const gl = this.gl, u = this.u, m = this.meta, mov = !!(b && (cruz || this.flujo) && t > 0.002);   // cruz: fundido sin movimiento (foto fija sobre su fotograma)
    gl.viewport(0, 0, this.cv.width, this.cv.height);
    const pon = (n, x) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x); };
    const xa = a ? this.cuadro(a) : this.negro, xb = mov ? this.cuadro(b) : xa; pon(0, xa); pon(1, xb); pon(2, this.flujo || this.negro); pon(3, this.pano || this.negro);
    if (!this.pano) pan = 0; gl.uniform2f(u.tam, xa.w || 1, xa.h || 1); if (this.pano) gl.uniform2f(u.tamP, this.pano.w, this.pano.h); gl.uniform1f(u.pan, pan); gl.uniform1f(u.fino, fino); gl.uniform1f(u.mezcla, mov ? 1 : 0); gl.uniform1f(u.t, t); gl.uniform4f(u.caja, ...caja);
    if (mov) { gl.uniform1f(u.esc, cruz ? 0 : m.e[i]); if (!cruz) gl.uniform4f(u.celda, (i % m.cols) / m.cols, Math.floor(i / m.cols) / m.rows, 0.5 / m.cols, 1 / m.rows); if (!cruz) gl.uniform2f(u.px, 1 / m.tw, 1 / m.th); }
    if (pan > 0) { const { yaw, pitch, f } = vista, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), th = Math.tan(f / 2);
      gl.uniform3f(u.rz, sy * cp, sp, -cy * cp); gl.uniform3f(u.rx, cy, 0, sy); gl.uniform3f(u.ry, -sy * sp, cp, cy * sp); gl.uniform2f(u.tg, th * ((caja[2] * this.cv.width) / (caja[3] * this.cv.height)), th); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

/* descarga y descodifica fuera del hilo principal; opts de tamaño para gráficas con poca memoria */
export async function pide(url) {   // si el servidor falla un momento, lo vuelve a intentar
  for (let k = 1; ; k++) { const r = await fetch(url).catch((e) => { if (k > 2) throw e; return null; }); if (r && (r.ok || r.status === 404 || k > 2)) return r; await new Promise((f) => setTimeout(f, 500 * k)); } }
export async function mapaBits(url, opts) { const r = await pide(url); if (!r.ok) throw new Error(url); return createImageBitmap(await r.blob(), { colorSpaceConversion: "none", ...opts }); }

/* arrastrar para mirar: devuelve el ángulo pedido (con inercia) y deja el desplazamiento vertical para la página en pantallas táctiles */
export class Mirada {
  constructor(el, { puede = () => true, alMover = () => {}, libre = false } = {}) {
    this.yaw = this.pitch = this.gy = this.gp = 0; this.vy = 0; this.f = 1; this.activa = false; let id = null, x = 0, y = 0, t = 0;
    el.style.touchAction = libre ? "none" : "pan-y";
    el.addEventListener("pointerdown", (e) => { if (!puede(e) || e.button) return; id = e.pointerId; x = e.clientX; y = e.clientY; t = performance.now(); this.vy = 0; this.movido = 0; });
    addEventListener("pointermove", (e) => { if (e.pointerId !== id) return; const dx = e.clientX - x, dy = e.clientY - y, k = this.f / innerHeight, dt = Math.max(1, performance.now() - t); this.movido += Math.abs(dx) + Math.abs(dy); if (this.movido < 5) return;
      if (!this.activa) { this.activa = true; document.body.classList.add("mirando"); alMover(); } x = e.clientX; y = e.clientY; t += dt; this.gy -= dx * k; this.vy = this.vy * 0.6 - ((dx * k) / dt) * 0.4; if (e.pointerType === "mouse" || libre) this.gp = Math.max(-0.75, Math.min(0.75, this.gp + dy * k)); });
    const fin = (e) => { if (e.pointerId !== id) return; id = null; if (this.activa) { this.activa = false; document.body.classList.remove("mirando"); if (performance.now() - t < 80) this.gy += Math.max(-0.9, Math.min(0.9, this.vy * 260)); } };
    addEventListener("pointerup", fin); addEventListener("pointercancel", fin);
  }
  gira(d) { this.gy += d; }
  centra() { const v = Math.round(this.yaw / (2 * Math.PI)) * 2 * Math.PI; this.yaw -= v; this.gy = 0; this.gp = 0; }   // vuelve a mirar al frente por el lado corto
  paso(dt, rapidez = 9) { const k = 1 - Math.exp(-dt * rapidez); this.yaw += (this.gy - this.yaw) * k; this.pitch += (this.gp - this.pitch) * k; const quieto = Math.abs(this.gy - this.yaw) + Math.abs(this.gp - this.pitch) < 2e-4; if (quieto) { this.yaw = this.gy; this.pitch = this.gp; } return !quieto; }
  get lejos() { return Math.abs(this.yaw) + Math.abs(this.pitch); }
}
