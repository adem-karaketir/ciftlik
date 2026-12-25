# Ön boyutlandırma sonuçları

> `on_boyutlandirma.py` üretir; elle değiştirmeyin. Kütleler ve toprak katsayıları **varsayımdır** (bkz. `documentation/VARSAYIMLAR.md`).

## 1. Kütle bütçesi ve ağırlık merkezi

| Grup | kg |
|---|---|
| Ana şase | 19.0 |
| Sensör, tampon, acil durdurma, diğer | 19.4 |
| Teleskopik kiriş ve kızaklar | 39.2 |
| Salınım yatağı | 2.4 |
| Bacak kutuları, motor ve redüktörler | 52.6 |
| Aks, göbek, jant, lastik | 34.1 |
| Gövde | 7.1 |
| Hızlı bağlantı plakası | 5.4 |
| Modül yuvası, kaldırma | 18.0 |
| Batarya ve kutusu | 50.0 |
| Elektronik ve kutusu | 12.6 |
| İşlem modülü payı (hesap güvenli tarafta 40 kg) | 40 |
| Zincir, dişli, rulman, kablo, cıvata (modellenmedi) | 16 |
| **Toplam, modüllü** | **316** |
| Modülsüz | 276 |

Ağırlık merkezi (CAD): orta noktadan 58 mm arkada, yerden 515 mm yüksekte; ünite çalışma konumunda.

X-Y ünitesinin CAD ağırlığı: 7.4 kg (40 kg payın içinde).

## 2. Devrilme (statik)

Formül: θ = atan(yarım iz / ağırlık merkezi yüksekliği). Ön dingil salınırken destek üçgendir; stoba (±6°) dayandıktan sonra dört tekerlek çalışır.

| İz (mm) | Üç nokta sınırı (°) | Dört tekerlek sınırı (°) |
|---|---|---|
| 900 | 42.6 | 41.1 |
| 1400 | 55.0 | 53.7 |

Yokuş yukarı geriye devrilme: 33.6°. Yokuş aşağı öne devrilme: 41.6°. **İzin verilen çalışma eğimi önerisi: her yönde en çok 10° (%18)**; dinamik etki ve çukur payı bundan ayrılır.

## 3. Hareket direnci, tork ve motor

F = m·g·(Crr·cosα + sinα); T = F·r/4; P = F·v/η, η = 0,68 (planet 0,90 × zincir 0,95 × motor-sürücü 0,80).

| Durum | Crr | F (N) | Tekerlek başı tork (Nm) | P, 0,4 m/s (W) | P, 4 km/sa (W) |
|---|---|---|---|---|---|
| Sert toprak, düz | 0.06 | 186 | 12 | 109 | 304 |
| İşlenmiş tarla, düz | 0.15 | 465 | 29 | 274 | 760 |
| İşlenmiş tarla, %15 | 0.15 | 920 | 57 | 541 | 1503 |
| Gevşek kumlu, düz | 0.25 | 775 | 48 | 456 | 1266 |
| Gevşek kumlu, %20 | 0.25 | 1368 | 85 | 805 | 2235 |
| İşlenmiş tarla, %30 (sınır) | 0.15 | 1336 | 84 | 786 | 2183 |

Tutunma sınırı (μ = 0,55), eşit yükte tekerlek başına 107 Nm; yük iki tekerleğe binerse 213 Nm.

| Motor (3000 d/dk, 1:50 toplam) | Motor torku (Nm) | Tekerlekte sürekli (Nm) | 2,5 kat tepe (Nm) |
|---|---|---|---|
| 250 W | 0.80 | 34 | 85 |
| 400 W | 1.27 | 54 | 136 |
| 500 W | 1.59 | 68 | 170 |

1:50 oranla en yüksek hız 5.7 km/sa. Yerinde dönüş direnci ≈ μ·W·L/4 = 372 Nm; 900 izde taraf başına 413 N, tekerlek başına 81 Nm.

**Karar:** 4 × 500 W (başlangıç değeri doğrulandı). Motoru hız değil tork belirler: yerinde dönüş ve gevşek kumda 400 W sürekli torkunu aşar, 500 W yaklaşık karşılar, kalanı kısa süreli tepe torkudur. Ortalama tüketim bundan çok daha düşüktür (bölüm 7). Oran: planet 1:25 × zincir 14/28 = 1:50.

## 4. Tekerlek çapı ve zemin basıncı

Basitleştirme: Crr ~ (batma/çap)^0,5; batma 25 mm.

| Çap (mm) | Göreli Crr | Araç uzunluğu (mm) | 4 km/sa devir (d/dk) |
|---|---|---|---|
| 400 | 0.25 | 1200 | 53 |
| 500 | 0.22 | 1300 | 42 |
| 600 | 0.20 | 1400 | 35 |

25 mm batmada temas alanı ≈ 240 cm²; ortalama basınç ≈ 32 kPa. Traktör lastiğinde genellikle 80–160 kPa görülür.

## 5. Frenleme

**Otonom hız en çok 0.4 m/s:** donanımsal tepki 0,1 s ve 2 m/s² ile durma ≈ 80 mm; tekerlek tamponunun ezilme payı 105 mm (150 mm süngerin %70'i). Daha hızlı gidiş yalnız operatör kumandayı basılı tutarken.

5 km/sa, tepki 0,5 s, yavaşlama 1,5 m/s²: durma ≈ 1.34 m; 0,5 m/s çalışmada ≈ 0.33 m. Enerji kesilince de tutması için motorlarda **yaylı park freni** gerekir: %30 yokuşta tekerlek başına 56 Nm (motor milinde 1.11 Nm).

## 6. En zorlanan bağlantı: teleskopik kızak (iz 1400)

- Dört tekerlek yerde, 2,5 kat dinamik: F = 1937 N, σ = F·380/W = 75 MPa, akmaya güvenlik: S235 3.1, S355 4.7, uç çökmesi 0.7 mm
- Çapraz iki tekerlek yerde, 2,5 kat dinamik: F = 3875 N, σ = F·380/W = 151 MPa, akmaya güvenlik: S235 1.6, S355 2.4, uç çökmesi 1.4 mm

**Karar:** kızak S355 olacak; kesit 50×50×5, pim delikleri düşülerek hesaplandı.

Yorulma ön kontrolü: tekrarlı 1,5 kat yükte σ ≈ 45 MPa; kaynaksız kesit için FAT 100 düzeyinin altındadır, kaynaklı bölgede ayrıca doğrulanmalı. Bağlantı: her kızakta 2 × M12 8.8 pim; kol kuvvet çiftiyle pim başına kesme 162 MPa, çift kesim (izin ≈ 320 MPa).

## 7. Enerji (0,4 m/s çalışma, işlenmiş tarla)

| Yük | W |
|---|---|
| Hareket (düz tarla) | 274 |
| Sürücü boşta kaybı | 30 |
| Jetson Orin Nano | 20 |
| Kamera ve aydınlatma | 70 |
| RTK, IMU, LiDAR, 4G/Wi-Fi | 25 |
| STM32, güvenlik kontrolü, kontaktör | 20 |
| Soğutma fanı | 15 |
| DC-DC kaybı | 20 |
| **Modülsüz toplam** | **474** |

| Batarya | yaklaşık kg | Kullanılır kWh (%80) | Modülsüz (sa) | Mekanik 150 W | Modül 500 W | Modül 1000 W | Modül 2000 W |
|---|---|---|---|---|---|---|---|
| 50 Ah | 25 | 2.0 | 4.3 | 3.3 | 2.1 | 1.4 | 0.8 |
| 100 Ah | 45 | 4.1 | 8.6 | 6.6 | 4.2 | 2.8 | 1.7 |
| 150 Ah | 68 | 6.1 | 13.0 | 9.8 | 6.3 | 4.2 | 2.5 |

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
