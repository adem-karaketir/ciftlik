# Prototip maliyeti (tahmin)

> `calculations/maliyet.py` üretir. Kur: 1 $ = 51.6 TL, 1 € = 55.3 TL (25 Aralık 2026). İlan fiyatları arama sonuçlarındandır, **satıcı sayfasında doğrulanmadı**. Yurt dışı alımda kargo, gümrük ve KDV için %35 varsayıldı.

## Fiyatı bulunanlar

| Kalem | Düşük (TL) | Yüksek (TL) | Dayanak |
|---|---|---|---|
| 4 teker motoru, RobStride 04 | 52.600 | 71.100 | üretici fiyatı 255 $; üst sınır gümrüklü |
| 4 park freni, Kendrion BFK458-14 | 83.400 | 158.500 | ABD ilanları 404–768 $; Türkiye teklifi alınmalı |
| Batarya, 48 V 100 Ah LiFePO4 | 51.000 | 65.000 | Türkiye ilanları; 15 hücreli sürümü ayrıca sorulmalı |
| Görüntü bilgisayarı, Jetson Orin Nano Super | 30.200 | 43.200 | Türkiye ilanları |
| 2 kamera, OAK-D Pro W + OAK-D SR | 44.300 | 59.800 | 529 $ + 329 $ (ikincisi eski ilan) |
| Lidar, RPLIDAR S2 | 17.500 | 28.300 | ilanlar |
| RTK konum, yön ölçen kit | 22.900 | 30.900 | 414 €; ilanda stokta yok |
| 4 teker, 4.00-8 çapa makinesi takımı | 6.000 | 8.000 | 2 takım; Türkiye ilanları |
| Sigma profil, 6 m 40×40 + 2 m 20×40 | 5.200 | 6.800 | Türkiye ilanları |
| Kaldırıcı, 24 V 150 mm | 6.200 | 6.200 | ilanda stokta yok |
| X-Y rayları, 3 adet MGN12 | 3.100 | 3.100 | 400 mm ilanı |
| Güvenlik rölesi | 7.000 | 24.500 | Pilz ilanları |
| **Ara toplam** | **329.500** | **505.300** | |

## Fiyatı bulunamayanlar (kaba tahmin, dayanağı yok)

| Kalem | Düşük (TL) | Yüksek (TL) |
|---|---|---|
| Çelik parçalar, kesim-büküm-kaynak-boya (yaklaşık 105 kg) | 30.000 | 54.000 |
| Talaşlı işler: aks, göbek, motor dişlisi, rulman yuvaları, alüminyum levhalar (0.6: arttı) | 35.000 | 70.000 |
| Çapa ünitesi: çatı, 5 ayak, bıçak, kelepçe | 12.000 | 25.000 |
| Zincir, dişli, rulman, cıvata, köşe bağlantısı | 12.000 | 20.000 |
| Kontaktör, sigorta, şalter, DC-DC, acil stop, kablo | 25.000 | 45.000 |
| Şarj cihazı | 8.000 | 15.000 |
| Çarpma tamponları (güvenlik kenarı) | 10.000 | 20.000 |
| Gövde, çamurluk, koruyucu levhalar | 8.000 | 20.000 |
| X-Y motorları, sürücüler, Z ekseni, kontrol kartı, Raspberry Pi, 4G | 22.000 | 40.000 |
| Montaj ve kablolama işçiliği | 30.000 | 60.000 |
| **Ara toplam** | **192.000** | **369.000** |
| Beklenmeyen gider, %15 | 78.200 | 131.200 |

## Toplam: yaklaşık 599.700 – 1.005.500 TL

**Dahil değil:** işlem (lazer) modülü, yazılım geliştirme, mühendis kontrolü, belgelendirme (CE), saha denemesi, ikinci batarya (51–65 bin TL; tam gün çapa için gerekir).
