/* Trabajos · MESA DE MAQUETAS (Three.js)
   Cada proyecto es una maqueta sobre una mesa de trabajo. La del proyecto 01 se levanta en vivo a partir de la planta
   real (muros, mobiliario y huecos); los demás son solares reservados. Se orbita con el dedo/ratón y se vuela de
   una maqueta a otra. Los renders cuelgan de la maqueta como chinchetas. */
import * as THREE from "./assets/vendor/three.module.min.js";
import { buildTextures } from "./textures.js";
import { FBXLoader } from "./assets/vendor/jsm/loaders/FBXLoader.js";
import { createCity } from "./ciudad.js?v=4";

export function createFolder(host, { projects, views, plan, enter: enterProject, openPlan = () => {} }) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, mq = matchMedia("(max-aspect-ratio: 1/1)");
  const pn = (i) => String(i).padStart(2, "0"), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3), back = (x) => { x = clamp(x, 0, 1); const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const N = projects.length, V = Object.fromEntries(views.map((v) => [v.id, v]));
  const PINS = [{ v: "v3", t: "Barra", fx: 0.8, fz: 0.32 }, { v: "v4", t: "Mesa", fx: 0.5, fz: 0.6 }, { v: "v5", t: "Banquetas", fx: 0.28, fz: 0.82 }];
  const ARROW = `<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M2 8h11M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const BACK = `<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M13 8H2M7 3.5 2.5 8 7 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  let renderer, scene, camera, canvas, world, active = false, raf = 0, lastT = 0, tBuild = 0, glOK = true, portrait = mq.matches;
  let sunL, hemiL, fillL, city = null, nightGoal = 0, nightNow = 0; const kitLightList = [];
  let slots = [], anim = [], labels = [], pins = [], hits = [], focus = -1, tourTimer = 0;
  const cam = { tx: 0, ty: 0, tz: 0, az: 0, el: 0.95, d: 9 }, goal = { tx: 0, ty: 0, tz: 0, az: 0, el: 0.95, d: 9 };
  const ui = {}; let over, box;

  /* ---------- escena ---------- */
  function matGrid() { const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d"); x.fillStyle = "#1e5a6b"; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(${Math.random() > 0.5 ? "255,255,255" : "0,0,0"},${Math.random() * 0.035})`; x.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); }
    x.strokeStyle = "rgba(200,236,244,.22)"; x.lineWidth = 1; for (let i = 0; i <= 512; i += 51.2) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); }
    x.strokeStyle = "rgba(200,236,244,.45)"; x.lineWidth = 1.6; x.strokeRect(0, 0, 512, 512); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  function woodTex() { const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d"); x.fillStyle = "#1d1814"; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${Math.random() > 0.5 ? "255,255,255" : "0,0,0"},${Math.random() * 0.05})`; x.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 3, 1 + Math.random() * 3); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

  function initGL() {
    try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); } catch (e) { glOK = false; return; }
    renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio || 1, 1.75), 2.5)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.5;
    renderer.shadowMap.enabled = true; renderer.localClippingEnabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; canvas = renderer.domElement; canvas.className = "bk3d"; canvas.setAttribute("aria-hidden", "true");
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x1a1511);
    camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
    hemiL = new THREE.HemisphereLight(0xfff0d8, 0x3a2a1a, 0.55); scene.add(hemiL);
    { const envS = new THREE.Scene(); const room = new THREE.Mesh(new THREE.BoxGeometry(30, 14, 30), new THREE.MeshBasicMaterial({ color: 0x8c867c, side: THREE.BackSide })); room.position.y = 5; envS.add(room); const pnl = (c, w, h, x, y, z, ry) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); p.position.set(x, y, z); p.rotation.y = ry; envS.add(p); return p; }; pnl(0xffffff, 14, 7, 0, 6, 14.5, Math.PI); pnl(0xffe2b8, 8, 4, -14.5, 5, -2, Math.PI / 2); pnl(0xbcd4e0, 12, 12, 0, 12.9, 0, 0).rotation.x = Math.PI / 2; const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(envS, 0.04).texture; pm.dispose(); scene.environmentIntensity = 0.75; }
    const sun = sunL = new THREE.DirectionalLight(0xffe2bd, 2.3); sun.position.set(-4.5, 8, 5); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); const sc = sun.shadow.camera; sc.left = -8.5; sc.right = 8.5; sc.top = 8.5; sc.bottom = -8.5; sc.near = 1; sc.far = 26; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4; scene.add(sun);
    const fill = fillL = new THREE.DirectionalLight(0xbcd0ff, 0.45); fill.position.set(5, 4, -3); scene.add(fill);
    const desk = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ map: (() => { const t = woodTex(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 16); return t; })(), roughness: 0.85 })); desk.rotation.x = -Math.PI / 2; desk.position.y = -0.05; desk.receiveShadow = true; scene.add(desk);
    host.prepend(canvas);
  }

  const unit = new THREE.BoxGeometry(1, 1, 1); unit.translate(0, 0.5, 0);
  const M = {}; function mats() { M.foam = new THREE.MeshStandardMaterial({ color: 0xf2ece0, roughness: 0.95 }); M.floor = new THREE.MeshStandardMaterial({ color: 0xe6dcc6, roughness: 0.9 }); M.wall = new THREE.MeshStandardMaterial({ color: 0xfaf6ee, roughness: 0.9 });
    M.wood = new THREE.MeshStandardMaterial({ color: 0xb4824f, roughness: 0.7 }); M.olive = new THREE.MeshStandardMaterial({ color: 0x66783a, roughness: 0.85 }); M.ochre = new THREE.MeshStandardMaterial({ color: 0xe0a73c, roughness: 0.8 }); M.dark = new THREE.MeshStandardMaterial({ color: 0x302a25, roughness: 0.8 }); M.open = new THREE.LineBasicMaterial({ color: 0xd2663a }); }

  function addLabel(html, cls, obj3, dy = 0) { const el = document.createElement("div"); el.className = "mq-lab " + (cls || ""); el.innerHTML = html; over.append(el); const l = { el, obj3, dy, v: new THREE.Vector3() }; labels.push(l); return l; }
  function buildScene() {
    if (world) { scene.remove(world); labels.forEach((l) => l.el.remove()); pins.forEach((p) => p.el.remove()); }
    world = new THREE.Group(); scene.add(world); anim = []; labels = []; pins = []; hits = []; mats();
    /* mesa de trabajo (tapete de corte) */
    /* huecos: 0 = maqueta; 1..N-1 = solares */
    const big = portrait ? { x: 0, z: -2.9, w: 3.5, d: 3.85 } : { x: -2.6, z: 0, w: 3.5, d: 3.85 }, sw = portrait ? 2.2 : 1.7, sd = portrait ? 2.1 : 1.85;
    const grid = portrait ? [[-1.2, 0.45], [1.2, 0.45], [-1.2, 3.0], [1.2, 3.0]] : [[1.05, -1.05], [3.05, -1.05], [1.05, 1.05], [3.05, 1.05]];
    slots = [{ ...big }, ...grid.map(([x, z]) => ({ x, z, w: sw, d: sd }))];
    city = createCity({ slots, portrait, houseData: projects[1] && projects[1].mini }); world.add(city.group);
    slots.forEach((s, i) => { s.i = i; const hit = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.5, s.d), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(s.x, 0.25, s.z); hit.userData.slot = i; world.add(hit); hits.push(hit);
      if (i) {
        const o = new THREE.Object3D(); o.position.set(s.x, 0.06, s.z); world.add(o);
        if (projects[i] && projects[i].mini) { o.position.y = 0.95; addLabel(`<b>${pn(i + 1)}</b><i>Obra de ejemplo</i>`, "mq-soon mq-ex", o); }
        else { o.position.y = 0.34; addLabel(`<b>${pn(i + 1)}</b><i>Próximamente</i>`, "mq-soon", o); } }
    });
    /* maqueta del proyecto 01: el modelo 3D real de Revit, cortado a media altura */
    const s0 = slots[0]; const base = new THREE.Mesh(new THREE.BoxGeometry(s0.w, 0.07, s0.d), M.foam); base.position.set(s0.x, 0.035, s0.z); base.castShadow = base.receiveShadow = true; world.add(base);
    
    loadModel().then(() => placeModel(s0));
    layoutCamera(); setFocus(focus, true);
  }


  /* maqueta de una vivienda a partir de su plano: dos plantas en vista explosionada (suelo + muros bajos por estancia) */
  function buildMini(m, s) {
    const g = new THREE.Group(), k = Math.min((s.w - 0.3) / m.w, (s.d - 0.3) / m.d), H = 0.2, T = 0.018;
    const fl = { living: 0xe9dcc3, wet: 0xc9d6d0, circ: 0xdcd0b9, out: 0xb9c3a3 }, wm = M.wall;
    m.levels.forEach((lv, li) => {
      const y0 = 0.07 + li * 0.5, grp = new THREE.Group(); grp.position.y = y0; g.add(grp);
      lv.rooms.forEach((r) => {
        const cx = (r.x + r.w / 2 - m.w / 2 - m.x0) * k, cz = (r.y + r.h / 2 - m.d / 2 - m.y0) * k, w = r.w * k, d = r.h * k;
        const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), new THREE.MeshStandardMaterial({ color: fl[r.kind] || 0xe9dcc3, roughness: 0.9 })); slab.position.set(cx, 0.02, cz); slab.castShadow = slab.receiveShadow = true; grp.add(slab);
        if (r.kind === "out") return;
        [[0, -d / 2, w, T], [0, d / 2, w, T], [-w / 2, 0, T, d], [w / 2, 0, T, d]].forEach(([x, z, bw, bd]) => { const wl = new THREE.Mesh(new THREE.BoxGeometry(bw, H, bd), wm); wl.position.set(cx + x, 0.04 + H / 2, cz + z); wl.castShadow = wl.receiveShadow = true; grp.add(wl); });
      });
    });
    g.position.set(s.x, 0, s.z); world.add(g); mini = g;
  }
  let mini = null;

  /* ---------- el modelo real (FBX de Revit: pies, Z arriba) ---------- */
  const SC = 0.3048, SQ = 1; const cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 10); let modelC = new THREE.Vector3(), modelR = 1; let TX, kit, modelP = null, pieces = [], wallsM = [], bbox0 = null;
  const Mt = (color, rough = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
  const withTex = (t, rep, color, rough, extra = {}) => { const { ns, ...rest } = extra; const m = new THREE.MeshStandardMaterial({ color, roughness: rough, ...rest }); const cl = (x) => { const c = x.clone(); c.needsUpdate = true; c.repeat.set(rep[0], rep[1]); c.anisotropy = renderer.capabilities.getMaxAnisotropy(); return c; };
    if (t.map) m.map = cl(t.map); if (t.normal) { m.normalMap = cl(t.normal); m.normalScale = new THREE.Vector2(ns ?? 1, ns ?? 1); } if (t.rough) m.roughnessMap = cl(t.rough); return m; };
  const mapUV = (m, worktop) => { const g = m.geometry, p = g.attributes.position, n = g.attributes.normal; if (!n) return; const uv = new Float32Array(p.count * 2), col = worktop ? new Float32Array(p.count * 3) : null, v = new THREE.Vector3(), nn = new THREE.Vector3(), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); nn.fromBufferAttribute(n, i).transformDirection(m.matrixWorld); const ax = Math.abs(nn.x), ay = Math.abs(nn.y), az = Math.abs(nn.z);
      if (ay >= ax && ay >= az) { uv[i * 2] = v.x; uv[i * 2 + 1] = v.z; } else if (ax >= az) { uv[i * 2] = v.z; uv[i * 2 + 1] = v.y; } else { uv[i * 2] = v.x; uv[i * 2 + 1] = v.y; }
      if (col) { const top = nn.y > 0.9 && v.y > 1.0 && v.y < 1.3; c.set(top ? "#e4dfd5" : "#b4a18b"); col.set([c.r, c.g, c.b], i * 3); } }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); if (col) g.setAttribute("color", new THREE.BufferAttribute(col, 3)); };
  const splitPieces = (m) => { const g = m.geometry, p = g.attributes.position, nrm = g.attributes.normal, idx = g.index, n = idx ? idx.count : p.count; const vi = (t) => (idx ? idx.getX(t) : t), key = (i) => Math.round(p.getX(i) * 50) + "," + Math.round(p.getY(i) * 50) + "," + Math.round(p.getZ(i) * 50);
    const par = new Map(); const find = (k) => { while (par.get(k) !== k) { par.set(k, par.get(par.get(k))); k = par.get(k); } return k; }; for (let t = 0; t < n; t++) { const k = key(vi(t)); if (!par.has(k)) par.set(k, k); }
    for (let t = 0; t < n; t += 3) { const a = key(vi(t)), b = key(vi(t + 1)), c = key(vi(t + 2)); par.set(find(a), find(b)); par.set(find(b), find(c)); }
    const groups = new Map(); for (let t = 0; t < n; t += 3) { const r = find(key(vi(t))); (groups.get(r) || groups.set(r, []).get(r)).push(t); } if (groups.size < 2) return [m];
    const out = []; let k = 0; groups.forEach((tris) => { const pos = new Float32Array(tris.length * 9), nor = nrm ? new Float32Array(tris.length * 9) : null; tris.forEach((t, j) => { for (let c = 0; c < 3; c++) { const v = vi(t + c); pos.set([p.getX(v), p.getY(v), p.getZ(v)], j * 9 + c * 3); if (nor) nor.set([nrm.getX(v), nrm.getY(v), nrm.getZ(v)], j * 9 + c * 3); } });
      const ng = new THREE.BufferGeometry(); ng.setAttribute("position", new THREE.BufferAttribute(pos, 3)); if (nor) ng.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); const pm = new THREE.Mesh(ng, m.material); pm.name = m.name + "_" + k++; pm.position.copy(m.position); pm.quaternion.copy(m.quaternion); pm.scale.copy(m.scale); m.parent.add(pm); out.push(pm); });
    m.parent.remove(m); m.geometry.dispose(); return out; };
  function loadModel() {
    if (modelP) return modelP;
    return (modelP = new Promise((res) => {
      TX = buildTextures(); const mWall = withTex(TX.plaster, [0.4, 0.4], "#f1ebe1", 0.95, { ns: 0.7 }), mFloor = withTex(TX.floor, [0.32, 0.32], "#ffffff", 0.7, { ns: 1 }), mCab = withTex(TX.wood, [0.7, 0.7], "#ffffff", 0.5, { ns: 0.8, vertexColors: true });
      mFloor.color.set("#bfb19d"); const mSeat = withTex(TX.fabric, [3, 3], "#2a7a8f", 0.96, { ns: 1.2 }), mSteel = withTex(TX.steel, [2, 2], "#d9dcde", 1, { ns: 0.5, metalness: 0.92 }), mHood = withTex(TX.steel, [2, 2], "#5a5e63", 1, { ns: 0.5, metalness: 0.7 }), mBlack = Mt("#0b0c0e", 0.08, { metalness: 0.25 }), mGranite = withTex(TX.granite, [3, 3], "#ffffff", 0.5, { ns: 0.5 }), mChrome = Mt("#f3f5f6", 0.1, { metalness: 1 }), mWhite = Mt("#f3f0ea", 0.45), mDoor = Mt("#c9a67a", 0.6), mPend = Mt("#2a2a2a", 0.5, { metalness: 0.7, emissive: new THREE.Color("#ffbf80"), emissiveIntensity: 0.5 }), mStrip = Mt("#ffe2b0", 0.4, { emissive: new THREE.Color("#ffb56b"), emissiveIntensity: 1.2 }), glassMat = new THREE.MeshStandardMaterial({ color: "#8fb0bd", transparent: true, opacity: 0.4, side: THREE.DoubleSide, roughness: 0.05, metalness: 0.1 });
      new FBXLoader().load("./assets/models/restaurante.fbx", (obj) => {
        kit = new THREE.Group(); kit.rotation.x = -Math.PI / 2; kit.scale.setScalar(SC); kit.add(obj); kit.updateMatrixWorld(true);
        const bb = new THREE.Box3().setFromObject(kit), cc = bb.getCenter(new THREE.Vector3()); kit.position.set(-cc.x, -bb.min.y, -cc.z); kit.updateMatrixWorld(true);
        let meshes = []; obj.traverse((o) => o.isMesh && meshes.push(o)); meshes = meshes.flatMap((m) => (/^Mobles/.test(m.name) ? splitPieces(m) : [m])); kit.updateMatrixWorld(true);
        pieces = []; wallsM = [];
        meshes.forEach((m) => { const n = m.name; m.castShadow = m.receiveShadow = true; let wall = false, glass = false;
          if (/^Muro/.test(n)) { m.material = mWall.clone(); mapUV(m); wall = true; } else if (/^Suelo/.test(n)) { m.material = mFloor; mapUV(m); } else if (/^Mobles/.test(n)) { m.material = mCab; mapUV(m, true); }
          else if (/Seating/.test(n)) m.material = mSeat; else if (/pendant/i.test(n)) { m.material = mPend; mapUV(m); } else if (/Foco/.test(n)) { m.material = mStrip; m.castShadow = false; } else if (/Puerta/.test(n)) m.material = mDoor; else if (/Windows/.test(n)) { m.material = glassMat; m.castShadow = false; glass = true; }
          else if (/Simon|Schuko|Electrical|Mechanism|Single_Pole/.test(n)) { m.material = mWhite; mapUV(m); } else { m.material = /Ceramic-Glass-Hob/.test(n) ? mBlack : /island-hood/.test(n) ? mHood : /built_in_sink/.test(n) ? mGranite : /Taps/.test(n) ? mChrome : mSteel; if (m.material !== mChrome && m.material !== mBlack) mapUV(m); }
          const b = new THREE.Box3().setFromObject(m); const cx = (b.min.x + b.max.x) / 2;
          if (wall || glass || /^Puerta/.test(n)) { m.material = m.material.clone ? m.material.clone() : m.material; m.material.clippingPlanes = [cutPlane]; m.material.clipShadows = true; m.geometry.computeBoundingBox(); wallsM.push({ m, cx, glass, z0: m.geometry.boundingBox.min.z * m.scale.z + m.position.z, pz: m.position.z, mz: m.geometry.boundingBox.min.z }); } else if (/^Suelo/.test(n)) { m.userData.floor = true; } else { const g = new THREE.Group(); m.parent.add(g); g.attach(m); pieces.push({ g, cx, cz: (b.min.z + b.max.z) / 2 }); } });
        const fb = new THREE.Box3().setFromObject(kit); bbox0 = { w: fb.max.x - fb.min.x, d: fb.max.z - fb.min.z }; res(true);
      }, undefined, () => res(false));
    }));
  }
  function placeModel(s0) {
    if (!kit || !world) return; world.add(kit); kit.scale.setScalar(SC); kit.position.set(0, 0, 0); kit.updateMatrixWorld(true);
    const f = Math.min((s0.w - 0.45) / bbox0.w, (s0.d - 0.45) / bbox0.d), top0 = new THREE.Box3().setFromObject(kit);
    kit.scale.setScalar(SC * f); kit.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(kit), c = bb.getCenter(new THREE.Vector3());
    kit.position.set(s0.x - c.x, 0.07 - bb.min.y, s0.z - c.z); kit.updateMatrixWorld(true);
    const fb = new THREE.Box3().setFromObject(kit); fb.getCenter(modelC); modelR = Math.max(fb.max.x - fb.min.x, fb.max.z - fb.min.z);
    pieces.forEach((p, i) => { p.g.visible = false; p.g.position.z = 9; p.delay = 1.6 + ((p.cx - top0.min.x) / (top0.max.x - top0.min.x || 1)) * 1.4 + (i % 7) * 0.035; });
    wallsM.forEach((w) => { w.m.scale.z = 0.0001; w.m.position.z = w.pz + w.mz; w.delay = 0.3 + ((w.cx - top0.min.x) / (top0.max.x - top0.min.x || 1)) * 1.3; });
    kitAnim = true; if (!kit.userData.lit) { kit.userData.lit = 1; const fbb = fb; [[0.42, 0.55, 0.45, 0xffbb77, 1.6], [0.78, 0.5, 0.3, 0xffb56b, 1.2]].forEach(([a, b2, c2, col, it]) => { const l = new THREE.PointLight(col, it, 3.2, 2); kitLightList.push([l, it]); l.position.set(fbb.min.x + a * (fbb.max.x - fbb.min.x), fbb.min.y + b2 * 1.6, fbb.min.z + c2 * (fbb.max.z - fbb.min.z)); world.add(l); }); }
    PINS.forEach((p) => { const o = new THREE.Object3D(); o.position.set(fb.min.x + p.fx * (fb.max.x - fb.min.x), fb.min.y + 1.15, fb.min.z + p.fz * (fb.max.z - fb.min.z)); world.add(o); const el = document.createElement("button"); el.type = "button"; el.className = "mq-pin"; el.innerHTML = `<i></i><span>${p.t}</span>`; el.addEventListener("click", () => openBox(p.v)); el.addEventListener("pointerenter", () => (pinHover = true)); el.addEventListener("pointerleave", () => (pinHover = false)); over.append(el); pins.push({ el, obj3: o, v: new THREE.Vector3() }); });
  }
  let kitAnim = false;

  /* ---------- cámara ---------- */
  let aspect = 1.6;
  function fitDist(w, d) { const vf = (camera.fov * Math.PI) / 180, th = Math.tan(vf / 2); const needW = w / 2 / (th * aspect), needH = (d * Math.sin(goal.el) + 0.9) / 2 / th; return Math.max(needW, needH); }
  function focusGoal(i) {
    if (i < 0) { goal.tx = 0; goal.tz = 0.1; goal.az = portrait ? 0 : -0.1; goal.el = portrait ? 1.1 : 0.92; const cb = city ? city.bounds : { w: portrait ? 5.8 : 9.6, d: portrait ? 9.6 : 5.6, cx: 0, cz: 0 }; goal.tx = cb.cx; goal.tz = cb.cz + 0.1; goal.d = fitDist(cb.w, cb.d) * (portrait ? 1.08 : 1.2); }
    else { const s = slots[i]; goal.tx = s.x; goal.tz = s.z + 0.1; goal.el = i ? 1.05 : 0.88; goal.az = i ? 0 : -0.35; goal.d = fitDist(s.w + (portrait ? 0.5 : 0.9), s.d) * (i ? 1.1 : 1.8); }
    goal.dmin = goal.d * 0.55; goal.dmax = goal.d * 1.45;
  }
  function layoutCamera() { const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight; if (!renderer) return; renderer.setSize(w, h, false); aspect = w / h; camera.aspect = aspect; camera.updateProjectionMatrix(); focusGoal(focus); }
  function placeCamera() { const k = pinHover ? 0 : 1 - Math.exp(-lastDt * 4.2); const ks = ["tx", "ty", "tz", "az", "el", "d"]; ks.forEach((p) => { cam[p] += (goal[p] - cam[p]) * k; if (Math.abs(goal[p] - cam[p]) < 0.0005) cam[p] = goal[p]; }); camMoving = ks.some((p) => cam[p] !== goal[p]); const ce = Math.cos(cam.el); camera.position.set(cam.tx + Math.sin(cam.az) * ce * cam.d, cam.ty + Math.sin(cam.el) * cam.d, cam.tz + Math.cos(cam.az) * ce * cam.d); camera.lookAt(cam.tx, cam.ty, cam.tz); }
  let lastDt = 0.016, pinHover = false, camMoving = true;

  /* ---------- foco y controles ---------- */
  function setFocus(i, silent) {
    focus = clamp(i, -1, N - 1); focusGoal(focus); if (!silent && reduced) Object.assign(cam, goal);
    const p = projects[focus]; ui.count.textContent = focus < 0 ? `Mesa de maquetas · ${pn(N)} proyectos` : `${pn(focus + 1)} / ${pn(N)} · ${p && (p.real || p.example) ? p.title : "Próximamente"}`;
    ui.dots.forEach((d, k) => d.classList.toggle("on", k === focus)); ui.prev.disabled = focus < 0; ui.next.disabled = focus >= N - 1;
    const pj = projects[focus], hasPlan = !!(pj && pj.plan); ui.go.hidden = !(focus === 0); ui.plan.hidden = !hasPlan; ui.plan.classList.toggle("mq-go", hasPlan && focus !== 0); ui.title.hidden = !hasPlan; if (hasPlan) { ui.title.querySelector("b").textContent = pn(focus + 1); ui.title.querySelector("span").textContent = pj.title + (pj.example ? " · ejemplo" : ""); } ui.all.hidden = focus < 0; over.dataset.f = String(focus);
  }
  const next = () => setFocus(focus + 1), prev = () => setFocus(focus - 1);
  function openBox(id) { const v = V[id] || views[0]; box.hidden = false; box.querySelector("img").src = v.src; box.querySelector("img").alt = v.alt || v.title || ""; box.querySelector("figcaption").textContent = v.title || v.alt || ""; box.querySelectorAll("[data-v]").forEach((b) => b.classList.toggle("on", b.dataset.v === id)); box.dataset.open = "1"; setTimeout(() => box.classList.add("is-in"), 10); }
  function closeBox() { box.classList.remove("is-in"); setTimeout(() => (box.hidden = true), 260); delete box.dataset.open; }

  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let drag = null;
  function pick(e) { const r = canvas.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(mouse, camera); const h = ray.intersectObjects(hits, false)[0]; return h ? h.object.userData.slot : -1; }
  function bindPointer() {
    canvas.addEventListener("pointerdown", (e) => { if (!active) return; drag = { x: e.clientX, y: e.clientY, moved: 0 }; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = "grabbing"; });
    canvas.addEventListener("pointermove", (e) => { if (!active) return; if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy); goal.az -= dx * 0.0055; goal.el = clamp(goal.el + dy * 0.004, 0.5, 1.4); } else { canvas.style.cursor = pick(e) >= 0 ? "pointer" : "grab"; } });
    const up = (e) => { if (!drag) return; const d = drag; drag = null; canvas.style.cursor = "grab"; if (d.moved < 7) { const s = pick(e); if (s >= 0 && s !== focus) setFocus(s); } };
    canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", () => (drag = null));
    canvas.addEventListener("wheel", (e) => { if (!active) return; e.preventDefault(); goal.d = clamp(goal.d * (1 + e.deltaY * 0.0012), goal.dmin || 2, goal.dmax || 20); }, { passive: false });
  }
  addEventListener("keydown", (e) => {
    if (!active || document.querySelector(".plano:not([hidden])")) return;
    if (box && !box.hidden) { if (e.key === "Escape") { e.stopImmediatePropagation(); closeBox(); } return; }
    if (["ArrowRight", "ArrowDown", "PageDown"].includes(e.key)) { e.preventDefault(); next(); } else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) { e.preventDefault(); prev(); } else if (e.key === "Home") setFocus(-1);
  }, true);

  /* ---------- interfaz ---------- */
  function buildUI() {
    host.insertAdjacentHTML("beforeend", `<div class="mq-tilt" aria-hidden="true"></div><div class="mq-grade" aria-hidden="true"></div><div class="mq-over"></div>
      <nav class="sr-only" aria-label="Trabajos">${projects.map((p, i) => p.real ? `<button type="button" data-enter="${p.id}">Entrar al proyecto ${pn(i + 1)}: ${esc(p.title)}</button>` : `<span>Proyecto ${pn(i + 1)}: próximamente</span>`).join("")}</nav>
      <div class="mq-cta"><button type="button" class="mq-ghost" data-all hidden>Ver la mesa</button><button type="button" class="mq-ghost" data-plan hidden>Explorar plano</button><button type="button" class="mq-go" data-go hidden>Entrar al proyecto ${ARROW}</button></div>
      <div class="fd-ui" role="group" aria-label="Proyectos"><button type="button" class="fd-btn" data-prev aria-label="Proyecto anterior">${BACK}</button>
        <div class="fd-prog"><span class="fd-count" aria-live="polite"></span><div class="fd-dots">${projects.map((p, i) => `<button type="button" data-f="${i}" aria-label="Proyecto ${pn(i + 1)}"></button>`).join("")}</div></div>
        <button type="button" class="fd-btn" data-next aria-label="Proyecto siguiente">${ARROW}</button></div>
      <div class="mq-title" hidden><b>01</b><span></span></div>
      <button type="button" class="mq-dn" data-dn aria-pressed="false"><span>Día</span></button>
      <p class="mq-hint">Arrastra para girar · rueda para acercar</p>
      <div class="mq-box" hidden role="dialog" aria-label="Renders del proyecto 01"><figure><img alt=""><figcaption></figcaption></figure><div class="mq-th">${views.map((v) => `<button type="button" data-v="${v.id}" aria-label="${esc(v.title || v.id)}"><img src="${v.src}" alt=""></button>`).join("")}</div><button type="button" class="mq-x" aria-label="Cerrar">×</button></div>`);
    over = host.querySelector(".mq-over"); box = host.querySelector(".mq-box"); const q = (s) => host.querySelector(s);
    Object.assign(ui, { count: q(".fd-count"), dots: [...host.querySelectorAll(".fd-dots button")], prev: q("[data-prev]"), next: q("[data-next]"), go: q("[data-go]"), plan: q("[data-plan]"), title: q(".mq-title"), all: q("[data-all]") });
    host.addEventListener("click", (e) => { const t = e.target; if (t.closest("[data-next]")) return next(); if (t.closest("[data-prev]")) return prev(); const f = t.closest("[data-f]"); if (f) return setFocus(+f.dataset.f); if (t.closest("[data-all]")) return setFocus(-1); if (t.closest("[data-go]")) return enterProject(projects[0].id); if (t.closest("[data-plan]")) return openPlan(projects[focus].id); const dn = t.closest("[data-dn]"); if (dn) { nightGoal = nightGoal ? 0 : 1; dn.setAttribute("aria-pressed", String(!!nightGoal)); dn.firstElementChild.textContent = nightGoal ? "Noche" : "Día"; return; } const en = t.closest("[data-enter]"); if (en) return enterProject(en.dataset.enter); const v = t.closest("[data-v]"); if (v) return openBox(v.dataset.v); if (t.closest(".mq-x") || t === box) closeBox(); });
  }

  /* ---------- bucle ---------- */
  const tmp = new THREE.Vector3();
  function project(l) { l.obj3.getWorldPosition(tmp); tmp.y += l.dy || 0; tmp.project(camera); const w = host.clientWidth, h = host.clientHeight; const vis = tmp.z < 1; l.el.style.transform = `translate(${Math.round(((tmp.x + 1) / 2) * w)}px, ${Math.round(((1 - tmp.y) / 2) * h)}px) translate(-50%, -50%)`; l.el.style.visibility = vis ? "visible" : "hidden"; }
  function loop(now) {
    raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016); lastT = now; lastDt = dt; tBuild += dt;
    anim.forEach((m) => { const g = m.userData.g, k = reduced ? 1 : (g.over ? back : ease)((tBuild - g.delay) / g.dur); m.scale.y = Math.max(0.0001, g.h * k); });
    if (kitAnim) { pieces.forEach((p) => { const k = reduced ? 1 : ease((tBuild - p.delay) / 0.75); p.g.visible = k > 0.001 || reduced; p.g.position.z = (1 - k) * 9; }); wallsM.forEach((w) => { const k = reduced ? 1 : ease((tBuild - w.delay) / 0.9); const sz = Math.max(0.0001, SQ * k); w.m.scale.z = sz; w.m.position.z = w.pz + w.mz * (1 - sz); }); }
    if (city) { const n = city.update(dt, tBuild, nightGoal, focus, camera.position); applyNight(n); }
    placeCamera(); if (kit) { const ux = Math.sin(cam.az), uz = Math.cos(cam.az); cutPlane.normal.set(-ux, 0, -uz); cutPlane.constant = modelR * 0.2 + ux * modelC.x + uz * modelC.z; }
    labels.forEach(project); pins.forEach(project); renderer.render(scene, camera);
  }
  const bgDay = new THREE.Color(0x241c15), bgNight = new THREE.Color(0x090b12), tmpC = new THREE.Color();
  function applyNight(n) { nightNow = n; sunL.intensity = 2.3 - 2.18 * n; sunL.color.set(n > 0.5 ? 0x9bb3ff : 0xffe2bd); hemiL.intensity = 0.55 - 0.47 * n; fillL.intensity = 0.45 - 0.3 * n; scene.environmentIntensity = 0.75 - 0.68 * n; renderer.toneMappingExposure = 1.5 - 0.6 * n; scene.background = tmpC.copy(bgDay).lerp(bgNight, n);
    kitLightList.forEach(([l, b]) => (l.intensity = b * (1 + n * 3.2))); }
  function show(el, on) { el.style.opacity = on ? 1 : 0; el.style.pointerEvents = on ? "auto" : "none"; }
  setInterval(() => { if (!active) return; labels.forEach((l) => l.el.classList.toggle("dim", focus >= 0 && !l.el.classList.contains("mq-title") && focus !== labels.indexOf(l) + 1 && false)); pins.forEach((p) => show(p.el, focus === 0 && tBuild > 3.4 && !camMoving));  }, 120);

  /* ---------- arranque ---------- */
  host.innerHTML = ""; initGL();
  if (!glOK) { host.innerHTML = `<div class="bk3d-fallback"><p>Tu navegador no puede mostrar la mesa de maquetas en 3D.</p><ul>${projects.map((p, i) => `<li>${p.real ? `<button type="button" class="btn btn--solid" data-enter="${p.id}">Proyecto ${pn(i + 1)} · ${esc(p.title)}</button>` : `Proyecto ${pn(i + 1)} · Próximamente`}</li>`).join("")}</ul></div>`; host.addEventListener("click", (e) => { const en = e.target.closest("[data-enter]"); if (en) enterProject(en.dataset.enter); }); return { enter() {}, leave() {} }; }
  buildUI(); bindPointer(); buildScene(); new ResizeObserver(layoutCamera).observe(host);
  mq.addEventListener("change", () => { portrait = mq.matches; buildScene(); layoutCamera(); Object.assign(cam, goal); });
  return {
    enter() {
      active = true; tBuild = 0; focus = -1; focusGoal(-1); Object.assign(cam, goal, { d: goal.d * 1.55, az: goal.az + 0.5, el: goal.el + 0.25 }); setFocus(-1, true); closeBox(); box.hidden = true;
      lastT = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); clearTimeout(tourTimer); tourTimer = setTimeout(() => active && focus === -1 && setFocus(0), reduced ? 100 : 2600);
    },
    leave() { active = false; clearTimeout(tourTimer); cancelAnimationFrame(raf); },
  };
}
