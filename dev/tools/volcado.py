"""Exporta a TMP/blender lo que renderiza Blender.  python volcado.py = la Casa Ejemplo (dev/escena.js) · python volcado.py cocina = la cocina original (dev/cocina.js)"""
import asyncio,sys,threading
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
from playwright.async_api import async_playwright
from comun import *
D=TMP/"blender"; D.mkdir(exist_ok=True); COC="cocina" in sys.argv
class Recibe(BaseHTTPRequestHandler):                          # solo escucha en este equipo y solo acepta estos dos archivos
    def do_POST(self):
        n=self.path.strip("/"); left=int(self.headers["Content-Length"]); ok=n in("casa.bin","casa.json","cocina.bin","cocina.json")
        if ok:
            with open(D/n,"wb") as f:
                while left: k=self.rfile.read(min(left,1<<20)); f.write(k); left-=len(k)
        self.send_response(200 if ok else 404); self.send_header("Access-Control-Allow-Origin","*"); self.send_header("Content-Length","0"); self.end_headers()
    def log_message(self,*a): pass
async def main():
    srv=ThreadingHTTPServer(("127.0.0.1",0),Recibe); threading.Thread(target=srv.serve_forever,daemon=True).start()
    async with async_playwright() as p:
        b=await launch(p); pg=await b.new_page(); pg.on("pageerror",lambda e:print("ERR",str(e)[:300]))
        await pg.goto(f"{URL}/dev/{'cocina' if COC else 'recorrido'}.html?w=320&h=180&out=http://127.0.0.1:{srv.server_port}"); await pg.wait_for_function("window.__ready===true",timeout=60000)
        print(await pg.evaluate("volcado()")); await b.close()
    srv.shutdown()
    if COC: return
    r=subprocess.check_output(["node","--input-type=module","-e",f"import({json.dumps(Path(ROOT,'recorrido.js').as_uri())}).then(m=>{{const us=m.buildFrames(6,10),q=t=>us.map(u=>m.poseAt(u,t));console.log(JSON.stringify({{us,keys:m.KEYS,h:q(false),v:q(true),items:m.ITEMS,acabados:m.ACABADOS,maq:{{h:{{g:m.maquetaPose('g',false),u:m.maquetaPose('u',false)}},v:{{g:m.maquetaPose('g',true),u:m.maquetaPose('u',true)}}}},obra:{{h:m.obraPose(false),v:m.obraPose(true)}}}}))}})"])
    (D/"camaras.json").write_bytes(r); print([(f.name,f.stat().st_size//1024) for f in D.iterdir()])
asyncio.run(main())
