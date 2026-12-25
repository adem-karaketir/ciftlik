# Ana şase statik analizi (CalculiX 2.21, gerçekten çalıştırıldı)

Yük: 50 kg batarya, 14 kg elektronik, 60 kg modül ve kaldırma, 16 kg gövde; hepsi 2,5 kat dinamik. Mesnet: arka iki takoz, ön salınım traversi. Malzeme S235.

| Eleman (mm) | Eleman sayısı | Yük / tepki (N) | En çok yer değiştirme (mm) | En yüksek gerilme, MPa (yeri) | Hacmin %99,9'u altında (MPa) | Akmaya güvenlik (en yüksek noktada) |
|---|---|---|---|---|---|---|
| 14 | 34583 | 3434 / 3434 | 0.18 | 38 (-296, 379, 572) | 19 | 6.2 |
| 10 (0.3 yeniden) | 61081 | 3434 / 3434 | 0.18 | 54 (299, 376, 573) | 20 | 4.4 |
| 10 (0.4 yeniden, dingil 836) | 61111 | 3434 / 3434 | 0.21 | 60 (-299, 396, 573) | 22 | 3.9 |
| 8 | 93127 | 3434 / 3434 | 0.18 | 62 (-299, 377, 572) | 20 | 3.8 |

**Yorum:** tahmini olarak yeterli. En yüksek nokta arka mesnet köşesindedir ve ağ inceldikçe büyüyor (38 → 62 MPa); yani sayısal yığılmadır, kesin değer sayılmaz. Genel gerilme yaklaşık 20 MPa'da sabittir. Şase bu yüke göre fazla sağlam; hafifletmek için pay var.

**Bu analizde yok:** kaynak dikişleri, yorulma, burulma, kaldırma kulakları, kiriş ve bacaklar. Asıl zayıf nokta şase değil teleskopik kızaktır: 0.3'te 50×50×5'e büyütüldü; pim delikleri düşülmüş elle hesapta en kötü durumda S355 ile güvenlik 2,4.
