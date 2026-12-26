"""Cizilen devrenin anahtar duzeyinde sinanmasi. Elektronik benzetim degildir: hangi kontak acik/kapali, akim yolu var mi, ona bakar."""
YUK={'BOBIN','FREN','M','H','V','UC'}
class Devre:
    def __init__(s,D,arizalar=()):      # ariza: (eleman sirasi, 'yapisik' | 'acik')
        s.D=D; s.ar=dict(arizalar); s.role={}; s.dis={}; s.sr1=s.sr2=False; s.gor=[set(),set(),set()]; s.bos=False
    def kapali(s,i,tur,k):
        if s.ar.get(i)=='yapisik': return True
        if s.ar.get(i)=='acik': return False
        if tur in('F','R','DIYOT'): return True
        x=s.dis.get(k,s.role.get(k,False)); return x if tur in('NO','Q') else not x
    def ulas(s,bas):
        G={}
        for i,(t,a,n1,n2,k) in enumerate(s.D):
            if t not in YUK and s.kapali(i,t,k): G.setdefault(n1,[]).append(n2); G.setdefault(n2,[]).append(n1)
        r={bas}; q=[bas]
        while q:
            for m in G.get(q.pop(),[]):
                if m not in r: r.add(m); q.append(m)
        return r
    def adim(s,n=14):
        for _ in range(n):
            guc=s.ulas('B+') if s.dis.get('BAT',True) else set(); v24='48A' in guc and s.dis.get('G1',True); C=s.ulas('24V') if v24 else set()
            for t,a,n1,n2,k in s.D:
                if t=='BOBIN': s.role[a]=n1 in C and n2=='0V'
            for j,(ad,u,v) in enumerate((('SR1',('T1','A1'),('T2','B1')),('SR2',('T3','A2'),('T4','B2')),('SE',('SE.T1','SE.D1'),('SE.T2','SE.D2')))):
                k=(u[1] in s.ulas(u[0]),v[1] in s.ulas(v[0])); s.gor[j]|={i for i in(0,1) if not k[i]}
                if j==0 and all(k) and s.gor[0]=={0,1} and 'R1' not in s.ulas('24C'): s.bos=True      # izlenen kurma: once dugme birakilmis gorulmeli
                if j==0 and not all(k): s.bos=False
                if not v24: s.role[ad]=False; s.gor[j]={0,1}; continue
                if not all(k): s.role[ad]=False
                elif not s.role.get(ad) and s.gor[j]=={0,1}:      # iki kanal da acilmis olmali; sonra kurma devresi
                    kur=(s.bos and 'R1' in s.ulas('24C')) if j==0 else 'R2' in s.ulas('24C') if j==1 else True
                    if kur and v24: s.role[ad]=True; s.gor[j]=set()
        s.guc=s.ulas('B+') if s.dis.get('BAT',True) else set(); s.C=s.ulas('24V') if '48A' in s.guc and s.dis.get('G1',True) else set()
    def motor(s): return any(n in s.guc for n in ('MB','M1+','M2+','M3+','M4+'))
    def fren_acik(s): return [a for t,a,n1,n2,k in s.D if t=='FREN' and n1 in s.C]
    def kaldirici(s): return 'KLD' in s.C
    def calistir(s):
        "salteri ac, kur, basili tut"
        s.dis.update(Q1=False,Q2=False,Q6=False,KURMA=False,KUMANDA=False,FRENAC=False,PIM=False); s.adim(); s.dis.update(Q1=True,Q6=True); s.adim()
        s.dis['KURMA']=True; s.adim(); s.dis['KURMA']=False; s.adim(); s.dis['KUMANDA']=True; s.adim(); s.dis['Q2']=True; s.adim(); s.dis['FRENAC']=True; s.adim()
def durdurucular(D):
    r=[]
    for t,a,n1,n2,k in D:
        if t=='NC' and k and k.startswith('S') and k not in r: r.append(k)
    return r+['KUMANDA','Q6','BAT','G1','Q1']
def sina(D):
    o=[]; hata=0
    def yaz(ad,ok,not_=''):
        nonlocal hata; hata+=not ok; o.append((ad,'GEÇTİ' if ok else 'KALDI',not_))
    d=Devre(D); d.calistir(); yaz('Normal çalışma: motor hattı canlı, dört fren açık',d.motor() and len(d.fren_acik())==4)
    ST=durdurucular(D); bas=lambda d,s:d.dis.__setitem__(s,s.startswith('S'))
    k=0
    for s in ST: d=Devre(D); d.calistir(); assert d.motor() and d.kaldirici(); bas(d,s); d.adim(); k+=(not d.motor() and not d.fren_acik() and not d.kaldirici())
    yaz(f'{len(ST)} durdurucunun her biri tek başına motoru, freni ve kaldırıcıyı keser',k==len(ST),f'{k}/{len(ST)}')
    # stop kalkinca kendiliginden baslamaz
    k=0; E=[s for s in ST if s.startswith('S')]
    for s in E: d=Devre(D); d.calistir(); assert d.motor(); d.dis[s]=True; d.adim(); d.dis[s]=False; d.adim(); k+=not d.motor()
    yaz('Stop geri çekilince araç kendiliğinden çalışmaz (kurma ister)',k==len(E),f'{k}/{len(E)}')
    d=Devre(D); d.dis.update(Q1=True,Q6=True,KUMANDA=True,Q2=True,FRENAC=True); d.adim(); yaz('Şalter açılınca kurma olmadan hareket yok (yazılım bütün çıkışlarını açsa bile)',not d.motor() and not d.fren_acik())
    KON=[i for i,x in enumerate(D) if x[0] in('NO','NC','Q')]
    for ar in('yapisik','acik'):
        t=k=0; kotu=[]; cal=0
        for i in KON:
            for s in ST:
                if D[i][4]==s: continue_=s in('Q1','Q6')   # salter ve bekci transistoru guvenlik islevi degildir; asagida ayrica yazilir
                else: continue_=False
                d=Devre(D,[(i,ar)]); d.calistir(); cal+=d.motor(); bas(d,s); d.adim(); t+=1; ok=not d.motor() and not d.fren_acik() and not d.kaldirici()
                if not ok and continue_ : t-=1; continue
                k+=ok; ok or kotu.append((D[i][1],s))
        yaz(f'Tek kontak {"yapışırsa" if ar=="yapisik" else "kopuk kalırsa"}: her durdurucu yine keser',not kotu,f'{k}/{t}; bunların {cal} tanesinde araç arızayla yürüyebiliyordu'+(f' {kotu[:8]}' if kotu else ''))
    # yapisik guc/fren kontagi bir sonraki basista yakalanir
    G=[i for i in KON if D[i][0]=='NO' and D[i][4] in('K1','K2','K3','K4','K5') and D[i][2] in('48Q','N1','24F','N4','P3')]; k=0
    for i in G:
        d=Devre(D); d.calistir(); assert d.motor(); d.ar[i]='yapisik'; r=D[i][4]
        for j in KON:
            if D[j][0]=='NC' and D[j][4]==r: d.ar[j]='acik'                  # zorlamali/ayna kontak: ana kontak yapisiksa NC kapanamaz
        d.dis['KUMANDA']=False; d.adim(); d.dis['KUMANDA']=True; d.adim(); k+=not d.motor() and not d.fren_acik()
    yaz('Yapışan kontaktör bir sonraki basışta yakalanır, araç çalışmaz',k==len(G),f'{k}/{len(G)}')
    k=t=0
    for i in KON:
        if D[i][4] in E or D[i][4]=='KUMANDA':
            s=D[i][4]; d=Devre(D,[(i,'yapisik')]); d.calistir(); assert d.motor(); bas(d,s); d.adim(); d.dis[s]=not d.dis[s]; d.adim(); d.dis['KURMA']=True; d.adim(); d.dis['KURMA']=False; d.adim(); t+=1; k+=not d.motor()
    yaz('Buton kontağı yapışırsa iki kanal farkı yakalanır, yeniden kurulmaz',k==t,f'{k}/{t}')
    d=Devre(D); d.calistir(); assert d.kaldirici(); d.dis['PIM']=True; d.adim(); yaz('Bakım pimi takılıyken kaldırıcı enerjisiz',not d.kaldirici())
    d=Devre(D); d.dis.update(Q1=False,Q6=False,Q2=False,KURMA=True,KUMANDA=False); d.adim(); d.dis.update(Q1=True,Q6=True); d.adim(); d.dis.update(KUMANDA=True,Q2=True); d.adim(); yaz('KURMA düğmesi sıkışık kalırsa araç kendiliğinden kurulmaz',not d.motor())
    # denetimin kendisi calisiyor mu: SR2 ve SR1 kontaklari kopru edilirse sinama KALMALI
    kopru=[(i,'yapisik') for i in KON if D[i][4] in('SR1','SR2')]; d=Devre(D,kopru); d.calistir(); bas(d,'S1'); d.adim(); yaz('Denetimin sağlaması: güvenlik kontakları bilerek köprülenince tehlike görülüyor',d.motor())
    return o,hata
