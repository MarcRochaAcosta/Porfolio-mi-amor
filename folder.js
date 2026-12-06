/* Portfolio como libro: se abre por la portada y las hojas se pasan de derecha a izquierda (y al revés para volver), en 3D */
export function createFolder(host, { projects, views, plan, enter: enterProject }) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mq = matchMedia("(max-aspect-ratio: 1/1)");
  const V = Object.fromEntries(views.map((v) => [v.id, v]));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pn = (i) => String(i).padStart(2, "0");
  const ARROW = `<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M2 8h11M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  /* planta vectorial: cada trazo se dibuja uno tras otro */
  const chunk = (d, cls, t0, span) => {
    const ps = d.split(/(?=M)/).filter(Boolean), out = [];
    for (let i = 0; i < ps.length; i += 4) out.push(ps.slice(i, i + 4).join(""));
    return out.map((q, i) => `<path class="${cls}" style="--d:${(t0 + (span * i) / out.length).toFixed(2)}s" d="${q}"/>`).join("");
  };
  const planSvg = `<svg class="plan" viewBox="0 0 ${plan.w} ${plan.h}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Planta de distribución dibujada trazo a trazo">${chunk(plan.walls, "w", 0.5, 1.7)}${chunk(plan.furn, "f", 1.4, 2.6)}${chunk(plan.open, "o", 3.2, 1.1)}</svg>`;

  /* contenido de cada página (índice 0 = portada, se pinta aparte) */
  const real = projects.find((p) => p.real);
  const pages = [{ label: "Portada", cover: true }];
  const pageOf = {}; // id proyecto → nº de página
  pages.push({ label: "Índice", html: `<p class="eyebrow rv" style="--k:0">Índice</p><h2 class="rv" style="--k:1">Tra<em>bajos</em></h2>
    <ol class="toc rv" style="--k:2">${projects.map((p, i) => `<li><button type="button" data-page="__${i}" ${p.real ? "" : 'class="soon"'}><b>${pn(i + 1)}</b><span>${p.real ? esc(p.title) : "Próximamente"}</span><i></i><em>${"__n" + i}</em></button></li>`).join("")}</ol>` });
  pages.push({ label: "Proyecto 01", id: real.id, html: `<p class="eyebrow rv" style="--k:0">Proyecto 01 · ${esc(real.meta)}</p>
    <div class="plan-wrap rv" style="--k:1">${planSvg}<span class="scale" aria-hidden="true"><i></i>1 m</span></div>
    <p class="tagsline rv" style="--k:2">Planta de distribución · A102</p>` });
  pages.push({ label: "Proyecto 01", html: `<p class="eyebrow rv" style="--k:0">Proyecto 01</p>
    <h2 class="rv" style="--k:1">Establecimiento de <em>restauración</em></h2>
    <p class="lead rv" style="--k:2">${esc(real.desc)}</p>
    <div class="thumbs rv" style="--k:3" aria-hidden="true">${["v3", "v4", "v5"].map((id) => `<img src="${V[id].src}" alt="" loading="lazy" decoding="async">`).join("")}</div>
    <p class="tagsline rv" style="--k:3">${esc(real.tags)}</p>
    <button type="button" class="btn btn--solid btn--xl rv" style="--k:4" data-enter="${real.id}">Entrar al proyecto ${ARROW}</button>` });
  projects.forEach((p, i) => { if (p.real) return;
    pages.push({ label: `Proyecto ${pn(i + 1)}`, html: `<p class="eyebrow rv" style="--k:0">Proyecto ${pn(i + 1)}</p>
      <div class="empty rv" style="--k:1" aria-hidden="true"><b>${pn(i + 1)}</b></div>
      <h2 class="rv" style="--k:2">Próxi<em>mamente</em></h2><p class="lead rv" style="--k:2">Esta hoja está reservada para un nuevo proyecto.</p>` }); });
  // nº de página de cada proyecto (01 → 2, 02 → 4, 03 → 5 …)
  projects.forEach((p, i) => (pageOf[i] = p.real ? 2 : 4 + (i - 1)));
  pages.forEach((p) => { if (p.html) p.html = p.html.replace(/__n(\d)/g, (_, d) => pageOf[+d]).replace(/data-page="__(\d)"/g, (_, d) => `data-page="${pageOf[+d]}"`); });

  const cover = `<svg class="emboss" viewBox="0 0 40 48" aria-hidden="true"><use href="#logo"/></svg>
    <div class="label"><span>Carpeta de trabajos</span><b>Portfolio</b><h2>Noa <em>Giménez</em> Sevillano</h2><small>Interiorismo · 2026</small></div><i class="ribbon" aria-hidden="true"></i>`;
  const inner = (i, side) => {
    const p = pages[i]; if (!p) return `<svg class="mk" viewBox="0 0 40 48" aria-hidden="true"><use href="#logo"/></svg>`;
    if (p.cover) return cover;
    return `<span class="run" aria-hidden="true">Noa Giménez Sevillano</span><div class="pg__in">${p.html}</div><span class="folio" aria-hidden="true">${pn(i)}</span>`;
  };

  let single = mq.matches, cur = 0, L = 0, locked = 0, auto = 0, active = false, leaves = [], dots = [], states = [], bk, count, prevB, nextB, prevTurned = [];
  const faceCls = (i, side) => `face ${side === "r" ? "face--r" : "face--l"}${pages[i] && pages[i].cover ? " face--cover" : ""}${pages[i] ? "" : " face--blank"}`;

  function build() {
    const leafHtml = [];
    if (single) { L = pages.length; for (let k = 0; k < L; k++) leafHtml.push(`<div class="leaf" style="--i:${k}"><div class="${faceCls(k, "r")}" data-p="${k}">${inner(k)}</div><div class="face face--l face--blank"><svg class="mk" viewBox="0 0 40 48" aria-hidden="true"><use href="#logo"/></svg></div></div>`); }
    else { L = Math.ceil(pages.length / 2); for (let k = 0; k < L; k++) leafHtml.push(`<div class="leaf" style="--i:${k}"><div class="${faceCls(2 * k, "r")}" data-p="${2 * k}">${inner(2 * k)}</div><div class="${faceCls(2 * k + 1, "l")}" data-p="${2 * k + 1}">${inner(2 * k + 1)}</div></div>`); }
    states = [];
    for (let s = 0; s <= L; s++) { const a = single ? s - 1 : 2 * s - 1, b = single ? s : 2 * s; const nm = (i) => (pages[i] && !pages[i].cover ? pages[i].label : ""); states.push(s === 0 ? "Portada" : s === L ? "Fin" : single ? nm(s) : [nm(a), nm(b)].filter((x, j, ar) => x && ar.indexOf(x) === j).join(" · ")); }
    host.innerHTML = `<div class="bk-stage"><div class="bk${single ? " bk--single" : ""}" id="bk" style="--n:${L}">
        <div class="bk__shift"><div class="bk__board"></div><div class="bk__pages"><div class="bk__end"><svg class="mk" viewBox="0 0 40 48" aria-hidden="true"><use href="#logo"/></svg></div>${leafHtml.join("")}</div><i class="edge edge--l"></i><i class="edge edge--r"></i><i class="thick thick--l"></i><i class="thick thick--r"></i></div>
      </div></div>
      <div class="fd-ui" role="group" aria-label="Páginas del libro">
        <button type="button" class="fd-btn" data-prev aria-label="Hoja anterior"><svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M13 8H2M7 3.5 2.5 8 7 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <div class="fd-prog"><span class="fd-count" aria-live="polite"></span><div class="fd-dots">${states.map((t, i) => `<button type="button" data-state="${i}" aria-label="${esc(t)}"></button>`).join("")}</div></div>
        <button type="button" class="fd-btn" data-next aria-label="Hoja siguiente">${ARROW}</button>
      </div>`;
    bk = host.querySelector("#bk"); count = host.querySelector(".fd-count"); dots = [...host.querySelectorAll(".fd-dots button")];
    leaves = [...host.querySelectorAll(".leaf")]; prevB = host.querySelector("[data-prev]"); nextB = host.querySelector("[data-next]"); prevTurned = leaves.map(() => false);
    /* grosor constante y longitud real de los trazos de la planta */
    const svg = host.querySelector("svg.plan");
    svg.querySelectorAll("path").forEach((p) => { const Ln = p.getTotalLength(); p.style.setProperty("--len", (Ln + 0.5).toFixed(2)); p.style.setProperty("--t", Math.min(1.1, Math.max(0.3, Ln / 14)).toFixed(2) + "s"); });
    new ResizeObserver(() => { const k = Math.min(svg.clientWidth / plan.w, svg.clientHeight / plan.h); k > 0 && svg.style.setProperty("--u", (1 / k).toFixed(4)); }).observe(svg);
  }

  const FLIGHT = 1300, SEG = 12;
  const setVis = (face, on, delay) => {
    if (!face) return; clearTimeout(face._vt);
    if (!on) return face.classList.remove("is-vis");
    if (delay) face._vt = setTimeout(() => face.classList.add("is-vis"), delay); else face.classList.add("is-vis");
  };
  /* hoja en vuelo: la página se curva (segmentos que giran en cascada, con el borde exterior por delante) */
  function ghost(i, dir) {
    const lf = leaves[i], W = lf.offsetWidth, H = lf.offsetHeight, sw = W / SEG, host2 = lf.parentNode;
    const fr = lf.querySelector(".face--r"), bkf = lf.querySelector(".face--l");
    const root = document.createElement("div"); root.className = "ghost";
    root.style.cssText = `left:${lf.offsetLeft}px;width:${W}px;height:${H}px`;
    const cast = document.createElement("div"); cast.className = "cast"; cast.style.cssText = `left:${dir > 0 ? lf.offsetLeft : lf.offsetLeft - W}px;width:${W}px;${dir > 0 ? "" : "transform:scaleX(-1)"}`;
    const mk = (src, k, back, outgoing) => {
      const wrap = document.createElement("div"); wrap.className = "gw"; wrap.style.cssText = `left:${back ? -(W - (k + 1) * sw) : -k * sw}px;width:${W}px;height:${H}px`;
      const c = src.cloneNode(true); c.classList.remove("is-vis"); c.removeAttribute("data-p"); c.setAttribute("aria-hidden", "true"); if (outgoing) c.classList.add("ghost-full");
      wrap.append(c); return wrap;
    };
    const outFront = dir > 0; // al avanzar sale la página derecha; al volver sale la izquierda
    const anims = []; let parent = root;
    for (let k = 0; k < SEG; k++) {
      const seg = document.createElement("div"); seg.className = "gseg"; seg.style.cssText = `width:${sw}px;height:${H}px;left:${k ? "100%" : "0"}`;
      const f = document.createElement("div"); f.className = "gs gs--f"; f.append(mk(fr, k, false, outFront)); f.append(Object.assign(document.createElement("i"), { className: "gsh" }));
      const bpart = document.createElement("div"); bpart.className = "gs gs--b"; bpart.append(mk(bkf || fr, k, true, !outFront)); bpart.append(Object.assign(document.createElement("i"), { className: "gsh" }));
      seg.append(f, bpart); parent.append(seg); parent = seg;
      const a0 = dir > 0 ? 0 : -180 / SEG, a1 = dir > 0 ? -180 / SEG : 0, delay = (SEG - 1 - k) * 24;
      const opts = { duration: 980, delay, easing: "cubic-bezier(.45,.05,.25,1)", fill: "both" };
      seg.animate([{ transform: `rotateY(${a0}deg)` }, { transform: `rotateY(${a1}deg)` }], opts);
      [f, bpart].forEach((e) => e.querySelector(".gsh").animate([{ opacity: 0 }, { opacity: .3 }, { opacity: 0 }], opts));
    }
    root.animate([{ transform: "translateZ(6px)" }, { transform: "translateZ(18px)", offset: .5 }, { transform: "translateZ(6px)" }], { duration: FLIGHT, easing: "ease-in-out", fill: "both" });
    cast.animate([{ opacity: 0 }, { opacity: 1, offset: .5 }, { opacity: 0 }], { duration: FLIGHT, fill: "both" });
    host2.append(cast, root);
    setTimeout(() => { root.remove(); cast.remove(); leaves[i].classList.remove("in-flight"); }, FLIGHT + 40);
  }
  function paint(animate = true) {
    const fly = animate && !reduced;
    leaves.forEach((lf, i) => {
      const t = i < cur, changed = t !== prevTurned[i];
      const showR = i === cur, showL = !single && i === cur - 1;
      if (fly && changed) { lf.classList.add("in-flight"); ghost(i, t ? 1 : -1); }
      lf.classList.toggle("is-turned", t);
      prevTurned[i] = t;
      lf.inert = !(showR || showL);
      const fl = lf.querySelector(".face--l");
      setVis(lf.querySelector(".face--r"), showR, fly && changed ? FLIGHT : 0);
      setVis(fl, showL, fly && changed ? FLIGHT : 0);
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
    const dir = n > cur ? 1 : -1, steps = Math.abs(n - cur);
    locked = now + (reduced ? 0 : 520);
    if (steps === 1 || reduced) { cur = n; paint(); return; }
    let i = 0; const tick = () => { cur += dir; paint(); if (++i < steps) setTimeout(tick, 230); }; tick();
  }
  const goPage = (p) => go(single ? p : Math.ceil(p / 2));
  const next = () => go(cur + 1), prev = () => go(cur - 1);

  host.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-next]")) return next();
    if (t.closest("[data-prev]")) return prev();
    const g = t.closest("[data-state]"); if (g) return go(+g.dataset.state);
    const pg = t.closest("[data-page]"); if (pg) return goPage(+pg.dataset.page);
    const en = t.closest("[data-enter]"); if (en) return enterProject(en.dataset.enter);
    if (t.closest("button,a")) return;
    const f = t.closest(".face"); if (!f || !t.closest(".leaf:not([inert])")) return;
    f.classList.contains("face--r") ? next() : (f.classList.contains("face--l") && !single ? prev() : 0);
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
  mq.addEventListener("change", () => { single = mq.matches; const was = active; build(); cur = 0; paint(false); was && bk.classList.add("is-in"); });

  build(); paint(false);
  return {
    enter() {
      active = true; clearTimeout(auto); locked = 0;
      bk.classList.remove("is-in"); bk.classList.add("no-t"); cur = 0; paint(false); void bk.offsetWidth; bk.classList.remove("no-t");
      requestAnimationFrame(() => requestAnimationFrame(() => bk.classList.add("is-in")));
      auto = setTimeout(() => active && cur === 0 && go(1), reduced ? 50 : 1800);
    },
    leave() { active = false; clearTimeout(auto); },
  };
}
