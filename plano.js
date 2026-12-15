/* Explorador de plano · la planta es la navegación del proyecto.
   Cada estancia es un punto: al tocarlo se abre su render, con cambio día/noche cuando hay versión nocturna y selector de planta.
   Base preparada para recibir renders reales: basta con cambiar las rutas `img` de cada estancia en PROYECTOS_PLANO. */

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const SVGNS = "http://www.w3.org/2000/svg";

/* ---------- Proyecto 01: la planta real A102, con tres puntos sobre los renders reales ---------- */
export const PLANO_P1 = {
  id: "p1", title: "Proyecto de interiorismo", meta: "Plano A102 · renders",
  levels: [{
    id: "a", name: "Planta", image: { src: "assets/projects/p1-planta.jpg", w: 1000, h: 707 }, view: [120, 50, 720, 470],
    rooms: [
      { id: "barra", name: "Barra curva", x: 555, y: 150, img: { day: "assets/projects/p1-render-barra-hd.jpg" }, alt: "Render de la barra curva de madera con tira de luz y barra alta con taburetes", note: "Barra curva de madera y piedra verde con iluminación lineal." },
      { id: "mesa", name: "Mesa central", x: 432, y: 322, img: { day: "assets/projects/p1-render-mesa-hd.jpg" }, alt: "Render de la mesa redonda central con planta y vitrina", note: "Mesa redonda con jardinera central, junto a la barra." },
      { id: "banquetas", name: "Banquetas", x: 752, y: 335, img: { day: "assets/projects/p1-render-banquetas-hd.jpg" }, alt: "Render de las banquetas verdes con mesas de mármol y apliques de madera", note: "Banquetas tapizadas, mesas de mármol y apliques de madera." },
    ],
  }],
};

/* ---------- Obra de ejemplo: vivienda inventada (ficticia) para probar el recorrido de dos plantas ---------- */
const COVER = { a: "assets/cover/cover-1.jpg", n: "assets/cover/cover-2.jpg", d: "assets/cover/cover-3.jpg" };
export const HOUSE = {
  id: "p2", example: true, title: "Casa Ejemplo", meta: "Vivienda unifamiliar · obra de ejemplo",
  desc: "Vivienda inventada para probar la presentación: dos plantas, cocina abierta al salón-comedor y terraza. Las imágenes son de muestra.",
  levels: [
    {
      id: "g", name: "Planta baja", size: [760, 480], view: [0, 0, 760, 480],
      rooms: [
        { id: "escalera", name: "Escalera", kind: "circ", x: 30, y: 30, w: 150, h: 200 },
        { id: "entrada", name: "Entrada", kind: "circ", x: 30, y: 230, w: 150, h: 140 },
        { id: "aseo", name: "Aseo", kind: "wet", x: 30, y: 370, w: 150, h: 80 },
        { id: "cocina", name: "Cocina", kind: "living", x: 180, y: 30, w: 250, h: 200, img: { day: COVER.a, night: COVER.n }, alt: "Cocina con isla de madera, campana negra y lámparas colgantes", note: "Cocina con isla central, frentes de madera y lámparas colgantes." },
        { id: "lavadero", name: "Lavadero", kind: "wet", x: 430, y: 30, w: 110, h: 200 },
        { id: "salon", name: "Salón-comedor", kind: "living", x: 180, y: 230, w: 360, h: 220, img: { day: COVER.d, night: COVER.n }, alt: "Zona de comedor con mesa de madera y sillas turquesa", note: "Comedor abierto a la cocina, con mesa de madera y sillas turquesa." },
        { id: "terraza", name: "Terraza", kind: "out", x: 540, y: 30, w: 190, h: 420 },
      ],
      doors: [[30, 270, 30, 330], [70, 370, 130, 370], [70, 230, 130, 230], [180, 100, 180, 160], [270, 230, 370, 230], [180, 280, 180, 340], [430, 90, 430, 150], [540, 300, 540, 400]],
      windows: [[250, 30, 370, 30], [240, 450, 360, 450], [400, 450, 500, 450], [30, 120, 30, 170]],
    },
    {
      id: "u", name: "Planta alta", size: [760, 480], view: [0, 0, 760, 480],
      rooms: [
        { id: "distribuidor", name: "Distribuidor", kind: "circ", x: 30, y: 30, w: 150, h: 300 },
        { id: "dorm3", name: "Dormitorio 3", kind: "living", x: 30, y: 330, w: 150, h: 120 },
        { id: "dorm2", name: "Dormitorio 2", kind: "living", x: 180, y: 30, w: 250, h: 200 },
        { id: "bano", name: "Baño", kind: "wet", x: 430, y: 30, w: 110, h: 120 },
        { id: "vestidor", name: "Vestidor", kind: "wet", x: 430, y: 150, w: 110, h: 80 },
        { id: "dormp", name: "Dormitorio principal", kind: "living", x: 180, y: 230, w: 360, h: 220 },
        { id: "balcon", name: "Balcón", kind: "out", x: 540, y: 230, w: 190, h: 220 },
      ],
      doors: [[180, 100, 180, 160], [180, 250, 180, 310], [70, 330, 130, 330], [430, 90, 430, 150], [450, 230, 520, 230], [540, 300, 540, 400]],
      windows: [[250, 30, 370, 30], [240, 450, 360, 450], [400, 450, 500, 450], [30, 380, 30, 420]],
    },
  ],
};
export const PROYECTOS_PLANO = [PLANO_P1, HOUSE];

const area = (r) => (r.w && r.h ? ((r.w * r.h) / 2500).toFixed(1).replace(".", ",") + " m²" : "");
const center = (r) => (r.w ? [r.x + r.w / 2, r.y + r.h / 2] : [r.x, r.y]);
const FILL = { living: "#f7f0e2", wet: "#dfe7e3", circ: "#efe7d6", out: "url(#pl-hatch)" };

function planSVG(lv) {
  const [vx, vy, vw, vh] = lv.view;
  if (lv.image) return `<svg viewBox="${vx} ${vy} ${vw} ${vh}" role="img" aria-label="${esc(lv.name)}"><image href="${lv.image.src}" x="0" y="0" width="${lv.image.w}" height="${lv.image.h}" preserveAspectRatio="none"/></svg>`;
  const rooms = lv.rooms.map((r) => `<rect class="pl-room" data-id="${r.id}" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${FILL[r.kind] || "#f7f0e2"}" ${r.kind === "out" ? 'stroke-dasharray="7 6"' : ""}/>`).join("");
  const stairs = lv.rooms.filter((r) => r.id === "escalera" || r.id === "distribuidor").map((r) => { let s = ""; for (let i = 0; i < 9; i++) s += `M${r.x + 20} ${r.y + 20 + i * 14}H${r.x + 80}`; return `<path d="${s}" class="pl-stair"/>`; }).join("");
  const gaps = (lv.doors || []).concat(lv.windows || []).map(([a, b, c, d], i) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" class="${i < (lv.doors || []).length ? "pl-door" : "pl-win"}"/>`).join("");
  const outline = lv.rooms.filter((r) => r.kind !== "out").reduce((o, r) => ({ x0: Math.min(o.x0, r.x), y0: Math.min(o.y0, r.y), x1: Math.max(o.x1, r.x + r.w), y1: Math.max(o.y1, r.y + r.h) }), { x0: 1e9, y0: 1e9, x1: 0, y1: 0 });
  const labels = lv.rooms.map((r) => { const [cx, cy0] = center(r), cy = r.id === "escalera" || r.id === "distribuidor" ? r.y + r.h - 70 : cy0; return `<text class="pl-txt" x="${cx}" y="${cy + 38}" text-anchor="middle">${esc(r.name)}</text><text class="pl-m2" x="${cx}" y="${cy + 54}" text-anchor="middle">${area(r)}</text>`; }).join("");
  return `<svg viewBox="${vx} ${vy} ${vw} ${vh}" role="img" aria-label="${esc(lv.name)}"><defs><pattern id="pl-hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#e9e5d3"/><line x1="0" y1="0" x2="0" y2="12" stroke="#cfc8ae" stroke-width="3"/></pattern></defs>${rooms}<rect x="${outline.x0}" y="${outline.y0}" width="${outline.x1 - outline.x0}" height="${outline.y1 - outline.y0}" class="pl-wall-out" fill="none"/>${stairs}${gaps}${labels}</svg>`;
}

export function createPlano(host, { projects = PROYECTOS_PLANO, onClose = () => {} } = {}) {
  host.innerHTML = `<div class="pl__bar"><button type="button" class="pl__back" data-close aria-label="Volver a los trabajos"><svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M13 8H2M7 3.5 2.5 8 7 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Trabajos</span></button>
      <div class="pl__head"><p class="pl__tag"></p><h2 class="pl__title"></h2></div><div class="pl__levels" role="tablist" aria-label="Plantas"></div></div>
    <div class="pl__stage"><div class="pl__plan"><div class="pl__sheet"></div></div>
      <aside class="pl__panel" aria-live="polite"><p class="pl__empty">Toca una estancia del plano para ver su render.</p>
        <div class="pl__view" hidden><div class="pl__img"><img class="pl__im pl__im--day" alt=""><img class="pl__im pl__im--night" alt=""><div class="pl__ph"><b></b><span>Render pendiente</span></div></div>
          <div class="pl__row"><div><h3 class="pl__room"></h3><p class="pl__note"></p></div><div class="pl__dn" role="group" aria-label="Momento del día"><button type="button" data-t="day" aria-pressed="true">Día</button><button type="button" data-t="night" aria-pressed="false">Noche</button></div></div>
          <div class="pl__nav"><button type="button" data-step="-1" aria-label="Estancia anterior">&larr;</button><span class="pl__pos"></span><button type="button" data-step="1" aria-label="Estancia siguiente">&rarr;</button></div></div></aside></div>
    <p class="pl__example" hidden>Obra de ejemplo inventada · imágenes de muestra, se sustituirán por renders reales.</p>`;
  const q = (s) => host.querySelector(s);
  const el = { tag: q(".pl__tag"), title: q(".pl__title"), levels: q(".pl__levels"), sheet: q(".pl__sheet"), empty: q(".pl__empty"), view: q(".pl__view"), day: q(".pl__im--day"), night: q(".pl__im--night"), ph: q(".pl__ph"), room: q(".pl__room"), note: q(".pl__note"), dn: q(".pl__dn"), pos: q(".pl__pos"), ex: q(".pl__example"), img: q(".pl__img") };
  let P = null, L = 0, sel = null, time = "day", open = false;
  const lv = () => P.levels[L];
  const rooms = () => lv().rooms.filter((r) => r.img || lv().image || true);

  function buildSheet() {
    const l = lv(), [, , vw, vh] = l.view;
    el.sheet.style.setProperty("--ar", vw / vh);
    el.sheet.innerHTML = planSVG(l) + l.rooms.map((r) => { const [cx, cy] = center(r), has = !!r.img; return `<button type="button" class="pl-dot${has ? " has" : ""}" data-id="${r.id}" style="left:${((cx - l.view[0]) / vw) * 100}%;top:${((cy - l.view[1]) / vh) * 100}%" aria-label="${esc(r.name)}${has ? "" : " (sin render todavía)"}"><i></i><span>${esc(r.name)}</span></button>`; }).join("");
    el.sheet.classList.toggle("is-photo", !!l.image);
  }
  function buildLevels() {
    el.levels.hidden = P.levels.length < 2;
    el.levels.innerHTML = P.levels.map((l, i) => `<button type="button" role="tab" data-lv="${i}" aria-selected="${i === L}">${esc(l.name)}</button>`).join("");
  }
  function select(id, { keep = false } = {}) {
    const r = lv().rooms.find((x) => x.id === id); if (!r) return;
    sel = r; if (!keep) time = "day";
    el.sheet.querySelectorAll(".pl-dot,.pl-room").forEach((n) => n.classList.toggle("on", n.dataset.id === id));
    el.empty.hidden = true; el.view.hidden = false; host.classList.add("has-sel");
    el.room.textContent = r.name; el.note.textContent = r.note || (area(r) ? area(r) : "");
    const has = !!r.img, nightOK = has && !!r.img.night;
    el.img.classList.toggle("is-empty", !has); el.ph.firstElementChild.textContent = r.name;
    el.day.src = has ? r.img.day : ""; el.day.alt = has ? r.alt || r.name : ""; el.night.src = nightOK ? r.img.night : ""; el.night.alt = nightOK ? (r.alt || r.name) + " (de noche)" : "";
    el.dn.hidden = !nightOK; if (!nightOK) time = "day"; setTime(time);
    const list = lv().rooms, i = list.indexOf(r); el.pos.textContent = `${String(i + 1).padStart(2, "0")} / ${String(list.length).padStart(2, "0")}`;
  }
  function setTime(t) { time = t; host.dataset.t = t; el.dn.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.t === t))); }
  function clearSel() { sel = null; el.empty.hidden = false; el.view.hidden = true; host.classList.remove("has-sel"); el.sheet.querySelectorAll(".on").forEach((n) => n.classList.remove("on")); }
  function setLevel(i) { if (i === L) return; L = i; clearSel(); host.classList.add("is-swap"); buildLevels(); buildSheet(); requestAnimationFrame(() => requestAnimationFrame(() => host.classList.remove("is-swap"))); }

  host.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-close]")) return api.close();
    const lb = t.closest("[data-lv]"); if (lb) return setLevel(+lb.dataset.lv);
    const dot = t.closest(".pl-dot") || t.closest(".pl-room"); if (dot) return select(dot.dataset.id);
    const tb = t.closest("[data-t]"); if (tb) return setTime(tb.dataset.t);
    const st = t.closest("[data-step]"); if (st) { const list = lv().rooms, i = (list.indexOf(sel) + +st.dataset.step + list.length) % list.length; return select(list[i].id, { keep: true }); }
  });
  addEventListener("keydown", (e) => {
    if (!open) return;
    if (e.key === "Escape") { e.stopImmediatePropagation(); if (sel) clearSel(); else api.close(); }
    else if (sel && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.preventDefault(); const list = lv().rooms, i = (list.indexOf(sel) + (e.key === "ArrowRight" ? 1 : -1) + list.length) % list.length; select(list[i].id, { keep: true }); }
  }, true);

  const api = {
    open(id) {
      P = projects.find((p) => p.id === id) || projects[0]; L = 0; sel = null; open = true;
      el.tag.textContent = P.meta || ""; el.title.textContent = P.title; el.ex.hidden = !P.example; host.classList.toggle("is-example", !!P.example);
      host.hidden = false; clearSel(); buildLevels(); buildSheet(); setTime("day");
      requestAnimationFrame(() => host.classList.add("is-in"));
    },
    close() { if (!open) return; open = false; host.classList.remove("is-in"); setTimeout(() => { if (!open) host.hidden = true; }, 280); onClose(); },
    get isOpen() { return open; },
  };
  return api;
}
