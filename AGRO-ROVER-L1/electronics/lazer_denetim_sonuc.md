# Lazer hattı denetimi (0.14)

> `python electronics/lazer_sema.py` üretir. Çizilen lazer devresi ile ana araç devresini **birlikte** okur; her kontağı açıp kapatarak modüle 48 V gidiyor mu, güvenlik girişleri kapalı mı diye bakar. Gerçek deney değildir; röleler kusursuz kabul edilir, aynı anda tek arıza sınanır.

| Sınama | Sonuç | Sayı |
|---|---|---|
| Lazer devresi araç devresine yalnız 24V ve 0V hattından bağlı; araya kuru kontak girer | GEÇTİ | 0V, 24V |
| Normal çalışma: modül beslenir, iki güvenlik girişi kapalı, uyarı lambası yanar | GEÇTİ |  |
| Araç çalışırken LAZER KURMA düğmesine basılmadan lazer gelmez | GEÇTİ |  |
| 23 güvenlik durdurucusunun her biri tek başına hem 48 V beslemeyi hem modülün iki güvenlik girişini keser | GEÇTİ | 23/23 |
| 6 işlevsel durdurucu (şalterler, 24 V, lazer bataryası, kart izni, soğutma akışı) 48 V beslemeyi keser | GEÇTİ | 6/6 |
| Sebep ortadan kalkıp araç yeniden kurulunca lazer kendiliğinden gelmez | GEÇTİ | 23/23 |
| Tek kontak yapışırsa: her güvenlik durdurucusu yine keser | GEÇTİ | 2207/2207; 96 kontaktan 88 tanesinde lazer arızayla çalışabiliyordu |
| Tek kontak kopuk kalırsa: her güvenlik durdurucusu yine keser | GEÇTİ | 2207/2207; 96 kontaktan 28 tanesinde lazer arızayla çalışabiliyordu |
| Yapışan anahtar kontağı iki kanal farkından yakalanır, lazer yeniden kurulmaz | GEÇTİ | 14/14 |
| Yapışan lazer kontaktörü bir sonraki kurmada yakalanır | GEÇTİ | 2/2 |
| LAZER KURMA düğmesi sıkışık kalırsa lazer kendiliğinden gelmez | GEÇTİ |  |
| "Basılı tut" bırakılınca lazer, aracın 1 saniyelik duruş süresini beklemez | GEÇTİ |  |
| Bir zemin anahtarı çamurla basılı kalsa bile muhafaza kalkınca lazer kesilir | GEÇTİ | 4/4 |
| Denetimin sağlaması: SL kontakları bilerek köprülenince tehlike görülüyor | GEÇTİ |  |
| Ana araç devresinin bütün sınamaları (belge 12) lazer eklendikten sonra yeniden çalıştırıldı | GEÇTİ | 11/11 |

Çizim denetimi (bağsız uç, yanlış tele değen uç, kopuk tel, üst üste yazı): temiz.

Kutu yerleşimi: 26 cihaz ikişer ikişer karşılaştırıldı, iç içe geçen veya dışarı taşan yok; 43 tele 45 klemens yeri var; ısı artışı yaklaşık 16 °C (hesap).

## Bilinen zayıflık (kapanmadı)

Bir zemin anahtarı çamurla **basılı kalır** ve muhafaza aşağıdayken yalnız o köşede boşluk oluşursa güvenlik zinciri bunu görmez (4/4 köşede doğrulandı). Kart, muhafaza her kalktığında anahtarların açıldığını denetler; bu yazılım önlemidir ve iki kalkış arasında kalan süreyi kapatmaz. Çözüm (köşe başına farklı ikinci algılayıcı veya ışık ölçümü) lazer güvenlik uzmanıyla seçilmelidir.

**Kapsam dışı:** Q10 kart izni ve B10 su akışı güvenlik işlevi sayılmaz, tek arızada sınanmadı. Işık sızıntısı, modülün iç devresi, kesme süresi, PL hesabı ve iki arızanın birlikte olması sınanmadı.
