/* Escenario de render de la Casa Ejemplo (fuera de línea): casa + jardín + luces, y todos los modos de foto.
   window.frame(u,N) fotograma del recorrido · still(pose,N) primer plano · shot(planta,estancia,"day"|"night",N) estancia del plano
   maqueta("g"|"u","day"|"set"|"night",N) casa sin techo · cocina(acabado,N) · obra(fase 0–6,N) salón en obra.  Página: dev/recorrido.html?w=&h=&sm= */
import * as THREE from "three";
import { buildHouse, rboxGeo, leafGeo } from "../casa3d.js";
import { HOUSE, ROOM_CAMS } from "../plano.js";
import { poseAt, KEYS, ACABADOS, maquetaPose, obraPose } from "../recorrido.js";
import { createFoto, skyDir, skyDome, halton } from "./foto.js";
const P = new URLSearchParams(location.search), W = +P.get("w") || 1600, H = +P.get("h") || 900;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(W, H); document.body.append(renderer.domElement);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.AgXToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const foto = createFoto(renderer, W, H), scene = new THREE.Scene(), house = buildHouse(HOUSE); scene.add(house.root);

/* ---- exterior: cielo, césped, setos, árboles y casas vecinas, para lo que se ve por las ventanas ---- */
const dome = skyDome(0x6f9fcf, 0xeef0ea, 0x8c8a74); scene.add(dome);
const cv = (N, f) => { const c = document.createElement("canvas"); c.width = c.height = N; f(c.getContext("2d"), N); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; };
const grassT = cv(512, (g, N) => { g.fillStyle = "#7f8f55"; g.fillRect(0, 0, N, N); for (let i = 0; i < 26000; i++) { const t = Math.random(); g.fillStyle = `rgba(${90 + t * 70},${106 + t * 60},${52 + t * 36},.5)`; g.fillRect(Math.random() * N, Math.random() * N, 1.2, 3); } }); grassT.repeat.set(60, 60);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ map: grassT, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.07; ground.receiveShadow = true; scene.add(ground);
const stoneM = new THREE.MeshStandardMaterial({ color: 0xd6ccb8, roughness: 0.9 }); for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.7 + (i % 2) * 0.15, 0.06, 0.9), stoneM); s.position.set(-0.4 - i * 1.05, -0.04, 6.0 + ((i * 37) % 5 - 2) * 0.04); s.rotation.y = ((i * 13) % 7 - 3) * 0.02; s.receiveShadow = true; s.castShadow = true; scene.add(s); }
const barkM = new THREE.MeshStandardMaterial({ color: 0x6b5442, roughness: 1 });
let sd = 3; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
/* nube de hojas: miles de hojas sueltas sobre y dentro de un volumen; cada una con su tono */
const leafMat = new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), leafG = leafGeo(1, 0.55, 0.6, 2, 4);
function leaves(n, place, size, tones) { const im = new THREE.InstancedMesh(leafG, leafMat, n), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const p = place(i), k = size * (0.7 + R() * 0.7); e.set(R() * 6.28, R() * 6.28, R() * 6.28); q.setFromEuler(e); M4.compose(p, q, new THREE.Vector3(k, k, k)); im.setMatrixAt(i, M4); c.set(tones[Math.floor(R() * tones.length)]).multiplyScalar(0.8 + R() * 0.4); im.setColorAt(i, c); }
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im; }
const GREEN = [0x6f8a48, 0x5d7a3c, 0x83994f, 0x4c6a35], OLIVE = [0x8c9a72, 0x77875c, 0xa2ab86, 0x66774f];
const ball = (c, r, sy = 1) => { const u = R() * 2 - 1, a = R() * 6.283, s = Math.sqrt(1 - u * u), d = r * (0.72 + 0.32 * Math.sqrt(R())); return new THREE.Vector3(c.x + Math.cos(a) * s * d, c.y + u * d * sy, c.z + Math.sin(a) * s * d); };
const limb = (a, b, r0, r1) => { const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, d.length(), 10), barkM); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.castShadow = m.receiveShadow = true; scene.add(m); };
const tree = (x, z, s, tones = GREEN) => { const top = new THREE.Vector3(x + (R() - 0.5) * 0.4, 1.7 * s, z + (R() - 0.5) * 0.4); limb(new THREE.Vector3(x, -0.1, z), top, 0.17 * s, 0.11 * s);
  const cl = Array.from({ length: 9 }, () => ({ c: new THREE.Vector3(x + (R() - 0.5) * 2.5 * s, (2.5 + R() * 1.7) * s, z + (R() - 0.5) * 2.5 * s), r: (0.62 + R() * 0.4) * s })); cl.forEach((k) => limb(top, k.c, 0.07 * s, 0.02 * s));
  leaves(Math.round(5200 * Math.min(1.3, s)), (i) => { const k = cl[i % 9]; return ball(k.c, k.r, 0.8); }, 0.13 * s, tones); };
const cypress = (x, z, h) => { limb(new THREE.Vector3(x, -0.1, z), new THREE.Vector3(x, h * 0.5, z), 0.12, 0.05); leaves(Math.round(h * 900), () => { const t = R(), r = 0.62 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88))), 0.8) * (h / 7), a = R() * 6.283, d = r * (0.75 + R() * 0.3); return new THREE.Vector3(x + Math.cos(a) * d, 0.25 + t * h, z + Math.sin(a) * d); }, 0.17, [0x44603a, 0x385230, 0x526d42]); };
[[-5.5, 2.2, 1.3], [-13, 14, 1.2], [3, 15, 1.2], [9, 16.5, 1.4], [18.5, 4, 1.3], [20, 12, 1.0], [8, -5, 1.2], [-3, -6, 1.4], [16, -4.5, 1.1], [24, 7, 1.5], [12, 24, 1.6], [30, 1, 1.7], [29, 17, 1.8], [2, 25, 1.6], [-14, -10, 1.7], [22, 24, 1.7], [0, -14, 1.6], [13, -14, 1.7], [26, -9, 1.6]].forEach(([x, z, s], i) => tree(x, z, s, i % 3 === 1 ? OLIVE : GREEN));
[[-4.4, -2.2, 7], [-5.8, -2.6, 6.2], [21.5, -1, 7.4], [22.6, 0.6, 6.4], [17.5, 17, 7], [5.2, 18.5, 6.6], [-8.5, 17.5, 7.2], [33, 9, 8], [34, 12, 7], [-18, 4, 8], [-19, 8, 7]].forEach(([x, z, h]) => cypress(x, z, h));
/* colinas al fondo */
[[60, -30, 34, 9], [75, 20, 40, 11], [20, 80, 46, 10], [-40, 70, 40, 9], [-70, -20, 44, 12], [0, -80, 50, 11], [50, 60, 36, 8]].forEach(([x, z, r, h]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.MeshStandardMaterial({ color: 0x8c9a78, roughness: 1 })); m.scale.set(r, h, r); m.position.set(x, -2, z); scene.add(m); });
/* césped con briznas donde pasa la cámara */
{ const g = new THREE.PlaneGeometry(0.012, 0.09, 1, 2); g.translate(0, 0.04, 0); const n = 90000, im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }), n), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const left = i < n * 0.6; let x, z; do { x = left ? -13 + R() * 12.4 : 14.7 + R() * 5; z = left ? -1 + R() * 14.5 : -2 + R() * 18; } while (left && z > 5.45 && z < 6.55 && x > -9.6); const k = 0.7 + R() * 0.9; e.set((R() - 0.5) * 0.9, R() * 6.28, (R() - 0.5) * 0.9); q.setFromEuler(e); M4.compose(new THREE.Vector3(x, -0.07, z), q, new THREE.Vector3(k, k, k)); im.setMatrixAt(i, M4); c.setHSL(0.21 + R() * 0.06, 0.34 + R() * 0.14, 0.3 + R() * 0.16); im.setColorAt(i, c); }
  im.receiveShadow = true; im.frustumCulled = false; scene.add(im); }

/* ---- paisajismo y fachada con detalle ---- */
const leafTex = cv(512, (g, N) => { g.fillStyle = "#4f6e35"; g.fillRect(0, 0, N, N); for (let i = 0; i < 9000; i++) { const t = Math.random(); g.fillStyle = `rgba(${60 + t * 70},${90 + t * 70},${35 + t * 30},.7)`; g.beginPath(); g.ellipse(Math.random() * N, Math.random() * N, 3 + Math.random() * 3, 1.5 + Math.random() * 2, Math.random() * 3, 0, 7); g.fill(); } }); leafTex.repeat.set(2, 2);
const boxM = new THREE.MeshStandardMaterial({ map: leafTex, roughness: 0.9, bumpMap: leafTex, bumpScale: 2 });
const hedge = (x, z, w, d) => { w = Math.max(w, 0.7); d = Math.max(d, 0.7); const m = new THREE.Mesh(rboxGeo(w - 0.06, 1.0, d - 0.06, 0.2, 1 / 1.2), boxM); m.position.set(x, 0.47, z); m.castShadow = m.receiveShadow = true; scene.add(m);
  leaves(Math.round((w * d + (w + d) * 2) * 420), () => { const f = R() * (w * d + (w + d) * 2), hy = R() * 1.02; if (f < w * d) return new THREE.Vector3(x + (R() - 0.5) * w, 0.98 + R() * 0.05, z + (R() - 0.5) * d); if (f < w * d + w * 2) return new THREE.Vector3(x + (R() - 0.5) * w, hy, z + (R() < 0.5 ? -1 : 1) * d / 2); return new THREE.Vector3(x + (R() < 0.5 ? -1 : 1) * w / 2, hy, z + (R() - 0.5) * d); }, 0.055, GREEN); };
const gravel = cv(512, (g, N) => { g.fillStyle = "#cfc5b1"; g.fillRect(0, 0, N, N); for (let i = 0; i < 20000; i++) { const t = 150 + Math.random() * 100; g.fillStyle = `rgb(${t},${t - 8},${t - 22})`; g.fillRect(Math.random() * N, Math.random() * N, 2, 2); } }); gravel.repeat.set(10, 10);
const gm = new THREE.MeshStandardMaterial({ map: gravel, roughness: 1 }), band = (x, z, w, d) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, d), gm); b.rotation.x = -Math.PI / 2; b.position.set(x, -0.055, z); b.receiveShadow = true; scene.add(b); };
band(5.7, 0.05, 11.4, 1.1); band(-0.05, 4.8, 1.1, 8.4);
const stone = new THREE.MeshStandardMaterial({ color: 0x9d968b, roughness: 0.85 }), X0 = 0.6, X1 = 10.8, Z0 = 0.6, Z1 = 9.0;
[[X0 - 0.09, (Z0 + Z1) / 2, 0.04, Z1 - Z0 + 0.2], [(X0 + X1) / 2, Z0 - 0.09, X1 - X0 + 0.2, 0.04], [(X0 + X1) / 2, Z1 + 0.09, X1 - X0 + 0.2, 0.04]].forEach(([x, z, w, d]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.32, d), stone); b.position.set(x, 0.1, z); b.castShadow = b.receiveShadow = true; scene.add(b); });
/* alféizares de piedra bajo cada ventana exterior */
house.windows.forEach((w) => { const by = w.lv === "u" ? 2.8 : 0; const ext = w.ax === "x" ? (Math.abs(w.line - Z0) < 0.01 ? -1 : Math.abs(w.line - Z1) < 0.01 ? 1 : 0) : (Math.abs(w.line - X0) < 0.01 ? -1 : Math.abs(w.line - X1) < 0.01 ? 1 : 0); if (!ext) return;
  const s = new THREE.Mesh(rboxGeo(w.ax === "x" ? w.len + 0.16 : 0.2, 0.05, w.ax === "x" ? 0.2 : w.len + 0.16, 0.01, 1), stone); s.position.set(w.ax === "x" ? w.mid : w.line + ext * 0.1, by + 0.88, w.ax === "x" ? w.line + ext * 0.1 : w.mid); s.castShadow = s.receiveShadow = true; scene.add(s); });
/* puerta principal de roble abierta hacia dentro, con marco y aplique */
{ const oak = house.mats.oak, dark = new THREE.MeshStandardMaterial({ color: 0x2b2724, roughness: 0.45, metalness: 0.4 });
  const pv = new THREE.Group(); pv.position.set(0.67, 0, 5.4); pv.rotation.y = 1.5; scene.add(pv); const leaf = new THREE.Mesh(rboxGeo(0.05, 2.08, 1.18, 0.01), oak); leaf.position.set(0.0, 1.04, 0.59); leaf.castShadow = leaf.receiveShadow = true; pv.add(leaf);
  for (let i = 0; i < 5; i++) { const g = new THREE.Mesh(new THREE.BoxGeometry(0.006, 1.9, 0.01), dark); g.position.set(-0.027, 1.04, 0.2 + i * 0.2); pv.add(g); }
  const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 12), dark); hd.position.set(-0.07, 1.05, 1.05); pv.add(hd);
  [[0.53, 5.36, 0.07, 2.2, 0.1], [0.53, 6.64, 0.07, 2.2, 0.1]].forEach(([x, z, w, hh, d]) => { const f = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), dark); f.position.set(x, hh / 2, z); scene.add(f); }); const lt = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 1.38), dark); lt.position.set(0.53, 2.14, 6.0); scene.add(lt);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.28, 24), dark); lamp.position.set(0.5, 2.0, 6.95); lamp.castShadow = true; scene.add(lamp);
  const mat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.015, 1.0), new THREE.MeshStandardMaterial({ color: 0x6d5a44, roughness: 1 })); mat.position.set(0.2, -0.02, 6.0); scene.add(mat);
  [[0.25, 4.9], [0.25, 7.1]].forEach(([x, z]) => { const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.6, 32), new THREE.MeshStandardMaterial({ color: 0xa8604a, roughness: 0.9 })); pot.position.set(x - 0.3, 0.3, z); pot.castShadow = pot.receiveShadow = true; scene.add(pot);
    const o = new THREE.Vector3(x - 0.3, 0.95, z), core = new THREE.Mesh(new THREE.SphereGeometry(0.28, 32, 20), boxM); core.position.copy(o); core.castShadow = true; scene.add(core); leaves(1500, () => ball(o, 0.34), 0.05, OLIVE); }); }

hedge(7.5, 12.6, 16, 0.6); hedge(-2.2, 1.8, 0.6, 4.2); hedge(-2.2, 10.4, 0.6, 4.2); hedge(17.3, 6, 0.6, 12);
/* contraventanas de madera en la fachada de entrada y buganvilla junto a la puerta */
house.windows.filter((w) => w.ax === "z" && Math.abs(w.line - X0) < 0.01).forEach((w) => [-1, 1].forEach((k) => { const by = w.lv === "u" ? 2.8 : 0, z = w.mid + k * (w.len / 2 + 0.24), g = new THREE.Mesh(rboxGeo(0.04, 1.24, 0.46, 0.008), house.mats.oak); g.position.set(X0 - 0.1, by + 1.5, z); g.castShadow = g.receiveShadow = true; scene.add(g);
  for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.38), house.mats.oak); s.position.set(X0 - 0.125, by + 1.0 + i * 0.09, z); s.rotation.z = 0.5; s.castShadow = true; scene.add(s); } }));
{ const path = new THREE.CatmullRomCurve3([[0.38, 0, 7.75], [0.42, 1.1, 7.6], [0.4, 2.2, 7.35], [0.42, 2.75, 6.5], [0.42, 2.95, 5.3], [0.42, 3.3, 4.3]].map((p) => new THREE.Vector3(...p))); const tb = new THREE.Mesh(new THREE.TubeGeometry(path, 60, 0.03, 8), barkM); tb.castShadow = true; scene.add(tb);
  const at = (w) => () => { const t = Math.pow(R(), 0.8), p = path.getPoint(0.12 + t * 0.88), r = w * (0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.7))); return new THREE.Vector3(Math.min(0.5, p.x - R() * 0.2), p.y + (R() - 0.5) * r * 2, p.z + (R() - 0.5) * r * 2); };
  leaves(3400, at(0.42), 0.075, GREEN); leaves(2600, at(0.46), 0.06, [0xc9527a, 0xd9688f, 0xb5446c, 0xe08aa4]); }

/* ---- luces ---- */
const sun = new THREE.DirectionalLight(0xfff0d6, 3.2); sun.castShadow = true; sun.shadow.mapSize.set(+P.get("sm") || 2048, +P.get("sm") || 2048); Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 90 }); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.02; sun.shadow.radius = 1; scene.add(sun, sun.target);
const sky = new THREE.DirectionalLight(0xbcd3ec, 1.6); sky.castShadow = true; sky.shadow.mapSize.set(2048, 2048); Object.assign(sky.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 90 }); sky.shadow.bias = -0.0004; sky.shadow.normalBias = 0.03; scene.add(sky, sky.target);
const bounce = new THREE.PointLight(0xffe6c8, 2, 0, 2); bounce.castShadow = true; bounce.shadow.mapSize.set(512, 512); bounce.shadow.bias = -0.002; bounce.shadow.radius = 2; scene.add(bounce);
const hemi = new THREE.HemisphereLight(0xdfe9f2, 0x9a8a72, 0.18); scene.add(hemi);
const lamps = []; for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffc27a, 0, 0, 2); l.castShadow = true; l.shadow.mapSize.set(512, 512); l.shadow.bias = -0.003; l.shadow.radius = 2; scene.add(l); lamps.push(l); }
const pm = new THREE.PMREMGenerator(renderer); const envS = new THREE.Scene(); envS.add(skyDome(0x6f9fcf, 0xeef0ea, 0x8c8a74)); const envTex = pm.fromScene(envS, 0.02).texture;
const cam = new THREE.PerspectiveCamera(50, W / H, 0.05, 300);



/* ---------- poses y visibilidad ---------- */
const sunBase = new THREE.Vector3(-0.62, 0.42, 0.66).normalize();     // sol bajo de tarde, entra por el suroeste
const IN = { x0: 0.8, x1: 10.6, z0: 0.8, z1: 8.8 };                     // interior de la casa
const roof0 = house.roof.position.y, G = house.levels.g, U = house.levels.u, ceilOf = (lv) => { const o = []; lv.traverse((c) => (c.name === "ceil" || c.name === "viga") && o.push(c)); return o; }, upCeil = ceilOf(U), loCeil = ceilOf(G);
function setPose(pp) { cam.fov = pp.f; cam.updateProjectionMatrix(); cam.position.set(...pp.p); cam.lookAt(...pp.t); }
function setLift(u) { const L = Math.max(0, Math.min(1, (u - (KEYS.length - 2.7)) / 1.5)), e = L * L * (3 - 2 * L); house.roof.position.y = roof0 + e * 9; house.roof.visible = e < 0.98; upCeil.forEach((c) => (c.visible = e < 0.3)); }

/* ---------- rebote real del sol: se lanzan rayos desde el sol, y donde tocan dentro de la casa nace una luz con el color de esa superficie ---------- */
const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
function sunBounces(dir, by) {
  const ms = []; house.root.traverse((o) => { if (o.isMesh && o.material !== house.mats.glass && o.material !== house.mats.sheer && shown(o)) ms.push(o); }); house.root.updateMatrixWorld(true);
  const rc = new THREE.Raycaster(), out = [], n = 900, d = dir.clone().negate();
  for (let i = 0; i < n; i++) { const p = new THREE.Vector3(IN.x0 + (IN.x1 - IN.x0) * halton(i + 1, 2), by + 0.05, IN.z0 + (IN.z1 - IN.z0) * halton(i + 1, 3)); rc.set(p.clone().addScaledVector(dir, 30), d); rc.far = 40; const h = rc.intersectObjects(ms, false)[0]; if (!h) continue;
    const q = h.point; if (q.y < by - 0.1 || q.y > by + 2.5 || q.x < IN.x0 - 0.1 || q.x > IN.x1 + 0.1 || q.z < IN.z0 - 0.1 || q.z > IN.z1 + 0.1) continue;
    const nn = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (nn.dot(dir) < 0) nn.negate(); const m = h.object.material, c = m.color.clone(); if (m === house.mats.floor || m === house.mats.oak || m === house.mats.front) c.multiply(new THREE.Color(0xb98f60)); out.push({ p: q.clone().addScaledVector(nn, 0.45), c }); }
  return { list: out, flux: (dir.y * (IN.x1 - IN.x0) * (IN.z1 - IN.z0) * out.length) / n };
}
const vpl = new THREE.PointLight(0xffffff, 0, 0, 2); vpl.castShadow = true; vpl.shadow.mapSize.set(512, 512); vpl.shadow.bias = -0.002; vpl.shadow.radius = 3; scene.add(vpl);
const SUN = { day: { dir: sunBase, c: 0xffdcae, i: 4.2, sky: 2.0, skyc: 0xd5dfe8, a: 0x6f9ccb, b: 0xf7ead4 }, set: { dir: new THREE.Vector3(-0.78, 0.25, 0.57).normalize(), c: 0xffa866, i: 3.2, sky: 0.9, skyc: 0xb9b4cf, a: 0x5a6c9c, b: 0xf6bd92 }, night: { dir: new THREE.Vector3(0.4, 0.7, -0.5).normalize(), c: 0x8fa6d8, i: 0.22, sky: 0.16, skyc: 0x4a5f95, a: 0x0a1226, b: 0x24304d } };
const cache = new Map();
/* by = suelo de la planta que se ve · when = day | set | night · lampsK = intensidad de las lámparas · only = lista de lámparas */
async function shoot(N, opt, { by = 0, when = "day", lampsK = 0, only = null, key = "", mid = [7, 5] } = {}) {
  const S = SUN[when], night = when === "night", ck = `${by}|${when}|${key}`; if (!cache.has(ck)) cache.set(ck, sunBounces(S.dir, by)); const B = cache.get(ck);
  const on = only || house.lights.filter((l) => l.lv === (by ? "u" : "g")), nl = Math.min(4, on.length);
  scene.environment = envTex; scene.environmentIntensity = night ? 0.03 : when === "set" ? 0.2 : 0.3; house.mats.glow.emissiveIntensity = lampsK ? 5 : 0.3; hemi.intensity = night ? 0.04 : 0.14; hemi.color.set(night ? 0x34466e : 0xeeeae2); hemi.groundColor.set(0xa98c68);
  const D = dome.material.uniforms; D.a.value.set(S.a); D.b.value.set(S.b); D.c.value.set(night ? 0x0b0d0e : 0x857f69);
  lamps.forEach((l, i) => { l.visible = lampsK > 0 && i < nl; });
  return foto.render(scene, cam, N, (i) => {
    const j = new THREE.Vector3(halton(i + 1, 5) - 0.5, halton(i + 1, 7) - 0.5, halton(i + 1, 11) - 0.5).multiplyScalar(0.035), [cx, cz] = mid;
    sun.intensity = S.i; sun.color.set(S.c); sun.position.set(cx, 0, cz).addScaledVector(S.dir.clone().add(j).normalize(), 40); sun.target.position.set(cx, 0, cz);
    sky.position.set(cx, 0, cz).addScaledVector(skyDir(i), 40); sky.target.position.set(cx, 0, cz); sky.intensity = S.sky; sky.color.set(S.skyc);
    bounce.position.set(IN.x0 + (IN.x1 - IN.x0) * halton(i + 3, 2), by + 0.5 + halton(i + 3, 5) * 1.6, IN.z0 + (IN.z1 - IN.z0) * halton(i + 3, 3)); bounce.intensity = night ? 0.5 : when === "set" ? 1.6 : 4.2; bounce.color.set(night ? 0xffcf9a : 0xfff0dc);
    const b = B.list.length && B.list[Math.floor(halton(i + 1, 3) * B.list.length)]; if (b) { vpl.position.copy(b.p); vpl.color.copy(b.c).multiply(new THREE.Color(S.c)); vpl.intensity = (S.i * B.flux) / 6.28; } else vpl.intensity = 0;
    lamps.forEach((l, k) => { if (!l.visible) return; const L = on[(i * nl + k) % on.length], ly = L.lv === "u" ? 2.8 : 0; l.position.set(L.x + j.x * 3, ly + L.y - 0.1 + j.y * 2, L.z + j.z * 3); l.intensity = ((L.kind === "pend" ? 5 : L.kind === "floor" ? 4 : 3) * lampsK * on.length) / nl; });
  }, opt);
}
const png = () => renderer.domElement.toDataURL("image/png");
window.frame = async (u, N = 8, opt = {}) => { setLift(u); setPose(poseAt(u, H > W)); const r = await shoot(N, opt); return { e: r.exposure, l: r.lum, img: opt.noimg ? "" : renderer.domElement.toDataURL("image/jpeg", 0.93) }; };
window.still = async (pose, N = 48, opt = {}) => { setLift(0); setPose(pose); const r = await shoot(N, { key: 0.22, ...opt }); return { e: r.exposure, img: png() }; };

/* estancia del plano, de día o de noche */
window.shot = async (lv, id, when, N = 48) => { setLift(0); const by = lv === "u" ? 2.8 : 0, c = ROOM_CAMS[id], k = 1 / 50, night = when === "night"; setPose({ p: [c.p[0] * k, by + 1.42, c.p[1] * k], t: [c.t[0] * k, by + 1.12, c.t[1] * k], f: c.fov * 0.8 });
  const mine = house.lights.filter((l) => l.lv === lv && l.room === id); await shoot(N, { key: night ? 0.12 : 0.22, minE: 0.4, maxE: 14 }, { by, when, lampsK: night && mine.length ? 1 : 0, only: mine }); return png(); };

/* la casa sin techo, vista desde arriba: planta g | u */
window.maqueta = async (lv, when, N = 64) => { const g = lv === "g"; setLift(0); house.roof.visible = false; U.visible = !g; (g ? loCeil : upCeil).forEach((c) => (c.visible = false)); setPose(maquetaPose(lv, H > W));
  await shoot(N, { key: when === "night" ? 0.1 : when === "set" ? 0.17 : 0.22, minE: 0.3, maxE: 14 }, { by: g ? 0 : 2.8, when, lampsK: when === "night" ? 1.1 : when === "set" ? 0.5 : 0, key: "sin techo" }); house.roof.visible = U.visible = true; loCeil.concat(upCeil).forEach((c) => (c.visible = true)); return png(); };

/* la cocina en otros acabados */
window.cocina = async (k, N = 96) => { const F = ACABADOS[k], M = house.mats, keep = ["front", "top", "shade", "seat"].map((n) => [n, M[n].color.getHex(), M[n].map, M[n].roughness, M[n].normalMap]); setLift(0);
  for (const [n, v] of Object.entries(F.mat)) { M[n].color.set(v.c); if (v.liso) { M[n].map = M[n].normalMap = null; } if (v.r) M[n].roughness = v.r; M[n].needsUpdate = true; }
  setPose(poseAt(KEYS.findIndex((q) => q.stop === "cocina"), H > W)); await shoot(N, { key: 0.22 }, { key: "cocina" + k }); const o = png(); keep.forEach(([n, c, m, r, nm]) => { M[n].color.set(c); M[n].map = m; M[n].roughness = r; M[n].normalMap = nm; M[n].needsUpdate = true; }); return o; };

/* la obra del salón, fase a fase, siempre desde el mismo punto */
const brickT = cv(1024, (g, N) => { g.fillStyle = "#b9ab9a"; g.fillRect(0, 0, N, N); const bw = N / 4, bh = N / 10; for (let y = 0; y < 10; y++) for (let x = -1; x < 5; x++) { const t = R(); g.fillStyle = `rgb(${176 + t * 30},${104 + t * 26},${74 + t * 22})`; const X = x * bw + (y % 2) * bw / 2; g.fillRect(X + 5, y * bh + 5, bw - 10, bh - 10); for (let k = 0; k < 7; k++) { g.fillStyle = "rgba(90,48,32,.18)"; g.fillRect(X + 5, y * bh + 10 + k * (bh - 20) / 7, bw - 10, 4); } } for (let i = 0; i < 16000; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "70,50,40" : "235,220,200"},.12)`; g.fillRect(R() * N, R() * N, 3, 3); } }); 
const concT = cv(1024, (g, N) => { g.fillStyle = "#b5afa6"; g.fillRect(0, 0, N, N); for (let i = 0; i < 420; i++) { const r = 40 + R() * 160; const q = g.createRadialGradient(0, 0, 0, 0, 0, r); const v = R() < 0.5 ? "255,250,240" : "90,80,70"; q.addColorStop(0, `rgba(${v},.07)`); q.addColorStop(1, `rgba(${v},0)`); g.save(); g.translate(R() * N, R() * N); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); } for (let i = 0; i < 24000; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "60,54,48" : "240,235,225"},.10)`; g.fillRect(R() * N, R() * N, 2, 2); } });
const brickM = new THREE.MeshStandardMaterial({ map: brickT, bumpMap: brickT, bumpScale: 3, roughness: 0.95 }), concM = new THREE.MeshStandardMaterial({ map: concT, roughness: 0.92 });
const lineM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: "varying vec3 n; varying float z; void main(){ vec4 p = vec4(position,1.); mat4 m = modelViewMatrix;\n#ifdef USE_INSTANCING\n m = m * instanceMatrix;\n#endif\n vec4 q = m * p; n = normalize(mat3(m) * normal); z = -q.z; gl_Position = projectionMatrix * q; }", fragmentShader: "varying vec3 n; varying float z; void main(){ vec3 k = normalize(n); if(!gl_FrontFacing) k = -k; gl_FragColor = vec4(k, z); }" });
const rtN = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const inkM = new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: rtN.texture }, px: { value: new THREE.Vector2(1 / W, 1 / H) } }, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy,0.,1.); }",
  fragmentShader: "uniform sampler2D t; uniform vec2 px; varying vec2 v; void main(){ float w = 1.5; vec4 c = texture2D(t, v), a = texture2D(t, v+vec2(px.x*w,0.)), b = texture2D(t, v-vec2(px.x*w,0.)), d = texture2D(t, v+vec2(0.,px.y*w)), e = texture2D(t, v-vec2(0.,px.y*w)); float zz = abs(a.a+b.a-2.*c.a)+abs(d.a+e.a-2.*c.a); float dn = length(a.rgb-b.rgb)+length(d.rgb-e.rgb); float k = max(smoothstep(.012,.03, zz/max(.3,c.a)), smoothstep(.45,.9,dn)*.8); vec3 paper = vec3(.937,.91,.863), ink = vec3(.165,.141,.125); gl_FragColor = vec4(mix(paper, ink, k*.85), 1.); }" });
const qS = new THREE.Scene(); { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), inkM); q.frustumCulled = false; qS.add(q); }
window.obra = async (fase, N = 96) => { const M = house.mats, all = []; house.root.traverse((o) => o.isMesh && all.push([o, o.visible, o.material])); setLift(0); setPose(obraPose(H > W));
  const furn = new Set(); Object.values(house.rooms.g).forEach((g) => g.traverse((o) => furn.add(o))); const soft = new Set([M.boucle, M.linen, M.terra, M.teal, M.seat, M.sheer, M.rug, M.plant, M.plant2, M.pot, M.ceram, M.clay, M.white, ...M.book, ...M.art]), stairs = new Set(); house.rooms.g.escalera.traverse((o) => stairs.add(o));
  all.forEach(([o, v, m]) => { const viga = o.name === "viga", f = furn.has(o) && !viga && !stairs.has(o); if (fase === 0) { if (m === M.glass || m === M.sheer) o.visible = false; return; }
    if (fase <= 1) { if (viga || m === M.frame || m === M.glass) o.visible = false; if (m === M.wall || m === M.outer) o.material = brickM; if (m === M.ceil || m === M.oak && stairs.has(o)) o.material = concM; }
    if (fase <= 2 && (m === M.floor || m === M.tile)) o.material = concM;
    if (fase <= 3 && f) o.visible = false; if (fase === 4 && f && soft.has(m)) o.visible = false; if (fase <= 4 && m === M.sheer) o.visible = false; });
  const restore = () => all.forEach(([o, v, m]) => { o.visible = v; o.material = m; });
  if (fase === 0) { scene.overrideMaterial = lineM; const bg = [...scene.children].filter((o) => o !== house.root && !o.isLight); bg.forEach((o) => (o.visible = false)); renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(rtN); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam); scene.overrideMaterial = null; renderer.setRenderTarget(null); const o = renderer.outputColorSpace; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.render(qS, cam); const im = png(); renderer.outputColorSpace = o; renderer.toneMapping = THREE.AgXToneMapping; bg.forEach((x) => (x.visible = true)); restore(); return im; }
  const last = fase === 6; await shoot(N, { key: last ? 0.17 : 0.22, exposure: 0 }, { key: "obra" + fase, when: last ? "set" : "day", lampsK: last ? 0.8 : 0, only: house.lights.filter((l) => l.lv === "g" && (l.room === "salon" || l.room === "cocina")) }); restore(); return png(); };
/* ---------- volcado a Blender (dev/blender/noa.py): mallas unidas por material y etiqueta, con texturas y luces ---------- */
window.volcado = async () => {
  setLift(0); scene.updateMatrixWorld(true); const M = house.mats, name = new Map(Object.entries(M).flatMap(([k, v]) => Array.isArray(v) ? v.map((x, i) => [x, `${k}${i}`]) : [[v, k]])), groups = new Map(), mats = {}; let xn = 0;
  const tag = (o) => { let lv = "jardin", t = ""; for (let q = o; q; q = q.parent) { if (q === house.roof) return "roof"; if (q === G) lv = "g"; if (q === U) lv = "u"; if (!t && (q.name === "ceil" || q.name === "viga")) t = q.name; for (const l of ["g", "u"]) if (!t && Object.values(house.rooms[l]).includes(q)) t = q.name === "escalera" ? "stairs" : "furn"; } return lv === "jardin" ? lv : `${lv}.${t || "shell"}`; };
  const img = (t) => (t && t.image ? t.image.toDataURL("image/png") : null);
  scene.traverse((o) => { if (!o.isMesh || o === dome) return; const m = o.material; if (!name.has(m)) name.set(m, m === leafMat ? "hoja" : `x${xn++}`); const n = name.get(m);
    if (!mats[n]) mats[n] = { color: m.color ? m.color.toArray() : [1, 1, 1], rough: m.roughness ?? 1, metal: m.metalness ?? 0, map: img(m.map), rep: m.map ? m.map.repeat.toArray() : [1, 1], normal: img(m.normalMap), nrep: m.normalMap ? m.normalMap.repeat.toArray() : [1, 1], ns: m.normalScale ? m.normalScale.x : 1 };
    const k = `${tag(o)}|${n}`, g = groups.get(k) || { p: [], n: [], uv: [], i: [], c: [], nv: 0 }; groups.set(k, g); const a = o.geometry.attributes, P = a.position, N = a.normal, T = a.uv, cnt = P.count, ix = o.geometry.index ? o.geometry.index.array : Uint32Array.from({ length: cnt }, (_, i) => i), M4 = new THREE.Matrix4(), N3 = new THREE.Matrix3(), v = new THREE.Vector3(), c = new THREE.Color(1, 1, 1);
    for (let q = 0; q < (o.isInstancedMesh ? o.count : 1); q++) { M4.copy(o.matrixWorld); if (o.isInstancedMesh) { const I = new THREE.Matrix4(); o.getMatrixAt(q, I); M4.multiply(I); if (o.instanceColor) o.getColorAt(q, c); } N3.getNormalMatrix(M4); const p = new Float32Array(cnt * 3), nn = new Float32Array(cnt * 3), uv = new Float32Array(cnt * 2);
      for (let i = 0; i < cnt; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M4).toArray(p, i * 3); v.fromBufferAttribute(N, i).applyMatrix3(N3).normalize().toArray(nn, i * 3); if (T) { uv[i * 2] = T.getX(i); uv[i * 2 + 1] = T.getY(i); } }
      const id = new Uint32Array(ix.length), flip = M4.determinant() < 0; for (let i = 0; i < ix.length; i++) id[i] = ix[i] + g.nv; if (flip) for (let i = 0; i < id.length; i += 3) [id[i], id[i + 1]] = [id[i + 1], id[i]];
      g.p.push(p); g.n.push(nn); g.uv.push(uv); g.i.push(id); if (o.isInstancedMesh) { const cc = new Float32Array(cnt * 3); for (let i = 0; i < cnt; i++) c.toArray(cc, i * 3); g.c.push(cc); } g.nv += cnt; } });
  const join = (l, T) => { const r = new T(l.reduce((s, x) => s + x.length, 0)); let o = 0; l.forEach((x) => { r.set(x, o); o += x.length; }); return r; }, bufs = [], meshes = []; let off = 0;
  const put = (a) => { const b = new Uint8Array(a.buffer); bufs.push(b); const r = [off, a.length]; off += b.length; return r; };
  groups.forEach((g, k) => { const [t, mat] = k.split("|"); meshes.push({ tag: t, mat, p: put(join(g.p, Float32Array)), n: put(join(g.n, Float32Array)), uv: put(join(g.uv, Float32Array)), i: put(join(g.i, Uint32Array)), c: g.c.length ? put(join(g.c, Float32Array)) : null }); });
  const post = async (n, body) => { const r = await fetch(`${P.get("out")}/${n}`, { method: "POST", body }); if (!r.ok) throw new Error(n); };
  await post("casa.bin", new Blob(bufs)); await post("casa.json", JSON.stringify({ meshes, mats, windows: house.windows, lights: house.lights.map(({ room, lv, x, y, z, kind }) => ({ room, lv, x, y: y + (lv === "u" ? 2.8 : 0), z, kind })) })); return `${meshes.length} mallas, ${(off / 1e6).toFixed(0)} MB`;
};
window.__ready = true;
