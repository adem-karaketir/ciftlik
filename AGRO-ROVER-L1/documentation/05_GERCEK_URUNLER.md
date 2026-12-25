# Gerçek ürünler (0.5)

Dosya kaynakları ve lisanslar: `cad/urunler/KAYNAKLAR.md`. Fiyat ve Türkiye'de bulunabilirlik **doğrulanmadı**.

## Modele takılanlar

| Yer | Ürün | Adet | Not |
|---|---|---|---|
| Tekerlek motoru | RobStride 04, 48 V | 4 | Sürekli 40 Nm (345×345 mm soğutucu levhayla), tepe 120 Nm, 1,42 kg; [üretici kılavuzu](https://github.com/RobStride/Product_Information). İçinde 9:1 dişli ve sürücü var |
| Tekerlek rulmanı | SKF 6005 (25×47×12) | 8 | Eski 25×40×10 ölçüsü standart değildi; yuva 47 mm'ye büyütüldü |
| Park freni | Kendrion INTORQ BFK458-14, 24 V | 4 | [Üretici](https://www.kendrion.com/en/productfinder/group/product/brakes/bfk458-14-1): 5,2 kg, 50 W, Ø169 mm, mil 20/25/30 mm. 60 Nm çalışma, 80 Nm tutma ayarı; tutma ayarı seçildi. STEP üreticinin kendisinden |
| Şase | Sigma 40×40 hafif, 8 mm kanal | 5,4 m | Standart ölçü; 1,77 kg/m, Ix 9,26 cm⁴ (dosyadan ölçüldü) |
| X-Y çerçevesi | Sigma 20×40, 6 mm kanal | 1,7 m | Standart ölçü |
| Lastik | 5.00-10 traktör dişli, 6 kat | 4 | **STEP yok, ölçüden çizildi.** Ø507 × 140 mm, en çok 330 kg: arama sonucundaki satıcı tablosundan (Antstone), sayfadan doğrulanamadı |
| Jant | 3.00D-10 sac jant, 4 delik, 100 mm daire | 4 | **STEP yok, ölçüden çizildi.** Delik düzeni [10 inç 4×100 jant](https://westerntowing.co.uk/product/wheel-rim-10-inch-4-stud-100mm-pcd/) örneğinden; traktör jantlarında farklı olabilir |
| Ön kamera | Luxonis OAK-D Pro W | 1 | |
| Ot kamerası | Luxonis OAK-D SR | 1 | Yakın mesafe, aşağı bakar |
| X-Y rayları | MGN12 ray ve MGN12H araba | 3 + 3 | Standart ölçü |
| X-Y motorları | NEMA 17, 40 mm | 3 | Standart ölçü |
| Acil durdurma | 22 mm mantar, kutulu | 4 | Genel model; IP65 ve çift kontak alırken aranmalı |
| Kart | Raspberry Pi 5 | 1 | Yardımcı kart. Görüntü işleme için düşünülen Jetson Orin Nano kartının uygun modeli bulunamadı, `07_elektronik_icerik` payındadır |

## Dosyası bulunamayanlar (çizim hâlâ yer tutucu)

- **Lidar:** RPLIDAR S2 düşünülüyor. Üretici sitesinde IGS var ama sunucusu indirmeyi reddetti (403); elle indirilip eklenebilir.
- RTK anteni, 48 V 100 Ah batarya, ana şalter ve sigorta, elektrikli kaldırıcı.
- Kasnaklar kendi çizimimizdir.

## Tasarımda değişenler

- Motor 120 mm çapında ve kısa: motor plakası RobStride delik düzenine (12 × M5, R57,6) göre yeniden çizildi.
- Motor ekseni 490 → 468 mm'ye indi. Ön dingil 6° yatınca motor şaseye çarpıyordu; şimdi en az 10,5 mm boşluk var.
- Dingil açıklığı 800 → 836 mm oldu; X-Y ünitesiyle motor arasındaki 25 mm korundu.
- CAD ağırlığı 267 → 256 kg; modül payı ve çizilmeyenlerle 305 kg.

## Açık konular

1. **Fren elektriği:** dört fren açık kalmak için 200 W çeker; 100 Ah bataryayla süre 8,8 saatten 5,9 saate iner. Üretici PWM ile kısılabildiğini yazıyor; değer sorulmalı. Fren en çok IP55'tir, kapak körüğü gerekir.
2. **Batarya gerilimi:** motor sınırı 60 V. 16 hücreli LiFePO4 doluyken 58,4 V olur; 15 hücreli batarya veya fren direnci gerekir.
3. **Isınma:** yerinde dönüş tekerlekte 90 Nm ister, sürekli değer 76 Nm'dir. Birkaç saniyelik dönüş tepe değerle karşılanır; uzun dönüş ısıtır. Bacağın soğutucu yerine geçtiği doğrulanmadı.
4. **Su ve toz:** motor standart hâliyle IP52; tarla için koruma veya IP67 sipariş gerekir.
5. Ray ile araba modelleri ayrı kaynaktan geldiği için 0,3 mm iç içe görünür (51 ve 25 mm³); gerçek takımda olmaz.
6. **Tekerlek rulmanı sınırda:** 140 mm lastik yükü dışarı taşıdı. SKF 6005'in statik güvenliği 2,5 kat yükte 1,11; çapraz iki tekerlekte 5 kat darbede sınır aşılır. Daha büyük rulman (6205/6305) seçilmeli.
7. **Lastik ve jant alınmadan önce** delik düzeni, göbek deliği ve dış ölçü satıcıdan alınmalı; göbek ona göre işlenir.

## 0.5'te değişenler

- Fren tekerlek miline bağlandı: zincir kopsa da tutar. %18 yokuşta güvenlik 2,1 (bir fren bozukken 1,6), %30'da 1,3 (bir fren bozukken 0,99: tutmaz).
- Şase kaynaklı çelik kutudan cıvatalı sigmaya döndü (şase ≈ 18 → 10 kg). Teleskopik kiriş, kızak ve bacaklar çelik kaldı: iç içe kayan ve en zorlanan parçalar sigmadan yapılamaz.
- Toplam 339 kg (modül payıyla). Artış frenler, geniş lastik, jant ve fren flanşlarından.
- Altta geçiş: fren iz 900'de sıranın üstüne gelir, yerden 165 mm; X-Y ünitesinin fırçası zaten 130 mm'dedir.

## El arabası tekeri araştırması

- [Rolko LSK405](https://www.rolko.shop/industry/wheels-and-castors/wheels-with-pneumatic-tyre/lsk405) (sayfadan okundu): 4.00-8, Ø400 × 100 mm, 220 kg, 25 mm bilyalı göbek, göbek boyu 75 mm.
- Bu teker serbest döner: motor ve fren milden tutamaz. Göbeği değişmeden kullanılamaz. Ayrıca aracı 53 mm alçaltır; frenin altı 165 → yaklaşık 112 mm olur.
- Mili tahrikli, piyasada bulunan karşılığı **çapa makinesi teker takımıdır** (4.00-8 ve 5.00-10, jantlı ve akslı satılıyor). Modeldeki 5.00-10 bu sınıftandır. Göbek ölçüsü satıcıdan alınmalı.
- Hazır STEP: Fallshaw, GrabCAD, 3DfindIT otomatik erişimi reddetti; dosya elle indirilirse eklenir.

## Tekerlek aralığı ayarı

**Karar: 90–140 cm, 5 cm adımla (sahip onayladı).** İki yan birlikte veya ayrı ayarlanır. Araç krikoya alınır, her bacakta iki pim çekilir, bacak kaydırılır, pimler takılır. 3D sayfada `tekerlek_araligi` ile gösterilir (bir yanın kayması, 0–250 mm). Görüntü: `renders/png/06_genislik_ayari.png`.

## Denetim

Çarpışma denetimi ürünleri saran basit kalıplarla yapıldı (`--basit`; fren kalıbının dışında yalnız cıvata ve kenar uçlarında birkaç mm kalır; kalıplar `cad/kalip_kontrol.py` ile ölçüldü, dışarıda kalan en çok 33 mm³ acil stop kutusunun köşesinde). İz 900–1400, kalkık, ±6° salınım ve 18 kafa konumu: madde 5 ve bilerek ezilen lastik stoper dışında çakışma yok. Sigma şase analizi (eşdeğer kutu kesit, iki ağ): en yüksek 66 MPa, akmaya güvenlik 2,3 (150 MPa kabulü), çökme 0,70 mm. Kanal ağzı ve cıvata yerel gerilmesi bu analizde yok.
