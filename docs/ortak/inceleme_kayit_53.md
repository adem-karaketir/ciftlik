# Agrovia 5.3 · Bağımsız yeniden inceleme

23 Aralık 2026 · `claude/bold-carson-4lxn71` · `fc56d26` → `5c156340e3f713dda0490480dc499414748c5154`

**Yayın engeli var.** Ödeme onayı ve ters sırada toplu ölçüm düzeldi. Bir kuyruk yarışında silme başarılı döndükten sonra süt yazıcısı çağrılabildi. Bu sonuç yerel ve kontrollü bir zamanlama deneyinden geliyor. Canlıda kayıt oluştuğuna dair gözlem yok.

## Dört sorunun yanıtı

1. **E2 — özgün hata giderildi.** `src/components/cariGonder.ts:15–18`, `src/data/tekSefer.ts:154–159,169–180,206–216`. Gerçek istemci işlevlerini yerel PostgreSQL 17.12'ye bağladım. İlk −500 TL'den sonra tarayıcı izini ayırıp aynı yöneticiyle tekrar denedim. Üç ret, arada modülün yeniden yüklenmesi dahil üç ayrı soru üretti. Defter 1 satırda kaldı. Tek olumlu yanıt 1 satır daha yazdı. Sonraki iki deneme tekrar sordu ve toplam −1.000 TL'de kaldı. Onay yanıtları bu deneyde taklit edildi. Kayıp cevap, hata, tutar değişimi ve çift tıklama birim testleri geçti. Pencere kapatma olumsuz yanıtla aynı dalı kullanıyor. Ayrı fiziksel kapatma testi çalıştırılmadı. 10 dakikalık sınır ve aynı sekmenin kendi başarılı kayıtlarını tanıması korunuyor.
2. **E4 — kısmen.** Bağımsız iki sessionStorage ve ortak localStorage ile olağan silme ve yenileme koruması çalışıyor. Gönderim işareti yazıldıktan 10 ms sonra silme yaptığımda yazıcı çağrılmadı. İşaret yazımının önüne silme ve geç kopyayı yerleştirince sonuç değişti. Hiç yer yokken eski listedeki kayıt görünür kaldı ve gönderilmedi.
3. **E1 — giderildi.** `supabase/migrations/20270219000001_kayit_kaybi_6.sql:20–67`. Dört günü iki bağlantıda 1→4 ve 4→1 sırayla, ayrı hayvanlar için yazdım. Üçüncü bağlantı ilk günün danışma kilidini geçici tuttu. Yalnız ekleme ve karışık ekleme/güncelleme için hem tek toplu komutu hem ayrı komutları sınadım. 4 koşuda 8 işlem tamamlandı. 16 günün her birinde 4 L ilaçlı, 6 L satılabilir kaldı. Sürekli 40P01 taklidinde kayıt bekleyenlerde kaldı ve hata kalkınca gönderildi. Bkz. `src/data/kayitKaybi7.test.ts:145–154`, `src/data/yazSut.ts:36`, `src/data/VeriContext.tsx:160`. 40001 aynı kod dalında, ayrıca zorlanmadı.
4. **Eski işaretler tanındı.** `src/data/bekleyen.ts:79–86,103–107,140–148,172–182`. 5.0'ın yerindeki `"bitti"` değeri ve 5.1–5.2'nin `agrovia_bitti_…` anahtarıyla ayrı ayrı, iki modülden eşzamanlı gönderimi ve yeniden yüklemeyi denedim. Her iki durumda 0 çağrı ve 0 bekleyen. Yeni kaydın dolu depoda tek sekmeden silinmesi ve gönderilmesi de geçti. Eşzamanlı kullanım aşağıda.

## Yayın engeli · Silme işareti gönderim sırasında ezilebiliyor — yüksek

**Konum** `src/data/bekleyen.ts:84–95,145–148,216–223,290–317`. Silme metni `src/components/SorunluSutler.tsx:41`.

**Tekrar** Eski listede ve kendi anahtarında A varken ilk sekme gönderim için A'yı okusun. 305. satırın ortak işareti yazmasından hemen önce durdurun. İkinci sekmeden `sorunluSil` çalıştırın. Sonuç true. Daha önce okunmuş gecikmiş kopyayı A'nın veri anahtarına yazın. İlk sekmeyi devam ettirin. Gönderim işareti kalıcı `1` değerini eziyor. Yerindeki işaret de geç kopyayla silindiği için 40 ms sonraki denetim geçiyor. Taklit yazıcı bir kez çağrıldı, kuyruk bir gönderim bildirdi. Bu sırayı depolama çağrısında kontrollü kesme ile kurdum. Gerçek tarayıcıda aynı dar zamanlama kendiliğinden gözlenmedi.

**Düzeltme** Bitiş bilgisini gönderim sahibinin değiştiremeyeceği şekilde saklayın. Silme ve gönderime alma işlemlerini kayıt kimliği için tek atomik işlemde sıralayın. Silme kesinleşmişse gönderim başlatılmasın. İstek zaten yoldaysa arayüz kesin silme sözü vermesin. Bu sırayı testte zorlayın.

## Son düzeltmeye ilişkin ek bulgu · Yeni kayıt için iki gönderim — orta

**Konum** `src/data/bekleyen.ts:302–317`, `src/data/kayitKaybi7.test.ts:129–138`.

**Tekrar** Eski liste anahtarı `[]`, yeni A yalnız kendi anahtarında olsun. Kotayı mevcut boyuta sabitleyin. İki bağımsız sekmeden aynı anda gönderin, yazıcı cevabını 95 ms geciktirin. İki sekme de işareti yazamayınca `g = null` ile devam etti. İkisi de 1 başarı bildirdi, yazıcı 2 kez çağrıldı. Yer varken aynı denemede 1 çağrı oldu. Sunucuda iki ayrı süt satırı veya iki kat litre doğrulanmadı. Bu yüzden tek başına yayın engeli saymıyorum.

**Düzeltme** Tek kopyayı silmeden kayıt bazında gönderim sahipliği alın. Sahiplik alınamıyorsa veriyi koruyup yeniden deneyin. Dolu depo ve iki eşzamanlı gönderimi tek regresyon testinde birleştirin.

## Test kapsamı

- Node 24, altı hedefli Vitest dosyası, 152/152 geçti. Yerel PostgreSQL'de 82 dosya kuruldu, 82 tekrar uygulandı. `kayit_kaybi_6_testleri.sql` 7/7 geçti.
- Yerel esbuild paketiyle Chromium'da `tests/e2e/ikisekme.js` ve taklit RPC kullanıldı. 8/10 geçti. İki gerçek sekmede dolu depo ve iki farklı yenileme sırası geçti. Kilit ve 82 var/yok kombinasyonlarında 12'şer deneme beklenen defter sonucunu verdi. Kilit ve 82 birlikte yokken sıfır, diğerlerinde tek −500 TL. Kilitsiz ve 82 mevcutken ekran onayları geçti. 82 mevcut ve kilit açıkken bekleme, 82 yok ve kilit kapalıyken tıklama zaman aşımı oldu. Bu iki ekran koşusu sonuçsuz.
- Gerçek PostgreSQL ödeme deneyi ile tarayıcı deneyi ayrı çalıştırıldı. Tam tarayıcı paketi, canlı sistem, fiziksel telefon ve tüm proje denetimi çalıştırılmadı. Yalnız rapor eklendi.

**Karar — Yayın engeli var.**
