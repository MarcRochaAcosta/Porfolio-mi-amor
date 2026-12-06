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

back=[]; mid=[]; front=[]; plant=[]
# suelo
back.append(f'<rect x="-20" y="560" width="640" height="170" class="fl" fill="{PLANK}" style="--d:0s"/>')
for y,t in [(592,.3),(628,.35),(672,.4)]: back.append(P(f"M-20 {y}H620",t,"ln thin soft"))
for x,y0,y1 in [(80,560,592),(260,560,592),(430,560,592),(170,592,628),(350,592,628),(520,592,628),(60,628,672),(240,628,672),(420,628,672),(110,672,730),(300,672,730),(490,672,730)]:
    back.append(P(f"M{x} {y0}V{y1}",.4,"ln thin soft"))
back.append(P("M-20 560H620",.2,"ln heavy"))
# arco
arch="M110 560V300A95 95 0 0 1 300 300V560"
back.append(F(arch+"Z",TERRA,.5,"translate(6 4)"))
back.append(P(arch,.5))
arch2="M126 560V302A79 79 0 0 1 284 302V560"
back.append(F(arch2+"Z",BLUSH,.85,"translate(0 0)"))
back.append(P(arch2,.8,"ln thin"))
back.append(P("M126 330C134 332 140 340 140 352V560",1.0,"ln thin soft"))
# planta
leaves=[(-58,118,22,SAGE2),(-38,176,26,SAGE),(-18,226,28,SAGE2),(2,246,30,SAGE),(21,214,28,SAGE2),(40,172,26,SAGE),(60,112,22,SAGE2),(-28,130,20,SAGE),(32,138,20,SAGE)]
plant.append('<g class="plant">')
t0=1.0
for i,(a,L,w,col) in enumerate(leaves):
    t=t0+i*.07
    leaf=f"M0 0C{-w*.95:.1f} {-L*.32:.1f} {-w*.55:.1f} {-L*.78:.1f} 0 {-L}C{w*.55:.1f} {-L*.78:.1f} {w*.95:.1f} {-L*.32:.1f} 0 0Z"
    plant.append(f'<g transform="translate(205 512) rotate({a})"><g class="sway" style="--s:{(-1)**i*1.6:.1f}deg;--sd:{i*0.35:.2f}s"><path d="{leaf}" class="fl" fill="{col}" transform="translate(2 2)"{D(t+.5)}/>'+P(leaf,t)+P(f"M0 -4C{(-1)**i*3} {-L*.4:.0f} {(-1)**i*2} {-L*.7:.0f} 0 {-L*.92:.0f}",t+.2,"ln thin")+'</g></g>')
plant.append('</g>')
pot="M176 560L184 508H226L234 560Z"
mid.append(F(pot,CREAM,1.0)); mid.append(P(pot,1.0)); mid.append(P("M182 524H228",1.2,"ln thin"))
# marcos
mid.append(FR(374,172,66,92,3,CREAM,1.7)); mid.append(R(372,170,66,92,3,1.7)); mid.append(R(380,178,50,76,2,1.8,"ln thin"))
mid.append(FC(405,206,15,TERRA,1.9)); mid.append(C(405,206,15,1.9,"ln thin"))
a1="M382 254V236A23 23 0 0 1 428 236V254Z"
mid.append(F(a1,TEAL,2.0,"translate(2 2)")); mid.append(P(a1,2.0,"ln thin"))
mid.append(FR(456,202,54,70,3,CREAM,1.9)); mid.append(R(454,200,54,70,3,1.9)); mid.append(R(461,207,40,56,2,2.0,"ln thin"))
mid.append(FR(463,236,26,19,1,SAGE,2.1,"translate(2 2)")); mid.append(R(463,236,26,19,1,2.1,"ln thin"))
h="M463 236A13 13 0 0 1 489 236Z"
mid.append(F(h,OCHRE,2.1,"translate(2 2)")); mid.append(P(h,2.1,"ln thin"))
# sillón
mid.append(f'<g class="chair">')
back_p="M346 522V430C346 388 380 366 418 366C456 366 490 388 490 430V522Z"
mid.append(F(back_p,TEAL,1.25)); mid.append(P(back_p,1.25))
for (x,y,s) in [(368,392,1),(398,380,1),(430,382,1),(458,396,1),(380,414,1),(414,404,1),(446,418,1),(364,440,1),(472,438,1),(392,436,1),(432,436,1)]:
    mid.append(P(f"M{x} {y}c3 -4 7 -4 10 0",1.9,"ln thin soft"))
for (x,y,w) in [(326,452,34),(476,452,34)]:
    mid.append(FR(x,y,w,88,16,TEAL2,1.4)); mid.append(R(x,y,w,88,16,1.4))
mid.append(FR(352,470,132,44,14,TEAL2,1.5)); mid.append(R(352,470,132,44,14,1.5))
mid.append(P("M358 500C380 506 458 506 478 500",1.7,"ln thin soft"))
mid.append(FR(336,514,164,20,6,TEALD,1.5)); mid.append(R(336,514,164,20,6,1.5))
for (x1,y1,x2,y2) in [(346,534,340,560),(490,534,496,560),(376,534,374,558),(460,534,462,558)]:
    mid.append(P(f"M{x1} {y1}L{x2} {y2}",1.6,"ln wal"))
mid.append(f'<g transform="rotate(-9 382 478)">'+FR(362,456,40,40,10,OCHRE,1.8)+R(362,456,40,40,10,1.8)+P("M368 480C376 474 388 474 396 480",2.0,"ln thin soft")+'</g>')
mid.append('</g>')
# mesa auxiliar
mid.append(FE(62,472,36,7,WAL,1.9)); mid.append(E(62,472,36,7,1.9)); mid.append(P("M62 479V555",2.0)); mid.append(E(62,559,24,5,2.0))
vase="M52 470C38 444 42 420 62 418C82 420 86 444 72 470Z"
mid.append(F(vase,BLUSH,2.1,"translate(3 2)")); mid.append(P(vase,2.1))
for (x2,y2,t) in [(56,352,2.3),(66,340,2.35),(76,360,2.4),(48,372,2.45)]:
    mid.append(P(f"M62 418C{62+(x2-62)*.3:.0f} {400} {x2-(x2-62)*.2:.0f} {y2+30} {x2} {y2}",t,"ln thin"))
    mid.append(FC(x2,y2-4,5,OCHRE,t,"translate(1 1)")); mid.append(C(x2,y2-4,5,t,"ln thin"))
# alfombra
rug="M150 584H520L572 646H98Z"
mid.append(F(rug,CREAM,2.1,"translate(0 5)")); mid.append(P(rug,2.1,"ln thin"))
for (y,x1,x2,col) in [(600,138,534,TEAL2),(614,128,548,OCHRE),(628,118,560,TERRA)]:
    mid.append(f'<path d="M{x1} {y}H{x2}" class="stripe" stroke="{col}" pathLength="1"{D(2.4)}/>')
# cotas
front.append(P("M110 692H300",2.5,"ln thin soft")); front.append(P("M110 686V698M300 686V698",2.6,"ln thin soft"))
front.append(f'<text x="205" y="684" class="dim">arco · 1,90</text>')
# colgante
front.append('<g class="pend"><g class="swing">'+P("M330 -20V118",2.0,"ln thin")+f'<path d="M320 118H340L336 126H324Z" class="fl" fill="#2a2520" style="--d:2.6s"/>'
  +'<circle cx="330" cy="152" r="70" fill="url(#glow)" class="glow"/>'
  +FC(330,152,28,OCHRE,2.1,"translate(0 0)")+C(330,152,28,2.1)+P("M314 142A20 20 0 0 1 330 132",2.4,"ln thin soft")+'</g></g>')
# etiqueta
def chip(x,col,name): return f'<g class="sw"><circle cx="{x}" cy="30" r="9" fill="{col}" stroke="#1f1b16" stroke-width="1.2"/><text x="{x+16}" y="34" class="dim">{name}</text></g>'
sw=''.join([chip(18,CREAM,"Cal"),chip(92,TERRA,"Terracota"),chip(214,SAGE,"Salvia"),chip(300,TEAL,"Azul"),chip(368,OCHRE,"Ocre")])

svg=f'''<svg class="art" id="art" viewBox="0 0 600 730" role="img" aria-label="Ilustración de un rincón de salón: arco con planta, sillón, mesa auxiliar, cuadros y lámpara colgante" preserveAspectRatio="xMidYMax meet">
<defs>
<radialGradient id="glow"><stop offset="0" stop-color="#f6c15c" stop-opacity=".55"/><stop offset="1" stop-color="#f6c15c" stop-opacity="0"/></radialGradient>
<filter id="wob" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="2.6"/></filter>
</defs>
<g class="ly ly1"><g filter="url(#wob)">{''.join(back)}</g></g>
<g class="ly ly2"><g filter="url(#wob)">{''.join(mid)}</g>{''.join(plant)}</g>
<g class="ly ly3">{''.join(front)}</g>
</svg>'''
open('/tmp/home_art.svg','w').write(svg)
print(len(svg))
