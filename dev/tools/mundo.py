"""Los modelos para recorrerlos en primera persona.  Antes: python dev/tools/volcado.py [cocina]
python dev/tools/mundo.py geo cocina|casa    geometría y tiempos de cada pieza → assets/mundo/<cuál>.bin.gz + .json
python dev/tools/mundo.py luz cocina|casa    calcula la luz con Blender (cocina 15 min, casa 40) y la guarda en assets/mundo/<cuál>_l*.webp"""
import sys, json, os, gzip, subprocess
from pathlib import Path
import numpy as np, cv2
sys.path.insert(0, str(Path(__file__).parent)); from comun import *
import glob
BL = os.environ.get("NOA_BLENDER") or (glob.glob(os.environ.get("LOCALAPPDATA", "") + "/Programs/noa-blender/*/blender.exe") or ["blender"])[0]
O = Path(ROOT, "assets/mundo"); O.mkdir(parents=True, exist_ok=True)
def blender(q, **e):
    f = TMP / "tareas_mundo.json"; f.write_text("[]"); casa = q == "casa"; rooms = "[]"
    if casa: rooms = subprocess.check_output(["node", "--input-type=module", "-e", f"import({json.dumps(Path(ROOT, 'plano.js').as_uri())}).then(m=>console.log(JSON.stringify(m.HOUSE.levels.flatMap(l=>l.rooms.filter(r=>r.kind!='out').map(r=>[(r.x+r.w/2)/50,(l.id=='u'?2.8:0)+2.35,(r.y+r.h/2)/50,r.id,r.w*r.h/2500])))))"]).decode()
    p = subprocess.Popen([BL, "-b", "--python-exit-code", "3", "-P", str(Path(ROOT, "dev/blender", "noa.py" if casa else "obra.py")), "--", str(f)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors="replace", env={**os.environ, "MUNDO": q, "HOUSE_ROOMS": rooms, **({"LEVANTA": "1"} if casa else {}), **e})
    for l in p.stdout:
        if l.startswith(("LISTO", "  File")) or "Error" in l or "Traceback" in l: print(l.rstrip(), flush=True)
    if p.wait(): sys.exit("Blender ha fallado")
def geo(q):
    d = TMP / "mundo" / q; z = np.load(d / "geo.npz"); J = json.load(open(d / "piezas.json")); P, N, uv, lm, at, pz, mt = (z[k] for k in ("P", "N", "uv", "lm", "at", "pieza", "mat")); n = len(P); o = P.reshape(-1, 3).min(0) - .01; e = float((P.reshape(-1, 3).max(0) + .01 - o).max())
    if q == "cocina":                                        # la tarima de fuera lleva su propia madera
        J["mats"].append("tarima"); mt = np.where([J["piezas"][i][7] == "tarima" for i in pz], len(J["mats"]) - 1, mt)
    else:                                                    # los muros de arriba, después de los de abajo
        for p in J["piezas"]:
            if p[7] in ("g.muro", "g.tabique"): p[0], p[1] = 3.03, .46
            if p[7] in ("u.muro", "u.tabique"): p[0], p[1] = 3.5, .46
    orden = np.lexsort((pz, mt)); P, N, uv, lm, at, pz, mt = (a[orden] for a in (P, N, uv, lm, at, pz, mt))
    # la luz de los dos atlas va en una sola imagen, uno encima del otro
    T = J["atlas"]; alto, ancho = sum(T), max(T); esc = np.array([[T[0] / ancho, T[0] / alto], [T[1] / ancho, T[1] / alto]]); des = np.array([[0, 0], [0, T[0] / alto]]); L = np.where(lm[:, :1, :1] < 0, -1, lm * esc[at][:, None] + des[at][:, None])
    F = np.dstack([np.round((P - o) / e * 65535), np.round(N * 127), np.round(uv * 1000).clip(-32000, 32000), np.where(L < 0, 65535, np.round(np.clip(L, 0, 1) * 65000)), np.repeat(pz[:, None, None], 3, 1)]).reshape(-1, 11).astype(np.int32)
    m3 = np.repeat(mt, 3); K, ix = np.unique(np.c_[m3, F], axis=0, return_inverse=True); K = K[:, 1:]; ix = ix.ravel().astype(np.uint32); G = []; k = 0
    for m in range(len(J["mats"])): c = int((mt == m).sum()) * 3; G.append([J["mats"][m], k, c]); k += c
    partes = [ix, K[:, :3].astype(np.uint16), K[:, 6:8].astype(np.int16), K[:, 8:10].astype(np.uint16), K[:, 10:11].astype(np.uint16), K[:, 3:6].astype(np.int8)]; b = b""
    for a in partes: b += a.tobytes(); b += b"\0" * (-len(b) % 4)
    (O / f"{q}.bin.gz").write_bytes(gzip.compress(b, 9)); json.dump(dict(v=len(K), i=len(ix), o=[round(float(x), 5) for x in o], e=round(e, 5), mats=[g for g in G if g[2]], piezas=J["piezas"], lamparas=J["lamparas"]), open(O / f"{q}.json", "w"), separators=(",", ":")); print("LISTO", q, n, "triángulos", len(K), "vértices", round((O / f"{q}.bin.gz").stat().st_size / 1024), "KB")
def luces(q):
    d = TMP / "mundo" / q; T = json.load(open(d / "piezas.json"))["atlas"]; lee = lambda a, n: np.load(d / f"luz_{a}_{n}.npy").astype(np.float32); R = {}
    def limpia(x, fuerte=0):                                           # quita chispas y ruido sin salirse de cada trozo, y rellena lo vacío
        a = x[..., 3] > .5; v = np.nan_to_num(x[..., :3]).clip(0, 60); med = cv2.merge([cv2.medianBlur(v[..., i], 3) for i in range(3)]); v = np.where(v > med * 2.2 + .02, med, v); w = a.astype(np.float32)
        s = lambda im, k: cv2.GaussianBlur(im, (0, 0), k)
        v = s(v * w[..., None], .9) / np.maximum(s(w, .9), 1e-3)[..., None] * (w > 0)[..., None]
        if fuerte:                                           # de noche hay menos luz y más ruido: se alisa mucho donde no hay un borde de sombra de verdad
            for k, a0, a1 in ((3.0, .22, .6), (7.0, .12, .34)): lj = s(v * w[..., None], k) / np.maximum(s(w, k), 1e-3)[..., None]; cer = s(v * w[..., None], k * .45) / np.maximum(s(w, k * .45), 1e-3)[..., None]; d_ = np.abs(cer - lj).max(2) / (lj.max(2) + 1e-3); t_ = np.clip((d_ - a0) / (a1 - a0), 0, 1)[..., None]; v = (lj * (1 - t_) + v * t_) * (w > 0)[..., None]
        h, ww = w.copy(), v * w[..., None]
        for k in (2, 5, 12): t = s(h, k); f = s(ww, k) / np.maximum(t, 1e-4)[..., None]; z = (h < .5) & (t > 1e-3); ww[z] = f[z]; h[z] = 1
        return ww
    juegos = {"dia": ("dia_cielo", "dia_sol"), "noche": ("noche",)}
    if q == "cocina": juegos["vacio"] = ("vacio_cielo", "vacio_sol")
    for n, l in juegos.items():
        im = np.zeros((sum(T), max(T), 3), np.float32)
        for a in (0, 1):
            y0 = 0 if a == 0 else T[0]; L = [x for x in l]
            if n == "vacio" and a == 1: L = ["dia_cielo", "dia_sol"]
            im[y0:y0 + T[a], :T[a]] = sum(limpia(lee(a, x), n == "noche") for x in L)
        g_ = im @ np.array([.2126, .7152, .0722], np.float32); im = g_[..., None] + (im - g_[..., None]) * (.74 if n != "noche" else .86)   # el rebote tiñe demasiado en 8 bits: se modera
        m = float(np.percentile(im.max(2)[im.max(2) > 0], 99.7 if n != "noche" else 98.5)); R[n] = round(m, 4); s = np.clip(im / m, 0, 1) ** (1 / 2 if n != "noche" else 1 / 3);   # la noche va de muy poco a mucho: raíz cúbica
        cv2.imwrite(str(O / f"{q}_l_{n}.webp"), (s[::-1, :, ::-1] * 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90 if n != "noche" else 95]); print(n, m, round((O / f"{q}_l_{n}.webp").stat().st_size / 1024), "KB")
    p = O / f"{q}.json"; J = json.load(open(p)); J["luz"] = R; json.dump(J, open(p, "w"), separators=(",", ":"))
if __name__ == "__main__":
    m, q = sys.argv[1:3]
    if m == "geo": blender(q, SOLO_GEO="1"); geo(q)
    if m == "luz": blender(q); geo(q); luces(q)
    if m == "luces": luces(q)
