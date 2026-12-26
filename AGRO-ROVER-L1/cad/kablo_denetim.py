"""Kablo çarpma denetimi (0.18): her kablonun yüzeyi ile bütün parçalar ve öteki kablolar arasındaki en küçük boşluk (mm).
python cad/kablo_denetim.py 900 --lazer --basit [--kaldir] [--salin=6]. Parça yüzeyleri en çok 2,5 mm aralıklı noktalara bölünür; yazılan boşluk bu payı düşer. Kablo uçlarının 25 mm'si (rakor, fiş) sayılmaz."""
import sys,json,pathlib
import numpy as np
from scipy.spatial import cKDTree
if '--kablosuz' not in sys.argv: sys.argv.append('--kablosuz')
import agro_rover_l1 as A, kablo_yollari as KY
CEKILI=any(a.startswith(('--cek=','--kapi=')) for a in sys.argv)
from kablo_listesi import K as LISTE
R=json.loads((pathlib.Path(__file__).resolve().parent/'kablo_rotalari.json').read_text()); Y={}
for k,q in R.items():
    if CEKILI and any(isinstance(u,str) for u in next(x for x in LISTE if x[0]==k)[4:6]): continue   # kutuya bağlı kablo kutuyla birlikte hareket eder; payı calculations/kablo_hesap.py'dedir
    p=KY.noktalar(q['p'])
    p=p[(np.linalg.norm(p-p[0],axis=1)>25)&(np.linalg.norm(p-p[-1],axis=1)>25)]
    if len(p): Y[k]=p
H=np.concatenate(list(Y.values())); lo,hi=H.min(0)-25,H.max(0)+25; en={k:(99.,'') for k in Y}
for q in A.parca:
    b=q['s'].BoundingBox()
    if b.xmax<lo[0] or b.xmin>hi[0] or b.ymax<lo[1] or b.ymin>hi[1] or b.zmax<lo[2] or b.zmin>hi[2]: continue
    V,T=q['s'].tessellate(.3,.3); V=np.array([v.toTuple() for v in V]); S=[]
    for a,c,d in V[np.array(T)]:
        if (np.maximum(np.maximum(a,c),d)<lo).any() or (np.minimum(np.minimum(a,c),d)>hi).any(): continue
        n=int(max(np.linalg.norm(c-a),np.linalg.norm(d-a),np.linalg.norm(d-c))/2.5)+1; i,j=np.meshgrid(np.arange(n+1),np.arange(n+1)); m=i+j<=n; p=a+(c-a)*(i[m]/n)[:,None]+(d-a)*(j[m]/n)[:,None]
        p=np.rint((p[np.all((p>lo)&(p<hi),1)]-lo)*4).astype(np.int64); S.append(np.unique(p[:,0]<<40|p[:,1]<<20|p[:,2]))
    if not sum(map(len,S)): continue
    S=np.unique(np.concatenate(S)); ag=cKDTree((np.stack([S>>40,S>>20&0xfffff,S&0xfffff],1)/4+lo).astype(np.float32))
    for k,p in Y.items():
        u=float(ag.query(p,distance_upper_bound=60)[0].min()); u=min(u,60); g=max(u*u-1.45**2,0)**.5-R[k]['cap']/2
        if g<en[k][0]: en[k]=(g,q['ad'])
for k,p in Y.items():
    for m,r in Y.items():
        if m>k: g=float(cKDTree(r).query(p)[0].min())-(R[k]['cap']+R[m]['cap'])/2; en[k]=min(en[k],(g,m)); en[m]=min(en[m],(g,k))
for k,(g,a) in sorted(en.items(),key=lambda q:q[1])[:8]: print(f'{k}: {g:.1f} mm, {a}')
print('ÇARPMA',[k for k,v in en.items() if v[0]<0])
