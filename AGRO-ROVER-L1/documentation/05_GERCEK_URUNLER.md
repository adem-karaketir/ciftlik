# Gerçek ürünler (0.5; fren 0.7, batarya ve kaldırıcı 0.10)

> Ön kamera, ot kamerası, X-Y parçaları, lidar ve RTK 0.7'de ilk araçtan çıktı; `--tam` çiziminde durur.

Dosya kaynakları ve lisanslar: `cad/urunler/KAYNAKLAR.md`. Fiyat ve Türkiye'de bulunabilirlik **doğrulanmadı**.

## Modele takılanlar

| Yer | Ürün | Adet | Not |
|---|---|---|---|
| Tekerlek motoru | RobStride 04, 48 V | 4 | Sürekli 40 Nm (345×345 mm soğutucu levhayla), tepe 120 Nm, 1,42 kg; [üretici kılavuzu](https://github.com/RobStride/Product_Information). İçinde 9:1 dişli ve sürücü var |
| Tekerlek rulmanı | SKF 6005 (25×47×12) | 8 | Eski 25×40×10 ölçüsü standart değildi; yuva 47 mm'ye büyütüldü |
| Park freni | Kendrion INTORQ BFK458-12, 24 V | 4 | 0.7'de 14 boyundan küçültüldü. [Üretici](https://www.kendrion.com/en/productfinder/group/product/brakes/bfk458-12): 3,5 kg, 40 W, Ø152 mm, mil 20/25 mm; 32 Nm çalışma, 46 Nm tutma ayarı. STEP üreticinin kendisinden |
| Şase | Sigma 40×40 hafif, 8 mm kanal | 5,4 m | Standart ölçü; 1,77 kg/m, Ix 9,26 cm⁴ (dosyadan ölçüldü) |
| X-Y çerçevesi | Sigma 20×40, 6 mm kanal | 1,7 m | Standart ölçü |
| Lastik | 4.00-8 traktör desenli, 4 kat (EMES T-SBRH 4.00-8x25 4PR el arabası tekeri ile aynı lastik) | 4 | **STEP yok, ölçüden çizildi.** Ø400 × 100 mm; [satıcı](https://www.e-tekerlek.com/bilya-rulmanli-havali-traktor-desenli-havali-tekerlek-cap400-t-sbrh-400-8x25-4pr) (arama sonucundan). Aynı ebatta 220 kg: [Rolko LSK405](https://www.rolko.shop/industry/wheels-and-castors/wheels-with-pneumatic-tyre/lsk405) (sayfadan okundu); EMES'in taşıma değeri bulunamadı |
| Jant | [Knott 401716.001](https://www.knott-trailer-shop.com/rim_2_50ax8.html), 2.50A×8 sac | 4 | **STEP yok, ölçüden çizildi.** 4 delik, 100 mm daire, orta delik 60 mm, kaçıklık 0, 275 kg, 1,43 kg (arama sonucundan). Türkiye'deki çapa jantlarında daire 70, 78 veya 98 mm olabiliyor: alınan janta göre göbek değişir |
| Ön kamera | Luxonis OAK-D Pro W | 1 | |
| Ot kamerası | Luxonis OAK-D SR | 1 | Yakın mesafe, aşağı bakar |
| X-Y rayları | MGN12 ray ve MGN12H araba | 3 + 3 | Standart ölçü |
| X-Y motorları | NEMA 17, 40 mm | 3 | Standart ölçü |
| Acil durdurma | 22 mm mantar, kutulu | 4 | Genel model; IP65 ve çift kontak alırken aranmalı |
| Batarya (0.10) | [Orbus 48 V 50 Ah](https://www.orbus.com.tr/urun/orbus-48v-50ahlityum-aku-modulu) | 1 | **STEP yok, ölçüden çizildi.** 480 × 360 × 90 mm, 22 kg, IP20; şarj kesme 54 V (arama sonucundan) |
| Kaldırıcı (0.10) | [SLA019, 24 V, 150 mm, 1000 N](https://keskinlerelektronik.com/sla019-24v-150mm-1000n-linear-actuator) | 2 | Satıcının kendi STEP dosyası; delik arası kapalı 291,4 mm. Dosyanın yüzeyleri kapalı katı değil: resimlerde gerçek biçim, denetimde ve 3D sayfada sade kalıp kullanılır |
| Kart | Raspberry Pi 5 | 1 | Yardımcı kart. Görüntü işleme için düşünülen Jetson Orin Nano kartının uygun modeli bulunamadı, ilk araçta yoktur; 0.11 kutu yerleşiminde yeri ayrılmadı |

## Dosyası bulunamayanlar (çizim hâlâ yer tutucu)

- **Lidar:** RPLIDAR S2 düşünülüyor. Üretici sitesinde IGS var ama sunucusu indirmeyi reddetti (403); elle indirilip eklenebilir.
- RTK anteni, ana şalter ve sigorta.
- **Batarya:** Orbus'un STEP dosyası yok; 480 × 360 × 90 mm ölçüsünden çizildi (0.10).
- Kasnaklar kendi çizimimizdir.

## Tasarımda değişenler

- Motor 120 mm çapında ve kısa: motor plakası RobStride delik düzenine (12 × M5, R57,6) göre yeniden çizildi.
- Motor ekseni 490 → 468 mm'ye indi (0.6'da zincir detayıyla 470 mm). Ön dingil 6° yatınca motor şaseye çarpıyordu; şimdi en az 10,5 mm boşluk var.
- Dingil açıklığı 800 → 836 mm oldu; X-Y ünitesiyle motor arasındaki 25 mm korundu.
- CAD ağırlığı 267 → 256 kg; modül payı ve çizilmeyenlerle 305 kg.

## Açık konular

1. **Fren elektriği:** dört fren açık kalmak için 160 W çeker (0.7); 50 Ah bataryayla aletsiz süre 3,8 saat, tutma gücü düşürülürse 5,1 saat. Üretici PWM ile kısılabildiğini yazıyor; değer sorulmalı. Fren en çok IP55'tir, kapak körüğü gerekir.
2. **Batarya gerilimi:** motor sınırı 60 V. 16 hücreli LiFePO4 doluyken 58,4 V olur. Orbus'un şarj kesmesi 54 V görünüyor (arama sonucu); satıcıdan yazılı alınmalı.
3. **Isınma:** yerinde dönüş tekerlekte 67 Nm ister, sürekli değer 76 Nm'dir (büyük levhayla; küçük levhayla 66). Birkaç saniyelik dönüş tepe değerle karşılanır; uzun dönüş ısıtır. Bacağın soğutucu yerine geçtiği doğrulanmadı.
4. **Su ve toz:** motor standart hâliyle IP52; tarla için koruma veya IP67 sipariş gerekir.
5. Ray ile araba modelleri ayrı kaynaktan geldiği için 0,3 mm iç içe görünür (51 ve 25 mm³); gerçek takımda olmaz.
6. **Tekerlek rulmanı:** 4.00-8 ile statik güvenlik 1,11'den 1,39'a çıktı. Çapraz iki tekerlekte 5 kat darbede sınır yine aşılır; sahip büyütülmesini istemedi (25 Aralık 2026), prototipte izlenecek.
7. **Jant alınmadan önce** delik sayısı, delik dairesi ve orta delik satıcıdan alınmalı; göbek ona göre işlenir.
8. **Küçük teker** yumuşak toprağa 5.00-10'dan daha çok batar; tarlada denenmeli.

## 0.5'te değişenler

- Fren tekerlek miline bağlandı: zincir kopsa da tutar. %18 yokuşta güvenlik 2,9 (bir fren bozukken 2,2), %30'da 1,8 (bir fren bozukken 1,3). *0.7'de küçük frenle değerler belge 11'de.*
- Şase kaynaklı çelik kutudan cıvatalı sigmaya döndü (şase ≈ 18 → 10 kg). Teleskopik kiriş, kızak ve bacaklar çelik kaldı: iç içe kayan ve en zorlanan parçalar sigmadan yapılamaz.
- Toplam 320 kg (modül payıyla); 0.6'da 309 kg, 0.7'de 276, 0.10'da 277, 0.11'de 276 kg.
- Altta geçiş: kiriş altı 470 mm değişmedi, bacak uzadı. Fren yerden 112 mm; iz 900'de sıraya yakın durur.

## Neden 4.00-8 (el arabası ölçüsü)

| | 5.00-10 (önceki) | 4.00-8 (şimdi) |
|---|---|---|
| Çap × genişlik | 507 × 140 mm | 400 × 100 mm |
| Araç, modüllü | 339 kg | 320 kg |
| Yerinde dönüş, tekerlek başına | 90 Nm | 67 Nm |
| %18 yokuşta fren payı | 2,1 | 2,9 |
| Rulman statik güvenliği | 1,11 | 1,39 |
| Boşta en yüksek hız | 9,6 km/sa | 7,5 km/sa |

Hazır STEP: Fallshaw, GrabCAD ve 3DfindIT otomatik erişimi reddetti; GitHub, step.parts ve ROMI tarla robotunun (aynı ebadı kullanan açık proje) dosyalarında bu ebat yok.

## Tekerlek aralığı ayarı

**Karar: 90–140 cm, 5 cm adımla (sahip onayladı).** İki yan birlikte veya ayrı ayarlanır. Araç krikoya alınır, her bacakta iki pim çekilir, bacak kaydırılır, pimler takılır. 3D sayfada `tekerlek_araligi` ile gösterilir (bir yanın kayması, 0–250 mm). Görüntü: `renders/png/06_genislik_ayari.png`.

## Denetim

Çarpışma denetimi ürünleri saran basit kalıplarla yapıldı (`--basit`; fren kalıbının dışında yalnız cıvata ve kenar uçlarında birkaç mm kalır; kalıplar `cad/kalip_kontrol.py` ile ölçüldü, dışarıda kalan en çok 33 mm³ acil stop kutusunun köşesinde). İz 900–1400, kalkık, ±6° salınım ve 18 kafa konumu: madde 5 ve bilerek ezilen lastik stoper dışında çakışma yok. Sigma şase analizi (eşdeğer kutu kesit, iki ağ): en yüksek 75 MPa, akmaya güvenlik 2,0 (150 MPa kabulü), çökme 0,74 mm (0.10). Kanal ağzı ve cıvata yerel gerilmesi bu analizde yok.
