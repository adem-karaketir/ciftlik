# Taşıyıcı dayanım hesabı (0.17)

> `calculations/tasiyici_hesap.py` üretir. Elastik çubuk çerçeve; program ankastre çubukta elle çözümle karşılaştırıldı. **Mühendis onayı ve deney yerine geçmez.**

Yük varsayımı: soğutucu 20 kg (su ve ürün payıyla), lazer kutusu 12 kg, tepsi 1.7 kg. Malzeme S235, akma 235 MPa.

## Eski hâl (0.14–0.16) yetmiyordu

Yalnız 4 mm alüminyum tepsi iki yandan taşıyordu. Dururken ortası 8.6 mm çöker, sert çukurda 174 MPa olur (EN AW-5083 H111 akma sınırı yaklaşık 125 MPa) ve yaklaşık 5 Hz ile sallanır.

## Yeni hâl: iki enine çelik kiriş (20 × 30 × 2) ve yan bağlar (20 × 20 × 2)

| Durum | En yüksek gerilme (MPa) | Nerede | Akmaya güvenlik | Düşey çökme (mm) | Yana kayma (mm) |
|---|---|---|---|---|---|
| Duruyor | 8 | dikme | 30.6 | 0.05 | 0.01 |
| Sert çukur: düşey 5 kat | 38 | dikme | 6.1 | 0.23 | 0.03 |
| Yandan 2 g + düşey 1 kat | 26 | dikme | 9.2 | 0.06 | 0.11 |
| Öne 2 g + düşey 1 kat | 36 | dikme | 6.5 | 0.14 | 0.17 |
| Çukur ve yan darbe birlikte: düşey 2,5 kat + yandan 1 g | 26 | dikme | 9.2 | 0.12 | 0.06 |

Yaklaşık doğal titreşim: düşey 73 Hz, yana 68 Hz, öne-arkaya 54 Hz.

## Elektronik çekmecesinin taşıyıcı sacı (3 mm)

- Kapalı, düşey 5 kat: 6 MPa.
- Kapalı, yandan 2 g: 24 MPa.
- Kutu tam çekiliyken kızak ucundaki devirme etkisi yaklaşık 34 Nm; kızak çifti 45 kg sınıfıdır, **çekilmiş kutuya yaslanılmaz.**

**Kapsam dışı:** kaynak ve cıvata, uzun süreli titreşim yorulması, lastik takozların etkisi, gerçek soğutucu ağırlığı, tarla ivme ölçümü. Darbe katsayıları varsayımdır.
