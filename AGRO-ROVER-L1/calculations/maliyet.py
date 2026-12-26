"""Prototip maliyet dokumu -> documentation/06_MALIYET.md. Fiyatlar arama sonuclarindan (25 Aralik 2026); satici sayfasinda dogrulanmadi."""
import pathlib,json
CEL=sum(q["kg"] for q in json.loads((pathlib.Path(__file__).parents[1]/"cad/ozet_iz900.json").read_text())["parcalar"] if q["tur"]=="uretim" and q["malzeme"]=="celik")
USD,EUR,ITH=51.6,55.3,1.35   # serbest piyasa kuru; ITH: yurt disi alimda kargo+gumruk+KDV icin VARSAYIM
B=[ # ad, dusuk, yuksek, dayanak
('4 teker motoru, RobStride 04',4*255*USD,4*255*USD*ITH,'üretici fiyatı 255 $; üst sınır gümrüklü'),
('4 park freni, Kendrion BFK458-12',4*346*USD,4*768*USD,'alt: 346 $ ABD ilanı, yalnız bobinli gövde (disk ve göbek ayrı); üst: bir boy büyüğünün ilanı'),
('Batarya, 48 V 50 Ah LiFePO4',33500,42948,'iki satıcının sayfasından okundu; kutuya sığıyor (0.10)'),
('Görüntü bilgisayarı, Jetson Orin Nano Super',31548,43200,'alt sınır satıcı sayfasından okundu'),
('Ota bakan kamera, OAK-D SR',329*USD,329*USD*ITH,'329 $, eski ilan'),
('RTK konum, yön ölçen kit',414*EUR,414*EUR*ITH,'414 €; ilanda stokta yok'),
('4 teker, 4.00-8 çapa makinesi takımı',2*2749,2*3999,'2 takım; alt sınır satıcı sayfasından okundu'),
('Sigma profil, 6 m 40×40 + 2 m 20×40',6*785.4+2*270,6*953+2*918,'Türkiye ilanları'),
('2 kaldırıcı, 24 V 150 mm',2*7800,2*7800,'satıcı sayfasından okundu, stokta yok; 0.8 düzeltme: çizimde iki tane var, önce bir sayılmıştı'),
('X-Y rayları, 3 adet MGN12',3*1134,3*1134,'400 mm, satıcı sayfasından okundu, stokta yok'),
('3 güvenlik rölesi (SR1, SR2, SE)',3*6955,3*24500,'Pilz ilanları; 0.8 şemasına göre üç adet')]
T=[('Çelik parçalar, kesim-büküm-kaynak-boya (yaklaşık %d kg)'%CEL+'',30000,54000),('Talaşlı işler: aks, göbek, motor dişlisi, rulman yuvaları, alüminyum levhalar (0.6: arttı)',35000,70000),('Çapa ünitesi: çatı, 5 ayak, bıçak, kelepçe',12000,25000),
('Zincir, dişli, rulman, cıvata, köşe bağlantısı',12000,20000),('Kontaktör, sigorta, şalter, DC-DC, acil stop, kablo',30000,60000),('Kablolu el kumandası, üç konumlu düğmeli (0.8)',8000,20000),('Fren direnci modülü (0.8)',3000,8000),
('Şarj cihazı',8000,15000),('Çarpma tamponları, iki kanallı şerit',15000,30000),('Gövde, çamurluk, koruyucu levhalar',8000,20000),('Elektronik kutusu kızağı, ön kapı menteşe ve mandalı, filtre, fan (0.15)',3000,9000),('Ön kapı güvenlik anahtarı, iki kontaklı (0.16)',2000,7000),
('X-Y motorları, sürücüler, Z ekseni, kontrol kartı',17000,32000),('Raspberry Pi 5 (1 GB – 8 GB), 4G',6000,18000),('Montaj ve kablolama işçiliği',30000,60000)]
SONRA=('Görüntü bilgisayarı','Ota bakan','RTK','X-Y rayları','X-Y motorları')   # gorme asamasinda alinir
CAPA_='Çapa ünitesi'
def asama():
    "(yuruyen arac, capa, gorme ve X-Y) dusuk/yuksek, %15 payla"
    c=[[0,0],[0,0],[0,0]]
    for q in B+T:
        k=2 if q[0].startswith(SONRA) else 1 if q[0].startswith(CAPA_) else 0
        for n in (0,1): c[k][n]+=1.15*q[1+n]
    return c
f=lambda x:f'{round(x/100)*100:,}'.replace(',','.')
a=[sum(r[i] for r in B) for i in (1,2)]; b=[sum(r[i] for r in T) for i in (1,2)]; pay=[.15*(x+y) for x,y in zip(a,b)]; t=[sum(x) for x in zip(a,b,pay)]
o=['# Prototip maliyeti (tahmin)','',f'> `calculations/maliyet.py` üretir. Kur: 1 $ = {USD} TL, 1 € = {EUR} TL (25 Aralık 2026). İlan fiyatları arama sonuçlarındandır, "sayfadan okundu" yazmayanlar **doğrulanmadı**. Bağlantılar: belge 13. Yurt dışı alımda kargo, gümrük ve KDV için %35 varsayıldı.','','## Fiyatı bulunanlar','','| Kalem | Düşük (TL) | Yüksek (TL) | Dayanak |','|---|---|---|---|']
o+=[f'| {n} | {f(x)} | {f(y)} | {d} |' for n,x,y,d in B]+[f'| **Ara toplam** | **{f(a[0])}** | **{f(a[1])}** | |','','## Fiyatı bulunamayanlar (kaba tahmin, dayanağı yok)','','| Kalem | Düşük (TL) | Yüksek (TL) |','|---|---|---|']
o+=[f'| {n} | {f(x)} | {f(y)} |' for n,x,y in T]+[f'| **Ara toplam** | **{f(b[0])}** | **{f(b[1])}** |',f'| Beklenmeyen gider, %15 | {f(pay[0])} | {f(pay[1])} |','',f'## Toplam: yaklaşık {f(t[0])} – {f(t[1])} TL','','**Dahil değil:** işlem (lazer) modülü, yazılım geliştirme, mühendis kontrolü, belgelendirme (CE), saha denemesi, yedek bataryalar (tam gün çapa için gerekir). Lidar, ön kamera ve 100 Ah batarya 0.7\'de çıkarıldı.']
A_=asama(); o+=['','## Ne zaman, ne kadar? (%15 pay dahil)','','| Aşama | Düşük (TL) | Yüksek (TL) |','|---|---|---|']+[f'| {n} | {f(x)} | {f(y)} |' for n,(x,y) in zip(('**1. Yürüyen araç** (kablolu el kumandalı)','2. Çapa ünitesi','3. Görme ve X-Y: Jetson, kamera, RTK, X-Y'),A_)]
# 0.12: lazer asamasi; ana toplama ve is modeline KATILMAZ
LZ=[('L&A lazer modülü',25000*USD,25000*USD*ITH,'25.000 $, üreticinin sayfasından okundu; Türkiye satışı ve gümrük sorulmalı'),('Bitki tanıma modeli, bir ürün için',2500*USD,2500*USD,'2.500 $, aynı sayfa'),
('İkinci batarya, 48 V 50 Ah',33500,42948,'satıcı sayfaları'),('Sıvı soğutucu, 500 W',30000,90000,'tahmin'),('Işık muhafazası, etek, fırça conta, zemin anahtarları',15000,40000,'tahmin'),('Lazer güvenlik rölesi (SL)',6955,24500,'ana araçtaki rölelerin ilan aralığı'),('Kontak çoğaltma, 2 adet',10000,30000,'tahmin'),('2 kontaktör, şalter, sigortalar, IP65 kutu, kablo',15000,35000,'tahmin'),('Kodlu algılayıcı, kapak anahtarı, anahtarlı şalter, kurma düğmesi, lambalar',8000,20000,'tahmin'),('Lazer kutusu tepsisi, dikme ve kirişleri (0.17), lamba ayakları, ortak şarj kapağı',5000,12000,'tahmin'),('Su akış anahtarı, duman algılayıcı, ek giriş modülü',3000,8000,'tahmin')]
lz=[1.15*sum(q[i] for q in LZ) for i in (1,2)]
o+=['','## Lazer aşaması (0.14)','','| Kalem | Düşük (TL) | Yüksek (TL) | Dayanak |','|---|---|---|---|']+[f'| {n} | {f(x)} | {f(y)} | {d} |' for n,x,y,d in LZ]+[f'| **%15 payla toplam** | **{f(lz[0])}** | **{f(lz[1])}** | |','',f'Yürüyen araç + lazer: **{f(A_[0][0]+lz[0])} – {f(A_[0][1]+lz[1])} TL**. Lazer güvenlik uzmanı, sınıflandırma ölçümü ve belgelendirme **dahil değil**, fiyatı bilinmiyor. Modül kendi kamerasını ve bilgisayarını taşıdığından bu yolda bizim Jetson, OAK-D ve X-Y ünitesi gerekmeyebilir. 0.13: güvenlik hattı şemaya göre kalemlere ayrıldı; önceki tahmin (15–40 bin TL) düşüktü.']
if __name__=='__main__': (pathlib.Path(__file__).parents[1]/'documentation/06_MALIYET.md').write_text('\n'.join(o)+'\n'); print('\n'.join(o))
