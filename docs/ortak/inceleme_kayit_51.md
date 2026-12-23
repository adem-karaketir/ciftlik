# Agrovia 5.1 · Kayıt kaybı yeniden incelemesi

23 Aralık 2026 · ChatGPT · `claude/bold-carson-4lxn71` · `12e1abc` → `d8e05058c2da64aa5ebab0ec6081191ebdc71d88`

İnceleme 5.0 ile 5.1 arasındaki 24 dosyalık farkı ve 4.98 raporundaki senaryoları kapsıyor. Tüm deneyler yalıtılmış yerel ortamda, yapay verilerle yapıldı. Sonuçlar üretimde olay yaşandığı anlamına gelmez.

| 4.98 | Durum | Gözlenen sonuç |
|---|---|---|
| E1 | Özgün hata giderildi, kapsam kısmen | Yeni gün 4 L ilaçlı, 6 L satılabilir. Önce gün, sonra ölçüm sırasıyla 0 ve 10 L kalabiliyor. |
| E2 | Kısmen | Kilitli 12/12 tek −500 TL. Kilitsiz 12/12 iki satır, toplam −1.000 TL. |
| E3 | Giderildi | Eski listeye geri yazılmıyor. B, sınanan 48 erişim noktasının tamamında korundu. |
| E4 | Kısmen | Olağan geç kopyada sayaç 0, sınırlı kotada 1. Çıkış işareti kaldıkça açılış işlevi eski oturumu döndürmüyor. |

## Yayın engelleri

### 1. E2 · Kilitsiz iki sekme aynı ödemeyi iki defa yazabiliyor — yüksek

**Konum** `src/data/tekSefer.ts:50–68,124–142,152–179`, `src/data/koopPara.ts:172–190`, `supabase/migrations/20270212000001_kayit_kaybi.sql:53–66`.

**Tekrar** Aynı Chromium tarayıcı bağlamında aynı kökenden iki sayfa aç. Her denemede aynı yönetici ve iki sekmenin paylaştığı, işlem geçmişi boş bir kooperatif kullan. İki sayfada aynı hedef milisaniyede `supabaseParaKaynak(...).cariEkle` ile aynı üyeye aynı gün, aynı açıklamayla 500 TL ödeme gönder. İkinci seride iki sayfada da Web Locks arayüzünü devre dışı bırak. Depolama gerçek tarayıcı depolamasıydı. Sahte RPC sınırında gönderilen işlem numaralarını kaydettim. Her çiftin numaralarını yerel PostgreSQL'de aynı yönetici, kooperatif ve üyeye eşleyerek `koop_cari_ekle_tek` işlevine sırayla verdim. Çiftler arasında kayıtları geri aldım.

| Seri | Gönderilen farklı numara | Yerel defter |
|---|---|---|
| Web Locks açık | Her çiftte 1 | 12 denemenin hepsinde 1 × −500 TL |
| Web Locks kapalı | Her çiftte 2 | 12 denemenin hepsinde 2 × −500 TL |

Bu iki aşamalı bir deneydir. İki SQL çağrısının çakışması gerekmiyor. İki sekme de kendi numarasını oluşturup diğerinin izini görmeden ilerleyebiliyor. Ayrıca 173. satır ikinci okumada `okundu` sonucunu kullanmıyor. Sunucudaki tekillik kooperatif ve işlem numarasına bağlı. Üye sıralaması iki farklı numarayı birleştirmiyor.

**Düzeltme** Kilit alınamıyorsa güvenli ortak işlem numarası edinilene dek ödemeyi göndermeyin. İki sekmenin aynı ödeme taslağı için sunucudan aynı numarayı almasını sağlayın. Bilinçli ikinci ödemeye açık onayla yeni numara verin. Salt tutar ve tarihle kalıcı yasak koymayın. İkinci okuma başarısızsa gönderimi durdurun.

### 2. E1 · Mevcut gün ile sonradan girilen ölçümler ayrışabiliyor — yüksek

**Konum** `supabase/migrations/20270218000001_kayit_kaybi_5.sql:15–33`, `supabase/migrations/20270216000001_kayit_kaybi_4.sql:32–44`, `src/data/yazSut.ts:67–79`.

**Kontrol** Ölçümler önce hazırsa yeni günün 0 L ilaçlı olarak eklenmesi veritabanında 4 L'ye yükseliyor. Satılabilir miktar 6 L. Sonraki doğrudan 0 güncellemesi de 4 L'yi korudu. Form eksik miktarı reddediyor. Ölçüm gün toplamına sığmıyorsa SQL reddediyor. Tutarlı mevcut satırı, ölçümler aynıyken 4'ten 0'a düşüremedim.

**Karşı örnek** 5.1 SQL testindeki yetkili kullanıcıyla boş tarihe önce `pg_temp.yeni(g,10,0)`, ardından `pg_temp.olc(g)` çalıştır. İkinci adım ölçüm tablosuna doğrudan 4 L ilaçlı ve 6 L normal ekliyor. Aynı güne 10/0 ile `INSERT … ON CONFLICT (farm_id,tarih) DO UPDATE SET ilacli_l=excluded.ilacli_l` uygula. Ölçümde 4 L varken gün 0 L ilaçlı ve 10 L satılabilir kaldı. Bu, yetkili tablo yazımıyla doğrulandı. Olağan hayvan formunun böyle yazdığı gösterilmedi.

Mevcut günde ekleme tetikleyicisi erken dönüyor. Güncelleme tetikleyicisi yalnız azalmada çalışıyor. 0 → 0 durumunda form da ölçüm okumuyor. Daha önce oluşan tutarsızlıklar da kendiliğinden kapanmıyor.

**Düzeltme** Gün ve ölçümleri aynı işletme/tarih için tek işlemde eşitleyin. Doğrudan ölçüm yazımını sınırlandırın veya işlem sonunda ölçüm alt sınırını doğrulayın. Mevcut uyumsuz günleri listeleyin ve düzeltilene kadar fazla miktarı satış hesabına katmayın. Elle ayrılan fazlayı ve onaylı düzeltme akışını koruyun.

### 3. E4 · Kısmen dolu depoda silme başarılı görünüp kayıt geri geliyor — yüksek

**Konum** `src/data/bekleyen.ts:74–82,115–121,145–155,186–193`.

**Tekrar** Eski listede A varken ilk sekmeyi `#A` anahtarının boş olduğunu gördükten sonra, kopyayı yazmadan durdur. İkinci sekmede yalnız `#A` ve yedi karakterlik `"bitti"` değerine yetecek alan bırak. Bağımsız `agrovia_bitti_…` anahtarına yer olmasın. A'yı sil. `sorunluSil` true döndü, yalnız yerindeki işaret yazıldı. Başka bir önbelleği kaldırıp alan aç ve ilk sekmenin gecikmiş yazımını tamamla. Sayacı yenileyince **1 bekleyen** çıktı. Aynı deney yeterli alanla **0** verdi. Kota, anahtar ve değer uzunluğuna göre hata veren yerel depolama taklidiyle uygulandı.

81. satırdaki son `|| yerinde` bağımsız işaret yokken başarı bildiriyor. Eski sekme tek işareti ezince kullanıcı tarafından silinmiş bir kayıt yeniden gönderilebilir. Testte yeniden kuyruğa girişi doğruladım, sunucuda ikinci yazım iddiasında bulunmuyorum.

**Düzeltme** Eski liste dururken ayrı işaret kalıcı olarak doğrulanmadan silme başarısı göstermeyin. Kısmi yazımda işlemi tamamlanmamış olarak gösterip yer açılınca tekrar deneyin. Geç kopya, alan açılması ve sayfa yenilemesini birlikte sınayın.

### 4. Ortak telefonda yarım çıkış, doğrulanmamış bağlantı yüzünden atlanıyor — yüksek

**Konum** `src/state/AppContext.tsx:56–57,67,79–94,170–174`, `src/lib/cikis.ts:29–32`, `src/pages/SifreBelirle.tsx:33–37`.

**Tekrar** Yerel Chromium ve `tests/e2e/ortaktelefon.js` içindeki sahte oturumla A hesabını aç. Kayıtlı oturum hâlâ varken yarım çıkış işaretini bırakıp uygulamayı yeniden aç. Olağan açılışta giriş ekranına döndü, kayıtlı oturum silindi. İkinci deneyde yeni bir doğrulanmış oturum olmadan kurtarma türünü belirten adresle açınca şifre belirleme ekranında eski test hesabının e-postası göründü ve oturum kaldı. Şifre değişikliği yapılmadı. Gözlenen etki eski oturumun yüklenmesi ve hesap bilgisinin görünmesiyle sınırlı.

İşaret durduğu sürece `acilisOturumu` doğru çalışıyor. Ancak çağıran bileşen adres metnine bakıp işareti önceden siliyor. Bu, 5.1 öncesinden kalan bir yol. Yeni yardımcı işlev tek başına koruma sağlamıyor.

**Düzeltme** Yarım çıkışı öncelikle tamamlayın. Davet veya kurtarma için yeni oturumu doğrulamadan eski işareti kaldırmayın. Doğrulama başarısızken hesap bilgisi ve şifre formu göstermeyin. Tarayıcıda normal açılış, geçersiz bağlantı ve doğrulanmış yeni oturum için ayrı test ekleyin.

## E3 ve testlerin kapsamı

- **E3** · `src/data/bekleyen.ts:115–121,145–155,186–193`. Eski listede A varken yeni anahtar yazımlarını kota hatasıyla reddettim. Silme sırasında depoya her erişimin hemen öncesinde ayrı bir deneyde eski sekmenin listeye B eklemesini taklit ettim. 48/48 konumda B tekrar okunabildi. İşaret hiç yazılamayınca A'yı çıkaramamak güvenli davranış. E4'teki kısmi başarı bundan ayrı.
- **Test kapsamı — orta** · `src/data/kayitKaybi5.test.ts:69–92,97–129`, `tests/e2e/kooppara.js:201–207`, `supabase/tests/kayit_kaybi_5_testleri.sql:21–35`. Kilitsiz birim deneyi anında paylaşılan depo taklidi kullanıyor. Tarayıcıdaki “ödeme” senaryosu “Tahsilat al” seçiyor, kilidi devre dışı bırakmıyor ve sahte işlem sayısını denetliyor. Bu testler geçse bile çift ödeme kaçabilir. Gerçek iki sayfada kilitli ve kilitsiz ödeme, defterde satır sayısı ve işaretli tutar, yalnız tek işarete yeten kota, eski oturumla doğrulanmamış bağlantı ve mevcut gün üstüne ölçüm sırasını regresyon testlerine ekleyin.
- **Yetkiler** · İncelenen farkta başka çiftliğe yeni yazım yetkisi verildiğini gösteren bulgu çıkmadı. E1 aynı çiftliğin yetkili yazımıyla ilgili. Ortak cihazdaki hesap gizliliği riski yukarıda ayrıca gösterildi.

## Doğrulama kaydı

- GitHub'dan alınan sürüm dosyalarıyla hazırlanmış yerel inceleme kopyası kullanıldı. 5.1'in 20 yeni birim testi 5.0 kodunda 17 başarısız, 3 başarılı sonuç verdi. 5.1'de tekrar koşusunda 20/20 geçti.
- PostgreSQL 17.12 ve yerel Supabase taklidi kullanıldı. 81. dosya öncesinde yeni SQL testi T1, 0 L ilaçlı ve 10 L satılabilir sonucu ile başarısız oldu. 81. dosyayı iki kez uyguladıktan sonra 38 SQL test dosyası geçti. Gerçek dış servis uzantıları çalıştırılmadı.
- `npm run denetim` ilk koşuda tamamlanmadı. TypeScript geçti, ESLint 0 hata ve 36 uyarı verdi. Vitest 32 başarısız sonuç verdi. Node 24'ün genel navigator nesnesini kapatıp iki işçi ve 30 saniye test süresiyle Vitest'i yeniden çalıştırdım. 107 dosyada 2.644/2.644 geçti. Bu ayrı koşu ilk denetimin geçtiği anlamına gelmez. Madge çalıştırılmadı. Ayrı çevrimdışı denemede paket önbellekte bulunamadı (ENOTCACHED).
- **Tarayıcı testleri tam geçmedi.** Sahte sunucuyla `ortaktelefon.js` ilk tur 9/9 geçti, tekrarda zaman aşımı görüldü. `cevrimdisi.js` 2/7 geçti. `kooppara.js` tamamlanamadı, tek başına seçilen 5.1 senaryosu da tıklamada zaman aşımına uğradı. E2 bulgusu yukarıda tarif edilen bağımsız iki sekme deneyine dayanıyor.
- **İncelenmesi gereken test sonucu — orta** · `tests/e2e/kayitkaybi.js:52–57,63–69`. Bir koşuda 6/8 geçti. Bozuk eski kayıt yanında sağlam 112 L beklenirken sahte sunucuda önceki 111 L kaldı. Ardından iki sekme testi telefonda 2 yerine 3 kayıt saydı. Aynı sayfadaki önceki başarısız senaryonun artığı ikinci sonucu etkileyebilir. Tekrarda 0/8, çoğunlukla zaman aşımı görüldü. Bağımsız veri kaybı doğrulanmadı. Her senaryoyu ayrı tarayıcı bağlamında başlatın, 112 L kaydının kimliğini ve gönderim sonucunu izleyin, iki sekme testinde yalnız o testin kimliklerini sayın.
- Canlı site, canlı veritabanı, gerçek Groq ve fiziksel telefon testleri çalıştırılmadı. Uygulama kodu, SQL, Word ve pano değiştirilmedi.

## Karar

Önce şunlar düzeltilmeli — kilitsiz çift ödeme, mevcut günün ölçümlerle uyumsuz kalması, kısmi kotada silinen kaydın geri gelmesi ve yarım çıkışta eski hesabın açılması.
