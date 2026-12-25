"""Prototip maliyet dokumu -> documentation/06_MALIYET.md. Fiyatlar arama sonuclarindan (25 Aralik 2026); satici sayfasinda dogrulanmadi."""
import pathlib,json
CEL=sum(q["kg"] for q in json.loads((pathlib.Path(__file__).parents[1]/"cad/ozet_iz900.json").read_text())["parcalar"] if q["tur"]=="uretim" and q["malzeme"]=="celik")
USD,EUR,ITH=51.6,55.3,1.35   # serbest piyasa kuru; ITH: yurt disi alimda kargo+gumruk+KDV icin VARSAYIM
B=[ # ad, dusuk, yuksek, dayanak
('4 teker motoru, RobStride 04',4*255*USD,4*255*USD*ITH,'üretici fiyatı 255 $; üst sınır gümrüklü'),
('4 park freni, Kendrion BFK458-14',4*404*USD,4*768*USD,'ABD ilanları 404–768 $; Türkiye teklifi alınmalı'),
('Batarya, 48 V 100 Ah LiFePO4',51000,65000,'Türkiye ilanları; 15 hücreli sürümü ayrıca sorulmalı'),
('Görüntü bilgisayarı, Jetson Orin Nano Super',30200,43200,'Türkiye ilanları'),
('2 kamera, OAK-D Pro W + OAK-D SR',(529+329)*USD,(529+329)*USD*ITH,'529 $ + 329 $ (ikincisi eski ilan)'),
('Lidar, RPLIDAR S2',340*USD,549*USD,'ilanlar'),
('RTK konum, yön ölçen kit',414*EUR,414*EUR*ITH,'414 €; ilanda stokta yok'),
('4 teker, 4.00-8 çapa makinesi takımı',2*2999,2*3999,'2 takım; Türkiye ilanları'),
('Sigma profil, 6 m 40×40 + 2 m 20×40',6*785+2*270,6*953+2*519,'Türkiye ilanları'),
('Kaldırıcı, 24 V 150 mm',6210,6210,'ilanda stokta yok'),
('X-Y rayları, 3 adet MGN12',3*1037,3*1037,'400 mm ilanı'),
('Güvenlik rölesi',6955,24500,'Pilz ilanları')]
T=[('Çelik parçalar, kesim-büküm-kaynak-boya (yaklaşık %d kg)'%CEL+'',30000,54000),('Talaşlı işler: aks, göbek, motor dişlisi, rulman yuvaları, alüminyum levhalar (0.6: arttı)',35000,70000),('Çapa ünitesi: çatı, 5 ayak, bıçak, kelepçe',12000,25000),
('Zincir, dişli, rulman, cıvata, köşe bağlantısı',12000,20000),('Kontaktör, sigorta, şalter, DC-DC, acil stop, kablo',25000,45000),
('Şarj cihazı',8000,15000),('Çarpma tamponları (güvenlik kenarı)',10000,20000),('Gövde, çamurluk, koruyucu levhalar',8000,20000),
('X-Y motorları, sürücüler, Z ekseni, kontrol kartı, Raspberry Pi, 4G',22000,40000),('Montaj ve kablolama işçiliği',30000,60000)]
f=lambda x:f'{round(x/100)*100:,}'.replace(',','.')
a=[sum(r[i] for r in B) for i in (1,2)]; b=[sum(r[i] for r in T) for i in (1,2)]; pay=[.15*(x+y) for x,y in zip(a,b)]; t=[sum(x) for x in zip(a,b,pay)]
o=['# Prototip maliyeti (tahmin)','',f'> `calculations/maliyet.py` üretir. Kur: 1 $ = {USD} TL, 1 € = {EUR} TL (25 Aralık 2026). İlan fiyatları arama sonuçlarındandır, **satıcı sayfasında doğrulanmadı**. Yurt dışı alımda kargo, gümrük ve KDV için %35 varsayıldı.','','## Fiyatı bulunanlar','','| Kalem | Düşük (TL) | Yüksek (TL) | Dayanak |','|---|---|---|---|']
o+=[f'| {n} | {f(x)} | {f(y)} | {d} |' for n,x,y,d in B]+[f'| **Ara toplam** | **{f(a[0])}** | **{f(a[1])}** | |','','## Fiyatı bulunamayanlar (kaba tahmin, dayanağı yok)','','| Kalem | Düşük (TL) | Yüksek (TL) |','|---|---|---|']
o+=[f'| {n} | {f(x)} | {f(y)} |' for n,x,y in T]+[f'| **Ara toplam** | **{f(b[0])}** | **{f(b[1])}** |',f'| Beklenmeyen gider, %15 | {f(pay[0])} | {f(pay[1])} |','',f'## Toplam: yaklaşık {f(t[0])} – {f(t[1])} TL','','**Dahil değil:** işlem (lazer) modülü, yazılım geliştirme, mühendis kontrolü, belgelendirme (CE), saha denemesi, ikinci batarya (51–65 bin TL; tam gün çapa için gerekir).']
if __name__=='__main__': (pathlib.Path(__file__).parents[1]/'documentation/06_MALIYET.md').write_text('\n'.join(o)+'\n'); print('\n'.join(o))
