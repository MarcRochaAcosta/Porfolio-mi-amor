import asyncio,sys,base64,json,subprocess
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from post import post
from playwright.async_api import async_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),"..",".."))
data=json.loads(subprocess.check_output(["node","--input-type=module","-e","import('file://"+ROOT+"/recorrido.js').then(m=>console.log(JSON.stringify({k:m.KEYS,it:m.ITEMS,us:m.buildFrames(6,10)})))"]))
ex=json.load(open("/tmp/frames/exp.json"))
async def page(b,W,H):
    pg=await b.new_page(); await pg.goto(f"http://localhost:5301/dev/recorrido.html?w={W}&h={H}&sm=4096",timeout=120000); await pg.wait_for_function("window.__ready===true",timeout=180000); return pg
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        jobs=[]
        for i,k in enumerate(data["k"]):
            if k.get("stop"):
                fi=min(range(len(data["us"])),key=lambda j:abs(data["us"][j]-i)); jobs.append(("s-"+k["stop"],{"p":k["p"],"t":k["t"],"f":k["f"]},1920,1080,{"exposure":ex["e"][fi]},i))
        for it in data["it"]: jobs.append(("i-"+it["id"],it["cam"],1400,1050,{},None))
        only=sys.argv[1:]
        for name,pose,W,H,opt,u in jobs:
            if only and name not in only: continue
            pg=await page(b,W,H)
            if u is not None: r=await pg.evaluate(f"window.frame({u},40,{json.dumps(opt)})")
            else: r=await pg.evaluate(f"window.still({json.dumps(pose)},40,{json.dumps(opt)})")
            raw=f"/tmp/frames/{name}.png" if u is None else f"/tmp/frames/{name}.jpg"; open(raw,"wb").write(base64.b64decode(r["img"].split(",")[1]))
            post(raw,f"{ROOT}/assets/recorrido/{name}.jpg",False,1600 if u is not None else 1200); print(name,flush=True); await pg.close()
        await b.close()
asyncio.run(main())
