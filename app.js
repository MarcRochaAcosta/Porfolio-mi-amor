/* Portfolio de Noa · primero se elige proyecto y solo existe en la página lo del proyecto elegido.
   Los cuatro siguen la misma plantilla: portada con ficha (.ph), recorrido (.cine), detalles (.det), láminas (.lam) y siguiente (.sig).
   Los recorridos: escena.js (maqueta de papel desde el plano y renders). Los datos y textos, en proyectos.js y cocina.js. */
import { Escena } from "./escena.js?v=4";
import { COCINA } from "./cocina.js?v=6";
import { CAFE, VIV, PATIO } from "./proyectos.js?v=4";
import { initContacto } from "./contacto.js?v=1";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, V = "?v=12";   // V: súbelo al cambiar imágenes o planos
let view = "inicio", vh = innerHeight;                             // inicio (portada + elegir proyecto) · cafe · viv · patio · cocina
const intro = $("#intro"), bar = $("#load span"), DATOS = { cafe: CAFE, viv: VIV, patio: PATIO, cocina: COCINA }, REAL = (n) => `assets/obra-real/${n}.webp${V}`, DIB = (n) => `assets/dibujos/${n}.webp${V}`;

/* ---------- desplazamiento suave a una parada ---------- */
let glideRaf = 0, glideGoal = null;   // glideGoal: adónde va el deslizamiento en marcha (para encadenar pulsaciones de «Siguiente»)
function glideTo(y, T, lento) {   // lento: dentro de un recorrido, a paso constante y sin prisa, para que se vea la transición
  cancelAnimationFrame(glideRaf); const y0 = scrollY, d = y - y0; T = reduced ? 0 : T || (lento ? Math.min(4600, 1100 + Math.abs(d) * 1.05) : Math.min(2200, 700 + Math.abs(d) * 0.35)); const t0 = performance.now(); glideGoal = y;
  if (!T) { glideGoal = null; return scrollTo(0, y); } const step = (now) => { const t = Math.min(1, (now - t0) / T), e = lento ? (1 - Math.cos(Math.PI * t)) / 2 : t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; scrollTo(0, y0 + d * e); if (t < 1) glideRaf = requestAnimationFrame(step); else glideGoal = null; }; glideRaf = requestAnimationFrame(step); }
const paraGlide = () => { cancelAnimationFrame(glideRaf); glideGoal = null; };
["wheel", "touchstart", "keydown", "pointerdown"].forEach((t) => addEventListener(t, (e) => { if (t === "keydown" && /^(Arrow|Page| |Shift)/.test(e.key)) return; if (!(e.target.closest && e.target.closest("#sigue"))) paraGlide(); }, { passive: true }));

/* ---------- «Atrás» del navegador: primero cierra lo que esté abierto encima (ficha o láminas); después cambia de vista y vuelve a la misma altura ---------- */
let capa = null, capaT = 0, ignora = false;   // capa: { de: quién la abrió, cierra: cómo se cierra }
function abreCapa(de, cierra) { if (capaT) { clearTimeout(capaT); capaT = 0; } else if (!capa) { apunta(); history.pushState(null, "", location.href); } capa = { de, cierra }; }
function finCapa(de) { if (!capa || capa.de !== de) return; capa = null; clearTimeout(capaT); capaT = setTimeout(() => { capaT = 0; ignora = true; history.back(); }, 0); }
const apunta = () => history.replaceState({ y: Math.round(scrollY) }, "");   // la altura se guarda en la propia entrada del historial
function empuja(url) { if (capa || capaT) { clearTimeout(capaT); capaT = 0; capa = null; history.replaceState(null, "", url); } else { apunta(); history.pushState(null, "", url); } }

/* ---------- detalles de cada proyecto: las mismas tarjetas y la misma ficha (pantalla dividida) ---------- */
const FICHAS = {}; Object.entries(DATOS).forEach(([k, d]) => (FICHAS[k] = d.fichas.map((f) => ({ ...f, img: k === "cocina" ? DIB(`cocina-p-${f.id}`) : REAL(`${k}-d-${f.id}`) }))));
$$(".det").forEach((d) => { $(".det__list", d).innerHTML = FICHAS[d.dataset.det].map((p) => `<button type="button" data-ficha="${p.id}"><span class="f"><img src="${p.img}" alt="" loading="lazy" decoding="async"></span><span><strong>${p.name}</strong><small>${p.specs[0][0]}: ${d.dataset.det === "cocina" ? p.specs[0][1] : p.specs[0][1].charAt(0).toLowerCase() + p.specs[0][1].slice(1)}</small></span></button>`).join(""); });
const sheet = $("#sheet"); let ficha = null;   // { g: proyecto, id }
function abreFicha(g, id) {
  const L = FICHAS[g], k = L.findIndex((p) => p.id === id), it = L[k], im = $("#sheet-img"); ficha = { g, id };
  im.src = it.img; im.alt = it.name; $("#sheet-t").textContent = it.name; $("#sheet-pos").textContent = `${k + 1} / ${L.length}`;
  $("#sheet-specs").innerHTML = it.specs.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(""); const ir = $("#sheet-ir"); ir.textContent = g === "cocina" ? "Verla en la cocina" : "Ver el render";
  abreCapa("ficha", closeSheet); if (sheet.hidden) { sheet.hidden = false; void sheet.offsetWidth; document.body.classList.add("split"); } document.documentElement.style.overflow = "hidden"; $(".sheet__x").focus({ preventScroll: true });
}
function closeSheet() { if (!ficha) return; const { g, id } = ficha, vuelve = $(`.det[data-det="${g}"] [data-ficha="${id}"]`); ficha = null; finCapa("ficha"); document.body.classList.remove("split"); document.documentElement.style.overflow = ""; setTimeout(() => { if (!ficha) sheet.hidden = true; }, reduced ? 0 : 650); if (vuelve) vuelve.focus({ preventScroll: true }); }
const otra = (d) => { const L = FICHAS[ficha.g], n = L[(L.findIndex((p) => p.id === ficha.id) + d + L.length) % L.length]; abreFicha(ficha.g, n.id); };
function irDesdeFicha() { const { g, id } = ficha, P = obras[g].paradas, it = FICHAS[g].find((p) => p.id === id); closeSheet(); glideTo(P[it.ir ?? P.length - 1]()); }

/* ---------- recorridos ---------- */
const obras = {}; Object.entries(DATOS).forEach(([k, d]) => (obras[k] = new Escena($(`.esc[data-v="${k}"]`), d, { V, reduced, glideTo }))); initContacto();

/* ---------- láminas: hojas sobre la mesa; al pulsar una se abre en grande, y ahí se acerca con otro toque y se arrastra ---------- */
const srcLam = (n, s = "") => (/\.\w+$/.test(n) ? `assets/dibujos/${n}${V}` : `assets/obra-real/${n}${s}.webp${V}`), work = $("#work"), wView = $(".work__view"), wIm = $("#work-img"); let lams = [], lamI = 0, lupa = null;
const LAMS = Object.fromEntries(Object.entries(DATOS).map(([k, d]) => [k, d.laminas.flatMap((g) => g.l)]));   // todas seguidas, para pasarlas en el visor
$$(".lam").forEach((d) => { const k = d.dataset.lam; let i = 0; $(".lam__list", d).innerHTML = DATOS[k].laminas.map((g) => `<section class="lam__g"><header><h3>${g.t}</h3>${g.n ? `<p>${g.n}</p>` : ""}</header><div>${g.l.map(([n, t, m]) => `<button type="button" data-lamina="${i++}"><span class="hoja"><img src="${srcLam(n, "-m")}" alt="" loading="lazy" decoding="async"></span><span class="lam__t"><strong>${t}</strong><small>${m}</small></span></button>`).join("")}</div></section>`).join(""); });
function sinLupa() { lupa = null; work.classList.remove("lupa"); wIm.style.transform = ""; }
function showWork(i) { sinLupa(); lamI = (i + lams.length) % lams.length; wIm.classList.remove("in"); void wIm.offsetWidth; wIm.src = srcLam(lams[lamI][0]); wIm.alt = lams[lamI][1]; $("#work-cap").innerHTML = `${lams[lamI][1]}<small>${lams[lamI][2]}</small>`; wIm.classList.add("in"); $$("#work-thumbs button").forEach((b, k) => { b.setAttribute("aria-current", String(k === lamI)); if (k === lamI && work.open) b.scrollIntoView({ block: "nearest", inline: "center", behavior: reduced ? "auto" : "smooth" }); }); }
function abreWork(g, i) { lams = LAMS[g]; $("#work-thumbs").innerHTML = lams.map(([n, t], k) => `<button type="button" data-w="${k}" aria-label="${t}"><img src="${srcLam(n, "-p")}" alt=""></button>`).join(""); showWork(i); work.showModal(); abreCapa("work", () => work.close()); }
document.addEventListener("close", (e) => { if (e.target === work) finCapa("work"); }, true);
{ const P = new Map(); let D = null, Z = null; const vec = Math.max(3, 8);
  const pon = () => { const r = wView.getBoundingClientRect(), mx = Math.max(0, (wIm.offsetWidth * lupa.z - r.width) / 2 + 60), my = Math.max(0, (wIm.offsetHeight * lupa.z - r.height) / 2 + 60); lupa.x = Math.max(-mx, Math.min(mx, lupa.x)); lupa.y = Math.max(-my, Math.min(my, lupa.y)); wIm.style.transform = `translate(${lupa.x}px, ${lupa.y}px) scale(${lupa.z})`; };
  const acerca = (z, cx, cy) => { z = Math.min(vec, z); if (z <= 1.02) return sinLupa(); const r = wView.getBoundingClientRect(), l = lupa || { z: 1, x: 0, y: 0 }, ox = cx - (wIm.offsetLeft + wIm.offsetWidth / 2) - r.left + wView.offsetLeft, oy = cy - (wIm.offsetTop + wIm.offsetHeight / 2) - r.top + wView.offsetTop, k = z / l.z; lupa = { z, x: ox - (ox - l.x) * k, y: oy - (oy - l.y) * k }; work.classList.add("lupa"); pon(); };   // el punto que está bajo el cursor no se mueve
  wView.addEventListener("wheel", (e) => { e.preventDefault(); work.classList.add("tira"); acerca((lupa ? lupa.z : 1) * Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY); clearTimeout(Z); Z = setTimeout(() => work.classList.remove("tira"), 160); }, { passive: false });
  wView.addEventListener("pointerdown", (e) => { if (e.button) return; P.set(e.pointerId, [e.clientX, e.clientY]); wView.setPointerCapture(e.pointerId); if (P.size === 2) { const [a, b] = [...P.values()]; D = { dos: Math.hypot(a[0] - b[0], a[1] - b[1]), z: lupa ? lupa.z : 1, m: true }; } else D = { x: e.clientX, y: e.clientY, lx: lupa ? lupa.x : 0, ly: lupa ? lupa.y : 0, m: false }; });
  wView.addEventListener("pointermove", (e) => { if (!D || !P.has(e.pointerId)) return; P.set(e.pointerId, [e.clientX, e.clientY]); if (D.dos) { if (P.size < 2) return; const [a, b] = [...P.values()]; work.classList.add("tira"); return acerca(D.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / D.dos, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } const dx = e.clientX - D.x, dy = e.clientY - D.y; if (!D.m && Math.hypot(dx, dy) < 6) return; D.m = true; if (lupa) { work.classList.add("tira"); lupa.x = D.lx + dx; lupa.y = D.ly + dy; pon(); } });
  wView.addEventListener("pointerup", (e) => { P.delete(e.pointerId); const d = D; if (d && d.dos) { if (!P.size) { D = null; work.classList.remove("tira"); } return; } D = null; work.classList.remove("tira"); if (!d) return; if (d.m) { if (!lupa && Math.abs(e.clientX - d.x) > 50) showWork(lamI + (e.clientX < d.x ? 1 : -1)); return; } if (lupa) return sinLupa(); const r = wIm.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return work.close(); acerca(3, e.clientX, e.clientY); });
  wView.addEventListener("pointercancel", (e) => { P.delete(e.pointerId); D = null; work.classList.remove("tira"); }); }

/* ---------- ficha técnica: cuadros con cabecera o pares dato–valor, cada uno con su fuente ---------- */
$$(".tec").forEach((d) => { $(".tec__list", d).innerHTML = DATOS[d.dataset.tec].tec.map((b) => `<section class="cuadro${b.c || b.num ? " cuadro--ancho" : ""}${b.num ? " cuadro--num" : ""}${b.d ? " con-dib" : ""}">${b.d ? `<button type="button" class="cuadro__d hoja" data-dibujo="${b.d}" aria-label="Ver en grande: ${LAMS[d.dataset.tec].find((l) => l[0] === b.d)[1]}"><img src="${srcLam(b.d, "-m")}" alt="" loading="lazy" decoding="async"></button>` : ""}<div><h3>${b.t}</h3>${b.c ? `<table><thead><tr>${b.c.map((x) => `<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${b.f.map((r) => `<tr>${r.map((x, i) => (i ? `<td data-c="${b.c[i]}">${x}</td>` : `<th scope="row">${x}</th>`)).join("")}</tr>`).join("")}</tbody></table>` : `<dl>${b.f.map(([x, y]) => `<div><dt>${x}</dt><dd>${y}</dd></div>`).join("")}</dl>`}<p>${b.n}</p></div></section>`).join(""); });

/* ---------- proyectos: elegir, entrar, salir y pasar al siguiente ---------- */
const PROY = {   // la primera imagen es la de la portada del proyecto: al entrar vuela de un sitio al otro sin corte
  cafe: { name: "Cafetería", hash: "#cafeteria", imgs: ["cafe-barra", "cafe-bancos", "cafe-detras", "cafe-sala"].map(REAL) },
  viv: { name: "Vivienda flexible", hash: "#vivienda", imgs: ["viv-cocina", "viv-bano", "viv-comedor", "viv-ducha"].map(REAL) },
  patio: { name: "Patio de escuela", hash: "#patio", imgs: ["patio-pergola", "patio-mesas", "patio-banco", "patio-noche"].map(REAL) },
  cocina: { name: "Cocina del piso Diagonal", hash: "#cocina", imgs: ["cocina-v-isla", "cocina-v-mesa", "cocina-v-bancada", "cocina-v-planta"].map(DIB) },
};
const TITLE = document.title, elige = $(".elige"), sig = $(".sig"), wait = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms)), EASE = "cubic-bezier(.65, 0, .35, 1)";
const fill = (a, k, n) => { a.dataset.ir = k; a.href = PROY[k].hash; $(".pj__img", a).innerHTML = PROY[k].imgs.slice(0, n).map((s, i) => `<img src="${s}" alt="" decoding="async" class="${i ? "" : "on"}"${i ? ' loading="lazy"' : ""}>`).join(""); };
$$(".elige .pj").forEach((a) => fill(a, a.dataset.ir));
const fillPh = (k) => { const b = $(`.ph[data-v="${k}"] .ph__img`); if (!b.firstChild) b.innerHTML = `<img src="${PROY[k].imgs[0]}" alt="" decoding="async">`; };
function fillSig() { const ks = Object.keys(PROY), k = ks[(ks.indexOf(view) + 1) % ks.length], a = $(".pj", sig); fill(a, k, 1); $("strong", a).textContent = PROY[k].name; }
const toImg = (a, i) => { const l = $$("img", a), n = l[i % l.length]; l.forEach((m) => { m.classList.toggle("prev", m.classList.contains("on") && m !== n); m.classList.toggle("on", m === n); }); };
/* cada panel enseña su proyecto por dentro: al pasar por encima; en pantallas táctiles, una pasada al llegar */
function pasa(a, once) { clearInterval(a._t); if (reduced) return; $$("img", a).forEach((m) => (m.loading = "eager")); let i = 0; const n = $$("img", a).length, step = () => { toImg(a, ++i); if (once && i >= n) clearInterval(a._t); }; a._t = setInterval(step, 1500); }
$$(".elige .pj").forEach((a) => {
  a.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse") return; obras[a.dataset.ir].carga(8); pasa(a); });
  a.addEventListener("pointerleave", () => { clearInterval(a._t); if (!moving) toImg(a, 0); });
});
elige.addEventListener("pointermove", (e) => { if (reduced || e.pointerType !== "mouse") return; elige.style.setProperty("--mx", (e.clientX / innerWidth - 0.5).toFixed(3)); });

function show(v, top = 0) {   // cambia de mundo: solo existe en la página lo que pertenece a esa vista
  closeSheet(); paraGlide(); view = v; document.body.dataset.view = v;
  $$("[data-v]").forEach((e) => (e.hidden = !e.dataset.v.split(" ").includes(v)));
  document.title = v === "inicio" ? TITLE : `${PROY[v].name} · Noa Giménez Sevillano`;
  const miga = $(".top__miga"); miga.hidden = v === "inicio"; if (v !== "inicio") { fillSig(); fillPh(v); $("b", miga).textContent = PROY[v].name; }
  const c = obras[v]; if (c) { c.carga(); c.medida(); c.coloca(); }
  scrollTo(0, typeof top === "function" ? top() : top); if (c) c.salta();
}
/* la imagen vuela de un hueco a otro (panel ↔ portada) sobre un velo crema; las dos cosas se mueven solo con transform y clip-path */
const hueco = (box, im) => { const r = box.getBoundingClientRect(), i = im.getBoundingClientRect(), a = im.naturalWidth / im.naturalHeight || 1.5; let w = i.width, h = i.height; if (w / h > a) h = w / a; else w = h * a; return { c: [Math.max(0, r.top), Math.max(0, innerWidth - r.right), Math.max(0, innerHeight - r.bottom), Math.max(0, r.left)], x: i.left + i.width / 2, y: i.top + i.height / 2, w, h }; };
async function vuela(src, A, B, cambio, ra = 0, rb = 0) {
  const v = document.createElement("div"); v.className = "vuelo"; v.innerHTML = `<i></i><div><img src="${src}" alt=""></div>`; const im = $("img", v), box = $("div", v); await im.decode().catch(() => {}); document.body.append(v);
  Object.assign(im.style, { left: `${B.x - B.w / 2}px`, top: `${B.y - B.h / 2}px`, width: `${B.w}px`, height: `${B.h}px` }); const cl = (q, r) => `inset(${q.c.map((n) => `${n.toFixed(1)}px`).join(" ")} round ${r}px)`, T = 950, o = { duration: T, easing: EASE, fill: "both" };
  im.animate([{ transform: `translate(${A.x - B.x}px, ${A.y - B.y}px) scale(${A.w / B.w})` }, { transform: "none" }], o); box.animate([{ clipPath: cl(A, ra) }, { clipPath: cl(B, rb) }], o); $("i", v).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, fill: "both", easing: "ease-out" });
  await wait(T); cambio(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); $("i", v).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: "both" }); await wait(60); box.remove(); await wait(280); v.remove();
}
const medidaPh = (k) => { const h = $(`.ph[data-v="${k}"]`), ya = !h.hidden; fillPh(k); h.hidden = false; const b = $(".ph__img", h), o = h.getBoundingClientRect(), r = hueco(b, $("img", b)), dy = -o.top; if (!ya) h.hidden = true; r.y += dy; r.c = [Math.max(0, r.c[0] + dy), r.c[1], r.c[2], r.c[3]]; return r; };
let moving = false;
async function enter(a) {     // el panel crece hasta ser la imagen de la portada
  if (moving) return; moving = true; const k = a.dataset.ir; clearInterval(a._t); toImg(a, 0); obras[k].carga(8); const im = $("img", a), go2 = () => { empuja(PROY[k].hash); show(k); document.body.classList.remove("volando"); };
  if (reduced) go2(); else { await im.decode().catch(() => {}); const A = hueco($(".pj__img", a), im); fillPh(k); await $(`.ph[data-v="${k}"] img`).decode().catch(() => {}); const H = innerHeight, h = $(`.ph[data-v="${k}"]`), sy = scrollY; h.style.cssText = "position:fixed;inset:0 0 auto 0;visibility:hidden"; const B = medidaPh(k); h.style.cssText = ""; if (scrollY !== sy) scrollTo(0, sy); B.c[2] = Math.max(0, B.c[2]); document.body.classList.add("volando"); await vuela(PROY[k].imgs[0], A, B, go2, +a.dataset.r || 0, 0); }
  moving = false; const h2 = $(`.ph[data-v="${k}"] h2`); h2.tabIndex = -1; h2.focus({ preventScroll: true });
}
function back() {             // vuelta a la elección: la imagen del proyecto se recoge en su panel
  const from = view, h = $(`.ph[data-v="${from}"]`), a = $(`.elige .pj[data-ir="${from}"]`), vis = h && h.getBoundingClientRect().bottom > innerHeight * 0.4; if (!a || reduced || moving || !vis) { show("inicio", () => vh); elige.classList.add("is-in"); return; }
  moving = true; const A = hueco($(".ph__img", h), $(".ph__img img", h)), W = innerWidth, H = innerHeight; elige.classList.add("is-in", "quieto"); toImg(a, 0); const era = elige.hidden; elige.hidden = false; const pin = $(".elige__pin").getBoundingClientRect(), B = hueco($(".pj__img", a), $("img.on", a)), dy = -pin.top; elige.hidden = era; B.y += dy; const l = $$(".elige .pj").indexOf(a), alto = W / H < 0.8, n = $$(".elige .pj").length; B.c = alto ? [(H / n) * l, 0, H - (H / n) * (l + 1), 0] : [0, W - (W / n) * (l + 1), 0, (W / n) * l];
  vuela(PROY[from].imgs[0], A, B, () => { show("inicio", () => vh); elige.classList.add("is-in"); }).then(() => { elige.classList.remove("quieto"); moving = false; a.focus({ preventScroll: true }); });
}
function go(hash, push = true, y) {   // y: altura guardada al volver atrás o recargar
  const viejo = { "#proyecto-1": "#cafeteria", "#casa-ejemplo": "#proyectos", "#cocina-3d": "#cocina" }[hash]; if (viejo) { history.replaceState(null, "", viejo); hash = viejo; }   // direcciones de la web anterior
  const topOf = (id) => () => scrollY + $(id).getBoundingClientRect().top, p = Object.keys(PROY).find((k) => PROY[k].hash === hash), el = /^#[\w-]+$/.test(hash) && $(hash);
  if (push && location.hash !== hash) empuja(hash || location.pathname);
  if (hash === "#proyectos" || hash === "#trabajos") return view === "inicio" ? glideTo(y ?? vh) : back();
  if (p) return show(p, y || 0);
  if (el && !(el.hidden && !el.dataset.v)) { const v = (el.closest("[data-v]") || el).dataset.v; if (v && !v.split(" ").includes(view)) return show(v.split(" ")[0], topOf(hash)); const y = topOf(hash)(); return Math.abs(y - scrollY) > vh * 3 ? scrollTo(0, y) : glideTo(y); }   // cualquier ancla: si es de otra vista, se cambia de vista
  if (view !== "inicio") y > vh * 0.6 && y < vh * 1.5 ? back() : show("inicio", y || 0); else y ? scrollTo(0, y) : glideTo(0);
}
history.scrollRestoration = "manual"; addEventListener("popstate", (e) => { if (ignora) { ignora = false; return; } if (capa) { const c = capa; capa = null; return c.cierra(); } go(location.hash, false, e.state && e.state.y); });
addEventListener("pagehide", () => { apunta(); try { sessionStorage.noaY = JSON.stringify([location.hash, Math.round(scrollY)]); } catch {} });   // al recargar, Chrome no siempre guarda lo anotado en el historial

/* ---------- eventos ---------- */
document.addEventListener("click", (e) => {
  const t = e.target;
  const ln = t.closest('a[href^="#"]'); if (ln && !ln.hasAttribute("data-home") && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); return ln.matches(".pj") ? enter(ln) : go(ln.hash, !ln.hasAttribute("data-baja")); }
  if (t.closest("[data-close-sheet]")) return closeSheet();
  const fc = t.closest("[data-ficha]"); if (fc) return abreFicha(fc.closest(".det").dataset.det, fc.dataset.ficha);
  if (t.closest("#sheet-ir")) return irDesdeFicha();

  const st = t.closest("[data-item-step]"); if (st) return otra(+st.dataset.itemStep);
  if (t.closest("#start")) return go("#proyectos");
  const hm = t.closest("[data-home]"); if (hm) { e.preventDefault(); closeSheet(); return go(""); }
  const di = t.closest("[data-dibujo]"); if (di) { const k = di.closest(".tec").dataset.tec; return abreWork(k, LAMS[k].findIndex((l) => l[0] === di.dataset.dibujo)); }
  const lm = t.closest("[data-lamina]"); if (lm) return abreWork(lm.closest(".lam").dataset.lam, +lm.dataset.lamina);
  const wb = t.closest("[data-w]"); if (wb) return showWork(+wb.dataset.w);
  if (t.closest("[data-close-work]")) return work.close();
  if (ficha && !t.closest(".sheet")) closeSheet();
});
addEventListener("keydown", (e) => {
  const lado = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (work.open) { if (lado) { e.preventDefault(); showWork(lamI + lado); } return; }
  if (e.key === "Escape") return closeSheet();
  if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (ficha) { if (lado) { e.preventDefault(); otra(lado); } return; }
  if (e.ctrlKey || e.metaKey || e.altKey || view === "inicio") return; const espacio = e.key === " " && !e.target.closest("button, a, [role=button]") ? (e.shiftKey ? -1 : 1) : 0, d = lado || espacio || { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key]; if (!d) return;   // las flechas y el espacio van de parada en parada, de la portada a los detalles; más abajo, la página se mueve como siempre
  const ys = sigL.filter((p) => p.paso || p.n === "Portada" || p.n === "Detalles").map((p) => p.y()), tope = ys[ys.length - 1], base = glideGoal ?? scrollY; if (base > tope + 4 || (d > 0 && base > tope - 4)) return paraGlide();
  const n = d > 0 ? ys.find((y) => y > base + 4) : ys.filter((y) => y < base - 4).pop(); if (n !== undefined) { e.preventDefault(); glideTo(n, 0, true); }
});

/* ---------- la barra de pasos también se arrastra: el recorrido avanza y retrocede con el dedo, como un vídeo ---------- */
{ let D = null; const fin = () => { if (!D) return; const d = D; D = null; d.b.classList.remove("tira"); if (d.ya) { const no = (e) => { e.stopPropagation(); e.preventDefault(); }; addEventListener("click", no, { capture: true, once: true }); setTimeout(() => removeEventListener("click", no, true), 60); } };
  document.addEventListener("pointerdown", (e) => { const b = e.target.closest && e.target.closest(".cine__pasos"); if (b && !e.button) D = { b, x: e.clientX, id: e.pointerId }; });
  document.addEventListener("pointermove", (e) => { if (!D || e.pointerId !== D.id) return; if (!D.ya && Math.abs(e.clientX - D.x) < 6) return; if (!D.ya) { D.ya = true; D.b.classList.add("tira"); D.b.setPointerCapture(e.pointerId); D.ys = obras[view].paradas.map((f) => f()); } paraGlide(); const r = D.b.getBoundingClientRect(), p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (D.ys.length - 1), i = Math.min(D.ys.length - 2, Math.floor(p)); scrollTo(0, D.ys[i] + (D.ys[i + 1] - D.ys[i]) * (p - i)); });
  ["pointerup", "pointercancel"].forEach((t) => document.addEventListener(t, fin)); }

/* ---------- «Siguiente»: un botón fijo que lleva a la parte siguiente de cada vista ----------
   Paradas: en cada proyecto, portada → cada paso del recorrido → detalles → ficha técnica → láminas → siguiente proyecto; en el inicio, sobre mí.
   No secuestra el scroll: solo desliza cuando se pulsa, y la rueda o el dedo lo paran al momento. */
const sigue = $("#sigue"), sigueB = $("b", sigue), sigueR = $(".sigue__r circle", sigue), topDe = (el) => () => scrollY + el.getBoundingClientRect().top;
function paradasVista() {
  const L = [], add = (y, n, paso) => L.push({ y, n, paso });
  if (view === "inicio") { add(() => vh, "Proyectos"); add(topDe($("#sobre-mi")), "Sobre mí"); if (!$("#contacto").hidden) add(topDe($("#contacto")), "Contacto"); return L; }
  add(topDe($(`.ph[data-v="${view}"]`)), "Portada"); const r = obras[view]; r.paradas.forEach((f, i) => add(f, r.nombres[i], true));
  add(topDe($(`.det[data-v="${view}"]`)), "Detalles"); add(topDe($(`.tec[data-v="${view}"]`)), "Ficha técnica"); const l = $(`.lam[data-v="${view}"]`); if (l) add(topDe(l), "Planos"); add(topDe(sig), "Siguiente proyecto"); return L;
}
let sigL = [], sigVista = "", sigSy = -1, sigTxt = "", sigQuieto = 0, sigNext = null;
function sigueTick(now, sy, ip) {
  if (sigVista !== view) { sigVista = view; sigL = paradasVista(); sigSy = -1; }
  if (Math.abs(sy - sigSy) > 0.5) { sigSy = sy; sigQuieto = now;
    const ys = sigL.map((p) => p.y()), base = glideGoal ?? sy, i = ys.findIndex((y) => y > base + 8), first = ys[0], last = ys[ys.length - 1], fin = document.documentElement.scrollHeight - vh;
    sigNext = i < 0 || sy > fin - 8 ? null : sigL[i]; if (sigNext) sigNext.yy = ys[i];
    const ver = !!sigNext && ip >= 1 && sy > first + vh * 0.5 && !document.body.classList.contains("split");
    sigue.classList.toggle("is-on", ver); sigue.tabIndex = ver ? 0 : -1; sigue.setAttribute("aria-hidden", String(!ver));
    if (sigNext && sigNext.n !== sigTxt) { sigTxt = sigNext.n; sigueB.textContent = sigTxt; sigue.setAttribute("aria-label", `Siguiente: ${sigTxt}`); sigueB.classList.remove("swap"); void sigueB.offsetWidth; sigueB.classList.add("swap"); }
    document.body.classList.toggle("en-detalles", i > 0 && /Detalles|Ficha|Planos/.test(sigL[i - 1].n));
    sigueR.style.strokeDashoffset = (126 * (1 - Math.min(1, Math.max(0, (sy - first) / (last - first || 1))))).toFixed(1);
  }
  sigue.classList.toggle("espera", now - sigQuieto > 4000);   // si nadie se mueve, la flecha invita a seguir
}
sigue.addEventListener("click", () => {
  const ys = sigL.map((p) => p.y()), base = glideGoal ?? scrollY, i = ys.findIndex((y) => y > base + 8); if (i < 0) return;
  sigSy = -1; glideTo(ys[i], 0, !!sigL[i].paso);
});
/* al llegar a los detalles y a las láminas, entran una tras otra */
const ioDet = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); ioDet.unobserve(e.target); } }), { rootMargin: "0px 0px -18% 0px" });
$$(".det, .tec, .lam").forEach((d) => { $$(".det__list button, .cuadro, .lam__g", d).forEach((b, i) => b.style.setProperty("--i", i)); ioDet.observe(d); });

/* ---------- bucle ---------- */
const darks = $$(".elige, .enc, .esc"); let lastT = performance.now();   // lo que deja la cabecera sobre fondo oscuro
function tick(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000), sy = scrollY; lastT = now;
  /* portada: se desvanece y se eleva al empezar a bajar, y debajo esperan los proyectos */
  const ip = view === "inicio" ? Math.min(1, sy / (vh * 0.85)) : 1; intro.style.setProperty("--p", ip.toFixed(3)); intro.style.visibility = ip >= 1 ? "hidden" : "visible";
  if (view === "inicio" && ip > 0.3 && !elige.classList.contains("is-in")) { elige.classList.add("is-in"); if (matchMedia("(hover: none)").matches) $$(".elige .pj").forEach((a, i) => setTimeout(() => pasa(a, true), 1200 + i * 750)); }
  if (view === "inicio" && ip < 0.05) elige.classList.remove("is-in");
  const c = obras[view]; if (c && c.y < c.el.offsetHeight && c.y > -vh * 1.2) c.paso(dt);
  sigueTick(now, sy, ip);
  document.body.classList.toggle("on-dark", ip > 0.7 && darks.some((d) => { const r = d.getBoundingClientRect(); return r.top < 40 && r.bottom > 40 && !d.matches(".esc:not(.is-noche)"); }));
  requestAnimationFrame(tick);
}
window.__camara = () => (obras[view] ? [obras[view].cur, obras[view].goal] : [scrollY]).map((v) => v.toFixed(3)).join();   // para las pruebas
addEventListener("resize", () => { vh = innerHeight; sigSy = -1; Object.entries(obras).forEach(([k, c]) => { const g = c.formato(); if (k === view) { if (g) c.carga(); c.medida(); c.coloca(); } }); });
requestAnimationFrame(tick);
let y0 = history.state && history.state.y; try { const [h, y] = JSON.parse(sessionStorage.noaY || "[]"), t = performance.getEntriesByType("navigation")[0]; if (y0 == null && h === location.hash && t && /reload|back/.test(t.type)) y0 = y; } catch {} show("inicio"); if (location.hash && location.hash !== "#trabajos" && location.hash !== "#proyectos") go(location.hash, false, y0); else if (y0 || location.hash) scrollTo(0, y0 || vh);
/* con la portada ya a la vista se adelantan las imágenes de los paneles y las maquetas (pocos KB) */
Promise.all($$(".elige .pj").map((a) => $("img", a).decode().catch(() => {}).then(() => (bar.style.transform = "scaleX(1)")))).then(() => { document.body.classList.add("is-loaded"); if (view === "inicio") Object.values(obras).forEach((c) => c.carga(8)); });
