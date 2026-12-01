/* Proyectos (datos de ejemplo hasta recibir los reales) + detalle en diálogo con hoja arrastrable en móvil */
(function () {
  const PROJECTS = [
    { id: "p1", title: "Reforma de vivienda de 112 m²", type: "Vivienda", year: "2025", area: "112 m²", scope: "Diseño y dirección de obra", desc: "Reforma integral de un piso de los años treinta: nueva distribución, carpinterías a medida y paleta cálida de materiales naturales." },
    { id: "p2", title: "Restaurante de 60 cubiertos", type: "Hostelería", year: "2025", area: "180 m²", scope: "Diseño, obra y estilismo", desc: "Local de 60 cubiertos con cocina vista, barra de piedra y iluminación en capas para servicio de mediodía y noche." },
    { id: "p3", title: "Oficinas para 30 personas", type: "Oficinas", year: "2024", area: "320 m²", scope: "Proyecto de ejecución y obra", desc: "Espacio de trabajo para 30 personas con salas acústicas, zona de comedor y mobiliario modular." },
    { id: "p4", title: "Showroom de textil", type: "Comercio", year: "2024", area: "95 m²", scope: "Diseño y estilismo", desc: "Tienda de textil de hogar con expositores a medida y recorrido pensado para tocar el producto." },
    { id: "p5", title: "Ático con terraza", type: "Vivienda", year: "2023", area: "78 m²", scope: "Diseño y dirección de obra", desc: "Ático con terraza integrada al salón, cocina abierta y almacenamiento oculto en todo el perímetro." },
    { id: "p6", title: "Cafetería de barrio", type: "Hostelería", year: "2023", area: "64 m²", scope: "Diseño y obra", desc: "Cafetería de barrio con barra continua, bancos tapizados y suelo de terrazo restaurado." }
  ];

  const grids = [document.getElementById("projects-a"), document.getElementById("projects-b")];
  const tile = (p) => `
    <button class="tile span-6" type="button" data-id="${p.id}" aria-haspopup="dialog">
      <div class="tile__media" role="img" aria-label="${p.title}: fotografía pendiente"></div>
      <div class="tile__head"><h3>${p.title}</h3><span class="tile__price">${p.type} · ${p.year}</span></div>
    </button>`;
  PROJECTS.slice(0, 4).forEach((p, i) => grids[i < 2 ? 0 : 1].insertAdjacentHTML("beforeend", tile(p)));

  const dlg = document.getElementById("project-dialog");
  const $ = (id) => document.getElementById(id);
  let opener = null;

  function open(p, from) {
    opener = from;
    $("pd-meta").textContent = `${p.type} · ${p.year}`;
    $("pd-title").textContent = p.title;
    $("pd-desc").textContent = p.desc;
    $("pd-facts").innerHTML = [["Superficie", p.area], ["Alcance", p.scope], ["Año", p.year]]
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
    $("pd-gallery").innerHTML = '<div class="pd-ph" role="img" aria-label="Fotografía pendiente"></div>'.repeat(3);
    dlg.showModal();
  }
  document.getElementById("proyectos").addEventListener("click", (e) => {
    const b = e.target.closest(".tile"); if (!b) return;
    open(PROJECTS.find((x) => x.id === b.dataset.id), b);
  });
  $("pd-close").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", () => { dlg.style.transform = ""; opener && opener.focus(); });

  /* Emil: gesto de hoja — sigue el dedo 1:1, fricción hacia arriba, cierra por velocidad de suelta */
  const handle = $("pd-handle");
  let pid = null, startY = 0, dy = 0, samples = [];
  const damp = (v) => (v < 0 ? -Math.sqrt(-v) * 2 : v);
  handle.addEventListener("pointerdown", (e) => {
    if (pid !== null) return;
    pid = e.pointerId; startY = e.clientY; dy = 0; samples = [[performance.now(), e.clientY]];
    handle.setPointerCapture(pid);
    dlg.removeAttribute("data-snapping"); dlg.setAttribute("data-dragging", "");
  });
  handle.addEventListener("pointermove", (e) => {
    if (e.pointerId !== pid) return;
    dy = e.clientY - startY;
    const now = performance.now(); samples.push([now, e.clientY]);
    while (samples.length > 2 && now - samples[0][0] > 100) samples.shift();
    dlg.style.transform = `translateY(${damp(dy)}px)`;
  });
  const end = (e) => {
    if (e.pointerId !== pid) return;
    handle.releasePointerCapture(pid); pid = null; dlg.removeAttribute("data-dragging");
    const now = performance.now(), [t0, y0] = samples[0], [t1, y1] = samples[samples.length - 1];
    const v = now - t1 > 100 ? 0 : (y1 - y0) / Math.max(t1 - t0, 1);
    if (e.type !== "pointercancel" && (dy > dlg.offsetHeight * 0.4 || v > 0.5)) { dlg.close(); dlg.style.transform = ""; }
    else { dlg.setAttribute("data-snapping", ""); dlg.style.transform = ""; dlg.addEventListener("transitionend", () => dlg.removeAttribute("data-snapping"), { once: true }); }
  };
  handle.addEventListener("pointerup", end); handle.addEventListener("pointercancel", end);
})();
