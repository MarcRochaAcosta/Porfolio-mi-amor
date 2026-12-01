/* El mundo: un piso que se dibuja, se construye, se amuebla y se enciende al hacer scroll.
   Un solo escenario Three.js persistente; el scroll nativo (reversible) conduce cámara, luz y construcción. */
import * as THREE from "./assets/vendor/three.module.min.js";
import { buildTextures } from "./textures.js";

const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const eo4 = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 4);
const eoE = (t) => { t = clamp(t, 0, 1); return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); };
const smooth = (t) => t * t * (3 - 2 * t);
const win = (p, a, b) => clamp((p - a) / (b - a), 0, 1);

export function createWorld(canvas, { reduced = false, onHover = () => {}, onPick = () => {}, frames = [] } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch (e) { return null; }
  const coarse = matchMedia("(pointer: coarse)").matches;
  const dprCap = coarse ? 1.25 : 1.75;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, dprCap));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#dedad3");
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);

  /* ---------- luz ---------- */
  const hemi = new THREE.HemisphereLight("#fff6ea", "#b9b2a6", 1.2);
  const sun = new THREE.DirectionalLight("#fff1dc", 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  scene.add(hemi, sun, sun.target);

  const world = new THREE.Group(); scene.add(world);

  /* ---------- materiales con textura ---------- */
  const TX = buildTextures();
  const maxA = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  Object.values(TX).forEach((o) => Object.values(o.isTexture ? { t: o } : o).forEach((t) => { if (t && t.isTexture) t.anisotropy = maxA; }));
  const M = (color, rough = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
  const withTex = (t, rep, color, rough, extra = {}) => {
    const { ns, ...rest } = extra; extra = { ...extra }; const m = new THREE.MeshStandardMaterial({ color, roughness: rough, ...rest });
    const cl = (x) => { const c = x.clone(); c.needsUpdate = true; c.repeat.set(rep[0], rep[1]); return c; };
    if (t.map) m.map = cl(t.map); if (t.normal) { m.normalMap = cl(t.normal); m.normalScale = new THREE.Vector2(extra.ns ?? 1, extra.ns ?? 1); } if (t.rough) m.roughnessMap = cl(t.rough);
    return m;
  };
  const fabric = (color, rep = [5, 5], ns = 1.2) => withTex(TX.fabric, rep, color, 0.96, { ns });
  const wood = (color = "#ffffff", rep = [1, 1]) => withTex(TX.wood, rep, color, 0.55, { ns: 0.8 });
  const mat = {
    plaster: withTex(TX.plaster, [3, 2], "#ece6dc", 0.96, { ns: 0.8 }),
    floor: withTex(TX.floor, [3.2, 2.1], "#ffffff", 1, { ns: 1 }),
    base: M("#f4f1ea", 0.5),
    teal: fabric("#2a7a8f", [6, 6]), tealDark: fabric("#1f5361", [6, 6], 1.5),
    sand: withTex(TX.rug, [1, 1], "#ffffff", 1, { ns: 1.3 }),
    oak: wood("#e8d0b0"), oakDark: wood("#8a6a48"),
    black: M("#161616", 0.4, { metalness: 0.7 }),
    stone: withTex(TX.marble, [1, 1], "#ffffff", 0.22, { ns: 1 }),
    leaf: withTex(TX.leaf, [1, 1], "#ffffff", 0.7),
    linen: fabric("#e6dfd0", [5, 5], 1.0), linenWhite: fabric("#f1ede4", [5, 5], 0.9),
    brass: M("#c99a4b", 0.28, { metalness: 1 }),
    terracotta: withTex(TX.leather, [1, 1], "#c0643a", 0.62, { ns: 1.0 }),
    pot: M("#b9714a", 0.85), soil: M("#2a1f17", 1),
    paper: M("#efe9dc", 0.9),
  };
  const glow = M("#fff2cf", 0.4, { emissive: new THREE.Color("#ffc47a"), emissiveIntensity: 0 });
  // entorno para reflejos: una habitación de luz suave con ventanal y panel cálido
  (function () {
    const envS = new THREE.Scene(); const room = new THREE.Mesh(new THREE.BoxGeometry(30, 14, 30), new THREE.MeshBasicMaterial({ color: "#8c867c", side: THREE.BackSide })); room.position.y = 5; envS.add(room);
    const panel = (c, w, h, x, y, z, ry) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); p.position.set(x, y, z); p.rotation.y = ry; envS.add(p); return p; };
    panel("#ffffff", 14, 7, 0, 6, 14.5, Math.PI); panel("#ffe2b8", 8, 4, -14.5, 5, -2, Math.PI / 2); panel("#bcd4e0", 12, 12, 0, 12.9, 0, 0).rotation.x = Math.PI / 2;
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(envS, 0.04).texture; pm.dispose();
  })();

  /* ---------- suelo, terreno, cielo ---------- */
  const W = 14, D = 9, WH = 3, T = 0.25;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W + T, 0.2, D + T), mat.floor);
  floor.position.y = -0.1; floor.receiveShadow = true; world.add(floor);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(90, 64), M("#cfcac1", 1));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.21; ground.receiveShadow = true; world.add(ground);
  const grid = new THREE.GridHelper(60, 60, "#256f82", "#256f82");
  grid.position.y = -0.2; grid.material.transparent = true; grid.material.opacity = 0.12; world.add(grid);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.6, 32, 16), new THREE.MeshBasicMaterial({ color: "#f4efe2", transparent: true, opacity: 0 }));
  moon.position.set(-9, 9, 34); world.add(moon);
  const skyline = new THREE.Group();
  [[-14,5],[-8,8],[-2,6],[5,10],[12,7],[19,9],[-20,7]].forEach(([x, h], i) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(4 + (i % 3), h, 3), M("#9a958c", 1)); b.position.set(x, h / 2 - 0.2, 38 + (i % 2) * 6); skyline.add(b);
  });
  world.add(skyline);

  /* ---------- muros (crecen del suelo) ---------- */
  const walls = [];
  const addWall = (cx, cz, w, d, order, h = WH) => {
    const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
    const m = new THREE.Mesh(g, mat.plaster); m.position.set(cx, 0, cz); m.castShadow = m.receiveShadow = true; m.scale.y = 0.001; m.visible = false;
    m.userData = { order, h }; world.add(m); walls.push({ m, cx, cz, w, d });
  };
  const hw = W / 2, hd = D / 2;
  addWall(0, -hd, W + T, T, 0);                       // norte
  addWall(-hw, 0, T, D, 1); addWall(hw, 0, T, D, 2);  // oeste y este
  addWall(-6.0625, hd, 2.125, T, 3); addWall(3.0625, hd, 8.125, T, 3); // sur con ventanal (x -5..-1)
  addWall(2.5, -2.55, T, 3.9, 4); addWall(2.5, 2.55, T, 3.9, 4); // tabique con puerta (z -.6..+.6)
  addWall(3.5, 0, 2.0, T, 5); addWall(6.35, 0, 1.3, T, 5); // tabique cocina/dormitorio (hueco x 4.5..5.7)
  // dintel sobre la puerta
  { const g = new THREE.BoxGeometry(T, 0.8, 1.2); g.translate(0, 0, 0); const l = new THREE.Mesh(g, mat.plaster); l.position.set(2.5, 2.6, 0); l.castShadow = true; l.visible = false; l.userData = { lintel: true }; world.add(l); walls.push({ m: l, lintel: true }); }
  // ventanal: marco + vidrio
  const glass = new THREE.Mesh(new THREE.BoxGeometry(4, 2.9, 0.04), new THREE.MeshStandardMaterial({ color: "#bfd6dc", transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.1 }));
  glass.position.set(-3, 1.45, hd); glass.visible = false; world.add(glass);
  const mull = new THREE.Group();
  [-5, -3, -1].forEach((x) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 3, 0.1), mat.black); b.position.set(x, 1.5, hd); mull.add(b); });
  const mt = new THREE.Mesh(new THREE.BoxGeometry(4.07, 0.07, 0.1), mat.black); mt.position.set(-3, 2.95, hd); mull.add(mt);
  mull.visible = false; world.add(mull);

  /* ---------- plano: contornos que se dibujan ---------- */
  const planPts = [];
  const rect = (cx, cz, w, d) => { const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2; planPts.push(x0, 0.02, z0, x1, 0.02, z0, x1, 0.02, z0, x1, 0.02, z1, x1, 0.02, z1, x0, 0.02, z1, x0, 0.02, z1, x0, 0.02, z0); };
  walls.filter((w) => !w.lintel && w.w > 0.05).forEach((w) => rect(w.cx, w.cz, w.w, w.d));
  // cotas: marcas a lo largo del perímetro
  for (let x = -hw; x <= hw; x += 1) planPts.push(x, 0.02, -hd - 0.9, x, 0.02, -hd - (x % 5 === 0 ? 1.5 : 1.2));
  for (let z = -hd; z <= hd; z += 1) planPts.push(-hw - 0.9, 0.02, z, -hw - (z % 3 === 0 ? 1.5 : 1.2), 0.02, z);
  planPts.push(-hw, 0.02, -hd - 0.9, hw, 0.02, -hd - 0.9, -hw - 0.9, 0.02, -hd, -hw - 0.9, 0.02, hd);
  // arco de puerta
  for (let i = 0; i < 14; i++) { const a0 = (i / 14) * Math.PI / 2, a1 = ((i + 1) / 14) * Math.PI / 2; planPts.push(2.5 - Math.sin(a0) * 1.2, 0.02, 0.6 - Math.cos(a0) * 1.2, 2.5 - Math.sin(a1) * 1.2, 0.02, 0.6 - Math.cos(a1) * 1.2); }
  planPts.push(2.5, 0.02, 0.6, 1.3, 0.02, 0.6);
  const planGeo = new THREE.BufferGeometry(); planGeo.setAttribute("position", new THREE.Float32BufferAttribute(planPts, 3));
  const planMat = new THREE.LineBasicMaterial({ color: "#256f82", transparent: true, opacity: 1 });
  const plan = new THREE.LineSegments(planGeo, planMat); world.add(plan);
  const planCount = planPts.length / 3;

  /* ---------- mobiliario ---------- */
  const items = [];
  const add = (g, a, b, drop = 4) => { g.traverse((o) => { if (o.isMesh && !o.userData.noShadow) { o.castShadow = true; o.receiveShadow = true; } }); g.visible = false; g.userData = { a, b, drop }; world.add(g); items.push(g); return g; };
  const place = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); return o; };
  const box = (w, h, d, m, x = 0, y = 0, z = 0) => place(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), x, y, z);
  const rbox = (w, h, d, r, m, x = 0, y = 0, z = 0) => {
    r = Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002); const iw = w - 2 * r, ih = h - 2 * r, depth = d - 2 * r, k = Math.min(r, iw / 2, ih / 2);
    const s = new THREE.Shape(); const x0 = -iw / 2, x1 = iw / 2, y0 = -ih / 2, y1 = ih / 2;
    s.moveTo(x0 + k, y0); s.lineTo(x1 - k, y0); s.quadraticCurveTo(x1, y0, x1, y0 + k); s.lineTo(x1, y1 - k); s.quadraticCurveTo(x1, y1, x1 - k, y1); s.lineTo(x0 + k, y1); s.quadraticCurveTo(x0, y1, x0, y1 - k); s.lineTo(x0, y0 + k); s.quadraticCurveTo(x0, y0, x0 + k, y0);
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 3, curveSegments: 4 }); g.translate(0, 0, -depth / 2);
    return place(new THREE.Mesh(g, m), x, y, z);
  };
  const cyl = (r, h, m, x = 0, y = 0, z = 0, seg = 40, r2) => place(new THREE.Mesh(new THREE.CylinderGeometry(r2 ?? r, r, h, seg), m), x, y, z);
  const sph = (r, m, x = 0, y = 0, z = 0) => place(new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18), m), x, y, z);
  const lathe = (pts, m, x = 0, y = 0, z = 0, seg = 48) => place(new THREE.Mesh(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg), m), x, y, z);
  const blob = (g, w, d, x = 0, z = 0, o = 0.8) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: TX.blob, transparent: true, opacity: o, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.004, z); m.userData.noShadow = true; m.renderOrder = 1; g.add(m); };
  const lamps = [];
  const lamp = (g, x, y, z, k, color = "#ffb56b", r = 0.16) => { const l = new THREE.PointLight(color, 0, 9, 2); l.position.set(x, y - 0.1, z); const m = sph(r, glow.clone(), x, y, z); m.userData.noShadow = true; g.add(l, m); lamps.push({ l, m, k }); return l; };
  const shade = (g, x, y, z, rt, rb, h, color = "#f2ead8") => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide, emissive: new THREE.Color("#ffbf80"), emissiveIntensity: 0 }); const s = place(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 40, 1, true), m), x, y, z); s.userData.noShadow = true; g.add(s); lamps.push({ l: null, m: s, k: 0.55, em: true }); return s; };
  const book = (w, h, d, color) => box(w, h, d, M(color, 0.8));

  /* rodapié en cada muro (crece con él) */
  walls.filter((w) => !w.lintel && w.w > 0.05).forEach((w) => { const b = box(w.w + 0.03, 0.13, w.d + 0.04, mat.base, 0, 0.065, 0); b.castShadow = false; w.m.add(b); });

  // alfombra tejida del salón
  { const g = new THREE.Group(); g.add(rbox(3.6, 0.025, 2.6, 0.01, mat.sand, -3, 0.0125, 0.5)); add(g, 1.0, 1.5, 2); }
  // sofá
  { const g = new THREE.Group(); const f = mat.tealDark, c = mat.linen;
    g.add(rbox(3.5, 0.24, 1.08, 0.04, f, 0, 0.24, 0), rbox(3.5, 0.72, 0.26, 0.09, f, 0, 0.68, -0.43), rbox(0.3, 0.55, 1.08, 0.1, f, -1.62, 0.5, 0), rbox(0.3, 0.55, 1.08, 0.1, f, 1.62, 0.5, 0));
    [-1.05, 0, 1.05].forEach((x) => { g.add(rbox(1.03, 0.22, 0.86, 0.09, c, x, 0.47, 0.06)); const bk = rbox(1.03, 0.52, 0.24, 0.1, c, x, 0.82, -0.28); bk.rotation.x = -0.2; g.add(bk); });
    [[-1.5, -0.42], [1.5, -0.42], [-1.5, 0.42], [1.5, 0.42]].forEach(([x, z]) => g.add(cyl(0.028, 0.16, mat.brass, x, 0.08, z, 12, 0.018)));
    const p1 = rbox(0.48, 0.48, 0.16, 0.07, mat.terracotta, -1.1, 0.9, 0.05); p1.rotation.set(-0.22, 0.28, 0.12); const p2 = rbox(0.46, 0.46, 0.15, 0.07, fabric("#e9e1cf", [3, 3], 1.4), 1.15, 0.88, 0.04); p2.rotation.set(-0.2, -0.3, -0.1);
    const blanket = rbox(0.95, 0.06, 0.6, 0.03, fabric("#b8a68c", [3, 3], 1.4), 0.9, 0.6, 0.18); blanket.rotation.set(0.0, 0.2, 0.08); g.add(p1, p2, blanket);
    blob(g, 4.2, 1.8, 0, 0, 0.9); g.position.set(-3, 0, -2.2); add(g, 1.05, 1.6); }
  // mesa de centro de mármol y roble, con libros, jarrón y vela
  { const g = new THREE.Group();
    g.add(lathe([[0, 0.43], [0.72, 0.43], [0.74, 0.41], [0.74, 0.37], [0.72, 0.35], [0, 0.35]], mat.stone), cyl(0.11, 0.35, mat.oak, 0, 0.175, 0, 32), cyl(0.38, 0.05, mat.oakDark, 0, 0.025, 0, 40));
    const b1 = book(0.34, 0.04, 0.24, "#d9d2c4"), b2 = book(0.3, 0.035, 0.22, "#1f5361"), b3 = book(0.27, 0.03, 0.2, "#b8643f"); b1.position.set(-0.28, 0.465, 0.1); b2.position.set(-0.28, 0.5, 0.1); b3.position.set(-0.28, 0.532, 0.1); b2.rotation.y = 0.2; b3.rotation.y = -0.12;
    const vase = lathe([[0, 0], [0.07, 0], [0.11, 0.1], [0.08, 0.22], [0.04, 0.3], [0.05, 0.34], [0.045, 0.34], [0.035, 0.3], [0, 0.3]], M("#e6dfd0", 0.3), 0.3, 0.43, -0.12);
    const st = new THREE.Group(); [[0.02, 0.33, 0.1, 0.5], [-0.08, 0.38, -0.05, 0.4], [0.1, 0.27, 0.08, 0.3]].forEach(([x, h, z, tilt]) => { const s = cyl(0.004, h, mat.oakDark, x, h / 2, z, 6); s.rotation.z = tilt * (x > 0 ? -1 : 1); st.add(s); const lf = sph(0.06, mat.leaf, x + Math.sin(tilt) * h * (x > 0 ? 1 : -1) * 0.5, h + 0.02, z); lf.scale.set(1, 0.5, 0.7); st.add(lf); }); st.position.set(0.3, 0.72, -0.12);
    const candle = cyl(0.04, 0.1, M("#efe7d6", 0.8), 0.15, 0.48, 0.3, 20); g.add(b1, b2, b3, vase, st, candle); blob(g, 2.2, 2.2, 0, 0, 0.6); g.position.set(-3, 0, 0.4); add(g, 1.15, 1.7); }
  // butaca bouclé con patas de madera
  { const g = new THREE.Group(); const m = mat.terracotta;
    g.add(rbox(0.95, 0.24, 0.95, 0.09, m, 0, 0.4, 0), rbox(0.95, 0.62, 0.22, 0.1, m, 0, 0.75, -0.4), rbox(0.2, 0.46, 0.9, 0.09, m, -0.45, 0.58, 0), rbox(0.2, 0.46, 0.9, 0.09, m, 0.45, 0.58, 0));
    [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]].forEach(([x, z]) => { const l = cyl(0.03, 0.3, mat.oak, x, 0.15, z, 16, 0.02); l.rotation.set(z * 0.18, 0, -x * 0.18); g.add(l); });
    g.add(rbox(0.9, 0.12, 0.8, 0.05, fabric("#ece3d0", [3, 3], 1.4), 0, 0.5, 0.05)); blob(g, 1.6, 1.6, 0, 0, 0.8); g.position.set(-5.7, 0, 1.4); g.rotation.y = 0.9; add(g, 1.25, 1.8); }
  // lámpara de pie con pantalla de lino
  { const g = new THREE.Group(); g.add(cyl(0.2, 0.06, mat.stone, 0, 0.03, 0, 40), cyl(0.012, 1.5, mat.brass, 0, 0.8, 0, 10)); shade(g, 0, 1.68, 0, 0.17, 0.26, 0.34); lamp(g, 0, 1.68, 0, 18, "#ffb56b", 0.07); blob(g, 0.9, 0.9, 0, 0, 0.7); g.position.set(-6.2, 0, -3.6); add(g, 1.3, 1.9); }
  // ficus en maceta de barro
  { const g = new THREE.Group(); g.add(lathe([[0, 0], [0.22, 0], [0.3, 0.45], [0.33, 0.5], [0.3, 0.5], [0.26, 0.46], [0, 0.46]], mat.pot), cyl(0.27, 0.02, mat.soil, 0, 0.44, 0, 24));
    const r = (() => { let s = 4; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    for (let b = 0; b < 4; b++) { const a = b * 1.6, s = cyl(0.012, 1.5 + b * 0.12, mat.oakDark, Math.cos(a) * 0.1, 1.1, Math.sin(a) * 0.1, 6); s.rotation.set(Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15); g.add(s); }
    for (let i = 0; i < 44; i++) { const h = 0.7 + r() * 1.35, a = r() * 6.28, rad = 0.1 + r() * 0.42 * (0.4 + h / 2.2); const lf = sph(0.1 + r() * 0.05, mat.leaf, Math.cos(a) * rad, h, Math.sin(a) * rad); lf.scale.set(1, 0.2, 1.6); lf.rotation.set((r() - 0.5) * 1.2, a, (r() - 0.5) * 0.8); lf.material = mat.leaf; g.add(lf); }
    blob(g, 1.2, 1.2, 0, 0, 0.7); g.position.set(-6.4, 0, 3.6); add(g, 1.35, 1.95); }
  // estantería flotante con libros y objetos
  { const g = new THREE.Group(); [1.3, 1.85, 2.4].forEach((y) => g.add(rbox(2.7, 0.045, 0.34, 0.015, mat.oak, 0, y, 0)));
    const cols = ["#d9d2c4", "#1f5361", "#b8643f", "#0a0a0a", "#c9b8a0", "#4c6b4a", "#efe9dc"]; let x = -1.2; for (let i = 0; i < 9; i++) { const h = 0.2 + ((i * 37) % 9) / 40, w = 0.03 + ((i * 13) % 5) / 100, b = book(w, h, 0.22, cols[i % cols.length]); b.position.set(x + w / 2, 1.325 + h / 2, 0); if (i === 6) b.rotation.z = 0.15; g.add(b); x += w + 0.004; }
    g.add(lathe([[0, 0], [0.08, 0], [0.12, 0.1], [0.07, 0.24], [0.05, 0.3], [0, 0.3]], M("#d9d2c4", 0.35), 0.6, 1.875, 0), lathe([[0, 0], [0.12, 0], [0.13, 0.16], [0, 0.16]], mat.pot, -0.7, 1.875, 0), sph(0.1, mat.stone, 0.1, 1.95, 0));
    const lf = sph(0.07, mat.leaf, -0.7, 2.1, 0); lf.scale.set(1, 1.6, 1); g.add(lf, rbox(0.5, 0.34, 0.03, 0.01, mat.black, 0.3, 2.6, 0), place(new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), M("#c9b8a0", 0.9)), 0.3, 2.6, 0.02));
    g.position.set(-3.2, 0, -hd + 0.26); add(g, 1.4, 2.0); }
  // colgante de lino sobre la mesa
  { const g = new THREE.Group(); g.add(cyl(0.007, 0.8, mat.black, -3, 2.62, 0.4, 6)); lathe([[0.02, 0], [0.12, 0.05]], mat.black); shade(g, -3, 2.22, 0.4, 0.14, 0.36, 0.3); lamp(g, -3, 2.2, 0.4, 20, "#ffbb77", 0.08); add(g, 1.2, 1.7); }
  // arco latón en la puerta
  { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.025, 12, 48, Math.PI), mat.brass); t.rotation.y = Math.PI / 2; t.position.set(2.5, 2.0, 0); g.add(t); add(g, 1.7, 2.3, 2); }
  // cortinas de lino en el ventanal
  { const g = new THREE.Group(); const mk = (x, w) => { const geo = new THREE.PlaneGeometry(w, 2.92, 40, 1); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / w * Math.PI * 7) * 0.07); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: "#e4dccb", roughness: 1, side: THREE.DoubleSide, map: mat.linen.map, normalMap: mat.linen.normalMap })); m.position.set(x, 1.5, hd - 0.18); return m; };
    g.add(mk(-5.55, 1.1), mk(-0.5, 1.1), cyl(0.014, 5.8, mat.brass, -3, 3.0, hd - 0.18, 12)).children[2].rotation.z = Math.PI / 2; add(g, 1.45, 2.05, 2); }
  // cocina: isla estriada con encimera de mármol y taburetes
  { const g = new THREE.Group(); g.add(box(2.5, 0.88, 0.9, mat.oakDark, 0, 0.44, 0), rbox(2.7, 0.05, 1.06, 0.02, mat.stone, 0, 0.9, 0));
    for (let i = 0; i < 25; i++) g.add(rbox(0.07, 0.8, 0.04, 0.012, mat.oak, -1.2 + i * 0.1, 0.44, 0.46)); 
    [-0.7, 0.7].forEach((x) => { g.add(lathe([[0, 0], [0.2, 0], [0.21, 0.04], [0.19, 0.06], [0, 0.06]], fabric("#e6dfd0", [2, 2], 1), x, 0.66, 1.0)); [0, 2.1, 4.2].forEach((a) => g.add(cyl(0.012, 0.66, mat.black, x + Math.cos(a) * 0.14, 0.33, 1.0 + Math.sin(a) * 0.14, 8))); g.add(cyl(0.16, 0.012, mat.black, x, 0.25, 1.0, 24)); });
    const bowl = lathe([[0, 0], [0.11, 0.02], [0.16, 0.09], [0.15, 0.09], [0.1, 0.03], [0, 0.015]], M("#e6dfd0", 0.3), 0.3, 0.925, 0); const fr = [[0.25, 0.97, 0.02, "#c0643a"], [0.34, 0.96, 0.0, "#c9a24b"], [0.3, 0.99, 0.08, "#8a9a4a"]]; const fg = new THREE.Group(); fr.forEach(([x, y, z, c]) => fg.add(sph(0.045, M(c, 0.6), x, y, z))); g.add(bowl, fg);
    g.add(rbox(0.45, 0.03, 0.28, 0.01, mat.oak, -0.6, 0.945, 0.0)); blob(g, 3.6, 1.8, 0, 0.2, 0.8); g.position.set(4.8, 0, 2.4); add(g, 2.0, 2.5); }
  // frente de cocina con encimera, fregadero y grifo
  { const g = new THREE.Group(); g.add(box(0.68, 0.88, 4.2, mat.oak, 0, 0.44, 0), rbox(0.74, 0.05, 4.26, 0.02, mat.stone, 0, 0.9, 0), box(0.02, 0.5, 4.2, mat.stone, 0.32, 1.2, 0), box(0.38, 0.9, 4.2, mat.linenWhite, 0.15, 2.0, 0));
    for (let i = 0; i < 6; i++) { g.add(cyl(0.01, 0.16, mat.brass, -0.33, 0.7, -1.7 + i * 0.68, 10).rotateZ(Math.PI / 2)); }
    g.add(box(0.5, 0.01, 0.6, M("#2a2a2a", 0.3, { metalness: 0.8 }), 0, 0.93, 0.2), cyl(0.012, 0.3, mat.brass, 0.25, 1.06, 0.2, 10)); const sp = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 8, 20, Math.PI), mat.brass); sp.position.set(0.15, 1.2, 0.2); sp.rotation.y = Math.PI / 2; g.add(sp);
    g.position.set(6.5, 0, 2.3); add(g, 2.1, 2.6); }
  { const g = new THREE.Group(); [4.2, 5.4].forEach((x) => { g.add(cyl(0.007, 0.8, mat.black, x, 2.65, 2.4, 6)); shade(g, x, 2.25, 2.4, 0.07, 0.17, 0.22, "#efe6d4"); lamp(g, x, 2.22, 2.4, 10, "#ffc88a", 0.05); }); add(g, 2.2, 2.7); }
  // dormitorio: cama vestida, cabecero tapizado, mesillas
  { const g = new THREE.Group(); g.add(rbox(2.15, 0.28, 2.3, 0.04, mat.oakDark, 0, 0.2, 0), rbox(2.05, 0.24, 2.2, 0.08, mat.linenWhite, 0, 0.46, 0), rbox(2.08, 0.18, 1.55, 0.09, fabric("#d9d0bd", [4, 4], 1.4), 0, 0.6, 0.35));
    const fold = rbox(2.1, 0.12, 0.5, 0.05, fabric("#b8643f", [4, 4], 1.4), 0, 0.63, 0.78); g.add(fold, rbox(2.45, 1.05, 0.12, 0.05, mat.tealDark, 0, 0.78, -1.22));
    for (let i = 0; i < 5; i++) g.add(rbox(0.38, 0.95, 0.02, 0.01, mat.teal, -0.95 + i * 0.475, 0.78, -1.15));
    [[-0.5, -0.82, 0.12], [0.5, -0.82, -0.1]].forEach(([x, z, r]) => { const p = rbox(0.78, 0.17, 0.46, 0.08, mat.linenWhite, x, 0.67, z); p.rotation.set(-0.28, r, 0); g.add(p); const p2 = rbox(0.45, 0.4, 0.13, 0.06, fabric("#c9b8a0", [2, 2], 1.4), x * 0.7, 0.77, z + 0.34); p2.rotation.set(-0.32, r * 2, 0); g.add(p2); });
    g.add(rbox(3.0, 0.02, 2.3, 0.008, mat.sand, 0, 0.011, 0.2)); blob(g, 3.2, 3.2, 0, 0, 0.9); g.position.set(5.0, 0, -2.9); add(g, 2.4, 2.9); }
  [[6.45, -3.75], [3.55, -3.75]].forEach(([x, z], i) => { const g = new THREE.Group(); g.add(rbox(0.5, 0.52, 0.42, 0.03, mat.oak, 0, 0.26, 0), box(0.46, 0.01, 0.01, mat.black, 0, 0.3, 0.215), cyl(0.012, 0.12, mat.brass, 0, 0.58, 0, 8), cyl(0.05, 0.03, mat.brass, 0, 0.535, 0, 20)); shade(g, 0, 0.78, 0, 0.09, 0.14, 0.2); lamp(g, 0, 0.78, 0, 8, "#ffb56b", 0.04); blob(g, 0.9, 0.8, 0, 0, 0.6); g.position.set(x, 0, z); add(g, 2.5 + i * 0.1, 3.0 + i * 0.1); });

  // marcos de proyecto en el muro oeste (paspartú + obra)
  const frameMeshes = [];
  frames.forEach((f, i) => {
    const z = -3.6 + i * 1.44, y = 1.65, w = 1.05, h = 1.4;
    const g = new THREE.Group();
    g.add(rbox(0.07, h + 0.1, w + 0.1, 0.015, M("#141414", 0.45), 0, 0, 0));
    const mp = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.02, h - 0.02), mat.paper); mp.rotation.y = Math.PI / 2; mp.position.x = 0.037; g.add(mp);
    const tex = new THREE.CanvasTexture(f.canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxA;
    const art = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.74, h * 0.74), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, emissive: new THREE.Color("#ffffff"), emissiveMap: tex, emissiveIntensity: 0.0 }));
    art.rotation.y = Math.PI / 2; art.position.x = 0.04; art.userData.frame = f.id; g.add(art);
    g.position.set(-hw + 0.17, y, z);
    const outer = new THREE.Group(); outer.add(g);
    add(outer, 3.0 + i * 0.07, 3.45 + i * 0.07, 3); frameMeshes.push(art);
  });

  /* ---------- cámara: cinematografía por capítulos ---------- */
  const KF = [
    { p: [0, 19, 0.9], t: [0, 0, 0], f: 38, sun: 1.60, hemi: 1.12, sunC: "#fff3e2", sunP: [8, 14, 6], bg: "#dedad3", gr: "#cfcac1", lamps: 0, moon: 0, env: 0.9 },
    { p: [11.5, 10.5, 13.5], t: [0, 0.4, 0], f: 40, sun: 2.72, hemi: 0.90, sunC: "#fff1dc", sunP: [9, 13, 7], bg: "#dedad3", gr: "#cfcac1", lamps: 0, moon: 0, env: 0.9 },
    { p: [1.3, 1.75, 3.7], t: [-4.2, 0.9, -1.4], f: 54, sun: 2.24, hemi: 0.75, sunC: "#ffe8c8", sunP: [6, 12, 9], bg: "#dedad3", gr: "#cfcac1", lamps: 0.18, moon: 0, env: 0.75 },
    { p: [3.5, 1.65, 0.1], t: [7, 1.1, 1.8], f: 58, sun: 1.76, hemi: 0.64, sunC: "#ffd9a8", sunP: [2, 10, 12], bg: "#d9d1c3", gr: "#c9c2b6", lamps: 0.4, moon: 0, env: 0.65 },
    { p: [0.4, 1.65, 3.0], t: [-7, 1.55, -0.6], f: 58, sun: 1.12, hemi: 0.52, sunC: "#ffc58a", sunP: [-2, 8, 14], bg: "#cfc4b3", gr: "#bcb4a6", lamps: 0.65, moon: 0, env: 0.55 },
    { p: [2.2, 1.55, -2.6], t: [-3.2, 1.7, 6.5], f: 52, sun: 0.20, hemi: 0.21, sunC: "#7d9bd0", sunP: [-8, 6, 12], bg: "#0f1317", gr: "#0b0d10", lamps: 1, moon: 1, env: 0.14 },
    { p: [0, 19, 0.9], t: [0, 0, 0], f: 38, sun: 0.24, hemi: 0.30, sunC: "#7d9bd0", sunP: [-6, 14, 8], bg: "#141a1f", gr: "#0d1013", lamps: 1, moon: 0.9, env: 0.2 },
  ];
  const N = KF.length;
  const posC = new THREE.CatmullRomCurve3(KF.map((k) => V3(k.p)), false, "catmullrom", 0.5);
  const tgtC = new THREE.CatmullRomCurve3(KF.map((k) => V3(k.t)), false, "catmullrom", 0.5);
  const col = (h) => new THREE.Color(h);
  const tmpA = new THREE.Color(), tmpB = new THREE.Color();
  const mix = (ca, cb, t, out) => out.copy(col(ca)).lerp(col(cb), t);

  let aspect = 1, size = [1, 1], pointer = { x: 0, y: 0, tx: 0, ty: 0 }, hot = null, hotAmt = new Map();

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; size = [w, h]; aspect = w / h;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, dprCap));
    renderer.setSize(w, h, false); camera.aspect = aspect; if (aspect < 1) camera.setViewOffset(w, h, 0, h * 0.2, w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); need();
  }
  new ResizeObserver(resize).observe(canvas); addEventListener("resize", resize);

  let state = { progress: 0 }, intro = 0, introStart = performance.now(), dirty = true, raf = 0, running = true;
  function need() { dirty = true; if (!raf && running) raf = requestAnimationFrame(frame); }

  function apply(pr) {
    const i = Math.min(N - 2, Math.floor(pr)), l = clamp(pr - i, 0, 1), s = smooth(l);
    const wp = i + s, u = clamp(wp / (N - 1), 0, 1);
    const k0 = KF[i], k1 = KF[Math.min(N - 1, i + 1)];
    // cámara
    const target = tgtC.getPoint(u), pos = posC.getPoint(u);
    const portrait = aspect < 1;
    const topK = clamp(1.22 / aspect, 1, 2.5);
    const topness = clamp(Math.max(1 - pr / 1.0, pr - 5.0), 0, 1) ; // 1 en capítulo 0 y 6
    const wTop = clamp(Math.max(1 - pr, pr - 5, 1 - Math.abs(pr - 1) * 1.5), 0, 1);
    const kk = portrait ? lerp(1, topK, wTop) : 1;
    const off = pos.clone().sub(target).multiplyScalar(kk);
    camera.position.copy(target).add(off);
    // paralaje del puntero, contenida
    pointer.x = lerp(pointer.x, pointer.tx, 0.06); pointer.y = lerp(pointer.y, pointer.ty, 0.06);
    const par = reduced || coarse ? 0 : 0.35 * (1 - topness);
    camera.position.x += pointer.x * par; camera.position.y += -pointer.y * par * 0.5;
    const tw = clamp(Math.max(1 - pr / 0.9, (pr - 5.1) / 0.9), 0, 1);
    camera.up.set(0, 1 - tw, -tw).normalize();
    camera.lookAt(target);
    camera.fov = lerp(k0.f, k1.f, s) + (portrait ? 14 * (1 - topness) : 0);
    camera.updateProjectionMatrix();
    // luz y atmósfera
    sun.intensity = lerp(k0.sun, k1.sun, s); hemi.intensity = lerp(k0.hemi, k1.hemi, s);
    mix(k0.sunC, k1.sunC, s, tmpA); sun.color.copy(tmpA);
    sun.position.lerpVectors(V3(k0.sunP), V3(k1.sunP), s); sun.target.position.set(0, 0, 0);
    mix(k0.bg, k1.bg, s, tmpA); scene.background.copy(tmpA);
    mix(k0.gr, k1.gr, s, tmpB); ground.material.color.copy(tmpB);
    const lampK = lerp(k0.lamps, k1.lamps, s);
    lamps.forEach((L) => { if (L.l) L.l.intensity = L.k * lampK; L.m.material.emissiveIntensity = (L.em ? 1.1 : 2.2) * lampK; });
    scene.environmentIntensity = lerp(k0.env, k1.env, s);
    moon.material.opacity = lerp(k0.moon, k1.moon, s);
    grid.material.opacity = 0.12 * (1 - clamp(pr / 0.8, 0, 1)) + 0.05 * clamp(pr - 4.8, 0, 1);

    // plano que se dibuja (entrada) y se desvanece al construir
    planGeo.setDrawRange(0, Math.floor(planCount * eoE(intro) / 2) * 2);
    planMat.opacity = 1 - clamp((pr - 0.45) / 0.9, 0, 1);
    plan.visible = planMat.opacity > 0.01;

    // muros que crecen
    walls.forEach((w, idx) => {
      const o = w.m.userData.order ?? 6; const t = eo4(win(pr, 0.22 + o * 0.07, 0.95 + o * 0.07));
      if (w.lintel) { w.m.visible = t > 0.98; return; }
      w.m.visible = t > 0.002; w.m.scale.y = Math.max(t, 0.001);
    });
    const wallsDone = pr > 1.5;
    glass.visible = wallsDone; mull.visible = wallsDone;

    // mobiliario que cae y se asienta
    items.forEach((g) => {
      const { a, b, drop } = g.userData; const t = eoE(win(pr, a, b)); g.visible = t > 0.002;
      g.position.y = (1 - t) * drop;
    });
    // brillo de marcos al pasar el puntero
    frameMeshes.forEach((m) => { const target = hot === m ? 0.35 : 0; const cur = hotAmt.get(m) || 0; const nv = lerp(cur, target, 0.18); hotAmt.set(m, nv); m.material.emissiveIntensity = nv; if (Math.abs(nv - target) > 0.002) dirty = true; });
  }

  function frame(now) {
    raf = 0; if (!running) return;
    if (intro < 1) { intro = clamp((now - introStart) / (reduced ? 1 : 2600), 0, 1); dirty = true; }
    apply(state.progress);
    renderer.render(scene, camera);
    if (dirty || intro < 1) { dirty = false; raf = requestAnimationFrame(frame); }
  }

  // raycast
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(clientX, clientY) {
    const r = canvas.getBoundingClientRect(); ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(frameMeshes, false)[0]; return hit ? hit.object : null;
  }
  const near4 = () => Math.abs(state.progress - 4) < 0.45;
  addEventListener("pointermove", (e) => {
    pointer.tx = (e.clientX / innerWidth - 0.5) * 2; pointer.ty = (e.clientY / innerHeight - 0.5) * 2;
    if (e.pointerType === "mouse" && near4()) { const h = pick(e.clientX, e.clientY); if (h !== hot) { hot = h; onHover(h ? h.userData.frame : null); } } else if (hot) { hot = null; onHover(null); }
    need();
  }, { passive: true });
  canvas.addEventListener("click", (e) => { if (!near4()) return; const h = pick(e.clientX, e.clientY); if (h) onPick(h.userData.frame); });
  document.addEventListener("visibilitychange", () => { running = !document.hidden; if (running) need(); });
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); document.documentElement.classList.add("no-gl"); });

  resize();
  return {
    set(progress) { state.progress = clamp(progress, 0, N - 1); need(); },
    count: N,
    focusFrame(id) { hot = frameMeshes.find((m) => m.userData.frame === id) || null; need(); },
    stats() { return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }; },
  };
}
