# Süt toplayıcı ekranı internetsiz çalışsın – plan

25 Aralık 2026, Claude. **1. adım onaylandı ve Sürüm 5.21 olarak hazırlandı; yayın onayı bekliyor. 2. adım öneridir, ayrı onay ister.**

## Bugün (sahte sunucuyla denendi)
- İnternet kesikken "Kaydet": "İnternet bağlantısı yok" der, sayı ekranda kalır. Kayıt saklanmaz.
- Sonra sayfa yenilenir ya da telefon uygulamayı kapatırsa yazılan litre kaybolur (taslak yalnız bellekte).
- İnternetsiz açılışta üye listesi gelmez; ekran yanlışlıkla "Size atanmış üye yok" der.
- Kayıtlar tek listeyle gider: sunucu bir üyeyi kabul etmezse listenin tamamı yazılmaz.
- Çiftlikte bu düzen var (`src/data/bekleyen.ts`, 4.09 ve sonrası); kooperatif paneli onu kullanmıyor.

## 1. adım (veritabanı dosyası gerekmez)
1. **Üye listesi telefonda durur:** toplayıcının kendi üyeleri (ad, no, köy), rotası, toplama düzeni ve son günlerin sütü. Kişiye ve kooperatife özel; çıkışta silinir. Telefon numarası saklanmaz. Kopyanın saati ekranda yazar. Kopya yoksa "üye yok" değil, "liste için bir kez internet gerekir" denir.
2. **Yazılan sayı kaybolmaz:** kaydedilmemiş taslak da telefonda tutulur.
3. **Kaydet internetsiz çalışır:** her üyenin sütü ayrı kayıt olarak saklanır; satırda "Telefonda bekliyor" yazar. Gönderilene kadar toplayıcı düzeltebilir veya silebilir.
4. **İnternet gelince kendiliğinden gider.** Üye üye gönderilir; biri kabul edilmezse öbürleri etkilenmez.
5. **"Süt yok" işareti** de aynı sıraya girer.
6. **Kabul edilmeyen kayıt silinmez:** nedeni ve iki miktar gösterilir, karar kişiye bırakılır.
7. Bekleyen kayıt varken çıkış yapılırsa uyarılır; üst çubukta bekleyen sayısı yazar.

İnternet isteyenler (1. adımda): kayıtlı sütü düzeltme, kalite/antibiyotik, yem teslimi, sefer başlatma, konum. Ekranda açıkça söylenir.

## Çakışma kuralları
| Durum | Sonuç |
|---|---|
| Cevap yolda kaybolmuş, aynı miktar yeniden gitmiş | Sunucu aynı miktarı atlar, iki kez yazılmaz (77. dosya; sabah/akşam kaydında 45. dosya) |
| Yönetici bu arada başka miktar yazmış | Yöneticinin kaydı kalır; toplayıcıya iki miktar gösterilir |
| Üye başka toplayıcıya verilmiş, hesap kapatılmış | Gönderilmez, silinmez; "yöneticinize haber verin" |
| Kaydın günü üzerinden iki günden fazla geçmiş | Sunucu toplayıcıdan kabul etmez; miktar telefonda durur, yönetici girer |
| Toplama düzeni değişmiş (günlük ↔ sabah/akşam) | Kendiliğinden çevrilmez; karar istenir |

Tarih, sütün alındığı gündür; gönderildiği gün değil. Yetkiyi yine veritabanı verir, telefondaki kopya yetki vermez.

## 2. adım (ayrı onay; yeni veritabanı dosyası)
- Yöneticiye "gecikmiş ve çakışan kayıtlar" listesi: iki günü geçen kayıt onayla yazılır.
- Antibiyotik/kalite sonucunun internetsiz kaydı.
- Yem teslimi ve sefer.

## Sınırlar
- Uygulama kapalıyken gönderim garanti edilemez; iPhone'da uygulamayı açmak gerekir.
- Kayıt gönderilmeden telefon kaybolur veya tarayıcı verisi silinirse kayıt da gider. iPhone'da ana ekrana eklenmiş uygulama önerilir.
- İlk açılış ve ilk giriş internet ister.

## Kod
- `src/data/bekleyen.ts` 25 KB ve çiftlik türlerine bağlı. Kopyalanmaz: ortak saklama ve sahiplik kısmı ayrı dosyaya çıkarılır, çiftlik davranışı mevcut 9 kayıt kaybı testiyle korunur; kooperatif kuyruğu `src/data/koopBekleyen.ts` olur.
- `src/data/koopKopya.ts`: telefondaki liste. `Kooperatif.tsx` 37 KB; yeni kod ona eklenmez, kancaya konur.
- Hata tekrarı ve gerileme testleri: internet kesik kayıt, yenileme, cevap kaybı, iki sekme, dolu depolama, çakışma, atama değişimi, gün sınırı, çıkış, ortak telefonda ikinci kişi, sabah/akşam düzeni.

## Etkilenen yerler
Süt alımı, Özet, üst çubuk, çıkış; aydınlatma metni (telefondaki üye kopyası); yardım metni; Milk tanıtım cümlesi (özellik yayınlanınca geri gelir); prompt. Çiftçinin gördüğü süt ve hesaplar değişmez, yalnız kayıt gönderilince görünür.

## Kararlar (işletme sahibi)
1. 1. adıma başlansın mı?
2. İki günden eski kaydı ilk sürümde yönetici elle girsin (öneri), yoksa onay ekranı baştan yapılsın mı?
