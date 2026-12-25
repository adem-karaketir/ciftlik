# Ön boyutlandırma sonuçları

> `on_boyutlandirma.py` üretir; elle değiştirmeyin. Kütleler ve toprak katsayıları **varsayımdır** (bkz. `documentation/VARSAYIMLAR.md`).

## 1. Kütle bütçesi ve ağırlık merkezi

| Grup | kg |
|---|---|
| Ana şase | 19.0 |
| Sensör, tampon, acil durdurma, diğer | 6.1 |
| Teleskopik kiriş ve kızaklar | 26.0 |
| Salınım yatağı | 2.1 |
| Bacak kutuları, motor ve redüktörler | 48.6 |
| Aks, göbek, jant, lastik | 33.3 |
| Gövde | 7.3 |
| Hızlı bağlantı plakası | 5.4 |
| Modül yuvası, kaldırma | 17.6 |
| Batarya ve kutusu | 46.7 |
| Elektronik ve kutusu | 12.6 |
| İşlem modülü payı (hesap güvenli tarafta 40 kg) | 40 |
| Zincir, dişli, rulman, kablo, cıvata (modellenmedi) | 16 |
| **Toplam, modüllü** | **281** |
| Modülsüz | 241 |

Ağırlık merkezi (CAD): orta noktadan 64 mm arkada, yerden 535 mm yüksekte; ünite çalışma konumunda.

X-Y ünitesinin CAD ağırlığı: 6.5 kg (40 kg payın içinde).

## 2. Devrilme (statik)

Formül: θ = atan(yarım iz / ağırlık merkezi yüksekliği). Ön dingil salınırken destek üçgendir; stoba (±6°) dayandıktan sonra dört tekerlek çalışır.

| İz (mm) | Üç nokta sınırı (°) | Dört tekerlek sınırı (°) |
|---|---|---|
| 900 | 40.6 | 40.1 |
| 1400 | 53.1 | 52.6 |

Yokuş yukarı geriye devrilme: 32.1°. Yokuş aşağı öne devrilme: 40.9°. **İzin verilen çalışma eğimi önerisi: her yönde en çok 10° (%18)**; dinamik etki ve çukur payı bundan ayrılır.

## 3. Hareket direnci, tork ve motor

F = m·g·(Crr·cosα + sinα); T = F·r/4; P = F·v/η, η = 0,68 (planet 0,90 × zincir 0,95 × motor-sürücü 0,80).

| Durum | Crr | F (N) | Tekerlek başı tork (Nm) | P, 0,4 m/s (W) | P, 4 km/sa (W) |
|---|---|---|---|---|---|
| Sert toprak, düz | 0.06 | 165 | 10 | 97 | 270 |
| İşlenmiş tarla, düz | 0.15 | 413 | 26 | 243 | 676 |
| İşlenmiş tarla, %15 | 0.15 | 818 | 51 | 481 | 1336 |
| Gevşek kumlu, düz | 0.25 | 689 | 43 | 405 | 1126 |
| Gevşek kumlu, %20 | 0.25 | 1216 | 76 | 716 | 1988 |
| İşlenmiş tarla, %30 (sınır) | 0.15 | 1188 | 74 | 699 | 1941 |

Tutunma sınırı (μ = 0,55), eşit yükte tekerlek başına 95 Nm; yük iki tekerleğe binerse 190 Nm.

| Motor (3000 d/dk, 1:50 toplam) | Motor torku (Nm) | Tekerlekte sürekli (Nm) | 2,5 kat tepe (Nm) |
|---|---|---|---|
| 250 W | 0.80 | 34 | 85 |
| 400 W | 1.27 | 54 | 136 |
| 500 W | 1.59 | 68 | 170 |

1:50 oranla en yüksek hız 5.7 km/sa. Yerinde dönüş direnci ≈ μ·W·L/4 = 331 Nm; 900 izde taraf başına 368 N, tekerlek başına 72 Nm.

**Karar:** 4 × 500 W (başlangıç değeri doğrulandı). Motoru hız değil tork belirler: yerinde dönüş ve gevşek kumda 400 W sürekli torkunu aşar, 500 W yaklaşık karşılar, kalanı kısa süreli tepe torkudur. Ortalama tüketim bundan çok daha düşüktür (bölüm 7). Oran: planet 1:25 × zincir 14/28 = 1:50.

## 4. Tekerlek çapı ve zemin basıncı

Basitleştirme: Crr ~ (batma/çap)^0,5; batma 25 mm.

| Çap (mm) | Göreli Crr | Araç uzunluğu (mm) | 4 km/sa devir (d/dk) |
|---|---|---|---|
| 400 | 0.25 | 1200 | 53 |
| 500 | 0.22 | 1300 | 42 |
| 600 | 0.20 | 1400 | 35 |

25 mm batmada temas alanı ≈ 240 cm²; ortalama basınç ≈ 29 kPa. Traktör lastiğinde genellikle 80–160 kPa görülür.

## 5. Frenleme

5 km/sa, tepki 0,5 s, yavaşlama 1,5 m/s²: durma ≈ 1.34 m; 0,5 m/s çalışmada ≈ 0.33 m. Enerji kesilince de tutması için motorlarda **yaylı park freni** gerekir: %30 yokuşta tekerlek başına 50 Nm (motor milinde 0.99 Nm).

## 6. En zorlanan bağlantı: teleskopik kızak (iz 1400)

- Dört tekerlek yerde, 2,5 kat dinamik: F = 1723 N, σ = F·380/W = 104 MPa, akmaya güvenlik: S235 2.3, S355 3.4, uç çökmesi 1.2 mm
- Çapraz iki tekerlek yerde, 2,5 kat dinamik: F = 3446 N, σ = F·380/W = 208 MPa, akmaya güvenlik: S235 1.1, S355 1.7, uç çökmesi 2.4 mm

**Karar:** kızak S355 olacak; S235 en kötü durumda yetersiz pay bırakıyor.

Yorulma ön kontrolü: tekrarlı 1,5 kat yükte σ ≈ 62 MPa; kaynaksız kesit için FAT 100 düzeyinin altındadır, kaynaklı bölgede ayrıca doğrulanmalı. Bağlantı: her kızakta 2 × M10 8.8 pim-cıvata; kesme 30 MPa (izin ≈ 320 MPa).

## 7. Enerji (0,4 m/s çalışma, işlenmiş tarla)

| Yük | W |
|---|---|
| Hareket (düz tarla) | 243 |
| Sürücü boşta kaybı | 30 |
| Jetson Orin Nano | 20 |
| Kamera ve aydınlatma | 70 |
| RTK, IMU, LiDAR, 4G/Wi-Fi | 25 |
| STM32, güvenlik kontrolü, kontaktör | 20 |
| Soğutma fanı | 15 |
| DC-DC kaybı | 20 |
| **Modülsüz toplam** | **443** |

| Batarya | yaklaşık kg | Kullanılır kWh (%80) | Modülsüz (sa) | Mekanik 150 W | Modül 500 W | Modül 1000 W | Modül 2000 W |
|---|---|---|---|---|---|---|---|
| 50 Ah | 25 | 2.0 | 4.6 | 3.5 | 2.2 | 1.4 | 0.8 |
| 100 Ah | 45 | 4.1 | 9.2 | 6.9 | 4.3 | 2.8 | 1.7 |
| 150 Ah | 68 | 6.1 | 13.9 | 10.4 | 6.5 | 4.3 | 2.5 |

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
