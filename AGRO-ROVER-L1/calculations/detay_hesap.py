"""Bacak tahriki ve baglanti hesaplari -> calculations/detay_hesap_sonuc.md. Calistir: python calculations/detay_hesap.py"""
import sys,math,pathlib,json
K=pathlib.Path(__file__).resolve().parent; sys.path.insert(0,str(K.parent/'cad'))
from parametreler import *; import bacak_detay as B
oz=json.loads((K.parent/'cad/ozet_iz900.json').read_text()); xy=sum(q['kg'] for q in oz['parcalar'] if q['ad'][:2]=='19'); M=oz['kutle_kg']-xy+50; W=M*9.81
o=['# Bacak tahriki ve bağlantı hesapları (0.7)','','> `detay_hesap.py` üretir. Elle ön hesaptır; üretimden önce makine mühendisi denetlemelidir. Parça sınırları genel tablo değerleridir, üretici kataloğundan doğrulanmalı.','',f'Hesap ağırlığı {M:.0f} kg.','']
def t(b,r): o.extend(['| '+' | '.join(b)+' |','|'+'---|'*len(b)]+['| '+' | '.join(map(str,x))+' |' for x in r]+[''])
Tp=MOTOR_TEPE*ZINCIR*.95; Ts=MOTOR_NM*ZINCIR*.95; Tt=.55*W/2*TEK_CAP/2000; R=B.PD(B.Z2)/2000; n,C=B.bakla_boyu()
o+=['## Tork durumları','']; t(['Durum','Tekerlekte Nm','Zincir kuvveti N','08B-1 kopma payı (17,8 kN)'],[(a,f'{x:.0f}',f'{x/R:.0f}',f'{17800/(x/R):.1f}') for a,x in (('Sürekli',Ts),('Tutunma sınırı, yük iki tekerde',Tt),('Motor tepe',Tp))])
o+=[f'Eksen aralığı {B.C_:.2f} mm; {B.BAKLA} bakla için tam aralık {C:.2f} mm. Gergi yolu ±{B.KAYMA} mm: zincir uzamasını %{2*2*B.KAYMA/(B.BAKLA*B.P08)*100:.1f} karşılar (değişim sınırı genelde %2; sınırda zincir yenilenir).','','## Kamalar (8 × 7, DIN 6885)','']
d=25; f=lambda T,L,nk,h:2*T*1000/d/(h*L*nk)
rows=[]
for ad,L,nk,h,ak in (('Büyük dişli, 2 kama, C45',18,1.5,3.0,370),('Göbek, 1 kama, EN AW-6082-T6',48,1,3.0,250)):
    s=f(Tp,L,nk,h); rows.append((ad,f'{f(Ts,L,nk,h):.0f}',f'{s:.0f}',ak,f'{ak/s:.1f}'))
t(['Yer','Sürekli MPa','Motor tepe MPa','Akma MPa','Pay, tepe torkta'],rows); o+=[f'Dişlide tek kama yetmezdi (pay {370/f(Tp,18,1,3.0):.1f}); bu yüzden karşılıklı iki kama var (ikincisi yarım sayıldı).','']
kol=TEK_GEN/2+BACAK_BOSLUK+6; ar=BACAK_KAL+FREN_FL-12; Fz=W/4; Ro=Fz*(kol+ar)/ar
L10=(11.9e3/Ro)**3; vtek=OTONOM_HIZ/(math.pi*TEK_CAP/1000)*3600/1e6
pay=(B.ZX+17.5)/(43.5+17.5); Fk=Tp/R
o+=['## Rulmanlar','']; t(['Rulman','Yük','Sınır','Sonuç'],[('6005-2RS, dış',f'normal {Ro/1000:.1f} kN','C = 11,9 kN',f'L10 ≈ {L10:.0f} milyon devir ≈ {L10/vtek:,.0f} saat'.replace(',','.')),('6005-2RS, dış',f'2,5 kat {2.5*Ro/1000:.1f} kN','C0 = 6,55 kN',f'pay {6.55e3/2.5/Ro:.2f}'),('6005-2RS, dış',f'çapraz 5 kat {5*Ro/1000:.1f} kN','C0 = 6,55 kN',f'pay {6.55e3/5/Ro:.2f} (**aşılır**; sahip büyütmeyi istemedi, izlenecek)'),('6002, motor dişlisi dış desteği',f'motor tepe {pay*Fk/1000:.1f} kN','C0 = 2,85 kN',f'pay {2850/(pay*Fk):.2f}')])
o+=[f'Dış destek olmasa zincirin tepe kuvvetinin tamamı ({Fk:.0f} N) motorun kendi yatağına kol yapardı. Destekle motora {Fk*(1-pay):.0f} N kalır. RobStride radyal yük sınırı **üreticiden sorulmalı**.','','## Motor dişlisi cıvataları','']
Ft=9*8000*.12*.018; t(['Bağlantı','Taşıma','Gereken','Pay'],[('9 × M5 10.9, sürtünme 0,12, ön yük 8 kN',f'{Ft:.0f} Nm',f'{MOTOR_TEPE} Nm',f'{Ft/MOTOR_TEPE:.2f}'),('Kızak kaynağı, a4 çepeçevre',f'{5*Fz*(kol+BACAK_KAL-6)/(4*(2500+2500/3)):.0f} MPa','çapraz 5 kat yük',f'{100/(5*Fz*(kol+BACAK_KAL-6)/(4*(2500+2500/3))):.1f} (izin 100 MPa kabulüyle)')])
o+=['Üç adet Ø6 pim, cıvatalar gevşerse torku kesmeyle taşır.','','## Bacak dayanımı (bilgisayar analizi)','','`bacak_fem.py`; iz 1400 (en açık), kaynaklı gövde + kapak + kızak + aks tek parça kabul edildi. Rakamlar MPa; ilk değer bölgenin %99,9\'u, parantez en yüksek nokta.','']
SP=pathlib.Path('/tmp/claude-0/s/223073652202/scratchpad')
F=K/'bacak_fem_veri.json'
if (SP/'bf_7.json').exists(): F.write_text(json.dumps({k:json.loads((SP/f'bf_{k}.json').read_text()) for k in ('12','7')},ensure_ascii=False))
v=json.loads(F.read_text())
for k in ('12','7'):
    x=v[k]; o.append(f"**Ağ {k} mm, {x['eleman']} eleman**"); o.append(''); t(['Durum','Teker ucu yer değişimi mm','Kızak','Gövde ve kapak','Aks'],[(r[0],r[1],f'{r[2]} ({r[5]})',f'{r[3]} ({r[6]})',f'{r[4]} ({r[7]})') for r in x['satir']])
g=[max(float(r[i]) for r in v['7']['satir']) for i in (5,6,7)]
t(['Parça','En yüksek MPa','Akma MPa','Pay'],[('Kızak, S355',f'{g[0]:.0f}',355,f'{355/g[0]:.2f}'),('Gövde ve kapak, S355',f'{g[1]:.0f}',355,f'{355/g[1]:.2f}'),('Aks, 42CrMo4 ıslah',f'{g[2]:.0f}',650,f'{650/g[2]:.2f} (kama kanalı çentiği modelde yok; 2 kat alınırsa {325/g[2]:.1f})')])
o+=['Kızağın en yüksek değeri pim deliği kenarındadır. Gövdenin tepe noktası ağ sıklaştıkça büyüyor (keskin köşe); yaygın gerilme düşük kalıyor. Cıvata, kaynak dikişi, rulman boşluğu, burkulma ve yorulma bu modelde **yoktur**.','']
(K/'detay_hesap_sonuc.md').write_text('\n'.join(o)); print('\n'.join(o))
