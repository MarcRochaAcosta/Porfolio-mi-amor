import { createWorld } from "./world.js";

const $ = (s, r = document) => r.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;

/* ---- proyectos de ejemplo (sustituir por los reales) ---- */
const PROJECTS = [
  { id: "p1", title: "Reforma de vivienda de 112 m²", type: "Vivienda", year: "2025", area: "112 m²", scope: "Diseño y dirección de obra", desc: "Reforma integral de un piso de los años treinta: nueva distribución, carpinterías a medida y paleta cálida de materiales naturales." },
  { id: "p2", title: "Restaurante de 60 cubiertos", type: "Hostelería", year: "2025", area: "180 m²", scope: "Diseño, obra y estilismo", desc: "Local con cocina vista, barra de piedra e iluminación en capas para servicio de mediodía y noche." },
  { id: "p3", title: "Oficinas para 30 personas", type: "Oficinas", year: "2024", area: "320 m²", scope: "Proyecto de ejecución y obra", desc: "Espacio de trabajo con salas acústicas, zona de comedor y mobiliario modular." },
  { id: "p4", title: "Showroom de textil", type: "Comercio", year: "2024", area: "95 m²", scope: "Diseño y estilismo", desc: "Tienda de textil de hogar con expositores a medida y un recorrido pensado para tocar el producto." },
  { id: "p5", title: "Ático con terraza", type: "Vivienda", year: "2023", area: "78 m²", scope: "Diseño y dirección de obra", desc: "Ático con terraza integrada al salón, cocina abierta y almacenamiento oculto en todo el perímetro." },
  { id: "p6", title: "Cafetería de barrio", type: "Hostelería", year: "2023", area: "64 m²", scope: "Diseño y obra", desc: "Cafetería con barra continua, bancos tapizados y suelo de terrazo restaurado." },
];

/* ---- ilustraciones abstractas para los marcos (no son fotografías) ---- */
const PAL = [["#c9b8a0", "#256f82", "#0a0a0a"], ["#256f82", "#e6dccb", "#0a0a0a"], ["#e3dccf", "#b8643f", "#1b4f5d"], ["#1b2a30", "#c99a4b", "#e3dccf"], ["#d9cdb8", "#4c6b4a", "#0a0a0a"], ["#b8643f", "#f0e6d6", "#141414"]];
function art(i, w = 600, h = 800) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); const [bg, a, b] = PAL[i % PAL.length];
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = a;
  if (i % 3 === 0) { g.beginPath(); g.moveTo(w * .2, h * .85); g.lineTo(w * .2, h * .4); g.arc(w * .5, h * .4, w * .3, Math.PI, 0); g.lineTo(w * .8, h * .85); g.closePath(); g.fill(); g.fillStyle = b; g.fillRect(w * .1, h * .85, w * .8, h * .03); }
  else if (i % 3 === 1) { g.beginPath(); g.arc(w * .5, h * .38, w * .26, 0, Math.PI * 2); g.fill(); g.fillStyle = b; g.fillRect(w * .15, h * .66, w * .7, h * .05); g.fillRect(w * .25, h * .71, w * .05, h * .16); g.fillRect(w * .7, h * .71, w * .05, h * .16); }
  else { g.fillRect(w * .15, h * .2, w * .32, h * .6); g.fillStyle = b; g.fillRect(w * .53, h * .2, w * .32, h * .28); g.fillStyle = a; g.globalAlpha = .55; g.fillRect(w * .53, h * .52, w * .32, h * .28); g.globalAlpha = 1; }
  g.strokeStyle = b; g.globalAlpha = .35; g.lineWidth = 2; g.strokeRect(w * .06, h * .05, w * .88, h * .9); g.globalAlpha = 1;
  return c;
}
PROJECTS.forEach((p, i) => (p.canvas = art(i)));

/* ---- lista DOM (espejo accesible de los marcos 3D) ---- */
const plist = $("#plist");
plist.innerHTML = PROJECTS.map((p) => `<li><button type="button" data-id="${p.id}" aria-haspopup="dialog"><b>${p.title}</b><span>${p.type} · ${p.year}</span></button></li>`).join("");

/* ---- detalle de proyecto ---- */
const dlg = $("#pd"); let opener = null;
function openProject(id, from) {
  const p = PROJECTS.find((x) => x.id === id); if (!p) return; opener = from || document.activeElement;
  $("#pd-meta").textContent = `${p.type} · ${p.year}`; $("#pd-title").textContent = p.title; $("#pd-desc").textContent = p.desc;
  $("#pd-facts").innerHTML = [["Superficie", p.area], ["Alcance", p.scope], ["Año", p.year]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
  const gal = $("#pd-gallery"); gal.innerHTML = "";
  [0, 1, 2].forEach((n) => { const cv = art(PROJECTS.indexOf(p) + n, 800, 600); cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "Ilustración, fotografía pendiente"); gal.append(cv); });
  dlg.showModal();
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

/* ---- mundo + scroll ---- */
const sections = [...document.querySelectorAll(".ch")];
const rail = $("#rail");
const NAMES = ["Plano", "Obra", "Diseño", "Estilismo", "Proyectos", "Estudio", "Contacto"];
rail.innerHTML = NAMES.map((n, i) => `<li><button type="button" aria-label="${n}" data-go="${i}"></button></li>`).join("");

const world = createWorld($("#world"), {
  reduced,
  frames: PROJECTS.map((p) => ({ id: p.id, canvas: p.canvas })),
  onHover: (id) => { plist.querySelectorAll("button").forEach((b) => b.classList.toggle("is-hot", b.dataset.id === id)); $("#world").style.cursor = id ? "pointer" : ""; },
  onPick: (id) => openProject(id),
});

if (!world) { root.classList.add("no-gl"); sections.forEach((s) => s.classList.add("is-active")); }
else {
  const conductor = createScrollConductor({
    sections, damping: 5.2, reducedMotion: reduced,
    onUpdate: (s) => world.set(reduced ? Math.round(s.exact) : s.smooth),
    onChapterChange: (i) => {
      sections.forEach((el, k) => el.classList.toggle("is-active", k === i));
      document.body.dataset.tone = sections[i].dataset.tone;
      rail.querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-current", k === i ? "true" : "false"));
    },
  });
  conductor.start();
  const go = (i, e) => { e && e.preventDefault(); conductor.goTo(i); };
  document.addEventListener("click", (e) => { const t = e.target.closest("[data-go]"); if (t) go(+t.dataset.go, e); });
  // llegada con #ancla
  if (location.hash) { const i = sections.findIndex((s) => "#" + s.id === location.hash); if (i > 0) requestAnimationFrame(() => conductor.goTo(i, "auto")); }
  window.__world = world; window.__conductor = conductor;
}
