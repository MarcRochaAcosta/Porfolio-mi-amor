"""Copia TMP/out a assets/ solo si están TODAS las imágenes que pide la web; después borra las versiones .jpg que ya no se usan y crea la imagen para compartir (og.jpg)."""
import sys,shutil,cv2
from comun import *
d=recorrido(); n=len(d["us"]); A=Path(ROOT,"assets"); O=TMP/"out"; S=["s-"+k["stop"] for k in d["k"] if k.get("stop")]; FR=[f"f{i:03d}" for i in range(n)]
uri=lambda f:json.dumps(Path(ROOT,f).as_uri())
salas,acab,panos=json.loads(subprocess.check_output(["node","--input-type=module","-e",f"Promise.all([import({uri('plano.js')}),import({uri('recorrido.js')})]).then(([p,r])=>console.log(JSON.stringify([p.HOUSE.levels.flatMap(l=>l.rooms.map(x=>x.id)),Object.keys(r.ACABADOS),Object.entries(r.PANOS).flatMap(([k,p])=>p.noche?[k,k+'-night']:[k])])))"]))
par=lambda dir,l:[(f"{dir}/{v}{x}",f"{dir}/{v}{x}") for v in("","v/") for x in l]
want=[(f"h/{x}",f"recorrido/{x}") for x in FR+S+["i-"+i["id"] for i in d["it"]]]+[(f"v/{x}",f"recorrido/v/{x}") for x in FR+S]
want+=par("obra",[f"o{i}" for i in range(7)])+par("maqueta",[f"{l}-{z}" for l in "gu" for z in("day","set","night")])+par("cocina",acab)+par("pano",panos)+[(f"casa/{r}-{z}",)*2 for r in salas for z in("day","night")]
falta=[a for a,_ in want if not (O/f"{a}.webp").exists()]
if falta: sys.exit(f"Faltan {len(falta)}: {falta[:8]}")
keep={A/"recorrido/flujo.webp",A/"recorrido/v/flujo.webp"}   # los hace flujo.py
for a,b in want: p=A/f"{b}.webp"; p.parent.mkdir(parents=True,exist_ok=True); shutil.copyfile(O/f"{a}.webp",p); keep.add(p)
for dir in("recorrido","recorrido/v","obra","obra/v","maqueta","maqueta/v","cocina","cocina/v","casa","pano","pano/v"):
    t=0
    for f in (A/dir).glob("*.*"):
        if f in keep: t+=f.stat().st_size
        elif f.suffix in(".jpg",".webp"): f.unlink()
    print(dir,round(t/1e6,1),"MB")
im=cv2.imread(str(O/"h/s-salon.webp")); h,w=im.shape[:2]; c=round(w*630/1200); cv2.imwrite(str(A/"og.jpg"),cv2.resize(im[(h-c)//2:(h+c)//2],(1200,630),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,86])
