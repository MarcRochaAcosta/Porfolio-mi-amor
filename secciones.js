/* Secciones de después del recorrido: proyecto 01, obra por fases, casa sin techo, acabados de cocina y encargo.
   Todo son imágenes ya renderizadas (assets/obra, maqueta, cocina y casa), con versión vertical propia en v/. */
import { ACABADOS, maquetaPose } from "./recorrido.js?v=4";
import { HOUSE } from "./plano.js?v=7";
import { abreCasa } from "./casa360.js?v=1";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };
const MAIL = "hola@nombre-apellido.example";

export function initSecciones({ V, project, reduced }) {
  const portrait = matchMedia("(max-aspect-ratio: 1/1)"), src = (dir, name) => `assets/${dir}/${portrait.matches ? "v/" : ""}${name}.webp${V}`;

  /* progreso 0–1 de una sección anclada; solo se calcula mientras está a la vista */
  const pinned = [], live = new Set(); let raf = 0, antes = 0;
  const loop = (n) => { const k = 1 - Math.exp(-Math.min(0.1, (n - antes) / 1000) * 10); antes = n; raf = 0; live.forEach((s) => { const r = s.el.getBoundingClientRect(), g = clamp(-r.top / (r.height - innerHeight)); s.p = s.p === undefined || reduced ? g : s.p + (g - s.p) * k; if (Math.abs(g - s.p) < 0.0004) s.p = g; s.draw(s.p); }); if (live.size) raf = requestAnimationFrame(loop); };
  const io = new IntersectionObserver((es) => { es.forEach((e) => { const s = pinned.find((x) => x.el === e.target); if (e.isIntersecting) live.add(s); else { live.delete(s); s.p = undefined; } }); if (live.size && !raf) raf = requestAnimationFrame(loop); });
  const pin = (el, draw) => { pinned.push({ el, draw }); io.observe(el); };
  const near = (el, fn) => { const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); fn(); } }, { rootMargin: "150% 0px" }); o.observe(el); };
  const swap = (box, h, p) => { $("h3", box).textContent = h; $("p", box).textContent = p; [$("h3", box), $("p", box)].forEach((n) => { n.classList.remove("swap"); void n.offsetWidth; n.classList.add("swap"); }); };

  /* ---------- proyecto 01: la planta es el mapa; cada render se abre desde el punto en que está hecho ----------
     Los renders miden 990 px: se enseñan a ese tamaño como mucho, para que se vean nítidos. */
  const p1 = $(".p1"), marco = $(".p1__renders"), hoja = $(".hoja--planta"), rs = $$(".p1__renders img"), cap = $(".p1__cap"), mapa = $(".hoja--planta svg");
  const P1 = [["Barra curva", "Madera, piedra verde y una tira de luz que dibuja la curva.", 706, 250, -86], ["Mesa central", "Una mesa redonda con jardinera ordena la sala.", 338, 418, 40], ["Banquetas", "Tapizado verde, mesas de mármol y apliques de madera.", 660, 470, 14]]; let k1 = -1, entra = 0;
  mapa.innerHTML = P1.map(([n, , x, y, r], i) => `<g class="vista" data-vista="${i}" tabindex="0" role="button" aria-label="Ver ${n.toLowerCase()}" transform="translate(${x} ${y}) rotate(${r})"><path d="M0 0L-62 -120A135 135 0 0 1 62 -120Z"/><circle r="26" class="toque"/><circle r="11"/></g>`).join("");
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const medidas = () => { const W = p1.clientWidth, H = innerHeight, m = Math.max(20, Math.min(60, W * 0.04));
    if (W < 821) { const w = W - 2 * m, h = Math.min(H * 0.36, w * 0.8); return { mini: [m, H - m - w * 0.36, w * 0.62, w * 0.35], gran: [0, 70, W, h + 10], hg: [m, H * 0.4, w], hm: [m, 70 + h + 26, Math.min(w, H * 0.4)], cap: [m, 70 + h + 26 + Math.min(w, H * 0.4) * 0.66 + 22, w] }; }
    const col = Math.max(300, Math.min(470, W * 0.27)), gw = Math.min(990, W - 2 * m - col - 48, (H - 190) * 1.78), x0 = Math.max(m, (W - gw - 48 - col) / 2), gy = Math.max(96, (H - gw / 1.78) / 2 + 20); return { mini: [m, H * 0.93 - W * 0.14, W * 0.25, W * 0.14], gran: [x0, gy, gw, gw / 1.78], hg: [W * 0.95 - Math.min(W * 0.44, H * 0.95), H * 0.15, Math.min(W * 0.44, H * 0.95)], hm: [x0 + gw + 48, gy, col], cap: [x0 + gw + 48, gy + col * 0.66 + 34, col] }; };
  const pon = (el, r) => { el.style.left = r[0].toFixed(1) + "px"; el.style.top = r[1].toFixed(1) + "px"; el.style.width = r[2].toFixed(1) + "px"; if (r[3]) el.style.height = r[3].toFixed(1) + "px"; };
  pin(p1, (p) => { const open = ramp(p, 0.1, 0.34), w2 = ramp(p, 0.5, 0.6), w3 = ramp(p, 0.76, 0.86), M = medidas(), st = p1.style; st.setProperty("--in", ramp(p, 0, 0.2).toFixed(4)); st.setProperty("--open", open.toFixed(4)); st.setProperty("--cap", ramp(p, 0.3, 0.38).toFixed(3)); p1.classList.toggle("is-open", open > 0.9);
    pon(marco, mix(mix(M.mini, M.gran, open), [0, 0, p1.clientWidth, innerHeight], entra)); marco.style.borderRadius = `${14 * (1 - entra)}px`; pon(hoja, mix(M.hg, M.hm, open)); pon(cap, M.cap);
    [1, w2, w3].forEach((w, i) => { rs[i].style.setProperty("--w", w.toFixed(4)); rs[i].style.visibility = w > 0 ? "visible" : "hidden"; });
    const k = w3 > 0.5 ? 2 : w2 > 0.5 ? 1 : 0; if (k !== k1) { k1 = k; swap(cap, ...P1[k]); $$(".vista", mapa).forEach((g, i) => (i === k ? g.setAttribute("aria-current", "true") : g.removeAttribute("aria-current"))); } });
  const irVista = (g) => { const r = p1.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * [0.42, 0.68, 0.96][+g.dataset.vista], behavior: reduced ? "auto" : "smooth" }); };
  mapa.addEventListener("click", (e) => { const g = e.target.closest(".vista"); if (g) irVista(g); }); mapa.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); irVista(e.target); } });

  /* al entrar desde la elección, el render a pantalla completa se posa en la mesa de trabajo */
  const entraP1 = () => { if (reduced) return; entra = 1; const t0 = performance.now() + 250, step = (n) => { const t = clamp((n - t0) / 1300); entra = 1 - (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); if (t < 1) requestAnimationFrame(step); else entra = 0; }; pon(marco, [0, 0, p1.clientWidth, innerHeight]); requestAnimationFrame(step); };

  /* ---------- obra: misma cámara, siete fases; cada una entra con una cortina en la dirección en que se construye ---------- */
  const FASES = [["El dibujo", "Todo empieza a línea: medidas, pasos y vistas.", 0], ["La obra en bruto", "Ladrillo y hormigón. Aquí se comprueba el replanteo.", 0], ["Paredes y vigas", "Yeso, carpinterías y madera en el techo.", 0], ["El suelo", "Tablas de roble, de la ventana hacia dentro.", 90], ["Las piezas", "Entra el mobiliario fijo y las mesas.", 90], ["Lo que se toca", "Tapicerías, alfombra, visillos y plantas.", 90], ["La luz", "Cae la tarde y se enciende la casa.", 180]];
  const obra = $(".obra"), film = $(".obra__film"), ocap = $(".obra__cap"), ost = $(".obra__steps"), n = FASES.length; let ko = -1, im = [];
  ost.innerHTML = FASES.map(([t], i) => `<li><button type="button" data-fase="${i}" aria-label="${t}"><i></i></button></li>`).join("");
  const loadObra = () => { film.innerHTML = FASES.map((f, i) => `<img src="${src("obra", "o" + i)}" alt="" decoding="async" style="--a:${f[2]}deg">`).join(""); im = $$("img", film); };
  near(obra, loadObra);
  pin(obra, (p) => { if (!im.length) return; const x = p * (n - 1) * 1.02, i = Math.min(n - 1, Math.floor(x)), w = i < n - 1 ? ramp(x - i, 0.35, 0.95) : 0;
    im.forEach((m, j) => { const on = j === i || (j === i + 1 && w > 0); m.classList.toggle("on", on); m.classList.toggle("wipe", j === i + 1 && w < 1); if (j === i + 1) m.style.setProperty("--w", w.toFixed(4)); });
    obra.style.setProperty("--t", (1 - ramp(x, 0.3, 0.6)).toFixed(3)); const k = w > 0.5 ? i + 1 : i;
    if (k !== ko) { ko = k; swap(ocap, FASES[k][0], FASES[k][1]); obra.classList.toggle("is-paper", k === 0); $$("button", ost).forEach((b, j) => { b.setAttribute("aria-current", j === k ? "step" : "false"); b.classList.toggle("done", j < k); }); } });
  ost.addEventListener("click", (e) => { const b = e.target.closest("[data-fase]"); if (!b) return; const r = obra.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * ((+b.dataset.fase + 0.12) / ((n - 1) * 1.02)), behavior: reduced ? "auto" : "smooth" }); });

  /* ---------- casa sin techo ---------- */
  const st = $(".maq__stage"), box = $(".maq__imgs"), dots = $(".maq__dots"), luz = $(".luz input"), LUZ = ["day", "set", "night"]; let lv = "g", t = 0, ready = false;
  const level = () => HOUSE.levels.find((l) => l.id === lv), nightA = () => clamp(t * 2 - 1);
  const light = () => { const [a, b, c] = $$("img", box); if (!a) return; a.style.opacity = 1; b.style.opacity = clamp(t * 2); c.style.opacity = nightA(); luz.setAttribute("aria-valuetext", t < 0.25 ? "Día" : t < 0.75 ? "Atardecer" : "Noche"); };
  function buildMaq() { box.innerHTML = LUZ.map((l) => `<img src="${src("maqueta", `${lv}-${l}`)}" alt="" decoding="async">`).join(""); light();
    const ar = portrait.matches ? 2 / 3 : 16 / 9, pose = maquetaPose(lv, portrait.matches), y = lv === "u" ? 2.8 : 0;
    dots.innerHTML = level().rooms.filter((r) => r.id !== "vestidor").map((r) => { const q = project(pose, [(r.x + r.w / 2) / 50, y + 0.4, (r.y + r.h / 2) / 50], ar); return `<button type="button" class="dot" data-room="${r.id}" data-x="${q[0]}" data-y="${q[1]}" aria-label="Entrar en ${r.name.toLowerCase()}"><i></i><span>${r.name}</span></button>`; }).join(""); place(); }
  function place() { const W = st.clientWidth, H = st.clientHeight, ar = portrait.matches ? 2 / 3 : 16 / 9, w = Math.max(W, H * ar), h = w / ar; $$(".dot", dots).forEach((d) => { d.style.left = `${(W - w) / 2 + d.dataset.x * w}px`; d.style.top = `${(H - h) / 2 + d.dataset.y * h}px`; }); }
  near(st, () => { ready = true; buildMaq(); }); new ResizeObserver(place).observe(st);
  luz.addEventListener("input", () => { t = luz.value / 100; light(); });
  $(".seg").addEventListener("click", (e) => { const b = e.target.closest("[data-lv]"); if (!b || b.dataset.lv === lv) return; lv = b.dataset.lv; $$(".seg button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); st.classList.add("swap-lv");
    Promise.all([new Promise((r) => setTimeout(r, reduced ? 0 : 300)), ...LUZ.map((l) => { const i = new Image(); i.src = src("maqueta", `${lv}-${l}`); return i.decode().catch(() => {}); })]).then(() => { buildMaq(); st.classList.remove("swap-lv"); }); });
  /* al tocar una estancia se entra en ella (360°) con la hora elegida en el regulador */
  dots.addEventListener("click", (e) => { const d = e.target.closest("[data-room]"); if (d) abreCasa(d.dataset.room, V, t > 0.5); });

  /* ---------- cocina en tres acabados ---------- */
  const cb = $(".coc__img"), op = $(".coc__op"); let acab = "roble";
  op.innerHTML = Object.entries(ACABADOS).map(([k, a]) => `<button type="button" data-acab="${k}" aria-pressed="${k === acab}"><i aria-hidden="true">${a.tones.map((c) => `<b style="background:${c}"></b>`).join("")}</i><strong>${a.name}</strong><small><span>${a.text}</span></small></button>`).join("");
  const kimg = (k) => { const i = new Image(); i.alt = `Cocina en ${ACABADOS[k].name.toLowerCase()}`; i.src = src("cocina", k); return i; };
  near(cb, () => { cb.append(kimg(acab)); Object.keys(ACABADOS).forEach(kimg); });
  op.addEventListener("click", async (e) => { const b = e.target.closest("[data-acab]"); if (!b || b.dataset.acab === acab) return; const k = (acab = b.dataset.acab); $$("button", op).forEach((x) => x.setAttribute("aria-pressed", String(x === b))); const i = kimg(k); await i.decode().catch(() => {}); if (acab !== k) return; i.className = "in"; cb.append(i); const old = $$("img", cb).slice(0, -1); i.addEventListener("animationend", () => old.forEach((o) => o.remove()), { once: true }); });

  /* ---------- encargo: una pregunta cada vez; al final abre el correo ya escrito (no se envía ni se guarda nada en la web) ---------- */
  const form = $(".enc__form"), Q = [["espacio", "¿Qué espacio es?", "radio", ["Una vivienda", "Un local", "Una oficina", "Otro"]], ["punto", "¿En qué punto está?", "radio", ["Es solo una idea", "Tengo planos", "Ya está en obra"]], ["ayuda", "¿En qué te ayudo?", "checkbox", ["Distribución", "Materiales", "Iluminación", "Renders", "Dirección de obra"]]], A = { ayuda: [] }; let q = 0;
  function ask(focus) { const last = q === Q.length, [k, title, type, ops] = Q[q] || [];
    form.innerHTML = `<fieldset class="enc__q swap"><legend tabindex="-1">${last ? "Cuéntamelo con tus palabras" : title}</legend>${last ? `<label class="enc__f">Tu nombre<input name="nombre" autocomplete="name"></label><label class="enc__f">Tu espacio<textarea name="texto" rows="4"></textarea></label>` : `<div class="enc__ops">${ops.map((o) => `<label><input type="${type}" name="${k}" value="${o}" ${[].concat(A[k] || []).includes(o) ? "checked" : ""}><span>${o}</span></label>`).join("")}</div>`}
      <div class="enc__nav">${q ? `<button type="button" class="btn btn--line" data-q="-1">Atrás</button>` : ""}<button type="${last ? "submit" : "button"}" class="btn" ${last ? "" : 'data-q="1"'}>${last ? "Abrir el correo" : "Seguir"}</button><span>${q + 1} de ${Q.length + 1}</span></div></fieldset>`;
    if (last) ["nombre", "texto"].forEach((f) => (form[f].value = A[f] || "")); sync(); if (focus) $("legend", form).focus({ preventScroll: true }); }
  const sync = () => { const b = $('[data-q="1"]', form); if (b) b.disabled = ![].concat(A[Q[q][0]] || []).length; };
  form.addEventListener("input", (e) => { const i = e.target; if (i.type === "checkbox") A[i.name] = $$(`[name=${i.name}]:checked`, form).map((x) => x.value); else A[i.name] = i.value; sync(); });
  form.addEventListener("click", (e) => { const b = e.target.closest("[data-q]"); if (b) { q += +b.dataset.q; ask(true); } });
  form.addEventListener("submit", (e) => { e.preventDefault(); if (q < Q.length) { if ([].concat(A[Q[q][0]] || []).length) { q++; ask(true); } return; }
    location.href = `mailto:${MAIL}?subject=${encodeURIComponent(`Proyecto: ${A.espacio.toLowerCase()}`)}&body=${encodeURIComponent(`Hola, Noa:\n\nEspacio: ${A.espacio}\nMomento: ${A.punto}\nNecesito: ${A.ayuda.join(", ")}\n\n${A.texto || ""}\n\n${A.nombre || ""}`)}`; });
  ask();

  portrait.addEventListener("change", () => { if (im.length) loadObra(); if (ready) buildMaq(); $$("img", cb).forEach((i) => i.remove()); cb.append(kimg(acab)); });
  return { entraP1 };
}
