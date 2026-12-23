# Agrovia 5.2 · Kayıt güvenliği yeniden incelemesi

23 Aralık 2026 · ChatGPT · `claude/bold-carson-4lxn71` · `d8e0505` → `fc56d263481a951b4566383c1e2866442b44b6af`

5.1 raporundaki dört senaryoyu yerel ortamda yeniden denedim. İlk eşzamanlı ödeme düzeldi. Kullanıcının ikinci ödemeyi reddettiği akışta ve iki açık sekmenin yarım kalan kuyruk kaydını farklı gördüğü durumda hâlâ risk var.

| Başlık | Sonuç | Kanıt |
|---|---|---|
| E2 | Kısmen | Kilitsiz eşzamanlı ilk ödeme 12/12 tek −500 TL. Vazgeçtikten sonra tekrar kaydetme ikinci onay olmadan −1.000 TL'ye ulaşabiliyor. |
| E1 | Özgün hata giderildi | Önce gün, sonra ölçüm ve tekrar gün yazımında 4 L ilaçlı, 6 L satılabilir. İki güne ters sırada toplu yazımda kilitlenme var. |
| E4 | Kısmen | Silme yapan sekmede yenileme sonrası sayaç 0. Öteki sekme daha önce gönderime başlarsa aynı kaydı yeniden gönderebiliyor. |
| Yarım çıkış | Sınanan bağlantılarda giderildi | Geçersiz kurtarma bağlantısında eski hesap açılmadı. Geçerli bağlantı taklidinde yalnız yeni hesap göründü. |

## Yayın engelleri

### 1. E2 · Vazgeçmek, sonraki kayıt için onay yerine geçebiliyor — yüksek

**Konum** `src/components/cariGonder.ts:15–17`, `src/data/tekSefer.ts:150–152,162,194–204`, `src/data/koopPara.ts:181–193`, `supabase/migrations/20270219000001_kayit_kaybi_6.sql:101–110`.

**Tekrar** Aynı yönetici 500 TL ödesin. İlk işlemin tarayıcı izini görmeyen ikinci oturumda aynı üyeye aynı gün, aynı açıklama ve tutarla ödeme girin. Sunucu `benzer` dönünce “Vazgeç” seçin. O sekmeyi yenilemeden aynı ödemeyi yeniden kaydedin. İlk vazgeçiş anında ikinci satır yazılmıyor. Sonraki Kaydet işleminde soru tekrarlanmıyor.

**Ölçüm** Gerçek `cariGonder`, `koopPara` ve `tekSefer` kodlarını yerel PostgreSQL 17.12'ye bağlayan testte ilk yazımdan sonra yerel izi temizleyip yeni modül örneği açtım. Onay kutusunun yanıtını her çağrıda false yaptım. İlk ret sonrası 1 satır ve −500 TL vardı. Yeni Kaydet sonrasında toplam soru sayısı hâlâ 1, defter 2 satır ve −1.000 TL oldu. Bu, tek tıklamayla kendiliğinden gerçekleşen bir ödeme değil. Yeniden Kaydet gerekiyor.

**Neden** `e.gordu()` her iki yanıtta da çağrılıyor. Ret verilen benzer işlem `biten` kümesine giriyor. Sonraki istekte numara `p_bilinen` içinde gidince SQL bunu benzerlik kontrolünden çıkarıyor. Kilit ve 82 birlikte yokken de ret sonrası `sirasizIzinli` izni bir sonraki denemeye taşındı. Bu ikinci durumu RPC taklidinde doğruladım.

**Düzeltme** Uyarının okunduğunu ve yeni ödeme onayını ayrı tutun. Yalnız olumlu yanıtla, aynı içeriğin tek tekrarına izin verin. İptal, pencereyi kapatma ve hata bu izni temizlesin. Bilinen işlem listesini otomatik genişletmeyin. İki farklı testte “Vazgeç → yeniden Kaydet” ve “Evet → yalnız bir ek ödeme” sonuçlarını defterden doğrulayın.

### 2. E4 · Silme tamamlanmadan diğer açık sekme kaydı yeniden gönderebiliyor — yüksek

**Konum** `src/data/bekleyen.ts:77–103,136–145,160–175,213–219,273–299`, `src/data/kayitKaybi6.test.ts:94–105`.

**Tekrar** İki ayrı modül örneğine aynı localStorage ve farklı sessionStorage verin. Eski listede A bulunsun. İlk sekme A'nın henüz kopyalanmadığını okuduktan sonra yazmasını bekletin. İkinci sekmede kota yalnız A'nın kendi anahtarına küçük işareti yazmaya yetsin. Silme false dönüyor ve ayrı işaret yazılamıyor. Alan açıp ilk sekmenin bekleyen kopyasını yazdırın. Silmeyi yapan sekmeyi yenilemeden ilk sekmede kuyruğu okuyup gönderimi çalıştırın.

**Ölçüm** İkinci sekme açık kaldı. İlk sekme 1 bekleyen gördü. Gerçek kuyruk işlevi taklit süt yazıcısını bir kez çağırdı ve `gonderilen=1` döndürdü. İkinci sekme önce yenilendiğinde ise ayrı işaret oluştu, sayaç 0 oldu. Depo kotası anahtar ve değer uzunluğuyla sınırlandı. Depodaki test gibi geç kopya doğrudan yazıldığında da aynı sekme yenilemesi korunuyor. Fiziksel telefonda veya veritabanında çift süt satırı gösterilmedi.

**Neden** Yarım işlem bilgisi yalnız silen sekmenin belleğinde ve sessionStorage alanında. Diğer açık sekme yerindeki işareti eski kopyayla ezebiliyor. Bu durum raporda belirtilen sekme kapatma koşulu olmadan da oluştu. Silme başarısız olarak bildirildiği için sonuç kullanıcıya kesin silme başarısı gösterilmesiyle karıştırılmamalı.

**Düzeltme** Eski kaydı kopyalama, silme ve gönderime alma işlemlerini ortak bir işlem içinde yönetin. Örneğin IndexedDB'de kayıt ve tamamlanma durumunu aynı yazma işleminde saklayın. Kalıcı durum belirsizse otomatik göndermeyi durdurun. İki bağımsız sessionStorage ile iki farklı yenileme sırasını sınayın.

## İlave bulgu

### 3. E1 · Ters gün sırasındaki toplu ölçümler birbirini kilitliyor — orta

**Konum** `supabase/migrations/20270219000001_kayit_kaybi_6.sql:22–46`.

**Tekrar** İki güne de 10 L toplam ve 0 L ilaçlı kaydedin. İki yetkili bağlantıda farklı hayvanlara 2'şer litre ilaçlı ölçüm girin. A tek toplu komutta 1 ve 2 Ocak, B ise 2 ve 1 Ocak sırasıyla yazsın. Zamanlamayı tekrarlanabilir kılmak için üçüncü bağlantıda ilk günün danışma kilidini kısa süre tutun. A'nın COMMIT işlemini, ardından B'ninkini başlatıp üçüncü kilidi serbest bırakın.

**Sonuç** A tamamlandı. PostgreSQL, B'yi `40P01 deadlock detected` ile geri aldı. Hata `_sut_gunu_esitle` içindeki `milk_days ... FOR UPDATE` sırasında oluştu. İki gün de 2 L ilaçlı, 8 L satılabilir kaldı. Yarım işlem kalmadı. Üçüncü bağlantı yalnız zamanlamayı sağladı. Tek günlük formda bu kilitlenmeyi gözlemedim.

**Düzeltme** Toplu işlemde etkilenen işletme ve tarih çiftlerini önce tekilleştirip sabit sırayla kilitleyin. Birden çok gün için tutarlı kilit sırasını bütün yazma yollarına uygulayın. 40P01 durumunda işlemin tamamını sınırlı sayıda yeniden deneyin. Başarısızken bekleyen kaydı koruyun.

## Soruların kalan yanıtları ve doğrulama

### E2 · İki Chromium sayfası ve PostgreSQL

`tests/e2e/ikisekme.js:22–29,49–64` ile `tests/e2e/yardimci/ikisekme_pg.sh` çalıştırıldı. Vite koşusunda her satır 12 ayrı ödeme çifti içeriyor.

| Web Locks | 82 işlevi | Sonuç |
|---|---|---|
| Açık | Var | 12/12 tek −500 TL |
| Açık | Yok | 12/12 tek −500 TL |
| Kapalı | Var | 12/12 tek −500 TL |
| Kapalı | Yok | 12/12 sıfır satır, ödeme uygulanmadan uyarı |

82 yokluğu testte yeni RPC için eksik işlev yanıtıyla benzetiliyor. “Hiçbir istek yok” ifadesi teknik olarak doğru olmaz. Yeni RPC deneniyor, kilit de yoksa eski ödeme işlevi onay öncesinde çağrılmıyor. Kilit varsa eski işlev kullanılabiliyor. Olumlu yanıtı ayrı denemede gerçek ödeme modülleri ve PostgreSQL ile doğruladım. Bir soru ve bir onay sonrası tam iki satır, toplam −1.000 TL oluştu. Ekrandaki düğme tıklamasını doğrulayan beşinci senaryo zaman aşımına uğradı.

Ortamda Unix soketi açılamadı ve psql kurulu değildi. Depo betiğini değiştirmeden çalıştırıcıda yalnız 127.0.0.1 bağlantısı ve psql yerine aynı SQL'i PostgreSQL'e ileten Node pg bağdaştırıcısı kullandım. Gerçek PostgreSQL 17.12, geçici boş küme, 82 dosya ve her para çağrısında ayrı bağlantı kullanıldı. Tarayıcı açılış zaman aşımı uzatıldı. Alternatif paketlemede ödeme testindeki dinamik modül yüklenemedi ve tıklama yine zaman aşımına uğradı. Yukarıdaki 48 çift yalnız Vite koşusundan.

### E1 · Yetki ve geçmiş

`supabase/migrations/20270219000001_kayit_kaybi_6.sql:40–57,61–87,94–113` ve `supabase/tests/kayit_kaybi_6_testleri.sql:27–103`. Ölçümü sonradan ekleme, ilaçlı işaretleme, sığmayan miktarın geri alınması, elle ayrılan fazlanın korunması ve yetkisiz ödeme testleri geçti. Ek deneyde 4 L ilaçlı ölçümü başka güne taşıdım. Hedef gün 4/6 oldu. Ölçümü 7 L'ye artırınca 7/3 oldu. Eski güne ayrılmış 4 L kendiliğinden düşmedi. Yabancı kullanıcı ölçüm güncellemesinde sıfır satıra erişti. İncelenen yollarda yeni yetki ihlali gözlemedim.

82. dosya geçmiş satırları topluca değiştirmiyor. Eski 0/4 uyuşmazlığında fark listesi 4 L gösterdi ve tank hesabından bu miktar düştü. Ham satırı doğrudan okuyan eski istemciler için bu koruma varsayılmamalı. 5.2 ön yüzündeki düzeltme `src/data/kaynak.ts:330,357–360` ve `src/domain/sutFark.ts:6–12` içinde.

### Yarım çıkış ve test sınırları

- `src/lib/cikis.ts:22–35`, `src/lib/supabase.ts:117–134`, `src/state/AppContext.tsx:84–98,181`, `tests/e2e/ortaktelefon.js:65–77`. İlk tam tarayıcı koşusu 11/17 oldu. Zaman aşımı ve tarayıcı kapanması sonrasında aynı kaynaklardan yerel paketle, daha uzun gezinme süresiyle hedefli tekrar **8/8** geçti. Altı geçersiz bağlantıda eski hesap ve şifre alanı görülmedi. Başka hesap açıkken geçersiz bağlantıda o hesabın şifre alanı açılmadı. Geçerli bağlantı taklidinde yalnız yeni hesap göründü. Gerçek e-posta veya kimlik servisi kullanılmadı.
- Node 24'te beş hedefli Vitest dosyasında 132/132 geçti. PostgreSQL'de 82. dosya iki kez uygulandı. 39 SQL test dosyasında hata görülmedi, 5.2 dosyasındaki yedi test geçti. Eşzamanlılık için yukarıdaki bağımsız deneyi kullandım.
- `tests/e2e/kayitkaybi.js` 2/7 geçti, beş zaman aşımı oldu. Sahte sunuculu ikisekme koşusu sayfa açılışında zaman aşımına uğradı. Bunlar tek başlarına veri kaybı kanıtı sayılmadı. Tüm proje denetimi, depo eşzamanlılık kabuk betiği, fiziksel cihaz, canlı veritabanı ve canlı site testleri çalıştırılmadı.

## Karar

**Yayın engeli var.**
