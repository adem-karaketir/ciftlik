# 13 – Ürün, fiyat ve bağlantı listesi (0.12, 26 Aralık 2026)

`bom/urun_listesi.py` üretir; Excel hâli `bom/AGRO_ROVER_L1_urun_listesi.xlsx`. **"Sayfadan okundu"**: satıcı sayfası 26 Aralık 2026'da açıldı. Diğer fiyatlar arama sonucudur, doğrulanmadı. Kur: 1 $ = 51,6 TL, 1 € = 55,3 TL. Yurt dışı ürünlerde kargo, gümrük ve KDV hariçtir.

## İlk (yürüyen) araç

| Ürün | Adet | Birim fiyat | Tutar (TL) | Dayanak | STEP | Not |
|---|---|---|---|---|---|---|
| [RobStride 04 teker motoru](https://www.robstride.com/products/robStride04) | 4 | 255 USD | 52.632 | Arama sonucu, doğrulanmadı | Gerçek (3. kişi modeli, ölçüsü üreticiyle aynı) | Kargo ve gümrük hariç |
| [Kendrion INTORQ BFK458-12E park freni, 24 V](https://www.amazon.com/Intorq-Lenze-BFK458-12E-Failsafe-Stator/dp/B00YI2FU10) | 4 | 346 USD | 71.414 | Arama sonucu, doğrulanmadı | Gerçek (üreticinin dosyası) | Yalnız bobinli gövde; disk ve göbek ayrı. Türkiye bayisinden teklif alınmalı |
| [Orbus 48 V 50 Ah LiFePO4 batarya](https://www.orbus.com.tr/urun/orbus-48v-50ahlityum-aku-modulu) | 1 | 33.500 TL | 33.500 | Sayfadan okundu | Yok, ölçüden çizildi | 48×36×9 cm, 22 kg: 0.10 çizimine sığıyor. Şarj kesme 54 V (arama sonucu, motor sınırı 60 V). Sürekli 50 A ve fişin 38 mm boşluğa sığdığı sorulmalı |
| [seçenek: Exelon 48 V 50 Ah](https://www.aldemirsolarmarket.com/urun/exelon-48v-50ah-lifepo4-raf-tipi-lityum-aku) | seçenek | 42.948,09 TL | – | Sayfadan okundu | Yok | Şarj 54–55,5 V, sürekli 50 A, IP56: motora en uygun değerler. Stokta yok; 48×45×13 cm, 0.10 kutusuna da sığmıyor (derinlik 45 cm) |
| [4.00-8 çapa makinesi teker takımı (çift, 27 mm akslı)](https://www.bakircioglumakina.com/urun/greentech-capa-makinasi-teker-takimi-4-00-x-80-27-mm-sabit-aks) | 2 | 2.749 TL | 5.498 | Sayfadan okundu | Yok, ölçüden çizildi | Aksı kullanılmaz. Bijon dairesi sorulmalı, çizimdeki göbek 100 mm |
| [seçenek: Knott 2.50A×8 jant (lastiksiz)](https://www.knott-trailer-shop.com/rim_2_50ax8.html) | seçenek | 17,44 EUR | – | Sayfadan okundu | Yok, ölçüden çizildi | Çizimdeki jant budur; stokta 1 adet |
| [Sigma profil 40×40 hafif, 8 kanal (metre)](https://www.cnc-marketi.com/urun/sigma-profil-40x40-sigma-profil-8-kanal) | 6 | 785,40 TL | 4.712 | Sayfadan okundu | Gerçek (standart ölçü) | Stokta |
| [Lineer kaldırıcı 24 V, 150 mm, 1000 N (SLA019)](https://keskinlerelektronik.com/sla019-24v-150mm-1000n-linear-actuator) | 2 | 7.800 TL | 15.600 | Sayfadan okundu | Gerçek, araca takıldı (0.10) | Stokta yok. Kapalı boyu 291 mm (delik arası), iki adet; bağlantısı 0.10 çiziminde |
| [Güvenlik rölesi, Pilz PNOZ s4 24 V DC](https://tr.farnell.com/pilz/750104/relay-safety-3pst-no-240vac-6a/dp/1704486) | 3 | 288,47 EUR | 47.857 | Arama sonucu, doğrulanmadı | Aranmadı | KDV hariç. Yalnız biri kesin s4 (SR1). SR2 gecikmeli tip, SE emniyet kenarı rölesi olacak: modeli ve fiyatı ayrı sorulmalı (belge 12) |
| [DC-DC çevirici 48/24 V 20 A, Mean Well DDR-480C-24](https://www.rapidonline.com/mean-well-ddr-480c-24-dc-dc-converter-24v-20a-480w-1-output-1-pc-05-0306) | 1 | 153,89 GBP | – | Sayfadan okundu | Aranmadı | KDV hariç; gerekenden (15 A) büyük |
| [Ana kontaktör 150 A, Schaltbau C310, 12–24 V bobin](https://schaltbau.com/en/product/contactors/c310/) | 2 | – | – | Fiyat bulunamadı | Aranmadı | 0.11: C100 yerine seçildi. Ayna kontak üretici sayfasında yazıyor; tip numarası ve ölçü teklifle doğrulanmalı |
| [Üç konumlu kumanda düğmesi, IDEC HE1G](https://www.idec.com/en-in/safety-explosion-protection/safety-components/grip-switches/he1g-grip-switch) | 1 | – | – | Fiyat bulunamadı | Aranmadı | Acil stoplu tipi seçilecek |
| [Raspberry Pi 5, 8 GB](https://www.robolinkmarket.com/raspberry-pi-5-8gb) | 1 | 13.144,50 TL | 13.144 | Sayfadan okundu | Gerçek | Stokta yok. İlk araçta yalnız kayıt tutar: 1 GB yeter |
| [seçenek: Raspberry Pi 5, 1 GB](https://www.robotistan.com/raspberry-pi-5-1gb-en) | seçenek | 2.586,64 TL | – | Arama sonucu, doğrulanmadı | Aynı kart ölçüsü | Önerilen |
| SKF 6005 rulman (25×47×12) | 8 | – | – | Fiyat aranmadı | Gerçek (3. kişi modeli) | Yerel rulmancıdan |
| 22 mm mantar acil stop ve kutusu | 4 | – | – | Fiyat aranmadı | Genel model | IP65 ve iki NC kontak istenmeli |

## Sonraki aşama: lazer, görme ve X-Y

| Ürün | Adet | Birim fiyat | Tutar (TL) | Dayanak | STEP | Not |
|---|---|---|---|---|---|---|
| [L&A Rugged L&Aser kapalı lazer modülü (0.12)](https://www.laudando.com/world-s-first-laser-weeder-trimmer) | 1 | 25.000 USD | 1.290.000 | Sayfadan okundu | İstenmeli; dış zarfı çizildi | ABD dışına satılıyor. 48 V 19 A, 25 kg, IP65, 500 W dış soğutma ister. Lazer sınıfı ve muhafaza belgesi YAZMIYOR; belgesiz çalıştırılmaz |
| [bitki tanıma modeli (bir ürün için)](https://www.laudando.com/world-s-first-laser-weeder-trimmer) | 1 | 2.500 USD | 129.000 | Sayfadan okundu | – | Bir kez ödenir |
| [seçenek: Opt Lasers Blue Reaper](https://optlasers.com/laser-weeding-systems) | seçenek | – | – | Fiyat bulunamadı | İstenmeli | Robot üreticilerine satılıyor görünüyor (arama sonucu); sayfa otomatik okumaya kapalı |
| [NVIDIA Jetson Orin Nano Super](https://openzeka.com/urun/nvidia-jetson-orin-nano-developer-kit/) | 1 | 31.736,40 TL | 31.736 | Sayfadan okundu | Bulunamadı | Stokta 39 adet |
| [Luxonis OAK-D SR kamera](https://shop.luxonis.com/products/oak-d-sr) | 1 | 329 USD | 16.976 | Arama sonucu, doğrulanmadı | Gerçek (üreticinin dosyası) | Eski ilan; kargo ve gümrük hariç |
| [RTK konum ve yön kiti, ArduSimple](https://www.ardusimple.com/rtk-starter-kits/) | 1 | 414 EUR | 22.894 | Arama sonucu, doğrulanmadı | Yok, yer tutucu | Stokta yok görünüyor |
| [MGN12 ray ve MGN12H araba, 400 mm](https://www.motorobit.com/mgn12-linear-rail-guide-400mm-mgn12h-ball-bearing-block) | 3 | 1.134 TL | 3.402 | Sayfadan okundu | Gerçek (standart ölçü) | Stokta yok |
| [Sigma profil 20×40, 6 kanal (metre)](https://www.cncdunyasi.com/urun/20-40-sigma-profil-kanal-6) | 2 | 270 TL | 540 | Sayfadan okundu | Gerçek (standart ölçü) | Stokta yok; Robolink 918 TL, son 3 adet |
| NEMA 17 motor, 40 mm | 3 | – | – | Fiyat aranmadı | Gerçek (standart ölçü) |  |

Çelik işleri, kablo, şarj cihazı, tampon ve işçilik gibi tahmin kalemleri: `06_MALIYET.md`.
