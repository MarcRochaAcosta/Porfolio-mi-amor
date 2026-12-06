/* Trabajos · MESA DE MAQUETAS (Three.js)
   Cada proyecto es una maqueta sobre una mesa de trabajo. La del proyecto 01 se levanta en vivo a partir de la planta
   real (muros, mobiliario y huecos); los demás son solares reservados. Se orbita con el dedo/ratón y se vuela de
   una maqueta a otra. Los renders cuelgan de la maqueta como chinchetas. */
import * as THREE from "./assets/vendor/three.module.min.js";

export function createFolder(host, { projects, views, plan, enter: enterProject }) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, mq = matchMedia("(max-aspect-ratio: 1/1)");
  const pn = (i) => String(i).padStart(2, "0"), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3), back = (x) => { x = clamp(x, 0, 1); const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const N = projects.length, V = Object.fromEntries(views.map((v) => [v.id, v]));
  const PINS = [{ v: "v3", t: "Barra", x: 90, y: 30 }, { v: "v4", t: "Mesa", x: 36, y: 24 }, { v: "v5", t: "Banquetas", x: 30, y: 78 }];
  const ARROW = `<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M2 8h11M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const BACK = `<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M13 8H2M7 3.5 2.5 8 7 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  let renderer, scene, camera, canvas, world, active = false, raf = 0, lastT = 0, tBuild = 0, glOK = true, portrait = mq.matches;
  let slots = [], anim = [], labels = [], pins = [], hits = [], focus = -1, tourTimer = 0;
  const cam = { tx: 0, ty: 0, tz: 0, az: 0, el: 0.95, d: 9 }, goal = { tx: 0, ty: 0, tz: 0, az: 0, el: 0.95, d: 9 };
  const ui = {}; let over, box;

  /* ---------- datos del plano ---------- */
  const segs = (d) => (d.match(/M[-\d.]+ [-\d.]+L[-\d.]+ [-\d.]+/g) || []).map((q) => q.slice(1).split("L").map((p) => p.split(" ").map(Number))).map(([a, b]) => ({ a, b }));
  const wallSegs = (() => { const seen = new Set(), out = []; segs(plan.walls).forEach((s) => { if (Math.hypot(s.a[0] - s.b[0], s.a[1] - s.b[1]) < 0.45) return; const k = [s.a, s.b].map((p) => p.map((v) => Math.round(v * 5)).join(",")).sort().join("|"); if (!seen.has(k)) { seen.add(k); out.push(s); } }); return out; })();
  const furnBoxes = (() => { const S = segs(plan.furn), par = new Map(), key = (p) => Math.round(p[0] * 4) + "," + Math.round(p[1] * 4), find = (k) => { while (par.get(k) !== k) { par.set(k, par.get(par.get(k))); k = par.get(k); } return k; };
    S.forEach((s) => { [s.a, s.b].forEach((p) => { const k = key(p); if (!par.has(k)) par.set(k, k); }); par.set(find(key(s.a)), find(key(s.b))); });
    const g = new Map(); S.forEach((s) => { const r = find(key(s.a)); const o = g.get(r) || { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 }; [s.a, s.b].forEach((p) => { o.x0 = Math.min(o.x0, p[0]); o.x1 = Math.max(o.x1, p[0]); o.y0 = Math.min(o.y0, p[1]); o.y1 = Math.max(o.y1, p[1]); }); g.set(r, o); });
    return [...g.values()].map((o) => ({ ...o, w: o.x1 - o.x0, d: o.y1 - o.y0 })).filter((o) => o.w > 0.7 && o.d > 0.7 || Math.max(o.w, o.d) > 9).sort((a, b) => a.x0 - b.x0); })();
  const openSegs = segs(plan.open);

  /* ---------- escena ---------- */
  function matGrid() { const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d"); x.fillStyle = "#33422d"; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(${Math.random() > 0.5 ? "255,255,255" : "0,0,0"},${Math.random() * 0.035})`; x.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); }
    x.strokeStyle = "rgba(235,244,225,.22)"; x.lineWidth = 1; for (let i = 0; i <= 512; i += 51.2) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); }
    x.strokeStyle = "rgba(235,244,225,.45)"; x.lineWidth = 1.6; x.strokeRect(0, 0, 512, 512); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  function woodTex() { const c = document.createElement("canvas"); c.width = 1024; c.height = 256; const x = c.getContext("2d"); x.fillStyle = "#35230f"; x.fillRect(0, 0, 1024, 256); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${Math.random() > 0.5 ? "255,220,170" : "0,0,0"},${0.03 + Math.random() * 0.05})`; x.fillRect(0, Math.random() * 256, 1024, 1 + Math.random() * 2); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

  function initGL() {
    try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); } catch (e) { glOK = false; return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; canvas = renderer.domElement; canvas.className = "bk3d"; canvas.setAttribute("aria-hidden", "true");
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x120c07); scene.fog = new THREE.Fog(0x120c07, 14, 30);
    camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
    scene.add(new THREE.HemisphereLight(0xfff0d8, 0x3a2a1a, 1.0));
    const sun = new THREE.DirectionalLight(0xffe2bd, 2.6); sun.position.set(-4.5, 8, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 7; sc.bottom = -7; sc.near = 1; sc.far = 24; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4; scene.add(sun);
    const fill = new THREE.DirectionalLight(0xbcd0ff, 0.45); fill.position.set(5, 4, -3); scene.add(fill);
    const desk = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ map: (() => { const t = woodTex(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 30); return t; })(), roughness: 0.8 })); desk.rotation.x = -Math.PI / 2; desk.position.y = -0.05; desk.receiveShadow = true; scene.add(desk);
    host.prepend(canvas);
  }

  const unit = new THREE.BoxGeometry(1, 1, 1); unit.translate(0, 0.5, 0);
  const M = {}; function mats() { M.foam = new THREE.MeshStandardMaterial({ color: 0xf2ece0, roughness: 0.95 }); M.floor = new THREE.MeshStandardMaterial({ color: 0xe6dcc6, roughness: 0.9 }); M.wall = new THREE.MeshStandardMaterial({ color: 0xfaf6ee, roughness: 0.9 });
    M.wood = new THREE.MeshStandardMaterial({ color: 0xb4824f, roughness: 0.7 }); M.olive = new THREE.MeshStandardMaterial({ color: 0x66783a, roughness: 0.85 }); M.ochre = new THREE.MeshStandardMaterial({ color: 0xe0a73c, roughness: 0.8 }); M.dark = new THREE.MeshStandardMaterial({ color: 0x302a25, roughness: 0.8 }); M.open = new THREE.LineBasicMaterial({ color: 0xd2663a }); }

  function addLabel(html, cls, obj3, dy = 0) { const el = document.createElement("div"); el.className = "mq-lab " + (cls || ""); el.innerHTML = html; over.append(el); const l = { el, obj3, dy, v: new THREE.Vector3() }; labels.push(l); return l; }
  function buildScene() {
    if (world) { scene.remove(world); labels.forEach((l) => l.el.remove()); pins.forEach((p) => p.el.remove()); }
    world = new THREE.Group(); scene.add(world); anim = []; labels = []; pins = []; hits = []; mats();
    /* mesa de trabajo (tapete de corte) */
    const W = portrait ? 5.2 : 8.8, D = portrait ? 9.4 : 4.4; const mat = matGrid(); mat.repeat.set(W / 0.5, D / 0.5);
    const mt = new THREE.Mesh(new THREE.BoxGeometry(W, 0.06, D), new THREE.MeshStandardMaterial({ map: mat, roughness: 0.92 })); mt.position.set(0, -0.03, 0); mt.receiveShadow = true; world.add(mt);
    /* huecos: 0 = maqueta; 1..N-1 = solares */
    const big = portrait ? { x: 0, z: -2.55, w: 3.5, d: 3.85 } : { x: -2.6, z: 0, w: 3.5, d: 3.85 }, sw = portrait ? 2.2 : 1.7, sd = portrait ? 2.3 : 1.85;
    const grid = portrait ? [[-1.2, 0.2], [1.2, 0.2], [-1.2, 2.75], [1.2, 2.75]] : [[1.05, -1.05], [3.05, -1.05], [1.05, 1.05], [3.05, 1.05]];
    slots = [{ ...big }, ...grid.map(([x, z]) => ({ x, z, w: sw, d: sd }))];
    slots.forEach((s, i) => { s.i = i; const hit = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.5, s.d), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(s.x, 0.25, s.z); hit.userData.slot = i; world.add(hit); hits.push(hit);
      if (i) { const slab = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.05, s.d), M.foam); slab.position.set(s.x, 0.025, s.z); slab.castShadow = slab.receiveShadow = true; world.add(slab);
        const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector3(s.x + (a * (s.w - 0.2)) / 2, 0.056, s.z + (b * (s.d - 0.2)) / 2)); const ln = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: 0x8a7f6c, dashSize: 0.09, gapSize: 0.07 })); ln.computeLineDistances(); world.add(ln);
        const crossPts = [new THREE.Vector3(s.x - (s.w - 0.2) / 2, 0.056, s.z - (s.d - 0.2) / 2), new THREE.Vector3(s.x + (s.w - 0.2) / 2, 0.056, s.z + (s.d - 0.2) / 2), new THREE.Vector3(s.x + (s.w - 0.2) / 2, 0.056, s.z - (s.d - 0.2) / 2), new THREE.Vector3(s.x - (s.w - 0.2) / 2, 0.056, s.z + (s.d - 0.2) / 2)]; world.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(crossPts), new THREE.LineBasicMaterial({ color: 0xcfc6b2, transparent: true, opacity: 0.55 })));
        const o = new THREE.Object3D(); o.position.set(s.x, 0.06, s.z); world.add(o); addLabel(`<b>${pn(i + 1)}</b><i>Próximamente</i>`, "mq-soon", o); }
    });
    /* maqueta del proyecto 01 */
    const s0 = slots[0], S = (s0.d - 0.5) / 106, cx = 47.7, cy = 48.5, X = (x) => s0.x + (x - cx) * S, Z = (y) => s0.z + (y - cy) * S, FY = 0.12;
    const base = new THREE.Mesh(new THREE.BoxGeometry(s0.w, 0.07, s0.d), M.foam); base.position.set(s0.x, 0.035, s0.z); base.castShadow = base.receiveShadow = true; world.add(base);
    const fl = new THREE.Mesh(new THREE.BoxGeometry(95.4 * S, FY - 0.07, 102.9 * S), M.floor); fl.position.set(X(47.7), 0.07 + (FY - 0.07) / 2, Z(48.55)); fl.receiveShadow = true; world.add(fl);
    const grow = (mesh, delay, dur, h, over) => { mesh.userData.g = { delay, dur, h, over }; mesh.scale.y = 0.0001; anim.push(mesh); };
    wallSegs.forEach((s) => { const dx = (s.b[0] - s.a[0]) * S, dz = (s.b[1] - s.a[1]) * S, len = Math.hypot(dx, dz), m = new THREE.Mesh(unit, M.wall); m.position.set(X((s.a[0] + s.b[0]) / 2), FY, Z((s.a[1] + s.b[1]) / 2)); m.rotation.y = -Math.atan2(dz, dx); m.scale.set(len + 0.012, 0.0001, 0.02); m.castShadow = m.receiveShadow = true; world.add(m); grow(m, 0.35 + (((s.a[0] + s.b[0]) / 2) / 95) * 1.5, 0.8, 0.62, false); });
    furnBoxes.forEach((f, k) => { const long = Math.max(f.w, f.d), area = f.w * f.d, h = long > 38 ? 0.26 : area > 220 ? 0.07 : area < 140 ? 0.2 : 0.13, mt2 = long > 38 ? M.wood : area < 140 ? (k % 3 ? M.ochre : M.dark) : k % 2 ? M.olive : M.wood;
      const m = new THREE.Mesh(unit, mt2); m.position.set(X((f.x0 + f.x1) / 2), FY, Z((f.y0 + f.y1) / 2)); m.scale.set(Math.max(0.03, f.w * S), 0.0001, Math.max(0.03, f.d * S)); m.castShadow = m.receiveShadow = true; world.add(m); grow(m, 2.0 + (f.x0 / 95) * 1.4 + (k % 5) * 0.04, 0.7, h, true); });
    const op = []; openSegs.forEach((s) => op.push(new THREE.Vector3(X(s.a[0]), FY + 0.004, Z(s.a[1])), new THREE.Vector3(X(s.b[0]), FY + 0.004, Z(s.b[1])))); if (op.length) world.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(op), M.open));
    const tt = new THREE.Object3D(); tt.position.set(s0.x, 0.75, s0.z - s0.d / 2 + 0.05); world.add(tt); addLabel(`<b>01</b><span>${esc(projects[0].title)}</span>`, "mq-title", tt);
    PINS.forEach((p, k) => { const o = new THREE.Object3D(); o.position.set(X(p.x), FY + 0.5, Z(p.y)); world.add(o); const el = document.createElement("button"); el.type = "button"; el.className = "mq-pin"; el.innerHTML = `<i></i><span>${p.t}</span>`; el.addEventListener("click", () => openBox(p.v)); over.append(el); pins.push({ el, obj3: o, v: new THREE.Vector3() }); });
    layoutCamera(); setFocus(focus, true);
  }

  /* ---------- cámara ---------- */
  let aspect = 1.6;
  function fitDist(w, d) { const vf = (camera.fov * Math.PI) / 180, th = Math.tan(vf / 2); const needW = w / 2 / (th * aspect), needH = (d * Math.sin(goal.el) + 0.9) / 2 / th; return Math.max(needW, needH); }
  function focusGoal(i) {
    if (i < 0) { goal.tx = 0; goal.tz = 0.1; goal.az = portrait ? 0 : -0.1; goal.el = portrait ? 1.1 : 0.92; goal.d = fitDist(portrait ? 5.8 : 9.4, portrait ? 9.6 : 4.6) * (portrait ? 1.0 : 1.02); }
    else { const s = slots[i]; goal.tx = s.x; goal.tz = s.z + 0.1; goal.el = i ? 1.05 : 0.88; goal.az = i ? 0 : -0.35; goal.d = fitDist(s.w + (portrait ? 0.5 : 0.9), s.d) * (i ? 1.05 : 1.12); }
    goal.dmin = goal.d * 0.55; goal.dmax = goal.d * 1.45;
  }
  function layoutCamera() { const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight; if (!renderer) return; renderer.setSize(w, h, false); aspect = w / h; camera.aspect = aspect; camera.updateProjectionMatrix(); focusGoal(focus); }
  function placeCamera() { const k = 1 - Math.exp(-lastDt * 4.2); ["tx", "ty", "tz", "az", "el", "d"].forEach((p) => (cam[p] += (goal[p] - cam[p]) * k)); const ce = Math.cos(cam.el); camera.position.set(cam.tx + Math.sin(cam.az) * ce * cam.d, cam.ty + Math.sin(cam.el) * cam.d, cam.tz + Math.cos(cam.az) * ce * cam.d); camera.lookAt(cam.tx, cam.ty, cam.tz); }
  let lastDt = 0.016;

  /* ---------- foco y controles ---------- */
  function setFocus(i, silent) {
    focus = clamp(i, -1, N - 1); focusGoal(focus); if (!silent && reduced) Object.assign(cam, goal);
    const p = projects[focus]; ui.count.textContent = focus < 0 ? `Mesa de maquetas · ${pn(N)} proyectos` : `${pn(focus + 1)} / ${pn(N)} · ${p && p.real ? p.title : "Próximamente"}`;
    ui.dots.forEach((d, k) => d.classList.toggle("on", k === focus)); ui.prev.disabled = focus < 0; ui.next.disabled = focus >= N - 1;
    ui.go.hidden = !(focus === 0); ui.all.hidden = focus < 0; over.dataset.f = String(focus);
  }
  const next = () => setFocus(focus + 1), prev = () => setFocus(focus - 1);
  function openBox(id) { const v = V[id] || views[0]; box.hidden = false; box.querySelector("img").src = v.src; box.querySelector("img").alt = v.alt || v.title || ""; box.querySelector("figcaption").textContent = v.title || v.alt || ""; box.querySelectorAll("[data-v]").forEach((b) => b.classList.toggle("on", b.dataset.v === id)); box.dataset.open = "1"; setTimeout(() => box.classList.add("is-in"), 10); }
  function closeBox() { box.classList.remove("is-in"); setTimeout(() => (box.hidden = true), 260); delete box.dataset.open; }

  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let drag = null;
  function pick(e) { const r = canvas.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(mouse, camera); const h = ray.intersectObjects(hits, false)[0]; return h ? h.object.userData.slot : -1; }
  function bindPointer() {
    canvas.addEventListener("pointerdown", (e) => { if (!active) return; drag = { x: e.clientX, y: e.clientY, moved: 0 }; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = "grabbing"; });
    canvas.addEventListener("pointermove", (e) => { if (!active) return; if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy); goal.az -= dx * 0.0055; goal.el = clamp(goal.el + dy * 0.004, 0.5, 1.4); } else { canvas.style.cursor = pick(e) >= 0 ? "pointer" : "grab"; } });
    const up = (e) => { if (!drag) return; const d = drag; drag = null; canvas.style.cursor = "grab"; if (d.moved < 7) { const s = pick(e); if (s >= 0 && s !== focus) setFocus(s); } };
    canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", () => (drag = null));
    canvas.addEventListener("wheel", (e) => { if (!active) return; e.preventDefault(); goal.d = clamp(goal.d * (1 + e.deltaY * 0.0012), goal.dmin || 2, goal.dmax || 20); }, { passive: false });
  }
  addEventListener("keydown", (e) => {
    if (!active) return;
    if (box && !box.hidden) { if (e.key === "Escape") { e.stopImmediatePropagation(); closeBox(); } return; }
    if (["ArrowRight", "ArrowDown", "PageDown"].includes(e.key)) { e.preventDefault(); next(); } else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) { e.preventDefault(); prev(); } else if (e.key === "Home") setFocus(-1);
  }, true);

  /* ---------- interfaz ---------- */
  function buildUI() {
    host.insertAdjacentHTML("beforeend", `<div class="mq-over"></div>
      <nav class="sr-only" aria-label="Trabajos">${projects.map((p, i) => p.real ? `<button type="button" data-enter="${p.id}">Entrar al proyecto ${pn(i + 1)}: ${esc(p.title)}</button>` : `<span>Proyecto ${pn(i + 1)}: próximamente</span>`).join("")}</nav>
      <div class="mq-cta"><button type="button" class="mq-ghost" data-all hidden>Ver la mesa</button><button type="button" class="mq-go" data-go hidden>Entrar al proyecto ${ARROW}</button></div>
      <div class="fd-ui" role="group" aria-label="Proyectos"><button type="button" class="fd-btn" data-prev aria-label="Proyecto anterior">${BACK}</button>
        <div class="fd-prog"><span class="fd-count" aria-live="polite"></span><div class="fd-dots">${projects.map((p, i) => `<button type="button" data-f="${i}" aria-label="Proyecto ${pn(i + 1)}"></button>`).join("")}</div></div>
        <button type="button" class="fd-btn" data-next aria-label="Proyecto siguiente">${ARROW}</button></div>
      <p class="mq-hint">Arrastra para girar · rueda para acercar</p>
      <div class="mq-box" hidden role="dialog" aria-label="Renders del proyecto 01"><figure><img alt=""><figcaption></figcaption></figure><div class="mq-th">${views.map((v) => `<button type="button" data-v="${v.id}" aria-label="${esc(v.title || v.id)}"><img src="${v.src}" alt=""></button>`).join("")}</div><button type="button" class="mq-x" aria-label="Cerrar">×</button></div>`);
    over = host.querySelector(".mq-over"); box = host.querySelector(".mq-box"); const q = (s) => host.querySelector(s);
    Object.assign(ui, { count: q(".fd-count"), dots: [...host.querySelectorAll(".fd-dots button")], prev: q("[data-prev]"), next: q("[data-next]"), go: q("[data-go]"), all: q("[data-all]") });
    host.addEventListener("click", (e) => { const t = e.target; if (t.closest("[data-next]")) return next(); if (t.closest("[data-prev]")) return prev(); const f = t.closest("[data-f]"); if (f) return setFocus(+f.dataset.f); if (t.closest("[data-all]")) return setFocus(-1); if (t.closest("[data-go]")) return enterProject(projects[0].id); const en = t.closest("[data-enter]"); if (en) return enterProject(en.dataset.enter); const v = t.closest("[data-v]"); if (v) return openBox(v.dataset.v); if (t.closest(".mq-x") || t === box) closeBox(); });
  }

  /* ---------- bucle ---------- */
  const tmp = new THREE.Vector3();
  function project(l) { l.obj3.getWorldPosition(tmp); tmp.y += l.dy || 0; tmp.project(camera); const w = host.clientWidth, h = host.clientHeight; const vis = tmp.z < 1; l.el.style.transform = `translate(${((tmp.x + 1) / 2) * w}px, ${((1 - tmp.y) / 2) * h}px) translate(-50%, -50%)`; l.el.style.visibility = vis ? "visible" : "hidden"; }
  function loop(now) {
    raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016); lastT = now; lastDt = dt; tBuild += dt;
    anim.forEach((m) => { const g = m.userData.g, k = reduced ? 1 : (g.over ? back : ease)((tBuild - g.delay) / g.dur); m.scale.y = Math.max(0.0001, g.h * k); });
    placeCamera(); labels.forEach(project); pins.forEach(project); renderer.render(scene, camera);
  }
  function show(el, on) { el.style.opacity = on ? 1 : 0; el.style.pointerEvents = on ? "auto" : "none"; }
  setInterval(() => { if (!active) return; labels.forEach((l) => l.el.classList.toggle("dim", focus >= 0 && !l.el.classList.contains("mq-title") && focus !== labels.indexOf(l) + 1 && false)); pins.forEach((p) => show(p.el, focus === 0 && tBuild > 3.4)); labels.forEach((l) => { if (l.el.classList.contains("mq-title")) show(l.el, focus < 1 || focus === 0); }); }, 120);

  /* ---------- arranque ---------- */
  host.innerHTML = ""; initGL();
  if (!glOK) { host.innerHTML = `<div class="bk3d-fallback"><p>Tu navegador no puede mostrar la mesa de maquetas en 3D.</p><ul>${projects.map((p, i) => `<li>${p.real ? `<button type="button" class="btn btn--solid" data-enter="${p.id}">Proyecto ${pn(i + 1)} · ${esc(p.title)}</button>` : `Proyecto ${pn(i + 1)} · Próximamente`}</li>`).join("")}</ul></div>`; host.addEventListener("click", (e) => { const en = e.target.closest("[data-enter]"); if (en) enterProject(en.dataset.enter); }); return { enter() {}, leave() {} }; }
  buildUI(); bindPointer(); buildScene(); new ResizeObserver(layoutCamera).observe(host);
  mq.addEventListener("change", () => { portrait = mq.matches; buildScene(); layoutCamera(); Object.assign(cam, goal); });
  return {
    enter() {
      active = true; tBuild = 0; focus = -1; focusGoal(-1); Object.assign(cam, goal, { d: goal.d * 1.55, az: goal.az + 0.5, el: goal.el + 0.25 }); setFocus(-1, true); closeBox(); box.hidden = true;
      lastT = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); clearTimeout(tourTimer); tourTimer = setTimeout(() => active && focus === -1 && setFocus(0), reduced ? 100 : 2600);
    },
    leave() { active = false; clearTimeout(tourTimer); cancelAnimationFrame(raf); },
  };
}
