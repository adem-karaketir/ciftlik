"""Indirilen gercek urun dosyalarini sadelestirir. Calistir: python cad/urun_hazirla.py <indirilenler_klasoru>
Kaynak ve lisanslar: cad/urunler/KAYNAKLAR.md. Dis olculer degismez; gorunmeyen ic parcalar ve kucuk vidalar atilir."""
import sys,pathlib,cadquery as cq
from cadquery import exporters
D=pathlib.Path(sys.argv[1]); O=pathlib.Path(__file__).resolve().parent/'urunler'
def oku(n): return sorted(cq.importers.importStep(str(D/n)).solids().vals(),key=lambda s:-s.Volume())
def yaz(ad,s):
    c=cq.Compound.makeCompound(s); assert all(x.isValid() for x in s),ad
    exporters.export(cq.Workplane(obj=c),str(O/f'{ad}.step')); b=c.BoundingBox()
    print(ad,len(s),'kati',sum(len(x.Faces()) for x in s),'yuz',(O/f'{ad}.step').stat().st_size//1024,'KB',[round(v,1) for v in (b.xmin,b.xmax,b.ymin,b.ymax,b.zmin,b.zmax)])
m=oku('robstride_04.step'); yaz('robstride_04',m[:4])                       # govde, flans, arka kapak, cikis gobegi
h=sorted({(round(f.radius(),2) if hasattr(f,'radius') else round(e.radius(),2),round(e.arcCenter().x,1),round(e.arcCenter().y,1),round(e.arcCenter().z,1)) for x in m[:2] for f in x.Faces() for e in f.Edges() if e.geomType()=='CIRCLE' and 1.2<e.radius()<4 and e.arcCenter().z>24})
print('motor flans delikleri',h[:40])
yaz('skf_6005',oku('skf6005.step')); yaz('oak_d_pro_w',oku('oak_prow.step')); yaz('oak_d_sr',oku('oak_sr.step')[:4])
yaz('raspberry_pi_5',oku('raspberry_pi_5.step')[:6]); yaz('nema17_40mm',oku('nema17_40.step')); yaz('mgn12h_araba',oku('linearslide_mgn12h.step')); yaz('mgn12_ray_100mm',oku('mgn12rail.step'))
u,t=oku('estop.step'); y=max((f for f in u.Faces() if f.geomType()=='PLANE' and f.normalAt().y>.99),key=lambda f:f.Area()).Center().y; print('acil stop kutu yuzu y',y)
k=cq.Workplane('XY').box(200,100,200,centered=(True,False,True)).translate((0,y+.05,0))
yaz('acil_stop_kutu',cq.Workplane(obj=u).cut(k).solids().vals()+[t]); yaz('acil_stop_mantar',cq.Workplane(obj=u).intersect(k).solids().vals())
