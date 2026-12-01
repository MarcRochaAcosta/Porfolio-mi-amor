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
PROJECTS.forEach((p, i) => {
  const li = el("li", "card reveal");
  li.style.setProperty("--d", `${(i % 3) * 60}ms`);
  li.innerHTML = `
    <button type="button" data-id="${esc(p.id)}" aria-haspopup="dialog">
      <div class="frame">${visual(p, 0, "Foto")}</div>
      <h3>${esc(p.title)}</h3>
      <p class="meta">${esc(p.type)} · ${esc(p.place)} · ${p.year}</p>
    </button>`;
  list.appendChild(li);
});

/* ===== Diálogo de proyecto ===== */
const dlg = $("#project-dialog");
function openProject(id) {
  const p = PROJECTS.find((x) => x.id === id);
  if (!p) return;
  $("#pd-meta").textContent = `${p.type} · ${p.place} · ${p.year}`;
  $("#pd-title").textContent = p.title;
  $("#pd-desc").textContent = p.desc;
  $("#pd-facts").innerHTML = p.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
  $("#pd-gallery").innerHTML = [0, 1, 2].map((i) => visual(p, i, `Foto ${i + 1}`)).join("");
  dlg.showModal();
  dlg.scrollTop = 0;
}
list.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-id]");
  if (b) openProject(b.dataset.id);
});
$("#pd-close").addEventListener("click", () => dlg.close());
dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }); // clic en el fondo

/* ===== Reveal al hacer scroll (una sola vez) ===== */
document.querySelectorAll(".hero .reveal").forEach((n, i) => n.style.setProperty("--d", `${i * 70}ms`));
document.querySelectorAll(".services .reveal").forEach((n, i) => n.style.setProperty("--d", `${i * 60}ms`));
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
}, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
document.querySelectorAll(".reveal").forEach((n) => io.observe(n));

$("#year").textContent = new Date().getFullYear();
