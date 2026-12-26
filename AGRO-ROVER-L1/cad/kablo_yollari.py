"""Kablo yolları (0.18): kablo_rotalari.json'daki 41 kabloyu ve hortumu boru olarak çizer. Yalnız --lazer ile. Parça adları 25_ ile başlar.
Çizim 90 cm iz ve kapalı çekmece içindir; bacak üstündeki kısımlar ve çekmece payı çizilmez."""
import json,math,pathlib,re
import numpy as np
from scipy.ndimage import gaussian_filter1d
import cadquery as cq
ADIM=(7,8,9,10); SIGMA=2.5   # mm: 10 mm aralıklı noktaların pürüzü bu genişlikte yumuşatılır
RENK=dict(guc=(.80,.35,.05),lazer=(.75,.08,.08),sinyal=(.12,.30,.60),su=(.15,.60,.75))
_d=pathlib.Path(__file__).resolve().parent/'kablo_rotalari.json'; R=json.loads(_d.read_text()) if _d.exists() else {}
_t=str.maketrans('çğıöşüÇĞİÖŞÜ−','cgiosuCGIOSU-')
def ad(k): return '25_kablo_'+re.sub('_+','_',re.sub('[^A-Za-z0-9]','_',k.translate(_t).replace('+','arti').replace('-','eksi').replace('→','_'))).strip('_')
def _seyrelt(p,ara):
    """Yolu yaklaşık ara mm'lik eşit adımlara böler, düz yerlerdeki köşeleri atar."""
    P0=p[0].copy(),p[-1].copy(); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; q=np.linspace(0,d[-1],max(int(d[-1]),8)+1); h=d[-1]/(len(q)-1); p=np.stack([gaussian_filter1d(np.interp(q,d,p[:,k]),SIGMA/h,mode='nearest') if d[-1]>60 else np.interp(q,d,p[:,k]) for k in range(3)],1); p[0],p[-1]=P0; d=q; n=max(round(d[-1]/ara),1)+1; s=np.linspace(0,d[-1],n); V=np.stack([np.interp(s,d,p[:,k]) for k in range(3)],1); o=[V[0]]
    j=0
    for i in range(1,n-1):
        d=V[i+1]-V[j]; u=np.linalg.norm(np.cross(V[j+1:i+1]-V[j],d),axis=1)/np.linalg.norm(d)
        if u.max()>.15: o.append(V[i]); j=i
    return o+[V[-1]]
def _eksen(P,ara):
    """Kablo ekseni: düz parçalar ve bunlara teğet yaylar. ('d',a,b) veya ('y',a,b,merkez,normal,açı)"""
    V=_seyrelt(np.array(P,float),ara); E=[]; son=V[0]
    for i in range(1,len(V)-1):
        a,b=V[i-1]-V[i],V[i+1]-V[i]; la,lb=np.linalg.norm(a),np.linalg.norm(b); u,w=a/la,b/lb; q=math.acos(max(-1,min(1,float(u@w)))); t=.499*min(la,lb)
        if math.pi-q<.01: continue
        p1,p2=V[i]+u*t,V[i]+w*t; R_=t*math.tan(q/2); h=(u+w)/np.linalg.norm(u+w); m=V[i]+h*R_/math.sin(q/2); n=np.cross(p1-m,p2-m); n/=np.linalg.norm(n)
        if np.linalg.norm(p1-son)>.01: E.append(('d',son,p1))
        E.append(('y',p1,p2,m,n,math.pi-q)); son=p2
    E.append(('d',son,V[-1])); return E
def eksen(P):
    """7-10 mm adımlardan, dönüşleri en geniş olanı."""
    return max((_eksen(P,q) for q in ADIM),key=lambda E: min([np.linalg.norm(e[1]-e[3]) for e in E if e[0]=='y'],default=1e9))
def noktalar(P,ara=2.):
    """Eksen üstünde sık noktalar (çarpma denetimi için)."""
    o=[]
    for e in eksen(P):
        n=max(int(np.linalg.norm(e[2]-e[1])/ara),1)+1; s=np.linspace(0,1,n)[:,None]
        if e[0]=='d': o.append(e[1]+(e[2]-e[1])*s)
        else: r=e[1]-e[3]; y=np.cross(e[4],r); o.append(e[3]+r*np.cos(s*e[5])+y*np.sin(s*e[5]))
    return np.concatenate(o)
def boru(P,r):
    S=[]; v=lambda q: cq.Vector(*map(float,q))
    for e in eksen(P):
        if e[0]=='d': d=e[2]-e[1]; S.append(cq.Solid.makeCylinder(r,float(np.linalg.norm(d)),v(e[1]),v(d)))
        else:
            tg=np.cross(e[4],e[1]-e[3]); f=cq.Face.makeFromWires(cq.Wire.makeCircle(r,v(e[1]),v(tg)))
            S.append(cq.Solid.revolve(f,math.degrees(e[5]),v(e[3]),v(e[3]+e[4])))
    return S[0] if len(S)==1 else cq.Compound.makeCompound(S)
def parcalar():
    for k,q in R.items():
        yield ad(k),boru(q['p'],q['cap']/2),RENK[q['grup']],k
if __name__=='__main__':
    for a,c,_,k in parcalar():
        q=R[k]; o=c.Volume()/(math.pi*q['cap']**2/4*q['boy']); d=min([np.linalg.norm(e[1]-e[3]) for e in eksen(q['p']) if e[0]=='y'],default=1e4)
        if not c.isValid() or abs(o-1)>.02 or d<2*q['cap']: print(a,c.isValid(),round(o,3),len(c.Solids()),f"en küçük yay {d:.0f} mm = {d/q['cap']:.1f} çap")
