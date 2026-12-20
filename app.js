/* Portfolio · recorrido pre-renderizado guiado por el scroll.
   Entre fotogramas la imagen se desplaza por su mapa de movimiento (visor.js), con un muelle que sigue al scroll.
   En cada estancia aparece la vista de 360°: se mira arrastrando y se pasa a la de al lado por la puerta. */
import { KEYS, STOPS, ITEMS, PANOS, PASOS, poseAt, buildFrames } from "./recorrido.js?v=4";
import { Visor, Mirada, mapaBits, pide } from "./visor.js?v=2";
import { abreCasa } from "./casa360.js?v=2";
import { HOUSE } from "./plano.js?v=7";
import { initSecciones } from "./secciones.js?v=3";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
let view = "inicio";                                               // inicio (portada + elegir proyecto) · p1 · casa
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const US = buildFrames(6, 10), F = US.length;                     // valor u de cada fotograma
const pad = (n) => String(n).padStart(3, "0");
const V = "?v=4";                                                   // súbelo al volver a renderizar
/* dos juegos de imágenes: horizontal (16:9) y vertical (1:2, con su propio encuadre) para móvil */
const isTall = () => innerWidth / innerHeight < 0.8;
let tall, DIR, FW, FH;
function setFormat() { tall = isTall(); DIR = tall ? "assets/recorrido/v/" : "assets/recorrido/"; [FW, FH] = tall ? [1, 2] : [16, 9]; }
setFormat();
const stopList = KEYS.map((k, i) => (k.stop ? { id: k.stop, u: i, f: US.findIndex((u) => Math.abs(u - i) < 1e-6) } : null)).filter(Boolean);

/* ---------- carga progresiva de fotogramas ---------- */
let frames = [], stills = {}, loaded = 0, loadId = 0, full = false, openFull; const fullP = new Promise((r) => (openFull = () => { full = true; r(); }));
/* en la portada solo se descarga lo justo para entrar en la casa; el resto, al elegirla.
   Se guardan los archivos y se descodifican, fuera del hilo principal, solo los que están cerca de la cámara */
function load(src) { return new Promise((res) => { const im = new Image(); im.decoding = "async"; im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => res(im)); im.onerror = () => res(null); im.src = src; }); }
let bits = new Map(), pidiendo = new Set();
async function loadAll() {
  const id = ++loadId, dir = DIR; frames = new Array(F).fill(null); stills = {}; loaded = 0; bits.forEach((b) => b.close()); bits = new Map(); pidiendo = new Set(); visor.ok && (visor.vacia(), visor.setFlujo(null));   // si el móvil gira, la carga anterior se descarta
  const order = [0, ...stopList.map((s) => s.f)]; for (let i = 0; i < F; i += 8) order.push(i); for (let i = 0; i < F; i += 2) order.push(i); for (let i = 0; i < F; i++) order.push(i);
  const first = new Set(order.slice(0, 1 + stopList.length + Math.ceil(F / 8))).size, queue = [...new Set(order)];
  fullP.then(async () => { if (!visor.ok) return; const [m, im] = await Promise.all([pide(`${dir}flujo.json${V}`).then((r) => r.json()), mapaBits(`${dir}flujo.webp${V}`)]); if (id === loadId) { visor.setFlujo(im, m); need = true; } im.close(); }).catch(() => {});
  let next = 0; const worker = async () => { while (next < queue.length && id === loadId) { if (next >= first && !full) { await fullP; continue; } const i = queue[next++], b = await pide(`${dir}f${pad(i)}.webp${V}`).then((r) => (r.ok ? r.blob() : null)).catch(() => null); if (id !== loadId) return; frames[i] = b; loaded++; bar.style.transform = `scaleX(${Math.min(1, loaded / first)})`; if (loaded >= first) document.body.classList.add("is-loaded"); if (loaded === F) document.body.classList.add("is-full"); } };
  await Promise.all(Array.from({ length: 6 }, worker));
}
function cerca() {   // ventana de fotogramas listos, más larga hacia donde se avanza
  const c = Math.round(cur), a = vel >= -0.5 ? 26 : 10, b = vel >= -0.5 ? 10 : 26, id = loadId;
  for (let d = 0; d <= 26 && pidiendo.size < 6; d++) for (const i of d ? [c + (vel < 0 ? -d : d), c + (vel < 0 ? d : -d)] : [c]) { if (i < 0 || i >= F || i > c + a || i < c - b || bits.has(i) || pidiendo.has(i) || !frames[i]) continue;
    pidiendo.add(i); createImageBitmap(frames[i], { colorSpaceConversion: "none" }).then((im) => { pidiendo.delete(i); if (id !== loadId) return im.close(); bits.set(i, im); if (Math.abs(i - cur) < 2 || bits.size === 1) need = true; }, () => pidiendo.delete(i)); }
  for (const [i, im] of bits) if (i > c + 44 || i < c - 44) { im.close(); bits.delete(i); }
}
const bar = $("#load span");

/* ---------- mapa scroll → fotograma (con pausas en cada parada) ---------- */
const track = $("#track"), intro = $("#intro");
const nombre = (id) => (STOPS[id] ? STOPS[id].name : HOUSE.levels.flatMap((l) => l.rooms).find((r) => r.id === id).name);
let map = [], vh = innerHeight;
function buildMap() {
  vh = innerHeight; map = []; let y = 0;
  const HOLD = vh * 0.4;
  stopList.forEach((s, k) => {
    map.push([y, s.f]); y += HOLD; map.push([y, s.f]); s.y0 = y - HOLD; s.y = y - HOLD / 2;
    const nx = stopList[k + 1]; if (nx) y += Math.max(vh * 0.9, (nx.f - s.f) * vh * 0.021);
  });
  y += vh * 0.9; track.style.height = `${y}px`;                                    // duración del recorrido
}
function frameAt(sy) { if (sy <= map[0][0]) return 0; for (let i = 1; i < map.length; i++) { const [y0, f0] = map[i - 1], [y1, f1] = map[i]; if (sy <= y1) { const t = (sy - y0) / Math.max(1, y1 - y0); return f0 + (f1 - f0) * (t * t * (3 - 2 * t) * 0.35 + t * 0.65); } } return F - 1; }

/* ---------- dibujo ---------- */
const cv = $("#film"), stage = $("#stage"), visor = new Visor(cv), ctx = visor.ok ? null : cv.getContext("2d", { alpha: false });
let W = 0, H = 0, dpr = 1, focusX = 0.5, focusGoal = 0.5;
function resize() { dpr = Math.min(devicePixelRatio || 1, innerWidth > 820 ? 1.5 : 2); W = stage.clientWidth; H = stage.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); buildMap(); need = true; }
function cover() { const s = Math.max(W / FW, H / FH), w = FW * s, h = FH * s; const x = Math.min(0, Math.max(W - w, W / 2 - focusX * w)); return { s, w, h, x, y: (H - h) / 2 }; }
function nearest(i) { for (let d = 0; d < 45; d++) { if (bits.has(i - d)) return bits.get(i - d); if (bits.has(i + d)) return bits.get(i + d); } return null; }
let cur = 0, vel = 0, goal = 0, stillA = 0, panA = 0, need = true, lastT = performance.now(), activeStop = null, panoDe = null, panoPide = null, lastSy = -1, quieto = 0;
const mirada = new Mirada(stage, { puede: () => view === "casa" && !!activeStop && panoDe === activeStop && panA > 0.9 && sheet.hidden, alMover: () => document.body.classList.add("ha-mirado") });
/* panorámica de la parada: se pide al acercarse y se sube a la gráfica cuando la cámara ya está quieta */
async function pidePano(stop) { if (!visor.ok || !PANOS[stop.id] || panoPide === stop) return; panoPide = stop; panoDe = null; const id = loadId, chica = tall || visor.max < 6144; const im = await mapaBits(`assets/pano/${chica ? "v/" : ""}${stop.id}.webp${V}`).catch(() => null); if (!im) return;
  const pon = () => { if (panoPide !== stop || id !== loadId) return im.close(); if (Math.abs(vel) > 0.5 || stillA < 0.9) return setTimeout(pon, 120); visor.setPano(im); im.close(); panoDe = stop; need = true; }; pon(); }
window.__camara = () => [cur, goal, stillA, panA, mirada.yaw].map((v) => v.toFixed(3)).join();   // para las pruebas
const baseDe = (stop) => { const q = poseAt(stop.u, tall), d = norm(sub(q.t, q.p)); return { q, rumbo: Math.atan2(d[0], -d[2]), alza: Math.asin(d[1]) }; };
function poseAhora(stop) { const { q, rumbo, alza } = baseDe(stop); if (!mirada.lejos) return q; const h = rumbo + mirada.yaw, v = alza + mirada.pitch; return { p: q.p, f: q.f, t: [q.p[0] + Math.sin(h) * Math.cos(v), q.p[1] + Math.sin(v), q.p[2] - Math.cos(h) * Math.cos(v)] }; }
function draw() {
  const c = cover(), i0 = Math.min(F - 1, Math.floor(cur)), fr = cur - i0, a = bits.get(i0), b = bits.get(Math.min(F - 1, i0 + 1)), st = activeStop && stills[activeStop.id], im = (fr > 0.5 && b) || a || nearest(i0);
  if (!visor.ok) { if (!im) return; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(im, c.x, c.y, c.w, c.h); if (st && stillA > 0.01) { ctx.globalAlpha = stillA; ctx.drawImage(st, c.x, c.y, c.w, c.h); } return; }
  const o = { caja: [c.x / W, c.y / H, c.w / W, c.h / H], pan: activeStop && panoDe === activeStop ? panA : 0 };
  if (o.pan > 0) { const { q, alza } = baseDe(activeStop); o.vista = { yaw: mirada.yaw, pitch: alza + mirada.pitch, f: (q.f * Math.PI) / 180 }; }
  if (st && stillA > 0.01) Object.assign(o, stillA > 0.995 ? { a: st } : { a: im, b: st, t: 0.15 + stillA * 0.7, cruz: true });
  else if (a && b && fr > 0.002 && visor.flujo) Object.assign(o, { a, b, i: i0, t: fr }); else o.a = im;
  if (o.a) visor.dibuja(o);
}

/* ---------- proyección de los elementos sobre la imagen ---------- */
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function project(pose, X, ar = FW / FH) { const fw = norm(sub(pose.t, pose.p)), rt = norm(cross(fw, [0, 1, 0])), up = cross(rt, fw), d = sub(X, pose.p), z = dot(d, fw); if (z < 0.1) return null; const th = Math.tan((pose.f * Math.PI) / 360); return [0.5 + dot(d, rt) / (z * th * ar) / 2, 0.5 - dot(d, up) / (z * th) / 2]; }
const pinsEl = $("#pins");
function buildPins(stop) {
  pinsEl.innerHTML = ""; if (!stop) return;
  const pose = poseAt(stop.u, tall);
  (PASOS[stop.id] || []).forEach(([id, at], k) => { const b = document.createElement("button"); b.type = "button"; b.className = "pin paso"; b.dataset.paso = id; b.at = at; b.style.setProperty("--d", `${200 + k * 90}ms`); const n = nombre(id); b.innerHTML = `<i></i><span>${n}</span>`; b.setAttribute("aria-label", `Ir a ${n}`); pinsEl.append(b); });
  ITEMS.filter((it) => it.stop === stop.id).forEach((it, k) => { const q = project(pose, it.at); if (!q) return;
    const b = document.createElement("button"); b.type = "button"; b.className = "pin"; b.dataset.item = it.id; b.at = it.at; b.style.setProperty("--d", `${k * 90}ms`); b.dataset.fx = q[0]; b.dataset.fy = q[1];
    b.innerHTML = `<i></i><span>${it.name}</span>`; b.setAttribute("aria-label", `Ver ${it.name}`); pinsEl.append(b); });
  const xs = [...pinsEl.querySelectorAll("[data-item]")].map((b) => +b.dataset.fx); focusGoal = xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0.5;
}
function placePins() { if (!activeStop) return; const c = cover(), pose = poseAhora(activeStop); pinsEl.querySelectorAll(".pin").forEach((b) => { const q = project(pose, b.at); if (!q) return b.classList.add("off"); b.dataset.fx = q[0]; b.dataset.fy = q[1]; const x = c.x + q[0] * c.w, y = c.y + q[1] * c.h; b.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`; b.classList.toggle("off", x < 12 || x > W - 12 || y < 70 || y > H - 24); }); }

/* ---------- tarjeta de la parada y pasos ---------- */
const card = $("#stopcard"), steps = $("#steps");
steps.innerHTML = stopList.map((s, k) => `<li><button type="button" data-stop="${k}"><span>${STOPS[s.id].name}</span></button></li>`).join("");
function showStop(stop) {
  if (stop === activeStop) return; activeStop = stop; stillA = panA = 0; mirada.yaw = mirada.pitch = mirada.gy = mirada.gp = 0; if (stop && !stills[stop.id]) { const id = loadId; stills[stop.id] = null; mapaBits(`${DIR}s-${stop.id}.webp${V}`).then((im) => { if (id === loadId) { stills[stop.id] = im; need = true; } }).catch(() => {}); } if (stop) pidePano(stop);
  steps.querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-current", stopList[k] === stop ? "step" : "false"));
  document.body.classList.toggle("at-stop", !!stop);
  if (!stop) { card.classList.remove("on"); buildPins(null); return; }
  const S = STOPS[stop.id], its = ITEMS.filter((it) => it.stop === stop.id);
  card.classList.remove("on"); void card.offsetWidth;
  card.querySelector(".stopcard__t").textContent = S.name; card.querySelector(".stopcard__p").textContent = S.text;
  card.querySelector(".stopcard__x").innerHTML = stop.id === "casa"
    ? `<button type="button" class="chip chip--solid" data-libre="salon">Recorrer por libre</button><a class="chip" href="#maqueta">Verla sin techo</a><a class="chip" href="#proyectos">Otro proyecto</a>`
    : `<button type="button" class="chip chip--solid" data-libre="${stop.id}">Recorrer por libre</button>` + its.map((it) => `<button type="button" class="chip" data-item="${it.id}">${it.name}</button>`).join("");
  card.classList.add("on"); buildPins(stop); placePins();
}

/* ---------- desplazamiento suave a una parada ---------- */
let glideRaf = 0;
function glideTo(y) { cancelAnimationFrame(glideRaf); const y0 = scrollY, d = y - y0, T = reduced ? 0 : Math.min(2200, 700 + Math.abs(d) * 0.35), t0 = performance.now();
  if (!T) return scrollTo(0, y); const step = (now) => { const t = Math.min(1, (now - t0) / T), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; scrollTo(0, y0 + d * e); if (t < 1) glideRaf = requestAnimationFrame(step); }; glideRaf = requestAnimationFrame(step); }
["wheel", "touchstart", "keydown"].forEach((t) => addEventListener(t, () => cancelAnimationFrame(glideRaf), { passive: true }));

/* ---------- ficha en pantalla dividida ---------- */
const sheet = $("#sheet"); let openItem = null;
function openSheet(id) {
  const it = ITEMS.find((x) => x.id === id); if (!it) return; openItem = it;
  const list = ITEMS.filter((x) => x.stop === it.stop), k = list.indexOf(it);
  $("#sheet-img").src = `assets/recorrido/i-${it.id}.webp${V}`; $("#sheet-img").alt = it.name;
  $("#sheet-t").textContent = it.name;
  $("#sheet-specs").innerHTML = it.specs.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("");
  $("#sheet-pos").textContent = `${k + 1} / ${list.length}`;
  const pin = pinsEl.querySelector(`[data-item="${id}"]`), c = cover(), px = pin ? c.x + pin.dataset.fx * c.w : W / 2;
  const leftW = innerWidth > 820 ? W * 0.56 : W; stage.style.setProperty("--shift", `${Math.round(Math.max(-W * 0.3, Math.min(W * 0.3, leftW / 2 - px)))}px`);
  const py = pin ? c.y + pin.dataset.fy * c.h : H * 0.31; stage.style.setProperty("--sy", `${Math.round(Math.max(0, Math.min(H * 0.66, py - H * 0.17)))}px`);   // móvil: la pieza queda centrada en la franja visible
  pinsEl.querySelectorAll(".pin").forEach((p) => p.classList.toggle("sel", p.dataset.item === id));
  if (sheet.hidden) { sheet.hidden = false; requestAnimationFrame(() => document.body.classList.add("split")); }
  document.documentElement.style.overflow = "hidden";
  $(".sheet__x", sheet).focus({ preventScroll: true });
}
function closeSheet() { if (sheet.hidden) return; document.body.classList.remove("split"); pinsEl.querySelectorAll(".sel").forEach((p) => p.classList.remove("sel")); document.documentElement.style.overflow = ""; const it = openItem; openItem = null; setTimeout(() => { if (!openItem) sheet.hidden = true; }, 650); const pin = it && pinsEl.querySelector(`[data-item="${it.id}"]`); pin && pin.focus({ preventScroll: true }); }

/* ---------- proyecto 01 y secciones de después del recorrido ---------- */
const { entraP1 } = initSecciones({ V, project, reduced });
const work = $("#work"), WORK = [["assets/projects/p1-render-barra-hd.jpg", "Barra curva de madera con tira de luz"], ["assets/projects/p1-render-mesa-hd.jpg", "Mesa central con jardinera"], ["assets/projects/p1-render-banquetas-hd.jpg", "Banquetas tapizadas y mesas de mármol"], ["assets/projects/p1-planta-limpia.png", "Planta A102 de distribución"], ["assets/projects/p1-materiales.jpg", "Lámina de materiales"]];
$("#work-thumbs").innerHTML = WORK.map(([s, a], i) => `<button type="button" data-w="${i}" aria-label="${a}"><img src="${s}" alt="" loading="lazy"></button>`).join("");
function showWork(i) { const im = $("#work-img"); im.classList.remove("in"); void im.offsetWidth; im.src = WORK[i][0]; im.alt = $("#work-cap").textContent = WORK[i][1]; im.classList.add("in"); $("#work-thumbs").querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-current", String(k === i))); }

/* ---------- proyectos: elegir, entrar, salir y pasar al siguiente ---------- */
const img = (dir, n) => `assets/${dir}/${tall ? "v/" : ""}${n}.webp${V}`, render = (n) => `assets/projects/p1-render-${n}-hd.jpg`;
const PROY = {   // la primera imagen es exactamente el primer plano del proyecto: por eso la entrada no tiene corte
  p1: { name: "Proyecto de interiorismo", hash: "#proyecto-1", imgs: () => [render("barra"), render("mesa"), render("banquetas")] },
  casa: { name: "Casa Ejemplo", hash: "#casa-ejemplo", imgs: () => [img("recorrido", "s-jardin"), img("recorrido", "s-salon"), img("recorrido", "s-cocina"), img("maqueta", "g-night")] },
};
const TITLE = document.title, elige = $(".elige"), sig = $(".sig"), wait = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
const fill = (a, k, n) => { a.dataset.ir = k; a.href = PROY[k].hash; $(".pj__img", a).innerHTML = PROY[k].imgs().slice(0, n).map((s, i) => `<img src="${s}" alt="" decoding="async" class="${i ? "" : "on"}">`).join(""); };
const fillAll = () => { $$(".elige .pj").forEach((a) => fill(a, a.dataset.ir)); if (view !== "inicio") fillSig(); };
function fillSig() { const ks = Object.keys(PROY), k = ks[(ks.indexOf(view) + 1) % ks.length], a = $(".pj", sig); fill(a, k, 1); $("strong", a).textContent = PROY[k].name; }
const toImg = (a, i) => { const l = $$("img", a), n = l[i % l.length]; l.forEach((m) => { m.classList.toggle("prev", m.classList.contains("on") && m !== n); m.classList.toggle("on", m === n); }); };
/* cada panel enseña su proyecto por dentro: al pasar por encima; en pantallas táctiles, una pasada al llegar */
function pasa(a, once) { clearInterval(a._t); if (reduced) return; let i = 0; const n = $$("img", a).length, step = () => { toImg(a, ++i); if (once && i >= n) clearInterval(a._t); }; a._t = setInterval(step, 1500); }
$$(".elige .pj").forEach((a) => {
  a.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse") return; if (a.dataset.ir === "casa") load(img("recorrido", "f000")); pasa(a); });
  a.addEventListener("pointerleave", () => { clearInterval(a._t); if (!elige.classList.contains("going")) toImg(a, 0); });
});
elige.addEventListener("pointermove", (e) => { if (reduced || e.pointerType !== "mouse") return; elige.style.setProperty("--mx", (e.clientX / innerWidth - 0.5).toFixed(3)); elige.style.setProperty("--my", (e.clientY / innerHeight - 0.5).toFixed(3)); });

function show(v, top = 0) {   // cambia de mundo: solo existe en la página lo que pertenece a esa vista
  closeSheet(); cancelAnimationFrame(glideRaf); view = v; document.body.dataset.view = v; showStop(null);
  $$("[data-v]").forEach((e) => (e.hidden = !e.dataset.v.split(" ").includes(v)));
  document.title = v === "inicio" ? TITLE : `${PROY[v].name} · Noa Giménez Sevillano`;
  if (v !== "inicio") fillSig();
  if (v === "casa") { openFull(); resize(); cur = goal = vel = 0; }
  scrollTo(0, typeof top === "function" ? top() : top); cur = v === "casa" ? frameAt(scrollY) : 0; vel = 0;
}
let moving = false;
async function enter(a) {     // el panel crece hasta llenar la pantalla y se convierte en el proyecto
  if (moving) return; moving = true; const k = a.dataset.ir, box = a.closest(".elige, .sig"); clearInterval(a._t); toImg(a, 0); if (k === "casa") openFull();
  box.classList.add("going"); a.classList.add("go"); const top = scrollY + box.getBoundingClientRect().top + (box === elige ? vh : 0); if (Math.abs(top - scrollY) > 2) glideTo(top);
  await Promise.all([wait(950), $("img", a).decode().catch(() => {}), k === "casa" ? load(img("recorrido", "f000")) : 0]);
  show(k); history.pushState(null, "", PROY[k].hash); if (k === "p1") entraP1();
  box.classList.remove("going"); a.classList.remove("go"); moving = false;
  const h = k === "p1" ? $("#t-p1") : $("#stopcard"); h.tabIndex = -1; h.focus({ preventScroll: true });
}
function back() {             // vuelta a la elección: la imagen del proyecto se recoge en su panel
  const from = view; show("inicio", () => vh); elige.classList.add("is-in"); const a = $(`.elige .pj[data-ir="${from}"]`); if (!a || reduced) return;
  toImg(a, 0); elige.classList.add("going", "quieto"); a.classList.add("go"); void a.offsetWidth; elige.classList.remove("quieto"); requestAnimationFrame(() => { elige.classList.remove("going"); a.classList.remove("go"); }); a.focus({ preventScroll: true });
}
const DEST = { "#sobre-mi": "inicio", "#obra": "casa", "#maqueta": "casa" };
function go(hash, push = true) {
  const topOf = (id) => () => scrollY + $(id).getBoundingClientRect().top, p = Object.keys(PROY).find((k) => PROY[k].hash === hash);
  if (push && location.hash !== hash) history.pushState(null, "", hash || location.pathname);
  if (hash === "#proyectos" || hash === "#trabajos") return view === "inicio" ? glideTo(vh) : back();
  if (p) return show(p);
  if (hash === "#contacto" || DEST[hash]) { if (DEST[hash] && view !== DEST[hash]) return show(DEST[hash], topOf(hash)); const y = topOf(hash)(); return Math.abs(y - scrollY) > vh * 3 ? scrollTo(0, y) : glideTo(y); }
  if (view !== "inicio") show("inicio"); else glideTo(0);
}
history.scrollRestoration = "manual"; addEventListener("popstate", () => { if (document.querySelector("dialog[open]")) document.querySelector("dialog[open]").close(); go(location.hash, false); });

/* ---------- eventos ---------- */
document.addEventListener("click", (e) => {
  const t = e.target;
  const ln = t.closest('a[href^="#"]'); if (ln && !ln.hasAttribute("data-home") && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); return ln.matches(".pj") ? enter(ln) : go(ln.hash); }
  const it = t.closest("[data-item]"); if (it) return openSheet(it.dataset.item);
  if (t.closest("[data-close-sheet]")) return closeSheet();
  const lb = t.closest("[data-libre]"); if (lb) return abreCasa(lb.dataset.libre, V);
  const ps = t.closest("#stage .paso, .pins .paso"); if (ps && pinsEl.contains(ps)) { const s = stopList.find((x) => x.id === ps.dataset.paso); return s ? glideTo(s.y) : abreCasa(ps.dataset.paso, V); }
  const st = t.closest("[data-item-step]"); if (st && openItem) { const list = ITEMS.filter((x) => x.stop === openItem.stop); return openSheet(list[(list.indexOf(openItem) + +st.dataset.itemStep + list.length) % list.length].id); }
  const sp = t.closest("[data-stop]"); if (sp) { closeSheet(); return glideTo(stopList[+sp.dataset.stop].y); }
  if (t.closest("#start")) return go("#proyectos");
  const hm = t.closest("[data-home]"); if (hm) { e.preventDefault(); closeSheet(); return go(""); }
  const wk = t.closest("[data-work]"); if (wk) { showWork(0); work.showModal(); return; }
  const wb = t.closest("[data-w]"); if (wb) return showWork(+wb.dataset.w);
  if (t.closest("[data-close-work]") || t === work) return work.close();
  if (document.body.classList.contains("split") && !t.closest(".sheet") && !t.closest(".pin")) closeSheet();
});
addEventListener("keydown", (e) => {
  if (document.querySelector("dialog[open]")) return;
  if (e.key === "Escape") return closeSheet();
  if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (!sheet.hidden) { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); $(`[data-item-step="${e.key === "ArrowRight" ? 1 : -1}"]`).click(); } return; }
  const inTrack = view === "casa" && scrollY < track.offsetHeight - vh * 0.5; if (!inTrack) return;
  if (["ArrowDown", "PageDown", "ArrowRight", " "].includes(e.key) || ["ArrowUp", "PageUp", "ArrowLeft"].includes(e.key)) {
    e.preventDefault(); const dir = ["ArrowUp", "PageUp", "ArrowLeft"].includes(e.key) ? -1 : 1, ys = [0, ...stopList.map((s) => s.y)];
    const k = dir > 0 ? ys.findIndex((y) => y > scrollY + 4) : ys.map((y, i) => (y < scrollY - 4 ? i : -1)).filter((i) => i >= 0).pop();
    if (k >= 0 && k !== undefined) glideTo(ys[k]); else if (dir > 0) glideTo(track.offsetHeight);
  }
});

/* ---------- bucle ---------- */
const darks = $$(".elige, .obra, .sig, .enc");   // secciones oscuras bajo la cabecera
function tick(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  const sy = scrollY;
  /* portada: se desvanece y se eleva al empezar a bajar, y debajo esperan los proyectos */
  const ip = view === "inicio" ? Math.min(1, sy / (vh * 0.85)) : 1; intro.style.setProperty("--p", ip.toFixed(3)); intro.style.visibility = ip >= 1 ? "hidden" : "visible";
  if (view === "inicio" && ip > 0.3 && !elige.classList.contains("is-in")) { elige.classList.add("is-in"); if (matchMedia("(hover: none)").matches) $$(".elige .pj").forEach((a, i) => setTimeout(() => pasa(a, true), 1200 + i * 750)); }
  if (view === "inicio" && ip < 0.05) elige.classList.remove("is-in");
  if (view === "casa") film(sy, dt);
  const past = view !== "casa" || sy > track.offsetHeight - vh * 1.02; document.body.classList.toggle("past", past);
  document.body.classList.toggle("on-dark", view !== "casa" || sy > track.offsetHeight - 40 ? ip > 0.7 && darks.some((d) => { const r = d.getBoundingClientRect(); return r.top < 40 && r.bottom > 40 && !d.matches(".is-paper"); }) : true);
  requestAnimationFrame(tick);
}
function film(sy, dt) {
  goal = frameAt(sy); quieto = sy === lastSy ? quieto + dt : 0; lastSy = sy; if (quieto > 0.12) goal = Math.round(goal);   // al parar, descansa en un fotograma nítido
  if (activeStop && mirada.lejos > 0.004 && Math.abs(goal - activeStop.f) > 0.6) { if (mirada.gy || mirada.gp) mirada.centra(); goal = activeStop.f; }   // antes de andar, vuelve a mirar al frente
  const prev = cur, mira = mirada.paso(dt, mirada.gy || mirada.gp ? 11 : 6);
  if (reduced) cur = goal; else { const w = 9, n = 4, h = dt / n; for (let j = 0; j < n; j++) { vel += (w * w * (goal - cur) - 2 * w * vel) * h; vel = Math.max(-90, Math.min(90, vel)); cur += vel * h; } cur = Math.max(0, Math.min(F - 1, cur)); if (Math.abs(goal - cur) < 0.004 && Math.abs(vel) < 0.05) { cur = goal; vel = 0; } }
  cerca();
  /* parada activa si estamos dentro de su pausa */
  const atStop = stopList.find((s) => Math.abs(cur - s.f) < 0.6 && sy >= s.y0 - vh * 0.08 && sy <= s.y0 + vh * 0.78);
  showStop(atStop || null);
  const stillGoal = activeStop && stills[activeStop.id] && Math.abs(cur - activeStop.f) < 0.05 ? 1 : 0; stillA += (stillGoal - stillA) * (1 - Math.exp(-dt * 5));
  const pg = activeStop && panoDe === activeStop && stillA > 0.9 ? 1 : 0, pa = panA; panA += (pg - panA) * (1 - Math.exp(-dt * 6)); if (Math.abs(pg - panA) < 0.004) panA = pg;
  if (innerWidth < 820) focusX += ((activeStop ? focusGoal : 0.5) - focusX) * (1 - Math.exp(-dt * 3)); else focusX = 0.5;
  if (Math.abs(prev - cur) > 1e-4 || need || mira || pa !== panA || (stillA > 0.002 && stillA < 0.998) || innerWidth < 820) { draw(); placePins(); need = false; }
}

addEventListener("resize", () => { const was = tall; if (isTall() !== was) { setFormat(); loadAll(); fillAll(); const s = activeStop; activeStop = null; showStop(s); } resize(); });
resize(); fillAll(); loadAll(); requestAnimationFrame(tick);
if (location.hash && location.hash !== "#trabajos" && location.hash !== "#proyectos") go(location.hash, false); else { show("inicio"); if (location.hash) scrollTo(0, vh); }
