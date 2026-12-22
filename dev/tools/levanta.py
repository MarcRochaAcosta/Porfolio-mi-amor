"""La Casa Ejemplo en obra, con la cámara quieta: del dibujo al jardín.  Antes: python dev/tools/volcado.py
python dev/tools/levanta.py prueba h|v [estados…]   a poca resolución en TMP/prueba
python dev/tools/levanta.py fotos h|v               una foto por llegada (TMP/raw/levanta_{h,v}/fX.png); DEV=CPU para usar el procesador
python dev/tools/levanta.py datos h|v               posición, normal y pieza (EXR), para el dibujo y las transiciones
python dev/tools/levanta.py mapas h|v               dibujo, fotos, mapas, piezas sueltas y relieve → assets/levanta[/v]
El último estado es el fotograma 0 de assets/cine/casa: la obra acaba donde empieza la película que abre la casa."""
import sys, json, os, shutil, subprocess
from pathlib import Path
import numpy as np, cv2
sys.path.insert(0, str(Path(__file__).parent)); from comun import *
from obra import BL, RAW, PR, lee, monta, linea, papel, rellena, ladrillos, rodillo, azar, dist
OUT = Path(ROOT, "assets/levanta")
C = json.load(open(TMP / "blender/camaras.json")); EV = json.load(open(TMP / "blender/ev_cine.json")); T = {"h": (1440, 810), "v": (720, 1440)}
ES = ["1", "2", "3a", "3b", "3c", "3", "4", "5a", "5", "6a", "6", "7a", "7b", "7"]
def revela(src, _, w):                                        # el mismo revelado que la película (dev/tools/blender.py), para que enlacen
    im = cv2.imread(str(src)).astype(np.float32) / 255; h, wd = im.shape[:2]; hi = np.clip((im.max(2, keepdims=True) - .78) / .22, 0, 1) * im; b = cv2.resize(cv2.GaussianBlur(cv2.resize(hi, (wd // 6, h // 6)), (0, 0), wd / 190), (wd, h)); im = 1 - (1 - im) * (1 - .28 * b)
    y, x = np.mgrid[0:h, 0:wd]; im *= (1 - .16 * np.clip(np.hypot((x - wd / 2) / (wd / 2), (y - h / 2) / (h / 2)) - .45, 0, 1) ** 1.5)[..., None]; im += np.random.default_rng(1).normal(0, .006, (h, wd, 1)).astype(np.float32); return (np.clip(im, 0, 1) * 255).astype(np.uint8)
SOLO = {"3b": ["u.forjado"], "3": ["c.forjado"]}                    # piezas que en su sitio quedan medio tapadas
def carpeta(s): d = RAW / f"levanta_{s}"; d.mkdir(exist_ok=True); return d
def corre(js, tag):
    f = TMP / f"tareas_{tag}.json"; fallos = 0
    while js:
        json.dump(js, open(f, "w")); hechos = 0; p = subprocess.Popen([BL, "-b", "--python-exit-code", "3", "-P", str(Path(ROOT, "dev/blender/noa.py")), "--", str(f)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors="replace", env={**os.environ, "LEVANTA": "1"})
        for l in p.stdout:
            if l.startswith("LISTO"): hechos = int(l.split()[1]); print(l.strip(), flush=True)
            elif "Traceback" in l or "Error" in l or l.startswith("  File"): print(l.rstrip(), flush=True)
        if not p.wait(): return
        fallos = 0 if hechos else fallos + 1; js = js[hechos:]
        if fallos >= 3: sys.exit("Blender falla siempre en la misma imagen")
def base(s, e, w, h, n, out, **k): return dict(out=str(out), w=w, h=h, n=n, pose=C[s][0], ev=EV[s][0], estado=e, **k)
def fotos(s): corre([base(s, e, *T[s], int(os.environ.get("N", "40")), carpeta(s) / f"f{e}.png") for e in ES[:-1]] + [base(s, e, *T[s], 40, carpeta(s) / f"f{e}_solo.png", solo=t) for e, t in SOLO.items()], f"levanta_{s}")
def datos(s):
    W, H = T[s]; d = carpeta(s); js = [base(s, e, W, H, 1, d / f"d{e}_{q}.exr", datos=q) for e in ES for q in ("pos", "id")] + [base(s, "7", W * 2, H * 2, 1, d / f"x_{q}.exr", datos=q) for q in ("pos", "nor", "id")] + [base(s, e, W, H, 1, d / f"d{e}_solo.exr", datos="id", solo=t) for e, t in SOLO.items()]; corre(js, f"levanta_datos_{s}")
LLEGA = {"3b": (("u.forjado",), (0, -.42), 1.0, -1.5), "3": (("c.forjado",), (0, -.5), 1.0, 1.2), "5a": (("roof",), (0, -.45), 1.0, 1.5), "6": (("carpinteria", "felpudo"), (0, -.05), 1.05, 0), "7": (("maceta0", "maceta1"), (0, -.34), 1.05, 3)}
def ruido(H, W, e, k=1): r = np.random.default_rng(k).random((max(2, H // e), max(2, W // e))).astype(np.float32); return cv2.resize(r, (W, H), interpolation=cv2.INTER_CUBIC)
def mapas(s):
    W, H = T[s]; d = carpeta(s); C0 = C[s][0]["p"]; F = {e: revela(d / f"f{e}.png", PR / "x.webp", W) for e in ES[:-1]}; F["7"] = revela(RAW / f"cine_casa_{s}/f000.png", PR / "x.webp", W)
    pos = lambda p: (lambda a: np.dstack([a[..., 0], a[..., 2], -a[..., 1]]))(lee(p) - 200); ids = lambda p: np.round(lee(p)[..., 0] * 1000).astype(np.int32)
    TG = {int(k): v for k, v in json.load(open(TMP / "blender/levanta_ids.json")).items()}; ID = {v: k for k, v in TG.items()}; Pk = {e: pos(d / f"d{e}_pos.exr") for e in ES}; Ik = {e: ids(d / f"d{e}_id.exr") for e in ES}; en = lambda e, *t: np.isin(Ik[e], [ID[q] for q in t if q in ID])
    hojas = [ID[t] for t in ("arbol", "seto0", "seto1", "seto2", "seto3", "buganvilla", "maceta0", "maceta1") if t in ID]; I = ids(d / "x_id.exr"); I = np.where(I == ID["cesped"], ID["terreno"], I); F["0"] = papel(linea(pos(d / "x_pos.exr"), I, lee(d / "x_nor.exr") * 2 - 1, C0, W, H, hojas, [ID["terreno"], ID["cesped"]]))
    def cambia(a, b): return cv2.dilate((np.abs(F[a].astype(np.int16) - F[b].astype(np.int16)).max(2) > 5).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); M = {}; n1 = .55 * ruido(H, W, 90, 2) + .3 * ruido(H, W, 34, 3) + .15 * ruido(H, W, 12, 4)
    r = np.hypot((xx / W - (.47 if s == "h" else .5)) * (W / H), (yy / H - .62) * 1.15); r = r / r.max(); re = en("1", "replanteo"); m = np.clip(.62 * r + .42 * n1 - .06, 0, 1) * .8; P = Pk["1"]   # el color entra como una acuarela y luego se enciende el replanteo
    m = np.where(re, .5 + .3 * np.clip(P[..., 1] / 5.5, 0, 1), m); M["1"] = m.astype(np.float32), np.ones((H, W), np.float32)
    P = Pk["2"]; lo = en("2", "losa"); m = np.where(lo, .1 + .55 * np.clip((P[..., 2] - .4) / 8.8 + .12 * (n1 - .5), 0, 1), .5); es = en("2", "esperas"); m = np.where(es, .72 + .12 * np.clip(P[..., 1] / .62, 0, 1), m); ac = en("2", "pale", "tablones", "arena"); m = np.where(ac, .7 + .28 * np.clip((P[..., 1] + .07) / .95, 0, 1), m); M["2"] = rellena(m.astype(np.float32), lo | es | ac)
    for e, t, y0 in (("3a", "g.pilar", 0), ("3c", "u.pilar", 2.8)): P = Pk[e]; q = en(e, t); col = np.round((P[..., 2] - .7) / 2.7) * .09 + np.round((P[..., 0] - .7) / 3.3) * .06; m = np.clip((P[..., 1] - y0) / 2.6, 0, 1) * .52 + np.clip(col, 0, .46); M[e] = rellena(m.astype(np.float32), q)
    P = Pk["4"]; mu = en("4", "g.muro", "u.muro", "g.tabique", "u.tabique", "g.escalera"); a = P[..., 0] + P[..., 2]; g = .5 * ladrillos(P[..., 1], a, 0, 2.6); u = .5 + .5 * ladrillos(P[..., 1], a, 2.8, 5.4); M["4"] = rellena(np.where(P[..., 1] < 2.7, g, u).astype(np.float32), mu)
    P = Pk["5"]; v = en("5", "g.ventana", "u.ventana"); m = np.where(P[..., 1] < 2.7, .1, .5) + .4 * np.clip(((P[..., 1] % 2.8) - .8) / 1.4, 0, 1); M["5"] = rellena(m.astype(np.float32), v)
    P = Pk["6a"]; fa = en("6a", "g.muro", "u.muro", "piedra"); a = P[..., 0] + P[..., 2]; m = np.where(P[..., 1] > 2.7, .5 * rodillo(a, P[..., 1], 2.8, 5.4, .55), .5 + .5 * rodillo(a, P[..., 1], 0, 2.7, .55)); M["6a"] = rellena(m.astype(np.float32), fa & cambia("5", "6a"))
    P = Pk["7a"]; su = en("7a", "cesped", "camino", "grava", "terreno"); dd = np.hypot(P[..., 0] - .3, P[..., 2] - 6); m = np.clip(.72 * np.minimum(dd / 12, 1) ** .8 + .3 * n1, 0, 1); ca = en("7a", "camino"); m = np.where(ca, .04 + .5 * np.floor(np.clip((.0 - P[..., 0]) / 1.05, 0, 9)) / 9, m); M["7a"] = rellena(m.astype(np.float32), su)
    P = Pk["7b"]; se = en("7b", "seto0", "seto1", "seto2", "seto3"); m = np.clip(.5 * np.clip((P[..., 1] + .05) / 1.05, 0, 1) + .22 * n1 + .25 * np.clip(np.abs(P[..., 2] - 6) / 7, 0, 1), 0, .95); bu = en("7b", "buganvilla"); t = np.where(P[..., 2] > 6.9, np.clip(P[..., 1] / 2.6, 0, 1) * .55, .55 + .45 * np.clip((6.9 - P[..., 2]) / 2.9, 0, 1)); m = np.where(bu, np.clip(.08 + .84 * t + .1 * (n1 - .5), 0, 1), m); M["7b"] = rellena(m.astype(np.float32), se | bu)
    P = Pk["7"]; lej = (Ik["7"] == 0) | en("7", "colinas"); q = dist(np.where(lej[..., None], np.array([8, 4, 5], np.float32), P), [.5, 0, 6]); q = np.minimum(q / 16, 1) ** .7; tr = cv2.GaussianBlur((.85 * q + .15 * ruido(H, W, 160, 7)).astype(np.float32), (0, 0), 6); tr = (tr - tr.min()) / np.ptp(tr)
    est = [("0", 0, "", 0, 0), ("1", 1, "mapa", .05, 0), ("2", 2, "mapa", .025, .3), ("3a", 2.28, "mapa", .02, .4), ("3b", 2.55, "cae", 0, 0), ("3c", 2.75, "mapa", .02, .4), ("3", 3, "cae", 0, 0), ("4", 4, "mapa", .008, .4), ("5a", 4.62, "cae", 0, 0), ("5", 5, "mapa", .05, .4), ("6a", 5.68, "mapa", .02, .2), ("6", 6, "cae", 0, 0), ("7a", 6.45, "mapa", .035, .2), ("7b", 6.78, "mapa", .03, .3), ("7", 7, "cae", 0, 0)]
    dep = dist(Pk["7"], C0)[(Ik["7"] > 0) & ~lej]; monta(s, OUT / ("v" if s == "v" else ""), (W, H), est, F, Pk, Ik, M, LLEGA, ID, C0, tr, np.percentile(dep, .5), np.percentile(dep, 99), [ID.get("colinas", -1)], {e: (revela(d / f"f{e}_solo.png", 0, W), np.isin(ids(d / f"d{e}_solo.exr"), [ID[q] for q in t])) for e, t in SOLO.items()})
    v = "v" if s == "v" else ""; shutil.copy(Path(ROOT, "assets/cine/casa", v, "f000.webp"), OUT / v / "s7.webp")   # el mismo archivo que la película: el paso de una a otra no se ve
def prueba(s, es):
    W, H = T[s]; corre([base(s, e, W // 3, H // 3, 16, PR / f"lv_{s}{e}.png", repite=1) for e in es], "lv")
    I = [cv2.imread(str(PR / f"lv_{s}{e}.png")) for e in es]; c = 3 if s == "h" else 6; I += [I[0] * 0] * (-len(I) % c); cv2.imwrite(str(PR / f"lv_{s}.jpg"), np.vstack([np.hstack(I[i:i + c]) for i in range(0, len(I), c)]))
if __name__ == "__main__":
    m, s = sys.argv[1:3]
    if m == "prueba": prueba(s, sys.argv[3:] or ES)
    if m == "fotos": fotos(s)
    if m == "datos": datos(s)
    if m == "mapas": mapas(s)
