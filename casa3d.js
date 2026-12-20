/* Casa Ejemplo en 3D, levantada a partir de los mismos datos del plano (plano.js → HOUSE).
   Muros con huecos de puertas y ventanas, forjados, escalera real, mobiliario y luces por estancia.
   Sirve para dos cosas: la maqueta de la ciudad (tejado que se levanta) y los renders de cada estancia (dev/casa.html). */
import * as THREE from "./assets/vendor/three.module.min.js";
import { buildTextures } from "./textures.js";
export { ROOM_CAMS } from "./plano.js";

const PX = 50, WH = 2.6, SLAB = 0.2, TH = 0.14;              // 50 px = 1 m · altura útil · forjado · grosor de muro
const m = (v) => v / PX;

export function rboxGeo(w, h, d, rad, k = 1 / 1.6) {
    const rr = rad !== undefined ? rad : Math.max(w, h, d) > 2.5 ? 0 : Math.min(0.012, Math.min(w, h, d) * 0.3);
    let g;
    if (rr > 0.002) {
      g = new THREE.BoxGeometry(w, h, d, 3, 3, 3); const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, hw = [w / 2, h / 2, d / 2];
      const remap = (v, half) => { const f = (v + half) / (2 * half); return f < 0.2 ? -half : f < 0.5 ? -half + rr : f < 0.8 ? half - rr : half; };
      const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], per = 16;
      for (let i = 0; i < P.count; i++) {
        const p = [remap(P.getX(i), hw[0]), remap(P.getY(i), hw[1]), remap(P.getZ(i), hw[2])], f = Math.floor(i / per), ax = f >> 1;
        const uvAx = ax === 0 ? [2, 1] : ax === 1 ? [0, 2] : [0, 1], sg = [f === 1 ? -1 : 1, 1, f === 4 ? 1 : f === 5 ? -1 : 1];
        const u = (p[uvAx[0]] + hw[uvAx[0]]) / (2 * hw[uvAx[0]]), v = (p[uvAx[1]] + hw[uvAx[1]]) / (2 * hw[uvAx[1]]); void sg;
        U.setXY(i, (U.getX(i) < 0.5 ? Math.min(u, 1 - u) : Math.max(u, 1 - u)) * dims[f][0] * k, (U.getY(i) < 0.5 ? Math.min(v, 1 - v) : Math.max(v, 1 - v)) * dims[f][1] * k);
        const inner = p.map((c, a) => Math.max(-hw[a] + rr, Math.min(hw[a] - rr, c))), dv = p.map((c, a) => c - inner[a]), L = Math.hypot(...dv);
        if (L > 1e-6) { const n = dv.map((c) => c / L); P.setXYZ(i, inner[0] + n[0] * rr, inner[1] + n[1] * rr, inner[2] + n[2] * rr); N.setXYZ(i, n[0], n[1], n[2]); } else P.setXYZ(i, ...p);
      }
    } else {
      g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] * k, uv.getY(i) * dims[f][1] * k); }
    }
    return g;
}

/* volumen blando (cojines, colchones): caja subdividida con cantos muy redondos y caras algo abombadas */
export function softGeo(w, h, d, r = 0.08, puff = 0.02, k = 1 / 1.6) {
  const n = 10, g = new THREE.BoxGeometry(w, h, d, n, n, n), P = g.attributes.position, U = g.attributes.uv, hw = [w / 2, h / 2, d / 2]; r = Math.min(r, w / 2, h / 2, d / 2);
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], per = (n + 1) * (n + 1);
  const bend = (v, a) => { const t = v / hw[a]; return Math.sign(t) * (1 - Math.pow(Math.max(0, 1 - Math.abs(t)), 1.5)) * hw[a]; };      // más vértices cerca de los cantos
  for (let i = 0; i < P.count; i++) { const f = Math.floor(i / per); U.setXY(i, U.getX(i) * dims[f][0] * k, U.getY(i) * dims[f][1] * k);
    const p = [bend(P.getX(i), 0), bend(P.getY(i), 1), bend(P.getZ(i), 2)], q = p.map((c, a) => Math.max(-hw[a] + r, Math.min(hw[a] - r, c))), v = p.map((c, a) => c - q[a]), L = Math.hypot(...v) || 1;
    const o = q.map((c, a) => c + (v[a] / L) * r), m = [0, 1, 2].map((a) => 1 - Math.pow(Math.abs(o[a] / hw[a]), 2)), ax = f >> 1, b = [(ax + 1) % 3, (ax + 2) % 3]; o[ax] += Math.sign(o[ax]) * puff * m[b[0]] * m[b[1]]; P.setXYZ(i, ...o); }
  g.computeVertexNormals();
  /* normales continuas entre caras */
  const N = g.attributes.normal, M = new Map(), key = (i) => `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`;
  for (let i = 0; i < P.count; i++) { const q = key(i), a = M.get(q) || [0, 0, 0]; a[0] += N.getX(i); a[1] += N.getY(i); a[2] += N.getZ(i); M.set(q, a); }
  for (let i = 0; i < P.count; i++) { const a = M.get(key(i)), l = Math.hypot(...a) || 1; N.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); } return g;
}
/* sólido de revolución desde un perfil [[radio, altura], ...]; con ángulo parcial sirve para respaldos curvos */
const latheGeo = (pts, seg = 48, a0 = 0, a1 = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg, a0, a1);
/* perfil cerrado de canto redondo para una lámina curva de radio r, grosor t, entre y0 e y1 */
const shell = (r, t, y0, y1) => { const c = t / 2, b = []; for (let i = 0; i <= 8; i++) { const a = Math.PI + (Math.PI * i) / 8; b.push([r + Math.cos(a) * c, y0 + c + Math.sin(a) * c]); } for (let i = 0; i <= 8; i++) { const a = (Math.PI * i) / 8; b.push([r + Math.cos(a) * c, y1 - c + Math.sin(a) * c]); } b.push(b[0]); return b; };
/* hoja larga y arqueada, en el plano XY creciendo hacia +Y */
export function leafGeo(len, wid, curl = 0.5, nu = 4, nv = 10) { const g = new THREE.PlaneGeometry(1, 1, nu, nv), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const v = P.getY(i) + 0.5, u = P.getX(i) * 2, w = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, v * 0.94 + 0.04))), 0.75) * wid * 0.5; const a = v * curl; P.setXYZ(i, u * w, Math.sin(a) / curl * len, (1 - Math.cos(a)) / curl * len + Math.abs(u) * w * 0.35); } g.computeVertexNormals(); return g; }

export function buildHouse(house, { tex = true } = {}) {
  const TX = tex ? buildTextures() : null;
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const tmap = (t, ns = 0.6, rep = 1) => { if (!t) return {}; const c = (x) => { if (!x) return null; const y = x.clone(); y.needsUpdate = true; y.repeat.set(rep, rep); return y; }; return { map: c(t.map), normalMap: c(t.normal), roughnessMap: c(t.rough), normalScale: new THREE.Vector2(ns, ns) }; };
  const canvasTex = (N, draw, srgb = true) => { const c = document.createElement("canvas"); c.width = c.height = N; draw(c.getContext("2d"), N); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  /* gres 40×40 con junta (1,6 m por repetición) */
  const tileMap = canvasTex(512, (g, N) => { g.fillStyle = "#cfd3cf"; g.fillRect(0, 0, N, N); const q = N / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const t = 216 + Math.random() * 14; g.fillStyle = `rgb(${t},${t + 3},${t})`; g.fillRect(i * q + 2, j * q + 2, q - 4, q - 4); for (let k = 0; k < 160; k++) { g.fillStyle = `rgba(120,125,120,${Math.random() * 0.08})`; g.fillRect(i * q + Math.random() * q, j * q + Math.random() * q, 2, 2); } } });
  const tileN = canvasTex(512, (g, N) => { g.fillStyle = "rgb(128,128,255)"; g.fillRect(0, 0, N, N); const q = N / 4; g.fillStyle = "rgb(128,128,235)"; for (let i = 0; i <= 4; i++) { g.fillRect(i * q - 2, 0, 4, N); g.fillRect(0, i * q - 2, N, 4); } }, false);
  /* cuadros: pintura abstracta en tonos de la casa */
  const art = (seed) => canvasTex(512, (g, N) => { let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = "#efe7d8"; g.fillRect(0, 0, N, N);
    const pal = ["#c26a4a", "#2a7a8f", "#d9b67a", "#3b3430", "#8aa07a", "#e8d6bd"]; for (let k = 0; k < 7; k++) { g.fillStyle = pal[Math.floor(r() * pal.length)]; g.globalAlpha = 0.75 + r() * 0.25; g.beginPath(); if (r() < 0.5) g.arc(r() * N, r() * N, 40 + r() * 140, 0, 7); else g.rect(r() * N * 0.7, r() * N * 0.7, 60 + r() * 220, 40 + r() * 240); g.fill(); }
    g.globalAlpha = 0.08; for (let k = 0; k < 3000; k++) { g.fillStyle = r() < 0.5 ? "#000" : "#fff"; g.fillRect(r() * N, r() * N, 2, 2); } g.globalAlpha = 1; });
  const MAT = {
    wall: std({ color: 0xf3e6d3, roughness: 0.95, ...tmap(TX && TX.plaster, 0.1, 2) }), outer: std({ color: 0xf1e3cf, roughness: 0.95, ...tmap(TX && TX.plaster, 0.12, 2) }),
    oak: std({ color: 0xffeed6, roughness: 0.52, ...tmap(TX && TX.wood, 0.25) }), floor: std({ color: 0xf2dcbc, roughness: 0.38, ...tmap(TX && TX.floor, 0.8) }),
    tile: std({ color: 0xffffff, roughness: 0.22, map: tileMap, normalMap: tileN }), deck: std({ color: 0xcdb79c, roughness: 0.8, ...tmap(TX && TX.wood, 0.9) }), white: std({ color: 0xf5f2ec, roughness: 0.45 }), ceil: std({ color: 0xfaf3e8, roughness: 1 }),
    linen: std({ color: 0xe6ddcd, roughness: 0.98, ...tmap(TX && TX.fabric, 0.35, 14) }), terra: std({ color: 0xc46c48, roughness: 0.92, ...tmap(TX && TX.fabric, 0.35, 14) }), teal: std({ color: 0x2b7d92, roughness: 0.55 }), dark: std({ color: 0x2b2724, roughness: 0.38, metalness: 0.3 }),
    stone: std({ color: 0xffffff, roughness: 0.18, ...tmap(TX && TX.marble) }), brass: std({ color: 0xc9a05a, roughness: 0.3, metalness: 0.9 }), plant: std({ color: 0x64813f, roughness: 0.55, side: THREE.DoubleSide }), plant2: std({ color: 0x4a6b38, roughness: 0.55, side: THREE.DoubleSide }), pot: std({ color: 0xb06a4e, roughness: 0.85 }),
    mirror: std({ color: 0xd9dcdc, roughness: 0.32, metalness: 0.6 }),
    glass: std({ color: 0xcfe8ef, roughness: 0.14, metalness: 0.1, transparent: true, opacity: 0.14, depthWrite: false }), boucle: std({ color: 0xf3e9da, roughness: 1, ...tmap(TX && TX.leather, 1.6, 3) }), clay: std({ color: 0xc87550, roughness: 0.82, side: THREE.DoubleSide }), seat: std({ color: 0xc46c48, roughness: 1, ...tmap(TX && TX.leather, 1.2, 3) }), front: std({ color: 0xffeed6, roughness: 0.52, ...tmap(TX && TX.wood, 0.25) }), top: std({ color: 0xffffff, roughness: 0.16, ...tmap(TX && TX.marble) }), shade: std({ color: 0xc87550, roughness: 0.6, side: THREE.DoubleSide }), glow: std({ color: 0xfff1d0, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: 0.6 }),
    sky: new THREE.MeshBasicMaterial({ color: 0xcfe6f2 }), frame: std({ color: 0x2c2a28, roughness: 0.4, metalness: 0.4 }), rug: std({ color: 0xffffff, roughness: 1, ...tmap(TX && TX.rug, 1.0, 3) }), roof: std({ color: 0x8c5a45, roughness: 0.85 }),
    sheer: std({ color: 0xfbf8f2, roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: 0.82 }), book: [0xb8664a, 0x2a7a8f, 0xd9b67a, 0x3b3430, 0x8aa07a, 0xe8d6bd].map((c) => std({ color: c, roughness: 0.8 })),
    art: [art(11), art(23), art(37)].map((t) => std({ map: t, roughness: 0.9 })), ceram: std({ color: 0xf0ebe2, roughness: 0.3 }),
  };
  [MAT.floor, MAT.oak, MAT.deck].forEach((mm) => { if (mm.map) mm.map.anisotropy = 8; });
  const root = new THREE.Group(), levels = {}, lights = [], windows = [], roofG = new THREE.Group(), api = { root, levels, lights, windows, roof: roofG, mats: MAT, rooms: {} };

  /* caja con UV escaladas a metros (las texturas repiten cada ~1,6 m) */
  function box(parent, w, h, d, x, y, z, mat, shadow = true, rad) {
    const g = rboxGeo(w, h, d, rad);
    const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o;
  }
  const cyl = (parent, r, h, x, y, z, mat, seg = 32) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const sph = (parent, r, x, y, z, mat) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };

  const overlap = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0) > 1;
  function openingsFor(lv, kind, axis, line, a0, a1) {            // huecos (px) que caen en una arista
    const list = kind === "door" ? lv.doors || [] : lv.windows || [];
    return list.filter(([x1, y1, x2, y2]) => (axis === "x" ? y1 === line && y2 === line && overlap(Math.min(x1, x2), Math.max(x1, x2), a0, a1) : x1 === line && x2 === line && overlap(Math.min(y1, y2), Math.max(y1, y2), a0, a1)))
      .map(([x1, y1, x2, y2]) => (axis === "x" ? [Math.min(x1, x2), Math.max(x1, x2)] : [Math.min(y1, y2), Math.max(y1, y2)]));
  }

  house.levels.forEach((lv, li) => {
    const G = new THREE.Group(), y0 = li * (WH + SLAB); G.position.y = y0; root.add(G); levels[lv.id] = G;
    const inside = lv.rooms.filter((r) => r.kind !== "out");
    const x0 = Math.min(...inside.map((r) => r.x)), z0 = Math.min(...inside.map((r) => r.y)), x1 = Math.max(...inside.map((r) => r.x + r.w)), z1 = Math.max(...inside.map((r) => r.y + r.h));
    /* suelos por estancia */
    lv.rooms.forEach((r) => {
      const fm = r.kind === "wet" ? MAT.tile : r.kind === "out" ? MAT.deck : MAT.floor, cx = m(r.x + r.w / 2), cz = m(r.y + r.h / 2), w = m(r.w), d = m(r.h);
      const stairHole = r.id === "distribuidor";
      if (stairHole) { const hx = [m(r.x) + 0.2, m(r.x) + 1.4], hz = [m(r.y), m(r.y) + 3.6]; /* hueco de escalera */
        box(G, hx[0] - m(r.x), 0.06, d, m(r.x) + (hx[0] - m(r.x)) / 2, -0.03, cz, fm); box(G, m(r.x + r.w) - hx[1], 0.06, d, hx[1] + (m(r.x + r.w) - hx[1]) / 2, -0.03, cz, fm); box(G, hx[1] - hx[0], 0.06, m(r.y + r.h) - hz[1], (hx[0] + hx[1]) / 2, -0.03, hz[1] + (m(r.y + r.h) - hz[1]) / 2, fm); }
      else box(G, w, 0.06, d, cx, -0.03, cz, fm);
      if (r.kind !== "out") { /* forjado / techo (techo de la planta; en la baja es el suelo de la alta) */
        const ceil = new THREE.Group(); ceil.name = "ceil"; G.add(ceil);
        if (stairHole || (li === 0 && r.id === "escalera")) { if (r.id === "escalera") { /* sin techo sobre la escalera */ } }
        if (r.id !== "escalera") box(ceil, w, SLAB - 0.06, d, cx, WH + (SLAB - 0.06) / 2, cz, MAT.ceil); else { const hx0 = m(r.x) + 0.2, hx1 = m(r.x) + 1.4; const sh = SLAB - 0.06, sy = WH + sh / 2; box(ceil, 0.2, sh, d, m(r.x) + 0.1, sy, cz, MAT.ceil); box(ceil, m(r.x + r.w) - hx1, sh, d, hx1 + (m(r.x + r.w) - hx1) / 2, sy, cz, MAT.ceil); box(ceil, hx1 - hx0, sh, m(r.y + r.h) - m(r.y) - 3.6, (hx0 + hx1) / 2, sy, m(r.y) + 3.6 + (m(r.h) - 3.6) / 2, MAT.ceil); }
      }
    });
    /* muros: aristas únicas con huecos */
    const edges = new Map();
    inside.forEach((r) => [[ "x", r.y, r.x, r.x + r.w ], ["x", r.y + r.h, r.x, r.x + r.w], ["z", r.x, r.y, r.y + r.h], ["z", r.x + r.w, r.y, r.y + r.h]].forEach(([ax, line, a0, a1]) => { const k = `${ax}|${line}|${a0}|${a1}`; edges.set(k, (edges.get(k) || 0) + 1); }));
    lv.rooms.filter((r) => r.kind === "out").forEach((r) => [["x", r.y, r.x, r.x + r.w], ["x", r.y + r.h, r.x, r.x + r.w], ["z", r.x, r.y, r.y + r.h], ["z", r.x + r.w, r.y, r.y + r.h]].forEach(([ax, line, a0, a1]) => { const k = `${ax}|${line}|${a0}|${a1}`; edges.set(k, (edges.get(k) || 0) + 0.01); }));
    /* los tramos de muro se parten en todos los extremos de su línea: así dos estancias vecinas comparten un único muro */
    const segs = [], lines = new Map(); edges.forEach((c, k) => { const [ax, line, a0, a1] = k.split("|"); if (c < 1) return; const q = `${ax}|${line}`; lines.set(q, [...(lines.get(q) || []), [+a0, +a1, Math.floor(c)]]); });
    lines.forEach((l, q) => { const [ax, line] = q.split("|"), cut = [...new Set(l.flatMap(([a, b]) => [a, b]))].sort((a, b) => a - b); for (let i = 0; i < cut.length - 1; i++) { const n = l.reduce((t, [a, b, c]) => t + (a <= cut[i] && b >= cut[i + 1] ? c : 0), 0); if (!n) continue; const last = segs[segs.length - 1]; if (last && last.ax === ax && last.line === +line && last.a1 === cut[i] && last.exterior === n < 2) last.a1 = cut[i + 1]; else segs.push({ ax, line: +line, a0: cut[i], a1: cut[i + 1], exterior: n < 2 }); } });
    /* aristas del contorno que se parten (p. ej. la fachada) pueden coincidir con la terraza: la ventana/puerta busca por línea y solape */
    segs.forEach((s) => {
      const doors = openingsFor(lv, "door", s.ax, s.line, s.a0, s.a1), wins = openingsFor(lv, "win", s.ax, s.line, s.a0, s.a1);
      const cuts = [...doors.map((o) => ({ o, t: "door" })), ...wins.map((o) => ({ o, t: "win" }))].sort((a, b) => a.o[0] - b.o[0]);
      let cur = s.a0; const wall = s.exterior ? MAT.outer : MAT.wall;
      const piece = (p0, p1, y, h) => { if (p1 - p0 < 1 || h <= 0) return; const len = m(p1 - p0), mid = m((p0 + p1) / 2), ym = y + h / 2; if (s.ax === "x") box(G, len, h, TH, mid, ym, m(s.line), wall, true, 0); else box(G, TH, h + 0.004, len, m(s.line), ym + 0.002, mid, wall, true, 0); };
      cuts.forEach(({ o, t }) => { const a = Math.max(o[0], s.a0), b = Math.min(o[1], s.a1); piece(cur, a, 0, WH);
        if (t === "door") { piece(a, b, 2.1, WH - 2.1); } else { piece(a, b, 0, 0.9); piece(a, b, 2.1, WH - 2.1); const len = m(b - a), mid = m((a + b) / 2);
          const gl = s.ax === "x" ? new THREE.Mesh(new THREE.PlaneGeometry(len, 1.2), MAT.glass) : new THREE.Mesh(new THREE.PlaneGeometry(len, 1.2), MAT.glass); gl.position.set(s.ax === "x" ? mid : m(s.line), 1.5, s.ax === "x" ? m(s.line) : mid); if (s.ax === "z") gl.rotation.y = Math.PI / 2; G.add(gl);
          const fr = (w, h, x, y, z) => box(G, w, h, TH * 0.6, x, y, z, MAT.frame, false);
          if (s.ax === "x") { box(G, len, 0.04, TH * 0.7, mid, 0.9, m(s.line), MAT.frame, false); box(G, len, 0.04, TH * 0.7, mid, 2.1, m(s.line), MAT.frame, false); box(G, 0.04, 1.2, TH * 0.7, mid, 1.5, m(s.line), MAT.frame, false); }
          else { box(G, TH * 0.7, 0.04, len, m(s.line), 0.9, mid, MAT.frame, false); box(G, TH * 0.7, 0.04, len, m(s.line), 2.1, mid, MAT.frame, false); box(G, TH * 0.7, 1.2, 0.04, m(s.line), 1.5, mid, MAT.frame, false); }
          windows.push({ lv: lv.id, ax: s.ax, line: m(s.line), mid, len }); }
        cur = Math.max(cur, b); });
      piece(cur, s.a1, 0, WH);
    });
    /* visillos de lino a ambos lados de cada ventana exterior */
    { const cxm = m((x0 + x1) / 2), czm = m((z0 + z1) / 2);
      windows.filter((w) => w.lv === lv.id).forEach((w) => { const ext = w.ax === "x" ? Math.abs(w.line - m(z0)) < 0.01 || Math.abs(w.line - m(z1)) < 0.01 : Math.abs(w.line - m(x0)) < 0.01 || Math.abs(w.line - m(x1)) < 0.01; if (!ext) return;
        const sgn = w.ax === "x" ? Math.sign(czm - w.line) : Math.sign(cxm - w.line), H2 = WH - 0.12;
        [-1, 1].forEach((side) => { const geo = new THREE.PlaneGeometry(0.42, H2, 24, 1), P = geo.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(P.getX(i) * 38 + side) * 0.025); geo.computeVertexNormals();
          const c = new THREE.Mesh(geo, MAT.sheer); c.castShadow = true; c.receiveShadow = true; const a = w.mid + side * (w.len / 2 + 0.16);
          if (w.ax === "x") c.position.set(a, H2 / 2 + 0.04, w.line + sgn * 0.16); else { c.position.set(w.line + sgn * 0.16, H2 / 2 + 0.04, a); c.rotation.y = Math.PI / 2; } G.add(c); });
        const rod = w.ax === "x" ? box(G, w.len + 0.9, 0.025, 0.025, w.mid, WH - 0.05, w.line + sgn * 0.16, MAT.frame, false, 0) : box(G, 0.025, 0.025, w.len + 0.9, w.line + sgn * 0.16, WH - 0.05, w.mid, MAT.frame, false, 0); void rod; }); }
    /* barandilla de terrazas */
    lv.rooms.filter((r) => r.kind === "out").forEach((r) => { const x = m(r.x), z = m(r.y), w = m(r.w), d = m(r.h); const rail = (a, b, c, e) => box(G, a, 0.9, b, c, 0.45, e, MAT.glass, false);
      if (li > 0 || true) { box(G, w, 0.04, 0.04, x + w / 2, 1.0, z + d, MAT.frame, false); box(G, w, 0.04, 0.04, x + w / 2, 1.0, z, MAT.frame, false); box(G, 0.04, 0.04, d, x + w, 1.0, z + d / 2, MAT.frame, false); rail(w, 0.02, x + w / 2, z + d); rail(w, 0.02, x + w / 2, z); rail(0.02, d, x + w, z + d / 2); }
    });
    api.rooms[lv.id] = {};
    lv.rooms.forEach((r) => { const rg = new THREE.Group(); rg.name = r.id; G.add(rg); api.rooms[lv.id][r.id] = rg; furnish(rg, r, lv, li); });
    G.userData = { x0: m(x0), z0: m(z0), x1: m(x1), z1: m(z1) };
  });

  /* tejado: placa plana con alero + faldones simples (se levanta en la maqueta) */
  { const lv = house.levels[house.levels.length - 1], inside = lv.rooms.filter((r) => r.kind !== "out"), x0 = Math.min(...inside.map((r) => r.x)), z0 = Math.min(...inside.map((r) => r.y)), x1 = Math.max(...inside.map((r) => r.x + r.w)), z1 = Math.max(...inside.map((r) => r.y + r.h));
    const w = m(x1 - x0) + 0.5, d = m(z1 - z0) + 0.5, y = house.levels.length * (WH + SLAB) - 0.0; roofG.position.set(m((x0 + x1) / 2), y, m((z0 + z1) / 2));
    box(roofG, w, 0.16, d, 0, 0.08, 0, MAT.roof); box(roofG, w - 0.3, 0.12, d - 0.3, 0, 0.22, 0, MAT.wall); roofG.userData = { w, d };
    root.add(roofG); }

  /* ---------- mobiliario ---------- */
  function furnish(rg, r, lv, li) {
    const X = m(r.x), Z = m(r.y), W = m(r.w), D = m(r.h), cx = X + W / 2, cz = Z + D / 2, M = MAT;
    const B = (w, h, d, x, y, z, mat) => box(rg, w, h, d, x, y, z, mat);
    const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const legs = (g, r, h, mat, top = 0.018, bot = 0.011, splay = 0.06) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const l = add(g, new THREE.CylinderGeometry(top, bot, h, 14), mat, a * (r + splay / 2), h / 2, b * (r + splay / 2)); l.rotation.set((-b * splay) / h, 0, (a * splay) / h); });
    const cushion = (r, h) => latheGeo([[0, 0], [r * 0.9, 0], [r * 0.98, h * 0.2], [r, h * 0.5], [r * 0.97, h * 0.8], [r * 0.88, h * 0.97], [r * 0.5, h * 1.06], [0, h * 1.08]], 48);
    /* silla: asiento tapizado redondo, respaldo curvo de roble, patas torneadas */
    const chair = (x, z, ry = 0, mat = M.seat) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; rg.add(g); legs(g, 0.15, 0.43, M.oak); add(g, latheGeo([[0, 0], [0.235, 0], [0.24, 0.012], [0.235, 0.025], [0, 0.025]], 48), M.oak, 0, 0.42, 0); add(g, cushion(0.23, 0.05), mat, 0, 0.445, 0);
      add(g, latheGeo(shell(0.245, 0.028, 0.66, 0.8), 40, Math.PI - 1.25, 2.5), M.oak); [-0.85, 0, 0.85].forEach((a) => add(g, new THREE.CylinderGeometry(0.011, 0.011, 0.26, 12), M.oak, Math.sin(Math.PI + a) * 0.243, 0.55, Math.cos(Math.PI + a) * 0.243)); };
    /* butaca envolvente de bouclé */
    const armchair = (x, z, ry = 0, mat = M.boucle) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; rg.add(g); add(g, latheGeo([[0, 0], [0.3, 0], [0.31, 0.02], [0.3, 0.05], [0, 0.05]], 48), M.oak, 0, 0.02, 0); add(g, cushion(0.36, 0.3), mat, 0, 0.07, 0.02); add(g, latheGeo(shell(0.4, 0.17, 0.07, 0.72), 56, Math.PI - 1.95, 3.9), mat); [-1, 1].forEach((k) => { const a = Math.PI + k * 1.95; add(g, new THREE.CapsuleGeometry(0.085, 0.48, 12, 24), mat, Math.sin(a) * 0.4, 0.395, Math.cos(a) * 0.4); }); };
    const stool = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); rg.add(g); legs(g, 0.12, 0.66, M.oak, 0.017, 0.012, 0.07); add(g, latheGeo(shell(0.17, 0.016, 0.22, 0.236), 40), M.brass); add(g, cushion(0.18, 0.06), M.seat, 0, 0.66, 0); };
    const soft = (w, h, d, x, y, z, mat, r, puff, par = rg) => add(par, softGeo(w, h, d, r, puff), mat, x, y, z);
    const r0 = r, plant = (x, z, s = 1, zMax = Z + D - 0.1, xMax = X + W - 0.1) => { const p = add(rg, latheGeo([[0, 0], [0.13, 0], [0.17, 0.1], [0.2, 0.26], [0.19, 0.36], [0.205, 0.38], [0.185, 0.385], [0.17, 0.34], [0, 0.33]].map(([a, b]) => [a * s, b * s]), 40), M.pot, x, 0, z); void p;
      const n = Math.round(34 * Math.min(1.4, s)); let sd = Math.floor((x * 977 + z * 131) * 1000) % 9973 + 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const gs = [0, 1, 2].map((k) => leafGeo(0.62 + k * 0.12, 0.1 + k * 0.02, 0.9 + k * 0.35));
      for (let i = 0; i < n; i++) { const t = i / n, l = new THREE.Mesh(gs[i % 3], r() < 0.55 ? M.plant : M.plant2); l.scale.setScalar(s * (0.75 + r() * 0.5)); l.rotation.order = "YXZ"; l.rotation.set(0.1 + t * 0.75, i * 2.399 + r() * 0.4, 0); l.position.set(x + Math.sin(l.rotation.y) * 0.05 * s, 0.32 * s, z + Math.cos(l.rotation.y) * 0.05 * s); if (r0.kind !== "out") { /* la hoja que tocaría una pared se acorta */ l.updateMatrix(); const P = l.geometry.attributes.position, v = new THREE.Vector3(), o = l.position; let k = 1; for (let q = 0; q < P.count; q++) { v.fromBufferAttribute(P, q).applyMatrix4(l.matrix); for (const [c, a, b] of [["x", X + 0.1, xMax], ["z", Z + 0.1, zMax]]) { const d = v[c] - o[c]; if (v[c] < a) k = Math.min(k, (a - o[c]) / d); else if (v[c] > b) k = Math.min(k, (b - o[c]) / d); } } l.scale.multiplyScalar(Math.max(0.2, k)); }
        l.castShadow = l.receiveShadow = true; rg.add(l); } };
    const lamp = (x, y, z, on = "lamp") => { const g = new THREE.Mesh(new THREE.SphereGeometry(on === "pend" ? 0.07 : on === "floor" ? 0.05 : 0.13, 24, 16), M.glow); g.position.set(x, y, z); rg.add(g); lights.push({ mesh: g, room: r.id, lv: lv.id, x, y, z, kind: on }); };
    const pendant = (x, z, n = 1) => { for (let i = 0; i < n; i++) { const px = x + (i - (n - 1) / 2) * 0.7; cyl(rg, 0.006, 0.7, px, WH - 0.35, z, M.dark, 6); add(rg, latheGeo([[0.03, 0.2], [0.05, 0.19], [0.1, 0.15], [0.17, 0.08], [0.21, 0.0], [0.205, 0.0], [0.165, 0.075], [0.095, 0.142], [0.03, 0.185]], 56), M.shade, px, WH - 0.86, z); add(rg, new THREE.CylinderGeometry(0.018, 0.024, 0.06, 16), M.brass, px, WH - 0.64, z); lamp(px, WH - 0.79, z, "pend"); } };
    const bed = (x, z, ry, w = 1.6, mat = M.linen) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; rg.add(g); box(g, w + 0.1, 0.3, 2.1, 0, 0.15, 0, M.oak); soft(w, 0.24, 2.0, 0, 0.41, 0.02, M.white, 0.07, 0.01, g); soft(w + 0.1, 0.14, 1.35, 0, 0.53, 0.4, mat, 0.06, 0.02, g); box(g, w + 0.14, 0.9, 0.08, 0, 0.6, -1.06, M.oak); [-1, 1].forEach((s) => soft(w * 0.42, 0.14, 0.42, s * w * 0.25, 0.6, -0.76, M.white, 0.065, 0.03, g)); soft(w + 0.14, 0.08, 0.55, 0, 0.59, 0.6, M.terra, 0.035, 0.008, g); };
    const table = (x, z, w, d, h, ry = 0, leg = 0.045, top = M.oak) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; rg.add(g); box(g, w, 0.035, d, 0, h - 0.0175, 0, top, true, 0.01);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => box(g, leg, h - 0.035, leg, a * (w / 2 - 0.08), (h - 0.035) / 2, b * (d / 2 - 0.08), M.oak, true, 0.008)); box(g, w - 0.2, 0.06, 0.02, 0, h - 0.07, -(d / 2 - 0.08), M.oak, true, 0.005); box(g, w - 0.2, 0.06, 0.02, 0, h - 0.07, d / 2 - 0.08, M.oak, true, 0.005); };
    const rug = (x, z, w, d, mat = M.rug) => box(rg, w, 0.02, d, x, 0.01, z, mat, true, 0.008);
    const pic = (x, y, z, w, h, ry, i = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; rg.add(g); box(g, w + 0.06, h + 0.06, 0.035, 0, 0, 0, M.oak, true, 0.006); const c = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.art[i % 3]); c.position.z = 0.019; c.receiveShadow = true; g.add(c); };
    const books = (x, y, z, len, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; rg.add(g); let o = -len / 2, i = 0; while (o < len / 2 - 0.05) { const t = 0.025 + ((i * 7) % 5) * 0.008, hh = 0.2 + ((i * 3) % 4) * 0.025; box(g, t, hh, 0.17, o + t / 2, hh / 2, 0, M.book[(i * 5) % 6], true, 0.003); o += t + 0.002; i++; if (i % 9 === 8) o += 0.12; } };
    const bowl = (x, y, z) => { const v = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.005], [0.12, 0.01], [0.19, 0.06], [0.2, 0.13], [0.185, 0.13], [0.17, 0.07], [0, 0.03]].map(([a, b]) => new THREE.Vector2(a, b)), 40), M.ceram); v.position.set(x, y, z); v.castShadow = v.receiveShadow = true; rg.add(v); cyl(rg, 0.012, 0.22, x, y + 0.11, z - 0.16, M.brass, 16); };
    const vase = (x, y, z) => { const v = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.06, 0], [0.08, 0.06], [0.05, 0.16], [0.035, 0.22], [0.045, 0.25]].map(([a, b]) => new THREE.Vector2(a, b)), 28), M.ceram); v.position.set(x, y, z); v.castShadow = v.receiveShadow = true; rg.add(v); };
    if (r.id === "salon" || r.id === "cocina" || r.id === "dormp") for (let k = 0, n = Math.round(W / 0.72); k < n; k++) { const b = box(rg, 0.1, 0.13, D - TH, X + (k + 0.5) * (W / n), WH - 0.065, cz, M.oak, true, 0.008); b.name = "viga"; }
    switch (r.id) {
      case "cocina": {
        box(rg, W - 1.0, 0.9, 0.62, X + W / 2 + 0.2, 0.45, Z + 0.34, M.front); box(rg, W - 1.0, 0.04, 0.64, X + W / 2 + 0.2, 0.92, Z + 0.34, M.top); for (let k = 1; k < 7; k++) B(0.006, 0.82, 0.006, X + 0.7 + k * ((W - 1.0) / 7), 0.47, Z + 0.652, M.dark); B(W - 1.0, 0.012, 0.012, X + W / 2 + 0.2, 0.82, Z + 0.655, M.dark); B(0.55, 0.5, 0.02, X + 0.5, 1.15, Z + 0.1, M.top);
        B(0.7, 2.25, 0.64, X + 0.45, 1.125, Z + 0.35, M.front); B(0.006, 2.1, 0.006, X + 0.45, 1.13, Z + 0.672, M.dark); [-0.03, 0.03].forEach((o) => B(0.012, 0.4, 0.02, X + 0.45 + o, 1.15, Z + 0.69, M.brass));
        [[X + 3.9, 1.6]].forEach(([x, w]) => { B(w, 0.035, 0.26, x + w / 2 - 0.1, 1.5, Z + 0.2, M.oak); B(w, 0.035, 0.26, x + w / 2 - 0.1, 1.85, Z + 0.2, M.oak); [0.1, 0.22, 0.34].forEach((o) => add(rg, latheGeo([[0, 0], [0.04, 0], [0.045, 0.04], [0.042, 0.1], [0.036, 0.1], [0, 0.02]], 28), M.ceram, x + o, 1.52, Z + 0.2)); [0.55, 0.8].forEach((o, q) => add(rg, latheGeo([[0, 0], [0.06, 0], [0.09, 0.05], [0.1, 0.09], [0.094, 0.09], [0, 0.02]], 32), q ? M.clay : M.ceram, x + o, 1.52, Z + 0.2)); vase(x + 0.35, 1.87, Z + 0.2); }); B(0.6, 0.02, 0.4, X + 5.9, 0.93, Z + 0.34, M.dark); cyl(rg, 0.012, 0.3, X + 5.9, 1.08, Z + 0.12, M.brass, 12); B(0.16, 0.02, 0.02, X + 5.9, 1.22, Z + 0.2, M.brass); vase(X + 2.2, 0.94, Z + 0.3); 
        B(2.4, 0.9, 0.86, cx + 0.2, 0.45, cz + 0.13, M.front); for (let k = 0; k < 40; k++) add(rg, new THREE.CylinderGeometry(0.026, 0.026, 0.86, 10), M.front, cx - 0.97 + k * 0.06, 0.45, cz + 0.565); box(rg, 2.5, 0.05, 1.1, cx + 0.2, 0.925, cz + 0.2, M.top, true, 0.018); add(rg, latheGeo([[0, 0.01], [0.1, 0.012], [0.19, 0.05], [0.22, 0.1], [0.212, 0.1], [0.17, 0.052], [0, 0.03]], 48), M.ceram, cx + 0.85, 0.95, cz + 0.15); [[0, 0], [0.08, 0.04], [-0.07, 0.05], [0.01, -0.08]].forEach(([a, b], q) => sph(rg, 0.042, cx + 0.85 + a, 1.02 + (q ? 0 : 0.03), cz + 0.15 + b, q % 2 ? M.terra : M.clay)); B(0.6, 0.012, 0.5, cx - 0.4, 0.955, cz + 0.2, M.dark); [-0.7, 0, 0.7].forEach((o) => { stool(cx + 0.2 + o, cz + 0.95); });
        pendant(cx + 0.2, cz + 0.2, 2); plant(X + W - 0.5, Z + D - 0.5); break; }
      case "salon": {
        const tx = X + 4.9, tz = Z + 1.3; rug(cx + 1.05, cz + 1.05, 3.5, 2.0); table(tx + 0.8, tz + 0.1, 1.9, 0.95, 0.76); add(rg, latheGeo([[0, 0.01], [0.09, 0.012], [0.16, 0.04], [0.18, 0.075], [0.172, 0.075], [0.14, 0.042], [0, 0.028]], 48), M.clay, tx + 1.25, 0.76, tz + 0.1); vase(tx + 0.8, 0.76, tz + 0.1); [-0.7, 0.7].forEach((o) => { chair(tx + 0.8 + o, tz - 0.8, 0); chair(tx + 0.8 + o, tz + 1.0, Math.PI); }); chair(tx - 0.4, tz + 0.1, Math.PI / 2); chair(tx + 2.0, tz + 0.1, -Math.PI / 2);
        pendant(tx + 0.8, tz + 0.1, 3);
        const sx = X + 3.7, sz = Z + D - 0.55; box(rg, 2.2, 0.1, 0.85, sx + 1.15, 0.1, sz, M.oak, true, 0.02); soft(2.34, 0.2, 0.95, sx + 1.15, 0.24, sz, M.boucle, 0.08, 0); [0, 1].forEach((k) => soft(0.99, 0.19, 0.74, sx + 0.645 + k * 1.0, 0.41, sz - 0.1, M.boucle, 0.08, 0.025)); [0, 1].forEach((k) => { const c = soft(0.97, 0.46, 0.24, sx + 0.645 + k * 1.0, 0.64, sz + 0.3, M.boucle, 0.11, 0.03); c.rotation.x = 0.12; }); [0.06, 2.24].forEach((o) => soft(0.24, 0.44, 0.97, sx + o, 0.4, sz, M.boucle, 0.11, 0.01));
        [[0.42, M.terra, 0.2, -0.25], [0.78, M.linen, 0.16, 0.15], [1.86, M.teal, 0.2, 0.28]].forEach(([o, mt, dz, a]) => { const c = soft(0.44, 0.42, 0.15, sx + o, 0.68, sz + dz - 0.06, mt, 0.07, 0.04); c.rotation.set(0.28, a * 0.6, a * 0.3); });
        { const t = soft(0.5, 0.03, 0.9, sx + 1.95, 0.53, sz - 0.12, M.terra, 0.014, 0); t.rotation.x = 0.02; }
        pic(X + 0.08, 1.55, Z + 0.55, 0.7, 0.9, Math.PI / 2, 1); books(X + 0.28, 0.515, Z + D - 1.2, 1.45, Math.PI / 2); books(X + 0.28, 1.015, Z + D - 1.2, 1.4, Math.PI / 2); books(X + 0.28, 1.515, Z + D - 1.65, 0.6, Math.PI / 2); vase(sx + 0.9, 0.34, sz - 1.05);
        [[0.9, 0.42, 0.34], [1.55, 0.3, 0.27]].forEach(([o, rr, hh], k) => { add(rg, latheGeo([[0, hh - 0.04], [rr - 0.015, hh - 0.04], [rr, hh - 0.025], [rr, hh - 0.012], [rr - 0.012, hh], [0, hh]], 64), k ? M.top : M.oak, sx + o, 0, sz - 1.02 + k * 0.18); add(rg, new THREE.CylinderGeometry(rr * 0.55, rr * 0.6, hh - 0.04, 48), k ? M.top : M.oak, sx + o, (hh - 0.04) / 2, sz - 1.02 + k * 0.18); }); armchair(sx - 0.55, sz - 0.95, Math.PI * 0.42, M.seat);
        { const bx = X + 0.28, bz = Z + D - 1.2; B(0.03, 2.0, 1.6, bx - 0.19, 1.0, bz, M.oak); B(0.4, 2.0, 0.035, bx, 1.0, bz - 0.8, M.oak); B(0.4, 2.0, 0.035, bx, 1.0, bz + 0.8, M.oak); B(0.4, 0.035, 1.6, bx, 1.98, bz, M.oak); B(0.4, 0.08, 1.6, bx, 0.04, bz, M.oak); [0.5, 1.0, 1.5].forEach((y) => B(0.38, 0.025, 1.56, bx, y, bz, M.oak)); books(bx, 0.09, bz, 1.4, Math.PI / 2); vase(bx, 1.515, bz + 0.5); }
        plant(X + W - 0.5, Z + D - 0.45, 1.3, Z + D - 0.2, X + W - 0.2); cyl(rg, 0.011, 1.5, X + 3.35, 0.75, Z + D - 0.35, M.brass, 16); cyl(rg, 0.14, 0.04, X + 3.35, 0.02, Z + D - 0.35, M.brass, 40); add(rg, latheGeo([[0.15, 0], [0.2, 0], [0.16, 0.26], [0.155, 0.26], [0.195, 0.004]], 48), M.sheer, X + 3.35, 1.42, Z + D - 0.35); lamp(X + 3.35, 1.54, Z + D - 0.35, "floor"); break; }
      case "entrada": B(1.2, 0.85, 0.38, X + 0.9, 0.42, Z + D - 0.21, M.oak); vase(X + 0.55, 0.85, Z + D - 0.22); { const arch = (w, h) => { const q = new THREE.Shape(); q.moveTo(-w / 2, 0); q.lineTo(w / 2, 0); q.lineTo(w / 2, h - w / 2); q.absarc(0, h - w / 2, w / 2, 0, Math.PI); q.lineTo(-w / 2, 0); return q; }; const fr = add(rg, new THREE.ExtrudeGeometry(arch(0.76, 1.16), { depth: 0.03, bevelEnabled: false, curveSegments: 40 }), M.oak, X + 0.9, 0.97, Z + D - 0.1); fr.rotation.y = Math.PI; fr.position.z = Z + D - 0.072; const mi = add(rg, new THREE.ShapeGeometry(arch(0.69, 1.09), 40), M.mirror, X + 0.9, 1.005, Z + D - 0.104); mi.rotation.y = Math.PI; } plant(X + 0.4, Z + 0.38, 0.95, Z + 0.74); /* sin llegar a la puerta abierta */ pic(X + W - 0.09, 1.5, Z + D - 0.33, 0.42, 0.6, -Math.PI / 2, 0);
        B(0.8, 2.08, 0.045, X + 2.4, 1.04, Z + D, M.oak); cyl(rg, 0.011, 0.14, X + 2.1, 1.02, Z + D - 0.07, M.dark, 12); break;   // puerta del aseo, cerrada
      case "aseo": B(0.38, 0.4, 0.55, X + 0.4, 0.2, cz, M.white); B(0.5, 0.2, 0.2, X + 0.25, 0.75, cz, M.white); B(0.5, 0.8, 0.5, cx - 0.2, 0.4, Z + 0.35, M.oak); bowl(cx - 0.2, 0.8, Z + 0.33); B(0.6, 0.8, 0.02, cx - 0.2, 1.5, Z + 0.09, M.mirror); lamp(cx, 2.2, cz, "wc"); break;
      case "lavadero": B(0.65, 0.85, 0.65, X + 0.4, 0.43, Z + 0.4, M.white); B(0.65, 0.85, 0.65, X + 1.1, 0.43, Z + 0.4, M.white); B(0.6, 0.85, 0.6, X + W - 0.4, 0.43, Z + 0.4, M.oak); B(0.9, 0.04, 0.62, X + W - 0.4, 0.88, Z + 0.4, M.stone); B(1.8, 0.04, 0.35, X + W / 2, 1.3, Z + 0.17, M.oak); plant(X + W - 0.4, Z + D - 0.4, 0.7); break;
      case "escalera": case "distribuidor": {
        if (r.id === "escalera") { const steps = 14, rise = (WH + SLAB) / steps, run = 3.6 / steps; for (let i = 0; i < steps; i++) { const L = 3.6 - run * i; /* macizo bajo cada huella: arranca en el recibidor y sube hacia el fondo */ box(rg, 1.2, rise - 0.004, L, X + 0.8, rise * (i + 0.5), Z + D - 3.6 + L / 2, M.oak); } plant(X + W - 0.45, Z + D - 0.4, 0.9); }
        else { B(1.2, 0.04, 0.04, X + 0.8, 0.95, m(r.y) + 3.6, M.frame); B(0.04, 0.9, 0.04, X + 0.2, 0.45, m(r.y) + 3.6, M.frame); B(0.04, 0.9, 0.04, X + 1.4, 0.45, m(r.y) + 3.6, M.frame); B(0.04, 0.04, 2.5, X + 1.4, 0.95, Z + 2.35, M.frame); B(0.04, 0.9, 0.04, X + 1.4, 0.45, Z + 1.1, M.frame); B(0.5, 0.85, 1.6, X + W - 0.3, 0.42, cz + 1.6, M.oak); rug(cx + 0.6, cz + 0.4, 1.0, 2.6, M.terra); plant(X + W - 0.4, Z + 0.4, 1.1); }
        break; }
      case "dormp": { bed(X + 3.0, Z + 1.1, 0, 1.8); pic(X + 3.0, 1.55, Z + 0.09, 1.2, 0.7, 0, 2); vase(X + 4.25, 0.45, Z + 0.3); [-1.25, 1.25].forEach((o) => { B(0.45, 0.45, 0.4, X + 3.0 + o, 0.22, Z + 0.3, M.oak); }); lamp(X + 3.0 - 1.25, 0.7, Z + 0.3, "bed"); lamp(X + 3.0 + 1.25, 0.7, Z + 0.3, "bed"); rug(X + 3.0, Z + 1.9, 3.0, 2.2);
        B(0.62, 2.3, 2.3, X + 0.4, 1.15, Z + D - 1.4, M.white); [0, 1, 2, 3].forEach((k) => { if (k) B(0.01, 2.2, 0.006, X + 0.715, 1.15, Z + D - 2.55 + k * 0.575, M.dark); B(0.012, 0.3, 0.012, X + 0.73, 1.1, Z + D - 2.55 + k * 0.575 + (k % 2 ? 0.06 : 0.5), M.brass); }); B(1.4, 0.8, 0.45, X + 4.6, 0.4, Z + D - 0.28, M.oak); armchair(X + 6.35, Z + D - 0.9, -Math.PI * 0.75, M.seat); plant(X + W - 0.5, Z + 0.5, 1.2); break; }
      case "dorm2": bed(X + W - 1.3, Z + 1.2, Math.PI / 2, 1.4); B(1.6, 0.04, 0.6, X + 2.3, 0.74, Z + 0.4, M.oak); [-0.7, 0.7].forEach((o) => B(0.04, 0.74, 0.5, X + 2.3 + o, 0.37, Z + 0.4, M.dark)); chair(X + 2.3, Z + 1.0, Math.PI, M.seat); B(0.6, 2.2, 1.6, X + 0.4, 1.1, Z + D - 1.1, M.white); rug(cx, cz + 0.2, 2.2, 1.6, M.linen); lamp(X + W - 0.35, 0.7, Z + 0.4, "bed"); break;
      case "dorm3": bed(X + 1.15, Z + D - 0.6, Math.PI / 2, 0.9); B(1.0, 0.04, 0.5, cx + 0.3, 0.74, Z + 0.3, M.oak); chair(cx + 0.3, Z + 0.85, Math.PI, M.teal); plant(X + W - 0.35, Z + D - 0.35, 0.8); break;
      case "bano": B(0.9, 0.06, 0.9, X + 0.5, 0.03, Z + 0.5, M.stone); B(0.9, 2.0, 0.03, X + 0.95, 1.0, Z + 0.5, M.glass); B(0.38, 0.4, 0.55, X + W - 0.4, 0.2, Z + D - 0.4, M.white); B(0.8, 0.8, 0.45, X + W - 0.6, 0.4, Z + 0.35, M.oak); bowl(X + W - 0.6, 0.8, Z + 0.33); B(0.6, 0.8, 0.02, X + W - 0.6, 1.5, Z + 0.09, M.mirror); lamp(cx, 2.2, cz, "wc"); break;
      case "vestidor": B(0.5, 2.1, D - 0.2, X + 0.3, 1.05, cz, M.oak); B(0.5, 2.1, D - 0.2, X + W - 0.3, 1.05, cz, M.oak); B(0.9, 0.4, 0.4, cx, 0.2, cz, M.linen); lamp(cx, 2.3, cz, "wc"); break;
      case "terraza": { const tx = X + 1.2, tz = Z + 5.6; table(tx, tz, 1.8, 0.9, 0.74); [-0.6, 0.6].forEach((o) => { chair(tx + o, tz - 0.8, 0, M.terra); chair(tx + o, tz + 0.8, Math.PI, M.terra); }); cyl(rg, 0.02, 2.4, tx, 1.2, tz, M.dark, 6); add(rg, latheGeo([[0.01, 0.34], [0.7, 0.16], [1.32, 0.0], [1.32, -0.12], [1.315, -0.12], [1.31, -0.005], [0.7, 0.15], [0.01, 0.33]], 8), M.boucle, tx, 2.12, tz);
        B(2.0, 0.24, 0.8, cx, 0.12, Z + 0.95, M.oak); soft(1.96, 0.18, 0.78, cx, 0.32, Z + 0.95, M.linen, 0.07, 0.02); [-0.55, 0.1, 0.65].forEach((o, q) => { const c = soft(0.5, 0.42, 0.16, cx + o, 0.6, Z + 0.68, q === 1 ? M.terra : M.linen, 0.07, 0.04); c.rotation.x = -0.2; }); plant(X + W - 0.5, Z + 0.5, 1.4); plant(X + 0.6, Z + D - 0.5, 1.2); plant(X + W - 0.5, Z + D - 0.5, 1.0); break; }
      case "balcon": table(cx, cz, 0.6, 0.6, 0.5, 0, 0.035); chair(cx - 0.6, cz, Math.PI / 2, M.teal); chair(cx + 0.6, cz, -Math.PI / 2, M.teal); plant(X + W - 0.45, Z + 0.45, 1.1); plant(X + W - 0.45, Z + D - 0.45, 1.2); break;
    }
  }
  return api;
}
