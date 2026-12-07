/* El mundo: un piso que se dibuja, se construye, se amuebla y se enciende al hacer scroll.
   Un solo escenario Three.js persistente; el scroll nativo (reversible) conduce cámara, luz y construcción. */
import * as THREE from "./assets/vendor/three.module.min.js";
import { buildTextures } from "./textures.js";
import { FBXLoader } from "./assets/vendor/jsm/loaders/FBXLoader.js";

const _v3 = new WeakMap(); const V3 = (a) => _v3.get(a) || (_v3.set(a, new THREE.Vector3(a[0], a[1], a[2])), _v3.get(a));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const eo4 = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 4);
const eoE = (t) => { t = clamp(t, 0, 1); return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); };
const smooth = (t) => t * t * (3 - 2 * t);
const win = (p, a, b) => clamp((p - a) / (b - a), 0, 1);

export function createWorld(canvas, { reduced = false, onHover = () => {}, onPick = () => {}, frames = [], onReady = () => {} } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch (e) { return null; }
  const coarse = matchMedia("(pointer: coarse)").matches;
  /* resolución adaptativa: en movimiento se ajusta a lo que aguante el dispositivo; en reposo se renderiza a la máxima nitidez */
  const dpr = devicePixelRatio || 1, maxPr = Math.min(dpr, coarse ? 2.5 : 2);
  let motionPr = Math.min(dpr, coarse ? 2 : 1.75), curPr = motionPr, settleT = 0, lastT = 0, slow = 0, fast = 0;
  renderer.setPixelRatio(curPr);
  renderer.shadowMap.enabled = true; renderer.localClippingEnabled = true;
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
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 50 });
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


  /* ---------- el proyecto real: modelo 3D (FBX de Revit, unidades en pies, Z arriba) ---------- */
  const SC = 0.3048, WALL_H = 2.75;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(90, 64), M("#cfcac1", 1));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; world.add(ground);
  const grid = new THREE.GridHelper(40, 80, "#256f82", "#256f82");
  grid.position.y = -0.01; grid.material.transparent = true; grid.material.opacity = 0.12; world.add(grid);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.6, 32, 16), new THREE.MeshBasicMaterial({ color: "#f4efe2", transparent: true, opacity: 0 }));
  moon.position.set(-9, 9, 34); world.add(moon);
  const skyline = new THREE.Group();
  [[-14,5],[-8,8],[-2,6],[5,10],[12,7],[19,9],[-20,7]].forEach(([x, h], i) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(4 + (i % 3), h, 3), M("#9a958c", 1)); b.position.set(x, h / 2 - 0.2, 38 + (i % 2) * 6); skyline.add(b);
  });
  skyline.visible = false; world.add(skyline);

  const items = []; const frameTex = []; const lamps = []; const walls = [];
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

  /* materiales del proyecto (el FBX no trae texturas: se asignan por tipo de pieza) */
  const mWall = withTex(TX.plaster, [0.4, 0.4], "#ece6dc", 0.96, { ns: 0.8 });
  const mFloor = withTex(TX.floor, [0.32, 0.32], "#ffffff", 0.8, { ns: 1 }); mFloor.color.set("#d9cbb8");
  const mCab = withTex(TX.wood, [0.7, 0.7], "#ffffff", 0.5, { ns: 0.8, vertexColors: true });
  const mSeat = fabric("#2a7a8f", [3, 3], 1.2);
  const mSteel = withTex(TX.steel, [2, 2], "#d9dcde", 1, { ns: 0.5, metalness: 0.92 });
  const mHood = withTex(TX.steel, [2, 2], "#5a5e63", 1, { ns: 0.5, metalness: 0.7 });
  const mGlassBlack = M("#0b0c0e", 0.08, { metalness: 0.25 });
  const mGranite = withTex(TX.granite, [3, 3], "#ffffff", 0.5, { ns: 0.5 });
  const mChrome = M("#f3f5f6", 0.1, { metalness: 1 });
  const mBlack = M("#1a1a1a", 0.4, { metalness: 0.6 });
  const mWhite = withTex(TX.plastic, [6, 6], "#f3f0ea", 0.45, { ns: 0.25 });
  const mDoor = wood("#c9a67a", [0.8, 0.8]);
  const mPend = withTex(TX.steel, [2, 2], "#2a2a2a", 1, { ns: 0.4, metalness: 0.7, emissive: new THREE.Color("#ffbf80"), emissiveIntensity: 0 });
  const mStrip = M("#ffe2b0", 0.4, { emissive: new THREE.Color("#ffb56b"), emissiveIntensity: 0 });
  const glassMat = new THREE.MeshStandardMaterial({ color: "#8fb0bd", transparent: true, opacity: 0.45, side: THREE.DoubleSide, roughness: 0.05, metalness: 0.1 });

  // proyección plana en coordenadas de mundo (metros) → UVs; color de encimera por vértice
  const mapUV = (m, { worktop = false } = {}) => {
    const g = m.geometry, p = g.attributes.position, n = g.attributes.normal; if (!n) return;
    const uv = new Float32Array(p.count * 2), col = worktop ? new Float32Array(p.count * 3) : null;
    const v = new THREE.Vector3(), nn = new THREE.Vector3(), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); nn.fromBufferAttribute(n, i).transformDirection(m.matrixWorld);
      const ax = Math.abs(nn.x), ay = Math.abs(nn.y), az = Math.abs(nn.z);
      if (ay >= ax && ay >= az) { uv[i * 2] = v.x; uv[i * 2 + 1] = v.z; } else if (ax >= az) { uv[i * 2] = v.z; uv[i * 2 + 1] = v.y; } else { uv[i * 2] = v.x; uv[i * 2 + 1] = v.y; }
      if (col) { const top = nn.y > 0.9 && v.y > 1.0 && v.y < 1.3; c.set(top ? "#e4dfd5" : "#b4a18b"); col.set([c.r, c.g, c.b], i * 3); }
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); if (col) g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  };

  /* plano: contornos reales del modelo que se dibujan */
  let planGeo = new THREE.BufferGeometry(), planCount = 0;
  const planMat = new THREE.LineBasicMaterial({ color: "#256f82", transparent: true, opacity: 1 });
  const plan = new THREE.LineSegments(planGeo, planMat); plan.frustumCulled = false; world.add(plan);
  let intro = 0, introStart = performance.now();
  let modelReady = false;
  const sel = {};

  const kit = new THREE.Group(); kit.rotation.x = -Math.PI / 2; kit.scale.setScalar(SC); world.add(kit);
  const FZ = [-2.3, -1.15, 0, 1.15, 2.3];
  const frameMeshes = [];

  /* separa una malla en sus piezas sueltas (componentes conexos) para que cada una caiga por su cuenta */
  const splitPieces = (m) => {
    const g = m.geometry, p = g.attributes.position, nrm = g.attributes.normal, idx = g.index, n = idx ? idx.count : p.count;
    const vi = (t) => (idx ? idx.getX(t) : t), key = (i) => Math.round(p.getX(i) * 50) + "," + Math.round(p.getY(i) * 50) + "," + Math.round(p.getZ(i) * 50);
    const par = new Map(); const find = (k) => { while (par.get(k) !== k) { par.set(k, par.get(par.get(k))); k = par.get(k); } return k; };
    for (let t = 0; t < n; t++) { const k = key(vi(t)); if (!par.has(k)) par.set(k, k); }
    for (let t = 0; t < n; t += 3) { const a = key(vi(t)), b = key(vi(t + 1)), c = key(vi(t + 2)); par.set(find(a), find(b)); par.set(find(b), find(c)); }
    const groups = new Map(); for (let t = 0; t < n; t += 3) { const r = find(key(vi(t))); (groups.get(r) || groups.set(r, []).get(r)).push(t); }
    if (groups.size < 2) return [m];
    const out = []; let k = 0;
    groups.forEach((tris) => {
      const pos = new Float32Array(tris.length * 9), nor = nrm ? new Float32Array(tris.length * 9) : null;
      tris.forEach((t, j) => { for (let c = 0; c < 3; c++) { const v = vi(t + c); pos.set([p.getX(v), p.getY(v), p.getZ(v)], j * 9 + c * 3); if (nor) nor.set([nrm.getX(v), nrm.getY(v), nrm.getZ(v)], j * 9 + c * 3); } });
      const ng = new THREE.BufferGeometry(); ng.setAttribute("position", new THREE.BufferAttribute(pos, 3)); if (nor) ng.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
      const pm = new THREE.Mesh(ng, m.material); pm.name = m.name + "_" + k++; pm.position.copy(m.position); pm.quaternion.copy(m.quaternion); pm.scale.copy(m.scale); m.parent.add(pm); out.push(pm);
    });
    m.parent.remove(m); m.geometry.dispose(); return out;
  };

  new FBXLoader().load("./assets/models/restaurante.fbx", (obj) => {
    kit.add(obj); kit.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(kit), cc = bb.getCenter(new THREE.Vector3());
    kit.position.set(-cc.x, -bb.min.y, -cc.z); kit.updateMatrixWorld(true);
    let meshes = []; obj.traverse((o) => { if (o.isMesh) meshes.push(o); });
    meshes = meshes.flatMap((m) => (/^Mobles/.test(m.name) ? splitPieces(m) : [m])); kit.updateMatrixWorld(true);
    const cabs = meshes.filter((m) => /^Mobles/.test(m.name)).map((m) => ({ m, b: new THREE.Box3().setFromObject(m) })).sort((x, y) => x.b.min.y - y.b.min.y || x.b.min.x - y.b.min.x);
    const cabRank = new Map(cabs.map((c, i) => [c.m, i])); const appKeys = [];
    const drops = {};
    const dropper = (key, a, b, drop) => (drops[key] ||= (() => { const d = new THREE.Group(); d.userData = { a, b, drop }; d.visible = false; world.add(d); items.push(d); return d; })());
    let chair = 0, order = 0; const small = [];
    const planPts = [];
    meshes.forEach((m) => {
      const n = m.name; m.castShadow = m.receiveShadow = true;
      let key = null, a = 2, b = 2.6, drop = 2.5, isWall = false;
      if (/^Muro/.test(n)) { m.material = mWall.clone(); mapUV(m); isWall = true; }
      else if (/^Suelo/.test(n)) { m.material = mFloor; mapUV(m); }
      else if (/^Mobles/.test(n)) { m.material = mCab; mapUV(m, { worktop: true }); const r = cabRank.get(m); key = "cab" + r; a = 1.15 + r * 0.05; b = a + 0.28; drop = 3.2 + (r % 3) * 0.6; }
      else if (/Seating/.test(n)) { m.material = mSeat; key = "ch" + chair; a = 2.0 + chair * 0.08; b = 2.55 + chair * 0.08; drop = 3.8; chair++; }
      else if (/pendant/i.test(n)) { m.material = mPend; key = "pend"; a = 2.1; b = 2.6; drop = 4; sel.pend = m; }
      else if (/Foco/.test(n)) { m.material = mStrip; key = "foco"; a = 1.9; b = 2.4; drop = 1.2; sel.foco = (sel.foco || []).concat(m); m.castShadow = false; }
      else if (/Puerta/.test(n)) { m.material = mDoor; key = "door"; a = 1.35; b = 1.8; drop = 0; }
      else if (/Windows/.test(n)) { m.material = glassMat; key = "win"; a = 1.35; b = 1.8; drop = 0; }
      else if (/Simon|Schuko|Electrical|Mechanism|Single_Pole/.test(n)) { m.material = mWhite; key = "elec"; a = 2.2; b = 2.5; drop = 0.4; }
      else {
        m.material = /Ceramic-Glass-Hob/.test(n) ? mGlassBlack : /island-hood/.test(n) ? mHood : /built_in_sink/.test(n) ? mGranite : /Taps/.test(n) ? mChrome : mSteel;
        if (m.material !== mChrome && m.material !== mGlassBlack) mapUV(m);
        key = "app" + appKeys.length; appKeys.push(key); a = 1.35; b = 1.65; drop = 3 + (appKeys.length % 3) * 0.5;
      }
      if (m.material === mPend || m.material === mWhite) mapUV(m);
      if (isWall) {
        const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0); m.material.clippingPlanes = [plane]; m.material.clipShadows = true; m.visible = false;
        walls.push({ m, plane, order: order++ });
      } else if (key) { m.updateWorldMatrix(true, false); dropper(key, a, b, drop).attach(m); }
      if (isWall || /^Mobles|Seating/.test(n)) { const eg = new THREE.EdgesGeometry(m.geometry, 35); const pa = eg.attributes.position, v = new THREE.Vector3(); m.updateWorldMatrix(true, false); for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); planPts.push(v.x, 0.23, v.z); } eg.dispose(); }
    });
    appKeys.forEach((k, i) => { const u = drops[k].userData; u.a = 1.35 + (i * 0.35) / appKeys.length; u.b = u.a + 0.3; });
    // cotas alrededor del suelo
    const fb = new THREE.Box3().setFromObject(meshes.find((m) => /^Suelo/.test(m.name)));
    for (let x = Math.ceil(fb.min.x * 2) / 2; x <= fb.max.x; x += 0.5) planPts.push(x, 0.23, fb.max.z + 0.35, x, 0.23, fb.max.z + (Math.round(x * 2) % 2 === 0 ? 0.65 : 0.5));
    for (let z = Math.ceil(fb.min.z * 2) / 2; z <= fb.max.z; z += 0.5) planPts.push(fb.min.x - 0.35, 0.23, z, fb.min.x - (Math.round(z * 2) % 2 === 0 ? 0.65 : 0.5), 0.23, z);
    planPts.push(fb.min.x, 0.23, fb.max.z + 0.35, fb.max.x, 0.23, fb.max.z + 0.35, fb.min.x - 0.35, 0.23, fb.min.z, fb.min.x - 0.35, 0.23, fb.max.z);
    planGeo.setAttribute("position", new THREE.Float32BufferAttribute(planPts, 3)); planCount = planPts.length / 3;
    // sombras de las piezas reparentadas y luces reales (colgante y tiras bajo el mueble alto)
    items.forEach((g) => g.traverse((o) => { if (o.isMesh) { o.castShadow = o.material !== mStrip; o.receiveShadow = true; } }));
    const pb = new THREE.Box3().setFromObject(sel.pend), pc = pb.getCenter(new THREE.Vector3());
    const pl = new THREE.PointLight("#ffbb77", 0, 8, 2); pl.position.set(pc.x, pb.min.y + 0.15, pc.z); drops.pend.add(pl);
    lamps.push({ l: pl, m: sel.pend, k: 7, ei: 1.6 });
    (sel.foco || []).forEach((m) => { const b2 = new THREE.Box3().setFromObject(m), c2 = b2.getCenter(new THREE.Vector3()); const l = new THREE.PointLight("#ffb56b", 0, 4, 2); l.position.set(c2.x - 0.15, c2.y - 0.1, c2.z); drops.foco.add(l); lamps.push({ l, m, k: 2.2, ei: 2.6 }); });
    warm();
    modelReady = true; intro = 0; introStart = performance.now(); need(); onReady();
  }, undefined, () => { document.documentElement.classList.add("no-gl"); });

  /* precalentamiento: compila shaders y sube texturas/sombras con todo visible una vez, para que ningún capítulo tropiece al aparecer una pieza nueva */
  function warm() {
    try {
      const vis = items.map((g) => g.visible), wv = walls.map((w) => w.m.visible), pv = plan.visible, planes = walls.map((w) => w.plane.constant), pos = items.map((g) => g.position.y);
      items.forEach((g) => { g.visible = true; g.position.y = 0; }); walls.forEach((w) => { w.m.visible = true; w.plane.constant = WALL_H + 0.1; }); plan.visible = true;
      const keep = [camera.position.clone(), camera.fov]; camera.position.set(-6.2, 5.6, 7.0); camera.lookAt(0, 0.9, 0); camera.updateProjectionMatrix();
      lamps.forEach((L) => { if (L.l) L.l.intensity = 0.0001; });
      renderer.compile(scene, camera); renderer.render(scene, camera);
      items.forEach((g, i) => { g.visible = vis[i]; g.position.y = pos[i]; }); walls.forEach((w, i) => { w.m.visible = wv[i]; w.plane.constant = planes[i]; }); plan.visible = pv;
      camera.position.copy(keep[0]); camera.fov = keep[1]; camera.updateProjectionMatrix();
    } catch (e) {}
  }
  // marcos de proyecto: paneles de exposición junto al modelo con los renders reales
  frames.forEach((f, i) => {
    const z = FZ[i % FZ.length], y = 1.5, w = 1.0, h = 0.72;
    const g = new THREE.Group();
    g.add(rbox(0.07, h + 0.1, w + 0.1, 0.015, M("#141414", 0.45), 0, 0, 0));
    const mp = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.02, h - 0.02), mat.paper); mp.rotation.y = Math.PI / 2; mp.position.x = 0.037; g.add(mp);
    const tex = new THREE.CanvasTexture(f.canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxA; frameTex.push(tex);
    const art = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.82, h * 0.82), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, emissive: new THREE.Color("#ffffff"), emissiveMap: tex, emissiveIntensity: 0.0 }));
    art.rotation.y = Math.PI / 2; art.position.x = 0.04; art.userData.frame = f.id; g.add(art);
    g.add(box(0.04, y, 0.05, mat.black, -0.02, -y / 2, 0));
    g.position.set(-3.5 + Math.abs(z) * -0.08, y, z); g.rotation.y = -z * 0.06;
    const outer = new THREE.Group(); outer.add(g);
    add(outer, 3.0 + i * 0.07, 3.45 + i * 0.07, 3); frameMeshes.push(art);
  });

  /* ---------- cámara: cinematografía por capítulos ---------- */
  const KF = [
    { p: [-2.2, 10.5, 0.7], t: [-2.2, 0, 0.1], f: 38, sun: 1.60, hemi: 1.12, sunC: "#fff3e2", sunP: [8, 14, 6], bg: "#dedad3", gr: "#cfcac1", lamps: 0, moon: 0, env: 0.9 },
    { p: [-6.2, 5.6, 7.0], t: [0, 0.9, 0], f: 40, sun: 2.72, hemi: 0.90, sunC: "#fff1dc", sunP: [9, 13, 7], bg: "#dedad3", gr: "#cfcac1", lamps: 0, moon: 0, env: 0.9 },
    { p: [-2.0, 1.85, 2.3], t: [1.0, 1.2, -1.2], f: 58, sun: 2.24, hemi: 1.01, sunC: "#ffe8c8", sunP: [6, 12, 9], bg: "#dedad3", gr: "#cfcac1", lamps: 0.18, moon: 0, env: 0.75 },
    { p: [-1.8, 1.7, -1.3], t: [0.1, 1.2, 1.2], f: 62, sun: 1.76, hemi: 0.86, sunC: "#ffd9a8", sunP: [2, 10, 12], bg: "#d9d1c3", gr: "#c9c2b6", lamps: 0.4, moon: 0, env: 0.65 },
    { p: [1.2, 1.7, 0.4], t: [-3.5, 1.4, 0.1], f: 56, sun: 1.12, hemi: 0.70, sunC: "#ffc58a", sunP: [-2, 8, 14], bg: "#cfc4b3", gr: "#bcb4a6", lamps: 0.65, moon: 0, env: 0.55 },
    { p: [-3.0, 1.9, 6.4], t: [0.3, 1.2, -0.3], f: 50, sun: 0.20, hemi: 0.21, sunC: "#7d9bd0", sunP: [-8, 6, 12], bg: "#0f1317", gr: "#0b0d10", lamps: 1, moon: 1, env: 0.14 },
    { p: [-2.2, 10.5, 0.7], t: [-2.2, 0, 0.1], f: 38, sun: 0.24, hemi: 0.30, sunC: "#7d9bd0", sunP: [-6, 14, 8], bg: "#141a1f", gr: "#0d1013", lamps: 1, moon: 0.9, env: 0.2 },
  ];
  const N = KF.length;
  const posC = new THREE.CatmullRomCurve3(KF.map((k) => V3(k.p)), false, "catmullrom", 0.5);
  const tgtC = new THREE.CatmullRomCurve3(KF.map((k) => V3(k.t)), false, "catmullrom", 0.5);
  const _cc = new Map(); const col = (h) => _cc.get(h) || (_cc.set(h, new THREE.Color(h)), _cc.get(h));
  const tmpA = new THREE.Color(), tmpB = new THREE.Color();
  const mix = (ca, cb, t, out) => out.copy(col(ca)).lerp(col(cb), t);

  let aspect = 1, size = [1, 1], pointer = { x: 0, y: 0, tx: 0, ty: 0 }, hot = null, hotAmt = new Map();

  let mode = "scroll", paused = false;
  function applyOffset() {
    const [w, h] = size;
    if (mode === "showcase") { if (aspect < 1) camera.setViewOffset(w, h, 0, -h * 0.2, w, h); else camera.setViewOffset(w, h, -w * 0.25, 0, w, h); }
    else if (aspect < 1) camera.setViewOffset(w, h, 0, h * 0.2, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; size = [w, h]; aspect = w / h;
    renderer.setPixelRatio(curPr);
    renderer.setSize(w, h, false); camera.aspect = aspect; applyOffset(); need();
  }
  new ResizeObserver(resize).observe(canvas); addEventListener("resize", resize);

  let state = { progress: 0 }, dirty = true, raf = 0, running = true;
  function need() { dirty = true; if (!raf && running && !paused) raf = requestAnimationFrame(frame); }

  function apply(pr) {
    const i = Math.min(N - 2, Math.floor(pr)), l = clamp(pr - i, 0, 1), s = smooth(l);
    const wp = i + s, u = clamp(wp / (N - 1), 0, 1);
    const k0 = KF[i], k1 = KF[Math.min(N - 1, i + 1)];
    // cámara
    const target = tgtC.getPoint(u), pos = posC.getPoint(u);
    const portrait = aspect < 1;
    const topK = clamp(1.0 / aspect, 1, 2.5);
    const topness = clamp(Math.max(1 - pr / 1.0, pr - 5.0), 0, 1) ; // 1 en capítulo 0 y 6
    const wTop = clamp(Math.max(1 - pr, pr - 5, 1 - Math.abs(pr - 1) * 1.5), 0, 1);
    const kk = portrait ? lerp(1, topK, wTop) : 1;
    const off = pos.clone().sub(target).multiplyScalar(kk);
    if (portrait) target.x += 2.2 * clamp(Math.max(1 - pr, pr - 5), 0, 1);
    camera.position.copy(target).add(off);
    // paralaje del puntero, contenida
    pointer.x = lerp(pointer.x, pointer.tx, 0.06); pointer.y = lerp(pointer.y, pointer.ty, 0.06);
    const par = reduced || coarse ? 0 : 0.35 * (1 - topness);
    camera.position.x += pointer.x * par; camera.position.y += -pointer.y * par * 0.5;
    const tw = clamp(Math.max(1 - pr / 0.9, (pr - 5.1) / 0.9), 0, 1);
    camera.up.set(0, 1 - tw, -tw).normalize();
    camera.lookAt(target);
    camera.fov = lerp(k0.f, k1.f, s) + (portrait ? 14 * (1 - topness) : 0);
    if (mode === "showcase") {
      const t = performance.now(), a = reduced ? -0.75 : -0.75 + Math.sin(t * 0.00018) * 0.5, R = portrait ? 11.5 : 9.6, hgt = 3.5 + (reduced ? 0 : Math.sin(t * 0.00011) * 0.3);
      camera.position.set(Math.sin(a) * R, hgt, Math.cos(a) * R); camera.up.set(0, 1, 0); camera.lookAt(0, 1.0, 0); camera.fov = portrait ? 46 : 34; dirty = true;
    }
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
    plan.visible = modelReady && planMat.opacity > 0.01;

    // muros que crecen (plano de recorte que sube)
    walls.forEach((w) => { const t = eo4(win(pr, 0.3 + w.order * 0.25, 1.15 + w.order * 0.25)); w.plane.constant = 0.2 + t * (WALL_H + 0.05); w.m.visible = t > 0.01; });

    // mobiliario que cae y se asienta
    items.forEach((g) => {
      const { a, b, drop } = g.userData; const t = eoE(win(pr, a, b)); g.visible = t > 0.002;
      g.position.y = (1 - t) * drop;
    });
    // brillo de marcos al pasar el puntero
    frameMeshes.forEach((m) => { const target = hot === m ? 0.35 : 0; const cur = hotAmt.get(m) || 0; const nv = lerp(cur, target, 0.18); hotAmt.set(m, nv); m.material.emissiveIntensity = nv; if (Math.abs(nv - target) > 0.002) dirty = true; });
  }

  function frame(now) {
    raf = 0; if (!running || paused) return;
    clearTimeout(settleT);
    if (lastT && now - lastT < 120) { const d = now - lastT; if (d > 34) { slow++; fast = 0; } else if (d < 20) { fast++; slow = Math.max(0, slow - 1); } else { slow = Math.max(0, slow - 1); }
      if (slow > 12 && motionPr > 1) { motionPr = Math.max(1, motionPr - 0.25); slow = 0; setPr(motionPr); } }
    lastT = now;
    if (intro < 1) { intro = clamp((now - introStart) / (reduced ? 1 : 2600), 0, 1); dirty = true; }
    apply(state.progress);
    renderer.render(scene, camera);
    if (dirty || intro < 1) { dirty = false; raf = requestAnimationFrame(frame); }
    else { lastT = 0; }
  }
  function setPr(v) { if (Math.abs(v - curPr) < 0.01) return; curPr = v; renderer.setPixelRatio(v); renderer.setSize(size[0], size[1], false); }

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
    setMode(m) {
      if (m === "paused") { paused = true; return; }
      const wasShow = mode === "showcase"; paused = false; mode = m === "showcase" ? "showcase" : "scroll";
      if (m === "showcase") state.progress = 2.95;
      if (wasShow !== (mode === "showcase")) applyOffset();
      need();
    },
    replayIntro() { intro = 0; introStart = performance.now(); need(); },
    count: N,
    refreshFrames() { frameTex.forEach((t) => (t.needsUpdate = true)); need(); },
    focusFrame(id) { hot = frameMeshes.find((m) => m.userData.frame === id) || null; need(); },
    stats() { return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }; },
  };
}
