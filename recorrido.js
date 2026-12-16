/* Recorrido de la Casa Ejemplo: camino de cámara (metros), paradas y elementos pulsables.
   Lo usan el render fuera de línea (dev/recorrido.html → fotogramas) y la web (reproducción con el scroll). */

/* puntos clave: p = posición de cámara, t = punto al que mira, f = fov vertical; stop = parada con nombre */
export const KEYS = [
  { p: [-9.8, 1.75, 11.0], t: [2.0, 2.0, 5.4], f: 46, stop: "jardin" },
  { p: [-4.8, 1.62, 6.9], t: [0.6, 1.45, 6.0], f: 50 },
  { p: [-1.3, 1.58, 6.02], t: [2.0, 1.45, 6.0], f: 54 },
  { p: [1.05, 1.55, 5.2], t: [2.6, 1.3, 7.4], f: 60, stop: "entrada" },
  { p: [2.9, 1.55, 6.2], t: [6.5, 1.35, 6.8], f: 58 },
  { p: [4.3, 1.55, 6.3], t: [9.6, 0.95, 8.3], f: 60, stop: "salon" },
  { p: [5.5, 1.55, 5.9], t: [6.4, 1.15, 2.0], f: 60 },
  { p: [5.9, 1.58, 5.3], t: [7.0, 1.05, 1.6], f: 58, stop: "cocina" },
  { p: [8.2, 1.55, 6.95], t: [12.5, 1.3, 7.0], f: 58 },
  { p: [11.4, 1.55, 7.1], t: [13.8, 1.2, 4.0], f: 60 },
  { p: [14.1, 1.6, 8.7], t: [11.6, 0.95, 3.6], f: 60, stop: "terraza" },
  { p: [17.0, 6.5, 13.5], t: [9.0, 1.6, 5.4], f: 48 },
  { p: [19.0, 13.5, 15.5], t: [7.4, 2.4, 4.8], f: 40, stop: "casa" },
];

export const STOPS = {
  jardin: { name: "Llegada", kicker: "Exterior", text: "Una vivienda de dos plantas abierta al jardín, con fachada de cal y carpinterías oscuras." },
  entrada: { name: "Entrada", kicker: "Planta baja", text: "Recibidor con consola de roble, espejo y obra original. Da paso al salón y a la escalera." },
  salon: { name: "Salón-comedor", kicker: "Planta baja", text: "Espacio continuo de día: zona de estar en lino natural y comedor de roble junto a la terraza." },
  cocina: { name: "Cocina", kicker: "Planta baja", text: "Cocina abierta con isla de roble y encimera de mármol, luz colgante sobre la barra." },
  terraza: { name: "Terraza", kicker: "Exterior", text: "Comedor exterior bajo parasol, plantas mediterráneas y acceso directo desde el salón." },
  casa: { name: "La casa entera", kicker: "Vista general", text: "Dos plantas, 14 estancias. Explora el plano para ver cada espacio de día y de noche." },
};

/* elementos pulsables por parada: punto 3D (m), ficha y cámara de primer plano */
export const ITEMS = [
  { stop: "jardin", id: "fachada", name: "Fachada de cal", at: [0.6, 2.4, 4.2], specs: [["Acabado", "Mortero de cal, color arena"], ["Carpintería", "Aluminio lacado negro"], ["Altura", "2 plantas · 5,8 m"]], cam: { p: [-3.2, 1.4, 3.0], t: [0.6, 1.9, 5.4], f: 44 } },
  { stop: "jardin", id: "acceso", name: "Acceso", at: [0.6, 1.2, 6.0], specs: [["Puerta", "Roble macizo, 1,2 m de paso"], ["Camino", "Losas de piedra caliza"]], cam: { p: [-2.4, 1.5, 7.6], t: [0.6, 1.2, 6.0], f: 44 } },
  { stop: "entrada", id: "consola", name: "Consola de roble", at: [1.5, 0.9, 7.2], specs: [["Material", "Roble natural aceitado"], ["Medidas", "120 × 38 × 85 cm"], ["Espejo", "Plata satinada, 70 × 100 cm"]], cam: { p: [2.2, 1.4, 5.2], t: [1.4, 1.1, 7.3], f: 44 } },
  { stop: "entrada", id: "cuadro", name: "Obra original", at: [3.1, 1.5, 4.7], specs: [["Técnica", "Acrílico sobre lienzo"], ["Medidas", "50 × 70 cm"], ["Marco", "Roble, perfil fino"]], cam: { p: [2.6, 1.5, 6.6], t: [3.1, 1.5, 4.7], f: 36 } },
  { stop: "salon", id: "sofa", name: "Sofá modular", at: [8.45, 0.6, 8.45], specs: [["Tapicería", "Lino lavado, color crudo"], ["Medidas", "230 × 95 × 80 cm"], ["Cojines", "Terracota y petróleo"]], cam: { p: [8.4, 1.2, 6.9], t: [8.45, 0.5, 8.6], f: 56 } },
  { stop: "salon", id: "comedor", name: "Mesa de comedor", at: [9.3, 0.8, 5.75], specs: [["Material", "Roble macizo"], ["Medidas", "190 × 95 cm · 6 plazas"], ["Sillas", "Lacadas en petróleo"]], cam: { p: [7.2, 1.5, 7.3], t: [9.3, 0.75, 5.7], f: 46 } },
  { stop: "salon", id: "biblioteca", name: "Biblioteca", at: [3.9, 1.3, 7.8], specs: [["Material", "Roble y lacado blanco"], ["Medidas", "160 × 40 × 200 cm"]], cam: { p: [6.2, 1.4, 7.4], t: [3.9, 1.2, 7.8], f: 44 } },
  { stop: "cocina", id: "isla", name: "Isla de cocina", at: [6.3, 0.95, 2.8], specs: [["Frentes", "Roble natural"], ["Encimera", "Mármol Calacatta, 2 cm"], ["Medidas", "250 × 110 cm"]], cam: { p: [8.2, 1.45, 4.4], t: [6.3, 0.85, 2.8], f: 44 } },
  { stop: "cocina", id: "lamparas", name: "Lámparas colgantes", at: [6.3, 1.9, 2.8], specs: [["Pantalla", "Metal lacado terracota"], ["Luz", "LED 2700 K regulable"]], cam: { p: [7.6, 1.45, 4.2], t: [6.3, 1.85, 2.8], f: 38 } },
  { stop: "cocina", id: "taburetes", name: "Taburetes", at: [6.3, 0.75, 3.55], specs: [["Asiento", "Lacado petróleo"], ["Estructura", "Acero negro"]], cam: { p: [7.6, 1.1, 5.2], t: [6.3, 0.55, 3.55], f: 42 } },
  { stop: "terraza", id: "exterior", name: "Comedor exterior", at: [12.0, 0.8, 6.2], specs: [["Mesa", "Iroko tratado, 180 × 90 cm"], ["Sillas", "Terracota, 4 plazas"], ["Parasol", "Lona de lino, Ø 2,6 m"]], cam: { p: [14.0, 1.5, 8.6], t: [12.0, 0.7, 6.2], f: 46 } },
  { stop: "terraza", id: "plantas", name: "Plantas", at: [14.1, 0.9, 1.1], specs: [["Macetas", "Barro cocido"], ["Especies", "Mediterráneas de bajo riego"]], cam: { p: [12.4, 1.35, 3.2], t: [14.1, 0.8, 1.1], f: 44 } },
];

/* ---------- interpolación del camino (Catmull-Rom centrípeta simplificada) ---------- */
const cr = (a, b, c, d, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); };
function seg(i, t, key) { const K = KEYS, a = K[Math.max(0, i - 1)][key], b = K[i][key], c = K[Math.min(K.length - 1, i + 1)][key], d = K[Math.min(K.length - 1, i + 2)][key]; return Array.isArray(b) ? b.map((_, k) => cr(a[k], b[k], c[k], d[k], t)) : cr(a, b, c, d, t); }
const ease = (t) => t * t * (3 - 2 * t);
/* pose en u ∈ [0, KEYS.length-1] (frenando suavemente al llegar a cada clave) */
export function poseAt(u) { const i = Math.min(KEYS.length - 2, Math.floor(u)), t = ease(u - i); return { p: seg(i, t, "p"), t: seg(i, t, "t"), f: seg(i, t, "f") }; }

/* fotogramas: número por tramo según distancia recorrida y giro */
export function buildFrames(perMeter = 6, min = 10) {
  const out = [];
  for (let i = 0; i < KEYS.length - 1; i++) {
    const a = KEYS[i], b = KEYS[i + 1], d = Math.hypot(...a.p.map((v, k) => v - b.p[k])), ta = Math.atan2(a.t[2] - a.p[2], a.t[0] - a.p[0]), tb = Math.atan2(b.t[2] - b.p[2], b.t[0] - b.p[0]);
    let dt = Math.abs(tb - ta); if (dt > Math.PI) dt = 2 * Math.PI - dt;
    const n = Math.max(min, Math.round(d * perMeter + dt * 14));
    for (let k = 0; k < n; k++) out.push(i + k / n);
  }
  out.push(KEYS.length - 1);
  return out;   // valores u
}
export const STOP_KEYS = KEYS.map((k, i) => (k.stop ? { id: k.stop, u: i } : null)).filter(Boolean);
