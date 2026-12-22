/* Portfolio de Noa · primero se elige proyecto y solo existe en la página lo del proyecto elegido.
   Los tres proyectos siguen la misma plantilla: portada con ficha (.ph), recorrido, detalles (.det) y siguiente (.sig).
   Las obras que avanzan con el scroll están en obras.js (fases.js y cine.js); el proyecto 01 y el contacto, en secciones.js. */
import { initSecciones } from "./secciones.js?v=6";
import { initObras, PIEZAS } from "./obras.js?v=6";
import { abreCasa } from "./casa360.js?v=4";
import { esAlto } from "./cine.js?v=2";
import { ITEMS, STOPS } from "./recorrido.js?v=4";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, V = "?v=6";   // V: súbelo al volver a renderizar
let view = "inicio", vh = innerHeight;                             // inicio (portada + elegir proyecto) · p1 · cocina · casa
const intro = $("#intro"), bar = $("#load span");

/* ---------- desplazamiento suave a una parada ---------- */
let glideRaf = 0, glideGoal = null;   // glideGoal: adónde va el deslizamiento en marcha (para encadenar pulsaciones de «Siguiente»)
function glideTo(y, T, lento) {   // lento: dentro de una obra, a paso constante y sin prisa, para que se vea llegar cada pieza
  cancelAnimationFrame(glideRaf); const y0 = scrollY, d = y - y0; T = reduced ? 0 : T || (lento ? Math.min(4600, 1200 + Math.abs(d) * 1.25) : Math.min(2200, 700 + Math.abs(d) * 0.35)); const t0 = performance.now(); glideGoal = y;
  if (!T) { glideGoal = null; return scrollTo(0, y); } const step = (now) => { const t = Math.min(1, (now - t0) / T), e = lento ? (1 - Math.cos(Math.PI * t)) / 2 : t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; scrollTo(0, y0 + d * e); if (t < 1) glideRaf = requestAnimationFrame(step); else glideGoal = null; }; glideRaf = requestAnimationFrame(step); }
const paraGlide = () => { cancelAnimationFrame(glideRaf); glideGoal = null; };
["wheel", "touchstart", "keydown", "pointerdown"].forEach((t) => addEventListener(t, (e) => { if (t === "keydown" && /^(Arrow|Page| |Shift)/.test(e.key)) return; if (!(e.target.closest && e.target.closest("#sigue"))) paraGlide(); }, { passive: true }));   // también al arrastrar la barra (salvo al pulsar «Siguiente», que encadena)

/* ---------- «Atrás» del navegador: primero cierra lo que esté abierto encima (ficha, láminas, 360° o mundo en 3D); después cambia de vista y vuelve a la misma altura ---------- */
let capa = null, capaT = 0, ignora = false;   // capa: { de: quién la abrió, cierra: cómo se cierra }
function abreCapa(de, cierra, hash) { if (capaT) { clearTimeout(capaT); capaT = 0; if (hash) history.replaceState(null, "", hash); } else if (!capa) { apunta(); history.pushState(null, "", hash || location.href); } else if (hash) history.replaceState(null, "", hash); capa = { de, cierra }; }
function finCapa(de) { if (!capa || capa.de !== de) return; capa = null; clearTimeout(capaT); capaT = setTimeout(() => { capaT = 0; ignora = true; history.back(); }, 0); }
const apunta = () => history.replaceState({ y: Math.round(scrollY) }, "");   // la altura se guarda en la propia entrada del historial
function empuja(url) { if (capa || capaT) { clearTimeout(capaT); capaT = 0; capa = null; history.replaceState(null, "", url); } else { apunta(); history.pushState(null, "", url); } }
document.addEventListener("close", (e) => { if (e.target.matches(".work, .libre")) finCapa(e.target.classList[0]); }, true);
const abre360 = (...a) => { abreCasa(...a); const d = $(".libre[open]"); if (d) abreCapa("libre", () => d.close()); }, abreWork = (i) => { showWork(i); work.showModal(); abreCapa("work", () => work.close()); };

/* ---------- detalles de cada proyecto: las mismas tarjetas y la misma ficha (pantalla dividida) ---------- */
const R = (n) => `assets/projects/p1-render-${n}-hd.jpg`;
const FICHAS = {
  p1: [   // recortes de los renders originales; lo que dicen sale de la lámina de materiales
    { id: "madera", name: "Madera curvada", img: R("barra"), x: "70%", y: "24%", z: 1.7, specs: [["Dónde", "Envuelve la barra y baja del techo"], ["Se ve en", "El render de la barra"]], ir: 0 },
    { id: "ladrillo", name: "Ladrillo visto", img: R("barra"), x: "20%", y: "60%", z: 1.7, specs: [["Dónde", "Claro y con textura, en todas las paredes"], ["Se ve en", "El render de la barra"]], ir: 0 },
    { id: "marmol", name: "Mármol verde", img: R("banquetas"), x: "78%", y: "100%", z: 1.7, specs: [["Dónde", "En las mesas, junto al tapizado del banco"], ["Se ve en", "El render de las banquetas"]], ir: 2 },
    { id: "mostaza", name: "Mostaza", img: R("banquetas"), x: "18%", y: "100%", z: 1.7, specs: [["Dónde", "El color que despierta la sala"], ["Se ve en", "El render de las banquetas"]], ir: 2 },
  ],
  cocina: PIEZAS.map((p) => ({ ...p, img: `assets/fases/i-${p.id}.webp${V}` })),
  casa: ITEMS.map((p) => ({ ...p, img: `assets/recorrido/i-${p.id}.webp${V}` })),
};
const IR = { p1: () => "Ver el render", cocina: () => "Verla en la cocina", casa: (it) => `Verla en ${(STOPS[it.stop] || { name: "la casa" }).name.toLowerCase()}` };
$$(".det").forEach((d) => { $(".det__list", d).innerHTML = FICHAS[d.dataset.det].map((p) => `<button type="button" data-ficha="${p.id}"><span class="f"><img src="${p.img}" alt="" loading="lazy" decoding="async"${p.x ? ` style="object-position:${p.x} ${p.y};--x:${p.x};--y:${p.y};--z:${p.z}"` : ""}></span><span><strong>${p.name}</strong><small>${p.specs[0][1]}</small></span></button>`).join(""); });
const sheet = $("#sheet"); let ficha = null;   // { g: proyecto, id, pin: si se abrió desde un punto de la escena }
function abreFicha(g, id, desde) {
  const L = FICHAS[g], k = L.findIndex((p) => p.id === id), it = L[k], im = $("#sheet-img"), pin = desde && desde.matches(".pin") ? desde : null; ficha = { g, id, pin };
  im.src = it.img; im.alt = it.name; im.style.objectPosition = it.x ? `${it.x} ${it.y}` : ""; $("#sheet-t").textContent = it.name; $("#sheet-pos").textContent = `${k + 1} / ${L.length}`;
  $("#sheet-specs").innerHTML = it.specs.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(""); const ir = $("#sheet-ir"); ir.hidden = !!pin; ir.textContent = IR[g](it);
  document.body.classList.toggle("ficha-suelta", !pin);
  if (pin) { const el = obras.cocina.el, W = innerWidth, H = innerHeight, ancho = W > 820; el.style.setProperty("--dx", `${ancho ? Math.round(Math.max(-W * 0.43, Math.min(0, W * 0.28 - pin.px))) : 0}px`); el.style.setProperty("--dy", `${ancho ? 0 : Math.round(Math.max(-H * 0.6, Math.min(0, H * 0.19 - pin.py)))}px`); }
  $$(".pin").forEach((p) => p.classList.toggle("sel", p === pin)); abreCapa("ficha", closeSheet); const t3 = $("#sheet-3d"); t3.hidden = !obras[g]; t3.dataset.mundo = g; t3.dataset.pieza = id; if (sheet.hidden) { sheet.hidden = false; void sheet.offsetWidth; document.body.classList.add("split"); } document.documentElement.style.overflow = "hidden"; $(".sheet__x").focus({ preventScroll: true });
}
function closeSheet() { if (!ficha) return; const { g, id, pin } = ficha, vuelve = pin || $(`.det[data-det="${g}"] [data-ficha="${id}"]`); ficha = null; finCapa("ficha"); document.body.classList.remove("split"); $$(".pin.sel").forEach((p) => p.classList.remove("sel")); document.documentElement.style.overflow = ""; setTimeout(() => { if (!ficha) sheet.hidden = true; }, reduced ? 0 : 650); if (vuelve) vuelve.focus({ preventScroll: true }); }
const otra = (d) => { const L = FICHAS[ficha.g], n = L[(L.findIndex((p) => p.id === ficha.id) + d + L.length) % L.length]; abreFicha(ficha.g, n.id, ficha.pin ? $(`.pin[data-pieza="${n.id}"]`) : null); };
function irDesdeFicha() { const { g, id } = ficha, it = FICHAS[g].find((p) => p.id === id); closeSheet(); if (g === "p1") abreWork(it.ir); else if (g === "casa") abre360(it.stop, V); else glideTo(obras.cocina.paradas[obras.cocina.paradas.length - 1]()); }
const obras = initObras({ V, reduced, glideTo, abreFicha, abreCasa: abre360 });

/* ---------- proyecto 01 y secciones de después del recorrido ---------- */
const secc = initSecciones({ reduced, glideTo });
const work = $("#work"), WORK = [["assets/projects/p1-render-barra-hd.jpg", "Barra curva de madera con tira de luz"], ["assets/projects/p1-render-mesa-hd.jpg", "Mesa central con jardinera"], ["assets/projects/p1-render-banquetas-hd.jpg", "Banquetas tapizadas y mesas de mármol"], ["assets/projects/p1-planta-limpia.png", "Planta A102 de distribución"], ["assets/projects/p1-materiales.jpg", "Lámina de materiales"]];
$("#work-thumbs").innerHTML = WORK.map(([s, a], i) => `<button type="button" data-w="${i}" aria-label="${a}"><img src="${s}" alt="" loading="lazy"></button>`).join("");
function showWork(i) { const im = $("#work-img"); im.classList.remove("in"); void im.offsetWidth; im.src = WORK[i][0]; im.alt = $("#work-cap").textContent = WORK[i][1]; im.classList.add("in"); $("#work-thumbs").querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-current", String(k === i))); }

/* ---------- proyectos: elegir, entrar, salir y pasar al siguiente ---------- */
const img = (dir, n) => `assets/${dir}/${esAlto() ? "v/" : ""}${n}.webp${V}`, foto = (k, f) => obras[k].url(f), render = (n) => `assets/projects/p1-render-${n}-hd.jpg`;
const PROY = {   // la primera imagen es exactamente el primer plano del proyecto: por eso la entrada no tiene corte
  p1: { name: "Proyecto de interiorismo", hash: "#proyecto-1", imgs: () => [render("barra"), render("mesa"), render("banquetas")] },
  cocina: { name: "Cocina con isla", hash: "#cocina", imgs: () => [foto("cocina", 6), foto("cocina", 5), foto("cocina", 1), foto("cocina", 0)] },
  casa: { name: "Casa Ejemplo", hash: "#casa-ejemplo", imgs: () => [foto("casa", 0), img("maqueta", "u-day"), img("maqueta", "g-day"), img("maqueta", "g-night")] },
};
const TITLE = document.title, elige = $(".elige"), sig = $(".sig"), wait = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
const fill = (a, k, n) => { a.dataset.ir = k; a.href = PROY[k].hash; $(".pj__img", a).innerHTML = PROY[k].imgs().slice(0, n).map((s, i) => `<img src="${s}" alt="" decoding="async" class="${i ? "" : "on"}">`).join(""); };
const fillAll = () => { $$(".elige .pj").forEach((a) => fill(a, a.dataset.ir)); if (view !== "inicio") { fillSig(); fillPh(view); } };
const fillPh = (k) => { const b = $(`.ph[data-v="${k}"] .ph__img`), s = PROY[k].imgs()[0]; if (b.dataset.s !== s) { b.dataset.s = s; b.innerHTML = `<img src="${s}" alt="" decoding="async">`; } };   // la portada del proyecto es la misma imagen en la que acaba de crecer el panel
function fillSig() { const ks = Object.keys(PROY), k = ks[(ks.indexOf(view) + 1) % ks.length], a = $(".pj", sig); fill(a, k, 1); $("strong", a).textContent = PROY[k].name; }
const toImg = (a, i) => { const l = $$("img", a), n = l[i % l.length]; l.forEach((m) => { m.classList.toggle("prev", m.classList.contains("on") && m !== n); m.classList.toggle("on", m === n); }); };
/* cada panel enseña su proyecto por dentro: al pasar por encima; en pantallas táctiles, una pasada al llegar */
function pasa(a, once) { clearInterval(a._t); if (reduced) return; let i = 0; const n = $$("img", a).length, step = () => { toImg(a, ++i); if (once && i >= n) clearInterval(a._t); }; a._t = setInterval(step, 1500); }
$$(".elige .pj").forEach((a) => {
  a.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse") return; if (obras[a.dataset.ir]) obras[a.dataset.ir].carga(8); pasa(a); });
  a.addEventListener("pointerleave", () => { clearInterval(a._t); if (!elige.classList.contains("going")) toImg(a, 0); });
});
elige.addEventListener("pointermove", (e) => { if (reduced || e.pointerType !== "mouse") return; elige.style.setProperty("--mx", (e.clientX / innerWidth - 0.5).toFixed(3)); elige.style.setProperty("--my", (e.clientY / innerHeight - 0.5).toFixed(3)); });

function show(v, top = 0) {   // cambia de mundo: solo existe en la página lo que pertenece a esa vista
  closeSheet(); paraGlide(); view = v; document.body.dataset.view = v;
  $$("[data-v]").forEach((e) => (e.hidden = !e.dataset.v.split(" ").includes(v)));
  document.title = v === "inicio" ? TITLE : `${PROY[v].name} · Noa Giménez Sevillano`;
  const miga = $(".top__miga"); miga.hidden = v === "inicio"; if (v !== "inicio") { fillSig(); fillPh(v); $("b", miga).textContent = PROY[v].name; }
  const c = obras[v]; if (c) { c.carga(); c.medida(); c.coloca(); }
  scrollTo(0, typeof top === "function" ? top() : top); if (c) c.salta();
}
let moving = false;
async function enter(a) {     // el panel crece hasta llenar la pantalla y se convierte en el proyecto
  if (moving) return; moving = true; const k = a.dataset.ir, box = a.closest(".elige, .sig"); clearInterval(a._t); toImg(a, 0); if (obras[k]) obras[k].carga();
  box.classList.add("going"); a.classList.add("go"); const top = scrollY + box.getBoundingClientRect().top + (box === elige ? vh : 0); if (Math.abs(top - scrollY) > 2) glideTo(top);
  await Promise.all([wait(950), $("img", a).decode().catch(() => {}), obras[k] ? Promise.race([obras[k].carga(8), wait(4000)]) : 0]);
  fillPh(k); empuja(PROY[k].hash); show(k);
  box.classList.remove("going"); a.classList.remove("go"); moving = false;
  const h = $(`.ph[data-v="${k}"] h2`); h.tabIndex = -1; h.focus({ preventScroll: true });
}
function back() {             // vuelta a la elección: la imagen del proyecto se recoge en su panel
  const from = view; show("inicio", () => vh); elige.classList.add("is-in"); const a = $(`.elige .pj[data-ir="${from}"]`); if (!a || reduced) return;
  toImg(a, 0); elige.classList.add("going", "quieto"); a.classList.add("go"); void a.offsetWidth; elige.classList.remove("quieto"); requestAnimationFrame(() => { elige.classList.remove("going"); a.classList.remove("go"); }); a.focus({ preventScroll: true });
}
function go(hash, push = true, y) {   // y: altura guardada al volver atrás o recargar
  const m3 = /^(#[\w-]+)-3d$/.exec(hash), q3 = m3 && Object.keys(PROY).find((k) => PROY[k].hash === m3[1]); if (q3) { history.replaceState(null, "", m3[1]); show(q3); return obras[q3] && entra3D({ dataset: { mundo: q3 }, hasAttribute: () => false }); }   // enlace directo: #cocina-3d
  const topOf = (id) => () => scrollY + $(id).getBoundingClientRect().top, p = Object.keys(PROY).find((k) => PROY[k].hash === hash), el = /^#[\w-]+$/.test(hash) && $(hash);
  if (push && location.hash !== hash) empuja(hash || location.pathname);
  if (hash === "#proyectos" || hash === "#trabajos") return view === "inicio" ? glideTo(y ?? vh) : back();
  if (p) return show(p, y || 0);
  if (el) { const v = (el.closest("[data-v]") || el).dataset.v; if (v && !v.split(" ").includes(view)) return show(v.split(" ")[0], topOf(hash)); const y = topOf(hash)(); return Math.abs(y - scrollY) > vh * 3 ? scrollTo(0, y) : glideTo(y); }   // cualquier ancla: si es de otra vista, se cambia de vista
  if (view !== "inicio") y > vh * 0.6 && y < vh * 1.5 ? back() : show("inicio", y || 0); else y ? scrollTo(0, y) : glideTo(0);
}
history.scrollRestoration = "manual"; addEventListener("popstate", (e) => { if (ignora) { ignora = false; return; } if (capa) { const c = capa; capa = null; return c.cierra(); } go(location.hash, false, e.state && e.state.y); });
addEventListener("pagehide", apunta);

/* ---------- los modelos en 3D (mundo.js): se descargan solo al entrar; desde el recorrido se entra en la misma fase que se está viendo ---------- */
const css3D = () => { if ($("#css-mundo")) return Promise.resolve(); const l = document.createElement("link"); l.id = "css-mundo"; l.rel = "stylesheet"; l.href = "mundo.css?v=1"; const ok = new Promise((r) => { l.onload = l.onerror = r; }); document.head.append(l); return ok; }, trae3D = () => Promise.all([import("./mundo.js?v=1"), css3D()]);
["pointerover", "focusin"].forEach((t) => document.addEventListener(t, (e) => { if (e.target.closest && e.target.closest("[data-mundo]")) trae3D().catch(() => {}); }, { passive: true }));   // con el cursor encima ya se va trayendo el motor
async function entra3D(b) {   // data-aqui: en la misma fase, hora y planta que se está viendo · data-sala y data-pieza: delante de esa estancia o pieza
  if (b.dataset.va) return; b.dataset.va = 1; const q = b.dataset.mundo, f = Math.round(obras[q].cur), op = { sala: b.dataset.sala, pieza: b.dataset.pieza };
  if (b.hasAttribute("data-aqui")) { if (q === "cocina") { op.fase = Math.min(f, 5); if (f > 5) op.hora = f === 6 ? 19.3 : 21.6; } else { op.fase = f > 6 ? 8 : f; if (f > 7) op.sala = f === 8 ? "distribuidor" : "salon"; const l = $(".cine--casa .luz input").value; if (f > 7 && l > 25) op.hora = l > 75 ? 21.6 : 19.6; } }
  try { const [{ abreMundo }] = await trae3D(); const d = $("dialog[open]"); if (d) d.close(); closeSheet(); paraGlide(); document.body.classList.add("en-3d"); const y = scrollY, fuera = () => $(".mundo [data-m=salir]").click();
    abreMundo(q, { ...op, alSalir: () => { document.body.classList.remove("en-3d"); if (scrollY !== y) scrollTo(0, y); finCapa("3d"); b.focus && b.focus({ preventScroll: true }); } }); abreCapa("3d", fuera, `${PROY[q].hash}-3d`);
  } catch (e) { console.error(e); } finally { delete b.dataset.va; }
}

/* ---------- eventos ---------- */
document.addEventListener("click", (e) => {
  const t = e.target;
  const ln = t.closest('a[href^="#"]'); if (ln && !ln.hasAttribute("data-home") && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); return ln.matches(".pj") ? enter(ln) : go(ln.hash, !ln.hasAttribute("data-baja")); }
  if (t.closest("[data-close-sheet]")) return closeSheet();
  const fc = t.closest("[data-ficha]"); if (fc) return abreFicha(fc.closest(".det").dataset.det, fc.dataset.ficha, fc);
  if (t.closest("#sheet-ir")) return irDesdeFicha();
  const st = t.closest("[data-item-step]"); if (st) return otra(+st.dataset.itemStep);
  const mu = t.closest("[data-mundo]"); if (mu) return entra3D(mu);
  const lb = t.closest("[data-libre]"); if (lb) return abre360(lb.dataset.libre, V);
  if (t.closest("#start")) return go("#proyectos");
  const hm = t.closest("[data-home]"); if (hm) { e.preventDefault(); closeSheet(); return go(""); }
  if (t.closest("[data-work]")) return abreWork(0);
  const wb = t.closest("[data-w]"); if (wb) return showWork(+wb.dataset.w);
  if (t.closest("[data-close-work]") || t === work) return work.close();
  if (ficha && !t.closest(".sheet") && !t.closest(".pin")) closeSheet();
});
addEventListener("keydown", (e) => {
  if (document.querySelector("dialog[open]")) return;
  if (e.key === "Escape") return closeSheet();
  if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
  const lado = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (ficha) { if (lado) { e.preventDefault(); otra(lado); } return; }
  if (e.ctrlKey || e.metaKey || e.altKey || view === "inicio") return; const espacio = e.key === " " && !e.target.closest("button, a, [role=button]") ? (e.shiftKey ? -1 : 1) : 0, d = lado || espacio || { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key]; if (!d) return;   // las flechas y el espacio van de parada en parada, de la portada a los detalles; más abajo, la página se mueve como siempre
  const ys = sigL.slice(0, -1).map((p) => p.y()), tope = ys[ys.length - 1], base = glideGoal ?? scrollY; if (base > tope + 4 || (d > 0 && base > tope - 4)) return paraGlide();
  const n = d > 0 ? ys.find((y) => y > base + 4) : ys.filter((y) => y < base - 4).pop(); if (n !== undefined) { e.preventDefault(); glideTo(n, 0, true); }
});

/* ---------- la barra de pasos también se arrastra: la obra avanza y retrocede con el dedo, como un vídeo ---------- */
{ let D = null; const fin = () => { if (!D) return; const d = D; D = null; d.b.classList.remove("tira"); if (d.ya) { const no = (e) => { e.stopPropagation(); e.preventDefault(); }; addEventListener("click", no, { capture: true, once: true }); setTimeout(() => removeEventListener("click", no, true), 60); } };
  document.addEventListener("pointerdown", (e) => { const b = e.target.closest && e.target.closest(".cine__pasos"); if (b && !e.button) D = { b, x: e.clientX, id: e.pointerId }; });
  document.addEventListener("pointermove", (e) => { if (!D || e.pointerId !== D.id) return; if (!D.ya && Math.abs(e.clientX - D.x) < 6) return; if (!D.ya) { D.ya = true; D.b.classList.add("tira"); D.b.setPointerCapture(e.pointerId); D.ys = (obras[view] || secc[view]).paradas.map((f) => f()); } paraGlide(); const r = D.b.getBoundingClientRect(), p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (D.ys.length - 1), i = Math.min(D.ys.length - 2, Math.floor(p)); scrollTo(0, D.ys[i] + (D.ys[i + 1] - D.ys[i]) * (p - i)); });
  ["pointerup", "pointercancel"].forEach((t) => document.addEventListener(t, fin)); }

/* ---------- «Siguiente»: un botón fijo que lleva a la parte siguiente de cada vista ----------
   Paradas: en cada proyecto, portada → cada paso del recorrido → detalles → siguiente proyecto; en el inicio, sobre mí → contacto.
   No secuestra el scroll: solo desliza cuando se pulsa, y la rueda o el dedo lo paran al momento. */
const sigue = $("#sigue"), sigueB = $("b", sigue), sigueR = $(".sigue__r circle", sigue), topDe = (el) => () => scrollY + el.getBoundingClientRect().top;
function paradasVista() {
  const L = [], add = (y, n, paso) => L.push({ y, n, paso });
  if (view === "inicio") { add(() => vh, "Proyectos"); add(topDe($("#sobre-mi")), "Sobre mí"); add(topDe($("#contacto")), "Contacto"); return L; }
  add(topDe($(`.ph[data-v="${view}"]`)), "Portada");
  const r = obras[view] || secc[view]; r.paradas.forEach((f, i) => add(f, r.nombres[i], true));
  add(topDe($(`.det[data-v="${view}"]`)), "Detalles"); add(topDe(sig), "Siguiente proyecto"); return L;
}
let sigL = [], sigVista = "", sigSy = -1, sigTxt = "", sigQuieto = 0, sigNext = null;
function sigueTick(now, sy, ip) {
  if (sigVista !== view) { sigVista = view; sigL = paradasVista(); sigSy = -1; }
  if (Math.abs(sy - sigSy) > 0.5) { sigSy = sy; sigQuieto = now;
    const ys = sigL.map((p) => p.y()), base = glideGoal ?? sy, i = ys.findIndex((y) => y > base + 8), first = ys[0], last = ys[ys.length - 1];
    sigNext = i < 0 ? null : sigL[i]; if (sigNext) sigNext.yy = ys[i];
    const ver = !!sigNext && ip >= 1 && sy > first + vh * 0.5 && !document.body.classList.contains("split");
    sigue.classList.toggle("is-on", ver); sigue.tabIndex = ver ? 0 : -1; sigue.setAttribute("aria-hidden", String(!ver));
    if (sigNext && sigNext.n !== sigTxt) { sigTxt = sigNext.n; sigueB.textContent = sigTxt; sigue.setAttribute("aria-label", `Siguiente: ${sigTxt}`); sigueB.classList.remove("swap"); void sigueB.offsetWidth; sigueB.classList.add("swap"); }
    document.body.classList.toggle("en-detalles", i > 0 && sigL[i - 1].n === "Detalles");
    sigueR.style.strokeDashoffset = (126 * (1 - Math.min(1, Math.max(0, (sy - first) / (last - first || 1))))).toFixed(1);
  }
  sigue.classList.toggle("espera", now - sigQuieto > 4000);   // si nadie se mueve, la flecha invita a seguir
}
sigue.addEventListener("click", () => {
  const ys = sigL.map((p) => p.y()), base = glideGoal ?? scrollY, i = ys.findIndex((y) => y > base + 8); if (i < 0) return;
  sigSy = -1; glideTo(ys[i], 0, !!sigL[i].paso);
});
/* al llegar a los detalles, las tarjetas entran una tras otra */
const ioDet = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); ioDet.unobserve(e.target); } }), { rootMargin: "0px 0px -18% 0px" });
$$(".det").forEach((d) => { $$(".det__list button", d).forEach((b, i) => b.style.setProperty("--i", i)); ioDet.observe(d); });

/* ---------- bucle ---------- */
const darks = $$(".elige, .sig, .enc, .cine, .ph"); let lastT = performance.now();   // lo que deja la cabecera sobre fondo oscuro
function tick(now) {
  if (document.body.classList.contains("en-3d")) { lastT = now; return requestAnimationFrame(tick); }   // debajo del mundo en 3D la página descansa
  const dt = Math.min(0.05, (now - lastT) / 1000), sy = scrollY; lastT = now;
  /* portada: se desvanece y se eleva al empezar a bajar, y debajo esperan los proyectos */
  const ip = view === "inicio" ? Math.min(1, sy / (vh * 0.85)) : 1; intro.style.setProperty("--p", ip.toFixed(3)); intro.style.visibility = ip >= 1 ? "hidden" : "visible";
  if (view === "inicio" && ip > 0.3 && !elige.classList.contains("is-in")) { elige.classList.add("is-in"); if (matchMedia("(hover: none)").matches) $$(".elige .pj").forEach((a, i) => setTimeout(() => pasa(a, true), 1200 + i * 750)); }
  if (view === "inicio" && ip < 0.05) elige.classList.remove("is-in");
  const c = obras[view]; if (c && c.y < c.el.offsetHeight) c.paso(dt);
  sigueTick(now, sy, ip);
  document.body.classList.toggle("on-dark", ip > 0.7 && darks.some((d) => { const r = d.getBoundingClientRect(); return r.top < 40 && r.bottom > 40 && !d.matches(".cine.is-dibujo"); }));
  requestAnimationFrame(tick);
}
window.__camara = () => (obras[view] ? [obras[view].cur, obras[view].goal] : [scrollY]).map((v) => v.toFixed(3)).join();   // para las pruebas
addEventListener("resize", () => { vh = innerHeight; sigSy = -1; let giro = false; Object.entries(obras).forEach(([k, c]) => { const g = c.formato(); giro = giro || g; if (k === view) { if (g) { c.carga(); c.cambio && c.cambio(); } c.medida(); c.coloca(); } }); if (giro) fillAll(); });
fillAll(); requestAnimationFrame(tick);
const y0 = history.state && history.state.y; if (location.hash && location.hash !== "#trabajos" && location.hash !== "#proyectos") go(location.hash, false, y0); else { show("inicio"); if (y0 || location.hash) scrollTo(0, y0 || vh); }
/* con la portada ya a la vista se adelanta la primera pasada de las dos películas */
Promise.all(Object.values(obras).map((c) => c.carga(8).then(() => (bar.style.transform = "scaleX(1)")))).then(() => document.body.classList.add("is-loaded"));
