# Gerçek ürünler (0.4)

Dosya kaynakları ve lisanslar: `cad/urunler/KAYNAKLAR.md`. Fiyat ve Türkiye'de bulunabilirlik **doğrulanmadı**.

## Modele takılanlar

| Yer | Ürün | Adet | Not |
|---|---|---|---|
| Tekerlek motoru | RobStride 04, 48 V | 4 | Sürekli 40 Nm (345×345 mm soğutucu levhayla), tepe 120 Nm, 1,42 kg; [üretici kılavuzu](https://github.com/RobStride/Product_Information). İçinde 9:1 dişli ve sürücü var |
| Tekerlek rulmanı | SKF 6005 (25×47×12) | 8 | Eski 25×40×10 ölçüsü standart değildi; yuva 47 mm'ye büyütüldü |
| Ön kamera | Luxonis OAK-D Pro W | 1 | |
| Ot kamerası | Luxonis OAK-D SR | 1 | Yakın mesafe, aşağı bakar |
| X-Y rayları | MGN12 ray ve MGN12H araba | 3 + 3 | Standart ölçü |
| X-Y motorları | NEMA 17, 40 mm | 3 | Standart ölçü |
| Acil durdurma | 22 mm mantar, kutulu | 4 | Genel model; IP65 ve çift kontak alırken aranmalı |
| Kart | Raspberry Pi 5 | 1 | Yardımcı kart. Görüntü işleme için düşünülen Jetson Orin Nano kartının uygun modeli bulunamadı, `07_elektronik_icerik` payındadır |

## Dosyası bulunamayanlar (çizim hâlâ yer tutucu)

- **Lidar:** RPLIDAR S2 düşünülüyor. Üretici sitesinde IGS var ama sunucusu indirmeyi reddetti (403); elle indirilip eklenebilir.
- RTK anteni, 48 V 100 Ah batarya, ana şalter ve sigorta, elektrikli kaldırıcı, lastik ve jant.
- Kasnaklar kendi çizimimizdir.

## Tasarımda değişenler

- Motor 120 mm çapında ve kısa: motor plakası RobStride delik düzenine (12 × M5, R57,6) göre yeniden çizildi.
- Motor ekseni 490 → 468 mm'ye indi. Ön dingil 6° yatınca motor şaseye çarpıyordu; şimdi en az 10,5 mm boşluk var.
- Dingil açıklığı 800 → 836 mm oldu; X-Y ünitesiyle motor arasındaki 25 mm korundu.
- CAD ağırlığı 267 → 256 kg; modül payı ve çizilmeyenlerle 305 kg.

## Açık konular

1. **Motorun park freni yok.** %30 yokuşta tekerlek başına yaklaşık 54 Nm tutan ayrı bir yaylı fren gerekir.
2. **Batarya gerilimi:** motor sınırı 60 V. 16 hücreli LiFePO4 doluyken 58,4 V olur; 15 hücreli batarya veya fren direnci gerekir.
3. **Isınma:** yerinde dönüş tekerlekte 80 Nm ister, sürekli değer 76 Nm'dir. Birkaç saniyelik dönüş tepe değerle karşılanır; uzun dönüş ısıtır. Bacağın soğutucu yerine geçtiği doğrulanmadı.
4. **Su ve toz:** motor standart hâliyle IP52; tarla için koruma veya IP67 sipariş gerekir.
5. Ray ile araba modelleri ayrı kaynaktan geldiği için 0,3 mm iç içe görünür (51 ve 25 mm³); gerçek takımda olmaz.

## Denetim

Çarpışma denetimi ürünleri saran basit kalıplarla yapıldı (`--basit`; kalıplar `cad/kalip_kontrol.py` ile ölçüldü, dışarıda kalan en çok 33 mm³ acil stop kutusunun köşesinde). İz 900–1400, kalkık, ±6° salınım ve 18 kafa konumu: madde 5 ve bilerek ezilen lastik stoper dışında çakışma yok. Şase analizi yeni dingille tekrarlandı: en yüksek gerilim 60 MPa, çökme 0,21 mm.
