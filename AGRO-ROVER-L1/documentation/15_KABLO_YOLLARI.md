# 15 – Kablo yolları (0.18, 26 Aralık 2026)

Resim: `renders/png/22`. Gövdenin içindeki 39 kablo ve 2 su hortumu 3B çizime kondu. Kesim boyları ve gerilim düşümü: `calculations/kablo_hesap_sonuc.md`. **Hiçbiri gerçekte döşenmedi; kablo çapları tahmindir.**

## Sonuç

- Ünite aşağıda ve yukarıda, ön aks 6° yatık, 90 ve 140 cm izde kablolar hiçbir parçaya ve birbirine değmiyor. En küçük boşluk hesapta yaklaşık 1,4 mm. Elektronik kutusu çekilirken sabit kablolar yolunda durmuyor.
- Toplam yaklaşık **57 m kablo** kesilecek (uç, kutu içi, çekmece ve bacak payı dahil).
- Gerilim kaybı düşük: ana hat %0,5, motorlar %0,4, lazer ana hattı %0,3, en çok kaldırıcıda %1,1.

## Bu işte değişenler

1. **İki ana sigorta kutusu yer değiştirdi:** araç bataryasınınki (F1) sağda, ana şalterin yanında; lazer bataryasınınki (F15) solda. Eski yerleşimde kalın kablo bataryanın üstünden geçiyor, bataryayı çıkarmayı engelliyordu.
2. **Bataryanın üstü boş kaldı:** batarya hiçbir kablo sökülmeden yukarı çıkar (uç bağlantıları hariç).
3. **Elektronik kutusunun arka girişleri:** sol tekerlerin motor kabloları solda, sağdakilerinki sağda (P27–P30). Hava tapası (P26) kaydı.
4. **Kaldırıcı kablosu** 1,5 yerine 2,5 mm².

## Açık konular

1. **Dirsekli rakor gerekir.** Kutunun önünde yalnız 37 mm, arkasında 45 mm yer var. Düz rakorla kablo çok keskin döner. Bu yer yeterli mi, ürün seçilince denenmeli.
2. **Dar dönüşler.** Kabloların çoğu çapının 4 katından geniş döner. Ana hat, lazer ana hattı, şarj, muhafaza fişi (X6) ve sol ön motor kablosu 2–3,5 kat ile döner; ince telli kablo seçilip en küçük dönüşü satıcıdan sorulmalı. Motor kablosu yerine iki ayrı 4 mm² tel kullanmak dönüşü kolaylaştırır.
3. **Su hortumları** çapının yaklaşık 2 katı kadar döner; düz hortum burada ezilebilir. Dirsekli bağlantı veya yaylı hortum gerekir.
4. **Tekerlek kabloları** şase rayı ile gövde arasındaki 17,5 mm'lik aralıktan iner. Kenarlara kauçuk koruma konmalı. Taş ve çamura karşı kılıf çizilmedi.
5. **Çekmece payı** (8–34 cm) hesaplandı, çizilmedi. Pay kutunun önünde ve arkasında toplanır; sığdığı ilk montajda denenmeli.
6. **Bacaktaki kısım** yalnız boy olarak hesaplandı. Kablo tutucular, kelepçe aralığı ve titreşim ele alınmadı. Boşluk küçük olduğundan kelepçe şarttır.
7. **Elektriksel ayrım.** Güç ile CAN ve algılayıcı kabloları bazı yerlerde yan yana gider. Ekranlı kablo ve ayrım mesafesini elektrik mühendisi belirlemeli.
8. **Çizilmeyenler:** el kumandası, kurma düğmesi, araç lambası, ses ve 4G anteni (yerleri seçilmedi); lazer uyarı lambalarının kabloları.

## Nasıl üretilir?

`cad/kablo_listesi.py` uçları ve çapları tutar. `cad/kablo_rota.py` boş yerden geçen yolu arar ve `cad/kablo_rotalari.json` dosyasına yazar (yaklaşık 20 dakika). Sonraki düzeltmeler (kalkan ünitenin yolundan çıkan lazer kablosu) aynı işlevlerle dosyanın üstüne yapıldı; baştan çalıştırınca yollar biraz farklı çıkabilir. `cad/kablo_yollari.py` boruları çizer, `cad/kablo_denetim.py` çarpmayı dener. Parça veya fiş yeri değişince üçü yeniden çalıştırılır.
