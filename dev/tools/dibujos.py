"""Los dibujos de elaboración: saca de los PDF de Noa (AutoCAD y Revit) cada vista por separado y por capas, en SVG, para verlas nítidas a cualquier aumento.
Solo cambia el color y el grosor de las líneas para que se lean igual en toda la web; la geometría es la suya. Los textos del cajetín no se copian.
  python dev/tools/dibujos.py [vivienda|vivienda_mas|cafeteria|cafeteria_mas|patio|panel|piso|cocina|todo]   → assets/dibujos
De la cocina solo hay exportadas las dos láminas del piso (piso()): sus vistas se dibujan desde las piezas de su modelo con axo.js, y así se dice en la web."""
import asyncio, json, math, sys
from pathlib import Path
import pymupdf
sys.path.insert(0, str(Path(__file__).parent))
from planos import OBRA, PT, busca, dibujos, TMP, ROOT
SAL = Path(ROOT) / "assets" / "dibujos"; SAL.mkdir(exist_ok=True)
TIN, MED, CLA, TER, OCR, REL, SUA = "#2a2420", "#6d6156", "#b9ad9d", "#b8664a", "#d3941a", "#4a3f37", "#e8dfd1"

class Hoja:
    """un dibujo: trazos y rellenos agrupados por estilo. marco: (x0, y0, x1, y1) en las unidades de salida; f lleva cada punto del PDF a ellas"""
    def __init__(s, marco, dec=1): s.m, s.dec, s.E, s.T, s.vis = marco, dec, {}, [], set()
    def n(s, v): r = f"{v:.{s.dec}f}"; r = r.rstrip("0").rstrip(".") if "." in r else r; return "0" if r in ("-0", "") else r
    def pon(s, D, f, regla):
        x0, y0, x1, y1 = s.m; k = s.n; g = (x1 - x0) / 1000
        for d in D:
            e = regla(d)
            if not e: continue
            col, w, rel = e; a = []; ult = None
            for i in d["items"]:
                if i[0] == "l": P = [f(tuple(i[1])), f(tuple(i[2]))]
                elif i[0] == "c": P = [f(tuple(q)) for q in i[1:5]]
                elif i[0] == "re": r = i[1]; P = [f(q) for q in ((r.x0, r.y0), (r.x1, r.y0), (r.x1, r.y1), (r.x0, r.y1), (r.x0, r.y0))]
                elif i[0] == "qu": q = i[1]; P = [f(tuple(v)) for v in (q.ul, q.ur, q.lr, q.ll, q.ul)]
                else: continue
                if all(p[0] < x0 or p[0] > x1 or p[1] < y0 or p[1] > y1 for p in P): continue
                q = [(k(p[0] - x0), k(p[1] - y0)) for p in P]
                if not rel:
                    c = (i[0], *(tuple(q) if q[0] <= q[-1] else tuple(q[::-1])), col, w)
                    if c in s.vis or (i[0] == "l" and q[0] == q[1]): continue
                    s.vis.add(c)
                if ult != q[0]: a.append(f"M{q[0][0]} {q[0][1]}")
                a.append(("C" if i[0] == "c" else "L") + " ".join(f"{x} {y}" for x, y in q[1:])); ult = q[-1]
            if a: s.E.setdefault((col, w, rel), []).append("".join(a) + ("Z" if rel else ""))
    def poli(s, geo, rel, col=None, w=0):
        x0, y0 = s.m[:2]
        for p in getattr(geo, "geoms", [geo]): s.E.setdefault((col, w, rel), []).append("".join("M" + "L".join(f"{s.n(x - x0)} {s.n(y - y0)}" for x, y in list(r.coords)[:-1]) + "Z" for r in (p.exterior, *p.interiors)))
    def capa(s, geo, rel, col, w):      # rellenos y trazos en orden, para lo que se tapa
        x0, y0, x1, y1 = s.m; g = (x1 - x0) / 1000
        for p in getattr(geo, "geoms", [geo]): s.orden.append('<path d="' + "".join("M" + "L".join(f"{s.n(x - x0)} {s.n(y - y0)}" for x, y in list(r.coords)[:-1]) + "Z" for r in (p.exterior, *p.interiors)) + f'" fill="{rel}" fill-rule="evenodd"' + (f' stroke="{col}" stroke-width="{w * .82:.3g}" vector-effect="non-scaling-stroke"' if col else "") + "/>")
    def traza(s, L, col, w): x0, y0, x1, _ = s.m; s.orden.append('<path d="M' + "L".join(f"{s.n(x - x0)} {s.n(y - y0)}" for x, y in L) + f'" stroke="{col}" stroke-width="{w * .82:.3g}" vector-effect="non-scaling-stroke"/>')
    def texto(s, x, y, t, tam, col=TIN, rot=0, peso=500, anc="middle"): s.T.append(f'<text x="{s.n(x - s.m[0])}" y="{s.n(y - s.m[1])}" font-size="{s.n(tam)}" fill="{col}" font-weight="{peso}" text-anchor="{anc}" dominant-baseline="central"{f""" transform="rotate({rot} {s.n(x - s.m[0])} {s.n(y - s.m[1])})" """ if rot else ""}>{t}</text>')
    def guarda(s, n):
        x0, y0, x1, y1 = s.m; W, H = x1 - x0, y1 - y0; g = W / 1000; o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s.n(W)} {s.n(H)}" width="{round(W / g * 1.6)}" height="{round(H / g * 1.6)}"><rect width="100%" height="100%" fill="#fff"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">']
        for (col, w, rel), P in sorted(s.E.items(), key=lambda k: (k[0][2] is None, 0)): o.append(f'<path d="{"".join(P)}"' + (f' fill="{rel}" fill-rule="evenodd"' if rel else "") + (f' stroke="{col}" stroke-width="{w * .82:.3g}" vector-effect="non-scaling-stroke"' if col and w else "") + "/>")
        o += getattr(s, "orden", []); t = "".join(o) + "</g>" + (f'<g font-family="Arial, Helvetica, sans-serif">{"".join(s.T)}</g>' if s.T else "") + "</svg>"; (SAL / f"{n}.svg").write_text(t, encoding="utf-8"); print(f"{n}.svg {len(t) / 1024:.0f} KB")

def capas(**R):
    """regla por capa: nombre → (color, grosor) para trazos; None la quita"""
    return lambda d: (lambda e: e and d["type"] == "s" and (*e, None))(R.get(d["layer"], R.get("_")))
def relleno(capa, rel): return lambda d: d["layer"] == capa and d["type"] in ("fs", "f") and (None, 0, rel)

def vivienda():
    from shapely.geometry import Polygon, LineString, box
    from shapely.ops import unary_union
    P = "ABP2 Habitatge Flexible/Planols/"; S = 50 * PT; A, L, E = (dibujos(P + f) for f in ("04_Replanteig.pdf", "06_Iluminació.pdf", "enderroc.pdf")); OX, OY = 866, 565
    a = lambda p: ((p[0] - OX) * S, (p[1] - OY) * S); b = lambda p: a((p[0] * 0.993 + 370.8, p[1] * 0.9928 - 50.2)); c = lambda p: a((p[0] * 1.986 - 119.2, p[1] * 1.9865 - 323.0)); M = (-775, -835, 800, 832)
    J = json.load(open(Path(ROOT) / "assets/planos/vivienda.json", encoding="utf-8")); pol = lambda p: Polygon(list(zip(p["r"][0][::2], p["r"][0][1::2])), [list(zip(r[::2], r[1::2])) for r in p["r"][1:]]).buffer(0)
    vie, nue = (unary_union([pol(p) for p in J["p"] if p["g"] == g]).buffer(.4, join_style=2).buffer(-.4, join_style=2) for g in (0, 1)); MB = ("I-FURN", "2- Mobiliari", "7- Sanitaris", "Q-SPCQ", "P-SANR-FIXT", "Q-CASE", "A-GENM")
    fin = {"Fusteria end-obra": (MED, .7)}
    h = Hoja(M); h.pon(E, c, capas(**{"Murs end-obra": (TIN, 1.5), **fin, "Enderroc": (MED, .9)})); h.guarda("viv-1-estado-previo")
    h = Hoja(M); h.pon(E, c, capas(**{"Murs end-obra": (CLA, 1.1), "Fusteria end-obra": (CLA, .7), "Enderroc": (OCR, 2.6)})); h.guarda("viv-2-derribo")
    h = Hoja(M); h.pon(E, c, capas(**{"Murs end-obra": (CLA, 1.1), "Fusteria end-obra": (CLA, .7), "Obra nova": (TER, 1.8)})); h.guarda("viv-3-obra-nueva")
    muros = lambda h, r=REL: (h.poli(vie, r), h.poli(nue, r)); fus = {"3- Fusteria": (MED, .7), "3- Projecció": (CLA, .6), "4- Projecció Disc": (CLA, .8)}
    h = Hoja(M); h.poli(vie, REL); h.poli(nue, TER); h.pon(A, a, capas(**fus)); h.guarda("viv-4-tabiques")
    h = Hoja((-835, -915, 915, 905)); muros(h, "#cbbfae"); h.pon(A, a, capas(**{**fus, "1- Murs": (MED, .7), "T4.6.Txt": (TER, .7)}))
    for bl in pymupdf.open(OBRA / (P + "04_Replanteig.pdf"))[0].get_text("dict")["blocks"]:
        for l in bl.get("lines", []):
            t = "".join(q["text"] for q in l["spans"]).strip(); x = l["bbox"]
            if t.replace(",", "").isdigit() and 400 < x[0] < 1372 and 60 < x[1] < 1064: h.texto(*a(((x[0] + x[2]) / 2, (x[1] + x[3]) / 2)), t, 11.5, "#8f4a33", -90 if abs(l["dir"][1]) > .5 else 0)
    h.guarda("viv-5-replanteo")
    mob = {k: (MED, .7) for k in MB}
    G = dibujos(P + "03_Planta proposta.pdf"); g5 = lambda p: a((p[0] * .9932 + 52.8, p[1] * .9932 + 7.5)); pro = {"3- Projecció": (CLA, .6), "4- Discontinua": (CLA, .8), "4- Projecció Disc": (CLA, .8)}      # la A105, casada por sus muros con la A103
    h = Hoja(M); h.pon(G, g5, capas(**{**mob, **pro, "1- Murs": (TIN, 1.3), "3- Fusteria": (MED, .7)})); h.pon(G, g5, relleno("6- Trames", REL)); h.guarda("viv-6-distribucion")
    # superficies: cada estancia con su medida, la misma cuenta que la ficha técnica
    mu = unary_union([vie, nue]); pu = unary_union([pol(p).buffer(4, join_style=2) for p in J["p"] if p["g"] == 2]); ve = unary_union([LineString(list(zip(v[::2], v[1::2]))).buffer(2) for l in J["l"] if l["g"] == 4 for v in l["v"]]); su = pol([p for p in J["p"] if p["g"] == 6][0]).difference(unary_union([box(661, -150, 760, 800), box(-60, 744, 700, 800), box(-735, 560, -693, 790), box(-292, 744, -29, 800)]))
    N = [("Salón, comedor y cocina", "49,9", -60, -420), ("Dormitorio doble 1", "15,8", -500, 560), ("Despacho y paso", "15,5", 480, 215), ("Zona de juegos", "13,8", -392, 20), ("Dos camas", "12,8", 150, 600), ("Dormitorio doble 2", "11,1", 495, 560), ("Individual", "8,2", -165, 590), ("Baño 1", "7,5", 185, 110), ("Baño 2", "6,9", -90, 110), ("Sala con televisor", "6,6", 470, -60), ("Pasillo", "6,1", -290, 312), ("Aseo", "3,0", -132, -90), ("Terraza", "8,5", 672, -480)]; TI = ["#f3e6d3", "#f0dccf", "#e6e8d6", "#f5ecd9", "#e9dccb", "#eddccf", "#e3e6d8", "#dfe7e4", "#dfe7e4", "#f1e3d6", "#efe8dc", "#dfe7e4", "#e2e8d3"]
    h = Hoja(M); lib = su.difference(unary_union([mu, pu, ve])).buffer(-4, join_style=2).buffer(4, join_style=2); pat = box(-55, -150, 14, -5)
    from shapely.geometry import Point
    for g in lib.geoms:
        k = [i for i, q in enumerate(N) if g.contains(Point(q[2], q[3]))]
        if k: h.poli(g.difference(pat), TI[k[0]])
    muros(h); h.pon(A, a, capas(**{"3- Fusteria": (MED, .6)}))
    for n, m, x, y in N: d = 26 if len(n) < 11 else 21; h.texto(x, y - 16, n, d, TIN); h.texto(x, y + 16, f"{m} m²", 28, "#8f4a33", 0, 700)
    h.guarda("viv-7-superficies")
    h = Hoja(M); h.pon(L, b, capas(**{**{k: (CLA, .5) for k in MB}, "1- Murs": (MED, 1)})); h.pon(L, b, relleno("6- Trames", CLA)); rojo = lambda d: d["type"] == "s" and d.get("color") and d["color"][0] > .85 and d["color"][1] < .2 and (TER, 1.6, None); h.pon(L, b, rojo)
    for w in pymupdf.open(OBRA / (P + "06_Iluminació.pdf"))[0].get_text("words"):
        if w[4][0] == "L" and w[4][1:].isdigit(): x, y = b(((w[0] + w[2]) / 2, (w[1] + w[3]) / 2)); -775 < x < 800 and h.texto(x, y, w[4], 15, TIN)
    h.guarda("viv-8-iluminacion")
    q = {**{k: (MED, 1) for k in MB}, **pro, "1- Murs": (TIN, 1.8), "3- Fusteria": (MED, .9)}
    for n, m in (("viv-9-cocina", (-30, -590, 640, -150)), ("viv-10-banos", (-250, -230, 300, 262)), ("viv-11-dormitorios", (-745, 365, 690, 800)), ("viv-12-juegos", (-610, -240, -215, 262))): h = Hoja(m, 2); h.pon(G, g5, capas(**q)); h.pon(G, g5, relleno("6- Trames", REL)); h.guarda(n)
    Z = dibujos(P + "02_Seccion1.pdf"); Sb = 20 * PT; f = lambda p: (p[0] * Sb, p[1] * Sb); esc = lambda *r: tuple(v * Sb for v in r); R = lambda d: d["type"] == "s" and ({"1- Murs": (TIN, 1.6), "T4.6.Txt": (TER, 1), "a_PERS": (CLA, 1)}.get(d["layer"], (TIN, .9)) + (None,)); T = lambda d: d["type"] == "fs" and d["layer"] in ("9- Trama", "6- Trames") and (None, 0, REL)
    for n, m in (("viv-13-seccion-1", (70, 60, 505, 628)), ("viv-14-seccion-2", (518, 60, 1175, 628))): h = Hoja(esc(*m), 2); h.pon(Z, f, T); h.pon(Z, f, R); h.guarda(n)

def cafeteria():
    C = "ABP4 Cafeteria (1r)/Planols/"; f = lambda p: p; fino = lambda d: d["type"] == "s" and d["layer"] not in ("PDF5_Geometría",) and ((TIN, 1.5) if (d.get("width") or 0) > .4 else (TIN, 1) if d["layer"] in ("Barra", "gruix mobles") else (MED, .8)) + (None,)
    D1, D2 = dibujos(C + "Detall barra (1).pdf"), dibujos(C + "Detall barra (2).pdf")
    for n, D, m in (("cafe-1-barra-modulos", D1, (172, 648, 830, 968)), ("cafe-2-barra-cubierta", D1, (172, 160, 830, 480)), ("cafe-3-alzado-exterior", D2, (46, 146, 838, 572)), ("cafe-4-alzado-interior", D2, (926, 148, 1608, 568)), ("cafe-5-bancada", D2, (54, 714, 842, 1070))): h = Hoja(m, 1); h.pon(D, f, fino); h.guarda(n)
    ct = lambda d: d["type"] == "s" and not (d["layer"] or "").startswith("PDF5") and ((TER, .8) if d["layer"] == "cotas" else (TIN, 1.9) if (d.get("width") or 0) > .8 else (TIN, 1.2) if (d.get("width") or 0) > .4 else (MED, .7)) + (None,)
    for n, pdf, m, tx in (("cafe-6-seccion-1", "planols seccions 1.pdf", (76, 106, 584, 668), 1), ("cafe-7-seccion-2", "planols seccions 1.pdf", (632, 104, 1628, 668), 1), ("cafe-8-seccion-5", "planols seccions 3.pdf", (84, 108, 584, 666), 0), ("cafe-9-situacion", "planols seccions 1.pdf", (98, 776, 540, 1012), 2)):
        h = Hoja(m, 2); h.pon(dibujos(C + pdf), f, ct); an = m[2] - m[0]
        for bl in pymupdf.open(OBRA / (C + pdf))[0].get_text("dict")["blocks"] if tx else []:
            for l in bl.get("lines", []):
                t = "".join(q["text"] for q in l["spans"]).strip(); x = l["bbox"]; cx, cy = (x[0] + x[2]) / 2, (x[1] + x[3]) / 2; num = t.replace(",", "").isdigit()
                if m[0] < cx < m[2] and m[1] < cy < m[3] and (num if tx == 1 else t.startswith("Secció ")): h.texto(cx, cy, t.replace("Secció", "Sección"), max(l["spans"][0]["size"], an / 85) if num else 9, "#8f4a33" if num else TIN, -90 if abs(l["dir"][1]) > .5 else 0)
        h.guarda(n)
    cafeteria_planta()

def cafeteria_planta():
    """la planta A102 llegó como imagen: aquí, los mismos elementos medidos sobre ella (assets/planos/cafeteria.json), en vectores"""
    from shapely.geometry import Polygon, box
    J = json.load(open(Path(ROOT) / "assets/planos/cafeteria.json", encoding="utf-8")); M = (-800, -520, 800, 525); q = lambda x, y: ((x - 481) * 2.296, (y - 288) * 2.296); pol = lambda p: Polygon(list(zip(p["r"][0][::2], p["r"][0][1::2])), [list(zip(r[::2], r[1::2])) for r in p["r"][1:]]).buffer(0)
    def base(h, claro=False):
        for l in J["l"]:
            for v in l["v"]: h.traza(list(zip(v[::2], v[1::2])), CLA, .7)
        for p in sorted((p for p in J["p"] if p["g"] in (1, 2, 3) and p["z"][1] > 40), key=lambda p: p["z"][1]): h.capa(pol(p), "#fff", CLA if claro else MED, .7)
        for g, m, t, L in [k[:4] for k in J["h"] if k[0] == 3]:
            for v in L:
                if len(v) > 6: h.traza(list(zip(v[::3], v[1::3])), CLA if claro else MED, .7)
        for p in J["p"]:
            if p["g"] == 0 and p["z"][1] > 90 and p["m"] == 0: h.capa(pol(p), REL, None, 0)
    h = Hoja(M); h.orden = []; base(h); h.guarda("cafe-10-planta")
    h = Hoja(M); h.orden = []
    for r, t in (((290, 84, 808, 490), "#f3e6d3"), ((152, 84, 286, 175), "#e6e8d6"), ((152, 179, 286, 350), "#dfe7e4"), ((152, 355, 286, 490), "#eddccf")): h.capa(box(*q(*r[:2]), *q(*r[2:])), t, None, 0)
    base(h, True)
    for n, m, x, y in (("Sala y barra", "111 m²", 505, 345), ("Almacén", "6 m²", 219, 134), ("Aseos", "12 m²", 219, 300), ("Bicicletas", "9 m²", 219, 420)): X, Y = q(x, y); h.capa(box(X - 78, Y - 36, X + 78, Y + 36), "#ffffffcc", None, 0); h.texto(X, Y - 14, n, 24, TIN); h.texto(X, Y + 15, m, 26, "#8f4a33", 0, 700)
    h.guarda("cafe-11-superficies")

def patio():
    A = "ABP5 Elements de jardí (1r)/Planols/"; D = dibujos(A + "Planta nova proposta.pdf"); f = lambda p: p
    def r(k):
        def g(d):
            if d["rect"].y0 > 600 and d["rect"].x1 < 450: return None                     # el rótulo de la vista
            if d["type"] == "s":
                c = d["color"]
                if c[0] > .9 and c[2] < .6: return (OCR, .5 * k, None)
                return ((MED, .7 * k, None) if c[0] > .3 else (TIN, (.32 if (d["width"] or 0) > .3 else .7) * k, None))
            if d["type"] == "f" and d.get("fill") and .7 < d["fill"][0] < .95: return (None, 0, SUA)
        return g
    for n, m, k, dec in (("patio-1-conjunto", (356, 316, 716, 640), 1, 1), ("patio-2-planta", (358, 318, 572, 463), 1, 2), ("patio-3-pergolas", (432, 360, 536, 422), 1.6, 2), ("patio-4-mesas", (411, 346, 470, 367), 1.6, 3), ("patio-5-gradas", (359, 320, 432, 462), 1.4, 3)): h = Hoja(m, dec); h.pon(D, f, r(k)); h.guarda(n)
    from PIL import Image
    g = pymupdf.open(OBRA / (A + "Seccions 1 Nova Proposta.pdf"))[0]                                   # las secciones llegan sombreadas, como imagen
    for n, c in (("patio-6-seccion-11", (893, 218, 1610, 395)), ("patio-7-seccion-12", (596, 580, 1672, 780)), ("patio-8-detalle-pergola", (1085, 222, 1500, 352)), ("patio-9-detalle-gradas", (620, 596, 960, 770))):
        z = 2800 / (c[2] - c[0]); p = g.get_pixmap(matrix=pymupdf.Matrix(z, z), clip=pymupdf.Rect(*c)); im = Image.frombytes("RGB", (p.width, p.height), p.samples).convert("L"); im = Image.merge("RGB", [im.point(lambda v, c=c_: int(c + (255 - c) * v / 255)) for c_ in (42, 36, 32)]); im.save(SAL / f"{n}.webp", quality=84, method=6); print(f"{n}.webp", im.size, (SAL / f"{n}.webp").stat().st_size // 1024, "KB")

def textos(h, f, m, tr=lambda p: p, k=1, pag=0, col=TIN, num="#8f4a33", fuera=(), tapa=None):
    """los textos de una lámina que caen dentro del marco m (en puntos del PDF); los números, en terracota"""
    for bl in pymupdf.open(busca(f))[pag].get_text("dict")["blocks"]:
        for l in bl.get("lines", []):
            t = "".join(q["text"] for q in l["spans"]).strip(); x = l["bbox"]; cx, cy = (x[0] + x[2]) / 2, (x[1] + x[3]) / 2
            if not t or not (m[0] < cx < m[2] and m[1] < cy < m[3]) or any(q in t for q in fuera) or (tapa and cx > tapa[0] and cy > tapa[1]): continue
            nu = t.replace(",", "").replace(".", "").replace(" ", "").isdigit(); ve = abs(l["dir"][1]) > .5; tam = l["spans"][0]["size"] * k
            if nu or ve: h.texto(*tr((cx, cy)), t, tam, num if ("," in t or "." in t) else col, -90 if ve else 0)
            else: h.texto(*tr((x[0], cy)), t, tam, col, 0, 500, "start")
def linea(k=1, cotas=(), quita=()):
    """trazos por grosor; las capas de cotas y lo que venga en rojo, en terracota"""
    def g(d):
        ca, w, c = d.get("layer") or "", d.get("width") or 0, d.get("color") or (0, 0, 0)
        if ca in quita: return None
        if d["type"] in ("f", "fs"):
            r = d.get("fill")
            if r and max(r) - min(r) < .1 and .02 < r[0] < .97: return (None, 0, REL if r[0] < .55 else "#cbbfae")
            return None
        if ca in cotas or (c[0] > .75 and c[1] < .35 and c[2] < .35): return (TER, .9 * k, None)
        return ((TIN, 1.7 * k) if w > .8 else (TIN, 1.1 * k) if w > .4 else (MED, .7 * k) if min(c) < .55 else (CLA, .6 * k)) + (None,)
    return g

def lupa(D):
    """el círculo de ampliación de un detalle recorta lo que lleva dentro: en el PDF lo hace una máscara, aquí se cortan los trazos"""
    from shapely.geometry import LineString, Point
    ci = max((d for d in D if any(i[0] == "c" for i in d["items"]) and abs(d["rect"].width - d["rect"].height) < 1), key=lambda d: d["rect"].width); r = ci["rect"]; R = r.width / 2; c = Point(r.x0 + R, r.y0 + R); C = c.buffer(R, 128); z = pymupdf.Rect(r.x0 - .3 * R, r.y0 - .3 * R, r.x1 + .3 * R, r.y1 + .3 * R); o = []
    for d in D:
        if d is ci or not z.contains(d["rect"]) or not pymupdf.Rect(d["rect"] + (-.1, -.1, .1, .1)).intersects(r): o.append(d); continue
        if d["type"] in ("f", "fs"):
            if d.get("fill") and min(d["fill"]) > .97: continue
            P = [tuple(v) for i in d["items"] for v in (i[1:3] if i[0] == "l" else (i[1].tl, i[1].tr, i[1].br, i[1].bl) if i[0] == "re" else (i[1].ul, i[1].ur, i[1].lr, i[1].ll) if i[0] == "qu" else ())]
            if len(P) > 2:
                from shapely.geometry import MultiPoint
                q = MultiPoint(P).convex_hull.intersection(C)
                if q.geom_type == "Polygon" and not q.is_empty: v = [pymupdf.Point(*k) for k in q.exterior.coords]; o.append({**d, "type": "f", "items": [("l", a, b) for a, b in zip(v, v[1:])]})
            continue
        it = []
        for i in d["items"]:
            if i[0] == "l": L = [tuple(i[1]), tuple(i[2])]
            elif i[0] == "c": p = [tuple(k) for k in i[1:5]]; L = [tuple(sum(b * q[e] for b, q in zip(((1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3), p)) for e in (0, 1)) for t in [n / 16 for n in range(17)]]
            elif i[0] == "re": q = i[1]; L = [(q.x0, q.y0), (q.x1, q.y0), (q.x1, q.y1), (q.x0, q.y1), (q.x0, q.y0)]
            else: q = i[1]; L = [tuple(k) for k in (q.ul, q.ur, q.lr, q.ll, q.ul)]
            if len(set(L)) < 2: continue
            g = LineString(L).intersection(C)
            for s in getattr(g, "geoms", [g]):
                if s.geom_type == "LineString": v = [pymupdf.Point(*k) for k in s.coords]; it += [("l", a, b) for a, b in zip(v, v[1:])]
        if it: o.append({**d, "items": it})
    return o

def vivienda_mas():
    """lo que llegó con el resto del Drive: el baño en planta, en sección y en detalle (solo de Noa) y la antropometría (en equipo)"""
    P = "ABP2 Habitatge Flexible/Planols/"; f = lambda p: p; C = ("8- Cotes",)
    for n, pdf, m, co, ta in (("viv-15-bano-planta", "PLANTA.pdf", (26, 28, 1040, 690), C, (996, 668)), ("viv-16-seccion-3", "03_Seccion2.pdf", (92, 54, 436, 640), ("T4.6.Txt",), None), ("viv-17-seccion-4", "03_Seccion2.pdf", (470, 54, 1166, 640), ("T4.6.Txt",), None),
                          ("viv-18-detalle-inodoro", "04_Detalle1.pdf", (122, 84, 1106, 726), C, (978, 655)), ("viv-19-detalle-mueble", "05_Detalle2.pdf", (232, 82, 856, 770), C, None)):
        h = Hoja(m, 2); D = [d for d in dibujos(P + pdf) if not (ta and d["rect"].x0 > ta[0] and d["rect"].y0 > ta[1])]; h.pon(lupa(D) if "detalle" in n else D, f, linea(1, co)); textos(h, P + pdf, m, fuera=("SECCI",), tapa=ta); h.guarda(n)
    for n, m in (("viv-20-antropometria-cocina-1", (58, 106, 338, 346)), ("viv-21-antropometria-cocina-2", (406, 106, 784, 350)), ("viv-22-antropometria-despacho-1", (70, 488, 304, 728)), ("viv-23-antropometria-despacho-2", (398, 488, 536, 728))):
        h = Hoja(m, 2); h.pon(dibujos(P + "01_Antropometria.pdf"), f, linea(1, ("T4.6.Txt", "11- Antropometria"))); h.guarda(n)

def cafeteria_mas():
    """la versión de marzo y las dos secciones de la barra que faltaban"""
    C = "ABP4 Cafeteria (1r)/Planols/"; f = lambda p: p; R = "Distribucio_merged.pdf"
    for n, pag, m, k in (("cafe-12-marzo-planta", 0, (328, 268, 1944, 1306), 1), ("cafe-13-marzo-seccion-3", 1, (1040, 90, 1560, 398), 1), ("cafe-14-marzo-seccion-4", 1, (74, 746, 886, 1064), 1), ("cafe-15-marzo-seccion-5", 1, (1040, 488, 1564, 812), 1), ("cafe-16-primer-estudio", 2, (46, 146, 806, 396), 1)):
        gi = pymupdf.open(busca(C + R))[pag].rotation_matrix; h = Hoja(m, 1 if pag == 0 else 2); h.pon(dibujos(C + R, pag), lambda p: tuple(pymupdf.Point(*p) * gi), linea(k) if pag < 2 else (lambda d: d["type"] == "s" and ((TIN, 1.2) if (d.get("width") or 0) > .4 else (MED, .8)) + (None,))); h.guarda(n)
    for n, m in (("cafe-17-seccion-3", (62, 106, 556, 650)), ("cafe-18-seccion-4", (638, 102, 1592, 650))):
        h = Hoja(m, 2); D = dibujos(C + "planols seccions 2.pdf"); h.pon(D, f, lambda d: d["type"] == "s" and not (d["layer"] or "").startswith("PDF5") and ((TER, .8) if d["layer"] == "cotas" else (TIN, 1.9) if (d.get("width") or 0) > .8 else (TIN, 1.2) if (d.get("width") or 0) > .4 else (MED, .7)) + (None,))
        an = m[2] - m[0]
        for bl in pymupdf.open(busca(C + "planols seccions 2.pdf"))[0].get_text("dict")["blocks"]:
            for l in bl.get("lines", []):
                t = "".join(q["text"] for q in l["spans"]).strip(); x = l["bbox"]; cx, cy = (x[0] + x[2]) / 2, (x[1] + x[3]) / 2
                if t.replace(",", "").isdigit() and m[0] < cx < m[2] and m[1] < cy < m[3]: h.texto(cx, cy, t, max(l["spans"][0]["size"], an / 85), "#8f4a33", -90 if abs(l["dir"][1]) > .5 else 0)
        h.guarda(n)

def panel():
    """el panel A1 del patio, sin las marcas de corte"""
    from PIL import Image
    g = pymupdf.open(busca("ABP5 Elements de jardi (1r)/Planols/Maquetacio panell - A1.pdf"))[0]; k = g.rect.width / 1202; c = pymupdf.Rect(51 * k, 52 * k, 1149 * k, 1648 * k); z = 2000 / c.width; p = g.get_pixmap(matrix=pymupdf.Matrix(z, z), clip=c); im = Image.frombytes("RGB", (p.width, p.height), p.samples); im.save(SAL / "patio-10-panel.webp", quality=82, method=6); print("patio-10-panel.webp", im.size, (SAL / "patio-10-panel.webp").stat().st_size // 1024, "KB")

def piso():
    """el piso Diagonal, en equipo: sus dos láminas, sin el cajetín, y la zona de la cocina ampliada"""
    from shapely.geometry import box
    A = "ABP3 Cuina (1r)/Planols/"; f = lambda p: p; CO = box(1183, 472, 1362, 706)      # la zona de la cocina de Noa en la CO 1
    for n, pdf, m, col in (("cocina-6-piso", "CO 1 - Elements constructius.pdf", (66, 212, 1432, 976), 1), ("cocina-7-piso-electricidad", "CO 2 - Electricitat_iluminacio.pdf", (76, 206, 1440, 1016), 0), ("cocina-8-cocina-en-el-piso", "CO 2 - Electricitat_iluminacio.pdf", (1096, 496, 1420, 756), 0)):
        h = Hoja(m, 1 if n != "cocina-8-cocina-en-el-piso" else 2); col and h.poli(CO, "#f1d8ca"); h.pon(dibujos(A + pdf), f, linea(1)); col and textos(h, A + pdf, m); h.guarda(n)

def cocina():
    """vistas de la maqueta de la cocina: las mismas piezas de su modelo. A línea y con sus cotas para los planos; en papel, con el color de sus familias de Revit, para la portada y las fichas.
    Usa las piezas sin aligerar: NOA_FINO=1 con dev/blender/papel.py y planos.py cocina"""
    from web import disco, launch, async_playwright; import io; from PIL import Image, ImageChops
    TODO = (-243, -243, 224, 246); PLANOS = [   # nombre, alto (el), giro (az), caja, z0, z1, grupos que no se ven, grupo de cotas
        ("cocina-1-planta", 90, 0, TODO, 0, 0, (7,), 8), ("cocina-2-alzado-bancada", 0, -90, (-240, -243, 220, 246), -48, 268, (3, 4, 7), 9), ("cocina-3-alzado-horno", 0, 0, (-262, -243, 256, 246), -48, 268, (3, 4, 7), 10),
        ("cocina-4-alzado-isla", 0, -90, (-140, -110, 20, 200), -48, 240, (0, 1, 2, 5), 11), ("cocina-5-axonometria", 33, -42, TODO, 0, 239, (), 0)]
    VISTAS = [  # nombre, px, fondo, el, az, centro en cm, píxeles por cm, grupos que no se ven
        ("cocina-v-isla", (1200, 675), "#b8664a", 27, -40, (-18, 10, 98), 1.98, ()), ("cocina-v-mesa", (1200, 675), "#b8664a", 25, -58, (-46, 92, 84), 3.3, ()), ("cocina-v-bancada", (1200, 675), "#b8664a", 21, -68, (120, -40, 105), 2.6, (3, 4, 7)), ("cocina-v-planta", (1200, 675), "#b8664a", 90, 0, (-8, 2, 0), 1.32, (7,)),
        ("cocina-p-isla", (560, 700), "#e6dccb", 32, -40, (-62, 50, 45), 1.95, (0, 1, 2, 5, 7)), ("cocina-p-sillas", (560, 700), "#e6dccb", 22, -130, (-100, 128, 44), 4.7, (0, 1, 2, 3, 5, 7)), ("cocina-p-lampara", (560, 700), "#e6dccb", 14, -48, (-62, 128, 160), 3.7, (0, 1, 2, 4, 5)), ("cocina-p-campana", (560, 700), "#e6dccb", 20, -40, (-42, -10, 165), 3.6, (0, 1, 2, 4, 5)),
        ("cocina-p-grifo", (560, 700), "#e6dccb", 30, -62, (152, -24, 96), 5.6, (3, 4, 7)), ("cocina-p-cafetera", (560, 700), "#e6dccb", 22, -62, (164, -135, 106), 9, (3, 4, 7))]
    async def m():
        async with async_playwright() as p:
            b = await launch(p, "intel"); pg = await b.new_page(viewport={"width": 1400, "height": 1000}, device_scale_factor=2); await pg.route("http://noa.test/**", disco); await pg.route("http://noa.test/fina.json", lambda r: r.fulfill(path=TMP / "planos" / "cocina_fina.json", content_type="application/json")); pg.on("pageerror", lambda e: print("ERROR", e)); pg.on("console", lambda k: print(k.text) if k.type == "error" else None)
            await pg.goto("http://noa.test/index.html"); await pg.evaluate("document.fonts.ready"); print(await pg.evaluate("""async () => { const { Axo } = await import("./axo.js?dib"), { COCINA } = await import("./cocina.js?dib"), m = COCINA.maqueta; document.body.innerHTML = '<div id="f" style="position:fixed;left:0;top:0;width:1400px;height:1000px;background:#fff;z-index:99"><canvas id="a" style="position:absolute;inset:0;width:100%;height:100%"></canvas><canvas id="b" style="position:absolute;inset:0;width:100%;height:100%"></canvas></div>';
              const w = Array(11).fill(["#ffffff", "#ffffff", "#ffffff", "#ffffff"]); w[0] = ["#ffffff", "#4a3f37", "#ffffff", "#4a3f37"]; [[4, "#f3ebdf"], [5, "#e8dccd"], [6, "#dbd0c1"], [7, "#ebe4d9"], [10, "#ece3d6"]].forEach(([i, c]) => (w[i] = [c, c, c, c])); const t = Object.fromEntries([0,1,2,3,4,5,6,7].map((g) => [g, ["#2a2420", g ? 1 : 1.3]])); for (const g of [8, 9, 10, 11]) t[g] = ["#b8664a", 1];
              window.A = new Axo(document.querySelector("#a"), { datos: "fina.json", mats: w, tintas: t }); await A.carga(); window.LIN = [w, t]; window.COL = [m.mats, m.tintas]; window.g12 = (f) => Array.from({ length: 12 }, (_, i) => f(i));
              window.pon = ([mats, tintas], W, H, fondo) => { if (A.mats !== mats) { A.mats = mats; A.tintas = tintas; A.monta(); } const d = document.querySelector("#f"); d.style.width = W + "px"; d.style.height = H + "px"; d.style.background = fondo; A.tam(W, H, 2); }; return "motor listo"; }"""))
            for n, el, az, (x0, y0, x1, y1), z0, z1, fuera, cg in PLANOS:
                await pg.evaluate("""([el, az, c, z0, z1, fuera, cg]) => { pon(LIN, 1400, 1000, "#fff"); const r = (az * Math.PI) / 180, s = (el * Math.PI) / 180, zt = el > 85 ? 0 : z1 - z0, W = Math.abs(Math.cos(r)) * (c[2] - c[0]) + Math.abs(Math.sin(r)) * (c[3] - c[1]) + (el > 85 ? 90 : 40), H = (Math.abs(Math.sin(r)) * (c[2] - c[0]) + Math.abs(Math.cos(r)) * (c[3] - c[1])) * Math.sin(s) + zt * Math.cos(s) + (el > 85 ? 60 : 24), esc = Math.min(1360 / W, 960 / H);
                  A.mira({ c: [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2, el > 85 ? 0 : (z0 + z1) / 2], az, el, esc, s: [700, 500] }); const ve = g12((i) => (i > 7 ? +(i === cg) : +!fuera.includes(i))); A.pinta({ sube: g12(() => 1), mate: g12(() => 0), ver: ve, lin: ve, trz: g12(() => 1), abre: 0, noche: 0, enc: [0, 0, 0], fondo: [1, 1, 1], sombra: 0, gros: 1.1, trazo: 1, cono: null, liso: 1 }); A.conTextos = true; A.textos(document.querySelector("#b"), g12((i) => (i > 7 ? ve[i] : 0)), "#8f4a33"); }""", [el, az, [x0, y0, x1, y1], z0, z1, list(fuera), cg])
                im = Image.open(io.BytesIO(await pg.screenshot())).convert("RGB"); bb = ImageChops.difference(im, Image.new("RGB", im.size, (255, 255, 255))).getbbox(); im = im.crop((max(0, bb[0] - 50), max(0, bb[1] - 50), min(im.width, bb[2] + 50), min(im.height, bb[3] + 50))); im.save(SAL / f"{n}.webp", quality=88, method=6); print(f"{n}.webp", im.size, (SAL / f"{n}.webp").stat().st_size // 1024, "KB")
            for n, (W, H), fondo, el, az, c, esc, fuera in VISTAS:
                await pg.evaluate("""([W, H, fondo, el, az, c, esc, fuera]) => { pon(COL, W, H, fondo); A.mira({ c, az, el, esc, s: [W / 2, H / 2] }); const ve = g12((i) => (i > 7 || fuera.includes(i) ? 0 : 1)); A.pinta({ sube: g12(() => 1), mate: g12(() => 1), ver: ve, lin: ve, trz: g12(() => 1), abre: 0, noche: 0, enc: [0, 0, 0], fondo: [1, 3, 5].map((i) => parseInt(fondo.slice(i, i + 2), 16) / 255), sombra: el > 85 ? 0 : 1, gros: Math.max(1, Math.min(1.7, esc / 2.2)), trazo: 1, cono: null, liso: 0 }); A.conTextos = true; A.textos(document.querySelector("#b"), g12(() => 0), "#000"); }""", [W, H, fondo, el, az, list(c), esc, list(fuera)])
                im = Image.open(io.BytesIO(await pg.screenshot(clip={"x": 0, "y": 0, "width": W, "height": H}))).convert("RGB"); im.save(SAL / f"{n}.webp", quality=88, method=6); print(f"{n}.webp", im.size, (SAL / f"{n}.webp").stat().st_size // 1024, "KB")
            await b.close()
    asyncio.run(m())

if __name__ == "__main__":
    q = sys.argv[1] if len(sys.argv) > 1 else "todo"
    for n in ("vivienda", "vivienda_mas", "cafeteria", "cafeteria_mas", "patio", "panel", "piso", "cocina"):
        if q in (n, "todo") and n in globals(): globals()[n]()
