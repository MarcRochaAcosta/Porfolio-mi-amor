"""Las dos películas de la web (assets/cine/{casa,cocina}[/v]): la cámara se mueve y las piezas también.
python peliculas.py prueba cocina|casa [fotogramas…]   hojas de prueba a un tercio en TMP/prueba
python peliculas.py film cocina|casa h|v               fotogramas (continúa donde se cortó)
python peliculas.py flujo cocina|casa                  mapa de movimiento para visor.js
casa:   por fuera → sube la cámara y se va el tejado (planta alta) → se aparta la planta alta (planta baja). Los dos reposos son las mismas cámaras que assets/maqueta
cocina: planta a línea → muros → muebles → piezas → luz → noche. Antes: python volcado.py cocina"""
import sys,math
from PIL import Image
P=sys.argv; sys.argv=[P[0],"nada"]
import numpy as np, cv2
from comun import *
import importlib.util
src=Path(ROOT,"dev/tools/blender.py").read_text(encoding="utf8").rsplit("\n{",1)[0]; exec(compile(src,"blender.py","exec"))   # corre, revela, rutas
def s3(t): t=min(1,max(0,t)); return t*t*(3-2*t)
def ss(a,b,x): return s3((x-a)/(b-a))
def cae(a,b,x): t=min(1,max(0,(x-a)/(b-a))); return 1-(1-t)**3
def esf(t,az,el,r): a,e=math.radians(az),math.radians(el); return [t[0]+r*math.cos(e)*math.sin(a),t[1]+r*math.sin(e),t[2]+r*math.cos(e)*math.cos(a)]
def a_esf(p,t): d=[a-b for a,b in zip(p,t)]; r=math.hypot(*d); return math.degrees(math.atan2(d[0],d[2])),math.degrees(math.asin(d[1]/r)),r
def pista(K,x):                                             # claves [f, valores…] con paso suave y sin tirones (Catmull-Rom monótona)
    K=np.array(K,float); f=K[:,0]; i=int(min(len(f)-2,max(0,np.searchsorted(f,x,"right")-1))); h=np.diff(f); D=np.diff(K[:,1:],axis=0)/h[:,None]; M=np.zeros_like(K[:,1:])
    for k in range(1,len(f)-1):
        ok=D[k-1]*D[k]>0; M[k]=np.where(ok,2*D[k-1]*D[k]/np.where(ok,D[k-1]+D[k],1),0)
    t=(x-f[i])/h[i]; t=min(1,max(0,t)); a,b=K[i,1:],K[i+1,1:]; return (a*(2*t**3-3*t**2+1)+M[i]*h[i]*(t**3-2*t**2+t)+b*(-2*t**3+3*t**2)+M[i+1]*h[i]*(t**3-t**2)).tolist()

# ---------- cocina ----------
Q=json.load(open(D/"cocina.json",encoding="utf8"))["piezas"] if (D/"cocina.json").exists() else {}
N_COC=113
orden=lambda pre:sorted([k for k in Q if k.startswith(pre)],key=lambda k:(Q[k][1]>.9,Q[k][1]>1.5,-Q[k][3]))
def cocina(i,s):
    z={"suelo":[0,0,0,1,1],"plano":[0,0,0,1,1]}
    for n,k in enumerate(("muro1","muro0")): z[k]=[0,0,0,1,ss(7+n*5,22+n*5,i)]
    for k in("puerta","ventana"): t=cae(25,32,i); z[k]=[0,0,0,1,t]
    def pon(k,a,d,alto):
        t=cae(a,a+d,i); z[k]=[0,(1-t)*alto,0,0 if i<=a else .35+.65*min(1,(i-a)/(d*.35)),0 if i<=a else .35+.65*min(1,(i-a)/(d*.35))]
    M=orden("mueble")
    for n,k in enumerate(M): pon(k,29+n*2.1,10,1.9)
    for n,k in enumerate(sorted([k for k in Q if k.startswith("aparato")],key=lambda k:Q[k][1])): pon(k,51+n*1.8,9,1.5)
    pon("mecanismo",58,8,0); pon("foco",58,8,0); z["mecanismo"][1]=0
    for n in range(4): k=f"silla{n}"; pon(k,62+n*2.6,11,.0); t=cae(62+n*2.6,73+n*2.6,i); z[k][0]=(1-t)*(-1.1 if n%2==0 else .95); z[k][2]=(1-t)*(.0 if n<2 else .5)
    pon("lampara",71,10,1.6)
    if s=="h": K=[[0,0,.2,.2,0,88,9.8,38],[24,0,.7,0,-42,34,9.9,38],[60,0,.95,0,-54,22,9.0,38],[82,0,1.05,.1,-36,14,8.2,38],[97,0,1.1,.1,-25,10,7.8,38],[112,0,1.1,.1,-40,15,8.6,38]]
    else: K=[[0,-.2,0,.9,0,88,14.5,44],[24,0,-.2,.2,-42,36,15.4,44],[60,0,.1,.1,-50,25,15.2,44],[82,0,.3,.1,-40,17,14.8,44],[97,0,.4,0,-32,13,14.4,44],[112,0,.3,0,-42,18,15.2,44]]
    x,y,zz,az,el,r,f=pista(K,i); t=[x,y,zz]; n=ss(93,110,i); tarde=ss(80,94,i)
    j=dict(pose=dict(p=esf(t,az,el,r),t=t,f=f),corre=(-.16,0) if s=="h" else (0,-.05),modo="montaje",piezas=z,linea=1-ss(16,34,i),lamp=ss(82,93,i)*(.5+.5*n),ev=EV_C[0]+(EV_C[1]-EV_C[0])*tarde+(EV_C[2]-EV_C[1])*n,noche=n,fondo=1-.18*tarde*(1-n))
    return {**j,**(dict(luz="day",hacia="set",t=tarde) if n<=0 else dict(luz="set",hacia="night",t=n))}
EV_C=(-1.0,-.55,2.2)

# ---------- casa ----------
A0,A1=54,96; N_CAS=A1+1
def casa(i,s):
    V=s=="v"; J0=C[s][0]; G,U=C["maq"][s]["g"],C["maq"][s]["u"]; a,b=ss(0,A0,i),(i-A0)/(A1-A0); tag={}
    if i<=A0:
        z0,z1=a_esf(J0["p"],J0["t"]),a_esf(U["p"],U["t"]); e=lambda x,y,t:x+(y-x)*t; sube=ss(0,A0*.94,i)
        t=[e(x,y,ss(0,A0*.7,i)) for x,y in zip(J0["t"],U["t"])]; r=e(z0[2],z1[2],sube)+math.sin(math.pi*sube)*(4 if not V else 6); pose=dict(p=esf(t,e(z0[0],z1[0],a),e(z0[1],z1[1],sube),r),t=t,f=e(J0["f"],U["f"],sube))
        if i==A0: pose=U
        q=ss(A0*.4,A0*.93,i); sol_=min(1,q/.45); lado=ss(.22,1,q); tapa=[0,6*s3(sol_),-30*lado,1,1] if not V else [-34*lado,6*s3(sol_),0,1,1]
        if i>=A0*.93: tapa=[0,0,0,0,0]
        tag=dict(tapas={"roof":tapa,"u.ceil":tapa,"u.viga":tapa})
    else:
        z0,z1=a_esf(U["p"],U["t"]),a_esf(G["p"],G["t"]); m=math.sin(math.pi*s3(b))**2; k=s3(b); t=[x+(y-x)*k for x,y in zip(U["t"],G["t"])]; pose=dict(p=esf(t,z0[0]+(16 if not V else -14)*m,z0[1]+(z1[1]-z0[1])*k-24*m,z0[2]+(z1[2]-z0[2])*k+3*m),t=t,f=U["f"]+(G["f"]-U["f"])*k)
        if i==A1: pose=G
        sol_=ss(0,.45,b); lado=ss(.2,.9,b); t_=[0,4.5*sol_,-30*lado,1,1] if not V else [-36*lado,4.5*sol_,0,1,1]
        if b>=.9: t_=[0,0,0,0,0]
        n=[0,0,0,0,0]; tag=dict(tapas={"roof":n,"u.ceil":n,"u.viga":n,"g.ceil":t_,"g.viga":t_,**{k:t_ for k in TU}})
    ev=EV_H[s]; e=ev[0]+(ev[1]-ev[0])*ss(A0*.15,A0*.85,i) if i<=A0 else ev[1]+(ev[2]-ev[1])*s3(b)
    if V and i==12: tag["cerca"]=1.5   # la cámara cruza la copa de un árbol: sin esto, una hoja pegada al objetivo tapa el encuadre
    return dict(pose=pose,modo="montaje",piezas={},luz="day",lamp=0,hueco=1-ss(A0*.2,A0*.6,i),ev=e,**tag)
_cj=D/"casa.json"; TU=sorted({m["tag"] for m in json.load(open(_cj,encoding="utf8"))["meshes"] if m["tag"].startswith("u.")}-{"u.ceil","u.viga"})
EV_F=D/"ev_cine.json"; EV_H=json.load(open(EV_F)) if EV_F.exists() else {}
def mide():                                                  # la exposición de los reposos es la misma que la de assets/maqueta
    js=[dict(out=f"{s}{l}",w=16 if s=="h" else 10,h=9 if s=="h" else 15,n=1,pose=C["maq"][s][l],modo="maqueta",lv=l,luz="day",lamp=0,key=.17,medir=1) for s in "hv" for l in "ug"]
    for _ in corre(js,"evc"): pass
    M=json.load(open(D/"medidas.json")); r={s:[json.load(open(D/f"ev_{s}.json"))[0],M[s+"u"],M[s+"g"]] for s in "hv"}; json.dump(r,open(EV_F,"w")); print(r); return r

PLANOS={                                                     # piezas del modelo: cámara de cada primer plano
 "sillas":dict(p=[-2.3,1.35,2.75],t=[-.62,.72,1.25],f=34),"isla":dict(p=[-2.45,1.95,1.5],t=[-.55,.85,.1],f=44),"grifo":dict(p=[.45,1.62,.35],t=[1.6,1.22,-.3],f=34),"cafetera":dict(p=[.35,1.6,-.75],t=[1.65,1.27,-1.36],f=30),
 "lampara":dict(p=[-2.0,1.55,2.5],t=[-.6,1.75,1.25],f=34),"campana":dict(p=[-2.3,1.5,.9],t=[-.42,1.8,-.15],f=44)}
def planos():
    b=cocina(112,"h"); js=[dict(name=k,out=f"{RAW}/cine_i-{k}.png",w=1000 if not os.environ.get("PRUEBA") else 330,h=1100 if not os.environ.get("PRUEBA") else 363,n=64,**{**b,"pose":q,"corre":(0,0),"luz":"set","hacia":"night","t":.35,"ev":.15,"noche":.0,"fondo":.5,"lamp":.8}) for k,q in PLANOS.items()]
    for j in corre(js,"planos"): revela(j["out"],Path(ROOT,"assets/cine/cocina",f"i-{j['name']}.webp"),j["w"],84)
QUE={"cocina":(cocina,N_COC),"casa":(casa,N_CAS)}; T={"h":(1440,810),"v":(720,1440)}
def main():
    global EV_H
    m,q=P[1],P[2]; fn,n=QUE[q]; os.environ["ESCENA"]=q
    if q=="casa" and not EV_H: EV_H=mide()
    if m=="prueba":
        pr=TMP/"prueba"; pr.mkdir(exist_ok=True); cs=[int(x) for x in P[3:]] or [round(k*(n-1)/11) for k in range(12)]; fm=os.environ.get("F","hv"); js=[dict(out=f"{pr}/{q}_{s}{i:03d}.png",w=T[s][0]//2,h=T[s][1]//2,n=10,**fn(i,s)) for s in fm for i in cs]
        for _ in corre(js,"pr"+q): pass
        for s in fm:
            I=[cv2.imread(f"{pr}/{q}_{s}{i:03d}.png") for i in cs]; c=4 if s=="h" else 6; I+=[I[0]*0]*(-len(I)%c); cv2.imwrite(f"{pr}/{q}_{s}.jpg",np.vstack([np.hstack(I[k:k+c]) for k in range(0,len(I),c)]),[cv2.IMWRITE_JPEG_QUALITY,88])
    if m=="planos": planos()
    if m=="film":
        s=P[3]; R=RAW/f"cine_{q}_{s}"; R.mkdir(exist_ok=True); O=Path(ROOT,"assets/cine",q,*(["v"] if s=="v" else [])); W,H=T[s]; js=[dict(out=f"{R}/f{i:03d}.png",w=W,h=H,n=int(os.environ.get("N","16")),**fn(i,s)) for i in range(n) if not (R/f"f{i:03d}.png").exists()]
        for _ in corre(js,f"cine_{q}_{s}"): pass
        for i in range(n): revela(R/f"f{i:03d}.png",O/f"f{i:03d}.webp",W,74)
        print("LISTA",q,s,n)
    if m=="flujo":
        A=Path(ROOT,"assets/cine",q)
        for d,W,H,tw,th,cols in((A,1280,720,160,90,10),(A/"v",640,1280,80,160,20)):
            g=[cv2.resize(cv2.imread(str(d/f"f{i:03d}.webp"),0),(W,H),interpolation=cv2.INTER_AREA) for i in range(n)]; dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); dis.setFinestScale(1); L=[]
            for i in range(n-1):
                f=dis.calc(g[i],g[i+1],None); f=np.dstack([cv2.medianBlur(f[...,k],5) for k in(0,1)]); f[...,0]/=W; f[...,1]/=H; L.append(cv2.resize(f,(tw,th),interpolation=cv2.INTER_AREA))
            esc=[max(1e-4,float(np.percentile(np.abs(f),99.8))) for f in L]; rows=-(-(n-1)//cols); M=np.full((rows*th,cols*tw*2),128,np.uint8)
            for i,f in enumerate(L): w=np.clip(np.round(128+127*f/esc[i]),0,255).astype(np.uint8); y,x=(i//cols)*th,(i%cols)*tw*2; M[y:y+th,x:x+tw]=w[...,0]; M[y:y+th,x+tw:x+2*tw]=w[...,1]
            cv2.imwrite(str(d/"flujo.webp"),M,[cv2.IMWRITE_WEBP_QUALITY,95]); json.dump(dict(tw=tw,th=th,cols=cols,rows=rows,n=n,e=[round(e,5) for e in esc]),open(d/"flujo.json","w"),separators=(",",":")); print(d,M.shape,"máximo",round(max(esc),3))
main()
