"""Prueba de la web: paradas, ficha, secciones y fluidez en escritorio y móvil. Capturas en TMP. Sale con error si algo falla."""
import asyncio, sys
from playwright.async_api import async_playwright
from comun import *
VIEWS = {"d": (1440, 900), "m": (390, 844)}
STILL = """()=>{const s=scrollY+":"+window.__camara();window.__n=s===window.__s?(window.__n||0)+1:0;window.__s=s;
 return __n>=4&&document.getAnimations().every(a=>a.playState!="running"||a.effect.getComputedTiming().iterations==Infinity)}"""
async def falta(route):   # PROVISIONAL=carpeta: lo que aún no está renderizado se sustituye por una imagen de prueba
    r = route.request.url.split("/assets/")[1].split("?")[0].replace("recorrido/v/", "v/").replace("recorrido/", "h/"); f = TMP / "out" / r
    if not f.exists():
        k = 4 if "/o" in r else 6 if "maqueta" in r and "night" not in r else 7 if "maqueta" in r else 1 if "cocina" in r else 2 if "entrada" in r else 3 if "terraza" in r else 0; f = Path(os.environ["PROVISIONAL"]) / f"b{k}.webp"
    await route.fulfill(path=str(f))
async def still(pg): await pg.wait_for_function(STILL, polling=100, timeout=20000)
async def open_page(b, w, h, errs, hash="#casa-ejemplo"):
    pg = await b.new_page(viewport={"width": w, "height": h})
    pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.on("console", lambda m: errs.append(m.text[:150]) if m.type == "error" else None)
    pg.on("response", lambda r: errs.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    if os.environ.get("PROVISIONAL"): await pg.route("**/assets/*/**/*.webp*", falta); await pg.route("**/assets/*/*.webp*", falta)
    await pg.goto(f"{URL}/{hash}", wait_until="domcontentloaded"); await pg.wait_for_function(f"document.body.classList.contains('{"is-full" if hash else "is-loaded"}')", timeout=180000); return pg
async def go(pg, k):
    await pg.evaluate(f"document.querySelectorAll('#steps button')[{k}].click()")
    await pg.wait_for_function(f"document.querySelectorAll('#steps button')[{k}].getAttribute('aria-current')=='step'", timeout=15000)
async def quieta(pg): await pg.wait_for_function("()=>{const y=[scrollY,...[...document.querySelectorAll('.p1,.obra')].map(e=>e.getAttribute('style')),document.querySelector('.obra__film .wipe')?.style.cssText].join();window.__q=y===window.__y?(window.__q||0)+1:0;window.__y=y;return __q>=4&&[...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0&&r.width}).every(i=>i.complete&&i.naturalWidth)&&document.getAnimations().every(a=>a.playState!='running'||a.effect.getComputedTiming().iterations==Infinity)}", polling=100, timeout=30000)
async def secciones(pg, n, errs):   # lo que hay después del recorrido
    fijo = "([s,p])=>{const e=document.querySelector(s),r=e.getBoundingClientRect();scrollTo(0,scrollY+r.top+(r.height-innerHeight)*p)}"
    async def foto(x): await quieta(pg); await pg.evaluate("Promise.all([...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0&&i.naturalWidth}).map(i=>i.decode().catch(()=>{}))).then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))"); await pg.screenshot(path=f"{TMP}/{x}_{n}.png")
    for i, p in enumerate((0, .25, .34, .5, .84, 1)): await pg.evaluate(fijo, [".obra", p]); await foto(f"o{i}")
    async def ver(q): await pg.evaluate("q=>document.querySelector(q).scrollIntoView({block:'center'})", q)
    await ver(".maq__stage"); await foto("m0")
    await pg.evaluate("()=>{const i=document.querySelector('.luz input');i.value=100;i.dispatchEvent(new Event('input',{bubbles:true}))}"); await foto("m1")
    await pg.click("[data-lv=u]"); await pg.wait_for_function("!document.querySelector('.swap-lv')&&document.querySelector('.maq__imgs img').src.includes('u-day')"); await foto("m2")
    y = await pg.evaluate("scrollY"); await pg.click(".dot >> nth=0"); lista = "k=>document.querySelector('.libre[open]')&&!document.querySelector('.libre.pasando')&&document.querySelector('.libre [data-sala][aria-current]')?.dataset.sala!==k"
    await pg.wait_for_function(lista, arg=None, timeout=30000); await pg.wait_for_timeout(1300); await pg.screenshot(path=f"{TMP}/m3_{n}.png")
    de = await pg.evaluate("document.querySelector('.libre [data-sala][aria-current]').dataset.sala"); await pg.evaluate("document.querySelector('.libre .paso').click()"); await pg.wait_for_function(lista, arg=de, timeout=30000); await pg.wait_for_timeout(1500); await pg.screenshot(path=f"{TMP}/m4_{n}.png")
    await pg.keyboard.press("Escape"); await pg.wait_for_selector(".libre", state="hidden"); errs += ["la página se ha movido detrás de la casa por libre"] if abs(await pg.evaluate("scrollY") - y) > 2 else []
    await ver(".coc"); await foto("c0"); await pg.click("[data-acab=oscuro]"); await pg.wait_for_function("document.querySelectorAll('.coc__img img').length==1&&document.querySelector('.coc__img img').src.includes('oscuro')"); await foto("c1")
    await ver("#contacto"); await foto("e0")
    await pg.click(".enc__ops label >> nth=0"); await pg.click('[data-q="1"]'); await pg.click(".enc__ops label >> nth=1"); await pg.click('[data-q="1"]'); await pg.click(".enc__ops label >> nth=1"); await pg.click('[data-q="1"]'); await pg.wait_for_selector(".enc__f textarea"); await foto("e1")
    ancho = await pg.evaluate("document.documentElement.scrollWidth-innerWidth"); errs += [f"desborda {ancho}px a lo ancho"] if ancho > 0 else []
async def proyectos(b, n, w, h, errs):   # portada → elegir → proyecto 01 → siguiente → atrás
    pg = await open_page(b, w, h, errs, ""); fijo = "([s,p])=>{const e=document.querySelector(s),r=e.getBoundingClientRect();scrollTo(0,scrollY+r.top+(r.height-innerHeight)*p)}"
    async def foto(x): await quieta(pg); await pg.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))"); await pg.screenshot(path=f"{TMP}/{x}_{n}.png")
    await foto("a0"); await pg.click("#start"); await pg.wait_for_function("document.querySelector('.elige').classList.contains('is-in')&&scrollY>=innerHeight-1"); await foto("a1")
    if w > 800: await pg.hover(".elige .pj >> nth=1"); await pg.wait_for_timeout(1100); await pg.screenshot(path=f"{TMP}/a2_{n}.png")
    await pg.click(".elige .pj >> nth=0"); await pg.wait_for_timeout(600); await pg.screenshot(path=f"{TMP}/a3_{n}.png")
    await pg.wait_for_function("document.body.dataset.view=='p1'"); await pg.screenshot(path=f"{TMP}/a4_{n}.png"); await pg.wait_for_timeout(1800)
    for i, p in enumerate((0, .24, .45, .7, 1)): await pg.evaluate(fijo, [".p1", p]); await foto(f"t{i}")
    await pg.evaluate(fijo, [".p1", .45]); await quieta(pg); await pg.click("[data-work]"); await pg.wait_for_selector("#work[open]"); await foto("w"); await pg.keyboard.press("Escape"); await pg.wait_for_selector("#work", state="hidden")
    await pg.evaluate("document.querySelector('.mats').scrollIntoView({block:'center'})"); await foto("k"); await pg.evaluate("document.querySelector('.sig').scrollIntoView()"); await foto("s")
    await pg.click(".sig .pj"); await pg.wait_for_function("document.body.dataset.view=='casa'&&document.querySelector('#stopcard.on')", timeout=40000)
    await pg.go_back(); await pg.wait_for_function("document.body.dataset.view=='p1'")
    await pg.click(".top__nav a >> nth=0"); await pg.wait_for_function("document.body.dataset.view=='inicio'&&location.hash=='#proyectos'"); await pg.wait_for_timeout(1300); await foto("a5")
    await pg.click(".elige .pj >> nth=1"); await pg.wait_for_function("document.body.dataset.view=='casa'", timeout=40000)
    await pg.go_back(); await pg.wait_for_function("document.body.dataset.view=='inicio'"); await pg.evaluate("document.querySelector('#sobre-mi').scrollIntoView()"); await foto("n")
    ancho = await pg.evaluate("document.documentElement.scrollWidth-innerWidth"); errs += [f"inicio desborda {ancho}px"] if ancho > 0 else []
    await pg.close()
async def check(b, n, w, h):
    errs = []; await proyectos(b, n, w, h, errs); pg = await open_page(b, w, h, errs); ys = await pg.evaluate("document.querySelectorAll('#steps button').length")
    for k in range(ys): await go(pg, k); await still(pg); await pg.screenshot(path=f"{TMP}/q{k}_{n}.png")
    await go(pg, 2); await pg.evaluate("document.querySelector('[data-item=sofa]').click()"); await pg.wait_for_function("document.body.classList.contains('split')&&document.querySelector('#sheet-img').naturalWidth>0"); await still(pg); await pg.screenshot(path=f"{TMP}/qf_{n}.png")
    await pg.keyboard.press("Escape"); await pg.wait_for_function("!document.body.classList.contains('split')"); await secciones(pg, n, errs)
    await pg.close(); print(n, "paradas", ys, "errores", errs, flush=True); return errs
async def fps(b, n, w, h):   # una sola página abierta: si no, la medida no vale
    errs = []; pg = await open_page(b, w, h, errs); await go(pg, 5); await still(pg)
    r = await pg.evaluate("""()=>new Promise(r=>{const d=[],t0=performance.now();let l=t0;const y0=scrollY;function f(){const n=performance.now();d.push(n-l);l=n;scrollTo(0,y0-(n-t0)*1.2);if(n-t0<2000)requestAnimationFrame(f);else{d.sort((a,b)=>a-b);r([d.length/(n-t0)*1000,d[Math.floor(d.length*.95)]])}}requestAnimationFrame(f)})""")
    await pg.close(); print(n, "fps %.0f · p95 %.0f ms" % tuple(r), errs, flush=True); return errs
async def main():
    async with async_playwright() as p:
        b = await launch(p, "intel" if WIN else "swiftshader")
        bad = []
        if "proyectos" in sys.argv:   # solo el circuito de proyectos, sin medir fluidez
            for n, v in VIEWS.items(): await proyectos(b, n, *v, bad); print(n, bad, flush=True)
            await b.close(); sys.exit(1 if bad else 0)
        for n, v in VIEWS.items(): bad += await check(b, n, *v)
        if "sinfps" not in sys.argv:   # sinfps: mientras la gráfica está renderizando la medida no vale
            for n, v in VIEWS.items(): bad += await fps(b, n, *v)
        await b.close()
    sys.exit(1 if bad else 0)
asyncio.run(main())
