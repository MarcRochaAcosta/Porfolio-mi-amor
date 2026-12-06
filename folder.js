/* Trabajos · libro en 3D real (Three.js): tapa dura, bloque de hojas, páginas que se curvan al pasar
   y proyectan sombra. Cada página es una textura dibujada con Canvas; el contenido responde al ratón y al dedo. */
import * as THREE from "./assets/vendor/three.module.min.js";

export function createFolder(host, { projects, views, plan, enter: enterProject }) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mq = matchMedia("(max-aspect-ratio: 1/1)");
  const V = Object.fromEntries(views.map((v) => [v.id, v]));
  const pn = (i) => String(i).padStart(2, "0");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ARROW = `<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M2 8h11M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  /* ---------- medidas del libro (unidades de escena) ---------- */
  const PW = 1, PH = 1.3, CT = 0.038, STACK = 0.07, NU = 44, NV = 10;
  const CW = 1024, CH = 1331; // lienzo de cada página
  const real = projects.find((p) => p.real), soon = projects.filter((p) => !p.real);
  const pageNo = {}; projects.forEach((p, i) => (pageNo[i] = p.real ? 2 : 4 + soon.indexOf(p)));
  const N_PAGES = 8; // portada, índice, plano, detalle y 4 hojas reservadas
  const labels = ["Portada", "Índice", "Proyecto 01", "Proyecto 01", ...soon.map((p) => `Proyecto ${pn(projects.indexOf(p) + 1)}`)];

  /* ---------- fuentes e imágenes ---------- */
  const imgs = {};
  ["v3", "v4", "v5"].forEach((id) => { const im = new Image(); im.decoding = "async"; im.onload = () => { imgs[id] = im; pageTex.forEach((_, i) => needRedraw.add(i)); }; im.src = V[id].src; });
  const fontsReady = (document.fonts ? Promise.all(['400 40px "Instrument Serif"', 'italic 400 40px "Instrument Serif"', '500 20px "Schibsted Grotesk"', '600 40px "Caveat"'].map((f) => document.fonts.load(f).catch(() => {}))) : Promise.resolve()).then(() => { pageTex.forEach((_, i) => needRedraw.add(i)); });

  /* ---------- dibujo de páginas ---------- */
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const SERIF = '"Instrument Serif", "Iowan Old Style", Georgia, serif', SANS = '"Schibsted Grotesk", system-ui, sans-serif', HAND = '"Caveat", cursive';
  const INK = "#1f1b16", TER = "#a2502b", TEAL = "#256f82";
  function makeCanvas() { const c = document.createElement("canvas"); c.width = CW; c.height = CH; return c; }
  function paperBase(ctx, side) {
    ctx.fillStyle = "#f6f1e6"; ctx.fillRect(0, 0, CW, CH);
    const g = ctx.createLinearGradient(0, 0, 0, CH); g.addColorStop(0, "rgba(255,255,255,.35)"); g.addColorStop(1, "rgba(150,120,70,.1)"); ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
    seed = 11 + side * 3; for (let i = 0; i < 2400; i++) { ctx.fillStyle = `rgba(${90 + rnd() * 40},${70 + rnd() * 30},40,${rnd() * 0.05})`; ctx.fillRect(rnd() * CW, rnd() * CH, 1 + rnd() * 2, 1 + rnd() * 2); }
    const gx = side === "r" ? 0 : CW, gg = ctx.createLinearGradient(gx, 0, side === "r" ? 150 : CW - 150, 0); gg.addColorStop(0, "rgba(60,40,10,.34)"); gg.addColorStop(0.35, "rgba(60,40,10,.1)"); gg.addColorStop(1, "rgba(60,40,10,0)"); ctx.fillStyle = gg; ctx.fillRect(side === "r" ? 0 : CW - 150, 0, 150, CH);
    const eg = ctx.createLinearGradient(side === "r" ? CW : 0, 0, side === "r" ? CW - 40 : 40, 0); eg.addColorStop(0, "rgba(0,0,0,.08)"); eg.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = eg; ctx.fillRect(side === "r" ? CW - 40 : 0, 0, 40, CH);
  }
  function text(ctx, s, x, y, font, color, align = "left", ls = 0) { ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "alphabetic"; try { ctx.letterSpacing = ls + "px"; } catch (e) {} ctx.fillText(s, x, y); try { ctx.letterSpacing = "0px"; } catch (e) {} }
  function wrap(ctx, s, x, y, maxW, lh, font, color) { ctx.font = font; ctx.fillStyle = color; ctx.textAlign = "left"; const words = s.split(" "); let line = ""; words.forEach((w) => { const t = line ? line + " " + w : w; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = w; } else line = t; }); ctx.fillText(line, x, y); return y + lh; }
  function chrome(ctx, i, side) {
    text(ctx, "NOA GIMÉNEZ SEVILLANO", 90, 78, `500 17px ${SANS}`, "rgba(31,27,22,.42)", "left", 4);
    ctx.fillStyle = "rgba(31,27,22,.14)"; ctx.fillRect(90, 96, CW - 180, 1.5);
    text(ctx, pn(i), side === "r" ? CW - 90 : 90, CH - 62, `400 24px ${SERIF}`, "rgba(31,27,22,.55)", side === "r" ? "right" : "left");
  }
  function eyebrow(ctx, s, y = 190) { text(ctx, s.toUpperCase(), 90, y, `500 19px ${SANS}`, TER, "left", 4.5); }
  function title(ctx, parts, x, y, size, maxW) { // parts: [[texto, italic]]
    let cx = x; parts.forEach(([t, it]) => { ctx.font = `${it ? "italic " : ""}400 ${size}px ${SERIF}`; ctx.fillStyle = it ? TEAL : INK; ctx.textAlign = "left"; const w = ctx.measureText(t).width; if (cx + w > x + maxW && cx > x) { cx = x; y += size * 1.02; } ctx.fillText(t, cx, y); cx += w; }); return y + size * 0.3;
  }
  function logoPath(ctx, cx, cy, s, color, dot) {
    ctx.save(); ctx.translate(cx - 20 * s, cy - 24 * s); ctx.scale(s, s); ctx.lineWidth = 2.6; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = color;
    ctx.stroke(new Path2D("M5 46V20a15 15 0 0 1 30 0v26")); ctx.stroke(new Path2D("M14 38V21l12 17V21")); ctx.fillStyle = dot || color; ctx.beginPath(); ctx.arc(20, 11, 2.4, 0, 7); ctx.fill(); ctx.restore();
  }
  const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); };

  const regions = {}; // páginas → zonas pulsables
  let hover = null; // { page, id }
  const planAnim = { items: [], total: 0, t0: -1, prog: 0 };
  function buildPlanItems() {
    const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"); svg.style.cssText = "position:absolute;width:0;height:0;visibility:hidden"; document.body.append(svg);
    const items = []; const add = (d, kind, t0, span) => { const ps = d.split(/(?=M)/).filter(Boolean); ps.forEach((q, i) => { const pe = document.createElementNS(NS, "path"); pe.setAttribute("d", q); svg.append(pe); const len = pe.getTotalLength() + 0.5; items.push({ path: new Path2D(q), kind, len, delay: t0 + (span * i) / ps.length, dur: Math.min(1.1, Math.max(0.25, len / 18)) }); }); };
    add(plan.walls, "w", 0.25, 1.9); add(plan.furn, "f", 1.2, 2.8); add(plan.open, "o", 3.1, 1.1); svg.remove();
    planAnim.items = items; planAnim.total = Math.max(...items.map((i) => i.delay + i.dur)) + 0.2;
  }
  const planBox = { x: 110, y: 250, w: CW - 220, h: CH - 540 };
  function drawPlan(ctx, p) {
    const s = Math.min(planBox.w / plan.w, planBox.h / plan.h), ox = planBox.x + (planBox.w - plan.w * s) / 2, oy = planBox.y + (planBox.h - plan.h * s) / 2;
    ctx.save(); ctx.translate(ox, oy); ctx.scale(s, s); ctx.lineCap = "round"; ctx.lineJoin = "round";
    planAnim.items.forEach((it) => { const k = Math.max(0, Math.min(1, (p - it.delay) / it.dur)); if (k <= 0) return; ctx.strokeStyle = it.kind === "o" ? TER : it.kind === "f" ? "#3a3530" : INK; ctx.lineWidth = (it.kind === "w" ? 3.4 : it.kind === "f" ? 1.7 : 2) / s; ctx.setLineDash([it.len, it.len]); ctx.lineDashOffset = it.len * (1 - k); ctx.stroke(it.path); });
    ctx.restore();
  }
  function drawPage(ctx, i, side) {
    paperBase(ctx, side); regions[i] = [];
    if (i === 0) return;
    chrome(ctx, i, side);
    const H = (id) => hover && hover.page === i && hover.id === id;
    if (i === 1) { // índice
      eyebrow(ctx, "Índice"); title(ctx, [["Tra", false], ["bajos", true]], 90, 330, 150, 800);
      ctx.fillStyle = "rgba(31,27,22,.28)"; ctx.fillRect(90, 400, CW - 180, 1.5);
      projects.forEach((p, k) => {
        const y = 400 + k * 118, id = "toc" + k, on = H(id) && p.real; if (on) { ctx.fillStyle = "rgba(37,111,130,.07)"; ctx.fillRect(80, y, CW - 160, 118); }
        text(ctx, pn(k + 1), 100, y + 78, `400 56px ${SERIF}`, TER); text(ctx, p.real ? p.title : "Próximamente", 205, y + 72, `500 29px ${SANS}`, p.real ? (on ? TEAL : INK) : "rgba(31,27,22,.45)");
        ctx.font = `500 29px ${SANS}`; const tw = ctx.measureText(p.real ? p.title : "Próximamente").width; ctx.fillStyle = "rgba(31,27,22,.4)"; for (let x = 205 + tw + 18; x < CW - 150; x += 8) ctx.fillRect(x, y + 70, 2, 2);
        text(ctx, String(pageNo[k]), CW - 100, y + 72, `400 30px ${SERIF}`, "rgba(31,27,22,.6)", "right");
        ctx.fillStyle = "rgba(31,27,22,.15)"; ctx.fillRect(90, y + 118, CW - 180, 1.2); if (p.real) regions[i].push({ id, x: 80, y, w: CW - 160, h: 118, act: () => api.goPage(pageNo[k]) });
      });
    } else if (i === 2) { // plano
      eyebrow(ctx, `Proyecto 01 · ${real.meta}`); text(ctx, "Planta de distribución · A102", 90, CH - 190, `500 44px ${HAND}`, TER);
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(90, CH - 140); ctx.lineTo(90, CH - 128); ctx.lineTo(205, CH - 128); ctx.lineTo(205, CH - 140); ctx.stroke(); text(ctx, "1 M", 222, CH - 129, `500 15px ${SANS}`, "rgba(31,27,22,.55)", "left", 2);
    } else if (i === 3) { // detalle
      eyebrow(ctx, "Proyecto 01");
      const hx = 100, hy = 250, hw = CW - 200, hh = 470; ctx.save(); ctx.translate(hx + hw / 2, hy + hh / 2); ctx.rotate(-0.012); ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 28; ctx.shadowOffsetY = 14; ctx.fillStyle = "#fff"; ctx.fillRect(-hw / 2, -hh / 2, hw, hh); ctx.shadowColor = "transparent";
      const im = imgs.v3; if (im) { const pad = 16, tw = hw - pad * 2, th = hh - pad * 2, sc = Math.max(tw / im.width, th / im.height), sw = tw / sc, sh = th / sc; ctx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, -tw / 2, -th / 2, tw, th); } else { ctx.fillStyle = "#e7dfcf"; ctx.fillRect(-hw / 2 + 16, -hh / 2 + 16, hw - 32, hh - 32); }
      ctx.fillStyle = "rgba(226,196,130,.8)"; ctx.save(); ctx.rotate(0.03); ctx.fillRect(-90, -hh / 2 - 22, 180, 46); ctx.restore(); ctx.restore();
      let y = title(ctx, [["Establecimiento de ", false], ["restauración", true]], 90, 830, 84, CW - 180);
      y = wrap(ctx, real.desc, 90, y + 40, CW - 190, 40, `400 26px ${SANS}`, "rgba(31,27,22,.78)");
      text(ctx, real.tags, 90, CH - 150, `500 38px ${HAND}`, TER);
      const bw = 340, bh = 66, bx = CW - 90 - bw, by = CH - 205, on = H("enter"); ctx.fillStyle = on ? "#1b5767" : TEAL; rr(ctx, bx, by, bw, bh, 35); ctx.fill();
      text(ctx, "Entrar al proyecto", bx + 34, by + 43, `500 25px ${SANS}`, "#fff"); ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(bx + bw - 66, by + 35); ctx.lineTo(bx + bw - 38, by + 35); ctx.moveTo(bx + bw - 50, by + 24); ctx.lineTo(bx + bw - 38, by + 35); ctx.lineTo(bx + bw - 50, by + 46); ctx.stroke();
      regions[i].push({ id: "enter", x: bx, y: by, w: bw, h: bh, act: () => enterProject(real.id) });
    } else { // reservadas
      const n = pn(projects.indexOf(soon[i - 4]) + 1); eyebrow(ctx, `Proyecto ${n}`);
      const bx = 100, by = 250, bw = CW - 200, bh = 640; ctx.strokeStyle = "rgba(31,27,22,.4)"; ctx.lineWidth = 2.5; ctx.setLineDash([14, 10]); ctx.strokeRect(bx, by, bw, bh); ctx.setLineDash([]); ctx.strokeStyle = "rgba(31,27,22,.2)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + bw, by + bh); ctx.moveTo(bx + bw, by); ctx.lineTo(bx, by + bh); ctx.stroke();
      ctx.fillStyle = "#f6f1e6"; ctx.fillRect(bx + 26, by + 22, 130, 84); text(ctx, n, bx + 36, by + 92, `400 80px ${SERIF}`, INK);
      title(ctx, [["Próxi", false], ["mamente", true]], 90, 1040, 110, CW - 180); wrap(ctx, "Esta hoja está reservada para un nuevo proyecto.", 90, 1120, CW - 190, 42, `400 28px ${SANS}`, "rgba(31,27,22,.7)");
    }
  }
  function drawCover(ctx) {
    const g = ctx.createLinearGradient(0, 0, CW, CH); g.addColorStop(0, "#44593a"); g.addColorStop(0.6, "#2f4127"); g.addColorStop(1, "#243320"); ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
    seed = 5; for (let y = 0; y < CH; y += 3) { ctx.fillStyle = `rgba(0,0,0,${0.05 + rnd() * 0.05})`; ctx.fillRect(0, y, CW, 1); } for (let x = 0; x < CW; x += 3) { ctx.fillStyle = `rgba(255,255,255,${rnd() * 0.035})`; ctx.fillRect(x, 0, 1, CH); }
    for (let i = 0; i < 5000; i++) { ctx.fillStyle = `rgba(${rnd() > 0.5 ? "255,255,255" : "0,0,0"},${rnd() * 0.06})`; ctx.fillRect(rnd() * CW, rnd() * CH, 2, 2); }
    const v = ctx.createRadialGradient(CW * 0.35, CH * 0.25, 60, CW * 0.5, CH * 0.5, CH * 0.8); v.addColorStop(0, "rgba(255,255,255,.1)"); v.addColorStop(1, "rgba(0,0,0,.28)"); ctx.fillStyle = v; ctx.fillRect(0, 0, CW, CH);
    ctx.strokeStyle = "rgba(217,178,106,.7)"; ctx.lineWidth = 3; ctx.strokeRect(46, 46, CW - 92, CH - 92); ctx.lineWidth = 1.2; ctx.strokeRect(58, 58, CW - 116, CH - 116);
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowOffsetY = 2; logoPath(ctx, CW / 2, 260, 5.4, "#d9b26a"); ctx.restore();
    const lx = 150, ly = 520, lw = CW - 300, lh = 470; ctx.save(); ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 24; ctx.shadowOffsetY = 12; ctx.fillStyle = "#f1ebe0"; ctx.fillRect(lx, ly, lw, lh); ctx.restore();
    ctx.strokeStyle = "rgba(31,27,22,.45)"; ctx.lineWidth = 2; ctx.strokeRect(lx + 14, ly + 14, lw - 28, lh - 28);
    text(ctx, "CARPETA DE TRABAJOS", CW / 2, ly + 92, `500 21px ${SANS}`, "rgba(31,27,22,.6)", "center", 5); text(ctx, "Portfolio", CW / 2, ly + 168, `500 64px ${HAND}`, TER, "center");
    ctx.textAlign = "center"; ctx.font = `400 104px ${SERIF}`; ctx.fillStyle = INK; const a = "Noa ", b = "Giménez", w1 = ctx.measureText(a).width; ctx.font = `italic 400 104px ${SERIF}`; const w2 = ctx.measureText(b).width, tot = w1 + w2, sx = CW / 2 - tot / 2;
    ctx.textAlign = "left"; ctx.font = `400 104px ${SERIF}`; ctx.fillStyle = INK; ctx.fillText(a, sx, ly + 280); ctx.font = `italic 400 104px ${SERIF}`; ctx.fillStyle = TEAL; ctx.fillText(b, sx + w1, ly + 280); text(ctx, "Sevillano", CW / 2, ly + 386, `400 104px ${SERIF}`, INK, "center");
    text(ctx, "Interiorismo · 2026", CW / 2, ly + 440, `400 24px ${SANS}`, "rgba(31,27,22,.6)", "center");
  }
  function drawBlank(ctx, side) { paperBase(ctx, side); logoPath(ctx, CW / 2, CH / 2, 3.2, "rgba(31,27,22,.12)", "rgba(217,143,109,.3)"); }

  /* ---------- escena ---------- */
  let renderer, scene, camera, book, canvas, single = mq.matches, cur = 0, L = 0, leaves = [], pageTex = [], needRedraw = new Set(), active = false, raf = 0, lastT = 0;
  let rBlock, lBlock, introT = 1, planTexIdx = -1, planBase = null, blankTex = null, glOK = true;
  const states = []; let count, prevB, nextB, dots = [], ui;
  const smooth = (x) => x * x * (3 - 2 * x);

  function stripeTexture() { const c = document.createElement("canvas"); c.width = 8; c.height = 64; const x = c.getContext("2d"); x.fillStyle = "#efe8d8"; x.fillRect(0, 0, 8, 64); for (let i = 0; i < 64; i += 4) { x.fillStyle = "rgba(90,70,40,.35)"; x.fillRect(0, i, 8, 1.2); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }
  function woodTexture() { const c = document.createElement("canvas"); c.width = 1024; c.height = 1024; const x = c.getContext("2d"); const g = x.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, "#3b2717"); g.addColorStop(1, "#2a1a0e"); x.fillStyle = g; x.fillRect(0, 0, 1024, 1024); seed = 3;
    for (let i = 0; i < 700; i++) { const y = rnd() * 1024, h = 1 + rnd() * 3; x.fillStyle = `rgba(${rnd() > 0.5 ? "255,220,170" : "0,0,0"},${0.02 + rnd() * 0.05})`; x.beginPath(); x.moveTo(0, y); for (let px = 0; px <= 1024; px += 64) x.lineTo(px, y + Math.sin(px / 1024 * Math.PI * 6 + i) * 3); x.lineTo(1024, y + h); x.lineTo(0, y + h); x.fill(); }
    for (let i = 0; i < 6; i++) { x.fillStyle = "rgba(0,0,0,.28)"; x.fillRect(0, i * 171, 1024, 2); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 14); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

  function initGL() {
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" }); } catch (e) { glOK = false; return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; canvas = renderer.domElement; canvas.className = "bk3d"; canvas.setAttribute("aria-hidden", "true");
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x120c07); scene.fog = new THREE.Fog(0x120c07, 6, 14);
    camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
    scene.add(new THREE.HemisphereLight(0xfff2dc, 0x4a3020, 0.9));
    const key = new THREE.SpotLight(0xffe6c4, 160, 0, 0.55, 0.8, 1.6); key.position.set(-2.6, 5.4, 3.2); key.target.position.set(0, 0, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.012; key.shadow.radius = 5; key.shadow.camera.near = 2; key.shadow.camera.far = 14; scene.add(key, key.target);
    const fill = new THREE.DirectionalLight(0xc9d8ff, 0.35); fill.position.set(3, 3, 2); scene.add(fill);
    const desk = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.75, metalness: 0 })); desk.rotation.x = -Math.PI / 2; desk.position.y = -0.0005; desk.receiveShadow = true; scene.add(desk);
    host.prepend(canvas);
  }

  function leafInfo(k) { // k = nº de hoja; 0 es la tapa
    return { cover: k === 0, d: k === 0 ? CT : STACK / Math.max(1, L - 1) };
  }
  function buildBook() {
    if (book) { scene.remove(book); book.traverse((o) => { o.geometry && o.geometry.dispose(); }); pageTex.forEach((t) => t && t.dispose()); }
    book = new THREE.Group(); scene.add(book); leaves = []; pageTex = []; needRedraw = new Set();
    L = single ? N_PAGES : Math.ceil(N_PAGES / 2);
    const aniso = renderer.capabilities.getMaxAnisotropy();
    const mkTex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
    /* cubierta trasera y hojas de guarda */
    const clothMat = new THREE.MeshStandardMaterial({ color: 0x2f4127, roughness: 0.85 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(PW * 2 + 0.07, CT, PH + 0.07), clothMat); back.position.set(0, -CT / 2, 0); back.castShadow = back.receiveShadow = true; book.add(back);
    const endC = makeCanvas(); drawBlank(endC.getContext("2d"), "r"); const endTex = mkTex(endC);
    const endR = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshStandardMaterial({ map: endTex, roughness: 0.9 })); endR.rotation.x = -Math.PI / 2; endR.position.set(PW / 2, 0.0008, 0); endR.receiveShadow = true; book.add(endR);
    const endCl = makeCanvas(); drawBlank(endCl.getContext("2d"), "l"); const endL = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshStandardMaterial({ map: mkTex(endCl), roughness: 0.9 })); endL.rotation.x = -Math.PI / 2; endL.position.set(-PW / 2, 0.0008, 0); endL.receiveShadow = true; book.add(endL);
    /* lomo */
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, PH + 0.07, 16, 1, false, 0, Math.PI), clothMat); spine.rotation.x = Math.PI / 2; spine.position.set(0, -0.004, 0); book.add(spine);
    /* bloques de hojas (el canto con rayas de papel) */
    const edgeTex = stripeTexture(), edgeMat = new THREE.MeshStandardMaterial({ map: edgeTex, roughness: 0.95 }), topMat = new THREE.MeshStandardMaterial({ color: 0xece5d4, roughness: 0.95 });
    const mkBlock = () => { const m = new THREE.Mesh(new THREE.BoxGeometry(PW - 0.012, 1, PH - 0.01), [edgeMat, edgeMat, topMat, topMat, edgeMat, edgeMat]); m.castShadow = m.receiveShadow = true; book.add(m); return m; };
    rBlock = mkBlock(); lBlock = mkBlock();
    /* hojas */
    const blank = makeCanvas(); drawBlank(blank.getContext("2d"), "r"); blankTex = mkTex(blank);
    const cvs = []; const addPage = (i, side) => { const c = makeCanvas(); cvs[i] = { c, side }; const t = mkTex(c); pageTex[i] = t; return t; };
    for (let k = 0; k < L; k++) {
      const info = leafInfo(k), fi = single ? k : 2 * k, bi = single ? -1 : 2 * k + 1;
      const fTex = k === 0 ? (() => { const c = makeCanvas(); drawCover(c.getContext("2d")); const t = mkTex(c); pageTex[0] = t; cvs[0] = { c, cover: true, side: "r" }; return t; })() : addPage(fi, "r");
      const bTex = single ? blankTex : (bi < N_PAGES ? addPage(bi, "l") : blankTex);
      const leaf = { k, info, t: 0, v: 0, target: 0, startAt: 0, dragging: false, fi, bi };
      if (info.cover) {
        const g = new THREE.Group(); const bodyMat = clothMat, body = new THREE.Mesh(new THREE.BoxGeometry(PW + 0.035, CT, PH + 0.07), bodyMat); body.position.set((PW + 0.035) / 2 - 0.0, CT / 2, 0); body.castShadow = body.receiveShadow = true; g.add(body);
        const top = new THREE.Mesh(new THREE.PlaneGeometry(PW + 0.035, PH + 0.07), new THREE.MeshStandardMaterial({ map: fTex, roughness: 0.8 })); top.rotation.x = -Math.PI / 2; top.position.set((PW + 0.035) / 2, CT + 0.0006, 0); top.receiveShadow = true; g.add(top);
        const innerMat = new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.9, side: THREE.DoubleSide }); const bot = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), innerMat); bot.rotation.x = Math.PI / 2; bot.rotation.z = Math.PI; bot.position.set(PW / 2, -0.0006, 0); bot.receiveShadow = true; g.add(bot);
        leaf.group = g; leaf.frontMesh = top; leaf.backMesh = bot; book.add(g);
      } else {
        const geo = new THREE.PlaneGeometry(PW, PH, NU, NV), geoB = new THREE.BufferGeometry(); geo.deleteAttribute("normal");
        const pos = new Float32Array((NU + 1) * (NV + 1) * 3), uvF = new Float32Array((NU + 1) * (NV + 1) * 2), uvB = new Float32Array(uvF.length); let q = 0;
        for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++, q++) { uvF[q * 2] = i / NU; uvF[q * 2 + 1] = 1 - j / NV; uvB[q * 2] = 1 - i / NU; uvB[q * 2 + 1] = 1 - j / NV; }
        const idx = []; for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
        const gf = new THREE.BufferGeometry(); gf.setAttribute("position", new THREE.BufferAttribute(pos, 3)); gf.setAttribute("uv", new THREE.BufferAttribute(uvF, 2)); gf.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(pos.length), 3)); gf.setIndex(idx);
        geoB.setAttribute("normal", gf.getAttribute("normal")); geoB.setAttribute("position", gf.getAttribute("position")); geoB.setAttribute("uv", new THREE.BufferAttribute(uvB, 2)); geoB.setIndex(idx);
        const mf = new THREE.Mesh(gf, new THREE.MeshStandardMaterial({ map: fTex, roughness: 0.9, side: THREE.FrontSide, shadowSide: THREE.DoubleSide }));
        const mb = new THREE.Mesh(geoB, new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.9, side: THREE.BackSide, shadowSide: THREE.DoubleSide }));
        mf.castShadow = mf.receiveShadow = mb.castShadow = mb.receiveShadow = true; mf.frustumCulled = mb.frustumCulled = false; leaf.frontMesh = mf; leaf.backMesh = mb; leaf.geo = gf; leaf.geoB = geoB; book.add(mf, mb);
      }
      leaves.push(leaf);
    }
    cvs.forEach((o, i) => { if (!o) return; if (o.cover) return; drawPage(o.c.getContext("2d"), i, o.side); pageTex[i].needsUpdate = true; });
    if (single) { /* hojas de guarda en móvil: sin cambios */ }
    planTexIdx = 2; planBase = makeCanvas(); redrawPlanBase(); pageCvs = cvs; poseAll(true);
  }
  let pageCvs = [];
  function redrawPlanBase() { drawPage(planBase.getContext("2d"), 2, "r"); }
  function redraw(i) { const o = pageCvs[i]; if (!o || o.cover) return; if (i === planTexIdx) { redrawPlanBase(); drawPlanFrame(true); } else { drawPage(o.c.getContext("2d"), i, o.side); pageTex[i].needsUpdate = true; } }
  function drawPlanFrame(force) {
    const o = pageCvs[planTexIdx]; if (!o) return; const ctx = o.c.getContext("2d"); ctx.drawImage(planBase, 0, 0); drawPlan(ctx, planAnim.prog); pageTex[planTexIdx].needsUpdate = true;
  }

  /* ---------- forma de cada hoja ---------- */
  function heights() {
    const R = new Array(L), Lh = new Array(L);
    for (let i = 0; i < L; i++) { let r = 0, l = 0; for (let j = i; j < L; j++) r += leaves[j].info.d * (1 - leaves[j].t); for (let j = 0; j <= i; j++) l += leaves[j].info.d * leaves[j].t; R[i] = r; Lh[i] = l; }
    return { R, Lh };
  }
  const _tmp = new Float32Array((NU + 1) * 2);
  function poseLeaf(leaf, hy) {
    const t = leaf.t, th = Math.PI * t, du = PW / NU, A = 0.8 * Math.pow(Math.sin(Math.PI * t), 0.85), cosT = Math.cos(th);
    const pos = leaf.geo.getAttribute("position"), arr = pos.array;
    for (let j = 0; j <= NV; j++) {
      const vn = j / NV, z = -PH / 2 + vn * PH, corner = 1 + 0.5 * (vn * 2 - 1); let x = 0, y = hy;
      let o = j * (NU + 1) * 3; arr[o] = 0; arr[o + 1] = y; arr[o + 2] = z;
      for (let i = 1; i <= NU; i++) {
        const u = (i - 0.5) * du, g = Math.pow(u / PW, 1.4);
        let phi = Math.min(Math.PI, Math.max(0, th + A * g * corner)); phi += 0.1 * Math.exp(-u / 0.2) * cosT * (1 - Math.sin(Math.PI * t) * 0.6);
        x += Math.cos(phi) * du; y += Math.sin(phi) * du; o += 3; arr[o] = x; arr[o + 1] = y; arr[o + 2] = z;
      }
    }
    pos.needsUpdate = true; leaf.geo.computeVertexNormals(); leaf.geo.computeBoundingSphere(); leaf.geoB.computeBoundingSphere();
  }
  function poseAll() {
    const { R, Lh } = heights();
    leaves.forEach((leaf, i) => {
      const t = Math.min(1, Math.max(0, leaf.t)), e = smooth(t);
      if (leaf.info.cover) { leaf.group.position.set(0, (R[0] - CT) * (1 - e) + Lh[0] * 0 + (CT - 0) * e * 0 + (Lh[0] - CT * 0) * e - (e > 0 ? 0 : 0), 0); leaf.group.position.y = THREE.MathUtils.lerp(R[0] - CT, Lh[0], t) ; leaf.group.rotation.z = Math.PI * t; return; }
      const hy = THREE.MathUtils.lerp(R[i], Lh[i], t) + 0.0012; poseLeaf(leaf, hy);
    });
    let hR = 0, hL = 0, c0 = leaves[0] ? leaves[0].t : 0;
    for (let j = 1; j < L; j++) { hR += leaves[j].info.d * (1 - leaves[j].t); hL += leaves[j].info.d * leaves[j].t; }
    const ey = hR / 1 - 0.002; rBlock.scale.set(1, Math.max(0.0001, hR - 0.0025), 1); rBlock.position.set(PW / 2, Math.max(0.0001, hR - 0.0025) / 2, 0); rBlock.visible = hR > 0.003;
    const lb = Math.max(0.0001, hL - 0.0025), lbase = CT * c0; lBlock.scale.set(1, lb, 1); lBlock.position.set(-PW / 2, lbase + lb / 2, 0); lBlock.visible = hL > 0.003;
    edgeTexUpdate(rBlock, hR); edgeTexUpdate(lBlock, hL);
    if (!single) book.position.x = -PW / 2 * (1 - smooth(Math.min(1, c0)));
  }
  function edgeTexUpdate() {}

  /* ---------- cámara y tamaño ---------- */
  function fit() {
    const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight; if (!renderer) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const el = (single ? 64 : 62) * Math.PI / 180, vf = camera.fov * Math.PI / 180, aspect = w / h;
    const needW = single ? PW * 1.1 : PW * 2.1, needH = PH * Math.sin(el) + 0.6;
    const dW = needW / 2 / (Math.tan(vf / 2) * aspect), dH = needH / 2 / Math.tan(vf / 2);
    camDist = Math.max(dW, dH); camEl = el; camTarget.set(single ? PW / 2 : 0, 0, single ? 0.05 : 0.18);
  }
  let camDist = 6, camEl = 1, camTarget = new THREE.Vector3();
  function placeCamera() {
    const k = introT < 1 ? 1 + (1 - smooth(introT)) * 0.45 : 1, el = camEl + (introT < 1 ? (1 - smooth(introT)) * 0.35 : 0), d = camDist * k;
    camera.position.set(camTarget.x, Math.sin(el) * d, camTarget.z + Math.cos(el) * d); camera.lookAt(camTarget);
  }

  /* ---------- control ---------- */
  const labelOf = (s) => (s === 0 ? "Portada" : s === L ? "Fin" : single ? labels[s] : [labels[2 * s - 1], labels[2 * s]].filter((x, j, a) => x && a.indexOf(x) === j).join(" · "));
  function setState(n, opts = {}) {
    n = Math.max(0, Math.min(L, n)); const dir = n > cur ? 1 : -1; if (n === cur && !opts.force) return;
    const now = performance.now(), changed = []; for (let i = 0; i < L; i++) if ((i < n) !== (i < cur)) changed.push(i); if (dir < 0) changed.reverse();
    cur = n; changed.forEach((i, k) => { const lf = leaves[i]; lf.target = i < n ? 1 : 0; lf.startAt = now + k * 140; lf.dragging = false; if (reduced) { lf.t = lf.target; lf.v = 0; } });
    updateUI();
  }
  function updateUI() { if (!count) return; count.textContent = `${pn(cur + 1)} / ${pn(L + 1)} · ${labelOf(cur)}`; dots.forEach((d, i) => d.classList.toggle("on", i === cur)); prevB.disabled = cur === 0; nextB.disabled = cur === L; }
  const go = (n) => setState(n), next = () => setState(cur + 1), prev = () => setState(cur - 1);
  const api = { goPage(p) { setState(single ? p : Math.ceil(p / 2)); } };

  function step(dt, now) {
    let moving = false;
    leaves.forEach((lf) => {
      if (lf.dragging) { moving = true; return; }
      if (now < lf.startAt || (lf.t === lf.target && !lf.v)) return;
      const K = 46, C = 2 * Math.sqrt(K) * 0.97; lf.v += (K * (lf.target - lf.t) - C * lf.v) * dt; lf.t += lf.v * dt; moving = true;
      if ((lf.target === 1 && lf.t >= 1) || (lf.target === 0 && lf.t <= 0)) { lf.t = lf.target; lf.v = 0; }
      else if (Math.abs(lf.t - lf.target) < 0.0006 && Math.abs(lf.v) < 0.01) { lf.t = lf.target; lf.v = 0; }
    });
    return moving;
  }
  function frontVisible(k) { const lf = leaves[k]; if (!lf) return false; return lf.t < 0.4 && (k === 0 || leaves[k - 1].t > 0.6); }
  function updatePlan(now) {
    const k = single ? 2 : 1, vis = frontVisible(k), covered = leaves[k] && leaves[k].t > 0.98, hidden = leaves[k - 1] && leaves[k - 1].t < 0.05;
    if (vis && planAnim.t0 < 0) planAnim.t0 = now + 250;
    if ((covered || hidden) && planAnim.t0 >= 0) { planAnim.t0 = -1; planAnim.prog = 0; drawPlanFrame(); }
    if (planAnim.t0 >= 0 && planAnim.prog < planAnim.total) { planAnim.prog = Math.min(planAnim.total, Math.max(0, (now - planAnim.t0) / 1000)); drawPlanFrame(); }
  }
  function loop(now) {
    raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016); lastT = now;
    if (introT < 1) introT = Math.min(1, introT + dt / 1.6);
    const moving = step(dt, now); updatePlan(now); if (needRedraw.size) { needRedraw.forEach(redraw); needRedraw.clear(); }
    poseAll(); placeCamera(); renderer.render(scene, camera);
  }

  /* ---------- puntero: tocar, arrastrar la hoja, pasar ---------- */
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  function pick(ev) {
    const r = canvas.getBoundingClientRect(); mouse.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(mouse, camera);
    const targets = []; const rl = leaves[cur], ll = single ? null : leaves[cur - 1];
    if (rl && !rl.dragging && Math.abs(rl.t - rl.target) < 0.03) targets.push({ m: rl.frontMesh, side: "r", page: rl.fi }); if (ll && Math.abs(ll.t - ll.target) < 0.03) targets.push({ m: ll.backMesh, side: "l", page: ll.bi });
    let best = null; targets.forEach((t) => { const h = ray.intersectObject(t.m, false)[0]; if (h && (!best || h.distance < best.h.distance)) best = { h, ...t }; });
    if (!best) { /* bordes: decide por el lado de la pantalla */ return { side: ev.clientX > r.left + r.width / 2 ? "r" : "l" }; }
    const uv = best.h.uv; return { side: best.side, page: best.page, x: uv.x * CW, y: (1 - uv.y) * CH };
  }
  function regionAt(p) { if (!p.page && p.page !== 0) return null; return (regions[p.page] || []).find((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) || null; }
  const pxPerPage = () => { const a = new THREE.Vector3(0, 0, 0).project(camera), b = new THREE.Vector3(PW, 0, 0).project(camera); const r = canvas.getBoundingClientRect(); return Math.max(80, Math.abs(b.x - a.x) * r.width / 2); };
  let down = null;
  function onDown(e) {
    if (!active || e.button > 0) return; const p = pick(e); down = { x: e.clientX, y: e.clientY, p, t: performance.now(), leaf: null, moved: false, startT: 0, lastX: e.clientX, lastTime: performance.now(), vel: 0 };
    if (p.side === "r" && cur < L) { down.leaf = leaves[cur]; down.dirF = 1; } else if (p.side === "l" && cur > 0 && !single) { down.leaf = leaves[cur - 1]; down.dirF = -1; } else if (single && cur > 0 && p.side === "l") { down.leaf = leaves[cur - 1]; down.dirF = -1; }
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
  }
  function onMove(e) {
    if (!active) return;
    if (down) {
      const dx = e.clientX - down.x; if (!down.moved && Math.abs(dx) > 9 && down.leaf) { down.moved = true; down.leaf.dragging = true; down.leaf.v = 0; down.startT = down.leaf.t; down.px = pxPerPage(); }
      if (down.moved) { const dt = performance.now() - down.lastTime; if (dt > 0) down.vel = (e.clientX - down.lastX) / dt; down.lastX = e.clientX; down.lastTime = performance.now(); down.leaf.t = Math.min(1, Math.max(0, down.startT - dx / (down.px * 1.15))); }
      return;
    }
    if (e.pointerType === "touch") return; const p = pick(e), rg = regionAt(p); const id = rg ? { page: p.page, id: rg.id } : null;
    if ((hover && hover.id) !== (id && id.id) || (hover && hover.page) !== (id && id.page)) { const old = hover; hover = id; old && needRedraw.add(old.page); id && needRedraw.add(id.page); }
    canvas.style.cursor = rg ? "pointer" : p.page !== undefined || p.side ? "grab" : "default";
  }
  function onUp(e) {
    if (!down) return; const d = down; down = null;
    if (d.moved) { const lf = d.leaf; lf.dragging = false; const flick = d.vel * d.dirF; const goForward = d.dirF > 0 ? (lf.t > 0.5 || d.vel < -0.5) && d.vel < 0.5 : lf.t > 0.5 && d.vel < 0.5 ? true : (d.vel > 0.5 ? false : lf.t > 0.5);
      const turned = d.dirF > 0 ? (lf.t > 0.5 || d.vel < -0.6) && !(d.vel > 0.6) : (lf.t > 0.5 && !(d.vel > 0.6)) || d.vel < -0.6;
      const newCur = d.dirF > 0 ? (turned ? cur + 1 : cur) : (turned ? cur : cur - 1); lf.target = turned ? 1 : 0; lf.v = 0; cur = Math.max(0, Math.min(L, newCur)); leaves.forEach((o, i) => { if (!o.dragging && o !== lf) o.target = i < cur ? 1 : 0; }); updateUI(); return; }
    const p = d.p, rg = regionAt(p); if (rg) { rg.act(); return; }
    p.side === "r" ? next() : prev();
  }
  function bindPointer() {
    canvas.addEventListener("pointerdown", onDown); canvas.addEventListener("pointermove", onMove); canvas.addEventListener("pointerup", onUp); canvas.addEventListener("pointercancel", () => { if (down && down.leaf) { down.leaf.dragging = false; down.leaf.target = down.leaf.t > 0.5 ? 1 : 0; } down = null; });
    canvas.addEventListener("pointerleave", () => { if (hover) { needRedraw.add(hover.page); hover = null; } });
    let wheelAcc = 0, wheelT = 0; canvas.addEventListener("wheel", (e) => { if (!active) return; e.preventDefault(); wheelAcc += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; clearTimeout(wheelT); wheelT = setTimeout(() => (wheelAcc = 0), 160); if (Math.abs(wheelAcc) > 60) { wheelAcc > 0 ? next() : prev(); wheelAcc = 0; } }, { passive: false });
  }

  /* ---------- interfaz DOM (controles accesibles) ---------- */
  function buildUI() {
    for (let s = 0; s <= L; s++) states[s] = labelOf(s);
    ui = document.createElement("div"); ui.className = "fd-ui-wrap";
    ui.innerHTML = `<nav class="sr-only" aria-label="Trabajos">${projects.map((p, i) => p.real ? `<button type="button" data-enter="${p.id}">Entrar al proyecto ${pn(i + 1)}: ${esc(p.title)}</button>` : `<span>Proyecto ${pn(i + 1)}: próximamente</span>`).join("")}</nav>
      <div class="fd-ui" role="group" aria-label="Páginas del libro">
        <button type="button" class="fd-btn" data-prev aria-label="Hoja anterior"><svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M13 8H2M7 3.5 2.5 8 7 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <div class="fd-prog"><span class="fd-count" aria-live="polite"></span><div class="fd-dots">${states.map((t, i) => `<button type="button" data-state="${i}" aria-label="${esc(t)}"></button>`).join("")}</div></div>
        <button type="button" class="fd-btn" data-next aria-label="Hoja siguiente">${ARROW}</button>
      </div>`;
    host.append(ui); count = ui.querySelector(".fd-count"); dots = [...ui.querySelectorAll(".fd-dots button")]; prevB = ui.querySelector("[data-prev]"); nextB = ui.querySelector("[data-next]");
    ui.addEventListener("click", (e) => { const t = e.target; if (t.closest("[data-next]")) return next(); if (t.closest("[data-prev]")) return prev(); const g = t.closest("[data-state]"); if (g) return go(+g.dataset.state); const en = t.closest("[data-enter]"); if (en) enterProject(en.dataset.enter); });
  }
  addEventListener("keydown", (e) => {
    if (!active || document.querySelector("dialog[open]")) return;
    if (["ArrowRight", "ArrowDown", "PageDown"].includes(e.key)) { e.preventDefault(); next(); } else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) { e.preventDefault(); prev(); } else if (e.key === "Home") go(0); else if (e.key === "End") go(L);
  });

  /* ---------- arranque ---------- */
  host.innerHTML = ""; initGL();
  if (!glOK) { host.innerHTML = `<div class="bk3d-fallback"><p>Tu navegador no puede mostrar el libro en 3D.</p><ul>${projects.map((p, i) => `<li>${p.real ? `<button type="button" class="btn btn--solid" data-enter="${p.id}">Proyecto ${pn(i + 1)} · ${esc(p.title)}</button>` : `Proyecto ${pn(i + 1)} · Próximamente`}</li>`).join("")}</ul></div>`; host.addEventListener("click", (e) => { const en = e.target.closest("[data-enter]"); if (en) enterProject(en.dataset.enter); }); return { enter() {}, leave() {} }; }
  buildPlanItems(); buildBook(); buildUI(); bindPointer(); fit(); updateUI();
  new ResizeObserver(() => fit()).observe(host);
  fontsReady.then(() => { pageCvs.forEach((o, i) => o && !o.cover && needRedraw.add(i)); });
  mq.addEventListener("change", () => { single = mq.matches; cur = 0; buildBook(); ui.remove(); buildUI(); fit(); updateUI(); });
  return {
    enter() {
      active = true; leaves.forEach((lf) => { lf.t = 0; lf.v = 0; lf.target = 0; lf.dragging = false; }); cur = 0; updateUI(); planAnim.t0 = -1; planAnim.prog = 0; introT = reduced ? 1 : 0; fit(); lastT = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
      clearTimeout(api.auto); api.auto = setTimeout(() => active && cur === 0 && go(1), reduced ? 80 : 2000);
    },
    leave() { active = false; clearTimeout(api.auto); cancelAnimationFrame(raf); },
  };
}
