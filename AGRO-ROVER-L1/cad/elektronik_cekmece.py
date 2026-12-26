"""Elektronik kutusunun taşıyıcısı ve soğutması (0.15): kutu iki teleskopik kızakla öne çekilir, gövdenin ön ucu sola açılan kapıdır, filtreli fan dış hava basar.
Tek kaynak: ölçüler hem 3B modele hem electronics/kutu_yerlesimi.py denetimine gider. Yerel eksen elektronik_kutusu.py ile aynıdır.
Dayanak: fan ebm-papst 8400 N IP68 sınıfı 80 x 80 x 25, 24 V, 1,4 W, 58 m3/h serbest hava (satıcı sayfası); kızak 45 kg sınıfı, kapalı boy 300 (satıcı sayfası), kesiti 12,7 x 45,7 TAHMİN; filtre, menfez, kapı ve mandal bizim ön tasarımımız."""
import cadquery as cq
from parametreler import ELK, ELK_Y0, ELK_Z, RAY_Z, RAY, UST
from elektronik_kutusu import O, IC
RU=RAY_Z+RAY
KY=-560                      # kapının gövdeden ayrıldığı düzlem
MX,MY=-323,KY                # menteşe ekseni (düşey)
KURS,ACI=305,100             # çekmece yolu, kapı açısı
FAN=(15,95,30,110)           # fanın ön duvardaki yeri: yerel x0,x1,z0,z1
FAN_W,FAN_SERBEST=1.4,58
CIK=(150,120,40,135)         # sağ duvardaki çıkış: y merkezi, boy, yükseklik, z merkezi
KIZ=(35,80.7,12.7)           # kızak yerel z0,z1 ve kalınlık
KIZAK_KG=45
def kutu(x0,x1,y0,y1,z0,z1): return cq.Workplane('XY').box(x1-x0,y1-y0,z1-z0,centered=False).translate((x0,y0,z0))
def sily(cap,y0,y1,x,z): return cq.Workplane('XZ').center(x,z).circle(cap/2).extrude(-(y1-y0)).translate((0,y0,0))
def silz(cap,z0,z1,x,y): return cq.Workplane('XY').center(x,y).circle(cap/2).extrude(z1-z0).translate((0,0,z0))
FX,FZ=O[0]+(FAN[0]+FAN[1])/2,O[2]+(FAN[2]+FAN[3])/2     # fan merkezi, araç ekseni
def birles(l):
    s=l[0]
    for t in l[1:]: s=s.union(t)
    return s
def kutu_delikleri():
    "elektronik kutusunun duvarından çıkarılacak hava delikleri"
    y,b,h,z=CIK
    return sily(76,ELK_Y0-1,ELK_Y0+3,FX,FZ).union(kutu(ELK[0]/2-3,ELK[0]/2+1,O[1]+y-b/2,O[1]+y+b/2,O[2]+z-h/2,O[2]+z+h/2))
def govdeyi_bol(gv,kab):
    "gövdeyi ön kapı ve kalan olarak böler; kapının içe giren dudağı ek yerini örter"
    on=kutu(-400,400,-800,KY-.5,RU-20,UST+50); kapi=gv.intersect(on); kalan=gv.cut(kutu(-400,400,-800,KY+.5,RU-20,UST+50))
    dudak=kab(3.2).cut(kab(5.2)).intersect(kutu(-400,400,KY-14,KY+10,RU+6,UST+50)); bag=kab(2.4).cut(kab(5.2)).intersect(kutu(-400,400,KY-14,KY-4,RU+6,UST+50))
    ust_sol=kutu(-320,-150,KY-20,KY+20,770,UST)      # menteşe tarafında üst dudak yok: dönerken gövdeye sürterdi; oraya sünger conta gelir
    kapi=kapi.union(bag.cut(ust_sol)).union(dudak.cut(ust_sol))
    for i in range(6): kapi=kapi.cut(kutu(FX-70,FX+70,-625,-610,668+12*i,676+12*i))
    return kalan,kapi
def ciz(ekle,R):
    "sabit parçalar 24_, çekmeceyle gidenler 07_, kapıyla dönenler 23_"
    z0,z1,t=O[2]+KIZ[0],O[2]+KIZ[1],KIZ[2]; b=ELK[0]/2; sab=[]; dis=[]; ic=[]; ku=[]; vd=[]; kn=[]
    for s in (-1,1):
        X=lambda a,c: sorted((s*a,s*c))
        k=kutu(*X(273,276),-548,-302,RU+.05,z1+4).union(kutu(*X(273,298),-548,-302,RU+.05,RU+3))
        for y0,y1 in ((-481,-455),(-403,-377),(-315,-301)): k=k.cut(kutu(*X(276.05,299),y0,y1,RU-1,RU+4))    # tepsi dikmelerinin yeri
        k=k.union(kutu(*X(273,298),-545.9,-542.9,z1+4,z1+36)).union(kutu(*X(273,276),-545.9,-500,z1+3,z1+36)); kn.append((s*287,z1+20))
        for y in (-520,-440,-350): k=k.cut(silz(8.4,RU-1,RU+4,s*287,y))
        sab.append(k.cut(sily(6.6,-560,-540,s*287,z1+20)))
        dis.append(kutu(*X(b+7,b+t),-548,-248,z0,z1)); ic.append(kutu(*X(b+.1,b+6.8),-548,-248,z0+4,z1-4))
        ku.append(kutu(*X(b+.1,298),-549,-546.1,z1+8,z1+34).union(kutu(*X(b+.1,b+3),-549,-500,z1+8,z1+34)).cut(sily(6.6,-560,-540,s*287,z1+20)))
        vd.append(sily(6,-560,-536,s*287,z1+20).union(sily(18,-562,-549.1,s*287,z1+20)))
    ekle('24_cekmece_tasiyicilari',birles(sab),R['YES']); ekle('24_kizak_sabit',birles(dis),R['CEL'],kg=.6,tur='satin'); ekle('07_kizak_hareketli',birles(ic),R['CEL'],kg=.6,tur='satin')
    ekle('07_kilit_kulaklari',birles(ku),R['YES']); ekle('07_kilit_topuzlari',birles(vd),R['SIY'],kg=.08,tur='satin')
    # fan ve hava çıkışı kutuyla birlikte gider
    f=kutu(FX-40,FX+40,ELK_Y0-25,ELK_Y0-.05,FZ-40,FZ+40).edges('|Y').fillet(4).cut(sily(76,ELK_Y0-26,ELK_Y0,FX,FZ)).union(sily(34,ELK_Y0-22,ELK_Y0-6,FX,FZ))
    for i in range(4): f=f.union(kutu(-38.5,38.5,-1,1,-1.2,1.2).rotate((0,0,0),(0,1,0),45*i).translate((FX,ELK_Y0-5,FZ)))
    ekle('07_filtre_fani_80mm',f,R['SIY'],kg=.1,tur='satin')
    y,L,h,z=CIK; Y,Z=O[1]+y,O[2]+z; m=kutu(b+.05,b+10,Y-L/2-8,Y+L/2+8,Z-h/2-6,Z+h/2+6).cut(kutu(b-1,b+8,Y-L/2,Y+L/2,Z-h/2,Z+h/2))
    for i in range(3): m=m.cut(kutu(b+7,b+11,Y-L/2+4,Y+L/2-4,Z-h/2+3+13*i,Z-h/2+9+13*i))
    ekle('07_hava_cikisi',m,R['GRI'],'plastik',tur='satin')
    # kapı üstü: filtre yuvası, sünger conta, panjur, menteşe, mandal
    g=kutu(FX-80,FX+80,-617.3,-595,642,748).cut(kutu(FX-78,FX+78,-618,-597,644,746)).cut(sily(76,-600,-590,FX,FZ))
    ekle('23_filtre_yuvasi',g,R['GRI'],'plastik'); ekle('23_filtre_keces',kutu(FX-77,FX+77,-617,-605,645,745),R['BEY'],kg=.03,tur='satin')
    ekle('23_hava_contasi',kutu(FX-40,FX+40,-594.95,ELK_Y0-25.1,FZ-40,FZ+40).cut(sily(74,-600,-570,FX,FZ)),R['SIY'],'lastik',kg=.02,tur='satin')
    p=[]
    for i in range(6): p.append(cq.Workplane('YZ').polyline([(-620.05,678+12*i),(-632,668+12*i),(-632,666.8+12*i),(-620.05,676.6+12*i)]).close().extrude(148).translate((FX-74,0,0)))
    ekle('23_panjur',birles(p),R['GRI'],'alu')
    mk=[]; mg=[]
    for z in (640,745):
        mk.append(silz(9,z,z+19.8,MX,MY).union(kutu(MX,-318.05,MY-32,MY-1,z,z+19.8))); mg.append(silz(9,z+20,z+40,MX,MY).union(kutu(MX,-318.05,MY+1,MY+32,z+20,z+40)))
    ekle('23_mentese_kapi',birles(mk),R['CEL'],tur='satin'); ekle('24_mentese_govde',birles(mg),R['CEL'],tur='satin')
    q=[]
    for z in (650,740): q.append(cq.Workplane('YZ').center(-582,z).circle(11).extrude(10).translate((318.05,0,0)).union(kutu(318.05,322,-572,-536,z-7,z+7)))
    ekle('23_kapi_mandallari',birles(q),R['CEL'],kg=.1,tur='satin')
    # S19 ön kapı anahtarı: algılayıcı gövdede, kodlu mıknatıs kapının dudağında; kapı kapalıyken arada 4 mm (ölçü tahmin)
    ekle('24_S19_kapi_anahtari',kutu(299.5,312.2,-549,-524,650,686).union(kutu(312.2,315.4,-545,-526,646,690)),R['SAR'],kg=.06,tur='satin'); ekle('23_S19_miknatis',kutu(299.5,312.75,-578,-553,650,686),R['SAR'],kg=.03,tur='satin')
KAPI=('13_emniyetli_tampon_kapida','13_acil_durdurma_kutusu_kapida','13_acil_durdurma_mantari_kapida','08_on_kamera')
def konum(ad,cek,aci):
    "parçanın açık konumdaki hareketi (cq.Location) veya None"
    if ad[:3]=='23_' or ad.startswith(KAPI): return (cq.Location(cq.Vector(MX,MY,0))*cq.Location(cq.Vector(),cq.Vector(0,0,1),-aci)*cq.Location(cq.Vector(-MX,-MY,0))) if aci else None
    if ad[:3]=='07_' and cek: return cq.Location(cq.Vector(0,-cek,0))
