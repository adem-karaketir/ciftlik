# Ön boyutlandırma sonuçları

> `on_boyutlandirma.py` üretir; elle değiştirmeyin. Kütleler ve toprak katsayıları **varsayımdır** (bkz. `documentation/VARSAYIMLAR.md`).

## 1. Kütle bütçesi ve ağırlık merkezi

| Grup | kg |
|---|---|
| Ana şase | 10.2 |
| Sensör, tampon, acil durdurma, diğer | 17.0 |
| Teleskopik kiriş ve kızaklar | 40.5 |
| Salınım yatağı | 2.9 |
| Bacak kutuları, motor ve redüktörler | 77.7 |
| Aks, göbek, jant, lastik | 26.4 |
| Gövde | 6.9 |
| Hızlı bağlantı plakası | 1.9 |
| Modül yuvası, kaldırma | 12.9 |
| Batarya ve kutusu | 50.0 |
| Elektronik ve kutusu | 12.7 |
| İşlem modülü payı (hesap güvenli tarafta 40 kg) | 40 |
| Kablo, cıvata, gres, küçük parça (modellenmedi) | 10 |
| **Toplam, modüllü** | **309** |
| Modülsüz | 269 |

Ağırlık merkezi (CAD): orta noktadan 58 mm arkada, yerden 468 mm yüksekte; ünite çalışma konumunda.

X-Y ünitesinin CAD ağırlığı: 7.0 kg (40 kg payın içinde).

## 2. Devrilme (statik)

Formül: θ = atan(yarım iz / ağırlık merkezi yüksekliği). Ön dingil salınırken destek üçgendir; stoba (±6°) dayandıktan sonra dört tekerlek çalışır.

| İz (mm) | Üç nokta sınırı (°) | Dört tekerlek sınırı (°) |
|---|---|---|
| 900 | 47.9 | 43.9 |
| 1400 | 59.8 | 56.2 |

Yokuş yukarı geriye devrilme: 37.6°. Yokuş aşağı öne devrilme: 45.5°. **İzin verilen çalışma eğimi önerisi: her yönde en çok 10° (%18)**; dinamik etki ve çukur payı bundan ayrılır.

## 3. Hareket direnci, tork ve motor

F = m·g·(Crr·cosα + sinα); T = F·r/4; P = F·v/η, η = 0,68 (motor içi dişli 0,90 × zincir 0,95 × motor-sürücü 0,80; motor verimi varsayım).

| Durum | Crr | F (N) | Tekerlek başı tork (Nm) | P, 0,4 m/s (W) | P, 4 km/sa (W) |
|---|---|---|---|---|---|
| Sert toprak, düz | 0.06 | 182 | 9 | 107 | 297 |
| İşlenmiş tarla, düz | 0.15 | 455 | 23 | 267 | 743 |
| İşlenmiş tarla, %15 | 0.15 | 899 | 45 | 529 | 1469 |
| Gevşek kumlu, düz | 0.25 | 758 | 38 | 446 | 1238 |
| Gevşek kumlu, %20 | 0.25 | 1338 | 67 | 787 | 2186 |
| İşlenmiş tarla, %30 (sınır) | 0.15 | 1307 | 65 | 769 | 2135 |

Tutunma sınırı (μ = 0,55), eşit yükte tekerlek başına 83 Nm; yük iki tekerleğe binerse 167 Nm.

| RobStride 04 (üretici verisi) | Motorda (Nm) | Tekerlekte, zincir 15/30 (Nm) |
|---|---|---|
| Sürekli, 345×345 mm soğutucu levhayla | 40 | 76 |
| Sürekli, 220×200 mm levhayla | 35 | 66 |
| Kısa süreli tepe | 120 | 228 |

Yüksüz en yüksek hız 7.5 km/sa (200 d/dk); sürekli tork değeri üreticide 50 d/dk'da (1.9 km/sa) ölçülmüş. 4 km/sa'te kalan tork üretici eğrisinden ayrıca okunmalı. Yerinde dönüş direnci ≈ μ·W·L/4 = 380 Nm; 900 izde taraf başına 422 N, tekerlek başına 65 Nm.

**Karar:** 4 × RobStride 04, zincir 15/30. Yerinde dönüş (65 Nm) büyük soğutucu levhayla ölçülen sürekli değerin (76 Nm) altında, küçük levhanınkinin (66 Nm) biraz üstündedir; tepe değerden çok uzaktır. Bacağın soğutucu levha yerine geçtiği **doğrulanmadı**; ısınma prototipte ölçülmeli.

**Gerilim uyarısı:** motorun üst sınırı 60 V. 16 hücreli LiFePO4 batarya dolu iken 58,4 V'tur; frenlemede geri basılan akım sınırı aşabilir. 15 hücreli batarya (dolu 54,8 V) veya fren direnci gerekir.

## 4. Tekerlek çapı ve zemin basıncı

Basitleştirme: Crr ~ (batma/çap)^0,5; batma 25 mm.

| Çap (mm) | Göreli Crr | Araç uzunluğu (mm) | 4 km/sa devir (d/dk) |
|---|---|---|---|
| 400 | 0.25 | 1236 | 53 |
| 500 | 0.22 | 1336 | 42 |
| 600 | 0.20 | 1436 | 35 |

25 mm batmada temas alanı ≈ 194 cm²; ortalama basınç ≈ 39 kPa. Traktör lastiğinde genellikle 80–160 kPa görülür.

## 5. Frenleme

**Otonom hız en çok 0.4 m/s:** donanımsal tepki 0,1 s ve 2 m/s² ile durma ≈ 80 mm; tekerlek tamponunun ezilme payı 105 mm (150 mm süngerin %70'i). Daha hızlı gidiş yalnız operatör kumandayı basılı tutarken.

5 km/sa, tepki 0,5 s, yavaşlama 1,5 m/s²: durma ≈ 1.34 m; 0,5 m/s çalışmada ≈ 0.33 m.

**Park freni (0.5):** her tekerlek milinde Kendrion INTORQ BFK458-14, 80 Nm tutma freni ayarı (çalışma freni ayarı 60 Nm); enerji kesilince yay ile kapanır, 24 V ile açılır, elle açma kolu vardır. Zincir kopsa da tekerleği tutar.

| Yokuş | Gereken, tekerlek başına (Nm) | Fren (Nm) | Güvenlik | Bir fren arızalıysa (3 fren) |
|---|---|---|---|---|
| %18 | 27 | 80 | 2.98 | 2.23 |
| %30 | 44 | 80 | 1.84 | 1.38 |

Acil duruşta fren yavaşlatması ≈ 5.2 m/s² (tutunma yeterliyse); 5 km/sa'te durma enerjisi 298 J, tek frenin sınırı 30 000 J. 80 Nm ayarı üreticiye göre daha sık ayar ister. Çalışma sınırı %18'dir; %30'da takozsuz bırakılmamalı.

### Aks ve rulman (4.00-8 lastikle)

Tekerlek ortası dış rulmandan 66 mm dışarıda, rulman aralığı 47 mm. 2,5 kat dinamik yükte (1895 N) aks eğilmesi 82 MPa; fren momentiyle eşdeğer 93 MPa. Dış rulman tepkisi 4.6 kN; SKF 6005 statik sınırı 6,55 kN (güvenlik 1.44), normal yükte 1.8 kN. **Karar:** aks 42CrMo4 ıslah (akma ≥ 650 MPa). Çapraz iki tekerlekte 5 kat yük rulman sınırını aşar (9.1 kN): sert darbede rulman izlenebilir, prototipte daha büyük rulman (6205/6305) denenmeli.

## 6. En zorlanan bağlantı: teleskopik kızak (iz 1400)

- Dört tekerlek yerde, 2,5 kat dinamik: F = 1895 N, σ = F·380/W = 74 MPa, akmaya güvenlik: S235 3.2, S355 4.8, uç çökmesi 0.7 mm
- Çapraz iki tekerlek yerde, 2,5 kat dinamik: F = 3789 N, σ = F·380/W = 147 MPa, akmaya güvenlik: S235 1.6, S355 2.4, uç çökmesi 1.4 mm

**Karar:** kızak S355 olacak; kesit 50×50×5, pim delikleri düşülerek hesaplandı.

Yorulma ön kontrolü: tekrarlı 1,5 kat yükte σ ≈ 44 MPa; kaynaksız kesit için FAT 100 düzeyinin altındadır, kaynaklı bölgede ayrıca doğrulanmalı. Bağlantı: her kızakta 2 × M12 8.8 pim; kol kuvvet çiftiyle pim başına kesme 159 MPa, çift kesim (izin ≈ 320 MPa).

## 7. Enerji (0,4 m/s çalışma, işlenmiş tarla)

| Yük | W |
|---|---|
| Hareket (düz tarla) | 267 |
| Sürücü boşta kaybı | 30 |
| Jetson Orin Nano | 20 |
| Kamera ve aydınlatma | 70 |
| RTK, IMU, LiDAR, 4G/Wi-Fi | 25 |
| STM32, güvenlik kontrolü, kontaktör | 20 |
| Soğutma fanı | 15 |
| DC-DC kaybı | 20 |
| Park frenleri açık tutma (4 × 50 W) | 200 |
| **Modülsüz toplam** | **667** |

| Batarya | yaklaşık kg | Kullanılır kWh (%80) | Aletsiz, fren 200 W (sa) | Çapa, fren 200 W | Aletsiz, fren 50 W | Çapa, fren 50 W | Modül 500 W, fren 50 W | Modül 1000 W, fren 50 W |
|---|---|---|---|---|---|---|---|---|
| 50 Ah | 25 | 2.0 | 3.1 | 1.8 | 4.0 | 2.1 | 2.0 | 1.4 |
| 100 Ah | 45 | 4.1 | 6.1 | 3.7 | 7.9 | 4.3 | 4.0 | 2.7 |
| 150 Ah | 68 | 6.1 | 9.2 | 5.5 | 11.9 | 6.4 | 6.0 | 4.1 |

**Fren iyileştirmesi (0.6):** fren açıldıktan sonra bobin gerilimi yarıya indirilirse güç dörtte bire düşer (4 × 50 → 4 × 12,5 W). Üretici belgesinde tutma akımı düşürme yöntemi var, ama bulunan sayılar şebeke doğrultucusu içindir; **24 V bobin için değer Kendrion'dan yazılı alınmalı**. O zamana kadar 200 W geçerlidir.

**Çapa çekişi:** 5 ayak × 150 N = 750 N (varsayım; laboratuvar yayınlarında kaz ayağı için 213–263 N geçiyor, derinliği doğrulanmadı). Yuvarlanmayla birlikte 1205 N, tekerlek başına 60 Nm (motor sürekli 76). Tutunma sınırı 1667 N, pay 1.38. Çapa gücü 441 W: süreyi en çok bu belirler.

Modül gücü üretici verisi değildir; yalnız duyarlılık senaryosudur. Üst yüzeye 200 W panel, İç Anadolu yazında günde yaklaşık 0,9–1,0 kWh verebilir (5,5 saat tepe güneş × 0,85): modülsüz çalışmaya destek olur, lazer yükünü tek başına taşımaz.

## 8. Saha kapasitesi: neden lazer hızı belirler

En yüksek ot sayısı/s = optik güç / ot başına enerji. Araştırma verisi < 20 J/mm²; işlenen leke 5–20 mm² ise ot başına 100–400 J. Kayıp yok sayıldı, gerçek değer daha düşüktür. Şerit 0,46 m.

| Optik güç (W) | J/ot | Ot/s | m²/sa, 5 ot/m² | m²/sa, 20 ot/m² | m²/sa, 80 ot/m² |
|---|---|---|---|---|---|
| 240 | 100 | 2.4 | 828 | 432 | 108 |
| 240 | 300 | 0.8 | 576 | 144 | 36 |
| 480 | 100 | 4.8 | 828 | 828 | 216 |
| 480 | 300 | 1.6 | 828 | 288 | 72 |

**Düzeltme (0.6):** önceki sürüm mekanik üniteyi 0,5 m/s ile hesaplamıştı; güvenlik sınırı 0.4 m/s olduğu için sayılar düşürüldü.

İki sıralık çapa (45 cm ara, iş genişliği 0,90 m, 0.4 m/s, %75 verim): **972 m²/sa**. Sıra arasının 67%'i işlenir; bitkinin iki yanında 75 mm bırakılır.

**Lazer için sonuç:** önce çapa, sonra lazer çalışırsa lazer yalnız 150 mm'lik sıra üstü şeridine bakar; 450 mm sırada alan üçte bire iner. Aynı lazerle ot sınırı üç kat rahatlar:

| Optik güç (W) | J/ot | ot/m² | Lazer her yere bakarsa (m²/sa) | Önce çapa, lazer yalnız sıra üstü (m²/sa) |
|---|---|---|---|---|
| 240 | 100 | 20 | 432 | 486 |
| 240 | 100 | 80 | 108 | 324 |
| 240 | 300 | 20 | 144 | 432 |
| 240 | 300 | 80 | 36 | 108 |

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
