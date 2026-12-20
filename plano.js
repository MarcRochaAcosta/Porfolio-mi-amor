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
const R = (id) => ({ day: `assets/casa/${id}-day.webp?v=4`, night: `assets/casa/${id}-night.webp?v=4` });
export const ROOM_CAMS = {
  cocina: { p: [196, 222], t: [400, 70], fov: 62 }, salon: { p: [505, 255], t: [300, 360], fov: 66 }, entrada: { p: [172, 238], t: [50, 330], fov: 70 }, aseo: { p: [170, 446], t: [45, 385], fov: 78 },
  lavadero: { p: [482, 224], t: [485, 40], fov: 66 }, escalera: { p: [150, 228], t: [70, 40], fov: 78 }, terraza: { p: [718, 440], t: [600, 190], fov: 64 },
  distribuidor: { p: [170, 322], t: [70, 150], fov: 68 }, dorm3: { p: [172, 338], t: [60, 440], fov: 74 }, dorm2: { p: [420, 222], t: [235, 55], fov: 66 }, bano: { p: [535, 142], t: [440, 40], fov: 76 },
  vestidor: { p: [485, 226], t: [485, 150], fov: 105 }, dormp: { p: [530, 440], t: [260, 262], fov: 66 }, balcon: { p: [548, 330], t: [725, 330], fov: 70 },
};
const NOTES = { escalera: "Escalera recta de roble hacia la planta alta.", entrada: "Recibidor con banco, consola y espejo.", aseo: "Aseo de cortesía con lavabo sobre mueble de roble.", cocina: "Cocina con isla central, frentes de roble y lámparas colgantes.", lavadero: "Lavadero con lavadora, secadora y encimera.", salon: "Salón-comedor abierto a la cocina: mesa de roble, sillas de asiento terracota y zona de sofás.", terraza: "Terraza con comedor exterior, sofá y plantas.", distribuidor: "Distribuidor de la planta alta con la escalera y un banco.", dorm3: "Dormitorio individual con escritorio.", dorm2: "Dormitorio con cama, escritorio junto a la ventana y armario.", bano: "Baño con ducha de cristal y lavabo doble sobre roble.", vestidor: "Vestidor con armarios a ambos lados.", dormp: "Dormitorio principal con cama doble, armario y salida al balcón.", balcon: "Balcón con dos sillones y plantas." };
const withImg = (r) => ({ ...r, img: R(r.id), pano: true, alt: `Render de ${r.name.toLowerCase()}`, note: NOTES[r.id] });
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
        { id: "cocina", name: "Cocina", kind: "living", x: 180, y: 30, w: 250, h: 200 },
        { id: "lavadero", name: "Lavadero", kind: "wet", x: 430, y: 30, w: 110, h: 200 },
        { id: "salon", name: "Salón-comedor", kind: "living", x: 180, y: 230, w: 360, h: 220 },
        { id: "terraza", name: "Terraza", kind: "out", x: 540, y: 30, w: 190, h: 420 },
      ],
      doors: [[30, 270, 30, 330], [130, 370, 170, 370], [70, 230, 130, 230], [180, 100, 180, 160], [270, 230, 370, 230], [180, 280, 180, 340], [430, 90, 430, 150], [540, 300, 540, 400]],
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
HOUSE.levels.forEach((l) => (l.rooms = l.rooms.map(withImg)));
export const PROYECTOS_PLANO = [PLANO_P1, HOUSE];

const area = (r) => (r.w && r.h ? ((r.w * r.h) / 2500).toFixed(1).replace(".", ",") + " m²" : "");
const center = (r) => (r.w ? [r.x + r.w / 2, r.y + r.h / 2] : [r.x, r.y]);

function planSVG(lv) {
  const [vx, vy, vw, vh] = lv.view;
  if (lv.image) return `<svg viewBox="${vx} ${vy} ${vw} ${vh}" role="img" aria-label="${esc(lv.name)}"><image href="${lv.image.src}" x="0" y="0" width="${lv.image.w}" height="${lv.image.h}" preserveAspectRatio="none"/></svg>`;
  const rooms = lv.rooms.map((r, i) => `<rect class="pl-room k-${r.kind}" data-id="${r.id}" style="--i:${i}" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" ${r.kind === "out" ? 'stroke-dasharray="7 6"' : ""}/>`).join("");
  const stairs = lv.rooms.filter((r) => r.id === "escalera" || r.id === "distribuidor").map((r) => { let s = ""; for (let i = 0; i < 9; i++) s += `M${r.x + 20} ${r.y + 20 + i * 14}H${r.x + 80}`; return `<path d="${s}" class="pl-stair"/>`; }).join("");
  const nd = (lv.doors || []).length, gaps = (lv.doors || []).concat(lv.windows || []).map(([a, b, c, d], i) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" class="${i < nd ? "pl-door" : "pl-win"}"/>`).join("");
  const o = lv.rooms.filter((r) => r.kind !== "out").reduce((o, r) => ({ x0: Math.min(o.x0, r.x), y0: Math.min(o.y0, r.y), x1: Math.max(o.x1, r.x + r.w), y1: Math.max(o.y1, r.y + r.h) }), { x0: 1e9, y0: 1e9, x1: 0, y1: 0 });
  const labels = lv.rooms.map((r, i) => { const [cx, cy0] = center(r); if (r.h && r.h < 100) return `<g class="pl-lab" style="--i:${i}"><text class="pl-txt" x="${cx + 20}" y="${cy0 - 2}">${esc(r.name)}</text><text class="pl-m2" x="${cx + 20}" y="${cy0 + 13}">${((r.w * r.h) / 2500).toFixed(1).replace(".", ",")} m²</text></g>`; const cy = r.id === "escalera" || r.id === "distribuidor" ? r.y + r.h - 70 : cy0; return `<g class="pl-lab" style="--i:${i}"><text class="pl-txt" x="${cx}" y="${cy + 38}" text-anchor="middle">${esc(r.name)}</text><text class="pl-m2" x="${cx}" y="${cy + 54}" text-anchor="middle">${area(r)}</text></g>`; }).join("");
  return `<svg viewBox="${vx} ${vy} ${vw} ${vh}" role="img" aria-label="${esc(lv.name)}"><defs><pattern id="pl-hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#e9e5d3"/><line x1="0" y1="0" x2="0" y2="12" stroke="#cfc8ae" stroke-width="3"/></pattern><pattern id="pl-hatch-n" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#2c3027"/><line x1="0" y1="0" x2="0" y2="12" stroke="#3a4033" stroke-width="3"/></pattern></defs>${rooms}<rect x="${o.x0}" y="${o.y0}" width="${o.x1 - o.x0}" height="${o.y1 - o.y0}" class="pl-wall-out" pathLength="1" fill="none"/>${stairs}${gaps}${labels}<g class="pl-cam" aria-hidden="true"><path d="M0 0 76 -42A86 86 0 0 1 76 42Z"/><circle r="5.5"/></g></svg>`;
}

export function createPlano(host, { projects = PROYECTOS_PLANO, onClose = () => {} } = {}) {
  host.innerHTML = `<div class="pl__bar"><button type="button" class="pl__back" data-close aria-label="Volver a los trabajos"><svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M13 8H2M7 3.5 2.5 8 7 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Trabajos</span></button>
      <div class="pl__head"><p class="pl__tag"></p><h2 class="pl__title"></h2></div><div class="pl__levels" role="tablist" aria-label="Plantas"></div><div class="pl__dn pl__dn--top" role="group" aria-label="Momento del día"><button type="button" data-t="day" aria-pressed="true">Día</button><button type="button" data-t="night" aria-pressed="false">Noche</button></div></div>
    <div class="pl__stage"><div class="pl__plan"><div class="pl__sheet"></div></div>
      <aside class="pl__panel" aria-live="polite"><p class="pl__empty">Toca una estancia del plano para ver su render.</p>
        <div class="pl__view" hidden><div class="pl__img"><img class="pl__im pl__im--day" alt="" draggable="false"><img class="pl__im pl__im--night" alt="" draggable="false"><div class="pl__ph"><b></b><span>Render pendiente</span></div><span class="pl__look" hidden>&larr; Arrastra para mirar alrededor &rarr;</span></div>
          <div class="pl__row"><div><p class="pl__lvname"></p><h3 class="pl__room"></h3><p class="pl__note"></p></div></div>
          <div class="pl__nav"><button type="button" data-step="-1" aria-label="Estancia anterior">&larr;</button><span class="pl__pos"></span><button type="button" data-step="1" aria-label="Estancia siguiente">&rarr;</button></div></div></aside></div>
    <p class="pl__example" hidden>Obra de ejemplo inventada · modelo 3D de muestra, se sustituirá por renders reales.</p>`;
  const q = (s) => host.querySelector(s);
  const el = { tag: q(".pl__tag"), title: q(".pl__title"), levels: q(".pl__levels"), sheet: q(".pl__sheet"), empty: q(".pl__empty"), view: q(".pl__view"), day: q(".pl__im--day"), night: q(".pl__im--night"), ph: q(".pl__ph"), room: q(".pl__room"), note: q(".pl__note"), dnTop: q(".pl__dn--top"), pos: q(".pl__pos"), ex: q(".pl__example"), img: q(".pl__img"), look: q(".pl__look"), lvname: q(".pl__lvname") };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let P = null, L = 0, sel = null, time = "day", open = false, pan = 0.5, panOK = false, idleAt = 0, raf = 0, dragging = null, camAng = 0;
  const lv = () => P.levels[L];

  function buildSheet() {
    const l = lv(), [, , vw, vh] = l.view;
    el.sheet.style.setProperty("--ar", vw / vh);
    el.sheet.innerHTML = planSVG(l) + l.rooms.map((r, i) => { const [cx, cy] = center(r), has = !!r.img; return `<button type="button" class="pl-dot${has ? " has" : ""}" data-id="${r.id}" style="left:${((cx - l.view[0]) / vw) * 100}%;top:${((cy - l.view[1]) / vh) * 100}%;--i:${i}" aria-label="${esc(r.name)}${has ? "" : " (sin render todavía)"}"><i></i><span>${esc(r.name)}</span></button>`; }).join("");
    el.sheet.classList.toggle("is-photo", !!l.image);
    el.sheet.classList.remove("is-draw"); void el.sheet.offsetWidth; el.sheet.classList.add("is-draw");     // el plano se dibuja
  }
  function buildLevels() { el.levels.hidden = P.levels.length < 2; el.levels.innerHTML = P.levels.map((l, i) => `<button type="button" role="tab" data-lv="${i}" aria-selected="${i === L}">${esc(l.name)}</button>`).join(""); }

  /* cono de la cámara en el plano: se desplaza de estancia en estancia como un "paseo" */
  function moveCam(r) {
    const g = el.sheet.querySelector(".pl-cam"), c = ROOM_CAMS[r.id]; if (!g || !c) { g && g.classList.remove("on"); return; }
    let ang = (Math.atan2(c.t[1] - c.p[1], c.t[0] - c.p[0]) * 180) / Math.PI; while (ang - camAng > 180) ang -= 360; while (ang - camAng < -180) ang += 360; camAng = ang;
    if (!g.dataset.init) { g.dataset.init = 1; g.style.transition = "none"; g.style.transform = `translate(${c.p[0]}px, ${c.p[1]}px) rotate(${ang}deg)`; void g.getBoundingClientRect(); g.style.transition = ""; } else g.style.transform = `translate(${c.p[0]}px, ${c.p[1]}px) rotate(${ang}deg)`;
    g.classList.add("on");
  }
  function select(id, { keep = false } = {}) {
    const r = lv().rooms.find((x) => x.id === id); if (!r) return;
    sel = r; if (!keep) setTime(time, true);
    el.sheet.querySelectorAll(".pl-dot,.pl-room").forEach((n) => n.classList.toggle("on", n.dataset.id === id));
    el.empty.hidden = true; el.view.hidden = false; host.classList.add("has-sel"); moveCam(r);
    el.room.textContent = r.name; el.note.textContent = r.note || area(r); el.lvname.textContent = `${lv().name}${area(r) ? " · " + area(r) : ""}`;
    const has = !!r.img, nightOK = has && !!r.img.night;
    el.img.classList.toggle("is-empty", !has); el.ph.firstElementChild.textContent = r.name;
    el.day.src = has ? r.img.day : ""; el.day.alt = has ? r.alt || r.name : ""; el.night.src = nightOK ? r.img.night : ""; el.night.alt = nightOK ? (r.alt || r.name) + " (de noche)" : "";
    el.dnTop.hidden = !P.levels.some((l) => l.rooms.some((x) => x.img && x.img.night));
    el.img.classList.remove("is-reveal"); void el.img.offsetWidth; el.img.classList.add("is-reveal");
    pan = 0.15; idleAt = performance.now() + 700; panOK = false; el.look.hidden = true; const im = el.day, chk = () => { panOK = !!r.pano && im.naturalWidth / (im.naturalHeight || 1) > 1.75; el.look.hidden = !panOK; }; if (im.complete) chk(); else im.onload = chk;
    const list = lv().rooms, i = list.indexOf(r); el.pos.textContent = `${String(i + 1).padStart(2, "0")} / ${String(list.length).padStart(2, "0")}`;
    startLoop();
  }
  function setTime(t, quiet) { time = t; host.dataset.t = t; host.querySelectorAll(".pl__dn button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.t === t))); }
  function clearSel() { sel = null; el.empty.hidden = false; el.view.hidden = true; host.classList.remove("has-sel"); el.sheet.querySelectorAll(".on").forEach((n) => n.classList.remove("on")); }
  function setLevel(i) {
    if (i === L) return; host.style.setProperty("--dir", i > L ? 1 : -1); L = i; clearSel(); host.classList.add("is-swap"); buildLevels();
    setTimeout(() => { buildSheet(); host.classList.remove("is-swap"); }, reduced ? 0 : 260);
  }

  /* mirar alrededor: barrido lento automático y arrastre con el dedo/ratón */
  function startLoop() { if (raf) return; const tick = (now) => { raf = open && sel ? requestAnimationFrame(tick) : 0;
    if (panOK && !dragging && !reduced && now > idleAt) { pan = 0.5 + 0.5 * Math.sin((now - idleAt) / 3600 - 1.57) ; }
    el.img.style.setProperty("--pan", (pan * 100).toFixed(2) + "%"); }; raf = requestAnimationFrame(tick); }
  el.img.addEventListener("pointerdown", (e) => { if (!panOK) return; dragging = { x: e.clientX, p: pan }; el.img.setPointerCapture(e.pointerId); el.img.classList.add("is-drag"); });
  el.img.addEventListener("pointermove", (e) => { if (!dragging) return; pan = Math.min(1, Math.max(0, dragging.p - ((e.clientX - dragging.x) / el.img.clientWidth) * 1.4)); });
  const endDrag = () => { if (!dragging) return; dragging = null; idleAt = performance.now() + 2600; el.img.classList.remove("is-drag"); };
  el.img.addEventListener("pointerup", endDrag); el.img.addEventListener("pointercancel", endDrag);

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
      P = projects.find((p) => p.id === id) || projects[0]; L = 0; sel = null; open = true; camAng = 0;
      el.tag.textContent = P.meta || ""; el.title.textContent = P.title; el.ex.hidden = !P.example; host.classList.toggle("is-example", !!P.example);
      host.hidden = false; clearSel(); buildLevels(); buildSheet(); setTime("day");
      requestAnimationFrame(() => host.classList.add("is-in"));
    },
    close() { if (!open) return; open = false; host.classList.remove("is-in"); setTimeout(() => { if (!open) host.hidden = true; }, 280); onClose(); },
    get isOpen() { return open; },
  };
  return api;
}
