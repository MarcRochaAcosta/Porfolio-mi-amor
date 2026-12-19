import asyncio,sys,base64
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from post import post
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        for v,n in [(x.split(":")[0],int(x.split(":")[1])) for x in sys.argv[1:]]:
            pg=await b.new_page(); errs=[]
            pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("console",lambda m:errs.append(m.text[:120]) if m.type=="error" else None)
            await pg.goto(f"http://localhost:5301/dev/cover.html?v={v}&w=2880&h=1620")
            await pg.wait_for_function("window.__ready===true", timeout=300000)
            await pg.evaluate(f"window.go({n})")
            d=await pg.evaluate("document.querySelector('canvas').toDataURL('image/png')")
            open(f"/tmp/rnd/cov_{v}.png","wb").write(base64.b64decode(d.split(",")[1])); print(v,errs[:3],flush=True); await pg.close()
        await b.close()
asyncio.run(main())
