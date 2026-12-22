"""La cocina original de Noa en obra, con la cámara quieta: de dibujo a cocina acabada, de día y de noche.  Antes: python dev/tools/volcado.py cocina
python dev/tools/obra.py prueba [cámaras…]   encuadres de prueba a poca resolución en TMP/prueba
python dev/tools/obra.py fotos h|v           las siete fases (TMP/raw/obra_{h,v}/fN.png)
python dev/tools/obra.py datos h|v           posición, normal y pieza de cada fase (EXR), para el dibujo y las transiciones
python dev/tools/obra.py mapas h|v           dibujo a línea, transiciones y fotos → assets/fases[/v]
python dev/tools/obra.py planos              primeros planos de las piezas → assets/fases/i-*.webp
La web (fases.js) pinta cada foto encima de la anterior según su mapa: cada píxel cambia en su momento."""
import os, sys, json, glob, shutil, subprocess
import numpy as np, cv2
from scipy import ndimage
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); from comun import *
BL = os.environ.get("NOA_BLENDER") or (glob.glob(os.environ.get("LOCALAPPDATA", "") + "/Programs/noa-blender/*/blender.exe") or [shutil.which("blender") or ""])[0]
RAW = TMP / "raw"; RAW.mkdir(exist_ok=True); PR = TMP / "prueba"; PR.mkdir(exist_ok=True)
CAMS = {   # ejes de three.js; f = ángulo vertical
 "a": dict(p=[-1.95, 1.72, 2.25], t=[0.9, 1.05, -1.4], f=52),
 "b": dict(p=[-2.1, 1.62, 0.55], t=[1.85, 1.15, -0.55], f=50),
 "c": dict(p=[-3.4, 1.85, 3.6], t=[0.55, 1.0, -1.0], f=38),
 "d": dict(p=[-3.15, 1.78, 3.55], t=[0.75, 1.0, -0.95], f=39),
 "v": dict(p=[-2.7, 1.72, 3.2], t=[0.15, 0.95, -0.9], f=70),
}
def corre(jobs, tag, env=None):                              # si la gráfica se cae, Blender vuelve a arrancar y sigue
    f = TMP / f"tareas_{tag}.json"; jobs = list(jobs); fallos = 0
    while jobs:
        json.dump(jobs, open(f, "w")); hechos = 0
        p = subprocess.Popen([BL, "-b", "--python-exit-code", "3", "-P", str(Path(ROOT, "dev/blender/obra.py")), "--", str(f)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors="replace", env={**os.environ, **(env or {})})
        for l in p.stdout:
            if l.startswith("LISTO"): hechos = int(l.split()[1]); print(l.strip(), flush=True)
            elif l.startswith("PARTE") or "Traceback" in l or "Error" in l or l.startswith("  File"): print(l.rstrip(), flush=True)
        if not p.wait(): return
        fallos = 0 if hechos else fallos + 1; jobs = jobs[hechos:]; print("REINICIO, quedan", len(jobs), flush=True)
        if fallos >= 3: sys.exit(f"Blender falla siempre en la misma imagen (código {p.returncode})")
CAM = {"h": CAMS["d"], "v": CAMS["v"]}; T = {"h": (1920, 1080), "v": (1080, 2160)}
EVF = {1: 0.95, 2: 0.7, 3: 0.75, 4: 0.75, 5: 0.75, 6: 1.35, 7: 0.55}          # exposición de cada fase
# cada mueble y cada pieza llega sola: una foto por llegada, con su sombra y su reflejo de verdad.  (piezas, desde dónde: x, y en altos de imagen; escala; giro en grados)
G4 = [(("mueble7", "mueble1"), (0, .10), 1.0, 0), (("mueble9", "mueble4"), (.0, -.16), 1.0, 0), (("mueble3", "mueble2"), (0, -.10), 1.0, 0), (("mueble6",), (0, -.16), 1.0, 0), (("mueble8",), (0, -.16), 1.0, 0), (("mueble0",), (0, -.22), 1.06, 0)]
G5 = [(("aparato1", "aparato2"), (-.10, .03), 1.12, 0), (("aparato0",), (0, -.14), 1.0, 0), (("aparato4", "aparato5", "aparato6"), (0, -.12), 1.0, 0), (("aparato3",), (0, -.30), 1.0, 0), (("silla1",), (.10, -.24), 1.05, 7), (("silla3",), (.10, -.26), 1.05, -6), (("mueble5", "mueble10"), (0, -.30), 1.06, -2), (("silla0",), (-.08, -.30), 1.08, -8), (("silla2",), (-.06, -.32), 1.10, 6), (("lampara", "foco"), (0, -.42), 1.0, 0)]
def serie(k, G): return [(f"{k}{'abcdefghij'[i]}" if i < len(G) - 1 else str(k), k - 1 if i < len(G) - 1 else k, [t for g in G[:i + 1] for t in g[0]] if i < len(G) - 1 else []) for i in range(len(G))]
ES = [("1", 1, []), ("2", 2, []), ("3", 3, [])] + serie(4, G4) + serie(5, G5) + [("6", 6, []), ("7", 7, [])]      # estados: nombre, fase y piezas adelantadas
LLEGA = {e[0]: g for e, g in zip(ES[3:], G4 + G5)}
OUT = Path(ROOT, "assets/fases"); J = json.load(open(TMP / "blender/cocina.json", encoding="utf8"))["piezas"]
def carpeta(s): d = RAW / f"obra2_{s}"; d.mkdir(exist_ok=True); return d
def fotos(s):
    W, H = T[s]; js = [dict(out=str(carpeta(s) / f"f{e}.png"), w=W, h=H, n=int(os.environ.get("N", "96" if len(e) == 1 else "64")), fase=k, pone=pn, cam=CAM[s], ev=EVF[max(k, int(e[0]))]) for e, k, pn in ES]
    r = bool(os.environ.get("REVERSO")); corre(js[::-1] if r else js, f"obra_fotos_{s}" + "_r" * r)   # REVERSO=1: un segundo Blender (DEV=CPU) empieza por el final y se encuentran a mitad
def datos(s):
    W, H = T[s]; d = carpeta(s); js = [dict(out=str(d / f"d{e}_{q}.exr"), w=W, h=H, n=1, fase=k, pone=pn, cam=CAM[s], datos=q) for e, k, pn in ES[:-2] for q in ("pos", "id")]
    js += [dict(out=str(d / f"x5_{q}.exr"), w=W * 2, h=H * 2, n=1, fase=5, cam=CAM[s], datos=q) for q in ("pos", "nor", "id")]
    corre(js, f"obra_datos_{s}")
def lee(p):                                                  # datos de Blender en EXR (python -m pip install OpenEXR): RGB en coma flotante
    import OpenEXR
    if not Path(p).exists(): raise SystemExit(f"falta {p}")
    return OpenEXR.File(str(p)).parts[0].channels["RGBA"].pixels[..., :3].astype(np.float32)
def pos(p): return lee(p) - 8                               # x, y, z de three.js
def ids(p): return np.round(lee(p)[..., 0] * 1000).astype(np.int32)
TAGS = None
def tag_de(I):
    global TAGS
    if TAGS is None: TAGS = {int(k): v for k, v in json.load(open(TMP / "blender/obra_ids.json")).items()}
def revela(src, dst, w, q=86):                               # halo suave en las luces, viñeta leve y grano mínimo (como blender.py)
    im = cv2.imread(str(src), cv2.IMREAD_UNCHANGED); im = im[..., :3].astype(np.float32) / (65535 if im.dtype == np.uint16 else 255); h0, w0 = im.shape[:2]
    if w < w0: im = cv2.resize(im, (w, round(h0 * w / w0)), interpolation=cv2.INTER_AREA)
    h, wd = im.shape[:2]; hi = np.clip((im.max(2, keepdims=True) - .8) / .2, 0, 1) * im; b = cv2.resize(cv2.GaussianBlur(cv2.resize(hi, (wd // 6, h // 6)), (0, 0), wd / 200), (wd, h)); im = 1 - (1 - im) * (1 - .22 * b)
    y, x = np.mgrid[0:h, 0:wd]; im *= (1 - .12 * np.clip(np.hypot((x - wd / 2) / (wd / 2), (y - h / 2) / (h / 2)) - .5, 0, 1) ** 1.5)[..., None]; im += np.random.default_rng(1).normal(0, .005, (h, wd, 1)).astype(np.float32)
    out = (np.clip(im, 0, 1) * 255).astype(np.uint8); Path(dst).parent.mkdir(parents=True, exist_ok=True); cv2.imwrite(str(dst), out, [cv2.IMWRITE_WEBP_QUALITY, q]); return out
def dia(im): x = im.astype(np.float32) / 255 * np.array([1.075, 1.02, .985], np.float32); return (np.clip(np.clip(x, 0, 1) ** .86 * 1.02, 0, 1) * 255).astype(np.uint8)   # luz de día: blanco neutro y un punto más de luz
def linea(P, I, N, C, W, H, hojas=(), planas=()):                        # dibujo a línea a partir de posición, pieza y normal (al doble de resolución); hojas: solo la silueta; planas: solo el contorno (el césped), con un rastro de briznas
    if len(hojas):                                           # copas y setos: una mancha cerrada, como los árboles de un alzado
        el = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
        for t in hojas: m = cv2.morphologyEx(cv2.morphologyEx((I == t).astype(np.uint8), cv2.MORPH_CLOSE, el(41)), cv2.MORPH_OPEN, el(13)); m = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 7) > .5; I = np.where(m, t, np.where(I == t, 0, I))
    h_ = np.isin(I, list(hojas)); fondo = I == 0; dep = np.where(fondo, 1e4, np.linalg.norm(P - np.array(C, np.float32), axis=2)); dep = np.where(h_, 60, dep); E1 = np.zeros(I.shape, bool); E2 = np.zeros(I.shape, bool); E3 = np.zeros(I.shape, bool); pl = np.isin(I, list(planas))
    for dy, dx in ((0, 1), (1, 0), (1, 1)):
        a = (slice(0, I.shape[0] - dy), slice(0, I.shape[1] - dx)); b = (slice(dy, None), slice(dx, None))
        cerca = np.where(dep[a] <= dep[b], 0, 1)                                     # la línea va en el píxel más cercano
        sil = (I[a] != I[b]) | (np.abs(dep[a] - dep[b]) > 0.025 * np.minimum(dep[a], dep[b]))
        cre = (I[a] == I[b]) & ((N[a] * N[b]).sum(2) < np.cos(np.radians(38))) & ~fondo[a] & ~h_[a]
        lisa = pl[a] & pl[b]; brizna = (sil | cre) & lisa; sil &= ~lisa; cre &= ~lisa
        for m, E in ((sil, E1), (cre, E2), (brizna, E3)):
            E[a] |= m & (cerca == 0); E[b] |= m & (cerca == 1)
    E1 = cv2.dilate(E1.astype(np.uint8), np.ones((3, 3), np.uint8)); E2 = cv2.dilate(E2.astype(np.uint8), np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], np.uint8))
    tinta = np.maximum(np.maximum(E1 * 1.0, E2 * 0.7), E3 * 0.17).astype(np.float32); return cv2.resize(tinta, (W, H), interpolation=cv2.INTER_AREA)
def papel(tinta):                                            # tinta casi negra cálida sobre papel crema
    H, W = tinta.shape; pa = np.array([234, 239, 244], np.float32)[None, None] / 255; ink = np.array([32, 36, 42], np.float32)[None, None] / 255
    ruido = cv2.GaussianBlur(np.random.default_rng(3).normal(0, 1, (H, W)).astype(np.float32), (0, 0), 1.2)[..., None] * 0.012
    return (np.clip(pa + ruido + (ink - pa) * np.clip(tinta * 1.15, 0, 1)[..., None], 0, 1) * 255).astype(np.uint8)
def rellena(m, fuente, r=56):                               # mapa en dos partes: R = cuándo cambia; G = cuánto manda ese momento
    if not fuente.any(): return np.full(m.shape, 0.5, np.float32), np.zeros(m.shape, np.float32)   # (1 en la pieza; lejos, 0: allí solo cambia la luz y se funde todo a la vez)
    dist, (iy, ix) = ndimage.distance_transform_edt(~fuente, return_indices=True); g = np.clip(1 - dist / r, 0, 1) ** 1.5
    return np.where(fuente, m, cv2.GaussianBlur(m[iy, ix], (0, 0), 2)).astype(np.float32), cv2.GaussianBlur(g.astype(np.float32), (0, 0), 3)
u8 = lambda a: (np.clip(a, 0, 1) * 255).round().astype(np.uint8)
def azar(*k): h = np.zeros(np.broadcast(*k).shape, np.int64); [h := (h * 73856093 + np.asarray(q).astype(np.int64) * 19349663 + 83492791) % 2147483647 for q in k]; return (h % 1009) / 1009.0   # un número fijo para cada ladrillo o lama
def ladrillos(y, a, y0, y1, alto=.125, ancho=.25):           # hilada a hilada, y dentro de cada una, ladrillo a ladrillo
    f = np.floor((y - y0) / alto); col = np.floor(a / ancho + .5 * (f % 2)); n = max(1, round((y1 - y0) / alto)); largo = max(1e-3, np.ptp(col)); return np.clip((f + .9 * (col - col.min()) / largo * 1.0 + 1.3 * azar(f, col)) / (n + 1.3), 0, 1)
def rodillo(u, y, y0, y1, ancho=.3):                         # el rodillo sube y baja, franja a franja
    b = np.floor(u / ancho); f = np.clip((y - y0) / (y1 - y0), 0, 1); f = np.where(b % 2 == 0, f, 1 - f); n = b.max() - b.min() + 1; return (b - b.min() + f) / n
def dist(P, C): return np.linalg.norm(P - np.array(C, np.float32), axis=2)
def monta(s, o, tam, est, F, Pk, Ik, mapas, llega, tag_id, C, trazo, zn, zf, lejos=(), solo={}):
    """Escribe en o/ las fotos (s*), los mapas y siluetas (m*), el relieve (z*) y el trazo; devuelve los datos para estados.js
    est = [(id, fase, tipo, w, brillo)] · mapas[id] = (momento, peso) · llega[id] = (piezas, (x, y), escala, giro) · solo[id] = (foto, silueta) de una pieza sin nada delante"""
    W, H = tam; o.mkdir(parents=True, exist_ok=True); [f.unlink() for f in o.glob("*.webp") if f.name[0] in "szmtp"]; Z = {}; dd = []
    for e, im in F.items(): cv2.imwrite(str(o / f"s{e}.webp"), im, [cv2.IMWRITE_WEBP_QUALITY, 90 if e == "0" else 84])
    def hondo(e): d = np.where((Ik[e] == 0) | np.isin(Ik[e], lejos), 1e4, dist(Pk[e], C)); return np.clip((1 / np.maximum(d, .1) - 1 / zf) / (1 / zn - 1 / zf), 0, 1).astype(np.float32)
    zw = 480 if W > H else 270; ult = [e[0] for e in est if e[0] in Pk][-1]
    for e in [x[0] for x in est]:
        q = e if e in Pk else ult
        if q not in Z: h = hondo(q); h = cv2.dilate(h, np.ones((9, 9), np.uint8)); Z[q] = cv2.GaussianBlur(cv2.resize(h, (zw, round(zw * H / W)), interpolation=cv2.INTER_AREA), (0, 0), 2.2)   # lo cercano se ensancha un poco: el borde de una pieza se mueve con ella
        if e != "0": cv2.imwrite(str(o / f"z{e}.webp"), np.dstack([u8(Z[q])] * 3), [cv2.IMWRITE_WEBP_QUALITY, 88])
    cv2.imwrite(str(o / "z0.webp"), np.dstack([u8(Z[ult])] * 3), [cv2.IMWRITE_WEBP_QUALITY, 88]); cv2.imwrite(str(o / "trazo.webp"), np.dstack([u8(trazo)] * 3), [cv2.IMWRITE_WEBP_QUALITY, 92]); hoja = []
    for e, f, tipo, w, br in est:
        r = dict(id=e, f=round(f, 4)); hoja.append(cv2.resize(F[e], (320, 320 * H // W)))
        if tipo == "mapa": m, g = mapas[e]; r.update(t="mapa", w=w, b=br); im = np.dstack([np.zeros_like(u8(m)), u8(g), u8(m)]); cv2.imwrite(str(o / f"m{e}.webp"), im, [cv2.IMWRITE_WEBP_QUALITY, 101]); hoja.append(cv2.resize(im, (320, 320 * H // W)))
        if tipo == "cae":
            gr, d, k, gi = llega[e]; en = solo[e][1] if e in solo else np.isin(Ik[e], [tag_id[t] for t in gr if t in tag_id]); y, x = np.where(en) if en.any() else (np.array([H // 2]), np.array([W // 2])); a = cv2.GaussianBlur(cv2.erode(en.astype(np.float32), np.ones((2, 2), np.uint8)), (0, 0), .8)
            if e in solo: cv2.imwrite(str(o / f"p{e}.webp"), solo[e][0] * cv2.dilate(en.astype(np.uint8), np.ones((9, 9), np.uint8))[..., None], [cv2.IMWRITE_WEBP_QUALITY, 84]); r["p"] = 1
            r.update(t="cae", d=[d[0], round(d[1] * (1 if s == "h" else .62), 3)], k=k, g=gi, c=[round(float((x.min() + x.max()) / 2 / W), 4), round(float((y.min() + y.max()) / 2 / H), 4)], z=round(float(np.median(hondo(e)[en])) if en.any() else .32, 3)); cv2.imwrite(str(o / f"m{e}.webp"), np.dstack([u8(a)] * 3), [cv2.IMWRITE_WEBP_QUALITY, 101]); hoja.append(cv2.resize(np.dstack([u8(a)] * 3), (320, 320 * H // W)))
        if tipo == "funde": r["t"] = "funde"
        dd.append(r)
    c = 6 if s == "h" else 12; hoja += [hoja[0] * 0] * (-len(hoja) % c); cv2.imwrite(str(PR / f"{o.parent.name if s == 'v' else o.name}_{s}.jpg"), np.vstack([np.hstack(hoja[i:i + c]) for i in range(0, len(hoja), c)]), [cv2.IMWRITE_JPEG_QUALITY, 82])
    raiz = o.parent if s == "v" else o; g = raiz / "estados.js"; T_ = json.loads(g.read_text(encoding="utf8").split("export default ", 1)[1].rstrip(";\n")) if g.exists() else {}; T_[s] = dict(zn=round(float(zn), 3), zf=round(float(zf), 3), e=dd)
    g.write_text("/* Lo escribe dev/tools (obra.py, levanta.py): los estados de la obra y cómo se llega a cada uno. */\nexport default " + json.dumps(T_, separators=(",", ":")) + ";\n", encoding="utf8", newline="\n")
    print("LISTO", s, len(dd), "estados,", round(sum(x.stat().st_size for x in o.glob("*.webp") if x.name[0] in "szmt") / 1024), "KB")
def mapas(s):
    d = carpeta(s); o = OUT / ("v" if s == "v" else ""); W, H = T[s]; C = CAM[s]["p"]; viejo = RAW / f"obra_{s}"
    F = {}
    for e, k, pn in ES: F[e] = revela(d / f"f{e}.png", PR / "x.webp", W); F[e] = dia(F[e]) if e < "6" else F[e]
    x = [lee(viejo / f"x5_{q}.exr") for q in ("pos", "id", "nor")]; X = x[0] - 8; F["0"] = papel(linea(X, np.round(x[1][..., 0] * 1000).astype(np.int32), x[2] * 2 - 1, C, W, H))
    Pk = {e: pos(d / f"d{e}_pos.exr") for e, _, _ in ES[:-2]}; Ik = {e: ids(d / f"d{e}_id.exr") for e, _, _ in ES[:-2]}; tag_de(Ik["1"]); ID = {t: i + 1 for i, t in enumerate(sorted(set(TAGS.values())))}; lut = np.zeros(max(TAGS) + 2, np.int32); lut[list(TAGS)] = [ID[t] for t in TAGS.values()]; Ik = {e: lut[I] for e, I in Ik.items()}; en = lambda e, *t: np.isin(Ik[e], [ID[q] for q in t if q in ID])
    def cambia(a, b): return cv2.dilate((np.abs(F[a].astype(np.int16) - F[b].astype(np.int16)).max(2) > 5).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    M = {}; SU = ("suelo", "suelo_mas", "suelo_mas2", "pasillo_suelo"); fuera = Ik["1"] == 0
    P = Pk["1"]; suelo = en("1", *SU); a = np.where(np.abs(P[..., 0] - 1.85) < .4, 6 + P[..., 2], P[..., 0] + 4); esq = np.array([1.85, .21, -2.19]); dn = dist(P, esq); dn = np.clip(dn / dn[suelo].max(), 0, 1)
    techo = en("1", "techo", "pasillo_techo"); lej = en("1", "telon", "fuera"); gr = .035 * (np.random.default_rng(5).random(dn.shape) - .5); m = np.where(suelo, .02 + .18 * dn + gr, .18 + .62 * ladrillos(P[..., 1], a, .21, 2.6)); m = np.where(techo, .8 + .17 * dn + gr, m); m = np.where(lej | fuera, .5, m); M["1"] = m.astype(np.float32), np.ones(m.shape, np.float32)
    P = Pk["2"]; u = (P[..., 0] + 6.3) + (P[..., 2] + 2.19).clip(0); par = en("2", "muro0", "muro1", "muro_mas", "muro_mas_der", "pasillo_izq", "pasillo_der", "pasillo_fondo"); te = en("2", "techo", "pasillo_techo"); v = en("2", "ventana")
    m = np.where(te, .22 * rodillo(P[..., 0] + 6, P[..., 2], -2.2, 6, .4), .2 + .7 * rodillo(u, P[..., 1], .21, 2.6)); m = np.where(v, .92 + .07 * np.clip((P[..., 1] - .2) / 2.3, 0, 1), m); M["2"] = rellena(m.astype(np.float32), (par | te | v) & cambia("1", "2"))
    P = Pk["3"]; su = en("3", *SU); z, x = P[..., 2], P[..., 0]; z0 = z[su].min(); fil = np.floor((z - z0) / .18); nf = fil[su].max() + 1; lama = np.floor((x + 8) / .7 + .5 * (fil % 2)); xa = (lama - lama[su].min()) / max(1, np.ptp(lama[su]))
    m = np.where(su, .76 * np.clip((fil + .8 * xa + .5 * azar(fil, lama)) / (nf + .5), 0, 1), 0).astype(np.float32); pu = en("3", "puerta"); m[pu] = (.8 + .14 * np.clip((P[..., 1] - .21) / 2.2, 0, 1))[pu]; mc = en("3", "mecanismo"); m[mc] = .96; M["3"] = rellena(m, (su | pu | mc) & cambia("2", "3"))
    P = np.where((Ik["5"] == 0)[..., None] | en("5", "telon", "fuera")[..., None], np.array([3, 1.4, 1.0], np.float32), Pk["5"]); q = dist(P, [1.85, .21, -2.19]); q = q / np.percentile(q, 99); tr = cv2.GaussianBlur(np.clip(q * .9 + .06 * np.sin(P[..., 1] * 5 + P[..., 0] * 3), 0, 1).astype(np.float32), (0, 0), 6); tr = (tr - tr.min()) / np.ptp(tr)
    dep = dist(Pk["5"], C)[(Ik["5"] > 0) & ~en("5", "telon", "fuera")]; est = [("0", 0, "", 0, 0), ("1", 1, "mapa", .012, .5), ("2", 2, "mapa", .02, .25), ("3", 3, "mapa", .008, .35)]
    for k, G in ((4, G4), (5, G5)): est += [(e, k - 1 + (i + 1) / len(G), "cae", 0, 0) for i, (e, _, _) in enumerate(serie(k, G))]
    est += [("6", 6, "funde", 0, 0), ("7", 7, "funde", 0, 0)]; monta(s, o, (W, H), est, F, Pk, Ik, M, LLEGA, ID, C, tr, np.percentile(dep, .5), np.percentile(dep, 99.5), [ID.get("telon", -1), ID.get("fuera", -1)])
PLANOS = {   # primer plano de cada pieza (los mismos de la película anterior)
 "sillas": dict(p=[-2.3, 1.35, 2.75], t=[-.62, .72, 1.25], f=34), "isla": dict(p=[-2.45, 1.95, 1.5], t=[-.55, .85, .1], f=44), "grifo": dict(p=[.45, 1.62, .35], t=[1.6, 1.22, -.3], f=34),
 "cafetera": dict(p=[.35, 1.6, -.75], t=[1.65, 1.27, -1.36], f=30), "lampara": dict(p=[-2.0, 1.55, 2.5], t=[-.6, 1.75, 1.25], f=34), "campana": dict(p=[-2.3, 1.5, .9], t=[-.42, 1.8, -.15], f=44)}
def planos():
    js = [dict(out=str(RAW / f"obra2_i-{k}.png"), w=1000, h=1100, n=128, fase=6 if k == "lampara" else 5, cam=q, ev=EVF[6 if k == "lampara" else 5]) for k, q in PLANOS.items()]; corre(js, "obra_planos")
    for k in PLANOS: im = revela(RAW / f"obra2_i-{k}.png", PR / "x.webp", 1000, 84); cv2.imwrite(str(OUT / f"i-{k}.webp"), im if k == "lampara" else dia(im), [cv2.IMWRITE_WEBP_QUALITY, 84])
if __name__ == "__main__":
    m = sys.argv[1]
    if m == "prueba":
        cs = sys.argv[2:] or list(CAMS); fases = [int(x) for x in os.environ.get("FASES", "5").split(",")]
        js = [dict(out=str(PR / f"obra_{c}_f{k}.png"), w=640 if c != "v" else 270, h=360 if c != "v" else 540, n=int(os.environ.get("N", "40")), fase=k, cam=CAMS[c], ev=float(os.environ["EVP"]) if os.environ.get("EVP") else EVF[k], repite=1) for c in cs for k in fases]
        corre(js, "obra_prueba", {"PARTES": "1"} if os.environ.get("PARTES") else None)
    if m == "fotos": fotos(sys.argv[2])
    if m == "datos": datos(sys.argv[2])
    if m == "mapas": mapas(sys.argv[2])
    if m == "planos": planos()
