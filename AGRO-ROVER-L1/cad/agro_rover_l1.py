"""AGRO ROVER L1 - parametrik CAD (CadQuery). Calistir: python cad/agro_rover_l1.py [iz_mm] [--kaldir]
Cikti: cad/step, cad/stl, cad/dxf, cad/parca_listesi.json. Olculer cad/parametreler.py icinde."""
import sys, json, math, pathlib
import cadquery as cq
from cadquery import exporters
import functools, bacak_detay
import parametreler as P
from parametreler import *
from urunler import yer,wp,kaldirici,sigma,SIGMA_KG,BASIT
K=pathlib.Path(__file__).resolve().parent
iz=next((int(a) for a in sys.argv[1:] if a.isdigit()),P.IZ)
assert IZ_MIN<=iz<=IZ_MAX and (iz-IZ_MIN)%IZ_ADIM==0, 'iz 900-1400 arasi, 50 mm adimli olmali'
KALDIR='--kaldir' in sys.argv
TAM='--tam' in sys.argv        # tam donanim: lidar, on kamera, RTK, 100 Ah, X-Y unitesi. Yoksa sade ilk arac (0.7)
CAPA='--capa' in sys.argv      # X-Y unitesi yerine iki sirali capa unitesi
LAZER='--lazer' in sys.argv    # kapali ticari lazer modulu + koruma muhafazasi (0.12)
ZARF='--zarf' in sys.argv      # X-Y unitesi yerine kapali ticari modul zarfi
EGIM=next((float(a[8:]) for a in sys.argv if a.startswith('--salin=')),0)   # on dingil salinim acisi (derece)
ANT,YES,GRI,CEL,SIY,BEY=[cq.Color(*c) for c in ((.16,.18,.19),(.18,.55,.25),(.55,.57,.58),(.70,.72,.74),(.07,.07,.07),(.85,.86,.84))]
ROH={'celik':7.85e-6,'alu':2.70e-6,'lastik':1.1e-6,'plastik':1.05e-6,'kablo':2.5e-6,'su_hortumu':1.1e-6}   # kablo: bakır ve kılıf ortalaması (tahmin)
parca=[]   # ad, sekil, renk, malzeme, kutle(None: hacimden), tur
def kutu(x0,x1,y0,y1,z0,z1): return cq.Workplane('XY').box(x1-x0,y1-y0,z1-z0,centered=False).translate((x0,y0,z0))
def ekle(ad,s,renk,mal='celik',kg=None,tur='uretim'):
    v=s.val() if s.solids().size()==1 else cq.Compound.makeCompound(s.solids().vals())
    parca.append(dict(ad=ad,s=v,renk=renk,mal=mal,kg=kg if kg is not None else v.Volume()*ROH[mal],tur=tur))
def profil_x(a,et,x0,x1,y,z): # kare profil, X boyunca, y merkez, z alt
    return kutu(x0,x1,y-a/2,y+a/2,z,z+a).cut(kutu(x0-1,x1+1,y-a/2+et,y+a/2-et,z+et,z+a-et))
def profil_y(a,et,y0,y1,x,z):
    return kutu(x-a/2,x+a/2,y0,y1,z,z+a).cut(kutu(x-a/2+et,x+a/2-et,y0-1,y1+1,z+et,z+a-et))
def silx(cap,x0,x1,y,z): return cq.Workplane('YZ').center(y,z).circle(cap/2).extrude(x1-x0).translate((x0,0,0))
def sily(cap,y0,y1,x,z): return cq.Workplane('XZ').center(x,z).circle(cap/2).extrude(-(y1-y0)).translate((0,y0,0))
def silz(cap,z0,z1,x,y): return cq.Workplane('XY').center(x,y).circle(cap/2).extrude(z1-z0).translate((0,0,z0))
def acik_kutu(x0,x1,y0,y1,z0,z1,t,acik='-Z'):
    d=kutu(x0,x1,y0,y1,z0,z1).edges('|Z').fillet(18)
    return d.faces('<Z' if acik=='-Z' else '>Z').shell(-t)

r=TEK_CAP/2; yd=DINGIL/2; RU=RAY_Z+RAY
# 1 ANA SASE -----------------------------------------------------------------
sb=[sigma('4040',(x,-RAY_BOY/2,RAY_Z+RAY/2),(1,0,0),(0,1,0),RAY_BOY) for x in (-RAY_X,RAY_X)]
SY=(*TRAVERS_Y,-yd,yd); SL=2*RAY_X-RAY       # traversler; +-yd: on pim ve arka baglanti
sb+=[sigma('4040',(-SL/2,y,RAY_Z+RAY/2),(0,1,0),(1,0,0),SL) for y in SY]
ekle('01_ana_sase',wp(*sb),CEL,'alu',kg=SIGMA_KG['4040']*(2*RAY_BOY+len(SY)*SL)/1000)
kb0=None   # kose baglantilari: her traversin bir yaninda, iki ucta
for y in SY:
    d=-1 if y>0 else 1
    for x in (-1,1):
        X=lambda a,b: sorted((x*(SL/2-a),x*(SL/2-b))); Y=lambda a,b: sorted((y+d*(20+a),y+d*(20+b)))
        q=kutu(*X(0,6),*Y(0,36),RAY_Z+2,RAY_Z+38).union(kutu(*X(0,36),*Y(0,6),RAY_Z+2,RAY_Z+38))
        for z0 in (RAY_Z+2,RAY_Z+35): q=q.union(cq.Workplane('XY').polyline([(x*SL/2,y+d*20),(x*(SL/2-36),y+d*20),(x*SL/2,y+d*56)]).close().extrude(3).translate((0,0,z0)))
        kb0=q if kb0 is None else kb0.union(q)
ekle('01_kose_baglantilari',kb0,GRI,'alu',tur='satin')
# 18/16 tasima halkalari (kaldirma noktasi) - ray yanlarinda delikli levha
hal=None
for x in (-1,1):
    for y in (-500,500):
        h=kutu(x*300-(0 if x>0 else 8),x*300+(8 if x>0 else 0),y-35,y+35,RAY_Z-5,RAY_Z+RAY+5).cut(silx(22,x*300-10,x*300+10,y,RAY_Z+RAY/2))
        hal=h if hal is None else hal.union(h)
ekle('16_kaldirma_kulaklari',hal,YES)
# 2 TELESKOPIK KIRIS ----------------------------------------------------------
PZ=KIRIS_Z+KIRIS+19   # salinim pimi kirisin ustunde: kizaklar altindan serbest gecer
for ad,ys in (('on',-1),('arka',1)):
    b=None
    for d in (-1,1):
        t=profil_x(KIRIS,KIRIS_ET,-KIRIS_BOY/2,KIRIS_BOY/2,ys*yd+d*(KIRIS/2),KIRIS_Z)
        for x in PIM_X: t=t.cut(silz(PIM_CAP+.5,KIRIS_Z-1,KIRIS_Z+KIRIS+1,d*x,ys*yd+d*(KIRIS/2)))
        t=t.cut(sily(10.2,*sorted((ys*yd+d*(KIRIS-KIRIS_ET-1),ys*yd+d*(KIRIS+1))),d*290,KIRIS_Z+KIRIS/2))   # durdurucu civata
        b=t if b is None else b.union(t)
    if ad=='arka': # sabit takoz
        for x in (-RAY_X,RAY_X): b=b.union(kutu(x-20,x+20,ys*yd-45,ys*yd+45,KIRIS_Z+KIRIS,RAY_Z))
    else: # salinim pimi kulaklari (kirise kaynakli): kirisin ustunde merkez
        b=b.union(sily(38,-yd-60,-yd+60,0,PZ)).union(kutu(-14,14,-yd-60,-yd+60,KIRIS_Z+KIRIS,PZ)).cut(sily(25,-yd-60,-yd+60,0,PZ))
    ekle(f'02_teleskopik_kiris_{ad}',b,GRI)
# salinim yatagi: sase traversinden asagi iki kulak + pim (Y ekseni); kulaklar kirisin on ve arkasinda
yat=cq.Workplane('XY')
kul=[]
for y0,y1 in ((-yd-72,-yd-62),(-yd+62,-yd+72)):
    k=kutu(-45,45,y0,y1,PZ-24,RAY_Z+RAY).cut(sily(25,y0-1,y1+1,0,PZ)); kul.append(k)
yatak=kul[0].union(kul[1])
for y0,y1 in ((-yd-62,-yd-20),(-yd+20,-yd+62)): yatak=yatak.union(kutu(-45,45,y0,y1,RAY_Z+RAY-8,RAY_Z+RAY))
for sg in (-1,1):   # sigmaya kanaldan uc'er M8 ile baglanan alin levhasi
    a=kutu(-60,60,*sorted((-yd+sg*20,-yd+sg*28)),RAY_Z+1,RAY_Z+RAY)
    for x in (-45,0,45): a=a.cut(sily(8.5,*sorted((-yd+sg*19,-yd+sg*29)),x,RAY_Z+RAY/2))
    yatak=yatak.union(a)
ekle('05_salinim_yatagi',yatak,YES)
ekle('05_salinim_pimi',sily(25,-yd-73,-yd+90,0,PZ).union(sily(48,-yd-79,-yd-73,0,PZ)),CEL,tur='uretim')   # flansli pim
ekle('05_pim_emniyeti',sily(36,-yd+73,-yd+88,0,PZ).cut(sily(25,-yd+70,-yd+92,0,PZ)).union(silz(4,PZ+14,PZ+24,0,-yd+82)),YES,tur='satin')   # kopilyali somun
# salinim stoperleri
st=None
for x in (-200,200):
    h=RAY_Z-(KIRIS_Z+KIRIS)-200*math.tan(math.radians(SALINIM))
    s=kutu(x-20,x+20,-yd-15,-yd+15,RAY_Z-h,RAY_Z); st=s if st is None else st.union(s)
ekle('05_salinim_stoperi',st,SIY,'lastik',tur='satin')
# 3-4-17 BACAKLAR --------------------------------------------------------------
ic=BACAK_IC(iz); dis=ic+BACAK_KAL; hx=iz/2
def ayna(s,sx): return s if sx>0 else s.mirror('YZ')
@functools.lru_cache(None)
def tekerlek():
    "4.00-8 traktor desenli lastik + 8 inc 2.50 sac jant, civatali orta; cap ve genislik saticidan, dis bicimi ve et kalinligi temsili."
    don=lambda p: cq.Workplane('XY').polyline(p).close().revolve(360,(0,0,0),(1,0,0))
    J=JANT_CAP/2; ay=lambda p: p+[(-x,y) for x,y in reversed(p)]
    G=32   # jant ic yari genisligi (2.50 inc)
    ja=don([(-G-3,J+13),(-G,J+13),(-G,J),(-20,J),(-15,J-12),(15,J-12),(20,J),(G,J),(G,J+13),(G+3,J+13),(G+3,J-3),(18,J-3),(13,J-15),(-13,J-15),(-18,J-3),(-G-3,J-3)])
    ja=ja.union(silx(2*J-28,-2.5,2.5,0,0)).cut(silx(60.4,-5,5,0,0))
    for a in range(4): ja=ja.cut(silx(12.5,-9,9,BIJON_DAIRE/2*math.cos(a*math.pi/2+.785),BIJON_DAIRE/2*math.sin(a*math.pi/2+.785)))
    R=TEK_CAP/2; B=TEK_GEN/2
    g_=G-.5; yarim=[(-g_,J+.3),(-g_,J+14),(-B+5,J+28),(-B,J+50),(-B+4,R-26),(-B+13,R-17)]; ic_=[(-22,J+.3),(-22,J+17),(-B+13,J+31),(-B+8,J+50),(-B+13,R-32)]
    la=don(yarim+[(-x,y) for x,y in reversed(yarim)]+[(-x,y) for x,y in ic_]+list(reversed(ic_)))
    bant=silx(TEK_CAP,-B+2,B-2,0,0); N=12
    for s_ in (-1,1):
        for a in range(N):
            t=cq.Workplane('XY').box(62,13,24,centered=(True,True,False)).rotate((0,0,0),(0,0,1),s_*40).translate((s_*24,0,R-22)).intersect(kutu(*sorted((s_*3,s_*(B-2))),-60,60,0,R+5))
            la=la.union(t.rotate((0,0,0),(1,0,0),(a+(0 if s_>0 else .5))*360/N).intersect(bant))
    return ja,la
def bacak(sx,sy):
    yc=sy*yd; n=('sag' if sx>0 else 'sol')+'_'+('on' if sy<0 else 'arka')
    dl=yc+ (KIRIS/2)*(1 if sx>0 else -1)            # bu bacagin kizak ekseni (sag: +, sol: -)
    for ad,q,mal,tur,kg in bacak_detay.ciz(ic,yc,sy,dl):      # govde, kapak, zincir tahriki, aks: bkz. bacak_detay.py
        RN=YES if ad in ('03_bacak_kapagi','03_motor_plakasi') else ANT if ad=='03_bacak_zincir_kutusu' else SIY if 'zincir_08B' in ad else CEL
        ekle(f'{ad}_{n}',ayna(q,sx),RN,mal,kg=kg,tur=tur)
    kut=bacak_detay.kapsul(*bacak_detay.yerel(yc,sy),bacak_detay.R1,bacak_detay.R2).extrude(BACAK_KAL).translate((ic,0,0)).union(kutu(ic,dis,yc-65,yc+65,KIRIS_Z-60,KIRIS_Z+KIRIS+8))
    L=ic+KIRIS_BOY/2-4-(iz-IZ_MIN)/2                 # kizak boyu sabit kalir
    kz=profil_x(KIZAK,KIZAK_ET,ic-L,dis-bacak_detay.KAPAK,dl,KIRIS_Z+(KIRIS-KIZAK)/2)
    s0=BACAK_IC(IZ_MIN)-PIM_X[1]; adim=IZ_ADIM/2; yo=1 if sx>0 else -1     # delikler her iz adiminda iki pime denk gelir
    for i in range(int((IZ_MAX-IZ_MIN)/IZ_ADIM+(PIM_X[1]-PIM_X[0])/adim)+1): kz=kz.cut(silz(PIM_CAP+.5,KIRIS_Z,KIRIS_Z+KIRIS,ic-s0-i*adim,dl))
    ya=sorted((dl+yo*(KIZAK/2-KIZAK_ET-1),dl+yo*(KIZAK/2+1)))               # durdurucu civatanin gezdigi yarik
    kz=kz.cut(kutu(ic-(BACAK_IC(IZ_MAX)-284),ic-(BACAK_IC(IZ_MIN)-296),*ya,KIRIS_Z+KIRIS/2-5.6,KIRIS_Z+KIRIS/2+5.6))
    pm=None
    for x in PIM_X:
        q=silz(PIM_CAP,KIRIS_Z-1,KIRIS_Z+KIRIS+9,x,dl).union(silz(20,KIRIS_Z-9,KIRIS_Z-.5,x,dl)).union(silz(20,KIRIS_Z+KIRIS+.5,KIRIS_Z+KIRIS+9,x,dl)); pm=q if pm is None else pm.union(q)
    ekle(f'02_kizak_pimi_{n}',ayna(pm,sx),YES,tur='satin')
    dc=[dl+yo*(KIZAK/2-KIZAK_ET+1),dl+yo*(KIRIS/2+.5),dl+yo*(KIRIS/2+8)]
    ekle(f'02_kizak_durdurucu_{n}',ayna(sily(10,*sorted(dc[:2]),290,KIRIS_Z+KIRIS/2).union(sily(17,*sorted(dc[1:]),290,KIRIS_Z+KIRIS/2)),sx),SIY,tur='satin')
    # alcak tekerlek tamponu: bacaga bagli, iz degisince tekerlekle birlikte gider
    uc=yc+sy*(TEK_CAP/2+TAMPON_BOS); on=lambda a,b:sorted((a,b))
    kol=kutu(ic+8,ic+38,*on(yc+sy*50,uc),200,230).cut(kut)
    kol=kol.cut(kutu(ic+10,ic+36,*on(yc+sy*40,uc-sy*1),202,228))    # 30x30x2 profil
    kol=kol.union(kutu(ic+8,hx+75,*on(uc,uc+sy*5),140,260))
    ekle(f'13_tampon_kolu_{n}',ayna(kol,sx),ANT)
    ekle(f'13_tekerlek_tamponu_{n}',ayna(kutu(ic+4,hx+79,*on(uc+sy*5,uc+sy*(5+TAMPON_KAL)),130,270).edges('|Z').fillet(20),sx),cq.Color(.95,.75,.1),'lastik',kg=.9,tur='satin')
    ekle(f'02_kizak_{n}',ayna(kz,sx),CEL)
    # motor plakasi + motor
    my=yc-sy*MOTOR_DY
    ekle(f'03_motor_RobStride04_{n}',wp(yer('robstride_04',(sx*(ic-8-25),my,MOTOR_Z),(0,sx,0),(sx,0,0))),SIY,kg=1.42,tur='satin')
    # fren flansi: bacaga kaynakli, ic rulman bunun icinde (rulman araligi buyur); fren yayla kapanir, dogrudan aksi tutar
    ff=silx(FREN_CAP,ic-FREN_FL,ic,yc,r).cut(silx(47,ic-FREN_FL-1,ic+1,yc,r))
    for a in range(3): t=math.radians(120*a-90); ff=ff.cut(silx(6,ic-FREN_FL-1,ic+1,yc+FREN_DAIRE/2*math.cos(t),r+FREN_DAIRE/2*math.sin(t)))   # M6 dis
    ekle(f'03_fren_flansi_{n}',ayna(ff,sx),YES)
    ekle(f'03_park_freni_BFK458_{n}',wp(yer('fren_bfk458_12',(sx*(ic-FREN_FL),yc,r),(-sx,0,0),(0,sx,0))),SIY,kg=3.5,tur='satin')
    # aks + gobek; iki rulman, disarida emniyetli somun
    ekle(f'04_rulman_SKF6005_{n}',wp(*[yer('skf_6005',(x0 if sx>0 else -x0-12,yc,r)) for x0 in (ic-FREN_FL,dis-12)]),CEL,kg=.16,tur='satin')
    ekle(f'04_teker_somunu_{n}',ayna(silx(38,hx+20.5,hx+35,yc,r).cut(silx(25,hx+20,hx+36,yc,r)),sx),CEL,tur='satin')
    go=silx(60,dis+4,hx+20,yc,r).union(silx(150,hx-14.5,hx-2.5,yc,r)).cut(silx(25,dis-1,hx+30,yc,r)).cut(kutu(ic+56,ic+112,yc-4,yc+4,r,r+15.5))
    so=None   # 4 bijon, 100 mm daire
    for a in range(4):
        P_=(yc+BIJON_DAIRE/2*math.cos(a*math.pi/2+.785),r+BIJON_DAIRE/2*math.sin(a*math.pi/2+.785)); go=go.cut(silx(12.2,hx-20,hx,*P_))
        q=silx(12,hx-14.5,hx+18,*P_).union(silx(19,hx+2.6,hx+13,*P_)); so=q if so is None else so.union(q)
    ekle(f'04_gobek_{n}',ayna(go,sx),GRI,'alu'); ekle(f'04_bijonlar_{n}',ayna(so,sx),CEL,tur='satin')
    ja,la=tekerlek(); T=lambda q:ayna(q.translate((hx,yc,r)),sx)
    ekle(f'04_jant_{n}',T(ja),YES,kg=2.0,tur='satin'); ekle(f'04_lastik_{n}',T(la),SIY,'lastik',kg=2.4,tur='satin')
    # 17 camurluk
    ca=silx(TEK_CAP+76,hx-TEK_GEN/2-4,hx+TEK_GEN/2+8,yc,r).cut(silx(TEK_CAP+70,hx-90,hx+90,yc,r)).intersect(kutu(hx-90,hx+90,yc-235,yc+235,r+165,r+300))
    ca=ca.union(kutu(dis,hx-TEK_GEN/2-1,yc-20,yc+20,r+TEK_CAP/2+30,r+TEK_CAP/2+36.5).intersect(silx(TEK_CAP+76,0,hx,yc,r)))
    ekle(f'17_camurluk_{n}',ayna(ca,sx),YES,'plastik')
for sx in (1,-1):
    for sy in (-1,1): bacak(sx,sy)
# 11/18 MODUL YUVASI, KALDIRMA, HIZLI BAGLANTI ----------------------------------
dz=MOD_STROK if KALDIR else 0
mz0=MOD_ALT_IS+dz; mz1=mz0+MOD_Z
mod=kutu(-MOD_X/2,MOD_X/2,-MOD_Y/2,MOD_Y/2,mz0,mz1).edges('|Z').fillet(20).edges('>Z').fillet(8)
if ZARF: ekle('11_islem_modulu_ZARF_ticari',mod,BEY,kg=40,tur='zarf')
elif CAPA:
    import capa_unite
    capa_unite.ciz(dict(kutu=kutu,silz=silz,sily=sily,ekle=ekle,R=dict(YES=YES,CEL=CEL,GRI=GRI,ANT=ANT)),dz)
elif LAZER:
    import lazer_unite
    lazer_unite.ciz(dict(kutu=kutu,silx=silx,sily=sily,silz=silz,ekle=ekle,R=dict(YES=YES,CEL=CEL,GRI=GRI,ANT=ANT,SIY=SIY,BEY=BEY,SAR=cq.Color(.95,.75,.1))),dz,RU+40,mz1,UST)
elif TAM:
    import xy_unite
    xy_unite.ciz(dict(kutu=kutu,silx=silx,sily=sily,silz=silz,profil_x=profil_x,profil_y=profil_y,ekle=ekle,
      R=dict(GRI=GRI,CEL=CEL,YES=YES,SIY=SIY,ANT=ANT,BEY=BEY,SAR=cq.Color(.95,.6,.05),SAY=cq.Color(.75,.85,.88,.35))),dz,inik=not KALDIR)
# tasiyici cerceve: modulun ustune civatalanan levha, iki yanda kizak
tas=kutu(-215,215,-205,205,mz1,mz1+8)   # Y +-205: motorlara 25 mm bosluk; ortasi acik
tas=tas.cut(kutu(-150,150,-150,150,mz1-1,mz1+9))
for x in (-190,190):
    for y in (-190,0,190): tas=tas.cut(silz(11,mz1-1,mz1+9,x,y))
for x in (-120,120): tas=tas.union(kutu(x-25,x+25,-205,-150,mz1,mz1+8))
dikme=None
for x in (-150,150):
    for y in (-190,190):
        d=silz(30,mz1+8,mz1+8+256,x,y); dikme=d if dikme is None else dikme.union(d)
ekle('18_hizli_baglanti_plakasi',tas,YES,'alu')
KZ=RU+85   # kilit piminin yuksekligi: unite kalkikken mildeki delige girer
for x,y in ((150,190),(-150,-190)): dikme=dikme.cut(silx(10.4,x-20,x+20,y,KZ-MOD_STROK+dz))
ekle('11_kilavuz_miller',dikme,CEL,kg=4*.256*2.2,tur='satin')   # ici bos 30x4 mil
# sasede kilavuz kopru: 4 yatakli levha + ayaklar
kpz=RU+30; KPT=10   # 0.6: 6 mm celik yerine 10 mm EN AW-5083 levha
kp=kutu(-300,300,-225,225,kpz,kpz+KPT).cut(kutu(-110,110,-165,165,kpz-1,kpz+KPT+1))
for x in (-150,150):
    for y in (-190,190): kp=kp.cut(silz(48,kpz-1,kpz+KPT+1,x,y))
if LAZER:
    for x in (-70,70):
        for y in (-196,196): kp=kp.cut(silz(11,kpz-1,kpz+KPT+1,x,y))
ekle('11_modul_yuvasi_koprusu',kp,GRI,'alu'); ay_=None
for x in (-280,280): q=profil_y(40,3,-225,225,x,RU).intersect(kutu(x-20,x+20,-225,225,RU,kpz)); ay_=q if ay_ is None else ay_.union(q)
ekle('11_kopru_ayaklari',ay_,GRI,'alu')
yt=None
for x in (-150,150):
    for y in (-190,190):
        b=silz(48,kpz-10,kpz+40,x,y).union(silz(66,kpz+KPT,kpz+KPT+8,x,y)).cut(silz(30.2,kpz-20,kpz+60,x,y)); yt=b if yt is None else yt.union(b)
ekle('11_lineer_yataklar',yt,CEL,kg=1.2,tur='satin')
# iki elektrikli kaldirici (0.10: SLA019, gercek boy). Govde yukarida, mil asagida; ust ucu kopruye civatali U tasiyicida.
# Kapali boy 291 mm oldugu icin ust pim govde kapagini asar: ust bakim kapaginda kabartma var.
PZ_U=MOD_ALT_IS+MOD_STROK+MOD_Z+8+KLD_PIM+KLD_BOY   # ust pim (sabit)
PZ_A=mz1+8+KLD_PIM                                   # alt pim (plakayla hareket eder)
ka=[]; km=[]; tsy=None; mfs=None; kpu=None; kpa=None; add_=lambda t,q:q if t is None else t.union(q)
for g in (1,-1):
    x0,y0=g*190,g*KLD_Y
    # yerel -> arac: yerel x asagi, yerel y = g*Y (motor ic tarafa), pim ekseni X
    pl=cq.Plane(origin=(x0,y0,PZ_U),xDir=(0,0,-1),normal=(g,0,0))
    for l,q in zip((ka,km),kaldirici(0 if KALDIR else MOD_STROK)): l+=[k.translate(cq.Vector(74,-37.5,0)).moved(cq.Location(pl)) for k in q]
    t=kutu(x0-28.5,x0+28.5,y0-28,y0+28,kpz+KPT,PZ_U+11).cut(kutu(x0-23.5,x0+23.5,y0-29,y0+29,kpz,PZ_U+20))
    ys=sorted((y0+g*23,y0+g*28)); t=t.union(kutu(x0-28.5,x0+28.5,*ys,kpz+KPT,PZ_U-40))                # sirt: iki yanagi baglar
    for sx in (-1,1):
        t=t.union(kutu(*sorted((x0+sx*23.5,x0+sx*50)),y0-28,y0+28,kpz+KPT,kpz+KPT+5))
        t=t.union(silx(20,*sorted((x0+sx*10.5,x0+sx*28.5)),y0,PZ_U))
        for yy in (-16,16): t=t.cut(silz(6.6,kpz,kpz+KPT+9,x0+sx*39,y0+yy))
    tsy=add_(tsy,t.cut(silx(8.1,x0-60,x0+60,y0,PZ_U)))
    m=kutu(x0-22,x0+22,y0-22,y0+22,mz1+8,mz1+11).cut(kutu(x0-10.5,x0+10.5,y0-12.5,y0+12.5,mz1+7,mz1+30))
    for sx in (-1,1): m=m.union(kutu(*sorted((x0+sx*10.5,x0+sx*16.5)),y0-12,y0+12,mz1+8,PZ_A+11))
    mfs=add_(mfs,m.cut(silx(8.1,x0-60,x0+60,y0,PZ_A)))
    kpu=add_(kpu,silx(8,x0-32,x0+32,y0,PZ_U)); kpa=add_(kpa,silx(8,x0-19,x0+19,y0,PZ_A))
for p_ in parca:
    if p_['ad']=='11_modul_yuvasi_koprusu':
        s=cq.Workplane(obj=p_['s'])
        for g in (1,-1):
            s=s.cut(kutu(g*190-21,g*190+21,g*KLD_Y-21,g*KLD_Y+21,kpz-2,kpz+KPT+2))
            for sx in (-1,1):
                for yy in (-16,16): s=s.cut(silz(6.6,kpz-1,kpz+KPT+1,g*190+sx*39,g*KLD_Y+yy))
        p_['s']=cq.Compound.makeCompound(s.solids().vals())
ekle('11_elektrikli_kaldirici',cq.Workplane(obj=cq.Compound.makeCompound(ka)),SIY,kg=2.8,tur='satin'); ekle('11_kaldirici_mili',cq.Workplane(obj=cq.Compound.makeCompound(km)),CEL,kg=.4,tur='satin')
ekle('11_kaldirici_tasiyici',tsy,YES); ekle('11_kaldirici_alt_mafsal',mfs,YES); ekle('11_kaldirici_ust_pimleri',kpu,CEL,tur='satin'); ekle('11_kaldirici_alt_pimleri',kpa,CEL,tur='satin')
# bakim kilidi: kopruye bagli yayli pim; unite asagidayken geri cekik cizilir
kb_=None; kp_=None
for x,y in ((150,190),(-150,-190)):
    g=1 if x>0 else -1; a=0 if KALDIR else 40
    b=kutu(*sorted((x+g*36,x+g*50)),y-12,y+12,kpz+KPT,KZ+12).cut(silx(10.4,x-60,x+60,y,KZ)); kb_=b if kb_ is None else kb_.union(b)
    p=silx(10,*sorted((x+g*(a-20),x+g*(a+55))),y,KZ).union(silx(20,*sorted((x+g*(a+55),x+g*(a+63))),y,KZ)); kp_=p if kp_ is None else kp_.union(p)
ekle('11_bakim_kilidi_yuvasi',kb_,YES); ekle('11_bakim_kilidi_pimi',kp_,cq.Color(.8,.08,.08),tur='satin')
# 6 BATARYA, 7 ELEKTRONIK --------------------------------------------------------
by=BAT_Y0; bz=RU; bb0=by+12   # 0.10: batarya yatik, on kenari kutu yuzunden 12 mm; uclar arkada
ekle('06_batarya_kutusu',acik_kutu(-BAT[0]/2,BAT[0]/2,by,by+BAT[1],bz,bz+BAT[2],2,'+Z'),ANT,'alu')
for i in range(2 if TAM or LAZER else 1):
    ekle(f'06_batarya_48V{BAT_AH}Ah'+('_2' if i else ''),kutu(-BAT_OLCU[0]/2,BAT_OLCU[0]/2,bb0,bb0+BAT_OLCU[1],bz+3+i*94,bz+3+i*94+BAT_OLCU[2]).edges('|Z').fillet(6),SIY,kg=BAT_KG,tur='satin')
ekle('06_batarya_kapagi',kutu(-BAT[0]/2,BAT[0]/2,by,by+BAT[1],bz+BAT[2],bz+BAT[2]+3).edges('|Z').fillet(18),YES,'alu')
kay=None; kz=bz+3+(94 if TAM or LAZER else 0)+BAT_OLCU[2]
for y in (bb0+80,bb0+280):
    k=kutu(-244,244,y-15,y+15,bz+2.2,kz+3).cut(kutu(-241,241,y-16,y+16,bz+1,kz+.5)); kay=k if kay is None else kay.union(k)
ekle('06_batarya_kayislari',kay,GRI)
ekle('06_havalandirma_tapasi',silz(22,bz+BAT[2]+3,bz+BAT[2]+10,200,by+40),GRI,'plastik',tur='satin')
ekle('06_ana_sigorta',kutu(266,310,380,500,bz+35,bz+115).edges('|Z').fillet(5),cq.Color(.85,.45,.1),kg=.5,tur='satin')   # kutunun yaninda: batarya yukari cikarken engel olmaz
ekle('06_ana_salter',silx(52,293,315,450,755).union(silx(24,315,329,450,755)).union(kutu(328,351,442,458,728,782)),cq.Color(.8,.08,.08),kg=.6,tur='satin')   # sag yanda, disaridan
ey=ELK_Y0
import elektronik_cekmece as EC   # kizak, on kapi, filtreli fan (0.15)
import elektronik_kutusu as EK      # ic yerlesim (0.11)
ekle('07_elektronik_kutusu',acik_kutu(-ELK[0]/2,ELK[0]/2,ey,ey+ELK[1],ELK_Z,ELK_Z+ELK[2],2,'+Z').cut(EK.govde_delikleri()).cut(EC.kutu_delikleri()),ANT,'alu')
for a_,s_,r_,kg_,m_,t_ in EK.parcalar(): ekle(a_,s_,cq.Color(*r_),m_,kg=kg_,tur=t_)
ekle('07_elektronik_kapagi',kutu(-ELK[0]/2,ELK[0]/2,ey,ey+ELK[1],ELK_Z+ELK[2],ELK_Z+ELK[2]+3).edges('|Z').fillet(18),YES,'alu')
ayk=None
for y in (330,550):                     # elektronik kutusu 0.15'ten beri kizakta
    for x in (-1,1):
        a=kutu(*sorted((x*260.2,x*298)),y-20,y+20,RU,RU+5).union(kutu(*sorted((x*260.2,x*265)),y-20,y+20,RU,RU+45))
        a=a.union(silz(15,RU+5,RU+11,x*282,y)).union(silx(13,*sorted((x*265,x*271)),y,RU+30)); ayk=a if ayk is None else ayk.union(a)
EC.ciz(ekle,dict(YES=YES,CEL=CEL,GRI=GRI,SIY=SIY,BEY=BEY,SAR=cq.Color(.95,.75,.1)))
ekle('06_batarya_kutusu_ayaklari_civatali',ayk,YES)
# 14 kablo kanallari (raylarin ustunde, kutular arasinda acik kanal, ray ic yanina)
kk=None
for x in (-1,1):
    X0,X1=(262,298) if x>0 else (-298,-262)
    for y0,y1 in ((-300,-228),(228,300)):
        c=kutu(X0,X1,y0,y1,RU,RU+30).cut(kutu(X0+2,X1-2,y0-1,y1+1,RU+2,RU+31)); kk=c if kk is None else kk.union(c)
ekle('14_kablo_kanallari',kk,GRI,'plastik')
# 12 GOVDE + 15 BAKIM KAPAGI ------------------------------------------------------
def kab(o):
    pr=[(-620+o,RU+2),(ARKA-o,RU+2),(ARKA-o,UST-25),(ARKA-17-o*.6,UST-o),(-480+o*.4,UST-o),(-620+o,UST-95)]
    return cq.Workplane('YZ').polyline(pr).close().extrude(2*(318-o)).translate((-(318-o),0,0))
gv=kab(0).edges('|Y').fillet(10).cut(kab(2.5))
gv=gv.cut(kutu(-330,330,-700,700,RU-5,RU+4))
# yan kapak acikligi: orta bolme (kaldirma mekanizmasi) ve ust bakim kapagi
gv=gv.cut(kutu(-230,230,-220,220,UST-20,UST+20))
for x in (-1,1):
    for a,b in ((-200,-60),(60,200)): gv=gv.cut(kutu(x*318-10,x*318+10,a,b,RU+60,UST-55))
gv=gv.cut(silx(54,300,330,450,755))                                    # ana salter deligi
gv=gv.cut(silx(60,-330,-300,560,755))                               # sarj soketi
if LAZER:
    import lazer_kutusu as LK
    gv=gv.cut(LK.govde_deligi()).cut(LK.sarj_delikleri(silx))
if TAM: gv=gv.cut(cq.Workplane('XZ').center(0,RU+90).rect(180,70).extrude(60).translate((0,-590,0)))  # on kamera/tarayici penceresi
ak=lambda o:kutu(-248+o,248-o,242+o,ARKA+40,792+o,UST+20)                    # batarya kapagi: ust duzlem ve arka pah; batarya buradan degisir
bk=gv.intersect(ak(1)); gv=gv.cut(ak(0)); ekle('15_batarya_ust_kapagi',bk,YES,'plastik')
gv,on_kapi=EC.govdeyi_bol(gv,kab); ekle('12_govde',gv,ANT,'plastik'); ekle('23_on_kapi',on_kapi,ANT,'plastik')
ust=kutu(-245,245,-235,235,UST+.5,UST+4).edges('|Z').fillet(15)
ust=ust.union(kutu(-60,60,-205,-190,UST+3.5,UST+14))
KB=PZ_U+14                                                            # kabartmanin ic yuksekligi (kaldirici ust pimi)
ust=ust.cut(kutu(-226,226,-100,100,UST-5,UST+9)).union(kutu(-228,228,-102,102,UST+.5,KB+2).edges('|Z').fillet(12).edges('>Z').fillet(3).cut(kutu(-226,226,-100,100,UST-5,KB).edges('|Z').fillet(10)))
if LAZER: ust=ust.cut(kutu(-112,112,-205,205,UST-5,UST+14.5)).union(kutu(-114,114,-207,207,UST+.5,KB+2).edges('|Z').fillet(8).cut(kutu(-112,112,-205,205,UST-5,KB))).cut(kutu(-112,112,-103,103,UST-5,KB)).cut(kutu(-226,226,-99,99,UST-5,KB-8))
ekle('15_ust_bakim_kapagi',ust,YES,'alu')
yk=None
for x in (-1,1):
    for a,b in ((-215,-50),(50,215)):
        c=kutu(318.5 if x>0 else -321.5,321.5 if x>0 else -318.5,a,b,RU+45,UST-40); yk=c if yk is None else yk.union(c)
ekle('15_yan_bakim_kapaklari',yk,YES,'alu')
# 8-9-10-13 SENSORLER, ACIL DURDURMA -------------------------------------------------
if TAM:
    kb=kutu(-90,90,-640,-622,RU+55,RU+125).cut(kutu(-78,78,-636,-621,RU+63,RU+117))
    ekle('08_on_kamera_yuvasi',kb,GRI,'alu')
    ekle('08_on_kamera_OAK_D_Pro_W',wp(yer('oak_d_pro_w',(0,-611.6,RU+94),(-1,0,0),(0,-1,0))),SIY,kg=.12,tur='satin')
    lm=kutu(-45,45,-505+20,-505+110,UST,UST+4).union(silz(40,UST+4,UST+40,0,-440)).union(silz(80,UST+40,UST+44,0,-440))
    ekle('09_lidar_ayagi',lm,GRI,'alu'); ekle('09_lidar',silz(76,UST+44,UST+90,0,-440).edges().fillet(4),SIY,kg=.4,tur='satin')
for ad,y in (('ana',500),('yon',-330)) if TAM else (): 
    a=silz(60,UST,UST+4,230 if ad=='yon' else -283,y).union(silz(22,UST+4,UST+(110),230 if ad=='yon' else -283,y))
    ekle(f'10_rtk_anten_ayagi_{ad}',a,GRI,'alu')
    ekle(f'10_rtk_anten_{ad}',silz(120,UST+110,UST+132,230 if ad=='yon' else -283,y).union(silz(90,UST+132,UST+145,230 if ad=='yon' else -283,y)),BEY,kg=.35,tur='satin')
kt=[]; mn=[]   # dort buton (22 mm mantar, 70x70 kutu): yan ortalar, on ve arka uc. Kutunun y ekseni disari bakar
for o,dx,dz_ in (((318.2,0,UST-75),(0,-1,0),(0,0,1)),((-318.2,0,UST-75),(0,1,0),(0,0,1)),((210,-620.2,710),(-1,0,0),(0,0,1)),((200,ARKA+.2,710),(1,0,0),(0,0,1))):
    m=cq.Vector(*o)-cq.Vector(*dx)*17.5+cq.Vector(*dz_)*13.5; m=m.toTuple()   # kutu ortasi eksene gelir
    kt.append(yer('acil_stop_kutu',m,dx,dz_)); mn.append(yer('acil_stop_mantar',m,dx,dz_))
kt_=kt.pop(2); mn_=mn.pop(2)            # ondeki stop on kapiyla doner
for a_,k_,m_ in (('kutulari',wp(*kt),wp(*mn)),('kutusu_kapida',wp(kt_),wp(mn_))):
    n_=1 if 'kapida' in a_ else 3; ekle('13_acil_durdurma_'+a_,k_,cq.Color(.95,.75,.1),kg=.2*n_,tur='satin'); ekle('13_acil_durdurma_mantari'+('_kapida' if n_==1 else ''),m_,cq.Color(.8,.08,.08),kg=.1*n_,tur='satin')
for y0,y1,z0 in ((-650,-622,RU+4),(ARKA+2,ARKA+30,RU+4)):
    t=cq.Workplane('XY').box(560,y1-y0,46,centered=(True,False,False)).edges('|Z').fillet(10).translate((0,y0,z0)); ekle('13_emniyetli_tampon_'+('kapida' if y0<0 else 'arka'),t,SIY,'lastik',kg=.8,tur='satin')
if LAZER: LK.ciz(dict(kutu=kutu,silx=silx,silz=silz,ekle=ekle,R=dict(YES=YES,CEL=CEL,GRI=GRI,ANT=ANT,SIY=SIY,BEY=BEY,SAR=cq.Color(.95,.75,.1)),RU=RU))
if LAZER and '--kablosuz' not in sys.argv:   # 0.18: kablo yollari (yalniz kapali cekmece ve kapida)
    import kablo_yollari as KY
    if not any(a.startswith(('--cek=','--kapi=')) for a in sys.argv):
        for ad_,c_,r_,k_ in KY.parcalar(): ekle(ad_,cq.Workplane(obj=c_),cq.Color(*r_),'su_hortumu' if '_su_' in ad_ else 'kablo',tur='satin')

CEK=next((float(a[6:]) for a in sys.argv if a.startswith('--cek=')),0); KAPI=next((float(a[7:]) for a in sys.argv if a.startswith('--kapi=')),0)   # bakim: cekmece yolu (mm), on kapi acisi (derece)
if CEK or KAPI:
    for q in parca:
        l=EC.konum(q['ad'],CEK,KAPI)
        if l is not None: q['s']=q['s'].moved(l)
if EGIM:
    for q in parca:
        if q['ad'].endswith('_on') : q['s']=q['s'].rotate(cq.Vector(0,0,PZ),cq.Vector(0,1,PZ),EGIM)
if __name__=='__main__':
    for d in ('step','stl','dxf'): (K/d).mkdir(exist_ok=True)
    asm=cq.Assembly(name='AGRO_ROVER_L1')   # kablolar STEP'e yazilmaz (dosyayi cok buyutuyor); 3D sayfada ve kablo_rotalari.json'da
    for q in (q for q in parca if q['ad'][:3]!='25_'): asm.add(q['s'],name=q['ad'],color=q['renk'])
    ek=f"_iz{iz}"+('_tam' if TAM else '')+('_zarf' if ZARF else '_lazer' if LAZER else '_capa' if CAPA else '')+('' if BASIT else '_urunlu')+('_kalkik' if KALDIR else '')+(f'_salinim{EGIM:g}' if EGIM else '')+('_acik' if CEK or KAPI else '')
    if not EGIM: asm.export(str(K/'step'/f'AGRO_ROVER_L1{ek}.step'))
    M=sum(q['kg'] for q in parca); cg=[sum(q['kg']*getattr(q['s'].Center(),a) for q in parca)/M for a in 'xyz']
    bb=cq.Compound.makeCompound([q['s'] for q in parca]).BoundingBox()
    ozet=dict(iz=iz,kalkik=KALDIR,kutle_kg=round(M,1),agirlik_merkezi=[round(c) for c in cg],zarf=[round(bb.xlen),round(bb.ylen),round(bb.zlen)],
      gecersiz=[q['ad'] for q in parca if not q['s'].isValid()],parcalar=[dict(ad=q['ad'],kg=round(q['kg'],2),tur=q['tur'],malzeme=q['mal']) for q in parca])
    # cakisma: hacimli kesisimler
    cak=[]
    for i,a in enumerate(parca):
        if a['ad'][:3]=='25_': continue   # kablolar ayrica: kablo_denetim.py
        A=a['s'].BoundingBox()
        for b in parca[i+1:]:
            if b['ad'][:3]=='25_': continue
            B=b['s'].BoundingBox()
            if A.xmin<B.xmax and B.xmin<A.xmax and A.ymin<B.ymax and B.ymin<A.ymax and A.zmin<B.zmax and B.zmin<A.zmax:
                v=a['s'].intersect(b['s']).Volume()
                if v>5: cak.append((a['ad'],b['ad'],round(v)))
    ozet['cakisma_mm3']=cak
    (K/f'ozet{ek}.json').write_text(json.dumps(ozet,ensure_ascii=False,indent=1))
    print({k:v for k,v in ozet.items() if k!='parcalar'})
    if iz==P.IZ and not KALDIR and not EGIM and not ZARF and not CAPA and not TAM and not LAZER and not CEK and not KAPI:
        for ad in ('03_motor_plakasi_sag_on','18_hizli_baglanti_plakasi','15_ust_bakim_kapagi','06_batarya_kapagi','07_elektronik_kapagi'):
            q=cq.Workplane(obj=next(q['s'] for q in parca if q['ad']==ad)); pl='YZ' if 'motor' in ad else 'XY'
            b=q.val().BoundingBox(); m=(b.xmin+b.xmax)/2 if pl=='YZ' else b.zmin+1
            exporters.exportDXF(cq.Workplane(pl).add(q.intersect(cq.Workplane(pl,origin=(m,0,0) if pl=='YZ' else (0,0,m)).rect(3000,3000).extrude(.5)).faces('<X' if pl=='YZ' else '<Z')),str(K/'dxf'/f'{ad}.dxf'))
        for q in parca:
            exporters.export(cq.Workplane(obj=q['s']),str(K/'stl'/f"{q['ad']}.stl"),tolerance=.3,angularTolerance=.3)
            if q['tur']=='uretim': exporters.export(cq.Workplane(obj=q['s']),str(K/'step'/f"{q['ad']}.step"))
