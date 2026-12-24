/* Contacto: una pregunta cada vez; al final abre el correo ya escrito (la web no envía ni guarda nada).
   Mientras MAIL esté vacío, la sección y su enlace no se enseñan: al poner el correo de Noa aparecen solos. */
export const MAIL = "";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function initContacto() {
  if (!MAIL) return false; $("#contacto").hidden = false; $(".top__cta").hidden = false; const a = $(".enc__alt a"); a.href = `mailto:${MAIL}`; a.textContent = MAIL;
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
  ask(); return true;
}
