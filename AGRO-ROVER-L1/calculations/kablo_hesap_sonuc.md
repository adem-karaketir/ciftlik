# Kablo boyları ve gerilim düşümü (0.18)

> `python calculations/kablo_hesap.py` üretir. Gövde içi boylar çizimden, **bacak ve çekmece payı yaklaşık hesaptan** gelir. Kablo çapları tahmindir. Kesin boy montajda ölçülür.

## Gerilim düşümü

Sıcak bakır (×1,2), gidiş + dönüş. Batarya 51,2 V, yardımcı hat 24 V. Kontaktör, sigorta ve klemens kaybı dahil değildir.

| Hat | Akım (A) | Eski varsayım (m) | Çizimden (m) | Kesit (mm²) | Düşüm (V) | Oran |
|---|---|---|---|---|---|---|
| F1 ana hat | 46,1 | 3 | 4,2 | 16,0 | 0,26 | %0,5 |
| motor (arka sol, en uzun) | 10,2 | 5 | 3,9 | 4,0 | 0,21 | %0,4 |
| kaldırıcı (sağ) | 10,0 | 6 | 3,1 | 2,5 | 0,26 | %1,1 |
| fren (arka sol, en uzun) | 1,7 | 6 | 5,0 | 1,5 | 0,12 | %0,5 |
| F15 lazer ana hat | 25,3 | 2 | 3,2 | 10,0 | 0,17 | %0,3 |
| F16 lazer modülü | 19,0 | 4 | 1,5 | 6,0 | 0,10 | %0,2 |
| F17 soğutucu | 6,3 | 4 | 1,8 | 2,5 | 0,10 | %0,2 |

## Kesim listesi

"Çekmece payı": kutu 305 mm dışarı çekilince kablonun gerilmemesi için gereken fazla boy. "Bacak": raydan tekerleğe, 140 cm iz ve 6° salınımın en uzak durumu, %25 sarkmayla. Kutudan çıkan kablolara kutu içi için 35 cm eklendi.

| Kablo | Dış çap (mm) | Kesit (mm²) | Gövde içi (mm) | Çekmece payı (mm) | Bacak (mm) | Kesilecek (mm) |
|---|---|---|---|---|---|---|
| batarya + → F1 | 10 | 16 | 130 | 0 | 0 | 300 |
| F1 → Q1 | 10 | 16 | 123 | 0 | 0 | 300 |
| Q1 → P24 | 10 | 16 | 1115 | 284 | 0 | 1950 |
| batarya − → P25 | 10 | 16 | 1216 | 343 | 0 | 2100 |
| motor ön sol | 11 | 4 | 518 | 134 | 386 | 1550 |
| motor ön sağ | 11 | 4 | 508 | 148 | 386 | 1600 |
| motor arka sol | 11 | 4 | 1046 | 130 | 359 | 2050 |
| motor arka sağ | 11 | 4 | 897 | 174 | 359 | 1950 |
| X2 şarj → F1 | 9 | 4 | 1114 | 0 | 0 | 1300 |
| fren ön sol | 7 | 1,5 | 705 | 195 | 528 | 1950 |
| fren ön sağ | 7 | 1,5 | 528 | 295 | 528 | 1900 |
| fren arka sol | 7 | 1,5 | 1417 | 178 | 491 | 2600 |
| fren arka sağ | 7 | 1,5 | 1068 | 302 | 491 | 2400 |
| CAN ön sol | 7 | 0,5 | 692 | 254 | 528 | 2000 |
| CAN ön sağ | 7 | 0,5 | 620 | 205 | 528 | 1900 |
| CAN arka sol | 7 | 0,5 | 1269 | 239 | 491 | 2550 |
| CAN arka sağ | 7 | 0,5 | 1156 | 270 | 491 | 2450 |
| kaldırıcı sol | 8 | 2,5 | 841 | 244 | 0 | 1600 |
| kaldırıcı sağ | 8 | 2,5 | 833 | 272 | 0 | 1650 |
| S1 ön stop | 6 | 0,5 | 98 | 259 | 0 | 900 |
| ön tamponlar | 7 | 0,5 | 286 | 114 | 0 | 950 |
| S2 arka stop | 6 | 0,5 | 1768 | 170 | 0 | 2450 |
| arka tamponlar | 7 | 0,5 | 1578 | 215 | 0 | 2350 |
| S3 sol stop | 6 | 0,5 | 712 | 289 | 0 | 1550 |
| S4 sağ stop | 6 | 0,5 | 1023 | 171 | 0 | 1750 |
| S8 şarj kapağı | 6 | 0,5 | 1334 | 266 | 0 | 2150 |
| S9 pim | 5 | 0,5 | 1185 | 208 | 0 | 1950 |
| S10 pim | 5 | 0,5 | 787 | 179 | 0 | 1500 |
| S19 ön kapı | 6 | 0,5 | 460 | 177 | 0 | 1150 |
| batarya 2 + → F15 | 8 | 10 | 158 | 0 | 0 | 350 |
| F15 → lazer kutusu | 8 | 10 | 1362 | 0 | 0 | 1550 |
| batarya 2 − → lazer kutusu | 8 | 10 | 1421 | 0 | 0 | 1600 |
| X8 şarj → F15 | 9 | 4 | 78 | 0 | 0 | 250 |
| lazer modülü gücü | 12 | 6 | 186 | 0 | 0 | 350 |
| modül güvenlik girişi | 7 | 0,5 | 257 | 0 | 0 | 450 |
| S16 bakım kapağı | 6 | 0,5 | 184 | 0 | 0 | 350 |
| X6 muhafaza fişi | 10 | 0,5 | 319 | 0 | 0 | 500 |
| soğutucu gücü | 8 | 2,5 | 339 | 0 | 0 | 500 |
| B10 su akışı, A12 duman | 7 | 0,5 | 342 | 0 | 0 | 550 |
| su gidiş | 18 | hortum | 107 | 0 | 0 | 207 |
| su dönüş | 18 | hortum | 195 | 0 | 0 | 295 |

Toplam kesilecek kablo yaklaşık **57 m** (kablo içindeki damar sayısı ayrı), su hortumu 0,5 m.

Listede olmayanlar: X5 el kumandası, S7 kurma, H1 lamba, H2 ses ve 4G anteni (araçtaki yerleri seçilmedi); H3 ve H4 uyarı lambaları (tepsinin üstünden); bacak üstündeki kısa kablolar.
