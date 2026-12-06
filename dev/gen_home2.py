import math, re
d=[0.0]  # cursor de retardo
def D(t): return f' style="--d:{t:.2f}s"'
def ink(el,t,cls="ln"): return el.replace("<","<",1).replace("/>",f' class="{cls}" pathLength="1"{D(t)}/>',1)
def P(d_,t,cls="ln"): return f'<path d="{d_}" class="{cls}" pathLength="1"{D(t)}/>'
def F(d_,fill,t,tr="translate(4 3)"): return f'<path d="{d_}" class="fl" fill="{fill}" transform="{tr}"{D(t+0.55)}/>'
def R(x,y,w,h,rx,t,cls="ln"): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" class="{cls}" pathLength="1"{D(t)}/>'
def FR(x,y,w,h,rx,fill,t,tr="translate(4 3)"): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" class="fl" fill="{fill}" transform="{tr}"{D(t+0.55)}/>'
def C(cx,cy,r,t,cls="ln"): return f'<circle cx="{cx}" cy="{cy}" r="{r}" class="{cls}" pathLength="1"{D(t)}/>'
def FC(cx,cy,r,fill,t,tr="translate(3 3)"): return f'<circle cx="{cx}" cy="{cy}" r="{r}" class="fl" fill="{fill}" transform="{tr}"{D(t+0.55)}/>'
def E(cx,cy,rx,ry,t,cls="ln"): return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" class="{cls}" pathLength="1"{D(t)}/>'
def FE(cx,cy,rx,ry,fill,t,tr="translate(3 3)"): return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" class="fl" fill="{fill}" transform="{tr}"{D(t+0.55)}/>'

TERRA="#d98f6d"; BLUSH="#f1d5c0"; SAGE="#8fa98c"; SAGE2="#6f8f74"; TEAL="#3b8b9d"; TEAL2="#5aa3b3"; TEALD="#256f82"; OCHRE="#ecb457"; WAL="#9a6a47"; CREAM="#f3ebdd"; PLANK="#dcc9ac"

TERRA="#d98f6d"; BLUSH="#f1d5c0"; SAGE="#8fa98c"; SAGE2="#6f8f74"; TEAL="#3b8b9d"; TEAL2="#5aa3b3"; TEALD="#256f82"; OCHRE="#ecb457"; WAL="#9a6a47"; WALL2="#c9a37d"; CREAM="#f3ebdd"; PLANK="#dcc9ac"; WALLC="#e8dac6"; SKY="#d9e8ec"
back=[]; mid=[]; front=[]; plant=[]
def RL(x,y,w,h,rx,fill,t,cls="ln",tr="translate(3 3)"): return FR(x,y,w,h,rx,fill,t,tr)+R(x,y,w,h,rx,t,cls)
# ---- pared y suelo
back.append(f'<rect x="0" y="60" width="600" height="500" class="fl" fill="{WALLC}" style="--d:0s"/>')
back.append(P("M0 120H600",.2,"ln thin soft"))
back.append(f'<rect x="-20" y="560" width="640" height="170" class="fl" fill="{PLANK}" style="--d:.1s"/>')
for y,t in [(592,.3),(628,.35),(672,.4)]: back.append(P(f"M-20 {y}H620",t,"ln thin soft"))
for x,y0,y1 in [(80,560,592),(260,560,592),(430,560,592),(170,592,628),(350,592,628),(520,592,628),(60,628,672),(240,628,672),(420,628,672),(110,672,730),(300,672,730),(490,672,730)]:
    back.append(P(f"M{x} {y0}V{y1}",.4,"ln thin soft"))
back.append(RL(-20,546,640,14,0,CREAM,.3,"ln thin",tr="translate(0 0)"))
back.append(P("M-20 560H620",.2,"ln heavy"))
# ---- ventana en arco con cortinas
win="M455 470V318A65 65 0 0 1 585 318V470Z"
back.append(F(win,SKY,.6,"translate(0 0)")); back.append(P(win,.6,"ln heavy"))
back.append(P("M520 253V470M455 372H585M455 318H585",.9,"ln thin")); back.append(P("M470 318A50 50 0 0 1 520 268M570 318A50 50 0 0 0 520 268",1.0,"ln thin soft"))
back.append(RL(445,470,150,13,2,CREAM,.8,"ln",tr="translate(2 2)"))
back.append(P("M426 232H600",1.0,"ln wal")); back.append(C(426,232,5,1.0,"ln thin")); 
cl="M434 238C450 300 428 390 442 470C446 500 436 530 440 560H474C470 530 480 500 468 470C456 390 470 300 462 238Z"
back.append(F(cl,BLUSH,1.1,"translate(3 2)")); back.append(P(cl,1.1))
for dx in (446,454,462): back.append(P(f"M{dx} 250C{dx+6} 330 {dx-6} 420 {dx+2} 540",1.3,"ln thin soft"))
cr="M572 238C568 300 590 390 578 470C574 500 584 530 580 560H596V238Z"
back.append(F(cr,BLUSH,1.2,"translate(2 2)")); back.append(P(cr,1.2)); 
# ---- librería
back.append(RL(14,290,122,270,3,"#d8c3a5",.7,"ln wal",tr="translate(4 3)"))
for y in (380,470): back.append(P(f"M14 {y}H136",.9,"ln wal")); 

# libros fila superior (y 380 base)
for i,(x,w,h,col) in enumerate([(22,9,58,TERRA),(32,8,50,TEAL),(41,10,64,OCHRE),(52,8,54,SAGE),(61,10,46,CREAM),(72,8,60,TEALD)]):
    t=1.0+i*.05; back.append(RL(x,380-h,w,h,1,col,t,"ln thin",tr="translate(1 1)"))
back.append(f'<g transform="rotate(14 90 378)">'+RL(86,326,9,52,1,BLUSH,1.3,"ln thin",tr="translate(1 1)")+'</g>')
pot="M104 380L108 354H128L132 380Z"; back.append(F(pot,TERRA,1.3,"translate(2 1)")); back.append(P(pot,1.3,"ln thin"))
for a,L in [(-30,40),(-8,52),(14,46),(34,36)]:
    lf=f"M0 0C-8 {-L*.3:.0f} -6 {-L*.75:.0f} 0 {-L}C6 {-L*.75:.0f} 8 {-L*.3:.0f} 0 0Z"
    back.append(f'<g transform="translate(118 354) rotate({a})"><path d="{lf}" class="fl" fill="{SAGE2}" style="--d:1.7s"/>'+P(lf,1.4,"ln thin")+'</g>')
# fila media (y 380-470)
vs="M40 470C22 470 20 440 32 428V420H48V428C60 440 58 470 40 470Z"; back.append(F(vs,BLUSH,1.4,"translate(2 2)")); back.append(P(vs,1.4,"ln thin"))
back.append(P("M40 420C38 404 34 396 30 388M40 420C42 402 48 394 54 390",1.6,"ln thin"))
for (x,y,w,col) in [(72,456,56,TEAL),(76,444,50,TERRA),(70,432,54,CREAM)]:
    back.append(RL(x,y,w,12,1,col,1.5,"ln thin",tr="translate(1 1)"))
back.append(FC(100,418,10,OCHRE,1.7)); back.append(C(100,418,10,1.7,"ln thin"))
# fila baja: cestas
for (x,col) in [(22,"#c9a37d"),(80,"#b98f68")]:
    back.append(RL(x,498,50,58,8,col,1.6,"ln thin",tr="translate(2 2)"))
    for yy in (512,526,540): back.append(P(f"M{x+4} {yy}H{x+46}",1.8,"ln thin soft"))
# ---- cuadros sobre el sofá
mid.append(FR(274,237,100,98,3,CREAM,1.7)); mid.append(R(272,235,100,98,3,1.7)); mid.append(R(281,244,82,80,2,1.8,"ln thin"))
mid.append(FC(322,274,18,TERRA,1.9)); mid.append(C(322,274,18,1.9,"ln thin"))
a1="M288 324V304A34 34 0 0 1 356 304V324Z"; mid.append(F(a1,TEAL,2.0,"translate(2 2)")); mid.append(P(a1,2.0,"ln thin"))
mid.append(FR(204,257,54,70,3,CREAM,1.8)); mid.append(R(202,255,54,70,3,1.8)); mid.append(R(209,262,40,56,2,1.9,"ln thin"))
mid.append(FR(215,292,18,20,1,SAGE,2.0,"translate(2 2)")); mid.append(R(215,292,18,20,1,2.0,"ln thin"))
h1="M213 292A11 11 0 0 1 235 292Z"; mid.append(F(h1,OCHRE,2.0,"translate(2 2)")); mid.append(P(h1,2.0,"ln thin"))
mid.append(FR(392,264,58,46,3,CREAM,1.9)); mid.append(R(390,262,58,46,3,1.9)); mid.append(R(396,268,46,34,2,2.0,"ln thin"))
mid.append(P("M396 294C408 284 416 296 428 288S438 290 442 292",2.1,"ln thin")); mid.append(FC(430,278,5,OCHRE,2.1,"translate(1 1)"))
# ---- sofá
mid.append('<g class="sofa">')
bk="M170 520V412C170 400 180 392 192 392H408C420 392 430 400 430 412V520Z"
mid.append(F(bk,TEAL,1.25)); mid.append(P(bk,1.25))
for x,w in [(190,70),(264,72),(340,72)]:
    mid.append(RL(x,408,w,62,14,TEAL2,1.45,"ln",tr="translate(2 2)"))
for xx in (225,300,376): mid.append(P(f"M{xx-10} 428c4 -5 8 -5 12 0M{xx+6} 444c4 -5 8 -5 12 0",1.9,"ln thin soft"))
for x in (142,422): mid.append(RL(x,438,36,100,17,TEAL2,1.4))
mid.append(RL(184,470,116,46,12,TEAL2,1.55)); mid.append(RL(300,470,116,46,12,TEAL2,1.6))
mid.append(RL(150,516,300,22,7,TEALD,1.5))
for (x1,y1,x2,y2) in [(166,538,160,560),(434,538,440,560),(250,538,250,558),(350,538,350,558)]:
    mid.append(P(f"M{x1} {y1}L{x2} {y2}",1.7,"ln wal"))
mid.append('<g transform="rotate(-10 214 440)">'+RL(194,420,42,42,10,OCHRE,1.8,"ln")+P("M200 446C208 440 222 440 230 446",2.0,"ln thin soft")+'</g>')
mid.append('<g transform="rotate(8 388 440)">'+RL(368,420,40,42,10,BLUSH,1.9,"ln")+P("M374 432H402M374 440H402",2.1,"ln thin soft")+'</g>')
# manta
bl="M424 440C440 438 462 446 462 462V500C462 512 452 516 444 508C440 480 430 460 424 440Z"
mid.append(F(bl,CREAM,2.0,"translate(2 2)")); mid.append(P(bl,2.0)); mid.append(P("M436 456C446 460 452 474 452 496M430 456C438 462 442 476 444 498",2.2,"ln thin soft"))
mid.append('</g>')
# ---- alfombra y mesa de centro
rug="M118 598H482L540 668H60Z"
mid.append(F(rug,CREAM,2.0,"translate(0 5)")); mid.append(P(rug,2.0,"ln thin"))
rug2="M132 606H468L516 660H84Z"; mid.append(P(rug2,2.1,"ln thin soft"))
for (y,x1,x2,col) in [(622,112,488,TEAL2),(636,100,500,OCHRE),(650,88,512,TERRA)]:
    mid.append(f'<path d="M{x1} {y}H{x2}" class="stripe" stroke="{col}" pathLength="1"{D(2.3)}/>')
mid.append(FE(300,596,76,12,WAL,2.2)); mid.append(E(300,596,76,12,2.2)); mid.append(E(300,598,66,9,2.25,"ln thin soft"))
for (x1,y1,x2,y2) in [(250,604,240,640),(350,604,360,640),(290,607,290,646)]:
    mid.append(P(f"M{x1} {y1}L{x2} {y2}",2.3,"ln wal"))
# libros y planos sobre la mesa
mid.append(RL(252,582,48,8,1,TERRA,2.5,"ln thin",tr="translate(1 1)")); mid.append(RL(256,574,40,8,1,CREAM,2.55,"ln thin",tr="translate(1 1)"))
mid.append('<g transform="rotate(-6 322 583)">'+RL(300,577,56,11,5,CREAM,2.6,"ln thin",tr="translate(1 1)")+P("M304 583H352",2.7,"ln thin soft")+'</g>')
mid.append(P("M312 570L350 564",2.8,"ln wal"))
vz="M356 588C348 576 350 564 358 562C366 564 368 576 360 588Z"; mid.append(F(vz,BLUSH,2.7,"translate(2 1)")); mid.append(P(vz,2.7,"ln thin"))
mid.append(P("M358 562C358 552 356 546 352 540M358 562C360 552 364 546 370 542",2.9,"ln thin")); mid.append(FC(352,538,4,OCHRE,2.9,"translate(1 1)")); mid.append(FC(371,540,4,OCHRE,2.95,"translate(1 1)"))
# ---- planta en maceta (delante de la ventana)
leaves=[(-58,92,18,SAGE2),(-38,132,21,SAGE),(-18,166,23,SAGE2),(2,180,24,SAGE),(21,158,23,SAGE2),(40,128,21,SAGE),(58,88,18,SAGE2),(-28,100,17,SAGE),(32,106,17,SAGE)]
plant.append('<g class="plant">')
for i,(a,L,w,col) in enumerate(leaves):
    t=1.4+i*.07
    leaf=f"M0 0C{-w*.95:.1f} {-L*.32:.1f} {-w*.55:.1f} {-L*.78:.1f} 0 {-L}C{w*.55:.1f} {-L*.78:.1f} {w*.95:.1f} {-L*.32:.1f} 0 0Z"
    plant.append(f'<g transform="translate(508 500) rotate({a})"><g class="sway" style="--s:{(-1)**i*1.6:.1f}deg;--sd:{i*0.35:.2f}s"><path d="{leaf}" class="fl" fill="{col}" transform="translate(2 2)"{D(t+.5)}/>'+P(leaf,t)+P(f"M0 -4C{(-1)**i*3} {-L*.4:.0f} {(-1)**i*2} {-L*.7:.0f} 0 {-L*.92:.0f}",t+.2,"ln thin")+'</g></g>')
plant.append('</g>')
pot2="M478 560L486 500H530L538 560Z"
mid.append(F(pot2,TERRA,1.4)); mid.append(P(pot2,1.4)); mid.append(P("M484 518H532",1.6,"ln thin"))
# ---- cotas y detalles técnicos
front.append(P("M150 700H450",2.5,"ln thin soft")); front.append(P("M150 694V706M450 694V706",2.6,"ln thin soft"))
front.append('<text x="300" y="692" class="dim">sofá · 3,00 m</text>')
front.append(P("M30 92h22M41 81v22",2.6,"ln thin soft")); front.append(C(41,92,13,2.6,"ln thin soft")); front.append('<text x="41" y="76" class="dim" style="font-size:10px">A</text>')
front.append('<text x="520" y="716" class="dim">alzado · 1:25</text>')
# ---- colgante
front.append('<g class="pend"><g class="swing">'+P("M330 60V118",2.0,"ln thin")+f'<path d="M320 118H340L336 126H324Z" class="fl" fill="#2a2520" style="--d:2.6s"/>'
  +'<circle cx="330" cy="152" r="70" fill="url(#glow)" class="glow"/>'
  +FC(330,152,28,OCHRE,2.1,"translate(0 0)")+C(330,152,28,2.1)+P("M314 142A20 20 0 0 1 330 132",2.4,"ln thin soft")+'</g></g>')
svg=f'''<svg class="art" id="art" viewBox="0 56 600 674" role="img" aria-label="Ilustración de un salón: librería, sofá bajo una galería de cuadros, mesa de centro con planos, ventana en arco con cortinas, planta y lámpara colgante" preserveAspectRatio="xMidYMax meet">
<defs>
<radialGradient id="glow"><stop offset="0" stop-color="#f6c15c" stop-opacity=".55"/><stop offset="1" stop-color="#f6c15c" stop-opacity="0"/></radialGradient>
<filter id="wob" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="1.8"/></filter>
</defs>
<g class="ly ly1"><g filter="url(#wob)">{''.join(back)}</g></g>
<g class="ly ly2"><g filter="url(#wob)">{''.join(mid)}</g>{''.join(plant)}</g>
<g class="ly ly3">{''.join(front)}</g>
</svg>'''
open('/tmp/home_art2.svg','w').write(svg)
import re
h=open('index.html').read()
h2=re.sub(r'<svg class="art" id="art".*?</svg>',lambda m:svg,h,count=1,flags=re.S)
open('index.html','w').write(h2)
print(len(svg), h!=h2)
