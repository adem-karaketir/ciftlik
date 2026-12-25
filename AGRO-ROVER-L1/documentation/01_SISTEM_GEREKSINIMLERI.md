# 01 – Sistem gereksinimleri

Sürüm 0.2 · 25 Aralık 2026. "Durum" sütunu: **H** hesapla doğrulandı, **C** CAD'de ölçüldü, **V** varsayım, **B** açık (henüz yapılmadı).

## Başlangıç değerlerinin sorgulanması

| Parametre | Senin hedefin | Karar | Neden | Durum |
|---|---|---|---|---|
| Uzunluk | 1200 mm | **1300 mm** | 800 mm dingil + 500 mm tekerlek; kısalırsa yokuşta geriye devrilme payı azalır | C |
| Genişlik | 900–1400 mm | **İz (tekerlek ortası) 900–1400**, dış genişlik 1026–1526 mm | Sıra aralığını dış ölçü değil iz belirler: 45 cm × 2 = 900, 45 × 3 = 1350, 70 × 2 = 1400 | C |
| Yükseklik | 850 mm | Gövde **850 mm**, antenlerle 995 mm | RTK anteninin gökyüzünü görmesi gerekir | C |
| Yerden yükseklik | 350–450 mm | Kiriş altı **480 mm**, motor altı 450 mm; bacaklar 178 mm (yalnız sıra arasında) | Kapalı modül kalkıkken altı 190 mm; X-Y ünitesi için bkz. belge 04 | C |
| Ağırlık | 100–150 kg | **≈ 240 kg modülsüz, ≈ 280 kg modüllü** | Yalnız batarya, motor ve tekerlek yaklaşık 87 kg. 100 Ah + 4×4 + ayarlanabilir şase 150 kg'a sığmaz | C + V |
| Motor | 4 × 500 W | **Aynen kalır**, 1:50 redüksiyon | Yerinde dönüş ve gevşek kum torku belirler | H |
| Batarya | 48 V 100 Ah | **Aynen kalır** (modülsüz ilk prototipte 50 Ah yeter) | Modülsüz yaklaşık 9 saat, 1000 W modülle yaklaşık 2,8 saat | H + V |
| Çalışma süresi | 3–4 saat | Modül ≤ 650 W ise sağlanır | Modül gücü üretici verisi gelmeden kesinleşmez | V |
| Transfer hızı | 3–5 km/sa | En çok 5 km/sa (yazılımla sınırlı) | Mekanik üst sınır 5,7 km/sa | H |
| Çalışma hızı | belirlenecek | Mekanik 0,4–0,5 m/s; lazer **ot yoğunluğuna bağlı**, çoğu durumda çok daha yavaş | Bkz. hesap bölüm 8 | H |
| Koruma | IP65 | Elektronik ve batarya kutusu IP65; bütün araç için IP54 | Kaldırma açıklığı yüzünden bütün gövde IP65 olamaz | B |
| Çalışma eğimi | – | En çok 10° (%18) | Statik sınır en az 32,1°; dinamik pay bırakıldı | H |

## İşlevsel gereksinimler

| No | Gereksinim | Doğrulama |
|---|---|---|
| G-01 | İz 900–1400 mm, 50 mm adımla, aletle ayarlanır | CAD: 900 ve 1400 konumları denendi; **pim delikleri henüz yok** |
| G-02 | Ön dingil ±6° salınır; dört tekerlek engebede yerde kalır | CAD çakışma kontrolü; pim emniyeti eksik |
| G-03 | Modül 150 mm kalkar, hızlı bağlantı plakasından sökülür | CAD |
| G-04 | Enerji kesilince araç kendini tutar (yaylı park freni, tekerlekte ≥ 50 Nm) | Faz 1 testi |
| G-05 | Acil durdurma her köşeden erişilir; tahrik ve modül enerjisini yazılımdan bağımsız keser | **CAD 0.1 karşılamıyor** (bkz. `safety/01`); Faz 2 testi |
| G-06 | İşlem modülü, güvenlik doğrulaması bitmeden enerjilenmez | Faz kapısı |
| G-07 | Bitki tanıma ilk aşamada yalnız görüntüde işaretler; kararsızsa işlem yapmaz | Faz 3 testi |
| G-08 | İnternet yokken görev sürer; bulut güvenlik zincirini etkileyemez | Faz 8 testi |

## Ürün uygunluğu (ilk değerlendirme)

Sıra araları: şeker pancarı 45 cm ve patates 70–75 cm kaynaktan; **diğerleri genel tarım bilgisidir, yerinde ölçülmeli.**

| Ürün | Sıra arası | İz ayarı | Uygun dönem | Kısıt | Uygunluk |
|---|---|---|---|---|---|
| Kabak (çerezlik) | ~ 80–150 cm | 1400, tek sıra ortada | Çıkıştan kol atmaya kadar | Kollar yayılınca tekerlek ezer | Yüksek, kısa dönem |
| Patates | 70–75 cm | 1400–1500, iki sıra | Çıkış; ilk boğaz doldurmadan önce | Sırt yüksekliği; 75 cm için 1500 iz gerekir (**mevcut sınır 1400**) | Orta |
| Şeker pancarı | 45 cm (en çok 50) | 900 veya 1350 | 2–8 yaprak | Sıra kapanınca biter | **En yüksek** |
| Mısır | ~ 70 cm | 1400, iki sıra | Boy 40 cm'ye kadar | Sonra kirişe değer | Yüksek, erken dönem |
| Soğan | ~ 20–40 cm, yastıkta | Yastığa göre 1200–1400 | Çıkıştan itibaren uzun | Sık ekimde tanıma zor | Orta – yüksek (el işçiliği çok) |
| Salep | sık, yastıkta | Yastığa göre | Erken dönem | Bitki değerli ve alçak; hata pahalı | Yalnız haritalama ile başla |
| Adaçayı | ~ 40–70 cm | 900–1400 | Dikimden sıra kapanana kadar | Çok yıllık, odunsu dip | Orta |
| Diğer tıbbi/aromatik | değişken | – | Tesis yılı | Her tür için ayrı veri seti | Tür bazında |

**Arazi:** kuru–tavlı işlenmiş toprak uygun. Islak killi toprakta çalışılmaz (batma, sıkıştırma). 15 cm'den büyük taş bacağa vurabilir. Orta kabin (500 mm modül) 70 cm'de iki sıranın üstünü örtmez; bunun için 2 × 420 mm modüllü geniş takım gerekir (sonraki aşama).
