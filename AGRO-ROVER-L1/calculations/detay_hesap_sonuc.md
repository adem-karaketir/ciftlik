# Bacak tahriki ve bağlantı hesapları (0.7)

> `detay_hesap.py` üretir. Elle ön hesaptır; üretimden önce makine mühendisi denetlemelidir. Parça sınırları genel tablo değerleridir, üretici kataloğundan doğrulanmalı.

Hesap ağırlığı 279 kg.

## Tork durumları

| Durum | Tekerlekte Nm | Zincir kuvveti N | 08B-1 kopma payı (17,8 kN) |
|---|---|---|---|
| Sürekli | 76 | 1251 | 14.2 |
| Tutunma sınırı, yük iki tekerde | 150 | 2474 | 7.2 |
| Motor tepe | 228 | 3753 | 4.7 |

Eksen aralığı 299.23 mm; 70 bakla için tam aralık 300.09 mm. Gergi yolu ±5 mm: zincir uzamasını %2.2 karşılar (değişim sınırı genelde %2; sınırda zincir yenilenir).

## Kamalar (8 × 7, DIN 6885)

| Yer | Sürekli MPa | Motor tepe MPa | Akma MPa | Pay, tepe torkta |
|---|---|---|---|---|
| Büyük dişli, 2 kama, C45 | 75 | 225 | 370 | 1.6 |
| Göbek, 1 kama, EN AW-6082-T6 | 42 | 127 | 250 | 2.0 |

Dişlide tek kama yetmezdi (pay 1.1); bu yüzden karşılıklı iki kama var (ikincisi yarım sayıldı).

## Rulmanlar

| Rulman | Yük | Sınır | Sonuç |
|---|---|---|---|
| 6005-2RS, dış | normal 1.6 kN | C = 11,9 kN | L10 ≈ 380 milyon devir ≈ 331.723 saat |
| 6005-2RS, dış | 2,5 kat 4.1 kN | C0 = 6,55 kN | pay 1.59 |
| 6005-2RS, dış | çapraz 5 kat 8.2 kN | C0 = 6,55 kN | pay 0.80 (**aşılır**; sahip büyütmeyi istemedi, izlenecek) |
| 6002, motor dişlisi dış desteği | motor tepe 2.3 kN | C0 = 2,85 kN | pay 1.25 |

Dış destek olmasa zincirin tepe kuvvetinin tamamı (3753 N) motorun kendi yatağına kol yapardı. Destekle motora 1477 N kalır. RobStride radyal yük sınırı **üreticiden sorulmalı**.

## Motor dişlisi cıvataları

| Bağlantı | Taşıma | Gereken | Pay |
|---|---|---|---|
| 9 × M5 10.9, sürtünme 0,12, ön yük 8 kN | 156 Nm | 120 Nm | 1.30 |
| Kızak kaynağı, a4 çepeçevre | 27 MPa | çapraz 5 kat yük | 3.7 (izin 100 MPa kabulüyle) |

Üç adet Ø6 pim, cıvatalar gevşerse torku kesmeyle taşır.

## Bacak dayanımı (bilgisayar analizi)

`bacak_fem.py`; iz 1400 (en açık), kaynaklı gövde + kapak + kızak + aks tek parça kabul edildi. Rakamlar MPa; ilk değer bölgenin %99,9'u, parantez en yüksek nokta.

**Ağ 12 mm, 35546 eleman**

| Durum | Teker ucu yer değişimi mm | Kızak | Gövde ve kapak | Aks |
|---|---|---|---|---|
| Dört teker yerde, 2,5 kat | 1.91 | 106 (123) | 21 (46) | 76 (78) |
| Çapraz iki teker, 2,5 kat | 3.83 | 213 (246) | 42 (91) | 153 (157) |
| Yerinde dönüş: yan sürtünme + 1,5 kat | 3.07 | 120 (137) | 46 (92) | 141 (145) |
| Dönüş, ters yön | 0.84 | 21 (26) | 26 (52) | 70 (76) |
| Teker çukura takılı, motor tepe torku | 3.99 | 160 (186) | 66 (106) | 152 (152) |

**Ağ 7 mm, 75597 eleman**

| Durum | Teker ucu yer değişimi mm | Kızak | Gövde ve kapak | Aks |
|---|---|---|---|---|
| Dört teker yerde, 2,5 kat | 1.90 | 104 (122) | 22 (63) | 72 (79) |
| Çapraz iki teker, 2,5 kat | 3.79 | 208 (244) | 44 (127) | 144 (157) |
| Yerinde dönüş: yan sürtünme + 1,5 kat | 3.03 | 117 (135) | 49 (122) | 130 (143) |
| Dönüş, ters yön | 0.82 | 20 (27) | 28 (72) | 66 (68) |
| Teker çukura takılı, motor tepe torku | 3.93 | 154 (171) | 68 (162) | 163 (167) |

| Parça | En yüksek MPa | Akma MPa | Pay |
|---|---|---|---|
| Kızak, S355 | 244 | 355 | 1.45 |
| Gövde ve kapak, S355 | 162 | 355 | 2.19 |
| Aks, 42CrMo4 ıslah | 167 | 650 | 3.89 (kama kanalı çentiği modelde yok; 2 kat alınırsa 1.9) |

Kızağın en yüksek değeri pim deliği kenarındadır. Gövdenin tepe noktası ağ sıklaştıkça büyüyor (keskin köşe); yaygın gerilme düşük kalıyor. Cıvata, kaynak dikişi, rulman boşluğu, burkulma ve yorulma bu modelde **yoktur**.
