# Lazerli araç: ön hesap (0.15)

> `calculations/lazer_hesap.py` üretir. Modül verisi L&A broşüründendir; soğutucu gücü (300 W) ve ot başına enerji varsayımdır.

## Ağırlık

- Araç, lazer modülü, iki batarya ve soğutucuyla yaklaşık **315 kg** (çizilen 305 + çizilmeyen 10).
- Tekerlek başına ortalama yük 774 N. Ağırlık merkezi yerden 539 mm.
- %20 yokuş, işlenmiş tarla: tekerlek başına 54 Nm gerekir, motor sürekli 76 Nm verir.
- Park freni: %18 yokuşta 28 Nm gerekir, fren 46 Nm (1.7 kat); bir fren arızalıysa 1.2 kat.

## Enerji (iki ayrı batarya, her birinden 1,9 kWh kullanılır)

| Yük | W |
|---|---|
| Yürüyüş, tam hızda | 273 |
| Aracın elektroniği | 100 |
| Park frenlerini açık tutma | 160 |
| Lazer modülü, en çok (48 V × 19 A) | 912 |
| Soğutucu (varsayım) | 300 |
| **Toplam, en çok** | **1745** |

- 0.13 kararı: her bataryanın işi ayrı (belge 14). Lazer bataryası, lazer hep en çok güçte çalışırsa yaklaşık **1.6 saat**; araç bataryası 3.6 saat yeter. Süreyi lazer bataryası belirler.
- İki batarya yan yana bağlansaydı 2.2 saat olurdu. Doluluk farkından doğan denetimsiz akım ve üretici izni belirsiz olduğu için seçilmedi.
- En yüksek akım: araç bataryasından 46 A (satıcı 50 A'yı yazılı onaylamalı), lazer bataryasından 25 A.

## Hız

Modülün çalışma eni 356 mm (14 inç), araç en çok 0.4 m/s. Kayıp sayılmadı; gerçek değer daha düşüktür.

| Ot başına enerji | Saniyede ot | 5 ot/m² | 20 ot/m² | 80 ot/m² |
|---|---|---|---|---|
| 100 J | 2.4 | 512 m²/saat | 423 m²/saat | 106 m²/saat |
| 300 J | 0.8 | 512 m²/saat | 141 m²/saat | 35 m²/saat |

Üretici, ot başına 50–800 ms yazıyor; 235 W ile bu 12–188 J eder ve varsayımla aynı mertebededir. **Bir dekar, orta otta (20 ot/m²) yaklaşık 2,4–7 saat sürer.** Hızı araç değil lazer belirler.
