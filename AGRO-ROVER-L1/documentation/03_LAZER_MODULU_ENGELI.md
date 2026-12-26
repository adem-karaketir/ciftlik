# 03 – Proje engeli: sertifikalı kapalı lazer modülü

**Durum (0.12, 26 Aralık 2026): ENGEL DARALDI, KAPANMADI.** Ayrı satılan, robota takılmak üzere yapılmış bir modül **bulundu**. Lazer sınıfını ve güvenli kullanım şartlarını gösteren belge **bulunamadı**. Lazer artık aracın asıl amacıdır; belge gelmeden çalıştırılmaz.

## Bulunan modül: L&A Rugged L&Aser

| Bilgi | Değer | Dayanak |
|---|---|---|
| Fiyat | modül 25.000 $, bitki modeli 2.500 $ (bir kez) | [üretici sayfası](https://www.laudando.com/world-s-first-laser-weeder-trimmer), okundu |
| Satış | yalnız ABD dışına; Türkiye açıkça yazmıyor | aynı sayfa |
| Işık gücü, tip | 235 W, mavi diyot | [üretici broşürü](https://www.laudando.com/_files/ugd/a20fac_d82192cf370a4e3aba6c9091f6b103d6.pdf), okundu |
| Elektrik | 48 V DC, 19 A | broşür |
| Ağırlık, koruma, bağlantı | 55 lb (25 kg), IP65, 4 × M10 flanş | broşür |
| Çalışma alanı | 14 × 15,5 inç (356 × 394 mm) | broşür |
| Soğutma | dışarıdan 500 W sıvı soğutma ister | broşür |
| Yerleşik güvenlik | anahtarlı kesme, optik kapak, ayrı güvenlik devresi | broşür |
| Görme | kendi kamerası ve bilgisayarı; otu kendi bulur, kendi nişan alır | broşür ve sayfa |
| Dış ölçü | yaklaşık 432 × 203 × 229 mm | arama sonucu, **doğrulanmadı** |
| Yerden çalışma yüksekliği, lazer sınıfı, test raporu | **yazmıyor** | sorulacak |

[Karşılaştırma sitesi](https://agtecher.com/en/laserweeder/) üçten az satıldığını yazıyor; arama sonuçlarında Carbon Robotics ile süren bir hukuk davası geçiyor. İkisi de satın almadan önce araştırılmalı: servis ve yedek parça riski yüksektir.

İkinci aday: [Opt Lasers Blue Reaper](https://optlasers.com/laser-weeding-systems) (320 W'a kadar, 48 V girişli; arama sonucu, fiyat ve sınıf bilinmiyor).

## Araca nasıl yerleşti? (`python cad/agro_rover_l1.py 900 --lazer`)

- Modül gövdenin **içinde**, iki kaldırıcının arasında sabit durur. Modülün içi, optiği ve sürücüsü çizilmedi; satın alınan kapalı kutudur.
- Altında yere inen **ışık muhafazası** var: sabit baca, dört yanı kapalı kutu, kauçuk etek. Mevcut kaldırıcı onu 150 mm kaldırır.
- Dört köşede **zemin anahtarı** var. Biri bile yere değmezse modülün güvenlik girişi kabloyla kesilir; yazılıma bağlı değildir. Bu hattın şeması henüz çizilmedi.
- **X-Y mekanizması neden modülü taşımıyor?** Modül ışığı kendi içinde yönlendiriyor; 25 kg'lık kutuyu gezdirmek gereksiz ve yavaş olur. X-Y çizimi (belge 04) duruyor.
- Sekiz duruş denetlendi: 90 ve 140 cm, aşağıda ve kalkık, ±6° salınım, ayrıca çapalı araç. Yeni çakışma yok.

## Açık kalan en önemli sorular

1. **Etek tarlada tam kapanmaz.** Engebede altından ışık sızabilir; ön ve arka kenar bitkinin üzerinden geçerken fideyi ezebilir. Çözüm (yarıklı perde, dur-kalk çalışma, etek yüksekliği) lazer güvenlik uzmanıyla ve ölçümle seçilmeli. Şimdiki etek yer tutucudur.
2. **Çalışma yüksekliği.** Çizimde modülün altı yerden 650 mm yukarıda. Üreticinin istediği mesafe farklıysa modülün yeri değişir.
3. **Yangın.** Kuru anızda deneme yapılmadan tarlaya çıkılmaz.
4. **Sınıf.** Kapalılık yalnız modüle değil, muhafaza ve kilitlerle bütün araca aittir (EN 60825-1, EN 60825-4). Belgelendirme bütün araç için yapılır.

Hız, enerji ve ağırlık: `calculations/lazer_hesap_sonuc.md`. Maliyet: `06_MALIYET.md`.

## Önceki araştırma (25 Aralık 2026)

| Firma | Bulunan bilgi | Bize uygunluk |
|---|---|---|
| Carbon Robotics LaserWeeder G2 | Modül başına 2 × 240 W diyot lazer; en küçük makine 1769 kg; bir incelemede **Sınıf 4 lazer ürünü** olarak etiketli | Uygun değil: traktör ekipmanı, modül ayrı satılmıyor görünüyor |
| Luxeed | Bir karşılaştırma sitesi OEM'e lazer sattığını yazıyor | Doğrulanmadı, sorulacak |
| WeedBot, Escarda, Futonics | Bu aramada teknik veri bulunamadı | Sorulacak |

**Önemli:** Sınıf 1 niteliği lazere değil, muhafaza ve kilitlerle birlikte **bütüne** aittir. Altı açık bir modül tarlada toprağa tam oturmadığı için "kapalı" sayılması ayrıca zordur; en kritik teknik soru budur.

Lazerin hız sınırı da vardır: 240 W optik güçle, metrekarede 20 ot varsa kuramsal en iyi hız yaklaşık 144–432 m²/saattir (`calculations`, bölüm 8). Yoğun otta mekanik ünite belirgin biçimde hızlıdır.

## Öneri

1. **Sıra değişmedi, hedef lazer:** önce araç yürür; sonra lazer yuvası aynı ağırlıkta **enerjisiz** modülle denenir; belge ve uzman onayı gelince gerçek modül. Çapa isteğe bağlı ikinci alettir.
2. Üreticilere sorulacaklar: ayrı satış var mı; IEC 60825-1 sınıfı ve test raporu; toprak yüzeyinde sızıntı ölçümü; güç, soğutma, ağırlık, haberleşme; kilit devresi; kuru anız yangın testi; Türkiye servisi ve fiyat.
3. Belgeli yanıt gelmeden Faz 6 başlamaz.

## Standartlar (araştırma sonucu)

| Belge | Durum | Not |
|---|---|---|
| ISO 18497-1…4:2024 | 2018 sürümünün yerini aldı | Tasarım ilkeleri, engel algılama, çalışma bölgesi, doğrulama |
| IEC 60825-1 | 2014 (3. baskı) hâlâ geçerli görünüyor | IEC sitesinden doğrulanmadı |
| ISO 13849-1:2023, ISO 12100 | Baskı bilgisi bu araştırmada doğrulanamadı | Satın alınmadan önce ISO kataloğundan bakılmalı |
| AB 2023/1230 Makine Tüzüğü | 20 Ocak 2027'de uygulanır | Türkiye uyumu ayrıca incelenmeli |

Kaynaklar: [antonrobots](https://antonrobots.com/carbon-robotics-laserweeder-g2-review/) · [Carbon Robotics G2](https://carbonrobotics.com/laserweeder-g2) · [agtecher](https://agtecher.com/en/laserweeder/) · [doz araştırması](https://www.frontiersin.org/journals/plant-science/articles/10.3389/fpls.2024.1375164/full) · [ISO 18497-1](https://www.sis.se/en/produkter/standardization/vocabularies/agriculture-vocabularies/iso-18497-12024/) · [AB 2023/1230](https://eur-lex.europa.eu/eli/reg/2023/1230/oj/eng) · [KWS pancar](https://www.kws.com/tr/tr/tarimsal-bilgiler/ekim/seker-pancari/) · [patates](https://www.erzincanpancar.com.tr/Kooperatif/Sayfa/2041)
