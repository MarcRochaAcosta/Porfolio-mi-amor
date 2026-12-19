import asyncio,sys,base64,os,time,subprocess
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),"..",".."))
from playwright.async_api import async_playwright
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from post import post
rooms=[("g","salon"),("g","cocina"),("u","dormp"),("g","terraza"),("g","entrada"),("g","aseo"),("g","lavadero"),("g","escalera"),("u","distribuidor"),("u","dorm3"),("u","dorm2"),("u","bano"),("u","vestidor"),("u","balcon")]
args=sys.argv[1:]; N=int(os.environ.get("N","40")); times=os.environ.get("T","day,night").split(",")
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        for lv,r in rooms:
            if args and r not in args: continue
            for t in times:
                pg=await b.new_page(viewport={"width":800,"height":400}); errs=[]
                pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("console",lambda m:errs.append(m.text) if m.type=="error" else None)
                await pg.goto("http://localhost:5301/dev/casa.html",timeout=120000)
                await pg.wait_for_function("window.__ready===true",timeout=180000)
                t0=time.time(); d=await pg.evaluate(f"window.shot('{lv}','{r}','{t}',{N})")
                raw=f"/tmp/rnd/{r}-{t}.png"; open(raw,"wb").write(base64.b64decode(d.split(",")[1]))
                post(raw,f"{ROOT}/assets/casa/{r}-{t}.jpg",t=="night")
                print(r,t,round(time.time()-t0),"s",[e[:80] for e in errs if "404" not in e][:2],flush=True); await pg.close()
        await b.close()
asyncio.run(main())
