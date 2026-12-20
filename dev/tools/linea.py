"""Fase 0 de la obra: el salón dibujado a línea (three.js, dev/escena.js) → TMP/out/obra/{,v/}o0.webp"""
import asyncio,base64,numpy as np,cv2
from comun import *
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await launch(p)
        for v,(w,h) in {"":(1600,900),"v/":(800,1600)}.items():
            pg=await b.new_page(); pg.on("pageerror",lambda e:print("ERROR",str(e)[:300])); await pg.goto(f"{URL}/dev/recorrido.html?w={w}&h={h}"); await pg.wait_for_function("window.__ready===true",timeout=90000)
            r=await pg.evaluate("obra(0,32)"); r=r if isinstance(r,str) else r["img"]; f=TMP/f"out/obra/{v}o0.webp"; f.parent.mkdir(parents=True,exist_ok=True)
            cv2.imwrite(str(f),cv2.imdecode(np.frombuffer(base64.b64decode(r.split(",")[1]),np.uint8),1),[cv2.IMWRITE_WEBP_QUALITY,86]); await pg.close(); print(f,flush=True)
        await b.close()
asyncio.run(main())
