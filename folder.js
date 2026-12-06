/* Carpeta de diseños: láminas encuadernadas por arriba que se levantan y pasan como páginas, en 3D */
export function createFolder(host, { project, views, plan, open, tour, back }) {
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

  const swatches = [["Madera", "#9a6a47"], ["Ladrillo encalado", "#e9e1d4"], ["Verde oliva", "#6c7a42"], ["Bouclé amarillo", "#e2ad32"], ["Piedra verde", "#3f5a45"], ["Yeso", "#efe8dc"]];
  const render = (id, n) => {
    const v = V[id];
    return `<div class="pg__render rv" style="--k:0"><button type="button" class="ph" data-open="${id}" aria-label="Ampliar: ${esc(v.title)}"><img src="${v.src}" alt="${esc(v.alt)}" loading="lazy" decoding="async"></button></div>
      <div class="pg__cap rv" style="--k:2"><span class="num">Render 0${n}</span><h3>${esc(v.title)}</h3><button type="button" class="more" data-open="${id}">Ampliar <i aria-hidden="true">↗</i></button></div>`;
  };

  const pages = [
    { label: "Cubierta", cover: true },
    { label: "Resumen", html: `<div class="pg__grid pg__grid--sum">
        <div class="pg__txt">
          <p class="eyebrow rv" style="--k:0">Proyecto 01 · ${esc(project.meta)}</p>
          <h2 class="rv" style="--k:1">Establecimiento de <em>restauración</em></h2>
          <p class="lead rv" style="--k:2">${esc(project.desc)}</p>
          <dl class="facts rv" style="--k:3">${project.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
        </div>
        <figure class="polaroid rv" style="--k:2"><button type="button" class="ph" data-open="v3" aria-label="Ampliar render"><img src="${V.v3.src}" alt="${esc(V.v3.alt)}" loading="lazy" decoding="async"></button><figcaption>Barra curva y entrada</figcaption></figure>
      </div>` },
    { label: "Planta", html: `<div class="pg__grid pg__grid--plan">
        <div class="plan-wrap">${planSvg}<span class="scale" aria-hidden="true"><i></i>1 m</span></div>
        <div class="pg__txt">
          <p class="eyebrow rv" style="--k:0">Plano A102 · Distribución</p>
          <h2 class="rv" style="--k:1">Todo empieza en la <em>planta</em></h2>
          <p class="lead rv" style="--k:2">La isla, el mobiliario en L y las circulaciones, resueltos antes de elegir un solo material.</p>
          <button type="button" class="more more--solid rv" style="--k:3" data-open="v1">Ver plano original <i aria-hidden="true">↗</i></button>
        </div>
      </div>` },
    { label: "Materiales", html: `<div class="pg__grid pg__grid--mat">
        <button type="button" class="pin rv" style="--k:1" data-open="v2" aria-label="Ampliar láminas de materiales"><img src="${V.v2.src}" alt="${esc(V.v2.alt)}" loading="lazy" decoding="async"></button>
        <div class="pg__txt">
          <p class="eyebrow rv" style="--k:0">Láminas de materiales</p>
          <h2 class="rv" style="--k:1">Cada material tiene su <em>lámina</em></h2>
          <p class="lead rv" style="--k:2">Madera en el mobiliario, yeso en los muros y tapicería en las sillas, señalados en una axonometría.</p>
          <ul class="swatches rv" style="--k:3">${swatches.map(([n, c]) => `<li><i style="background:${c}"></i>${n}</li>`).join("")}</ul>
        </div>
      </div>` },
    { label: "Render 01", html: `<div class="pg__grid pg__grid--img">${render("v3", 1)}</div>` },
    { label: "Render 02", html: `<div class="pg__grid pg__grid--img">${render("v4", 2)}</div>` },
    { label: "Render 03", html: `<div class="pg__grid pg__grid--img">${render("v5", 3)}</div>` },
    { label: "Recorrido 3D", html: `<div class="pg__grid pg__grid--tour">
        <div class="pg__txt">
          <p class="eyebrow rv" style="--k:0">Última lámina</p>
          <h2 class="rv" style="--k:1">Entra en el <em>local</em></h2>
          <p class="lead rv" style="--k:2">Un recorrido en 3D por el espacio, pieza a pieza: primero los muros, después el mobiliario y por último la luz.</p>
          <div class="cta rv" style="--k:3"><button type="button" class="btn btn--solid btn--xl" data-tour>Abrir recorrido 3D <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M2 8h11M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button type="button" class="linkbtn" data-back>Volver a los planos</button></div>
        </div>
        <div class="cube rv" style="--k:1" aria-hidden="true"><div class="cube__in"><i class="f f1"></i><i class="f f2"></i><i class="f f3"></i><i class="f f4"></i><i class="f f5"></i><i class="f f6"></i></div></div>
      </div>` },
  ];
  const N = pages.length;

  const cover = `<div class="pg__face pg__front pg__front--cover">
      <svg class="emboss" viewBox="0 0 40 48" aria-hidden="true"><use href="#logo"/></svg>
      <div class="label"><span>Carpeta de diseños</span><b>Proyecto 01</b><h2>Establecimiento de <em>restauración</em></h2><small>Noa Giménez Sevillano · 2026</small></div>
      <div class="strap" aria-hidden="true"><i></i></div>
    </div>
    <div class="pg__face pg__back pg__back--cover"></div>`;
  const sheet = (p, i) => `<div class="pg__face pg__front"><div class="pg__frame"></div>${p.html}<div class="cajetin" aria-hidden="true"><b>Noa Giménez Sevillano</b><span>Establecimiento de restauración</span><span>Lámina ${String(i).padStart(2, "0")}/${String(N - 1).padStart(2, "0")} · ${p.label}</span></div></div>
    <div class="pg__face pg__back"><svg class="mk" viewBox="0 0 40 48" aria-hidden="true"><use href="#logo"/></svg></div>`;

  host.innerHTML = `<div class="fd-stage"><div class="fd" id="fd" style="--n:${N}">
      <div class="fd__back"><span class="fd__tab">01 · Restauración</span></div>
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
    if (t.closest("[data-tour]")) return tour();
    if (t.closest("[data-back]")) return back();
    const o = t.closest("[data-open]"); if (o) return open(o.dataset.open, o);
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
