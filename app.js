/* Portfolio de Noa · primero se elige proyecto y solo existe en la página lo del proyecto elegido.
   Las obras que avanzan con el scroll están en obras.js (película: cine.js); el proyecto 01 y el contacto, en secciones.js. */
import { initSecciones } from "./secciones.js?v=4";
import { initObras, PIEZAS } from "./obras.js?v=1";
import { abreCasa } from "./casa360.js?v=3";
import { esAlto } from "./cine.js?v=1";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, V = "?v=5";   // V: súbelo al volver a renderizar
let view = "inicio", vh = innerHeight;                             // inicio (portada + elegir proyecto) · p1 · cocina · casa
const intro = $("#intro"), bar = $("#load span");

/* ---------- desplazamiento suave a una parada ---------- */
let glideRaf = 0;
function glideTo(y) { cancelAnimationFrame(glideRaf); const y0 = scrollY, d = y - y0, T = reduced ? 0 : Math.min(2200, 700 + Math.abs(d) * 0.35), t0 = performance.now();
  if (!T) return scrollTo(0, y); const step = (now) => { const t = Math.min(1, (now - t0) / T), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; scrollTo(0, y0 + d * e); if (t < 1) glideRaf = requestAnimationFrame(step); }; glideRaf = requestAnimationFrame(step); }
["wheel", "touchstart", "keydown"].forEach((t) => addEventListener(t, () => cancelAnimationFrame(glideRaf), { passive: true }));

/* ---------- ficha de una pieza de la cocina: la escena se aparta y la foto entra al lado ---------- */
const sheet = $("#sheet"); let pieza = null;
function abreFicha(id) {
  const k = PIEZAS.findIndex((p) => p.id === id), it = PIEZAS[k], el = obras.cocina.el, pin = $(`[data-pieza="${id}"]`, el); pieza = id;
  $("#sheet-img").src = `assets/cine/cocina/i-${id}.webp${V}`; $("#sheet-img").alt = it.name; $("#sheet-t").textContent = it.name; $("#sheet-pos").textContent = `${k + 1} / ${PIEZAS.length}`;
  $("#sheet-specs").innerHTML = it.specs.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("");
  const W = innerWidth, H = innerHeight, ancho = W > 820; el.style.setProperty("--dx", `${ancho ? Math.round(Math.max(-W * 0.43, Math.min(0, W * 0.28 - pin.px))) : 0}px`); el.style.setProperty("--dy", `${ancho ? 0 : Math.round(Math.max(-H * 0.6, Math.min(0, H * 0.19 - pin.py)))}px`);
  $$(".pin", el).forEach((p) => p.classList.toggle("sel", p === pin)); if (sheet.hidden) { sheet.hidden = false; void sheet.offsetWidth; document.body.classList.add("split"); } document.documentElement.style.overflow = "hidden"; $(".sheet__x").focus({ preventScroll: true });
}
function closeSheet() { if (!pieza) return; const pin = $(`[data-pieza="${pieza}"]`); pieza = null; document.body.classList.remove("split"); pin.classList.remove("sel"); document.documentElement.style.overflow = ""; setTimeout(() => { if (!pieza) sheet.hidden = true; }, reduced ? 0 : 650); pin.focus({ preventScroll: true }); }
const otra = (d) => abreFicha(PIEZAS[(PIEZAS.findIndex((p) => p.id === pieza) + d + PIEZAS.length) % PIEZAS.length].id);
const obras = initObras({ V, reduced, glideTo, abreFicha });

/* ---------- proyecto 01 y secciones de después del recorrido ---------- */
const { entraP1 } = initSecciones({ reduced });
const work = $("#work"), WORK = [["assets/projects/p1-render-barra-hd.jpg", "Barra curva de madera con tira de luz"], ["assets/projects/p1-render-mesa-hd.jpg", "Mesa central con jardinera"], ["assets/projects/p1-render-banquetas-hd.jpg", "Banquetas tapizadas y mesas de mármol"], ["assets/projects/p1-planta-limpia.png", "Planta A102 de distribución"], ["assets/projects/p1-materiales.jpg", "Lámina de materiales"]];
$("#work-thumbs").innerHTML = WORK.map(([s, a], i) => `<button type="button" data-w="${i}" aria-label="${a}"><img src="${s}" alt="" loading="lazy"></button>`).join("");
function showWork(i) { const im = $("#work-img"); im.classList.remove("in"); void im.offsetWidth; im.src = WORK[i][0]; im.alt = $("#work-cap").textContent = WORK[i][1]; im.classList.add("in"); $("#work-thumbs").querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-current", String(k === i))); }

/* ---------- proyectos: elegir, entrar, salir y pasar al siguiente ---------- */
const img = (dir, n) => `assets/${dir}/${esAlto() ? "v/" : ""}${n}.webp${V}`, foto = (k, f) => obras[k].url(f), render = (n) => `assets/projects/p1-render-${n}-hd.jpg`;
const PROY = {   // la primera imagen es exactamente el primer plano del proyecto: por eso la entrada no tiene corte
  p1: { name: "Proyecto de interiorismo", hash: "#proyecto-1", imgs: () => [render("barra"), render("mesa"), render("banquetas")] },
  cocina: { name: "Cocina con isla", hash: "#cocina", imgs: () => [foto("cocina", 112), foto("cocina", 84), foto("cocina", 48), foto("cocina", 20)] },
  casa: { name: "Casa Ejemplo", hash: "#casa-ejemplo", imgs: () => [foto("casa", 0), img("maqueta", "u-day"), img("maqueta", "g-day"), img("maqueta", "g-night")] },
};
const TITLE = document.title, elige = $(".elige"), sig = $(".sig"), wait = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
const fill = (a, k, n) => { a.dataset.ir = k; a.href = PROY[k].hash; $(".pj__img", a).innerHTML = PROY[k].imgs().slice(0, n).map((s, i) => `<img src="${s}" alt="" decoding="async" class="${i ? "" : "on"}">`).join(""); };
const fillAll = () => { $$(".elige .pj").forEach((a) => fill(a, a.dataset.ir)); if (view !== "inicio") fillSig(); };
function fillSig() { const ks = Object.keys(PROY), k = ks[(ks.indexOf(view) + 1) % ks.length], a = $(".pj", sig); fill(a, k, 1); $("strong", a).textContent = PROY[k].name; }
const toImg = (a, i) => { const l = $$("img", a), n = l[i % l.length]; l.forEach((m) => { m.classList.toggle("prev", m.classList.contains("on") && m !== n); m.classList.toggle("on", m === n); }); };
/* cada panel enseña su proyecto por dentro: al pasar por encima; en pantallas táctiles, una pasada al llegar */
function pasa(a, once) { clearInterval(a._t); if (reduced) return; let i = 0; const n = $$("img", a).length, step = () => { toImg(a, ++i); if (once && i >= n) clearInterval(a._t); }; a._t = setInterval(step, 1500); }
$$(".elige .pj").forEach((a) => {
  a.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse") return; if (obras[a.dataset.ir]) obras[a.dataset.ir].carga(8); pasa(a); });
  a.addEventListener("pointerleave", () => { clearInterval(a._t); if (!elige.classList.contains("going")) toImg(a, 0); });
});
elige.addEventListener("pointermove", (e) => { if (reduced || e.pointerType !== "mouse") return; elige.style.setProperty("--mx", (e.clientX / innerWidth - 0.5).toFixed(3)); elige.style.setProperty("--my", (e.clientY / innerHeight - 0.5).toFixed(3)); });

function show(v, top = 0) {   // cambia de mundo: solo existe en la página lo que pertenece a esa vista
  closeSheet(); cancelAnimationFrame(glideRaf); view = v; document.body.dataset.view = v;
  $$("[data-v]").forEach((e) => (e.hidden = !e.dataset.v.split(" ").includes(v)));
  document.title = v === "inicio" ? TITLE : `${PROY[v].name} · Noa Giménez Sevillano`;
  if (v !== "inicio") fillSig();
  const c = obras[v]; if (c) { c.carga(); c.medida(); c.coloca(); }
  scrollTo(0, typeof top === "function" ? top() : top); if (c) c.salta();
}
let moving = false;
async function enter(a) {     // el panel crece hasta llenar la pantalla y se convierte en el proyecto
  if (moving) return; moving = true; const k = a.dataset.ir, box = a.closest(".elige, .sig"); clearInterval(a._t); toImg(a, 0); if (obras[k]) obras[k].carga();
  box.classList.add("going"); a.classList.add("go"); const top = scrollY + box.getBoundingClientRect().top + (box === elige ? vh : 0); if (Math.abs(top - scrollY) > 2) glideTo(top);
  await Promise.all([wait(950), $("img", a).decode().catch(() => {}), obras[k] ? Promise.race([obras[k].carga(8), wait(4000)]) : 0]);
  show(k); history.pushState(null, "", PROY[k].hash); if (k === "p1") entraP1(); if (k === "cocina") obras.cocina.desmonta();
  box.classList.remove("going"); a.classList.remove("go"); moving = false;
  const h = k === "p1" ? $("#t-p1") : $("h2", obras[k].el); h.tabIndex = -1; h.focus({ preventScroll: true });
}
function back() {             // vuelta a la elección: la imagen del proyecto se recoge en su panel
  const from = view; show("inicio", () => vh); elige.classList.add("is-in"); const a = $(`.elige .pj[data-ir="${from}"]`); if (!a || reduced) return;
  toImg(a, 0); elige.classList.add("going", "quieto"); a.classList.add("go"); void a.offsetWidth; elige.classList.remove("quieto"); requestAnimationFrame(() => { elige.classList.remove("going"); a.classList.remove("go"); }); a.focus({ preventScroll: true });
}
const DEST = { "#sobre-mi": "inicio" };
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
  if (t.closest("[data-close-sheet]")) return closeSheet();
  const st = t.closest("[data-item-step]"); if (st) return otra(+st.dataset.itemStep);
  const lb = t.closest("[data-libre]"); if (lb) return abreCasa(lb.dataset.libre, V);
  if (t.closest("#start")) return go("#proyectos");
  const hm = t.closest("[data-home]"); if (hm) { e.preventDefault(); closeSheet(); return go(""); }
  if (t.closest("[data-work]")) { showWork(0); work.showModal(); return; }
  const wb = t.closest("[data-w]"); if (wb) return showWork(+wb.dataset.w);
  if (t.closest("[data-close-work]") || t === work) return work.close();
  if (pieza && !t.closest(".sheet") && !t.closest(".pin")) closeSheet();
});
addEventListener("keydown", (e) => {
  if (document.querySelector("dialog[open]")) return;
  if (e.key === "Escape") return closeSheet();
  if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
  const lado = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (pieza) { if (lado) { e.preventDefault(); otra(lado); } return; }
  const c = obras[view], d = lado || { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key]; if (!c || !d || c.y > c.el.offsetHeight - vh) return;   // dentro de una obra, las flechas van de parada en parada
  const ys = c.paradas.map((f) => f()), n = d > 0 ? ys.find((y) => y > scrollY + 4) : ys.filter((y) => y < scrollY - 4).pop(); if (n !== undefined) { e.preventDefault(); glideTo(n); }
});

/* ---------- bucle ---------- */
const darks = $$(".elige, .sig, .enc, .cine"); let lastT = performance.now();   // lo que deja la cabecera sobre fondo oscuro
function tick(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000), sy = scrollY; lastT = now;
  /* portada: se desvanece y se eleva al empezar a bajar, y debajo esperan los proyectos */
  const ip = view === "inicio" ? Math.min(1, sy / (vh * 0.85)) : 1; intro.style.setProperty("--p", ip.toFixed(3)); intro.style.visibility = ip >= 1 ? "hidden" : "visible";
  if (view === "inicio" && ip > 0.3 && !elige.classList.contains("is-in")) { elige.classList.add("is-in"); if (matchMedia("(hover: none)").matches) $$(".elige .pj").forEach((a, i) => setTimeout(() => pasa(a, true), 1200 + i * 750)); }
  if (view === "inicio" && ip < 0.05) elige.classList.remove("is-in");
  const c = obras[view]; if (c && c.y < c.el.offsetHeight) c.paso(dt);
  document.body.classList.toggle("on-dark", ip > 0.7 && darks.some((d) => { const r = d.getBoundingClientRect(); return r.top < 40 && r.bottom > 40 && !d.matches(".cine--cocina:not(.is-noche)"); }));
  requestAnimationFrame(tick);
}
window.__camara = () => (obras[view] ? [obras[view].cur, obras[view].goal] : [scrollY]).map((v) => v.toFixed(3)).join();   // para las pruebas
addEventListener("resize", () => { vh = innerHeight; let giro = false; Object.entries(obras).forEach(([k, c]) => { const g = c.formato(); giro = giro || g; if (k === view) { if (g) { c.carga(); c.cambio && c.cambio(); } c.medida(); c.coloca(); } }); if (giro) fillAll(); });
fillAll(); requestAnimationFrame(tick);
if (location.hash && location.hash !== "#trabajos" && location.hash !== "#proyectos") go(location.hash, false); else { show("inicio"); if (location.hash) scrollTo(0, vh); }
/* con la portada ya a la vista se adelanta la primera pasada de las dos películas */
Promise.all(Object.values(obras).map((c) => c.carga(8).then(() => (bar.style.transform = "scaleX(1)")))).then(() => document.body.classList.add("is-loaded"));
