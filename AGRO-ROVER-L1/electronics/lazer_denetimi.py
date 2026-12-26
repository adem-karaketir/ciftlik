"""Lazer guvenlik hattinin anahtar duzeyinde sinanmasi. Ana arac devresiyle BIRLIKTE calisir (devre_denetimi.Devre uzerine kurulur). Elektronik benzetim degildir."""
from devre_denetimi import Devre,durdurucular
KISI=['S16','S17','S15','S11','S12','S13','S14']                 # kapak, anahtar, muhafaza asagida, dort zemin anahtari
ISLEV=['Q1','G1','Q3','BAT2','Q10','AKIS']                       # guvenlik islevi sayilmayan durdurucular; yalniz tek basina sinanir
class LDevre(Devre):
    def __init__(s,D,arizalar=()): super().__init__(D,arizalar); s.lgor=set(); s.lbos=False
    def kopya(s,ek=()):
        d=LDevre(s.D,list(s.ar.items())+list(ek)); d.role=dict(s.role); d.dis=dict(s.dis); d.bos=s.bos; d.gor=[set(q) for q in s.gor]; d.lgor=set(s.lgor); d.lbos=s.lbos; d.guc=s.guc; d.C=s.C; return d
    def adim(s,n=14):
        for _ in range(n):
            super().adim(1); s.role['SR2I']=s.role.get('SR2',False); v='24L' in s.C      # SR2I: SR2'nin ani kontagi
            k=('ZA' in s.ulas('TL1'),'ZB' in s.ulas('TL2')); s.lgor|={i for i in(0,1) if not k[i]}; kur=v and 'RL' in s.ulas('24L')
            if all(k) and s.lgor=={0,1} and not kur: s.lbos=True                         # izlenen kurma: dugme once birakilmis gorulmeli
            if not all(k): s.lbos=False
            if not v: s.role['SL']=False; s.lgor={0,1}; s.lbos=False
            elif not all(k): s.role['SL']=False
            elif not s.role.get('SL') and s.lgor=={0,1} and s.lbos and kur: s.role['SL']=True; s.lgor=set()
    def guclu(s): return s.dis.get('BAT2',True) and 'LZ+' in s.ulas('C+')
    def izin(s): return 'MG1b' in s.ulas('MG1a') and 'MG2b' in s.ulas('MG2a')
    def lamba(s): return s.guclu() and any(t=='H' and n1=='LZ+' for t,a,n1,n2,k in s.D)
    def hazirla(s):
        s.dis.update({k:True for k in KISI+['Q3','Q10','AKIS']}); s.dis.update(S16=False,LKUR=False); s.calistir()
    def lkur(s): s.dis['LKUR']=True; s.adim(); s.dis['LKUR']=False; s.adim()
    def lazer(s): s.hazirla(); s.lkur()
def bas(d,k): d.dis[k]= True if k=='S16' or (k.startswith('S') and k not in KISI) else False
def sina(D,n0):
    o=[]; hata=0
    def yaz(ad,ok,n=''):
        nonlocal hata; hata+=not ok; o.append((ad,'GEÇTİ' if ok else 'KALDI',n))
    kesik=lambda d:not d.guclu() and not d.izin()
    N0={n for q in D[:n0] for n in q[2:4]}; ortak={n for q in D[n0:] for n in ((q[2],) if q[0]=='UC' else q[2:4])}&N0
    yaz('Lazer devresi araç devresine yalnız 24V ve 0V hattından bağlı; araya kuru kontak girer',ortak=={'24V','0V'},', '.join(sorted(ortak)))
    d=LDevre(D); d.lazer(); yaz('Normal çalışma: modül beslenir, iki güvenlik girişi kapalı, uyarı lambası yanar',d.guclu() and d.izin() and d.lamba())
    d=LDevre(D); d.hazirla(); yaz('Araç çalışırken LAZER KURMA düğmesine basılmadan lazer gelmez',d.motor() and kesik(d))
    ANA=[k for k in durdurucular(D[:n0]) if k not in('Q1','G1')]; GUV=ANA+KISI; bz=LDevre(D); bz.lazer()
    k=0
    for s in GUV: d=bz.kopya(); bas(d,s); d.adim(); k+=kesik(d)
    yaz(f'{len(GUV)} güvenlik durdurucusunun her biri tek başına hem 48 V beslemeyi hem modülün iki güvenlik girişini keser',k==len(GUV),f'{k}/{len(GUV)}')
    k=0
    for s in ISLEV: d=bz.kopya(); bas(d,s); d.adim(); k+=not d.guclu()
    yaz(f'{len(ISLEV)} işlevsel durdurucu (şalterler, 24 V, lazer bataryası, kart izni, soğutma akışı) 48 V beslemeyi keser',k==len(ISLEV),f'{k}/{len(ISLEV)}')
    k=0
    for s in GUV:
        d=bz.kopya(); e=d.dis.get(s,s=='BAT'); bas(d,s); d.adim(); d.dis[s]=e; d.adim(); d.dis['KURMA']=True; d.adim(); d.dis['KURMA']=False; d.adim(); d.dis['KUMANDA']=False; d.adim(); d.dis['KUMANDA']=True; d.adim(); k+=kesik(d) and d.motor()
    yaz('Sebep ortadan kalkıp araç yeniden kurulunca lazer kendiliğinden gelmez',k==len(GUV),f'{k}/{len(GUV)}')
    KON=[i for i,x in enumerate(D) if x[0] in('NO','NC','Q')]
    for ar in('yapisik','acik'):
        k=t=c=0; kotu=[]
        for i in KON:
            b=LDevre(D,[(i,ar)]); b.lazer(); c+=b.guclu()
            for s in GUV:
                if s=='Q6' and D[i][4]=='Q6': continue
                d=b.kopya(); bas(d,s); d.adim(); t+=1; ok=not d.guclu() and not d.izin(); k+=ok; ok or kotu.append((D[i][1],s))
        yaz(f'Tek kontak {"yapışırsa" if ar=="yapisik" else "kopuk kalırsa"}: her güvenlik durdurucusu yine keser',not kotu,f'{k}/{t}; {len(KON)} kontaktan {c} tanesinde lazer arızayla çalışabiliyordu'+(f' {kotu[:8]}' if kotu else ''))
    k=t=0
    for i in KON:
        if i>=n0 and D[i][4] in KISI and D[i][3][0]!='Y': d=bz.kopya([(i,'yapisik')]); s=D[i][4]; e=d.dis[s]; bas(d,s); d.adim(); d.dis[s]=e; d.adim(); d.lkur(); t+=1; k+=kesik(d)
    yaz('Yapışan anahtar kontağı iki kanal farkından yakalanır, lazer yeniden kurulmaz',k==t,f'{k}/{t}')
    k=0; G=[i for i in KON if i>=n0 and D[i][0]=='NO' and D[i][4] in('K7','K8')]
    for i in G:
        d=bz.kopya([(i,'yapisik')]); d.ar.update({j:'acik' for j in KON if D[j][0]=='NC' and D[j][4]==D[i][4]}); d.dis['S15']=False; d.adim(); d.dis['S15']=True; d.adim(); d.lkur(); k+=kesik(d)
    yaz('Yapışan lazer kontaktörü bir sonraki kurmada yakalanır',k==len(G)==2,f'{k}/{len(G)}')
    d=LDevre(D); d.dis['LKUR']=True; d.dis.update({q:True for q in KISI+['Q3','Q10','AKIS']}); d.dis['S16']=False; d.calistir(); yaz('LAZER KURMA düğmesi sıkışık kalırsa lazer kendiliğinden gelmez',d.motor() and kesik(d))
    d=bz.kopya(); d.dis['KUMANDA']=False; d.dis['SR2']=True; d.adim(); yaz('"Basılı tut" bırakılınca lazer, aracın 1 saniyelik duruş süresini beklemez',d.motor() and kesik(d))
    k=0
    for s in KISI[3:]:
        d=bz.kopya([(i,'yapisik') for i in KON if D[i][4]==s]); 
        for q in KISI[2:]: d.dis[q]=False
        d.adim(); k+=kesik(d)
    yaz('Bir zemin anahtarı çamurla basılı kalsa bile muhafaza kalkınca lazer kesilir',k==4,f'{k}/4')
    k=0
    for s in KISI[3:]:
        d=bz.kopya([(i,'yapisik') for i in KON if D[i][4]==s]); d.dis[s]=False; d.adim(); k+=not kesik(d)
    acik=k
    d=bz.kopya([(i,'yapisik') for i in KON if D[i][4]=='SL']); d.dis['S15']=False; d.adim(); yaz('Denetimin sağlaması: SL kontakları bilerek köprülenince tehlike görülüyor',d.guclu() and d.izin())
    return o,hata,acik
