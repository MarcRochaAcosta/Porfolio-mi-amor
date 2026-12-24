/* Los cuatro proyectos de Noa: pasos del recorrido, fichas y láminas. Todo sale de su material (planos, modelos de Revit y renders); nada inventado.
   Pasos: n nombre en la barra · h título · p frase · img [archivo en assets/obra-real, ancho, alto] · vista [x, y, hacia dónde mira en grados] del render, en cm del plano · tr cómo entra el render
          e lo que cambia en la maqueta: caja que se encuadra (cm), az y el de la cámara, y por grupo sube (0–1), mate (papel → color), ver, lin; abre (puertas), noche. Lo que no se dice se hereda del paso anterior.
   Las medidas que no están acotadas en los planos se han medido sobre ellos (dev/tools/planos.py).
   laminas: grupos de dibujos [archivo, título, de dónde sale]; con extensión están en assets/dibujos (dev/tools/dibujos.py) y sin ella en assets/obra-real
   tec: cuadros de la ficha técnica; d = el dibujo que lo acompaña; c = cabeceras (sin c, son pares dato–valor), n = de dónde sale. Códigos M y descripciones: leídos en sus modelos de Revit. */
const PAPEL = ["#eee4d5", "#faf5ec"];
const M = (...c) => c.map((x) => (x.length === 4 ? x : [...PAPEL, ...x]));

export const CAFE = {
  nota: "Imagen procesada con IA",   // los renders de vivienda y cafetería llevan dentro la marca de OpenAI
  maqueta: { datos: "cafeteria", caja: [-765, -484, 767, 487], alt: 300, tintas: { 0: ["#2a2420", 1.25], 1: ["#3b2a20", 1], 2: ["#3b3026", 1], 3: ["#3b3026", 0.9], 4: ["#3b3026", 0.8], 5: ["#3b2a20", 1], 6: ["#8b7e70", 0.8], 7: ["#8b7e70", 0.8], 8: ["#2a2420", 1], 9: ["#b8664a", 1] },
    mats: M(["#f1e8da", "#4a3f37", "#e9dece", "#4a3f37"], ["#6b4632", "#80573f"], ["#6c8748", "#7c9856"], ["#41593f", "#56704f"], ["#7f966a", "#96ab80"], ["#2c2623", "#3b3430"], ["#d3932a", "#e9b04a"], ["#d9cdba", "#e8decf", "#7d5137", "#bd8a66"], ["#dfe3dc", "#eceee7", "#a9c4c6", "#c2d8d8"], ["#ddd8ce", "#ece8df"], ["#d5d6c3", "#d5d6c3", "#457a37", "#457a37"], ["#74412c", "#8a5238"], ["#e7dccb", "#f3eadc", "#c08a5a", "#cd9d6b"]) },
  pasos: [
    { n: "Planta", h: "La planta", p: "Una sola sala: la barra al fondo, un banco corrido que dobla la esquina y la mesa redonda delante de la entrada.", e: { ver: { 5: 0, 4: 0 }, lin: { 4: 0, 5: 0 } } },
    { n: "Volumen", h: "Se levanta", p: "Los mismos trazos, a su altura. La barra sube a 1,15 m y la sala tiene 3,33 m de alto.", e: { az: -45, el: 34, sube: 1, ver: { 4: 1, 5: 0 }, lin: { 4: 1 } } },
    { n: "Materiales", h: "Los materiales", p: "Los códigos son los de su modelo de Revit: madera oscura y Dekton verde sobre ladrillo encalado, con lino amarillo en los taburetes.", e: { az: -38, el: 38, mate: 1 } },
    { n: "La barra", h: "La barra", p: "Dibujada a escala 1:20. Encima, un mueble de 96 cm cuelga del techo y repite la misma curva.", e: { caja: [-440, -480, 200, -180], alt: 333, az: -32, el: 26, ver: { 0: 0, 2: 0, 3: 0, 4: 0, 5: 1, 6: 0 }, lin: { 0: 0, 2: 0, 3: 0, 4: 0, 5: 1, 6: 0, 7: 0 }, sube: 1, gros: 1.3 } },
    { n: "Sección", h: "La sección", p: "Sección 2, a escala 1:20: módulos de 62 cm con dos baldas, encimera a 1 m y mueble alto de 96 cm bajo el techo.", largo: 1.25, e: { caja: [-458, -480, 232, -180], alt: 352, pie: -26, az: -180, el: 0, ver: { 1: 0, 5: 0 }, lin: { 1: 0, 5: 0, 8: 1, 9: 1 }, gros: 1 } },
    { n: "Entrada", h: "Desde la entrada", p: "La curva se ve entera al entrar, con una línea de luz arriba y otra abajo.", img: ["cafe-barra", 1538, 1023], vista: [516, -87, -86], e: { caja: [-765, -484, 767, 487], az: 0, el: 90, mate: 0, ver: { 0: 1, 1: 1, 2: 1, 3: 1, 4: 0, 5: 0, 6: 1 }, lin: { 0: 1, 1: 1, 2: 1, 3: 1, 4: 0, 5: 0, 6: 1, 7: 1, 8: 0, 9: 0 }, gros: 0.8 } },
    { n: "Detrás", h: "Detrás de la barra", p: "La zona de trabajo: fregadero, vitrina y dos baldas de madera sobre la encimera verde.", img: ["cafe-detras", 1535, 1025], vista: [-312, -340, 94] },
    { n: "Sala", h: "La sala", p: "El banco verde sigue la pared y los paneles de madera separan una mesa de la otra.", img: ["cafe-sala", 1456, 1080], vista: [480, 60, -26] },
    { n: "Fondo", h: "El fondo", p: "La mesa alta a un lado, el banco al otro y, en la esquina, el jardín vertical con su aro de luz.", img: ["cafe-bancos", 1529, 1029], vista: [411, 418, 14] },
    { n: "Fachada", h: "Desde la calle", p: "De noche, el escaparate enseña el local entero.", img: ["cafe-fachada", 1529, 850], vista: [0, 600, 0], e: { caja: [-765, -484, 767, 640] } }],
  etiquetas: [
    { paso: 2, at: [-60, -465, 212], t: "Baldas", d: "M02 · melamina, tono madera", s: "i" }, { paso: 2, at: [-40, -200, 70], t: "Barra", d: "M03 · aglomerado, tono madera", s: "i" }, { paso: 2, at: [395, -420, 92], t: "Banco", d: "M01 · tejido verde" }, { paso: 2, at: [622, -57, 76], t: "Mesas", d: "M09 · Dekton verde, 2 cm" }, { paso: 2, at: [356, 345, 104], t: "Taburetes", d: "M13 · lino amarillo" }, { paso: 2, at: [-600, -468, 250], t: "Paredes", d: "M07 · ladrillo encalado", s: "i" },
    { paso: 3, at: [-10, -188, 119], t: "3,59 m", d: "de barra", s: "i" }, { paso: 3, at: [193, -330, 115], t: "1,15 m", d: "de alto" }, { paso: 3, at: [60, -188, 285], t: "96 cm", d: "de mueble alto", s: "i" }],
  fichas: [
    { id: "barra", name: "Barra curva", specs: [["Largo", "3,59 m, más la vitrina"], ["Alto", "1,15 m la repisa, 1 m la encimera"], ["Mueble alto", "96 cm, colgado del techo"]], ir: 5 },
    { id: "banco", name: "Banco corrido", specs: [["Material", "M01, tejido verde de trama abierta"], ["Largo", "Unos 10 m entre las dos paredes"]], ir: 7 },
    { id: "mesa", name: "Mesas verdes", specs: [["Material", "M09, Dekton verde de 2 cm"], ["Tamaño", "1 m de diámetro"], ["Cuántas", "Siete"]], ir: 7 },
    { id: "taburete", name: "Taburetes", specs: [["Material", "M13, lino amarillo de trama vista"], ["Cuántos", "17: diez en la mesa alta y siete en la redonda"]], ir: 8 },
    { id: "ladrillo", name: "Ladrillo encalado", specs: [["Material", "M07, ladrillo cerámico encalado"], ["Textura", "Rústica y mate"], ["Apliques", "Sobre discos de madera"]], ir: 7 },
    { id: "verde", name: "Jardín vertical", specs: [["Dónde", "En la esquina del banco"], ["Luz", "Un aro alrededor"]], ir: 8 }],
  tec: [
    { t: "Materiales", d: "lam-materiales-a104", n: "Códigos y descripciones de su modelo de Revit; la posición, de la lámina A104.", c: ["Código", "Dónde", "Descripción"], f: [
      ["M01", "Banco corrido", "Tejido verde de trama abierta y gran relieve, aspecto de lino"], ["M02", "Baldas de pared", "Tablero de melamina con acabado imitación madera"], ["M03", "Barra y muebles", "Aglomerado melamínico con acabado imitación madera"], ["M04", "Piezas en negro", "Tablero de partículas con melamina negra mate, lisa y opaca"], ["M07", "Paredes", "Ladrillo cerámico encalado en blanco, textura rústica mate"],
      ["M09", "Mesas", "Superficie ultracompacta Dekton verde, 2 cm"], ["M10", "Fregadero y grifería", "Acero inoxidable con acabado PVD negro mate"], ["M11", "Aseos", "Cerámica esmaltada blanca brillante, no porosa"], ["M12", "Aseos", "Azulejo verde musgo brillante con relieve de estrella"], ["M13", "Taburetes", "Textil de lino amarillo de trama vista"]] },
    { t: "La barra", d: "cafe-7-seccion-2.svg", n: "Acotado en las secciones 1 y 2, escala 1:20.", f: [["Largo de la barra", "3,59 m"], ["Largo con la vitrina", "5,35 m"], ["Repisa", "1,15 m de alto, 22 cm de fondo"], ["Encimera", "1,00 m de alto"], ["Módulos abiertos", "3 de 62 cm, con dos baldas"], ["Módulo de esquina", "1,26 m"], ["Zócalo", "9 cm"], ["Bancada de pared", "75 cm de fondo"], ["Baldas de pared", "15 y 20 cm de fondo, 4 cm de grueso"], ["Mueble alto", "3,59 × 0,96 m"]] },
    { t: "Superficies", d: "cafe-11-superficies.svg", n: "Útiles, medidas sobre la planta A102.", f: [["Sala y barra", "111 m²"], ["Aseos", "12 m²"], ["Bicicletas", "9 m²"], ["Almacén", "6 m²"]] },
    { t: "Mobiliario", d: "cafe-10-planta.svg", n: "Contado y medido en la planta A102.", f: [["Mesas de Dekton", "7, de 1 m de diámetro"], ["Mesa central", "2,2 m de diámetro"], ["Mesa alta", "5 m de largo"], ["Sillas", "9"], ["Taburetes", "17"], ["Banco corrido", "10 m"]] }],
  laminas: [
    { t: "Distribución y materiales", l: [["cafe-10-planta.svg", "Planta", "Redibujada en vectores sobre su lámina A102"], ["lam-planta-a102", "Distribución", "Lámina A102"], ["cafe-11-superficies.svg", "Superficies", "Medidas sobre la A102"], ["lam-materiales-a104", "Materiales", "Lámina A104, con los códigos de Revit"]] },
    { t: "La barra", n: "Plantas y alzados de su detalle en AutoCAD, abril de 2026.", l: [["cafe-1-barra-modulos.svg", "Planta con los módulos", "Detalle de barra"], ["cafe-2-barra-cubierta.svg", "Planta desde arriba", "Detalle de barra"], ["cafe-3-alzado-exterior.svg", "Alzado hacia la sala", "Detalle de barra"], ["cafe-4-alzado-interior.svg", "Alzado hacia dentro", "Módulos, baldas y mueble alto"], ["cafe-5-bancada.svg", "Bancada de pared", "Puertas, cajones y fregadero"]] },
    { t: "Secciones", n: "A 1:20, acotadas en metros.", l: [["cafe-9-situacion.svg", "Por dónde corta cada una", "Planta de situación"], ["cafe-6-seccion-1.svg", "Sección 1", "Transversal, 1:20"], ["cafe-7-seccion-2.svg", "Sección 2", "Longitudinal, 1:20"], ["cafe-8-seccion-5.svg", "Sección 5", "Desde la sala, 1:20"]] }],
};

export const VIV = {
  nota: "Imagen procesada con IA",
  maqueta: { datos: "vivienda", caja: [-723, -782, 745, 779], alt: 125, luz: "vivienda-luz.webp", canal: ([, y, t]) => (/^L(8|9|10)$/.test(t) ? 2 : /^L[234]$/.test(t) || (t === "L1" && y < -222) ? 0 : 1),
    tintas: { 0: ["#2a2420", 1.1], 1: ["#8f4a33", 1.1], 2: ["#8f4a33", 0.9], 3: ["#a08f7c", 0.8], 4: ["#5d5248", 0.8], 5: ["#d79a1c", 1.8], 6: ["#b9aa95", 0.7], 7: ["#b8664a", 1], 8: ["#b8664a", 0.55], 9: ["#2a2420", 1] },
    mats: [["#e9dfd0", "#4a3f37", "#e9dfd0", "#4a3f37"], ["#f0ded2", "#b8664a", "#f0ded2", "#b8664a"], ["#dcab8f", "#e6bfa6", "#dcab8f", "#e6bfa6"], ["#d9cdb9", "#e9e0d0", "#d9cdb9", "#e9e0d0"], ["#4a3f37", "#4a3f37", "#4a3f37", "#4a3f37"]] },
  pasos: [
    { n: "Antes", h: "El punto de partida", p: "La planta sin tabiques: solo los muros de fuera y los pilares. En amarillo, lo que se quita.", e: { ver: { 1: 0, 2: 0 }, lin: { 1: 0, 2: 0, 3: 0, 7: 0 } } },
    { n: "Replanteo", h: "El replanteo", p: "Las cotas de la lámina A103, en metros: tabiques nuevos de 12 cm y pasos de 0,79 a 1,25 m.", e: { caja: [-806, -872, 880, 872], ver: { 1: 1 }, lin: { 1: 1, 5: 0, 8: 1 }, gros: 0.9 } },
    { n: "Obra nueva", h: "Los tabiques nuevos", p: "Suben uno a uno y separan la zona de día, arriba, de las habitaciones y los baños.", e: { caja: [-723, -782, 745, 779], az: -22, el: 50, sube: 1, ver: { 1: 1, 2: 1 }, lin: { 1: 1, 2: 1, 3: 0, 5: 0, 8: 0 }, gros: 1 } },
    { n: "Puertas", h: "Once correderas", p: "Las puertas se guardan dentro del tabique. Abiertas, unas estancias se prolongan en otras.", e: { caja: [-723, -700, 745, 740], az: 14, el: 47, abre: 1, lin: { 3: 1 } } },
    { n: "Luz", h: "La luz", p: "73 luminarias de diez tipos, cada una en su sitio de la lámina A109: primero la zona de día, después las habitaciones y los baños.", e: { caja: [-723, -782, 745, 779], az: -26, el: 54, noche: 1, abre: 0.55 }, largo: 1.35 },
    { n: "Comedor", h: "El comedor", p: "La mesa sigue a la isla, con tres lámparas en línea y el frente de armarios a un lado.", img: ["viv-comedor", 1494, 1053], vista: [-83, -387, 90], e: { az: 0, el: 90, noche: 0, abre: 0 } },
    { n: "Cocina", h: "La cocina", p: "El frente de madera reúne horno, vitrina acanalada y botellero.", img: ["viv-cocina", 1494, 1052], vista: [-33, -482, 106] },
    { n: "Sección", h: "La sección", p: "El baño a escala 1:20: 2,50 m de altura libre, mueble de 1,61 m y ducha de 1,23 m de fondo.", largo: 1.25, e: { caja: [100, -170, 200, 268], alt: 330, pie: -88, az: 90, el: 0, ver: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 9: 1 }, lin: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 1, 9: 1 } } },
    { n: "Baño", h: "El baño", p: "Un mueble de lavabo de 1,61 m y, al fondo, la ducha de lado a lado.", img: ["viv-bano", 1494, 1052], vista: [185, 200, 0], e: { caja: [-723, -782, 745, 779], alt: 125, az: 0, el: 90, ver: { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 9: 0 }, lin: { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 6: 1, 7: 0, 9: 0 } } },
    { n: "Ducha", h: "La ducha", p: "Con banco de obra de 35 cm, revestimiento acanalado y grifería dorada.", img: ["viv-ducha", 1448, 1086], vista: [250, -40, -48] }],
  fichas: [
    { id: "frente", name: "Frente de cocina", specs: [["Reúne", "Horno, vitrina y botellero"], ["Frente", "Madera y vidrio acanalado"]], ir: 6 },
    { id: "mesa", name: "Mesa e isla", specs: [["Posición", "La mesa sale de la isla"], ["Encima", "Tres Danka LED de Faro (L3), 530 lm cada una"]], ir: 5 },
    { id: "lavabo", name: "Lavabo", specs: [["Mueble", "1,61 m de ancho"], ["Encimera", "A 85 cm del suelo"], ["Espejo", "1,20 × 0,95 m"]], ir: 8 },
    { id: "estante", name: "Estantería con luz", specs: [["Fondo", "20 cm"], ["Dónde", "Detrás de la pared de la ducha"]], ir: 8 },
    { id: "ducha", name: "Ducha", specs: [["Espacio", "1,79 × 1,23 m"], ["Altura libre", "2,50 m"]], ir: 9 },
    { id: "banco", name: "Banco de ducha", specs: [["Fondo", "35 cm"], ["Largo", "El de toda la ducha"]], ir: 9 }],
  tec: [
    { t: "Luminarias", d: "viv-8-iluminacion.svg", n: "Cuadro de la lámina A109. La potencia de L1, según el catálogo de Kreon.", c: ["Ref.", "Modelo", "Características", "Uds."], f: [
      ["L1", "Kreon Inti 80 fixed", "LED empotrado, 12 W, 825 lm, 3000 K, Ø 95 mm, blanco", "34"], ["L2", "Arkoslight Swap L", "LED empotrado, 940 lm, CRI > 90, aluminio y policarbonato, blanco mate", "14"], ["L3", "Faro Barcelona Danka LED", "Colgante, 6 W, 530 lm, acero y aluminio, oro satinado y negro mate", "3"], ["L4", "Faro Barcelona Mambo 450, ref. 64315-49", "Colgante con pantalla de ratán, Ø 45 cm, E27", "1"], ["L5", "LuxCambra Rondo 50", "Plafón textil, Ø 50 × 14 cm, 3 × 9 W, 2400 lm, 3000 K", "4"],
      ["L6", "Faro Barcelona Rem, ref. 29685-05", "Sobremesa, oro viejo y pantalla beis, 57 cm, E27 hasta 15 W, 2700 K", "4"], ["L7", "Vaughan Designs Farnham", "Sobremesa, latón y pantalla blanca, 60,7 cm, E27 máx. 60 W", "4"], ["L8", "Simig Piedra Travertine", "Plafón de travertino, policarbonato y madera, 18 W, 3000 K", "3"], ["L9", "ePrilux Viena, ref. 165525", "LED empotrado, 10 W, 800 lm, 4200 K, IP44, 100°, Ø 235 mm", "2"], ["L10", "Prios Cadance", "LED empotrado, 12 W, 820 lm, 120°, IP44", "4"]] },
    { t: "Superficies útiles", d: "viv-7-superficies.svg", n: "Medidas sobre el replanteo A103. Los nombres, por el mobiliario y las notas de la lámina A109.", f: [["Salón, comedor y cocina", "49,9 m²"], ["Dormitorio doble 1", "15,8 m²"], ["Despacho y paso", "15,5 m²"], ["Zona de juegos", "13,8 m²"], ["Dormitorio de dos camas", "12,8 m²"], ["Dormitorio doble 2", "11,1 m²"], ["Dormitorio individual", "8,2 m²"], ["Baño de las secciones", "7,5 m²"], ["Baño 2", "6,9 m²"], ["Sala con televisor", "6,6 m²"], ["Pasillo", "6,1 m²"], ["Aseo", "3,0 m²"], ["Total interior", "157 m²"], ["Terraza", "8,5 m²"]] },
    { t: "Tabiques y puertas", d: "viv-4-tabiques.svg", n: "Acotado en el replanteo A103, 1:50; el pasillo, medido sobre él.", f: [["Tabique nuevo", "12 cm"], ["Ancho del pasillo", "1,21 m"], ["Correderas empotradas", "11"], ["Pasos anchos", "1,20 y 1,25 m"], ["Paso al aseo", "0,79 m"]] },
    { t: "El baño", d: "viv-14-seccion-2.svg", n: "Acotado en las secciones 1 y 2, A101, 1:20.", f: [["Altura libre", "2,50 m"], ["Ducha", "1,79 × 1,23 m"], ["Rociador", "A 2,00 m"], ["Banco de obra", "35 cm de fondo"], ["Estantería", "20 cm de fondo, tras un panel de 10 cm"], ["Mueble de lavabo", "1,61 m"], ["Encimera", "A 85 cm"], ["Espejo", "1,20 × 0,95 m"]] }],
  laminas: [
    { t: "El proceso, capa a capa", n: "La misma planta con las capas de su AutoCAD encendidas de una en una. Ábrelas y pásalas una tras otra: encajan entre sí.", l: [["viv-1-estado-previo.svg", "Estado previo", "A102 · lo que ya estaba"], ["viv-2-derribo.svg", "Derribo", "A102 · la carpintería que se quita"], ["viv-3-obra-nueva.svg", "Obra nueva", "A102 · tabiques y correderas"], ["viv-4-tabiques.svg", "Tabiques", "A103 · en terracota, los nuevos"], ["viv-5-replanteo.svg", "Replanteo acotado", "A103 · 1:50"], ["viv-6-distribucion.svg", "Distribución", "A109 · mobiliario y sanitarios"], ["viv-7-superficies.svg", "Superficies útiles", "Medidas sobre la A103"], ["viv-8-iluminacion.svg", "Iluminación", "A109 · diez tipos de luminaria"]] },
    { t: "Ampliaciones", n: "Partes de la planta de distribución y las dos secciones del baño, a 1:20.", l: [["viv-9-cocina.svg", "Cocina y comedor", "Planta"], ["viv-10-banos.svg", "Baños y aseo", "Planta"], ["viv-11-dormitorios.svg", "Dormitorios", "Planta"], ["viv-12-juegos.svg", "Zona de juegos", "Planta"], ["viv-13-seccion-1.svg", "Baño, sección 1", "A101 · 1:20"], ["viv-14-seccion-2.svg", "Baño, sección 2", "A101 · 1:20"]] },
    { t: "Láminas originales", l: [["lam-obra-nueva", "Obra nueva y derribo", "A102 · 1:100 · A3 · diciembre de 2026"], ["lam-replanteo", "Replanteo", "A103 · 1:50 · A2 · diciembre de 2026"], ["lam-iluminacion", "Iluminación", "A109 · 1:50 · A2 · diciembre de 2026"], ["lam-bano", "Secciones del baño", "A101 · 1:20 · A3 · diciembre de 2026"]] }],
};

export const PATIO = {
  maqueta: { datos: "patio", caja: [-1827, -1199, 1817, 1196], alt: 380, sol: [0.5, -0.34], tintas: { 0: ["#5d5248", 0.9], 1: ["#5d5248", 0.9], 2: ["#4a3f37", 0.8], 3: ["#4a3223", 0.8], 4: ["#4a4238", 0.8], 5: ["#8b7e70", 0.6], 6: ["#8b7e70", 0.9], 7: ["#a99c8a", 1], 8: ["#b8664a", 1] },
    mats: M(["#efe7da", "#fbf7f0", "#e6ded1", "#fbf8f2"], ["#ab7142", "#cf9861"], ["#cfc6b8", "#e6dfd3"], ["#b9b0a2", "#c9c1b3"], ["#d6ccb8", "#e9e1d1", "#8f9a5c", "#c3c78c"], ["#e6dccd", "#f3ebdf", "#b06ba6", "#c983bd"], ["#dcdac6", "#e6e4d2", "#5f8a4a", "#74a05b"], ["#d99a2b", "#e8ae45"], ["#d8cdbd", "#e6ddcf", "#2c2623", "#3b3430"], ["#d9cfbf", "#e2d9c9", "#aaa193", "#b8afa1"], ["#dedbc8", "#e6e4d2", "#6d9c50", "#86b266"]) },
  pasos: [
    { n: "Planta", h: "La planta", p: "Gradas a un lado, la escuela al otro y, entre las dos, un eje con pérgolas y mesas a los lados.", e: { ver: { 4: 0 }, lin: { 4: 0 } } },
    { n: "Volumen", h: "Se levanta", p: "Las alturas salen de las secciones: 3,41 m las pérgolas y 2 m la última grada.", e: { az: -30, el: 42, sube: 1, ver: 1, lin: { 4: 1, 7: 0 } } },
    { n: "Jardín", h: "El jardín", p: "Enredadera sobre las pérgolas, flor en las jardineras y un árbol en cada banco triangular.", e: { az: -48, el: 36, mate: 1 } },
    { n: "Alzado", h: "El alzado", p: "El eje visto desde el sur, con las medidas tomadas de las secciones 11 y 12, en metros.", largo: 1.2, e: { az: 0, el: 0, alt: 640, pie: -100, hueco: "ancho", ver: { 0: 0, 5: 0 }, lin: { 0: 0, 5: 0, 8: 1 } } },
    { n: "Pérgola", h: "Bajo la pérgola", p: "El paso central, de piedra, con bancos de madera que salen de las jardineras.", img: ["patio-pergola", 1920, 1353], vista: [1171, 0, -90], e: { az: 0, el: 90, alt: 380, mate: 0, ver: { 0: 1, 5: 1 }, lin: { 0: 1, 5: 1, 8: 0 } } },
    { n: "Mesas", h: "Las mesas", p: "Ocho mesas de madera y hormigón, repartidas a los dos lados del eje.", img: ["patio-mesas", 1320, 929], vista: [-1016, 698, 78] },
    { n: "Bancos", h: "Bancos con árbol", p: "El banco rodea la jardinera y el árbol le da sombra.", img: ["patio-banco", 1920, 1353], vista: [-540, -660, 100] },
    { n: "De día", h: "De día", p: "El eje completo, desde las gradas hasta la escuela.", img: ["patio-dia", 1920, 1360], vista: [-1228, 0, 90] },
    { n: "De noche", h: "Y de noche", p: "La misma vista cuando oscurece, con las balizas del camino encendidas.", img: ["patio-noche", 1920, 1360], vista: [-1228, 0, 90], tr: "noche", largo: 1.5, e: { noche: 0.94 } },
    { n: "Camino", h: "El camino", p: "Una franja de madera bordea el patio por los dos lados, con luz a ras de suelo.", img: ["patio-camino", 1920, 1353], vista: [-99, -766, 84] }],
  fichas: [
    { id: "pergola", name: "Pérgolas", specs: [["Cuántas", "Dos, sobre el eje"], ["Tamaño", "6,5 × 8,6 m, unos 3,4 m de alto"], ["Encima", "Enredadera y guirnaldas de luz"]], ir: 4 },
    { id: "mesa", name: "Mesas con bancos", specs: [["Cuántas", "Ocho"], ["Tamaño", "1,84 m de largo"], ["Material", "Madera y hormigón"]], ir: 5 },
    { id: "banco", name: "Bancos con árbol", specs: [["Forma", "Triangular, con jardinera"], ["Cuántos", "Dos"]], ir: 6 },
    { id: "jardinera", name: "Jardineras", specs: [["Alto", "78 cm"], ["Banco", "De madera, volado"]], ir: 4 },
    { id: "camino", name: "Camino de madera", specs: [["Dónde", "Junto a los dos muros"], ["Luz", "Balizas bajas"]], ir: 9 },
    { id: "farola", name: "Farolas", specs: [["Forma", "En ángulo, negras"], ["Dónde", "Junto a las pérgolas"]], ir: 6 }],
  tec: [
    { t: "Conjunto", d: "patio-2-planta.svg", n: "Medido sobre la planta A104, 1:500.", f: [["Patio", "36,4 × 24 m"], ["Superficie", "Unos 870 m²"], ["Pérgolas", "2, de 6,5 × 8,6 m (56 m² cada una)"], ["Mesas con bancos", "8"], ["Bancos con árbol", "2, de unos 2,3 m de lado"], ["Travesaños por pérgola", "12"]] },
    { t: "Alturas", d: "patio-8-detalle-pergola.webp", n: "Medidas sobre las secciones 11 y 12, A105, 1:100.", f: [["Pérgola", "3,41 m"], ["Última grada", "2,01 m"], ["Jardineras", "0,78 m"], ["Mesas", "0,67 m"]] },
    { t: "Gradas", d: "patio-9-detalle-gradas.webp", n: "Medidas sobre la sección 12.", f: [["Escalones", "6"], ["Fondo de cada uno", "1 m"], ["Subida de cada uno", "Unos 35 cm"]] }],
  laminas: [
    { t: "Planta", n: "De su lámina A104, mayo de 2026.", l: [["patio-1-conjunto.svg", "Patio y escuela", "A104 · 1:500"], ["patio-2-planta.svg", "El patio", "Ampliación de la A104"], ["patio-5-gradas.svg", "Gradas y plaza", "Ampliación de la A104"], ["patio-3-pergolas.svg", "Pérgolas y jardineras", "Ampliación de la A104"], ["patio-4-mesas.svg", "Mesa y banco con árbol", "Ampliación de la A104, con las lamas"]] },
    { t: "Secciones", n: "De su lámina A105, a 1:100, con las sombras de Revit.", l: [["patio-6-seccion-11.webp", "Sección 11", "Transversal, por una pérgola"], ["patio-7-seccion-12.webp", "Sección 12", "Longitudinal, de las gradas a la escuela"], ["patio-8-detalle-pergola.webp", "La pérgola", "Ampliación de la sección 11"], ["patio-9-detalle-gradas.webp", "Las gradas", "Ampliación de la sección 12"]] }],
};
