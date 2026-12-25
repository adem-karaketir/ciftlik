"""X-Y unitesi: 3D yazici duzeni (Y raylari sabit, X koprusu gezer, kafa kopruda), Z ekseni ve
degistirilebilir alet yuvasi. Ilk alet LED isaret isigidir; lazer icin tasarlanmamistir.
Bitkiler alttan gecer: kayislar/motorlar >= 255 mm, alet yukaridayken >= 170 mm."""
import math
from parametreler import *
from urunler import yer,ray,wp,sigma,SIGMA_KG
def ciz(h, dz=0, xh=XY_KAFA[0], yb=XY_KAFA[1], inik=True):
    kutu,silx,sily,silz,px,py,ekle,R=(h[k] for k in ('kutu','silx','sily','silz','profil_x','profil_y','ekle','R'))
    assert abs(xh)<=XY_X and XY_Y[0]<=yb<=XY_Y[1]
    def e(ad,s,*a,**k): ekle('19_xy_'+ad,s.translate((0,0,dz)),*a,**k)
    def bir(l):
        s=l[0]
        for t in l[1:]: s=s.union(t)
        return s
    def boru(x0,x1,y0,y1,z0,z1,yon,t=2):
        i=dict(x=(x0-1,x1+1,y0+t,y1-t,z0+t,z1-t),y=(x0+t,x1-t,y0-1,y1+1,z0+t,z1-t))[yon]
        return kutu(x0,x1,y0,y1,z0,z1).cut(kutu(*i))
    # cerceve 20x40 + plakaya oturan dort takoz (plakanin 11 mm delikleriyle ayni eksende)
    sg=[sigma('2040',(s*235,-200,380),(1,0,0),(0,1,0),400) for s in (-1,1)]+[sigma('2040',(-225,s*190,380),(0,1,0),(1,0,0),450) for s in (-1,1)]
    e('cerceve_sigma',wp(*sg),R['CEL'],'alu',kg=SIGMA_KG['2040']*1.7)
    c=[kutu(x-15,x+15,y-10,y+10,400,420).cut(silz(10.5,399,421,x,y)) for x in (-190,190) for y in (-190,190)]
    e('cerceve_takozlari',bir(c),R['GRI'],'alu')
    e('y_raylari_MGN12',wp(*[ray((s*235,-175,360),(1,0,0),(0,1,0),350) for s in (-1,1)]),R['CEL'],tur='satin')
    # gezer kopru
    e('y_arabalari',wp(*[yer('mgn12h_araba',(s*235,yb-22.7,360),(1,0,0),(0,1,0)) for s in (-1,1)]),R['CEL'],kg=.11,tur='satin')
    k=boru(-274,274,yb-10,yb+10,299,339,'x')
    for s in (-1,1): k=k.union(kutu(s*235-20,s*235+20,yb-23,yb+23,339,347)).union(kutu(s*260-3.4,s*260+3.4,yb-10,yb+10,339,352)).cut(kutu(s*260-.8,s*260+.8,yb-11,yb+11,341.5,353))
    k=k.cut(silz(24,298,302,205,yb)).cut(silz(7,336,340,205,yb))   # X motorunun mili icin
    e('x_koprusu',k,R['YES'],'alu')
    e('x_rayi',wp(ray((-216,yb-10,319),(0,0,1),(1,0,0),432)),R['CEL'],tur='satin')
    # Y tahriki: iki yanda motor, kasnak, kayis (cercevenin disinda)
    m,kn,ky,br,nm=[],[],[],[],[]
    for s in (-1,1):
        X=s*268; nm.append(yer('nema17_40mm',(X,160,400),(0,1,0),(0,0,-1)))
        br.append(kutu(min(s*225,s*290),max(s*225,s*290),137,183,400,404)); br.append(kutu(min(s*245,s*285),max(s*245,s*285),-183,-147,360,364)); m.append(silz(5,337,360,X,-165))
        for y in (160,-165): kn.append(silz(14.5,340,350,X,y).cut(silz(5.2,339,351,X,y)))
        ky+= [kutu(X+d-.7,X+d+.7,-165,160,342,348) for d in (-8,8)]
    e('y_motorlari_NEMA17',wp(*nm),R['SIY'],kg=.56,tur='satin'); e('avara_milleri',bir(m),R['CEL'],tur='satin'); e('kasnaklar',bir(kn),R['CEL'],'alu',tur='satin'); e('motor_ayaklari',bir(br),R['GRI'],'alu')
    e('y_kayislari',bir(ky),R['SIY'],'lastik',tur='satin')
    # X tahriki: kopru altinda motor, ustunde kayis
    e('x_motoru',wp(yer('nema17_40mm',(205,yb,258.8),(0,1,0),(0,0,1))),R['SIY'],kg=.28,tur='satin')
    e('x_mil_kaplini',silz(14,306,330,205,yb).cut(silz(5.1,305,319.6,205,yb)).union(silz(5,329,340,205,yb)),R['CEL'],'alu',tur='satin')
    e('x_kayisi',bir([kutu(-205,205,yb+d-.7,yb+d+.7,341,347) for d in (-6,6)]+[silz(11,340,348,x,yb) for x in (-205,205)]),R['SIY'],'lastik',tur='satin')
    # kafa: araba, tasiyici plaka, Z govdesi
    yk=yb+XY_KAFA_DY
    e('x_arabasi',wp(yer('mgn12h_araba',(xh-22.7,yb-10,319),(0,0,1),(1,0,0))),R['CEL'],kg=.06,tur='satin')
    e('kafa_plakasi',kutu(xh-28,xh+28,yb-28,yb-23,235,392).union(kutu(xh-10,xh+10,yb-24,yb-5.3,348,352)).union(kutu(xh-10,xh+10,yb-6.7-1.6,yb-6.7,341,352)),R['YES'],'alu')
    e('z_ekseni',kutu(xh-20,xh+20,yb-68,yb-28,235,392).edges('|Z').fillet(3).cut(silz(13,234,393,xh,yk)),R['ANT'],kg=.7,tur='satin')
    # alet: asagida ucu yerden 95 mm, yukarida 172 mm; mil Z govdesinin icine girer
    u=95+(0 if inik else XY_Z_STROK)
    e('z_mili',silz(12,u+62,u+215,xh,yk),R['CEL'],tur='satin')
    e('alet_yuvasi',silz(40,u+42,u+62,xh,yk).cut(silz(16,u+41,u+52,xh,yk)),R['YES'],'alu')
    e('isaret_isigi_LED',silz(15.8,u+42,u+52,xh,yk).union(silz(32,u,u+42,xh,yk).edges('<Z').chamfer(5)),R['SAR'],kg=.1,tur='satin')
    # kamera + aydinlatma + koruyucu yan levhalar
    e('ot_kamerasi',wp(yer('oak_d_sr',(-22.5,-207.2,377),(1,0,0),(0,0,-1))),R['SIY'],kg=.07,tur='satin')   # OAK-D SR, asagi bakar
    e('kamera_ayagi',kutu(-50,50,-204.5,-200,364,400),R['GRI'],'alu')
    e('LED_aydinlatma',bir([kutu(-150,150,s*190-8,s*190+8,352,360) for s in (-1,1)]),R['BEY'],kg=.4,tur='satin')
    p=[kutu(s*293-1.5,s*293+1.5,-204,204,130,398) for s in (-1,1)]+[kutu(-291.5,291.5,min(s*201,s*204),max(s*201,s*204),300,398) for s in (-1,1)]
    fir=bir([kutu(-291.5,291.5,min(s*201,s*204),max(s*201,s*204),130,299.5) for s in (-1,1)])
    e('firca_perde_on_arka',fir,R['SIY'],'plastik',kg=.5,tur='satin')
    e('koruyucu_levhalar',bir(p).cut(kutu(-52,52,-210,-200,355,399)),R['SAY'],'plastik')
