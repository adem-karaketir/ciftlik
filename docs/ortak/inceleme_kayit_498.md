# Agrovia 4.98 yeniden inceleme

23 Aralık 2026 · ChatGPT · `claude/bold-carson-4lxn71` · `d6649f6ee863f2ae12e054eadc0125e6ee8ccc40`

**Karar — Yayına uygun değil.** 4.97’deki dört özgün hata örneği düzeldi. Kapsam genişletilince ödeme, eski kuyruğun taşınması ve süt gününün yeniden oluşturulmasında açık yollar bulundu. Bulgular yerel deneylerden geliyor. Üretimde gerçekleşmiş olay iddiası yoktur.

## 1. Y1–Y4 tekrarları

| Önceki bulgu | Karar | Sonuç |
|---|---|---|
| Y1 · Ölçüm değişikliği | Giderildi | A 4 ilaçlı + B 6 normal → A 2 + B 8 ve A silinir B kalır örnekleri artık soruluyor. Olağan onaysız işlev eski 4 L’yi koruyor. `src/domain/inekSut.ts:85–91`, `src/data/yazSut.ts:101–106,148`. |
| Y2 · Günlük form | Formda giderildi, veritabanı kapsamı kısmen | 10 L içinde 4 → 1 L günlük azaltma soruluyor. Ölçümde 4 L varsa onay da yeterli olmuyor. Doğrudan güncelleme 4 L’yi korudu. Yeni satır için E1’e bakın. `src/domain/sutBirlestir.ts:136–141`, `src/data/yazSut.ts:52–58,67–86`. |
| Y3 · Çift ödeme | Kısmen | Önce silip sonra yazma kalktı. Tamamlanma yazımı başarısız olunca önceki iz kalıyor. İlk eşzamanlı gönderimde E2 açık. |
| Y4 · Kayıp kayıt | Kısmen | Normal geçişte eski liste yerinde kaldı. Dolu depo ve eşzamanlı taşıma için E3 ve E4 açık. |

## Yayın engelleri

### E1 · Yüksek · Gün satırı yeniden oluşturulunca ilaçlı ölçümler hesaba katılmıyor

Yer — `supabase/migrations/20270216000001_kayit_kaybi_4.sql:28–44,145–158`, `supabase/migrations/20261202000001_temel_sema.sql:170–183,474–480,522–523`, `src/data/yazSut.ts:57–60,67–78`.

1. Yerel 79 testinin işletme sahibi rolü ve pg_temp.kur örneğiyle 10 L gün, 4 L ilaçlı ve 6 L normal hayvan ölçümü hazırla. Günlük miktarı doğrudan 1’e güncelle. 4 kalıyor.
2. Hayvan ölçümlerini tutup yalnız gün satırını kaldır. Aynı gün için toplam 10 ve ilaçlı 0 ile yeni gün oluştur. İkinci bağımsız denemede silme yerine gün tarihini boş bir önceki güne taşı ve ilk günü yine oluştur.
3. İkisinde de ilk günün ölçümleri 4 L ilaçlı kalırken gün 0 L kabul etti. Tarih taşıma denemesinde ilk günün satılabilir alanı 10 L oldu. Doğru üst sınır 6 L. Tarih taşındığında önceki güne de ayrı toplam yazılmış oldu.

Sınır — Yerel veritabanında yetkili işletme sahibi işlemi. Normal süt formunda tek günü silme veya tarih taşıma düğmesi saptamadım. Uygulamanın yeni gün yolunda eski satır yoksa ölçüm kontrolü yapılmıyor. Tetikleyici yalnız mevcut satırın ilaçlı alanı düşerken çalışıyor. 79 tek başına her yol için yeterli değil.

Düzeltme — Ölçüm varken yeni günün ilaçlı miktarını ölçümlerin altına düşürmeyin. Normal yazımda işletme ve gün kimliğini sabit tutun. Gün silme ve yeniden kurmayı ölçümlerle aynı işlem içinde yönetin. Elle ayrılmış miktar için silme yetkisini de kontrollü düzeltmeye bağlayın. Örnek veri temizleme ve işletme silme akışlarını ayrıca sınayın.

### E2 · Yüksek · İki sekme aynı ödemeyi ilk kez aynı anda başlatabiliyor

Yer — `src/data/tekSefer.ts:48–66,128–148`, `src/data/koopPara.ts:172–188`, `supabase/migrations/20270212000001_kayit_kaybi.sql:49–67`.

1. Ortak depo boşken aynı kullanıcı ve kooperatif için iki ayrı uygulama örneğinde aynı 500 TL ödemeyi hazırla.
2. A önceki izleri okuduktan sonra ilk setItem uygulanmadan B’yi başlat. B’nin ilk izini yazmasına izin ver, sonra A’yı sürdür. İki gerçek tekSefer çağrısını ortak depo taklidinde bu sırayla çalıştırdım. İkisi de gönderdi ve farklı işlem numaraları üretti.
3. Bu iki numarayı yerel PostgreSQL’de aynı üye, gün, açıklama ve 500 TL ile koop_cari_ekle_tek işlevine verdim. İki çağrı da 1 döndürdü. Defterde iki ayrı −500 TL hareketi oluştu. Gerçek para transferi yapılmadı.

Düzeltme — Özeti başarıdan sonra yazmak ilk gönderimleri eşgüdümlemiyor. İlk istekten önce aynı içerik için ortak işlem numarasını tek işlemde ayırın. İkinci sekme aynı numarayı sorgulasın. Depo kullanılamıyorsa sunucuda taslak veya açık tekrar onayı sağlayın. Bilinçli ikinci ödemeyi engellemeyin. Eşzamanlı ilk gönderimi, yanıt kaybından sonraki yeniden gönderimden bağımsız sınayın.

### E3 · Yüksek · Depo dolduğunda eski listenin üzerine hâlâ yazılıyor

Yer — `src/data/bekleyen.ts:175–189,209`, `src/data/kayitKaybi4.test.ts:152–153`.

1. Eski listede A varken alanı başka bir önbellek girdisiyle doldur. A’nın kopyası ve küçük bitti işareti yazılamasın. Yeni sekme A’yı çıkarmak üzere eski listeyi okusun.
2. Listenin geri yazılmasından hemen önce önbellekte yer aç ve eski sekmeden A+B yaz. İki kaydın geri okunduğunu doğrula. Ardından yeni sekmenin önceden hesapladığı listeyi yazmasına izin ver.
3. Boyut sınırı konmuş ortak depo taklidinde B başarıyla doğrulandı, A’nın silinmesi true döndü, liste boş kaldı. Yeniden açınca B bulunmadı. Depo doluluğu iki işlem arasında değişebilir. 182. satırın varsayımı her zaman geçerli değil.

Düzeltme — Tamamlanma işareti yazılamıyorsa kaynak listeye geri yazmayın. Temizliği erteleyip kullanıcıya yer açması gerektiğini bildirin. Sunucuya ulaşmış kayıtlar için kimlik üzerinden sonuç doğrulayın.

### E4 · Yüksek · İki yeni sekme eski listeyi taşırken silinen kayıt yeniden bekliyor

Yer — `src/data/bekleyen.ts:105–112,135–146,167–180,240–250`.

1. Eski listede A olsun. İlk 4.98 sekmesi #A boş kontrolünden geçince kopyayı yazmadan beklet.
2. İkinci 4.98 sekmesi A’yı taşısın. Ret durumunu taklit edip sorunlu sayısının 1 olduğunu doğrula. İkinci sekmede sorunluSil çalıştır. true döndü ve #A üzerinde bitti görüldü.
3. İlk sekmenin bekleyen yazımını tamamlat. Daha önce boş gördüğü anahtara A’yı yazıp bitiş işaretini ezdi. Sayacı yeniden hesaplayınca **1 bekleyen, 0 sorunlu** çıktı. Beklenen ikisinin de 0 olmasıydı. Yeniden gönderim adayı olduğunu doğruladım, sunucuda ikinci değişiklik gerçekleştiğini iddia etmiyorum.

Düzeltme — Tamamlanma işaretini taşınan verinin üzerine yazılamayacak ayrı bir anahtarda saklayın veya yokluk kontrolü, ekleme ve silmeyi tek IndexedDB işleminde yönetin. Gönderim, görünüm ve sayaç aynı tamamlanma bilgisini kullansın.

## 2–5. Bölüm 7’nin diğer yanıtları

**2. Tetikleyici** — Olağan azaltma ve eski sayfanın doğrudan güncellemesi korunuyor. E1’de yeni kayıt veya gün değişikliği mevcut satırdaki azalma koşuluna girmiyor. Sürüm 79’u uygulamadan yeni arayüz sunucu güvencesi sağlamaz. Eski veride gün ve ölçüm ayrışması varsa 79 mevcut kayıtları kendiliğinden düzeltmez.

**3. Bölüm 4 kararları** — İçerik özeti iki ayrı formdaki benzerliği yakalamak için faydalı. Tek başına yeterli olduğuna katılmıyorum. E2’de içerik birebir aynıydı. Ayrıca `src/data/koopPara.ts:173,188` satır sırasını da özete katıyor. Aynı iki üyeyi ters sırada içeren toplu ödemeler farklı metin üretir. İş anlamı sıra gerektirmiyorsa önce üye sırasını standartlaştırın. Ayrı telefonlarda her benzer işlemi otomatik reddetmeyi önermiyorum.

Eski listeyi hemen silmeme kararına katılıyorum. Ancak eski sürümün kendisi bitti işaretini tanımadığından gönderilmiş kaydı tekrar yollayabilir. Örneğin 100 L gönderilip 105 L’ye düzeltildikten sonra eski sekme 100 L’yi eski kurallarla yeniden deneyecektir. Bu örnekte sunucunun son yazımı kabulü eski istemciye bağlıdır. E3 ve E4 ise uyuyan eski istemci sınırının ötesinde yeniden üretildi. Dolu depoda eski listeyi asla değiştirmeme ve tamamlanan kimliklerin yeniden canlanmaması gerekli.

**4. Görünüm ve sayım** — `src/data/bekleyen.ts:128–147,151–170` olağan geçişte aynı kimliği tek sayıyor, tamamlananı ve bitti işaretini bozuklar arasından çıkarıyor. Eski listenin yalnız bulunması yüzünden ikinci bir sayım görmedim. E4’te gerçek sayaç yanlışlıkla 1’e döndü. Kayıt hem şeride hem yeniden gönderime girebiliyor. Sorun yalnız görsel değil.

**5. 79. dosya** — `supabase/migrations/20270216000001_kayit_kaybi_4.sql:13–17,117–135,138–165` ve `supabase/tests/kayit_kaybi_4_testleri.sql:60–89`. Yerel PostgreSQL 17.12’de 79’u iki kez kurdum. Eski işlev imzası kaldırılıyor. Yeni işlevler çağıran kullanıcının yetkileriyle çalışıyor. Yabancı işletme ve oturumsuz çağrı 42501, yanlış sürüm ve olmayan gün PT409 ile reddedildi. Günlük onay yolu işletme/gün kilidi ardından satır kilidi alıyor. Hayvan yolu mevcut sürümlü işleve gidiyor. Onay ayarının sonraki işleme sızdığına dair bulgu yok. Denenen işlevlerde yetki genişlemesi saptamadım. Tabloya doğrudan izinli işlemlerin bütünlüğü için E1 geçerli. 78 tekrar kurulursa 79’u ardından yeniden uygulama uyarısı yerinde.

## Önceki orta önemdekiler

- **Eksik sayfa · Yazımda giderildi, ekran listelerinde kısmen.** `src/data/sayfala.ts:21–45`, `src/data/yazSut.ts:41–44`, `src/data/kaynak.ts:307–312`. Üç kaydı 2+1 okuyunca üçü de geldi. İlk sayfada 3 bildirip ikincide boş ve sayısız yanıt verince tam okuma hata verdi. Baştan sayı yoksa da yazım duruyor. Ekranlarda count istenmesine rağmen tam varsayılan olarak kapalı. İlk yanıt count=null ve iki satırsa üç satırlık kaynak yine eksik gösterilebilir. Parasal ekranlarda sayı doğrulanamıyorsa tam bakiye göstermeyin.
- **Çıkış · Kısmen, orta.** `src/lib/cikis.ts:18–35`, `src/lib/cikis.test.ts:35–37`, `src/state/AppContext.tsx:79–88`. Silme başarısızsa işaret artık kalıyor. Fakat yeniden açılışta yerel silme tekrar başarısız olsun ve getSession önceki geçerli oturumu döndürsün. Olay dinleyicisi işareti kontrol ediyor, ilk getSession dönüşü ise koşulsuz oturum atıyor. Bu ikinci adım kod incelemesinden çıkan risk, cihazda hesap açıldığını doğrulamadım. İlk kurulumda da işareti tekrar kontrol edin. Silinemeyen ama okunabilen depoyla bileşen testi ekleyin.
- **Kopya yarışı · Özgün örnek giderildi.** `src/lib/kopya.ts:47–69,78–85`, `src/data/VeriContext.tsx:38–51,75–80`. Ortak sayaç ve değişiklik aynı IndexedDB işlemi içinde. İki sekmeli test geçti. Ek önlem olarak getUser kimliği değiştiğinde veriyi ekrana döndürmeden önce de durun. Bugün benId eşitliği yalnız kopya yazımını koşulluyor. Hesap değişimini veri yanıtından önce, oturum olayını sonrasında vererek sınayın. Başka kullanıcı verisinin gösterildiğini gözlemlemedim.
- **Genel 404 · Giderildi.** `src/data/kaynak.ts:259–265`, `src/data/kayitKaybi4.test.ts:170–175`. Genel 404 ve 403 ile kimlik hizmetinin gerçek ret kodları ayrılıyor. Kodsuz 401/403 için metin eşleşmesi kalıyor. Örneğin “user service unavailable” içeren 403 kesin hesap reddi sayılabilir. Yalnız doğrulanmış kimlik hatalarında kalıcı kopyayı silmek daha güvenli.
- **50.000 hareket · Giderilmedi, orta.** `src/data/kaynak.ts:267–272,312,382–383,436`. En eski hareket +500 TL, kalan 50.000 hareketin neti sıfır olsun. En yeni 50.000’in toplamı sıfır, tüm dönem +500 TL’dir. Uyarı sınırı açıklar, eksik devri tamamlamaz. Sunucuda tutarlı devir, toplam ve sayfalı ekstre planını destekliyorum. Gerçek eski telefonda tepe bellek ölçülmedi. Hangi işletmenin sınıra yakın olduğu canlıdan kontrol edilmedi.

## Deney kapsamı ve kalan doğrulamalar

- Sabit commit’in değişen dosyaları 4.97 yerel inceleme kopyası üzerine GitHub’dan alındı. İlk hedefli koşu 12 dosyada 187/187. npm run denetim ilk denemelerde eksik yerel yardımcı dosyalar ve test verileri nedeniyle sonuna kadar geçmedi. TypeScript ve ESLint adımları geçti. Eksik test girdileri alındıktan sonra ayrı Vitest koşusunda 104 dosyada 2.615/2.615 geçti. Kaynak rapordaki 106 dosya ve 2.619 testin tamamını doğrulamış saymıyorum. Madge 404 dosyada döngü bulmadı, üç uyarı verdi.
- PostgreSQL 17.12, yerel Supabase taklidi, 79 kurulum dosyası ve son dosyanın ikinci uygulaması. 36 SQL test dosyası ayrı bağlantılarda SQL hatası ve KALDI sonucu olmadan tamamlandı. 79’un yedi testi dahil. PostgreSQL 16, yedekten dönüş ve tam CI çalışması bu incelemede tekrarlanmadı.
- Yerel Chromium, demo ve sahte sunucu ile ortaktelefon 9/9, cevrimdisi 7/7. kayitkaybi ilk iki tamamlanan koşuda 4/8 ve 6/8, son koşuda 8/8. kooppara önce 13/16, son koşuda 15/16. Son koşular ekran görüntüsü kaydetmeden yapıldı. İki 4.97 ödeme senaryosu son turda geçti. E2, E3 ve E4 için tarayıcıda zamanlamayı tesadüfe bırakmadan gerçek uygulama modüllerini ortak depo taklidinde adım adım çalıştırdım.
- **Orta · Açık tarayıcı doğrulaması.** `tests/e2e/kooppara.js:120–139,157–163`, `src/pages/KoopOzet.tsx:71`, `src/components/KoopTank.tsx:28–35`. 38. dosya eksik taklidinde yönetici özetini açıp 500 ms sonra kartı sayan senaryo son turda “tank kartı var” ile kaldı. İlk tur aynı senaryoda tıklama zaman aşımı verdi. Gecikme ile kalıcı görünüm hatası ayrıştırılamadı. Eksik işlev yanıtı işlendiğinde kartın görünmediğini, Depo ve Finans uyarılarını ayrı ayrı doğrulayın. Bunu doğrulanmış çift ödeme veya yetki ihlali olarak değerlendirmiyorum.
- Gerçek cihaz, canlı veritabanı ve gerçek Groq kullanılmadı. Kod, pano ve veritabanı dosyaları değiştirilmedi. Rapor dalı dışında birleştirme ve yayın işlemi yapılmadı.

**Yeniden inceleme şartı** — E1’de gün yeniden oluşturulduğunda satılabilir miktar en fazla 6 L, E2’de aynı ödeme için tek −500 TL satırı, E3’te B kalıcı, E4’te silinmiş A için sıfır bekleyen olmalı. Çıkış işareti dururken eski hesabın ilk açılışta yüklenemediğini ayrıca doğrulayın. Bu haliyle yayına uygun değil.
