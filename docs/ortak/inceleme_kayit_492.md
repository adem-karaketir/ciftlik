# Agrovia 4.92 • Kayıt kaybı ve çift ödeme incelemesi

23 Aralık 2026 · ChatGPT · Kaynak `claude/bold-carson-4lxn71` · `1dc12b36567b2970984e29a489249f7faf4eedd4`

**Kararım genel yayına uygun değil.** 75. dosya doğru işlem numarası gönderildiğinde tekrar ödemeyi engelliyor. Buna rağmen istemci bazı belirsiz sonuçlarda numarayı kaybediyor. Süt tarafında ilaçlı işaretinin kalkması ve günlük toplamın ayrıntıdan kopması yerelde tekrarlandı. Öncelik aşağıdaki yüksek önem taşıyan bulgularda.

Önce `docs/ortak/kayit_kaybi_492.md` okundu. Satırlar yukarıdaki commit'e aittir. Bulgularda deneyle elde edilen sonuçları koddan çıkarılan risklerden ayırdım. İnceleme dalında yalnız bu rapor var.

## 1. Birleştirme sırasında sessiz kayıp

### S1 · Yüksek · Aynı litreyle ilaçlı işareti kalkabiliyor

- Yer — `src/domain/sutBirlestir.ts:96–107`, `src/pages/SutFormlari.tsx:179–181,199,213–218`, `src/data/yazSut.ts:83–94`, `supabase/migrations/20270122000001_sut_dogum_islem.sql:30–34,37–56`.
- Deney — A'nın formu 10 L ve ilaçsız bilgisiyle açık. B aynı 10 L'yi ilaçlı olarak güncelliyor. A eski tedavi verisiyle başka bir ineği kaydediyor. Form bütün hayvanları gönderiyor. Birleştirici, litresi aynı olan satırda dokunulmamış alan kontrolünden önce ilaç bayrağını değişiklik sayıyor. Hem önceki litre 10 iken hem de eski biçimde önceki alanı yokken çıktı 10 L, ilaçsız ve sıfır çakışma oldu. Yerel SQL'de aynı değişiklikle toplam 10 L kaldı, ilaçlı miktar 10'dan 0'a indi. Gerçek süt teslimatı denenmedi.
- Neden — Sürüm koşulu son okumadan sonraki yazmayı yakalar. Önceden eskimiş sağlık bilgisini ayırt edemez. `src/domain/sutBirlestir.test.ts:47` bayrak farkının yazılmasını bekliyor. Güncellemenin hangi kaynaktan geldiğini ayırmıyor.
- Düzeltme ve kabul — Açılıştaki ilaç durumunu ve hangi alanın gerçekten değiştirildiğini taşı. Sunucuda sağım tarihine ait güncel tedavi durumunu doğrula. Belirsizlikte ilaçlı işaretini otomatik kaldırma. Eski kuyruk, aynı litre, değişen litre ve ters yöndeki meşru düzeltmeyi ayrı ayrı sına.

### S2 · Yüksek · Toplu sağım tek ineğin ölçümüne düşebiliyor

- Yer — `src/data/yazSut.ts:68–73,82–95`, `src/domain/inekSut.ts:44–57`, `src/pages/SutFormlari.tsx:199–200,230`, `supabase/migrations/20270122000001_sut_dogum_islem.sql:37–56`.
- Deney — A boş gün için tek hayvanın 12 L sabah ölçümünü bekletiyor. B tank ekranından sabah 80 L giriyor. A yeniden bağlanınca en son sürümü okuyup aynı sabah için 12 L gönderiyor. Yerel PostgreSQL'de sürüm 1 kabul edildi, sabah ve gün toplamı 12 L oldu. Aynı sabahı temsil eden 80 ile 12 otomatik toplanmamalı. Önce hangi kayıt esas alınacak belirlenmeli.
- Neden — Ayrım alanları birleştiriliyor, toplu sağımın açılıştan sonra girildiği karşılaştırılmıyor. Mevcut uyarı tek günlük toplamı ve ekranda bilinen veriyi kapsıyor. Sürüm kilidi doğru çalışsa da yeniden okuma eski kullanıcının niyetini kanıtlamıyor.
- Düzeltme ve kabul — Sağım bazında kaynak ve değişim sürümü sakla. Toplu kayıttan hayvan ayrıntısına geçerken iki miktarı gösterip açık karar iste. Eski çevrimdışı kayıtla 80 L onaysız değişmemeli. Ters yöndeki geçişi de test et.

### S3 · Yüksek · Son ölçüm silindiğinde eski toplam kalıyor

- Yer — `src/domain/inekSut.ts:46–56`, `src/pages/SutFormlari.tsx:211`, `supabase/migrations/20270122000001_sut_dogum_islem.sql:37–56`, `src/data/kayitKaybi.test.ts:59–63`.
- Deney — Tek hayvan 10 L sabah kaydını boşalt. Yerel veritabanında ayrıntı toplamı NULL oldu, sabah ve gün toplamı 10 L kaldı, sürüm arttı. İstemci hesabında sabah 10, akşam 20 örneğinde sabahın son ölçümü silinince sonuç yine 30 oldu.
- Neden — Hiç hayvan ölçümü girilmemiş toplu sağım ile son ayrıntısı silinmiş sağım aynı sayılıyor. Var olan silme testinde ikinci bir ölçüm kalıyor.
- Düzeltme ve kabul — İşlem öncesi ayrıntı varlığını ve sağım kaynağını ayır. Son ayrıntı silinince yalnız gerçek manuel miktarı koru. İstemci, SQL, ilaçlı miktar ve tank toplamı aynı sonucu vermeli. Örnekte akşam 20 L kalmalı.

### S4 · Yüksek · “Benimkini yaz” sonradan gelen değişiklikleri de ezebiliyor

- Yer — `src/domain/sutBirlestir.ts:37–43,75–87,103–107,117–119`, `src/data/bekleyen.ts:86–92`, `src/components/SorunluSutler.tsx:30–34`, `src/pages/SutFormlari.tsx:99,146,218,280`.
- Deney — Başlangıç 10, benim değerim 12, ilk uyarıda kayıtlı değer 14 olsun. Karardan önce üçüncü kişi 15 girsin. Zorla seçimi 15 üzerinden denendiğinde 12 çıktı, yeni uyarı yoktu. İlk dört çakışmadan sonraki değerler de tek kararla değişebiliyor. Kuyrukta zorla bayrağı sonraki normal denemeye de taşınabiliyor.
- Düzeltme ve kabul — Onayı kullanıcıya gösterilen alanlara ve görülen sunucu sürümüne bağla. Yeni sürümde onayı sıfırla. Gizli kalan çakışmalar için karar alma. Başarısı belirsiz kalan zorlanmış isteği otomatik tekrar etmeden önce sonucu doğrula.

### S5 · Orta · Not ve giriş biçimi değişikliği kaybolabiliyor

- Yer — `src/domain/sutBirlestir.ts:45–49,75–78,92`, `src/data/yazSut.ts:53`, `src/pages/SutFormlari.tsx:99–102`.
- Deney — Açılış notu boş, sunucuda “110 litre”, kullanıcının notu “10 litre”. Alt metin eşleşmesi nedeniyle yalnız “110 litre” kaldı. Ayrıca sabah 10 ve akşam 20 olan günü kullanıcı tek giriş 30'a çevirince sonuç eski biçimde kaldı ve değişiklik yok sayıldı. Eski biçimde açılışı olmayan silme niyeti de boş kutudan çıkarılamaz.
- Düzeltme ve kabul — Notları tam eşleşen kayıtlar olarak karşılaştır. Eşzamanlı düzenleme veya silmede ikisini göster. Giriş biçimini bağımsız alan olarak izle. Eski biçimde niyet belirsizse incelemeye ayır. Başarı mesajında yerel form yerine kaydedilmiş sonucu kullan.

## 2. 75. dosya, yetkiler ve kilitler

İncelenen dosya `supabase/migrations/20270212000001_kayit_kaybi.sql`.

| Kontrol | Sonuç |
|---|---|
| Süt yetkisi, satır 12–33 | Çağıranın yetkisiyle üyelik kontrolü yapılıyor. Anonim çalıştırma kapalı. Üye olmayan kullanıcı testi geçti. Tüm personel rolleri için kapsamlı onay verilmedi. |
| Cari yetkisi, satır 36–54 ve 69–70 | İşlem tablosunda satır güvenliği açık, doğrudan erişim geri alınmış. Yetkili yönetici kontrolü kayıtlı sonuca bakılmadan önce yapılıyor. Ayrı kooperatif yöneticisiyle önceden başarılı, geçerli aynı içeriği tekrarladım. 42501 geldi. |
| Süt kilidi, satır 18–29 | İşletme ve gün kilidi → varsa günlük satır kilidi → 54. işlevde aynı işlem kilidi → ölçümler ve gün toplamı. Aynı işlemde aynı kilidin tekrar alınması bu denemede bekleme döngüsü oluşturmadı. İki eşzamanlı sağımda ikinci PT409 aldı. Boş güne önce doğrudan akşam 80 L eklenirken sağım işlemi PT409 aldı, 80 L korundu. |
| Cari kilidi, satır 55–67 | Önce kooperatif ve işlem anahtarı, sonra eski işlevde cari başlangıç ayarı ve cari satırlar. İki bağlantı aynı 500 TL'yi yolladı. İkisine de 1 döndü, defterde tek satır ve −500 TL vardı. Aynı numarayla 500 ve 600 TL denemesinde ikinci istek 22023 aldı. |
| Tekrar uygulama | Temiz yerel kurulumdan sonra 75. dosya ikinci kez uygulandı, 10 SQL testi geçti. Daha önce yanlış yapıda oluşturulmuş bir tabloyu IF NOT EXISTS onarmaz. |

İlgili zincirler aynı dizindeki `20270105000001_kooperatif_calisan.sql:252–257`, `20270118000001_guvenlik_2.sql:67–71`, `20270106000001_kooperatif_para.sql:157–165,473–508` ve `20270122000001_sut_dogum_islem.sql:13–56`. Denenen tek çağrılı işlemlerde kilitlenme görmedim. Bu, tüm işlem birleşimlerinde kilitlenme olamayacağını kanıtlamaz. Çok günlü işlemler eklenirse kilitleri sabit işletme ve tarih sırasıyla al. Çoklu ödeme ve ayar değişikliği eşzamanlılığında da sınama yap.

**Orta önem taşıyan test açığı** — `supabase/tests/kayit_kaybi_testleri.sql:83–86` başka yönetici için boş liste gönderiyor ve herhangi bir hatayı yeterli sayıyor. İçerik hatası yetki reddi sanılabilir. Başarılı işlemin tam verisini kullanıp özellikle 42501 beklenmeli. Mevcut işlev bu ek denemeyi geçti.

## 3. Listeler arasında taşıma ve kapanma

### K1 · Yüksek · Aynı kimlik iki listede kalabiliyor

- Yer — `src/data/bekleyen.ts:74–94,138–150`, `src/components/SorunluSutler.tsx:30–41`.
- Deney — Sorunludan bekleyene aktarımda hedef yazıldıktan sonra kaynak temizleme yazımını durdurdum. İşlev başarısız döndü, aynı kimlik bekleyen 1 ve sorunlu 1 oldu. Sorunluyu silme başarılı döndüğü halde bekleyende zorla gönderime hazır kayıt kaldı. Ekrandaki “Sil” beklentisi karşılanmıyor.
- Yanıt — Tek yazıcı ve kalıcı depolama varsayımında önce hedef yazıldığı için iki adım arasında her iki kopyanın da silindiğini görmedim. Ters yönde de iki kopya kalabilir. Aynı kimlik tek liste içinde ayıklanıyor fakat iki liste arasında uzlaştırma yok. Sunucu başarısından sonra yerel temizleme öncesi kapanış da yeniden istek oluşturur. İki istek her zaman iki kez litre eklenmesi anlamına gelmez. Zorlanmış eski yazma ve yeniden sürüm artışı somut risklerdir.
- Düzeltme ve kabul — Tek kayıt ve tek durum alanını IndexedDB işlemiyle güncelle. Açılışta eski iki listeyi kimliğe göre uzlaştır. Sonucu belirsiz olanı ayrı göster. Geçişin her yazma sınırında kapanma ve yeniden açılmayı sına. Silinen kimlik otomatik gönderilmemeli.

### K2 · Orta · Yapısı bozuk ama okunabilir satır sağlam kuyruğu engelliyor

- Yer — `src/data/bekleyen.ts:23–24,53–62,110–113,152`, `src/data/VeriContext.tsx:45,86`, `src/domain/sutBirlestir.ts:102–104`.
- Deney — Kimlik ve tarih geçerli, ölçüm dizisi [null] olan satır sağlam kabul edildi. Yerelde sırayı ekrana uygularken hayvanId okunamadığı için istisna oluştu. Bu yolun kalan satırlara ilerlemesi kesiliyor. Bu bulgu JSON metninin tamamen bozulmasından farklı.
- Düzeltme ve kabul — Her ölçümün tipini, hayvan kimliğini, tarihini, sağımını, sayısal sınırları ve bayrakları doğrula. Bozuk satırı ham biçimiyle sakla. İki sağlam satır arasındaki bozuk kayıtta diğer ikisinin uygulanmasını ve ekranın açılmasını sına.

## 4. İşlem numarası ve belirsiz sonuç

### Ö1 · Yüksek · Yanıtın kesin olmadığı durumda işlem numarası siliniyor

- Yer — `src/data/tekSefer.ts:36–53`, `src/lib/baglanti.ts:63–68`, `src/data/koopPara.ts:89–93,157–163`, `src/pages/KoopFinans.tsx:287,388`, `src/pages/KoopKalite.tsx:87`.
- Yerel deneyde aynı içerikle ikinci çağrının kimliğini karşılaştırdım. Aşağıdaki örnekler gerçek ödeme yapmadan hata nesneleriyle sınandı.

| İlk sonuç | İkinci isteğin numarası | Beklenti |
|---|---|---|
| Failed to fetch | Aynı | Doğru |
| 503 Service Unavailable veya 500 Internal Server Error | Yeni | Sunucu sonucu doğrulanamıyorsa aynı kalmalı |
| Unexpected end of JSON input | Yeni | Yanıtın kesilmiş olması mümkün, aynı kalmalı |
| ETIMEDOUT ile upstream timeout veya ABORT_ERR ile aborted | Yeni | Gönderim sonrası kesinti ihtimalinde aynı kalmalı |
| İlk denemede kesin iş kuralı reddi 22023 | Yeni | Önceki belirsizlik yoksa normal |
| Önce bağlantı kaybı, sonra 42501, sonra aynı içerik | İkinci aynı, üçüncü yeni | İkinci ret ilk ödemenin sonucunu kanıtlamaz |

- Etki — İlk ödeme sunucuda tamamlandıysa yeni numara aynı içeriği ayrı ödeme olarak geçirebilir. RPC yardımcısı yalnız hata nesnesini fırlatıyor. Ayrı gelen HTTP durumu kaybolabiliyor. 75. dosyanın aynı numara koruması bu durumda devreye girmez.
- Düzeltme — Gönderimden sonra kesin sonuç alınmadıysa numarayı koru. HTTP durumu, hata kodu ve yanıtın geçerliliğini birlikte taşı. Yanıtsız kesilme, istemci zaman aşımı, eksik gövde, ağ geçidi ve sonucu kanıtlanmamış 5xx durumlarında kayıt sorgula. Geçerli başarıyı veya işlemin gerçekleşmediğini sunucudan teyit et. Önceki belirsizlik varken sonraki ret tek başına anahtarı düşürmemeli. Kabul testi ilk yazımı yapıp yanıtı düşürmeli ve bütün tekrarların sonunda defterde tek ödeme ölçmeli.

### Ö2 · Yüksek · Aynı ticari işlem her zaman aynı kimlikle geri gelmiyor

- Yer — `src/data/tekSefer.ts:9,25–34,41–48`, `src/data/koopPara.ts:155–163`, 75. dosya satır 37–43 ve 53–62.
- Kod incelemesi — Üç gün sonra numara otomatik geçersiz. Depolama başarısızsa yalnız bellek kullanılıyor. Sayfa kapanırsa koruma kaybolabilir. Üye sırası veya açıklama boşluğu değiştiğinde JSON farklılaşabilir. Aynı cihazdaki iki yönetici için kullanıcı kimliği istemci anahtarında yok. Belirsiz ilk ödemeden sonra bilerek yapılacak ikinci aynı ödemeyi de ilk işlemle karıştırmak mümkün. Cari sorgusu artan tarihle 5.000 satırda kesildiğinden yalnız ekrandan kontrol etmek güvenilir olmayabilir.
- Düzeltme ve kabul — Kalıcı ödeme taslağına işlem numarası ver. Sonuç sorgusunu yetkili sunucu işlevinden yap. Eski sonucu çözmeden yeni işlem açmayı açık kullanıcı kararına bağla. Kullanıcı değişimi, sekme yenileme, depolama engeli, üç gün sonrası ve satırların farklı sırada seçilmesini sına. 75. işlevin eksikliği doğrulanmadan eski çağrıya düşme. Genel şema hatası eşleştirmesi `src/data/koopPara.ts:53,160–162` gereğinden geniş.

## 5. Önceki sınırlar listesine eklenecekler ve doğrulama

- Yayın öncesi ilk grup S1, S2, S3 ve Ö1. Ardından S4, K1 ve Ö2 için tekrar testleri tamamlanmalı. S5 ve K2 için ayrı regresyon testi eklenmeli.
- Ek kapasite sınırı — `src/data/yazSut.ts:83–88` günlük ayrıntıya tek sorguda limit(5000) koyuyor. Servis daha az satır döndürürse eksik hayvan boş sanılabilir. Bu durumda aynı hayvanın farklı değeri gözden kaçabilir. Gerçek servis sınırı ölçülmedi. Sayfalı ve tekil sıralı okuma veya sunucuda ölçüm bazlı karşılaştırma kullan. Yapay düşük satır sınırı ile ikinci sayfadaki hayvanı dene.
- Mevcut `src/data/sahteSunucu.ts:15–19` ilaçlı toplamını sıfır yazıyor. İlaçlı ve tek sağım senaryolarında SQL ile aynı hesabı yapmalı. Gerçek veritabanı sonucunu da beklenen değerle karşılaştır.
- Hedefli Vitest çalışması — `bekleyen` 8, `kayitKaybi` 16, `tekSefer` 6, `sutBirlestir` 11. Toplam **41/41** geçti. Ek deneyler kalıcı test olarak depoya eklenmedi.
- Yerel PostgreSQL 16.16, yapay kullanıcılar ve yalnız yerel bağlantı kullanıldı. Supabase kimliği depo taklidiyle, depolama ve zamanlayıcı asgari yerel karşılıklarla kuruldu. Gerçek bildirim ve ağ eklentileri etkinleştirilmedi. 75. dosya değişmeden tekrar uygulandı. `supabase/tests/kayit_kaybi_testleri.sql` **10/10** geçti. İki bağlantı denemeleri bağımsız yürütüldü, deponun eşzamanlılık kabuk betiği doğrudan çalıştırılmadı.
- Tüm test paketi, gerçek telefon, üretim ve gerçek Groq denenmedi. Rapor dışında depo dosyası, kod, migration veya iş panosu değiştirilmedi. Birleştirme ve yayın yapılmadı.
