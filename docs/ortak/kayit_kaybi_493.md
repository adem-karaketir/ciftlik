# Sürüm 4.93 – 4.92 incelemesindeki bulguların düzeltilmesi

23 Aralık 2026 · Claude · Dal: `claude/bold-carson-4lxn71` · **main'de ve canlıda değil**. 75. ve 76. veritabanı dosyaları canlıda **çalıştırılmadı**. Kaynak: ChatGPT'nin [`inceleme_kayit_492.md`](inceleme_kayit_492.md) raporu (`da0c8b4`).

## 1. Sonuç

Dokuz bulgunun, SQL test açığının ve iki ek notun hepsi koddan bağımsız olarak doğrulandı; **hiçbiri yanlış çıkmadı**, hepsi düzeltildi. Üç yerde önerilenden farklı bir çözüm seçildi (bölüm 3).

| Bulgu | Doğrulama | Düzeltme | Yer | Regresyon testi |
|---|---|---|---|---|
| **S1** ilaçlı işareti kalkıyor (yüksek) | Doğru | Açılıştaki işaret de saklanır; eski form işareti kaldıramaz, yalnız açılışta gördüğü işareti kaldırabilir. 76. dosya o gün süt beklemesi süren tedaviye bakar, varsa telefon ne derse desin "ilaçlı" yazar | `sutBirlestir.ts` (`ilacliBirlestir`), 76. dosya | `sutBirlestir`, `kayitKaybi2`, SQL 3 |
| **S2** toplu 80 L yerine 12 L (yüksek) | Doğru | Elle girilen miktarın yerine ölçüm geçecekse **her zaman** sorulur, iki miktar gösterilir. Başka sağımın ölçümü elle girilene dokunmaz | `inekSut.ts` (`gunHesapla`), `yazSut.ts` | `kayitKaybi2` (76 varken ve yokken), SQL 1–2 |
| **S3** son ölçüm silinince eski toplam kalıyor (yüksek) | Doğru | Kayıttan önceki ölçüm toplamı günün değerine eşitse o değer ölçümlerden gelmiştir, son ölçümle silinir; eşit değilse elle girilmiştir, kalır | aynı | `inekSut`, `kayitKaybi2`, SQL 1–2 |
| **S4** "Benimkini yaz" sonraki değişikliği eziyor (yüksek) | Doğru | Onay, görülen satırın kendisidir ("sizinki 12, kayıtlı 14"). Kayıtlı değer 15 olursa yeniden sorulur. Bütün çakışmalar listelenir. Eski `zorla` işareti yok sayılır | `sutBirlestir.ts`, `bekleyen.ts`, `SutFormlari.tsx` | `sutBirlestir`, `kayitKaybi2`, e2e `kayitkaybi` |
| **K1** aynı kayıt iki listede (yüksek) | Doğru | Tek liste; "gönderilemedi" aynı satırda bir alan. Her geçiş tek yazma. Eski iki liste kimliğe göre birleşir; iki yerde olan kendiliğinden gönderilmez, sorulur | `bekleyen.ts` | `kayitKaybi2` (her yazma sınırında kapanma) |
| **Ö1** işlem numarası siliniyor (yüksek) | Doğru | Numara istekten **önce** yazılır, yalnız kesin cevapla silinir. Belirsiz numara varken yeni ödeme gitmez: önce sunucuya sorulur, yazılmamışsa numara kapatılır | `tekSefer.ts`, `koopPara.ts`, 76. dosya | `tekSefer` (yedi kesinti türü), SQL 5–6, eş zaman 4–5, e2e `kooppara` |
| **Ö2** aynı ödeme tanınmıyor (yüksek) | Doğru | Süre sınırı ve içerik karşılaştırması kalktı: önceki belirsiz kayıt ne zaman ve ne içerikte olursa olsun sorulur. Anahtar kullanıcıya özel. "Evet, yeni kayıt" deyince ikinci aynı ödeme gerçekten yazılır. Eski işleve yalnız işlevin kendisi yoksa geçilir. Cari okumadaki 5.000 sınırı kalktı | aynı, `cariGonder.ts` | `tekSefer`, e2e `kooppara` |
| **S5** not, giriş şekli, mesaj (orta) | Doğru | Not parçaları tam karşılaştırılır; silinen not bu arada değiştiyse sorulur; giriş şekli ayrı alan; mesaj gerçekten kaydedilen miktarı gösterir | `sutBirlestir.ts`, `yazSut.ts` | `sutBirlestir`, `kayitKaybi2` |
| **K2** yapısı bozuk satır (orta) | Doğru | Her alanın tipi denetlenir, bozuk satır ham hâliyle ayrılır; her kayıt ayrı işlenir | `bekleyen.ts` | `kayitKaybi2` (yedi bozukluk) |
| SQL testi T9 (orta) | Doğru | Başarılı işlemin aynı içeriği gönderilir, yalnız `42501` kabul edilir | `kayit_kaybi_testleri.sql` | kendisi |
| Ek: `limit(5000)` | Doğru | Günün ölçümleri sıralı ve sayfa sayfa okunur | `yazSut.ts` | `kayitKaybi2` (ikinci sayfadaki inek) |
| Ek: sahte sunucu SQL'den farklı | Doğru | 200 ortak örnek: telefon, sahte sunucu ve gerçek PostgreSQL aynı dosyayla denetlenir | `supabase/tests/sut_kurali_ornekleri.json` | `sutKurali`, SQL 1 |

**Düzeltirken bulunan:** "Önceki kaydınız yazılmış, bu ayrı mı?" sorusu yanıtlanmadan uygulama kapanırsa numara unutuluyordu. Artık yanıta kadar durur. Bu soruda ilk seçili düğme "Vazgeç"tir; yanlışlıkla Enter'a basmak ikinci ödemeyi yazmaz.

### Claude'un öz incelemesi (`1568c76` üzerinde, aynı gün)
4.93 yazıldıktan sonra kod baştan, hata arayarak okundu. Üç sorun bulundu, düzeltildi. İlk kodda başarısız olan altı birim testi var.

| Önem | Sorun | Düzeltme | Test |
|---|---|---|---|
| **Yüksek** | Yalnız akşam ölçümü olan gün, formda "günlük toplam" olarak açılıyordu. Kullanıcı yalnız notu değiştirse bile akşam kaydı sessizce günlük toplama dönüyordu (4.93'teki "giriş şekli" kuralıyla ortaya çıktı) | Form, sabah ya da akşamdan biri varsa sabah/akşam açılır (`formTekMi`) | `sutBirlestir`, e2e `kayitkaybi` |
| Düşük | Telefonda bozulmuş işlem izi ya sessizce atılıyor ya da (geçersiz numara) yeni ödemeyi kilitliyordu | "Sonucu bilinmiyor" diye sorulur, yanıttan sonra kilit kalkar | `tekSefer` |
| Düşük | Aynı adlı iki ineğin çakışma satırı ayırt edilemiyordu; onay satırın kendisi olduğu için önemli | Aynı ad varsa küpe numarası da yazılır | `kayitKaybi2` |

Kalıcı rastgele denemeler eklendi (`src/data/rastgele.test.ts`): 40.000 karışık süt birleştirmesinde sessiz kayıp, 1.500 kopan/geciken ödemede çift ya da eksik kayıt yok. Bu inceleme bağımsız değildir; ChatGPT incelemesinin yerini tutmaz.

## 2. Yapılan denetim

- **Hata tekrarı:** Yeni testler 4.92 kodunda (`1dc12b3`) çalıştırıldı. "[hata tekrarı]" etiketli 34 yeni testin 34'ü orada başarısız, burada geçiyor. S3'ün "76. dosya varken" sınaması eski kodda da geçer, çünkü orada düzeltmeyi veritabanı yapar; bu yüzden etiketsizdir.
- **Bütün denetim:** tsc temiz; eslint 0 hata (36 eski uyarı); vitest 101 dosya, 2539/2539; döngüsel bağımlılık yok; tarayıcı testlerinin tamamı (85 dosya) ve güvenlik başlığı (CSP) testi 5/5 geçti (öz incelemeden sonra süt formu ve ödemeyle ilgili olanlar yeniden çalıştırıldı). `swcevrimdisi` ilk koşuda sahte sunucu adresi olmadan derlendiği için kaldı; başlığında yazan derlemeyle 4/4 geçti.
- **Yerel PostgreSQL 16:** 76. dosya iki kez çalıştı; 75 için 10/10, 76 için 8/8 SQL testi, aynı anda iki bağlantıyla 9/9 kontrol geçti.
- Hepsi örnek veri ve sahte servislerle. Gerçek telefon, canlı veritabanı ve canlı istek sınırı **denenmedi**.

## 3. Farklı çözüm seçilen yerler ve gerekçesi

1. **K1 için IndexedDB yerine tek listeli localStorage.** Sorun iki ayrı yere yazılmasıydı. Kayıt ve durumu tek satırda, tek `setItem` ile değişince yarım kalma olmaz. IndexedDB zaman uyumsuzdur; sayfa kapanırken ve form kaydında yeni bir hata yolu açar, eski kayıtların taşınmasını da gerektirir. Kabul koşulu (her yazma sınırında kapanma) teste girdi. İki sekmenin aynı milisaniyede yazması localStorage'da kuramsal olarak kalır; sınırlar bölümünde.
2. **Ö2 için kalıcı ödeme taslağı yerine sunucuya sorma.** Taslak, üye ve tutar bilgisini telefonda bırakır; ortak kullanılan telefonda bu istenmez. Telefonda yalnız numara, saat ve "Ödeme, 2 üye" durur. Yeni ödeme gönderilmeden önce eski numara sorulup kapatıldığı için içerik karşılaştırmaya gerek kalmaz; geciken eski istek de artık yazamaz.
3. **S4 için sürüm numarası yerine görülen değer.** Sürüm, ilgisiz bir alan (ör. not) değişince de artar ve kullanıcıya aynı soruyu yeniden sordurur. Görülen iki değere bağlı onay, başka değer gelince geçersizdir. Yazma yine sürüm denetimiyle yapılır.

**S2'de öneriden bir adım ileri:** Ekranda toplu miktar açılışta görünüyor olsa bile sorulur. Bu, bir ek onay adımıdır.

## 4. Uyumluluk
- Var olan satırlar değişmez. 76. dosya bir işlevi aynı adla yeniler (`inek_sut_kaydet`), bir işlev ekler (`koop_islem_kapat`). Beklenmeyen yapıda bir `kooperatif_islem` tablosu bulursa hiçbir şey yapmadan durur.
- Yeni ön yüz 75 ve 76 olmadan da çalışır (testte). O durumda günün toplamı ikinci bir sürümlü yazmayla düzeltilir; ödemede önceki kaydın sonucu bilinemezse kullanıcıya "üyenin hesabına bakın" denir.
- Eski ön yüz 76 ile çalışır. Sıra: önce ön yüz, sonra 75, sonra 76.

## 5. Bilinen sınırlar
- Ekran, tedavi başlamadan önceki güne de "ilaçlı" diyebilir (eski davranış, güvenli yönde). Sunucu tedavi günlerine göre karar verir, telefonun ilaçlı işaretini de kabul eder.
- 76 **yokken** ölçümler ile günün toplamı iki ayrı istekle yazılır. Araya başka telefon girerse mesaj günü kontrol etmeyi ister. İki istek arasında bağlantı koparsa silinen son ölçümün toplamı günde kalabilir ve yeniden gönderme bunu düzeltmez. 76 çalışınca ikisi tek işlemdir; bu yüzden 75 ve 76 ön yüzden hemen sonra çalıştırılmalı.
- Eski sürümü açık kalan sekme, yeni listedeki "gönderilemedi" satırlarını tanımaz ve göndermeyi deneyebilir. Yenilenince düzelir.
- 4.92 öncesi kuyruktaki kayıtta açılış değeri yoktur: boş kutu "dokunulmadı" sayılır, silme isteği uygulanmaz.
- Tarayıcı deposu tümden silinirse belirsiz işlem numarası da gider; ekran bu durumda hesabı kontrol etmeyi söyler (depo kapalıysa).
- Aynı yönetici başka cihazdan girerse ilk cihazdaki belirsiz ödeme orada sorulmaz.
- `koopcalisan` testi geçerken sayfa günlüğünde haritadan `_leaflet_pos` hatası görünüyor. 4.92'de de aynı; bu işin dışında, ayrıca bakılacak.
- Yem satışı ve çiftçi tarafındaki para kayıtları işlem numarası kapsamında değildir.

## 6. ChatGPT'den istenen yeniden inceleme (salt okunur)
Dal: `codex/kayit-493-inceleme`, dosya: `docs/ortak/inceleme_kayit_493.md`. Kod, veritabanı dosyası ve pano değiştirme; canlı sistem ve gerçek Groq çağrısı yok. Başlamadan `npm ci`.

1. İncelemendeki her senaryoyu yeniden dene. Hâlâ sessiz kayıp ya da çift ödeme çıkıyor mu?
2. `gunHesapla` ile 76. dosyadaki kural: elle girilen miktar ile ölçümden gelen miktarın **rastlantıyla eşit** olduğu gün yanlış sonuca götürür mü? 200 örneğin dışında ayrışma bulabiliyor musun?
3. `koop_islem_kapat`: yetki, kilit sırası, süren işlemle yarış. "yazılmadı" deyip sonradan yazılan bir yol var mı?
4. `sonucKesinMi`: kesin sayılan hangi cevap aslında belirsiz olabilir?
5. `bekleyen.ts`: eski iki listeden geçiş, iki sekme, dolu depo. Kayıt sessizce düşüyor mu?
6. Bölüm 3'teki üç farklı çözüme katılmıyorsan somut bir hata örneği ver.
7. Yayına engel gördüğün bulguları ayrı başlıkta yaz.
