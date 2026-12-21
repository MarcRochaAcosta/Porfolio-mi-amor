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
EVF = {1: 1.45, 2: 1.45, 3: 1.45, 4: 1.45, 5: 1.45, 6: 1.35, 7: 0.55}          # exposición de cada fase
OUT = Path(ROOT, "assets/fases"); J = json.load(open(TMP / "blender/cocina.json", encoding="utf8"))["piezas"]
def carpeta(s): d = RAW / f"obra_{s}"; d.mkdir(exist_ok=True); return d
def fotos(s):
    W, H = T[s]; js = [dict(out=str(carpeta(s) / f"f{k}.png"), w=W, h=H, n=int(os.environ.get("N", "128")), fase=k, cam=CAM[s], ev=EVF[k]) for k in range(1, 8)]
    corre(js, f"obra_fotos_{s}")
def datos(s):
    W, H = T[s]; d = carpeta(s); js = [dict(out=str(d / f"d{k}_{q}.exr"), w=W, h=H, n=1, fase=k, cam=CAM[s], datos=q) for k in range(1, 6) for q in ("pos", "id")]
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
    u = np.unique(I); lut = {int(i): TAGS.get(int(i), "") for i in u}; return np.vectorize(lambda i: lut[int(i)], otypes=[object])(I)
def revela(src, dst, w, q=86):                               # halo suave en las luces, viñeta leve y grano mínimo (como blender.py)
    im = cv2.imread(str(src), cv2.IMREAD_UNCHANGED); im = im[..., :3].astype(np.float32) / (65535 if im.dtype == np.uint16 else 255); h0, w0 = im.shape[:2]
    if w < w0: im = cv2.resize(im, (w, round(h0 * w / w0)), interpolation=cv2.INTER_AREA)
    h, wd = im.shape[:2]; hi = np.clip((im.max(2, keepdims=True) - .8) / .2, 0, 1) * im; b = cv2.resize(cv2.GaussianBlur(cv2.resize(hi, (wd // 6, h // 6)), (0, 0), wd / 200), (wd, h)); im = 1 - (1 - im) * (1 - .22 * b)
    y, x = np.mgrid[0:h, 0:wd]; im *= (1 - .12 * np.clip(np.hypot((x - wd / 2) / (wd / 2), (y - h / 2) / (h / 2)) - .5, 0, 1) ** 1.5)[..., None]; im += np.random.default_rng(1).normal(0, .005, (h, wd, 1)).astype(np.float32)
    out = (np.clip(im, 0, 1) * 255).astype(np.uint8); Path(dst).parent.mkdir(parents=True, exist_ok=True); cv2.imwrite(str(dst), out, [cv2.IMWRITE_WEBP_QUALITY, q]); return out
def dibujo(s):                                               # dibujo a línea de la cocina acabada, a partir de los datos al doble de resolución
    d = carpeta(s); P, I, N = pos(d / "x5_pos.exr"), ids(d / "x5_id.exr"), lee(d / "x5_nor.exr") * 2 - 1; C = np.array(CAM[s]["p"], np.float32)
    fondo = I == 0; dep = np.where(fondo, 1e4, np.linalg.norm(P - C, axis=2)); E1 = np.zeros(I.shape, bool); E2 = np.zeros(I.shape, bool)
    for dy, dx in ((0, 1), (1, 0), (1, 1)):
        a = (slice(0, I.shape[0] - dy), slice(0, I.shape[1] - dx)); b = (slice(dy, None), slice(dx, None))
        cerca = np.where(dep[a] <= dep[b], 0, 1)                                     # la línea va en el píxel más cercano
        sil = (I[a] != I[b]) | (np.abs(dep[a] - dep[b]) > 0.025 * np.minimum(dep[a], dep[b]))
        cre = (I[a] == I[b]) & ((N[a] * N[b]).sum(2) < np.cos(np.radians(38))) & ~fondo[a]
        for m, E in ((sil, E1), (cre, E2)):
            E[a] |= m & (cerca == 0); E[b] |= m & (cerca == 1)
    E1 = cv2.dilate(E1.astype(np.uint8), np.ones((3, 3), np.uint8)); E2 = cv2.dilate(E2.astype(np.uint8), np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], np.uint8))
    tinta = np.maximum(E1 * 1.0, E2 * 0.7).astype(np.float32); W, H = T[s]; tinta = cv2.resize(tinta, (W, H), interpolation=cv2.INTER_AREA)
    papel = np.array([234, 239, 244], np.float32)[None, None] / 255; ink = np.array([32, 36, 42], np.float32)[None, None] / 255   # BGR: papel crema, tinta casi negra cálida
    ruido = cv2.GaussianBlur(np.random.default_rng(3).normal(0, 1, (H, W)).astype(np.float32), (0, 0), 1.2)[..., None] * 0.012
    im = papel + ruido + (ink - papel) * np.clip(tinta * 1.15, 0, 1)[..., None]; out = (np.clip(im, 0, 1) * 255).astype(np.uint8); return out
def rellena(m, fuente, r=56):                               # mapa en dos partes: R = cuándo cambia; G = cuánto manda ese momento
    if not fuente.any(): return np.full(m.shape, 0.5, np.float32), np.zeros(m.shape, np.float32)   # (1 en la pieza; lejos, 0: allí solo cambia la luz y se funde todo a la vez)
    dist, (iy, ix) = ndimage.distance_transform_edt(~fuente, return_indices=True); g = np.clip(1 - dist / r, 0, 1) ** 1.5
    return np.where(fuente, m, cv2.GaussianBlur(m[iy, ix], (0, 0), 2)).astype(np.float32), cv2.GaussianBlur(g.astype(np.float32), (0, 0), 3)
def escalonado(Tg, P, orden, dur, baja=()):                  # cada pieza aparece en su turno y crece desde el suelo (o baja desde el techo)
    m = np.zeros(Tg.shape, np.float32); fuente = np.zeros(Tg.shape, bool); n = len(orden); g = (1 - dur) / max(1, n - 1)
    for i, grupo in enumerate(orden):
        gr = grupo if isinstance(grupo, tuple) else (grupo,); cajas = []
        for t in gr:
            sel = Tg == t
            if sel.any(): cajas.append(J.get(t) or [P[..., 0][sel].min(), P[..., 1][sel].min(), P[..., 2][sel].min(), P[..., 0][sel].max(), P[..., 1][sel].max(), P[..., 2][sel].max()])
        if not cajas: continue
        bg = [min(c[i] for c in cajas) for i in range(3)] + [max(c[i] for c in cajas) for i in range(3, 6)]   # un conjunto (pata y tablero) crece como una sola pieza
        for t in gr:
            sel = Tg == t
            if not sel.any(): continue
            b = bg; f = np.clip((P[..., 1] - b[1]) / max(0.05, b[4] - b[1]), 0, 1)
            if t in baja: f = 1 - f
            e = 0 if b[3] - b[0] >= b[5] - b[2] else 2; x = np.clip((P[..., e] - b[e]) / max(0.05, b[e + 3] - b[e]), 0, 1); k = 0.85 if b[4] - b[1] < 0.2 else 0.3
            f = (1 - k) * f + k * x                                    # además avanza a lo largo de la pieza: lo plano (la mesa) no aparece de golpe
            m[sel] = (i * g + dur * f)[sel]; fuente |= sel
    return m, fuente
def mapas(s):
    d = carpeta(s); o = OUT / ("v" if s == "v" else ""); o.mkdir(parents=True, exist_ok=True); W, H = T[s]
    F = {k: revela(d / f"f{k}.png", o / f"s{k}.webp", W) for k in range(1, 8)}; F[0] = dibujo(s); cv2.imwrite(str(o / "s0.webp"), F[0], [cv2.IMWRITE_WEBP_QUALITY, 90])
    Pk = {k: pos(d / f"d{k}_pos.exr") for k in range(1, 6)}; Ik = {k: ids(d / f"d{k}_id.exr") for k in range(1, 6)}; Tk = {k: tag_de(Ik[k]) for k in Ik}
    def cambia(a, b): return cv2.dilate((np.abs(F[a].astype(np.int16) - F[b].astype(np.int16)).max(2) > 5).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    M = {}
    P, Tg = Pk[1], Tk[1]; y = np.clip((P[..., 1] - 0.21) / 2.39, 0, 1); suelo = np.isin(Tg, ["suelo", "suelo_mas", "suelo_mas2", "pasillo_suelo"])
    esq = np.array([1.85, 0, -2.19]); dn = np.linalg.norm((P - esq)[..., [0, 2]], axis=2); dn = dn / max(1e-3, dn[suelo].max()) if suelo.any() else dn
    M[1] = np.where(Ik[1] == 0, 0.5, np.where(suelo, 0.22 * dn, 0.2 + 0.78 * y)).astype(np.float32), np.ones(y.shape, np.float32)   # dibujo → obra: el suelo se extiende y los muros suben
    P, Tg = Pk[2], Tk[2]; u = (P[..., 0] - P[..., 0][Ik[2] > 0].min()) + (P[..., 2] + 2.19).clip(0); par = np.isin(Tg, ["muro0", "muro1", "muro_mas", "muro_mas_der", "techo", "ventana", "pasillo_izq", "pasillo_der", "pasillo_fondo", "pasillo_techo"])
    M[2] = rellena((u / max(1e-3, u[par].max())).astype(np.float32), par & cambia(1, 2))                       # yeso y pintura avanzan pared a pared
    P, Tg = Pk[3], Tk[3]; su = np.isin(Tg, ["suelo", "suelo_mas", "suelo_mas2", "pasillo_suelo"]); z = P[..., 2]; x = P[..., 0]
    z0 = z[su].min(); fil = np.floor((z - z0) / 0.18); nf = fil[su].max() + 1; xa = (x - x[su].min()) / max(1e-3, np.ptp(x[su]))
    m3 = np.where(su, 0.74 * (fil + 0.85 * xa) / nf, 0).astype(np.float32); pu = Tg == "puerta"; m3[pu] = (0.78 + 0.16 * np.clip((P[..., 1] - 0.21) / 2.2, 0, 1))[pu]; m3[Tg == "mecanismo"] = 0.95   # después del suelo, la puerta y los enchufes
    M[3] = rellena(m3, (su | pu | (Tg == "mecanismo")) & cambia(2, 3))                                       # parquet lama a lama, fila a fila
    m4, f4 = escalonado(Tk[4], Pk[4], [("mueble7", "mueble1"), ("mueble9", "mueble4"), ("mueble3", "mueble2"), "mueble6", "mueble8", "mueble0"], 0.34, baja=("mueble6", "mueble8")); M[4] = rellena(m4, f4)
    m5, f5 = escalonado(Tk[5], Pk[5], ["aparato1", "aparato2", "aparato0", ("aparato4", "aparato5"), "aparato6", "aparato3", ("mueble5", "mueble10"), "silla0", "silla1", "silla2", "silla3", ("lampara", "foco")], 0.3, baja=("aparato3", "lampara")); M[5] = rellena(m5, f5)
    u8 = lambda a: (np.clip(a, 0, 1) * 255).round().astype(np.uint8)
    for k, (m, g) in M.items(): cv2.imwrite(str(o / f"m{k}.webp"), np.dstack([np.zeros_like(u8(m)), u8(g), u8(m)]), [cv2.IMWRITE_WEBP_QUALITY, 101])   # sin pérdida; en la web, rojo = momento, verde = peso
    hoja = [cv2.resize(F[k], (480, int(480 * H / W))) for k in range(8)] + [cv2.resize(np.dstack([u8(M[k][1]) // 2, u8(M[k][0]), u8(M[k][0])]), (480, int(480 * H / W))) for k in M]
    c = 4 if s == "h" else 7; hoja += [hoja[0] * 0] * (-len(hoja) % c); cv2.imwrite(str(PR / f"obra_mapas_{s}.jpg"), np.vstack([np.hstack(hoja[i:i + c]) for i in range(0, len(hoja), c)]), [cv2.IMWRITE_JPEG_QUALITY, 82]); print("LISTO", s, [round(os.path.getsize(o / f"s{k}.webp") / 1024) for k in range(8)])
PLANOS = {   # primer plano de cada pieza (los mismos de la película anterior)
 "sillas": dict(p=[-2.3, 1.35, 2.75], t=[-.62, .72, 1.25], f=34), "isla": dict(p=[-2.45, 1.95, 1.5], t=[-.55, .85, .1], f=44), "grifo": dict(p=[.45, 1.62, .35], t=[1.6, 1.22, -.3], f=34),
 "cafetera": dict(p=[.35, 1.6, -.75], t=[1.65, 1.27, -1.36], f=30), "lampara": dict(p=[-2.0, 1.55, 2.5], t=[-.6, 1.75, 1.25], f=34), "campana": dict(p=[-2.3, 1.5, .9], t=[-.42, 1.8, -.15], f=44)}
def planos():
    js = [dict(out=str(RAW / f"obra_i-{k}.png"), w=1000, h=1100, n=128, fase=6 if k == "lampara" else 5, cam=q, ev=EVF[6 if k == "lampara" else 5]) for k, q in PLANOS.items()]; corre(js, "obra_planos")
    for k in PLANOS: revela(RAW / f"obra_i-{k}.png", OUT / f"i-{k}.webp", 1000, 84)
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
