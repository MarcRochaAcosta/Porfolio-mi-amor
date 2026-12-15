/* Casa Ejemplo en 3D, levantada a partir de los mismos datos del plano (plano.js → HOUSE).
   Muros con huecos de puertas y ventanas, forjados, escalera real, mobiliario y luces por estancia.
   Sirve para dos cosas: la maqueta de la ciudad (tejado que se levanta) y los renders de cada estancia (dev/casa.html). */
import * as THREE from "./assets/vendor/three.module.min.js";
import { buildTextures } from "./textures.js";
export { ROOM_CAMS } from "./plano.js";

const PX = 50, WH = 2.6, SLAB = 0.2, TH = 0.14;              // 50 px = 1 m · altura útil · forjado · grosor de muro
const m = (v) => v / PX;

export function buildHouse(house, { tex = true } = {}) {
  const TX = tex ? buildTextures() : null;
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const tmap = (t, rep) => { if (!t) return {}; const c = (x) => { const y = x.clone(); y.needsUpdate = true; y.repeat.set(1, 1); return y; }; return { map: c(t.map), normalMap: t.normal ? c(t.normal) : null, normalScale: new THREE.Vector2(0.6, 0.6) }; };
  const MAT = {
    wall: std({ color: 0xf2ede3, roughness: 0.95, ...tmap(TX && TX.plaster) }), outer: std({ color: 0xe9dfce, roughness: 0.95, ...tmap(TX && TX.plaster) }),
    oak: std({ color: 0xc89a66, roughness: 0.62, ...tmap(TX && TX.wood) }), floor: std({ color: 0xcdb08a, roughness: 0.55, ...tmap(TX && TX.floor) }),
    tile: std({ color: 0xd8dedb, roughness: 0.35 }), deck: std({ color: 0x9a7a55, roughness: 0.85 }), white: std({ color: 0xf3f0ea, roughness: 0.6 }), ceil: std({ color: 0xf7f4ee, roughness: 1 }),
    linen: std({ color: 0xdcd2c0, roughness: 0.95 }), terra: std({ color: 0xb8664a, roughness: 0.9 }), teal: std({ color: 0x2a7a8f, roughness: 0.9 }), dark: std({ color: 0x2b2724, roughness: 0.5 }),
    stone: std({ color: 0xd5cfc3, roughness: 0.4 }), brass: std({ color: 0xc9a05a, roughness: 0.35, metalness: 0.8 }), plant: std({ color: 0x5e7f40, roughness: 0.9 }), pot: std({ color: 0xa4573e, roughness: 0.9 }),
    glass: std({ color: 0xbfe3ee, roughness: 0.05, transparent: true, opacity: 0.18, depthWrite: false }), glow: std({ color: 0xfff1d0, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: 0.6 }),
    sky: new THREE.MeshBasicMaterial({ color: 0xcfe6f2 }), frame: std({ color: 0x2c2a28, roughness: 0.5 }), rug: std({ color: 0xc9b79c, roughness: 1 }), roof: std({ color: 0x8c5a45, roughness: 0.85 }),
  };
  const root = new THREE.Group(), levels = {}, lights = [], windows = [], roofG = new THREE.Group(), api = { root, levels, lights, windows, roof: roofG, mats: MAT, rooms: {} };

  /* caja con UV escaladas a metros (las texturas repiten cada ~1,6 m) */
  function box(parent, w, h, d, x, y, z, mat, shadow = true) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], k = 1 / 1.6;
    for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] * k, uv.getY(i) * dims[f][1] * k); }
    const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o;
  }
  const cyl = (parent, r, h, x, y, z, mat, seg = 20) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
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
      const piece = (p0, p1, y, h) => { if (p1 - p0 < 1 || h <= 0) return; const len = m(p1 - p0), mid = m((p0 + p1) / 2), ym = y + h / 2; if (s.ax === "x") box(G, len, h, TH, mid, ym, m(s.line), wall); else box(G, TH, h, len, m(s.line), ym, mid, wall); };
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
    const chair = (x, z, ry = 0, mat = M.teal) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; rg.add(g); box(g, 0.44, 0.05, 0.44, 0, 0.45, 0, mat); box(g, 0.44, 0.42, 0.05, 0, 0.68, -0.2, mat); [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]].forEach(([a, b]) => box(g, 0.04, 0.45, 0.04, a, 0.225, b, M.dark)); };
    const plant = (x, z, s = 1) => { cyl(rg, 0.2 * s, 0.38 * s, x, 0.19 * s, z, M.pot); sph(rg, 0.34 * s, x, 0.72 * s, z, M.plant); sph(rg, 0.24 * s, x + 0.12 * s, 1.0 * s, z - 0.05 * s, M.plant); };
    const lamp = (x, y, z, on = "lamp") => { const g = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), M.glow); g.position.set(x, y, z); rg.add(g); lights.push({ mesh: g, room: r.id, lv: lv.id, x, y, z, kind: on }); };
    const pendant = (x, z, n = 1) => { for (let i = 0; i < n; i++) { const px = x + (i - (n - 1) / 2) * 0.7; cyl(rg, 0.006, 0.9, px, WH - 0.45, z, M.dark, 6); const d = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.terra); d.position.set(px, WH - 0.92, z); d.castShadow = true; rg.add(d); lamp(px, WH - 1.0, z, "pend"); } };
    const bed = (x, z, ry, w = 1.6, mat = M.linen) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; rg.add(g); box(g, w + 0.1, 0.3, 2.1, 0, 0.15, 0, M.oak); box(g, w, 0.22, 2.0, 0, 0.41, 0.02, M.white); box(g, w + 0.02, 0.1, 1.2, 0, 0.55, 0.45, mat); box(g, w + 0.14, 0.9, 0.08, 0, 0.6, -1.06, M.oak); [-1, 1].forEach((s) => box(g, w * 0.4, 0.12, 0.4, s * w * 0.26, 0.58, -0.78, M.white)); box(g, w + 0.02, 0.06, 0.5, 0, 0.58, 0.55, M.terra); };
    const rug = (x, z, w, d, mat = M.rug) => box(rg, w, 0.02, d, x, 0.01, z, mat);
    switch (r.id) {
      case "cocina": {
        box(rg, W - 1.0, 0.9, 0.62, X + W / 2 + 0.2, 0.45, Z + 0.34, M.oak); box(rg, W - 1.0, 0.04, 0.64, X + W / 2 + 0.2, 0.92, Z + 0.34, M.stone);
        box(rg, 1.0, 0.04, 0.64, X + 0.5, 0.92, Z + 0.34, M.stone); B(0.7, 2.1, 0.64, X + 0.45, 1.05, Z + 0.35, M.white);
        [[X + 1.2, 1.4], [X + 3.9, 1.6]].forEach(([x, w]) => B(w, 0.7, 0.34, x + w / 2 - 0.1, 1.7, Z + 0.2, M.oak)); B(1.0, 0.7, 0.34, X + 1.9 + 3.0, 1.7, Z + 0.2, M.oak);
        B(2.4, 0.9, 1.0, cx + 0.2, 0.45, cz + 0.2, M.oak); B(2.5, 0.05, 1.1, cx + 0.2, 0.925, cz + 0.2, M.stone); B(0.6, 0.012, 0.5, cx - 0.4, 0.955, cz + 0.2, M.dark); [-0.7, 0, 0.7].forEach((o) => { cyl(rg, 0.16, 0.05, cx + 0.2 + o, 0.72, cz + 0.95, M.teal, 16); cyl(rg, 0.02, 0.7, cx + 0.2 + o, 0.35, cz + 0.95, M.dark, 6); });
        pendant(cx + 0.2, cz + 0.2, 2); plant(X + W - 0.5, Z + D - 0.5); break; }
      case "salon": {
        const tx = X + 1.5, tz = Z + 1.3; rug(cx + 0.4, cz + 1.0, 3.4, 2.4); B(1.9, 0.76, 0.95, tx + 0.8, 0.38, tz + 0.1, M.oak); [-0.7, 0.7].forEach((o) => { chair(tx + 0.8 + o, tz - 0.8, 0); chair(tx + 0.8 + o, tz + 1.0, Math.PI); }); chair(tx - 0.4, tz + 0.1, Math.PI / 2); chair(tx + 2.0, tz + 0.1, -Math.PI / 2);
        pendant(tx + 0.8, tz + 0.1, 3);
        const sx = X + 3.7, sz = Z + D - 0.75; B(2.3, 0.4, 0.95, sx + 1.15, 0.2, sz, M.linen); B(2.3, 0.5, 0.25, sx + 1.15, 0.55, sz + 0.37, M.linen); B(0.25, 0.28, 0.95, sx + 0.12, 0.54, sz, M.linen); B(0.25, 0.28, 0.95, sx + 2.18, 0.54, sz, M.linen); B(0.45, 0.3, 0.12, sx + 0.7, 0.55, sz + 0.2, M.terra);
        B(1.1, 0.34, 0.7, sx + 1.15, 0.17, sz - 1.15, M.oak); chair(sx + 3.2, sz - 0.9, Math.PI * 0.8, M.terra);
        B(0.4, 2.0, 1.6, X + 0.28, 1.0, Z + D - 1.2, M.oak); [0.5, 1.0, 1.5].forEach((y) => B(0.38, 0.03, 1.55, X + 0.28, y, Z + D - 1.2, M.white));
        plant(X + W - 0.5, Z + D - 0.45, 1.3); cyl(rg, 0.01, 1.5, X + 6.3, 0.75, Z + D - 2.2, M.dark, 6); lamp(X + 6.3, 1.55, Z + D - 2.2, "floor"); break; }
      case "entrada": B(1.2, 0.85, 0.38, X + 0.25, 0.42, cz, M.oak); B(0.04, 1.1, 0.7, X + 0.05, 1.55, cz, M.white); B(0.5, 0.45, 1.2, cx + 0.2, 0.22, Z + D - 0.4, M.linen); plant(X + W - 0.4, Z + 0.4); box(rg, 0.06, 0.5, 1.2, X + W - 0.12, 1.55, cz, M.oak); break;
      case "aseo": B(0.38, 0.4, 0.55, X + 0.4, 0.2, cz, M.white); B(0.5, 0.2, 0.2, X + 0.25, 0.75, cz, M.white); B(0.5, 0.8, 0.5, cx + 0.5, 0.4, Z + 0.35, M.oak); sph(rg, 0.2, cx + 0.5, 0.95, Z + 0.35, M.white); B(0.6, 0.8, 0.04, cx + 0.5, 1.5, Z + 0.1, M.glass); lamp(cx, 2.2, cz, "wc"); break;
      case "lavadero": B(0.65, 0.85, 0.65, X + 0.4, 0.43, Z + 0.4, M.white); B(0.65, 0.85, 0.65, X + 1.1, 0.43, Z + 0.4, M.white); B(0.6, 0.85, 0.6, X + W - 0.4, 0.43, Z + 0.4, M.oak); B(0.9, 0.04, 0.62, X + W - 0.4, 0.88, Z + 0.4, M.stone); B(1.8, 0.04, 0.35, X + W / 2, 1.3, Z + 0.17, M.oak); plant(X + W - 0.4, Z + D - 0.4, 0.7); break;
      case "escalera": case "distribuidor": {
        if (r.id === "escalera") { const steps = 14, rise = (WH + SLAB) / steps, run = 3.6 / steps; for (let i = 0; i < steps; i++) box(rg, 1.2, rise, run * (i + 1), X + 0.8, rise * (i + 0.5), Z + D - run * (i + 1) / 2 - 0.0, M.oak); plant(X + W - 0.45, Z + D - 0.4, 0.9); }
        else { B(1.2, 0.04, 0.04, X + 0.8, 0.95, m(r.y) + 3.6, M.frame); B(0.04, 0.9, 0.04, X + 0.2, 0.45, m(r.y) + 3.6, M.frame); B(0.04, 0.9, 0.04, X + 1.4, 0.45, m(r.y) + 3.6, M.frame); B(0.04, 0.04, 3.6, X + 1.4, 0.95, Z + 1.8, M.frame); B(0.5, 0.85, 1.6, X + W - 0.3, 0.42, cz + 1.6, M.oak); rug(cx + 0.6, cz + 0.4, 1.0, 2.6, M.terra); plant(X + W - 0.4, Z + 0.4, 1.1); }
        break; }
      case "dormp": { bed(X + 3.0, Z + 1.1, 0, 1.8); [-1.25, 1.25].forEach((o) => { B(0.45, 0.45, 0.4, X + 3.0 + o, 0.22, Z + 0.3, M.oak); }); lamp(X + 3.0 - 1.25, 0.7, Z + 0.3, "bed"); lamp(X + 3.0 + 1.25, 0.7, Z + 0.3, "bed"); rug(X + 3.0, Z + 1.9, 3.0, 2.2);
        B(0.62, 2.3, 2.3, X + 0.4, 1.15, Z + D - 1.4, M.white); B(1.4, 0.8, 0.45, X + 4.6, 0.4, Z + D - 0.28, M.oak); chair(X + 6.4, Z + D - 0.9, -Math.PI * 0.75, M.terra); plant(X + W - 0.5, Z + 0.5, 1.2); break; }
      case "dorm2": bed(X + W - 1.3, Z + 1.2, Math.PI / 2, 1.4); B(1.6, 0.04, 0.6, X + 2.3, 0.74, Z + 0.4, M.oak); [-0.7, 0.7].forEach((o) => B(0.04, 0.74, 0.5, X + 2.3 + o, 0.37, Z + 0.4, M.dark)); chair(X + 2.3, Z + 1.0, Math.PI, M.teal); B(0.6, 2.2, 1.6, X + 0.4, 1.1, Z + D - 1.1, M.white); rug(cx, cz + 0.2, 2.2, 1.6, M.linen); lamp(X + W - 0.35, 0.7, Z + 0.4, "bed"); break;
      case "dorm3": bed(X + 0.9, Z + D - 1.1, Math.PI / 2 + Math.PI, 0.9); B(1.0, 0.04, 0.5, cx + 0.3, 0.74, Z + 0.3, M.oak); chair(cx + 0.3, Z + 0.85, Math.PI, M.teal); plant(X + W - 0.35, Z + D - 0.35, 0.8); break;
      case "bano": B(0.9, 0.06, 0.9, X + 0.5, 0.03, Z + 0.5, M.stone); B(0.9, 2.0, 0.03, X + 0.95, 1.0, Z + 0.5, M.glass); B(0.38, 0.4, 0.55, X + W - 0.4, 0.2, Z + D - 0.4, M.white); B(0.8, 0.8, 0.45, X + W - 0.6, 0.4, Z + 0.35, M.oak); sph(rg, 0.2, X + W - 0.6, 0.95, Z + 0.35, M.white); B(0.6, 0.8, 0.04, X + W - 0.6, 1.5, Z + 0.1, M.glass); lamp(cx, 2.2, cz, "wc"); break;
      case "vestidor": B(0.5, 2.1, D - 0.2, X + 0.3, 1.05, cz, M.oak); B(0.5, 2.1, D - 0.2, X + W - 0.3, 1.05, cz, M.oak); B(0.9, 0.4, 0.4, cx, 0.2, cz, M.linen); lamp(cx, 2.3, cz, "wc"); break;
      case "terraza": { const tx = X + 1.2, tz = Z + 5.6; B(1.8, 0.04, 0.9, tx, 0.74, tz, M.oak); [-0.6, 0.6].forEach((o) => { chair(tx + o, tz - 0.8, 0, M.terra); chair(tx + o, tz + 0.8, Math.PI, M.terra); }); cyl(rg, 0.02, 2.4, tx, 1.2, tz, M.dark, 6); cyl(rg, 1.3, 0.04, tx, 2.4, tz, M.linen, 24);
        B(2.0, 0.4, 0.8, cx, 0.2, Z + 1.0, M.linen); plant(X + W - 0.5, Z + 0.5, 1.4); plant(X + 0.6, Z + D - 0.5, 1.2); plant(X + W - 0.5, Z + D - 0.5, 1.0); break; }
      case "balcon": B(0.6, 0.04, 0.6, cx, 0.5, cz, M.oak); chair(cx - 0.6, cz, Math.PI / 2, M.teal); chair(cx + 0.6, cz, -Math.PI / 2, M.teal); plant(X + W - 0.45, Z + 0.45, 1.1); plant(X + W - 0.45, Z + D - 0.45, 1.2); break;
    }
  }
  return api;
}
