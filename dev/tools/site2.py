"""Prueba de la web en escritorio y móvil: portada, elegir, los tres proyectos (portada, recorrido, detalles y fichas), ventana de 360° y contacto. Capturas en TMP/web. Sale con error si algo falla.
python site2.py [sinfps] [d|m]   (sinfps: mientras la gráfica está renderizando, la medida de fluidez no vale)"""
import asyncio, sys
from playwright.async_api import async_playwright
from comun import *
S = TMP / "web"; S.mkdir(exist_ok=True); VIEWS = {"d": (1440, 900), "m": (390, 844)}
if set(sys.argv) & set(VIEWS): VIEWS = {k: v for k, v in VIEWS.items() if k in sys.argv}   # python site2.py sinfps d → solo escritorio
QUIETA = """()=>{const s=[scrollY,window.__camara(),document.querySelector('.p1').getAttribute('style'),document.querySelector('.p1__renders').getAttribute('style'),document.querySelector('.libre .paso')?.getAttribute('style')].join();window.__n=s===window.__s?(window.__n||0)+1:0;window.__s=s;
 return __n>=4&&[...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.width&&r.top<innerHeight&&r.bottom>0}).every(i=>i.complete&&i.naturalWidth)&&document.getAnimations().every(a=>a.playState!='running'||a.effect.getComputedTiming().iterations==Infinity)}"""
EN = "([s,p])=>{const e=document.querySelector(s),r=e.getBoundingClientRect();scrollTo(0,scrollY+r.top+(r.height-innerHeight)*p)}"
LISTA = "k=>document.querySelector('.libre[open]')&&!document.querySelector('.libre.pasando')&&document.querySelector('.libre [data-sala][aria-current]')?.dataset.sala!==k"
ULT = {}
async def pagina(b, w, h, E, hash=""):
    pg = await b.new_page(viewport={"width": w, "height": h}); pg.on("pageerror", lambda e: E.append(str(e)[:250])); pg.on("console", lambda m: E.append(m.text[:200]) if m.type == "error" else None); pg.on("response", lambda r: E.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    await pg.goto(f"{URL}/{hash}", wait_until="domcontentloaded"); await pg.wait_for_function("document.body.classList.contains('is-loaded')", timeout=180000); return pg
async def prueba(b, n, w, h):
    E = []; pg = await pagina(b, w, h, E); f = 0
    async def foto(x, espera=True):
        ULT[n] = x                                   # si algo se atasca, el fallo dice en qué paso iba
        if espera: await pg.wait_for_function(QUIETA, polling=100, timeout=40000); await pg.evaluate("Promise.all([...document.images].filter(i=>i.complete&&i.naturalWidth&&i.getClientRects().length).map(i=>i.decode().catch(()=>0))).then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))")
        await pg.screenshot(path=f"{S}/{n}-{x}.png")
    async def vista(v): await pg.wait_for_function(f"document.body.dataset.view=='{v}'", timeout=40000)
    async def ancho(x): d = await pg.evaluate("document.documentElement.scrollWidth-innerWidth"); E.extend([f"{x} desborda {d}px"] if d > 0 else [])
    await foto("a0"); await pg.click("#start"); await pg.wait_for_function("document.querySelector('.elige').classList.contains('is-in')&&scrollY>=innerHeight-1"); await foto("a1"); await ancho("inicio")
    # proyecto 01: portada con ficha, recorrido, detalles
    await pg.click(".elige .pj >> nth=0"); await vista("p1"); await foto("p0")
    if not await pg.evaluate("!document.querySelector('.top__miga').hidden&&document.querySelector('.top__miga b').textContent.length>3"): E.append("falta la miga de pan")
    await pg.click(".ph[data-v=p1] [data-baja]"); await pg.wait_for_function("Math.abs(document.querySelector('#proyecto-1-recorrido').getBoundingClientRect().top)<3", timeout=20000); await pg.wait_for_timeout(500)   # que acabe el deslizamiento
    await pg.evaluate(EN, [".p1", .45]); await foto("p1"); await pg.click("[data-work]"); await pg.wait_for_selector("#work[open]"); await pg.keyboard.press("Escape"); await ancho("p1")
    await pg.evaluate("document.querySelector('.det[data-det=p1]').scrollIntoView()"); await foto("p1d"); await pg.click(".det[data-det=p1] [data-ficha] >> nth=2"); await pg.wait_for_function("document.querySelector('#sheet-img').naturalWidth&&!document.querySelector('#sheet-ir').hidden"); await foto("p1f"); await pg.keyboard.press("Escape"); await pg.wait_for_function("document.querySelector('#sheet').hidden")
    # cocina: se entra por la puerta del final del proyecto 01; la obra, fase a fase, con la cámara quieta
    await pg.evaluate("document.querySelector('.sig').scrollIntoView()"); await foto("s1"); await pg.click(".sig .pj"); await vista("cocina"); await foto("c0x"); await pg.wait_for_function("document.querySelector('#cocina-recorrido').classList.contains('is-full')", timeout=120000)
    for i in range(8): await pg.evaluate(f"document.querySelectorAll('#cocina-recorrido [data-paso]')[{i}].click()"); await pg.wait_for_function(f"document.querySelectorAll('#cocina-recorrido [data-paso]')[{i}].getAttribute('aria-current')=='step'&&Math.abs(parseFloat(window.__camara())-{i})<0.02&&document.querySelector('#cocina-recorrido').getBoundingClientRect().top<=1", timeout=20000); await foto(f"c{i}")   # que la escena haya llegado a la fase
    for x, p in (("m1", 0.72 / 9.65), ("m3", 2.95 / 9.65), ("m4", 4.4 / 9.65), ("m5", 6.42 / 9.65)): await pg.evaluate(EN, ["#cocina-recorrido", p]); await foto(f"c{x}")   # a mitad de transición
    await pg.evaluate(EN, ["#cocina-recorrido", 9.3 / 9.65]); await pg.wait_for_function("document.querySelector('#cocina-recorrido.at-fin')"); await pg.evaluate("document.querySelector('[data-pieza=sillas]').click()"); await pg.wait_for_function("document.querySelector('#sheet-img').naturalWidth"); await foto("cf"); await pg.keyboard.press("ArrowRight"); await pg.keyboard.press("Escape"); await pg.wait_for_function("document.querySelector('#sheet').hidden"); await ancho("cocina")
    await pg.evaluate("document.querySelector('.det[data-det=cocina]').scrollIntoView()"); await foto("cd"); await pg.click(".det[data-det=cocina] [data-ficha] >> nth=0"); await pg.wait_for_function("document.querySelector('#sheet-img').naturalWidth"); await foto("cdf"); await pg.click("#sheet-ir"); await pg.wait_for_function("document.querySelector('#sheet').hidden&&document.querySelector('#cocina-recorrido.at-fin')", timeout=20000)
    # casa
    await pg.go_back(); await vista("p1"); await pg.click(".top__nav a >> nth=0"); await vista("inicio"); await foto("a5"); await pg.click(".elige .pj >> nth=2"); await vista("casa"); await foto("h0"); await pg.wait_for_function("document.querySelector('#casa-ejemplo-recorrido').classList.contains('is-full')", timeout=120000)
    for i in range(8): await pg.evaluate(f"document.querySelectorAll('.cine--casa [data-paso]')[{i}].click()"); await pg.wait_for_function(f"document.querySelectorAll('.cine--casa [data-paso]')[{i}].getAttribute('aria-current')=='step'&&Math.abs(parseFloat(window.__camara())-{i})<0.02&&document.querySelector('.cine--casa').getBoundingClientRect().top<=1", timeout=20000); await foto(f"k{i}")   # la obra
    for x, p in (("m1", .8 / 14.3), ("m3", 2.9 / 14.3), ("m4", 4.5 / 14.3), ("m5", 5.45 / 14.3), ("m7", 8.2 / 14.3)): await pg.evaluate(EN, [".cine--casa", p]); await foto(f"k{x}")
    await pg.evaluate(EN, [".cine--casa", 10.4 / 14.3]); await foto("h0x")
    for k, x in ((8, "h1"), (9, "h2")): await pg.evaluate(f"document.querySelector('.cine--casa [data-paso=\"{k}\"]').click()"); await pg.wait_for_function(f"document.querySelector('.at-planta')&&document.querySelector('.cine--casa [data-paso=\"{k}\"]').getAttribute('aria-current')=='step'", timeout=20000); await foto(x)
    if w > 820: await pg.hover("[data-room=salon]"); await foto("h3")
    await pg.evaluate("()=>{const i=document.querySelector('.luz input');i.value=100;i.dispatchEvent(new Event('input',{bubbles:true}))}"); await pg.mouse.move(5, 5); await foto("h4"); y = await pg.evaluate("scrollY")
    await pg.click("[data-room=salon]"); await pg.wait_for_function(LISTA, arg=None, timeout=30000); await foto("l1"); await pg.evaluate("document.querySelector('.libre [data-item=sofa]').click()"); await pg.wait_for_function("document.querySelector('.libre__pieza img').naturalWidth"); await foto("l2"); await pg.keyboard.press("Escape"); assert await pg.evaluate("!!document.querySelector('.libre[open]')&&document.querySelector('.libre__pieza').hidden"), "Escape debe cerrar solo la ficha"
    await pg.wait_for_function("!document.querySelector('.libre.pasando')"); await pg.click("[data-llena]"); await foto("l3"); await pg.evaluate("document.querySelector('.libre .paso[data-paso=cocina]').click()"); await pg.wait_for_function(LISTA, arg="salon", timeout=30000); await foto("l4"); await pg.click("[data-fuera]"); await pg.wait_for_selector(".libre", state="hidden")
    if abs(await pg.evaluate("scrollY") - y) > 2: E.append("la página se ha movido detrás de la ventana")
    await pg.evaluate("document.querySelector('.det[data-det=casa]').scrollIntoView()"); await foto("hd"); await pg.click(".det[data-det=casa] [data-ficha=sofa]"); await pg.wait_for_function("document.querySelector('#sheet-img').naturalWidth"); await foto("hdf"); await pg.click("#sheet-ir"); await pg.wait_for_function(LISTA, arg=None, timeout=30000); await pg.click("[data-fuera]"); await pg.wait_for_selector(".libre", state="hidden")
    await ancho("casa"); await pg.evaluate("document.querySelector('#contacto').scrollIntoView()"); await foto("e0")
    for s in (".enc__ops label >> nth=0", '[data-q="1"]', ".enc__ops label >> nth=1", '[data-q="1"]', ".enc__ops label >> nth=1", '[data-q="1"]'): await pg.click(s)
    await pg.wait_for_selector(".enc__f textarea"); await pg.click("[data-home] >> nth=1"); await vista("inicio"); await pg.evaluate("document.querySelector('#sobre-mi').scrollIntoView()"); await foto("n0"); await pg.close(); print(n, "errores", E, flush=True); return E
async def fps(b, n, w, h):   # una sola página abierta: si no, la medida no vale
    E = []
    for q in ("cocina-recorrido", "casa-ejemplo-recorrido"):
        pg = await pagina(b, w, h, E, "#" + q); await pg.wait_for_function(f"document.querySelector('#{q}').classList.contains('is-full')", timeout=120000); await pg.wait_for_function(QUIETA, polling=100)
        r = await pg.evaluate("""()=>new Promise(r=>{const d=[],t0=performance.now(),y0=scrollY;let l=t0;function f(){const n=performance.now();d.push(n-l);l=n;scrollTo(0,y0+(n-t0)*1.1);if(n-t0<3000)requestAnimationFrame(f);else{d.sort((a,b)=>a-b);r([d.length/(n-t0)*1000,d[Math.floor(d.length*.95)],d[d.length-1]])}}requestAnimationFrame(f)})"""); await pg.close(); print(n, q, "fps %.0f · p95 %.0f ms · máx %.0f ms" % tuple(r), flush=True)
    return E
async def main():
    async with async_playwright() as p:
        b = await launch(p, "intel" if WIN else "swiftshader"); R = await asyncio.gather(*(prueba(b, n, *v) for n, v in VIEWS.items()), return_exceptions=True); bad = [x for n, r in zip(VIEWS, R) for x in ([f"{n} tras '{ULT.get(n)}': {repr(r)[:500]}"] if isinstance(r, BaseException) else r)]
        if "sinfps" not in sys.argv:
            for n, v in VIEWS.items(): bad += await fps(b, n, *v)
        await b.close()
    print("FALLOS", bad) if bad else print("TODO BIEN"); sys.exit(1 if bad else 0)
asyncio.run(main())
