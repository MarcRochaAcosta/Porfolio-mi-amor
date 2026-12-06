/* Carpeta de diseños: láminas encuadernadas por arriba que se levantan y pasan como páginas, en 3D */
export function createFolder(host, { projects, views, plan, enter: enterProject }) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const V = Object.fromEntries(views.map((v) => [v.id, v]));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* planta vectorial: cada trazo se dibuja uno tras otro */
  const chunk = (d, cls, t0, span) => {
    const ps = d.split(/(?=M)/).filter(Boolean), out = [];
    for (let i = 0; i < ps.length; i += 4) out.push(ps.slice(i, i + 4).join(""));
    return out.map((q, i) => `<path class="${cls}" style="--d:${(t0 + (span * i) / out.length).toFixed(2)}s" d="${q}"/>`).join("");
  };
  const planSvg = `<svg class="plan" viewBox="0 0 ${plan.w} ${plan.h}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Planta de distribución dibujada trazo a trazo">${chunk(plan.walls, "w", 0.7, 1.7)}${chunk(plan.furn, "f", 1.6, 2.6)}${chunk(plan.open, "o", 3.4, 1.1)}</svg>`;

  const pages = [{ label: "Cubierta", cover: true }, ...projects.map((p, i) => {
    const n = String(i + 1).padStart(2, "0");
    if (!p.real) return { label: `Proyecto ${n}`, title: "Próximamente", html: `<div class="pg__grid pg__grid--empty">
        <div class="empty rv" style="--k:1" aria-hidden="true"><b>${n}</b></div>
        <div class="pg__txt"><p class="eyebrow rv" style="--k:0">Proyecto ${n}</p><h2 class="rv" style="--k:1">Próxi<em>mamente</em></h2><p class="lead rv" style="--k:2">Esta lámina está reservada para un nuevo proyecto.</p></div>
      </div>` };
    return { label: `Proyecto ${n}`, title: p.title, html: `<div class="pg__grid pg__grid--plan">
        <div class="plan-wrap">${planSvg}<span class="scale" aria-hidden="true"><i></i>1 m</span></div>
        <div class="pg__txt">
          <p class="eyebrow rv" style="--k:0">Proyecto ${n} · ${esc(p.meta)}</p>
          <h2 class="rv" style="--k:1">Establecimiento de <em>restauración</em></h2>
          <p class="lead rv" style="--k:2">${esc(p.desc)}</p>
          <div class="thumbs rv" style="--k:3" aria-hidden="true">${["v3", "v4", "v5"].map((id) => `<img src="${V[id].src}" alt="" loading="lazy" decoding="async">`).join("")}</div>
          <p class="tagsline rv" style="--k:3">${esc(p.tags)}</p>
          <button type="button" class="btn btn--solid btn--xl rv" style="--k:4" data-enter="${p.id}">Entrar al proyecto <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M2 8h11M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        </div>
      </div>` };
  })];
  const N = pages.length;

  const cover = `<div class="pg__face pg__front pg__front--cover">
      <svg class="emboss" viewBox="0 0 40 48" aria-hidden="true"><use href="#logo"/></svg>
      <div class="label"><span>Carpeta de trabajos</span><b>Portfolio</b><h2>Noa <em>Giménez</em> Sevillano</h2><small>Interiorismo · 2026</small></div>
      <div class="strap" aria-hidden="true"><i></i></div>
    </div>
    <div class="pg__face pg__back pg__back--cover"></div>`;
  const sheet = (p, i) => `<div class="pg__face pg__front"><div class="pg__frame"></div>${p.html}<div class="cajetin" aria-hidden="true"><b>Noa Giménez Sevillano</b><span>${esc(p.title || "Portfolio")}</span><span>Lámina ${String(i).padStart(2, "0")}/${String(N - 1).padStart(2, "0")} · ${p.label}</span></div></div>
    <div class="pg__face pg__back"><svg class="mk" viewBox="0 0 40 48" aria-hidden="true"><use href="#logo"/></svg></div>`;

  host.innerHTML = `<div class="fd-stage"><div class="fd" id="fd" style="--n:${N}">
      <div class="fd__back"><span class="fd__tab">Portfolio · Trabajos</span></div>
      <div class="fd__pages">${pages.map((p, i) => `<article class="pg" style="--i:${i}" data-label="${p.label}" aria-label="${p.label}">${p.cover ? cover : sheet(p, i)}</article>`).join("")}</div>
    </div></div>
    <div class="fd-ui" role="group" aria-label="Páginas de la carpeta">
      <button type="button" class="fd-btn" data-prev aria-label="Lámina anterior"><svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M13 8H2M7 3.5 2.5 8 7 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <div class="fd-prog"><span class="fd-count" aria-live="polite"></span><div class="fd-dots">${pages.map((p, i) => `<button type="button" data-go="${i}" aria-label="${p.label}"></button>`).join("")}</div></div>
      <button type="button" class="fd-btn" data-next aria-label="Lámina siguiente"><svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M3 8h11M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    </div>`;

  const fd = host.querySelector("#fd"), pgs = [...host.querySelectorAll(".pg")], count = host.querySelector(".fd-count"), dots = [...host.querySelectorAll(".fd-dots button")];
  const prevB = host.querySelector("[data-prev]"), nextB = host.querySelector("[data-next]");
  let cur = 0, locked = 0, auto = 0, active = false;

  /* grosor de línea constante en la planta, longitud real de cada trazo */
  const svg = host.querySelector("svg.plan");
  svg.querySelectorAll("path").forEach((p) => { const L = p.getTotalLength(); p.style.setProperty("--len", (L + 0.5).toFixed(2)); p.style.setProperty("--t", Math.min(1.1, Math.max(0.3, L / 14)).toFixed(2) + "s"); });
  new ResizeObserver(() => { const k = Math.min(svg.clientWidth / plan.w, svg.clientHeight / plan.h); k > 0 && svg.style.setProperty("--u", (1 / k).toFixed(4)); }).observe(svg);

  function paint() {
    pgs.forEach((p, i) => { p.classList.toggle("is-turned", i < cur); p.classList.toggle("is-current", i === cur); p.inert = i !== cur; });
    count.textContent = `${String(cur + 1).padStart(2, "0")} / ${String(N).padStart(2, "0")} · ${pages[cur].label}`;
    dots.forEach((d, i) => d.classList.toggle("on", i === cur));
    prevB.disabled = cur === 0; nextB.disabled = cur === N - 1;
    host.dataset.page = cur;
  }
  function go(n) {
    n = Math.max(0, Math.min(N - 1, n)); if (n === cur) return;
    const now = performance.now(); if (now < locked) return;
    locked = now + (reduced ? 0 : 560);
    const dir = n > cur ? 1 : -1, steps = Math.abs(n - cur);
    if (steps === 1 || reduced) { cur = n; paint(); return; }
    let i = 0; const tick = () => { cur += dir; paint(); if (++i < steps) setTimeout(tick, 170); }; tick();
  }
  const next = () => go(cur + 1), prev = () => go(cur - 1);

  host.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-next]")) return next();
    if (t.closest("[data-prev]")) return prev();
    const g = t.closest("[data-go]"); if (g) return go(+g.dataset.go);
    const en = t.closest("[data-enter]"); if (en) return enterProject(en.dataset.enter);
    if (cur === 0 && t.closest(".pg.is-current")) next();
  });
  addEventListener("keydown", (e) => {
    if (!active || document.querySelector("dialog[open]")) return;
    if (["ArrowRight", "ArrowDown", "PageDown"].includes(e.key)) { e.preventDefault(); next(); }
    else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) { e.preventDefault(); prev(); }
    else if (e.key === "Home") go(0); else if (e.key === "End") go(N - 1);
  });
  /* rueda y gestos: pasar página */
  let wheelAcc = 0, wheelT = 0;
  host.addEventListener("wheel", (e) => { if (!active) return; e.preventDefault(); wheelAcc += e.deltaY + e.deltaX; clearTimeout(wheelT); wheelT = setTimeout(() => (wheelAcc = 0), 160); if (Math.abs(wheelAcc) > 60) { wheelAcc > 0 ? next() : prev(); wheelAcc = 0; } }, { passive: false });
  let sx = 0, sy = 0, st = 0;
  host.addEventListener("touchstart", (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = performance.now(); }, { passive: true });
  host.addEventListener("touchend", (e) => { const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 48 || performance.now() - st > 700) return; (Math.abs(dy) > Math.abs(dx) ? dy < 0 : dx < 0) ? next() : prev(); }, { passive: true });
  /* inclinación suave con el puntero */
  if (!reduced && matchMedia("(hover:hover) and (pointer:fine)").matches) {
    host.addEventListener("pointermove", (e) => { if (e.target.closest("button")) return; fd.style.setProperty("--ry", ((e.clientX / innerWidth - 0.5) * 4).toFixed(2) + "deg"); fd.style.setProperty("--rx", (4 - (e.clientY / innerHeight - 0.5) * 2.5).toFixed(2) + "deg"); }, { passive: true });
  }

  paint();
  return {
    enter() {
      active = true; clearTimeout(auto); locked = 0;
      fd.classList.remove("is-in"); cur = 0; pgs.forEach((p) => p.classList.add("no-t")); paint(); void fd.offsetWidth; pgs.forEach((p) => p.classList.remove("no-t"));
      requestAnimationFrame(() => requestAnimationFrame(() => fd.classList.add("is-in")));
      auto = setTimeout(() => active && cur === 0 && go(1), reduced ? 50 : 1900);
    },
    leave() { active = false; clearTimeout(auto); },
  };
}
