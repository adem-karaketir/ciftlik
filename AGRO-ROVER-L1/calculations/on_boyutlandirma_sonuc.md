# Ön boyutlandırma sonuçları

> `on_boyutlandirma.py` üretir; elle değiştirmeyin. Kütleler ve toprak katsayıları **varsayımdır** (bkz. `documentation/VARSAYIMLAR.md`).

## 1. Kütle bütçesi ve ağırlık merkezi

| Grup | kg |
|---|---|
| Ana şase | 10.2 |
| Sensör, tampon, acil durdurma, diğer | 19.5 |
| Teleskopik kiriş ve kızaklar | 38.8 |
| Salınım yatağı | 2.9 |
| Bacak kutuları, motor ve redüktörler | 72.6 |
| Aks, göbek, jant, lastik | 45.6 |
| Gövde | 7.4 |
| Hızlı bağlantı plakası | 5.4 |
| Modül yuvası, kaldırma | 18.0 |
| Batarya ve kutusu | 50.0 |
| Elektronik ve kutusu | 12.7 |
| İşlem modülü payı (hesap güvenli tarafta 40 kg) | 40 |
| Zincir, dişli, rulman, kablo, cıvata (modellenmedi) | 16 |
| **Toplam, modüllü** | **339** |
| Modülsüz | 299 |

Ağırlık merkezi (CAD): orta noktadan 53 mm arkada, yerden 476 mm yüksekte; ünite çalışma konumunda.

X-Y ünitesinin CAD ağırlığı: 7.0 kg (40 kg payın içinde).

## 2. Devrilme (statik)

Formül: θ = atan(yarım iz / ağırlık merkezi yüksekliği). Ön dingil salınırken destek üçgendir; stoba (±6°) dayandıktan sonra dört tekerlek çalışır.

| İz (mm) | Üç nokta sınırı (°) | Dört tekerlek sınırı (°) |
|---|---|---|
| 900 | 47.0 | 43.4 |
| 1400 | 59.1 | 55.8 |

Yokuş yukarı geriye devrilme: 37.5°. Yokuş aşağı öne devrilme: 44.7°. **İzin verilen çalışma eğimi önerisi: her yönde en çok 10° (%18)**; dinamik etki ve çukur payı bundan ayrılır.

## 3. Hareket direnci, tork ve motor

F = m·g·(Crr·cosα + sinα); T = F·r/4; P = F·v/η, η = 0,68 (motor içi dişli 0,90 × zincir 0,95 × motor-sürücü 0,80; motor verimi varsayım).

| Durum | Crr | F (N) | Tekerlek başı tork (Nm) | P, 0,4 m/s (W) | P, 4 km/sa (W) |
|---|---|---|---|---|---|
| Sert toprak, düz | 0.06 | 200 | 13 | 117 | 326 |
| İşlenmiş tarla, düz | 0.15 | 499 | 32 | 293 | 815 |
| İşlenmiş tarla, %15 | 0.15 | 987 | 63 | 580 | 1612 |
| Gevşek kumlu, düz | 0.25 | 831 | 53 | 489 | 1358 |
| Gevşek kumlu, %20 | 0.25 | 1467 | 93 | 863 | 2398 |
| İşlenmiş tarla, %30 (sınır) | 0.15 | 1433 | 91 | 843 | 2342 |

Tutunma sınırı (μ = 0,55), eşit yükte tekerlek başına 116 Nm; yük iki tekerleğe binerse 232 Nm.

| RobStride 04 (üretici verisi) | Motorda (Nm) | Tekerlekte, zincir 14/28 (Nm) |
|---|---|---|
| Sürekli, 345×345 mm soğutucu levhayla | 40 | 76 |
| Sürekli, 220×200 mm levhayla | 35 | 66 |
| Kısa süreli tepe | 120 | 228 |

Yüksüz en yüksek hız 9.6 km/sa (200 d/dk); sürekli tork değeri üreticide 50 d/dk'da (2.4 km/sa) ölçülmüş. 4 km/sa'te kalan tork üretici eğrisinden ayrıca okunmalı. Yerinde dönüş direnci ≈ μ·W·L/4 = 417 Nm; 900 izde taraf başına 463 N, tekerlek başına 90 Nm.

**Karar:** 4 × RobStride 04, zincir 14/28. Yerinde dönüş (90 Nm) sürekli değerin çevresinde, tepe değerin çok altındadır: birkaç saniyelik dönüş karşılanır, uzun süre yerinde dönmek motoru ısıtır. Bacağın soğutucu levha yerine geçtiği **doğrulanmadı**; ısınma prototipte ölçülmeli.

**Gerilim uyarısı:** motorun üst sınırı 60 V. 16 hücreli LiFePO4 batarya dolu iken 58,4 V'tur; frenlemede geri basılan akım sınırı aşabilir. 15 hücreli batarya (dolu 54,8 V) veya fren direnci gerekir.

## 4. Tekerlek çapı ve zemin basıncı

Basitleştirme: Crr ~ (batma/çap)^0,5; batma 25 mm.

| Çap (mm) | Göreli Crr | Araç uzunluğu (mm) | 4 km/sa devir (d/dk) |
|---|---|---|---|
| 400 | 0.25 | 1236 | 53 |
| 500 | 0.22 | 1336 | 42 |
| 600 | 0.20 | 1436 | 35 |

25 mm batmada temas alanı ≈ 307 cm²; ortalama basınç ≈ 27 kPa. Traktör lastiğinde genellikle 80–160 kPa görülür.

## 5. Frenleme

**Otonom hız en çok 0.4 m/s:** donanımsal tepki 0,1 s ve 2 m/s² ile durma ≈ 80 mm; tekerlek tamponunun ezilme payı 105 mm (150 mm süngerin %70'i). Daha hızlı gidiş yalnız operatör kumandayı basılı tutarken.

5 km/sa, tepki 0,5 s, yavaşlama 1,5 m/s²: durma ≈ 1.34 m; 0,5 m/s çalışmada ≈ 0.33 m.

**Park freni (0.5):** her tekerlek milinde Kendrion INTORQ BFK458-14, 80 Nm tutma freni ayarı (çalışma freni ayarı 60 Nm); enerji kesilince yay ile kapanır, 24 V ile açılır, elle açma kolu vardır. Zincir kopsa da tekerleği tutar.

| Yokuş | Gereken, tekerlek başına (Nm) | Fren (Nm) | Güvenlik | Bir fren arızalıysa (3 fren) |
|---|---|---|---|---|
| %18 | 37 | 80 | 2.14 | 1.61 |
| %30 | 61 | 80 | 1.32 | 0.99 |

Acil duruşta fren yavaşlatması ≈ 3.7 m/s² (tutunma yeterliyse); 5 km/sa'te durma enerjisi 327 J, tek frenin sınırı 30 000 J. 80 Nm ayarı üreticiye göre daha sık ayar ister. Çalışma sınırı %18'dir; %30'da bir fren arızalanırsa tutmaz, takozsuz bırakılmamalı.

### Aks ve rulman (5.00-10 lastikle yeniden)

Tekerlek ortası dış rulmandan 86 mm dışarıda, rulman aralığı 47 mm. 2,5 kat dinamik yükte (2078 N) aks eğilmesi 117 MPa; fren momentiyle eşdeğer 125 MPa. Dış rulman tepkisi 5.9 kN; SKF 6005 statik sınırı 6,55 kN (güvenlik 1.11), normal yükte 2.4 kN. **Karar:** aks 42CrMo4 ıslah (akma ≥ 650 MPa). Çapraz iki tekerlekte 5 kat yük rulman sınırını aşar (11.8 kN): sert darbede rulman izlenebilir, prototipte daha büyük rulman (6205/6305) denenmeli.

## 6. En zorlanan bağlantı: teleskopik kızak (iz 1400)

- Dört tekerlek yerde, 2,5 kat dinamik: F = 2078 N, σ = F·380/W = 81 MPa, akmaya güvenlik: S235 2.9, S355 4.4, uç çökmesi 0.7 mm
- Çapraz iki tekerlek yerde, 2,5 kat dinamik: F = 4157 N, σ = F·380/W = 162 MPa, akmaya güvenlik: S235 1.5, S355 2.2, uç çökmesi 1.5 mm

**Karar:** kızak S355 olacak; kesit 50×50×5, pim delikleri düşülerek hesaplandı.

Yorulma ön kontrolü: tekrarlı 1,5 kat yükte σ ≈ 49 MPa; kaynaksız kesit için FAT 100 düzeyinin altındadır, kaynaklı bölgede ayrıca doğrulanmalı. Bağlantı: her kızakta 2 × M12 8.8 pim; kol kuvvet çiftiyle pim başına kesme 174 MPa, çift kesim (izin ≈ 320 MPa).

## 7. Enerji (0,4 m/s çalışma, işlenmiş tarla)

| Yük | W |
|---|---|
| Hareket (düz tarla) | 293 |
| Sürücü boşta kaybı | 30 |
| Jetson Orin Nano | 20 |
| Kamera ve aydınlatma | 70 |
| RTK, IMU, LiDAR, 4G/Wi-Fi | 25 |
| STM32, güvenlik kontrolü, kontaktör | 20 |
| Soğutma fanı | 15 |
| DC-DC kaybı | 20 |
| Park frenleri açık tutma (4 × 50 W) | 200 |
| **Modülsüz toplam** | **693** |

| Batarya | yaklaşık kg | Kullanılır kWh (%80) | Modülsüz (sa) | Mekanik 150 W | Modül 500 W | Modül 1000 W | Modül 2000 W |
|---|---|---|---|---|---|---|---|
| 50 Ah | 25 | 2.0 | 3.0 | 2.4 | 1.7 | 1.2 | 0.8 |
| 100 Ah | 45 | 4.1 | 5.9 | 4.9 | 3.4 | 2.4 | 1.5 |
| 150 Ah | 68 | 6.1 | 8.9 | 7.3 | 5.2 | 3.6 | 2.3 |

Fren gücü üretici değeridir (sürekli tam gerilim). Üretici PWM denetimine izin veriyor; tutma akımı düşürülürse tüketim belirgin azalır, değeri Kendrion ile kesinleştirilmeli.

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
