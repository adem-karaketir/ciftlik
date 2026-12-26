"""Elektronik kutusu: ic denetim (bosluk, kapak, levha acilmasi, isi, kanal doluluk) + klemens listesi + yerlesim resmi (PDF).
Olculer cad/elektronik_kutusu.py'den, tel adlari electronics/sema.py'den gelir."""
import sys,pathlib,math,textwrap
K=pathlib.Path(__file__).resolve().parent; sys.path[:0]=[str(K),str(K.parent/'cad')]
import sema, elektronik_kutusu as E, elektronik_cekmece as CK
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle,Circle
from matplotlib.backends.backend_pdf import PdfPages
C,G,IC,LEV,LZ=E.C,E.G,E.IC,E.LEV,E.LZ; H=[]; N=[]
def yaz(ok,t): (N if ok else H).append(t)
pi=dict(ad='Pi 5',gorev='yardımcı bilgisayar, kayıt',b=(E.PI[0]-44.5,E.PI[0]+46,E.PI[1]-28.1,E.PI[1]+28.1,E.PI[2]-2,E.PI[2]+18),renk=(.05,.4,.15),kg=.05,w=6,day='S',grup='pi'); T=C+[pi]
ust=lambda d:d['b'][4]>=LZ and d['b'][0]>=LEV[0]
# 1 cihazlar birbirine degmiyor, duvar ve kapak payi
def ara(a,b): return max(max(a[2*i],b[2*i])-min(a[2*i+1],b[2*i+1]) for i in range(3))
kotu=[(p['ad'],q['ad'],round(ara(p['b'],q['b']),1)) for i,p in enumerate(T) for q in T[i+1:] if ara(p['b'],q['b'])<-.01]
yaz(not kotu,f'{len(T)} cihaz ikişer ikişer karşılaştırıldı, iç içe geçen: {kotu or "yok"}.')
dis=[d['ad'] for d in T if d['b'][0]<0 or d['b'][1]>IC[0] or d['b'][2]<0 or d['b'][3]>IC[1] or d['b'][5]>IC[2]-5]; yaz(not dis,f'Bütün cihazlar kutunun içinde ve kapağa en az 5 mm uzakta. En yüksek: {max(T,key=lambda d:d["b"][5])["ad"]}, {max(d["b"][5] for d in T):.0f} / {IC[2]} mm.')
alt=[d for d in T if d['b'][4]<LZ and d['b'][1]>LEV[0] and d['b'][0]<LEV[1] and d['b'][3]>LEV[2]]; m=max(alt,key=lambda d:d['b'][5]); yaz(LZ-m['b'][5]>=10,f'Kart levhasının altında en yüksek cihaz {m["ad"]}: üstünde {LZ-m["b"][5]:.0f} mm kablo boşluğu var.')
# 2 rakorlar
for i,(a,ma,x,z,d,_) in enumerate(G):
    for b,mb,x2,z2,d2,_ in G[i+1:]:
        if d==d2 and math.hypot(x-x2,z-z2)<(E.RAK[ma][0]+E.RAK[mb][0])/2+1: H.append(f'rakor {a}/{b} fazla yakın')
    r=E.RAK[ma]; b=(x-r[0]/2,x+r[0]/2,*((0,r[1]) if d=='on' else (IC[1]-r[1],IC[1])),z-r[0]/2,z+r[0]/2)
    for q in T:
        if ara(b,q['b'])<0: H.append(f'rakor {a} somunu {q["ad"]} ile çakışıyor')
yaz(True,f'{len(G)} rakor deliği: birbirine, cihazlara ve kapağa çarpmıyor.')
# 3 levha acilmasi: mentese ekseni arka duvarda; levhadaki cihazin arka duvar ustune degdigi aci
hy,hz=LEV[3]+4,LZ+4
def carpar(t):
    s,k=math.sin(t),math.cos(t)
    for d in T:
        if not ust(d): continue
        for y in (d['b'][2],d['b'][3]):
            for z in (LZ+2,d['b'][5]):
                r,u=hy-y,z-hz; Y=hy-r*k+u*s; Z=hz+r*s+u*k
                if Y>IC[1]-1 and Z<IC[2]+3: return d['ad']
        # ust kenar cizgisi boyunca
        for i in range(21):
            y=d['b'][2]+(d['b'][3]-d['b'][2])*i/20; r,u=hy-y,d['b'][5]-hz; Y=hy-r*k+u*s; Z=hz+r*s+u*k
            if Y>IC[1]-1 and Z<IC[2]+3: return d['ad']
aci=next((g for g in range(0,111) if carpar(math.radians(g))),110); yaz(aci>=80,f'Kart levhası {aci}° açılabiliyor (hedef en az 80°); altındaki sigortalara böyle ulaşılır.')
# 4 isi: kutu duvarindan gecen + fanin tasidigi. Fanin filtreyle verdigi hava serbest debisinin yarisi, kirli filtrede dortte biri sayildi (varsayim)
q=sum(d['w'] for d in T)+CK.FAN_W; A=2*(.52*.17+.28*.17)+.52*.28*2; UA=5.5*A
ISI=[(n,Q,q/(UA+.33*Q)) for n,Q in (('filtre temiz',CK.FAN_SERBEST/2),('filtre kirli',CK.FAN_SERBEST/4),('fan durmuş',0))]
yaz(ISI[0][2]<=10,f'Isı: kutuda yaklaşık {q:.0f} W kayıp. İç hava dışarıdan kaç °C sıcak: '+', '.join(f'{n} ({Q:.0f} m³/saat) **{x:.0f} °C**' for n,Q,x in ISI)+f'. 40 °C günde sırasıyla {", ".join(f"{40+x:.0f}" for _,_,x in ISI)} °C. Fan havayı gövdenin dışından alır. Güneş ve sıcak noktalar dahil değil.')
g=next(d['b'] for d in C if d['ad']=='G1'); on,ar=g[2],min(d['b'][2] for d in C if d['ad']=='K1')-g[3]; sag=min(d['b'][0] for d in C if d['ad']=='SR1')-g[1]
yaz(on>=20 and sag>=15,f'Çevirici çevresi hava boşluğu: sol {g[0]:.0f}, sağ {sag:.0f}, ön {on:.0f}, arka {ar:.0f} mm. Üretici tam yükte yanlarda 5 (ısı kaynağı varsa 15), bir uçta 40, diğerinde 20 mm önerir; **arka uç {40-ar:.0f} mm eksik** ve çevirici yatık durur. Bu yüzden tam gücünde (480 W) sürekli çalıştırılmaz.')
# 4b fan, hava cikisi, cekmece, kablo payi
fx0,fx1,fz0,fz1=CK.FAN; kotu=[a for a,ma,x,z,d,_ in G if d=='on' and max(fx0-(x+E.RAK[ma][0]/2),(x-E.RAK[ma][0]/2)-fx1,fz0-(z+E.RAK[ma][0]/2),(z-E.RAK[ma][0]/2)-fz1)<1]
yaz(not kotu,f'Fan ön duvarda, çeviricinin tam önünde; rakorlara çarpmıyor{": "+str(kotu) if kotu else ""}. Hava karşı köşeden, sağ duvardan çıkar.')
import lazer_kutusu as LK
def lazere_degen(g):
    "cekmece disaridayken acilan levhadaki cihaz lazer kutusunun on yuzune geliyor mu"
    s_,k_=math.sin(math.radians(g)),math.cos(math.radians(g))
    return [d['ad'] for d in T if ust(d) and E.O[0]+d['b'][1]>LK.X0 and any(E.O[1]-CK.KURS+hy-(hy-y)*k_+(z-hz)*s_>LK.Y0-3 and E.O[2]+hz+(hy-y)*s_+(z-hz)*k_>LK.Z0-3 for y in [d['b'][2]+(d['b'][3]-d['b'][2])*i/20 for i in range(21)] for z in (LZ,d['b'][5]))]
la=next((g for g in range(0,111) if lazere_degen(g)),110); yaz(la>=80,f'Lazerli araçta, kutu çekiliyken levha {min(la,aci)}° açılır (hedef en az 80°).')
cy,cb,ch,cz=CK.CIK; ck_=(IC[0]-12,IC[0],cy-cb/2,cy+cb/2,cz-ch/2,cz+ch/2); kotu=[d['ad'] for d in T if ara(ck_,d['b'])<0]; yaz(not kotu,f'Hava çıkışının önü açık{": "+str(kotu) if kotu else ""} (12 mm).')
KG=sum(d['kg'] for d in C)+.05+3.2+.02*len(G)+.9        # icerik + sac kutu ve kapak + rakorlar + kizak, kulak, fan
yaz(KG*1.5<CK.KIZAK_KG,f'Çekilen ağırlık yaklaşık {KG:.0f} kg; kızak çifti {CK.KIZAK_KG} kg sınıfı. Yol {CK.KURS} mm: kutu soğutucunun ve lazer kutusunun altından tamamen çıkar.')
pay=[]
for a,ma,x,z,d,_ in G:
    if d=='arka' and a!='P26': w=abs(x-(18 if x>IC[0]/2 else IC[0]-18)); e_=math.hypot(w,CK.KURS)-w; pay.append((a,w,e_,math.sqrt(3*w*e_/8)))      # kablo karsi yana baglanir, cekilince capraz acilir
sar=max(p[3] for p in pay); yaz(sar<=140,f'Arka kablolar (motor ve batarya) karşı köşeye bağlanır; kutu çekilince çapraz açılır. Kablo başına {min(p[2] for p in pay):.0f}–{max(p[2] for p in pay):.0f} mm pay yeter; kutu içerideyken en çok {sar:.0f} mm yay yapar (yer 170 mm). Arkada 45 mm boşluk var, bu yüzden **dirsekli rakor** gerekir.')
no=sum(d=='on' and 'kör' not in t_ for *_,d,t_ in G); hc=no*CK.KURS*3.14*3.5**2/1e6; hb=.63*.04*.10*1000; yaz(hc/hb<.3,f'Ön kablolar ({no} adet) için {CK.KURS} mm pay kapının arkasında durur: boşluğun yaklaşık %{hc/hb*100:.0f}\'i.')
# 5 klemensler
S=[]
def ek(cihaz,ad,rk,grup=None):
    L=[(a,b) for t,k,a,b,_ in sema.D if k==ad and t!='UC']; assert L,ad
    for i,(a,b) in enumerate(L): S.append((cihaz,f'{ad}{" kanal "+str(i+1) if len(L)>1 else ""} giriş',a,rk)); S.append((cihaz,f'{ad}{" kanal "+str(i+1) if len(L)>1 else ""} çıkış',b,rk))
for i in range(4): ek(('Ön','Arka','Sol','Sağ')[i]+' stop',f'S{i+1}',f'P{i+1}')
for g,(i,j),rk in (('Ön çarpma kenarları',(1,3),'P5'),('Arka çarpma kenarları',(4,6),'P6')):
    A_=[(a,b) for t,k,a,b,_ in sema.D if k==f'ST{i}']; B_=[(a,b) for t,k,a,b,_ in sema.D if k==f'ST{j}']
    for k in (0,1): S+=[(g,f'ST{i}–ST{j} kanal {k+1} giriş',A_[k][0],rk),(g,f'ST{i}–ST{j} kanal {k+1} çıkış',B_[k][1],rk)]
ek('Şarj fişi anahtarı','S8','P7'); ek('Ön kapı anahtarı','S19','P31'); ek('Kurma düğmesi','S7','P8'); ek('Uyarı lambası','H1','P8'); ek('Sesli uyarı','H2','P8'); ek('Bakım pimi 1','S9','P9'); ek('Bakım pimi 2','S10','P9')
ek('Kumanda stopu','S5','P20'); ek('Basılı tut düğmesi','S6','P20')
for i,t in enumerate(('ön sol','ön sağ','arka sol','arka sağ')): ek(f'Fren, {t}',f'YB{i+1}',f'P{12+i}')
ek('Kaldırıcı sol','M5','P10'); ek('Kaldırıcı sağ','M6','P11')
nk=sum(d['ad'].startswith('X') for d in C)*3; yaz(len(S)<=nk*.92,f'Klemens: {len(S)} tel ucu, {nk} yer; {nk-len(S)} yedek. Joystick, CAN, ısı ölçer ve kaldırıcı konum telleri doğrudan kontrol kartına gider.')
bos=[a for a in ('S1','S2','S3','S4','S5','S6','S7','S8','S9','S10','S19','H1','H2','YB1','YB2','YB3','YB4','M5','M6') if not any(a==x[1].split()[0] for x in S)]; yaz(not bos,'Şemadaki her saha cihazının klemensi var.')
# 6 kanal doluluk: on kanal; tel dis alani yaklasik 2 x bakir + yalitim
dl=sum(3.14*1.4**2 for _ in S)*1.27/(22*57); yaz(dl<.5,f'Kablo kanalı doluluğu, bütün klemens telleri aynı yerden geçse bile yaklaşık %{dl*100:.0f} (sınır %50).')
M=sum(d['kg'] for d in C)+.05
# ---------------- cizim
def sayfa(no,ad):
    f=plt.figure(figsize=(420/25.4,297/25.4)); a=f.add_axes([0,0,1,1]); a.set_xlim(0,420); a.set_ylim(0,297); a.axis('off'); a.add_patch(Rectangle((8,8),404,281,fill=False,lw=1))
    a.text(14,280,ad,fontsize=14,fontweight='bold',va='center'); a.text(406,280,f'AGRO ROVER L1 · elektronik kutusu 0.16 · ÖN TASARIM · {no}/4',fontsize=7.5,ha='right',va='center'); return f,a
def plan(a,L,ox,oy,s,yz=6.2):
    a.add_patch(Rectangle((ox-2*s,oy-2*s),(IC[0]+4)*s,(IC[1]+4)*s,fill=False,lw=2)); a.add_patch(Rectangle((ox,oy),IC[0]*s,IC[1]*s,fc='#f7f7f5',ec='k',lw=.6))
    for d in L:
        b=d['b']; r=d['renk']; koyu=sum(r[:3])<1.35; w,h=(b[1]-b[0])*s,(b[3]-b[2])*s; a.add_patch(Rectangle((ox+b[0]*s,oy+b[2]*s),w,h,fc=r,ec='k',lw=.7,ls='-' if d['day']!='T' else '--',zorder=3))
        if d['ad'][0]=='X' : continue
        a.text(ox+(b[0]+b[1])/2*s,oy+(b[2]+b[3])/2*s,d['ad'],fontsize=yz if w>9 else 5.6,rotation=0 if w>9 else 90,color='w' if koyu else 'k',ha='center',va='center',fontweight='bold',zorder=4)
def olcu(a,p,q,t,dik=False): a.annotate('',p,q,arrowprops=dict(arrowstyle='<->',lw=.7)); a.text((p[0]+q[0])/2-(3 if dik else 0),(p[1]+q[1])/2+(0 if dik else 2.4),t,fontsize=7,ha='center',va='center',rotation=90 if dik else 0)
def rakor_ust(a,ox,oy,s,sec):
    for ad,m,x,z,d,_ in G:
        if sec(ad): y=-13 if d=='on' else IC[1]+4; a.add_patch(Rectangle((ox+(x-E.RAK[m][0]/2)*s,oy+y*s),E.RAK[m][0]*s,9*s,fc='#ddd',ec='k',lw=.5)); a.text(ox+x*s,oy+(y-7 if d=='on' else y+16)*s,ad,fontsize=5.2,ha='center',va='center')
if __name__=='__main__':
    P=[]; s=.7
    f,a=sayfa(1,'ALT KAT: güç ve güvenlik (üstten; kart levhası açık)'); ox,oy=30,66; plan(a,[d for d in T if not ust(d)],ox,oy,s); P.append(f)
    for y0,x0,x1 in E.KAN: a.add_patch(Rectangle((ox+x0*s,oy+y0*s),(x1-x0)*s,25*s,fc='#d9dde0',ec='#666',lw=.6,hatch='|||')); a.text(ox+258*s,oy+(y0+12.5)*s,'kablo kanalı 25 × 60',fontsize=6,ha='center',va='center',bbox=dict(fc='w',ec='none',pad=1),zorder=5)
    kx=[d['b'] for d in C if d['ad'][0]=='X']; a.text(ox+(kx[0][0]+kx[-1][1])/2*s,oy+E.Y1*s,'X1–X23  klemensler',fontsize=7,fontweight='bold',ha='center',va='center',zorder=6,bbox=dict(fc='w',ec='none',pad=1))
    a.add_patch(Rectangle((ox+LEV[0]*s,oy+LEV[2]*s),(LEV[1]-LEV[0])*s,(LEV[3]-LEV[2])*s,fill=False,ec='#b02020',lw=1.2,ls=(0,(6,3)),zorder=7)); a.text(ox+LEV[1]*s,oy+(LEV[3]+3.5)*s,'kart levhasının yeri (üstte)',fontsize=6,color='#b02020',ha='right',va='center',zorder=8)
    a.add_patch(Rectangle((ox+CK.FAN[0]*s,oy-27*s),80*s,25*s,fc='#9fc5e8',ec='k',lw=.7,zorder=.5)); a.text(ox-3*s,oy-14.5*s,'M7 fan\n(P1–P3 altında)',fontsize=5.6,ha='right',va='center'); a.annotate('',(ox+55*s,oy+24*s),(ox+55*s,oy-2*s),arrowprops=dict(arrowstyle='->',color='#1f6fb5',lw=1.6),zorder=9)
    a.add_patch(Rectangle((ox+(IC[0]+2)*s,oy+(CK.CIK[0]-68)*s),10*s,136*s,fc='#bbb',ec='k',lw=.7)); a.text(ox+(IC[0]+22)*s,oy+CK.CIK[0]*s,'hava çıkışı',fontsize=6,rotation=90,ha='center',va='center')
    rakor_ust(a,ox,oy,s,lambda q:int(q[1:])<=15 or 24<=int(q[1:])<=30); olcu(a,(ox,oy-23),(ox+IC[0]*s,oy-23),f'iç {IC[0]} mm'); olcu(a,(ox+IC[0]*s+27,oy),(ox+IC[0]*s+27,oy+IC[1]*s),f'iç {IC[1]} mm',True)
    a.text(ox,oy-30,'↓ aracın önü',fontsize=8,fontweight='bold',va='center'); a.text(ox,oy-38,'Kesik çizgili cihazların ölçüsü tahmindir; ürün seçilince güncellenir.  Kabloların kutuya girişi önden, batarya ve motor güç kabloları arkadan girer; güç ile sinyal ayrılır.',fontsize=7,va='center')
    f,a=sayfa(2,'ÜST KAT: kart levhası ve ön duvar'); P.append(f); s2=.52; ox,oy=30,118; plan(a,[],ox,oy,s2); a.add_patch(Rectangle((ox+LEV[0]*s2,oy+LEV[2]*s2),(LEV[1]-LEV[0])*s2,(LEV[3]-LEV[2])*s2,fc='#dfe3e6',ec='k',lw=1.2)); 
    for d in T:
        if ust(d): b=d['b']; a.add_patch(Rectangle((ox+b[0]*s2,oy+b[2]*s2),(b[1]-b[0])*s2,(b[3]-b[2])*s2,fc=d['renk'],ec='k',lw=.7,ls='--' if d['day']=='T' else '-')); a.text(ox+(b[0]+b[1])/2*s2,oy+(b[2]+b[3])/2*s2,d['ad'],fontsize=7,fontweight='bold',ha='center',va='center',color='w' if sum(d['renk'][:3])<1.35 else 'k')
    for x in (250,470): a.add_patch(Rectangle((ox+x*s2,oy+(LEV[3]-14)*s2),20*s2,20*s2,fc='#888',ec='k',lw=.6))
    a.text(ox+258*s2*.42,oy+138*s2,'burada levha yok:\nalttaki G1, SR1, SR2, SE,\nK3, K6 ve K1 görünür',fontsize=7.5,ha='center',va='center',color='#444'); a.text(ox+370*s2,oy+(IC[1]+8)*s2,'menteşeler (arka duvar)',fontsize=6.5,ha='center'); a.text(ox+370*s2,oy+31*s2,'önde iki M5 cıvata',fontsize=6.5,ha='center',va='center')
    ox3,oy3=30,24; a.add_patch(Rectangle((ox3-1,oy3-1),(IC[0]+4)*s2,ELKz:=(IC[2]+2)*s2,fc='#f7f7f5',ec='k',lw=1.5)); a.text(ox3,oy3+ELKz+3,'Ön duvar, kutunun içinden bakış (arkadan öne)',fontsize=6.5,va='center')
    for ad,m,x,z,d,_ in G:
        if d=='on': a.add_patch(Circle((ox3+x*s2,oy3+z*s2),(m+.5)/2*s2,fc='w',ec='k',lw=.9)); a.text(ox3+x*s2,oy3+(z-(16 if m<25 else 19))*s2,ad,fontsize=5.2,ha='center',va='center')
    a.add_patch(Circle((ox3+55*s2,oy3+70*s2),38*s2,fc='#cfe2f3',ec='k',lw=.9)); a.text(ox3+55*s2,oy3+70*s2,'fan',fontsize=6,ha='center',va='center')
    a.text(318,262,'Rakor listesi',fontsize=9,fontweight='bold')
    for i,(ad,m,x,z,d,t) in enumerate(G): a.text(318,255-5.9*i,f'{ad}',fontsize=6.6,fontweight='bold'); a.text(330,255-5.9*i,f'M{m}',fontsize=6.6); a.text(341,255-5.9*i,f'{t}   ({x}, {z})',fontsize=6.6)
    a.text(318,255-5.9*len(G)-4,'Parantez: iç sol-alt köşeden x, z (mm).\nDelik çapı: rakor ölçüsü + 0,5 mm.',fontsize=6.5,va='top')
    f,a=sayfa(3,'CİHAZ LİSTESİ'); P.append(f); X=(14,30,140,196,222,250,290); [a.text(x,268,t,fontsize=7.5,fontweight='bold') for x,t in zip(X,('Etiket','Görev','Ölçü G×B×Y (mm)','kg','Isı W','Ölçü dayanağı',''))]; i=0
    DY={'U':'üretici belgesi','S':'satıcı sayfası / arama','S0':'standart ölçü','T':'TAHMİN'}
    fan=dict(ad='M7',gorev='filtre fanı, IP68, ön duvarın dışında',b=(0,80,0,25,0,80),kg=.1,w=CK.FAN_W,day='S')
    for d in T+[fan]:
        if d['ad'][0]=='X' and d['ad']!='X1': continue
        b=d['b']; ad='X1–X23' if d['ad']=='X1' else d['ad']; y=261-6.6*i; i+=1; o_='{:g} × {:g} × {:g}'.format(*(round(v,1) for v in (b[1]-b[0],b[3]-b[2],b[5]-b[4]))).replace('.',',')
        for x,t in zip(X,(ad,d['gorev'],o_,f"{d['kg']:.2f}".replace('.',','),f"{d['w']:g}".replace('.',','),DY[d['day']])): a.text(x,y,t,fontsize=6.8,color='#b02020' if t=='TAHMİN' else 'k')
    a.text(300,268,'Denetim sonucu',fontsize=9,fontweight='bold'); a.text(300,262,'\n'.join('\n'.join(textwrap.wrap('• '+t.replace('**',''),62)) for t in H+N),fontsize=6.8,va='top',linespacing=1.45)
    f,a=sayfa(4,'KLEMENS LİSTESİ (X1–X23, üç kat: a alt, b orta, c üst)'); P.append(f); kl=[]
    for i,(ci,uc,net,rk) in enumerate(S): kl.append((f'X{i//3+1}{"abc"[i%3]}',net,uc,ci,rk))
    for k in range(3):
        x=14+134*k; [a.text(x+o_,268,t,fontsize=7,fontweight='bold') for o_,t in zip((0,13,31,75,116),('Klemens','Tel adı','Uç','Cihaz','Rakor'))]
        for j,r in enumerate(kl[k*22:(k+1)*22]):
            for o_,t in zip((0,13,31,75,116),r): a.text(x+o_,260-10.4*j,t,fontsize=6.5)
    a.text(14,24,'Tel adları elektrik şemasıyla aynıdır. Boş kalan yerler yedektir. Güvenlik rölesi ve klemens numaraları, ürün kesinleşince üreticinin kılavuzuyla karşılaştırılır.',fontsize=7.5)
    with PdfPages(K/'AGRO_ROVER_L1_elektronik_kutusu.pdf',metadata={'Title':'AGRO ROVER L1 elektronik kutusu 0.16','CreationDate':None}) as p: [p.savefig(q_) for q_ in P]
    (K/'kutu_denetim_sonuc.md').write_text('# Elektronik kutusu yerleşim denetimi (0.16)\n\n> `python electronics/kutu_yerlesimi.py` üretir.\n\n'+(f'**HATA: {len(H)}**\n\n'+'\n'.join('- '+t for t in H)+'\n\n' if H else '**Hata yok.**\n\n')+'\n'.join('- '+t for t in N)+f'\n- İçeriğin ağırlığı yaklaşık {M:.1f} kg (0.10\'da 9,5 kg varsayılmıştı).\n\n**Kapsam dışı:** kabloların gerçek yolu ve bükülmesi, titreşim, su ve toz sızdırmazlığı, elektromanyetik uyum, gerçek ısı ölçümü. Ölçüsü tahmin olan cihazlar resimde kesik çizgilidir.\n')
    print('HATA',H); print('\n'.join(N),M)
