import re
TERRA="#d98f6d"; BLUSH="#f1d5c0"; SAGE="#8fa98c"; SAGE2="#6f8f74"; TEAL="#3b8b9d"; TEAL2="#5aa3b3"; TEALD="#256f82"; OCHRE="#ecb457"; WAL="#9a6a47"; CREAM="#f6efe2"; SKY="#d6e6ea"; INK="#1f1b16"
SH='fill="#3a2a1c" fill-opacity=".14"'
def el(i,inner): return f'<g class="el" style="--d:{.25+i*.13:.2f}s">{inner}</g>'
def at(x,y,s,inner): return f'<g transform="translate({x} {y}) scale({s})">{inner}</g>'
def rr(x,y,w,h,r,fill,extra=''): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" {extra}/>'
def pa(d,fill,extra=''): return f'<path d="{d}" fill="{fill}" {extra}/>'

def sofa():
    s=''
    s+=f'<ellipse cx="230" cy="6" rx="250" ry="14" {SH}/>'
    for x in (30,410): s+=rr(x,-24,14,24,3,WAL)
    s+=rr(30,-210,400,150,34,TEAL)
    for i in range(3):
        s+=rr(48+i*128,-196,120,104,24,TEAL2)+rr(48+i*128,-126,120,34,17,'#000','fill-opacity=".07"')
    s+=rr(0,-130,62,112,28,TEALD)+rr(398,-130,62,112,28,TEALD)
    s+=rr(8,-130,46,100,22,TEAL2)+rr(406,-130,46,100,22,TEAL2)
    s+=rr(58,-100,176,52,18,TEAL2)+rr(226,-100,176,52,18,TEAL2)+rr(58,-70,344,20,10,'#000','fill-opacity=".08"')
    s+=rr(24,-60,412,40,14,TEALD)
    s+=f'<g transform="rotate(-10 100 -150)">'+rr(62,-190,72,72,20,OCHRE)+rr(62,-140,72,22,11,'#000','fill-opacity=".08"')+'</g>'
    s+=f'<g transform="rotate(9 360 -150)">'+rr(326,-186,70,70,20,BLUSH)+f'<path d="M336 -168H386M336 -154H386M336 -140H386" stroke="{TERRA}" stroke-width="5" stroke-linecap="round"/></g>'
    s+=pa("M404 -128C432 -132 462 -118 462 -90V-30C462 -12 446 -10 438 -24C434 -64 420 -100 404 -128Z",CREAM)
    s+=f'<path d="M424 -96C440 -86 446 -60 444 -30M410 -108C424 -96 430 -70 428 -40" stroke="{TERRA}" stroke-width="5" stroke-linecap="round" fill="none"/>'
    return s
def table():
    s=f'<ellipse cx="130" cy="16" rx="130" ry="12" {SH}/>'
    s+=f'<path d="M50 -50L38 4M210 -50L222 4M130 -44V10" stroke="{WAL}" stroke-width="7" stroke-linecap="round"/>'
    s+=f'<ellipse cx="130" cy="-52" rx="118" ry="20" fill="#7a5236"/><ellipse cx="130" cy="-58" rx="118" ry="20" fill="{WAL}"/>'
    s+=rr(60,-86,70,14,3,TERRA)+rr(66,-100,58,14,3,CREAM)+rr(72,-112,46,12,3,TEAL)
    s+=f'<g transform="rotate(-8 170 -76)">'+rr(140,-88,82,16,8,CREAM)+f'<path d="M148 -80H214" stroke="{TERRA}" stroke-width="3"/></g>'
    s+=f'<path d="M150 -112L214 -126" stroke="{WAL}" stroke-width="4" stroke-linecap="round"/>'
    s+=pa("M214 -70C200 -90 204 -108 218 -112C232 -108 236 -90 222 -70Z",BLUSH)
    s+=f'<path d="M218 -112C216 -134 210 -148 204 -158M218 -112C222 -134 230 -146 240 -154" stroke="{INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="204" cy="-162" r="7" fill="{OCHRE}"/><circle cx="242" cy="-158" r="7" fill="{OCHRE}"/>'
    return s
def plant(n=0):
    leaves=[(-60,150,24,SAGE2),(-40,220,28,SAGE),(-18,278,30,SAGE2),(3,300,32,SAGE),(22,262,30,SAGE2),(42,214,28,SAGE),(62,142,24,SAGE2),(-30,168,22,SAGE),(34,176,22,SAGE)]
    s=f'<ellipse cx="0" cy="6" rx="62" ry="10" {SH}/>'
    for i,(a,L,w,col) in enumerate(leaves):
        leaf=f"M0 0C{-w*.95:.1f} {-L*.32:.1f} {-w*.55:.1f} {-L*.78:.1f} 0 {-L}C{w*.55:.1f} {-L*.78:.1f} {w*.95:.1f} {-L*.32:.1f} 0 0Z"
        s+=f'<g transform="translate(0 -86) rotate({a})"><g class="sway" style="--s:{(-1)**i*1.8:.1f}deg;--sd:{i*.35:.2f}s"><path d="{leaf}" fill="{col}"/><path d="M0 -6C{(-1)**i*3} {-L*.4:.0f} {(-1)**i*2} {-L*.7:.0f} 0 {-L*.92:.0f}" stroke="#fff" stroke-opacity=".28" stroke-width="2" fill="none"/></g></g>'
    s+=pa("M-44 0L-36 -90H36L44 0Z",TERRA)+pa("M-40 -26H40L44 0H-44Z",'#000','fill-opacity=".08"')+rr(-40,-98,80,12,4,'#c27a58')
    return s
def lamp():
    s=f'<ellipse cx="0" cy="6" rx="46" ry="8" {SH}/>'
    s+=f'<ellipse cx="0" cy="-4" rx="34" ry="7" fill="{INK}"/><path d="M0 -4V-400" stroke="{INK}" stroke-width="5"/>'
    s+=pa("M-44 -404L-28 -470H28L44 -404Z",OCHRE)+pa("M-44 -404L-34 -432H34L44 -404Z",'#fff','fill-opacity=".2"')
    s+=f'<ellipse cx="0" cy="-404" rx="44" ry="7" fill="#b9852f"/>'
    return s
def window():
    s=pa("M0 0V-250A125 125 0 0 1 250 -250V0Z",CREAM)
    s+=pa("M14 -8V-250A111 111 0 0 1 236 -250V-8Z",SKY)
    s+=pa("M14 -8V-250A111 111 0 0 1 236 -250V-8Z",'url(#sky)')
    s+=f'<path d="M125 -361V-8M14 -150H236M14 -250H236" stroke="{CREAM}" stroke-width="7"/>'
    s+=f'<path d="M30 -250A95 95 0 0 1 125 -345M220 -250A95 95 0 0 0 125 -345" stroke="{CREAM}" stroke-width="5" fill="none"/>'
    s+=rr(-14,-10,278,18,4,CREAM)+rr(-14,-2,278,8,3,'#000','fill-opacity=".08"')
    s+=pa("M-20 -418C-4 -330 -26 -150 -8 0H52C42 -90 56 -200 46 -300C42 -350 30 -392 20 -418Z",BLUSH)
    s+=f'<path d="M-6 -400C6 -300 -10 -150 6 -10M10 -398C22 -300 8 -150 22 -10M26 -392C34 -300 24 -150 34 -10" stroke="{TERRA}" stroke-opacity=".35" stroke-width="3" fill="none"/>'
    s+=pa("M270 -418C254 -330 276 -150 258 0H198C208 -90 194 -200 204 -300C208 -350 220 -392 230 -418Z",BLUSH)
    s+=f'<path d="M-30 -420H280" stroke="{WAL}" stroke-width="7" stroke-linecap="round"/><circle cx="-32" cy="-420" r="8" fill="{WAL}"/><circle cx="282" cy="-420" r="8" fill="{WAL}"/>'
    return s
def frames():
    s=''
    def fr(x,y,w,h,inner): return rr(x+5,y+5,w,h,4,'#000','fill-opacity=".1"')+rr(x,y,w,h,4,CREAM)+rr(x+9,y+9,w-18,h-18,2,'#efe3d0')+inner
    s+=fr(100,30,150,180,f'<circle cx="175" cy="96" r="30" fill="{TERRA}"/><path d="M122 186V150A53 53 0 0 1 228 150V186Z" fill="{TEAL}"/>')
    s+=fr(0,70,80,108,f'<rect x="14" y="108" width="52" height="52" fill="{SAGE}"/><path d="M14 108A26 26 0 0 1 66 108Z" fill="{OCHRE}"/>')
    s+=fr(270,86,88,70,f'<path d="M280 138C298 118 314 140 332 124S350 128 350 130V146H280Z" fill="{SAGE2}"/><circle cx="330" cy="106" r="10" fill="{OCHRE}"/>')
    return s
def beam(): return pa("M0 0L330 0L560 250L120 250Z",'url(#beam)')
def rug(w=640,h=150):
    s=f'<ellipse cx="{w/2}" cy="{h/2}" rx="{w/2}" ry="{h/2}" fill="{CREAM}"/><ellipse cx="{w/2}" cy="{h/2}" rx="{w/2-22}" ry="{h/2-12}" fill="none" stroke="{TERRA}" stroke-opacity=".5" stroke-width="3"/>'
    for i,(c,k) in enumerate([(TEAL2,.34),(OCHRE,.5),(TERRA,.66)]):
        yy=h*k; xw=(w/2)*((1-((k-.5)*2)**2)**.5)-14
        s+=f'<path d="M{w/2-xw:.0f} {yy:.0f}H{w/2+xw:.0f}" stroke="{c}" stroke-width="7" stroke-linecap="round" opacity=".85"/>'
    return s
def pend(x,top,y):
    return (f'<g class="pend"><g class="swing" style="transform-origin:{x}px {top}px"><path d="M{x} {top}V{y-34}" stroke="{INK}" stroke-width="2.4"/>'
     f'<path d="M{x-12} {y-36}H{x+12}L{x+8} {y-26}H{x-8}Z" fill="#2a2520"/>'
     f'<circle cx="{x}" cy="{y}" r="90" fill="url(#glow)" class="glow" style="transform-origin:{x}px {y}px"/>'
     f'<circle cx="{x}" cy="{y}" r="32" fill="{OCHRE}"/><path d="M{x-16} {y-10}A22 22 0 0 1 {x} {y-24}" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none" stroke-linecap="round"/>'
     f'<circle cx="{x}" cy="{y}" r="60" fill="transparent"/></g></g>')
def note(x,y,ax,ay):
    return (f'<g class="lampnote-g"><text class="lampnote" x="{x}" y="{y}" transform="rotate(-4 {x} {y})">enciende la luz</text>'
            f'<path class="lampnote-a" d="M{ax} {ay}C{ax+24} {ay-6} {ax+44} {ay+10} {ax+54} {ay+36}M{ax+54} {ay+36}l-14 -4M{ax+54} {ay+36}l2 -15"/></g>')
DEFS='''<defs>
<radialGradient id="glow"><stop offset="0" stop-color="#f6c15c" stop-opacity=".6"/><stop offset="1" stop-color="#f6c15c" stop-opacity="0"/></radialGradient>
<linearGradient id="wallg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efe4d1"/><stop offset="1" stop-color="#e4d1b6"/></linearGradient>
<linearGradient id="floorg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d3b78f"/><stop offset="1" stop-color="#c3a37a"/></linearGradient>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6dc" stop-opacity=".5"/><stop offset="1" stop-color="#fff6dc" stop-opacity=".0"/></linearGradient>
<radialGradient id="veilg" gradientUnits="userSpaceOnUse" cx="VX" cy="VY" r="VR"><stop offset="0" stop-color="#1a130d" stop-opacity=".12"/><stop offset=".55" stop-color="#1a130d" stop-opacity=".62"/><stop offset="1" stop-color="#120d09" stop-opacity=".8"/></radialGradient>
</defs>'''
def floorlines(W,fy,H):
    s=''
    y=fy+40; k=0
    while y<H:
        s+=f'<path d="M0 {y}H{W}" stroke="#7a5236" stroke-opacity=".13" stroke-width="2"/>'; y+=38+k*14; k+=1
    return s

def wide():
    W,H,F=1600,900,720
    b=f'<rect width="{W}" height="{F}" fill="url(#wallg)"/><rect y="{F}" width="{W}" height="{H-F}" fill="url(#floorg)"/>'+floorlines(W,F,H)+rr(0,F-16,W,16,0,CREAM)+rr(0,F-2,W,3,0,'#000','fill-opacity=".12"')
    b+=f'<path d="M150 0H1450" stroke="#7a5236" stroke-opacity=".12" stroke-width="2"/>'
    L1=b+f'<g transform="translate(840 {F})">'+beam()+'</g>'
    mids=[]
    mids.append(el(0,at(1050,250,1,frames())))
    mids.append(el(1,at(700,F,1,window())))
    mids.append(el(2,at(1470,F,1,lamp())))
    mids.append(el(6,at(925,F+12,1,plant())))
    mids.append(el(3,at(1000,F+4,1,sofa())))
    mids.append(el(4,at(860,F+160,1,rug(700,150))))
    mids.append(el(5,at(1050,F+120,1,table())))
    front=pend(1195,0,196)+note(985,128,1140,150)
    veil=f'<rect class="veil" width="{W}" height="{H}" fill="url(#veilg)"/>'
    return (f'<svg class="art art--wide" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Ilustración de un salón: sofá bajo una galería de cuadros, ventana en arco con cortinas, planta, mesa de centro con planos y lámpara colgante">'
            +DEFS.replace('VX','1195').replace('VY','200').replace('VR','900')
            +f'<g class="ly ly1">{L1}</g><g class="ly ly2">{"".join(mids)}</g>{veil}<g class="ly ly3">{front}</g></svg>')

def uniq(svg):
    for k in ("glow","wallg","floorg","sky","beam","veilg"):
        svg=svg.replace(f'id="{k}"',f'id="{k}t"').replace(f'url(#{k})',f'url(#{k}t)')
    return svg
def tall():
    W,H,F=420,900,792
    b=f'<rect width="{W}" height="{F}" fill="url(#wallg)"/><rect y="{F}" width="{W}" height="{H-F}" fill="url(#floorg)"/>'+floorlines(W,F,H)+rr(0,F-14,W,14,0,CREAM)+rr(0,F-2,W,3,0,'#000','fill-opacity=".12"')
    b+=f'<g transform="translate(120 {F})">'+beam()+'</g>'
    mids=[]
    mids.append(el(0,at(150,548,.5,frames())))
    mids.append(el(1,at(10,F,.52,window())))
    mids.append(el(6,at(96,F+8,.5,plant())))
    mids.append(el(3,at(84,F+4,.72,sofa())))
    mids.append(el(4,at(10,F+66,.58,rug(520,110))))
    mids.append(el(5,at(120,F+62,.62,table())))
    front=pend(365,0,520)+note(150,497,300,518).replace('class="lampnote"','class="lampnote" style="font-size:28px"')
    veil=f'<rect class="veil" width="{W}" height="{H}" fill="url(#veilg)"/>'
    return uniq(f'<svg class="art art--tall" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Ilustración de un salón con sofá, cuadros, ventana, planta y lámpara colgante">'
            +DEFS.replace('VX','365').replace('VY','560').replace('VR','900')
            +f'<g class="ly ly1">{b}</g><g class="ly ly2">{"".join(mids)}</g>{veil}<g class="ly ly3">{front}</g></svg>')
if __name__=="__main__":
    h=open('index.html').read()
    scene='<div class="home__art" aria-hidden="false">'+wide()+tall()+'</div>'
    ui='''  <div class="home__ui">
    <h1 id="h-home" aria-label="Noa Giménez Sevillano"><span class="l" aria-hidden="true"><span>Noa</span></span><span class="l" aria-hidden="true"><span><em>Giménez<svg class="uline" viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M3 9C42 2 72 13 112 7S192 3 297 8"/></svg></em></span></span><span class="l" aria-hidden="true"><span>Sevillano</span></span></h1>
    <p class="role">Diseño de interiores</p>
    <button class="btn btn--solid btn--xl go" type="button" data-view="map"><span>Descubrir trabajos</span><svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M2 8h11M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
  </div>
  <button class="note sr-only" type="button" data-lamp aria-pressed="false"><span class="note__t">enciende la luz</span></button>
'''
    new=re.sub(r'<section class="view home" id="home".*?</section>',lambda m:'<section class="view home" id="home" aria-labelledby="h-home">\n  '+scene+'\n'+ui+'</section>',h,count=1,flags=re.S)
    open('index.html','w').write(new); print(len(new))
