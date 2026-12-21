/* Proyecto 01 (material real) y contacto. */

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };
const MAIL = "hola@nombre-apellido.example";

export function initSecciones({ reduced, glideTo }) {
  /* progreso 0–1 de una sección anclada; solo se calcula mientras está a la vista */
  const pinned = [], live = new Set(); let raf = 0, antes = 0;
  const loop = (n) => { const k = 1 - Math.exp(-Math.min(0.1, (n - antes) / 1000) * 10); antes = n; raf = 0; live.forEach((s) => { const r = s.el.getBoundingClientRect(), g = clamp(-r.top / (r.height - innerHeight)); s.p = s.p === undefined || reduced ? g : s.p + (g - s.p) * k; if (Math.abs(g - s.p) < 0.0004) s.p = g; s.draw(s.p); }); if (live.size) raf = requestAnimationFrame(loop); };
  const io = new IntersectionObserver((es) => { es.forEach((e) => { const s = pinned.find((x) => x.el === e.target); if (e.isIntersecting) live.add(s); else { live.delete(s); s.p = undefined; } }); if (live.size && !raf) raf = requestAnimationFrame(loop); });
  const pin = (el, draw) => { pinned.push({ el, draw }); io.observe(el); };
  const swap = (box, n, h, p) => { [[".cine__n", n], ["h3", h], ["h3 + p", p]].forEach(([q, t]) => { const e = $(q, box); e.textContent = t; e.classList.remove("swap"); void e.offsetWidth; e.classList.add("swap"); }); };

  /* ---------- proyecto 01: la planta es el mapa; cada render se abre desde el punto en que está hecho ----------
     Los renders miden 990 px: se enseñan a ese tamaño como mucho, para que se vean nítidos. */
  const p1 = $(".p1"), marco = $(".p1__renders"), hoja = $(".hoja--planta"), rs = $$(".p1__renders img"), cap = $(".p1__cap"), mapa = $(".hoja--planta svg"), bar = $(".p1__pasos");
  const P1 = [["Barra curva", "Madera, piedra verde y una tira de luz que dibuja la curva.", 706, 250, -86], ["Mesa central", "Una mesa redonda con jardinera ordena la sala.", 338, 418, 40], ["Banquetas", "Tapizado verde, mesas de mármol y apliques de madera.", 660, 470, 14]]; let k1 = -1;
  bar.innerHTML = `<i></i>` + P1.map(([n], i) => `<button type="button" data-vista="${i}" style="--x:${i * 50}%"><span>${n}</span></button>`).join("");   // la misma barra de pasos que las otras obras
  mapa.innerHTML = P1.map(([n, , x, y, r], i) => `<g class="vista" data-vista="${i}" tabindex="0" role="button" aria-label="Ver ${n.toLowerCase()}" transform="translate(${x} ${y}) rotate(${r})"><path d="M0 0L-62 -120A135 135 0 0 1 62 -120Z"/><circle r="26" class="toque"/><circle r="11"/></g>`).join("");
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const medidas = () => { const W = p1.clientWidth, H = innerHeight, m = Math.max(20, Math.min(60, W * 0.04));
    if (W < 821) { const w = W - 2 * m, h = Math.min(H * 0.36, w * 0.8); return { mini: [m, H - m - w * 0.36, w * 0.62, w * 0.35], gran: [0, 70, W, h + 10], hg: [m, H * 0.4, w], hm: [m, 70 + h + 26, Math.min(w, H * 0.4)], cap: [m, 70 + h + 26 + Math.min(w, H * 0.4) * 0.66 + 22, w] }; }
    const col = Math.max(300, Math.min(470, W * 0.27)), gw = Math.min(990, W - 2 * m - col - 48, (H - 230) * 1.78), x0 = Math.max(m, (W - gw - 48 - col) / 2), gy = Math.max(96, (H - gw / 1.78) / 2); return { mini: [m, H * 0.93 - W * 0.14, W * 0.25, W * 0.14], gran: [x0, gy, gw, gw / 1.78], hg: [W * 0.95 - Math.min(W * 0.44, H * 0.95), H * 0.15, Math.min(W * 0.44, H * 0.95)], hm: [x0 + gw + 48, gy, col], cap: [x0 + gw + 48, gy + col * 0.66 + 34, col] }; };
  const pon = (el, r) => { el.style.left = r[0].toFixed(1) + "px"; el.style.top = r[1].toFixed(1) + "px"; el.style.width = r[2].toFixed(1) + "px"; if (r[3]) el.style.height = r[3].toFixed(1) + "px"; };
  pin(p1, (p) => { const open = ramp(p, 0.1, 0.34), w2 = ramp(p, 0.5, 0.6), w3 = ramp(p, 0.76, 0.86), M = medidas(), st = p1.style; st.setProperty("--in", ramp(p, 0, 0.2).toFixed(4)); st.setProperty("--open", open.toFixed(4)); st.setProperty("--cap", ramp(p, 0.3, 0.38).toFixed(3)); p1.classList.toggle("is-open", open > 0.9);
    pon(marco, mix(M.mini, M.gran, open)); pon(hoja, mix(M.hg, M.hm, open)); pon(cap, M.cap); $("i", bar).style.transform = `scaleX(${clamp((p - 0.34) / 0.6).toFixed(4)})`;
    [1, w2, w3].forEach((w, i) => { rs[i].style.setProperty("--w", w.toFixed(4)); rs[i].style.visibility = w > 0 ? "visible" : "hidden"; });
    const k = w3 > 0.5 ? 2 : w2 > 0.5 ? 1 : 0; if (k !== k1) { k1 = k; swap(cap, `${String(k + 1).padStart(2, "0")} / 03`, P1[k][0], P1[k][1]); $$(".vista", mapa).forEach((g, i) => (i === k ? g.setAttribute("aria-current", "true") : g.removeAttribute("aria-current"))); $$("button", bar).forEach((b, i) => b.setAttribute("aria-current", i === k ? "step" : "false")); } });
  const paradasP1 = [0.42, 0.68, 0.96].map((k) => () => scrollY + p1.getBoundingClientRect().top + (p1.offsetHeight - innerHeight) * k);   // dónde se ve cada render entero
  const irVista = (g) => glideTo(paradasP1[+g.dataset.vista](), 1400);
  mapa.addEventListener("click", (e) => { const g = e.target.closest(".vista"); if (g) irVista(g); }); bar.addEventListener("click", (e) => { const b = e.target.closest("[data-vista]"); if (b) irVista(b); }); mapa.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); irVista(e.target); } });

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

  return { p1: { paradas: paradasP1, nombres: P1.map(([n]) => n) } };
}
