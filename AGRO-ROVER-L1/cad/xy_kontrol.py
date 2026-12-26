"""X-Y unitesinin kendi icinde carpisma denetimi: kose konumlari, alet asagida ve yukarida."""
import sys; T=next((int(a) for a in sys.argv[1:] if a.isdigit()),None); sys.argv=[sys.argv[0],'--basit','--tam']   # T: 0,1,2 verilirse yalniz o X konumu
import agro_rover_l1 as m, xy_unite
from parametreler import *
h=dict(kutu=m.kutu,silx=m.silx,sily=m.sily,silz=m.silz,profil_x=0,profil_y=0,R=dict.fromkeys(('GRI','CEL','YES','SIY','ANT','BEY','SAR','SAY')))
for xh in (-XY_X,0,XY_X) if T is None else ((-XY_X,0,XY_X)[T],):
    for yb in (*XY_Y,0):
        for inik in (True,False):
            L=[]; h['ekle']=lambda ad,s,*a,**k:L.append((ad,s))
            xy_unite.ciz(h,0,xh,yb,inik); c=[]
            for i,(a,s) in enumerate(L):
                A=s.val().BoundingBox()
                for b,t in L[i+1:]:
                    B=t.val().BoundingBox()
                    if A.xmin<B.xmax and B.xmin<A.xmax and A.ymin<B.ymax and B.ymin<A.ymax and A.zmin<B.zmax and B.zmin<A.zmax:
                        v=sum(o.Volume() for o in s.intersect(t).solids().vals())
                        if v>2: c.append((a[6:],b[6:],round(v)))
            print(xh,yb,'asagi' if inik else 'yukari',c or 'temiz',flush=True)
