/* Barrio en miniatura · la mesa de proyectos como un pequeño complejo con vida:
   calles con tráfico, peatones, árboles que se mueven, farolas, nubes, pájaros, una grúa y ciclo día/noche.
   Cada parcela es un proyecto: 01 el local (modelo real), 02 la casa de ejemplo (tejado que se levanta) y el resto, solares en obra. */
import * as THREE from "./assets/vendor/three.module.min.js";
import { buildHouse, rboxGeo } from "./casa3d.js?v=2";

const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export function createCity({ slots, portrait, houseData }) {
  const R = rnd(7), group = new THREE.Group(), std = (c, r = 0.9, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...x });
  const A = { grass: std(0x7a9a52, 1), road: std(0x35322f, 0.95), walk: std(0xcfc6b2, 0.95), line: std(0xeadfbf, 0.9), wood: std(0x6b4a2f, 0.8), trunk: std(0x6b4a33), leaf: [std(0x5f8445), std(0x74994d), std(0x4d7a47), std(0x8aa24f)], car: [0xb8664a, 0x2a7a8f, 0xe0a73c, 0xf0ebe0, 0x38342f, 0x66783a].map((c) => std(c, 0.45, { metalness: 0.2 })), glass: std(0x1d2530, 0.2), skin: [0xe8c3a0, 0xc99572, 0x8c5e42, 0xf0d5ba].map((c) => std(c, 0.8)), cloth: [0xc4553b, 0x2a7a8f, 0xe0a73c, 0x3a3a46, 0xe9e0cf, 0x66783a].map((c) => std(c, 0.9)),
    lamp: std(0xfff0c8, 0.5, { emissive: 0xffd58a, emissiveIntensity: 0 }), head: std(0xfff4d6, 0.4, { emissive: 0xfff0b0, emissiveIntensity: 0 }), water: std(0x4aa3b8, 0.15, { metalness: 0.1 }), cloud: std(0xffffff, 1, { transparent: true, opacity: 0.88 }), metal: std(0xd2663a, 0.6), steel: std(0x8f969b, 0.5, { metalness: 0.6 }), pave: std(0xe6dcc6, 0.95) };
  const cvt = (N, rep, f) => { const c = document.createElement("canvas"); c.width = c.height = N; f(c.getContext("2d"), N); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(rep, rep); t.anisotropy = 8; return t; };
  A.grass.map = cvt(512, 14, (g, N) => { g.fillStyle = "#7d9c55"; g.fillRect(0, 0, N, N); for (let i = 0; i < 30000; i++) { const t = Math.random(); g.fillStyle = `rgba(${80 + t * 70},${110 + t * 60},${50 + t * 30},.55)`; g.fillRect(Math.random() * N, Math.random() * N, 1.5, 3); } for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(60,80,40,.08)"; g.beginPath(); g.arc(Math.random() * N, Math.random() * N, 20 + Math.random() * 50, 0, 7); g.fill(); } }); A.grass.color.set(0xffffff);
  A.pave.map = cvt(512, 6, (g, N) => { g.fillStyle = "#e3d9c3"; g.fillRect(0, 0, N, N); const q = N / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const t = 220 + Math.random() * 18; g.fillStyle = `rgb(${t},${t - 8},${t - 24})`; g.fillRect(i * q + 1.5, j * q + 1.5, q - 3, q - 3); } }); A.pave.color.set(0xffffff);
  A.walk.map = cvt(256, 10, (g, N) => { g.fillStyle = "#cfc6b2"; g.fillRect(0, 0, N, N); const q = N / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const t = 196 + Math.random() * 20; g.fillStyle = `rgb(${t + 8},${t + 2},${t - 12})`; g.fillRect(i * q + 2, j * q + 2, q - 4, q - 4); } }); A.walk.color.set(0xffffff);
  const add = (g, mesh, sh = true) => { mesh.castShadow = sh; mesh.receiveShadow = true; g.add(mesh); return mesh; };
  const box = (g, w, h, d, x, y, z, mat, sh = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return add(g, m, sh); };

  /* --- límites y calles según la disposición --- */
  const minX = Math.min(...slots.map((s) => s.x - s.w / 2)), maxX = Math.max(...slots.map((s) => s.x + s.w / 2)), minZ = Math.min(...slots.map((s) => s.z - s.d / 2)), maxZ = Math.max(...slots.map((s) => s.z + s.d / 2));
  const ring = { x0: minX - 0.3, x1: maxX + 0.3, z0: minZ - 0.3, z1: maxZ + 0.3, w: 0.3 };
  const streets = [];                                              // {x,z,w,d,main}
  const big = slots[0], sm = slots.slice(1);
  if (!portrait) {
    const gx = (big.x + big.w / 2 + Math.min(...sm.map((s) => s.x - s.w / 2))) / 2;
    streets.push({ x: gx, z: (minZ + maxZ) / 2, w: 0.46, d: ring.z1 - ring.z0, main: true });
    const xs = [...new Set(sm.map((s) => s.x))].sort((a, b) => a - b), zs = [...new Set(sm.map((s) => s.z))].sort((a, b) => a - b);
    streets.push({ x: (gx + ring.x1) / 2, z: (zs[0] + zs[1]) / 2, w: ring.x1 - gx, d: 0.2 }); streets.push({ x: (xs[0] + xs[1]) / 2, z: (zs[0] + zs[1]) / 2, w: 0.24, d: zs[1] - zs[0] + sm[0].d });
  } else {
    const gz = (big.z + big.d / 2 + Math.min(...sm.map((s) => s.z - s.d / 2))) / 2;
    streets.push({ x: 0, z: gz, w: ring.x1 - ring.x0, d: 0.4, main: true });
    const zs = [...new Set(sm.map((s) => s.z))].sort((a, b) => a - b);
    streets.push({ x: 0, z: (zs[0] + zs[1]) / 2, w: ring.x1 - ring.x0, d: 0.24 }); streets.push({ x: 0, z: (zs[0] + zs[1]) / 2, w: 0.2, d: zs[1] - zs[0] + sm[0].d });
  }

  /* --- terreno, aceras y asfalto --- */
  const gw = ring.x1 - ring.x0 + 1.2, gd = ring.z1 - ring.z0 + 1.2, gcx = (ring.x0 + ring.x1) / 2, gcz = (ring.z0 + ring.z1) / 2;
  box(group, gw + 0.34, 0.2, gd + 0.34, gcx, -0.1, gcz, A.wood); box(group, gw, 0.04, gd, gcx, 0.01, gcz, A.grass, false);
  const roadMat = (len) => { const c = document.createElement("canvas"); c.width = 256; c.height = 64; const g = c.getContext("2d"); g.fillStyle = "#35322f"; g.fillRect(0, 0, 256, 64); g.fillStyle = "rgba(255,255,255,.04)"; for (let i = 0; i < 300; i++) g.fillRect(Math.random() * 256, Math.random() * 64, 2, 2);
    g.fillStyle = "#e6dcbd"; g.fillRect(8, 30, 56, 4); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(len / 0.7, 1); t.colorSpace = THREE.SRGBColorSpace; return std(0xffffff, 0.95, { map: t }); };
  const road = (cx, cz, w, d, dash) => { const horiz = w >= d, len = horiz ? w : d; box(group, w + (horiz ? 0 : 0.1), 0.012, d + (horiz ? 0.1 : 0), cx, 0.034, cz, A.walk, false);
    const mat = dash ? roadMat(len) : A.road; const m = new THREE.Mesh(new THREE.BoxGeometry(horiz ? w : w - 0.0, 0.016, horiz ? d : d), mat); m.position.set(cx, 0.044, cz); if (dash && !horiz) { m.rotation.y = Math.PI / 2; m.geometry = new THREE.BoxGeometry(d, 0.016, w); } m.receiveShadow = true; group.add(m); };
  const rw = ring.w, rcx = (ring.x0 + ring.x1) / 2, rcz = (ring.z0 + ring.z1) / 2;
  road(rcx, ring.z0, ring.x1 - ring.x0 + rw, rw, true); road(rcx, ring.z1, ring.x1 - ring.x0 + rw, rw, true); road(ring.x0, rcz, rw, ring.z1 - ring.z0, true); road(ring.x1, rcz, rw, ring.z1 - ring.z0, true);
  streets.forEach((s) => road(s.x, s.z, s.w, s.d, !!s.main));
  slots.forEach((s) => box(group, s.w, 0.03, s.d, s.x, 0.04, s.z, A.pave, false));

  /* --- casa de ejemplo en la parcela 2 --- */
  let house = null, hg = null, roofY0 = 0;
  if (houseData && slots[1]) {
    const s = slots[1]; house = buildHouse(houseData, { tex: true }); hg = new THREE.Group(); hg.add(house.root);
    const k = Math.min((s.w - 0.18) / 14.0, (s.d - 0.5) / 8.4); hg.scale.setScalar(k); hg.position.set(s.x - 7.6 * k, 0.07, s.z - 4.8 * k + 0.12); group.add(hg);
    hg.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); roofY0 = house.roof.position.y;
    house.mats.glow.emissiveIntensity = 0; house.mats.glass.opacity = 0.35;
  }
  /* --- parcelas en obra: 3 grúa · 4 parque · 5 plaza --- */
  const crane = new THREE.Group(); let boom = null, hook = null;
  const lots = slots.slice(2);
  const lotApi = { crane: null };
  lots.forEach((s, j) => {
    const g = new THREE.Group(); g.position.set(s.x, 0.07, s.z); group.add(g);
    if (j === 0) {      // obra con grúa
      box(g, s.w * 0.62, 0.012, s.d * 0.6, 0, 0.006, 0.1, A.road, false);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => box(g, 0.02, 0.16, 0.02, a * s.w * 0.36, 0.08, 0.1 + b * s.d * 0.34, A.metal)); box(g, s.w * 0.72, 0.01, 0.01, 0, 0.14, 0.1 - s.d * 0.34, A.metal); box(g, s.w * 0.72, 0.01, 0.01, 0, 0.14, 0.1 + s.d * 0.34, A.metal);
      { const conc = std(0xc9c4bb, 0.95), sc = std(0xd9a23a, 0.6, { metalness: 0.3 }), net = std(0x3f7f6a, 1, { transparent: true, opacity: 0.55, side: THREE.DoubleSide }), bw = 0.62, bd = 0.42, fx = -0.12, fz = 0.12;
        for (let f = 0; f < 3; f++) { const y = f * 0.11; box(g, bw, 0.014, bd, fx, y + 0.11, fz, conc); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) box(g, 0.016, 0.1, 0.016, fx - bw / 2 + 0.03 + i * (bw - 0.06) / 3, y + 0.055, fz - bd / 2 + 0.03 + j * (bd - 0.06) / 2, conc); }
        box(g, bw, 0.01, bd, fx, 0.005, fz, conc); for (let i = 0; i < 6; i++) box(g, 0.004, 0.36, 0.004, fx - bw / 2 - 0.03 + i * (bw + 0.06) / 5, 0.18, fz + bd / 2 + 0.03, sc, false); for (let f = 1; f < 4; f++) box(g, bw + 0.06, 0.004, 0.004, fx, f * 0.11, fz + bd / 2 + 0.03, sc, false);
        const nt = new THREE.Mesh(new THREE.PlaneGeometry(bw * 0.5, 0.2), net); nt.position.set(fx + 0.12, 0.25, fz + bd / 2 + 0.035); g.add(nt);
        [[0.24, -0.3], [0.3, -0.24]].forEach(([a, b], k) => box(g, 0.08, 0.03, 0.05, a, 0.015 + k * 0.03, b, std(0x8a6a48))); }
      const tw = new THREE.Group(); tw.position.set(0.32, 0, -0.18); g.add(tw); box(tw, 0.045, 0.95, 0.045, 0, 0.475, 0, A.metal); box(tw, 0.06, 0.05, 0.06, 0, 0.97, 0, A.steel);
      boom = new THREE.Group(); boom.position.y = 1.0; tw.add(boom); box(boom, 0.85, 0.025, 0.03, -0.18, 0, 0, A.metal); box(boom, 0.12, 0.05, 0.05, 0.3, 0, 0, A.steel); box(boom, 0.03, 0.14, 0.03, -0.55, 0.07, 0, A.metal, false);
      hook = box(boom, 0.01, 0.5, 0.01, -0.5, -0.25, 0, A.steel, false); box(boom, 0.05, 0.03, 0.05, -0.5, -0.5, 0, A.metal, false); lotApi.crane = boom;
    } else if (j === 1) { // parque
      box(g, s.w * 0.78, 0.012, s.d * 0.78, 0, 0.007, 0, std(0x6f9548, 1), false); const pond = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.012, 32), A.water); pond.position.set(0.1, 0.014, 0.05); group.add(pond); pond.position.add(g.position); box(g, 0.1, 0.03, 0.04, -0.4, 0.03, 0.3, A.wood); box(g, 0.1, 0.012, 0.3, 0, 0.012, -0.55, A.walk, false);
    } else { // plaza con fuente
      box(g, s.w * 0.8, 0.012, s.d * 0.8, 0, 0.006, 0, A.walk, false); const f = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.06, 28), A.walk); f.position.y = 0.03; add(g, f); const w = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 28), A.water); w.position.y = 0.065; g.add(w);
      const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 0.18, 8), A.water); jet.position.y = 0.15; jet.userData.jet = true; g.add(jet); lotApi.jet = jet;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => box(g, 0.1, 0.03, 0.04, a * 0.42, 0.02, b * 0.42, A.wood));
    }
  });

  /* --- árboles --- */
  const inSlot = (x, z, pad = 0.05) => slots.some((s) => Math.abs(x - s.x) < s.w / 2 + pad && Math.abs(z - s.z) < s.d / 2 + pad);
  const onRoad = (x, z) => streets.some((s) => Math.abs(x - s.x) < s.w / 2 + 0.12 && Math.abs(z - s.z) < s.d / 2 + 0.12) || Math.abs(x - ring.x0) < 0.3 || Math.abs(x - ring.x1) < 0.3 || Math.abs(z - ring.z0) < 0.3 || Math.abs(z - ring.z1) < 0.3;
  const leafGeo = (() => { const g = new THREE.SphereGeometry(1, 18, 12), P = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); v.multiplyScalar(1 + 0.12 * Math.sin(v.x * 7) * Math.sin(v.y * 6 + 1) * Math.sin(v.z * 8)); P.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; })();
  const trees = [], tree = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0.03, z); group.add(g); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * s, 0.018 * s, 0.14 * s, 6), A.trunk); t.position.y = 0.07 * s; t.castShadow = true; g.add(t);
    const lm = A.leaf[Math.floor(R() * A.leaf.length)]; if (R() < 0.22) { const cy = new THREE.Mesh(leafGeo, lm); cy.scale.set(0.035 * s, 0.16 * s, 0.035 * s); cy.position.y = 0.2 * s; cy.castShadow = true; g.add(cy); } else for (let k = 0; k < 5; k++) { const c = new THREE.Mesh(leafGeo, lm); const rr = (0.045 + R() * 0.03) * s; c.scale.setScalar(rr); c.position.set((R() - 0.5) * 0.08 * s, (0.17 + R() * 0.1) * s, (R() - 0.5) * 0.08 * s); c.castShadow = true; c.receiveShadow = true; g.add(c); } g.userData = { ph: R() * 6.28, sp: 0.6 + R() * 0.8 }; trees.push(g); };
  for (let i = 0; i < 90 && trees.length < 22; i++) { const x = ring.x0 + 0.5 + R() * (ring.x1 - ring.x0 - 1), z = ring.z0 + 0.5 + R() * (ring.z1 - ring.z0 - 1); if (!inSlot(x, z, 0.1) && !onRoad(x, z)) tree(x, z, 0.8 + R() * 0.6); }
  [[0, 0.05], [-0.32, -0.25], [0.35, -0.35], [0.4, 0.4], [-0.35, 0.4]].forEach(([a, b]) => lots[1] && tree(lots[1].x + a, lots[1].z + b, 1.0 + R() * 0.5));
  if (slots[1]) [[-0.7, 0.7], [0.7, 0.72], [-0.74, -0.1]].forEach(([a, b]) => tree(slots[1].x + a * slots[1].w * 0.55, slots[1].z + b * slots[1].d * 0.5, 0.85));
  /* tilo grande frente al local */
  const out = (outside) => { void outside; };

  /* --- farolas --- */
  const poolTex = cvt(128, 1, (g, N) => { const gr = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2); gr.addColorStop(0, "rgba(255,210,140,1)"); gr.addColorStop(0.4, "rgba(255,190,110,.35)"); gr.addColorStop(1, "rgba(255,180,100,0)"); g.fillStyle = gr; g.fillRect(0, 0, N, N); });
  const poolM = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), pools = [];
  const lampBulbs = [], lampAt = (x, z) => { box(group, 0.01, 0.16, 0.01, x, 0.12, z, A.steel); box(group, 0.04, 0.006, 0.012, x, 0.205, z, A.steel); const b = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 8), A.lamp); b.position.set(x, 0.196, z); group.add(b); lampBulbs.push(b);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), poolM); pl.rotation.x = -Math.PI / 2; pl.position.set(x, 0.056, z); pl.renderOrder = 2; group.add(pl); pools.push(pl); };
  for (let x = ring.x0 + 0.5; x < ring.x1 - 0.2; x += 1.1) { lampAt(x, ring.z0 + 0.22); lampAt(x, ring.z1 - 0.22); } for (let z = ring.z0 + 1.0; z < ring.z1 - 0.5; z += 1.2) { lampAt(ring.x0 + 0.22, z); lampAt(ring.x1 - 0.22, z); }

  /* --- coches --- */
  const rb = (g, w, h, d, x, y, z, mat, r) => { const m = new THREE.Mesh(rboxGeo(w, h, d, r, 1), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  const cars = [], mkCar = (mat) => { const g = new THREE.Group(); rb(g, 0.15, 0.042, 0.07, 0, 0.042, 0, mat, 0.014); rb(g, 0.082, 0.04, 0.064, -0.012, 0.078, 0, A.glass, 0.012); rb(g, 0.07, 0.008, 0.066, -0.012, 0.099, 0, mat, 0.004);
    [0.035, -0.035].forEach((z) => { box(g, 0.026, 0.026, 0.008, 0.045, 0.02, z * 1.0, A.glass, false); box(g, 0.026, 0.026, 0.008, -0.045, 0.02, z, A.glass, false); });
    [0.03, -0.03].forEach((z) => { const h = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), A.head); h.position.set(0.076, 0.044, z); g.add(h); lampBulbs.push(h); }); return g; };
  const ringPts = [[ring.x0 + 0.075, ring.z0 + 0.075], [ring.x1 - 0.075, ring.z0 + 0.075], [ring.x1 - 0.075, ring.z1 - 0.075], [ring.x0 + 0.075, ring.z1 - 0.075]];   // carril interior (sentido horario)
  const ringLen = 2 * ((ring.x1 - ring.x0) + (ring.z1 - ring.z0) - 0.3), at = (t) => { let d = ((t % ringLen) + ringLen) % ringLen; const W = ring.x1 - ring.x0 - 0.15, H = ring.z1 - ring.z0 - 0.15; const x0 = ringPts[0][0], z0 = ringPts[0][1];
    if (d < W) return [x0 + d, z0, 0]; d -= W; if (d < H) return [x0 + W, z0 + d, Math.PI / 2]; d -= H; if (d < W) return [x0 + W - d, z0 + H, Math.PI]; d -= W; return [x0, z0 + H - d, -Math.PI / 2]; };
  for (let i = 0; i < 7; i++) { const g = mkCar(A.car[i % A.car.length]); group.add(g); cars.push({ g, kind: "ring", t: (i / 7) * ringLen, sp: 0.3 + R() * 0.1 }); }
  streets.slice(0, 1).forEach((s) => { for (let i = 0; i < 2; i++) { const g = mkCar(A.car[(i + 3) % A.car.length]); group.add(g); cars.push({ g, kind: "street", s, t: i * 0.5, dir: i ? -1 : 1, sp: 0.26 }); } });

  /* --- peatones --- */
  const walkers = [], mkWalker = () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.05, 8), A.cloth[Math.floor(R() * 6)]); b.position.y = 0.045; b.castShadow = true; g.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), A.skin[Math.floor(R() * 4)]); h.position.y = 0.083; g.add(h); return g; };
  const lanes = [[ring.x0 + 0.3, ring.z0 + 0.3, ring.x1 - 0.3, ring.z0 + 0.3], [ring.x0 + 0.3, ring.z1 - 0.3, ring.x1 - 0.3, ring.z1 - 0.3], [ring.x0 + 0.3, ring.z0 + 0.3, ring.x0 + 0.3, ring.z1 - 0.3], [ring.x1 - 0.3, ring.z0 + 0.3, ring.x1 - 0.3, ring.z1 - 0.3]];
  streets.forEach((s) => { const h = s.w >= s.d; lanes.push(h ? [s.x - s.w / 2 + 0.1, s.z + s.d / 2 + 0.07, s.x + s.w / 2 - 0.1, s.z + s.d / 2 + 0.07] : [s.x + s.w / 2 + 0.07, s.z - s.d / 2 + 0.1, s.x + s.w / 2 + 0.07, s.z + s.d / 2 - 0.1]); });
  for (let i = 0; i < 18; i++) { const g = mkWalker(), l = lanes[i % lanes.length]; group.add(g); walkers.push({ g, l, t: R(), sp: 0.012 + R() * 0.014, dir: R() > 0.5 ? 1 : -1, ph: R() * 6 }); }

  /* --- nubes y pájaros --- */
  const clouds = []; for (let i = 0; i < 6; i++) { const g = new THREE.Group(); for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.22 + R() * 0.16, 14, 10), A.cloud); s.position.set((k - 1.5) * 0.28, R() * 0.06, R() * 0.14 - 0.07); s.scale.y = 0.55; g.add(s); } g.position.set(ring.x0 - 2 + (i / 6) * (ring.x1 - ring.x0 + 4), 1.4 + R() * 1.1, ring.z0 - 1.6 - R() * 2.4); g.scale.setScalar(0.8 + R() * 0.5); g.userData.sp = 0.07 + R() * 0.05; group.add(g); clouds.push(g); }
  const birds = []; for (let i = 0; i < 5; i++) { const g = new THREE.Group(), w1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.004, 0.025), A.glass), w2 = w1.clone(); w1.position.x = -0.03; w2.position.x = 0.03; g.add(w1, w2); g.userData = { w1, w2, r: 1.3 + R() * 1.2, sp: 0.25 + R() * 0.2, ph: R() * 6.28, y: 1.2 + R() * 0.6 }; group.add(g); birds.push(g); }
  const cx0 = rcx, cz0 = rcz;

  let roofT = 0, night = 0, nightGoal = 0;
  function update(dt, t, nightG, focus, camPos) {
    night += (nightG - night) * (1 - Math.exp(-dt * 2.2));
    cars.forEach((c) => { let x, z, a;
      if (c.kind === "ring") { c.t += c.sp * dt; [x, z, a] = at(c.t); }
      else { const s = c.s, horiz = s.w >= s.d, len = horiz ? s.w : s.d; c.t += (c.sp * dt * c.dir) / len; if (c.t > 1) { c.t = 1; c.dir = -1; } if (c.t < 0) { c.t = 0; c.dir = 1; } const off = (c.dir > 0 ? -1 : 1) * 0.07, p = c.t * len - len / 2; if (horiz) { x = s.x + p; z = s.z + off; a = c.dir > 0 ? 0 : Math.PI; } else { x = s.x + off * -1; z = s.z + p; a = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2; } }
      c.g.position.set(x, 0.052, z); c.g.rotation.y = -a; });
    walkers.forEach((w) => { w.t += (w.sp * dt * w.dir) / Math.hypot(w.l[2] - w.l[0], w.l[3] - w.l[1]); if (w.t > 1) { w.t = 1; w.dir = -1; } if (w.t < 0) { w.t = 0; w.dir = 1; } w.g.position.set(w.l[0] + (w.l[2] - w.l[0]) * w.t, 0.045 + Math.abs(Math.sin(t * 9 + w.ph)) * 0.006, w.l[1] + (w.l[3] - w.l[1]) * w.t); w.g.rotation.y = Math.atan2(-(w.l[3] - w.l[1]) * w.dir, (w.l[2] - w.l[0]) * w.dir); });
    trees.forEach((g) => { g.rotation.z = Math.sin(t * g.userData.sp + g.userData.ph) * 0.035; g.rotation.x = Math.cos(t * g.userData.sp * 0.8 + g.userData.ph) * 0.025; });
    clouds.forEach((g) => { g.position.x += g.userData.sp * dt; if (g.position.x > ring.x1 + 3.5) g.position.x = ring.x0 - 3.5; const dist = camPos ? g.position.distanceTo(camPos) : 9, fade = Math.min(1, Math.max(0, (dist - 3) / 3)); g.children.forEach((m) => (m.material.opacity = (0.85 - night * 0.55) * fade)); g.visible = fade > 0.02; });
    birds.forEach((g) => { const u = g.userData, a = t * u.sp + u.ph; g.position.set(cx0 + Math.cos(a) * u.r * 2, u.y + Math.sin(a * 2) * 0.1, cz0 + Math.sin(a) * u.r); g.rotation.y = -a - Math.PI / 2; u.w1.rotation.z = Math.sin(t * 14 + u.ph) * 0.7; u.w2.rotation.z = -Math.sin(t * 14 + u.ph) * 0.7; g.visible = night < 0.7; });
    if (boom) { boom.rotation.y = Math.sin(t * 0.25) * 1.1; hook.scale.y = 0.7 + 0.3 * Math.sin(t * 0.7); hook.position.y = -0.25 * hook.scale.y; }
    if (lotApi.jet) lotApi.jet.scale.y = 0.85 + 0.25 * Math.sin(t * 6);
    A.lamp.emissiveIntensity = night * 3.2; A.head.emissiveIntensity = night * 3.5; poolM.opacity = night * 0.55;
    if (house) { const goal = focus === 1 ? 1 : 0; roofT += (goal - roofT) * (1 - Math.exp(-dt * 3.2)); const e = roofT * roofT * (3 - 2 * roofT); house.roof.position.y = roofY0 + e * 5.2; house.roof.rotation.y = e * 0.18;
      const up = house.levels[houseData.levels[houseData.levels.length - 1].id]; up.children.forEach((c) => c.name === "ceil" && (c.visible = e < 0.15)); house.mats.glow.emissiveIntensity = night * 2.4 + 0.1; }
    return night;
  }
  return { group, update, ring, streets, bounds: { w: gw, d: gd, cx: gcx, cz: gcz }, house, lights: lampBulbs };
}
