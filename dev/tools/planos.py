"""De los planos reales de Noa (PDF de AutoCAD y Revit) a las maquetas de papel de la web (axo.js). No se inventa geometría:
muros, puertas, muebles y luminarias salen de las capas de sus PDF; las alturas, de sus secciones. Escribe assets/planos/*.json y la luz de la vivienda.
  python dev/tools/planos.py vivienda|cafeteria|patio|cocina|todo      (dibuja además una hoja de control en TMP/planos)
Origen: la carpeta que mandó Noa (no está en el repositorio). Se puede cambiar con NOA_OBRA.
Unidades: centímetros; x hacia la derecha del plano, y hacia abajo, z hacia arriba.
Hace falta: python -m pip install pymupdf shapely mapbox_earcut opencv-python scipy"""
import json, math, os, sys
from pathlib import Path
import cv2, numpy as np, pymupdf, mapbox_earcut as earcut
from shapely.geometry import Polygon, MultiPolygon, LineString, Point, box
from shapely.ops import unary_union
sys.path.insert(0, str(Path(__file__).parent))
from comun import ROOT, TMP
sys.stdout.reconfigure(encoding="utf-8")
OBRA = Path(os.environ.get("NOA_OBRA") or Path(ROOT) / "Portfolio-20261224T091503Z-1-001" / "Portfolio")
SAL = Path(ROOT) / "assets" / "planos"; SAL.mkdir(exist_ok=True); PRU = TMP / "planos"; PRU.mkdir(exist_ok=True)
PT = 2.54 / 72                                           # un punto del PDF, en centímetros de papel

# ---------- lectura ----------
MAS = Path(ROOT) / "Portfolio-20261224-drive"               # lo que faltaba en la primera descarga, bajado de su Drive el 24 de diciembre
def busca(f): return next((d / f for d in (OBRA, MAS) if (d / f).exists()), OBRA / f)
def dibujos(f, pag=0): return pymupdf.open(busca(f))[pag].get_drawings()
def lineas(d):
    """cada trazo de un dibujo, como lista de puntos (las curvas, en tramos)"""
    o = []
    for i in d["items"]:
        if i[0] == "l": o.append([tuple(i[1]), tuple(i[2])])
        elif i[0] == "re": r = i[1]; o.append([(r.x0, r.y0), (r.x1, r.y0), (r.x1, r.y1), (r.x0, r.y1), (r.x0, r.y0)])
        elif i[0] == "qu": q = i[1]; o.append([tuple(q.ul), tuple(q.ur), tuple(q.lr), tuple(q.ll), tuple(q.ul)])
        elif i[0] == "c": a, b, c, e = [np.array(p) for p in i[1:5]]; o.append([tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * e) for t in np.linspace(0, 1, 6)])
    return o
def une(L, tol=0.6):
    """encadena los tramos que se tocan y quita los repetidos"""
    vis, T = set(), []
    for l in L:
        for a, b in zip(l, l[1:]):
            if math.dist(a, b) < 0.3: continue
            k = tuple(sorted((tuple(round(v / tol) for v in a), tuple(round(v / tol) for v in b))))
            if k in vis: continue
            vis.add(k); T.append((a, b))
    P = {}
    q = lambda p: (round(p[0] / tol), round(p[1] / tol))
    for i, (a, b) in enumerate(T): P.setdefault(q(a), []).append(i); P.setdefault(q(b), []).append(i)
    usado, S = set(), []
    for i, (a, b) in enumerate(T):
        if i in usado: continue
        usado.add(i); c = [a, b]
        for lado in (1, 0):
            while True:
                p = c[-1] if lado else c[0]; n = [j for j in P[q(p)] if j not in usado]
                if len(n) != 1: break
                j = n[0]; usado.add(j); x, y = T[j]; o = y if q(x) == q(p) else x
                c.append(o) if lado else c.insert(0, o)
        S.append(simplifica(c))
    return S
def simplifica(c, tol=0.5): return [tuple(p) for p in LineString(c).simplify(tol).coords] if len(c) > 2 else c

# ---------- escritura ----------
R1 = lambda v: round(float(v), 1) if abs(v - round(v)) > 0.05 else int(round(v))
def prisma(g, m, z0, z1, geo, t=0.0, tapa=None):
    """un volumen: grupo, material, alturas, anillos y triángulos de la tapa. t: cuándo se levanta dentro de su grupo (0–1)"""
    out = []
    for p in (geo.geoms if isinstance(geo, MultiPolygon) else [geo]):
        if p.is_empty or p.area < 1: continue
        an = [list(p.exterior.coords)[:-1]] + [list(i.coords)[:-1] for i in p.interiors]
        an = [a if (sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(a, a[1:] + a[:1])) > 0) == (k == 0) else a[::-1] for k, a in enumerate(an)]
        v = np.array([q for a in an for q in a], dtype=np.float64); fin = np.cumsum([len(a) for a in an]).astype(np.uint32)
        out.append({"g": g, "m": m, "z": [R1(z0), R1(z1)], "t": round(min(1., float(t)), 3), "r": [[R1(c) for q in a for c in q] for a in an], "i": [int(k) for k in earcut.triangulate_float64(v, fin)], **({"c": tapa} if tapa is not None else {})})
    return out
def trazos(g, L, z=0, m=None): return {"g": g, "z": z, "v": [[R1(c) for p in l for c in p] for l in L if len(l) > 1], **({"m": m} if m is not None else {})}
def guarda(n, D):
    s = json.dumps(D, separators=(",", ":")); (SAL / f"{n}.json").write_text(s, encoding="utf-8")
    print(n, f"{len(s) / 1024:.0f} KB", "volúmenes", len(D["p"]), "trazos", sum(len(l["v"]) for l in D["l"]))
def hoja(n, D, k=1.0):
    x0, y0, x1, y1 = D["caja"]; im = np.full((int((y1 - y0) * k), int((x1 - x0) * k), 3), 245, np.uint8); C = [(70, 70, 70), (60, 90, 200), (200, 120, 40), (150, 150, 150), (60, 150, 60), (0, 180, 220), (160, 60, 160), (90, 60, 20)]
    q = lambda f: ((np.array(f, float).reshape(-1, 2) - (x0, y0)) * k).astype(np.int32)
    for p in D["p"]: cv2.fillPoly(im, [q(r) for r in p["r"]], [min(255, c + 90) for c in C[p["g"] % 8]]); cv2.polylines(im, [q(r) for r in p["r"]], True, C[p["g"] % 8], 1, cv2.LINE_AA)
    for l in D["l"]:
        for v in l["v"]: cv2.polylines(im, [q(v)], False, C[l["g"] % 8], 1, cv2.LINE_AA)
    cv2.imencode(".png", im)[1].tofile(str(PRU / f"{n}.png"))
def textos(f, clip, sitio, g):
    """los números de las cotas, con su sitio en la maqueta; r = 1 si van en vertical"""
    o = []
    for b in pymupdf.open(OBRA / f)[0].get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            t = "".join(s["text"] for s in l["spans"]).strip(); x = l["bbox"]; c = ((x[0] + x[2]) / 2, (x[1] + x[3]) / 2)
            if t.replace(",", "").isdigit() and clip[0] < c[0] < clip[2] and clip[1] < c[1] < clip[3]: o.append([g, t if "," in t else t + ",00", int(abs(l["dir"][1]) > .5), *[R1(v) for v in sitio(*c)]])
    return o
def alzado(D, clip, sitio, g, gc, peso):
    """una sección de sus PDF puesta de pie en la maqueta: trazos con su grosor, cotas aparte y lo cortado en negro"""
    H, X = {}, []
    for d in D:
        r = d["rect"]
        if not (clip[0] <= r.x0 and r.x1 <= clip[2] and clip[1] <= r.y0 and r.y1 <= clip[3]): continue
        cota = d["layer"] in ("cotas", "T4.6.Txt")
        if d["type"] == "s" and (d.get("color") or (0,))[0] < .5: H.setdefault((gc if cota else g, .55 if cota else peso(d.get("width") or 0)), []).extend(lineas(d))
        elif d["type"] == "fs" and d["layer"] in ("9- Trama", "6- Trames"):
            i = [tuple(k[1]) for k in d["items"] if k[0] == "l"]
            for k in range(0, len(i) - 2, 3): X += [sitio(*q) for q in i[k:k + 3]]
    return [[k, 0, .5, [[R1(c) for p in l for c in sitio(*p)] for l in une(L, .25) if len(l) > 1], w] for (k, w), L in sorted(H.items())], X
circ = lambda x, y, r, n=20: Polygon([(x + r * math.cos(2 * math.pi * i / n), y + r * math.sin(2 * math.pi * i / n)) for i in range(n)])

# ---------- vivienda flexible: replanteo, obra nova i enderroc e iluminación ----------
def vivienda():
    P = "ABP2 Habitatge Flexible/Planols/"; S = 50 * PT      # 1:50
    A = dibujos(P + "04_Replanteig.pdf"); Lz = dibujos(P + "06_Iluminació.pdf"); En = dibujos(P + "enderroc.pdf")
    OX, OY = 866, 565                                        # centro de la vivienda, en puntos del replanteo
    a = lambda p: ((p[0] - OX) * S, (p[1] - OY) * S)
    b = lambda p: a((p[0] * 0.993 + 370.8, p[1] * 0.9928 - 50.2))      # los otros dos planos, casados con el replanteo por sus muros
    c = lambda p: a((p[0] * 1.986 - 119.2, p[1] * 1.9865 - 323.0))
    capa = lambda D, l, f, tipo="s": [[f(q) for q in t] for d in D if d["layer"] == l and tipo in d["type"] for t in lineas(d)]
    # muros: la trama gris del replanteo, unida
    T = []                                                    # cada relleno son triángulos sueltos: tres líneas cada uno
    for d in A:
        if d["layer"] == "6- Trames": i = [tuple(k[1]) for k in d["items"] if k[0] == "l"]; T += [Polygon([a(q) for q in i[k:k + 3]]) for k in range(0, len(i) - 2, 3)]
    muro = unary_union([t.buffer(0) for t in T]).buffer(0.8, join_style=2).buffer(-0.8, join_style=2).simplify(0.6)
    x0, y0, x1, y1 = muro.bounds; print("muros", [round(v) for v in muro.bounds], "m²", round(muro.area / 1e4, 1))
    # cuáles son nuevos: los que en «Obra nova i enderroc» están en rojo
    K = 1.0; W, H = int((x1 - x0 + 40) * K), int((y1 - y0 + 40) * K); px = lambda q: (int(round((q[0] - x0 + 20) * K)), int(round((q[1] - y0 + 20) * K)))
    def masc(geo):
        m = np.zeros((H, W), np.uint8)
        for g in (geo.geoms if hasattr(geo, "geoms") else [geo]): cv2.fillPoly(m, [np.array([px(q) for q in r.coords], np.int32) for r in [g.exterior, *g.interiors]], 255)
        return m
    def cerca(L): m = np.full((H, W), 255, np.uint8); [cv2.line(m, px(p), px(q), 0, 1) for t in L for p, q in zip(t, t[1:])]; return cv2.distanceTransform(m, cv2.DIST_L2, 5)
    nueva, vieja, derr = capa(En, "Obra nova", c), capa(En, "Murs end-obra", c), capa(En, "Enderroc", c)
    dn, dv = cerca(nueva), cerca(vieja); M = masc(muro) > 0; N = M & ((dv > 22) | ((dn < 8) & (dn < dv + 2))); N = cv2.morphologyEx(N.astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7))) > 0
    def poli(m):
        o = []; cs, h = cv2.findContours(m.astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
        for i, k in enumerate(cs):
            if h[0][i][3] >= 0 or cv2.contourArea(k) < 60: continue
            f = lambda k: [((q[0][0]) / K + x0 - 20, (q[0][1]) / K + y0 - 20) for q in k]; j, hu = h[0][i][2], []
            while j >= 0:
                if cv2.contourArea(cs[j]) > 60: hu.append(f(cs[j]))
                j = h[0][j][0]
            o.append(Polygon(f(k), hu).buffer(0))
        return unary_union(o)
    zn = poli(N).buffer(3, join_style=2); nue = muro.intersection(zn).buffer(-0.7, join_style=2).buffer(0.7, join_style=2); vie = muro.difference(nue).buffer(-1.2, join_style=2).buffer(1.2, join_style=2)
    nue = muro.difference(vie).buffer(-0.7, join_style=2).buffer(0.7, join_style=2)
    finos = [g for g in (vie.geoms if hasattr(vie, "geoms") else [vie]) if g.buffer(-3.5).is_empty]; vie = vie.difference(unary_union(finos).buffer(.1)); nue = unary_union([nue] + finos)      # las dos caras de la caja donde se guarda cada corredera
    trozos = lambda g: [q.simplify(0.8) for q in (g.geoms if hasattr(g, "geoms") else [g]) if q.area > 40]
    orden = lambda g: (g.centroid.x - x0) / (x1 - x0) * 0.55 + (g.centroid.y - y0) / (y1 - y0) * 0.45
    ALT = 125; p = []                                         # maqueta cortada a 1,25 m, como un plano: así se ve dentro
    for g in trozos(vie): p += prisma(0, 0, 0, ALT, g, orden(g))
    # los tabiques nuevos se parten en tramos para que suban uno tras otro
    for g in trozos(nue):
        for i in range(int(g.bounds[0] // 160), int(g.bounds[2] // 160) + 1):
            for q in trozos(g.intersection(box(i * 160, -2000, i * 160 + 160, 2000))): p += prisma(1, 1, 0, ALT, q, orden(q))
    # puertas correderas, medidas en el replanteo: hoja dibujada (x0, x1, y) y hueco que cierra, en píxeles de la ampliación a 2,1
    u = lambda x, y: a((x / 2.1 + 440, y / 2.1 + 100)); PU = [(399, 541, 730, 325, 472), (660, 754, 730, 701, 795), (1352, 1495, 794, 1278, 1425), (1352, 1495, 1019, 1278, 1425), (399, 541, 1269, 325, 472), (794, 888, 1269, 742, 848), (1033, 1127, 1269, 1079, 1175), (306, 401, 1427, 255, 354), (682, 776, 1427, 630, 735), (942, 1037, 1427, 891, 990), (1252, 1347, 1427, 1299, 1394)]
    puertas = []
    for l, r, y, h0, h1 in PU:
        A0, A1 = u(l, y), u(r, y); C0, C1 = u(h0, y), u(h1, y); izq = (h0 + h1) / 2 < (l + r) / 2; an = C1[0] - C0[0] + 4
        cx = C0[0] - 2; ab = an if izq else -an; q = box(cx, A0[1] - 2.2, cx + an, A0[1] + 2.2); puertas.append([R1(cx), R1(ab)]); p += [{**k, "d": R1(ab)} for k in prisma(2, 2, 0, ALT - 6, q, orden(q))]
    print("puertas correderas", len(PU))
    # muebles, sanitarios y ventanas, a línea
    dentro = Polygon([(x0 - 5, y0 - 5), (x1 + 5, y0 - 5), (x1 + 5, y1 + 5), (x0 - 5, y1 + 5)])
    mob = une([t for l in ("I-FURN", "2- Mobiliari", "7- Sanitaris", "Q-SPCQ", "P-SANR-FIXT") for t in capa(Lz, l, b) if dentro.contains(Point(t[0]))]); mob = [t for t in mob if LineString(t).length > 6]
    ven = [t for t in une(capa(A, "3- Fusteria", a)) if LineString(t).length > 8]
    l = [trazos(3, mob, 0.4), trazos(4, ven, 0.5), trazos(5, une(derr), 0.6)]
    # luminarias: los símbolos rojos, agrupados, y el tipo que tiene escrito al lado
    rojo = np.zeros((H, W), np.uint8)
    for d in Lz:
        if d.get("color") and d["color"][0] > 0.85 and d["color"][1] < 0.2 and "s" in d["type"]:
            for t in lineas(d): [cv2.line(rojo, px(b(p)), px(b(q)), 255, 1) for p, q in zip(t, t[1:])]
    n_, _, st_, _ = cv2.connectedComponentsWithStats(cv2.dilate(rojo, np.ones((5, 5)))); gr = [[s[0] + s[2] / 2 + x0 - 20, s[1] + s[3] / 2 + y0 - 20, max(s[2], s[3]) - 4] for s in st_[1:]]
    pg = pymupdf.open(OBRA / (P + "06_Iluminació.pdf"))[0]; et = [(w[4], *b(((w[0] + w[2]) / 2, (w[1] + w[3]) / 2))) for w in pg.get_text("words") if w[4][0] == "L" and w[4][1:].isdigit()]
    gr = [g for g in gr if x0 < g[0] < x1 and y0 < g[1] < y1 and not muro.contains(Point(g[:2]))]
    def tipo(g):
        n, d = min(((e[0], math.dist(g[:2], e[1:])) for e in et), key=lambda k: k[1]); return n
    lu = [(g[0], g[1], tipo(g), g[2]) for g in gr]; cu = {}; [cu.__setitem__(k[2], cu.get(k[2], 0) + 1) for k in lu]; print("luminarias", len(lu), dict(sorted(cu.items())))
    # estancias: el espacio libre con las puertas cerradas
    cerr = unary_union([muro] + [box(u(h0, y)[0] - 3, u(h0, y)[1] - 6, u(h1, y)[0] + 3, u(h1, y)[1] + 6) for _, _, y, h0, h1 in PU] + [LineString(t).buffer(3) for t in ven]); zona = cv2.morphologyEx((masc(cerr) > 0).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5)))
    nl, lab, st, ce = cv2.connectedComponentsWithStats((zona == 0).astype(np.uint8), connectivity=4); ex = {lab[0, 0], lab[-1, -1], lab[0, -1], lab[-1, 0]}
    sal = [i for i in range(1, nl) if i not in ex and st[i][4] > 6000]; print("estancias", [(round(st[i][4] / 1e4, 1), [round(v) for v in (ce[i] - 20 + (x0, y0))]) for i in sal])
    luz(M, zona, lab, lu, px, (x0, y0), W, H)
    pie = Polygon([(a_ + x0, b_ + y0) for a_, b_ in ((136, 0), (177, 0), (177, 82), (274, 82), (274, 41), (464, 41), (464, 82), (556, 82), (556, 11), (723, 11), (723, 195), (1365, 195), (1365, 5), (1468, 5), (1468, 612), (1383, 612), (1383, 1561), (0, 1561), (0, 972), (136, 972))]); print("huella", round(pie.area / 1e4), "m²")
    cotas = [t for t in [[a(q) for q in t] for d in A if d["layer"] == "T4.6.Txt" and d["type"] == "s" for t in lineas(d)] if max(math.dist(p, q) for p, q in zip(t, t[1:])) > 5]; l.append(trazos(8, cotas)); tx = textos(P + "04_Replanteig.pdf", (400, 60, 1372, 1064), lambda x, y: (*a((x, y)), 0), 8); print("cotas", len(cotas), len(tx))
    sb = lambda s, y: (150, -137 + (1083.3 - s) * 20 * PT, (526 - y) * 20 * PT); hb, xb = alzado(dibujos(P + "02_Seccion1.pdf"), (520, 60, 1186, 636), sb, 9, 7, lambda w: 1.5 if w > .5 else 1 if w > .3 else .8); print("sección del baño", sum(len(k[3]) for k in hb), len(xb) // 3)
    CJ = [R1(x0 - 20), R1(y0 - 20), R1(x0 - 20 + W), R1(y0 - 20 + H)]
    p += prisma(6, 3, -14, 0, pie); D = {"caja": [R1(v) for v in (x0, y0, x1, y1)], "luz": CJ, "p": p, "l": l, "h": hb, "x": [hojas(9, 4, xb, .5)], "tx": tx, "luces": [[R1(k[0]), R1(k[1]), k[2]] for k in lu]}; guarda("vivienda", D); hoja("vivienda", D)

def luz(M, zona, lab, lu, px, o, W, H):
    """cuánta luz deja cada lámpara en el suelo, con los muros haciendo sombra. Tres canales: rojo zona de día · verde habitaciones y pasillo · azul baños"""
    DIA, BANO = ("L2", "L3", "L4"), ("L8", "L9", "L10"); K = 2; w, h = W // K, H // K; m = cv2.resize(M.astype(np.uint8), (w, h), interpolation=cv2.INTER_AREA) > 0; F = np.zeros((h, w, 3), np.float32); yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    f = {"L1": 1, "L2": 1.05, "L3": 1.1, "L4": 2.2, "L5": 2.6, "L6": 1.1, "L7": 1.1, "L8": 1.4, "L9": 1, "L10": 1}; alto = {"L3": 100, "L4": 90, "L6": 70, "L7": 70}
    for x, y, t, _ in lu:
        X, Y = px((x, y)); dia = t in DIA or (t == "L1" and y < o[1] + 560)
        bano = t in BANO or (t == "L1" and 1 and lab[min(H - 1, Y), min(W - 1, X)] and (lab == lab[Y, X]).sum() < 45000 and y < o[1] + 1050)
        c = 2 if bano else 0 if dia else 1; s = np.zeros((h, w), np.float32); n = 7
        for k in range(n):                                        # unas cuantas posiciones alrededor: la sombra sale blanda
            ax, ay = X / K + 2.2 * math.cos(k * 2.4) * (k > 0), Y / K + 2.2 * math.sin(k * 2.4) * (k > 0); rm = 330
            pol = cv2.warpPolar(m.astype(np.float32), (rm, 900), (ax, ay), rm, cv2.INTER_NEAREST); paso = (np.cumsum(pol > 0.5, 1) < 3).astype(np.float32); s += cv2.warpPolar(paso, (w, h), (ax, ay), rm, cv2.WARP_INVERSE_MAP | cv2.INTER_LINEAR) / n
        hz = alto.get(t, 200) / K; d2 = (xx - X / K) ** 2 + (yy - Y / K) ** 2; F[..., c] += f.get(t, 1) * s * (hz * hz / (hz * hz + d2)) ** 2.2
    lib = (zona == 0).astype(np.float32); lib = cv2.resize(lib, (w, h), interpolation=cv2.INTER_AREA); re = np.zeros_like(F)
    pq = lab.copy(); pq = cv2.resize(pq.astype(np.float32), (w, h), interpolation=cv2.INTER_NEAREST).astype(int)
    for i in np.unique(pq):                                        # rebote: cada estancia, un poco de su propia luz media
        q = pq == i
        if 1000 < q.sum() < 0.4 * w * h: re[q] = F[q].mean(0) * 0.45
    F = (F + cv2.GaussianBlur(re, (0, 0), 5)) * np.maximum(lib, 0.0)[..., None] + cv2.GaussianBlur(F, (0, 0), 4) * (1 - lib)[..., None]; F = 1 - np.exp(-0.46 * F); F = cv2.GaussianBlur(F, (0, 0), 0.9)
    im = (np.clip(F, 0, 1) * 255).astype(np.uint8)[..., ::-1]; cv2.imencode(".webp", im, [cv2.IMWRITE_WEBP_QUALITY, 88])[1].tofile(str(SAL / "vivienda-luz.webp")); cv2.imencode(".png", im)[1].tofile(str(PRU / "luz.png")); print("luz", im.shape, (SAL / "vivienda-luz.webp").stat().st_size // 1024, "KB")

# ---------- piezas sueltas ----------
def hojas(g, m, pts, t=0.0): return {"g": g, "m": m, "t": round(min(1., t), 3), "v": [R1(c) for q in pts for c in q]}      # triángulos sueltos (discos en vertical, hojas, copas)
def disco(g, m, o, u, r, n=28, t=0.0, rz=None):
    c = [(o[0] + u[0] * r * math.cos(a), o[1] + u[1] * r * math.cos(a), o[2] + (rz or r) * math.sin(a)) for a in [2 * math.pi * i / n for i in range(n)]]; return hojas(g, m, [q for i in range(n) for q in (o, c[i], c[(i + 1) % n])], t)
def copa(g, m, o, r, rnd, t=0.0, k=0.86):
    f = (1 + 5 ** .5) / 2; V = [(-1, f, 0), (1, f, 0), (-1, -f, 0), (1, -f, 0), (0, -1, f), (0, 1, f), (0, -1, -f), (0, 1, -f), (f, 0, -1), (f, 0, 1), (-f, 0, -1), (-f, 0, 1)]; F = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    V = [np.array(v) / np.linalg.norm(v) for v in V]; me = {}; mid = lambda a, b: me.setdefault((min(a, b), max(a, b)), len(V)) if (min(a, b), max(a, b)) in me else (V.append((V[a] + V[b]) / np.linalg.norm(V[a] + V[b])), me.__setitem__((min(a, b), max(a, b)), len(V) - 1), len(V) - 1)[2]
    F = [q for a, b, c in F for x, y, z in [(mid(a, b), mid(b, c), mid(c, a))] for q in ((a, x, z), (b, y, x), (c, z, y), (x, y, z))]; e = [rnd.uniform(k, 1.1) for _ in V]
    return hojas(g, m, [(o[0] + v[0] * r * e[i], o[1] + v[1] * r * e[i], o[2] + v[2] * r * 0.8 * e[i]) for q in F for i in q for v in [V[i]]], t)
def rot(x, y, a, L): c, s = math.cos(a), math.sin(a); return [(x + c * u - s * v, y + s * u + c * v) for u, v in L]

# ---------- cafetería: planta A102 (medida sobre la lámina), detalle de la barra 1:20 y sus secciones ----------
def cafeteria():
    import random; rnd = random.Random(4); E = 2.296; q = lambda x, y: ((x - 481) * E, (y - 288) * E)      # cm por píxel de la lámina: la barra acota 3,59 m
    B = lambda x, y: (q(565, 0)[0] + (x - 813.5) * 1.0497, q(0, 84)[1] + (y - 678) * 1.0497)                 # del detalle de la barra a la planta
    R = lambda a, b, c, d: Polygon([q(a, b), q(c, b), q(c, d), q(a, d)]); p, x, h, l = [], [], [], []; X0, X1 = q(148, 0)[0], q(815, 0)[0]; o = lambda g: (g.centroid.x - X0) / (X1 - X0)
    def pr(g, m, z0, z1, geo, t=None): p.extend(prisma(g, m, z0, z1, geo, o(geo) if t is None else t))
    PARED, MAD, TAP, MAR, ENC, NEG, MOS, SUE, CRI, BLA, PLA, LAM, MAF = range(13)
    pr(6, SUE, -14, 0, R(148, 77, 815, 492), 0)
    # muros: los dos del fondo, a su altura (3,33 m en la sección); el resto, cortado para ver dentro
    pr(0, PARED, 0, 333, R(148, 77, 815, 84), 0); pr(0, PARED, 0, 333, R(808, 84, 815, 492), .2)
    for a in ((148, 84, 152, 492), (286, 84, 290, 130), (286, 166, 290, 270), (286, 340, 290, 424), (286, 456, 290, 492), (152, 175, 286, 179), (238, 179, 242, 258), (152, 257, 195, 262), (233, 257, 250, 262), (152, 350, 286, 355)): pr(0, PARED, 0, 95, R(*a), .1)
    for a in ((290, 274, 313, 300), (290, 467, 313, 492), (581, 274, 605, 300), (581, 467, 605, 492)): pr(0, PARED, 0, 300, R(*a), .5)
    for a in ((369, 433, 374, 500), (479, 433, 484, 500)): pr(0, PARED, 0, 235, R(*a), .6)
    pr(0, CRI, 0, 235, R(374, 431, 479, 433), .7)
    # la barra: tres curvas del detalle (repisa por fuera y por dentro, y encimera), en cuartos de elipse
    arc = lambda x1, y0, cx, cy, y1: [B(x1, y0)] + [B(cx + (x1 - cx) * math.cos(a), cy + (y1 - cy) * math.sin(a)) for a in np.linspace(0, math.pi / 2, 14)] + [B(471.5, y1)]
    ext, mid, inn = arc(813.5, 678, 712.5, 835, 952), arc(803, 678, 690, 830, 941.5), arc(739, 678, 679, 810, 885)
    pr(1, MAD, 0, 97, Polygon(ext + inn[::-1]).difference(Polygon(ext + mid[::-1]).buffer(-.1)), .15); pr(1, MAD, 0, 115, Polygon(ext + mid[::-1]), .1); pr(1, ENC, 97, 100, Polygon(mid + inn[::-1]), .2)
    pr(1, MAD, 0, 91, R(357, 86, 529, 118), 0); pr(1, ENC, 91, 95, R(357, 85, 529, 119), .05); pr(1, BLA, 0, 92, R(293, 86, 357, 121), .3); pr(1, CRI, 92, 104, R(295, 88, 355, 119), .35)
    pr(1, BLA, 0, 45, R(332, 167, 407, 206), .4); pr(1, CRI, 45, 103, R(333, 168, 406, 205), .45); pr(1, NEG, 95, 97, R(449, 89, 495, 114), .3)
    for i, z in ((0, 172), (1, 209)): pr(1, MAF, z, z + 4, R(395 + i * 8, 84, 520, 91 - i * 2), .5)
    for a in (374, 383, 397): pr(1, NEG, 95, 130, Polygon([(c[0], c[1]) for c in circ(*q(a, 95), 9, 8).exterior.coords]), .5)
    # bancos corridos, respaldos y separadores
    def banco(a, b, c, d, lado):
        pr(2, MAD, 0, 38, R(a, b, c, d)); s = {"y": (a, b + 9, c, d - 1), "x": (a + 1, b, c - 9, d)}[lado]; r = {"y": (a, b, c, b + 9), "x": (c - 9, b, c, d)}[lado]; pr(2, TAP, 38, 48, R(*s)); pr(2, TAP, 38, 92, R(*r)); w = {"y": (a, b - 2, c, b), "x": (c, b, c + 1, d)}[lado]; pr(2, MAD, 0, 104, R(*w))
    banco(566, 88, 687, 122, "y"); banco(700, 88, 772, 122, "y"); banco(772, 185, 807, 292, "x"); banco(772, 310, 807, 382, "x"); banco(772, 400, 807, 472, "x")
    pr(2, MAD, 0, 104, R(772, 85, 807, 185), .9); pr(2, MAD, 0, 48, R(772, 472, 807, 491), .95)
    for a in ((688, 87, 699, 122), (772, 293, 807, 309), (772, 383, 807, 399)): pr(2, MAD, 0, 210, R(*a))
    # mesas de piedra verde y sillas
    def silla(px, py, a, g=3):
        c = q(px, py); pr(g, MAD, 43, 47, Polygon(rot(*c, a, [(-22, -20), (20, -22), (22, 0), (20, 22), (-22, 20)]))); t = o(Point(c).buffer(1)); L = rot(*c, a, [(-20, -18), (18, -19), (18, 19), (-20, 18)])
        h.append([g, MAD, round(t, 3), [[R1(k) for k in (*u, 0, *u, 45 if i in (0, 3) else 74)] for i, u in enumerate(L)] + [[R1(k) for u in rot(*c, a, [(-12, -24), (10, -23), (21, -12), (23, 0), (21, 12), (10, 23), (-12, 24)]) for k in (*u, 74)]]])
    def mesa(px, py): c = q(px, py); pr(3, MAR, 73, 76, circ(*c, 48, 26)); pr(3, NEG, 0, 73, circ(*c, 4, 8)); pr(3, NEG, 0, 2, circ(*c, 24, 16))
    for a in ((606, 131), (655, 131), (733, 131), (752, 215), (755, 263), (756, 347), (756, 439)): mesa(*a)
    for a in ((606, 160, 1.571), (655, 160, 1.571), (733, 160, 1.571), (724, 215, 3.142), (725, 264, 3.142), (735, 328, 3.75), (740, 371, 2.4), (735, 419, 3.75), (740, 463, 2.4)): silla(a[0], a[1], a[2])
    # mesa central con jardinera, mesa alta con lamas y taburetes mostaza
    c = q(429, 324); pr(3, MAD, 104, 109, Polygon(circ(*c, 110, 44).exterior.coords, [list(circ(*c, 48, 30).exterior.coords)[::-1]]), .3); pr(3, NEG, 0, 96, circ(*c, 46, 30), .3)
    for i in range(6): a = i * 1.047 + .4; pr(3, NEG, 0, 104, circ(c[0] + 78 * math.cos(a), c[1] + 78 * math.sin(a), 3.4, 8), .3)
    for i in range(17):
        a, r, z = i * 2.4 + .3, rnd.uniform(28, 88), rnd.uniform(150, 232); e = (c[0] + r * math.cos(a), c[1] + r * math.sin(a), z); w = rnd.uniform(13, 21); u = (-math.sin(a) * w, math.cos(a) * w); b = (c[0] + r * .45 * math.cos(a), c[1] + r * .45 * math.sin(a), z - rnd.uniform(2, 26)); f = (e[0] + 16 * math.cos(a), e[1] + 16 * math.sin(a), z - 17)
        m1, m2 = (e[0] * .7 + b[0] * .3 + u[0], e[1] * .7 + b[1] * .3 + u[1], z - 7), (e[0] * .7 + b[0] * .3 - u[0], e[1] * .7 + b[1] * .3 - u[1], z - 7); x.append(hojas(4, PLA, [b, m1, e, b, e, m2, e, m1, f, e, f, m2], i / 17)); h.append([4, PLA, round(i / 17, 3), [[R1(k) for k in (c[0], c[1], 96, *b)]]])
    def taburete(px, py, a):
        c = q(px, py); pr(3, MOS, 72, 79, Polygon(rot(*c, a, [(-20, -14), (-8, -21), (12, -21), (20, -10), (20, 10), (12, 21), (-8, 21), (-20, 14)]))); L = rot(*c, a, [(14, -20), (21, -11), (24, 0), (21, 11), (14, 20)]); M = rot(*c, a, [(10, -18), (17, -10), (20, 0), (17, 10), (10, 18)]); pr(3, MOS, 79, 104, Polygon(L + M[::-1])); t = o(Point(c).buffer(1)); s = rot(*c, a, [(-13, -13), (13, -13), (13, 13), (-13, 13)]); k = rot(*c, a, [(-19, -19), (19, -19), (19, 19), (-19, 19)])
        h.append([3, NEG, round(t, 3), [[R1(v) for v in (*k[i], 0, *s[i], 72)] for i in range(4)]])
    for i in range(7): a = -1.98 + i * 0.898; taburete(429 + 57 * math.cos(a), 324 + 57 * math.sin(a), a)
    pr(2, NEG, 101, 107, R(605, 274, 626, 492), .6); pr(2, NEG, 0, 101, R(623, 487, 626, 492), .6); pr(2, NEG, 101, 107, R(581, 300, 602, 467), .55); pr(2, LAM, 0, 190, R(602, 300, 605, 467), .58)
    for y in (325, 365, 407, 448): taburete(571, y, math.pi)
    for y in (294, 329, 367, 400, 435, 470): taburete(636, y, 0)
    # apliques de madera y jardín vertical, en las paredes del fondo
    for a in (628, 737): x.append(disco(4, MAF, (*q(a, 84.6), 172), (1, 0), 40)); pr(4, NEG, 160, 176, circ(*q(a, 88), 8, 8))
    for a in (240, 346, 436): x.append(disco(4, MAF, (*q(807.4, a), 172), (0, 1), 40)); pr(4, NEG, 160, 176, circ(*q(804, a), 8, 8))
    x.append(disco(4, PLA, (*q(807.2, 135), 205), (0, 1), 62, 34, .8, 78))
    # lo que solo es línea en la planta: aseos, almacén, juntas
    LI = lambda *a: [q(*k) for k in a]; ci = lambda a, b, r: [q(a + r * math.cos(t), b + r * math.sin(t)) for t in np.linspace(0, 6.283, 20)]; caja_ = lambda a, b, c, d: LI((a, b), (c, b), (c, d), (a, d), (a, b))
    l.append(trazos(7, [caja_(*a) for a in ((155, 84, 190, 124), (194, 84, 229, 124), (239, 85, 282, 99), (154, 158, 197, 173), (199, 158, 241, 173), (155, 218, 176, 256))] + [LI((207, 180), (225, 180), (225, 196), (220, 206), (212, 206), (207, 196), (207, 180)), LI((254, 180), (272, 180), (272, 196), (267, 206), (259, 206), (254, 196), (254, 180)), ci(168, 288, 11), ci(168, 326, 11), LI((174, 357), (272, 357)), LI((159, 390), (159, 487)), LI((148, 496), (369, 496)), LI((484, 496), (815, 496)), LI((148, 492), (148, 500)), LI((815, 492), (815, 500))], .5))
    # mueble alto sobre la barra: baja del techo 96 cm
    alto = Polygon(ext + arc(778, 678, 684, 818, 915)[::-1]); pr(5, MAD, 237, 333, alto, .3)
    fs = "ABP4 Cafeteria (1r)/Planols/planols seccions 1.pdf"; cl = (640, 104, 1618, 662); ss_ = lambda s, y: (192.9 - (s - 697.5) * 20 * PT, -300, (617 - y) * 20 * PT); hs, _ = alzado(dibujos(fs), cl, ss_, 8, 9, lambda w: 2.2 if w > .8 else 1.3 if w > .4 else .8); h += hs; tx = textos(fs, cl, ss_, 9); print("sección 2", sum(len(k[3]) for k in hs), "cotas", len(tx))
    D = {"caja": [R1(v) for v in (*q(148, 77), *q(815, 500))], "p": p, "x": x, "h": h, "l": l, "tx": tx}; guarda("cafeteria", D); hoja("cafeteria", D)

# ---------- patio de escuela: planta 1:500 y secciones 11 y 12 a 1:100 ----------
def patio():
    import random; rnd = random.Random(7); E = 500 * PT / 5; q = lambda x, y: ((x - 573) * E, (y - 402) * E)       # x, y: puntos del PDF ampliados ×5 desde (350, 310)
    R = lambda a, b, c, d: Polygon([q(a, b), q(c, b), q(c, d), q(a, d)]); G = lambda *v: Polygon([q(*k) for k in v]); p, x, h, l = [], [], [], []; X0, X1 = q(55, 0)[0], q(1090, 0)[0]; o = lambda g: min(1, max(0, (g.centroid.x - X0) / (X1 - X0)))
    def pr(g, m, z0, z1, geo, t=None): p.extend(prisma(g, m, z0, z1, geo, o(geo) if t is None else t))
    MUR, MAD, CES, PIE, GRA, FLO, SET, MAS, NEG, ASF, COP = range(11)
    pr(6, GRA, -20, 0, R(55, 62, 1088, 740), 0)
    # caminos de lamas junto a los muros: el borde irregular, tal como está dibujado
    D0 = dibujos("ABP5 Elements de jardí (1r)/Planols/Planta nova proposta.pdf"); pz = lambda k: ((k[0] - 350) * 5, (k[1] - 310) * 5)
    def borde(y0, y1):
        S = []
        for d in D0:
            if d["type"] == "s" and d["color"] == (0, 0, 0):
                for t in lineas(d):
                    t = [pz(k) for k in t]
                    if all(235 < a < 1086 and y0 < b < y1 for a, b in t) and not any(abs(b - 114.5) < 1.6 for a, b in t): S.append(t)
        P = {}
        for t in S:
            for (a, b), (c, d) in zip(t, t[1:]):
                if abs(b - d) < .4 and abs(a - c) > 1.5: P[round(min(a, c))] = (min(a, c), max(a, c), b)
        return [P[k] for k in sorted(P)]
    for y0, y1, m in ((98, 170, 72), (632, 702, 732)):
        for a, b, y in borde(y0, y1): pr(5, MAD, 0, 6, R(a, min(m, y), b, max(m, y)))
    # suelos: piedra bajo las pérgolas y grava de la plaza
    pr(5, PIE, 0, 3, G((440, 291), (895, 291), (947, 246), (1086, 246), (1086, 560), (947, 560), (895, 512), (440, 512)), .5); pr(5, ASF, 0, 3, G((234, 240), (287, 291), (440, 291), (440, 512), (287, 512), (234, 563)), .2)
    # muros del patio, gradas y taludes
    for a in ((55, 62, 1086, 67), (55, 736, 1086, 741), (55, 62, 61, 741)): pr(0, MUR, 0, 100, R(*a), .1)
    xs = [62, 91, 119, 147, 176, 204, 233]; di = lambda a: 68 + (a - 62) * (240 - 68) / (233 - 62); al = [201, 166, 131, 96, 60, 25]
    for i in range(6): a, b = xs[i], xs[i + 1]; pr(1, MUR, 0, al[i], G((a, di(a)), (b, di(b)), (b, 804 - di(b)), (a, 804 - di(a))), 1 - i / 6)
    for i in range(1, 7): a = xs[i]; pr(1, MUR, 0, (al + [0])[i] + 17 if i < 6 else 13, R(a, 385, a + 11, 418), 1 - i / 7)
    pr(1, MUR, 0, 237, G((66, 69), (233, 69), (233, 237)), .6); pr(1, MUR, 0, 237, G((66, 735), (233, 735), (233, 567)), .7)
    # escalera del edificio: rombos concéntricos
    for i in range(9): a = 970 + i * 11.4; w = (1086 - a) * 1.14; pr(1, MUR, i * 14, i * 14 + 14, G((a, 402), (1086, 402 - w), (1086, 402 + w)), .85 + i * .015)
    # triángulo con su seto
    pr(2, MUR, 0, 30, G((302, 330), (302, 470), (372, 400)), .1)
    for a, b in (((306, 322), (384, 400)), ((384, 400), (306, 478))): L = LineString([q(*a), q(*b)]).buffer(24, cap_style=2, join_style=2); pr(2, SET, 0, 95, L, .2)
    # jardineras de obra con flor, bancos de madera y pérgolas
    for s in (1, -1):
        Y = lambda v: 402 + s * (v - 402)
        def rr(a, b, c, d): return R(a, min(Y(b), Y(d)), c, max(Y(b), Y(d)))
        pr(2, MUR, 0, 78, rr(440, 291, 897, 308), .4); pr(2, FLO, 78, 96, rr(444, 294, 893, 305), .5)
        for a in (451, 735): pr(2, MAD, 42, 48, rr(a, 308, a + 141, 322), .5)
        pr(2, MUR, 0, 60, G((890, Y(308)), (946, Y(246)), (972, Y(246)), (916, Y(308))), .8); pr(2, FLO, 60, 78, G((900, Y(304)), (948, Y(250)), (964, Y(250)), (914, Y(304))), .85)
        for k in (0, 284):
            for a in (452, 590): pr(3, MAD, 0, 300, rr(a + k - 4, 292, a + k + 4, 301), k / 400)
            pr(3, MAD, 300, 322, rr(436 + k, 293, 610 + k, 300), .1 + k / 400)
    for k in (0, 284):
        for i in range(12): a = 441 + k + i * 14.7; pr(3, MAD, 322, 341, R(a - 1.7, 280, a + 1.9, 523), .2 + k / 400 + i * .02)
        for i in range(58):
            a, b, z, r = rnd.uniform(440, 604) + k, rnd.choice((rnd.uniform(280, 330), rnd.uniform(470, 523), rnd.uniform(280, 523))), rnd.uniform(342, 354), rnd.uniform(16, 34); w = rnd.uniform(0, 6.28); c = q(a, b)
            x.append(hojas(3, SET, [(c[0] + r * math.cos(w + j * 2.09), c[1] + r * math.sin(w + j * 2.09), z + rnd.uniform(-5, 7)) for j in range(3)], .3 + k / 400 + i / 200))
        for i in range(0, 11, 2):            # guirnaldas de luz entre viga y viga
            a = 448 + k + i * 14.7; h.append([4, NEG, round(k / 400, 3), [[R1(v) for j in range(25) for v in (*q(a, 293 + j * 9.1), 300 - 16 * abs(math.sin(j / 24 * math.pi * 6)))]]])
    # mesas con bancos y bancos-jardinera con árbol
    def mesa(a, b): pr(2, CES, 0, 62, R(a + 4, b + 17, a + 10, b + 37)); pr(2, CES, 0, 62, R(a + 43, b + 17, a + 49, b + 37)); pr(2, MAD, 62, 68, R(a, b + 15, a + 53, b + 39)); [(pr(2, CES, 0, 38, R(a + 5, b + c, a + 11, b + c + 12)), pr(2, CES, 0, 38, R(a + 42, b + c, a + 48, b + c + 12)), pr(2, MAD, 38, 43, R(a, b + c - .5, a + 53, b + c + 12.5))) for c in (0, 42)]
    for a, b in ((326, 201), (570, 201), (814, 203), (326, 546), (448, 546), (570, 546), (691, 547), (813, 548)): mesa(a, b)
    for a in (475, 719):
        T = lambda r: G(*[(a + r * math.cos(t), 238 + r * math.sin(t)) for t in (-math.pi / 2, math.pi / 6, 5 * math.pi / 6)]); pr(2, CES, 0, 40, T(36)); pr(2, MAD, 40, 46, T(38).difference(T(19))); pr(2, CES, 0, 88, T(18)); c = q(a, 238); pr(4, MAF_ := MAD, 88, 330, circ(*c, 7, 8), a / 900)
        for i in range(9): w = i * 2.4; r = 0 if i == 0 else rnd.uniform(60, 125); x.append(copa(4, COP, (c[0] + r * math.cos(w), c[1] + r * math.sin(w), rnd.uniform(370, 480)), rnd.uniform(70, 105), rnd, a / 900))
    # el edificio de la escuela, solo a línea
    ed = [[q(*k) for k in v] for v in ([(1086, 205), (1812, 208), (1804, 1624), (1078, 1620), (1086, 205)], [(1355, 217), (1541, 217), (1541, 616), (1353, 616), (1355, 217)], [(1090, 998), (1288, 998), (1288, 800), (1402, 800), (1402, 765), (1502, 765), (1502, 802), (1615, 802), (1615, 1002), (1806, 1002)], [(1350, 1014), (1537, 1014), (1535, 1410), (1348, 1410), (1350, 1014)])]; l.append(trazos(7, ed, .5))
    Y0 = q(0, 760)[1]; tx, cc = [], []; X_ = lambda v: q(v, 0)[0]
    def cota(x0, z0, x1, z1, t):
        v = abs(x1 - x0) < 1; cc.append([R1(k) for k in (x0, Y0, z0, x1, Y0, z1)]); [cc.append([R1(k) for k in (a - 9, Y0, b - 9, a + 9, Y0, b + 9)]) for a, b in ((x0, z0), (x1, z1))]; tx.append([8, t, int(v), R1((x0 + x1) / 2 - (17 if v else 0)), R1(Y0), R1((z0 + z1) / 2 + (0 if v else 17))])
    cota(X_(55), -75, X_(1088), -75, "36,4"); cota(X_(436), 590, X_(612), 590, "6,5"); cota(X_(720), 590, X_(896), 590, "6,5"); cota(X_(612), 590, X_(720), 590, "3,8"); cota(X_(655), 0, X_(655), 341, "3,41"); cota(X_(48), 0, X_(48), 201, "2,01"); cota(X_(927), 0, X_(927), 78, "0,78"); cota(X_(62), 262, X_(233), 262, "6,0"); h.append([8, 0, .5, cc, .7])
    D = {"caja": [R1(v) for v in (*q(55, 62), *q(1088, 741))], "p": p, "x": x, "h": h, "l": l, "tx": tx}; guarda("patio", D); hoja("patio", D, .5)

# ---------- cocina del piso Diagonal: las piezas de su modelo (FBX de Revit), aligeradas con dev/blender/papel.py ----------
def cocina():
    FINO = bool(os.environ.get("NOA_FINO")); J = json.load(open(TMP / "blender" / ("papel_fino.json" if FINO else "papel.json"))); MUR, VER, CRE, PIE, ROB, TER, NEG, ACE, SUE, VID, BLA = range(11); x, h, l, tx, cc = [], [], [], [], []
    G = {"muro": 0, "ventana": 1, "puerta": 1, "mecanismo": 1, "mueble0": 3, "mueble10": 3, "mueble5": 3, "mueble": 2, "aparato0": 3, "silla": 4, "lampara": 7, "aparato3": 7, "aparato": 5, "foco": 5, "suelo": 6}
    M = {"muro": MUR, "ventana": VID, "puerta": ROB, "mecanismo": BLA, "mueble10": ROB, "mueble5": ROB, "mueble2": PIE, "mueble3": PIE, "mueble1": CRE, "mueble6": CRE, "mueble7": CRE, "mueble8": CRE, "mueble": VER, "silla": ROB, "lampara": BLA, "aparato0": NEG, "aparato3": NEG, "aparato4": NEG, "aparato5": NEG, "aparato6": BLA, "aparato": ACE, "foco": ROB, "suelo": SUE}
    de = lambda D, t: D[max((k for k in D if t == k or (t.startswith(k) and (k[-1].isalpha()))), key=len)]
    P = lambda v: (v[0] * 100, v[2] * 100, (v[1] - .21) * 100)              # de three.js (y arriba, metros) al plano (y hacia abajo, cm, suelo en 0)
    for tag, L in J.items():
        g = de(G, tag); c = np.array([k for m in L for k in m["t"]]).reshape(-1, 3); t = min(1, max(0, (c[:, 0].mean() + 2.3) / 4.4 * .5 + (c[:, 2].mean() + 2.3) / 4.7 * .5))
        for m in L:
            T = np.array(m["t"]).reshape(-1, 3, 3); mt = PIE if m["mat"] == "encimera" and tag != "mueble10" else de(M, tag); B = {mt: T}
            if tag.startswith("silla"): cy, n = T[:, :, 1].mean(1) - .21, np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); s = ((cy > .4) & (cy < .5) & (np.abs(n[:, 1]) > .7 * np.linalg.norm(n, axis=1))) | (cy > .62); B = {BLA: T[~s], TER: T[s]}      # asiento y respaldo de madera, patas claras: como en su familia de Revit
            for k, q in B.items():
                if len(q): x.append({**hojas(g, k, [P(v) for tr in q for v in tr], t), "c": 1, **({"s": 1} if g == 6 else {})})
            E = np.array(m["e"]).reshape(-1, 2, 3)
            if len(E): h.append([g, 0, round(float(t), 3), [[R1(k) for v in e for k in P(v)] for e in E], .55 if tag.startswith(("silla", "aparato3", "aparato4", "aparato6", "mecanismo", "ventana", "lampara")) else 1])
    COTAS = [(8, 1, [(-224, 262, 185, 262, "4,09"), (-262, -219, -262, 243, "4,62"), (-118, 205, -4, 205, "1,14"), (-150, -89, -150, 61, "1,50"), (-150, 61, -150, 186, "1,25"), (238, -224, 238, 154, "3,78")]),
             (9, 2, [(-224, -36, 154, -36, "3,78"), (62, 253, 142, 253, "0,80"), (-167, 253, 44, 253, "2,11"), (172, 0, 172, 90, "0,90"), (172, 90, 172, 149, "0,59"), (172, 149, 172, 239, "0,90"), (200, 0, 200, 239, "2,39")]),
             (10, 3, [(-24, -36, 120, -36, "1,44"), (-158, -36, -53, -36, "1,05"), (-256, 0, -256, 239, "2,39"), (242, 0, 242, 59, "0,59"), (242, 59, 242, 118, "0,59"), (242, 118, 242, 127, "0,09"), (242, 127, 242, 166, "0,39"), (242, 166, 242, 239, "0,73")]),
             (11, 2, [(-89, -36, 61, -36, "1,50"), (61, -36, 186, -36, "1,25"), (-104, 0, -104, 87, "0,87"), (200, 0, 200, 84, "0,84"), (-104, 87, -104, 149, "0,62")])]   # medidas tomadas en el modelo: planta, bancada, horno e isla
    for g, eje, L in COTAS:
        cc = []; P3 = lambda u, v: [u, v, 260] if eje == 1 else [-245, u, v] if eje == 2 else [u, 250, v]
        for a, b, e, f, t in L:
            v = abs(a - e) < 1; k = 5 if eje == 1 else 3; cc.append(P3(a, b) + P3(e, f)); s = -1 if eje == 1 else 1
            for q, r in ((a, b), (e, f)): cc.append(P3(q - k, r - k * s) + P3(q + k, r + k * s))
            tx.append([g, t, int(v), *P3(R1((a + e) / 2 - (7 if v else 0)), R1((b + f) / 2 + (0 if v else -7 if eje == 1 else 6)))])
        h.append([g, 0, .5, cc, .9])
    D = {"caja": [-243, -243, 224, 246], "p": [], "x": x, "h": h, "l": [], "tx": tx}; s = json.dumps(D, separators=(",", ":")); (TMP / "planos" / "cocina_fina.json" if FINO else SAL / "cocina.json").write_text(s, encoding="utf-8"); print("cocina", f"{len(s) / 1024:.0f} KB", "triángulos", sum(len(k["v"]) // 9 for k in x), "aristas", sum(len(k[3]) for k in h))

if __name__ == "__main__":
    q = sys.argv[1] if len(sys.argv) > 1 else "todo"
    for n in ("vivienda", "cafeteria", "patio", "cocina"):
        if q in (n, "todo") and n in globals(): globals()[n]()
