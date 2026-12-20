"""Prueba de la web en escritorio y móvil: portada, elegir, las tres obras, ventana de 360°, fichas y contacto. Capturas en TMP/web. Sale con error si algo falla.
python site2.py [sinfps]   (sinfps: mientras la gráfica está renderizando, la medida de fluidez no vale)"""
import asyncio, sys
from playwright.async_api import async_playwright
from comun import *
S = TMP / "web"; S.mkdir(exist_ok=True); VIEWS = {"d": (1440, 900), "m": (390, 844)}
QUIETA = """()=>{const s=[scrollY,window.__camara(),document.querySelector('.p1').getAttribute('style'),document.querySelector('.p1__renders').getAttribute('style'),document.querySelector('.libre .paso')?.getAttribute('style')].join();window.__n=s===window.__s?(window.__n||0)+1:0;window.__s=s;
 return __n>=4&&[...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.width&&r.top<innerHeight&&r.bottom>0}).every(i=>i.complete&&i.naturalWidth)&&document.getAnimations().every(a=>a.playState!='running'||a.effect.getComputedTiming().iterations==Infinity)}"""
EN = "([s,p])=>{const e=document.querySelector(s),r=e.getBoundingClientRect();scrollTo(0,scrollY+r.top+(r.height-innerHeight)*p)}"
LISTA = "k=>document.querySelector('.libre[open]')&&!document.querySelector('.libre.pasando')&&document.querySelector('.libre [data-sala][aria-current]')?.dataset.sala!==k"
async def pagina(b, w, h, E, hash=""):
    pg = await b.new_page(viewport={"width": w, "height": h}); pg.on("pageerror", lambda e: E.append(str(e)[:250])); pg.on("console", lambda m: E.append(m.text[:200]) if m.type == "error" else None); pg.on("response", lambda r: E.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    await pg.goto(f"{URL}/{hash}", wait_until="domcontentloaded"); await pg.wait_for_function("document.body.classList.contains('is-loaded')", timeout=180000); return pg
async def prueba(b, n, w, h):
    E = []; pg = await pagina(b, w, h, E); f = 0
    async def foto(x, espera=True):
        if espera: await pg.wait_for_function(QUIETA, polling=100, timeout=40000); await pg.evaluate("Promise.all([...document.images].filter(i=>i.complete&&i.naturalWidth&&i.getClientRects().length).map(i=>i.decode().catch(()=>0))).then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))")
        await pg.screenshot(path=f"{S}/{n}-{x}.png")
    async def vista(v): await pg.wait_for_function(f"document.body.dataset.view=='{v}'", timeout=40000)
    async def ancho(x): d = await pg.evaluate("document.documentElement.scrollWidth-innerWidth"); E.extend([f"{x} desborda {d}px"] if d > 0 else [])
    await foto("a0"); await pg.click("#start"); await pg.wait_for_function("document.querySelector('.elige').classList.contains('is-in')&&scrollY>=innerHeight-1"); await foto("a1"); await ancho("inicio")
    # proyecto 01
    await pg.click(".elige .pj >> nth=0"); await vista("p1"); await pg.evaluate(EN, [".p1", .45]); await foto("p1"); await pg.click("[data-work]"); await pg.wait_for_selector("#work[open]"); await pg.keyboard.press("Escape"); await ancho("p1")
    # cocina: se entra por la puerta del final del proyecto 01 y se desmonta
    await pg.evaluate("document.querySelector('.sig').scrollIntoView()"); await foto("s1"); await pg.click(".sig .pj"); await vista("cocina"); await pg.wait_for_function("+__camara().split(',')[0]<60", timeout=20000); await foto("c0x", False); await pg.wait_for_function("document.querySelector('#cocina').classList.contains('is-full')", timeout=120000)
    for i in range(6): await pg.evaluate(f"document.querySelectorAll('#cocina [data-cap]')[{i}].click()"); await pg.wait_for_function(f"document.querySelectorAll('#cocina [data-cap]')[{i}].getAttribute('aria-current')=='step'", timeout=20000); await foto(f"c{i}")
    await pg.wait_for_function("document.querySelector('#cocina.at-fin')"); await pg.evaluate("document.querySelector('[data-pieza=sillas]').click()"); await pg.wait_for_function("document.querySelector('#sheet-img').naturalWidth"); await foto("cf"); await pg.keyboard.press("ArrowRight"); await pg.keyboard.press("Escape"); await pg.wait_for_function("document.querySelector('#sheet').hidden"); await ancho("cocina")
    # casa
    await pg.go_back(); await vista("p1"); await pg.click(".top__nav a >> nth=0"); await vista("inicio"); await foto("a5"); await pg.click(".elige .pj >> nth=2"); await vista("casa"); await pg.wait_for_function("document.querySelector('#casa-ejemplo').classList.contains('is-full')", timeout=120000); await foto("h0")
    await pg.evaluate(EN, ["#casa-ejemplo", .27]); await foto("h0x")
    for k, x in ((1, "h1"), (2, "h2")): await pg.evaluate(f"document.querySelector('.seg [data-k=\"{k}\"]').click()"); await pg.wait_for_function(f"document.querySelector('.at-planta')&&document.querySelector('.seg [data-k=\"{k}\"]').getAttribute('aria-pressed')=='true'", timeout=20000); await foto(x)
    if w > 820: await pg.hover("[data-room=salon]"); await foto("h3")
    await pg.evaluate("()=>{const i=document.querySelector('.luz input');i.value=100;i.dispatchEvent(new Event('input',{bubbles:true}))}"); await pg.mouse.move(5, 5); await foto("h4"); y = await pg.evaluate("scrollY")
    await pg.click("[data-room=salon]"); await pg.wait_for_function(LISTA, arg=None, timeout=30000); await foto("l1"); await pg.evaluate("document.querySelector('.libre [data-item=sofa]').click()"); await pg.wait_for_function("document.querySelector('.libre__pieza img').naturalWidth"); await foto("l2"); await pg.keyboard.press("Escape"); assert await pg.evaluate("!!document.querySelector('.libre[open]')&&document.querySelector('.libre__pieza').hidden"), "Escape debe cerrar solo la ficha"
    await pg.wait_for_function("!document.querySelector('.libre.pasando')"); await pg.click("[data-llena]"); await foto("l3"); await pg.evaluate("document.querySelector('.libre .paso[data-paso=cocina]').click()"); await pg.wait_for_function(LISTA, arg="salon", timeout=30000); await foto("l4"); await pg.click("[data-fuera]"); await pg.wait_for_selector(".libre", state="hidden")
    if abs(await pg.evaluate("scrollY") - y) > 2: E.append("la página se ha movido detrás de la ventana")
    await ancho("casa"); await pg.evaluate("document.querySelector('#contacto').scrollIntoView()"); await foto("e0")
    for s in (".enc__ops label >> nth=0", '[data-q="1"]', ".enc__ops label >> nth=1", '[data-q="1"]', ".enc__ops label >> nth=1", '[data-q="1"]'): await pg.click(s)
    await pg.wait_for_selector(".enc__f textarea"); await pg.click("[data-home] >> nth=1"); await vista("inicio"); await pg.evaluate("document.querySelector('#sobre-mi').scrollIntoView()"); await foto("n0"); await pg.close(); print(n, "errores", E, flush=True); return E
async def fps(b, n, w, h):   # una sola página abierta: si no, la medida no vale
    E = []
    for q in ("cocina", "casa-ejemplo"):
        pg = await pagina(b, w, h, E, "#" + q); await pg.wait_for_function(f"document.querySelector('#{q}').classList.contains('is-full')", timeout=120000); await pg.wait_for_function(QUIETA, polling=100)
        r = await pg.evaluate("""()=>new Promise(r=>{const d=[],t0=performance.now();let l=t0;function f(){const n=performance.now();d.push(n-l);l=n;scrollTo(0,(n-t0)*1.1);if(n-t0<3000)requestAnimationFrame(f);else{d.sort((a,b)=>a-b);r([d.length/(n-t0)*1000,d[Math.floor(d.length*.95)],d[d.length-1]])}}requestAnimationFrame(f)})"""); await pg.close(); print(n, q, "fps %.0f · p95 %.0f ms · máx %.0f ms" % tuple(r), flush=True)
    return E
async def main():
    async with async_playwright() as p:
        b = await launch(p, "intel" if WIN else "swiftshader"); R = await asyncio.gather(*(prueba(b, n, *v) for n, v in VIEWS.items()), return_exceptions=True); bad = [x for r in R for x in ([repr(r)[:600]] if isinstance(r, BaseException) else r)]
        if "sinfps" not in sys.argv:
            for n, v in VIEWS.items(): bad += await fps(b, n, *v)
        await b.close()
    print("FALLOS", bad) if bad else print("TODO BIEN"); sys.exit(1 if bad else 0)
asyncio.run(main())
