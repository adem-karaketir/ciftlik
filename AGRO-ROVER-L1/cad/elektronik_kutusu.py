"""Elektronik kutusunun ic yerlesimi (0.11). Tek kaynak: CIHAZ listesi hem 3B modele, hem yerlesim resmine, hem isi hesabina gider.
Yerel eksen: kutunun ic on-sol-alt kosesi (0,0,0); x saga, y arkaya, z yukari. Ic olcu 516 x 276 x 168 mm.
Olcu dayanagi: U uretici belgesinden okundu, S satici sayfasi/arama sonucu, S0 standart, T TAHMIN (urun secilmedi veya olcusu bulunamadi)."""
import cadquery as cq
from parametreler import ELK, ELK_Y0, ELK_Z
from urunler import yer
IC=(ELK[0]-4,ELK[1]-4,ELK[2]-2); O=(-IC[0]/2,ELK_Y0+2,ELK_Z+2)
R=7.5                       # DIN ray yuksekligi
Y1,Y2=90.5,228              # iki sira: DIN ray ekseni, arka sira ekseni
KAN=((1,112,498),(155.5,112,498))   # kablo kanali: y0, x0, x1
LEV=(232,508,26,268); LZ=112  # acilir kart levhasi (2 mm) ve alt yuzu
GRI,SIY,TUR,YES,KIR,SAR,BEY,MAV=[(.62,.64,.65),(.10,.10,.11),(.90,.45,.08),(.10,.42,.20),(.75,.08,.08),(.92,.75,.10),(.85,.86,.84),(.12,.30,.60)]
C=[]   # ad, gorev, x0,x1,y0,y1,z0,z1, renk, kg, W(isi), dayanak, grup
def c(ad,gorev,x,en,ym,boy,z0,yuk,renk,kg,w,day,grup): C.append(dict(ad=ad,gorev=gorev,b=(x,x+en,ym-boy/2,ym+boy/2,z0,z0+yuk),renk=renk,kg=kg,w=w,day=day,grup=grup)); return x+en
# --- on sira, DIN ray (soldan saga); G1 cevresi: uretici yanlarda 5 (isi kaynagi varsa 15), ustte 40, altta 20 mm onerir; bu yuzden kablo kanallari G1'in onunde ve arkasinda yok
x=c('G1','48/24 V çevirici, DDR-480C-24',12,85.5,Y1,125.2,R,129.2,GRI,1.38,24,'U','cevirici'); x+=18
for a,g in (('SR1','güvenlik rölesi: stoplar'),('SR2','güvenlik rölesi: basılı tut, 1 s'),('SE','çarpma kenarı rölesi')): x=c(a,g,x,22.5,Y1,102,R,120,SAR,.2,2.5,'S' if a!='SE' else 'T','guvenlik_roleleri')
for a,g in (('K3','ön dolum rölesi'),('K6','bekçi rölesi')): x=c(a,g,x,22.5,Y1,86.2,R,100.3,BEY,.15,1,'U','roleler')
for a,g in (('K4','fren kontaktörü 1'),('K5','fren kontaktörü 2')): x=c(a,g,x,45,Y1,58,R,73,SIY,.291,3,'U','fren_kontaktorleri')
KX=x+6
for i in range(23): x=c(f'X{i+1}','üç katlı klemens',KX+5.2*i,5.2,Y1,72,R,58,BEY if i%2 else GRI,.02,0,'T','klemensler')
SON1=x+3; c('A2','fren direnci modülü, 57 V',SON1+4,60,Y1,86,3,40,GRI,.35,1,'T','fren_direnci')
# --- arka sira
x=c('K1','ana kontaktör 1, C310 sınıfı',4,146.2,Y2,81,3,89.7,SIY,.83,5,'S','ana_kontaktorler')
x=c('K2','ana kontaktör 2, C310 sınıfı',x+10,146.2,Y2,81,3,89.7,SIY,.83,5,'S','ana_kontaktorler')
FX=x=x+12
for i in (2,3,4,5,6,7): x=c(f'F{i}',{2:'çevirici girişi 10 A',3:'ön dolum 3 A'}.get(i,f'motor {i-3}, 20 A'),x,17.5,Y2,90,R,65,TUR if i>3 else BEY,.06,1.5 if i>3 else .5,'T','sigortalar')
for i in range(10,15): x=c(f'F{i}','24 V sigorta klemensi',x,8.2,Y2,77,R,55,SIY,.03,.3,'T','sigortalar')
SON2=c('0V','0 V dağıtım bloğu',x,28,Y2,75,R,48,MAV,.12,1,'T','sifir_blogu')
c('BA','akım ölçer, halka tip 100 A',56,40,262,24,104,40,MAV,.08,.5,'T','akim_olcer')
# --- acilir levhanin ustu
z=LZ+2+8
c('A1','kontrol kartı (bizim tasarım)',240,160,85.5,95,z,26,YES,.25,4,'T','kontrol_karti')
c('A3','iki motor sürücüsü, MDD20A',240,88.9,174.4,78.7,z,25,KIR,.1,3,'S','kaldirici_surucusu')
c('R1','ön dolum direnci 22 Ω 100 W',340,65.5,170,47.5,LZ+2,26,SAR,.12,0,'T','on_dolum_direnci')
c('G2','24/5 V çevirici',418,70,180,40,LZ+2,25,GRI,.08,2,'T','kucuk_moduller')
c('A9','4G modem',415,60,122,35,z,12,SIY,.04,2,'T','kucuk_moduller')
PI=(455,75,z)
# --- kablo rakorlari: ad, cap (metrik), x, z, duvar, ne girer
G=[]
for i,t in enumerate(('S1 ön stop','S2 arka stop','S3 sol stop','S4 sağ stop','ön çarpma kenarları','arka çarpma kenarları','S8 şarj fişi','S7, H1, H2','S9, S10 pim anahtarı','kaldırıcı sol')): G.append((f'P{i+1}',16,24+30*i,140 if i<4 else 85,'on',t))   # P1-P4 0.15'te yukari cikti: altlarinda fan var
G.append(('P11',16,324,85,'on','kaldırıcı sağ'))
for i,t in enumerate(('ön sol','ön sağ','arka sol','arka sağ')): G.append((f'P{12+i}',16,354+30*i,85,'on',f'{t} fren')); G.append((f'P{27+i}',20,(424,160,468,196)[i],91 if i in(0,2) else 128,'arka',f'{t} motor, 2 × 4 mm²')); G.append((f'P{16+i}',16,262+30*i,140,'on',f'{t} CAN ve ısı'))   # 0.18: sol tekerlerin kablosu sola, sag tekerlerinki saga acilsin
G.append(('P31',16,144,140,'on','S19 ön kapı anahtarı'))
G+=[('P20',25,388,140,'on','X5 el kumandası'),('P21',20,424,140,'on','kör tapa, X20'),('P22',20,456,140,'on','kör tapa, X21 ve X22'),('P23',12,488,140,'on','4G anteni'),('P24',25,30,128,'arka','batarya + (16 mm²)'),('P25',25,74+44,128,'arka','batarya − (16 mm²)'),('P26',12,336,91,'arka','basınç dengeleme tapası')]
G.sort(key=lambda q:int(q[0][1:]))
RAK={12:(17,8),16:(24,10),20:(29,11),25:(36,12)}   # dis kosegen, ic somun payi (standart rakor; T)
def _k(b,o=0): return cq.Workplane('XY').box(b[1]-b[0]-2*o,b[3]-b[2]-2*o,b[5]-b[4],centered=False).translate((b[0]+o,b[2]+o,b[4]))
def _sy(cap,x,z,y0,y1): return cq.Workplane('XZ').center(x,z).circle(cap/2).extrude(-(y1-y0)).translate((0,y0,0))
def _cihaz(d):
    b=d['b']; q=_k(b,.15); en=b[1]-b[0]; h=b[5]-b[4]; ym=(b[2]+b[3])/2; L=b[3]-b[2]
    if b[4]==R and en>8 and d['ad'][0]!='G':       # DIN cihaz: on yuzu one cikik, iki uc basamakli
        for s in (-1,1): q=q.cut(cq.Workplane('XY').box(en+2,L*.24,h*.38).translate(((b[0]+b[1])/2,ym+s*L*.40,b[5]-h*.15)))
    if d['ad']=='G1':
        for i in range(8): q=q.cut(cq.Workplane('XY').box(4,L*.7,6).translate((b[0]+12+i*8.8,ym,b[5])))
    if d['ad'] in ('K1','K2'):
        q=q.cut(cq.Workplane('XY').box(22,90,60).translate((b[0]+8,ym,b[5]))).cut(cq.Workplane('XY').box(22,90,60).translate((b[1]-8,ym,b[5])))
        for x in (b[0]+10,b[1]-10): q=q.union(cq.Workplane('XY').center(x,ym).circle(5).extrude(16).translate((0,0,b[5]-30.5)))
    if d['ad'] in ('A1','A3'):                      # kart: 2 mm levha + parcalar
        q=_k((*b[:4],b[4],b[4]+2),.15)
        for fx,fy,fw,fl,fh in ((.08,.15,.16,.12,.9),(.32,.15,.16,.12,.9),(.56,.15,.16,.12,.9),(.8,.15,.16,.12,.9),(.45,.55,.2,.28,.25),(.12,.85,.2,.1,.6),(.45,.88,.3,.1,.6),(.85,.6,.12,.3,1.)):
            X,Y=b[0]+fx*en,b[2]+fy*L; q=q.union(cq.Workplane('XY').box(fw*en,fl*L,fh*(h-2),centered=(True,True,False)).translate((min(max(X,b[0]+fw*en/2+1),b[1]-fw*en/2-1),Y,b[4]+2)))
    if d['ad']=='BA': q=q.cut(_sy(16,(b[0]+b[1])/2,(b[4]+b[5])/2,b[2]-1,b[3]+1))
    return q
def govde_delikleri():
    "kutu duvarindan cikarilacak delikler (genel eksende)"
    s=None
    for ad,m,x,z,d,_ in G:
        q=_sy(m+.5,x,z,-4,2) if d=='on' else _sy(m+.5,x,z,IC[1]-2,IC[1]+4); s=q if s is None else s.union(q)
    return s.translate(O)
def parcalar():
    "(ad, sekil, renk, kg, malzeme, tur)"
    o=[]; gr={}
    for d in C: gr.setdefault(d['grup'],[]).append(d)
    for g,l in gr.items():
        q=[s for d in l for s in _cihaz(d).solids().vals()]; o.append((f'07_{g}',q,l[0]['renk'],sum(d['kg'] for d in l),'celik','satin'))
    def rl(x0,x1,y): return cq.Workplane('YZ').polyline([(y-17.5,R-1),(y-13.5,R-1),(y-13.5,0),(y+13.5,0),(y+13.5,R-1),(y+17.5,R-1),(y+17.5,R-.1),(y+12.5,R-.1),(y+12.5,1),(y-12.5,1),(y-12.5,R-.1),(y-17.5,R-.1)]).close().extrude(x1-x0).translate((x0,0,0))
    o.append(('07_din_raylari',rl(10,SON1,Y1).union(rl(FX-6,SON2+8,Y2)).solids().vals(),GRI,.3,'celik','satin'))
    kn=[]
    for y0,x0,x1 in KAN:
        u=_k((x0,x1,y0,y0+25,0,60)).cut(_k((x0-1,x1+1,y0+1.5,y0+23.5,1.5,58.5)))
        for i in range(int((x1-x0)/12.5)-1): u=u.cut(cq.Workplane('XY').box(5,40,40).translate((x0+12+12.5*i,y0+12.5,36)))
        kn+=u.solids().vals()
    o.append(('07_kablo_kanallari',kn,GRI,.25,'plastik','satin'))
    lv=_k((LEV[0],LEV[1],LEV[2],LEV[3],LZ,LZ+2)).edges('|Z').fillet(6)
    for x,y in ((246,31),(484,31)): lv=lv.cut(cq.Workplane('XY').center(x,y).circle(2.75).extrude(400))
    o.append(('07_kart_levhasi',lv.solids().vals(),GRI,None,'alu','uretim'))
    ds=[]
    for x in (236,474): ds+=_k((x,x+20,.1,38,LZ-3,LZ)).union(_k((x,x+20,.1,3,LZ-3,LZ+12))).solids().vals()       # on dayama kosebentleri
    for x in (250,470): ds+=_k((x,x+20,LEV[3]-14,LEV[3]+4,LZ+2,LZ+4)).union(_k((x,x+20,LEV[3]+4,IC[1]-.1,LZ-1,LZ+20))).solids().vals()   # mentese
    o.append(('07_levha_dayama_ve_mentese',ds,GRI,None,'celik','uretim'))
    ay=[]
    def ayak(x,y): ay.extend(cq.Workplane('XY').center(x,y).circle(2.5).extrude(7.9).translate((0,0,LZ+2.05)).solids().vals())
    for d in C:
        if d['ad'] in('A1','A3','A9'): b=d['b']; [ayak(X,Y) for X in (b[0]+4,b[1]-4) for Y in (b[2]+4,b[3]-4)]
    [ayak(PI[0]+a,PI[1]+b) for a in (-39,19) for b in (-24.5,24.5)]
    o.append(('07_kart_ayaklari',ay,GRI,.01,'plastik','satin'))
    o.append(('07_raspberry_pi_5',yer('raspberry_pi_5',(PI[0],PI[1],PI[2]),(1,0,0),(0,-1,0)).Solids(),(.05,.4,.15),.05,'celik','satin'))
    rk=[]
    for ad,m,x,z,d,_ in G:
        D,ic=RAK[m]; hx=lambda y0,y1:cq.Workplane('XZ').center(x,z).polygon(6,D).extrude(-(y1-y0)).translate((0,y0,0))
        w=IC[1]; q=hx(-2-22,-2.02).union(hx(.02,ic-4)) if d=='on' else hx(w+2.02,w+24).union(hx(w-ic+4,w-.02))
        rk+=q.union(_sy(m-.2,x,z,-3 if d=='on' else w-1,1 if d=='on' else w+3)).solids().vals()
    o.append(('07_rakorlar',rk,SIY,.02*len(G),'plastik','satin'))
    return [(a,cq.Workplane(obj=cq.Compound.makeCompound([k.translate(cq.Vector(*O)) for k in s])),r,kg,m,t) for a,s,r,kg,m,t in o]
