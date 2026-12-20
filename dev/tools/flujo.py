"""Mapa de movimiento entre fotogramas vecinos, para que la web desplace la imagen en lugar de mezclar dos fotos.
python dev/tools/blender.py prof && python dev/tools/flujo.py  → assets/recorrido/flujo.webp y v/flujo.webp (mosaico: por fotograma, dx | dy en gris) + flujo.json (escala de cada uno, en fracción del ancho/alto)
Donde hay distancias de Blender (TMP/prof) el movimiento es exacto; donde no (el techo que se levanta) se estima de las imágenes. Repetir siempre que cambien los fotogramas o el camino."""
import json,sys
import numpy as np, cv2
from concurrent.futures import ThreadPoolExecutor
from comun import *
A=Path(ROOT,"assets/recorrido"); F=len(list(A.glob("f[0-9]*.webp"))); CF=next(TMP.rglob("camaras.json"),None); C=json.load(open(CF)) if CF else None
def ejes(P):                                   # cámara: posición y ejes derecha, arriba, adelante
    p,t=np.array(P["p"],float),np.array(P["t"],float); z=t-p; z/=np.linalg.norm(z); x=np.cross(z,[0,1,0]); x/=np.linalg.norm(x); return p,x,np.cross(x,z),z
def exacto(s,i,w,h,j=None):                           # lleva cada punto visto desde la cámara i a la cámara j
    f=TMP/"prof"/f"{s}{i:03d}.npy"
    if C is None or not f.exists(): return None
    Z=np.load(f); P,Q=C[s][i],C[s][j or i+1]; p,x,y,z=ejes(P); X,Y=np.meshgrid((np.arange(w)+.5)/w,(np.arange(h)+.5)/h); th=np.tan(np.radians(P["f"])/2)
    d=x*((2*X-1)*th*w/h)[...,None]+y*((1-2*Y)*th)[...,None]+z; d/=np.linalg.norm(d,axis=2,keepdims=True); M=p+d*Z[...,None]
    q,x2,y2,z2=ejes(Q); v=M-q; c=np.maximum(v@z2,.05); th2=np.tan(np.radians(Q["f"])/2); X2=((v@x2)/(c*th2*w/h)+1)/2; Y2=(1-(v@y2)/(c*th2))/2
    return np.dstack([X2-X,Y2-Y]).astype(np.float32)
def juego(s,d,W,H,tw,th,cols):
    g=[cv2.cvtColor(cv2.imread(str(d/f"f{i:03d}.webp")),cv2.COLOR_BGR2GRAY) for i in range(F)]; gy,gx=np.mgrid[0:H,0:W].astype(np.float32)
    X,Y=(gx+.5)/W,(gy+.5)/H; mira=lambda f,x,y: cv2.remap(f,(x*f.shape[1]-.5).astype(np.float32),(y*f.shape[0]-.5).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    def imagen(i,j):
        dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); dis.setFinestScale(1)
        f=dis.calc(g[i],g[j],None); f=np.dstack([cv2.medianBlur(f[...,k],5) for k in (0,1)]); f[...,0]/=W; f[...,1]/=H; return cv2.resize(f,(tw,th),interpolation=cv2.INTER_AREA)
    def fallo(i,f):                            # adivina el fotograma i a partir de i-1 e i+1, igual que hará la web, y lo compara con el de verdad
        m=mira(f,X,Y)
        for _ in range(2): m=mira(f,X-m[...,0]/2,Y-m[...,1]/2)
        x,y=m[...,0]/2,m[...,1]/2; return float(np.abs((mira(g[i-1],X-x,Y-y).astype(np.float32)+mira(g[i+1],X+x,Y+y))/2-g[i]).mean())
    def prueba(i):
        e=exacto(s,i-1,tw,th,i+1); return fallo(i,imagen(i-1,i+1)),99. if e is None else fallo(i,e)
    with ThreadPoolExecutor(6) as p:
        T=[(0,99.),*p.map(prueba,range(1,F-1)),(0,99.)]; gana=[T[i][0]+T[i+1][0]>T[i][1]+T[i+1][1] for i in range(F-1)]
        L=list(p.map(lambda i: exacto(s,i,tw,th) if gana[i] else imagen(i,i+1),range(F-1)))
    print(s,"de Blender",sum(gana),"de",F-1,"; error medio",round(float(np.mean([min(t) for t in T[1:-1]])),2))
    esc=[max(1e-4,float(np.percentile(np.abs(f),99.8))) for f in L]; rows=-(-(F-1)//cols); M=np.full((rows*th,cols*tw*2),128,np.uint8)
    for i,f in enumerate(L):
        q=np.clip(np.round(128+127*f/esc[i]),0,255).astype(np.uint8); y,x=(i//cols)*th,(i%cols)*tw*2; M[y:y+th,x:x+tw]=q[...,0]; M[y:y+th,x+tw:x+2*tw]=q[...,1]
    cv2.imwrite(str(d/"flujo.webp"),M,[cv2.IMWRITE_WEBP_QUALITY,95]); json.dump(dict(tw=tw,th=th,cols=cols,rows=rows,e=[round(e,5) for e in esc]),open(d/"flujo.json","w"),separators=(",",":"))
    print(d.name,M.shape,round((d/"flujo.webp").stat().st_size/1e6,2),"MB, máximo",round(max(esc),3),flush=True)
juego("h",A,1280,720,160,90,10); juego("v",A/"v",640,1280,80,160,20)
