"""Texturas de los mundos en 3D (assets/mundo/tex): todas hechas aquí, sin fotos de nadie, y todas encajan consigo mismas al repetirse.
python dev/tools/texturas.py [nombres…]    → <nombre>_c.webp (color) y <nombre>_n.webp (rojo y verde = relieve, azul = rugosidad); hoja en TMP/prueba/tex.jpg
El ruido se hace en frecuencia (FFT): por construcción es periódico y no se ve la junta. Los metros que ocupa cada una están en METROS (y en mundo.js)."""
import sys
from pathlib import Path
import numpy as np, cv2
sys.path.insert(0, str(Path(__file__).parent)); from comun import *
O = Path(ROOT, "assets/mundo/tex"); O.mkdir(parents=True, exist_ok=True)
def rng(k): return np.random.default_rng(k)
def ruido(n, k, a=1.0, lo=0, hi=1e9, ex=1.0, ey=1.0):        # ruido periódico: espectro 1/f^a entre lo y hi ciclos; ex, ey estiran (veta)
    f = np.fft.fft2(rng(k).normal(0, 1, (n, n))); y = np.fft.fftfreq(n)[:, None] * n * ey; x = np.fft.fftfreq(n)[None] * n * ex; r = np.hypot(x, y); r[0, 0] = 1
    g = r ** -a * (r >= lo) * np.exp(-(r / hi) ** 2); g[0, 0] = 0; z = np.fft.ifft2(f * g).real; return (z / (z.std() + 1e-9)).astype(np.float32)
def u(z, s=.25): return np.clip(.5 + z * s, 0, 1)
def lin(h): h = h.lstrip("#"); return np.array([((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (0, 2, 4)], np.float32)
def mezcla(a, b, t): return a + (b - a) * t[..., None]
def rampa(t, *cs):
    c = np.array([lin(x) for x in cs]); p = np.clip(t, 0, 1) * (len(cs) - 1); i = np.minimum(p.astype(int), len(cs) - 2); return c[i] + (c[i + 1] - c[i]) * (p - i)[..., None]
def suave(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def corre(z, dx, dy):                                        # muestrea z con un desplazamiento distinto en cada punto, dando la vuelta por los bordes
    n = z.shape[0]; y, x = np.mgrid[0:n, 0:n].astype(np.float32); return cv2.remap(np.pad(z, 1, mode="wrap") if z.ndim == 2 else np.pad(z, ((1, 1), (1, 1), (0, 0)), mode="wrap"), ((x + dx) % n + 1).astype(np.float32), ((y + dy) % n + 1).astype(np.float32), cv2.INTER_LINEAR)
def guarda(nom, col, alt, rug, metros, fuerza=1.0, q=84):    # col lineal, alt en metros, rug 0–1
    n = col.shape[0]; px = metros / n; dx = (np.roll(alt, -1, 1) - np.roll(alt, 1, 1)) / (2 * px) * fuerza; dy = (np.roll(alt, -1, 0) - np.roll(alt, 1, 0)) / (2 * px) * fuerza; z = 1 / np.sqrt(dx * dx + dy * dy + 1)
    nm = np.dstack([np.clip(rug, 0, 1) if np.ndim(rug) else np.full((n, n), rug), .5 + .5 * dy * z, .5 - .5 * dx * z]); s = np.clip(col, 0, 1); s = np.where(s < .0031308, s * 12.92, 1.055 * s ** (1 / 2.4) - .055)
    b8 = lambda a: (np.clip(a, 0, 1) * 255).round().astype(np.uint8); cv2.imwrite(str(O / f"{nom}_c.webp"), b8(s[..., ::-1]), [cv2.IMWRITE_WEBP_QUALITY, q]); cv2.imwrite(str(O / f"{nom}_n.webp"), b8(nm), [cv2.IMWRITE_WEBP_QUALITY, 80]); return b8(s[..., ::-1])
def veta(n, k, tonos, anillos=16, fino=1.0):                 # madera cortada a lo largo de x: anillos en catedral, fibra larga y poros
    d = ruido(n, k, 1.9, 0, 30, 4.5, 1) * .085 + ruido(n, k + 1, 1.3, 3, 120, 9, 1) * .008; y = np.mgrid[0:n, 0:n][0] / n; a = (y + d) * anillos; an = a - np.floor(a); an = np.where(an < .8, an / .8, (1 - an) / .2) ** 1.8
    fib = ruido(n, k + 2, .45, 24, n * .45, 34, 1); med = ruido(n, k + 5, .9, 6, 160, 16, 1); poro = np.clip(ruido(n, k + 3, .12, 70, n * .5, 16, 1) - 1.25, 0, 1.6); t = np.clip(.62 - .30 * an + .055 * fib * fino + .075 * med + .06 * ruido(n, k + 4, 1.4, 0, 10, 2, 1), 0, 1)
    return rampa(t, *tonos) * (1 - .30 * poro)[..., None], -.00011 * poro + .00003 * fib - .00005 * an, .50 + .04 * fib + .10 * poro
def lamas(n, k, metros, ancho, largo, tonos, bisel=.0016, var=.085, anillos=22, junta=.0012):
    c, h, r = [], [], []; mad = [veta(n, k + 20 * i, tonos, anillos) for i in range(3)]; y, x = np.mgrid[0:n, 0:n].astype(np.float32) * metros / n; nf, nl = round(metros / ancho), round(metros / largo); f = np.floor(y / ancho); R = rng(k + 99); off = R.random(nf) * largo; xx = (x + off[f.astype(int)]) % metros; l = np.floor(xx / largo) % nl; ident = (f * nl + l).astype(int); m = nf * nl
    dx, dy, cual, tono, cal = R.integers(0, n, m), R.integers(0, n, m), R.integers(0, 3, m), R.normal(0, 1, m), R.normal(0, 1, m); col = np.zeros((n, n, 3), np.float32); alt = np.zeros((n, n), np.float32); rug = np.zeros((n, n), np.float32)
    for i in range(3):
        w = cual[ident] == i; Dx, Dy = dx[ident].astype(np.float32), dy[ident].astype(np.float32); col[w] = corre(mad[i][0], Dx, Dy)[w]; alt[w] = corre(mad[i][1].astype(np.float32), Dx, Dy)[w]; rug[w] = corre(mad[i][2].astype(np.float32), Dx, Dy)[w]
    col *= np.clip(1 + var * tono[ident], .6, 1.4)[..., None] * (1 + np.stack([.02 * cal, 0 * cal, -.03 * cal], -1)[ident]); b = np.minimum(np.minimum(y % ancho, ancho - y % ancho), np.minimum(xx % largo, largo - xx % largo)); ju = suave(0, junta, b); col *= (.22 + .78 * ju)[..., None]
    alt = alt + .0009 * (suave(0, bisel, b) - 1) + .00025 * tono[ident] * suave(0, bisel, b); return col, alt, rug + .3 * (1 - ju)
T = {}
def tex(metros):
    def d(f): T[f.__name__] = (f, metros); return f
    return d
ROBLE = ("#6d4c2f", "#a07a52", "#c09a6f", "#cfae86"); CLARO = ("#8b6844", "#bd9569", "#d4b184", "#e2c59c")
@tex(2.88)
def parquet(m): c, a, r = lamas(2048, 11, m, .18, 1.44, ("#74553a", "#a27e59", "#bb9871", "#c9a983")); d = ruido(2048, 77, 1.4, 2, 90); return guarda("parquet", c, a, np.clip(r * .72 + .03 * d, .22, .8), m)
@tex(1.2)
def roble(m): c, a, r = veta(1024, 201, ROBLE, 15); return guarda("roble", c, a, r, m)
@tex(1.0)
def claro(m): c, a, r = veta(1024, 301, CLARO, 11, .7); return guarda("claro", c, a, r, m)
@tex(1.2)
def tarima(m):
    c, a, r = lamas(1024, 401, m, .15, 1.2, ("#5b4431", "#8a6c4e", "#a4866a", "#b39a7f"), .004, .10, 16, .005); y = np.mgrid[0:1024, 0:1024][0] * m / 1024; ran = np.cos((y % .15) / .15 * 2 * np.pi * 9); return guarda("tarima", c * (.9 + .1 * (ran > -.4))[..., None], a + .0005 * np.clip(ran, -.5, .5), np.clip(r + .22, 0, 1), m)
@tex(2.0)
def yeso(m):                                                 # pintura plástica a rodillo: piel de naranja finísima y aguas muy leves
    n = 1024; p = ruido(n, 501, .2, 60, 260); w = ruido(n, 502, 1.6, 1, 14); return guarda("yeso", np.ones((n, n, 3), np.float32) * (.88 + .012 * w + .006 * p)[..., None], .00009 * p + .0004 * w, .86 + .03 * w, m, 1.3)
@tex(2.4)
def cal(m):                                                  # mortero de cal a la llana: pasadas curvas, árido fino y manchas de secado
    n = 1024; d = ruido(n, 511, 1.8, 0, 9); g = corre(ruido(n, 512, .7, 6, 200, .25, 1), 40 * d, 40 * ruido(n, 513, 1.8, 0, 9)); ar = ruido(n, 514, 0, 90, 500); w = ruido(n, 515, 1.5, 1, 20); po = np.clip(ruido(n, 516, .1, 40, 180) - 2.1, 0, 1)
    return guarda("cal", rampa(np.clip(.55 + .13 * w + .05 * g + .02 * ar, 0, 1), "#c9b594", "#dccbad", "#e9dcc4") * (1 - .3 * po)[..., None], .0011 * g + .00022 * ar - .0016 * po + .001 * w, .93 + .02 * ar, m)
@tex(2.0)
def ladrillo(m):
    n = 1536; y, x = np.mgrid[0:n, 0:n].astype(np.float32) * m / n; R = rng(601); an, al, j = .25, .125, .0055; f = np.floor(y / al).astype(int); xx = (x + (f % 2) * an / 2) % m; c = np.floor(xx / an).astype(int); i = f * 8 + c; N = 128
    q, tr, gi = R.normal(0, 1, N), R.random(N), R.normal(0, .0016, N); bx, by = xx % an, y % al; tem = .0022 * ruido(n, 602, 1.1, 8, 120); b = np.minimum(np.minimum(bx, an - bx), np.minimum(by + gi[i], al - by - gi[i])) + tem; la = suave(j - .001, j + .0022, b)
    g, gr, w, est = ruido(n, 603, .3, 60, 600), ruido(n, 604, .9, 6, 90), ruido(n, 605, 1.5, 1, 16), np.clip(ruido(n, 606, .1, 30, 260, .5, 1) - 1.7, 0, 1); lad = rampa(np.clip(.48 + .2 * q[i] + .1 * gr + .04 * g, 0, 1), "#7a3a22", "#a3532f", "#b8683f", "#cd8658"); lad = mezcla(lad, np.broadcast_to(lin("#5d3428"), lad.shape), np.clip((tr[i] > .9) * .55 + .1 * w, 0, .8)); mo = rampa(np.clip(.5 + .16 * gr + .1 * g + .1 * w, 0, 1), "#8f8676", "#b1a898", "#c6beaf")
    return guarda("ladrillo", mezcla(mo, lad * (1 - .4 * est)[..., None], la), la * (.0075 + .0012 * q[i]) + .00035 * g + .0007 * gr - .003 * est * la, .93 - .06 * la + .02 * g, m)
@tex(3.0)
def hormigon(m):                                             # encofrado de tabla ancha: aguas, burbujas y juntas
    n = 1024; w, g, p = ruido(n, 701, 1.5, 0, 40), ruido(n, 702, .4, 30, 500), np.clip(ruido(n, 703, .05, 40, 150) - 2.35, 0, 1.2); y = np.mgrid[0:n, 0:n][0] * m / n; b = np.minimum(y % .5, .5 - y % .5); ju = 1 - suave(0, .006, b); t = (rng(704).random(6) - .5)[np.floor(y / .5).astype(int) % 6]
    return guarda("hormigon", rampa(np.clip(.5 + .13 * w + .03 * g + .14 * t, 0, 1), "#797268", "#9b948a", "#b5afa5") * (1 - .3 * p - .16 * ju)[..., None], .00012 * g - .002 * p - .0012 * ju + .0003 * w, .84 + .04 * w + .03 * g, m)
@tex(3.0)
def cuarcita(m):                                             # cuarcita clara: vetas finas que se ramifican sobre un fondo de nubes
    n = 2048; a, b, w = ruido(n, 801, 1.75, 0, 60), ruido(n, 802, 1.7, 0, 60), ruido(n, 803, 1.5, 1, 40); v1 = np.exp(-np.abs(corre(a, 90 * b, 60 * w)) * 26); v2 = np.exp(-np.abs(corre(b, 60 * w, 90 * a) - .35) * 44) * suave(-.3, 1, w); fi = np.exp(-np.abs(ruido(n, 804, 1.35, 2, 200)) * 60) * suave(.1, 1.4, a)
    c = rampa(np.clip(.62 + .16 * w, 0, 1), "#d6cfc5", "#e8e3da", "#f3f0ea"); c = mezcla(c, np.broadcast_to(lin("#a08f7a"), c.shape), np.clip(v1 * .62 * suave(-1, 1.2, w), 0, 1)); c = mezcla(c, np.broadcast_to(lin("#b9a184"), c.shape), np.clip(v2 * .5, 0, 1)); c = mezcla(c, np.broadcast_to(lin("#8f8579"), c.shape), np.clip(fi * .28, 0, 1))
    return guarda("cuarcita", c, np.zeros((n, n), np.float32) - .00002 * v1, .17 + .05 * v1 + .02 * w, m)
@tex(1.2)
def azulejo(m):
    n = 1024; y, x = np.mgrid[0:n, 0:n].astype(np.float32) * m / n; q = .3; i = (np.floor(y / q) * 4 + np.floor(x / q)).astype(int); R = rng(901); b = np.minimum(np.minimum(x % q, q - x % q), np.minimum(y % q, q - y % q)); la = suave(.0012, .0036, b); w = ruido(n, 902, 1.5, 1, 30); g = ruido(n, 903, .3, 40, 400)
    return guarda("azulejo", mezcla(np.broadcast_to(lin("#a9a295"), (n, n, 3)), rampa(np.clip(.55 + .1 * w + .16 * (R.random(16) - .5)[i] + .02 * g, 0, 1), "#c4bfb3", "#d8d4ca", "#e6e3db"), la), .0016 * la + .00012 * w, .24 + .6 * (1 - la) + .05 * w, m)
@tex(.4)
def lino(m):
    n = 1024; y, x = np.mgrid[0:n, 0:n] / n; N = 160; d1, d2 = ruido(n, 1001, .8, 4, 80, 1, .1), ruido(n, 1002, .8, 4, 80, .1, 1); a, b = np.sin((x * N + .1 * d1) * np.pi * 2), np.sin((y * N + .1 * d2) * np.pi * 2); ch = (np.floor(x * N * 2) + np.floor(y * N * 2)) % 2; h = np.where(ch > 0, np.abs(a) * (1 + .22 * d1), np.abs(b) * (1 + .22 * d2)); g = .06 * d1 + .06 * d2
    return guarda("lino", np.ones((n, n, 3), np.float32) * np.clip(.52 + .3 * h + g, 0, 1)[..., None], .00022 * h, .96 - .05 * h, m, .8)
@tex(.5)
def bucle(m):                                                # bouclé: rizos de lana de medio centímetro
    n = 1024; a = corre(ruido(n, 1101, .2, 40, 95), 16 * ruido(n, 1102, .6, 8, 60), 16 * ruido(n, 1103, .6, 8, 60)); r = 1 - np.abs(a) / 2.4; f = ruido(n, 1104, .1, 160, 500); h = np.clip(r, 0, 1) ** 1.6; return guarda("bucle", np.ones((n, n, 3), np.float32) * np.clip(.46 + .42 * h + .03 * f, 0, 1)[..., None], .0022 * h + .00012 * f, .98 - .03 * h, m, .8)
@tex(4.0)
def tierra(m):
    n = 1536; w, g, f = ruido(n, 1201, 1.5, 1, 60), ruido(n, 1202, .9, 20, 400), ruido(n, 1203, .3, 120, 900); p = np.clip(ruido(n, 1204, .1, 60, 210) - 1.55, 0, 1.4); ch = np.clip(ruido(n, 1205, .1, 24, 80) - 2.0, 0, 1.2); c = rampa(np.clip(.48 + .2 * w + .1 * g + .05 * f, 0, 1), "#4a3220", "#77563a", "#9b7853", "#b3946e"); c = mezcla(c, rampa(u(f), "#8a7f70", "#b8ad9c"), np.clip(p * 1.5 + ch * 1.6, 0, 1) * .85)
    return guarda("tierra", c, .010 * w + .0035 * g + .0006 * f + .009 * p + .02 * ch, .97 - .1 * np.clip(ch, 0, 1), m, .9)
@tex(3.0)
def prado(m):                                                # suelo entre las briznas: hierba corta, musgo y algo de tierra
    n = 1024; w, g, f = ruido(n, 1301, 1.4, 1, 40), ruido(n, 1302, .6, 20, 300, .6, 1), ruido(n, 1303, .2, 100, 500, 1, .35); c = rampa(np.clip(.45 + .13 * w + .14 * g + .13 * f, 0, 1), "#2f3a18", "#4f6028", "#6f8238", "#93a050"); c = mezcla(c, np.broadcast_to(lin("#6d5236"), c.shape), np.clip((ruido(n, 1304, 1.2, 2, 60) - 1.3) * .7, 0, .6)); return guarda("prado", c, .006 * g + .003 * f, .97, m)
@tex(2.0)
def grava(m):
    n = 1536; y, x = np.mgrid[0:n, 0:n].astype(np.float32); R = rng(1401); N = 3600; P = R.random((N, 2)) * n; img = np.zeros((n, n), np.uint8); lab = np.zeros((n, n), np.int32); alt = np.zeros((n, n), np.float32); rad = R.uniform(9, 23, N)
    for k in np.argsort(rad):                                # cada canto es una cúpula aplastada; los grandes, encima
        r, a, e = rad[k], R.uniform(0, np.pi), R.uniform(.62, 1); cx, cy = P[k]; L = int(r) + 2; yy, xx = np.mgrid[-L:L + 1, -L:L + 1]; ux, uy = np.cos(a) * xx + np.sin(a) * yy, (-np.sin(a) * xx + np.cos(a) * yy) / e; d = np.hypot(ux, uy) / r; h = np.sqrt(np.clip(1 - d ** 2.4, 0, 1)) * r * .62 + r * .15; iy, ix = (yy + int(cy)) % n, (xx + int(cx)) % n; w = (d < 1) & (h > alt[iy, ix]); alt[iy[w], ix[w]] = h[w]; lab[iy[w], ix[w]] = k + 1
    q = R.random(N + 1); g = ruido(n, 1402, .4, 60, 600); c = rampa(np.clip(q[lab] * .9 + .05 * g, 0, 1), "#8c8172", "#b5aa97", "#cfc5b2", "#a08d78", "#d8d0c1"); c *= np.where(lab == 0, .3, .55 + .45 * np.clip(alt / 9, 0, 1))[..., None]; return guarda("grava", c, alt * m / n * .8 + .0002 * g, .9, m, .8)
@tex(1.6)
def piedra(m):
    n = 1024; w, g, f = ruido(n, 1501, 1.5, 1, 40), ruido(n, 1502, .8, 12, 200), ruido(n, 1503, .2, 90, 500); p = np.clip(ruido(n, 1504, .1, 30, 130) - 2, 0, 1); return guarda("piedra", rampa(np.clip(.5 + .15 * w + .06 * g + .04 * f, 0, 1), "#8d8474", "#b0a692", "#c9c0ad") * (1 - .3 * p)[..., None], .0018 * g + .0003 * f - .003 * p + .002 * w, .9 + .03 * f, m)
@tex(1.0)
def corteza(m):
    n = 1024; d = ruido(n, 1601, 1.5, 1, 20); a = corre(ruido(n, 1602, .7, 5, 60, .22, 1), 9 * d, 0 * d); r = np.abs(a); f = ruido(n, 1603, .4, 40, 400, .3, 1); return guarda("corteza", rampa(np.clip(.15 + .38 * r + .05 * f, 0, 1), "#2b2018", "#5a4735", "#7f6a53", "#a08c73"), .012 * np.clip(r, 0, 1.6) + .0008 * f, .96, m, .8)
@tex(1.2)
def teja(m):                                                 # canto y losa de cubierta: barro cocido liso
    n = 1024; w, g = ruido(n, 1701, 1.4, 1, 40), ruido(n, 1702, .4, 40, 500); return guarda("teja", rampa(np.clip(.5 + .16 * w + .05 * g, 0, 1), "#6f3a26", "#8f5138", "#a9694c"), .0004 * w + .00012 * g, .84 + .04 * g, m)
@tex(1.0)
def metal(m):                                                # acero cepillado y lacas: rayas finísimas a lo largo
    n = 512; f = ruido(n, 1801, .2, 30, 256, .02, 1); return guarda("metal", np.ones((n, n, 3), np.float32) * (.86 + .02 * f)[..., None], .000004 * f, .5 + .08 * f, m)
@tex(1.4)
def alfombra(m):
    n = 1024; y, x = np.mgrid[0:n, 0:n] / n; N = 120; d = ruido(n, 1901, .7, 6, 90); h = np.abs(np.sin(np.pi * N * y + .4 * d)) * (.7 + .3 * np.abs(np.sin(np.pi * N * x + (np.floor(N * y) % 2) * np.pi / 2))); raya = np.abs(((x * 4) % 1) - .5) + np.abs(((y * 4) % 1) - .5); lin_ = np.exp(-((raya - .5) / .035) ** 2); c = rampa(np.clip(.5 + .15 * d, 0, 1), "#d9ccb6", "#e6dbc8", "#efe7d8"); c = mezcla(c, np.broadcast_to(lin("#a9603f"), c.shape), lin_ * .75)
    return guarda("alfombra", c * (.62 + .38 * h)[..., None], .0022 * h, .98, m, .9)
if __name__ == "__main__":
    q = sys.argv[1:] or list(T); I = []
    for k in q: f, m = T[k]; im = f(m); I.append(cv2.resize(im[:im.shape[0] // 2, :im.shape[1] // 2], (340, 340), interpolation=cv2.INTER_AREA)); cv2.putText(I[-1], k, (8, 330), 0, .7, (255, 255, 255), 2); print(k, m, [round((O / f"{k}_{s}.webp").stat().st_size / 1024) for s in "cn"], flush=True)
    I += [I[0] * 0] * (-len(I) % 5); cv2.imwrite(str(TMP / "prueba/tex.jpg"), np.vstack([np.hstack(I[i:i + 5]) for i in range(0, len(I), 5)]), [cv2.IMWRITE_JPEG_QUALITY, 88])
