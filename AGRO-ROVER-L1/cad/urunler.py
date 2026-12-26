"""Gercek urun STEP dosyalarini modele yerlestirir.
--basit: urunun yerine onu tamamen saran basit dis kalip cizilir (carpisma denetimi bununla yapilir; bkz. kalip_kontrol.py).
Lisansi yayina uygun olmayan dosyalar depoda degildir; yoksa yine kalip kullanilir (bkz. urunler/KAYNAKLAR.md)."""
import sys,pathlib,functools
import cadquery as cq
K=pathlib.Path(__file__).resolve().parent/'urunler'; BASIT='--basit' in sys.argv
def _k(x0,x1,y0,y1,z0,z1): return cq.Workplane('XY').box(x1-x0,y1-y0,z1-z0,centered=False).translate((x0,y0,z0)).val()
def _k2(): return cq.Workplane('XY').pushPoints([(-74,37.5),(217.4,37.5)]).circle(4).extrude(60,both=True).val()
def _s(d,z0,z1): return cq.Workplane('XY').circle(d/2).extrude(z1-z0).translate((0,0,z0))
YEDEK={ # disa oturan olculer, dosyalarin kendi eksenlerinde
 'robstride_04':lambda:_s(120,-19.3,25).union(_s(94,-27.2,-19.3)).union(_s(50,25,25.5)).val(),
 'skf_6005':lambda:cq.Workplane('YZ').circle(23.5).circle(12.5).extrude(12).val(),
 'raspberry_pi_5':lambda:_k(-42.5,42.5,.1,1.5,-28,28).fuse(_k(-36,15.8,-1.95,18,-28,28),_k(22,45.85,-1.95,18,-27,26),_k(-44.3,-30,-1.95,18,-6,6)).clean(),
 'mgn12h_araba':lambda:cq.importers.importStep(str(K/'mgn12h_araba.step')).val() if (K/'mgn12h_araba.step').exists() else _k(-13.5,13.5,3,13,0,45.4).cut(_k(-6.4,6.4,2,8.6,-1,47)),
 'fren_bfk458_12':lambda:cq.Workplane('YZ').circle(80.5).extrude(70.5).cut(cq.Workplane('YZ').circle(12.5).extrude(90)).union(cq.Workplane('XY').box(9,120,58,centered=(False,False,False)).translate((42,60,-85))).union(cq.Workplane('YZ').pushPoints([(66*__import__('math').cos(a*2.0943951+3.1415927),66*__import__('math').sin(a*2.0943951+3.1415927)) for a in range(3)]).circle(3).extrude(-12.5)).val(),
 'kaldirici_sla019':lambda:_k(-59,-7.5,-20,57.5,-22.5,22.5).fuse(_k(-7.5,90.7,-22.5,22.5,-22.5,22.5),_k(-7.5,203.1,22.4,57.6,-17.2,17.2),_k(203,226.5,27.4,47.6,-10.1,10.1),_k(-84.1,-59,27.4,47.6,-10.1,10.1)).cut(_k2()).clean(),
 'oak_d_pro_w':lambda:_k(-48.5,48.5,-19.5,10,0,22.9),
 'oak_d_sr':lambda:_k(-5.5,50.5,-2.6,33.4,-16.5,8.9),
 'nema17_40mm':lambda:cq.Workplane(obj=_k(-21.2,21.2,-21.2,21.2,0,40.1)).union(cq.Workplane(obj=_k(21,26.9,-9,9,0,14))).union(_s(22.2,40,42.2)).union(_s(5,42,60.1)).val(),
 'acil_stop_kutu':lambda:_k(-17.5,52.5,0,56.5,-48.5,21.5),
 'acil_stop_mantar':lambda:cq.Workplane('XZ').circle(20).extrude(-24).translate((17.5,56.5,-13.5)).val()}
@functools.lru_cache(None)
def urun(ad):
    if ad=='mgn12_ray_100mm' or ad.startswith('sigma') or ((K/f'{ad}.step').exists() and not BASIT):
        return cq.Compound.makeCompound(cq.importers.importStep(str(K/f'{ad}.step')).solids().vals())
    return YEDEK[ad]()
def kaldirici(acik):
    """SLA019, mil `acik` mm disarida; (govde, mil) verir; yerel x mil yonu, arka pim (-74,37.5), mil pimi (217.4+acik,37.5), pim ekseni z.
    Gercek dosya varsa yalniz goruntu icindir (yuzeyleri tam kapanmiyor); carpisma denetimi --basit kalipla yapilir."""
    f=K/'kaldirici_sla019.step'
    if f.exists() and not BASIT:
        o=[]; ml=[]
        for q in cq.importers.importStep(str(f)).shells().vals():
            b=q.BoundingBox(); mil=b.xmin>205 or (b.ylen<21 and b.xlen>180)      # mil ve ucu
            (ml if mil else o).append(cq.Solid.makeSolid(q).translate(cq.Vector(acik if mil else 0,0,0)))
        return o,ml
    u=cq.Workplane(obj=YEDEK['kaldirici_sla019']())
    ks=cq.Workplane('XY').box(400,400,400,centered=(False,True,True)).translate((203.2,0,0)); uc=u.intersect(ks).translate((acik,0,0))
    mil=cq.Workplane('YZ').center(37.5,0).circle(9.95).extrude(acik+7.4).translate((203.2,0,0)); return u.cut(ks).solids().vals(),mil.union(uc).solids().vals()
def yer(ad,o,x=(1,0,0),z=(0,0,1)):
    "Urunun x ve z eksenleri verilen yonlere, sifir noktasi o noktasina gelir."
    return urun(ad).moved(cq.Location(cq.Plane(origin=o,xDir=x,normal=z)))
def sigma(tip,o,x,z,boy):
    "Sigma profil: gercek kesitten istenen boya. o = kesit merkezi, z = uzunluk yonu, x = kesitin x ekseni."
    s=_sig(tip,boy); return s.moved(cq.Location(cq.Plane(origin=o,xDir=x,normal=z)))
@functools.lru_cache(None)
def _sig(tip,boy):
    s=cq.Workplane(obj=urun({'4040':'sigma_4040_2000mm','2040':'sigma_2040_500mm'}[tip]).Solids()[0])
    return s.intersect(cq.Workplane('XY').box(60,60,boy,centered=(True,True,False))).solids().vals()[0]
SIGMA_KG={'4040':1.77,'2040':.77}   # kg/m, kesit alani x 2,70
@functools.lru_cache(None)
def ray(o,x,z,boy):
    "MGN12 ray: 100 mm'lik gercek parcadan istenen boya; o = taban ortasi, z = uzunluk yonu."
    n=-(-int(boy)//100); b=cq.Workplane(obj=urun('mgn12_ray_100mm').Solids()[0]); t=b
    for i in range(1,n): t=t.union(b.translate((0,0,100*i)))
    s=t.intersect(cq.Workplane('XY').box(40,40,boy,centered=(True,True,False)))
    return cq.Compound.makeCompound(s.solids().vals()).moved(cq.Location(cq.Plane(origin=o,xDir=x,normal=z)))
def wp(*s): return cq.Workplane(obj=cq.Compound.makeCompound([k for q in s for k in q.Solids()]))
