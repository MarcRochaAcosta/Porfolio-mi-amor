"""Demo local mientras se renderiza: http://127.0.0.1:5302  Sirve la web con lo que ya haya en TMP/out, sin tocar assets/.
Lo que falta se sustituye: fotogramas → fundido entre las paradas vecinas; estancias → render anterior de assets/casa."""
import http.server, functools, threading
import cv2
from comun import *
d = recorrido(); US = d["us"]; KS = d["k"]; OUT = TMP / "out"; stops = [(US.index(i), k["stop"]) for i, k in enumerate(KS) if k.get("stop")]
lock = threading.Lock()
@functools.lru_cache(maxsize=16)
def fija(s, name, hecha):   # `hecha` forma parte de la clave: si la imagen buena aparece después, se vuelve a leer
    f = OUT / s / f"s-{name}.webp"; tall = s == "v"; im = cv2.imread(str(f if hecha else OUT / "h" / f"s-{name}.webp"))
    if tall and not hecha: h, w = im.shape[:2]; c = h // 2; im = im[:, (w - c) // 2:(w + c) // 2]
    return cv2.resize(im, (640, 1280) if tall else (1280, 720), interpolation=cv2.INTER_AREA)
def toma(s, name): return fija(s, name, (OUT / s / f"s-{name}.webp").exists())
@functools.lru_cache(maxsize=900)
def fundido(s, i):
    a = max((x for x in stops if x[0] <= i), default=stops[0]); b = min((x for x in stops if x[0] >= i), default=stops[-1])
    with lock: A, B = toma(s, a[1]), toma(s, b[1])
    t = 0 if a == b else (i - a[0]) / (b[0] - a[0]); t = min(1, max(0, (t - .25) / .5)); t = t * t * (3 - 2 * t)
    return cv2.imencode(".webp", cv2.addWeighted(A, 1 - t, B, t, 0), [cv2.IMWRITE_WEBP_QUALITY, 74])[1].tobytes()
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
    def end_headers(self): self.send_header("Cache-Control", "no-store"); super().end_headers()
    def manda(self, b, t): self.send_response(200); self.send_header("Content-Type", t); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        p = self.path.split("?")[0]
        if not (p.startswith("/assets/") and p.endswith(".webp")) or p.endswith("flujo.webp"): return super().do_GET()
        if p.startswith("/assets/cine/"):                     # película a medias: el fotograma hecho más cercano
            if Path(ROOT, p[1:]).exists(): return super().do_GET()
            q = p.split("/"); n = q[-1][1:4]; k = "v" if "v" in q[4:-1] else "h"; hay = {int(f.stem[-3:]): f for f in [*(TMP / "prueba").glob(f"{q[3]}_{k}[0-9]*.png"), *(TMP / "raw" / f"cine_{q[3]}_{k}").glob("f*.png")]}
            f = hay[min(hay, key=lambda i: abs(i - int(n)))] if n.isdigit() else TMP / "raw" / f"cine_{Path(p).stem}.png"; return self.manda(cv2.imencode(".webp", cv2.imread(str(f)))[1].tobytes(), "image/webp") if f.exists() else self.send_error(404)
        r = p[8:].replace("recorrido/v/", "v/").replace("recorrido/", "h/"); f = (OUT / r).resolve()
        if OUT.resolve() in f.parents and f.exists(): return self.manda(f.read_bytes(), "image/webp")
        s, _, n = r.partition("/")
        j = TMP / "raw" / f"pano_{Path(n).stem}_p.png"   # vista de 360° aún sin terminar: la de prueba
        if s == "pano" and j.exists(): return self.manda(cv2.imencode(".webp", cv2.resize(cv2.imread(str(j)), (2048, 1024)))[1].tobytes(), "image/webp")
        if s in ("h", "v") and n[:1] == "f" and n[1:4].isdigit(): return self.manda(fundido(s, int(n[1:4])), "image/webp")
        if s == "v" and n[:2] == "s-" and n[2:-5] in dict((b, a) for a, b in stops): return self.manda(cv2.imencode(".webp", toma("v", n[2:-5]))[1].tobytes(), "image/webp")
        j = Path(ROOT, "assets/casa", Path(n).stem + ".jpg")
        if s == "casa" and j.exists(): return self.manda(j.read_bytes(), "image/jpeg")
        if Path(ROOT, p[1:]).exists(): return super().do_GET()
        self.send_error(404)
if __name__ == "__main__":
    http.server.ThreadingHTTPServer.request_queue_size = 128; http.server.ThreadingHTTPServer(("127.0.0.1", 5302), H).serve_forever()
