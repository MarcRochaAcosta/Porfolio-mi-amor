/* Nitidez de los mundos en 3D. El mundo se pinta más pequeño que la pantalla, pero cada fotograma mira medio píxel más allá que el anterior
   y todos se van sumando a la resolución de la pantalla: en movimiento no hay dientes de sierra ni parpadeo, y al parar un instante se ve todo el detalle.
   Lo ya sumado se lleva a su sitio nuevo con la profundidad; donde no encaja con lo que se ve ahora (algo se ha movido o acaba de aparecer), se descarta. */
import * as THREE from "./assets/vendor/three.module.min.js";

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }, VUELTA = 32;

export function conNitidez(M) {
  Object.assign(M.prototype, {
    juego() { const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o }), j = { rt: rt({ depthBuffer: true }), ao: new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), b: [rt(), rt(), rt(), rt(), rt()], hi: [rt(), rt()], pre: rt(), cl: [rt(), rt()] }; j.rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.FloatType); return j; },
    hazNitidez(Mat, tx, PV) {
      this.marcha = false; this.mC = Mat("uniform sampler2D t; varying vec2 u; void main(){ gl_FragColor = texture2D(t, u); gl_FragColor.a *= .35; }", { t: tx(null) }); this.nf = 0; this.vpA = new THREE.Matrix4(); this.vpI = new THREE.Matrix4(); this.fresca = true; const m4 = () => ({ value: new THREE.Matrix4() }), v2 = () => ({ value: new THREE.Vector2() });
      /* 1 · a la escala del mundo: exposición, sombra de contacto, luz y color separados (YCoCg) y distancia; en negativo, si es vegetación */
      this.mQ = Mat(`uniform sampler2D tC, tD, tA; uniform mat4 ip; uniform vec2 px; uniform float uEx, uAO; varying vec2 u;
        void main(){ vec4 t = texture2D(tC, u); vec3 c = max(t.rgb, 0.) * uEx; if (uAO > 0.) c *= mix(1., .25 * (texture2D(tA, u + px * vec2(1., 2.)).r + texture2D(tA, u + px * vec2(-2., 1.)).r + texture2D(tA, u + px * vec2(-1., -2.)).r + texture2D(tA, u + px * vec2(2., -1.)).r), uAO); c /= 1. + max(c.r, max(c.g, c.b));
          float d = texture2D(tD, u).r; vec4 p = ip * vec4(u * 2. - 1., d * 2. - 1., 1.); float inv = d > .99999 ? 0. : -p.w / p.z; gl_FragColor = vec4(dot(c, vec3(.25, .5, .25)), dot(c, vec3(.5, 0., -.5)), dot(c, vec3(-.25, .5, -.25)), t.a < .5 || t.a > 1.02 ? -inv : inv); }`,
        { tC: tx(this.rt.texture), tD: tx(this.rt.depthTexture), tA: tx(this.ao.texture), ip: m4(), px: v2(), uEx: { value: 1 }, uAO: { value: 0 } });
      /* 2 · a la resolución de la pantalla: lo de ahora se suma a lo acumulado, llevado a su sitio */
      this.mT = Mat(`uniform sampler2D tC, tH; uniform mat4 uInv, uAnt; uniform vec3 uCam, uFr; uniform vec2 px, po, uJ, uTt; uniform float uRaz, uN, uTinta, uQuieto, uBase; varying vec2 u;
        vec4 antes(vec2 q){   /* lectura cúbica: mover la imagen no la emborrona */
          vec4 n = texture2D(tH, q); if (q == u) return n; vec2 p = q / po, c = floor(p - .5) + .5, f = p - c, w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w = w1 + w2, a = (c - 1.) * po, b = (c + w2 / w) * po, d = (c + 2.) * po; float k = w.x * w.y; vec3 s = texture2D(tH, b).rgb * k;
          s += texture2D(tH, vec2(b.x, a.y)).rgb * w.x * w0.y + texture2D(tH, vec2(b.x, d.y)).rgb * w.x * w3.y + texture2D(tH, vec2(a.x, b.y)).rgb * w0.x * w.y + texture2D(tH, vec2(d.x, b.y)).rgb * w3.x * w.y; k += w.x * (w0.y + w3.y) + w.y * (w0.x + w3.x); return vec4(s / k, n.a); }
        vec3 brisa(vec3 w, float t){ float h = w.y - uBase; if (h < .2) return vec3(.8, 0., .5) * (sin(t * 1.7 + w.x * .55 + w.z * .35) * .5 + sin(t * 3.7 + w.x * 1.9) * .22) * h * h * 2.6;
          vec3 q = vec3(w.x, h, w.z); return vec3(.024, .013, .019) * (sin(t * 1.3 + q.x * .7 + q.z * .5) + .5 * sin(t * 3.1 + q.x * 2.1 + q.y * 1.7)) * (1. + .25 * h); }
        void main(){
          vec2 p = (u + uJ) / px, c = floor(p) + .5; vec4 k0 = texture2D(tC, c * px); vec3 cu = vec3(0.), m1 = vec3(0.), m2 = vec3(0.), mi = vec3(9.), ma = vec3(-9.); float W = 0., z = k0.a;
          for (int i = 0; i < 5; i++) { vec2 o = i == 0 ? vec2(0.) : i == 1 ? vec2(1., 0.) : i == 2 ? vec2(-1., 0.) : i == 3 ? vec2(0., 1.) : vec2(0., -1.); vec4 k = i == 0 ? k0 : texture2D(tC, (c + o) * px); vec2 e = (c + o - p) * uRaz; float w = exp(-1.9 * dot(e, e)); cu += k.rgb * w; W += w; m1 += k.rgb; m2 += k.rgb * k.rgb; mi = min(mi, k.rgb); ma = max(ma, k.rgb); if (abs(k.a) > abs(z)) z = k.a; }
          cu /= max(W, 1e-4); m1 /= 5.; m2 = sqrt(max(m2 / 5. - m1 * m1, 0.));
          vec4 lej = uInv * vec4(u * 2. - 1., .5, 1.); vec3 d = lej.xyz / lej.w - uCam; float iz = abs(z); d /= dot(d, uFr);   /* rayo con un metro de fondo */
          vec4 q; vec2 a; if (iz > 0. && z < 0.) { vec3 w = uCam + d / iz; w += brisa(w, uTt.y) - brisa(w, uTt.x); q = uAnt * vec4(w, 1.); } else q = uAnt * vec4(uCam * iz + d, iz); a = q.xy / q.w * .5 + .5; if (uQuieto > 0. && z >= 0.) a = u;
          float N = 0.; vec3 H = cu; if (uN > 0. && a.x > 0. && a.y > 0. && a.x < 1. && a.y < 1.) { vec4 g = antes(a); vec3 an = m2 * mix(1.1, 1.8, uQuieto) + .0012, lo = min(max(mi, m1 - an), cu), hi = max(min(ma, m1 + an), cu); if (uQuieto >= 1. && z >= 0.) { vec3 ex = vec3(.06) + an * 3.; lo -= ex; if (iz > 0.) lo.x -= 1.; hi += vec3(.012 + an.x * .6, ex.yz); } H = clamp(g.rgb, lo, hi); float s = length((g.rgb - H) / (an + .010)); N = min(g.a, z < 0. ? min(uN, 7.) : uN) / (1. + s * 1.4); }
          float T = N + W; gl_FragColor = vec4((H * N + cu * W) / max(T, 1e-4), min(T, max(uN, 1.))); }`,
        { tC: tx(this.pre.texture), tH: tx(null), uInv: m4(), uAnt: m4(), uCam: { value: new THREE.Vector3() }, uFr: { value: new THREE.Vector3() }, px: v2(), po: v2(), uJ: v2(), uTt: v2(), uBase: { value: this.C.suelo }, uRaz: { value: 1 }, uN: { value: 0 }, uTinta: { value: 0 }, uQuieto: { value: 0 } });
      /* dibujo a tinta: aristas y sombra se sacan antes de acumular, para que las líneas también queden finas */
      this.mP = Mat(`${PV} uniform sampler2D tC; uniform vec2 px; uniform float uEx; float inv(vec2 q){ vec4 p = ip * vec4(q * 2. - 1., texture2D(tD, q).r * 2. - 1., 1.); return -p.w / p.z; }
        void main(){ vec2 e = px * 1.1, q = u; float z = inv(q), a = inv(q + vec2(e.x, 0.)) + inv(q - vec2(e.x, 0.)) - 2. * z, b = inv(q + vec2(0., e.y)) + inv(q - vec2(0., e.y)) - 2. * z, d1 = inv(q + e) + inv(q - e) - 2. * z; float li = smoothstep(.007 + .0007 / max(z, .02), .03 + .0011 / max(z, .02), max(max(abs(a), abs(b)), abs(d1)) / max(z, .012)) * mix(.45, 1., smoothstep(.03, .14, z)); float l = dot(texture2D(tC, q).rgb, vec3(.2126, .7152, .0722)) * uEx; l = mix(1., l / (1. + l), smoothstep(.02, .10, z)); gl_FragColor = vec4(li, l, step(.99999, texture2D(tD, q).r), 1.); }`,
        { tD: tx(this.rt.depthTexture), tC: tx(this.rt.texture), ip: m4(), px: v2(), uEx: { value: 1 } });
    },
    /* dos juegos de lienzos: el de la pantalla entera para cuando se está quieto y, si el equipo va justo, otro menor mientras se anda, que en movimiento no se nota */
    mideJuego(j, a, b, A, B) { Object.assign(j, { ia: a, ib: b, A, B }); j.rt.setSize(a, b); j.pre.setSize(a, b); j.ao.setSize(a >> 1, b >> 1); [2, 2, 4, 4, 2].forEach((d, i) => j.b[i].setSize(a >> d, b >> d)); j.cl.forEach((t) => t.setSize(a >> 3, b >> 3)); j.hi.forEach((t) => t.setSize(A, B)); },
    usa(j) {
      Object.assign(this, j); const { ia: a, ib: b, A, B } = j, d = j.rt.depthTexture, c = j.rt.texture, U = (m, o) => Object.entries(o).forEach(([k, v]) => (v.isTexture ? (m.uniforms[k].value = v) : m.uniforms[k].value.set(...v))); U(this.mAO, { tD: d, px: [2 / a, 2 / b] }); U(this.mR, { tD: d }); U(this.mQ, { tC: c, tD: d, tA: j.ao.texture, px: [1 / a, 1 / b] }); U(this.mP, { tC: c, tD: d, px: [1 / a, 1 / b] }); U(this.mT, { tC: j.pre.texture, px: [1 / a, 1 / b], po: [1 / A, 1 / B] }); this.mT.uniforms.uRaz.value = A / a;
      U(this.mF, { tD: d, tCl: j.cl[1].texture, tB1: j.b[1].texture, tB2: j.b[3].texture, tR: j.b[4].texture, px: [1 / a, 1 / b], po: [1 / A, 1 / B] }); this.uMip.value = Math.log2(a / A) - 0.5; const cv = this.r.domElement; if (cv.width !== A || cv.height !== B) { cv.width = A; cv.height = B; } this.r.setViewport(0, 0, A / this.r.getPixelRatio(), B / this.r.getPixelRatio()); this.aoL = 0;
    },
    cambiaMarcha(si) { if (si === this.marcha || !this.enMarcha) return; const de = this.jgs[si ? 0 : 1], a = this.jgs[si ? 1 : 0]; this.mC.uniforms.t.value = de.hi[0].texture; this.pasada(this.mC, a.hi[0]); this.marcha = si; this.proxima = a; },   // el cambio se hace al empezar el fotograma siguiente
    /* antes de pintar: se mueve la cámara una fracción de píxel, distinta en cada fotograma */
    antes() {
      if (this.proxima) { this.usa(this.proxima); this.proxima = null; }
      const f = this.mF.uniforms, tinta = f.uTi.value > 0.98 && (this.plano || f.uCol.value === 0), mezcla = f.uTi.value > 0 && !tinta, n = (this.nf = (this.nf + 1) % 4096), c = this.cam, i = (n % VUELTA) + 1, j = mezcla ? [0, 0] : [halton(i, 2) - 0.5, halton(i, 3) - 0.5];
      if (tinta !== this.eraTinta) { this.eraTinta = tinta; this.fresca = true; } this.mAO.uniforms.uF.value = this.mR.uniforms.uF.value = this.uFot.value = mezcla ? 0 : n % 64; c.updateMatrixWorld(); this.vp = (this.vp || new THREE.Matrix4()).multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this.vpI.copy(this.vp).invert(); this.p8 = [c.projectionMatrix.elements[8], c.projectionMatrix.elements[9]];
      c.projectionMatrix.elements[8] -= (2 * j[0]) / this.ia; c.projectionMatrix.elements[9] -= (2 * j[1]) / this.ib; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); this.jj = j; return tinta;
    },
    acumula(tinta) {
      const u = this.mT.uniforms, c = this.cam, f = this.mF.uniforms; { const m = tinta ? this.mP : this.mQ, p = m.uniforms; p.ip.value.copy(c.projectionMatrixInverse); p.uEx.value = this.exp; if (p.uAO) p.uAO.value = this.nivel ? 0.85 : 0; this.pasada(m, this.pre); }
      let q = 0; for (let i = 0; i < 16; i++) q += Math.abs(this.vp.elements[i] - this.vpA.elements[i]); this.quieto = q < 1e-4 && !this.vivo ? Math.min(1, (this.quieto || 0) + 0.1) : 0; this.lento = q < 0.0012 ? Math.min(9, (this.lento || 0) + 1) : Math.max(0, Math.min(3, this.lento || 0) - 1); const h = this.hi, [x, y] = h;
      u.uCam.value.copy(c.position); c.getWorldDirection(u.uFr.value); u.uTt.value.set(this.U.uT.value, this.tA ?? this.U.uT.value); this.tA = this.U.uT.value; u.tH.value = x.texture; u.uTinta.value = tinta ? 1 : 0; u.uInv.value.copy(this.vpI); u.uAnt.value.copy(this.vpA); u.uJ.value.set(this.jj[0] / this.ia, this.jj[1] / this.ib); u.uQuieto.value = this.quieto; u.uN.value = this.fresca ? 0 : 5 + 21 * this.quieto; if (this.fresca) { this.fresca = false; } this.pasada(this.mT, y);
      h.reverse(); { const B = this.mB.uniforms, k = this.cl[0]; B.um.value = 0; B.t.value = this.pre.texture; B.d.value.set(1.6 / k.width, 0); this.pasada(this.mB, k); B.t.value = k.texture; B.d.value.set(0, 1.6 / k.height); this.pasada(this.mB, this.cl[1]); } this.vpA.copy(this.vp); f.tC.value = y.texture; f.uTinta.value = tinta ? 1 : 0; f.uEx.value = this.exp; c.projectionMatrix.elements[8] = this.p8[0]; c.projectionMatrix.elements[9] = this.p8[1]; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); if (this.lento >= 9) this.cambiaMarcha(false); else if (this.lento === 0) this.cambiaMarcha(true);
    },
    /* la foto: el doble de resolución, si cabe, y el promedio de muchos fotogramas */
    posa() { const t = this.U.uT.value, r = this.r, dp = Math.min(3, 3840 / this.W), A = Math.floor(this.W * dp), B = Math.floor(this.H * dp), m = this.enMarcha; r.setPixelRatio(dp); r.setSize(this.W, this.H, false); this.enMarcha = 0; this.proxima = null; this.mideJuego(this.jgs[0], Math.round(A * 0.6), Math.round(B * 0.6), A, B); this.usa(this.jgs[0]); this.fresca = true; for (let i = 0; i < 24; i++) this.pinta(); this.enMarcha = m; this.U.uT.value = t; },
  });
}
