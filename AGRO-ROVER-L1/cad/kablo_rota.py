"""Kablo yolu bulucu (0.18): aracın parçalarını 5 mm'lik ızgarada ölçer, her kabloya en az dönüşlü, parçalara ve önceki kablolara değmeyen yolu arar (A*).
python cad/kablo_rota.py -> cad/kablo_rotalari.json . Gerekenler: numba, scipy. Yollar 90 cm iz, ünite aşağıda; yalnız gövde içi (z >= 611)."""
import sys,json,pathlib,math,heapq
import numpy as np, numba as nb, cadquery as cq
from scipy.spatial import cKDTree
K=pathlib.Path(__file__).resolve().parent
from kablo_yollari import noktalar
from kablo_listesi import K as LIST
if __name__=='__main__': sys.argv=['x','900','--lazer','--basit','--kablosuz']
import agro_rover_l1 as A, elektronik_kutusu as EK
H=5.; LO=np.array([-312.5,-620.,610.]); HI=np.array([312.5,650.,850.]); N=tuple(int(round(v)) for v in (HI-LO)/H+1)
def bosluk():
    """(ızgara boşluğu, yüzey noktaları). Her ızgara noktasının en yakın yüzeye uzaklığı (mm, 20'de kesilir). Yüzeyler en çok 2,5 mm aralıklı noktalara bölünür."""
    S=[]
    kalkan=('11_kaldirici_alt','11_kaldirici_mili','11_kilavuz','18_hizli_baglanti_plakasi','21_lazer_led','21_lazer_alt','21_lazer_etek','21_lazer_firca','21_lazer_kaucuk','21_lazer_zemin')   # ünite kalkınca bunların yeri de boş kalmalı
    for q in A.parca+[dict(q,s=q['s'].translate(cq.Vector(0,0,150))) for q in A.parca if q['ad'].startswith(kalkan)]:
        b=q['s'].BoundingBox()
        if b.xmax<LO[0]-20 or b.xmin>HI[0]+20 or b.ymax<LO[1]-20 or b.ymin>HI[1]+20 or b.zmax<LO[2]-20 or b.zmin>HI[2]+20: continue
        V,T=q['s'].tessellate(.5,.3); V=np.array([v.toTuple() for v in V]); T=np.array(T)
        for a,c,d in V[T]:
            n=int(max(np.linalg.norm(c-a),np.linalg.norm(d-a),np.linalg.norm(d-c))/2.5)+1
            i,j=np.meshgrid(np.arange(n+1),np.arange(n+1)); m=i+j<=n; p=a+(c-a)*(i[m]/n)[:,None]+(d-a)*(j[m]/n)[:,None]
            p=np.rint((p[np.all((p>LO-20)&(p<HI+20),1)]-LO+50)*2).astype(np.int64); S.append(np.unique(p[:,0]<<40|p[:,1]<<20|p[:,2]))
    S=np.unique(np.concatenate(S)); S=(np.stack([S>>40,S>>20&0xfffff,S&0xfffff],1)/2+LO-50).astype(np.float32); g=np.stack(np.meshgrid(*[np.arange(n) for n in N],indexing='ij'),-1).reshape(-1,3)*H+LO
    # bataryanın çıkış yolu ve ön kapının üst dudağı: sınırına sanal yüzey konur
    u=np.arange(-262,263,4.); v=np.arange(236,628,4.); w=np.arange(672,846,4.); d=np.arange(-275,306,4.); S=[S]
    for a,b_,c in ((u,[236.],w),(u,[627.],w),([-262.],v,w),([262.],v,w),(d,[-583.],np.arange(800,846,4.)),(d,np.arange(-616,-582,4.),[800.])): S.append(np.stack(np.meshgrid(a,b_,c),-1).reshape(-1,3).astype(np.float32))
    S=np.concatenate(S); ag=cKDTree(S)
    return np.minimum(ag.query(g,distance_upper_bound=20,workers=-1)[0],20).reshape(N),S
D6=np.array([(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)])
@nb.njit
def yol(clr,bas,son,r,D):
    nx,ny,nz=clr.shape; g=np.full(nx*ny*nz*6,1e18); on=np.full(nx*ny*nz*6,-1); hp=[(0.,0,0.)]; hp.pop()
    def h(x,y,z): return float(abs(x-son[0])+abs(y-son[1])+abs(z-son[2]))
    s=(bas[0]*ny+bas[1])*nz+bas[2]
    for d in range(6): g[s*6+d]=0; heapq.heappush(hp,(h(bas[0],bas[1],bas[2])*.7,s*6+d,0.))
    while hp:
        f,u,gu=heapq.heappop(hp)
        if gu>g[u]: continue
        d=u%6; c=u//6; z=c%nz; y=(c//nz)%ny; x=c//nz//ny
        if x==son[0] and y==son[1] and z==son[2]:
            o=[c]
            while on[u]>=0:
                u=on[u]
                if u//6!=o[-1]: o.append(u//6)
            return o
        for e in range(6):
            if e!=d and e//2==d//2: continue
            X=x+D[e,0]; Y=y+D[e,1]; Z=z+D[e,2]
            if X<0 or Y<0 or Z<0 or X>=nx or Y>=ny or Z>=nz: continue
            w=clr[X,Y,Z]
            if w<r: continue
            v=((X*ny+Y)*nz+Z)*6+e; gg=gu+(.7 if w<r+7 else 1.)+(0. if e==d else 9.)
            if gg<g[v]: g[v]=gg; on[v]=u; heapq.heappush(hp,(gg+.7*h(X,Y,Z),v,gg))
    return [-1]
def yumusat(Q,yuz,kablolar,r,pay,cap,tur=5000):
    """Köşeli yolu gerçek kablo gibi yumuşatır: 10 mm aralıklı noktalar bükülmeyi azaltacak yönde kaydırılır, boşluğu azalan nokta en yakın yüzeyden geri itilir.
    yuz: parça yüzey noktalarının ağacı; kablolar: (önceki kabloların eksen ağacı, yarıçapları). Dönüş: noktalar, en küçük dönüş yarıçapı (20 mm'lik pencerede), en küçük boşluk (uçlara 25 mm'den yakın yer sayılmaz)."""
    d=np.r_[0,np.cumsum([np.linalg.norm(b-a) for a,b in zip(Q,Q[1:])])]; n=max(int(d[-1]/10),4)+1
    p=np.stack([np.interp(np.linspace(0,d[-1],n),d,[q[k] for q in Q]) for k in range(3)],1)
    def yakin(x):
        """En küçük boşluk ve oradan uzaklaşma yönü."""
        d,i=yuz.query(x); v=x-yuz.data[i]; b=np.sqrt(np.maximum(d*d-1.45**2,0))-r   # yüzey noktaları 2,5 mm aralıklı
        if kablolar:
            e,k=kablolar[0].query(x,k=6); g=e-kablolar[1][k]-r; m=g.argmin(1); a=np.arange(len(x)); g=g[a,m]; w=x-kablolar[0].data[k[a,m]]; s=g<b; b=np.where(s,g,b); v=np.where(s[:,None],w,v)
        return b,v/np.maximum(np.linalg.norm(v,axis=1),1e-6)[:,None]
    ser=(np.linalg.norm(p-p[0],axis=1)>25)&(np.linalg.norm(p-p[-1],axis=1)>25)
    def olc(x):
        b=yakin(x)[0]; k=2; rr=1e9
        for i in range(0,n-2*k+0):
            if i+2*k>=n: break
            A_,B_,C_=x[i],x[i+k],x[i+2*k]; u,v,w=np.linalg.norm(B_-A_),np.linalg.norm(C_-B_),np.linalg.norm(C_-A_); s=np.linalg.norm(np.cross(B_-A_,C_-A_)); rr=min(rr,u*v*w/max(2*s,1e-9))
        return rr,(b[ser].min() if ser.any() else 99)
    puan=lambda rr,bb: min(rr/cap,6.)-20*max(0.,pay-.5-bb)   # önce boşluk, sonra dönüş genişliği (6 çap yeter)
    iyi=(p.copy(),)+olc(p)
    for t in range(tur):
        l=np.zeros_like(p); l[1:-1]=p[:-2]-2*p[1:-1]+p[2:]; bi=np.zeros_like(p); bi[1:-1]=l[:-2]-2*l[1:-1]+l[2:]; h=-.055*bi+.008*l
        b,yon=yakin(p); h+=(.5*np.clip(pay+.3-b,0,3)*ser)[:,None]*yon
        p[1:-1]+=h[1:-1]
        if t%50==49:
            d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; y_=np.linspace(0,d[-1],n); p=np.stack([np.interp(y_,d,p[:,k]) for k in range(3)],1)   # aralıklar eşitlenir
            rr,bb=olc(p)
            if puan(rr,bb)>puan(*iyi[1:]): iyi=(p.copy(),rr,bb)
    return iyi
def nokta(p,ad):
    if isinstance(p,str): q=next(q for q in EK.G if q[0]==p); return (EK.O[0]+q[2]+(0 if ad!='S10 pim' else -6),-581. if q[4]=='on' else -240.,EK.O[2]+q[3])
    return p
def duzelt(out,yuz,pay=2.4,tur=8,adim=80):
    """Bütün kabloları birlikte son kez kaydırır: boşluk her 3 mm'de bir ve öteki bütün kablolara göre ölçülür (ilk arama yalnız 10 mm'de bir ve önceki kablolara göre bakar)."""
    P={k:np.array(q['p'],float) for k,q in out.items()}
    def sik(p): return np.concatenate([p[:-1]+(p[1:]-p[:-1])*s for s in (0,1/3,2/3)])
    for t in range(tur):
        for k,p in P.items():
            r=out[k]['cap']/2; ot=[(noktalar(q),out[m]['cap']/2) for m,q in P.items() if m!=k]; ag=cKDTree(np.concatenate([a for a,_ in ot])); R_=np.concatenate([np.full(len(a),b) for a,b in ot]); n=len(p)-1; en=min(pay,2.0) if out[k]['pay']<3 else pay
            for _ in range(adim):
                x=sik(p); w=np.repeat([1,2/3,1/3],n)[:,None]; d,i=yuz.query(x); v=x-yuz.data[i]; b=np.sqrt(np.maximum(d*d-1.45**2,0))-r
                e,j=ag.query(x,k=4); g=e-R_[j]-r; m=g.argmin(1); a=np.arange(len(x)); s=g[a,m]<b; b=np.where(s,g[a,m],b); v=np.where(s[:,None],x-ag.data[j[a,m]],v)
                ser=(np.linalg.norm(x-p[0],axis=1)>22)&(np.linalg.norm(x-p[-1],axis=1)>22); bb=float(b[ser].min()) if ser.any() else 99.
                if _==0 and t and bb>=en-.15: break
                f=(.5*np.clip(en+.2-b,0,2)*ser)[:,None]*v/np.maximum(np.linalg.norm(v,axis=1),1e-6)[:,None]
                h=np.zeros_like(p); say=np.zeros(len(p))
                for q in range(3): u=slice(q*n,(q+1)*n); h[:-1]+=f[u]*w[u]; h[1:]+=f[u]*(1-w[u])
                l=np.zeros_like(p); l[1:-1]=p[:-2]-2*p[1:-1]+p[2:]; bi=np.zeros_like(p); bi[1:-1]=l[:-2]-2*l[1:-1]+l[2:]; h+=-.05*bi+.002*l; p[1:-1]+=h[1:-1]
            P[k]=p; out[k]['bosluk']=round(bb,1)
        print('düzeltme',t+1,sorted((q['bosluk'],k) for k,q in out.items())[:5],flush=True)
    for k,p in P.items(): out[k].update(p=[[round(float(v),1) for v in q] for q in p],boy=round(float(np.linalg.norm(np.diff(p,axis=0),axis=1).sum())))
if __name__=='__main__':
    B,S=bosluk(); yuz=cKDTree(S); KP,KR=[],[]; ix=lambda p:np.clip(np.rint((np.array(p,float)-LO)/H).astype(int),0,np.array(N)-1); G_=np.stack(np.meshgrid(*[np.arange(n) for n in N],indexing='ij'),-1)*H+LO
    yas=(abs(G_[...,0])<262)&(G_[...,1]>236)&(G_[...,1]<627); B=np.where(yas,np.minimum(B,2.),B); yas=(abs(G_[...,0]-15)<290)&(G_[...,1]<-583); B=np.where(yas&(G_[...,2]>800),np.minimum(B,2.),B)   # bataryanın çıkış yolu ve ön kapının üst dudağı boş kalır
    kab=np.full(N,1e9); out={}; kotu=[]
    sira=sorted(LIST,key=lambda q:(-(q[1]=='su'),-q[2]))
    for ad,gr,cap,mm,b,s in sira:
        b,s=nokta(b,ad),nokta(s,ad); r=cap/2; bul=None
        for pay in (3,1.,-.5):
            c=np.minimum(B,kab+2.5)
            for p in (b,s): m=np.linalg.norm(G_-np.array(p),axis=-1); c[m<max(14,r+6)]=np.maximum(c[m<max(14,r+6)],r+pay)       # rakor ve fiş ağzı serbest
            o=yol(c,ix(b),ix(s),r+pay,D6)
            if o[0]!=-1: bul=pay; break
        if bul is None: kotu.append(ad); print('YOL YOK',ad,b,s,flush=True); continue
        P=[LO+H*np.array([k//N[2]//N[1],(k//N[2])%N[1],k%N[2]]) for k in o[::-1]]; P=[np.array(b,float)]+P[1:-1]+[np.array(s,float)]; Q=[P[0]]
        for i in range(1,len(P)-1):
            if np.linalg.norm(np.cross(P[i]-Q[-1],P[i+1]-P[i]))>1e-6: Q.append(P[i])
        Q.append(P[-1]); Q,donus,bos=yumusat(Q,yuz,(cKDTree(np.concatenate(KP)),np.concatenate(KR)) if KP else None,r,2.5 if bul==3 else 1.8,cap); L=sum(np.linalg.norm(y-x) for x,y in zip(Q,Q[1:])); out[ad]=dict(grup=gr,cap=cap,mm2=mm,boy=round(L),pay=bul,bosluk=round(bos,1),p=[[round(float(v),1) for v in q] for q in Q])
        q_=noktalar(Q); KP.append(q_); KR.append(np.full(len(q_),r))
        for x,y in zip(Q,Q[1:]):
            lo=np.maximum(ix(np.minimum(x,y)-40),0); hi=ix(np.maximum(x,y)+40)+1; sl=tuple(slice(a,b_) for a,b_ in zip(lo,hi)); g=G_[sl]; d=y-x; t=np.clip(((g-x)@d)/max(d@d,1e-9),0,1); kab[sl]=np.minimum(kab[sl],np.linalg.norm(g-(x+t[...,None]*d),axis=-1)-r)
        print(f'{ad}: {L:.0f} mm, en küçük dönüş {donus:.0f} mm = {donus/cap:.1f} çap, boşluk {bos:.1f} mm',flush=True)
    duzelt(out,yuz)
    (K/'kablo_rotalari.json').write_text(json.dumps(out,ensure_ascii=False,indent=0)); print('yol bulunamayan',kotu)
