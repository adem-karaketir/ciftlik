# 10 – İş planı ve kararlar

Canlı hesap: `business/AGRO_ROVER_L1_is_modeli.xlsx` (sarı hücreleri değiştirin). Aşağıdakiler bugünkü varsayımlarla çıkan sonuçtur, garanti değildir.

## Sonuç: neyi satmalıyız?

| Bir robot, 60 günlük sezon | Sıra arası çapa | Sıra üstü, fide sebze | Sıra üstü, tohumla ekilen soğan |
|---|---|---|---|
| Azalan işçilik, dekar başına | 635 TL | 649 TL | **2.470 TL** |
| Sezonluk tasarruf | 248 bin TL | 106 bin TL | **402 bin TL** |
| Prototip maliyetiyle geri ödeme | 14,3 yıl | ödemez | **4,2 yıl** |
| Seri üretim fiyatıyla geri ödeme | 8,5 yıl | ödemez | **3,1 yıl** |

1. **Yalnız sıra arası çapa için bu robot yapılmaz.** 5 yıllık ömürde parasını çıkarmaz; traktörü olan çiftçi bu işi zaten ucuza yapar.
2. **Para sıra üstünde ve tohumla ekilen, elle ot alması uzun süren üründe:** soğan, havuç, benzerleri. Hollanda verisinde soğanda dekara 17,5 saat, fidede 4,6 saat el emeği var.
3. X-Y mekanizması doğru fikir. **Eksik olan ucundaki alettir:** bugün yalnız işaret ışığı var. Lazer modülü bulunana kadar mekanik sıra üstü alet (küçük döner çapa veya kesici) tasarlanmalı.
4. Çapa ünitesi atılmaz: aracı ilk günden işe yarar yapar ve lazerin bakacağı alanı üçte bire indirir.

En belirsiz üç girdi: ünitenin saniyede temizlediği ot, yılda çalışılan gün, soğandaki gerçek el emeği. Benzer bir araştırma robotu metre başına 87 saniye harcıyor (belge 07); bizim varsayımımız 3 saniye, yani **iyimser**. Hızda 1 yerine 0,5 ot/s çıkarsa soğanda bile en yüksek yatırım yaklaşık 436 bin TL'ye iner.

> 0.10: gerçek bataryanın gerilimi 48 V olduğundan süre kısaldı; günlük çalışma 7,4 yerine 6,7 saat alındı. Geri ödeme bu yüzden uzadı (0.9'da 10,3 / 6,6 ve 3,5 / 2,7 yıl idi).

## 0.12: lazer ana hedef

- Lazer aşaması 1,78–2,50 milyon TL; yürüyen araçla birlikte **2,23–3,37 milyon TL** (0.15; 0.14'te güvenlik hattı kalemlere ayrıldı) (uzman ve belgelendirme hariç).
- Yukarıdaki soğan tasarrufu (sezonda 402 bin TL) lazerde de tutarsa geri ödeme kabaca **5–8 yıl**. Bu, 1 ot/s varsayımına bağlıdır ve bakım farkı sayılmadı: **tek prototip kâr için değil, kanıt için yapılır.** Çok otlu tarlada lazer yavaş kalır.
- Bu yüzden modül parası en son harcanır: önce 10 çiftçi görüşmesi, sonra yürüyen araç, sonra üreticinin yazılı güvenlik belgesi.

## Yol haritası ve durma noktaları

| Aşama | İş | Harcama (tahmin) | Devam şartı; tutmazsa dur |
|---|---|---|---|
| 0. Sahaya sor | 10 soğan ve havuç üreticisiyle görüş; dekara kaç yevmiye? | yol parası | En az 5'i dekara 2.000 TL'den çok ödüyor |
| 1. Tek bacak | Bir bacak, motor, fren, teker; tezgâhta yük ve ısı | 60–110 bin TL | Motor ısınması ve fren testi geçer |
| 2. Yürüyen araç | Dört teker, batarya, kumanda; yapay zekâ yok | 390–750 bin TL daha (0.9'da toplam 448–865 bin) | Tarlada %10 eğim, 3 saat, acil duruş |
| 3. Çapa | Çapa ünitesi, çekiş ölçümü | 14–29 bin TL | Çekiş 750 N altında |
| 4a. Lazer yuvası | Muhafaza, zemin anahtarları, güvenlik hattı (belge 14), enerjisiz modül | 72–192 bin TL (0.14) | Etek tarlada kapanıyor, fide zarar görmüyor |
| 4b. Lazer | Gerçek modül, soğutucu, ikinci batarya | 1,7–2,3 milyon TL (0.12) | Sınıf belgesi ve uzman onayı **önceden** elde |
| 4. (yedek yol) Görme ve sıra üstü | Kamera, X-Y, mekanik uç | 150–300 bin TL | En az 1 ot/s, bitki kaybı %3'ten az |
| 5. İlk müşteri | Satış yok; hizmet olarak 2–3 çiftçide sezon | – | Çiftçi ikinci sezon için para veriyor |

Büyük para ancak aşama 1 geçince harcanır.

## Destekler

KKYDP kaynaklarında tarım robotları ve akıllı tarım kapsamda, hibe %50–70 görünüyor; 17. etap başvurusu 2026 Nisan–Temmuz'da alınmış, **2027 takvimi açıklanmamış**. Bu hibe çiftçinin makine almasına yarar; bizim geliştirmemiz için TÜBİTAK Ar-Ge programlarına bakılmalı. Tutar ve şartlar resmî tebliğden doğrulanmalı.

## Gönderilmeye hazır sorular (gönderilmedi)

**Kendrion / fren satıcısı:** BFK458-12, 24 V DC, 46 Nm tutma freni için 4 adet fiyat ve süre? Açıldıktan sonra 12 V tutma gerilimine izin var mı, titreşimde en düşük değer nedir? Toz körüğü ve IP sınıfı? Elle açma koluyla mı gelir?

**RobStride:** 04 modelinde çıkış flanşının radyal ve devrilme momenti sınırı? 50 V'ta 30 d/dk'da sürekli tork? IP67 seçeneği ve 4/40 adet fiyatı?

**L&A (İngilizce, gönderilmedi):** "We are building a small electric field robot in Türkiye and are interested in one Rugged L&Aser module. Could you please tell us: (1) do you sell and support it in Türkiye, price and lead time; (2) laser class of the module and test report to IEC 60825-1; (3) required enclosure, skirt and interlock conditions; (4) working distance from lens to soil and tolerance; (5) outer dimensions and a STEP file; (6) safety input wiring; (7) coolant temperature and flow; (8) results in onion and carrot; (9) any restriction on sale due to pending legal matters?"

**Lazer modülü üreticileri:** Ayrı satılan, muhafazalı ve IEC 60825-1 sınıfı raporlu modülünüz var mı? Ağırlık, güç, soğutma, güvenlik kilidi, toprak yüzeyinde sızıntı ölçümü ve fiyat?

## Kaynaklar

[Yevmiye 2026](https://www.dunya.com/ekonomi/tarim-iscilerinin-yeni-yevmiyesi-belli-oldu-haberi-842065) · [Ankara 2026 çapa ücretleri](https://mansetankara.com/ozel-haber/ankarada-2026-hasat-sezonu-ucretleri-aciklandi-bicerdover-fiyatlari-ve-265603h) · [Sıra üstü el emeği derlemesi](https://onlinelibrary.wiley.com/doi/full/10.1111/j.1365-3180.2008.00629.x) · [KKYDP](https://www.hibeprojeleri.com/post/kkydp-2026-basvuru-tebligi-ve-akilli-tarim) · [Robot bakım oranı](https://robotomated.com/learn/cost/agricultural-robot-cost-guide)
