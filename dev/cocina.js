/* Cocina original de Noa (assets/models/restaurante.fbx, exportada de Revit): la separa en piezas, les pone material y la exporta para Blender.
   Las medidas y las piezas son las del modelo. El FBX no trae texturas: los materiales se asignan por tipo de pieza, como en world.js.
   window.volcado() → cocina.bin + cocina.json, con el mismo formato que dev/escena.js y además `piezas` (caja de cada una) */
import * as THREE from "three";
import { buildTextures } from "../textures.js";
import { FBXLoader } from "../assets/vendor/jsm/loaders/FBXLoader.js";
const P = new URLSearchParams(location.search), TX = buildTextures(), lin = (h) => new THREE.Color(h).toArray();
const img = (t) => (t && t.image ? t.image.toDataURL("image/png") : null);
const tex = (t, rep, c, rough, o = {}) => ({ color: lin(c), rough, metal: o.metal || 0, map: img(t.map || (t.isTexture ? t : null)), rep, normal: img(t.normal), nrep: rep, ns: o.ns ?? 0.8 });
const liso = (c, rough, metal = 0) => ({ color: lin(c), rough, metal, map: null, rep: [1, 1], normal: null, nrep: [1, 1], ns: 1 });
const MATS = {
  wall: tex(TX.plaster, [0.4, 0.4], "#ece6dc", 0.96), floor: tex(TX.floor, [0.32, 0.32], "#e6d8c4", 0.6, { ns: 1 }), front: tex(TX.wood, [0.7, 0.7], "#cdb08d", 0.5), encimera: tex(TX.wood, [0.7, 0.7], "#fff6ea", 0.4),
  teal: tex(TX.fabric, [3, 3], "#2a7a8f", 0.85, { ns: 1 }), acero: tex(TX.steel, [2, 2], "#d9dcde", 0.32, { ns: 0.4, metal: 0.95 }), campana: tex(TX.steel, [2, 2], "#4a4c50", 0.38, { ns: 0.4, metal: 0.8 }),
  placa: liso("#0b0c0e", 0.08, 0.2), fregadero: tex(TX.granite, [3, 3], "#6b6a68", 0.5), cromo: liso("#f3f5f6", 0.12, 1), white: liso("#f3f0ea", 0.45), puerta: tex(TX.wood, [0.8, 0.8], "#b79a78", 0.5), pend: liso("#efe4d2", 0.45), glow: liso("#ffe2b0", 0.4), glass: liso("#8fb0bd", 0.05), linea: liso("#256f82", 1),
};
const kit = new THREE.Group(); kit.rotation.x = -Math.PI / 2; kit.scale.setScalar(0.3048);

/* componentes sueltos de una malla: el mobiliario viene en un bloque y aquí cada mueble pasa a ser una pieza */
function sueltas(g) {
  const p = g.attributes.position, key = (i) => `${Math.round(p.getX(i) * 50)},${Math.round(p.getY(i) * 50)},${Math.round(p.getZ(i) * 50)}`, par = new Map(), find = (k) => { while (par.get(k) !== k) { par.set(k, par.get(par.get(k))); k = par.get(k); } return k; };
  for (let i = 0; i < p.count; i++) { const k = key(i); if (!par.has(k)) par.set(k, k); } for (let t = 0; t < p.count; t += 3) { par.set(find(key(t)), find(key(t + 1))); par.set(find(key(t + 1)), find(key(t + 2))); }
  const G = new Map(); for (let t = 0; t < p.count; t += 3) { const r = find(key(t)); (G.get(r) || G.set(r, []).get(r)).push(t); } return [...G.values()];
}
const groups = new Map(), cajas = {};
function mete(tag, mat, pos, nor) {                           // pos/nor en metros; uv por proyección plana
  const k = `${tag}|${mat}`, g = groups.get(k) || { p: [], n: [], uv: [] }; groups.set(k, g);
  for (let i = 0; i < pos.length; i += 3) { const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], ax = Math.abs(nor[i]), ay = Math.abs(nor[i + 1]), az = Math.abs(nor[i + 2]); g.p.push(x, y, z); g.n.push(nor[i], nor[i + 1], nor[i + 2]); if (ay >= ax && ay >= az) g.uv.push(x, z); else if (ax >= az) g.uv.push(z, y); else g.uv.push(x, y);
    const c = (cajas[tag] ||= [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]); [x, y, z].forEach((v, q) => { c[q] = Math.min(c[q], v); c[q + 3] = Math.max(c[q + 3], v); }); }
}
window.volcado = async () => {
  const obj = await new FBXLoader().loadAsync("./assets/models/restaurante.fbx"); kit.add(obj); kit.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(kit), c = bb.getCenter(new THREE.Vector3()); kit.position.set(-c.x, -bb.min.y, -c.z); kit.updateMatrixWorld(true);
  const meshes = []; obj.traverse((o) => o.isMesh && meshes.push(o)); const N = {}, num = (k) => (N[k] = (N[k] ?? -1) + 1), lineas = [], nombres = [];
  for (const m of meshes) {
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, p = g.attributes.position, n = g.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld), v = new THREE.Vector3(), name = m.name; nombres.push(name);
    const saca = (tris) => { const a = [], b = []; tris.forEach((t) => { for (let q = 0; q < 3; q++) { v.fromBufferAttribute(p, t + q).applyMatrix4(m.matrixWorld); a.push(v.x, v.y, v.z); v.fromBufferAttribute(n, t + q).applyMatrix3(nm).normalize(); b.push(v.x, v.y, v.z); } }); return [a, b]; };
    const todo = Array.from({ length: p.count / 3 }, (_, i) => i * 3);
    if (/^Mobles/.test(name)) sueltas(g).forEach((tris) => { const tag = `mueble${num("mueble")}`, top = (t) => { v.fromBufferAttribute(n, t).applyMatrix3(nm).normalize(); const up = v.y > 0.9; v.fromBufferAttribute(p, t).applyMatrix4(m.matrixWorld); return up && v.y > 1 && v.y < 1.3; }; const a = tris.filter(top), b = tris.filter((t) => !top(t)); if (a.length) mete(tag, "encimera", ...saca(a)); if (b.length) mete(tag, "front", ...saca(b)); });
    else { const [tag, mat] = /^Muro/.test(name) ? [`muro${num("muro")}`, "wall"] : /^Suelo/.test(name) ? ["suelo", "floor"] : /Seating/.test(name) ? [`silla${num("silla")}`, "teal"] : /pendant/i.test(name) ? ["lampara", "pend"] : /Foco/.test(name) ? ["foco", "glow"] : /Puerta/.test(name) ? ["puerta", "puerta"] : /Windows/.test(name) ? ["ventana", "glass"] : /Simon|Schuko|Electrical|Mechanism|Single_Pole/.test(name) ? ["mecanismo", "white"] : [`aparato${num("aparato")}`, /Ceramic-Glass-Hob/.test(name) ? "placa" : /island-hood/.test(name) ? "campana" : /built_in_sink/.test(name) ? "fregadero" : /Taps/.test(name) ? "cromo" : "acero"]; mete(tag, mat, ...saca(todo)); }
    if (/^Muro|^Mobles|Seating/.test(name)) { const e = new THREE.EdgesGeometry(m.geometry, 35).attributes.position; for (let i = 0; i < e.count; i++) { v.fromBufferAttribute(e, i).applyMatrix4(m.matrixWorld); lineas.push([v.x, v.z]); } }
  }
  /* plano a línea: contornos del modelo y cotas cada medio metro */
  const s = cajas.suelo, L = (a, b, d, e) => lineas.push([a, b], [d, e]); for (let x = Math.ceil(s[0] * 2) / 2; x <= s[3]; x += 0.5) L(x, s[5] + 0.35, x, s[5] + (Math.round(x * 2) % 2 ? 0.5 : 0.65)); for (let z = Math.ceil(s[2] * 2) / 2; z <= s[5]; z += 0.5) L(s[0] - 0.35, z, s[0] - (Math.round(z * 2) % 2 ? 0.5 : 0.65), z);
  L(s[0], s[5] + 0.35, s[3], s[5] + 0.35); L(s[0] - 0.35, s[2], s[0] - 0.35, s[5]);
  const vis = new Set(), y = s[4] + 0.006; for (let i = 0; i < lineas.length; i += 2) { const [a, b] = [lineas[i], lineas[i + 1]], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d); if (l < 0.03) continue; const k = [a, b].map((q) => q.map((w) => w.toFixed(2)).join()).sort().join(); if (vis.has(k)) continue; vis.add(k);
    const w = 0.008, nx = (-d[1] / l) * w, nz = (d[0] / l) * w, q = [[a[0] + nx, y, a[1] + nz], [b[0] + nx, y, b[1] + nz], [b[0] - nx, y, b[1] - nz], [a[0] - nx, y, a[1] - nz]]; mete("plano", "linea", [0, 1, 2, 0, 2, 3].flatMap((j) => q[j]), Array(6).fill([0, 1, 0]).flat()); }
  const bufs = [], out = []; let off = 0; const put = (a) => { const b = new Uint8Array(a.buffer); bufs.push(b); const r = [off, a.length]; off += b.length; return r; };
  groups.forEach((g, k) => { const [tag, mat] = k.split("|"); out.push({ tag, mat, p: put(new Float32Array(g.p)), n: put(new Float32Array(g.n)), uv: put(new Float32Array(g.uv)), i: put(Uint32Array.from({ length: g.p.length / 3 }, (_, i) => i)), c: null }); });
  const lamp = cajas.lampara, foco = cajas.foco, lights = [[lamp[0] + (lamp[3] - lamp[0]) * 0.25, lamp[1] + 0.1, lamp[2] + (lamp[5] - lamp[2]) * 0.25, "pend"], [lamp[0] + (lamp[3] - lamp[0]) * 0.75, lamp[1] + 0.1, lamp[2] + (lamp[5] - lamp[2]) * 0.75, "pend"]].map(([x, yy, z, kind]) => ({ x, y: yy, z, kind, lv: "g", room: "cocina" }));
  const post = async (n, body) => { const r = await fetch(`${P.get("out")}/${n}`, { method: "POST", body }); if (!r.ok) throw new Error(n); };
  await post("cocina.bin", new Blob(bufs)); await post("cocina.json", JSON.stringify({ meshes: out, mats: MATS, windows: [], lights, piezas: cajas, foco })); return JSON.stringify({ nombres, cajas: Object.fromEntries(Object.entries(cajas).map(([k, b]) => [k, b.map((w) => +w.toFixed(2))])) });
};
window.__ready = true;
