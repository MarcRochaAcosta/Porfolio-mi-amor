"""Prueba de la web: portada, elegir, los cuatro proyectos (portada, cada paso, detalles, ficha, láminas y siguiente), atrás y adelante. Capturas en TMP/web4.
No hace falta servidor: el navegador de pruebas recibe los archivos directamente del disco (con NOA_URL=https://… prueba la web publicada).
  python dev/tools/web.py [d g m] [cafe viv patio cocina] [fps]     d escritorio 1440 · g la pantalla de Marc (2048×1080 a 125 %) · m móvil"""
import asyncio, mimetypes, sys
from urllib.parse import unquote, urlparse
from playwright.async_api import async_playwright
from comun import *
URL = os.environ.get("NOA_URL", "http://noa.test"); TIPOS = {".js": "text/javascript", ".webp": "image/webp", ".json": "application/json", ".svg": "image/svg+xml"}
async def disco(route):
    f = Path(ROOT) / (unquote(urlparse(route.request.url).path).lstrip("/") or "index.html")
    if f.is_file(): await route.fulfill(body=f.read_bytes(), content_type=TIPOS.get(f.suffix) or mimetypes.guess_type(f.name)[0] or "application/octet-stream")
    else: await route.fulfill(status=404, body="")
S = TMP / "web4"; S.mkdir(exist_ok=True); VIEWS = {"d": dict(viewport={"width": 1440, "height": 900}), "g": dict(viewport={"width": 2048, "height": 1080}, device_scale_factor=1.25), "m": dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)}
PR = {"cafe": ("#cafeteria", 10, 22), "viv": ("#vivienda", 11, 31), "patio": ("#patio", 10, 10), "cocina": ("#cocina", 8, 8)}
VI = [v for v in VIEWS if v in sys.argv] or ["d", "m"]; QU = [k for k in PR if k in sys.argv] or list(PR)
async def abre(b, v, E, hash=""):
    c = await b.new_context(**VIEWS[v]); await c.route("http://noa.test/**", disco); pg = await c.new_page(); pg.on("pageerror", lambda e: E.append(str(e)[:300])); pg.on("console", lambda m: E.append(m.text[:300]) if m.type in ("error",) else None); pg.on("response", lambda r: E.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    await pg.goto(f"{URL}/{hash}", wait_until="domcontentloaded"); await pg.wait_for_function("document.body.classList.contains('is-loaded')", timeout=60000); return pg
async def ancho(pg, E, x): d = await pg.evaluate("document.documentElement.scrollWidth-innerWidth"); E.extend([f"{x} desborda {d}px"] if d > 0 else [])
async def paso(pg, sel, i): await pg.evaluate(f"document.querySelectorAll('{sel} [data-paso]')[{i}].click()"); await pg.wait_for_function(f"Math.abs(parseFloat(window.__camara())-{i})<.02&&document.querySelector('{sel}').getBoundingClientRect().top<=1", timeout=30000); await pg.wait_for_timeout(750)
async def prueba(b, v):
    E = []; pg = await abre(b, v, E); foto = lambda x: pg.screenshot(path=f"{S}/{v}-{x}.png")
    await pg.wait_for_timeout(1800); await foto("a0"); await pg.click("#start"); await pg.wait_for_function("document.querySelector('.elige').classList.contains('is-in')&&scrollY>=innerHeight-1"); await pg.wait_for_timeout(1800); await foto("a1"); await ancho(pg, E, "inicio")
    for k in QU:
        h, n, lam = PR[k]; i = list(PR).index(k); await pg.click(f".elige .pj >> nth={i}"); await pg.wait_for_timeout(450); await foto(f"{k}-vuelo"); await pg.wait_for_function(f"document.body.dataset.view=='{k}'&&!document.querySelector('.vuelo')", timeout=20000); await pg.wait_for_timeout(1300); await foto(f"{k}-0"); await ancho(pg, E, k)
        s = f"{h}-recorrido"; await pg.wait_for_function(f"document.querySelector('{s}').classList.contains('is-full')", timeout=60000)
        for j in range(n): await paso(pg, s, j); await foto(f"{k}-{j + 1}")
        await pg.evaluate(f"document.querySelector('.det[data-det={k}]').scrollIntoView()"); await pg.wait_for_timeout(1700); await foto(f"{k}-d"); await pg.click(f".det[data-det={k}] [data-ficha] >> nth=1"); await pg.wait_for_timeout(1300); await foto(f"{k}-f"); await pg.keyboard.press("ArrowRight"); await pg.go_back(); await pg.wait_for_function("document.querySelector('#sheet').hidden")
        await pg.evaluate(f"document.querySelector('.tec[data-tec={k}]').scrollIntoView()"); await pg.wait_for_timeout(1700); await foto(f"{k}-t"); await pg.evaluate("[...document.images].forEach(i=>i.loading='eager')"); await pg.wait_for_timeout(900); await pg.locator(f'.tec[data-tec={k}]').screenshot(path=f"{S}/{v}-{k}-tt.png")
        if lam:
            await pg.evaluate(f"document.querySelector('.lam[data-lam={k}]').scrollIntoView()"); await pg.wait_for_timeout(1700); await foto(f"{k}-l"); await pg.evaluate("[...document.images].forEach(i=>i.loading='eager')"); await pg.wait_for_function(f"[...document.querySelectorAll('.lam[data-lam={k}] img')].every(i=>i.complete&&i.naturalWidth)", timeout=30000); await pg.wait_for_timeout(1500); await pg.locator(f'.lam[data-lam={k}]').screenshot(path=f"{S}/{v}-{k}-ll.png"); await pg.click(f".lam[data-lam={k}] [data-lamina] >> nth=0"); await pg.wait_for_selector("#work[open]"); await pg.wait_for_timeout(700); await foto(f"{k}-l1"); im = await pg.evaluate("(()=>{const r=document.querySelector('#work-img').getBoundingClientRect();return [r.left+r.width*.3,r.top+r.height*.4,document.querySelector('#work-thumbs').children.length]})()")
            if im[2] != lam: E.append(f"{k}: láminas {im[2]}")
            await pg.mouse.click(im[0], im[1]); await pg.wait_for_function("document.querySelector('.work.lupa')"); await pg.wait_for_timeout(600); await foto(f"{k}-l2"); await pg.keyboard.press("Escape"); await pg.wait_for_function("!document.querySelector('#work').open")
        await pg.evaluate("document.querySelector('.sig').scrollIntoView()"); await pg.wait_for_timeout(500); await foto(f"{k}-s"); y = await pg.evaluate("scrollY"); await pg.click(".sig .pj"); sg = list(PR)[(i + 1) % 4]; await pg.wait_for_function(f"document.body.dataset.view=='{sg}'&&!document.querySelector('.vuelo')", timeout=20000); await pg.wait_for_timeout(200); await pg.go_back(); await pg.wait_for_function(f"document.body.dataset.view=='{k}'"); await pg.wait_for_timeout(300)
        if abs(await pg.evaluate("scrollY") - y) > 3: E.append(f"{k}: atrás no vuelve a la altura")
        await pg.evaluate("scrollTo(0,0)"); await pg.wait_for_timeout(200); await pg.click(".top__miga"); await pg.wait_for_function("document.body.dataset.view=='inicio'&&!document.querySelector('.vuelo')", timeout=20000); await pg.wait_for_timeout(500)
    await pg.evaluate("document.querySelector('#sobre-mi').scrollIntoView()"); await pg.wait_for_timeout(600); await foto("n0"); await ancho(pg, E, "sobre mí"); await pg.close(); print(v, "errores", E, flush=True); return E
async def fps(b, v):
    for k in QU:
        E = []; pg = await abre(b, v, E, PR[k][0]); s = f"{PR[k][0]}-recorrido"; await pg.wait_for_function(f"document.querySelector('{s}').classList.contains('is-full')", timeout=60000); await pg.evaluate(f"scrollTo(0,document.querySelector('{s}').offsetTop)"); await pg.wait_for_timeout(3500)
        r = await pg.evaluate("""()=>new Promise(r=>{const d=[],t0=performance.now(),y0=scrollY;let l=t0;function f(){const n=performance.now();d.push(n-l);l=n;scrollTo(0,y0+(n-t0)*1.1);if(n-t0<7000)requestAnimationFrame(f);else{d.sort((a,b)=>a-b);r([d.length/(n-t0)*1000,d[Math.floor(d.length*.95)],d[d.length-1]])}}requestAnimationFrame(f)})"""); await pg.close(); print(v, k, "fps %.0f · p95 %.0f ms · máx %.0f ms" % tuple(r), E, flush=True)
async def main():
    async with async_playwright() as p:
        b = await launch(p, "intel" if WIN else "swiftshader"); bad = []
        for v in VI:
            if "fps" in sys.argv: await fps(b, v)
            else:
                try: bad += await prueba(b, v)
                except Exception as e: bad.append(f"{v}: {str(e)[:600]}")
        await b.close()
    print("FALLOS", bad) if bad else print("TODO BIEN"); sys.exit(1 if bad else 0)
if __name__ == "__main__": asyncio.run(main())
