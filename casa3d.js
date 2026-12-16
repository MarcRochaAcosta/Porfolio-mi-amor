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
    wall: std({ color: 0xf4efe6, roughness: 0.95, ...tmap(TX && TX.plaster, 0.1, 2) }), outer: std({ color: 0xf1e9dc, roughness: 0.95, ...tmap(TX && TX.plaster, 0.12, 2) }),
    oak: std({ color: 0xead6bf, roughness: 0.5, ...tmap(TX && TX.wood, 0.4) }), floor: std({ color: 0xe0c49c, roughness: 0.42, ...tmap(TX && TX.floor, 0.8) }),
    tile: std({ color: 0xffffff, roughness: 0.22, map: tileMap, normalMap: tileN }), deck: std({ color: 0xa88560, roughness: 0.8, ...tmap(TX && TX.wood, 0.9) }), white: std({ color: 0xf5f2ec, roughness: 0.45 }), ceil: std({ color: 0xf8f5f0, roughness: 1 }),
    linen: std({ color: 0xe6ddcd, roughness: 0.98, ...tmap(TX && TX.fabric, 0.35, 14) }), terra: std({ color: 0xb86549, roughness: 0.92, ...tmap(TX && TX.fabric, 0.35, 14) }), teal: std({ color: 0x2b7d92, roughness: 0.55 }), dark: std({ color: 0x2b2724, roughness: 0.38, metalness: 0.3 }),
    stone: std({ color: 0xffffff, roughness: 0.18, ...tmap(TX && TX.marble) }), brass: std({ color: 0xc9a05a, roughness: 0.3, metalness: 0.9 }), plant: std({ color: 0x5b7e3c, roughness: 0.7, side: THREE.DoubleSide }), plant2: std({ color: 0x48703a, roughness: 0.7, side: THREE.DoubleSide }), pot: std({ color: 0xb06a4e, roughness: 0.85 }),
    mirror: std({ color: 0xd9dcdc, roughness: 0.32, metalness: 0.6 }),
    glass: std({ color: 0xcfe8ef, roughness: 0.14, metalness: 0.1, transparent: true, opacity: 0.14, depthWrite: false }), glow: std({ color: 0xfff1d0, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: 0.6 }),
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
    const segs = []; edges.forEach((c, k) => { const [ax, line, a0, a1] = k.split("|"); if (c >= 1) segs.push({ ax, line: +line, a0: +a0, a1: +a1, exterior: c < 2 }); });
    /* aristas del contorno que se parten (p. ej. la fachada) pueden coincidir con la terraza: la ventana/puerta busca por línea y solape */
    segs.forEach((s) => {
      const doors = openingsFor(lv, "door", s.ax, s.line, s.a0, s.a1), wins = openingsFor(lv, "win", s.ax, s.line, s.a0, s.a1);
      const cuts = [...doors.map((o) => ({ o, t: "door" })), ...wins.map((o) => ({ o, t: "win" }))].sort((a, b) => a.o[0] - b.o[0]);
      let cur = s.a0; const wall = s.exterior ? MAT.outer : MAT.wall;
      const piece = (p0, p1, y, h) => { if (p1 - p0 < 1 || h <= 0) return; const len = m(p1 - p0), mid = m((p0 + p1) / 2), ym = y + h / 2; if (s.ax === "x") box(G, len, h, TH, mid, ym, m(s.line), wall, true, 0); else box(G, TH, h, len, m(s.line), ym, mid, wall, true, 0); };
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
    const chair = (x, z, ry = 0, mat = M.teal) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; rg.add(g); box(g, 0.46, 0.05, 0.46, 0, 0.45, 0, mat, true, 0.02); box(g, 0.46, 0.4, 0.04, 0, 0.68, -0.21, mat, true, 0.018); [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]].forEach(([a, b]) => box(g, 0.04, 0.45, 0.04, a, 0.225, b, M.dark)); };
    const plant = (x, z, s = 1) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.15 * s, 0.38 * s, 28), M.pot); p.position.set(x, 0.19 * s, z); p.castShadow = p.receiveShadow = true; rg.add(p);
      const leaf = new THREE.SphereGeometry(1, 16, 10), n = Math.round(26 * Math.min(1.4, s)); let sd = Math.floor((x * 977 + z * 131) * 1000) % 9973 + 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < n; i++) { const a = r() * 6.283, tilt = 0.25 + r() * 1.0, len = (0.16 + r() * 0.16) * s, h = (0.42 + r() * 0.55) * s, l = new THREE.Mesh(leaf, r() < 0.5 ? M.plant : M.plant2);
        l.scale.set(len * 0.32, 0.008, len); l.position.set(x + Math.cos(a) * Math.sin(tilt) * len * 0.9, h, z + Math.sin(a) * Math.sin(tilt) * len * 0.9); l.rotation.set(0, -a + Math.PI / 2, 0); l.rotateX(-(Math.PI / 2 - tilt) * 0.9); l.castShadow = true; l.receiveShadow = true; rg.add(l);
        if (i % 3 === 0) cyl(rg, 0.006 * s, h - 0.36 * s, x + Math.cos(a) * 0.03, 0.36 * s + (h - 0.36 * s) / 2, z + Math.sin(a) * 0.03, M.plant2, 5); } };
    const lamp = (x, y, z, on = "lamp") => { const g = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), M.glow); g.position.set(x, y, z); rg.add(g); lights.push({ mesh: g, room: r.id, lv: lv.id, x, y, z, kind: on }); };
    const pendant = (x, z, n = 1) => { for (let i = 0; i < n; i++) { const px = x + (i - (n - 1) / 2) * 0.7; cyl(rg, 0.006, 0.7, px, WH - 0.35, z, M.dark, 6); const d = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.terra); d.position.set(px, WH - 0.72, z); d.castShadow = true; rg.add(d); lamp(px, WH - 0.8, z, "pend"); } };
    const bed = (x, z, ry, w = 1.6, mat = M.linen) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; rg.add(g); box(g, w + 0.1, 0.3, 2.1, 0, 0.15, 0, M.oak); box(g, w, 0.22, 2.0, 0, 0.41, 0.02, M.white, true, 0.05); box(g, w + 0.04, 0.09, 1.25, 0, 0.55, 0.42, mat, true, 0.045); box(g, w + 0.14, 0.9, 0.08, 0, 0.6, -1.06, M.oak); [-1, 1].forEach((s) => box(g, w * 0.4, 0.13, 0.38, s * w * 0.26, 0.6, -0.78, M.white, true, 0.06)); box(g, w + 0.02, 0.06, 0.5, 0, 0.58, 0.55, M.terra); };
    const table = (x, z, w, d, h, ry = 0, leg = 0.045, top = M.oak) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; rg.add(g); box(g, w, 0.035, d, 0, h - 0.0175, 0, top, true, 0.01);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => box(g, leg, h - 0.035, leg, a * (w / 2 - 0.08), (h - 0.035) / 2, b * (d / 2 - 0.08), M.oak, true, 0.008)); box(g, w - 0.2, 0.06, 0.02, 0, h - 0.07, -(d / 2 - 0.08), M.oak, true, 0.005); box(g, w - 0.2, 0.06, 0.02, 0, h - 0.07, d / 2 - 0.08, M.oak, true, 0.005); };
    const rug = (x, z, w, d, mat = M.rug) => box(rg, w, 0.02, d, x, 0.01, z, mat, true, 0.008);
    const pic = (x, y, z, w, h, ry, i = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; rg.add(g); box(g, w + 0.06, h + 0.06, 0.035, 0, 0, 0, M.oak, true, 0.006); const c = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.art[i % 3]); c.position.z = 0.019; c.receiveShadow = true; g.add(c); };
    const books = (x, y, z, len, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; rg.add(g); let o = -len / 2, i = 0; while (o < len / 2 - 0.05) { const t = 0.025 + ((i * 7) % 5) * 0.008, hh = 0.2 + ((i * 3) % 4) * 0.025; box(g, t, hh, 0.17, o + t / 2, hh / 2, 0, M.book[(i * 5) % 6], true, 0.003); o += t + 0.002; i++; if (i % 9 === 8) o += 0.12; } };
    const bowl = (x, y, z) => { const v = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.005], [0.12, 0.01], [0.19, 0.06], [0.2, 0.13], [0.185, 0.13], [0.17, 0.07], [0, 0.03]].map(([a, b]) => new THREE.Vector2(a, b)), 40), M.ceram); v.position.set(x, y, z); v.castShadow = v.receiveShadow = true; rg.add(v); cyl(rg, 0.012, 0.22, x, y + 0.11, z - 0.16, M.brass, 16); };
    const vase = (x, y, z) => { const v = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.06, 0], [0.08, 0.06], [0.05, 0.16], [0.035, 0.22], [0.045, 0.25]].map(([a, b]) => new THREE.Vector2(a, b)), 28), M.ceram); v.position.set(x, y, z); v.castShadow = v.receiveShadow = true; rg.add(v); };
    switch (r.id) {
      case "cocina": {
        box(rg, W - 1.0, 0.9, 0.62, X + W / 2 + 0.2, 0.45, Z + 0.34, M.oak); box(rg, W - 1.0, 0.04, 0.64, X + W / 2 + 0.2, 0.92, Z + 0.34, M.stone);
        box(rg, 1.0, 0.04, 0.64, X + 0.5, 0.92, Z + 0.34, M.stone); B(0.7, 2.1, 0.64, X + 0.45, 1.05, Z + 0.35, M.white);
        [[X + 3.9, 1.6]].forEach(([x, w]) => B(w, 0.7, 0.34, x + w / 2 - 0.1, 1.7, Z + 0.2, M.oak)); B(0.6, 0.02, 0.4, X + 5.9, 0.93, Z + 0.34, M.dark); cyl(rg, 0.012, 0.3, X + 5.9, 1.08, Z + 0.12, M.brass, 12); B(0.16, 0.02, 0.02, X + 5.9, 1.22, Z + 0.2, M.brass); vase(X + 2.2, 0.94, Z + 0.3); B(1.0, 0.7, 0.34, X + 1.9 + 3.0, 1.7, Z + 0.2, M.oak);
        B(2.4, 0.9, 1.0, cx + 0.2, 0.45, cz + 0.2, M.oak); B(2.5, 0.05, 1.1, cx + 0.2, 0.925, cz + 0.2, M.stone); B(0.6, 0.012, 0.5, cx - 0.4, 0.955, cz + 0.2, M.dark); [-0.7, 0, 0.7].forEach((o) => { cyl(rg, 0.17, 0.05, cx + 0.2 + o, 0.72, cz + 0.95, M.teal, 40); cyl(rg, 0.02, 0.7, cx + 0.2 + o, 0.35, cz + 0.95, M.dark, 6); });
        pendant(cx + 0.2, cz + 0.2, 2); plant(X + W - 0.5, Z + D - 0.5); break; }
      case "salon": {
        const tx = X + 4.9, tz = Z + 1.05; rug(cx + 0.4, cz + 1.3, 3.4, 2.2); table(tx + 0.8, tz + 0.1, 1.9, 0.95, 0.76); vase(tx + 0.8, 0.76, tz + 0.1); [-0.7, 0.7].forEach((o) => { chair(tx + 0.8 + o, tz - 0.8, 0); chair(tx + 0.8 + o, tz + 1.0, Math.PI); }); chair(tx - 0.4, tz + 0.1, Math.PI / 2); chair(tx + 2.0, tz + 0.1, -Math.PI / 2);
        pendant(tx + 0.8, tz + 0.1, 3);
        const sx = X + 3.7, sz = Z + D - 0.55; box(rg, 2.3, 0.26, 0.95, sx + 1.15, 0.13, sz, M.linen, true, 0.04); [0, 1, 2].forEach((k) => box(rg, 0.62, 0.16, 0.7, sx + 0.43 + k * 0.72, 0.33, sz - 0.08, M.linen, true, 0.06)); [0, 1, 2].forEach((k) => box(rg, 0.62, 0.42, 0.2, sx + 0.43 + k * 0.72, 0.58, sz + 0.33, M.linen, true, 0.08)); box(rg, 0.22, 0.32, 0.95, sx + 0.06, 0.4, sz, M.linen, true, 0.07); box(rg, 0.22, 0.32, 0.95, sx + 2.24, 0.4, sz, M.linen, true, 0.07); box(rg, 0.42, 0.34, 0.12, sx + 0.6, 0.55, sz + 0.14, M.terra, true, 0.05); box(rg, 0.38, 0.32, 0.12, sx + 1.75, 0.55, sz + 0.16, M.teal, true, 0.05); pic(X + 0.08, 1.55, Z + 0.55, 0.7, 0.9, Math.PI / 2, 1); books(X + 0.28, 0.515, Z + D - 1.2, 1.45, Math.PI / 2); books(X + 0.28, 1.015, Z + D - 1.2, 1.4, Math.PI / 2); books(X + 0.28, 1.515, Z + D - 1.65, 0.6, Math.PI / 2); vase(sx + 1.0, 0.36, sz - 1.0);
        table(sx + 1.15, sz - 1.0, 1.1, 0.7, 0.36, 0, 0.05); chair(sx - 0.7, sz - 0.75, -Math.PI * 0.4, M.terra);
        { const bx = X + 0.28, bz = Z + D - 1.2; B(0.03, 2.0, 1.6, bx - 0.19, 1.0, bz, M.oak); B(0.4, 2.0, 0.035, bx, 1.0, bz - 0.8, M.oak); B(0.4, 2.0, 0.035, bx, 1.0, bz + 0.8, M.oak); B(0.4, 0.035, 1.6, bx, 1.98, bz, M.oak); B(0.4, 0.08, 1.6, bx, 0.04, bz, M.oak); [0.5, 1.0, 1.5].forEach((y) => B(0.38, 0.025, 1.56, bx, y, bz, M.oak)); books(bx, 0.09, bz, 1.4, Math.PI / 2); vase(bx, 1.515, bz + 0.5); }
        plant(X + W - 0.5, Z + D - 0.45, 1.3); cyl(rg, 0.01, 1.5, X + 3.35, 0.75, Z + D - 0.3, M.dark, 6); lamp(X + 3.35, 1.55, Z + D - 0.3, "floor"); break; }
      case "entrada": B(1.2, 0.85, 0.38, X + 0.9, 0.42, Z + D - 0.21, M.oak); vase(X + 0.55, 0.85, Z + D - 0.22); B(0.7, 1.0, 0.03, X + 0.9, 1.55, Z + D - 0.03, M.mirror); plant(X + W - 0.4, Z + D - 0.45); pic(X + W - 0.5, 1.5, Z + 0.09, 0.5, 0.7, 0, 0); break;
      case "aseo": B(0.38, 0.4, 0.55, X + 0.4, 0.2, cz, M.white); B(0.5, 0.2, 0.2, X + 0.25, 0.75, cz, M.white); B(0.5, 0.8, 0.5, cx + 0.5, 0.4, Z + 0.35, M.oak); bowl(cx + 0.5, 0.8, Z + 0.33); B(0.6, 0.8, 0.02, cx + 0.5, 1.5, Z + 0.09, M.mirror); lamp(cx, 2.2, cz, "wc"); break;
      case "lavadero": B(0.65, 0.85, 0.65, X + 0.4, 0.43, Z + 0.4, M.white); B(0.65, 0.85, 0.65, X + 1.1, 0.43, Z + 0.4, M.white); B(0.6, 0.85, 0.6, X + W - 0.4, 0.43, Z + 0.4, M.oak); B(0.9, 0.04, 0.62, X + W - 0.4, 0.88, Z + 0.4, M.stone); B(1.8, 0.04, 0.35, X + W / 2, 1.3, Z + 0.17, M.oak); plant(X + W - 0.4, Z + D - 0.4, 0.7); break;
      case "escalera": case "distribuidor": {
        if (r.id === "escalera") { const steps = 14, rise = (WH + SLAB) / steps, run = 3.6 / steps; for (let i = 0; i < steps; i++) box(rg, 1.2, rise, run * (i + 1), X + 0.8, rise * (i + 0.5), Z + D - run * (i + 1) / 2 - 0.0, M.oak); plant(X + W - 0.45, Z + D - 0.4, 0.9); }
        else { B(1.2, 0.04, 0.04, X + 0.8, 0.95, m(r.y) + 3.6, M.frame); B(0.04, 0.9, 0.04, X + 0.2, 0.45, m(r.y) + 3.6, M.frame); B(0.04, 0.9, 0.04, X + 1.4, 0.45, m(r.y) + 3.6, M.frame); B(0.04, 0.04, 3.6, X + 1.4, 0.95, Z + 1.8, M.frame); B(0.5, 0.85, 1.6, X + W - 0.3, 0.42, cz + 1.6, M.oak); rug(cx + 0.6, cz + 0.4, 1.0, 2.6, M.terra); plant(X + W - 0.4, Z + 0.4, 1.1); }
        break; }
      case "dormp": { bed(X + 3.0, Z + 1.1, 0, 1.8); pic(X + 3.0, 1.55, Z + 0.09, 1.2, 0.7, 0, 2); vase(X + 4.25, 0.45, Z + 0.3); [-1.25, 1.25].forEach((o) => { B(0.45, 0.45, 0.4, X + 3.0 + o, 0.22, Z + 0.3, M.oak); }); lamp(X + 3.0 - 1.25, 0.7, Z + 0.3, "bed"); lamp(X + 3.0 + 1.25, 0.7, Z + 0.3, "bed"); rug(X + 3.0, Z + 1.9, 3.0, 2.2);
        B(0.62, 2.3, 2.3, X + 0.4, 1.15, Z + D - 1.4, M.white); [0, 1, 2, 3].forEach((k) => { if (k) B(0.01, 2.2, 0.006, X + 0.715, 1.15, Z + D - 2.55 + k * 0.575, M.dark); B(0.012, 0.3, 0.012, X + 0.73, 1.1, Z + D - 2.55 + k * 0.575 + (k % 2 ? 0.06 : 0.5), M.brass); }); B(1.4, 0.8, 0.45, X + 4.6, 0.4, Z + D - 0.28, M.oak); chair(X + 6.4, Z + D - 0.9, -Math.PI * 0.75, M.terra); plant(X + W - 0.5, Z + 0.5, 1.2); break; }
      case "dorm2": bed(X + W - 1.3, Z + 1.2, Math.PI / 2, 1.4); B(1.6, 0.04, 0.6, X + 2.3, 0.74, Z + 0.4, M.oak); [-0.7, 0.7].forEach((o) => B(0.04, 0.74, 0.5, X + 2.3 + o, 0.37, Z + 0.4, M.dark)); chair(X + 2.3, Z + 1.0, Math.PI, M.teal); B(0.6, 2.2, 1.6, X + 0.4, 1.1, Z + D - 1.1, M.white); rug(cx, cz + 0.2, 2.2, 1.6, M.linen); lamp(X + W - 0.35, 0.7, Z + 0.4, "bed"); break;
      case "dorm3": bed(X + 1.15, Z + D - 0.6, Math.PI / 2, 0.9); B(1.0, 0.04, 0.5, cx + 0.3, 0.74, Z + 0.3, M.oak); chair(cx + 0.3, Z + 0.85, Math.PI, M.teal); plant(X + W - 0.35, Z + D - 0.35, 0.8); break;
      case "bano": B(0.9, 0.06, 0.9, X + 0.5, 0.03, Z + 0.5, M.stone); B(0.9, 2.0, 0.03, X + 0.95, 1.0, Z + 0.5, M.glass); B(0.38, 0.4, 0.55, X + W - 0.4, 0.2, Z + D - 0.4, M.white); B(0.8, 0.8, 0.45, X + W - 0.6, 0.4, Z + 0.35, M.oak); bowl(X + W - 0.6, 0.8, Z + 0.33); B(0.6, 0.8, 0.02, X + W - 0.6, 1.5, Z + 0.09, M.mirror); lamp(cx, 2.2, cz, "wc"); break;
      case "vestidor": B(0.5, 2.1, D - 0.2, X + 0.3, 1.05, cz, M.oak); B(0.5, 2.1, D - 0.2, X + W - 0.3, 1.05, cz, M.oak); B(0.9, 0.4, 0.4, cx, 0.2, cz, M.linen); lamp(cx, 2.3, cz, "wc"); break;
      case "terraza": { const tx = X + 1.2, tz = Z + 5.6; table(tx, tz, 1.8, 0.9, 0.74); [-0.6, 0.6].forEach((o) => { chair(tx + o, tz - 0.8, 0, M.terra); chair(tx + o, tz + 0.8, Math.PI, M.terra); }); cyl(rg, 0.02, 2.4, tx, 1.2, tz, M.dark, 6); cyl(rg, 1.3, 0.04, tx, 2.4, tz, M.linen, 24);
        B(2.0, 0.4, 0.8, cx, 0.2, Z + 1.0, M.linen); plant(X + W - 0.5, Z + 0.5, 1.4); plant(X + 0.6, Z + D - 0.5, 1.2); plant(X + W - 0.5, Z + D - 0.5, 1.0); break; }
      case "balcon": table(cx, cz, 0.6, 0.6, 0.5, 0, 0.035); chair(cx - 0.6, cz, Math.PI / 2, M.teal); chair(cx + 0.6, cz, -Math.PI / 2, M.teal); plant(X + W - 0.45, Z + 0.45, 1.1); plant(X + W - 0.45, Z + D - 0.45, 1.2); break;
    }
  }
  return api;
}
