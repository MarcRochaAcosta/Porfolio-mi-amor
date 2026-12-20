/* Portfolio · recorrido pre-renderizado guiado por el scroll.
   Los fotogramas se dibujan en un canvas con fundido entre vecinos y un scroll suavizado (lerp),
   con pausas en cada estancia donde aparece la imagen en alta calidad y los elementos pulsables. */
import { KEYS, STOPS, ITEMS, poseAt, buildFrames } from "./recorrido.js?v=3";
import { initSecciones } from "./secciones.js?v=1";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
let view = "inicio";                                               // inicio (portada + elegir proyecto) · p1 · casa
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const US = buildFrames(6, 10), F = US.length;                     // valor u de cada fotograma
const pad = (n) => String(n).padStart(3, "0");
const V = "?v=3";                                                   // súbelo al volver a renderizar
/* dos juegos de imágenes: horizontal (16:9) y vertical (1:2, con su propio encuadre) para móvil */
const isTall = () => innerWidth / innerHeight < 0.8;
let tall, DIR, FW, FH;
function setFormat() { tall = isTall(); DIR = tall ? "assets/recorrido/v/" : "assets/recorrido/"; [FW, FH] = tall ? [1, 2] : [16, 9]; }
setFormat();
const stopList = KEYS.map((k, i) => (k.stop ? { id: k.stop, u: i, f: US.findIndex((u) => Math.abs(u - i) < 1e-6) } : null)).filter(Boolean);

/* ---------- carga progresiva de fotogramas ---------- */
let frames = [], stills = {}, loaded = 0, loadId = 0, full = false, openFull; const fullP = new Promise((r) => (openFull = () => { full = true; r(); }));
/* en la portada solo se descarga lo justo para entrar en la casa; el resto, al elegirla */
function load(src) { return new Promise((res) => { const im = new Image(); im.decoding = "async"; im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => res(im)); im.onerror = () => res(null); im.src = src; }); }
async function loadAll() {
  const id = ++loadId, dir = DIR, fr = (frames = new Array(F).fill(null)), st = (stills = {}); loaded = 0;   // si el móvil gira, la carga anterior se descarta
  const order = [0, ...stopList.map((s) => s.f)]; for (let i = 0; i < F; i += 8) order.push(i); for (let i = 0; i < F; i += 2) order.push(i); for (let i = 0; i < F; i++) order.push(i);
  const first = new Set(order.slice(0, 1 + stopList.length + Math.ceil(F / 8))).size, seen = new Set(), queue = order.filter((i) => !seen.has(i) && seen.add(i));
  stopList.forEach((s) => load(`${dir}s-${s.id}.webp${V}`).then((im) => (st[s.id] = im)));
  let next = 0; const worker = async () => { while (next < queue.length && id === loadId) { if (next >= first && !full) { await fullP; continue; } const i = queue[next++], im = await load(`${dir}f${pad(i)}.webp${V}`); if (id !== loadId) return; fr[i] = im; loaded++; if (i === Math.round(cur)) need = true; bar.style.transform = `scaleX(${Math.min(1, loaded / first)})`; if (loaded >= first) document.body.classList.add("is-loaded"); if (loaded === F) document.body.classList.add("is-full"); } };
  await Promise.all(Array.from({ length: 6 }, worker));
}
const bar = $("#load span");

/* ---------- mapa scroll → fotograma (con pausas en cada parada) ---------- */
const track = $("#track"), intro = $("#intro");
let map = [], vh = innerHeight;
function buildMap() {
  vh = innerHeight; map = []; let y = 0;
  const HOLD = vh * 0.7;
  stopList.forEach((s, k) => {
    map.push([y, s.f]); y += HOLD; map.push([y, s.f]); s.y0 = y - HOLD; s.y = y - HOLD / 2;
    const nx = stopList[k + 1]; if (nx) y += Math.max(vh * 0.9, (nx.f - s.f) * vh * 0.022);
  });
  y += vh * 0.9; track.style.height = `${y}px`;                                    // duración del recorrido
}
function frameAt(sy) { if (sy <= map[0][0]) return 0; for (let i = 1; i < map.length; i++) { const [y0, f0] = map[i - 1], [y1, f1] = map[i]; if (sy <= y1) { const t = (sy - y0) / Math.max(1, y1 - y0); return f0 + (f1 - f0) * (t * t * (3 - 2 * t) * 0.35 + t * 0.65); } } return F - 1; }

/* ---------- dibujo ---------- */
const cv = $("#film"), ctx = cv.getContext("2d", { alpha: false }), stage = $("#stage");
let W = 0, H = 0, dpr = 1, focusX = 0.5, focusGoal = 0.5;
function resize() { dpr = Math.min(devicePixelRatio || 1, 2); W = stage.clientWidth; H = stage.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); buildMap(); need = true; }
function cover() { const s = Math.max(W / FW, H / FH), w = FW * s, h = FH * s; const x = Math.min(0, Math.max(W - w, W / 2 - focusX * w)); return { s, w, h, x, y: (H - h) / 2 }; }
function nearest(i) { for (let d = 0; d < F; d++) { if (frames[i - d]) return frames[i - d]; if (frames[i + d]) return frames[i + d]; } return null; }
let cur = 0, goal = 0, stillA = 0, need = true, lastT = performance.now(), activeStop = null;
function draw() {
  const c = cover(), i0 = Math.floor(cur), fr = cur - i0, a = frames[i0] || nearest(i0), b = frames[Math.min(F - 1, i0 + 1)];
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1;
  if (a) ctx.drawImage(a, c.x, c.y, c.w, c.h); else { ctx.fillStyle = "#efe8dc"; ctx.fillRect(0, 0, W, H); }
  if (b && fr > 0.001) { ctx.globalAlpha = fr; ctx.drawImage(b, c.x, c.y, c.w, c.h); }
  const st = activeStop && stills[activeStop.id]; if (st && stillA > 0.01) { ctx.globalAlpha = stillA; ctx.drawImage(st, c.x, c.y, c.w, c.h); }
  ctx.globalAlpha = 1;
}

/* ---------- proyección de los elementos sobre la imagen ---------- */
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function project(pose, X, ar = FW / FH) { const fw = norm(sub(pose.t, pose.p)), rt = norm(cross(fw, [0, 1, 0])), up = cross(rt, fw), d = sub(X, pose.p), z = dot(d, fw); if (z < 0.1) return null; const th = Math.tan((pose.f * Math.PI) / 360); return [0.5 + dot(d, rt) / (z * th * ar) / 2, 0.5 - dot(d, up) / (z * th) / 2]; }
const pinsEl = $("#pins");
function buildPins(stop) {
  pinsEl.innerHTML = ""; if (!stop) return;
  const pose = poseAt(stop.u, tall);
  ITEMS.filter((it) => it.stop === stop.id).forEach((it, k) => { const q = project(pose, it.at); if (!q) return;
    const b = document.createElement("button"); b.type = "button"; b.className = "pin"; b.dataset.item = it.id; b.style.setProperty("--d", `${k * 90}ms`); b.dataset.fx = q[0]; b.dataset.fy = q[1];
    b.innerHTML = `<i></i><span>${it.name}</span>`; b.setAttribute("aria-label", `Ver ${it.name}`); pinsEl.append(b); });
  const xs = [...pinsEl.children].map((b) => +b.dataset.fx); focusGoal = xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0.5;
}
function placePins() { const c = cover(); pinsEl.querySelectorAll(".pin").forEach((b) => { const x = c.x + b.dataset.fx * c.w, y = c.y + b.dataset.fy * c.h; b.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`; b.classList.toggle("off", x < 12 || x > W - 12 || y < 70 || y > H - 40); }); }

/* ---------- tarjeta de la parada y pasos ---------- */
const card = $("#stopcard"), steps = $("#steps");
steps.innerHTML = stopList.map((s, k) => `<li><button type="button" data-stop="${k}"><span>${STOPS[s.id].name}</span></button></li>`).join("");
function showStop(stop) {
  if (stop === activeStop) return; activeStop = stop; stillA = 0;
  steps.querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-current", stopList[k] === stop ? "step" : "false"));
  document.body.classList.toggle("at-stop", !!stop);
  if (!stop) { card.classList.remove("on"); buildPins(null); return; }
  const S = STOPS[stop.id], its = ITEMS.filter((it) => it.stop === stop.id);
  card.classList.remove("on"); void card.offsetWidth;
  card.querySelector(".stopcard__t").textContent = S.name; card.querySelector(".stopcard__p").textContent = S.text;
  card.querySelector(".stopcard__x").innerHTML = stop.id === "casa"
    ? `<a class="chip chip--solid" href="#maqueta">Entrar por la planta</a><a class="chip" href="#proyectos">Otro proyecto</a>`
    : its.map((it) => `<button type="button" class="chip" data-item="${it.id}">${it.name}</button>`).join("");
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
const work = $("#work"), WORK = [["assets/projects/p1-render-barra-hd.jpg", "Barra curva de madera con tira de luz"], ["assets/projects/p1-render-mesa-hd.jpg", "Mesa central con jardinera"], ["assets/projects/p1-render-banquetas-hd.jpg", "Banquetas tapizadas y mesas de mármol"], ["assets/projects/p1-planta.jpg", "Planta A102 de distribución"], ["assets/projects/p1-materiales.jpg", "Lámina de materiales"]];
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
  if (v === "casa") { openFull(); resize(); cur = goal = 0; }
  scrollTo(0, typeof top === "function" ? top() : top); cur = v === "casa" ? frameAt(scrollY) : 0;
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
const darks = $$(".elige, .p1, .obra, .sig, .enc");   // secciones oscuras bajo la cabecera
function tick(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  const sy = scrollY;
  /* portada: se desvanece y se eleva al empezar a bajar, y debajo esperan los proyectos */
  const ip = view === "inicio" ? Math.min(1, sy / (vh * 0.85)) : 1; intro.style.setProperty("--p", ip.toFixed(3)); intro.style.visibility = ip >= 1 ? "hidden" : "visible";
  if (view === "inicio" && ip > 0.3 && !elige.classList.contains("is-in")) { elige.classList.add("is-in"); if (matchMedia("(hover: none)").matches) $$(".elige .pj").forEach((a, i) => setTimeout(() => pasa(a, true), 1200 + i * 750)); }
  if (view === "inicio" && ip < 0.05) elige.classList.remove("is-in");
  if (view === "casa") film(sy, dt);
  const past = view !== "casa" || sy > track.offsetHeight - vh * 1.02; document.body.classList.toggle("past", past);
  document.body.classList.toggle("on-dark", view !== "casa" || sy > track.offsetHeight - 40 ? ip > 0.7 && darks.some((d) => { const r = d.getBoundingClientRect(); return r.top < 40 && r.bottom > 40 && !d.matches(".p1:not(.is-open), .is-paper"); }) : true);
  requestAnimationFrame(tick);
}
function film(sy, dt) {
  goal = frameAt(sy); const k = reduced ? 1 : 1 - Math.exp(-dt * 7.5); const prev = cur; cur += (goal - cur) * k; if (Math.abs(goal - cur) < 0.002) cur = goal;
  /* parada activa si estamos dentro de su pausa */
  const atStop = stopList.find((s) => Math.abs(cur - s.f) < 0.6 && sy >= s.y0 - vh * 0.08 && sy <= s.y0 + vh * 0.78);
  showStop(atStop || null);
  const stillGoal = activeStop && Math.abs(cur - activeStop.f) < 0.05 ? 1 : 0; stillA += (stillGoal - stillA) * (1 - Math.exp(-dt * 5));
  if (innerWidth < 820) focusX += ((activeStop ? focusGoal : 0.5) - focusX) * (1 - Math.exp(-dt * 3)); else focusX = 0.5;
  if (Math.abs(prev - cur) > 1e-4 || need || (stillA > 0.002 && stillA < 0.998) || innerWidth < 820) { draw(); placePins(); need = false; }
}

addEventListener("resize", () => { const was = tall; if (isTall() !== was) { setFormat(); loadAll(); fillAll(); const s = activeStop; activeStop = null; showStop(s); } resize(); });
resize(); fillAll(); loadAll(); requestAnimationFrame(tick);
if (location.hash && location.hash !== "#trabajos" && location.hash !== "#proyectos") go(location.hash, false); else { show("inicio"); if (location.hash) scrollTo(0, vh); }
