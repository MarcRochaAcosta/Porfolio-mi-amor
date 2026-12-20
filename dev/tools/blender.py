"""Producción con Blender (Cycles).  python blender.py ev | fijas [filtro] | film h|v     (antes: python volcado.py)
ev     mide la exposición a lo largo del recorrido (fotómetro) y la suaviza → TMP/blender/ev_{h,v}.json
fijas  paradas, primeros planos, obra, casa sin techo, cocina y estancias → TMP/out/...
film   fotogramas: se renderiza uno de cada dos; el intermedio se interpola por flujo óptico y, si sale deformado (puertas, giros), se renderiza → TMP/out/{h,v}/f*.webp
Todo continúa donde se quedó si se corta. NOA_BLENDER=ruta a blender.exe si no está en %LOCALAPPDATA%/Programs/noa-blender."""
import sys,json,os,glob,subprocess
import numpy as np, cv2
from comun import *
D=TMP/"blender"; OUT=TMP/"out"; RAW=TMP/"raw"; RAW.mkdir(exist_ok=True)
BL=os.environ.get("NOA_BLENDER") or (glob.glob(os.environ.get("LOCALAPPDATA","")+"/Programs/noa-blender/*/blender.exe") or [shutil.which("blender") or ""])[0]
C=json.load(open(D/"camaras.json")); US=C["us"]; F=len(US); KN=len(C["keys"])
def lift(u): L=max(0,min(1,(u-(KN-2.7))/1.5)); return L*L*(3-2*L)
def corre(jobs,tag):                                         # si la gráfica se corta (Windows la reinicia a veces), Blender vuelve a arrancar y sigue con lo que falta
    f=TMP/f"tareas_{tag}.json"; jobs=list(jobs); fallos=0
    while jobs:
        json.dump(jobs,open(f,"w")); hechos=0
        p=subprocess.Popen([BL,"-b","--python-exit-code","3","-P",str(Path(ROOT,"dev/blender/noa.py")),"--",str(f)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,errors="replace")
        for l in p.stdout:
            if l.startswith("LISTO"): hechos=int(l.split()[1]); yield jobs[hechos-1]; print(l.strip(),flush=True)
            elif "Traceback" in l or "Error" in l: print(l.strip(),flush=True)
        if not p.wait(): return
        fallos=0 if hechos else fallos+1; jobs=jobs[hechos:]; print("REINICIO, quedan",len(jobs),flush=True)
        if fallos>=4: sys.exit(f"Blender falla siempre en la misma imagen (código {p.returncode})")
def revela(src,dst,w,q=82,vin=1):                                  # halo suave en las luces, viñeta leve y grano mínimo
    im=cv2.imread(str(src)).astype(np.float32)/255; h0,w0=im.shape[:2]
    if w<w0: im=cv2.resize(im,(w,round(h0*w/w0)),interpolation=cv2.INTER_AREA)
    h,wd=im.shape[:2]; hi=np.clip((im.max(2,keepdims=True)-.78)/.22,0,1)*im; b=cv2.resize(cv2.GaussianBlur(cv2.resize(hi,(wd//6,h//6)),(0,0),wd/190),(wd,h)); im=1-(1-im)*(1-.28*b)
    y,x=np.mgrid[0:h,0:wd]; im*=(1-.16*vin*np.clip(np.hypot((x-wd/2)/(wd/2),(y-h/2)/(h/2))-.45,0,1)**1.5)[...,None]; im+=np.random.default_rng(1).normal(0,.006,(h,wd,1)).astype(np.float32)
    Path(dst).parent.mkdir(parents=True,exist_ok=True); cv2.imwrite(str(dst)+".webp",(np.clip(im,0,1)*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q]); os.replace(str(dst)+".webp",dst)
def ev():
    ix=sorted({*range(0,F,10),F-1}); js=[dict(out=f"{s}{i}",w=16 if s=="h" else 9,h=9 if s=="h" else 16,n=1,pose=C[s][i],e=lift(US[i]),medir=1) for s in "hv" for i in ix]
    for _ in corre(js,"ev"): pass
    M=json.load(open(D/"medidas.json")); g=np.exp(-.5*(np.arange(-24,25)/9)**2); g/=g.sum()
    for s in "hv": e=np.interp(range(F),ix,[M[f"{s}{i}"] for i in ix]); json.dump(list(np.convolve(np.pad(e,24,mode="edge"),g,"valid")),open(D/f"ev_{s}.json","w"))
    print("exposición lista")
def fijas(filtro):
    J=[]; S={"h":(1600,900),"v":(800,1600)}; stop={k["stop"]:US.index(i) for i,k in enumerate(C["keys"]) if k.get("stop")}; hd=lambda s:"" if s=="h" else "v/"
    def add(name,s,w=None,n=44,**k): W,H=w or S[s]; J.append(dict(name=name,w=W,h=H,n=n,out=f"{RAW}/{name.replace('/','_')}.png",**k))
    EV={s:json.load(open(D/f"ev_{s}.json")) for s in "hv"}
    for s in "hv":
        for fase in range(1,7): add(f"obra/{hd(s)}o{fase}",s,pose=C["obra"][s],modo="obra",fase=fase,luz="set" if fase==6 else "day",lamp=.8 if fase==6 else 0)
        for lv in "gu":
            for luz,key,la in(("day",.17,0),("set",.12,.5),("night",.07,1)): add(f"maqueta/{hd(s)}{lv}-{luz}",s,(1600,900) if s=="h" else (900,1350),pose=C["maq"][s][lv],modo="maqueta",lv=lv,luz=luz,lamp=la,key=key)
        for k,a in C["acabados"].items(): add(f"cocina/{hd(s)}{k}",s,pose=C[s][stop["cocina"]],modo="cocina",acabado=k,mat=a["mat"],ev=EV[s][stop["cocina"]])
        for k,i in stop.items(): add(f"{s}/s-{k}",s,pose=C[s][i],e=lift(US[i]),ev=EV[s][i])
    for it in C["items"]: add(f"h/i-{it['id']}","h",(1000,1100),pose=it["cam"])
    cams=json.loads(subprocess.check_output(["node","--input-type=module","-e",f"import({json.dumps(Path(ROOT,'plano.js').as_uri())}).then(m=>console.log(JSON.stringify([m.ROOM_CAMS,m.HOUSE.levels.map(l=>[l.id,l.rooms])])))"]))
    for lv,rooms in cams[1]:
        for r in rooms:
            caja=r; r=caja["id"]; fuera=caja["kind"]=="out"; x0,z0,x1,z1=caja["x"]/50,caja["y"]/50,(caja["x"]+caja["w"])/50,(caja["y"]+caja["h"])/50; m=.4
            c=cams[0][r]; y=2.8 if lv=="u" else 0; pose=dict(p=[min(x1-m,max(x0+m,c["p"][0]/50)),y+1.42,min(z1-m,max(z0+m,c["p"][1]/50))],t=[c["t"][0]/50,y+1.12,c["t"][1]/50],f=min(64,c["fov"]*.8)); techo=[(x0+x1)/2,y+(2.3 if fuera else 2.4),(z0+z1)/2,(x1-x0)*(z1-z0)*(2 if fuera else 5)]; ciega=r in("aseo","escalera","distribuidor","bano","vestidor","lavadero")
            for luz in("day","night"): add(f"casa/{r}-{luz}","h",(1400,788),n=28,pose=pose,modo="estancia",luz=luz,lamp=1 if luz=="night" else 0,key=.2 if luz=="day" else .15,techo=techo if luz=="night" or ciega else None)
    J=[j for j in J if (not filtro or any(j["name"].startswith(f) for f in filtro)) and not (OUT/f"{j['name']}.webp").exists()]
    if os.environ.get("PRUEBA"):                             # PRUEBA=1: todo a un tercio y sin guardar en out, para mirar antes de renderizar
        P=TMP/"prueba"; P.mkdir(exist_ok=True)
        for j in J: j.update(w=j["w"]//3,h=j["h"]//3,n=12,out=f"{P}/{j['name'].replace('/','_')}.png")
        for _ in corre(J,"prueba"): pass
        return
    print(len(J),"imágenes",flush=True)
    for j in corre(J,"fijas"): revela(j["out"],OUT/f"{j['name']}.webp",j["w"])
def panos():                                                # 360° de cada parada y de cada estancia → TMP/out/pano/<id>[-night].webp (6144) y v/ (4096, móvil)
    J=[]; ev=json.load(open(D/"ev_h.json")); W=1024 if os.environ.get("PRUEBA") else 6144
    sys.path.insert(0,str(Path(ROOT,"dev/tools")))
    casa=json.loads(subprocess.check_output(["node","--input-type=module","-e",f"import({json.dumps(Path(ROOT,'recorrido.js').as_uri())}).then(m=>console.log(JSON.stringify([m.PANOS,m.KEYS])))"]))
    P,K=casa
    for noche in (False,True):
        for k,a in P.items():
            if noche and not a.get("noche"): continue
            n=k+("-night" if noche else ""); j=dict(name=n,w=W,h=W//2,n=16,pano=1,out=f"{RAW}/pano_{n}{'_p' if W<2000 else ''}.png")
            if a.get("key") is not None and not noche: i=US.index(a["key"]); j.update(pose=C["h"][i],ev=ev[i])
            else:
                pose=C["h"][US.index(a["key"])] if a.get("key") is not None else dict(p=a["p"],t=a["t"],f=64)
                j.update(pose=pose,modo="estancia",luz="night" if noche else "day",lamp=1 if noche else 0,key=.15 if noche else .2,techo=a["techo"] if noche or a.get("ciega") else None)
            J.append(j)
    J=[j for j in J if W<2000 or not (OUT/f"pano/{j['name']}.webp").exists()]; print(len(J),"panorámicas",flush=True)
    for j in corre(J,"panos"):
        if W>2000: revela(j["out"],OUT/f"pano/{j['name']}.webp",W,80,0); revela(j["out"],OUT/f"pano/v/{j['name']}.webp",4096,76,0)
def prof():                                                 # distancias de cada fotograma → TMP/prof/{h,v}NNN.npy (las usa flujo.py)
    P=TMP/"prof"; P.mkdir(exist_ok=True); os.environ["PROF"]=str(P); a,b=(int(x) for x in (sys.argv[2:4] or (0,F)))
    J=[dict(out=f"{s}{i:03d}",w=w,h=h,pose=C[s][i]) for i in range(a,min(b,F)) for s,w,h in(("h",160,90),("v",80,160)) if lift(US[i])==0 and not (P/f"{s}{i:03d}.npy").exists()]
    for _ in corre(J,f"prof{a}"): pass
def film(s):
    e=json.load(open(D/f"ev_{s}.json")); W,H=(1280,720) if s=="h" else (640,1280); R=RAW/s; R.mkdir(exist_ok=True); pares=sorted({*range(0,F,2),F-1})
    js=[dict(out=f"{R}/f{i:03d}.png",w=W,h=H,n=int(os.environ.get("N","14")),pose=C[s][i],e=lift(US[i]),ev=e[i]) for i in pares if not (R/f"f{i:03d}.png").exists()]
    for _ in corre(js,"film_"+s): pass
    dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); gr=lambda a:cv2.cvtColor(a,cv2.COLOR_BGR2GRAY); yy,xx=np.mgrid[0:H,0:W].astype(np.float32); rd=lambda i:cv2.imread(str(R/f"f{i:03d}.png"))
    def medio(i):
            a,b=rd(i-1),rd(i+1); ab,ba=dis.calc(gr(a),gr(b),None),dis.calc(gr(b),gr(a),None); A=cv2.remap(a,xx-ab[...,0]/2,yy-ab[...,1]/2,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); B=cv2.remap(b,xx-ba[...,0]/2,yy-ba[...,1]/2,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); q=cv2.blur(cv2.absdiff(cv2.blur(A,(9,9)),cv2.blur(B,(9,9))).max(2).astype("f4"),(15,15)); return cv2.addWeighted(A,.5,B,.5,0),float((q>18).mean())*100
    malos=[i for i in range(F) if i not in pares and not (R/f"f{i:03d}.png").exists() and medio(i)[1]>2]; print(s,len(malos),"intermedios de verdad",flush=True)
    for _ in corre([dict(out=f"{R}/f{i:03d}.png",w=W,h=H,n=int(os.environ.get("N","14")),pose=C[s][i],e=lift(US[i]),ev=e[i]) for i in malos],"film_"+s): pass
    for i in range(F):
        raw=R/f"f{i:03d}.png"
        if not raw.exists(): raw=R/"medio.png"; cv2.imwrite(str(raw),medio(i)[0])
        revela(raw,OUT/s/f"f{i:03d}.webp",W,72)
    print(s,F,"fotogramas listos")
{"ev":ev,"panos":panos,"prof":prof,"fijas":lambda:fijas(sys.argv[2:]),"film":lambda:film(sys.argv[2])}[sys.argv[1]]()
