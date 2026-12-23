# Agrovia platform dönüşümü · Mimari inceleme ve ilk uygulama adımı

23 Aralık 2026 · ChatGPT · `claude/platform-plani` · `cb800a8b36f41e083a2a71fa7e9a2d8c325b5419`

**Karar — Platform hazırlığı başlayabilir. Çoklu üyelik henüz açılmamalı.** 5.4 dalıyla karşılaştırmada tek fark plan belgesi. İki incelemede aynı uygulama kodu esas alındı. G1–G8 kaynak koddan kontrol edildi. Claude'un hesap deneylerini tekrarlamadım. Canlı veri, gerçek e-posta, abonelik ve yetki değişikliği kullanılmadı. Aşağıdaki değişiklikler öneridir.

## 1. G1–G8 doğru mu?

SQL dosya adları `supabase/migrations/` altındadır.

| Risk | Değerlendirme ve kanıt | Yapılacak iş |
|---|---|---|
| G1 · yüksek | Doğru, kapsam kullanıcı adıyla açılmış yönetilen hesaplar. `20270118000001_guvenlik_2.sql:120–135,178–197` parola ve oturumları hesap genelinde değiştiriyor. | Kişisel hesaba geçişi doğrulamadan ikinci üyelik vermeyin. Şifre yönetimi ve üyelik ekleme eşzamanlıysa aynı hesap üzerinde sıralayın. |
| G2 · yüksek | Kısmen. `20261210000001_personel.sql:97–105` üyeliği kapatıyor, yönetilen hesaba genel yasak koyuyor ve pasifleştirmede bütün oturumları siliyor. Her e-postalı hesap genel yasak almıyor. `20270105000001_kooperatif_calisan.sql:345–350` benzer davranıyor. | Pasifleştirme ve yeniden açma yalnız hedef üyeliği etkilesin. İşletme yöneticisi merkezi yasağı kaldıramasın. |
| G3 · yüksek öncelik | Doğru. `20261209000001_kayit.sql:13–26` oturum ve mevcut çiftlik üyeliğine bakıyor. `src/components/urunler.ts:24–31` ekranı kısıtlıyor. Kooperatifin yönetebildiği hesabın kendi çiftliği olabilmesi bugünkü risk. | Önce kişisel hesap niteliğini ve kişinin kontrolündeki iletişim kanalını doğrulayın. Tek başına e-posta onay zamanına güvenmeyin. Önceden oluşmuş sahiplikleri silmeden inceleyin. |
| G4 · yüksek öncelik | Doğru. `20261231000001_kooperatif.sql:79–82`, `20270118000001_guvenlik_2.sql:62–71`. Üstelik `20270105000001_kooperatif_calisan.sql:231–240` bilgi okurken aynı adrese bağlı satırların kullanıcı kimliğini yeniden yazıyor. | Dolu kimliği e-posta eşleşmesiyle değiştirmeyin. Mevcut belirsiz eşleşmeleri incelemeye ayırın. İlk bağlama doğrulanmış davetle, sonraki erişim sabit kullanıcı kimliğiyle olsun. |
| G5 · yüksek, ikinci üyelikten itibaren | Doğru. `src/data/kaynak.ts:278–287` ilk aktif üyeliği seçiyor. `20261231000002_kooperatif_2.sql:30–34` en eski sahipliği seçiyor. Kooperatif bilgisi de tek satıra iniyor. | Her okumaya ve yazmaya açık işletme kimliği taşıyın. Eski istemcide birden fazla aday varsa seçim isteyin veya güvenli güncelleme ekranı açın. |
| G6 · orta | Doğru. `src/data/bekleyen.ts:38,308–311` anahtarı ve gönderim denetimi kişi + çiftlik kullanıyor. `src/data/VeriContext.tsx:60–84` yalnız seçili çiftliği ele alıyor. | Üyelik bazında bekleyen sayısını gösterin. Arka plan gönderimi kendi çiftliğini ve geçerli rolü tekrar doğrulasın. Yetki kalkarsa kuyruk karantinada kalsın, diğer işletmeye taşınmasın. |
| G7 · orta | Doğru. `20270207000001_red_bildirim.sql:78–81` hedefi /sut. `supabase/functions/bildirim/index.ts:79–94,141–151` sabah planındaki çiftlik kimliğini bile mesajda ayrı taşımıyor. | Gönderirken ve açarken üyelik denetimi yapın. Eski hedefsiz bildirimi çoklu üyede güvenli seçime yönlendirin. Kilit ekranında işletme verisini en aza indirin. |
| G8 · yüksek, ortak cihazda | Doğru. `src/state/AppContext.tsx:61,123–124` tek ad saklıyor. `src/lib/kopya.ts:63–73` yazarken bütün depoyu temizliyor. `src/data/VeriContext.tsx:91–100` kişiyle okuyup kopyadaki çiftliği kullanıyor. | Anahtarı değiştirmek tek başına yetmez. Tüm depoyu temizleme yerine hedef kaydı güncelleyin. Kullanıcı, işletme ve üyelik geçerliliği doğrulanmadan eski kopyayı göstermeyin. |

### Ek çapraz işletme riskleri

1. **Yüksek · Personel silme diğer ürünleri kesebilir.** `20261228000001_kullanici_sil.sql:50–64` son üyeliği yalnız çiftliklerde arıyor. Yönetilen hesap bir kooperatifte de aktifse son çiftlik üyeliğini kaldırmak merkezi hesabı kapatabilir. `20270105000001_kooperatif_calisan.sql:390–401` iki tabloyu da kontrol ediyor ama oturumları önce siliyor. Hedef üyeliği kaldırmayı hesap silmeden ayırın. Son üyelik kararını bütün ürünler için tek yerde verin.
2. **Yüksek · Geç gelen yanıt ve eski sekme.** `src/data/VeriContext.tsx:41–53,72,180–185` kullanıcı eşleşmesi aynı kişinin iki çiftliğini ayırmaz. A'nın yavaş cevabı B'ye geçişten sonra gelirse ekranı ve kopyayı değiştirmemeli. Sekme başına seçimi, istek başladığındaki kimlikleri ve seçim sürümünü doğrulayın. Eski abonelikleri kapatın. `src/data/koopKaynak.ts:34–51` içindeki kullanıcı başına tek kooperatif önbelleğini de ayırın.
3. **Yüksek · Davet ve hesap birleştirme.** Yöneticinin yeniden şifre verebildiği bir personel hesabına giriş yapılabilmesi iki hesabın aynı gerçek kişiye ait olduğunu tek başına kanıtlamaz. Yönetilen hesapta birleştirmeyi erteleyin. Davet kabulünde verenin güncel yetkisi, hedef hesap, işletme, izinli rol, süre ve iptal tek işlemde doğrulansın. Üreticinin kooperatife bağlanması ve çalışanın üye yapılması ayrı işlemler kalsın.
4. **Orta · Yapay zekâ ve dışa aktarma.** `20270211000001_asistan_servis_kota.sql:73–84` tek kapsam ve üyelik denetimini koruyun. Rolün göremediği alanlar model girdisine, sohbet geçmişine, PDF'ye veya indirilen rapora girmesin. İşletme değişince devam eden yanıtı eski bağlamında tutun.

## 2. Üyelikleri birleştirelim mi?

**Şimdilik iki kaynak tablo ve salt okunur `hesabim()` daha güvenli.** Çiftlik ve kooperatifin mevcut satır güvenliğini korur. Aynı üyeliği hem eski hem yeni tabloda yazılabilir tutmayın. Yeni türler için ortak üyelik modeli eklenebilir. Taşıma ancak kaynak başına veri eşitliği, izin eşitliği ve geri dönüş kanıtlandığında değerlendirilsin.

- `hesabim()` kimliği sunucudaki oturumdan alsın. Başka kullanıcı kimliği kabul etmesin. Yalnız gerekli işletme adı, tür, kimlik, üyelik kimliği, rol, izinli ürünler ve durum dönsün. Yan etkili `kooperatif_bilgisi()` işlevine dayanmasın.
- Kuruluş eşlemesinde kaynak türü + kaynak kimliği benzersiz olsun. İki kaynakta aynı UUID bulunması, eksik bağlantı ve yeni kayıt oluşturulması sınansın. Bir rol başka işletmenin rolüyle birleştirilmesin.
- Her işlemde sunucu üyelik, rol, ürün hakkı ve gerekiyorsa paylaşım kapsamını yeniden değerlendirsin. Hub ve abonelik ekranı veri yetkisi vermesin. Süresi dolan paket için salt okuma kuralı, kayıtları yanlışlıkla silmeden uygulanmalı.

## 3. Aşama sırası ve geri dönüş

| Sıra | İlerleme koşulu | Geri dönüş |
|---|---|---|
| 0 · Hazırlık | Yalıtılmış tasarım ve testler hemen başlayabilir. Canlı geçiş öncesi geri yükleme provası, 5.4 kuyruk engeli, G3 ve G4'ün mevcut riskleri ele alınsın. | Üretime dokunmadan prova tekrarlanır. |
| 1 · Hesap özeti | `hesabim()` önce yalnız karşılaştırma için çalışsın. Hak yazımı ile oturum açma ayrışsın. | Yeni özet devre dışı kalır. |
| 2 · Güvenlik | G1–G4 ve personel silme kapansın. E-posta üzerinden yetkinin yeniden bağlanması dursun. | Yetki düşüren güvenli düzeltmeler korunur. Eski güvensiz işlevler geri yüklenmez. |
| 3a · İşletme bağlamı | G5–G8, bildirim hedefi ve AI kapsamı ikinci üyelikten önce hazır olsun. Eski istemciler çoklu üyelikte yanlış varsayılanla yazamasın. | Yetersiz bağlamlı işlemler durur. Tek üyeli kullanıcı akışı sürer. |
| 3b–4 · Pilot ve davet | Önce sınırlı hesaplarla işletme değişimi, sonra merkezi davet. Davet kabulü çoklu üyelik yaratabildiğinden 3a'yı bekler. | Yeni üyelik oluşturmayı kapatın. Var olan çoklu hesaplara güvenli seçim ve kendi verilerine erişim kalsın. |
| 5–8 · Ürünler | Abonelik, gelişmiş bildirim ve AI tercihleri, izinli Vet pilotu, sonra Sense. | Yeni satış veya paylaşım durur. Önceden kazanılmış haklar ve kendi kayıtları korunur. |

**Plandaki kritik düzeltme** 3. aşamada yalnız anahtarı kapatmak ikinci üyeliği geri almaz. Eski “ilkini seç” davranışına dönüş yasak olmalı. Güvenlik düzeltmelerinin beklenen farkları önceden listelenmeli. Örneğin kaldırılan yetki doğru bir farktır. Beklenmeyen tek fazladan yetki geçişi durdursun. Toplam sayıya ek olarak kullanıcı–işletme–rol–durum eşleşmelerini kıyaslayın. Yedekten dönüş son çare olsun, arada yazılan kayıtların korunması prova edilsin.

## 4. Paylaşım, geri alma ve KVKK

- **İzin modeli** veren ve alan işletme, yetkili kişi veya rol, amaç, izinli alanlar, hayvan veya sürü sınırı, tarih aralığı, başlangıç, bitiş ve sürüm içersin. Varsayılan kapalı kalsın. Finans, personel bilgisi ve serbest metin ilk Vet pilotuna girmesin.
- **Geri alma** yeni okumaları sunucuda hemen durdursun. Devam eden indirme, bildirim, AI işi, açık ekran ve dışa aktarma yeniden kontrol edilsin. Yetki kaybında oturum içi kopyalar temizlensin. Çevrimdışı cihazdan veya daha önce indirilmiş dosyadan anında geri çekme garanti edilemez. İlk pilotta paylaşılan veride çevrimdışı erişimi ve indirmeyi kapatın.
- **Erişim kaydı** izin verme, kapsam değiştirme, süre dolması, iptal, başarılı ve reddedilmiş okuma ile dışa aktarmayı kapsasın. Zaman, aktör, iki taraf, ürün, izin sürümü, işlem, sonuç ve istek kimliği yeterli olsun. İçeriğin kendisini kayda kopyalamayın. Yetkili denetim, değiştirmeye karşı koruma ve silme süresi belirleyin.
- **Hukuki kontrol** işletmenin paylaşım düğmesi kişisel veri işleme veya aktarımının hukuki dayanağını kendiliğinden sağlamaz. Hayvan bilgisiyle ilişkilendirilen üretici adı, telefon, konum ve çalışan notlarını ayrı değerlendirin. Tarafların sorumluluğu, amaç, hukuki sebep, alıcı, aydınlatma, ilgili kişi başvurusu, saklama ve imha süreci akış başına belirlensin. Yurt dışındaki bulut, model, destek ve günlük hizmetleri için fiilî veri akışını ve gerekiyorsa aktarım mekanizmasını hukukçu doğrulasın. Bu bölüm teknik hazırlık değerlendirmesidir.

Resmî başvuru kaynakları — [KVKK aydınlatma yükümlülüğü](https://www.kvkk.gov.tr/Icerik/2033/Aydinlatma-Yukumlulugu-), [yurt dışına aktarım](https://www.kvkk.gov.tr/Icerik/2053/Yurtdisina-Aktarim), [silme, yok etme ve anonimleştirme yönetmeliği](https://www.kvkk.gov.tr/Icerik/5441/KISISEL-VERILERIN-SILINMESI-YOK-EDILMESI-VEYA-ANONIM-HALE-GETIRILMESI-HAKKINDA-YONETMELIK).

## İlk platform işi · Farm + Coop + Milk

**Örnek kullanıcı** Adem kendi çiftliğinin sahibi, başka bir kooperatifin süt toplayıcısı. Tek hesapla Hub'da Farm ve Milk görür. Çiftliğinde finansı yönetir. Kooperatifte yalnız kendisine izin verilen süt toplama görevlerini görür. Coop yönetimi açılmaz. Kooperatif üyeliği kapandığında Farm ve kendi kayıtları çalışmaya devam eder. Bu örnek ürün kararlarını sınamak içindir.

1. Mevcut hakların salt okunur dökümünü, API yanıt örneklerini ve rol matrisini hazırlayın. Tek ürün ve tek işletme doğrudan açılsın. Birden çok üründe Hub, aynı üründe birden çok işletmede işletme seçimi gelsin. Yeni kullanıcı kayıt öncesi örnek verili keşfe girebilsin. Örnek kayıtlar gerçek işletmeye karışmasın.
2. İlk kabul testinde A çiftliği ve B kooperatifini farklı sekmelerde açın. A'nın çevrimdışı süt kaydını, B'nin bildirimini ve yavaş dönen bir A isteğini aynı anda sınayın. B'den çıkarmak A hesabını, aboneliğini veya bekleyenlerini etkilemesin.
3. Milk şimdilik kooperatif hakkıyla çalışsın. Vet ilk pilotta sınırlı salt okuma, Sense ayrı cihaz tasarımı olarak kalsın. İşletme başına abonelik, Coop için aktif üye ölçüsü ve fiyatlandırma ticari karar olarak ayrıca onaylansın.
4. Duet'e pilot öncesi örnek hesaplarla ilk kayıt, davet, ürün değiştirme, ortak telefonda çıkış ve yetki kaldırma görevlerini verin. Yanlış işletmede işlem, yanlış rol veya veri sızıntısı geçişi durdursun.

**Sonuç** Tek Agrovia hesabı ve bağımsız ürün yetkileriyle ilerleyin. İlk teslim salt okunur hesap özeti, rol matrisi ve güvenli geçiş provası olsun. Çoklu üyeliği güvenlik kontrollerinden sonra sınırlı pilotla açın.
