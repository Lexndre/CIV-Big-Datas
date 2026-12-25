import math,json,os
ICI=os.path.dirname(os.path.abspath(__file__))
P=math.radians(17)
def pr(x,y,z,f):
    a=math.radians(f); X=x*math.cos(a)+z*math.sin(a); d=-x*math.sin(a)+z*math.cos(a)
    return X, -y*math.cos(P)+d*math.sin(P)
def mix(c,k):
    r=[int(c[i:i+2],16) for i in(1,3,5)]
    r=[v*k if k<=1 else 255-(255-v)*(2-k) for v in r]
    return '#%02x%02x%02x'%tuple(int(max(0,min(255,v))) for v in r)
n=lambda v:f'{v:.1f}'.rstrip('0').rstrip('.')
def aff(o,u,v,cx,cy,w=100,h=100):
    return 'matrix('+' '.join(f'{q:.4f}' for q in((u[0]-o[0])/w,(u[1]-o[1])/w,(v[0]-o[0])/h,(v[1]-o[1])/h,o[0]+cx,o[1]+cy))+')'
def face(o,u,v,cx,cy,w,h,col,art): return f'<g transform="{aff(o,u,v,cx,cy,w,h)}"><path d="M0 0h{w}v{h}H0z" fill="{col}" stroke="{col}" stroke-width="0.6"/>{art}</g>'
def shade(f):  # lumière venant de gauche-avant
    return 0.70+0.32*max(0,math.cos(math.radians(f+28)))
def box(cx,cy,y,L,H,W,f,col,front='',side='',top='',fw=100,fh=100,sw=100,sideart_plain=True):
    a,b=L/2,W/2; s=''
    q=lambda x,yy,z:pr(x,yy,z,f)
    T=y+H
    s+=face(q(-a,T,-b),q(a,T,-b),q(-a,T,b),cx,cy,100,100,mix(col,1.22),top)
    if f<0: s+=face(q(a,T,b),q(a,T,-b),q(a,y,b),cx,cy,sw,fh,mix(col,shade(f+90)),side)
    if f>0: s+=face(q(-a,T,-b),q(-a,T,b),q(-a,y,-b),cx,cy,sw,fh,mix(col,shade(f-90)*1.0),side)
    s+=face(q(-a,T,b),q(a,T,b),q(-a,y,b),cx,cy,fw,fh,mix(col,shade(f)),front)
    return s
def shadow(cx,cy,y,L,W,f,k=1.1,op=.35,clip=None):
    p=[pr(x*k,y,z*k,f) for x,z in((-L/2,-W/2),(L/2,-W/2),(L/2,W/2),(-L/2,W/2))]
    d='M'+'L'.join(f'{n(a+cx+5)} {n(b+cy+4)}' for a,b in p)+'z'
    c=f' clip-path="url(#{clip})"' if clip else ''
    return f'<g{c}><path d="{d}" fill="#1c1420" opacity="{op}" filter="url(#gb-flou)"/></g>'
def topclip(i,cx,cy,y,L,W,f):
    p=[pr(x,y,z,f) for x,z in((-L/2,-W/2),(L/2,-W/2),(L/2,W/2),(-L/2,W/2))]
    return f'<clipPath id="{i}"><path d="M'+'L'.join(f'{n(a+cx)} {n(b+cy)}' for a,b in p)+'z"/></clipPath>'
txt=lambda t,y,s,c:f'<text x="50" y="{y}" text-anchor="middle" font-family="Jost, sans-serif" font-weight="600" font-size="{s}" fill="{c}">{t}</text>'
# --- habillage de chaque caisse
K=15; cote={k:v**(1/3)*K for k,v in dict(sante=2907,pharma=1212,banque=688,sup=269).items()}
A={}
A['sante']=dict(col='#f4f1ea',f=-32,front='<path d="M0 78h100v22H0z" fill="#2563b8"/><path d="M50 68C20 48 18 34 22 24c5-12 21-13 28-1 7-12 23-11 28 1 4 10 2 24-28 44z" fill="#d8362a"/><path d="M26 41h14l5-12 8 22 5-10h16" fill="none" stroke="#ffffff" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>'+txt('2 907',96,19,'#ffffff'),
 side='<path d="M0 78h100v22H0z" fill="#1c4d92"/><g fill="#2563b8"><path d="M16 14h28v20H16zM56 14h28v20H56zM16 44h28v20H16zM56 44h28v20H56z"/></g>',top='')
A['pharma']=dict(col='#17a067',f=24,front='<path d="M42 8h16v13h13v16H58v13H42V37H29V21h13z" fill="#ffffff"/>'+txt('1 212',84,30,'#ffffff'),
 side='<g fill="#ffffff"><rect x="14" y="16" width="30" height="16" rx="8"/><rect x="56" y="16" width="30" height="16" rx="8"/><rect x="14" y="42" width="30" height="16" rx="8"/><rect x="56" y="42" width="30" height="16" rx="8"/><rect x="14" y="68" width="30" height="16" rx="8"/><rect x="56" y="68" width="30" height="16" rx="8"/></g><path d="M29 16v68M71 16v68" stroke="#0f7a4d" stroke-width="2"/>',top='<path d="M46 0h8v100h-8z" fill="#ffffff" opacity="0.55"/>')
A['banque']=dict(col='#f5b32a',f=-18,front='<rect x="7" y="7" width="86" height="86" rx="6" fill="none" stroke="#7a4a00" stroke-width="3"/><circle cx="50" cy="36" r="22" fill="#7a4a00"/><circle cx="50" cy="36" r="16" fill="#ffe08a"/><path d="M50 36V23M50 36l11 7M50 36l-11 7" stroke="#7a4a00" stroke-width="4.5" stroke-linecap="round"/><circle cx="50" cy="36" r="5" fill="#7a4a00"/>'+txt('688',86,28,'#3d2500'),
 side='<g fill="#ffe08a" stroke="#7a4a00" stroke-width="2.5">'+''.join(f'<ellipse cx="{x}" cy="{82-k*9}" rx="17" ry="6.5"/>' for x,m in((30,6),(68,4)) for k in range(m))+'</g>',top='')
lat=lambda c:''.join(f'<path d="M0 {y}h100v3.5H0z" fill="{c}"/>' for y in(23,48,73))
A['sup']=dict(col='#e4572e',f=30,front=lat('#8e2c12')+'<path d="M12 27h76v44H12z" fill="#fff3dc"/>'+txt('269',63,38,'#8e2c12'),side=lat('#701f0a')+'<path d="M0 0h7v100H0zM93 0h7v100h-7z" fill="#8e2c12"/>',top='<path d="M7 7h86v86H7z" fill="#5a1908"/>')
def tower(cx,cy,y):
    clips='';pos={};prev=None;out='';fin=''
    dx=dict(sante=-22,pharma=14,banque=-16,sup=8)
    for i,k in enumerate(('sante','pharma','banque','sup')):
        c=cote[k]; a=A[k]; x=cx+dx[k]
        if prev: clips+=topclip(f'gb-c{i}',*prev)
        sh=shadow(x,cy,y,c,c,a['f'],1.12 if prev else 1.08,.42,f'gb-c{i}' if prev else 'gb-toit')
        b=box(x,cy,y,c,c,c,a['f'],a['col'],a['front'],a['side'],a['top'])
        if k=='sup':
            fr=[(-28,-20,'#f7a81b',19),(8,-26,'#2f9e4f',18),(32,-8,'#f7c51b',18),(-30,14,'#e23c2c',18),(4,8,'#f7a81b',21),(28,24,'#2f9e4f',17),(-6,32,'#f7c51b',17)]
            for q,(fx,fz,co,r) in enumerate(fr):
                X,Y=pr(fx,y+c+3,fz,a['f']); X+=x;Y+=cy
                b+=f'<g class="fruit" style="animation-delay: {3.15+q*.05:.2f}s"><circle cx="{n(X)}" cy="{n(Y)}" r="{r}" fill="{mix(co,.82)}"/><circle cx="{n(X-3)}" cy="{n(Y-3)}" r="{r-4}" fill="{co}"/><path d="M{n(X-3)} {n(Y-r+4)}q5 -10 13 -7q-3 8 -13 7z" fill="#1d6b34"/></g>'
        t=1.6+i*.5
        o=pr(0,y,0,0)[1]+cy
        out+=f'<g class="balance" style="transform-origin: {n(x)}px {n(o)}px; animation-delay: {-i*.35:.2f}s"><g class="ombre" style="animation-delay: {t:.1f}s">{sh}</g><g class="chute" style="transform-origin: {n(x)}px {n(o)}px; animation-delay: {t:.1f}s">{b}</g>'
        fin+='</g>'
        m=pr(0,y+c/2,0,0); pos[k]=(m[1]+cy,c)
        prev=(x,cy,y+c,c,c,a['f']); y+=c
    return clips,out+fin,pos
W,HH=620,960
cx,cy=300,832
BL,BH,BW,BF=430,170,232,-24
wheel=lambda x:f'<g transform="translate({x} 166)"><circle r="33" fill="#1d1a22"/><g class="roue"><circle r="17" fill="#d9dde0"/><path d="M-15 0h30M0 -15v30" stroke="#7d868c" stroke-width="5"/></g><circle r="6" fill="#1d1a22"/></g>'
win=''.join(f'<path d="M{x} 22h72v50H{x}z" fill="#20384a"/><path d="M{x+8} 72l26-50h16L{x+24} 72z" fill="#5f8299" opacity="0.6"/>' for x in(20,102,184,266))
side_long=f'<path d="M0 84h430v26H0z" fill="#ef7d1a"/><path d="M0 110h430v6H0z" fill="#1d7a4c"/>{win}<path d="M348 20h62v132h-62z" fill="none" stroke="#9aa5ab" stroke-width="3"/><path d="M356 28h46v44h-46z" fill="#20384a"/><path d="M356 118h18v5h-18z" fill="#4a545a"/><text x="174" y="104" text-anchor="middle" font-family="Jost, sans-serif" font-weight="700" font-size="21" fill="#2a1200">Tout le pays à bord</text>{wheel(84)}{wheel(330)}'
front_end='<path d="M10 18h80v56H10z" fill="#20384a"/><path d="M22 74l22-56h14L36 74z" fill="#5f8299" opacity="0.6"/><path d="M0 84h100v26H0z" fill="#d96a0c"/><path d="M0 110h100v6H0z" fill="#17633d"/><circle cx="17" cy="130" r="8" fill="#fff2b8"/><circle cx="83" cy="130" r="8" fill="#fff2b8"/><path d="M32 122h36v16H32z" fill="#3a4349"/><path d="M0 148h100v12H0z" fill="#4a545a"/>'
base=26
KX,KY=.42,.36
def ob(x,y,L,H,W,col,front='',side='',top='',sw=None,kd=.72):
    """boîte : x,y = coin avant bas gauche"""
    a,b=W*KX,W*KY; sw=sw or W
    t=f'<path d="M{n(x)} {n(y-H)}l{n(a)} {n(-b)}h{n(L)}l{n(-a)} {n(b)}z" fill="{mix(col,1.25)}" stroke="{mix(col,1.25)}" stroke-width="1"/>'
    r=f'<g transform="matrix({a/sw:.4f} {-b/sw:.4f} 0 1 {n(x+L)} {n(y-H)})"><path d="M0 0h{sw}v{H}H0z" fill="{mix(col,kd)}"/>{side}</g>'
    return f'{t}{top}{r}<g transform="translate({n(x)} {n(y-H)})"><path d="M0 0h{L}v{H}H0z" fill="{col}"/>{front}</g>'
def extr(pts,W,cols,x=0,y=0):
    """profil (sens horaire, y vers le haut négatif) extrudé vers le fond"""
    a,b=W*KX,-W*KY; qs=[]
    for k,(p,q) in enumerate(zip(pts,pts[1:]+pts[:1])):
        dx,dy=q[0]-p[0],q[1]-p[1]; nx,ny=dy,-dx   # normale sortante (repère écran)
        if nx*KX-ny*KY>0.01: qs.append(((p[0]+q[0])/2,f'<path d="M{n(p[0]+x)} {n(p[1]+y)}L{n(q[0]+x)} {n(q[1]+y)}l{n(a)} {n(b)}L{n(p[0]+x+a)} {n(p[1]+y+b)}z" fill="{cols(k)}" stroke="{cols(k)}" stroke-width=".7"/>'))
    return ''.join(q for _,q in sorted(qs,key=lambda t:t[0]))
BW=240;cyb=858
fx=cx-BL/2-BW*KX/2; fy=cyb+BW*KY/2
busom=f'<path d="M{n(fx-14)} {n(fy+6)}l{n(BW*KX)} {n(-BW*KY)}h{BL+34}l{n(-BW*KX)} {n(BW*KY)}z" fill="#14101a" opacity=".5" filter="url(#gb-flou)"/>'
bus=ob(fx,fy-base,BL,BH,BW,'#f3f5f4',side_long,front_end,'',100)
# galerie du toit
def rail(y):
    g=12;ty=fy-base-BH; q=[(fx+g+4,ty-5),(fx+BL-g+2,ty-5),(fx+BL+BW*KX-g-4,ty-BW*KY+5),(fx+BW*KX+g-2,ty-BW*KY+5)]
    return 'M'+'L'.join(f'{n(a)} {n(b)}' for a,b in q)+'z'
top=base+BH
ty=fy-base-BH
clip0=f'<clipPath id="gb-toit"><path d="M{n(fx)} {n(ty)}l{n(BW*KX)} {n(-BW*KY)}h{BL}l{n(-BW*KX)} {n(BW*KY)}z"/></clipPath>'
clips,tw,pos=tower(cx,cyb-base-BH,0)
defs=f'<defs><filter id="gb-flou" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>{clip0}{clips}</defs>'
hero=f'<svg viewBox="0 0 {W} {HH}" role="img" aria-label="Un gbaka porte quatre caisses empilées : santé 2 907, pharmacies 1 212, banques 688, supermarchés 269" style="display: block; width: 100%; overflow: visible">{defs}<g class="arrivee">{busom}<g class="tasse"><g class="moteur">{bus}<path d="{rail(top+2)}" fill="none" stroke="#4a545a" stroke-width="5" stroke-linejoin="round"/>{tw}</g></g></g></svg>'
print({k:(round(a),round(b)) for k,(a,b) in pos.items()})
# --- piles de caisses par ville
def pile(v,seed):
    m=v//5; r=v%5; s='';y=0;c=46;F=[-26,18,-14,28,-20,14,-30,22,-12]
    N=m+(1 if r else 0); H=N*c*.957+46; cy_=H-20
    s=shadow(65,cy_,0,c,c,F[seed%9],1.25,.4)
    for i in range(N):
        h=c if i<m else c*r/5; f=F[(i*2+seed)%9]
        cr='<path d="M0 23h100v5H0zM0 48h100v5H0zM0 73h100v5H0z" fill="#0b6b42"/><path d="M40 32h20v10h10v18H60v10H40V60H30V42h10z" fill="#ffffff"/>' if i<m else ''
        sd='<path d="M0 23h100v5H0zM0 48h100v5H0zM0 73h100v5H0z" fill="#08492d"/>' if i<m else ''
        s+=f'<g class="caisse" style="animation-delay: {seed*.12+i*.13:.2f}s">'+box(65+(3 if i%2 else -3),cy_,y,c,h,c,f,'#17a067',cr,sd)+'</g>'; y+=h
    return f'<svg viewBox="0 0 130 {H:.0f}" aria-hidden="true" style="display: block; width: 130px; height: {H:.0f}px; overflow: visible">{s}</svg>'
VI=[('Bouaké',44),('Daloa',27),('San-Pédro',25),('Yamoussoukro',21),('Gagnoa',17),('Korhogo',15),('Man',11)]
villes=''.join(f'<a href="#" style="flex: 0 0 auto; width: 140px; display: flex; flex-direction: column; align-items: center; text-decoration: none; color: #2b1a2e">{pile(v,i)}<strong style="font-size: 38px; font-weight: 700; line-height: 1">{v}</strong><span style="font-size: 18px; font-weight: 500">{a}</span></a>' for i,(a,v) in enumerate(VI))
leg=[('sup','269','Supermarchés','Quatre grands groupes, de Bouaké à San-Pédro.','#b8350f'),('banque','688','Banques','Des guichets partagés entre 29 banques.','#7a4a00'),('pharma','1 212','Pharmacies','Présentes dans les 31 régions, jusqu\'au Folon.','#0b6b42'),('sante','2 907','Santé publique','Des centres publics, 943 de plus qu\'en 2015.','#1c4d92')]
S=560/W
exec(open(os.path.join(ICI,'ville.py'),encoding='utf-8').read())
nu=lambda x,y,e:f'<path transform="translate({x} {y}) scale({e})" d="M0 40a22 22 0 0 1 20 -30a34 34 0 0 1 60 -4a26 26 0 0 1 42 16a16 16 0 0 1 4 18z" fill="#f6fbfb"/>'
nus=nu(120,60,1)+nu(620,20,.7)+nu(1060,90,1.2)+nu(1600,30,.9)+nu(2080,70,.8)
scene=scene.replace('@NUS@',nus+f'<g transform="translate({PER} 0)">{nus}</g>')
tops={k:(a-c/2)*S for k,(a,c) in pos.items()}
ly={'sup':tops['sup']-8,'banque':tops['banque']+14,'pharma':tops['pharma']+24,'sante':tops['sante']+44}
print(tops)
y0=0;legs=''
hts=[ly['banque']-ly['sup'],ly['pharma']-ly['banque'],ly['sante']-ly['pharma'],130]
for (k,v,t,d,c),h,dl in zip(leg,hts,(3.3,2.8,2.3,1.8)):
    legs+=f'<a href="#" class="legende" style="animation-delay: {dl}s; min-height: min({h:.0f}px, 28vw); box-sizing: border-box; display: flex; gap: 0; align-items: flex-start; text-decoration: none; color: #2b1a2e"><svg viewBox="0 0 16 18" aria-hidden="true" style="flex: 0 0 16px; width: 16px; margin-top: 16px; display: block"><path d="M16 0v18L0 9z" fill="{c}"/></svg><span style="background: #ffffff; border-radius: 10px; padding: 9px 14px 11px"><strong style="display: block; font-size: 23px; font-weight: 600; line-height: 1.15">{t}</strong><span style="display: block; font-size: 16px; line-height: 1.3; margin-top: 2px; max-width: 23ch">{d}</span></span></a>\n'
nav=''.join(f'<a href="#" style="padding: 10px 0; text-decoration: none; font-weight: 500">{x}</a>' for x in('Banques','Pharmacies','Supermarchés','Santé'))
body=f'''<div class="{{{{ classe }}}}" style="background: #d9ebee; color: #2b1a2e; font-family: 'Jost', sans-serif; font-size: 18px; line-height: 1.45">
<header style="max-width: 1200px; margin: 0 auto; padding: 18px 24px; display: flex; flex-wrap: wrap; gap: 4px 32px; align-items: center; justify-content: space-between"><a href="#" style="font-weight: 700; font-size: 22px; text-decoration: none">Ivory Coast Big Data</a><nav style="display: flex; flex-wrap: wrap; gap: 0 24px">{nav}</nav></header>
<section style="overflow: hidden; position: relative">
<div style="max-width: 1200px; margin: 0 auto; padding: 0 24px; display: flex; flex-wrap: wrap; gap: 0 20px; align-items: flex-start">
<div style="flex: 1 1 290px; padding-top: 40px; position: relative; z-index: 1"><h1 style="margin: 0; font-weight: 700; font-size: clamp(44px, 5vw, 66px); line-height: 0.98; letter-spacing: -0.025em">Le pays, bien chargé</h1><p style="margin: 18px 0 24px; font-size: 20px; max-width: 28ch">Quatre domaines sur le toit du gbaka. Plus il y a de lieux, plus la caisse est grosse.</p><a href="#" style="display: inline-block; background: #2b1a2e; color: #ffffff; padding: 14px 24px; border-radius: 10px; font-weight: 600; text-decoration: none">Ouvre les caisses</a></div>
<div style="flex: 0 1 560px; min-width: 0; position: relative"><div aria-hidden="true">{scene}</div><div style="position: relative">{hero}</div><div aria-hidden="true">{devant}</div></div>
<div style="flex: 1 1 250px; padding-top: min({ly['sup']:.0f}px, 6vw); position: relative; z-index: 1; display: flex; flex-direction: column">
{legs}</div>
</div>
<div style="position: absolute; z-index: 3; right: max(24px, calc(50% - 576px)); top: 0; display: flex; gap: 20px"><button type="button" onClick="{{{{ rejouer }}}}" style="font: inherit; font-weight: 600; color: #2b1a2e; background: none; border: 0; padding: 12px 0; text-decoration: underline; text-underline-offset: 4px; cursor: pointer">Rejouer</button><button type="button" onClick="{{{{ pause }}}}" style="font: inherit; font-weight: 600; color: #2b1a2e; background: none; border: 0; padding: 12px 0; text-decoration: underline; text-underline-offset: 4px; cursor: pointer">{{{{ motPause }}}}</button></div>
</section>
{blocs}
<section style="background: #ef7d1a"><div style="max-width: 1200px; margin: 0 auto; padding: 42px 24px 46px; display: flex; flex-wrap: wrap; gap: 20px 48px; align-items: center; justify-content: space-between"><h2 style="margin: 0; font-size: clamp(30px, 3.6vw, 46px); font-weight: 700; line-height: 1.05; letter-spacing: -0.02em; color: #2a1200">Il reste de la place sur le toit. Tu montes ?</h2><div style="display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center"><a href="#" style="background: #2b1a2e; color: #ffffff; border-radius: 10px; padding: 14px 24px; font-weight: 600; text-decoration: none">Ajoute ta donnée</a><a href="#" style="font-weight: 600; padding: 14px 0; color: #2a1200">Regarde le code source</a></div></div></section>
</div>'''
import sys
HT=int(sys.argv[1]) if len(sys.argv)>1 else 1700
open(os.path.join(ICI,'..','reference','gbaka.dc.html'),'w',encoding='utf-8').write(f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>Accueil, concept Le gbaka</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jost:wght@400;500;600;700&display=swap">
<style>
body{{margin:0}}
{css1}a{{color:#2b1a2e}}a:hover{{color:#b8350f}}
@keyframes arrivee{{0%{{transform:translateX(-1100px)}}78%{{transform:translateX(18px)}}100%{{transform:none}}}}
@keyframes chute{{0%{{transform:translateY(-460px) rotate(-9deg);opacity:0}}12%{{opacity:1}}58%{{transform:none;animation-timing-function:ease-out}}66%{{transform:scale(1.06,.9)}}80%{{transform:translateY(-14px) rotate(2deg)}}92%{{transform:scale(1.02,.97)}}100%{{transform:none;opacity:1}}}}
@keyframes ombre{{0%,45%{{opacity:0}}60%,100%{{opacity:1}}}}
@keyframes tasse{{0%,100%{{transform:none}}8%{{transform:translateY(9px)}}15%{{transform:translateY(-2px)}}22%{{transform:none}}33%{{transform:translateY(7px)}}40%{{transform:translateY(-2px)}}47%{{transform:none}}58%{{transform:translateY(5px)}}65%{{transform:none}}83%{{transform:translateY(4px)}}90%{{transform:none}}}}
@keyframes moteur{{0%,100%{{transform:none}}30%{{transform:translateY(-1.6px)}}62%{{transform:translateY(1.2px)}}}}
@keyframes balance{{0%,100%{{transform:rotate(-.55deg)}}50%{{transform:rotate(.55deg)}}}}
@keyframes roue{{to{{transform:rotate(360deg)}}}}
@keyframes fruit{{0%{{transform:none}}40%{{transform:translateY(-34px)}}80%{{transform:translateY(2px)}}100%{{transform:none}}}}
@keyframes legende{{from{{opacity:0;transform:translateX(26px)}}to{{opacity:1;transform:none}}}}
@keyframes defile{{to{{transform:translateX(-50%)}}}}
@keyframes piste{{to{{transform:translateX(-1600px)}}}}
@keyframes caisse{{0%{{transform:translateY(-240px);opacity:0}}25%{{opacity:1}}70%{{transform:none}}84%{{transform:translateY(-7px)}}100%{{transform:none;opacity:1}}}}
.arrivee{{animation:arrivee 1.5s cubic-bezier(.2,.7,.3,1) both}}
.chute{{animation:chute .85s cubic-bezier(.5,0,.9,.6) both}}
.ombre{{animation:ombre .85s linear both}}
.tasse{{animation:tasse 2s ease-out 2.05s both}}
.moteur{{animation:moteur .42s ease-in-out infinite}}
.balance{{animation:balance 2.6s ease-in-out infinite}}
.roue{{animation:roue 1.1s linear infinite}}
.fruit{{animation:fruit .55s ease-out both}}
.legende{{animation:legende .5s ease-out both}}
.defile{{animation:defile 48s linear infinite}}
.piste{{animation:piste 14s linear infinite}}
.caisse{{animation:caisse .6s ease-in both}}
{css2}
.enpause *,.attente *{{animation-play-state:paused!important}}
button:focus-visible,a:focus-visible{{outline:3px solid #2b1a2e;outline-offset:3px}}
@media (prefers-reduced-motion:reduce){{.arrivee,.chute,.ombre,.tasse,.moteur,.balance,.roue,.fruit,.legende,.defile,.piste,.caisse,.ja,.jb,.passe,.saute,.clig{{animation:none!important}}}}
</style>
</helmet>
{body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1280,"height":{HT}}}}}'>
class Component extends DCLogic {{
state = {{ pause: false, vu: false, ville: 0 }};
pilesRef = (el) => {{ this.piles = el; }};
componentDidMount() {{
if (!this.piles || typeof IntersectionObserver === 'undefined') {{ this.setState({{ vu: true }}); return; }}
this.guet = new IntersectionObserver((e) => {{ if (e.some((x) => x.isIntersecting)) {{ this.setState({{ vu: true }}); this.guet.disconnect(); }} }}, {{ threshold: 0.15 }});
this.guet.observe(this.piles);
}}
componentWillUnmount() {{ if (this.guet) this.guet.disconnect(); }}
renderVals() {{
const {{ pause, vu, ville }} = this.state;
const V = [['Bouaké', 44], ['Daloa', 27], ['San-Pédro', 25], ['Yamoussoukro', 21], ['Gagnoa', 17], ['Korhogo', 15], ['Man', 11], ['Abidjan', 678]];
return {{
classe: pause ? 'enpause' : 'enroute',
classePiles: vu ? 'vues' : 'attente',
pilesRef: this.pilesRef,
nomVille: V[ville][0], nbVille: String(V[ville][1]),
villes: V.map((x, i) => ({{ nom: x[0], actif: i === ville, fond: i === ville ? '#ffffff' : '#0b5a38', encre: i === ville ? '#0b5a38' : '#ffffff', choisir: () => this.setState({{ ville: i }}) }})),
motPause: pause ? 'Reprendre' : 'Pause',
pause: () => this.setState({{ pause: !pause }}),
rejouer: () => {{ this.setState({{ pause: false }}); document.getAnimations().forEach((a) => {{ a.currentTime = 0; a.play(); }}); }}
}};
}}
}}
</script>
</body>
</html>
''')
