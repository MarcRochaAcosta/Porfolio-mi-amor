import { createWorld } from "./world.js";

const $ = (s, r = document) => r.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;

/* ---- proyectos de ejemplo (sustituir por los reales) ---- */
const PROJECTS = [
  { id: "p1", title: "Establecimiento de restauración", type: "Hostelería", year: "2026", area: "16 × 10 m aprox.", scope: "Distribución, materiales y proyecto", desc: "Local con barra curva de piedra verde, banquetas tapizadas en verde oliva, mesa redonda central con jardinera, barra alta con taburetes y paneles de lamas de madera, sobre suelo de nogal oscuro.", images: ["assets/projects/p1-planta.jpg", "assets/projects/p1-materiales.jpg"], real: true },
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
/* proyecto real: su lámina de materiales dentro del marco (sobre paspartú) */
(function () { const p = PROJECTS[0], im = new Image(); im.onload = () => { const c = p.canvas, g = c.getContext("2d"); g.fillStyle = "#efe9dc"; g.fillRect(0, 0, c.width, c.height); const s = c.width / im.width; const h = im.height * s; g.drawImage(im, 0, (c.height - h) / 2, c.width, h); window.__world && window.__world.refreshFrames(); window.__frameReady = true; }; im.src = p.images[1]; })();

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
  if (p.images) p.images.forEach((src) => { const im = new Image(); im.src = src; im.alt = p.title + ": " + (src.includes("planta") ? "planta de distribución" : "materiales y ambiente"); im.style.cssText = "width:100%;height:auto;border-radius:10px;background:#fff"; gal.append(im); });
  else [0, 1, 2].forEach((n) => { const cv = art(PROJECTS.indexOf(p) + n, 800, 600); cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "Ilustración, fotografía pendiente"); gal.append(cv); });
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
    sections, damping: 2.4, reducedMotion: reduced,
    onUpdate: (s) => world.set(reduced ? Math.round(s.exact) : s.smooth),
    onChapterChange: (i) => {
      sections.forEach((el, k) => el.classList.toggle("is-active", k === i));
      document.body.dataset.tone = sections[i].dataset.tone;
      rail.querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-current", k === i ? "true" : "false"));
    },
  });
  conductor.start();
  /* desplazamiento propio, lento y cancelable: el viaje de cámara se disfruta, no se salta */
  let anim = 0;
  const cancel = () => { if (anim) { cancelAnimationFrame(anim); anim = 0; } };
  ["wheel", "touchstart", "keydown", "pointerdown"].forEach((t) => addEventListener(t, (e) => { if (t === "pointerdown" && e.target.closest("[data-go],[data-next]")) return; cancel(); }, { passive: true }));
  function glide(i) {
    cancel(); const a = conductor.getState().anchors; const to = a[Math.max(0, Math.min(a.length - 1, i))], from = scrollY;
    if (reduced || Math.abs(to - from) < 2) { scrollTo(0, to); return; }
    const dur = Math.min(3600, 1500 + Math.abs(to - from) * 0.9), t0 = performance.now();
    const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const step = (now) => { const t = Math.min(1, (now - t0) / dur); scrollTo(0, from + (to - from) * ease(t)); anim = t < 1 ? requestAnimationFrame(step) : 0; };
    anim = requestAnimationFrame(step);
  }
  const go = (i, e) => { e && e.preventDefault(); glide(i); };
  // botón "Siguiente" en cada capítulo
  sections.forEach((sec, i) => {
    const card = sec.querySelector(".card"); if (!card || i === sections.length - 1) return;
    const b = document.createElement("button"); b.type = "button"; b.className = "next"; b.dataset.next = i + 1;
    b.innerHTML = `<span>Siguiente</span><svg viewBox="0 0 12 12" width="14" height="14" aria-hidden="true"><path d="M6 1.5v9M2.5 7 6 10.5 9.5 7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    b.setAttribute("aria-label", `Siguiente: ${NAMES[i + 1]}`); card.append(b);
  });
  document.addEventListener("click", (e) => { const n = e.target.closest("[data-next]"); if (n) glide(+n.dataset.next); });
  document.addEventListener("click", (e) => { const t = e.target.closest("[data-go]"); if (t) go(+t.dataset.go, e); });
  // llegada con #ancla
  if (location.hash) { const i = sections.findIndex((s) => "#" + s.id === location.hash); if (i > 0) requestAnimationFrame(() => scrollTo(0, conductor.getState().anchors[i])); }
  window.__world = world; window.__conductor = conductor; if (window.__frameReady) world.refreshFrames();
}
