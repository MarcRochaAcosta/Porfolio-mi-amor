import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
        for n,(w,h) in {"d":(1440,900),"m":(390,844)}.items():
            pg=await b.new_page(viewport={"width":w,"height":h}); errs=[]
            pg.on("pageerror",lambda e:errs.append(str(e)[:200])); pg.on("console",lambda m:errs.append(m.text[:150]) if m.type=="error" else None)
            await pg.goto("http://localhost:5301/"); await pg.wait_for_timeout(6000)
            ys=await pg.evaluate("[...document.querySelectorAll('#steps button')].length")
            for k in [2,3,5]:
                await pg.evaluate(f"document.querySelectorAll('#steps button')[{k}].click()"); await pg.wait_for_timeout(4500); await pg.screenshot(path=f"/tmp/cov/q{k}_{n}.png")
            await pg.evaluate("document.querySelector('[data-plan]') && document.querySelector('[data-plan]').click()"); await pg.wait_for_timeout(2500); await pg.screenshot(path=f"/tmp/cov/qp_{n}.png")
            # medición de fluidez: tiempo de dibujo durante un scroll
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
            fps=await pg.evaluate("""new Promise(r=>{let n=0,t0=performance.now();const y0=scrollY;function f(t){n++;scrollTo(0,y0-(t-t0)*1.2);if(t-t0<2000)requestAnimationFrame(f);else r(n/2)}requestAnimationFrame(f)})""")
            print(n,ys,"fps",fps,errs[:4]); await pg.close()
        await b.close()
asyncio.run(main())
