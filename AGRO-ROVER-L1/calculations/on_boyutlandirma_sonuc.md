# Ön boyutlandırma sonuçları

> `on_boyutlandirma.py` üretir; elle değiştirmeyin. Kütleler ve toprak katsayıları **varsayımdır** (bkz. `documentation/VARSAYIMLAR.md`).

## 1. Kütle bütçesi ve ağırlık merkezi

| Grup | kg |
|---|---|
| Ana şase | 19.0 |
| Sensör, tampon, acil durdurma, diğer | 19.1 |
| Teleskopik kiriş ve kızaklar | 39.2 |
| Salınım yatağı | 2.4 |
| Bacak kutuları, motor ve redüktörler | 41.8 |
| Aks, göbek, jant, lastik | 34.2 |
| Gövde | 7.1 |
| Hızlı bağlantı plakası | 5.4 |
| Modül yuvası, kaldırma | 18.0 |
| Batarya ve kutusu | 50.0 |
| Elektronik ve kutusu | 12.7 |
| İşlem modülü payı (hesap güvenli tarafta 40 kg) | 40 |
| Zincir, dişli, rulman, kablo, cıvata (modellenmedi) | 16 |
| **Toplam, modüllü** | **305** |
| Modülsüz | 265 |

Ağırlık merkezi (CAD): orta noktadan 61 mm arkada, yerden 515 mm yüksekte; ünite çalışma konumunda.

X-Y ünitesinin CAD ağırlığı: 6.7 kg (40 kg payın içinde).

## 2. Devrilme (statik)

Formül: θ = atan(yarım iz / ağırlık merkezi yüksekliği). Ön dingil salınırken destek üçgendir; stoba (±6°) dayandıktan sonra dört tekerlek çalışır.

| İz (mm) | Üç nokta sınırı (°) | Dört tekerlek sınırı (°) |
|---|---|---|
| 900 | 42.6 | 41.1 |
| 1400 | 55.0 | 53.7 |

Yokuş yukarı geriye devrilme: 34.7°. Yokuş aşağı öne devrilme: 42.9°. **İzin verilen çalışma eğimi önerisi: her yönde en çok 10° (%18)**; dinamik etki ve çukur payı bundan ayrılır.

## 3. Hareket direnci, tork ve motor

F = m·g·(Crr·cosα + sinα); T = F·r/4; P = F·v/η, η = 0,68 (motor içi dişli 0,90 × zincir 0,95 × motor-sürücü 0,80; motor verimi varsayım).

| Durum | Crr | F (N) | Tekerlek başı tork (Nm) | P, 0,4 m/s (W) | P, 4 km/sa (W) |
|---|---|---|---|---|---|
| Sert toprak, düz | 0.06 | 180 | 11 | 106 | 293 |
| İşlenmiş tarla, düz | 0.15 | 449 | 28 | 264 | 733 |
| İşlenmiş tarla, %15 | 0.15 | 888 | 55 | 522 | 1450 |
| Gevşek kumlu, düz | 0.25 | 748 | 47 | 440 | 1222 |
| Gevşek kumlu, %20 | 0.25 | 1320 | 83 | 777 | 2157 |
| İşlenmiş tarla, %30 (sınır) | 0.15 | 1290 | 81 | 759 | 2107 |

Tutunma sınırı (μ = 0,55), eşit yükte tekerlek başına 103 Nm; yük iki tekerleğe binerse 206 Nm.

| RobStride 04 (üretici verisi) | Motorda (Nm) | Tekerlekte, zincir 14/28 (Nm) |
|---|---|---|
| Sürekli, 345×345 mm soğutucu levhayla | 40 | 76 |
| Sürekli, 220×200 mm levhayla | 35 | 66 |
| Kısa süreli tepe | 120 | 228 |

Yüksüz en yüksek hız 9.4 km/sa (200 d/dk); sürekli tork değeri üreticide 50 d/dk'da (2.4 km/sa) ölçülmüş. 4 km/sa'te kalan tork üretici eğrisinden ayrıca okunmalı. Yerinde dönüş direnci ≈ μ·W·L/4 = 375 Nm; 900 izde taraf başına 417 N, tekerlek başına 80 Nm.

**Karar (0.4):** 4 × RobStride 04, zincir 14/28. Yerinde dönüş (80 Nm) sürekli değerin çevresinde, tepe değerin çok altındadır: birkaç saniyelik dönüş karşılanır, uzun süre yerinde dönmek motoru ısıtır. Bacağın soğutucu levha yerine geçtiği **doğrulanmadı**; ısınma prototipte ölçülmeli.

**Gerilim uyarısı:** motorun üst sınırı 60 V. 16 hücreli LiFePO4 batarya dolu iken 58,4 V'tur; frenlemede geri basılan akım sınırı aşabilir. 15 hücreli batarya (dolu 54,8 V) veya fren direnci gerekir.

## 4. Tekerlek çapı ve zemin basıncı

Basitleştirme: Crr ~ (batma/çap)^0,5; batma 25 mm.

| Çap (mm) | Göreli Crr | Araç uzunluğu (mm) | 4 km/sa devir (d/dk) |
|---|---|---|---|
| 400 | 0.25 | 1236 | 53 |
| 500 | 0.22 | 1336 | 42 |
| 600 | 0.20 | 1436 | 35 |

25 mm batmada temas alanı ≈ 240 cm²; ortalama basınç ≈ 31 kPa. Traktör lastiğinde genellikle 80–160 kPa görülür.

## 5. Frenleme

**Otonom hız en çok 0.4 m/s:** donanımsal tepki 0,1 s ve 2 m/s² ile durma ≈ 80 mm; tekerlek tamponunun ezilme payı 105 mm (150 mm süngerin %70'i). Daha hızlı gidiş yalnız operatör kumandayı basılı tutarken.

5 km/sa, tepki 0,5 s, yavaşlama 1,5 m/s²: durma ≈ 1.34 m; 0,5 m/s çalışmada ≈ 0.33 m. Enerji kesilince de tutması için **yaylı park freni** gerekir: %30 yokuşta tekerlek başına 54 Nm (motor çıkışında 27 Nm). **RobStride 04 modelinde park freni yoktur; ayrı fren seçilmeli (açık iş).**

## 6. En zorlanan bağlantı: teleskopik kızak (iz 1400)

- Dört tekerlek yerde, 2,5 kat dinamik: F = 1870 N, σ = F·380/W = 73 MPa, akmaya güvenlik: S235 3.2, S355 4.9, uç çökmesi 0.7 mm
- Çapraz iki tekerlek yerde, 2,5 kat dinamik: F = 3740 N, σ = F·380/W = 145 MPa, akmaya güvenlik: S235 1.6, S355 2.4, uç çökmesi 1.3 mm

**Karar:** kızak S355 olacak; kesit 50×50×5, pim delikleri düşülerek hesaplandı.

Yorulma ön kontrolü: tekrarlı 1,5 kat yükte σ ≈ 44 MPa; kaynaksız kesit için FAT 100 düzeyinin altındadır, kaynaklı bölgede ayrıca doğrulanmalı. Bağlantı: her kızakta 2 × M12 8.8 pim; kol kuvvet çiftiyle pim başına kesme 157 MPa, çift kesim (izin ≈ 320 MPa).

## 7. Enerji (0,4 m/s çalışma, işlenmiş tarla)

| Yük | W |
|---|---|
| Hareket (düz tarla) | 264 |
| Sürücü boşta kaybı | 30 |
| Jetson Orin Nano | 20 |
| Kamera ve aydınlatma | 70 |
| RTK, IMU, LiDAR, 4G/Wi-Fi | 25 |
| STM32, güvenlik kontrolü, kontaktör | 20 |
| Soğutma fanı | 15 |
| DC-DC kaybı | 20 |
| **Modülsüz toplam** | **464** |

| Batarya | yaklaşık kg | Kullanılır kWh (%80) | Modülsüz (sa) | Mekanik 150 W | Modül 500 W | Modül 1000 W | Modül 2000 W |
|---|---|---|---|---|---|---|---|
| 50 Ah | 25 | 2.0 | 4.4 | 3.3 | 2.1 | 1.4 | 0.8 |
| 100 Ah | 45 | 4.1 | 8.8 | 6.7 | 4.2 | 2.8 | 1.7 |
| 150 Ah | 68 | 6.1 | 13.2 | 10.0 | 6.4 | 4.2 | 2.5 |

Modül gücü üretici verisi değildir; yalnız duyarlılık senaryosudur. Üst yüzeye 200 W panel, İç Anadolu yazında günde yaklaşık 0,9–1,0 kWh verebilir (5,5 saat tepe güneş × 0,85): modülsüz çalışmaya destek olur, lazer yükünü tek başına taşımaz.

## 8. Saha kapasitesi: neden lazer hızı belirler

En yüksek ot sayısı/s = optik güç / ot başına enerji. Araştırma verisi < 20 J/mm²; işlenen leke 5–20 mm² ise ot başına 100–400 J. Kayıp yok sayıldı, gerçek değer daha düşüktür. Şerit 0,46 m.

| Optik güç (W) | J/ot | Ot/s | m²/sa, 5 ot/m² | m²/sa, 20 ot/m² | m²/sa, 80 ot/m² |
|---|---|---|---|---|---|
| 240 | 100 | 2.4 | 828 | 432 | 108 |
| 240 | 300 | 0.8 | 576 | 144 | 36 |
| 480 | 100 | 4.8 | 828 | 828 | 216 |
| 480 | 300 | 1.6 | 828 | 288 | 72 |

Karşılaştırma: aynı şasede 0,46 m mekanik ünite, 0,5 m/s, %75 verim = 621 m²/sa. İki sıralık geniş takım (0,84 m) = 1134 m²/sa.

## 9. Konsept puanlaması (1 kötü – 5 iyi; ağırlık toplamı 100)

| Ölçüt | Ağırlık | A: alçak, diferansiyel | B: yönlendirilebilir aks | C: portal |
|---|---|---|---|---|
| Üretim maliyeti | 15 | 5 | 2 | 4 |
| Enerji tüketimi | 10 | 4 | 4 | 4 |
| Toprak sıkıştırma | 8 | 4 | 3 | 4 |
| Manevra kabiliyeti | 10 | 3 | 5 | 3 |
| Bitkiye zarar verme riski | 20 | 2 | 3 | 5 |
| Arazi kabiliyeti | 10 | 3 | 4 | 4 |
| Bakım kolaylığı | 9 | 5 | 2 | 4 |
| Ağırlık | 8 | 5 | 2 | 3 |
| Seri üretilebilirlik | 10 | 5 | 3 | 4 |
| **Toplam / 100** |  | **76** | **62** | **80** |

- Bitkiye zarar ağırlığı 10 olursa: A 80 / B 62 / C 78
- Bitkiye zarar ağırlığı 30 olursa: A 73 / B 61 / C 82
