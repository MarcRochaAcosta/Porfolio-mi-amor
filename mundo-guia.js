/* Moverse por los mundos en 3D sin ser jugador: se pulsa un sitio (o se elige en el mapa) y se va andando hasta allí,
   rodeando los muebles, abriendo la puerta y subiendo la escalera. También el paseo guiado y el aro que marca adónde se va.
   Todo se calcula sobre la misma rejilla de choques de mundo.js, así que vale igual con la obra a medias. */
import * as THREE from "./assets/vendor/three.module.min.js";
import { PANOS, poseAt } from "./recorrido.js?v=4";

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const PASO = 0.16, LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const giro = (a) => { a %= 2 * Math.PI; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };

/* ---------- sitios a los que se puede ir: p = dónde se está de pie, t = adónde se mira ---------- */
const ALTA = new Set(["dormp", "dorm2", "dorm3", "bano", "distribuidor", "balcon", "vestidor"]);
export const SITIOS = {
  casa: Object.fromEntries([...Object.keys(PANOS).map((k) => { const P = PANOS[k], q = P.key !== undefined ? poseAt(P.key) : P; return [k, { p: [q.p[0], ALTA.has(k) ? 2.8 : 0, q.p[2]], t: q.t }]; }),
    ["vestidor", { p: [9.7, 2.8, 3.8], t: [9.6, 3.7, 7] }], ["entrada", { p: [1.15, 0, 5.85], t: [2.9, 1.2, 7.2] }], ["escalera", { p: [2.75, 0, 4.2], t: [1.5, 1.7, 1] }], ["aseo", { p: [3.1, 0, 8.55], t: [0.7, 0.9, 8.1] }], ["cocina", { p: [4.75, 0, 4.4], t: [7.6, 1.05, 1.5] }], ["bano", { p: [8.95, 2.8, 2.45], t: [10.4, 3.7, 0.8] }], ["dorm2", { p: [4.1, 2.8, 4.1], t: [6.9, 3.5, 1.2] }], ["dorm3", { p: [1.7, 2.8, 7.25], t: [2.9, 3.5, 8.8] }], ["distribuidor", { p: [2.9, 2.8, 6.1], t: [1.7, 3.6, 1.4] }], ["jardin", { p: [-7.4, -0.07, 9.6], t: [2, 2.2, 5.4] }], ["aire", { p: [-7.5, 8.2, 15.5], t: [5.2, 1.6, 4.6], vuela: 1 }]]),
  cocina: { c: { p: [-1.95, 0.21, 2.02], t: [0.9, 1.15, -1.3] }, jardin: { p: [-3.4, 0.1, 4.3], t: [0, 1.1, 0] }, aire: { p: [-4.6, 3.4, 5.4], t: [0, 0.8, 0], vuela: 1 } },
};
const DELANTE = { fachada: [-5, -0.07, 6.6], acceso: [-2, -0.07, 6.1] };   // piezas que se ven desde fuera
/* paseo guiado: por dónde se pasa y en qué orden. «ficha» abre la de la pieza; «hora» lleva el sol a esa hora */
export const PASEOS = {
  casa: [{ s: "jardin", n: "El jardín", x: "La llegada a la casa" }, { s: "entrada" }, { s: "salon" }, { f: "comedor" }, { s: "terraza" }, { s: "cocina" }, { s: "escalera" }, { s: "dormp" }, { s: "balcon", n: "El balcón", x: "Cae la tarde", hora: 19.7 }, { s: "dorm2" }, { s: "aire", n: "Desde el aire", x: "La casa entera, ya de noche", hora: 21.4 }],
  cocina: [{ s: "c", n: "Cocina con isla", x: "El modelo original de Noa" }, { f: "isla" }, { f: "campana" }, { f: "grifo" }, { f: "cafetera" }, { f: "sillas" }, { f: "lampara", hora: 19.6 }, { s: "jardin", n: "Desde la tarima", x: "La cocina encendida, de noche", hora: 21.4 }],
};

export function conGuia(M) {
  Object.assign(M.prototype, {
    /* ---------- rayos ---------- */
    tapado(a, b, margen = 0.5) { const d = V3().subVectors(b, a), L = d.length() - margen; d.normalize(); for (let t = 0.15; t < L; t += 0.07) if (this.macizo(a.x + d.x * t, a.y + d.y * t, a.z + d.z * t)) return true; return false; },
    macizo(x, y, z) { const i = this.hay(x, y, z, true); return i >= 0 && !this.vx.v[i]; },   // el vidrio se atraviesa con la vista
    /* adónde se iría pulsando en ese punto de la pantalla (de -1 a 1) */
    rayo(nx = 0, ny = 0) {
      const o = this.cam.position, d = V3(nx, ny, 0.5).unproject(this.cam).sub(o).normalize(), s = this.C.suelo;
      for (let t = 0.3; t < 26; t += 0.045) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y <= s) return { x, y: s, z, suelo: true, d: t };
        if (this.macizo(x, y, z)) { const f = this.piso(x, z, y + 0.06, 0.08), llano = Math.abs(f - y) < 0.12 && !this.macizo(x, f + 0.2, z) && d.y < 0 && !this.choca(x, z, f); if (llano) return { x, y: f, z, suelo: true, d: t }; const bx = x - d.x * 0.4, bz = z - d.z * 0.4; return { x: bx, y: this.piso(bx, bz, Math.min(y, this.pos.y + 1), 0.05), z: bz, suelo: false, d: t }; } }
      return null;
    },
    /* ---------- camino a pie (A*): casillas de 16 cm; cada una recuerda a qué altura se pisa ---------- */
    ruta(b, cerca = 0.24) {
      const a = this.pos, c = this.C.caja, x0 = Math.min(c[0], a.x, b[0]) - 1, x1 = Math.max(c[3], a.x, b[0]) + 1, z0 = Math.min(c[2], a.z, b[2]) - 1, z1 = Math.max(c[5], a.z, b[2]) + 1, visto = new Map(), H = [], h = (n) => Math.hypot(n.x - b[0], n.z - b[2]) + Math.abs(n.y - b[1]) * 1.6;
      const mete = (n) => { let i = H.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (H[p].f <= n.f) break; H[i] = H[p]; i = p; } H[i] = n; };
      const saca = () => { const r = H[0], u = H.pop(); if (H.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= H.length) break; if (k + 1 < H.length && H[k + 1].f < H[k].f) k++; if (H[k].f >= u.f) break; H[i] = H[k]; i = k; } H[i] = u; } return r; };
      const clave = (i, k, y) => ((i + 2048) * 4096 + k + 2048) * 64 + Math.round((y + 1) / 0.4); this.pasaP = true; const n0 = { x: a.x, y: a.y, z: a.z, i: 0, k: 0, g: 0, de: null }; n0.f = n0.h = h(n0); visto.set(clave(0, 0, a.y), n0); mete({ f: n0.f, m: n0 }); let mejor = n0, fin = null, v = 0;
      while (H.length && v++ < 45000) { const n = saca().m; if (n.ya) continue; n.ya = true; if (n.h < mejor.h) mejor = n; if (n.h < cerca) { fin = n; break; }
        for (const [di, dk] of LADOS) { const i = n.i + di, k = n.k + dk, x = a.x + i * PASO, z = a.z + k * PASO; if (x < x0 || x > x1 || z < z0 || z > z1) continue; const y = this.piso(x, z, n.y); if (Math.abs(y - n.y) > 0.43) continue; const q = clave(i, k, y); let m = visto.get(q); if (m && m.ya) continue;
          if (!m) { m = { x, y, z, i, k, g: 1e9 }; m.h = h(m); m.no = this.choca(x, z, y); m.pega = !m.no && this.choca(x, z, y, 0.38) ? 1.7 : 1; visto.set(q, m); } if (m.no) continue; const g = n.g + PASO * (di && dk ? 1.414 : 1) * m.pega; if (g < m.g) { m.g = g; m.f = g + m.h; m.de = n; mete({ f: m.f, m }); } } }
      if (!fin && mejor.h < 1.5) fin = mejor; if (!fin) { this.pasaP = false; return null; }
      const L = []; for (let n = fin; n; n = n.de) L.unshift(n); const P = [L[0]]; for (let i = 0; i < L.length - 1; ) { let j = Math.min(L.length - 1, i + 70); while (j > i + 1 && !this.recto(L[i], L[j])) j -= j - i > 12 ? 4 : 1; j = Math.max(j, i + 1); P.push(L[j]); i = j; }
      this.pasaP = false; return P.map((n) => [n.x, n.y, n.z]);
    },
    recto(a, b) { const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / 0.1); let y = a.y; for (let i = 1; i <= n; i++) { const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n, h = this.piso(x, z, y); if (Math.abs(h - y) > 0.3 || this.choca(x, z, h, 0.27)) return false; y = h; } return Math.abs(y - b.y) < 0.3; },
    /* ir andando a un sitio; si a pie no se puede (la escalera aún no está, por ejemplo), se va volando */
    va(b, { mira = null, fin = null } = {}) {
      this.camino = this.guia = null; const P = this.modo === "dron" ? null : this.ruta(b); if (!P) { const t = mira || [b[0] + (b[0] - this.pos.x), b[1] + 1.4, b[2] + (b[2] - this.pos.z) + 0.01]; this.aire = false; this.ve(b, t, clamp(1 + this.pos.distanceTo(V3(...b)) * 0.22, 1.2, 3.6), fin); return false; }
      const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2])); const L = S[S.length - 1], q = this.C.puerta.paso, cruza = P.some((p, i) => i && [0.1, 0.3, 0.5, 0.7, 0.9].some((t) => { const x = P[i - 1][0] + (p[0] - P[i - 1][0]) * t, z = P[i - 1][2] + (p[2] - P[i - 1][2]) * t; return x > q[0] - 0.3 && x < q[1] + 0.3 && z > q[2] - 0.3 && z < q[3] + 0.3 && p[1] < 1; }));
      this.camino = { P, S, L, s: 0, v: 0, t: 0, mira, fin, cruza, max: L > 10 ? 3.1 : L > 5 ? 2.5 : 2 }; return true;
    },
    enCamino(s) { const { P, S } = this.camino; let i = 1; while (i < P.length - 1 && S[i] < s) i++; const k = P.length > 1 ? clamp((s - S[i - 1]) / Math.max(1e-4, S[i] - S[i - 1])) : 1, a = P[Math.max(0, i - 1)], b = P[Math.min(i, P.length - 1)]; return [a[0] + (b[0] - a[0]) * k, a[2] + (b[2] - a[2]) * k]; },
    camina(dt) {
      const C = this.camino, p = this.pos, resta = C.L - C.s, q = this.C.puerta; let tope = C.max;
      if (C.cruza && this.puertaM < 0.5) { const l = Math.hypot(p.x - (q.paso[0] + q.paso[1]) / 2, p.z - (q.paso[2] + q.paso[3]) / 2); if (l < 1.7) { this.puertaM = 1; this.son.puerta(); } } if (C.cruza && this.puerta < 0.55 && this.og > this.pTiempo) { const l = Math.hypot(p.x - (q.paso[0] + q.paso[1]) / 2, p.z - (q.paso[2] + q.paso[3]) / 2); if (l < 0.95) tope = 0; }
      C.v = Math.min(C.v + dt * 4.5, tope, Math.sqrt(5 * Math.max(0, resta)) + 0.12); C.s = Math.min(C.L, C.s + C.v * dt); const [x, z] = this.enCamino(C.s), e = 1 - Math.exp(-dt * 8), ax = p.x, az = p.z; p.x += (x - p.x) * e; p.z += (z - p.z) * e; const g = this.piso(p.x, p.z, p.y, 0.5); p.y = g; this.vel.set((p.x - ax) / Math.max(dt, 1e-3), 0, (p.z - az) / Math.max(dt, 1e-3)); this.pisa(false);
      /* la mirada va por delante; al llegar, a lo que se venía a ver */
      const cerca = resta < 1.3 && C.mira; let dx, dy = 0, dz; if (cerca) { dx = C.mira[0] - p.x; dz = C.mira[2] - p.z; dy = Math.atan2(C.mira[1] - (p.y + this.ojo), Math.hypot(dx, dz)); } else { const [u, w] = this.enCamino(Math.min(C.L, C.s + 1.5)); dx = u - p.x; dz = w - p.z; }
      let falta = 0; if (!C.ojos && Math.hypot(dx, dz) > 0.12) { falta = giro(Math.atan2(-dx, -dz) - this.gy); const k = 1 - Math.exp(-dt * 3.4); this.gy += clamp(falta * k, -2.8 * dt, 2.8 * dt); this.gx += (dy - this.gx) * (1 - Math.exp(-dt * 2.6)); }
      if (resta < 0.01 && Math.hypot(x - p.x, z - p.z) < 0.03) { C.t += dt; if (Math.abs(falta) < 0.03 || C.t > 1.8 || !C.mira) { this.camino = null; this.vel.set(0, 0, 0); C.fin && C.fin(); } }
    },
    /* desde dónde se ve bien una pieza: el hueco libre y sin nada delante más cómodo */
    frente(f) {
      const at = V3(...f.at); if (this.q === "casa" && DELANTE[f.id]) return DELANTE[f.id]; const base = this.q === "casa" ? (f.at[1] > 2.8 ? 2.8 : 0) : 0.21; const obj = this.obj.find((x) => x.ficha && x.ficha.id === f.id), tope = obj ? obj.r - 0.06 : 9; let b = null, m = 1e9;
      for (const r of [1.25, 1.55, 1.9, 2.3]) for (let k = 0; k < 20; k++) { const x = at.x + Math.cos(k * 0.314) * r, z = at.z + Math.sin(k * 0.314) * r, y = this.piso(x, z, base, 0.3); if (Math.abs(y - base) > 0.12 || this.choca(x, z, y, 0.26) || at.distanceTo(V3(x, y + this.ojo, z)) > tope || this.tapado(V3(x, y + this.ojo, z), at, 0.62)) continue; const w = Math.abs(r - 1.7) * 1.5 + Math.hypot(x - this.pos.x, z - this.pos.z) * 0.2; if (w < m) { m = w; b = [x, y, z]; } }
      return b;
    },
    irA(id, fin) { const s = SITIOS[this.q][id]; if (!s) return; if (s.vuela) { this.modo = "dron"; this.camino = null; this.ve([s.p[0], s.p[1] - this.ojo, s.p[2]], s.t, 3.2, fin); return; } if (this.modo === "dron") { this.ve(s.p, s.t, 2.4, () => { this.modo = "andar"; fin && fin(); }); return; } this.va(s.p, { mira: s.t, fin }); },
    irAPieza(f, fin) { const p = this.frente(f), ya = () => { const o = this.obj.find((x) => x.ficha && x.ficha.id === f.id); if (o && this.og >= o.de) o.haz(); fin && fin(); }; if (!p) return ya(); if (this.modo === "dron") return this.ve(p, f.at, 2.4, () => { this.modo = "andar"; ya(); }); this.va(p, { mira: f.at, fin: ya }); },
    ponte(id) { const s = SITIOS[this.q][id]; if (s) this.planta(s.p, s.t); },
    pontePieza(id) { const f = this.C.fichas.find((x) => x.id === id), p = f && this.frente(f); if (p) this.planta(p, f.at); },
    planta(p, t) { this.pos.set(...p); this.altura = p[1]; this.vel.set(0, 0, 0); this.aire = false; const d = V3(...t).sub(V3(p[0], p[1] + this.ojo, p[2])); this.gy = Math.atan2(-d.x, -d.z); this.gx = Math.atan2(d.y, Math.hypot(d.x, d.z)); },
    /* ---------- lo que hay debajo del dedo o del cursor ---------- */
    bajo(nx, ny, px) { const W = this.W / 2, H = this.H / 2, o = this.cam.position; let b = null, m = px; for (const x of this.obj) { if (this.og < x.de) continue; const v = V3(...x.at), l = v.distanceTo(o); if (l > 12) continue; const q = v.clone().project(this.cam); if (q.z > 1) continue; const d = Math.hypot((q.x - nx) * W, (q.y - ny) * H); if (d < m && !this.tapado(o, v, 0.62)) { m = d; b = x; } } return b; },
    toca(nx, ny, px = 30) {   // pulsar: se usa lo que hay; si está lejos, se va primero; si es suelo, se va
      const o = px && this.bajo(nx, ny, px); if (o) { const l = V3(...o.at).distanceTo(this.cam.position); if (l < o.r) return o.haz(); if (o.ficha) return this.irAPieza(o.ficha); const p = this.frente({ id: "", at: o.at }); if (p) return this.va(p, { mira: o.at, fin: () => o.haz() }); }
      if (this.modo === "dron") return; const r = this.rayo(nx, ny); if (r && Math.hypot(r.x - this.pos.x, r.z - this.pos.z) > 0.35) { this.va([r.x, r.y, r.z]); if (this.camino && r.suelo) this.destino = r; }
    },
    /* aro en el suelo: adónde se iría, o adónde se está yendo */
    aro(nx, ny, ver, dt) {
      if (!this.ar) { const m = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide }), g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.RingGeometry(0.17, 0.2, 48), m), new THREE.Mesh(new THREE.CircleGeometry(0.035, 24), m)); g.rotation.x = -Math.PI / 2; g.renderOrder = 7; g.children.forEach((c) => (c.renderOrder = 7)); this.ar = g; this.arM = m; this.esc.add(g); }
      const A = this.ar, r = this.camino ? this.destino : ver && !this.guia ? this.rayo(nx, ny) : null, on = r && r.suelo && r.d < 11; if (!this.camino) this.destino = null; if (on) { const v = V3(r.x, r.y + 0.014, r.z); if (this.arM.opacity < 0.05) A.position.copy(v); else A.position.lerp(v, 1 - Math.exp(-dt * 22)); }
      const k = this.camino ? 1 + Math.sin(this.t * 5) * 0.08 : 1, l = A.position.distanceTo(this.cam.position); A.scale.setScalar(k * clamp(0.6 + l * 0.12, 0.8, 2)); this.arM.opacity += ((on ? 0.85 : 0) - this.arM.opacity) * (1 - Math.exp(-dt * 10)); this.arM.color.setRGB(1, 0.95, 0.86).multiplyScalar(1.15 / Math.max(0.3, this.exp || 1)); A.visible = this.arM.opacity > 0.02;
    },
  });
}

/* ---------- paseo guiado: va solo de sitio en sitio; cualquier tecla de andar lo deja ---------- */
export class Paseo {
  constructor(M, { di, alCambiar }) { Object.assign(this, { M, di, alCambiar, L: PASEOS[M.q], i: -1, on: false, espera: 0 }); }
  empieza() { const M = this.M; M.auto = 0; M.meta = M.N; this.on = true; this.i = -1; this.a(0); }
  a(i) {
    if (i >= this.L.length) return this.deja(true); this.i = Math.max(0, i); const s = this.L[this.i], M = this.M, f = s.f && M.C.fichas.find((x) => x.id === s.f), sala = M.C.salas.find((x) => x.id === s.s); this.n = s.n || (f ? f.name : sala ? sala.n : ""); this.espera = 0; this.quieto = false; if (s.hora) { M.hm = s.hora; M.lamp = null; } else if (M.hora !== M.C.hora && !M.hm && this.i < 2) M.hm = M.C.hora;
    const ya = () => { this.espera = f ? 4.4 : 4; if (!f) this.di(this.n, s.x || (sala ? `${sala.m2} m²` : "")); }; this.alCambiar(this); f ? M.irAPieza(f, ya) : M.irA(s.s, ya);
  }
  deja(acaba) { if (!this.on) return; this.on = false; this.espera = 0; const M = this.M; if (!acaba) { M.camino = M.guia = null; if (M.modo === "dron" && M.pos.y < 2) M.modo = "andar"; } this.alCambiar(this); if (acaba) this.di("Ahora, a tu aire", "Sigue por donde quieras"); }
  paso(dt) { if (!this.on || !this.espera) return; const M = this.M; if (!this.quieto) M.gy += dt * 0.035; this.espera -= dt; if (this.espera <= 0) this.a(this.i + 1); }
}
