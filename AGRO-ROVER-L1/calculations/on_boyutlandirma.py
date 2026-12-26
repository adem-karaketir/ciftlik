"""On boyutlandirma. Calistir: python calculations/on_boyutlandirma.py  -> on_boyutlandirma_sonuc.md"""
import sys, math, pathlib
K=pathlib.Path(__file__).resolve().parent; sys.path.insert(0,str(K.parent/'cad'))
from parametreler import *
g=9.81; out=[]; p=out.append
def tablo(b,r):
    p('| '+' | '.join(b)+' |'); p('|'+'---|'*len(b))
    for s in r: p('| '+' | '.join(map(str,s))+' |')
    p('')
# kutle butcesi: ad, kg, y(mm), z(mm). Kg'lar TAHMIN; CAD kutlesiyle guncellenir
# kutle: CAD ozetinden (hacim x yogunluk; satin alinanlar tahmin) + modellenmeyen parcalar
import json, collections
oz=json.loads((K.parent/'cad'/'ozet_iz900.json').read_text()); c=collections.defaultdict(float)
AD={'01':'Ana şase','02':'Teleskopik kiriş ve kızaklar','03':'Bacak kutuları, motor ve redüktörler','04':'Aks, göbek, jant, lastik','05':'Salınım yatağı','06':'Batarya ve kutusu','07':'Elektronik ve kutusu','11':'Modül yuvası, kaldırma','18':'Hızlı bağlantı plakası','12':'Gövde','15':'Gövde','17':'Gövde'}
for q in oz['parcalar']:
    if q['ad'][:2]=='19': continue
    c[ AD.get(q['ad'][:2],'Sensör, tampon, acil durdurma, diğer')]+=q['kg']
xy=sum(q['kg'] for q in oz['parcalar'] if q['ad'][:2]=='19'); c['İşlem modülü payı (hesap güvenli tarafta 40 kg)']=40
EK=10; kutle=[(k,round(v,1)) for k,v in c.items()]+[('Kablo, cıvata, gres, küçük parça (modellenmedi)',EK)]
M=round(oz['kutle_kg']-xy+40+EK); ycg,zcg=oz['agirlik_merkezi'][1:]; Mb=M-40; W=M*g
p('# Ön boyutlandırma sonuçları\n\n> `on_boyutlandirma.py` üretir; elle değiştirmeyin. Kütleler ve toprak katsayıları **varsayımdır** (bkz. `documentation/VARSAYIMLAR.md`).\n')
p('## 1. Kütle bütçesi ve ağırlık merkezi\n')
tablo(['Grup','kg'],kutle+[('**Toplam, modüllü**',f'**{M}**'),('Modülsüz',Mb)])
p(f'Ağırlık merkezi (CAD): orta noktadan {ycg} mm arkada, yerden {zcg} mm yüksekte; ünite çalışma konumunda.\n\nX-Y ünitesinin CAD ağırlığı: {xy:.1f} kg (40 kg payın içinde).\n')
# devrilme
r=TEK_CAP/2/1000; h=zcg/1000; L=DINGIL/1000
def yan(iz): return math.degrees(math.atan(iz/2000/h))
def ucnokta(iz): # on dingil serbest: destek ucgeni on pim - arka tekerlekler; pim yuksekligi hesaba katilir
    f=(DINGIL/2+ycg)/DINGIL; pz=(KIRIS_Z+KIRIS+19)/1000*(1-f)
    return math.degrees(math.atan(iz/2000*f/(h-pz)))
p('## 2. Devrilme (statik)\n\nFormül: θ = atan(yarım iz / ağırlık merkezi yüksekliği). Ön dingil salınırken destek üçgendir; stoba (±6°) dayandıktan sonra dört tekerlek çalışır.\n')
tablo(['İz (mm)','Üç nokta sınırı (°)','Dört tekerlek sınırı (°)'],[(i,f'{ucnokta(i):.1f}',f'{yan(i):.1f}') for i in (900,1400)])
yok=math.degrees(math.atan((DINGIL/2-ycg)/1000/h)); inis=math.degrees(math.atan((DINGIL/2+ycg)/1000/h))
p(f'Yokuş yukarı geriye devrilme: {yok:.1f}°. Yokuş aşağı öne devrilme: {inis:.1f}°. **İzin verilen çalışma eğimi önerisi: her yönde en çok 10° (%18)**; dinamik etki ve çukur payı bundan ayrılır.\n')
# yuvarlanma, cekis
p('## 3. Hareket direnci, tork ve motor\n\nF = m·g·(Crr·cosα + sinα); T = F·r/4; P = F·v/η, η = 0,68 (motor içi dişli 0,90 × zincir 0,95 × motor-sürücü 0,80; motor verimi varsayım).\n')
eta=.68; oran=ZINCIR; rows=[]
for ad,crr,e in (('Sert toprak, düz',.06,0),('İşlenmiş tarla, düz',.15,0),('İşlenmiş tarla, %15',.15,.15),('Gevşek kumlu, düz',.25,0),('Gevşek kumlu, %20',.25,.20),('İşlenmiş tarla, %30 (sınır)',.15,.30)):
    a=math.atan(e); F=W*(crr*math.cos(a)+math.sin(a)); rows.append((ad,crr,f'{F:.0f}',f'{F*r/4:.0f}',f'{F*.4/eta:.0f}',f'{F*4/3.6/eta:.0f}'))
tablo(['Durum','Crr','F (N)','Tekerlek başı tork (Nm)','P, 0,4 m/s (W)','P, 4 km/sa (W)'],rows)
cek=.55*W/4*r
p(f'Tutunma sınırı (μ = 0,55), eşit yükte tekerlek başına {cek:.0f} Nm; yük iki tekerleğe binerse {2*cek:.0f} Nm.\n')
Mz=.6*W*L/4; don=(Mz/.9/2+.15*W/4)*r; zk=.95
tablo(['RobStride 04 (üretici verisi)','Motorda (Nm)','Tekerlekte, zincir 15/30 (Nm)'],[('Sürekli, 345×345 mm soğutucu levhayla',MOTOR_NM,f'{MOTOR_NM*oran*zk:.0f}'),('Sürekli, 220×200 mm levhayla',35,f'{35*oran*zk:.0f}'),('Kısa süreli tepe',MOTOR_TEPE,f'{MOTOR_TEPE*oran*zk:.0f}')])
vmax=MOTOR_DEV/oran*2*math.pi/60*r*3.6
p(f'Yüksüz en yüksek hız {vmax:.1f} km/sa ({MOTOR_DEV} d/dk); sürekli tork değeri üreticide 50 d/dk\'da ({50/oran*2*math.pi/60*r*3.6:.1f} km/sa) ölçülmüş. 4 km/sa\'te kalan tork üretici eğrisinden ayrıca okunmalı. Yerinde dönüş direnci ≈ μ·W·L/4 = {Mz:.0f} Nm; 900 izde taraf başına {Mz/.9:.0f} N, tekerlek başına {don:.0f} Nm.\n\n**Karar:** 4 × RobStride 04, zincir 15/30. Yerinde dönüş ({don:.0f} Nm) büyük soğutucu levhayla ölçülen sürekli değerin (76 Nm) altında, küçük levhanınkinin (66 Nm) biraz üstündedir; tepe değerden çok uzaktır. Bacağın soğutucu levha yerine geçtiği **doğrulanmadı**; ısınma prototipte ölçülmeli.\n')
p(f'**Gerilim uyarısı:** motorun üst sınırı 60 V. 16 hücreli LiFePO4 batarya dolu iken 58,4 V\'tur; frenlemede geri basılan akım sınırı aşabilir. 15 hücreli batarya (dolu 54,8 V) veya fren direnci gerekir.\n')
# tekerlek capi
p('## 4. Tekerlek çapı ve zemin basıncı\n\nBasitleştirme: Crr ~ (batma/çap)^0,5; batma 25 mm.\n')
tablo(['Çap (mm)','Göreli Crr','Araç uzunluğu (mm)','4 km/sa devir (d/dk)'],[(d,f'{(25/d)**.5:.2f}',DINGIL+d,f'{4/3.6/(d/2000)*30/math.pi:.0f}') for d in (400,500,600)])
A=TEK_GEN*2*math.sqrt(TEK_CAP/2*2*25-625)/1e6
p(f'25 mm batmada temas alanı ≈ {A*1e4:.0f} cm²; ortalama basınç ≈ {W/4/A/1000:.0f} kPa. Traktör lastiğinde genellikle 80–160 kPa görülür.\n')
# fren
p('## 5. Frenleme\n')
v=5/3.6; sd=OTONOM_HIZ*.1+OTONOM_HIZ**2/4; p(f'**Otonom hız en çok {OTONOM_HIZ:g} m/s:** donanımsal tepki 0,1 s ve 2 m/s² ile durma ≈ {sd*1000:.0f} mm; tekerlek tamponunun ezilme payı {TAMPON_KAL*.7:.0f} mm (150 mm süngerin %70\'i). Daha hızlı gidiş yalnız operatör kumandayı basılı tutarken.\n')
p(f'5 km/sa, tepki 0,5 s, yavaşlama 1,5 m/s²: durma ≈ {v*.5+v*v/3:.2f} m; 0,5 m/s çalışmada ≈ {.5*.5+.25/3:.2f} m.\n')
tr=lambda e:W*math.sin(math.atan(e))*r/4
p(f'**Park freni (0.7, bir boy küçültüldü):** her tekerlek milinde Kendrion INTORQ BFK458-12, tutma freni torku {FREN_NM} Nm (çalışma freni 32 Nm; değerler 100 d/dk için, durağan tutmada üreticiye sorulmalı); enerji kesilince yay ile kapanır, 24 V ile açılır, elle açma kolu vardır. Zincir kopsa da tekerleği tutar.\n')
tablo(['Yokuş','Gereken, tekerlek başına (Nm)','Fren (Nm)','Güvenlik','Bir fren arızalıysa (3 fren)'],[(f'%{e*100:.0f}',f'{tr(e):.0f}',FREN_NM,f'{FREN_NM/tr(e):.2f}',f'{FREN_NM*3/4/tr(e):.2f}') for e in (.10,.18,.30)])
p(f'Acil duruşta fren yavaşlatması ≈ {4*FREN_NM/r/M:.1f} m/s² (tutunma yeterliyse); 5 km/sa\'te durma enerjisi {M*v*v/2:.0f} J, tek frenin sınırı 24 000 J. Tutma freni ayarı üreticiye göre daha sık ayar ister. Tasarım sınırı %18\'dir, **ilk saha sınırı %10**; bundan dik yerde takozsuz bırakılmaz.\n')
# aks ve rulman
kol=TEK_GEN/2+BACAK_BOSLUK; ar=BACAK_KAL+FREN_FL-12; Fz=W/4*2.5; Wa=math.pi*25**3/32; sg=Fz*(kol+6)/Wa; Rd=Fz*(kol+6+ar)/ar
p('### Aks ve rulman (4.00-8 lastikle)\n')
p(f'Tekerlek ortası dış rulmandan {kol+6:.0f} mm dışarıda, rulman aralığı {ar} mm. 2,5 kat dinamik yükte ({Fz:.0f} N) aks eğilmesi {sg:.0f} MPa; fren momentiyle eşdeğer {math.sqrt(sg**2+3*(FREN_NM*1000/(2*Wa))**2):.0f} MPa. Dış rulman tepkisi {Rd/1000:.1f} kN; SKF 6005 statik sınırı 6,55 kN (güvenlik {6.55/(Rd/1000):.2f}), normal yükte {Rd/2500:.1f} kN. **Karar:** aks 42CrMo4 ıslah (akma ≥ 650 MPa). Çapraz iki tekerlekte 5 kat yük rulman sınırını aşar ({2*Rd/1000:.1f} kN): sert darbede rulman izlenebilir, prototipte daha büyük rulman (6205/6305) denenmeli.\n')
# kizak
p('## 6. En zorlanan bağlantı: teleskopik kızak (iz 1400)\n')
I=(KIZAK**4-(KIZAK-2*KIZAK_ET)**4)/12-2*(PIM_CAP+.5)*KIZAK_ET*((KIZAK-KIZAK_ET)/2)**2;   # pim delikleri dusuldu
Z=I/(KIZAK/2); kol=IZ_MAX/2-KIRIS_BOY/2
for ad,k in (('Dört tekerlek yerde, 2,5 kat dinamik',2.5),('Çapraz iki tekerlek yerde, 2,5 kat dinamik',5)):
    F=W/4*k; s=F*kol/Z; d=F*kol**3/(3*210000*I); p(f'- {ad}: F = {F:.0f} N, σ = F·{kol:.0f}/W = {s:.0f} MPa, akmaya güvenlik: S235 {235/s:.1f}, S355 {355/s:.1f}, uç çökmesi {d:.1f} mm')
s=(W/4*2.5*kol/Z)
p(f'\n**Karar:** kızak S355 olacak; kesit {KIZAK}×{KIZAK}×{KIZAK_ET}, pim delikleri düşülerek hesaplandı.')
p(f'\nYorulma ön kontrolü: tekrarlı 1,5 kat yükte σ ≈ {s*1.5/2.5:.0f} MPa; kaynaksız kesit için FAT 100 düzeyinin altındadır, kaynaklı bölgede ayrıca doğrulanmalı. Bağlantı: her kızakta 2 × M12 8.8 pim; kol kuvvet çiftiyle pim başına kesme {W/4*5*(kol+150)/75/2/84.3:.0f} MPa, çift kesim (izin ≈ 320 MPa).\n')
# enerji
p('## 7. Enerji (0,4 m/s çalışma, işlenmiş tarla)\n')
Ph=W*.15*.4/eta; FR=4*FREN_W; FRa=FR/4      # 0.7: sade arac; fren tutma gucu ve onayli dusurulmus hali
yuk=[('Hareket (düz tarla)',round(Ph)),('Sürücü boşta kaybı',30),('Raspberry Pi, kumanda alıcısı, 4G',15),('STM32, güvenlik kontrolü, kontaktör',20),('Soğutma fanı',15),('DC-DC kaybı',20),(f'Park frenleri açık tutma (4 × {FREN_W} W)',FR)]
P0=sum(y[1] for y in yuk); tablo(['Yük (sade ilk araç)','W'],yuk+[('**Aletsiz toplam**',f'**{P0}**')])
p('Görme aşamasında eklenecek yük: Jetson 20 W, kamera ve aydınlatma 70 W, RTK ve haberleşme 15 W.\n')
CF=150*len(CAPA_AYAK); PC=CF*OTONOM_HIZ/eta; Pf=P0-FR+FRa     # capa cekis kuvveti VARSAYIM: ayak basina 150 N (25 mm derinlik)
r_=[]
for ah,kg in ((50,25),(100,43)):
    E=51.2*ah*.8; r_.append((f'{ah} Ah',kg,f'{E/1000:.1f}',*(f'{E/x:.1f}' for x in (P0,P0+PC,Pf,Pf+PC,Pf+500,Pf+1000))))
tablo(['Batarya','yaklaşık kg','Kullanılır kWh (%80)','Aletsiz, fren 160 W (sa)','Çapa, fren 160 W','Aletsiz, fren 40 W','Çapa, fren 40 W','Modül 500 W, fren 40 W','Modül 1000 W, fren 40 W'],r_)
p(f'**Fren iyileştirmesi (0.6):** fren açıldıktan sonra bobin gerilimi yarıya indirilirse güç dörtte bire düşer (4 × 40 → 4 × 10 W). Üretici sayfasında bu fren için "PWM ile sürülebilir" yazıyor; en düşük tutma değeri **Kendrion\'dan yazılı alınmalı**. O zamana kadar 160 W geçerlidir.\n')
Fc=W*.15+CF; p(f'**Çapa çekişi:** {len(CAPA_AYAK)} ayak × 150 N = {CF:.0f} N (varsayım; laboratuvar yayınlarında kaz ayağı için 213–263 N geçiyor, derinliği doğrulanmadı). Yuvarlanmayla birlikte {Fc:.0f} N, tekerlek başına {Fc*r/4:.0f} Nm (motor sürekli 76). Tutunma sınırı {.55*W:.0f} N, pay {.55*W/Fc:.2f}. Çapa gücü {PC:.0f} W: süreyi en çok bu belirler.\n')
p('Modül gücü üretici verisi değildir; yalnız duyarlılık senaryosudur. Üst yüzeye 200 W panel, İç Anadolu yazında günde yaklaşık 0,9–1,0 kWh verebilir (5,5 saat tepe güneş × 0,85): modülsüz çalışmaya destek olur, lazer yükünü tek başına taşımaz.\n')
# kapasite
p('## 8. Saha kapasitesi: neden lazer hızı belirler\n\nEn yüksek ot sayısı/s = optik güç / ot başına enerji. Araştırma verisi < 20 J/mm²; işlenen leke 5–20 mm² ise ot başına 100–400 J. Kayıp yok sayıldı, gerçek değer daha düşüktür. Şerit 0,46 m.\n')
q=[]
for P in (240,480):
    for E in (100,300):
        q.append((P,E,f'{P/E:.1f}')+tuple(f'{min(P/E/n,.46*.5)*3600:.0f}' for n in (5,20,80)))
tablo(['Optik güç (W)','J/ot','Ot/s','m²/sa, 5 ot/m²','m²/sa, 20 ot/m²','m²/sa, 80 ot/m²'],q)
p(f'**Düzeltme (0.6):** önceki sürüm mekanik üniteyi 0,5 m/s ile hesaplamıştı; güvenlik sınırı {OTONOM_HIZ} m/s olduğu için sayılar düşürüldü.\n\nİki sıralık çapa (45 cm ara, iş genişliği 0,90 m, {OTONOM_HIZ} m/s, %75 verim): **{.9*OTONOM_HIZ*.75*3600:.0f} m²/sa**. Sıra arasının %{2*(CAPA_SIRA-2*CAPA_KORUMA)/2/CAPA_SIRA*100:.0f}\'si işlenir; bitkinin iki yanında {CAPA_KORUMA} mm bırakılır.\n\n**Lazer için sonuç:** önce çapa, sonra lazer çalışırsa lazer yalnız {2*CAPA_KORUMA} mm\'lik sıra üstü şeridine bakar; {CAPA_SIRA} mm sırada alan üçte bire iner. Aynı lazerle ot sınırı üç kat rahatlar:\n')
q=[]
for PW,EJ in ((240,100),(240,300)):
    for n in (20,80): q.append((PW,EJ,n,f'{min(PW/EJ/n,.45*OTONOM_HIZ*.75)*3600:.0f}',f'{min(PW/EJ/(n/3),.45*OTONOM_HIZ*.75)*3600:.0f}'))
tablo(['Optik güç (W)','J/ot','ot/m²','Lazer her yere bakarsa (m²/sa)','Önce çapa, lazer yalnız sıra üstü (m²/sa)'],q)
# konsept puanlari
p('## 9. Konsept puanlaması (1 kötü – 5 iyi; ağırlık toplamı 100)\n')
kr=[('Üretim maliyeti',15,5,2,4),('Enerji tüketimi',10,4,4,4),('Toprak sıkıştırma',8,4,3,4),('Manevra kabiliyeti',10,3,5,3),('Bitkiye zarar verme riski',20,2,3,5),('Arazi kabiliyeti',10,3,4,4),('Bakım kolaylığı',9,5,2,4),('Ağırlık',8,5,2,3),('Seri üretilebilirlik',10,5,3,4)]
assert sum(k[1] for k in kr)==100
tot=[sum(k[1]*k[i] for k in kr)/5 for i in (2,3,4)]
tablo(['Ölçüt','Ağırlık','A: alçak, diferansiyel','B: yönlendirilebilir aks','C: portal'],kr+[('**Toplam / 100**','',*(f'**{t:.0f}**' for t in tot))])
for f in (10,30):
    d=[(k[0],k[1] if k[0]!='Bitkiye zarar verme riski' else f,*k[2:]) for k in kr]; s=sum(k[1] for k in d); p(f'- Bitkiye zarar ağırlığı {f} olursa: '+' / '.join(f'{n} {sum(k[1]*k[i] for k in d)/5/s*100:.0f}' for n,i in zip('ABC',(2,3,4))))
(K/'on_boyutlandirma_sonuc.md').write_text('\n'.join(out)+'\n'); print('\n'.join(out))
