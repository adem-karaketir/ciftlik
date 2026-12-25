"""Basit dis kaliplar gercek urunleri sariyor mu? Her urunun kalip disinda kalan hacmini olcer (sifir olmali)."""
import cadquery as cq,urunler as u
for ad in u.YEDEK:
    if ad.startswith('fren'):   # kati kesme onarilmis govdede guvenilmez: ag noktalari kalibin kati siniflandirmasiyla olculur
        from OCP.BRepClass3d import BRepClass3d_SolidClassifier; from OCP.gp import gp_Pnt; from OCP.TopAbs import TopAbs_OUT
        c=BRepClass3d_SolidClassifier(u.YEDEK[ad]().Solids()[0].wrapped); v,_=u.urun(ad).tessellate(.5,.5); n=0
        for p in v:
            c.Perform(gp_Pnt(p.x,p.y,p.z),.1); n+=c.State()==TopAbs_OUT
        print(f'{ad}: {len(v)} ag noktasindan {n} tanesi kalip disinda'); continue
    if not (u.K/f'{ad}.step').exists(): print(ad,'dosya yok, atlandi'); continue
    ks=u.YEDEK[ad]().BoundingBox(); k=cq.Workplane(obj=u.YEDEK[ad]())
    d=0; H=0
    for s in u.urun(ad).Solids():
        try: v=cq.Workplane(obj=s).cut(k).vals(); d+=sum(x.Volume() for x in v if hasattr(x,'Volume')); H+=s.Volume()
        except Exception as e: print(ad,'HATA',e)
    b=u.urun(ad).BoundingBox(); print(f'{ad}: disarida {d:.2f} mm3 / {H:.0f}; kutu farki',[round(p-q,2) for p,q in zip((b.xmin,b.ymin,b.zmin,ks.xmax,ks.ymax,ks.zmax),(ks.xmin,ks.ymin,ks.zmin,b.xmax,b.ymax,b.zmax))],flush=True)
