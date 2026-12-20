/* Recorrido de la Casa Ejemplo: camino de cámara (metros), paradas y elementos pulsables.
   Lo usan el render fuera de línea (dev/recorrido.html → fotogramas) y la web (reproducción con el scroll). */

/* puntos clave: p = posición de cámara, t = punto al que mira, f = fov vertical; stop = parada con nombre.
   v = lo que cambia en el encuadre vertical (móvil): la tarjeta tapa el tercio inferior, por eso se mira más bajo */
export const KEYS = [
  { p: [-9.8, 1.75, 11.0], t: [2.0, 2.0, 5.4], f: 46, stop: "jardin", v: { t: [0.9, 1.2, 5.2], f: 62 } },
  { p: [-4.8, 1.62, 6.9], t: [0.6, 1.45, 6.0], f: 50 },
  { p: [-1.3, 1.58, 6.05], t: [2.2, 1.45, 6.15], f: 54 },
  { p: [0.95, 1.55, 5.85], t: [2.45, 1.15, 7.25], f: 60, stop: "entrada", v: { t: [2.6, 0.75, 6.85], f: 78 } },
  { p: [2.9, 1.55, 6.2], t: [6.5, 1.35, 6.9], f: 58 },
  { p: [4.3, 1.55, 6.3], t: [9.6, 0.95, 8.3], f: 60, stop: "salon", v: { t: [9.4, 0.2, 7.3], f: 76 } },
  { p: [5.5, 1.55, 5.9], t: [6.4, 1.15, 2.0], f: 60 },
  { p: [5.9, 1.58, 5.3], t: [7.0, 1.05, 1.6], f: 58, stop: "cocina", v: { t: [6.35, 0.6, 1.6], f: 76 } },
  { p: [7.5, 1.55, 7.1], t: [12.5, 1.3, 7.7], f: 54 },
  { p: [11.3, 1.55, 7.6], t: [14.4, 1.25, 6.6], f: 58 },
  { p: [14.1, 1.6, 8.7], t: [11.6, 0.95, 3.6], f: 60, stop: "terraza", v: { t: [12.0, 0.3, 4.6], f: 76 } },
  { p: [17.0, 6.5, 13.5], t: [9.0, 1.6, 5.4], f: 48 },
  { p: [19.0, 13.5, 15.5], t: [7.4, 2.4, 4.8], f: 40, stop: "casa", v: { t: [7.6, 0.2, 5.2], f: 62 } },
];
const KEYS_V = KEYS.map((k) => ({ p: k.p, t: k.t, f: Math.min(78, k.f * 1.3), ...k.v }));   // mismas claves en vertical

export const STOPS = {
  jardin: { name: "Llegada", kicker: "Exterior", text: "Una vivienda de dos plantas abierta al jardín, con fachada de cal y carpinterías oscuras." },
  entrada: { name: "Entrada", kicker: "Planta baja", text: "Recibidor con consola de roble, espejo y obra original. Da paso al salón y a la escalera." },
  salon: { name: "Salón-comedor", kicker: "Planta baja", text: "Espacio continuo de día: zona de estar en bouclé crudo y comedor de roble junto a la terraza." },
  cocina: { name: "Cocina", kicker: "Planta baja", text: "Cocina abierta con isla de roble y encimera de mármol, luz colgante sobre la barra." },
  terraza: { name: "Terraza", kicker: "Exterior", text: "Comedor exterior bajo parasol, plantas mediterráneas y acceso directo desde el salón." },
  casa: { name: "La casa entera", kicker: "Vista general", text: "Dos plantas, 14 estancias. Explora el plano para ver cada espacio de día y de noche." },
};

/* elementos pulsables por parada: punto 3D (m), ficha y cámara de primer plano */
export const ITEMS = [
  { stop: "jardin", id: "fachada", name: "Fachada de cal", at: [0.6, 2.4, 4.2], specs: [["Acabado", "Mortero de cal, color arena"], ["Carpintería", "Aluminio lacado negro"], ["Altura", "2 plantas · 5,8 m"]], cam: { p: [-3.2, 1.4, 3.0], t: [0.6, 1.9, 5.4], f: 44 } },
  { stop: "jardin", id: "acceso", name: "Acceso", at: [0.6, 1.2, 6.0], specs: [["Puerta", "Roble macizo, 1,2 m de paso"], ["Camino", "Losas de piedra caliza"]], cam: { p: [-2.4, 1.5, 7.6], t: [0.6, 1.2, 6.0], f: 44 } },
  { stop: "entrada", id: "consola", name: "Consola de roble", at: [1.5, 0.9, 7.2], specs: [["Material", "Roble natural aceitado"], ["Medidas", "120 × 38 × 85 cm"], ["Espejo", "En arco, 76 × 116 cm"]], cam: { p: [2.35, 1.4, 5.35], t: [1.45, 1.05, 7.3], f: 46 } },
  { stop: "entrada", id: "cuadro", name: "Obra original", at: [3.5, 1.5, 7.07], specs: [["Técnica", "Acrílico sobre lienzo"], ["Medidas", "42 × 60 cm"], ["Marco", "Roble, perfil fino"]], cam: { p: [1.75, 1.5, 6.75], t: [3.5, 1.5, 7.07], f: 36 } },
  { stop: "salon", id: "sofa", name: "Sofá modular", at: [8.45, 0.6, 8.45], specs: [["Tapicería", "Bouclé color crudo"], ["Medidas", "230 × 95 × 80 cm"], ["Cojines", "Terracota y petróleo"]], cam: { p: [8.4, 1.2, 6.9], t: [8.45, 0.5, 8.6], f: 56 } },
  { stop: "salon", id: "comedor", name: "Mesa de comedor", at: [9.3, 0.8, 6.0], specs: [["Material", "Roble macizo"], ["Medidas", "190 × 95 cm · 6 plazas"], ["Sillas", "Roble, respaldo curvo, asiento terracota"]], cam: { p: [7.2, 1.5, 7.55], t: [9.3, 0.75, 5.95], f: 46 } },
  { stop: "salon", id: "biblioteca", name: "Biblioteca", at: [3.9, 1.3, 7.8], specs: [["Material", "Roble natural"], ["Medidas", "160 × 40 × 200 cm"]], cam: { p: [6.2, 1.4, 7.4], t: [3.9, 1.2, 7.8], f: 44 } },
  { stop: "cocina", id: "isla", name: "Isla de cocina", at: [6.3, 0.95, 2.8], specs: [["Frentes", "Roble natural"], ["Encimera", "Mármol Calacatta, 2 cm"], ["Medidas", "250 × 110 cm"]], cam: { p: [8.2, 1.45, 4.4], t: [6.3, 0.85, 2.8], f: 44 } },
  { stop: "cocina", id: "lamparas", name: "Lámparas colgantes", at: [6.3, 1.9, 2.8], specs: [["Pantalla", "Metal lacado terracota"], ["Luz", "LED 2700 K regulable"]], cam: { p: [7.6, 1.45, 4.2], t: [6.3, 1.85, 2.8], f: 38 } },
  { stop: "cocina", id: "taburetes", name: "Taburetes", at: [6.3, 0.75, 3.55], specs: [["Asiento", "Tapizado terracota"], ["Estructura", "Roble y aro de latón"]], cam: { p: [7.6, 1.1, 5.2], t: [6.3, 0.55, 3.55], f: 42 } },
  { stop: "terraza", id: "exterior", name: "Comedor exterior", at: [12.0, 0.8, 6.2], specs: [["Mesa", "Iroko tratado, 180 × 90 cm"], ["Sillas", "Roble y terracota, 4 plazas"], ["Parasol", "Lona cruda, Ø 2,6 m"]], cam: { p: [14.0, 1.5, 8.6], t: [12.0, 0.7, 6.2], f: 46 } },
  { stop: "terraza", id: "plantas", name: "Plantas", at: [14.1, 0.9, 1.1], specs: [["Macetas", "Barro cocido"], ["Especies", "Mediterráneas de bajo riego"]], cam: { p: [12.4, 1.35, 3.2], t: [14.1, 0.8, 1.1], f: 44 } },
];

/* vistas de 360°: en las paradas, la misma cámara que el recorrido (key = u); en el resto, un punto libre de la estancia.
   p y t en metros; techo = luz de apoyo (x, y, z, W); ciega = sin ventana, también de día; noche = tiene versión nocturna */
export const PANOS = {
  entrada: { key: 3 }, salon: { key: 5, noche: 1, techo: [7.2, 2.4, 6.8, 158] }, cocina: { key: 7, noche: 1, techo: [6.1, 2.4, 2.6, 100] }, terraza: { key: 10, noche: 1, techo: [12.7, 2.3, 4.8, 64] }, jardin: { key: 0 },
  dormp: { p: [9.0, 4.25, 7.6], t: [5.2, 4, 5.4], noche: 1, techo: [7.2, 5.2, 6.8, 158] }, dorm2: { p: [7.3, 4.25, 3.6], t: [4.7, 4, 1.2] }, dorm3: { p: [2.9, 4.25, 7.2], t: [1.2, 4, 8.6] },
  bano: { p: [9.9, 4.25, 2.3], t: [8.9, 4, 0.8], ciega: 1, techo: [9.7, 5.2, 1.8, 26] }, distribuidor: { p: [2.9, 4.25, 5.4], t: [1.4, 4, 3], ciega: 1, techo: [2.1, 5.2, 3.6, 90] }, balcon: { p: [11.6, 4.25, 6.6], t: [14.5, 4, 6.6] },
  escalera: { p: [2.6, 1.45, 3.1], t: [1.4, 1.3, 0.8], ciega: 1, techo: [2.1, 2.4, 2.6, 60] }, lavadero: { p: [9.7, 1.45, 3.6], t: [9.7, 1.3, 0.8], ciega: 1, techo: [9.7, 2.4, 2.6, 44] }, aseo: { p: [2.6, 1.45, 8.3], t: [0.9, 1.3, 7.9], ciega: 1, techo: [2.1, 2.4, 8.2, 24] },
};

/* puertas: desde cada estancia, a cuál se pasa y en qué punto del suelo está el paso */
export const PASOS = {
  jardin: [["entrada", [0.4, 0, 6.0]]], entrada: [["salon", [3.7, 0, 6.3]], ["escalera", [2.0, 0, 4.5]], ["jardin", [0.5, 0, 6.0]]],
  salon: [["cocina", [6.4, 0, 4.5]], ["terraza", [10.7, 0, 7.0]], ["entrada", [3.6, 0, 6.2]]], cocina: [["salon", [6.4, 0, 4.7]], ["lavadero", [8.6, 0, 2.4]], ["escalera", [3.6, 0, 2.6]]],
  terraza: [["salon", [10.9, 0, 7.0]]], lavadero: [["cocina", [8.6, 0, 2.4]]], aseo: [["entrada", [3.0, 0, 7.5]]],
  escalera: [["distribuidor", [1.2, 1.2, 2.4]], ["entrada", [2.0, 0, 4.6]], ["cocina", [3.6, 0, 2.6]]],
  distribuidor: [["dormp", [3.6, 2.8, 5.6]], ["dorm2", [3.6, 2.8, 2.6]], ["dorm3", [2.0, 2.8, 6.6]], ["escalera", [1.2, 2.4, 3.0]]],
  dormp: [["balcon", [10.7, 2.8, 7.0]], ["distribuidor", [3.6, 2.8, 5.6]]], dorm2: [["bano", [8.6, 2.8, 2.4]], ["distribuidor", [3.6, 2.8, 2.6]]],
  dorm3: [["distribuidor", [2.0, 2.8, 6.6]]], bano: [["dorm2", [8.6, 2.8, 2.4]]], balcon: [["dormp", [10.9, 2.8, 7.0]]],
};

/* cocina en tres acabados: mismo encuadre, cambian frentes, encimera, lámparas y asientos */
export const ACABADOS = {
  roble: { name: "Roble y terracota", tones: ["#cfa877", "#ece8e2", "#b8664a"], text: "Frentes de roble natural, encimera de mármol claro y lámparas terracota.", mat: {} },
  verde: { name: "Verde salvia y nogal", tones: ["#7f8d6e", "#e9e1d2", "#8a5d3d"], text: "Frentes lacados en verde salvia, encimera crema y asientos en tono nogal.", mat: { front: { c: 0x7d8c6c, liso: true, r: 0.55 }, top: { c: 0xeee5d5, liso: true, r: 0.3 }, shade: { c: 0xd9b98a }, seat: { c: 0x8a5d3d } } },
  oscuro: { name: "Nogal y piedra negra", tones: ["#6b4630", "#2d2a28", "#c9a05a"], text: "Frentes de nogal, encimera de piedra negra y lámparas en latón.", mat: { front: { c: 0x8f6446 }, top: { c: 0x34302d, liso: true, r: 0.22 }, shade: { c: 0xc9a05a, r: 0.35 }, seat: { c: 0xe2d3bd } } },
};
/* cámaras fijas: casa sin techo (planta baja y alta) y salón en obra; en vertical la casa se mira de lado para llenar la pantalla */
export const maquetaPose = (lv, tall) => { const y = lv === "u" ? 2.8 : 0; return tall ? { p: [12.6, y + 25, 4.8], t: [7.7, y, 4.8], f: 39 } : { p: [7.65, y + 24, 9.4], t: [7.65, y, 5.0], f: 27 }; };
export const obraPose = (tall) => (tall ? { p: [10.3, 1.55, 8.5], t: [6.6, 0.85, 5.9], f: 74 } : { p: [10.35, 1.55, 8.55], t: [5.6, 1.0, 5.75], f: 56 });

/* ---------- interpolación del camino (Catmull-Rom): u ∈ [0, KEYS.length-1], las claves caen en u entero ---------- */
const cr = (a, b, c, d, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); };
function seg(K, i, t, key) { const n = K.length - 1, a = K[Math.max(0, i - 1)][key], b = K[i][key], c = K[Math.min(n, i + 1)][key], d = K[Math.min(n, i + 2)][key]; return Array.isArray(b) ? b.map((_, k) => cr(a[k], b[k], c[k], d[k], t)) : cr(a, b, c, d, t); }
export function poseAt(u, tall = false) { const K = tall ? KEYS_V : KEYS, i = Math.min(K.length - 2, Math.floor(u)), t = u - i; return { p: seg(K, i, t, "p"), t: seg(K, i, t, "t"), f: seg(K, i, t, "f") }; }

/* fotogramas (valores u): entre dos paradas se reparten por recorrido real de cámara (metros + giro), arrancando y
   frenando solo en las paradas; así la velocidad no cambia al pasar por las claves intermedias */
export function buildFrames(perMeter = 6, min = 10) {
  const out = [], S = KEYS.map((k, i) => (k.stop ? i : -1)).filter((i) => i >= 0), M = 400;
  const dir = (q) => { const v = q.t.map((x, k) => x - q.p[k]), l = Math.hypot(...v); return v.map((x) => x / l); };
  for (let s = 0; s < S.length - 1; s++) {
    const u0 = S[s], u1 = S[s + 1], acc = [0]; let prev = poseAt(u0);
    for (let j = 1; j <= M; j++) { const q = poseAt(u0 + ((u1 - u0) * j) / M), a = dir(prev), b = dir(q), ang = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
      acc.push(acc[j - 1] + Math.hypot(...q.p.map((v, k) => v - prev.p[k])) * perMeter + ang * 17); prev = q; }
    const L = acc[M], n = Math.max(min, Math.round(L)); let j = 0;
    for (let k = 0; k < n; k++) { const x = k / n, e = 0.35 * x + 0.65 * x * x * (3 - 2 * x), g = e * L; while (j < M - 1 && acc[j + 1] < g) j++;
      out.push(k ? u0 + ((u1 - u0) * (j + (g - acc[j]) / Math.max(1e-9, acc[j + 1] - acc[j]))) / M : u0); }
  }
  out.push(KEYS.length - 1);
  return out;
}
