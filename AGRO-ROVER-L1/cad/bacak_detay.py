"""Bacak ic detayi (0.6): kaynakli govde + sokulebilir kapak, 08B-1 zincir 15/30 (70 bakla), kaydirmali gergi,
iki yatakli aks, motor dislisinin dis destegi. Ana model `ciz()` ile cagirir; tek basina calistirilinca bir bacagin
gercek disli ve baklali halini cad/step/bacak_detay.step olarak yazar."""
import math, functools
import cadquery as cq
from parametreler import *
P08=12.7; ROLE=8.51; Z1,Z2,BAKLA=15,30,70
PD=lambda z:P08/math.sin(math.pi/z)
ZX=19.5                       # zincir duzlemi: bacagin ic yuzunden
R1,R2=83,60                   # kutunun gobek ve motor ucundaki dis yaricapi
IC_SAC,BANT,KAPAK=5,3,5       # ic levha, cevre sac, kapak
KAYMA=5                       # motor plakasinin gergi yolu (+-)
C_=math.hypot(MOTOR_DY,MOTOR_Z-TEK_CAP/2)
def silx(cap,x0,x1,y=0,z=0): return cq.Workplane('YZ').center(y,z).circle(cap/2).extrude(x1-x0).translate((x0,0,0))
def kutu(x0,x1,y0,y1,z0,z1): return cq.Workplane('XY').box(x1-x0,y1-y0,z1-z0,centered=False).translate((x0,y0,z0))
def bakla_boyu():
    "Iki disli icin gereken bakla sayisi (ISO 606 yaklasigi) ve secilen baklaya denk gelen eksen araligi."
    f=lambda C:2*C/P08+(Z1+Z2)/2+((Z2-Z1)/(2*math.pi))**2*P08/C
    a,b=200,400
    for _ in range(60):
        m=(a+b)/2; a,b=(m,b) if f(m)<BAKLA else (a,m)
    return f(C_),a
def yerel(yc,sy):
    "Gobek ve motor merkezleri ile yardimcilar (YZ)."
    return (yc,TEK_CAP/2),(yc-sy*MOTOR_DY,MOTOR_Z)
def kapsul(h,m,Ra,Rb):
    dx,dz=m[0]-h[0],m[1]-h[1]; L=math.hypot(dx,dz); a=math.atan2(dz,dx); b=math.acos((Ra-Rb)/L)
    pt=lambda c,R,t:(c[0]+R*math.cos(t),c[1]+R*math.sin(t))
    return cq.Workplane('YZ').moveTo(*pt(h,Ra,a+b)).lineTo(*pt(m,Rb,a+b)).threePointArc(pt(m,Rb,a),pt(m,Rb,a-b)).lineTo(*pt(h,Ra,a-b)).threePointArc(pt(h,Ra,a+math.pi),pt(h,Ra,a+b)).close()
def oval(cap,boy,x0,x1,y,z,aci):
    "aci yonunde uzayan yarik"
    return cq.Workplane('YZ').slot2D(cap+boy,cap,math.degrees(aci)).extrude(x1-x0).translate((x0,y,z))
@functools.lru_cache(None)
def disli(z,gercek):
    pd=PD(z)
    if not gercek: return silx(pd-ROLE,-3.6,3.6)
    s=silx(pd+.55*P08,-3.6,3.6); c=None
    for i in range(z):
        t=(i+.5)*2*math.pi/z; k=cq.Workplane('YZ').polyline([(pd/2,-4.35),(pd/2,4.35),(pd/2+9,7.2),(pd/2+9,-7.2)]).close().extrude(9).translate((-4.5,0,0)).union(silx(8.7,-4.5,4.5,pd/2,0)).rotate((0,0,0),(1,0,0),math.degrees(t))
        c=k if c is None else c.union(k)
    return s.cut(c)
def zincir_yolu(h,m,n):
    "n esit adimda makara merkezleri"
    Ra,Rb=PD(Z2)/2,PD(Z1)/2; dx,dz=m[0]-h[0],m[1]-h[1]; L=math.hypot(dx,dz); a=math.atan2(dz,dx); b=math.acos((Ra-Rb)/L); s=math.sqrt(L*L-(Ra-Rb)**2)
    A1=Rb*2*b; A2=Ra*2*(math.pi-b); top=2*s+A1+A2; o=[]
    for i in range(n):
        u=i*top/n; pt=lambda c,R,t:(c[0]+R*math.cos(t),c[1]+R*math.sin(t))
        if u<s: p,q=pt(h,Ra,a+b),pt(m,Rb,a+b); f=u/s; o.append((p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1])))
        elif u<s+A1: o.append(pt(m,Rb,a+b-(u-s)/Rb))
        elif u<2*s+A1: p,q=pt(m,Rb,a-b),pt(h,Ra,a-b); f=(u-s-A1)/s; o.append((p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1])))
        else: o.append(pt(h,Ra,a-b-(u-2*s-A1)/Ra))
    return o
KP_AC=(35,-35,110,-110)       # motor plakasi civatalari: motordan iceri bakan yone gore aci, yaricap 69
def ciz(ic,yc,sy,dl,gercek=False):
    "Sag bacak icin [(ad, sekil, malzeme, tur, kg)] listesi; dl = kizak ekseni (y)."
    h,m=yerel(yc,sy); dis=ic+BACAK_KAL; hx=ic+BACAK_KAL+BACAK_BOSLUK+TEK_GEN/2; ek=math.atan2(m[1]-h[1],m[0]-h[0]); L=[]
    e=lambda ad,s,mal='celik',tur='uretim',kg=None:L.append((ad,s,mal,tur,kg))
    dis_=kapsul(h,m,R1,R2).extrude(BACAK_KAL).translate((ic,0,0))
    boss=lambda:kapsul(h,m,R1-BANT,R2-BANT)
    # govde: ic levha + cevre sac + kizak basligi
    iy=-sy                                             # merkeze bakan yon
    Q=[(m[0]+iy*69*math.cos(math.radians(a)),m[1]+69*math.sin(math.radians(a))) for a in KP_AC]
    g=dis_.cut(boss().extrude(BACAK_KAL).translate((ic+IC_SAC,0,0)))
    kb=kutu(ic-1,dis+1,*sorted((yc-sy*57,yc+sy*90)),KIRIS_Z-70,KIRIS_Z+90)   # motor plakasinin kizaga girmedigi sinir
    g=g.union(silx(156,ic,ic+IC_SAC,*m).cut(kb))
    bas=kutu(ic,dis,yc-65,yc+65,KIRIS_Z-60,KIRIS_Z+KIRIS+8); b2=bas.cut(kutu(ic+IC_SAC,dis-KAPAK,yc-59,yc+59,KIRIS_Z-54,KIRIS_Z+KIRIS+2))
    g=g.union(b2.cut(boss().extrude(BACAK_KAL).translate((ic+IC_SAC,0,0))).cut(kapsul(h,m,R1,R2).extrude(KAPAK+1).translate((dis-KAPAK,0,0))))
    g=g.cut(kapsul(h,m,R1,R2).extrude(KAPAK+1).translate((dis-KAPAK,0,0)))
    # kapak civatalari icin gobekler (M5)
    B=[(h[0]+75*math.cos(ek+t),h[1]+75*math.sin(ek+t)) for t in (math.pi*.6,math.pi*.87,-math.pi*.87,-math.pi*.6)]
    B+=[(m[0]+52*math.cos(ek+t),m[1]+52*math.sin(ek+t)) for t in (1.35,.45,-.45,-1.35)]
    n=(-math.sin(ek),math.cos(ek)); B+=[(h[0]+.45*(m[0]-h[0])+s*n[0]*61,h[1]+.45*(m[1]-h[1])+s*n[1]*61) for s in (-1,1)]
    for p in B: g=g.union(silx(11,ic+IC_SAC-.1,dis-KAPAK,*p))
    for p in B: g=g.cut(silx(4.2,dis-KAPAK-14,dis-KAPAK+1,*p))
    pim=[(h[0]+75*math.cos(ek+t),h[1]+75*math.sin(ek+t)) for t in (math.pi*.74,-math.pi*.74)]   # iki Ø6 konum pimi
    for p in pim: g=g.union(silx(12,ic+IC_SAC-.1,dis-KAPAK,*p))
    for p in pim: g=g.cut(silx(6,dis-KAPAK-10,dis-KAPAK+1,*p))
    g=g.cut(silx(47,ic-1,ic+IC_SAC+1,*h)).cut(oval(60,2*KAYMA,ic-1,ic+IC_SAC+1,*m,ek))
    for p in Q: g=g.cut(silx(6.6,ic-1,ic+IC_SAC+1,*p))
    kz=kutu(ic-1,dis-KAPAK,dl-KIZAK/2,dl+KIZAK/2,KIRIS_Z+(KIRIS-KIZAK)/2,KIRIS_Z+(KIRIS+KIZAK)/2)   # kizak ic levhadan girer, dis levhaya dayanir
    g=g.cut(kz); e('03_bacak_zincir_kutusu',g)
    sm=None                                            # motor plakasinin kaynak somunlari
    for p in Q:
        if (p[0]-h[0])*iy>0: s=silx(11,ic+IC_SAC,ic+IC_SAC+5,*p).cut(silx(6.2,ic,ic+20,*p)).cut(dis_ if 0 else kutu(0,1,0,1,-9,-8)); sm=s if sm is None else sm.union(s)
    e('03_kaynak_somunlari',sm,tur='satin')
    # kapak
    k=kapsul(h,m,R1,R2).extrude(KAPAK).translate((dis-KAPAK,0,0)).union(silx(64,dis-14,dis-KAPAK+.1,*h))
    k=k.cut(silx(47,dis-12,dis+1,*h)).cut(silx(40,dis-15,dis+1,*h)).cut(oval(33,2*KAYMA,dis-KAPAK-1,dis+1,*m,ek))
    for p in B: k=k.cut(silx(5.5,dis-KAPAK-1,dis+1,*p)).cut(cq.Workplane('YZ').center(*p).circle(5.6).workplane(offset=-2.9).circle(2.75).loft().translate((dis,0,0)))
    for p in pim: k=k.cut(silx(6,dis-KAPAK-1,dis+1,*p))
    D=[(m[0]+25*math.cos(ek+t),m[1]+25*math.sin(ek+t)) for t in (math.pi/2,-math.pi/2)]
    for p in D: k=k.cut(silx(4.2,dis-KAPAK-1,dis+1,*p))
    rk=silx(66,dis,dis+2,*h).cut(silx(36,dis-1,dis+3,*h)); RV=[(h[0]+28*math.cos(t),h[1]+28*math.sin(t)) for t in (.5,2.6,4.7)]
    for p in RV: rk=rk.cut(silx(4.3,dis-1,dis+3,*p)); k=k.cut(silx(3.3,dis-11,dis+1,*p))
    e('03_bacak_kapagi',k); e('03_rulman_kapagi',rk)
    # motor plakasi: kizakla cakismaz, yariklarla zincir yonunde +-5 mm kayar
    mp=silx(156,ic-8,ic,*m).cut(kb.translate((-9,0,0)).union(kb)).cut(silx(60,ic-9,ic+1,*m))
    for a in range(12): t=math.radians(15+30*a); mp=mp.cut(silx(5.5,ic-9,ic+1,m[0]+57.56*math.cos(t),m[1]+57.56*math.sin(t)))
    for p in Q: mp=mp.cut(oval(6.6,2*KAYMA,ic-9,ic+1,*p,ek))
    e('03_motor_plakasi',mp)
    # aks: Ø25, zincir kutusu icinde Ø32 omuz; iki kama (disli), bir kama (gobek), bir kama (fren)
    ax=silx(25,ic-FREN_FL-46,hx+20,*h).union(silx(24,hx+20,hx+48,*h)).union(silx(32,ic-2,ic+10,*h))
    kama=lambda x0,x1,yon,d=0:kutu(x0,x1,h[0]-4,h[0]+4,*sorted((h[1]+yon*(8.5-d),h[1]+yon*15.5)))   # 8x7: aksta 4 mm derin
    for x0,x1,yo in ((ic+10.5,ic+28.5,1),(ic+10.5,ic+28.5,-1),(ic+56,ic+112,1),(ic-FREN_FL-42,ic-FREN_FL-10,1)): ax=ax.cut(kama(x0,x1,yo))
    e('04_aks',ax)
    km=kama(ic+10.5,ic+28.5,1).union(kama(ic+10.5,ic+28.5,-1)).union(kama(ic+56,ic+112,1)); e('04_kamalar_8x7',km,tur='satin')
    yuv=lambda s:s.cut(silx(25,ic-60,hx+60,*h)).cut(km)
    ak=silx(32,ic+29,ic+33,*h).union(silx(32,dis,dis+4,*h)).cut(silx(25,ic,hx,*h)); e('04_ara_halkalari',ak)
    # disliler
    d2=disli(Z2,gercek).translate((ic+ZX,*h)).union(silx(46,ic+10,ic+29,*h)); d2=yuv(d2)
    if gercek:
        for a in range(5): t=2*math.pi*a/5; d2=d2.cut(silx(17,ic+10,ic+29,h[0]+36*math.cos(t),h[1]+36*math.sin(t)))
    e('03_disli_30',d2,kg=.55)
    d1=disli(Z1,gercek).translate((ic+ZX,*m)).union(silx(48,ic-7.5,ic+9,*m)).union(silx(47,ic+8,ic+23.1,*m)).union(silx(15,ic+23,dis,*m))
    vd=None
    for a in range(9):
        t=2*math.pi*a/9; p=(m[0]+18*math.cos(t),m[1]+18*math.sin(t)); d1=d1.cut(silx(5.5,ic-8,ic+24,*p)); q=silx(5,ic-7.5,ic+23,*p).union(silx(8.5,ic+23.1,ic+28,*p)); vd=q if vd is None else vd.union(q)
    e('03_disli_15_flansli',d1,kg=.42); e('03_disli_15_civatalari',vd,tur='satin')
    # motor dislisinin dis destegi: 6002 rulman, kapakta kayan kapakcik
    dk=silx(46,dis,dis+3,*m).union(oval(24,36,dis,dis+3,*m,ek+math.pi/2)).union(silx(32.9,dis-6,dis+.1,*m)).union(silx(40,dis+3,dis+6,*m)).cut(silx(32,dis-7,dis+3,*m))
    for p in D: dk=dk.cut(oval(4.4,2*KAYMA,dis-1,dis+7,*p,ek))
    e('03_dis_destek_yatagi',dk)
    e('03_rulman_6002',silx(32,dis-6,dis+3,*m).cut(silx(15,dis-7,dis+4,*m)),tur='satin',kg=.03)
    # zincir
    if gercek:
        yol=zincir_yolu(h,m,BAKLA); z_=[]
        for i,(y,z) in enumerate(yol):
            y2,z2=yol[(i+1)%BAKLA]; a=math.degrees(math.atan2(z2-z,y2-y)); w=5.6 if i%2 else 7.4
            z_.append(silx(ROLE,-3.8,3.8,y,z).translate((ic+ZX,0,0)))
            lev=cq.Workplane('YZ').slot2D(P08+10.5,10.5,a).extrude(1.5).translate((0,(y+y2)/2,(z+z2)/2))
            z_+= [lev.translate((ic+ZX+w-1.5,0,0)),lev.translate((ic+ZX-w,0,0))]
        zn=cq.Workplane(obj=cq.Compound.makeCompound([s.val() for s in z_]))
    else: zn=kapsul(h,m,PD(Z2)/2+5.5,PD(Z1)/2+5.5).extrude(17).cut(kapsul(h,m,PD(Z2)/2-5.5,PD(Z1)/2-5.5).extrude(17)).translate((ic+ZX-8.5,0,0)).cut(silx(PD(Z2)-ROLE,ic+ZX-3.6,ic+ZX+3.6,*h)).cut(silx(PD(Z1)-ROLE,ic+ZX-3.6,ic+ZX+3.6,*m)).cut(silx(47.5,ic,ic+24,*m))
    e('03_zincir_08B',zn,tur='satin',kg=BAKLA*P08/1000*.7)
    return L
if __name__=='__main__':
    import sys,pathlib,json
    K=pathlib.Path(__file__).resolve().parent; n,C=bakla_boyu(); print(f'eksen araligi {C_:.2f} mm, gereken bakla {n:.2f}; {BAKLA} bakla icin tam aralik {C:.2f} mm, gergi yolu +-{KAYMA}')
    ic=BACAK_IC(); yc=-DINGIL/2; L=ciz(ic,yc,-1,yc+30,True); a=cq.Assembly(name='BACAK_DETAY')
    REN={'03_bacak_zincir':(.16,.18,.19),'03_bacak_kapagi':(.18,.55,.25),'03_disli':(.85,.55,.15),'03_zincir':(.35,.35,.38),'04_aks':(.75,.77,.8)}
    top=0
    for ad,s,mal,tur,kg in L:
        v=s.val() if s.solids().size()==1 else cq.Compound.makeCompound(s.solids().vals()); r=next((c for k,c in REN.items() if ad.startswith(k)),(.6,.62,.64))
        w=kg or v.Volume()*7.85e-6; top+=w; print(f'{ad:28s} {w:6.2f} kg  gecerli={v.isValid()} kati={len(v.Solids())}')
        a.add(v,name=ad,color=cq.Color(*r))
        if tur=='uretim': cq.exporters.export(cq.Workplane(obj=v),str(K/'step'/f'detay_{ad}.step'))
    print('toplam',round(top,2)); a.export(str(K/'step'/'bacak_detay.step'))
    for i,p in enumerate(L):
        for q in L[i+1:]:
            A,B=p[1].combine().val().BoundingBox() if 0 else cq.Compound.makeCompound(p[1].solids().vals()).BoundingBox(),cq.Compound.makeCompound(q[1].solids().vals()).BoundingBox()
            if A.xmin<B.xmax and B.xmin<A.xmax and A.ymin<B.ymax and B.ymin<A.ymax and A.zmin<B.zmax and B.zmin<A.zmax:
                v=sum(cq.Compound.makeCompound(p[1].solids().vals()).intersect(t).Volume() for t in q[1].solids().vals())
                if v>3: print('CAKISMA',p[0],q[0],round(v))
