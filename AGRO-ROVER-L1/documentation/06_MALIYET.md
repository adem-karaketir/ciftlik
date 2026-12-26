# Prototip maliyeti (tahmin)

> `calculations/maliyet.py` üretir. Kur: 1 $ = 51.6 TL, 1 € = 55.3 TL (25 Aralık 2026). İlan fiyatları arama sonuçlarındandır, "sayfadan okundu" yazmayanlar **doğrulanmadı**. Bağlantılar: belge 13. Yurt dışı alımda kargo, gümrük ve KDV için %35 varsayıldı.

## Fiyatı bulunanlar

| Kalem | Düşük (TL) | Yüksek (TL) | Dayanak |
|---|---|---|---|
| 4 teker motoru, RobStride 04 | 52.600 | 71.100 | üretici fiyatı 255 $; üst sınır gümrüklü |
| 4 park freni, Kendrion BFK458-12 | 71.400 | 158.500 | alt: 346 $ ABD ilanı, yalnız bobinli gövde (disk ve göbek ayrı); üst: bir boy büyüğünün ilanı |
| Batarya, 48 V 50 Ah LiFePO4 | 33.500 | 42.900 | iki satıcının sayfasından okundu; kutuya sığıyor (0.10) |
| Görüntü bilgisayarı, Jetson Orin Nano Super | 31.500 | 43.200 | alt sınır satıcı sayfasından okundu |
| Ota bakan kamera, OAK-D SR | 17.000 | 22.900 | 329 $, eski ilan |
| RTK konum, yön ölçen kit | 22.900 | 30.900 | 414 €; ilanda stokta yok |
| 4 teker, 4.00-8 çapa makinesi takımı | 5.500 | 8.000 | 2 takım; alt sınır satıcı sayfasından okundu |
| Sigma profil, 6 m 40×40 + 2 m 20×40 | 5.300 | 7.600 | Türkiye ilanları |
| 2 kaldırıcı, 24 V 150 mm | 15.600 | 15.600 | satıcı sayfasından okundu, stokta yok; 0.8 düzeltme: çizimde iki tane var, önce bir sayılmıştı |
| X-Y rayları, 3 adet MGN12 | 3.400 | 3.400 | 400 mm, satıcı sayfasından okundu, stokta yok |
| 3 güvenlik rölesi (SR1, SR2, SE) | 20.900 | 73.500 | Pilz ilanları; 0.8 şemasına göre üç adet |
| **Ara toplam** | **279.600** | **477.600** | |

## Fiyatı bulunamayanlar (kaba tahmin, dayanağı yok)

| Kalem | Düşük (TL) | Yüksek (TL) |
|---|---|---|
| Çelik parçalar, kesim-büküm-kaynak-boya (yaklaşık 102 kg) | 30.000 | 54.000 |
| Talaşlı işler: aks, göbek, motor dişlisi, rulman yuvaları, alüminyum levhalar (0.6: arttı) | 35.000 | 70.000 |
| Çapa ünitesi: çatı, 5 ayak, bıçak, kelepçe | 12.000 | 25.000 |
| Zincir, dişli, rulman, cıvata, köşe bağlantısı | 12.000 | 20.000 |
| Kontaktör, sigorta, şalter, DC-DC, acil stop, kablo | 30.000 | 60.000 |
| Kablolu el kumandası, üç konumlu düğmeli (0.8) | 8.000 | 20.000 |
| Fren direnci modülü (0.8) | 3.000 | 8.000 |
| Şarj cihazı | 8.000 | 15.000 |
| Çarpma tamponları, iki kanallı şerit | 15.000 | 30.000 |
| Gövde, çamurluk, koruyucu levhalar | 8.000 | 20.000 |
| Elektronik kutusu kızağı, ön kapı menteşe ve mandalı, filtre, fan (0.15) | 3.000 | 9.000 |
| Ön kapı güvenlik anahtarı, iki kontaklı (0.16) | 2.000 | 7.000 |
| X-Y motorları, sürücüler, Z ekseni, kontrol kartı | 17.000 | 32.000 |
| Raspberry Pi 5 (1 GB – 8 GB), 4G | 6.000 | 18.000 |
| Montaj ve kablolama işçiliği | 30.000 | 60.000 |
| **Ara toplam** | **219.000** | **448.000** |
| Beklenmeyen gider, %15 | 74.800 | 138.800 |

## Toplam: yaklaşık 573.400 – 1.064.400 TL

**Dahil değil:** işlem (lazer) modülü, yazılım geliştirme, mühendis kontrolü, belgelendirme (CE), saha denemesi, yedek bataryalar (tam gün çapa için gerekir). Lidar, ön kamera ve 100 Ah batarya 0.7'de çıkarıldı.

## Ne zaman, ne kadar? (%15 pay dahil)

| Aşama | Düşük (TL) | Yüksek (TL) |
|---|---|---|
| **1. Yürüyen araç** (kablolu el kumandalı) | 454.000 | 883.400 |
| 2. Çapa ünitesi | 13.800 | 28.700 |
| 3. Görme ve X-Y: Jetson, kamera, RTK, X-Y | 105.600 | 152.300 |

## Lazer aşaması (0.14)

| Kalem | Düşük (TL) | Yüksek (TL) | Dayanak |
|---|---|---|---|
| L&A lazer modülü | 1.290.000 | 1.741.500 | 25.000 $, üreticinin sayfasından okundu; Türkiye satışı ve gümrük sorulmalı |
| Bitki tanıma modeli, bir ürün için | 129.000 | 129.000 | 2.500 $, aynı sayfa |
| İkinci batarya, 48 V 50 Ah | 33.500 | 42.900 | satıcı sayfaları |
| Sıvı soğutucu, 500 W | 30.000 | 90.000 | tahmin |
| Işık muhafazası, etek, fırça conta, zemin anahtarları | 15.000 | 40.000 | tahmin |
| Lazer güvenlik rölesi (SL) | 7.000 | 24.500 | ana araçtaki rölelerin ilan aralığı |
| Kontak çoğaltma, 2 adet | 10.000 | 30.000 | tahmin |
| 2 kontaktör, şalter, sigortalar, IP65 kutu, kablo | 15.000 | 35.000 | tahmin |
| Kodlu algılayıcı, kapak anahtarı, anahtarlı şalter, kurma düğmesi, lambalar | 8.000 | 20.000 | tahmin |
| Lazer kutusu tepsisi, dikme ve kirişleri (0.17), lamba ayakları, ortak şarj kapağı | 5.000 | 12.000 | tahmin |
| Su akış anahtarı, duman algılayıcı, ek giriş modülü | 3.000 | 8.000 | tahmin |
| **%15 payla toplam** | **1.777.300** | **2.498.900** | |

Yürüyen araç + lazer: **2.231.200 – 3.382.300 TL**. Lazer güvenlik uzmanı, sınıflandırma ölçümü ve belgelendirme **dahil değil**, fiyatı bilinmiyor. Modül kendi kamerasını ve bilgisayarını taşıdığından bu yolda bizim Jetson, OAK-D ve X-Y ünitesi gerekmeyebilir. 0.13: güvenlik hattı şemaya göre kalemlere ayrıldı; önceki tahmin (15–40 bin TL) düşüktü.
