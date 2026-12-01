/* ===== Datos de proyectos (sustituir por los reales) =====
   Para usar fotos reales: añade "images": ["assets/p1-1.jpg", ...] a cada proyecto. */
const PROJECTS = [
  { id: "casa-olivo", title: "Casa Olivo", type: "Vivienda", place: "Ciudad", year: 2025,
    desc: "Reforma integral de una vivienda de 140 m² con foco en la luz natural, la madera y la piedra. Redistribución completa y carpintería a medida.",
    facts: [["Superficie", "140 m²"], ["Plazo de obra", "5 meses"], ["Servicios", "Diseño y dirección de obra"]],
    colors: ["#d8c9b5", "#9d8a73"] },
  { id: "atico-lume", title: "Ático Lume", type: "Vivienda", place: "Ciudad", year: 2025,
    desc: "Ático luminoso con terraza. Paleta cálida, lino y latón envejecido. Iluminación integrada y mobiliario seleccionado pieza a pieza.",
    facts: [["Superficie", "95 m²"], ["Plazo de obra", "3 meses"], ["Servicios", "Diseño, obra y estilismo"]],
    colors: ["#cbb8a0", "#8a7761"] },
  { id: "estudio-nube", title: "Estudio Nube", type: "Oficina", place: "Ciudad", year: 2024,
    desc: "Espacio de trabajo para un estudio creativo: zonas flexibles, acústica cuidada y materiales naturales que invitan a quedarse.",
    facts: [["Superficie", "220 m²"], ["Plazo de obra", "4 meses"], ["Servicios", "Proyecto y dirección de obra"]],
    colors: ["#c4c0b4", "#8b8a7c"] },
  { id: "restaurante-sal", title: "Restaurante Sal", type: "Hostelería", place: "Ciudad", year: 2024,
    desc: "Local de 80 plazas con cocina vista. Atmósfera íntima, barra en travertino y una iluminación pensada para la cena.",
    facts: [["Superficie", "180 m²"], ["Plazo de obra", "6 meses"], ["Servicios", "Diseño integral y obra"]],
    colors: ["#b9a38b", "#7d6650"] },
  { id: "casa-brisa", title: "Casa Brisa", type: "Vivienda", place: "Ciudad", year: 2023,
    desc: "Segunda residencia frente al mar. Materiales resistentes a la sal, tonos arena y grandes aperturas hacia el exterior.",
    facts: [["Superficie", "170 m²"], ["Plazo de obra", "7 meses"], ["Servicios", "Diseño y dirección de obra"]],
    colors: ["#d6cdbd", "#a39683"] },
  { id: "tienda-hilo", title: "Tienda Hilo", type: "Retail", place: "Ciudad", year: 2023,
    desc: "Tienda de moda con mobiliario expositor a medida y un recorrido pensado para descubrir sin prisa.",
    facts: [["Superficie", "65 m²"], ["Plazo de obra", "2 meses"], ["Servicios", "Diseño y obra"]],
    colors: ["#c9b3a3", "#8f7463"] },
];

const $ = (s, el = document) => el.querySelector(s);
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function visual(project, i, label) {
  const src = project.images && project.images[i];
  if (src) return `<img src="${esc(src)}" alt="${esc(project.title)}" loading="lazy">`;
  const [c1, c2] = project.colors;
  return `<div class="ph" style="--c1:${c1};--c2:${c2}" role="img" aria-label="${esc(project.title)} (imagen de ejemplo)"><span>${esc(label)}</span></div>`;
}

/* ===== Render del grid ===== */
const list = $("#projects");
let current = PROJECTS;

function render(projects) {
  current = projects;
  list.innerHTML = "";
  if (!projects.length) {
    list.appendChild(el("li", "empty", "Próximamente: estamos preparando los primeros proyectos."));
    return;
  }
  projects.forEach((p, i) => {
    const li = el("li", "card");
    li.innerHTML = `
      <button type="button" data-i="${i}" aria-haspopup="dialog">
        <div class="frame">${visual(p, 0, "Foto")}</div>
        <h3>${esc(p.title)}</h3>
        <p class="meta">${esc(p.type)} · ${esc(p.place)} · ${esc(p.year)}</p>
      </button>`;
    list.appendChild(li);
  });
}
render(PROJECTS);

/* ===== Diálogo de proyecto ===== */
const dlg = $("#project-dialog");
function openProject(i) {
  const p = current[i];
  if (!p) return;
  $("#pd-meta").textContent = `${p.type} · ${p.place} · ${p.year}`;
  $("#pd-title").textContent = p.title;
  $("#pd-desc").textContent = p.desc;
  $("#pd-facts").innerHTML = (p.facts || []).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
  $("#pd-gallery").innerHTML = [0, 1, 2].map((n) => visual(p, n, `Foto ${n + 1}`)).join("");
  dlg.style.transform = "";
  dlg.showModal();
  dlg.scrollTop = 0;
}
list.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-i]");
  if (b) openProject(+b.dataset.i);
});
$("#pd-close").addEventListener("click", () => dlg.close());
dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }); // clic en el fondo

/* ===== Gesto: arrastrar la hoja hacia abajo para cerrarla (móvil) =====
   Fase de seguimiento: 1:1 con el dedo, escribiendo transform directo (sin variables CSS, sin estado).
   Fase de suelta: transición con la curva de drawer. Cierra por distancia (>40% del alto) O por velocidad de suelta (>0.5 px/ms).
   Resistencia hacia arriba (fricción) en lugar de tope duro. Ignora segundos dedos. */
(function sheetGesture() {
  const handle = $("#pd-handle");
  let pid = null, startY = 0, dy = 0, samples = [];

  const damp = (v) => (v < 0 ? -Math.sqrt(-v) * 2 : v); // fricción hacia arriba

  handle.addEventListener("pointerdown", (e) => {
    if (pid !== null) return; // multitáctil: ignorar dedos extra
    pid = e.pointerId; startY = e.clientY; dy = 0; samples = [[performance.now(), e.clientY]];
    handle.setPointerCapture(pid);
    dlg.removeAttribute("data-snapping");
    dlg.setAttribute("data-dragging", "");
  });
  handle.addEventListener("pointermove", (e) => {
    if (e.pointerId !== pid) return;
    dy = e.clientY - startY;
    const now = performance.now();
    samples.push([now, e.clientY]);
    while (samples.length > 2 && now - samples[0][0] > 100) samples.shift(); // ventana de ~100ms
    dlg.style.transform = `translateY(${damp(dy)}px)`;
  });
  const end = (e) => {
    if (e.pointerId !== pid) return;
    handle.releasePointerCapture(pid); pid = null;
    dlg.removeAttribute("data-dragging");
    // velocidad de suelta (px/ms) en los últimos ~100ms; si el dedo estaba parado, es 0
    const now = performance.now(), [t0, y0] = samples[0], [t1, y1] = samples[samples.length - 1];
    const velocity = now - t1 > 100 ? 0 : (y1 - y0) / Math.max(t1 - t0, 1);
    const far = dy > dlg.offsetHeight * 0.4;
    const flick = velocity > 0.5; // 500 px/s hacia abajo
    if (e.type !== "pointercancel" && (far || flick)) {
      dlg.close();
      dlg.style.transform = ""; // el CSS de cierre lleva la hoja fuera desde donde está
    } else {
      dlg.setAttribute("data-snapping", ""); // vuelta rápida
      dlg.style.transform = "";
      dlg.addEventListener("transitionend", () => dlg.removeAttribute("data-snapping"), { once: true });
    }
  };
  handle.addEventListener("pointerup", end);
  handle.addEventListener("pointercancel", end);
})();

$("#year").textContent = new Date().getFullYear();

/* ===== Solo en local: datos extremos para probar la interfaz (break-ui) =====
   http://localhost:PORT/?stress=full | empty | one | many   — nunca se carga en producción. */
if (["localhost", "127.0.0.1"].includes(location.hostname)) {
  const mode = new URLSearchParams(location.search).get("stress");
  if (mode) import("./dev/stress.js").then((m) => render(m.stressData(mode)));
}
