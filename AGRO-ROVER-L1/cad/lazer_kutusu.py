"""Lazer kutusu (0.14): lazer hattinin guc ve guvenlik cihazlari (sema L2-L5) ayri bir IP65 kutuda, govdenin on ustunde, sogutucunun saginda.
Tek kaynak: C listesi hem 3B modele hem yerlesim resmine (electronics/lazer_sema.py, L6) gider. Yerel eksen: kutunun ic on-sol-alt kosesi; x saga, y arkaya, z yukari.
Olcu dayanagi: S arama sonucu (ana kutudaki C310 / PNOZ zarfi YER TUTUCU olarak kullanildi), T tahmin. Hicbir lazer hatti urunu henuz secilmedi."""
import cadquery as cq
from parametreler import UST
TEP=4; AY=12                          # tasiyici tepsi ve kutu ayagi
DIS=(244,308,186); IC=(240,304,184)   # kutu dis / ic olcu (2 mm sac), kapak ayrica 3 mm
X0,Y0=74,-554; Z0=UST+TEP+AY; O=(X0+2,Y0+2,Z0+2)
R=7.5; YR=246; YK=78                  # DIN ray, role sirasi ekseni, kontaktor sirasi ekseni
GEC=(24,216,157,189)                  # tabandaki kablo gecisi (x0,x1,y0,y1); hemen altinda govde deligi
GRI,SIY,SAR,BEY,MAV,TUR,YES,KIR=[(.62,.64,.65),(.10,.10,.11),(.92,.75,.10),(.85,.86,.84),(.12,.30,.60),(.90,.45,.08),(.10,.42,.20),(.75,.08,.08)]
C=[]
def c(ad,gorev,x,en,ym,boy,z0,yuk,renk,kg,w,day,grup): C.append(dict(ad=ad,gorev=gorev,b=(x,x+en,ym-boy/2,ym+boy/2,z0,z0+yuk),renk=renk,kg=kg,w=w,day=day,grup=grup)); return x+en
x=c('K7','lazer kontaktörü 1',5,81,YK,146.2,3,89.7,SIY,.83,6,'S','kontaktorler'); c('K8','lazer kontaktörü 2',x+8,81,YK,146.2,3,89.7,SIY,.83,6,'S','kontaktorler')
x=c('SL','lazer güvenlik rölesi',8,22.5,YR,102,R,120,SAR,.2,2.5,'S','guvenlik_roleleri')
for a,g in (('SR1+','SR1 kontak çoğaltma'),('SR2+','SR2 kontak çoğaltma')): x=c(a,g,x,22.5,YR,102,R,120,SAR,.2,2,'S','guvenlik_roleleri')
x+=6
for a,g,w in (('F16','modül sigortası 25 A',2.5),('F17','soğutucu sigortası 10 A',1)): x=c(a,g,x,17.5,YR,90,R,65,TUR,.06,w,'T','sigortalar')
x=c('F18','24 V sigorta klemensi 5 A',x,8.2,YR,77,R,55,SIY,.03,.3,'T','sigortalar')+4
KX=x; NK=15
for i in range(NK): x=c(f'XL{i+1}','üç katlı klemens',KX+5.2*i,5.2,YR,72,R,58,BEY if i%2 else GRI,.02,0,'T','klemensler')
SON=x
c('0VL','0 V dağıtım bloğu',181,26,40,72,3,48,MAV,.12,.5,'T','sifir_blogu'); c('RS2','akım ölçer, halka tip 50 A',210,24,24,40,3,40,MAV,.08,.5,'T','akim_olcer'); c('A1L','kontrol kartı ek giriş modülü',181,55,113,60,6,28,YES,.06,1,'T','ek_giris')
PANO=[('Q3','lazer şalteri',56,113,130,52),('S17','lazer anahtarı',24,205,150,40),('S18','LAZER KURMA düğmesi',24,265,150,40)]   # ad, gorev, cap, y, z, ice giren boy
# saha cihazi basina klemens teli (L2-L4)
TEL=[('S16 bakım kapağı',4),('S15 muhafaza aşağıda',4),('S11–S14 zemin anahtarları',16),('B10 su akışı',4),('A12 duman',3),('modül güvenlik girişi',4),('H3, H4 lambalar',4),('H5 muhafaza ışığı',2),('araçtan gelen 24 V',2)]
def _k(b): return cq.Workplane('XY').box(b[1]-b[0],b[3]-b[2],b[5]-b[4],centered=False).translate((b[0],b[2],b[4]))
def pano_kutusu(q): return (IC[0]-q[5],IC[0],q[3]-q[2]/2-4,q[3]+q[2]/2+4,q[4]-q[2]/2-4,q[4]+q[2]/2+4)
def denetle():
    h=[]; L=[(d['ad'],d['b']) for d in C]+[(q[0],pano_kutusu(q)) for q in PANO]+[('kablo geçişi',(*GEC,0,95))]
    for i,(a,p) in enumerate(L):
        if a not in[q[0] for q in PANO] and not(p[0]>=2 and p[1]<=IC[0]-2 and p[2]>=2 and p[3]<=IC[1]-2 and p[5]<=IC[2]-5): h.append(f'{a} kutuya sigmiyor')
        for b,q in L[i+1:]:
            if all(min(p[2*k+1],q[2*k+1])-max(p[2*k],q[2*k])>.01 for k in range(3)): h.append(f'{a} / {b} cakisiyor')
    W=sum(d['w'] for d in C); a,b,z=[v/1000 for v in DIS]; A=2*(a+b)*z+a*b
    if sum(t for _,t in TEL)>3*NK: h.append('klemens yetmiyor')
    return h,dict(W=W,A=A,dT=W/(5.5*A),tel=sum(t for _,t in TEL),yer=3*NK,kg=sum(d['kg'] for d in C),yuksek=max(d['b'][5] for d in C))
def govde_deligi(): return cq.Workplane('XY').box(GEC[1]-GEC[0],GEC[3]-GEC[2],60,centered=False).edges('|Z').fillet(8).translate((O[0]+GEC[0],O[1]+GEC[2],UST-30))
def sarj_delikleri(silx): return silx(60,-330,-300,480,755)
def ciz(h):
    kutu,silx,silz,ekle,R_,RU=(h[k] for k in ('kutu','silx','silz','ekle','R','RU')); add=lambda t,q:q if t is None else t.union(q)
    e=lambda ad,s,*a,**k: ekle('22_'+ad,s,*a,**k); T=lambda s:s.translate(O); del_=govde_deligi()
    # tasiyici: tepsi govde ustunde, yuk alti dikmeyle sigma raylara iner (govde sacina binmez)
    dk=None; tp=kutu(-306,306,-479,-236,UST+.1,UST+TEP).edges('|Z').fillet(10).cut(del_)
    for s in (-1,1):
        for x0,x1,y0,y1 in ((278,298,-478,-458),(278,298,-400,-380),(278,298,-322,-302)):
            xx=sorted((s*x0,s*x1)); q=kutu(*xx,y0,y1,RU,UST-2.6)
            if y1-y0==20: q=q.cut(kutu(xx[0]+2,xx[1]-2,y0+2,y1-2,RU+4,UST-7))
            dk=add(dk,q)
    # 0.17: tepsi tek basina yetmiyordu (calculations/tasiyici_hesap.py); govde tavaninin altinda iki enine kiris ve iki yanda bag
    kr=None; zt=UST-2.6
    for y0 in (-478,-322): kr=add(kr,kutu(-277.9,277.9,y0,y0+20,zt-30,zt).cut(kutu(-279,279,y0+2,y0+18,zt-28,zt-2)))
    for s in (-1,1):
        for y0,y1 in ((-457.9,-400.1),(-379.9,-322.1)): kr=add(kr,kutu(*sorted((s*278,s*298)),y0,y1,zt-20,zt).cut(kutu(*sorted((s*280,s*296)),y0-1,y1+1,zt-18,zt-2)))
    e('tasiyici_kirisleri',kr,R_['CEL']); e('tasiyici_dikmeleri',dk,R_['CEL']); e('tasiyici_tepsi',tp,R_['GRI'],'alu')
    # kutu
    b=kutu(X0,X0+DIS[0],Y0,Y0+DIS[1],Z0,Z0+DIS[2]).edges('|Z').fillet(10).faces('>Z').shell(-2).cut(del_.translate((0,0,20)))
    for q in PANO: b=b.cut(silx(q[2]+.5,X0+DIS[0]-5,X0+DIS[0]+5,O[1]+q[3],O[2]+q[4]))
    e('lazer_kutusu',b,R_['BEY'],'alu'); e('lazer_kutusu_kapagi',kutu(X0,X0+DIS[0],Y0,Y0+DIS[1],Z0+DIS[2]+.05,Z0+DIS[2]+3).edges('|Z').fillet(10),R_['YES'],'alu')
    ay=None
    for x in (X0+30,X0+DIS[0]-30):
        for y in (-466,-264): ay=add(ay,silz(24,UST+TEP+.05,Z0-.05,x,y))
    e('kutu_ayaklari',ay,R_['SIY'],'lastik',tur='satin')
    # kablo gecis bogazi: tepsi ile kutu arasini suya kapatir
    g=(O[0]+GEC[0],O[0]+GEC[1],O[1]+GEC[2],O[1]+GEC[3])
    e('kablo_gecis_contasi',kutu(g[0]-8,g[1]+8,g[2]-8,g[3]+8,UST+TEP+.05,Z0-.05).edges('|Z').fillet(12).cut(kutu(*g,UST,Z0+1).edges('|Z').fillet(8)),R_['SIY'],'lastik',tur='satin')
    gr={}
    for d in C: gr.setdefault(d['grup'],[]).append(d)
    for a,l in gr.items():
        q=None
        for d in l:
            z=d['b']; s=_k((z[0]+.15,z[1]-.15,z[2]+.15,z[3]-.15,z[4],z[5])); en=z[1]-z[0]; ym=(z[2]+z[3])/2; L=z[3]-z[2]
            if z[4]==R and en>8:
                for k in (-1,1): s=s.cut(cq.Workplane('XY').box(en+2,L*.24,(z[5]-z[4])*.38).translate(((z[0]+z[1])/2,ym+k*L*.4,z[5]-(z[5]-z[4])*.15)))
            if a=='kontaktorler':
                for k in (z[2]+8,z[3]-8): s=s.cut(cq.Workplane('XY').box(100,22,60).translate(((z[0]+z[1])/2,k,z[5])))
            if a=='akim_olcer': s=s.cut(cq.Workplane('XZ').center((z[0]+z[1])/2,(z[4]+z[5])/2).circle(8).extrude(-60).translate((0,z[2]-5,0)))
            q=add(q,s)
        e('ic_'+a,T(q),cq.Color(*l[0]['renk']),kg=sum(d['kg'] for d in l),tur='satin')
    e('ic_din_rayi',T(_k((5,SON+5,YR-17.5,YR+17.5,.05,R-.1)).cut(_k((4,SON+6,YR-12.5,YR+12.5,1,9)))),R_['GRI'],kg=.12,tur='satin')
    xs=X0+DIS[0]
    for ad,_,cap,y,z,boy in PANO:
        Y,Z=O[1]+y,O[2]+z; s=silx(cap,xs-boy,xs,Y,Z).union(silx(cap+12,xs+.05,xs+6,Y,Z)).union(silx(cap*.5,xs+6,xs+14,Y,Z))
        s=s.union(kutu(xs+14,xs+30,Y-8,Y+8,Z-26,Z+26)) if ad=='Q3' else s.union(kutu(xs+14,xs+30,Y-2,Y+2,Z-10,Z+10)) if ad=='S17' else s.union(silx(cap+6,xs+14,xs+20,Y,Z))
        e({'Q3':'Q3_lazer_salteri','S17':'S17_lazer_anahtari','S18':'S18_lazer_kurma'}[ad],s,cq.Color(*(KIR if ad=='Q3' else GRI if ad=='S17' else MAV)),kg=.4 if ad=='Q3' else .08,tur='satin')
    # uyari lambalari: ayri ayakta, kapak ve sogutucu acilirken yerinde kalir
    la=ls=None
    for s in (-1,1):
        q=kutu(*sorted((s*286,s*302)),-245.5,-238,UST+.1+TEP,1085).union(kutu(*sorted((s*268,s*306)),-245.5,-206,1085,1089)); ls=add(ls,q); la=add(la,silz(48,1089.05,1150,s*286,-230).edges('>Z').fillet(10))
    e('lamba_ayaklari',ls,R_['GRI'],'alu'); e('H3_H4_uyari_lambasi',la,cq.Color(.85,.05,.03),kg=.3,tur='satin')
    # lazer bataryasinin sigortasi (sol yan, 0.18'de F1 ile yer degisti) ve iki prizin ortak sarj kapagi (sol yan)
    e('F15_lazer_ana_sigorta',kutu(-310,-266,380,500,RU+35,RU+110).edges('|Z').fillet(5),cq.Color(.85,.45,.1),kg=.5,tur='satin')
    p=None
    for y in (480,560): p=add(p,silx(54,-322,-285,y,755).cut(silx(40,-323,-300,y,755)))
    e('X2_X8_sarj_prizleri',p,R_['SIY'],'plastik',kg=.3,tur='satin')
    kp=kutu(-331,-318.2,438,602,713,797).edges('|X').fillet(8).cut(kutu(-329,-318,440.5,599.5,715.5,794.5)).union(kutu(-335,-331,505,535,715,722))
    e('ortak_sarj_kapagi',kp,R_['YES'],'plastik'); e('sarj_kapagi_mentesesi',cq.Workplane('XZ').center(-326,802).circle(4.5).extrude(-150).translate((0,445,0)),R_['CEL'],tur='satin')
    e('S8_kapak_anahtari',kutu(-317.9+2.6,-296,510,530,775,805),R_['SAR'],kg=.08,tur='satin')
