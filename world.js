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
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 });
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
    brick: withTex(TX.brick, [0.8333, 1.6667], "#ffffff", 0.92, { ns: 1.1 }),
  };
  const glow = M("#fff2cf", 0.4, { emissive: new THREE.Color("#ffc47a"), emissiveIntensity: 0 });
  // entorno para reflejos: una habitación de luz suave con ventanal y panel cálido
  (function () {
    const envS = new THREE.Scene(); const room = new THREE.Mesh(new THREE.BoxGeometry(30, 14, 30), new THREE.MeshBasicMaterial({ color: "#8c867c", side: THREE.BackSide })); room.position.y = 5; envS.add(room);
    const panel = (c, w, h, x, y, z, ry) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); p.position.set(x, y, z); p.rotation.y = ry; envS.add(p); return p; };
    panel("#ffffff", 14, 7, 0, 6, 14.5, Math.PI); panel("#ffe2b8", 8, 4, -14.5, 5, -2, Math.PI / 2); panel("#bcd4e0", 12, 12, 0, 12.9, 0, 0).rotation.x = Math.PI / 2;
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(envS, 0.04).texture; pm.dispose();
  })();

  /* ---------- el local: establecimiento de restauración (planta A102) ---------- */
  const W = 16, D = 10.1, WH = 3.2, T = 0.25;
  const hw = W / 2, hd = D / 2;
  mat.floor.color.set("#8d6c52");           // nogal oscuro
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

  const walls = [];
  const addWall = (x0, z0, x1, z1, order, h = WH, th = T) => {
    const w = Math.abs(x1 - x0) + (z1 === z0 ? 0 : 0), d = Math.abs(z1 - z0); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const ww = Math.max(w, th), dd = Math.max(d, th);
    const g = new THREE.BoxGeometry(ww, h, dd); g.translate(0, h / 2, 0);
    { const uv = g.attributes.uv, nr = g.attributes.normal; for (let i = 0; i < uv.count; i++) { const nx = Math.abs(nr.getX(i)), ny = Math.abs(nr.getY(i)); let su, sv; if (nx > 0.5) { su = dd; sv = h; } else if (ny > 0.5) { su = ww; sv = dd; } else { su = ww; sv = h; } uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); } uv.needsUpdate = true; }
    const m = new THREE.Mesh(g, order <= 4 ? mat.brick : mat.plaster); m.position.set(cx, 0, cz); m.castShadow = m.receiveShadow = true; m.scale.y = 0.001; m.visible = false;
    m.userData = { order, h }; world.add(m); walls.push({ m, cx, cz, w: ww, d: dd });
  };
  // perímetro
  addWall(-hw - T / 2, -hd, hw + T / 2, -hd, 0);
  addWall(-hw, -hd, -hw, hd, 1); addWall(hw, -hd, hw, hd, 2);
  addWall(-hw - T / 2, hd, -6.6, hd, 3); addWall(-5.6, hd, -2.7, hd, 3); addWall(0, hd, hw + T / 2, hd, 3);   // sur: ventana pequeña y entrada
  // tabique de la zona de servicio (x = -4.65), con puertas
  addWall(-4.65, -hd, -4.65, -1.2, 4); addWall(-4.65, -0.2, -4.65, 3.3, 4); addWall(-4.65, 4.3, -4.65, hd, 4);
  // cocina / aseos
  addWall(-hw, -2.7, -4.65, -2.7, 5, WH, 0.18); addWall(-hw, -0.65, -5.4, -0.65, 5, WH, 0.18); addWall(-hw, 1.46, -4.65, 1.46, 5, WH, 0.18); addWall(-5.35, -2.7, -5.35, -0.65, 5, WH, 0.18);
  // dintel de las puertas
  [[-0.7, 1.0], [3.8, 1.0]].forEach(([z, w]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(T, 0.7, w), mat.plaster); l.position.set(-4.65, 2.85, z); l.castShadow = true; l.visible = false; world.add(l); walls.push({ m: l, lintel: true }); });
  // ventanas y puerta de entrada: vidrio y montantes de acero
  const glassMat = new THREE.MeshStandardMaterial({ color: "#bfd6dc", transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1 });
  const glass = new THREE.Group(); const mull = new THREE.Group();
  [[-6.6, -5.6], [-2.7, 0]].forEach(([a, b]) => { const g = new THREE.Mesh(new THREE.BoxGeometry(b - a, 3.1, 0.04), glassMat); g.position.set((a + b) / 2, 1.55, hd); glass.add(g);
    [a, b, (a + b) / 2].forEach((x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.2, 0.1), mat.black); m.position.set(x, 1.6, hd); mull.add(m); });
    const t = new THREE.Mesh(new THREE.BoxGeometry(b - a + 0.06, 0.06, 0.1), mat.black); t.position.set((a + b) / 2, 3.15, hd); mull.add(t); });
  glass.visible = false; mull.visible = false; world.add(glass, mull);

  // mobiliario redondo (para dibujarlo también en el plano)
  const ROUND = [[3.1, -3.7, 0.42], [4.2, -3.7, 0.42], [5.9, -3.7, 0.42], [6.45, -1.3, 0.42], [6.45, -0.65, 0.42], [6.45, 1.35, 0.42], [6.45, 3.4, 0.42], [-1.16, 0.7, 1.14]];

  /* ---------- plano: contornos que se dibujan ---------- */
  const planPts = [];
  const rect = (cx, cz, w, d) => { const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2; planPts.push(x0, 0.02, z0, x1, 0.02, z0, x1, 0.02, z0, x1, 0.02, z1, x1, 0.02, z1, x0, 0.02, z1, x0, 0.02, z1, x0, 0.02, z0); };
  walls.filter((w) => !w.lintel && w.w > 0.05).forEach((w) => rect(w.cx, w.cz, w.w, w.d));
  ROUND.forEach(([cx, cz, r]) => { for (let i = 0; i < 28; i++) { const a0 = (i / 28) * 6.2832, a1 = ((i + 1) / 28) * 6.2832; planPts.push(cx + Math.cos(a0) * r, 0.02, cz + Math.sin(a0) * r, cx + Math.cos(a1) * r, 0.02, cz + Math.sin(a1) * r); } });
  rect(3.0, 2.2, 0.95, 5.1);                      // barra alta
  { const cx0 = -1.72, cz0 = -5.25; [3.1, 2.4].forEach((R) => { for (let i = 0; i < 24; i++) { const a0 = (i / 24) * Math.PI / 2, a1 = ((i + 1) / 24) * Math.PI / 2; planPts.push(cx0 + Math.cos(a0) * R, 0.02, cz0 + Math.sin(a0) * R, cx0 + Math.cos(a1) * R, 0.02, cz0 + Math.sin(a1) * R); } }); }
  // cotas
  for (let x = -hw; x <= hw; x += 1) planPts.push(x, 0.02, -hd - 0.9, x, 0.02, -hd - (x % 4 === 0 ? 1.5 : 1.2));
  for (let z = -hd; z <= hd; z += 1) planPts.push(-hw - 0.9, 0.02, z, -hw - (z % 3 === 0 ? 1.5 : 1.2), 0.02, z);
  planPts.push(-hw, 0.02, -hd - 0.9, hw, 0.02, -hd - 0.9, -hw - 0.9, 0.02, -hd, -hw - 0.9, 0.02, hd);
  const planGeo = new THREE.BufferGeometry(); planGeo.setAttribute("position", new THREE.Float32BufferAttribute(planPts, 3));
  const planMat = new THREE.LineBasicMaterial({ color: "#256f82", transparent: true, opacity: 1 });
  const plan = new THREE.LineSegments(planGeo, planMat); world.add(plan);
  const planCount = planPts.length / 3;

  /* ---------- mobiliario ---------- */
  const items = []; const frameTex = [];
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

  /* materiales del local (láminas M01–M13 de la propuesta) */
  const walnut = wood("#6d4a34"), walnutDark = wood("#4c321f");
  const green = fabric("#5d6b3b", [5, 5], 1.3), greenSeat = fabric("#66753f", [5, 5], 1.3);
  const greenStone = withTex(TX.marble, [1, 1], "#8aa889", 0.22, { ns: 1 });
  const mustard = fabric("#d9a62e", [3, 3], 1.2), steel = M("#b9bdbf", 0.32, { metalness: 0.9 }), tableTop = withTex(TX.marble, [1, 1], "#46604a", 0.2, { ns: 1 });
  const orangeDisc = M("#e0873a", 0.6, { emissive: new THREE.Color("#ff9a3c"), emissiveIntensity: 0 });
  const lampPt = (g, x, y, z, k, color, r) => lamp(g, x, y, z, k, color, r);

  const chair = (m, legM = walnutDark) => { const g = new THREE.Group(); g.add(rbox(0.44, 0.05, 0.44, 0.02, m, 0, 0.46, 0), rbox(0.42, 0.34, 0.04, 0.02, m, 0, 0.78, -0.2).rotateX(-0.12)); [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]].forEach(([x, z]) => g.add(cyl(0.016, 0.46, legM, x, 0.23, z, 8, 0.012))); g.add(box(0.04, 0.34, 0.04, legM, -0.19, 0.7, -0.2), box(0.04, 0.34, 0.04, legM, 0.19, 0.7, -0.2)); return g; };
  const stool = (m) => { const g = new THREE.Group(); g.add(lathe([[0, 0], [0.19, 0], [0.2, 0.04], [0.18, 0.06], [0, 0.06]], m, 0, 0.74, 0)); [0, 2.1, 4.2].forEach((a) => { const l = cyl(0.012, 0.74, mat.black, Math.cos(a) * 0.13, 0.37, Math.sin(a) * 0.13, 8); l.rotation.set(Math.sin(a) * 0.05, 0, -Math.cos(a) * 0.05); g.add(l); }); g.add(cyl(0.15, 0.012, mat.black, 0, 0.28, 0, 24)); return g; };
  const roundTable = (r, h = 0.75) => { const g = new THREE.Group(); g.add(cyl(r, 0.04, tableTop, 0, h, 0, 40), cyl(0.03, h, mat.black, 0, h / 2, 0, 12), cyl(r * 0.45, 0.02, mat.black, 0, 0.01, 0, 28)); return g; };

  // sala: mesas redondas con banquetas verdes -- norte
  { const g = new THREE.Group();
    g.add(rbox(2.9, 0.42, 0.62, 0.05, greenSeat, 0, 0.21, 0), rbox(2.9, 0.62, 0.14, 0.05, green, 0, 0.72, -0.28), rbox(1.9, 0.42, 0.62, 0.05, greenSeat, 3.45, 0.21, 0), rbox(1.9, 0.62, 0.14, 0.05, green, 3.45, 0.72, -0.28));
    g.add(box(0.06, 1.6, 0.75, walnutDark, -1.55, 0.8, 0.05), box(0.06, 1.6, 0.75, walnutDark, 2.45, 0.8, 0.05), box(0.06, 1.6, 0.75, walnutDark, 4.5, 0.8, 0.05));
    g.position.set(3.6, 0, -4.7); blob(g, 6.2, 1.8, 1.8, 0.2, 0.9); add(g, 1.0, 1.6); }
  [[3.1, -3.7], [4.2, -3.7], [5.9, -3.7]].forEach(([x, z], i) => { const g = roundTable(0.42); g.position.set(x, 0, z); [-0.55, 0.55].forEach((s) => { const c = chair(walnut); c.position.set(x * 0 + 0, 0, z * 0 + 0); c.position.set(0, 0, s * 0.0); g.add(c); }); g.children.slice(-2).forEach((c, k) => { c.position.set(k ? 0.5 : -0.5, 0, 0.35); c.rotation.y = Math.PI + (k ? 0.5 : -0.5) * 0.5; }); blob(g, 1.6, 1.6, 0, 0.1, 0.7); add(g, 1.2 + i * 0.05, 1.8 + i * 0.05); });
  // banquetas del muro este con mesas
  { const g = new THREE.Group(); g.add(rbox(0.62, 0.42, 5.2, 0.05, greenSeat, 0, 0.21, 0), rbox(0.14, 0.62, 5.2, 0.05, green, 0.28, 0.72, 0)); g.add(box(0.75, 1.6, 0.06, walnutDark, -0.05, 0.8, -2.7), box(0.75, 1.6, 0.06, walnutDark, -0.05, 0.8, -0.95)); g.position.set(7.45, 0, 0.35); blob(g, 1.8, 6.2, 0.2, 0, 0.9); add(g, 1.1, 1.7); }
  [[6.45, -1.3], [6.45, -0.65], [6.45, 1.35], [6.45, 3.4]].forEach(([x, z], i) => { const g = roundTable(0.4); g.position.set(x, 0, z); const c = chair(i % 2 ? mat.black : walnut); c.position.set(-0.55, 0, 0); c.rotation.y = Math.PI / 2; g.add(c); blob(g, 1.5, 1.5, -0.1, 0, 0.7); add(g, 1.2 + i * 0.05, 1.8 + i * 0.05); });
  // mesa redonda central con jardinera y ocho sillas amarillas
  { const g = new THREE.Group(); g.add(lathe([[0.55, 0.72], [1.14, 0.72], [1.16, 0.7], [1.16, 0.66], [1.14, 0.64], [0.55, 0.64]], walnutDark), cyl(0.5, 0.05, walnut, 0, 0.74, 0, 40), cyl(0.12, 0.7, mat.black, 0, 0.35, 0, 16), cyl(0.6, 0.04, mat.black, 0, 0.02, 0, 40));
    const pot = lathe([[0, 0.7], [0.5, 0.7], [0.5, 1.0], [0.46, 1.0], [0, 0.96]], M("#3a2a1f", 0.8)); g.add(pot);
    const r = (() => { let s = 12; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    for (let i = 0; i < 20; i++) { const a = r() * 6.28, h = 1.05 + r() * 0.75, rad = 0.12 + r() * 0.32; const lf = sph(0.12 + r() * 0.05, mat.leaf, Math.cos(a) * rad, h, Math.sin(a) * rad); lf.scale.set(1, 0.16, 1.5); lf.rotation.set((r() - 0.5) * 1.1, a, (r() - 0.5) * 0.9); g.add(lf); const st = cyl(0.008, h - 0.95, mat.oakDark, Math.cos(a) * rad * 0.5, (h + 0.95) / 2, Math.sin(a) * rad * 0.5, 5); g.add(st); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832 + 0.2, c = chair(mustard, mat.black); c.position.set(Math.cos(a) * 1.55, 0, Math.sin(a) * 1.55); c.rotation.y = -a - Math.PI / 2; g.add(c); }
    blob(g, 5.2, 5.2, 0, 0, 0.8); g.position.set(-1.16, 0, 0.7); add(g, 1.1, 1.7);
    const pl = lamp(g, 0, 2.6, 0, 26, "#ffbb77", 0.1); shade(g, 0, 2.5, 0, 0.12, 0.34, 0.22, "#161616"); g.add(cyl(0.006, 0.9, mat.black, 0, 3.1, 0, 6)); }
  // barra alta con taburetes amarillos y panel de lamas
  { const g = new THREE.Group(); g.add(rbox(0.96, 0.05, 5.1, 0.02, mat.black, 0, 1.08, 0), box(0.8, 1.05, 4.9, walnutDark, 0, 0.52, 0), box(0.05, 0.05, 5.0, mat.brass, 0.46, 0.22, 0));
    for (let i = 0; i < 5; i++) { const sw = stool(mustard), se = stool(mustard); sw.position.set(-0.8, 0.1, -2.0 + i * 1.0); se.position.set(0.8, 0.1, -2.0 + i * 1.0); sw.scale.y = se.scale.y = 1.12; g.add(sw, se); }
    for (let i = 0; i < 12; i++) g.add(box(0.05, 2.3, 0.05, walnut, -0.45 + i * 0.082, 1.15, -2.7));
    g.add(box(1.0, 0.04, 0.12, walnutDark, 0.02, 2.31, -2.7), box(1.0, 0.04, 0.12, walnutDark, 0.02, 0.02, -2.7));
    g.position.set(3.0, 0, 2.2); blob(g, 3.6, 6.2, 0, 0, 0.8); add(g, 1.5, 2.1); }
  // barra curva con encimera de piedra verde, isla y trasbarra
  { const g = new THREE.Group(); const cx0 = -1.72, cy0 = 5.25; // en espacio de forma: y = -z
    const sector = (R1, R2, h, mt) => { const s = new THREE.Shape(); s.absarc(cx0, cy0, R2, -Math.PI / 2, 0, false); s.absarc(cx0, cy0, R1, 0, -Math.PI / 2, true); const e = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 40 }); e.rotateX(-Math.PI / 2); return new THREE.Mesh(e, mt); };
    g.add(sector(2.4, 3.1, 1.0, walnutDark)); const top = sector(2.36, 3.16, 0.05, greenStone); top.position.y = 1.0; g.add(top);
    const front = sector(3.1, 3.13, 0.9, walnut); g.add(front);
    const led = sector(3.05, 3.13, 0.03, new THREE.MeshStandardMaterial({ color: "#ffe2b0", emissive: new THREE.Color("#ffb56b"), emissiveIntensity: 0 })); led.position.y = 0.96; led.userData.noShadow = true; g.add(led); lamps.push({ l: null, m: led, k: 1, ei: 2.4 });
    // isla
    g.add(box(1.8, 1.0, 0.97, walnutDark, -2.66, 0.5, -2.48), rbox(1.9, 0.05, 1.07, 0.02, greenStone, -2.66, 1.02, -2.48));
    blob(g, 8, 8, 0, 0, 0.0); add(g, 1.2, 1.9); }
  { const g = new THREE.Group(); // trasbarra en el muro norte
    g.add(box(4.1, 0.9, 0.7, walnutDark, 0, 0.45, 0), rbox(4.14, 0.05, 0.74, 0.02, greenStone, 0, 0.93, 0), box(4.1, 0.9, 0.3, mat.base, 0, 2.2, -0.2));
    g.add(box(0.55, 0.42, 0.5, mat.black, -0.8, 1.2, 0), box(0.3, 0.3, 0.3, steel, 0.0, 1.1, 0), box(0.4, 0.04, 0.5, steel, 0.8, 0.96, 0)); g.add(cyl(0.01, 0.2, steel, 0.8, 1.06, 0, 8));
    g.add(rbox(1.9, 0.07, 0.3, 0.02, walnut, 0, 1.95, -0.1)); for (let i = 0; i < 7; i++) g.add(cyl(0.06, 0.24, M(i % 2 ? "#e6dfd0" : "#d0c4ae", 0.5), -0.85 + i * 0.3, 2.1, -0.1, 18));
    g.position.set(-0.85, 0, -4.75); add(g, 1.4, 2.0); }
  // vitrina refrigerada de cristal junto a la cocina
  { const g = new THREE.Group(); g.add(box(1.3, 0.9, 0.7, steel, 0, 0.45, 0), new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.5, 0.6), new THREE.MeshStandardMaterial({ color: "#9fc3d6", transparent: true, opacity: 0.5, roughness: 0.05 })).translateY(1.15)); g.position.set(-3.85, 0, -4.7); add(g, 1.6, 2.2); }
  // cocina: equipos de acero
  { const g = new THREE.Group(); g.add(box(1.9, 0.9, 0.7, steel, 0, 0.45, 0), box(1.7, 1.9, 0.7, steel, 2.0, 0.95, 0), box(1.7, 1.9, 0.7, steel, 3.4, 0.95, 0), box(2.2, 0.9, 0.8, steel, 1.0, 0.45, 1.6)); g.position.set(-7.4, 0, -4.7); add(g, 1.6, 2.2); }
  { const g = new THREE.Group(); [[3.0, 0.6], [3.0, 2.2], [3.0, 3.8]].forEach(([x, z]) => { g.add(cyl(0.006, 0.8, mat.black, x, 2.8, z, 6)); shade(g, x, 2.38, z, 0.12, 0.3, 0.22, "#161616"); }); [[4.2, -2.4], [1.5, -2.4]].forEach(([x, z]) => { g.add(cyl(0.006, 0.8, mat.black, x, 2.8, z, 6)); shade(g, x, 2.38, z, 0.14, 0.36, 0.25, "#161616"); }); add(g, 1.9, 2.3, 0); }
  // pilares blancos y puerta de cristal
  [[-4.62, 2.95], [0.25, 4.85], [-4.62, 4.85]].forEach(([x, z], i) => { const g = new THREE.Group(); g.add(rbox(0.45, WH, 0.45, 0.02, mat.brick, 0, WH / 2, 0)); g.position.set(x, 0, z); add(g, 0.4, 0.9, 0); });
  // apliques de pared: disco de madera con lámpara negra, y círculo de musgo con halo
  [[2.7, -4.93, 0], [6.3, -4.93, 0], [7.93, -2.2, 1], [7.93, 0.1, 1], [7.93, 2.4, 1]].forEach(([x, z, side], i) => { const g = new THREE.Group(); const d = cyl(0.3, 0.04, walnut, 0, 0, 0, 40); const lampG = new THREE.Group(); const sh = cyl(0.07, 0.14, mat.black, 0, 0, 0, 20, 0.04); const gl = sph(0.045, glow.clone(), 0, -0.1, 0); gl.userData.noShadow = true; lampG.add(sh, gl); lamps.push({ l: null, m: gl, k: 1, ei: 2.6 });
    if (side) { d.rotation.z = Math.PI / 2; d.position.set(x, 1.85, z); lampG.position.set(x - 0.12, 1.9, z); } else { d.rotation.x = Math.PI / 2; d.position.set(x, 1.85, z); lampG.position.set(x, 1.9, z + 0.12); }
    d.userData.noShadow = true; g.add(d, lampG); add(g, 2.3 + i * 0.04, 2.9 + i * 0.04, 1); });
  { const g = new THREE.Group(); const mossM = withTex(TX.leather, [1, 1], "#4d6b34", 0.95, { ns: 1.6 }); const disc = cyl(0.85, 0.05, mossM, 0, 0, 0, 48); disc.rotation.x = Math.PI / 2; disc.position.set(4.5, 1.7, -4.97); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.02, 8, 64), new THREE.MeshStandardMaterial({ color: "#ffe2b0", emissive: new THREE.Color("#ffb56b"), emissiveIntensity: 0 })); ring.position.set(4.5, 1.7, -4.94); lamps.push({ l: null, m: ring, k: 1, ei: 3 }); ring.userData.noShadow = true; g.add(disc, ring); add(g, 2.5, 3.0, 1); }
  // luces puntuales: banquetas este, entrada y barra alta
  { const g = new THREE.Group(); lamp(g, 6.4, 2.3, 0.2, 22, "#ffb56b", 0.01); lamp(g, -1.2, 2.4, 3.6, 16, "#ffc88a", 0.01); lamp(g, 3.0, 2.4, 2.2, 18, "#ffb56b", 0.01); lamp(g, -1.2, 2.2, -3.4, 14, "#ffb56b", 0.01); lamp(g, 4.0, 2.2, -3.4, 12, "#ffb56b", 0.01); add(g, 2.3, 2.6, 0); }

  // marcos de proyecto en el tabique (cara este), con paspartú
  const frameMeshes = [];
  const FZ = [-4.4, -3.3, -2.2, 0.6, 1.8];
  frames.forEach((f, i) => {
    const z = FZ[i % FZ.length], y = 1.55, w = 1.0, h = 0.72;
    const g = new THREE.Group();
    g.add(rbox(0.07, h + 0.1, w + 0.1, 0.015, M("#141414", 0.45), 0, 0, 0));
    const mp = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.02, h - 0.02), mat.paper); mp.rotation.y = Math.PI / 2; mp.position.x = 0.037; g.add(mp);
    const tex = new THREE.CanvasTexture(f.canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxA; frameTex.push(tex);
    const art = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.82, h * 0.82), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, emissive: new THREE.Color("#ffffff"), emissiveMap: tex, emissiveIntensity: 0.0 }));
    art.rotation.y = Math.PI / 2; art.position.x = 0.04; art.userData.frame = f.id; g.add(art);
    g.position.set(-4.65 + 0.125 + 0.05, y, z);
    const outer = new THREE.Group(); outer.add(g);
    add(outer, 3.0 + i * 0.07, 3.45 + i * 0.07, 3); frameMeshes.push(art);
  });

  /* ---------- cámara: cinematografía por capítulos ---------- */
  const KF = [
    { p: [0, 23, 0.9], t: [0, 0, 0], f: 38, sun: 1.60, hemi: 1.12, sunC: "#fff3e2", sunP: [8, 14, 6], bg: "#dedad3", gr: "#cfcac1", lamps: 0, moon: 0, env: 0.9 },
    { p: [14, 12.5, 16], t: [0, 0.4, 0], f: 42, sun: 2.72, hemi: 0.90, sunC: "#fff1dc", sunP: [9, 13, 7], bg: "#dedad3", gr: "#cfcac1", lamps: 0, moon: 0, env: 0.9 },
    { p: [-2.0, 1.7, 3.5], t: [4.5, 1.0, -2.8], f: 56, sun: 2.24, hemi: 1.01, sunC: "#ffe8c8", sunP: [6, 12, 9], bg: "#dedad3", gr: "#cfcac1", lamps: 0.18, moon: 0, env: 0.75 },
    { p: [1.4, 1.7, -0.6], t: [-1.6, 1.15, -4.6], f: 56, sun: 1.76, hemi: 0.86, sunC: "#ffd9a8", sunP: [2, 10, 12], bg: "#d9d1c3", gr: "#c9c2b6", lamps: 0.4, moon: 0, env: 0.65 },
    { p: [1.2, 1.7, -1.8], t: [-4.5, 1.5, -0.2], f: 58, sun: 1.12, hemi: 0.70, sunC: "#ffc58a", sunP: [-2, 8, 14], bg: "#cfc4b3", gr: "#bcb4a6", lamps: 0.65, moon: 0, env: 0.55 },
    { p: [-3.4, 1.55, 4.2], t: [6.0, 1.6, -2.2], f: 56, sun: 0.20, hemi: 0.21, sunC: "#7d9bd0", sunP: [-8, 6, 12], bg: "#0f1317", gr: "#0b0d10", lamps: 1, moon: 1, env: 0.14 },
    { p: [0, 23, 0.9], t: [0, 0, 0], f: 38, sun: 0.24, hemi: 0.30, sunC: "#7d9bd0", sunP: [-6, 14, 8], bg: "#141a1f", gr: "#0d1013", lamps: 1, moon: 0.9, env: 0.2 },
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
    lamps.forEach((L) => { if (L.l) L.l.intensity = L.k * lampK; L.m.material.emissiveIntensity = (L.ei ?? (L.em ? 1.1 : 2.2)) * lampK; });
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
    refreshFrames() { frameTex.forEach((t) => (t.needsUpdate = true)); need(); },
    focusFrame(id) { hot = frameMeshes.find((m) => m.userData.frame === id) || null; need(); },
    stats() { return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }; },
  };
}
