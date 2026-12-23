# Agrovia 4.93 • Kayıt kaybı ve çift ödeme yeniden incelemesi

23 Aralık 2026 · ChatGPT · `claude/bold-carson-4lxn71` · `1568c76fb8b0cb313b3f58f774438fad46ed59f0`

**Karar — Genel yayına uygun değil.** 4.92'deki tek sekmeli örneklerin büyük bölümü düzeldi. Yeni deneylerde satışa ayrılan süt miktarı sessizce arttı, tek bir kullanıcı onayı iki hayvana uygulandı ve iki sekme aynı ödemeyi iki defa yazdı. Önce bunları ve aşağıdaki diğer yayın engellerini kapatın.

## Yayına engel bulgular

### E1 · Yüksek · Eşit toplamda elle ayrılmış ilaçlı süt sıfırlanıyor

- Yer — `src/domain/inekSut.ts:68–85`, `src/data/yazSut.ts:74–81`, `src/pages/SutFormlari.tsx:209–223`, `supabase/migrations/20270213000001_kayit_kaybi_2.sql:65–85`, `supabase/migrations/20261202000001_temel_sema.sql:176–181`.
- Deney — Önceki hayvan ölçümü yok. Sabah elle 10 L girilmiş, bunun 4 L'si ilaçlı, satışa ayrılan 6 L. Aktif tedavi bilgisi olmayan hayvana aynı sabah 10 L ilaçsız ölçüm gir. Uygulamanın yerel kayıt yolunda hata veya çakışma dönmedi. İlaçlı 0, satışa ayrılan ve tank 10 L oldu. PostgreSQL de toplam 10 ve ilaçlı 0 döndürdü.
- Neden — Toplu kaydın yerine ölçüm geçince elle ayrılan miktar düşebiliyor. Eşit litre olması nedeniyle değişim uyarısı da kaldırılıyor. Aktif tedaviyi kontrol etmek elle ayrılan sütün kaynağını belirlemiyor.
- Kabul koşulu — Toplam aynı olsa bile ilaçlı miktar azalıyorsa ayrı bir karar alın. Elle ayrılan miktarı ve ölçüm kaynaklarını saklayın. Kullanıcı ayrımı doğrulamadan satışa ayrılan miktar 6 L'yi aşmamalı. Aynı testi çevrimdışı tekrar ve ikinci bir sağım ile çalıştırın.

### E2 · Yüksek · İki sekme tek ödemeyi iki kez yazabiliyor

- Yer — `src/data/tekSefer.ts:65–85`, `src/data/koopPara.ts:162–171`, 76. dosya 95–106 ve `supabase/migrations/20270212000001_kayit_kaybi.sql:49–67`.
- Deney — Aynı kullanıcı ve kooperatif için sunucuya ulaşmamış tek bir eski numara bıraktım. Paylaşılan depoyu okuyan iki ayrı uygulama örneği, aynı 500 TL ödemeyi tekrar gönderdi. İki gerçek yerel PostgreSQL bağlantısında eski numaranın kapanmasını, yeni yazımlardan önce tamamladım. Her iki sorgu NULL döndü. İstemciler iki farklı yeni numara oluşturdu. İki çağrı da 1 döndürdü. Defterde **2 satır, −1.000 TL** oluştu. Önceden ödeme yoktu. Bu, iki farklı yöneticinin bilerek ödeme girmesi senaryosundan bağımsızdır.
- Neden — Eski numara doğru kapatılıyor. “Yazılmadı” sonucundan yeni ödeme oluşturma hakkı birden fazla sekmede kullanılabiliyor. Aynı numaraya uygulanan benzersizlik iki yeni numarayı birleştirmiyor.
- Kabul koşulu — Eski numaranın yerini alacak tek bir yeni işlem kimliğini sunucuda aynı işlem içinde tahsis edin. Tekrarlar aynı kimliği kullanmalı. İçerik farklıysa açık karar isteyin. Sekmelerde ortak kilit ve kilit içinde tekrar okuma ek koruma sağlar. Bilinçli ikinci ödeme ayrıca onaylanabilmeli. Yarış testinde yalnız 1 satır ve −500 TL beklenmeli.

### E3 · Yüksek · Ekran metni onayı yanlış hayvana veya farklı sağım dağılımına uygulanıyor

- Yer — `src/data/yazSut.ts:72–79`, `src/domain/kupeOku.ts:83`, `src/domain/sutBirlestir.ts:92–105,149–150,161–166`, `src/data/bekleyen.ts:119–124`.
- Deney — Küpeleri farklı iki hayvanın adı “Sarı”. İkisi de başlangıçta 10 L. Kullanıcı her ikisine 12 L yazdı. İlk okumada yalnız A'nın değeri 14 L olduğundan ekranda tek uyarı vardı. Kullanıcı onayladıktan sonra B de 14 L oldu. İkinci denemede aynı uyarı metni B'yi de onayladı. Uygulamanın yerel yazıcısı hata vermeden her ikisini 12 L yaptı.
- İkinci deney — Kullanıcı tek toplam 32 L istiyor. Sunucuda sabah 14 ve akşam 20 iken 34 L için onay veriliyor. Daha sonra dağılım 15 ve 19 oluyor. Toplam hâlâ 34 olduğundan aynı onayla iki yeni alan da silinip tek toplam 32 yazılabiliyor.
- Kabul koşulu — Görünen yazıyı ayrıştırmak yerine işletme, gün, sağım, hayvan kimliği, alan, önceki ve önerilen değerleri birlikte taşıyın. Biçim değişiminde silinecek tüm değerleri karşılaştırın. Aynı isimli hayvanlarda küpeyi de gösterin. İlgisiz bir not değişikliği yeni onay gerektirmemeli.

### E4 · Yüksek · İki sekme de başarılı görünürken bir çevrimdışı kayıt kayboluyor

- Yer — `src/data/bekleyen.ts:45–50,75–89,103–115`.
- Deney — Aynı kullanıcı ve işletme için boş sırayı A okudu. A'nın yazmasından önce B aynı sıraya kayıt ekledi ve geri okuyarak doğruladı. Sonra A kendi eski kopyasını yazdı ve doğruladı. İki ayrı modül ve ortak depo taklidiyle her iki ekleme true döndü. Son okumada yalnız A kaldı. Daha önce başarı bildirilmiş B sessizce düştü. Aynı milisaniye şartı yok, okuma ve yazmaların bu sırada olması yeterli.
- Kabul koşulu — Tek satırda durum saklama korunsun. Okuma, değiştirme ve yazma adımlarının tamamı sekmeler arasında tek işlem olsun. Örneğin IndexedDB'de kayıt kimliği başına satır veya desteklenen ortamlarda ortak kilit kullanın. Güvence verilemiyorsa ikinci yazıcıya başarı bildirmeyin. İki başarılı eklemenin ikisi de yeniden açıldığında bulunmalı.

### E5 · Yüksek · Sonuç doğrulanamadığında yeni ödeme gönderilebiliyor

- Yer — `src/data/tekSefer.ts:25–40,47–52,68–86`, `src/data/koopPara.ts:89–94,164–171`.
- Deney — Gerçek istemci kütüphanesini sahte HTTP yanıtlarıyla çalıştırdım. İlk çağrı 503 aldı. Kapatma çağrısında başarılı HTTP 200 ve tamamen boş gövde döndü. İstemci bunu geçerli “yazılmadı” gibi kabul ederek ikinci bir numarayla gönderdi. İlk yazımın kendi yanıtı 200 ve boş olduğunda da sonuç null olmasına rağmen numara silindi. Bu denemede iki farklı gönderim doğrulandı. E2'deki gibi iki gerçek defter satırı ölçülmedi.
- Ek deney — Önceki numara diskte dururken yeni uygulama örneğinde getItem hata verdi. Kod bunu boş liste saydı, önceki numarayı sormadan gönderim yaptı. Yazma başarılıysa eski listeyi de değiştirebilir. Bu, tüm deponun silinmesinden farklıdır.
- Kabul koşulu — Kapatma işlevi doğrulanabilir bir nesne döndürsün. Numara ile birlikte açıkça “yazıldı” veya “kapatıldı” sonucu aransın. Yok, boş, hatalı veya beklenmeyen yanıtta yeni yazım durmalı. İlk ödeme için pozitif ve beklenen satır sayısını denetleyin. Okunamayan ödeme deposunu boş saymayın.

## 4.92 senaryolarının yeniden denemesi • Bölüm 6, soru 1

Durumlar hem önceki örneği hem aynı işlev için yeni karşı örnekleri dikkate alır.

| Bulgu | Durum | Yeniden deneme |
|---|---|---|
| S1 | Kısmen | Aynı 10 L, eski biçim ve 10 → 11 L değişikliğinde ilaçlı işareti korundu. Aktif tedavi SQL testi geçti. Elle ayrılmış miktar E1'de kayboluyor. |
| S2 | Kısmen | Önceden girilen sabah 80 L ile yeni 12 L için onay isteniyor. Başka sağım ve ters yön testleri geçti. Eşit miktar ve farklı kaynak hâlâ belirsiz. |
| S3 | Kısmen | Sabah 10 + akşam 20 iken son sabah ölçümü silinince 20 kaldı. Gerçek manuel tutarın eski ölçüme eşit olması ayırt edilemiyor. |
| S4 | Kısmen | 14 → 15 değişiminde tekrar soruluyor. Eski zorla alanı ve dört satır sınırı düzeltildi. E3'te kimlik ve dağılım değişimi kaçıyor. |
| S5 | Giderildi | “110 litre / 10 litre” birlikte kaldı. 10 + 20 aynı toplamla tek giriş 30 oldu. Not silme ve birleşmiş miktar bildirimi testleri geçti. Hassasiyet farkı aşağıda. |
| K1 | Kısmen | İki listeden tek satıra geçiş, ters yön, yarıda kesilme ve silme testleri geçti. Dolu depoda iki kopyadan biri sorunlu gösterildi, yeni kayıt reddedildi. Alan açılınca tek sorunlu kaldı ve silindiğinde gönderilmedi. İki sekmede E4 sürdü. |
| K2 | Giderildi | Null ölçüm dahil yedi bozuk satır çeşidi ayrıldı. İki sağlam kaydın işlenmesi sürdü. |
| Ö1 | Kısmen | Ağ kopması, 500, 503, yarım JSON, ETIMEDOUT, ABORT_ERR ve belirsizlik sonrası ret korundu. İlk kesin 22023 reddi serbest bırakıldı. E5 ve aşağıdaki kod sınıflandırması açık. |
| Ö2 | Kısmen | Üye sırası, boşluk, üç gün, farklı yönetici, kapalı depoda açık sayfa, yanıt öncesi kapanış, bilinçli ikinci ödeme ve eski işlev testleri geçti. E2 ile E5 kaldı. |
| SQL T9 | Giderildi | `supabase/tests/kayit_kaybi_testleri.sql:83–87` başarılı çağrının içeriğiyle 42501 arıyor. Bağımsız iki çağrıda da başka kooperatif yöneticisi reddedildi. |
| Sayfalama | Kısmen | 1.000 satırlık ilk sayfayı izleyen hayvan artık görülüyor. Sunucu daha düşük sınır uygularsa kısa sayfa sorunu devam ediyor. |
| Sahte sunucu | Kısmen | 200 ortak örnek geçti. İki ondalıklı ölçümlerde aşağıdaki ayrışma var. |

## Hesap tutarlılığı • Soru 2

**Rastlantısal eşitlik yanlış sonuç verebilir.** Kaynak bilgisi yalnız sayılardan geri çıkarılamıyor. Örneğin sabah tek hayvan ölçümü 10 L. Sonra tank kaydı elle sabah 10 ve akşam 20 olarak güncellendi. Sabahın son ölçümü silindiğinde SQL gün toplamını 20 yaptı. Sabah 10 bağımsız bir tank ölçümüyse beklenen 30, yalnız hayvan ayrıntısından üretilmişse 20. Aynı sayılar iki niyeti temsil ediyor. Kaynak işareti veya açık karar olmadan her iki sonucun da her zaman doğru olması mümkün değil. E1'de bu belirsizlik ilaçlı miktarı da etkiliyor.

**Orta önem · Gerçek ayrışma.** `src/pages/SutFormlari.tsx:207–210,219,229–235,259–261`, `src/domain/inekSut.ts:57–64,80`, 76. dosya 44–57. Formun sayı dönüştürücüsü 10,04 değerini kabul etti. İki ayrı hayvan için 10,04 + 10,04 girdim. Telefon ham değerleri toplayıp 20,1 L hesapladı. PostgreSQL satır başına bir ondalık sakladığı için 20,0 L döndürdü. Bu örnekte ilaç ve tedavi yoktu. İstemci mesajı da ölçüm dizisini kullanıyor. Girişte hassasiyeti tek ondalığa sınırlayın veya kayıttan önce her ölçümü aynı kuralla yuvarlayıp ondalık litre birimiyle toplayın. Ekran, onay, yanıt ve yeniden okuma eşit olmalı.

**Orta önem · Eksik sayfa.** `src/data/sayfala.ts:6–18`, `src/data/yazSut.ts:92–98`, `src/data/kayitKaybi2.test.ts:161–165`. 3 satırlık yapay kaynağa istek başına 2 sınırı koyduğumda yalnız 2 satır geldi. Yardımcı 1.000'den kısa sayfayı son sanıyor. Mevcut test sunucu sınırını tam 1.000 seçiyor. Gerçek servis limiti denetlenmedi. Kesin satır sayısı veya güvenilir sayfa sonu bilgisiyle tamlığı doğrulayın. Eksik okumayla değişiklik göndermeyin.

## Kapatma, yetki ve eşzamanlılık • Soru 3

`supabase/migrations/20270213000001_kayit_kaybi_2.sql:95–109` ile `supabase/migrations/20270212000001_kayit_kaybi.sql:49–70` aynı kooperatif ve numara üzerinde çalışıyor. İkisinde de önce yönetici kontrolü, sonra aynı benzersiz anahtara ekleme var. Yazım kazanırsa cari başlangıç ayarı ve defter satırları yazılıyor. Kapatma bu ek kilitleri almıyor. İki yerel bağlantıda ikinci işlemin birincinin bitmesini beklediğini kontrol ettim.

| Sıra | Gerçekleşen |
|---|---|
| Aynı ödeme ve aynı numara | İki çağrı da 1 döndürdü, tek ödeme oluştu. |
| Aynı numara, 500 ve 600 TL | İkinci çağrı 22023 aldı. |
| Önce yazma, sonra kapatma | Kapatma bekledi ve 1 döndürdü. |
| Önce kapatma, sonra yazma | Kapatma NULL döndürdü, yazma 22023 aldı. |
| Yazma geri alındı, kapatma bekliyor | Kapatma NULL döndürdü. Aynı numarayla geç gelen istek 22023 aldı. |
| Başka kooperatif yöneticisi | Yazma ve kapatma 42501 aldı. Anonim erişim testleri geçti. |
| İki eşzamanlı sağım ve ayrıca boş güne tank/sağım yarışı | İkinci yazan PT409 aldı. İlk sağım 8 L, diğer gündeki tank 80 L korundu. |

**Aynı numarayla** kapatmanın kesinleşmesinden sonra yazılan bir yol veya denenen sıralarda karşılıklı kilitlenme görmedim. E2 iki ayrı yeni numarayla oluşuyor. E5 ise istemcinin geçerli kapatma yanıtı aldığından emin olamamasıyla ilgili.

## Hangi cevaplar belirsiz kalmalı? • Soru 4

`src/data/tekSefer.ts:47–51,83–86` bağlantı kodlarının bir kısmını ayırdıktan sonra biçimi eşleşen her kodu kesin sayıyor. Eşleşme HTTP durumunun önüne geçiyor. Sahte 504 yanıtında kod olarak 50400, mesaj olarak gateway timeout verdim. Kesin sayıldı ve tekrar farklı numarayla gönderildi. 408 ve PGRST999 birleşimi de true verdi. Bu iki kod sınıflandırmayı sınamak için oluşturuldu, gerçek servisin bu kodları verdiğini iddia etmiyorum. Yalnız 500 veya 503, bağlantı kaybı ve kodsuz zaman aşımı doğru biçimde belirsiz kaldı.

Kaynağı doğrulanmış, işlemin reddedildiğini kesin bildiren hataları ayırın. Tanınmayan aracı hataları, geçersiz gövde, eksik durum ve belirsiz 5xx sonuçları için numarayı koruyun. Önceki deneme belirsizse yeni ret öncekinin sonucunu kanıtlamaz. Bu son durum mevcut testte geçti. E5'teki boş başarılı cevap hata sınıflandırmasına hiç girmiyor, ayrı doğrulama şart.

## Depo geçişi ve çözüm tercihleri • Sorular 5 ve 6

1. **Tek listeli localStorage** tek sekmede iki yazma arasındaki çökme sorununu gideriyor. Eski listeler ve dolu depoda sağlam kaydın kendiliğinden silindiğini görmedim. E4 nedeniyle birden fazla yazıcıda tek başına yeterli değil. Özellikle `bekleyen.ts:78–89` geçiş yazımları da aynı kilide dahil edilmeli.
2. **Sunucuya sorarak ödeme kapatma** üye ve para bilgilerini telefonda bırakmadan çalışabilir. Bu tercihi destekliyorum. E2 için eski numaradan tek halef üretimi, E5 için açık sonuç sözleşmesi gerekli. Ayrıca 4.92 deneme kaydındaki `agrovia_islem_cari_…` anahtarı 4.93'ün kullanıcı ve kooperatif anahtarıyla okunmadı. Eski örnek numara varken yeni gönderim başladı. 4.92 canlıya çıkmadıysa bu yalnız deneme cihazları için geçiş notudur. Böyle cihazlarda önceki işlemleri elle mutabık kılın.
3. **Görülen değere bağlı onay** ilgisiz bir not yüzünden yeniden soru sormamak için yerinde. E3 nedeniyle tek başına ekrandaki metni kullanmayı uygun bulmuyorum. Değeri yapılandırılmış alan ve kayıt kimliğiyle bağlamak yeterli olabilir. Tüm günün sürümünü her değişimde zorunlu tutmak şart değil.

## Denetim kapsamı ve teslim

- Bağımsız yerel kopyada npm ci tamamlandı. Node 24.24.0 kullanıldı. Paket Node 22.x beklediği için sürüm uyarısı verdi. Önceki inceleme temelinden değişen 59 src ve supabase dosyası GitHub nesne kimliğiyle karşılaştırıldı.
- Yedi Vitest dosyası, **102/102** geçti. bekleyen 8, kayitKaybi 16, kayitKaybi2 19, tekSefer 24, sutBirlestir 17, inekSut 16, sutKurali 2. Bunlara ilave olarak yukarıdaki bağımsız senaryolar çalıştırıldı.
- İzole PostgreSQL 16.16 üzerinde 76 dosyalı yerel kurulum yapıldı. 75 ve 76 tekrar uygulandı. Yerel Supabase kimlik taklidi, asgari depolama tabloları ve sahte zamanlayıcı kullanıldı. Ağ ve bildirim uzantıları etkinleştirilmedi. `kayit_kaybi_testleri.sql` 10/10 ve `kayit_kaybi_2_testleri.sql` 8/8 geçti. Ortak JSON örnekleri ikinci pakete verildi. Yarışlar ayrı bağlantılarla bağımsız çalıştırıldı.
- Sekmeler arası sıralamalar iki bağımsız uygulama örneği ve ortak bellek taklidiyle oluşturuldu. E2'de yazımlar yerel PostgreSQL'e gitti. E5'te HTTP yanıtları taklitti. Gerçek cihaz, tarayıcı paketi, tüm proje test paketi, üretim ve gerçek Groq bu inceleme kapsamında çalıştırılmadı.
- İlk düzeltme sonrası kabul sırası E1, E2, E3, E4 ve E5 için kalıcı regresyon testleri, ardından gerçek iki sekme ve düşük depolama denemesi. İki denemede de her başarılı yerel kaydın yeniden açılışta korunması, tek ödeme niyetinin tek defter satırına dönüşmesi ve ilaçlı miktarın onaysız düşmemesi gerekli.
