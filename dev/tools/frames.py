import asyncio,sys,base64,json,os,time,subprocess
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from post import post
from playwright.async_api import async_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),"..",".."))
us=json.loads(subprocess.check_output(["node","--input-type=module","-e","import('file://"+ROOT+"/recorrido.js').then(m=>console.log(JSON.stringify(m.buildFrames(6,10))))"]))
print("frames",len(us),flush=True)
mode=sys.argv[1]
async def page(b,W,H):
    pg=await b.new_page(); await pg.goto(f"http://localhost:5301/dev/recorrido.html?w={W}&h={H}",timeout=120000); await pg.wait_for_function("window.__ready===true",timeout=180000); return pg
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        if mode=="exp":
            pg=await page(b,256,144); ex=[]
            for i,u in enumerate(us):
                r=await pg.evaluate(f"window.frame({u},3,{{noimg:true}})"); ex.append(r["e"])
            # suavizado (media móvil ancha) para que la exposición no parpadee
            import numpy as np; e=np.log(np.array(ex)); k=9; ep=np.pad(e,(k,k),mode="edge"); sm=np.convolve(ep,np.ones(2*k+1)/(2*k+1),mode="valid")
            json.dump({"u":us,"e":list(np.exp(sm))},open("/tmp/frames/exp.json","w")); print("exp done",flush=True)
        else:
            ex=json.load(open("/tmp/frames/exp.json")); start=int(sys.argv[2]) if len(sys.argv)>2 else 0
            pg=await page(b,1600,900); n=0
            for i,u in enumerate(us):
                if i<start or os.path.exists(f"{ROOT}/assets/recorrido/f{i:03d}.jpg"): continue
                for attempt in range(3):
                    try:
                        r=await pg.evaluate(f"window.frame({u},8,{{exposure:{ex['e'][i]}}})"); break
                    except Exception as e:
                        print("retry",i,str(e)[:80],flush=True); await pg.close(); pg=await page(b,1600,900)
                raw=f"/tmp/frames/r{i:03d}.jpg"; open(raw,"wb").write(base64.b64decode(r["img"].split(",")[1]))
                post(raw,f"{ROOT}/assets/recorrido/f{i:03d}.jpg",False,1440); n+=1
                if n%25==0: await pg.close(); pg=await page(b,1600,900)
                print(i,flush=True)
        await b.close()
asyncio.run(main())
