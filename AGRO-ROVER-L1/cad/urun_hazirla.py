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
# 0.5: fren (Kendrion INTORQ BFK458-14E, flansli, elle acma kollu) ve sigma profiller
s=oku('bfk14.step'); G=cq.Workplane('YZ').circle(300).circle(88).extrude(300,both=True).intersect(cq.Workplane('XY').box(300,300,300).translate((0,-150,0)))   # kablo ucu kesilir
g=cq.Workplane(obj=s[0]).cut(G); gb=cq.Workplane(obj=s[1]).cut(cq.Workplane('YZ').circle(12.5).extrude(100,both=True))   # gobek 25 mm (katalogda var)
tut=[x if x.isValid() else x.fix() for x in g.solids().vals() if x.Volume()>20]+gb.solids().vals()
yaz('fren_bfk458_14',[x.translate(cq.Vector(28.8,0,0)) for x in tut])   # x=0: baglanti yuzu, govde +x yonunde
yaz('sigma_4040_2000mm',oku('profile_4040l_i_slot8_l2000.step')); yaz('sigma_2040_500mm',oku('profile_2040_b_slot6_l500.step'))
# 0.7: kucuk fren (Kendrion INTORQ BFK458-12E, flansli, elle acma kollu); baglanti yuzu dosyada z=66,2
s=oku('bfk12.step'); X=cq.Workplane('XY').circle(300).circle(80).extrude(300,both=True).intersect(cq.Workplane('XY').box(400,300,300).translate((0,-150,0)))
g=cq.Workplane(obj=s[0]).cut(X).cut(cq.Workplane('XY').box(400,400,50,centered=(True,True,False)).translate((0,0,78.5))); gb=cq.Workplane(obj=s[1]).cut(cq.Workplane('XY').circle(12.5).extrude(200))
tut=[x if x.isValid() else x.fix() for x in g.solids().vals() if x.Volume()>20]+gb.solids().vals()+[s[2]]
yaz('fren_bfk458_12',[x.translate(cq.Vector(0,0,-66.2)).rotate(cq.Vector(0,0,0),cq.Vector(0,1,0),-90) for x in tut])
# 0.10: kaldirici_sla019.step saticidan geldigi gibi durur; yuzeyleri tam kapanmadigi icin kati yapilamadi (bkz. urunler.kaldirici)
