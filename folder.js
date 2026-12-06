/* Trabajos · libro 3D. Las hojas giran sobre el lomo de derecha a izquierda (y al revés para volver).
   Cada hoja en vuelo es una malla de tiras que se curva; las tiras se construyen una sola vez y se reutilizan. */
export function createFolder(host, { projects, views, plan, enter: enterProject }) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mq = matchMedia("(max-aspect-ratio: 1/1)");
  const V = Object.fromEntries(views.map((v) => [v.id, v]));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pn = (i) => String(i).padStart(2, "0");
  const ARROW = `<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M2 8h11M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const LOGO = `<svg class="mk" viewBox="0 0 40 48" aria-hidden="true"><use href="#logo"/></svg>`;
  const FLIGHT = 1250, SEG = 10, STAGGER = 130, LOCK = 300;

  /* ---------- contenido de las páginas ---------- */
  const chunk = (d, cls, t0, span) => {
    const ps = d.split(/(?=M)/).filter(Boolean), out = [];
    for (let i = 0; i < ps.length; i += 4) out.push(ps.slice(i, i + 4).join(""));
    return out.map((q, i) => `<path class="${cls}" style="--d:${(t0 + (span * i) / out.length).toFixed(2)}s" d="${q}"/>`).join("");
  };
  const planSvg = `<svg class="plan" viewBox="0 0 ${plan.w} ${plan.h}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Planta de distribución dibujada trazo a trazo">${chunk(plan.walls, "w", 0.3, 1.7)}${chunk(plan.furn, "f", 1.2, 2.6)}${chunk(plan.open, "o", 3, 1.1)}</svg>`;
  const real = projects.find((p) => p.real);
  const soon = projects.filter((p) => !p.real);
  const pageNo = {}; projects.forEach((p, i) => (pageNo[i] = p.real ? 2 : 4 + soon.indexOf(p)));
  const pages = [
    { label: "Portada", cover: true },
    { label: "Índice", html: `<p class="eyebrow rv" style="--k:0">Índice</p><h2 class="rv" style="--k:1">Tra<em>bajos</em></h2>
      <ol class="toc rv" style="--k:2">${projects.map((p, i) => `<li><button type="button" data-page="${pageNo[i]}"${p.real ? "" : ' class="soon"'}><b>${pn(i + 1)}</b><span>${p.real ? esc(p.title) : "Próximamente"}</span><i></i><em>${pageNo[i]}</em></button></li>`).join("")}</ol>` },
    { label: "Proyecto 01", html: `<p class="eyebrow rv" style="--k:0">Proyecto 01 · ${esc(real.meta)}</p>
      <div class="plan-wrap rv" style="--k:1">${planSvg}<span class="scale" aria-hidden="true"><i></i>1 m</span></div>
      <p class="tagsline rv" style="--k:2">Planta de distribución · A102</p>` },
    { label: "Proyecto 01", html: `<p class="eyebrow rv" style="--k:0">Proyecto 01</p>
      <figure class="hero rv" style="--k:1"><img src="${V.v3.src}" alt="${esc(V.v3.alt)}" decoding="async"></figure>
      <h2 class="rv" style="--k:2">Establecimiento de <em>restauración</em></h2>
      <p class="lead rv" style="--k:3">${esc(real.desc)}</p>
      <div class="foot rv" style="--k:4"><span class="tagsline">${esc(real.tags)}</span><button type="button" class="btn btn--solid btn--xl" data-enter="${real.id}">Entrar al proyecto ${ARROW}</button></div>` },
    ...soon.map((p) => { const n = pn(projects.indexOf(p) + 1); return { label: `Proyecto ${n}`, html: `<p class="eyebrow rv" style="--k:0">Proyecto ${n}</p>
      <div class="empty rv" style="--k:1" aria-hidden="true"><b>${n}</b></div>
      <h2 class="rv" style="--k:2">Próxi<em>mamente</em></h2><p class="lead rv" style="--k:3">Esta hoja está reservada para un nuevo proyecto.</p>` }; }),
  ];
  const cover = `<svg class="emboss" viewBox="0 0 40 48" aria-hidden="true"><use href="#logo"/></svg>
    <div class="label"><span>Carpeta de trabajos</span><b>Portfolio</b><h2>Noa <em>Giménez</em> Sevillano</h2><small>Interiorismo · 2026</small></div><i class="ribbon" aria-hidden="true"></i>`;
  const inner = (i) => {
    const p = pages[i]; if (!p) return LOGO;
    if (p.cover) return cover;
    return `<span class="run" aria-hidden="true">Noa Giménez Sevillano</span><div class="pg__in">${p.html}</div><span class="folio" aria-hidden="true">${pn(i)}</span>`;
  };
  const faceCls = (i, side) => `face face--${side}${pages[i] && pages[i].cover ? " face--cover" : ""}${pages[i] ? "" : " face--blank"}`;

  /* ---------- estado ---------- */
  let single = mq.matches, cur = 0, L = 0, locked = 0, auto = 0, active = false;
  let bk, count, prevB, nextB, dots = [], leaves = [], ghosts = [], states = [], turned = [];

  function build() {
    const lh = [];
    L = single ? pages.length : Math.ceil(pages.length / 2);
    for (let k = 0; k < L; k++) {
      const a = single ? k : 2 * k, b = single ? -1 : 2 * k + 1;
      const back = single ? `<div class="face face--l face--blank">${LOGO}</div>` : `<div class="${faceCls(b, "l")}">${inner(b)}</div>`;
      lh.push(`<div class="leaf" style="--i:${k}"><div class="${faceCls(a, "r")}">${inner(a)}</div>${back}</div>`);
    }
    states = [];
    for (let s = 0; s <= L; s++) {
      const nm = (i) => (pages[i] && !pages[i].cover ? pages[i].label : "");
      states.push(s === 0 ? "Portada" : s === L ? "Fin" : single ? nm(s) : [nm(2 * s - 1), nm(2 * s)].filter((x, j, ar) => x && ar.indexOf(x) === j).join(" · "));
    }
    host.innerHTML = `<div class="bk-stage"><div class="bk${single ? " bk--single" : ""}" id="bk" style="--n:${L}">
        <div class="bk__shift"><div class="bk__board"></div>
          <div class="bk__pages"><div class="bk__end">${LOGO}</div>${lh.join("")}</div>
          <i class="edge edge--l"></i><i class="edge edge--r"></i><i class="thick thick--l"></i><i class="thick thick--r"></i></div>
      </div></div>
      <div class="fd-ui" role="group" aria-label="Páginas del libro">
        <button type="button" class="fd-btn" data-prev aria-label="Hoja anterior"><svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M13 8H2M7 3.5 2.5 8 7 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <div class="fd-prog"><span class="fd-count" aria-live="polite"></span><div class="fd-dots">${states.map((t, i) => `<button type="button" data-state="${i}" aria-label="${esc(t)}"></button>`).join("")}</div></div>
        <button type="button" class="fd-btn" data-next aria-label="Hoja siguiente">${ARROW}</button>
      </div>`;
    bk = host.querySelector("#bk"); count = host.querySelector(".fd-count"); dots = [...host.querySelectorAll(".fd-dots button")];
    leaves = [...host.querySelectorAll(".leaf")]; prevB = host.querySelector("[data-prev]"); nextB = host.querySelector("[data-next]");
    turned = leaves.map(() => false);
    const svg = host.querySelector("svg.plan");
    svg.querySelectorAll("path").forEach((p) => { const Ln = p.getTotalLength(); p.style.setProperty("--len", (Ln + 0.5).toFixed(2)); p.style.setProperty("--t", Math.min(1.1, Math.max(0.3, Ln / 14)).toFixed(2) + "s"); });
    new ResizeObserver(() => { const k = Math.min(svg.clientWidth / plan.w, svg.clientHeight / plan.h); k > 0 && svg.style.setProperty("--u", (1 / k).toFixed(4)); }).observe(svg);
    if (!reduced) { const pagesEl = bk.querySelector(".bk__pages"); ghosts = leaves.map((lf) => makeGhost(lf, pagesEl)); } else ghosts = [];
  }

  /* hoja en vuelo, construida una vez: SEG tiras anidadas; cada tira enseña su porción de las dos caras */
  function makeGhost(lf, pagesEl) {
    const root = document.createElement("div"); root.className = "leaf ghost"; root.inert = true; root.setAttribute("aria-hidden", "true");
    const cast = document.createElement("div"); cast.className = "cast"; cast.inert = true;
    const [fr, bf] = lf.querySelectorAll(".face");
    const clone = (src) => { const c = src.cloneNode(true); c.querySelectorAll("img").forEach((im) => (im.loading = "eager")); c.querySelectorAll("[data-page],[data-enter]").forEach((e) => { e.removeAttribute("data-page"); e.removeAttribute("data-enter"); e.tabIndex = -1; }); return c; };
    const segs = [], shades = [], fronts = [], backs = []; let parent = root;
    for (let k = 0; k < SEG; k++) {
      const seg = document.createElement("div"); seg.className = "gseg"; seg.style.cssText = `width:${k ? 100 : 100 / SEG}%;left:${k ? "100%" : "0"}`;
      const mkPart = (cls, src, off) => { const part = document.createElement("div"); part.className = "gs " + cls; const w = document.createElement("div"); w.className = "gw"; w.style.left = `${-100 * off}%`; w.append(clone(src)); const sh = document.createElement("i"); sh.className = "gsh"; part.append(w, sh); return { part, w, sh }; };
      const F = mkPart("gs--f", fr, k), B = mkPart("gs--b", bf, SEG - 1 - k);
      seg.append(F.part, B.part); parent.append(seg); parent = seg;
      segs.push(seg); shades.push(F.sh, B.sh); fronts.push(F.w); backs.push(B.w);
    }
    pagesEl.append(cast, root);
    return { lf, root, cast, segs, shades, fronts, backs, anims: [], t0: 0, dir: 0, timer: 0 };
  }

  function startFlight(i, dir) {
    const lf = leaves[i], g = ghosts[i];
    if (!g) { lf.classList.toggle("is-turned", dir > 0); return; }
    let from = 0;
    if (g.timer) { /* interrumpe un vuelo en curso y lo invierte desde donde va */
      clearTimeout(g.timer); from = 1 - Math.min(1, (performance.now() - g.t0) / FLIGHT); g.anims.forEach((a) => a.cancel());
    }
    g.dir = dir; g.t0 = performance.now() - from * FLIGHT;
    lf.classList.add("in-flight"); lf.classList.toggle("is-turned", dir > 0);
    g.root.classList.add("on"); g.cast.classList.add("on");
    g.fronts.forEach((w) => w.classList.toggle("full", dir > 0)); g.backs.forEach((w) => w.classList.toggle("full", dir < 0));
    g.cast.style.cssText = dir > 0 ? "" : "transform:translate3d(-100%,0,3px) scaleX(-1)";
    g.anims = [];
    const D = 900, spread = FLIGHT - D;
    g.segs.forEach((seg, k) => {
      const delay = ((SEG - 1 - k) / (SEG - 1)) * spread, a0 = dir > 0 ? 0 : -180 / SEG, a1 = dir > 0 ? -180 / SEG : 0;
      const o = { duration: D, delay, easing: "cubic-bezier(.42,.05,.28,1)", fill: "both" };
      const an = seg.animate([{ transform: `rotateY(${a0}deg)` }, { transform: `rotateY(${a1}deg)` }], o); an.currentTime = from * FLIGHT; g.anims.push(an);
    });
    const so = { duration: FLIGHT, easing: "linear", fill: "both" };
    g.shades.forEach((sh) => { const an = sh.animate([{ opacity: 0 }, { opacity: .2, offset: .5 }, { opacity: 0 }], so); an.currentTime = from * FLIGHT; g.anims.push(an); });
    const ca = g.cast.animate([{ opacity: 0 }, { opacity: 1, offset: .45 }, { opacity: 0 }], so); ca.currentTime = from * FLIGHT; g.anims.push(ca);
    const ra = g.root.animate([{ transform: "translateZ(4px)" }, { transform: "translateZ(14px)", offset: .5 }, { transform: "translateZ(4px)" }], so); ra.currentTime = from * FLIGHT; g.anims.push(ra);
    g.timer = setTimeout(() => { g.timer = 0; g.anims.forEach((a) => a.cancel()); g.anims = []; g.root.classList.remove("on"); g.cast.classList.remove("on"); lf.classList.remove("in-flight"); }, (1 - from) * FLIGHT + 30);
  }

  /* qué caras se leen en cada estado; el contenido aparece cuando la hoja deja la página a la vista */
  const setVis = (face, on, delay) => {
    if (!face) return; clearTimeout(face._vt);
    if (!on) { delay ? (face._vt = setTimeout(() => face.classList.remove("is-vis"), delay)) : face.classList.remove("is-vis"); return; }
    delay ? (face._vt = setTimeout(() => face.classList.add("is-vis"), delay)) : face.classList.add("is-vis");
  };
  function paint(dir = 0, instant = false) {
    const fly = !instant && !reduced && dir !== 0;
    const changed = []; leaves.forEach((lf, i) => { if ((i < cur) !== turned[i]) changed.push(i); });
    if (dir < 0) changed.reverse();
    changed.forEach((i, k) => { turned[i] = i < cur; if (fly) setTimeout(() => startFlight(i, turned[i] ? 1 : -1), k * STAGGER); else { leaves[i].classList.toggle("is-turned", turned[i]); } });
    const tEnd = fly ? (changed.length - 1) * STAGGER + FLIGHT : 0;
    leaves.forEach((lf, i) => {
      const showR = i === cur, showL = !single && i === cur - 1;
      lf.inert = !(showR || showL);
      const r = lf.querySelector(".face--r"), l = lf.querySelector(".face--l");
      const exposedIsRight = dir >= 0; // al avanzar queda a la vista la página derecha; al volver, la izquierda
      const inDelay = (isRight) => (!fly ? 0 : (isRight === exposedIsRight ? tEnd - FLIGHT * 0.45 : tEnd));
      setVis(r, showR, showR ? inDelay(true) : tEnd); setVis(l, showL, showL ? inDelay(false) : tEnd);
    });
    bk.style.setProperty("--s", cur); bk.dataset.s = cur;
    bk.classList.toggle("is-closed", !single && cur === 0);
    count.textContent = `${pn(cur + 1)} / ${pn(L + 1)} · ${states[cur]}`;
    dots.forEach((d, i) => d.classList.toggle("on", i === cur));
    prevB.disabled = cur === 0; nextB.disabled = cur === L;
  }
  function go(n) {
    n = Math.max(0, Math.min(L, n)); if (n === cur) return;
    const now = performance.now(); if (now < locked) return;
    const dir = n > cur ? 1 : -1; locked = now + (Math.abs(n - cur) > 1 ? 500 : LOCK);
    cur = n; paint(dir);
  }
  const goPage = (p) => go(single ? p : Math.ceil(p / 2));
  const next = () => go(cur + 1), prev = () => go(cur - 1);

  /* ---------- interacción ---------- */
  host.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-next]")) return next();
    if (t.closest("[data-prev]")) return prev();
    const g = t.closest("[data-state]"); if (g) return go(+g.dataset.state);
    const pg = t.closest("[data-page]"); if (pg) return goPage(+pg.dataset.page);
    const en = t.closest("[data-enter]"); if (en) return enterProject(en.dataset.enter);
    if (t.closest("button,a")) return;
    const f = t.closest(".leaf:not([inert]) .face"); if (!f) return;
    if (f.classList.contains("face--r")) next(); else if (!single) prev();
  });
  addEventListener("keydown", (e) => {
    if (!active || document.querySelector("dialog[open]")) return;
    if (["ArrowRight", "ArrowDown", "PageDown"].includes(e.key)) { e.preventDefault(); next(); }
    else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) { e.preventDefault(); prev(); }
    else if (e.key === "Home") go(0); else if (e.key === "End") go(L);
  });
  let wheelAcc = 0, wheelT = 0;
  host.addEventListener("wheel", (e) => { if (!active) return; e.preventDefault(); wheelAcc += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; clearTimeout(wheelT); wheelT = setTimeout(() => (wheelAcc = 0), 160); if (Math.abs(wheelAcc) > 60) { wheelAcc > 0 ? next() : prev(); wheelAcc = 0; } }, { passive: false });
  let sx = 0, sy = 0, st = 0;
  host.addEventListener("touchstart", (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = performance.now(); }, { passive: true });
  host.addEventListener("touchend", (e) => { const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) || performance.now() - st > 800) return; dx < 0 ? next() : prev(); }, { passive: true });
  mq.addEventListener("change", () => { single = mq.matches; const was = active; build(); cur = 0; paint(0, true); was && bk.classList.add("is-in"); });

  build(); paint(0, true);
  return {
    enter() {
      active = true; clearTimeout(auto); locked = 0;
      bk.classList.remove("is-in"); bk.classList.add("no-t"); cur = 0; turned.fill(false); leaves.forEach((lf) => lf.classList.remove("is-turned", "in-flight")); paint(0, true); void bk.offsetWidth; bk.classList.remove("no-t");
      requestAnimationFrame(() => requestAnimationFrame(() => bk.classList.add("is-in")));
      auto = setTimeout(() => active && cur === 0 && go(1), reduced ? 50 : 2300);
    },
    leave() { active = false; clearTimeout(auto); },
  };
}
