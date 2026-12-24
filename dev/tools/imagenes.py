"""Prepara las imágenes de los proyectos reales de Noa para la web: renders a su tamaño, recortes para las fichas y láminas.
  python dev/tools/imagenes.py [renders|mas|detalles|laminas|og|todo]      → assets/obra-real
Origen: la misma carpeta que planos.py (NOA_OBRA). Los renders de vivienda y cafetería llevan dentro la marca de imagen de OpenAI: en la web se dice con una nota."""
import sys, io
from pathlib import Path
import cv2, numpy as np, pymupdf
from PIL import Image, ImageFilter
sys.path.insert(0, str(Path(__file__).parent))
from comun import ROOT, TMP
from planos import OBRA, busca
SAL = Path(ROOT) / "assets" / "obra-real"; SAL.mkdir(exist_ok=True); PRU = TMP / "real"; PRU.mkdir(exist_ok=True)
CAF, VIV, PAT = OBRA / "ABP4 Cafeteria (1r)", OBRA / "ABP2 Habitatge Flexible", OBRA / "ABP5 Elements de jardí (1r)"
def guarda(im, n, q=88, medio=True):
    im = im.convert("RGB"); im.save(SAL / f"{n}.webp", quality=q, method=6)
    if medio: im.resize((round(im.width / 2), round(im.height / 2)), Image.LANCZOS).save(SAL / f"{n}-m.webp", quality=84, method=6)
    print(n, im.size, (SAL / f"{n}.webp").stat().st_size // 1024, "KB")
def jardin():
    d = pymupdf.open(PAT / "Renders" / "RENDERS de la proposta.pdf"); return [Image.open(io.BytesIO(d.extract_image(g.get_images()[0][0])["image"])).convert("RGB") for g in d]
def renders():
    for n, f, c in (("cafe-barra", "Render 3", None), ("cafe-detras", "Render 4", None), ("cafe-sala", "Render 1", None), ("cafe-bancos", "Render 2", None), ("cafe-fachada", "Render 6", (0, 118, 1529, 1028 - 60))):
        im = Image.open(CAF / "Renders" / f"{f}.png").convert("RGB"); guarda(im.crop(c) if c else im, n)
    for n, f in (("viv-comedor", "3_RENDER Cuina_DEF"), ("viv-cocina", "5_RENDER Cuina_DEF"), ("viv-bano", "7_RENDER Bany_DEF"), ("viv-ducha", "9_RENDER Bany_DEF")): guarda(Image.open(VIV / "Renders" / f"{f}.png"), n)
    J = jardin(); dia, noche = np.array(J[2]), np.array(J[6]); g = [cv2.createCLAHE(4, (8, 8)).apply(cv2.cvtColor(k, cv2.COLOR_RGB2GRAY)) for k in (dia, noche)]   # la misma vista de día y de noche: se casa una con otra para poder fundirlas
    s = cv2.SIFT_create(20000); (ka, da), (kb, db) = (s.detectAndCompute(k, None) for k in g); m = [a for a, b in cv2.BFMatcher().knnMatch(db, da, k=2) if a.distance < 0.78 * b.distance]
    A, ok = cv2.estimateAffinePartial2D(np.float32([kb[k.queryIdx].pt for k in m]), np.float32([ka[k.trainIdx].pt for k in m]), method=cv2.RANSAC, ransacReprojThreshold=5, maxIters=20000, confidence=0.999); print("día y noche:", int(ok.sum()), "puntos", np.round(A, 3).tolist())
    h, w = dia.shape[:2]; no = cv2.warpAffine(noche, A, (w, h), flags=cv2.INTER_CUBIC); ma = cv2.warpAffine(np.full((h, w), 255, np.uint8), A, (w, h)); y0, x0, y1, x1 = 0, 0, h, w
    while (ma[y0:y1, x0:x1] < 250).any():     # recorte común
        l = [(ma[y0, x0:x1] < 250).mean(), (ma[y1 - 1, x0:x1] < 250).mean(), (ma[y0:y1, x0] < 250).mean(), (ma[y0:y1, x1 - 1] < 250).mean()]; k = int(np.argmax(l)); y0 += k == 0; y1 -= k == 1; x0 += k == 2; x1 -= k == 3
    print("recorte", x0, y0, x1, y1); cv2.imencode(".jpg", cv2.cvtColor(cv2.addWeighted(dia, .5, no, .5, 0)[y0:y1, x0:x1], cv2.COLOR_RGB2BGR))[1].tofile(str(PRU / "dn.jpg"))
    c = (x0, y0, x1, y1); a = lambda im: im.resize((1920, round(im.height * 1920 / im.width)), Image.LANCZOS) if im.width > 1920 else im      # 1920 px bastan para el marco más grande
    guarda(a(Image.fromarray(dia).crop(c)), "patio-dia", 82); guarda(a(Image.fromarray(no).crop(c)), "patio-noche", 82)
    for n, i in (("patio-pergola", 0), ("patio-mesas", 1), ("patio-banco", 3), ("patio-camino", 4), ("patio-luces", 5)): guarda(a(J[i]), n, 82)
def mas():
    """los renders que llegaron con el resto del Drive: el salón entra en el recorrido y los demás, en la galería. Todos llevan la marca de IA"""
    for f, n in (("ABP2 Habitatge Flexible/Renders/1_RENDER Sala d'estar_DEF.png", "viv-sala"), ("ABP2 Habitatge Flexible/Renders/2_RENDER Cuina 1_DEF.png", "viv-mesa"), ("ABP2 Habitatge Flexible/Renders/4_RENDER Cuina_DEF.png", "viv-isla"), ("ABP2 Habitatge Flexible/Renders/6_RENDER Bany_DEF.png", "viv-ducha-frente"), ("ABP2 Habitatge Flexible/Renders/8_RENDER Bany_DEF.png", "viv-bano-mueble"), ("ABP4 Cafeteria (1r)/Renders/Render 5.png", "cafe-mesa"), ("ABP4 Cafeteria (1r)/Renders/Render 7.png", "cafe-ventana")):
        im = Image.open(busca(f)).convert("RGB"); guarda(im, n); im.resize((240, round(im.height * 240 / im.width)), Image.LANCZOS).save(SAL / f"{n}-p.webp", quality=82, method=6)
DET = {   # recortes 4:5 de los renders, en píxeles del original
    "cafe-d-barra": ("c3", 860, 170, 640), "cafe-d-banco": ("c2", 960, 320, 560), "cafe-d-mesa": ("c1", 976, 480, 480), "cafe-d-taburete": ("c2", 330, 420, 480), "cafe-d-ladrillo": ("c1", 1010, 150, 440), "cafe-d-verde": ("c2", 560, 130, 430),
    "viv-d-frente": ("v5", 760, 110, 520), "viv-d-mesa": ("v5", 420, 440, 470), "viv-d-lavabo": ("v7", 0, 420, 505), "viv-d-ducha": ("v9", 600, 20, 840), "viv-d-banco": ("v9", 0, 470, 490), "viv-d-estante": ("v7", 640, 180, 580),
    "patio-d-pergola": ("p1", 100, 350, 990), "patio-d-mesa": ("p2", 380, 330, 478), "patio-d-banco": ("p4", 1250, 560, 980), "patio-d-camino": ("p5", 0, 500, 960), "patio-d-jardinera": ("p1", 1500, 650, 920), "patio-d-farola": ("p4", 2040, 330, 510)}
def detalles():
    J = jardin(); F = {**{f"c{i}": CAF / "Renders" / f"Render {i}.png" for i in (1, 2, 3)}, "v5": VIV / "Renders" / "5_RENDER Cuina_DEF.png", "v7": VIV / "Renders" / "7_RENDER Bany_DEF.png", "v9": VIV / "Renders" / "9_RENDER Bany_DEF.png"}
    for n, (f, x, y, w) in DET.items(): im = J[int(f[1]) - 1] if f[0] == "p" else Image.open(F[f]).convert("RGB"); im = im.crop((x, y, x + w, min(im.height, y + round(w * 1.25)))); im = im.resize((900, round(im.height * 900 / im.width)), Image.LANCZOS) if im.width > 900 else im; guarda(im, n, 86, False)
LAM = {   # láminas: solo el dibujo, sin el cajetín (en los trabajos en equipo lleva los nombres de sus compañeras)
    "lam-obra-nueva": (VIV / "Planols/enderroc.pdf", (278, 212, 726, 682), 3), "lam-replanteo": (VIV / "Planols/04_Replanteig.pdf", (396, 54, 1376, 1070), 1), "lam-iluminacion": (VIV / "Planols/06_Iluminació.pdf", (76, 160, 1500, 1062), 2), "lam-bano": (VIV / "Planols/02_Seccion1.pdf", (56, 44, 1170, 636), 1)}
def laminas():
    for n, f in (("lam-planta-a102", "p1-planta-limpia.png"), ("lam-materiales-a104", "p1-materiales.jpg")):      # llegaron como imagen, a su tamaño
        im = Image.open(Path(ROOT) / "dev" / "originales" / f).convert("RGB"); [k.save(SAL / f"{n}{s}.webp", quality=90, method=6) for s, k in (("", im), ("-m", im), ("-p", im.resize((240, round(im.height * 240 / im.width)), Image.LANCZOS)))]
    for n, (f, c, gr) in LAM.items():
        g = pymupdf.open(f)[0]; z = 2800 / max(c[2] - c[0], (c[3] - c[1]) * 1.2); p = g.get_pixmap(matrix=pymupdf.Matrix(z, z), clip=pymupdf.Rect(*c)); im = Image.frombytes("RGB", (p.width, p.height), p.samples)
        if gr > 2: im = im.filter(ImageFilter.MinFilter(gr))
        if n == "lam-iluminacion": im.paste((255, 255, 255), (int(im.width * .975), int(im.height * .9), im.width, im.height)); im = im.point(lambda v: int(255 * (v / 255) ** 2.2))   # los muebles van en gris muy claro
        im.save(SAL / f"{n}.webp", quality=82, method=6); fu = im.filter(ImageFilter.MinFilter(3)); [fu.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(SAL / f"{n}-{s}.webp", quality=82, method=6) for s, w in (("p", 240), ("m", 1100))]; print(n, im.size, (SAL / f"{n}.webp").stat().st_size // 1024, "KB")
def og():
    im = Image.open(CAF / "Renders" / "Render 3.png").convert("RGB"); w = 1538; h = round(w * 630 / 1200); im.crop((0, 120, w, 120 + h)).resize((1200, 630), Image.LANCZOS).save(Path(ROOT) / "assets" / "og.jpg", quality=86); print("og")

if __name__ == "__main__":
    q = sys.argv[1] if len(sys.argv) > 1 else "todo"
    for n in ("renders", "mas", "detalles", "laminas", "og"):
        if q in (n, "todo") and n in globals(): globals()[n]()
