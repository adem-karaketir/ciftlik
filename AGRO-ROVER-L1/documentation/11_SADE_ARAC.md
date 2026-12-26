# 11 – Sade ilk araç (0.7, 26 Aralık 2026)

Sahibin kararı: rover sadeleşsin. Amaç, önce **yürüyen ve duran** bir araç yapmak; pahalı parçaları araç tarlada çalıştıktan sonra almak.

## Ne değişti?

| Parça | 0.6 | 0.7 |
|---|---|---|
| Lidar, ön kamera | vardı | çıkarıldı |
| Jetson, RTK, ota bakan kamera, X-Y ünitesi | vardı | görme aşamasına ertelendi; çizimi `--tam` ile duruyor |
| Batarya | 100 Ah, 43 kg | **50 Ah, 25 kg (varsayım)**; gövdede kendi kapağından değişir. *0.10'da gerçek ürün 22 kg; aşağıdaki bölüme bakın* |
| Park freni | 4 × BFK458-14, 80 Nm, 5,2 kg, 50 W | **4 × BFK458-12, 46 Nm, 3,5 kg, 40 W**; yine tekerlek milinde |
| Fren flanşı | Ø178 | Ø150, 3 × M6, daire 132 |
| Tampon kolu | dolu 30 × 30 | boru 30 × 30 × 2 |
| Bilgisayar | Jetson + Raspberry Pi | yalnız Raspberry Pi |

Kalanlar: iz ayarı 90–140 cm, dört motor, salınan ön dingil, kaldırıcı, dört acil stop, gövde.

## Sonuç

| | 0.6 | 0.7 |
|---|---|---|
| Çizilen araç (0.6'da X-Y ile, 0.7'de aletsiz) | 265,8 kg | **225,6 kg**; çapayla 243,8 kg |
| Hesap ağırlığı (40 kg modül + 10 kg küçük parça payıyla) | 309 kg | **276 kg** |
| Aletsiz güç | 667 W | **499 W** |
| Süre, aletsiz / çapada (bir batarya) | 6,1 / 3,7 saat | **4,1 / 2,2 saat** |
| Frenle %10 / %18 / %30 yokuşta pay | – / 2,98 / – | **3,4 / 1,9 / 1,2** |
| Bir fren bozukken %10 / %18 / %30 | – / 2,23 / – | **2,6 / 1,4 / 0,9 (kayar)** |
| Yürüyen araç, %15 payla | (tek kalem) 600 bin – 1 milyon TL | 401–727 bin TL; **0.9'da 448–865 bin TL** (belge 12, 13) |
| Çapa ünitesi | içinde | 14–29 bin TL |
| Görme ve X-Y aşaması | içinde | 104–152 bin TL |

%30 yokuşta bir fren bozulursa araç kayar. **İlk saha sınırı %10 eğimdir**; daha dik yerde takozsuz bırakılmaz.

## Emniyet teli neden kullanılmadı?

Belge 07'de "tel sistemi incelensin, yanları da korur" denmişti. İncelendi: aracın önüne işe yarar yükseklikte gerilen tel, iki tekerlek arasındaki **bitki sırasına** değer; daha yükseğe alınırsa ayağı korumaz. Bu yüzden dört tekerlek tamponu kaldı, kolları hafifledi. **Yan koruma hâlâ açık.** Bu nedenle ilk araç yalnız operatörün basılı tuttuğu kablolu kumandayla sürülür (belge 12); kendi kendine gitmesi yan koruma çözülmeden açılmaz.

## Fren kaynağı ve açık sorular

Kendrion [BFK458-12 ürün sayfası](https://www.kendrion.com/en/productfinder/group/product/brakes/bfk458-12): 24 V, 40 W, 3,5 kg, göbek 20/25 mm, IP55 seçeneği, PWM ile sürülebilir. Bu boyun **fiyatı bulunamadı**; maliyette bir büyüğünün ilan fiyatı üst sınır olarak duruyor. Durağan tutma torku, PWM'de en düşük değer ve fiyat üreticiden yazılı alınmalı.

50 Ah batarya için ilan fiyatı da bulunamadı; 100 Ah ilanından türetildi. Bulunan modeller 21–35 kg, ölçüleri 400–522 mm uzunlukta; 0.10'da kutu gerçek ürüne göre büyütüldü.

## 0.10: gerçek batarya ve kaldırıcı çizime girdi

| | 0.7–0.9 | 0.10 |
|---|---|---|
| Batarya | yer tutucu, 25 kg | [Orbus 48 V 50 Ah](https://www.orbus.com.tr/urun/orbus-48v-50ahlityum-aku-modulu), 480 × 360 × 90 mm, 22 kg; yatık durur, üst kapaktan dümdüz yukarı çıkar |
| Batarya kutusu, dış | ince ve yüksek; raf tipi ürün sığmıyordu | 520 × 410 × 205 mm; üst üste **iki** 50 Ah sığar |
| Gövdenin arkası | y = 604 | 650 mm, yani 46 mm daha uzun |
| Ana şalter | arkada | **sağ yanda**; şarj prizi sol yanda |
| Kaldırıcı | kısa yer tutucu | iki adet [SLA019](https://keskinlerelektronik.com/sla019-24v-150mm-1000n-linear-actuator); üst uç çelik U taşıyıcıda, alt uç hızlı bağlantı plakasında, Ø8 pim |
| Üst kapak | düz | kaldırıcı için kabartmalı; araç yüksekliği 897 mm |
| Çizilen araç, aletsiz / çapayla | 225,6 / 243,8 kg | **226,9 / 245,1 kg** |
| Hesap ağırlığı | 276 kg | **277 kg** |
| Süre, aletsiz / çapada (bir batarya) | 4,1 / 2,2 saat | **3,8 / 2,0 saat** (48 V × 50 Ah; önce 51,2 V sayılmıştı) |

**Düzeltme:** 0.7'deki "kutu 100 Ah'e de yeter" sözü yanlıştı; 43 kg'lık tek 100 Ah batarya sığmıyordu. 100 Ah için iki adet 50 Ah kullanılır; ikisinin birlikte bağlanabildiği satıcıya sorulmalı.

Elle hesap, kaldırıcı başına 2 × 1000 N ile: pimde eğilme 129 MPa, kesme 20 MPa. Şase analizi yeniden çalıştırıldı: çökme 0,74 mm, en yüksek 75 MPa, akmaya güvenlik 2,0 (yük hâlâ 50 kg batarya sayılarak, güvenli tarafta).

Almadan önce satıcıya sorulacaklar: bataryanın sürekli 50 A verdiği (bir kaynak 25 A yazıyor), fişin arkadaki 38 mm boşluğa sığdığı, şarj kesme gerilimi (arama sonucu 54 V). Batarya IP20'dir: suya ve toza karşı koruma bizim kutumuzun işidir. Kaldırıcı stokta yoktu.

## 0.11: elektronik kutusu

Kutu 3 cm derinleşti, içi tek tek cihazlarla çizildi (belge 12). Çizilen araç aletsiz 225,9 kg (0.10'da 226,9). Çakışma denetimi bütün duruşlarda yinelendi, yeni temas yok.

## 0.12: lazerli araç

Lazer modülü, muhafaza, ikinci batarya ve soğutucuyla çizilen araç 292,1 kg. Ayrıntı belge 03, hesap `calculations/lazer_hesap_sonuc.md`. Sade ilk araç değişmedi: aynı araca lazer sonradan takılır.

## Denetim

Sade araç: iz 900 ve 1400, aletsiz ve çapayla; çapa kalkıkken; ±6° salınımda. Tam donanım (`--tam`) aşağıda ve kalkık; kapalı modül kalkık; X-Y ünitesinin 18 konumu. Geçersiz katı yok; yalnız bilinen temaslar var (lastik salınım stoperi, ray ile araba modeli farkı). 0.10'da çakışma denetimi 17 duruşta yinelendi, sonuç aynı; bataryanın yukarı çıkış yolu da açık. Denetimde kaldırıcı ürünü saran sade kalıpla temsil edilir, çünkü satıcının dosyasındaki yüzeyler kapalı katı değildir.

**Yapılmadı:** bacak bilgisayar analizi yeniden çalıştırılmadı (0.6'nın daha ağır yüküyle yapılmıştı, güvenli tarafta). Titreşim, yorulma, gerçek deney ve bağımsız mühendis kontrolü yok.
