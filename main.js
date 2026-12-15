import { createWorld } from "./world.js?v=2";
import { PLAN_P1 } from "./plans.js";
import { createFolder } from "./folder.js?v=12";
import { createPlano, HOUSE } from "./plano.js?v=2";

const $ = (s, r = document) => r.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;

/* ---- el proyecto: solo material real de Noa Giménez Sevillano ---- */
const PROJECT = {
  title: "Proyecto de interiorismo",
  meta: "Planta, materiales y renders",
  desc: "Barra curva de madera y piedra verde, banquetas tapizadas en verde oliva, mesa redonda central con jardinera, barra alta con taburetes de bouclé amarillo, ladrillo visto encalado y paneles de lamas de madera.",
  facts: [["Documentación", "Planta A102 y láminas de materiales"], ["Imágenes", "3 renders"]],
};
const VIEWS = [
  { id: "v1", src: "assets/projects/p1-planta.jpg", title: "Planta de distribución", tag: "Plano A102", alt: "Planta de distribución, plano A102" },
  { id: "v2", src: "assets/projects/p1-materiales.jpg", title: "Láminas de materiales", tag: "Axonometría", alt: "Axonometría con los materiales señalados" },
  { id: "v3", src: "assets/projects/p1-render-barra-hd.jpg", title: "Barra curva y entrada", tag: "Render", alt: "Render de la barra curva de madera con tira de luz, pilar de ladrillo y barra alta con taburetes" },
  { id: "v4", src: "assets/projects/p1-render-mesa-hd.jpg", title: "Mesa central y vitrina", tag: "Render", alt: "Render de la mesa redonda central con planta, vitrina de fruta y barra alta" },
  { id: "v5", src: "assets/projects/p1-render-banquetas-hd.jpg", title: "Banquetas y apliques", tag: "Render", alt: "Render de las banquetas verdes, mesas de mármol, apliques de madera y círculo de musgo" },
];
/* lienzos de los marcos (recorte centrado de cada imagen) */
VIEWS.forEach((v) => { v.canvas = document.createElement("canvas"); v.canvas.width = 1280; v.canvas.height = 896; const g = v.canvas.getContext("2d"); g.fillStyle = "#e9e3d6"; g.fillRect(0, 0, 1280, 896);
  const im = new Image(); im.onload = () => { const s = Math.max(1280 / im.width, 896 / im.height), w = im.width * s, h = im.height * s; g.drawImage(im, (1280 - w) / 2, (896 - h) / 2, w, h); v.loaded = true; window.__world && window.__world.refreshFrames(); window.__framesReady = (window.__framesReady || 0) + 1; }; im.src = v.src; });

/* ---- lista DOM (espejo accesible de los marcos 3D) ---- */
const plist = $("#plist");
plist.innerHTML = VIEWS.map((v) => `<li><button type="button" data-id="${v.id}" aria-haspopup="dialog"><b>${v.title}</b><span>${v.tag}</span></button></li>`).join("");

/* ---- detalle de proyecto ---- */
const dlg = $("#pd"); let opener = null;
function openProject(id, from) {
  opener = from || document.activeElement;
  $("#pd-meta").textContent = PROJECT.meta; $("#pd-title").textContent = PROJECT.title; $("#pd-desc").textContent = PROJECT.desc;
  $("#pd-facts").innerHTML = PROJECT.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
  const gal = $("#pd-gallery"); gal.innerHTML = "";
  VIEWS.forEach((v) => { const f = document.createElement("figure"); f.id = "pd-" + v.id; f.style.cssText = "margin:0;display:grid;gap:6px"; const im = new Image(); im.src = v.src; im.alt = v.alt; im.loading = "lazy"; im.style.cssText = "width:100%;height:auto;border-radius:10px;background:#fff"; const c = document.createElement("figcaption"); c.textContent = v.title + " · " + v.tag; c.style.cssText = "font-size:13px;color:#55514c"; f.append(im, c); gal.append(f); });
  dlg.showModal(); const t = document.getElementById("pd-" + id); if (t && id !== "v1") requestAnimationFrame(() => dlg.scrollTo({ top: t.offsetTop - 60 }));
}
plist.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) openProject(b.dataset.id, b); });
$("#pd-close").addEventListener("click", () => dlg.close());
dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener("close", () => { dlg.style.transform = ""; opener && opener.focus && opener.focus(); });
/* hoja arrastrable (Emil): 1:1 con el dedo, fricción hacia arriba, cierre por velocidad de suelta */
(function () {
  const handle = $("#pd-handle"); let pid = null, startY = 0, dy = 0, samples = [];
  const damp = (v) => (v < 0 ? -Math.sqrt(-v) * 2 : v);
  handle.addEventListener("pointerdown", (e) => { if (pid !== null) return; pid = e.pointerId; startY = e.clientY; dy = 0; samples = [[performance.now(), e.clientY]]; handle.setPointerCapture(pid); dlg.removeAttribute("data-snapping"); dlg.setAttribute("data-dragging", ""); });
  handle.addEventListener("pointermove", (e) => { if (e.pointerId !== pid) return; dy = e.clientY - startY; const now = performance.now(); samples.push([now, e.clientY]); while (samples.length > 2 && now - samples[0][0] > 100) samples.shift(); dlg.style.transform = `translateY(${damp(dy)}px)`; });
  const end = (e) => { if (e.pointerId !== pid) return; handle.releasePointerCapture(pid); pid = null; dlg.removeAttribute("data-dragging");
    const now = performance.now(), [t0, y0] = samples[0], [t1, y1] = samples[samples.length - 1]; const v = now - t1 > 100 ? 0 : (y1 - y0) / Math.max(t1 - t0, 1);
    if (e.type !== "pointercancel" && (dy > dlg.offsetHeight * 0.4 || v > 0.5)) { dlg.close(); dlg.style.transform = ""; }
    else { dlg.setAttribute("data-snapping", ""); dlg.style.transform = ""; dlg.addEventListener("transitionend", () => dlg.removeAttribute("data-snapping"), { once: true }); } };
  handle.addEventListener("pointerup", end); handle.addEventListener("pointercancel", end);
})();

/* ---- mundo + scroll del proyecto ---- */
const sections = [...document.querySelectorAll(".ch")];
const rail = $("#rail");
const NAMES = ["Inicio", "Planta", "Materiales", "Ambiente", "Proyecto", "Sobre mí", "Contacto"];
rail.innerHTML = NAMES.map((n, i) => `<li><button type="button" aria-label="${n}" data-go="${i}"></button></li>`).join("");
const projectEl = $("#project");

const world = createWorld($("#world"), {
  reduced,
  frames: VIEWS.map((v) => ({ id: v.id, canvas: v.canvas })),
  onHover: (id) => { plist.querySelectorAll("button").forEach((b) => b.classList.toggle("is-hot", b.dataset.id === id)); $("#world").style.cursor = id ? "pointer" : ""; },
  onPick: (id) => openProject(id),
  onReady: () => root.classList.add("world-ready"),
});

/* ---- mapa de planos: cada trabajo es una lámina; solo el 01 tiene material real, el resto son huecos por rellenar ---- */
const PROJECTS = [
  { id: "p1", real: true, plan: true, title: PROJECT.title, meta: PROJECT.meta, desc: PROJECT.desc, tags: "Planta · Materiales · Renders" },
  { id: "p2", example: true, plan: true, title: HOUSE.title, meta: HOUSE.meta, mini: { w: 700, d: 420, x0: 30, y0: 30, levels: HOUSE.levels } },
  { id: "p3" }, { id: "p4" }, { id: "p5" },
];

if (!world) { root.classList.add("no-gl"); sections.forEach((s) => s.classList.add("is-active")); }

let conductor = null, anim = 0, activeCh = -1, setActive = () => {};
const cancel = () => { if (anim) { cancelAnimationFrame(anim); anim = 0; } };
if (world) {
  /* capítulo activo = el más cercano a la posición real del scroll (no exige llegar al píxel exacto del ancla) */
  activeCh = -1;
  setActive = (i) => {
    if (i === activeCh) return; activeCh = i;
    sections.forEach((el, k) => el.classList.toggle("is-active", k === i));
    if (root.dataset.view === "project") document.body.dataset.tone = sections[i].dataset.tone;
    rail.querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-current", k === i ? "true" : "false"));
  };
  conductor = createScrollConductor({
    sections, damping: 2.4, reducedMotion: reduced,
    onUpdate: (s) => { world.set(reduced ? Math.round(s.exact) : s.smooth); setActive(Math.max(0, Math.min(sections.length - 1, Math.round(s.exact)))); },
  });
  /* desplazamiento propio, lento y cancelable: el viaje de cámara se disfruta, no se salta */
  ["wheel", "touchstart", "keydown", "pointerdown"].forEach((t) => addEventListener(t, (e) => { if (t === "pointerdown" && e.target.closest("[data-go],[data-next]")) return; cancel(); }, { passive: true }));
  var glide = (i) => {
    cancel(); const a = conductor.getState().anchors; if (!a.length) return; const to = a[Math.max(0, Math.min(a.length - 1, i))], from = scrollY;
    if (reduced || Math.abs(to - from) < 2) { scrollTo(0, to); return; }
    const dur = Math.min(3600, 1500 + Math.abs(to - from) * 0.9), t0 = performance.now();
    const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const step = (now) => { const t = Math.min(1, (now - t0) / dur); scrollTo(0, from + (to - from) * ease(t)); anim = t < 1 ? requestAnimationFrame(step) : 0; };
    anim = requestAnimationFrame(step);
  };
  // botón "Siguiente" en cada capítulo
  sections.forEach((sec, i) => {
    const card = sec.querySelector(".card"); if (!card || i === sections.length - 1) return;
    const b = document.createElement("button"); b.type = "button"; b.className = "next"; b.dataset.next = i + 1;
    b.innerHTML = `<span>Siguiente</span><svg viewBox="0 0 12 12" width="14" height="14" aria-hidden="true"><path d="M6 1.5v9M2.5 7 6 10.5 9.5 7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    b.setAttribute("aria-label", `Siguiente: ${NAMES[i + 1]}`); card.append(b);
  });
  document.addEventListener("click", (e) => { const n = e.target.closest("[data-next]"); if (n) glide(+n.dataset.next); });
  document.addEventListener("click", (e) => { const t = e.target.closest("[data-go]"); if (t) { e.preventDefault(); glide(+t.dataset.go); } });
  window.__world = world; window.__conductor = conductor; if (window.__framesReady) world.refreshFrames();
}

/* ---- vistas: portada → mapa → proyecto ---- */
let view = null, timer = 0;
const HASH = { home: "", folder: "#trabajos", project: "#proyecto-1" };
const planoApi = createPlano($("#xplan"));
const folderApi = createFolder($("#folder"), { projects: PROJECTS, views: VIEWS, plan: PLAN_P1, enter: () => setView("project"), openPlan: (id) => planoApi.open(id) });
function setView(v, { push = true, origin = null } = {}) {
  if (v === view) return;
  const prev = view; view = v; clearTimeout(timer);
  if (push) history.pushState({ v }, "", location.pathname + location.search + HASH[v]);
  if (prev === "project") { conductor && conductor.stop(); activeCh = -1; cancel(); projectEl.hidden = true; scrollTo(0, 0); document.body.dataset.tone = "light"; }
  if (prev === "folder") folderApi.leave();
  if (v === "project") {
    world && (world.setMode("scroll"), world.set(0), world.replayIntro());
    projectEl.hidden = false; scrollTo(0, 0); root.dataset.view = "project"; void projectEl.offsetHeight;
    conductor && (conductor.start(), activeCh = -1, setActive(Math.max(0, Math.min(sections.length - 1, Math.round(conductor.getState().exact)))));
    if (!world) sections.forEach((s) => s.classList.add("is-active"));
    return;
  }
  root.dataset.view = v; document.body.dataset.tone = "light";
  if (v === "folder") {
    world && world.setMode("paused"); folderApi.enter();
  }
  if (v === "home") { world && world.setMode("paused"); const h = $("#home"); h.classList.remove("play"); void h.offsetWidth; h.classList.add("play"); }
  const t = v === "home" ? $("#home .go") : null; t && !push && 0;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-view]"); if (b) setView(b.dataset.view);
});
addEventListener("keydown", (e) => { if (e.key === "Escape" && !dlg.open && !planoApi.isOpen && !document.querySelector("dialog[open]")) { if (view === "folder") setView("home"); else if (view === "project") setView("folder"); } });
const fromHash = () => (location.hash === "#trabajos" || location.hash === "#planos" ? "folder" : location.hash === "#proyecto-1" ? "project" : "home");
addEventListener("popstate", () => setView(fromHash(), { push: false }));
history.replaceState({ v: fromHash() }, "");
setView(fromHash(), { push: false });

/* portada: parallax suave del dibujo con el puntero (solo con ratón) */
{
  const art = $(".home__art");
  if (art && !reduced && matchMedia("(hover:hover) and (pointer:fine)").matches) {
    addEventListener("pointermove", (e) => {
      if (view !== "home") return;
      art.style.setProperty("--px", ((e.clientX / innerWidth - .5) * 2).toFixed(3));
      art.style.setProperty("--py", ((e.clientY / innerHeight - .5) * 2).toFixed(3));
    }, { passive: true });
  }
}

/* sobre mí */
{
  const ab = $("#about");
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-about]")) { ab.showModal(); return; }
    if (e.target === ab) ab.close();
  });
}

