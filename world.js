/* El mundo: un piso que se dibuja, se construye, se amuebla y se enciende al hacer scroll.
   Un solo escenario Three.js persistente; el scroll nativo (reversible) conduce cámara, luz y construcción. */
import * as THREE from "./assets/vendor/three.module.min.js";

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

  /* ---------- materiales ---------- */
  const M = (color, rough = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
  const mat = {
    plaster: M("#efece6", 0.95), floor: null, teal: M("#256f82", 0.7), tealDark: M("#1b4f5d", 0.8),
    sand: M("#cbbfae", 1), oak: M("#b98a5a", 0.7), black: M("#141414", 0.5, { metalness: 0.3 }), stone: M("#e6e2da", 0.35),
    leaf: M("#4c6b4a", 0.9), linen: M("#d9d2c4", 1), brass: M("#c99a4b", 0.35, { metalness: 0.8 }), terracotta: M("#b8643f", 0.9),
  };
  const glow = M("#fff2cf", 0.4, { emissive: new THREE.Color("#ffc47a"), emissiveIntensity: 0 });

  // suelo de tablillas dibujado en canvas
  (function () {
    const c = document.createElement("canvas"); c.width = c.height = 1024; const g = c.getContext("2d");
    g.fillStyle = "#c9a373"; g.fillRect(0, 0, 1024, 1024);
    const tones = ["#c7a070", "#cca678", "#c19b6b", "#c9a475"];
    const pw = 128; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let col = 0; col < 8; col++) { let y = -rnd() * 300; while (y < 1024) { const h = 300 + rnd() * 340; g.fillStyle = tones[(rnd() * 4) | 0]; g.fillRect(col * pw + 1, y, pw - 2, h - 2); y += h; } }
    g.strokeStyle = "rgba(60,35,15,.18)"; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * pw, 0); g.lineTo(i * pw, 1024); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2.6); t.anisotropy = 4;
    mat.floor = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });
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
  const items = []; // {g, a, b, y0}
  const add = (g, a, b, drop = 4) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); g.visible = false; g.userData = { a, b, drop }; world.add(g); items.push(g); return g; };
  const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
  const cyl = (r, h, m, x = 0, y = 0, z = 0, seg = 32) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); o.position.set(x, y, z); return o; };
  const sph = (r, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m); o.position.set(x, y, z); return o; };
  const lamps = []; // bombilla + luz, hijas del grupo para caer con el mueble
  const lamp = (g, x, y, z, k, color = "#ffb56b", r = 0.16) => { const l = new THREE.PointLight(color, 0, 9, 2); l.position.set(x, y - 0.12, z); const m = sph(r, glow.clone(), x, y, z); m.castShadow = false; g.add(l, m); lamps.push({ l, m, k }); };
  // alfombra
  { const g = new THREE.Group(); g.add(cyl(2.4, 0.03, mat.sand, -3, 0.015, 0.4, 64)); add(g, 1.0, 1.5); }
  // sofá
  { const g = new THREE.Group(); g.add(box(3.4, 0.45, 1.15, mat.tealDark, 0, 0.45, 0), box(3.4, 0.6, 0.3, mat.tealDark, 0, 0.95, -0.5), box(0.28, 0.65, 1.15, mat.tealDark, -1.6, 0.65, 0), box(0.28, 0.65, 1.15, mat.tealDark, 1.6, 0.65, 0), box(1.4, 0.18, 0.95, mat.linen, -0.75, 0.77, 0.05), box(1.4, 0.18, 0.95, mat.linen, 0.75, 0.77, 0.05));
    [-1.5, 1.5].forEach((x) => [-0.45, 0.45].forEach((z) => g.add(cyl(0.04, 0.2, mat.black, x, 0.1, z)))); g.position.set(-3, 0, -2.2); add(g, 1.05, 1.6); }
  // mesa de centro
  { const g = new THREE.Group(); g.add(cyl(0.75, 0.06, mat.stone, 0, 0.42, 0), cyl(0.06, 0.4, mat.black, 0, 0.2, 0), cyl(0.3, 0.04, mat.black, 0, 0.02, 0), cyl(0.1, 0.3, mat.terracotta, 0.2, 0.6, 0.1, 24)); g.position.set(-3, 0, 0.4); add(g, 1.15, 1.7); }
  // butaca
  { const g = new THREE.Group(); g.add(box(1, 0.4, 1, mat.terracotta, 0, 0.4, 0), box(1, 0.7, 0.25, mat.terracotta, 0, 0.8, -0.4), box(0.15, 0.5, 1, mat.terracotta, -0.5, 0.6, 0), box(0.15, 0.5, 1, mat.terracotta, 0.5, 0.6, 0)); [[-.4,-.4],[.4,-.4],[-.4,.4],[.4,.4]].forEach(([x, z]) => g.add(cyl(0.035, 0.22, mat.oak, x, 0.11, z))); g.position.set(-5.7, 0, 1.4); g.rotation.y = 0.9; add(g, 1.25, 1.8); }
  // lámpara de pie
  { const g = new THREE.Group(); g.add(cyl(0.22, 0.03, mat.black, 0, 0.015, 0), cyl(0.02, 1.6, mat.black, 0, 0.8, 0)); lamp(g, 0, 1.78, 0, 18, "#ffb56b", 0.2); g.position.set(-6.2, 0, -3.6); add(g, 1.3, 1.9); }
  // planta
  { const g = new THREE.Group(); g.add(cyl(0.3, 0.5, mat.sand, 0, 0.25, 0, 24)); [[0,1,0,.45],[.25,1.35,.1,.35],[-.22,1.3,-.1,.38],[.05,1.7,.05,.3]].forEach(([x, y, z, r]) => g.add(sph(r, mat.leaf, x, y, z))); g.position.set(-6.4, 0, 3.6); add(g, 1.35, 1.95); }
  // estantería (muro norte)
  { const g = new THREE.Group(); g.add(box(2.6, 0.04, 0.35, mat.oak, 0, 1.3, 0), box(2.6, 0.04, 0.35, mat.oak, 0, 1.9, 0), box(2.6, 0.04, 0.35, mat.oak, 0, 2.5, 0), box(0.12, 0.28, 0.2, mat.teal, -0.8, 1.46, 0), box(0.1, 0.3, 0.2, mat.terracotta, -0.64, 1.47, 0), cyl(0.12, 0.3, mat.stone, 0.6, 2.07, 0), box(0.5, 0.3, 0.2, mat.black, 0.1, 2.67, 0)); g.position.set(-3.2, 0, -hd + 0.25); add(g, 1.4, 2.0); }
  // colgante sobre la mesa
  { const g = new THREE.Group(); g.add(cyl(0.01, 1.0, mat.black, -3, 2.75, 0.4)); lamp(g, -3, 2.25, 0.4, 20, "#ffbb77", 0.3); add(g, 1.2, 1.7); }
  // arco decorativo en la puerta
  { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 12, 40, Math.PI), mat.brass); t.rotation.y = Math.PI / 2; t.position.set(2.5, 1.95, 0); g.add(t); add(g, 1.7, 2.3, 2); }
  // cocina: isla, taburetes, encimera
  { const g = new THREE.Group(); g.add(box(2.5, 0.9, 0.95, mat.black, 0, 0.45, 0), box(2.6, 0.06, 1.05, mat.stone, 0, 0.93, 0)); [-0.7, 0.7].forEach((x) => { g.add(cyl(0.2, 0.05, mat.oak, x, 0.68, 0.95), cyl(0.03, 0.65, mat.black, x, 0.33, 0.95)); }); g.position.set(4.8, 0, 2.4); add(g, 2.0, 2.5); }
  { const g = new THREE.Group(); g.add(box(0.7, 0.9, 4.2, mat.oak, 0, 0.45, 0), box(0.75, 0.05, 4.25, mat.stone, 0, 0.93, 0), box(0.4, 0.9, 4.2, mat.plaster, 0.15, 2.0, 0)); g.position.set(6.5, 0, 2.3); add(g, 2.1, 2.6); }
  { const g = new THREE.Group(); lamp(g, 4.2, 1.9, 2.4, 10, "#ffc88a", 0.18); lamp(g, 5.4, 1.9, 2.4, 10, "#ffc88a", 0.18); g.add(cyl(0.01, 1.2, mat.black, 4.2, 2.5, 2.4), cyl(0.01, 1.2, mat.black, 5.4, 2.5, 2.4)); add(g, 2.2, 2.7); }
  // dormitorio
  { const g = new THREE.Group(); g.add(box(2.1, 0.35, 2.3, mat.oak, 0, 0.18, 0), box(2.0, 0.28, 2.2, mat.linen, 0, 0.5, 0), box(2.2, 1.1, 0.12, mat.tealDark, 0, 0.8, -1.2), box(0.8, 0.14, 0.45, mat.stone, -0.5, 0.71, -0.8), box(0.8, 0.14, 0.45, mat.stone, 0.5, 0.71, -0.8), box(2.0, 0.08, 0.9, mat.terracotta, 0, 0.66, 0.7)); g.position.set(5.0, 0, -2.9); add(g, 2.4, 2.9); }
  { const g = new THREE.Group(); g.add(box(0.5, 0.5, 0.45, mat.oak, 0, 0.25, 0)); lamp(g, 0, 0.82, 0, 8, "#ffb56b", 0.14); g.position.set(6.4, 0, -3.7); add(g, 2.5, 3.0); }
  // marcos de proyecto en el muro oeste
  const frameMeshes = [];
  frames.forEach((f, i) => {
    const z = -3.6 + i * 1.44, y = 1.65, w = 1.05, h = 1.4;
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: "#141414", roughness: 0.5 });
    g.add(box(0.08, h + 0.12, w + 0.12, bodyMat, 0, 0, 0));
    const tex = new THREE.CanvasTexture(f.canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, emissive: new THREE.Color("#ffffff"), emissiveMap: tex, emissiveIntensity: 0.0 }));
    art.rotation.y = Math.PI / 2; art.position.x = 0.045; art.userData.frame = f.id; g.add(art);
    g.position.set(-hw + 0.17, y, z);
    const outer = new THREE.Group(); outer.add(g);
    add(outer, 3.0 + i * 0.07, 3.45 + i * 0.07, 3); frameMeshes.push(art);
  });

  /* ---------- cámara: cinematografía por capítulos ---------- */
  const KF = [
    { p: [0, 19, 0.9], t: [0, 0, 0], f: 38, sun: 2.0, hemi: 1.5, sunC: "#fff3e2", sunP: [8, 14, 6], bg: "#dedad3", gr: "#cfcac1", lamps: 0, moon: 0 },
    { p: [11.5, 10.5, 13.5], t: [0, 0.4, 0], f: 40, sun: 3.4, hemi: 1.2, sunC: "#fff1dc", sunP: [9, 13, 7], bg: "#dedad3", gr: "#cfcac1", lamps: 0, moon: 0 },
    { p: [1.3, 1.75, 3.7], t: [-4.2, 0.9, -1.4], f: 54, sun: 2.8, hemi: 1.0, sunC: "#ffe8c8", sunP: [6, 12, 9], bg: "#dedad3", gr: "#cfcac1", lamps: 0.18, moon: 0 },
    { p: [3.5, 1.65, 0.1], t: [7, 1.1, 1.8], f: 58, sun: 2.2, hemi: 0.85, sunC: "#ffd9a8", sunP: [2, 10, 12], bg: "#d9d1c3", gr: "#c9c2b6", lamps: 0.4, moon: 0 },
    { p: [0.4, 1.65, 3.0], t: [-7, 1.55, -0.6], f: 58, sun: 1.4, hemi: 0.7, sunC: "#ffc58a", sunP: [-2, 8, 14], bg: "#cfc4b3", gr: "#bcb4a6", lamps: 0.65, moon: 0 },
    { p: [2.2, 1.55, -2.6], t: [-3.2, 1.7, 6.5], f: 52, sun: 0.25, hemi: 0.28, sunC: "#7d9bd0", sunP: [-8, 6, 12], bg: "#0f1317", gr: "#0b0d10", lamps: 1, moon: 1 },
    { p: [0, 19, 0.9], t: [0, 0, 0], f: 38, sun: 0.3, hemi: 0.4, sunC: "#7d9bd0", sunP: [-6, 14, 8], bg: "#141a1f", gr: "#0d1013", lamps: 1, moon: 0.9 },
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
    lamps.forEach((L) => { L.l.intensity = L.k * lampK; L.m.material.emissiveIntensity = 2.2 * lampK; });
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
    if (intro < 1) { intro = clamp((now - introStart) / (reduced ? 1 : 1500), 0, 1); dirty = true; }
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
