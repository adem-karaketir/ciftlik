"""Kablo boyu, çekmece payı ve gerilim düşümü (0.18). Boylar cad/kablo_rotalari.json'dan gelir. Çıktı: calculations/kablo_hesap_sonuc.md
Bacak ve pay kısımları yaklaşık hesaptır; kesin boy ilk montajda ölçülür. Kablo ucu bağlanmadan kesilmez."""
import json,math,pathlib,sys
import numpy as np
K=pathlib.Path(__file__).resolve().parent; C=K.parent/'cad'; sys.path.insert(0,str(C))
from parametreler import KIRIS_Z,KIRIS
from kablo_listesi import K as L, CIZILMEYEN
R=json.loads((C/'kablo_rotalari.json').read_text()); PZ=KIRIS_Z+KIRIS+19.
KURS=305.; UC=80.                                   # çekmece yolu; her uçta soyma ve bağlama payı (mm)
KUTU=350.                                           # rakordan klemense, kutu içi (tahmin)
def cekmece(k):
    """Çekmece 305 mm açılınca gereken ek boy: kablo ilk sabit noktada (kutunun arkasına geçtiği yer, x dışı kenar veya kablonun sonu) tutulur."""
    q=R[k]; p=np.array(q['p']); on=p[0][1]<-400; u=next((x for x in L if x[0]==k)); 
    if isinstance(u[4],str): pass
    elif isinstance(u[5],str): p=p[::-1]; on=p[0][1]<-400
    else: return 0.
    i=next((i for i in range(3,len(p)) if (p[i][1]>-300 if on else p[i][1]>-205 or abs(p[i][0])>250)),len(p)-1); var=np.linalg.norm(np.diff(p[:i+1],axis=0),axis=1).sum()
    a=p[0]-[0,KURS,0]; s=p[i]
    if on and s[1]>-545: kose=np.array([math.copysign(305,s[0]),-560.,s[2]]); ger=np.linalg.norm(a-[0,30,0]-kose)+np.linalg.norm(kose-s)+60
    else: ger=np.linalg.norm(a-s)+40
    return max(0.,ger-var)
def bacak(yer):
    """Ray boşluğundan tekerleğe kadar: 90-140 cm iz ve ön aksta ±6° salınımın en uzak durumu + %25 sarkma."""
    on,sag,tur=yer; y=-234. if on else 236.; b=np.array([306.75,y,612.]); e=0.
    h=dict(motor=(316,-290 if on else 290,500),fren=(311,-338 if on else 338,330))[tur]
    for d in (0,250.):
        for a in ((-6,0,6) if on else (0,)):
            t=math.radians(a); x,z=h[0]+d,h[2]-PZ; e=max(e,np.linalg.norm(np.array([x*math.cos(t)+z*math.sin(t),h[1],PZ-x*math.sin(t)+z*math.cos(t)])-b))
    return 1.25*e
S=[]; boy={}
for ad,gr,cap,mm,b,s in L:
    g=R[ad]['boy']; c=cekmece(ad); t=ad.split()
    l=bacak(('ön' in t,'sağ' in t,'motor' if t[0]=='motor' else 'fren')) if t[0] in('motor','fren','CAN') else 0.
    top=0 if gr=='su' else g+c+l+2*UC+(KUTU if isinstance(b,str) or isinstance(s,str) else 0); boy[ad]=(g+l+c+(KUTU if isinstance(b,str) or isinstance(s,str) else 0)+UC)/1000 if gr!='su' else g/1000
    S.append((ad,gr,cap,mm,g,c,l,(math.ceil(top/50)*50 if gr!='su' else g+100)))
rho=.0175*1.2
def dus(I,*p): return sum(rho*n*l*I/a for n,l,a in p)
ana=[(1,boy['batarya + → F1'],16),(1,boy['F1 → Q1'],16),(1,boy['Q1 → P24'],16),(1,boy['batarya − → P25'],16)]
mot={k:boy[f'motor {k}'] for k in('ön sol','ön sağ','arka sol','arka sağ')}; fr={k:boy[f'fren {k}'] for k in mot}; m=max(mot,key=mot.get); f=max(fr,key=fr.get)
laz=[(1,boy['batarya 2 + → F15'],10),(1,boy['F15 → lazer kutusu'],10),(1,boy['batarya 2 − → lazer kutusu'],10)]
D=[('F1 ana hat',46.1,3,sum(n*l for n,l,_ in ana),16,51.2,dus(46.1,*ana)),(f'motor ({m}, en uzun)',10.2,5,2*mot[m],4,51.2,dus(10.2,(2,mot[m],4))),
 ('kaldırıcı (sağ)',10.,6,2*boy['kaldırıcı sağ'],2.5,24,dus(10.,(2,boy['kaldırıcı sağ'],2.5))),(f'fren ({f}, en uzun)',1.7,6,2*fr[f],1.5,24,dus(1.7,(2,fr[f],1.5))),
 ('F15 lazer ana hat',25.3,2,sum(n*l for n,l,_ in laz),10,51.2,dus(25.3,*laz)),('F16 lazer modülü',19.,4,2*(boy['lazer modülü gücü']+.5),6,51.2,dus(19.,(2,boy['lazer modülü gücü']+.5,6))),('F17 soğutucu',6.3,4,2*(boy['soğutucu gücü']+.5),2.5,51.2,dus(6.3,(2,boy['soğutucu gücü']+.5,2.5)))]
if __name__=='__main__':
    o=['# Kablo boyları ve gerilim düşümü (0.18)','','> `python calculations/kablo_hesap.py` üretir. Gövde içi boylar çizimden, **bacak ve çekmece payı yaklaşık hesaptan** gelir. Kablo çapları tahmindir. Kesin boy montajda ölçülür.','',
     '## Gerilim düşümü','','Sıcak bakır (×1,2), gidiş + dönüş. Batarya 51,2 V, yardımcı hat 24 V. Kontaktör, sigorta ve klemens kaybı dahil değildir.','','| Hat | Akım (A) | Eski varsayım (m) | Çizimden (m) | Kesit (mm²) | Düşüm (V) | Oran |','|---|---|---|---|---|---|---|']
    v=lambda x,n=2: f'{x:.{n}f}'.replace('.',',')
    o+=[f'| {a} | {v(i,1)} | {e} | {v(y,1)} | {v(k,1)} | {v(d)} | %{v(100*d/u,1)} |' for a,i,e,y,k,u,d in D]
    o+=['','## Kesim listesi','','"Çekmece payı": kutu 305 mm dışarı çekilince kablonun gerilmemesi için gereken fazla boy. "Bacak": raydan tekerleğe, 140 cm iz ve 6° salınımın en uzak durumu, %25 sarkmayla. Kutudan çıkan kablolara kutu içi için 35 cm eklendi.','','| Kablo | Dış çap (mm) | Kesit (mm²) | Gövde içi (mm) | Çekmece payı (mm) | Bacak (mm) | Kesilecek (mm) |','|---|---|---|---|---|---|---|']
    o+=[f'| {a} | {c} | {str(k).replace(".",",") if k else "hortum"} | {g} | {e:.0f} | {l:.0f} | {t} |' for a,_,c,k,g,e,l,t in S]
    o+=['',f'Toplam kesilecek kablo yaklaşık **{v(sum(q[-1] for q in S if q[1]!="su")/1000,0)} m** (kablo içindeki damar sayısı ayrı), su hortumu {v(sum(q[-1] for q in S if q[1]=="su")/1000,1)} m.','','Listede olmayanlar: '+CIZILMEYEN]
    (K/'kablo_hesap_sonuc.md').write_text('\n'.join(o)+'\n'); print('\n'.join(o))
