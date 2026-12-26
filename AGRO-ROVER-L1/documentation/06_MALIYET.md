# Prototip maliyeti (tahmin)

> `calculations/maliyet.py` üretir. Kur: 1 $ = 51.6 TL, 1 € = 55.3 TL (25 Aralık 2026). İlan fiyatları arama sonuçlarındandır, **satıcı sayfasında doğrulanmadı**. Yurt dışı alımda kargo, gümrük ve KDV için %35 varsayıldı.

## Fiyatı bulunanlar

| Kalem | Düşük (TL) | Yüksek (TL) | Dayanak |
|---|---|---|---|
| 4 teker motoru, RobStride 04 | 52.600 | 71.100 | üretici fiyatı 255 $; üst sınır gümrüklü |
| 4 park freni, Kendrion BFK458-12 | 83.400 | 158.500 | bu boy için fiyat bulunamadı; bir boy büyüğünün (14) ABD ilan fiyatları yazıldı, üst sınırdır |
| Batarya, 48 V 50 Ah LiFePO4 | 25.500 | 45.000 | 50 Ah ilanı bulunamadı: 100 Ah ilanının (51–65 bin TL) yarısı – yaklaşık %70'i varsayıldı |
| Görüntü bilgisayarı, Jetson Orin Nano Super | 30.200 | 43.200 | Türkiye ilanları |
| Ota bakan kamera, OAK-D SR | 17.000 | 22.900 | 329 $, eski ilan |
| RTK konum, yön ölçen kit | 22.900 | 30.900 | 414 €; ilanda stokta yok |
| 4 teker, 4.00-8 çapa makinesi takımı | 6.000 | 8.000 | 2 takım; Türkiye ilanları |
| Sigma profil, 6 m 40×40 + 2 m 20×40 | 5.200 | 6.800 | Türkiye ilanları |
| 2 kaldırıcı, 24 V 150 mm | 12.400 | 12.400 | ilanda stokta yok; 0.8 düzeltme: çizimde iki tane var, önce bir sayılmıştı |
| X-Y rayları, 3 adet MGN12 | 3.100 | 3.100 | 400 mm ilanı |
| 3 güvenlik rölesi (SR1, SR2, SE) | 20.900 | 73.500 | Pilz ilanları; 0.8 şemasına göre üç adet |
| **Ara toplam** | **279.200** | **475.400** | |

## Fiyatı bulunamayanlar (kaba tahmin, dayanağı yok)

| Kalem | Düşük (TL) | Yüksek (TL) |
|---|---|---|
| Çelik parçalar, kesim-büküm-kaynak-boya (yaklaşık 98 kg) | 30.000 | 54.000 |
| Talaşlı işler: aks, göbek, motor dişlisi, rulman yuvaları, alüminyum levhalar (0.6: arttı) | 35.000 | 70.000 |
| Çapa ünitesi: çatı, 5 ayak, bıçak, kelepçe | 12.000 | 25.000 |
| Zincir, dişli, rulman, cıvata, köşe bağlantısı | 12.000 | 20.000 |
| Kontaktör, sigorta, şalter, DC-DC, acil stop, kablo | 30.000 | 60.000 |
| Kablolu el kumandası, üç konumlu düğmeli (0.8) | 8.000 | 20.000 |
| Fren direnci modülü (0.8) | 3.000 | 8.000 |
| Şarj cihazı | 8.000 | 15.000 |
| Çarpma tamponları, iki kanallı şerit | 15.000 | 30.000 |
| Gövde, çamurluk, koruyucu levhalar | 8.000 | 20.000 |
| X-Y motorları, sürücüler, Z ekseni, kontrol kartı | 17.000 | 32.000 |
| Raspberry Pi, 4G | 5.000 | 8.000 |
| Montaj ve kablolama işçiliği | 30.000 | 60.000 |
| **Ara toplam** | **213.000** | **422.000** |
| Beklenmeyen gider, %15 | 73.800 | 134.600 |

## Toplam: yaklaşık 566.100 – 1.032.000 TL

**Dahil değil:** işlem (lazer) modülü, yazılım geliştirme, mühendis kontrolü, belgelendirme (CE), saha denemesi, yedek bataryalar (tam gün çapa için gerekir). Lidar, ön kamera ve 100 Ah batarya 0.7'de çıkarıldı.

## Ne zaman, ne kadar? (%15 pay dahil)

| Aşama | Düşük (TL) | Yüksek (TL) |
|---|---|---|
| **1. Yürüyen araç** (kablolu el kumandalı) | 448.600 | 851.300 |
| 2. Çapa ünitesi | 13.800 | 28.700 |
| 3. Görme ve X-Y: Jetson, kamera, RTK, X-Y | 103.700 | 152.000 |
