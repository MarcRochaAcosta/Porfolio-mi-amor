import asyncio,sys,base64,json
from playwright.async_api import async_playwright
us=[float(x) for x in sys.argv[1].split(",")]; W,H,N=int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); pre=sys.argv[5]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        pg=await b.new_page(); errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
        await pg.goto(f"http://localhost:5301/dev/recorrido.html?w={W}&h={H}",timeout=120000); await pg.wait_for_function("window.__ready===true",timeout=180000)
        res={}
        for u in us:
            r=await pg.evaluate(f"window.frame({u},{N})"); open(f"/tmp/rnd/{pre}_{u:05.2f}.jpg","wb").write(base64.b64decode(r["img"].split(",")[1])); res[u]=[r["e"],r["l"]]; print(u,round(r["e"],2),flush=True)
        print(errs[:3]); await b.close()
asyncio.run(main())
