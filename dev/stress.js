// Solo desarrollo. Datos realistas en su peor caso, para ver qué rompe la interfaz.
const base = {
  type: "Rehabilitación integral", place: "Sant Cugat del Vallès (Barcelona)", year: 2025,
  colors: ["#d8c9b5", "#9d8a73"],
  desc: "Reforma integral de una vivienda unifamiliar de 1962 con protección patrimonial parcial. Se mantuvo la estructura original de bóveda catalana, se redistribuyó la planta baja para abrir la cocina al jardín y se diseñó carpintería a medida en roble macizo para toda la vivienda, incluyendo armarios empotrados, escalera y barandilla. La dirección de obra coordinó a catorce gremios durante nueve meses, con visitas semanales y reuniones quincenales con la propiedad.",
  facts: [
    ["Superficie construida total", "1.284,50 m²"],
    ["Plazo de obra", "9 meses (de enero a septiembre)"],
    ["Servicios", "Proyecto básico y de ejecución, dirección de obra, estilismo e interiorismo llave en mano"],
  ],
};
const T = [
  "Rehabilitación integral de vivienda unifamiliar protegida en el Ensanche de Sant Cugat",
  "Jo",
  "Ático Lume",
  "Restaurante & Bar «Sal i Pebre» — Cocina de mercado",
  "Casa Wiśniewska-Kowalczyk",
  "Oficinas Northwind Industries Holdings (sede central y showroom)",
];
export function stressData(mode) {
  if (mode === "empty") return [];
  const mk = (title, i) => ({ ...base, id: "s" + i, title, ...(i % 2 ? { type: "Oficina", place: "Ciudad", year: 2024 } : {}), ...(i === 1 ? { desc: "Corta.", facts: [] } : {}) });
  if (mode === "one") return [mk(T[0], 0)];
  if (mode === "many") return Array.from({ length: 60 }, (_, i) => mk(T[i % T.length], i));
  return T.map(mk);
}
