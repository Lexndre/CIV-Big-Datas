import random
random.seed(7)
T_=lambda t,x,y,s,c,w=700,a='middle':f'<text x="{x}" y="{y}" text-anchor="{a}" font-family="Jost, sans-serif" font-weight="{w}" font-size="{s}" fill="{c}">{t}</text>'
r_=lambda x,y,w,h,c,q=0:f'<rect x="{n(x)}" y="{n(y)}" width="{n(w)}" height="{n(h)}" fill="{c}"'+(f' rx="{q}"' if q else '')+'/>'
SOL=738
def fen(x,y,w,h,c='#20384a'): return r_(x,y,w,h,c)+f'<path d="M{n(x+w*.15)} {n(y+h)}l{n(w*.35)} {n(-h)}h{n(w*.2)}l{n(-w*.35)} {n(h)}z" fill="#5f8299" opacity=".6"/>'
def grille(nx,ny,x0,y0,dx,dy,w,h,c='#20384a'): return ''.join(fen(x0+i*dx,y0+j*dy,w,h,c) for i in range(nx) for j in range(ny))
def cotefen(ny,W,y0,dy,h,c='#182b39'): return ''.join(r_(W*.18,y0+j*dy,W*.24,h,c)+r_(W*.58,y0+j*dy,W*.24,h,c) for j in range(ny))
def auvent(w,y,c,h=15): return r_(0,y,w,h,'#ffffff')+''.join(r_(k*w/10,y,w/20,h,c) for k in range(10))
def ombreb(x,L,W): return f'<path d="M{x-8} {SOL+5}l{n(W*KX)} {n(-W*KY)}h{L+26}l{n(-W*KX)} {n(W*KY)}z" fill="#1c1420" opacity=".18"/>'
def maison(x,mur,toit):
    L,H,W=150,72,90
    f=r_(18,24,30,26,'#20384a')+r_(12,24,6,26,'#1d7a4c')+r_(48,24,6,26,'#1d7a4c')+r_(78,20,28,52,'#7a3b1d')+'<circle cx="101" cy="47" r="2" fill="#f5b32a"/>'+r_(118,24,22,22,'#20384a')+r_(0,66,L,6,mix(mur,.8))
    p=[(-12,0),(20,-44),(L-20,-44),(L+12,0)]
    y=SOL-H
    return ombreb(x,L,W)+ob(x,SOL,L,H,W,mur,f,r_(30,24,28,24,'#182b39'))+extr(p,W,lambda k:mix(toit,.72) if k==2 else mix(toit,1.12),x,y)+'<path d="M'+'L'.join(f'{x+a} {n(y+b)}' for a,b in p)+f'z" fill="{toit}"/>'+''.join(f'<path d="M{n(x-12+32*k/3+3)} {n(y-44*k/3)}H{n(x+L+12-32*k/3-3)}" stroke="{mix(toit,.8)}" stroke-width="2"/>' for k in(1,2))
def pharmacie(x):
    L,H,W=176,104,100
    croix='<path d="M-6 -17h12v11h11v12h-11v11h-12v-11h-11v-12h11z"'
    f=r_(0,0,L,30,'#ffffff')+T_('PHARMACIE',L/2,23,24,'#0b6b42')+auvent(L,34,'#0b5f43')+fen(12,56,84,38,'#bfe6f2')+''.join(r_(18+k*13,72+(k%2)*4,8,18-(k%2)*4,('#e4572e','#2563b8','#f5b32a')[k%3]) for k in range(6))+r_(112,54,46,50,'#0b3d29')+r_(116,58,18,46,'#bfe6f2')+r_(137,58,18,46,'#bfe6f2')
    return ombreb(x,L,W)+ob(x,SOL,L,H,W,'#17a067',f,'<g transform="translate(50 52)" fill="#ffffff">'+croix+'/></g>')+f'<g transform="translate({x+20} {SOL-H-34})">{r_(-3,14,6,22,"#4a545a")}{r_(-24,-24,48,48,"#ffffff",7)}<g class="clig">{croix} fill="#17a067"/></g></g>'
def banque(x):
    L,H,W=196,112,110
    f=r_(0,0,L,26,'#7a4a00')+T_('BANQUE',L/2,21,22,'#ffe08a')+r_(10,34,176,70,'#fbd57e')+''.join(r_(16+k*33,34,13,70,'#ffffff')+r_(13+k*33,34,19,6,'#ffffff')+r_(13+k*33,98,19,6,'#ffffff') for k in range(6))+r_(82,50,30,54,'#3d2500')+r_(0,104,L,8,'#c98a12')
    p=[(-8,0),(L/2,-36),(L+8,0)];y=SOL-H
    return ombreb(x,L,W)+ob(x,SOL,L,H,W,'#f5b32a',f,cotefen(1,W,40,40,40))+extr(p,W,lambda k:'#c98a12',x,y)+f'<path d="M{x-8} {y}L{x+L/2} {y-36}L{x+L+8} {y}z" fill="#ffcf5c"/><circle cx="{x+L/2}" cy="{y-14}" r="9" fill="#7a4a00"/><circle cx="{x+L/2}" cy="{y-14}" r="5" fill="#ffe08a"/>'
def supermarche(x):
    L,H,W=226,106,120
    f=r_(0,0,L,34,'#8e2c12')+T_('SUPERMARCHÉ',L/2,26,25,'#fff3dc')+auvent(L,38,'#b8350f')+fen(12,60,92,38,'#bfe6f2')+''.join(f'<circle cx="{22+k*12}" cy="{92-(k%2)*8}" r="6" fill="{("#f7a81b","#2f9e4f","#e23c2c")[k%3]}"/>' for k in range(7))+r_(120,56,58,50,'#5a1908')+r_(124,60,24,46,'#bfe6f2')+r_(151,60,24,46,'#bfe6f2')+r_(190,62,26,34,'#fff3dc')
    return ombreb(x,L,W)+ob(x,SOL,L,H,W,'#e4572e',f,cotefen(1,W,48,40,34))
def sante(x):
    L,H,W=206,146,110
    f=r_(0,116,L,30,'#2563b8')+grille(4,1,14,14,46,40,30,24,'#2563b8')+r_(0,48,L,26,'#ffffff')+T_('CENTRE DE SANTÉ',L/2,68,20,'#1c4d92')+fen(14,84,44,26,'#2563b8')+fen(148,84,44,26,'#2563b8')+r_(78,84,50,62,'#1c4d92')+r_(82,88,20,58,'#bfe6f2')+r_(105,88,20,58,'#bfe6f2')
    coeur='<path d="M0 17C-20 3 -21 -7 -18 -13c4 -7 14 -7 18 0c4 -7 14 -7 18 0c3 6 2 16 -18 30z" fill="#d8362a"/>'
    return ombreb(x,L,W)+ob(x,SOL,L,H,W,'#f4f1ea',f,cotefen(2,W,14,68,26,'#1c4d92')+r_(0,116,W,30,'#1c4d92'))+f'<g transform="translate({x+L/2} {SOL-H-22})">{r_(-27,-24,54,46,"#ffffff",8)}{coeur}</g>'
def immeuble(x,col,et,L=132,linge=True):
    H=et*38+34;W=90;f=''
    for j in range(et):
        y=12+j*38; f+=grille(3,1,12,y,40,0,26,22)+r_(6,y+24,L-12,4,mix(col,.75))+''.join(r_(8+k*9.6,y+16,2,9,mix(col,.75)) for k in range(int((L-14)/9.6)))
        if linge and j%2: f+=''.join(r_(14+k*13,y+13,9,11+(k%2)*3,c) for k,c in enumerate(('#e4572e','#ffffff','#2563b8','#f5b32a')))
    f+=r_(L/2-14,H-30,28,30,'#4b2a1c')+r_(10,H-28,28,18,'#20384a')+r_(L-38,H-28,28,18,'#20384a')
    return ombreb(x,L,W)+ob(x,SOL,L,H,W,col,f,cotefen(et,W,14,38,20))+r_(x+34,SOL-H-34,24,20,'#4a545a',4)+r_(x+44,SOL-H-15,4,8,'#4a545a')
def tour(x,L=118,H=262):
    W=96;f=''.join(r_(8+i*18,12+j*19,14,14,('#8fc3dc','#6fa9c8','#b9deee')[(i*2+j*3)%5%3]) for i in range(6) for j in range(11))+r_(L/2-20,H-34,40,34,'#16324a')+r_(L/2-16,H-30,15,30,'#bfe6f2')+r_(L/2+1,H-30,15,30,'#bfe6f2')
    return ombreb(x,L,W)+ob(x,SOL,L,H,W,'#2d6f95',f,''.join(r_(10+i*21,12+j*19,15,14,'#4c8cad') for i in range(4) for j in range(12)))
def ecole(x):
    L,H,W=216,82,90
    f=r_(0,0,L,22,'#c4552d')+T_('ÉCOLE',L/2,18,19,'#ffffff')+grille(2,1,14,34,38,0,26,24)+grille(2,1,138,34,38,0,26,24)+r_(94,30,30,52,'#1c4d92')
    return ombreb(x,L,W)+ob(x,SOL,L,H,W,'#f0c98c',f,cotefen(1,W,34,30,24))+f'<g transform="translate({x+L+58} {SOL+4})">{r_(-2,-150,4,150,"#5b646a")}{r_(2,-148,16,32,"#ef7d1a")}{r_(18,-148,16,32,"#ffffff")}{r_(34,-148,16,32,"#1d7a4c")}</g>'
def maquis(x):
    f=r_(0,0,150,20,'#1c4d92')+T_('MAQUIS',75,16,16,'#ffffff')+r_(8,28,134,22,'#5a1908')+''.join(r_(16+k*12,33,5,17,('#2f9e4f','#e4572e','#f5b32a')[k%3],2) for k in range(10))+r_(0,50,150,8,'#8a5a3c')
    def par(px,c): return f'<g transform="translate({px} {SOL+8})">{r_(-2,-74,4,74,"#8a5a3c")}<path d="M-38 -62Q0 -100 38 -62z" fill="{c}"/><path d="M-13 -62Q-8 -84 0 -81Q8 -84 13 -62z" fill="#ffffff"/>{r_(-20,-26,40,5,"#ffffff")}{r_(-26,-14,12,14,"#2563b8")}{r_(14,-14,12,14,"#2563b8")}</g>'
    return ob(x,SOL,150,78,70,'#f7e2b8',f)+par(x+34,'#e4572e')+par(x+122,'#1d7a4c')
def etal(x):
    fr=''.join(f'<circle cx="{8+k*11}" cy="{-37-(k%2)*6}" r="7" fill="{c}"/>' for k,c in enumerate(('#f7a81b','#e23c2c','#2f9e4f','#f7c51b','#e23c2c','#f7a81b','#2f9e4f','#f7c51b','#f7a81b')))
    return f'<g transform="translate({x} {SOL+6})">{r_(2,-86,4,86,"#8a5a3c")}{r_(96,-86,4,86,"#8a5a3c")}<path d="M-10 -80L4 -104H112L104 -80z" fill="#f5b32a"/><path d="M12 -80L22 -104H40L32 -80zM52 -80L58 -104H76L72 -80z" fill="#ffffff"/>{fr}{r_(-2,-32,106,12,"#8e2c12")}{r_(4,-20,94,20,"#b8633a")}</g>'
def palmier(x,h,e=1): return f'<g transform="translate({x} {SOL+2}) scale({e})"><path d="M-5 0q8 -{h//2} 0 -{h}h8q9 {h//2} 4 {h}z" fill="#8a5a3c"/><g transform="translate(3 -{h})" fill="#2c7d4a"><path d="M0 4C-20 -22 -48 -18 -62 6C-42 -6 -20 -4 0 4z"/><path d="M0 4C20 -22 48 -18 62 6C42 -6 20 -4 0 4z"/><path d="M0 4C-14 -34 -34 -44 -54 -38C-34 -30 -16 -16 0 4z"/><path d="M0 4C14 -34 34 -44 54 -38C34 -30 16 -16 0 4z"/><path d="M0 4C-20 2 -38 18 -42 38C-30 20 -16 10 0 4z" fill="#246a3e"/><path d="M0 4C20 2 38 18 42 38C30 20 16 10 0 4z" fill="#246a3e"/></g></g>'
def manguier(x,e=1): return f'<g transform="translate({x} {SOL+2}) scale({e})"><path d="M-6 0l2 -44h8l3 44z" fill="#7a4a2c"/><circle cx="-20" cy="-58" r="24" fill="#246a3e"/><circle cx="20" cy="-60" r="26" fill="#246a3e"/><circle cx="0" cy="-78" r="28" fill="#2f8a50"/><circle cx="-14" cy="-62" r="4" fill="#f7a81b"/><circle cx="12" cy="-74" r="4" fill="#f7a81b"/><circle cx="26" cy="-52" r="4" fill="#f7a81b"/></g>'
def panneau(x,nom,v): return f'<g transform="translate({x} {SOL+16})">{r_(-3,-92,6,92,"#5b646a")}<rect x="-66" y="-120" width="132" height="48" rx="6" fill="#ffffff"/><rect x="-62" y="-116" width="124" height="40" rx="4" fill="#17633d"/>{T_(nom,0,-98,16,"#ffffff")}{T_(f"{v} pharmacies",0,-82,12.5,"#ffffff",500)}</g>'
VP=[('Bouaké',44),('Daloa',27),('San-Pédro',25),('Yamoussoukro',21),('Gagnoa',17),('Korhogo',15),('Man',11)]
# --- habitants, pieds en (0,0)
P1,P2,P3='#6b4226','#8a5a3a','#4f3019'
def jambes(c,peau,t=0,h=32,chauss='#2b1a2e',marche=True,larg=8):
    j=lambda cl,c2,dx:f'<g class="{cl if marche else ""}" style="transform-origin: 0px {-h}px; animation-delay: {-t:.2f}s"><path d="M{dx} {-h-2}h{larg}v{h-2}h{-larg}z" fill="{c2}"/>{r_(dx,-6,larg,4,peau)}{r_(dx,-3,larg+5,4,chauss,2)}</g>'
    return j('jb',mix(c,.78),-larg/2-(0 if marche else 4)),j('ja',c,-larg/2+(0 if marche else 4))
def bras(c,peau,t,y=-58,cl='jb',L=26): return f'<g class="{cl} br" style="transform-origin: 0px {y}px; animation-delay: {-t:.2f}s">{r_(-3.5,y-2,7,L*.55,c,3)}{r_(-3,y+L*.5,6,L*.55,peau,3)}</g>'
def pagne_motif(c2,y,w): return ''.join(f'<path d="M{-w+4+k*7} {y}l3 -4l3 4l-3 4z" fill="{c2}"/>' for k in range(int((2*w-5)/7)))
def homme(t,ch,pa,peau=P1):
    b,a=jambes(pa,peau,t); return b+bras(mix(ch,.8),peau,t,cl='ja')+a+f'<path d="M-11 -30v-26q0 -8 8 -8h6q8 0 8 8v26z" fill="{ch}"/>'+r_(-3,-70,7,8,peau)+f'<circle cx="1" cy="-77" r="9.5" fill="{peau}"/><path d="M-9 -78a10 10 0 0 1 19 -4q-6 -2 -10 0q-4 5 -9 4z" fill="#1a1115"/>'+bras(ch,peau,t)
def femme(t,c,c2,peau=P2,charge='',bebe=False,foulard=None):
    b,a=jambes(peau,peau,t,larg=6)
    s=b+a+f'<path d="M-9 -44h18l5 34q-14 5 -28 0z" fill="{c}"/>'+pagne_motif(c2,-34,9)+pagne_motif(c2,-24,11)+pagne_motif(c2,-15,12)+f'<path d="M-9 -42v-14q0 -8 7 -8h5q7 0 7 8v14z" fill="{c}"/>'
    if bebe: s+=f'<circle cx="-14" cy="-57" r="6" fill="{P3}"/><path d="M-20 -53q0 -4 6 -4h8v16h-6q-8 0 -8 -12z" fill="{c2}"/>'
    s+=r_(-3,-70,7,8,peau)+f'<circle cx="1" cy="-77" r="9" fill="{peau}"/>'
    s+=f'<path d="M-9 -78a10 10 0 0 1 20 -2q-10 -3 -20 2z" fill="{foulard}"/><circle cx="-8" cy="-85" r="5.5" fill="{foulard}"/>' if foulard else '<path d="M-10 -72a11 11 0 1 1 20 -10q-9 -2 -12 2q0 6 -8 8z" fill="#1a1115"/>'
    if charge: s+='<path d="M-20 -98h42l-6 12h-30z" fill="#2563b8"/><path d="M-20 -98h42v3h-42z" fill="#ffffff"/>'+''.join(f'<circle cx="{-13+k*9}" cy="{-101-(k%2)*4}" r="6" fill="{q}"/>' for k,q in enumerate(('#f7a81b','#e23c2c','#f7c51b','#2f9e4f')))+f'<path d="M-2 -60L15 -72L13 -90" fill="none" stroke="{peau}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'
    else: s+=bras(c,peau,t)
    return s
def enfant(t,fille,peau=P1):
    h,bs=('#ffffff','#1c4d92') if fille else ('#c9a66b','#c9a66b')
    b,a=jambes(peau,peau,t,22,larg=5)
    s=b+a+(f'<path d="M-7 -30h14l4 14h-22z" fill="{bs}"/>' if fille else r_(-7,-28,14,12,mix(bs,.85)))+f'<path d="M-7 -28v-13q0 -6 5 -6h4q5 0 5 6v13z" fill="{h}"/>'+r_(-14,-44,8,15,'#e4572e',3)+r_(-2,-51,5,6,peau)+f'<circle cx="1" cy="-57" r="8.5" fill="{peau}"/><path d="M-8 -57a9 9 0 0 1 17 -4q-8 -2 -17 4z" fill="#1a1115"/>'
    if fille: s+='<circle cx="-8" cy="-63" r="4" fill="#1a1115"/><circle cx="7" cy="-66" r="4" fill="#1a1115"/>'
    return s+bras(h,peau,t,-42,'jb',18)
def vieux(t,peau=P1):
    b,a=jambes('#efe6d2',peau,t,26,larg=7)
    return '<g transform="rotate(4)">'+b+a+f'<path d="M-15 -14q3 -34 6 -42q2 -7 9 -7q8 0 10 7q4 10 5 42z" fill="#f4f1ea"/><path d="M-2 -62l3 16l4 -16z" fill="#f5b32a"/>'+r_(-2,-68,7,8,peau)+f'<circle cx="3" cy="-75" r="9" fill="{peau}"/><path d="M3 -67q10 2 9 -8q3 12 -5 14q-5 0 -4 -6z" fill="#ffffff"/><path d="M-6 -78l1 -9h16l1 8z" fill="#b8350f"/><path d="M4 -56L18 -40" stroke="{mix("#f4f1ea",.85)}" stroke-width="8" stroke-linecap="round"/><circle cx="19" cy="-39" r="4" fill="{peau}"/></g><path d="M22 -42L25 0" stroke="#6b3d1f" stroke-width="3.5" stroke-linecap="round"/>'
def vieille(t,peau=P2): return '<g transform="rotate(5)">'+femme(t,'#7b3f8c','#f5b32a',peau,foulard='#f5b32a')+f'</g><path d="M14 -44L20 0" stroke="#6b3d1f" stroke-width="3.5" stroke-linecap="round"/>'
def pl(x,g,m=1,e=1,y=0): return f'<g transform="translate({x} {y}) scale({m*e} {e})"><ellipse cx="0" cy="1" rx="15" ry="4" fill="#1c1420" opacity=".25"/>{g}</g>'
# --- véhicules
def roue(x,y,R=15): return f'<g transform="translate({x} {y})"><circle r="{R}" fill="#1d1a22"/><g class="roue"><circle r="{R*.58:.1f}" fill="#d9dde0"/><path d="M{-R*.5:.1f} 0h{R}M0 {-R*.5:.1f}v{R}" stroke="#7d868c" stroke-width="3"/></g></g>'
def berline(col,taxi=False,m=1):
    W=78; X=lambda v:v if m==1 else 196-v
    prof=[(4,-14),(2,-38),(34,-42),(58,-68),(118,-68),(146,-43),(190,-37),(194,-14)]
    pts=[(X(a),b) for a,b in prof]
    if m==-1: pts=pts[::-1]
    def cl(k):
        a,b=pts[k],pts[(k+1)%len(pts)]
        if min(a[1],b[1])<=-68 and max(a[1],b[1])>-60: return '#35566b'
        if max(a[1],b[1])<=-60: return mix(col,1.25)
        return mix(col,.72) if abs(a[0]-b[0])<8 else mix(col,1.15)
    s=f'<path d="M0 2l33 -28h200l-33 28z" fill="#14101a" opacity=".4"/>'+extr(pts,W,cl)
    s+='<path d="M'+'L'.join(f'{a} {b}' for a,b in pts)+f'z" fill="{col}"/>'
    P_=lambda L,c:'<path d="M'+'L'.join(f'{X(a)} {b}' for a,b in L)+f'z" fill="{c}"/>'
    s+=P_([(42,-43),(61,-63),(86,-63),(86,-43)],'#20384a')+P_([(91,-43),(91,-63),(115,-63),(136,-43)],'#20384a')+P_([(50,-43),(68,-63),(74,-63),(56,-43)],'#5f8299')
    s+=f'<path d="M{X(88)} -42V-16" stroke="{mix(col,.7)}" stroke-width="2"/>'+r_(X(100)-5,-37,10,3,mix(col,.6))+r_(X(75)-5,-37,10,3,mix(col,.6))+P_([(3,-18),(195,-18),(195,-12),(3,-12)],mix(col,.6))
    s+=P_([(182,-36),(191,-34),(192,-27),(182,-27)],'#fff2b8')+P_([(2,-36),(10,-36),(10,-28),(2,-28)],'#c8261c')
    ex=196-4 if m==1 else 194
    f0=(ex,-37); 
    for q,c in((.08,'#fff2b8' if m==1 else '#c8261c'),(.70,'#fff2b8' if m==1 else '#c8261c')): 
        a=W*KX*q;b=W*KY*q; s+=f'<path d="M{n(f0[0]+a)} {n(-34-b)}l{n(W*KX*.2)} {n(-W*KY*.2)}v8l{n(-W*KX*.2)} {n(W*KY*.2)}z" fill="{c}"/>'
    if taxi: s+=f'<path d="M{X(88)-14} -78h30v11h-30z" fill="#ffffff"/>'+T_('TAXI',X(88)+1,-69,10,'#2a1200')
    s+=roue(X(42),-14)+roue(X(154),-14)
    return s
def moto(col,casque,ch,passager=None):
    s='<ellipse cx="48" cy="2" rx="52" ry="5" fill="#14101a" opacity=".4"/>'+roue(16,-15,15)+roue(82,-15,15)
    s+=f'<path d="M82 -15L70 -52" stroke="#4a545a" stroke-width="5" stroke-linecap="round"/><path d="M62 -54h14" stroke="#1d1a22" stroke-width="4" stroke-linecap="round"/><path d="M16 -15L34 -30H58L66 -20H36z" fill="#4a545a"/><path d="M6 -38h38l8 4q14 -12 20 -8l4 12l-14 10H40L30 -28H10z" fill="{col}"/><path d="M4 -42h42v6H8z" fill="#1d1a22"/><circle cx="79" cy="-43" r="5" fill="#fff2b8"/>'
    def ride(x,ch,ca,av):
        return f'<path d="M{x} -46l20 6l-4 22" fill="none" stroke="#20384a" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>{r_(x+13,-20,13,5,"#1d1a22",2)}<path d="M{x-9} -42q-1 -34 8 -36h6q8 4 9 14l-4 22z" fill="{ch}"/><path d="M{x+5} -70L{x+(20 if av else 15)} -56L{x+(38 if av else 26)} -{56 if av else 58}" fill="none" stroke="{mix(ch,.8)}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="{x+5}" cy="-88" r="11" fill="{ca}"/><path d="M{x+6} -92h11v8h-9z" fill="#20384a"/>'
    if passager: s+=ride(12,passager[0],passager[1],False)
    return s+ride(32,ch,casque,True)
# --- composition de la bande urbaine (période 3000)
PER=3000
arriere=(palmier(30,86,.9)+maison(70,'#f0c98c','#b8452b')+manguier(285,.95)+pharmacie(345)+immeuble(620,'#f7e2b8',5)+palmier(812,90)+banque(856)+maquis(1130)+tour(1345)+supermarche(1540)+palmier(1862,80,.9)+maison(1900,'#a9d2d8','#c4552d')+sante(2125)+immeuble(2425,'#e9a88a',4)+manguier(2612,.85)+ecole(2650)+etal(2905-20))
posp=[320,590,1100,1500,1835,2395,2630]
bord=''.join(panneau(x,a,v) for x,(a,v) in zip(posp,VP))
fixes=(pl(1185,vieux(0),1,.9,SOL+20)+pl(1240,femme(0,'#1d7a4c','#f5b32a',P1,foulard='#e4572e').replace('class="j','class="z'),-1,.92,SOL+18)+pl(2868,femme(0,'#e4572e','#ffe08a',P2,foulard='#1c4d92').replace('class="j','class="z'),1,.92,SOL+20)
 +pl(730,homme(0,'#2563b8','#3a4349',P3).replace('class="j','class="z'),-1,.95,SOL+18)
 +pl(2020,enfant(0,False),1,.95,SOL+22)+pl(2085,enfant(.3,True,P2),-1,.95,SOL+22)+f'<g transform="translate(2052 {SOL+18})"><g class="saute"><circle r="6" cy="-6" fill="#ffffff"/><path d="M-3 -8l3 -2l3 2l-1 4h-4z" fill="#1d1a22"/></g></g>')
Y0=420
def bande(y0,h,contenu,per,dur,cl='defile',extra=''):
    return f'<svg class="{cl}" viewBox="0 0 {per*2} {h}" style="position: absolute; display: block; max-width: none; left: calc(50% - 50vw - 170px); top: {y0/HH*100:.3f}%; width: {per*2/W*100:.2f}%; animation-duration: {dur}s"><g transform="translate(0 {-y0})">{contenu}<g transform="translate({per} 0)">{contenu}</g></g></svg>'
# horizon de grands immeubles, en teintes de brume
loin='';x=0
random.seed(11)
while x<PER-90:
    w=random.choice((70,90,110,130)); h=random.choice((150,190,230,290,340)); 
    c=random.choice(('#c3dbe1','#cbe0e5','#bcd6dd')); w=min(w,PER-x-34)
    loin+=ob(x,SOL,w,h,44,c,''.join(r_(8+i*16,12+j*20,9,11,'#d6e8ec') for i in range(int((w-8)/16)) for j in range(int((h-20)/20))),kd=.93)
    x+=w+random.choice((22,34,60))
trott=r_(0,SOL-2,PER+2,40,'#d8cdbb')+''.join(f'<path d="M{k*60} {SOL+38}l16 -40" stroke="#c4b7a2" stroke-width="2"/>' for k in range(PER//60))+r_(0,SOL+36,PER,9,'#f4f1ea')+''.join(r_(k*60,SOL+36,30,9,'#2b2b33') for k in range(PER//60))
gensD=''.join(pl(x,g,1,.95,SOL+30) for x,g in((120,homme(.1,'#e4572e','#20384a',P1)),(480,femme(.3,'#f5b32a','#b8350f',P2,charge='x',foulard='#b8350f')),(760,enfant(.2,True,P1)),(800,enfant(.5,False,P3)),(1180,vieux(.4,P2)),(1560,femme(.6,'#2563b8','#ffffff',P3,bebe=True,foulard='#e4572e')),(1960,homme(.45,'#ffffff','#7a4a00',P2)),(2010,femme(.15,'#e4572e','#ffe08a',P1)),(2440,vieille(.2)),(2480,enfant(.35,True,P2)),(2790,homme(.7,'#1d7a4c','#3a4349',P3))))
gensG=''.join(pl(x,g,-1,.92,SOL+14) for x,g in((260,femme(.2,'#1d7a4c','#ffe08a',P1,charge='x',foulard='#f5b32a')),(690,homme(.5,'#f5b32a','#1c4d92',P2)),(1010,vieille(.1,P1)),(1390,enfant(.1,False,P2)),(1425,enfant(.4,True,P1)),(1465,femme(.55,'#7b3f8c','#ffffff',P3)),(1880,homme(.3,'#a9d2d8','#2b1a2e',P1)),(2260,femme(.7,'#ef7d1a','#1c4d92',P2,bebe=True,foulard='#1c4d92')),(2650,homme(.05,'#e4572e','#3a4349',P3))))
RT=SOL+45
def route(per):
    s=r_(0,RT,per+2,HH-RT,'#4a4b55')+r_(0,RT+5,per,4,'#e9e6dc')
    s+=''.join(f'<path d="M{k*150} {RT+62}h78l-9 7h-78z" fill="#ffffff"/>' for k in range(per//150))+r_(0,HH-9,per,4,'#e9e6dc')
    rr=random.Random(3)
    s+=''.join(f'<ellipse cx="{rr.randint(20,per-20)}" cy="{rr.randint(RT+16,HH-14)}" rx="{rr.randint(5,16)}" ry="1.6" fill="{rr.choice(["#575863","#3f404a"])}"/>' for _ in range(46))
    return s
RP=2550
def veh(g,w,base,larg_h,dur,delai,sens,ht=130):
    vw=w; y0=base-ht
    pos=f'left: calc(50% + 50vw + 190px)' if sens<0 else f'right: calc(50% + 50vw + 190px)'
    return f'<svg class="passe {"vg" if sens<0 else "vd"}" viewBox="0 0 {vw} {ht+8}" style="position: absolute; display: block; overflow: visible; {pos}; top: {y0/HH*100:.3f}%; width: {vw/W*100:.2f}%; animation-duration: {dur}s; animation-delay: {delai}s"><g transform="translate(0 {ht})"><g class="moteur">{g}</g></g></svg>'
VG=RT+44  # voie opposée
scene=(f'<svg class="defile" viewBox="0 0 {PER*2} 180" style="position: absolute; display: block; max-width: none; left: calc(50% - 50vw - 170px); top: 0; width: {PER*2/W*100:.2f}%; animation-duration: 170s">'
 +'<g>@NUS@</g></svg>'
 +bande(340,400,loin,PER,95)+bande(Y0,SOL+46-Y0,trott+arriere+fixes+bord,PER,30)
 +bande(SOL-90,130,gensG,PER,25)+bande(SOL-90,130,gensD,PER,38)
 +bande(RT,HH-RT,route(RP),RP,21)
 +veh(berline('#c8261c',m=-1),240,VG,0,24,1.5,-1)+veh(berline('#ef7d1a',True,-1),240,VG,0,24,8,-1)+veh(berline('#e9edf0',m=-1),240,VG,0,24,17,-1)+veh(moto('#2563b8','#f5b32a','#f4f1ea').replace('TAXI','')and '<g transform="translate(100 0) scale(-1 1)">'+moto('#2563b8','#f5b32a','#f4f1ea')+'</g>',110,VG+4,0,24,12.5,-1))
devant=veh(moto('#e4572e','#ffffff','#1d7a4c',('#f5b32a','#2563b8')),110,HH-12,0,26,5,1)+veh(moto('#1d7a4c','#e4572e','#f5b32a'),110,HH-16,0,26,17,1)
# --- blocs de statistiques
def bloc(col,encre,inner,basis,i,pad='26px 28px 28px'):
    return f'<article class="caisse bloc" style="flex: {basis}; min-width: 0; position: relative; margin: 20px 22px 0 0; animation-delay: {i*.14:.2f}s"><div style="position: absolute; left: 0; right: 0; top: -18px; height: 18px; background: {mix(col,1.3)}; transform: skewX(-49.4deg); transform-origin: 0 100%"></div><div style="position: absolute; right: -21px; top: 0; bottom: 0; width: 21px; background: {mix(col,.72)}; transform: skewY(-40.6deg); transform-origin: 0 0"></div><div style="position: relative; box-sizing: border-box; height: 100%; background: {col}; color: {encre}; padding: {pad}; display: flex; flex-direction: column">{inner}</div></article>'
gros=lambda t,s=86:f'<strong style="display: block; font-size: clamp({int(s*.72)}px, {s/12.8:.1f}vw, {s}px); font-weight: 700; line-height: .95; letter-spacing: -.035em">{t}</strong>'
q=lambda t:f'<h3 style="margin: 0 0 12px; font-size: 25px; font-weight: 600; line-height: 1.15">{t}</h3>'
p_=lambda t:f'<p style="margin: 10px 0 0; font-size: 19px; line-height: 1.35">{t}</p>'
FG=[homme(0,'#e4572e','#20384a',P1),femme(0,'#f5b32a','#b8350f',P2,foulard='#b8350f'),enfant(0,True,P1),vieux(0,P2),homme(0,'#2563b8','#3a4349',P3),femme(0,'#1d7a4c','#ffe08a',P1,bebe=True,foulard='#e4572e'),enfant(0,False,P3),homme(0,'#ffffff','#7a4a00',P2),vieille(0)]
J_='class="j';Z_='class="z'
def foule(k,dec=0): return f'<svg viewBox="0 0 {k*46+10} 106" aria-hidden="true" style="display: block; width: {k*46+10}px; max-width: 100%">'+''.join(pl(28+i*46,FG[(i+dec)%9].replace('class="j','class="z'),1,.95,98) for i in range(k))+'</svg>'
jauge='<div style="display: flex; flex-wrap: wrap; gap: 6px 8px; margin-top: auto; padding-top: 20px">'+''.join(f'<svg viewBox="0 0 40 40" aria-hidden="true" style="width: 34px; display: block"><path d="M20 36C-2 20 0 8 5 5c6 -4 13 0 15 6c2 -6 9 -10 15 -6c5 3 7 15 -15 31z" fill="{"#ff6a55" if k<8 else "#174079"}"/></svg>' for k in range(10))+'</div>'
mag='<div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; padding-top: 20px">'+''.join(f'<svg viewBox="0 0 40 34" aria-hidden="true" style="width: 38px; display: block"><path d="M3 12h34v22H3z" fill="{"#fff3dc" if k<9 else "#f0906f"}"/><path d="M0 4h40v9H0z" fill="{"#8e2c12" if k<9 else "#c4411c"}"/><path d="M22 18h9v16h-9zM8 18h10v8H8z" fill="#8e2c12"/></svg>' for k in range(10))+'</div>'
boutons='<div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 18px"><sc-for list="{{ villes }}" as="v" hint-placeholder-count="8"><button type="button" onClick="{{ v.choisir }}" aria-pressed="{{ v.actif }}" style="font: inherit; font-size: 17px; font-weight: 600; border: 0; border-radius: 8px; padding: 11px 15px; cursor: pointer; background: {{ v.fond }}; color: {{ v.encre }}">{{ v.nom }}</button></sc-for></div>'
blocs='<section style="background: #fffaf0"><div style="max-width: 1200px; margin: 0 auto; padding: 56px 24px 64px"><h2 style="margin: 0; font-size: clamp(34px, 4.4vw, 56px); font-weight: 700; line-height: 1.02; letter-spacing: -.025em">Et toi, tu vis où dans tout ça ?</h2><div ref="{{ pilesRef }}" class="{{ classePiles }}" style="display: flex; flex-wrap: wrap; gap: 20px 14px; margin-top: 22px">'+\
 bloc('#0f7a4c','#ffffff',q('Choisis ta ville')+'<div style="display: flex; flex-wrap: wrap; gap: 4px 20px; align-items: flex-end">'+gros('{{ nbVille }}',128)+'<p style="margin: 0 0 8px; font-size: 24px; line-height: 1.2; font-weight: 500">pharmacies<br>à {{ nomVille }}</p>'+f'<svg viewBox="0 0 400 200" aria-hidden="true" style="display: block; flex: 1 1 260px; max-width: 400px; min-width: 0; margin-left: auto"><g transform="translate(70 -552)">{palmier(-34,84,.95)}{pharmacie(0).split(chr(47)+">",1)[1]}{pl(-14,FG[5].replace(J_,Z_),1,.95,SOL+10)}{pl(196,FG[0].replace(J_,Z_),-1,.95,SOL+10)}{pl(236,FG[2].replace(J_,Z_),-1,.95,SOL+10)}{pl(276,FG[3].replace(J_,Z_),-1,.95,SOL+10)}</g></svg>'+'</div>'+boutons,'999 1 560px',0)+\
 bloc('#1f57a4','#ffffff',q('Tu as de grandes chances d\'avoir un centre de santé près de chez toi')+gros('82 %',92)+p_('de la population en a un à moins de 5 km.')+jauge,'1 1 320px',1)+\
 bloc('#f4e3bf','#2b1a2e',q('Tu fais la queue à la pharmacie ?')+'<p style="margin: 0; font-size: 19px">À Abidjan, tu partages la tienne avec</p>'+gros('9 300',58)+foule(2,0)+'<p style="margin: 12px 0 0; font-size: 19px">Ailleurs dans le pays, avec</p>'+gros('43 200',58)+foule(9,0)+'<p style="margin: 10px 0 0; font-size: 16px">En moyenne. Un personnage compte pour 5 000 habitants.</p>','1.5 1 420px',2)+\
 bloc('#f5b32a','#2b1a2e',q('Tu cherches un guichet de banque ?')+'<p style="margin: 0; font-size: 19px">Hors d\'Abidjan, vous êtes</p>'+gros('88 700',72)+p_('pour un seul guichet. À Abidjan, vous êtes 14 800.')+'<div style="margin-top: auto; padding-top: 20px"><svg viewBox="0 0 256 194" aria-hidden="true" style="display: block; width: 100%; max-width: 250px">'+f'<g transform="translate(9 -548)">'+banque(0).split('/>',1)[1]+'</g></svg></div>','1 1 270px',3)+\
 bloc('#c43f18','#ffffff',q('Tu fais tes courses au supermarché ?')+gros('9 sur 10',66)+p_('Neuf magasins sur dix appartiennent à deux groupes, CDCI et Prosuma, parmi les quatre grands du pays.')+mag,'1 1 270px',4)+\
 '</div></div></section>'
css1=''
css2='''@keyframes ja{0%,100%{transform:rotate(24deg)}50%{transform:rotate(-24deg)}}
@keyframes jb{0%,100%{transform:rotate(-24deg)}50%{transform:rotate(24deg)}}
@keyframes vg{0%{transform:none}30%,100%{transform:translateX(calc(-100vw - 100% - 400px))}}
@keyframes vd{0%{transform:none}36%,100%{transform:translateX(calc(100vw + 100% + 400px))}}
@keyframes saute{0%,100%{transform:translate(-22px,0)}25%{transform:translate(0,-20px)}50%{transform:translate(22px,0)}75%{transform:translate(0,-12px)}}
@keyframes clig{0%,60%,100%{opacity:1}75%{opacity:.35}}
.ja{animation:ja .9s ease-in-out infinite}
.jb{animation:jb .9s ease-in-out infinite}
.vg{animation:vg 14s linear infinite both}
.vd{animation:vd 18s linear infinite both}
.za{transform:rotate(8deg)}.zb{transform:rotate(-8deg)}.br.za{transform:rotate(-26deg)}.br.zb{transform:rotate(26deg)}
.saute{animation:saute 1.5s ease-in-out infinite}
.clig{animation:clig 1.8s linear infinite}
.bloc>div{transition:translate .2s}
.bloc:hover>div{translate:0 -6px}'''
