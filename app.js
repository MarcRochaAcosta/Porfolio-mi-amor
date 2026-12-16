/* Portfolio · recorrido pre-renderizado guiado por el scroll.
   Los fotogramas se dibujan en un canvas con fundido entre vecinos y un scroll suavizado (lerp),
   con pausas en cada estancia donde aparece la imagen en alta calidad y los elementos pulsables. */
import { KEYS, STOPS, ITEMS, poseAt, buildFrames } from "./recorrido.js?v=1";
import { createPlano } from "./plano.js?v=4";

const $ = (s, r = document) => r.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const US = buildFrames(6, 10), F = US.length;                     // valor u de cada fotograma
const pad = (n) => String(n).padStart(3, "0");
const DIR = Math.min(screen.width, screen.height) < 600 ? "assets/recorrido/m/" : "assets/recorrido/";
const FW = 16, FH = 9;                                              // proporción de los fotogramas
const stopList = KEYS.map((k, i) => (k.stop ? { id: k.stop, u: i, f: US.findIndex((u) => Math.abs(u - i) < 1e-6) } : null)).filter(Boolean);

/* ---------- carga progresiva de fotogramas ---------- */
const frames = new Array(F).fill(null), stills = {};
let loaded = 0;
function load(src) { return new Promise((res) => { const im = new Image(); im.decoding = "async"; im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => res(im)); im.onerror = () => res(null); im.src = src; }); }
async function loadAll() {
  const order = [0, ...stopList.map((s) => s.f)]; for (let i = 0; i < F; i += 8) order.push(i); for (let i = 0; i < F; i += 2) order.push(i); for (let i = 0; i < F; i++) order.push(i);
  const seen = new Set(), queue = order.filter((i) => !seen.has(i) && seen.add(i));
  stopList.forEach((s) => load(`assets/recorrido/s-${s.id}.jpg`).then((im) => (stills[s.id] = im)));
  let next = 0; const worker = async () => { while (next < queue.length) { const i = queue[next++]; frames[i] = await load(`${DIR}f${pad(i)}.jpg`); loaded++; bar.style.transform = `scaleX(${loaded / F})`; if (loaded === F) document.body.classList.add("is-loaded"); } };
  await Promise.all(Array.from({ length: 6 }, worker));
}
const bar = $("#load span");

/* ---------- mapa scroll → fotograma (con pausas en cada parada) ---------- */
const track = $("#track"), intro = $("#intro");
let map = [], vh = innerHeight;
function buildMap() {
  vh = innerHeight; map = []; let y = vh;                           // el primer alto de pantalla es la portada
  const HOLD = vh * 0.7;
  stopList.forEach((s, k) => {
    map.push([y, s.f]); y += HOLD; map.push([y, s.f]); s.y0 = y - HOLD; s.y = y - HOLD / 2;
    const nx = stopList[k + 1]; if (nx) y += Math.max(vh * 0.9, (nx.f - s.f) * vh * 0.022);
  });
  y += vh * 0.9; track.style.height = `${y}px`;                                    // pista: portada + recorrido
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
function project(pose, X) { const fw = norm(sub(pose.t, pose.p)), rt = norm(cross(fw, [0, 1, 0])), up = cross(rt, fw), d = sub(X, pose.p), z = dot(d, fw); if (z < 0.1) return null; const th = Math.tan((pose.f * Math.PI) / 360); return [0.5 + dot(d, rt) / (z * th * (FW / FH)) / 2, 0.5 - dot(d, up) / (z * th) / 2]; }
const pinsEl = $("#pins");
function buildPins(stop) {
  pinsEl.innerHTML = ""; if (!stop) return;
  const pose = poseAt(stop.u);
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
  card.querySelector(".stopcard__k").textContent = S.kicker; card.querySelector(".stopcard__t").textContent = S.name; card.querySelector(".stopcard__p").textContent = S.text;
  card.querySelector(".stopcard__x").innerHTML = stop.id === "casa"
    ? `<button type="button" class="chip chip--solid" data-plan>Explorar el plano</button><a class="chip" href="#trabajos">Ver trabajos</a>`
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
  $("#sheet-img").src = `assets/recorrido/i-${it.id}.jpg`; $("#sheet-img").alt = it.name;
  $("#sheet-k").textContent = STOPS[it.stop].name; $("#sheet-t").textContent = it.name;
  $("#sheet-specs").innerHTML = it.specs.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("");
  $("#sheet-pos").textContent = `${k + 1} / ${list.length}`;
  const pin = pinsEl.querySelector(`[data-item="${id}"]`), c = cover(), px = pin ? c.x + pin.dataset.fx * c.w : W / 2;
  const leftW = innerWidth > 820 ? W * 0.56 : W; stage.style.setProperty("--shift", `${Math.round(Math.max(-W * 0.3, Math.min(W * 0.3, leftW / 2 - px)))}px`);
  pinsEl.querySelectorAll(".pin").forEach((p) => p.classList.toggle("sel", p.dataset.item === id));
  if (sheet.hidden) { sheet.hidden = false; requestAnimationFrame(() => document.body.classList.add("split")); }
  document.documentElement.style.overflow = "hidden";
  $(".sheet__x", sheet).focus({ preventScroll: true });
}
function closeSheet() { if (sheet.hidden) return; document.body.classList.remove("split"); pinsEl.querySelectorAll(".sel").forEach((p) => p.classList.remove("sel")); document.documentElement.style.overflow = ""; const it = openItem; openItem = null; setTimeout(() => { if (!openItem) sheet.hidden = true; }, 650); const pin = it && pinsEl.querySelector(`[data-item="${it.id}"]`); pin && pin.focus({ preventScroll: true }); }

/* ---------- plano y proyecto 01 ---------- */
const plano = createPlano($("#xplan"), { onClose: () => (document.documentElement.style.overflow = "") });
const work = $("#work"), WORK = [["assets/projects/p1-render-barra-hd.jpg", "Barra curva de madera con tira de luz"], ["assets/projects/p1-render-mesa-hd.jpg", "Mesa central con jardinera"], ["assets/projects/p1-render-banquetas-hd.jpg", "Banquetas tapizadas y mesas de mármol"], ["assets/projects/p1-planta.jpg", "Planta A102 de distribución"], ["assets/projects/p1-materiales.jpg", "Lámina de materiales"]];
$("#work-thumbs").innerHTML = WORK.map(([s, a], i) => `<button type="button" data-w="${i}" aria-label="${a}"><img src="${s}" alt="" loading="lazy"></button>`).join("");
function showWork(i) { const im = $("#work-img"); im.classList.remove("in"); void im.offsetWidth; im.src = WORK[i][0]; im.alt = WORK[i][1]; im.classList.add("in"); $("#work-thumbs").querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-current", String(k === i))); }

/* ---------- eventos ---------- */
document.addEventListener("click", (e) => {
  const t = e.target;
  const it = t.closest("[data-item]"); if (it) return openSheet(it.dataset.item);
  if (t.closest("[data-close-sheet]")) return closeSheet();
  const st = t.closest("[data-item-step]"); if (st && openItem) { const list = ITEMS.filter((x) => x.stop === openItem.stop); return openSheet(list[(list.indexOf(openItem) + +st.dataset.itemStep + list.length) % list.length].id); }
  const sp = t.closest("[data-stop]"); if (sp) { closeSheet(); return glideTo(stopList[+sp.dataset.stop].y); }
  if (t.closest("#start")) return glideTo(stopList[0].y);
  if (t.closest("[data-plan]")) { document.documentElement.style.overflow = "hidden"; return plano.open("p2"); }
  const hm = t.closest("[data-home]"); if (hm) { e.preventDefault(); closeSheet(); return glideTo(0); }
  const wk = t.closest("[data-work]"); if (wk) { if (wk.dataset.work === "casa") return glideTo(stopList[0].y); showWork(0); work.showModal(); return; }
  const wb = t.closest("[data-w]"); if (wb) return showWork(+wb.dataset.w);
  if (t.closest("[data-close-work]") || t === work) return work.close();
  if (document.body.classList.contains("split") && !t.closest(".sheet") && !t.closest(".pin")) closeSheet();
});
addEventListener("keydown", (e) => {
  if (plano.isOpen || work.open) return;
  if (e.key === "Escape") return closeSheet();
  if (!sheet.hidden) { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); $(`[data-item-step="${e.key === "ArrowRight" ? 1 : -1}"]`).click(); } return; }
  const inTrack = scrollY < track.offsetHeight - vh * 0.5; if (!inTrack) return;
  if (["ArrowDown", "PageDown", "ArrowRight", " "].includes(e.key) || ["ArrowUp", "PageUp", "ArrowLeft"].includes(e.key)) {
    e.preventDefault(); const dir = ["ArrowUp", "PageUp", "ArrowLeft"].includes(e.key) ? -1 : 1, ys = [0, ...stopList.map((s) => s.y)];
    const k = dir > 0 ? ys.findIndex((y) => y > scrollY + 4) : ys.map((y, i) => (y < scrollY - 4 ? i : -1)).filter((i) => i >= 0).pop();
    if (k >= 0 && k !== undefined) glideTo(ys[k]); else if (dir > 0) glideTo(track.offsetHeight);
  }
});

/* ---------- bucle ---------- */
function tick(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  const sy = scrollY; goal = frameAt(sy);
  const k = reduced ? 1 : 1 - Math.exp(-dt * 7.5); const prev = cur; cur += (goal - cur) * k; if (Math.abs(goal - cur) < 0.002) cur = goal;
  /* portada: se desvanece y se eleva al empezar a bajar */
  const ip = Math.min(1, sy / (vh * 0.85)); intro.style.setProperty("--p", ip.toFixed(3)); intro.style.visibility = ip >= 1 ? "hidden" : "visible";
  /* parada activa si estamos dentro de su pausa */
  const atStop = stopList.find((s) => Math.abs(cur - s.f) < 0.6 && sy >= s.y0 - vh * 0.08 && sy <= s.y0 + vh * 0.78);
  showStop(ip > 0.6 ? atStop || null : null);
  const stillGoal = activeStop && Math.abs(cur - activeStop.f) < 0.05 ? 1 : 0; stillA += (stillGoal - stillA) * (1 - Math.exp(-dt * 5));
  if (innerWidth < 820) focusX += ((activeStop ? focusGoal : 0.5) - focusX) * (1 - Math.exp(-dt * 3)); else focusX = 0.5;
  if (Math.abs(prev - cur) > 1e-4 || need || (stillA > 0.002 && stillA < 0.998) || innerWidth < 820) { draw(); placePins(); need = false; }
  document.body.classList.toggle("past", sy > track.offsetHeight - vh * 1.02);
  requestAnimationFrame(tick);
}

addEventListener("resize", resize);
resize(); loadAll(); requestAnimationFrame(tick);
if (location.hash === "#trabajos" || location.hash === "#sobre-mi" || location.hash === "#contacto") setTimeout(() => $(location.hash).scrollIntoView(), 50);
