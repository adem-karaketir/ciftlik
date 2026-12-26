"""Soğutucu + lazer kutusu taşıyıcısı ve elektronik çekmecesi: elastik 3B çubuk çerçeve hesabı (0.17). Çıktı: calculations/tasiyici_hesap_sonuc.md
Dikmelerin dibi raya ankastre, birleşimler kaynaklı kabul edilir. Titreşim yorulması, kaynak ve cıvata ayrıca doğrulanmalıdır."""
import pathlib,sys,math
import numpy as np
K=pathlib.Path(__file__).resolve().parent; sys.path.insert(0,str(K.parent/'cad'))
from parametreler import RAY_Z,RAY,UST
g=9.81; E=210000.; G=80000.; AK=235.          # S235
Z0,Z1=RAY_Z+RAY,UST-2.6-15                      # dikme dibi, kiriş ekseni
SOG,KUT=20.,12.                                 # kg: soğutucu (yer tutucu 12 + su, bağlantı ve ürün payı), lazer kutusu (cihaz 3 + sac, kapak, panel, kablo)
YUK=((SOG,-128,-362,UST+16+95),(KUT,196,-400,UST+16+93)); TEPSI=1.7
def tup(b,h,t):                                 # b: yatay, h: düşey dış ölçü -> A, Iy(düşey eğilme), Iz(yatay), J, Wy, Wz
    A=b*h-(b-2*t)*(h-2*t); Iy=(b*h**3-(b-2*t)*(h-2*t)**3)/12; Iz=(h*b**3-(h-2*t)*(b-2*t)**3)/12; J=2*t*(b-t)**2*(h-t)**2/(b+h-2*t); return A,Iy,Iz,J,2*Iy/h,2*Iz/b
def dolu(b,h): return b*h,b*h**3/12,h*b**3/12,.2*min(b,h)**3*max(b,h),b*h*h/6,h*b*b/6
class Cer:
    def __init__(s): s.n=[]; s.e=[]
    def dug(s,*p):
        if p not in s.n: s.n.append(p)
        return s.n.index(p)
    def cub(s,p,q,k,ad,bol=8):
        P=[tuple(np.round(np.array(p)+(np.array(q)-np.array(p))*i/bol,6)) for i in range(bol+1)]
        for a,b in zip(P,P[1:]): s.e.append((s.dug(*a),s.dug(*b),k,ad))
    def T(s,a,b):
        d=np.array(s.n[b])-np.array(s.n[a]); L=np.linalg.norm(d); x=d/L; r=np.array([1.,0,0]) if abs(x[2])>.9 else np.array([0,0,1.]); y=np.cross(r,x); y/=np.linalg.norm(y); z=np.cross(x,y); R=np.array([x,y,z]); return L,np.kron(np.eye(4),R)
    def coz(s,F,tut):
        N=len(s.n)*6; M=np.zeros((N,N)); el=[]
        for a,b,(A,Iy,Iz,J,Wy,Wz),ad in s.e:
            L,T=s.T(a,b); k=np.zeros((12,12))
            for i,v in ((0,E*A/L),(3,G*J/L)): k[np.ix_([i,i+6],[i,i+6])]+=v*np.array([[1,-1],[-1,1]])
            for I,(v,r),sg in ((Iz,(1,5),1),(Iy,(2,4),-1)):
                c=E*I/L**3; ix=[v,r,v+6,r+6]; k[np.ix_(ix,ix)]+=c*np.array([[12,sg*6*L,-12,sg*6*L],[sg*6*L,4*L*L,-sg*6*L,2*L*L],[-12,-sg*6*L,12,-sg*6*L],[sg*6*L,2*L*L,-sg*6*L,4*L*L]])
            ix=list(range(6*a,6*a+6))+list(range(6*b,6*b+6)); M[np.ix_(ix,ix)]+=T.T@k@T; el.append((ix,T,k,(A,Iy,Iz,J,Wy,Wz),ad))
        f=np.zeros(N)
        for i,v in F: f[6*i:6*i+6]+=v
        sb=[6*i+j for i in tut for j in range(6)]; ser=[i for i in range(N) if i not in set(sb)]; u=np.zeros(N); u[ser]=np.linalg.solve(M[np.ix_(ser,ser)],f[ser]); r={}
        for ix,T,k,(A,Iy,Iz,J,Wy,Wz),ad in el:
            q=k@T@u[ix]
            for o in (0,6): r[ad]=max(r.get(ad,0),abs(q[o])/A+abs(q[o+4])/Wy+abs(q[o+5])/Wz)
        return u,r
KES=dict(dik=tup(20,20,2),kir=tup(20,30,2)); YD=(-468,-390,-312); YK=(-468,-312)
def cerceve():
    c=Cer(); tut=[]
    for x in (-288,288):
        for y in YD: c.cub((x,y,Z0),(x,y,Z1),KES['dik'],'dikme'); tut.append(c.dug(x,y,Z0))
        c.cub((x,-468,Z1),(x,-390,Z1),KES['dik'],'yan bağ',2); c.cub((x,-390,Z1),(x,-312,Z1),KES['dik'],'yan bağ',2)     # tepsinin rijitliği yerine: çizimdeki yan bağ
    for y in YK: c.cub((-288,y,Z1),(288,y,Z1),KES['kir'],'enine kiriş',18)
    return c,tut
def durum(ax,ay,az):
    c,tut=cerceve(); F=[]; kx=[p for p in c.n if abs(p[2]-Z1)<1e-6 and p[1] in YK]
    for m,X,Y,Z in YUK+((TEPSI,0,-358,UST+2),):
        w=[(p,1) for p in kx if abs(p[0]-X)<=(170 if m<15 else 190 if m==SOG else 300)] if m!=KUT else [(p,1) for p in kx if abs(p[0]-X)<=95]
        h=Z-Z1; b=YK[1]-YK[0]; W=m*g
        # ön ve arka kiriş payı: ağırlık merkezinin yeri + ileri kuvvetin devirme etkisi
        ar=((Y-YK[0])*az+ay*h)/b/az if az else 0
        for y in YK:
            q=[p for p,_ in w if p[1]==y]; pay=ar if y==YK[1] else 1-ar; xm=np.mean([p[0] for p in q]); s2=sum((p[0]-xm)**2 for p in q)
            for p in q:
                fz=-W*az*pay/len(q)-W*ax*h/2*(p[0]-xm)/s2-W*az*pay*(X-xm)*(p[0]-xm)/s2
                F.append((c.dug(*p),np.array([W*ax/2/len(q),W*ay/2/len(q),fz,0,0,0])))
    u,r=c.coz(F,tut); return u.reshape(-1,6),r,sum(v[:3] for _,v in F)
if __name__=='__main__':
    o=[]; hata=0
    # doğrulama: ankastre çubuk, elle çözüm PL^3/3EI
    c=Cer(); c.cub((0,0,0),(0,0,200),KES['dik'],'d'); u,r=c.coz([(c.dug(0,0,200.0),np.array([100.,0,0,0,0,0]))],[0]); el=100*200**3/3/E/KES['dik'][1]; assert abs(u.reshape(-1,6)[-1,0]/el-1)<1e-6 and abs(r['d']/(100*200/KES['dik'][4])-1)<1e-6
    for ad,a in (('Duruyor',(0,0,1)),('Sert çukur: düşey 5 kat',(0,0,5)),('Yandan 2 g + düşey 1 kat',(2,0,1)),('Öne 2 g + düşey 1 kat',(0,-2,1)),('Çukur ve yan darbe birlikte: düşey 2,5 kat + yandan 1 g',(1,0,2.5))):
        u,r,T=durum(*a); m=sum(q[0] for q in YUK)+TEPSI; assert np.allclose(T,[m*g*a[0],m*g*a[1],-m*g*a[2]]); s=max(r.values()); hata+=s*1.5>AK; o.append((ad,s,max(r,key=r.get),AK/s,np.abs(u[:,2]).max(),np.abs(u[:,:2]).max()))
    # eski hâl: yalnız 4 mm tepsi, 576 mm açıklık, dört kenarı değil iki yanı oturur
    m=SOG+KUT; I=243*4**3/12; es=m*g*5*576/8/(243*16/6); ed=5*m*g*576**3/(384*70000*I); fe=math.sqrt(9810/ed)/2/math.pi; dy=o[0][4]; fy=math.sqrt(9810/max(dy,1e-6))/2/math.pi; yan=durum(1,0,1)[0]; ya=np.abs(yan[:,0]).max(); fya=math.sqrt(9810/ya)/2/math.pi; on=durum(0,-1,1)[0]; fo=math.sqrt(9810/np.abs(on[:,1]).max())/2/math.pi
    # çekmece: 3 mm taşıyıcı sac, boy 246 mm
    KG=11.5; W3=246*9/6; ck=[('Kapalı, düşey 5 kat',KG*g*5/2*8/W3),('Kapalı, yandan 2 g',KG*g*2/2*78/W3)]; cek=KG*305*g/1000; 
    t=['# Taşıyıcı dayanım hesabı (0.17)','','> `calculations/tasiyici_hesap.py` üretir. Elastik çubuk çerçeve; program ankastre çubukta elle çözümle karşılaştırıldı. **Mühendis onayı ve deney yerine geçmez.**','',f'Yük varsayımı: soğutucu {SOG:.0f} kg (su ve ürün payıyla), lazer kutusu {KUT:.0f} kg, tepsi {TEPSI} kg. Malzeme S235, akma {AK:.0f} MPa.','','## Eski hâl (0.14–0.16) yetmiyordu','',f'Yalnız 4 mm alüminyum tepsi iki yandan taşıyordu. Dururken ortası {ed:.1f} mm çöker, sert çukurda {es:.0f} MPa olur (EN AW-5083 H111 akma sınırı yaklaşık 125 MPa) ve yaklaşık {fe:.0f} Hz ile sallanır.','','## Yeni hâl: iki enine çelik kiriş (20 × 30 × 2) ve yan bağlar (20 × 20 × 2)','','| Durum | En yüksek gerilme (MPa) | Nerede | Akmaya güvenlik | Düşey çökme (mm) | Yana kayma (mm) |','|---|---|---|---|---|---|']
    t+=[f'| {a} | {s:.0f} | {n} | {k:.1f} | {d:.2f} | {y:.2f} |' for a,s,n,k,d,y in o]
    t+=['',f'Yaklaşık doğal titreşim: düşey {fy:.0f} Hz, yana {fya:.0f} Hz, öne-arkaya {fo:.0f} Hz.','','## Elektronik çekmecesinin taşıyıcı sacı (3 mm)','']+[f'- {a}: {s:.0f} MPa.' for a,s in ck]+[f'- Kutu tam çekiliyken kızak ucundaki devirme etkisi yaklaşık {cek:.0f} Nm; kızak çifti 45 kg sınıfıdır, **çekilmiş kutuya yaslanılmaz.**','','**Kapsam dışı:** kaynak ve cıvata, uzun süreli titreşim yorulması, lastik takozların etkisi, gerçek soğutucu ağırlığı, tarla ivme ölçümü. Darbe katsayıları varsayımdır.']
    (K/'tasiyici_hesap_sonuc.md').write_text('\n'.join(t)+'\n'); print('\n'.join(t)); sys.exit(bool(hata))
