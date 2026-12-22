/* Una estancia por dentro: ventana de 360° sobre la planta, que se puede ampliar a toda la pantalla. Se mira arrastrando, se anda por las puertas o por el plano
   y las piezas (ITEMS) se abren al lado con su foto y sus datos.
   Cada estancia es una panorámica renderizada (assets/pano); los datos salen de PANOS, PASOS y el plano HOUSE. */
import { PANOS, PASOS, STOPS, ITEMS, poseAt } from "./recorrido.js?v=4";
import { HOUSE } from "./plano.js?v=7";
import { Visor, Mirada, pide } from "./visor.js?v=2";

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, RAD = Math.PI / 180, TAU = 2 * Math.PI;
const corto = (a) => a - TAU * Math.round(a / TAU), ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const rooms = HOUSE.levels.flatMap((l) => l.rooms.map((r) => ({ ...r, lv: l.id }))), room = (id) => rooms.find((r) => r.id === id), nombre = (id) => (room(id) || STOPS[id]).name;
const punto = (id) => { const P = PANOS[id], q = P.key !== undefined ? poseAt(P.key) : P; return { p: q.p, rumbo: Math.atan2(q.t[0] - q.p[0], -(q.t[2] - q.p[2])) }; };
let dlg, visor, mira, V = "", id = null, sitio = null, noche = false, zoom = 1, raf = 0, last = 0, ocupado = false, lv = "g", pintar = true; const cache = new Map(), $ = (s) => dlg.querySelector(s);

/* panorámicas descargadas: la actual y las de las puertas de al lado */
const chica = () => !visor.ok || visor.max < 6144 || innerWidth < 820, clave = (k, n) => k + (n && PANOS[k].noche ? "-night" : "");
function trae(k, n) { const c = clave(k, n); if (!cache.has(c)) cache.set(c, pide(`assets/pano/${chica() ? "v/" : ""}${c}.webp${V}`).then((r) => { if (!r.ok) throw new Error(c); return r.blob(); }).catch((e) => { cache.delete(c); throw e; })); return cache.get(c).then((b) => createImageBitmap(b, { colorSpaceConversion: "none" })); }

function monta() {
  dlg = document.createElement("dialog"); dlg.className = "libre"; dlg.setAttribute("aria-labelledby", "libre-t");
  dlg.innerHTML = `<div class="libre__vista"><canvas></canvas><canvas class="libre__antes"></canvas><div class="pins"></div></div>
    <div class="libre__txt"><h2 id="libre-t" tabindex="-1"></h2><p aria-live="polite"></p></div>
    <p class="libre__guia">Arrastra para mirar y toca una puerta para pasar</p>
    <div class="libre__plano"><svg role="group" aria-label="Plano de la casa"></svg><div class="libre__niv" role="group" aria-label="Planta"><button type="button" data-niv="g">Planta baja</button><button type="button" data-niv="u">Planta alta</button></div></div>
    <div class="libre__der"><button type="button" class="btn" data-mundo="casa">Entrar en 3D</button><button type="button" class="btn btn--line" data-noche aria-pressed="false">Ver de noche</button><button class="round" type="button" data-llena aria-pressed="false" aria-label="Ver a pantalla completa"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="round" type="button" data-fuera aria-label="Salir de la casa"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button></div>
    <p class="tag">Casa Ejemplo, obra de ejemplo</p>
    <aside class="libre__pieza" aria-labelledby="pieza-t" hidden><img alt=""><button class="round" type="button" data-nopieza aria-label="Cerrar ficha"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button><div><h3 id="pieza-t" tabindex="-1"></h3><dl class="specs"></dl></div></aside>`;
  document.body.append(dlg); visor = new Visor($("canvas")); mira = new Mirada($(".libre__vista"), { puede: () => !ocupado, libre: true, alMover: () => dlg.classList.add("ya") });
  dlg.addEventListener("click", (e) => { const t = e.target, p = t.closest("[data-paso]"), r = t.closest("[data-sala]"), n = t.closest("[data-niv]");
    const it = t.closest("[data-item]"); if (it) return ficha(it.dataset.item); if (t.closest("[data-nopieza]")) return ficha(null); if (t === dlg) return dlg.close();
    if (t.closest("[data-llena]")) { const v = dlg.classList.toggle("llena"), b = $("[data-llena]"); b.setAttribute("aria-pressed", String(v)); b.setAttribute("aria-label", v ? "Volver a la ventana" : "Ver a pantalla completa"); return (pintar = true); }
    if (p) return ve(p.dataset.paso, p.at); if (r) return ve(r.dataset.sala); if (n) { lv = n.dataset.niv; return plano(); }
    if (t.closest("[data-noche]")) { noche = !noche; return cambiaLuz(); } if (t.closest("[data-fuera]")) dlg.close(); });
  dlg.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); mira.gira(e.key === "ArrowLeft" ? -0.5 : 0.5); }
    if (e.key === "ArrowUp") { e.preventDefault(); const f = [...dlg.querySelectorAll(".paso")].map((b) => [Math.abs(corto(hacia(b.at) - sitio.rumbo - mira.yaw)), b]).sort((a, b) => a[0] - b[0])[0]; if (f && f[0] < 0.9) f[1].click(); }
    if (e.key === "Enter" || e.key === " ") { const r = e.target.closest("[data-sala]"); if (r) { e.preventDefault(); ve(r.dataset.sala); } } });
  dlg.addEventListener("cancel", (e) => { if (!$(".libre__pieza").hidden) { e.preventDefault(); ficha(null); } });
  new ResizeObserver(() => (pintar = true)).observe($("canvas"));
  dlg.addEventListener("close", () => { cancelAnimationFrame(raf); document.documentElement.style.overflow = ""; visor.ok && visor.setPano(null); id = null; });
  addEventListener("resize", () => (pintar = true));
}
function ficha(k) { const p = $(".libre__pieza"), it = ITEMS.find((x) => x.id === k), de = p.dataset.de; dlg.classList.toggle("con-pieza", !!it); dlg.querySelectorAll("[data-item]").forEach((b) => b.classList.toggle("sel", b.dataset.item === k)); pintar = true;
  if (!it) { p.hidden = true; const b = de && dlg.querySelector(`[data-item="${de}"]`); delete p.dataset.de; if (b) b.focus({ preventScroll: true }); return; }
  const W = $("canvas").clientWidth, ar = W / $("canvas").clientHeight, lado = innerWidth > 820 ? Math.atan(0.42 * Math.tan(mira.f / 2) * ar) : 0; mira.vy = 0; mira.gy = mira.yaw + corto(hacia(it.at) - sitio.rumbo - mira.yaw) + lado;   // la pieza queda centrada en lo que se ve
  p.dataset.de = k; $(".libre__pieza img").src = `assets/recorrido/i-${k}.webp${V}`; $("#pieza-t").textContent = it.name; $(".libre__pieza dl").innerHTML = it.specs.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(""); p.hidden = false; $("#pieza-t").focus({ preventScroll: true }); }
const hacia = (at) => Math.atan2(at[0] - sitio.p[0], -(at[2] - sitio.p[2]));

/* plano: estancias pulsables, dónde estás y hacia dónde miras */
function plano() { const L = HOUSE.levels.find((l) => l.id === lv), rs = L.rooms.filter((r) => PANOS[r.id]), x0 = Math.min(...rs.map((r) => r.x)), y0 = Math.min(...rs.map((r) => r.y)), x1 = Math.max(...rs.map((r) => r.x + r.w)), y1 = Math.max(...rs.map((r) => r.y + r.h)), s = $(".libre__plano svg"); s.setAttribute("viewBox", `${x0 - 6} ${y0 - 6} ${x1 - x0 + 12} ${y1 - y0 + 12}`);
  s.innerHTML = rs.map((r) => `<g data-sala="${r.id}" tabindex="0" role="button" aria-label="Ir a ${r.name}" ${r.id === id ? 'aria-current="true"' : ""}><title>${r.name}</title><rect x="${r.x + 3}" y="${r.y + 3}" width="${r.w - 6}" height="${r.h - 6}" rx="7"/></g>`).join("") + `<g class="tu" ${(room(id) || { lv: "g" }).lv === lv && room(id) ? "" : 'style="display:none"'}><path d="M0 0L-38 -78A88 88 0 0 1 38 -78Z"/><circle r="11"/></g>`;
  dlg.querySelectorAll("[data-niv]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.niv === lv))); pintar = true; }

function pinta() {
  const c = $("canvas"), W = c.clientWidth, H = c.clientHeight, d = Math.min(devicePixelRatio || 1, 1.5), f = (W < H ? 82 : 66) * RAD * zoom, ar = W / H; visor.medida(Math.round(W * d), Math.round(H * d)); visor.dibuja({ pan: 1, vista: { yaw: mira.yaw, pitch: mira.pitch, f } }); mira.f = f;
  const h = sitio.rumbo + mira.yaw, th = Math.tan(f / 2), cp = Math.cos(mira.pitch), sp = Math.sin(mira.pitch);
  dlg.querySelectorAll(".pin").forEach((b) => { const v = [b.at[0] - sitio.p[0], b.at[1] - sitio.p[1], b.at[2] - sitio.p[2]], x = v[0] * Math.cos(h) + v[2] * Math.sin(h), a = v[0] * Math.sin(h) - v[2] * Math.cos(h), z = a * cp + v[1] * sp, y = v[1] * cp - a * sp, px = (0.5 + x / (z * th * ar) / 2) * W, py = Math.min(H - 64, (0.5 - y / (z * th) / 2) * H);
    b.classList.toggle("off", z < 0.2 || px < 20 || px > W - 20 || py < 60); b.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`; });
  const tu = $(".tu"); if (tu) tu.setAttribute("transform", `translate(${sitio.p[0] * 50} ${sitio.p[2] * 50}) rotate(${h / RAD})`);
}
function bucle(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (id && (mira.paso(dt, 11) || pintar || ocupado)) { pintar = false; pinta(); } raf = requestAnimationFrame(bucle); }
/* foto de lo que se ve ahora, que se acerca y se desvanece sobre la estancia nueva: el paso por la puerta */
function congela(anda) { const a = $(".libre__antes"), c = $("canvas"); pinta(); a.width = c.width; a.height = c.height; a.getContext("2d").drawImage(c, 0, 0); a.className = "libre__antes on"; void a.offsetWidth; requestAnimationFrame(() => a.classList.add("fuera", anda ? "anda" : "quieta")); }
const anima = (ms, fn) => new Promise((res) => { if (reduced) { fn(1); return res(); } const t0 = performance.now(), s = (n) => { const t = Math.min(1, (n - t0) / ms); fn(t); t < 1 ? requestAnimationFrame(s) : res(); }; requestAnimationFrame(s); });

async function ve(k, puerta) {
  if (ocupado || k === id || !PANOS[k]) return; ocupado = true; dlg.classList.add("pasando"); const bm = trae(k, noche); bm.catch(() => {});
  let rumbo = null; if (id && !puerta) { const d = (PASOS[id] || []).find(([n]) => n === k); puerta = d && d[1]; }
  if (puerta && id) { rumbo = hacia(puerta); const y0 = mira.yaw, dy = corto(rumbo - sitio.rumbo - y0), p0 = mira.pitch; await anima(350 + Math.abs(dy) * 260, (t) => { const e = ease(t); mira.yaw = mira.gy = y0 + dy * e; mira.pitch = mira.gp = p0 * (1 - e); zoom = 1 - 0.24 * e; }); }
  let im; try { im = await bm; } catch { ocupado = false; zoom = 1; dlg.classList.remove("pasando"); $(".libre__txt p").textContent = "No se ha podido cargar esta estancia. Prueba otra vez."; return; }
  if (!dlg.open) { im.close(); ocupado = false; return; }
  if (id) congela(!!puerta); visor.setPano(im); im.close(); id = k; sitio = punto(k); mira.vy = 0; mira.yaw = mira.gy = rumbo === null ? 0 : corto(rumbo - sitio.rumbo); mira.pitch = mira.gp = -0.06;
  /* si se entra mirando a una pared, gira hacia la vista buena de la estancia */
  const r = room(k); lv = r ? r.lv : "g"; $("h2").textContent = nombre(k); $(".libre__txt p").textContent = r ? `${r.note} ${((r.w * r.h) / 2500).toFixed(1).replace(".", ",")} m².` : STOPS[k].text; const nb = $("[data-noche]"); nb.hidden = !PANOS[k].noche; nb.setAttribute("aria-pressed", String(noche)); nb.textContent = noche ? "Ver de día" : "Ver de noche";
  ficha(null); $("[data-mundo]").dataset.sala = k; const pins = $(".pins"); pins.innerHTML = ""; ITEMS.filter((x) => x.stop === k).forEach((x) => { const b = document.createElement("button"); b.type = "button"; b.className = "pin"; b.dataset.item = x.id; b.at = x.at; b.innerHTML = `<i></i><span>${x.name}</span>`; b.setAttribute("aria-label", `Ver ${x.name}`); pins.append(b); }); (PASOS[k] || []).forEach(([n, at]) => { const b = document.createElement("button"); b.type = "button"; b.className = "pin paso"; b.dataset.paso = n; b.at = at; b.innerHTML = `<i></i><span>${nombre(n)}</span>`; b.setAttribute("aria-label", `Pasar a ${nombre(n)}`); pins.append(b); }); plano(); dlg.classList.remove("pasando");
  const giro = mira.yaw; await anima(rumbo === null ? 500 : 900 + Math.abs(giro) * 250, (t) => { const e = ease(t); zoom = 1.1 - 0.1 * e; if (rumbo !== null) mira.yaw = mira.gy = giro * (1 - e); }); zoom = 1; ocupado = false; pintar = true;
  (PASOS[k] || []).forEach(([n]) => { const c = clave(n, noche); if (!cache.has(c)) cache.set(c, pide(`assets/pano/${chica() ? "v/" : ""}${c}.webp${V}`).then((r2) => { if (!r2.ok) throw new Error(c); return r2.blob(); }).catch((e) => { cache.delete(c); throw e; })); cache.get(c).catch(() => {}); });
}
async function cambiaLuz() { const k = id, im = await trae(k, noche).catch(() => null); if (!im || k !== id) return; congela(false); visor.setPano(im); im.close(); pintar = true; const b = $("[data-noche]"); b.setAttribute("aria-pressed", String(noche)); b.textContent = noche ? "Ver de día" : "Ver de noche"; }

export function abreCasa(k, v, deNoche) { V = v; if (!dlg) monta(); if (!visor.ok) return; if (deNoche !== undefined) noche = deNoche; document.documentElement.style.overflow = "hidden"; if (!dlg.open) { dlg.classList.remove("llena"); dlg.showModal(); } last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(bucle); ve(k); $("h2").focus({ preventScroll: true }); }
