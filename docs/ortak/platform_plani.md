# Agrovia platform dönüşümü: mevcut mimari, eksikler ve geçiş planı

> **24 Aralık 2026:** Uygulama sırası değişti; önce pilot. Sıra, pilot ölçütleri ve geri dönüş için **[pilot_yol_plani.md](pilot_yol_plani.md)** geçerlidir. Bölüm 6'daki aşamalar ve bölüm 12'deki "iki şeritli 90 gün" takvimi tarih olarak eskidir; mimari kararlar (bölüm 12) geçerlidir. Canlı sürüm 5.9; 81, 82, 86 ve 87. dosyalar çalıştırıldı, 83–85 çalıştırılmadı.

23 Aralık 2026 • Dal: `claude/platform-plani` • **Durum: ChatGPT incelemesi işlendi, işletme sahibinin kararını bekliyor. Kod, veritabanı ve yayın değişikliği yok.**
İncelenen kod: Sürüm 5.4 (82 veritabanı dosyası, 123 satır güvenliği kuralı). İnceleme depodaki dosyalardan ve geçici yerel veritabanından yapıldı; canlı veritabanı sorgulanmadı.

## 1. Kısa sonuç

- **Baştan yazmaya gerek yok.** Merkezi hesap bugün de var: herkes aynı giriş sistemini kullanıyor. Çiftlik üyeliği tablosu bir kişinin birden çok çiftlikte olmasına zaten uygun ve veri erişimi satır satır üyelikle denetleniyor.
- **Eksik olan ortadaki katman.** Uygulama "bir kişi = bir çiftlik ve en çok bir kooperatif" varsayıyor. Ürün hakkı, davet, abonelik, bildirim ve yapay zekâ her iki tarafta ayrı kurallarla çalışıyor.
- **Çoklu üyelik bugün açılırsa güvenlik açığı oluşur.** Bir işletmenin sahibi, personelinin şifresini sıfırlayabiliyor ve hesabını kapatabiliyor. Aynı kişi ikinci bir işletmede de çalışırsa birinci sahip oraya da girebilir. Önce bu kapatılmalı (bölüm 4, G1).
- **Öneri:** tek uygulama, tek depo, tek veritabanı kalsın. Ortak bir çekirdek küçük ve geri alınabilir adımlarla eklensin. Mevcut tablolar ve kayıt numaraları yerinde kalsın.
- **İlk adımdan önce iki şart:** 5.1–5.4 düzeltmelerinin yayına alınması ve canlı veritabanı için otomatik yedek. Bugün otomatik yedek yok.

## 2. Bugün ne var?

| Alan | Bugünkü durum | Yer |
|---|---|---|
| **Hesap** | Tek giriş sistemi. İki tür hesap: e-postalı (kişi kendisi açar) ve kullanıcı adlı (çiftlik sahibi, kooperatif yöneticisi ya da sütçü koduyla açılır; arkada gönderilemeyen bir adres vardır) | `AppContext.tsx`, `personel_ac`, `_koop_calisan_olustur` |
| **Çiftlik üyeliği** | Kişi + çiftlik + rol (sahip, yönetici, personel). Tablo çoklu üyeliğe uygun; uygulama ilk bulduğu bir çiftliği açar, ikinci çiftlik kurmayı veritabanı reddeder | `farm_members`, `kaynak.ts:287`, `isletme_olustur` |
| **Kooperatif üyeliği** | Kişi değil **e-posta adresi** kayıtlı; rol yönetici ya da personel (sütçü). Birden çok kooperatif olsa da yalnız biri gösterilir | `kooperatif_yetkilileri`, `kooperatif_bilgisi` |
| **Yetki** | Veritabanında satır güvenliği. Çiftlik ve kooperatif için iki ayrı işlev ailesi | `uye_mi`, `rol_var_mi`, `kooperatif_yetkili_mi`, `kooperatif_yonetici_mi` |
| **Ürünler** | Yalnız ekrandaki sabit liste. Farm çiftlik, Coop kooperatif paneli, Milk aynı panelin sütçü görünümü, Vet ve Sense yalnız tanıtım. Veritabanında "ürün hakkı" kavramı yok | `urunler.ts`, `urunSecim.ts` |
| **Davet** | Üç ayrı yol: üretici kodu (6 karakter, çiftliği kooperatife bağlar), sütçü kodu (8 karakter, tek kullanımlık, yalnız **yeni** hesap açar), personel (davet yok, sahip hesabı açıp şifre verir) | `kooperatif_baglan`, `sutcu_davet_kullan`, `personel_ac`, `/davet` |
| **Abonelik** | Çiftlik başına bir kayıt; sınırlar hayvan ve kullanıcı sayısı. Kooperatifin aboneliği yok. Ödeme elle; beta açıkken deneme paketi ücretsiz | `subscriptions`, `plans`, `abonelik_etkin` |
| **Bildirim** | Telefon kaydı kişiye bağlı (iyi). Sabah planı çiftliğe bağlı; anlık bildirimde işletme ve ürün bilgisi yok | `push_abonelik`, `push_plan`, `push_anlik`, `bildirim` işlevi |
| **Yapay zekâ** | Zaten merkezi: tek sunucu işlevi, tek kota defteri. Kapsam çiftlik **ya da** kooperatif; açma/kapama iki ayrı tabloda | `asistan` işlevi, `_ai_yetki`, `ai_isletme`, `ai_kooperatif` |
| **Veri paylaşımı** | Yalnız çiftlik ↔ kooperatif: üyelik bağı ve iki anahtar (bağlı süt, tank paylaşımı). Genel izin, süre ve erişim kaydı yok | `kooperatif_uyeleri`, `ciftci_*` işlevleri |
| **Telefondaki veri** | Gönderilmemiş kayıtlar kişi + çiftliğe göre ayrı (iyi). İnternetsiz kopya yalnız kişiye göre: tek çiftlik tutar | `bekleyen.ts`, `kopya.ts`, `VeriContext.tsx` |

**Korunacak güçlü yanlar:** satır güvenliği, işletmeye bağlı kayıtların birbirine karışmasını önleyen denetim (`_ciftlik_bag_kontrol`), geriye uyumlu yayın alışkanlığı, her gönderimde çalışan veritabanı testleri.

## 3. Eksikler

| # | İstenen | Eksik |
|---|---|---|
| E1 | Merkezi hesap | "Bu hesap nerelerde, hangi rolle?" sorusunun tek cevabı yok; ekran iki ayrı yerden soruyor. Aynı kişinin e-postalı ve kullanıcı adlı iki hesabı birleştirilemiyor |
| E2 | Çoklu işletme ve rol | İşletme seçme ekranı yok; açık işletme kavramı yok; ikinci işletme engelli; aynı anda birden çok kooperatif görünmüyor |
| E3 | Genişletilebilir ürünler | Ürün hakkı veritabanında yok. Yeni işletme türü (veteriner kliniği) için yer yok |
| E4 | Merkezi davet | Var olan hesaba davetle üyelik eklenemiyor. Çiftlik personeli davet edilemiyor. Yanlış kod sayaçları ayrı |
| E5 | Ortak abonelik | Kooperatif ve ürün başına paket yok |
| E6 | Ortak bildirim | İşletme, ürün ve tür bilgisi ile kişinin bildirim tercihi yok; kooperatifin sabah planı yok |
| E7 | Ortak yapay zekâ | Kapsam iki türe sabit; yeni ürün için genişletilemez |
| E8 | Kontrollü paylaşım | Kim, kime, neyi, ne zamana kadar verdi kaydı yok; geri alma ve erişim kaydı genel değil |

## 4. Çoklu üyelikten önce kapatılması gereken riskler

Bunların çoğu **bugün zarar vermez**, çünkü kullanıcı adlı personel hesabı tek bir işletmeye aittir. Çoklu üyelik açıldığı gün açığa dönüşürler.

**G1–G4 geçici bir yerel PostgreSQL 17'de, uydurma hesaplarla denendi ve dördü de oluştu** (ortak çalışan durumu elle kuruldu; canlıya bağlanılmadı). G5–G8 koddan okundu, ayrıca denenmedi. G9–G11'i ChatGPT ekledi; G9 ve G4'teki yeniden yazma kodda doğrulandı.

| # | Risk | Neden | Çözüm |
|---|---|---|---|
| **G1 – yüksek** | Bir işletme sahibi, ortak çalışanının şifresini sıfırlayıp onun **öbür işletmesine** girebilir | `personel_sifre` ve `koop_calisan_sifre` hesabın kendisini değiştirir, üyeliği değil | Şifre sıfırlama yalnız hesabı açan işletmede ve kişinin **tek** üyeliği varken. İkinci üyelikten önce kişi kendi e-postasını bağlar ve şifresini kendisi yönetir |
| **G2 – yüksek** | Bir işletmede "pasifleştir" kişinin bütün işletmelerini kapatır | `personel_durum` hesabı tümden yasaklar | Pasifleştirme yalnız o üyeliği kapatsın; hesap başka üyelik yoksa kapansın |
| **G3 – yüksek** | İşletmenin açtığı hesapla çiftlik kurma sınırı yalnız ekranda (ayrıntı özel sayfada) | Sunucu tarafında aynı denetim yok | Çiftlik kurmak için kişinin kendi, doğrulanmış hesabı şart. **Bugün de geçerli**; öne alındı |
| **G4 – yüksek** | Kooperatif yetkisi e-postaya bağlı: kişi e-postasını değiştirirse yetkisini kaybeder; kayıtlı bir adresi sonradan başka biri alıp doğrularsa yetki ona geçer | `kooperatif_yetkilileri.eposta` ile karşılaştırma. Üstelik `kooperatif_bilgisi` yalnız bilgi okurken aynı adresli satırların kişi kimliğini **yeniden yazar** | İlk bağlanmadan sonra yetki kişi kimliğine bağlansın; e-posta yalnız ilk bağlamada kullanılsın. Dolu kimlik e-posta eşleşmesiyle değişmesin; belirsiz eşleşmeler incelemeye ayrılsın |
| **G5 – orta** | İki çiftliği olan kişide hangi çiftliğin açılacağı belirsiz | `kaynak.ts:287` sırasız "ilk kayıt" alır; `_sahip_ciftlik` en eskisini alır | Açık işletme her çağrıda belirtilsin; "ilkini al" kalmasın |
| **G6 – orta** | A çiftliğinde bekleyen internetsiz süt, B'ye geçilince sessizce bekler | Gönderim ve sayaç yalnız açık çiftliğe bakar | Bütün çiftliklerin bekleyenleri sayılsın ve gönderilsin; her kayıt **kendi** çiftliğine gitsin. O çiftlikte yetki kalktıysa kayıt bekletilsin, başka çiftliğe taşınmasın |
| **G7 – orta** | Bildirime dokununca yanlış işletme açılabilir | Bildirim adresi işletme taşımaz | Adrese işletme eklensin; üyelik sunucuda yeniden denetlensin |
| **G8 – yüksek, ortak telefonda** | Çiftlik adı ve internetsiz kopya çiftliğe göre ayrı değil | Cihazda tek anahtar | Anahtar kişi + işletme olsun; eski kopya ilk açılışta taşınsın |
| **G9 – yüksek** | Bir üründeki üyelik işlemi öbür üründeki hesabı etkileyebilir (ayrıntı özel sayfada) | Üyelik ve hesap kararı ayrı yerlerde veriliyor | "Son üyelik mi" kararı bütün ürünler için tek yerde verilsin |
| **G10 – yüksek** | A işletmesinin geç gelen cevabı, B'ye geçilmişken ekranı ya da telefondaki kopyayı değiştirebilir | `VeriContext.tsx` yalnız kişiyi karşılaştırır; `koopKaynak.ts` kişi başına tek kooperatif saklar | Her istek başladığı işletmeyi ve seçim sırasını taşısın; tutmuyorsa cevap atılsın. Seçim sekme başına olsun |
| **G11 – orta** | İşletme değişince süren yapay zekâ yanıtı ya da rapor yanlış işletmede görünebilir | Sohbet ve rapor açık işletmeye bağlı | Yanıt ve çıktı başladığı işletmede kalsın; rolün göremediği alan modele ve rapora girmesin |

## 5. Hedef mimari

```mermaid
flowchart TB
  H[Agrovia hesabı<br/>tek giriş] --> U[Üyelikler<br/>işletme + rol]
  U --> F[Çiftlik]
  U --> K[Kooperatif]
  U --> V[Veteriner kliniği<br/>ileride]
  F --> PF[Farm]
  F -. ileride .-> PS[Sense]
  K --> PC[Coop]
  K --> PM[Milk]
  V --> PV[Vet]
  subgraph C[Ortak çekirdek]
    D[Davet] --- A[Ürün hakkı ve abonelik] --- B[Bildirim] --- Y[Yapay zekâ] --- I[Paylaşım izinleri]
  end
  U --- C
```

Dört kavram birbirine karıştırılmaz:

1. **Hesap** kimliktir. Hiçbir veriye tek başına erişim vermez.
2. **Üyelik** kişinin bir işletmedeki rolüdür. Yetki yalnız buradan gelir.
3. **Ürün hakkı** işletmenin hangi ürünü kullanabildiğidir. Kişiye yetki vermez.
4. **Paylaşım izni** bir işletmenin başka bir işletmeye verdiği sınırlı görme hakkıdır.

Ekrandaki seçim yalnız yönlendirir; dört kontrolü de veritabanı yapar.

### Temel seçimler

| Konu | Öneri | Neden, elenen yol |
|---|---|---|
| Uygulama | Tek uygulama; ürünler içinde ayrı bölümler, yalnız açılınca yüklenir | Beş ayrı uygulama beş giriş, beş yayın ve telefonda beş kurulum demektir |
| Veritabanı | Aynı proje. `farms` ve `kooperatifler` yerinde kalır | Bütün kayıtlar bu numaralara bağlı; taşımak en büyük kayıp riskidir |
| Ortak işletme kaydı | Yeni `kuruluslar` tablosu: çiftlik ve kooperatifin **aynı numarasını** kullanır, türünü tutar. Asıl kayıt eski tabloda kalır | Yeni tür eklemek kolaylaşır, eski sorgular değişmez |
| Üyelik | Mevcut iki üyelik tablosu asıl kaynak olarak kalır; `hesabim()` hepsini tek listede okur. Yeni işletme türleri ortak `kurulus_uyeleri` tablosunu kullanır | Tek tabloya taşımak çok sayıda güvenlik kuralını aynı anda değiştirir |
| Milk | Bugünkü gibi kooperatifin ürünü ve sütçünün ekranı | Bağımsız süt toplayıcı firma gerekirse yeni işletme türü olarak eklenir |

### Eklenecek ortak parçalar (taslak; dosya yazılmadı)

- **`hesabim()`** – kişinin bütün işletmeleri, rolleri, açık ürünleri. Yalnız okur; kimliği oturumdan alır, başka kişi numarası kabul etmez, bilgi okurken kayıt değiştiren `kooperatif_bilgisi` işlevine dayanmaz.
- **`kuruluslar`, `kurulus_urunleri`** – işletme türü ve ürün hakkı (açık, deneme, kapalı).
- **`davetler`** – bütün davetler: işletme, rol, ürün, son tarih, tek kullanım, iptal. Kodun kendisi değil izi saklanır; tek yanlış deneme sayacı. Giriş yapmış kişiye **üyelik ekler**, hesabı olmayana hesap açtırır. Daveti veren kendi rolünden yükseğini veremez; davetle "sahip" olunamaz.
- **`paylasim_izinleri`, `paylasim_erisim`** – kim, kime, hangi başlık, hangi tarihe kadar; kim ne zaman baktı.
- **Bildirime** işletme, ürün ve tür sütunları; kişi bazında tür tercihi. Tek gönderim işlevi kalır.
- **Yapay zekâ kapsamı** çiftlik/kooperatif yerine işletme numarası alır; tek kota defteri ve bugünkü güvenlik kuralları aynen kalır.

### Abonelik modeli

Tek sözleşme işletmeye aittir; altında ürün satırları olur. Mevcut `subscriptions` kayıtları **Farm satırı** sayılır; süre, kurucu ve beta hakları aynen geçer. Kooperatif için sınır hayvan değil üye ya da çalışan sayısı olmalıdır (karar 3). Süresi dolunca bugünkü kural sürer: salt okunur, veri silinmez. Kartla ödeme bu planın dışındadır.

### Ürünler arası veri paylaşımı kuralları

1. Varsayılan kapalıdır. Yalnız veri sahibi işletmenin sahibi açar.
2. İzin başlık başlıktır: süt teslimi, tank durumu, sağlık ve tedavi, aşı, üreme. "Hepsini paylaş" yoktur; **para bilgisi hiç paylaşılmaz**; personel bilgisi ve serbest notlar ilk denemeye girmez.
3. Karşı taraf kaydı değiştiremez. Vet'in tedavi önerisi çiftliğe **onay bekleyen** kayıt olarak düşer.
4. Her iznin bitiş tarihi vardır; geri alınınca yeni okuma hemen durur. Önceden indirilmiş dosya geri çekilemez; bu yüzden ilk Vet denemesinde indirme ve internetsiz görüntüleme kapalıdır. Kooperatifin kendi defterine girmiş süt ve ödeme kayıtları silinmez.
5. Okuma yalnız dar sunucu işlevleriyle yapılır; karşı taraf çiftliğin üyesi yapılmaz.
6. Mevcut çiftlik ↔ kooperatif bağı ve iki anahtarı olduğu gibi çalışır; yeni düzene en son ve ayrıca onayla taşınır.
7. Erişim kaydı kimin, ne zaman, hangi izinle neye baktığını tutar; içeriği kopyalamaz. Reddedilen denemeler de yazılır.
8. Paylaşım düğmesi KVKK açısından tek başına yeterli sayılmaz. Amaç, hukuki sebep, saklama süresi ve yurt dışındaki hizmetler (bulut, yapay zekâ) hukukçuyla netleşir.

## 6. Geçiş planı

Her aşama tek başına yayınlanır, tek başına geri alınır ve **ayrı onay ister**. Sıra: önce uyumlu önyüz, sonra veritabanı dosyası, en son özelliği açma.

| Aşama | İş | Veritabanı | Kullanıcı ne görür | Geri dönüş | Büyüklük |
|---|---|---|---|---|---|
| **0. Hazırlık** | 5.1–5.5 yayını; otomatik yedek ve geri yükleme denemesi; G3 | 81 ve 82; G3 için küçük bir dosya | Değişiklik yok | Mevcut yöntem | Orta |
| **1. Tek hesap özeti** | `hesabim()`; ürün listesi buradan okunur; ürünlere hak kaydı | Yalnız ekleme; mevcut herkese bugünkü hakkı yazılır | Aynı ekranlar | Önyüz eski sorguya döner | Küçük |
| **2. Güvenlik zemini** | G1, G2, G4, G9: üyelik ve hesap işlemleri ayrılır; kooperatif yetkisi kişiye bağlanır | Mevcut işlevler değişir | Değişiklik yok | Yetki daraltan düzeltme **korunur**; sorun ileriye dönük düzeltilir, güvensiz eski işlev geri yüklenmez | Orta |
| **3. İşletme değiştirici** | Önce **3a**: açık işletme her çağrıda, G5–G8, G10, G11. Sonra **3b**: sınırlı hesaplarla birden çok kooperatif ve ikinci çiftlik | `isletme_olustur` sınırı, kapalı anahtarla | Üstte işletme adı ve değiştirici; tek işletmesi olan hiçbir fark görmez | Yalnız **yeni** ikinci üyelik durur. Açılmış olanlarda seçim ekranı kalır; eski "ilkini seç" düzenine **dönülmez** | **Büyük** |
| **4. Merkezi davet** | Tek davet tablosu, `/davet` aynı ekran; personel daveti; var olan hesaba üyelik | Yalnız ekleme | Personel kendi hesabıyla katılır | Yeni davet kapanır; **eski kodlar çalışmaya devam eder** | Orta |
| **5. Ortak abonelik** | İşletme + ürün satırları; Coop paketi | Ekleme; eski tablo okunmaya devam eder | Kooperatifte abonelik sayfası | Eski kayıttan okuma | Orta |
| **6. Bildirim ve yapay zekâ** | İşletme/ürün bilgisi, tercihler; AI kapsamı | Boş geçilebilir yeni sütunlar | Bildirim tercihleri | Sütunlar yok sayılır | Orta |
| **7. Paylaşım izinleri + Vet denemesi** | İzin ve erişim kaydı; tek klinik, birkaç gönüllü çiftlik | Yeni tablolar | "Paylaşımlarım" ekranı; Vet yalnız deneme grubuna | Bütün izinler tek işlemle durdurulur | **Büyük** |
| **8. Sense** | Cihaz kaydı ve ölçüm; önce depolama maliyeti ve cihaz seçimi | Ayrı tasarım | Ayrı karar | – | **Büyük** |

Bağımlılık: 2 olmadan 3 ve 4 açılmaz. Davet ikinci üyelik oluşturabildiği için 4, 3a'yı bekler; bildirimin ve yapay zekânın işletme bilgisi de 3a'da hazır olur, 6'ya yalnız tercihler kalır. 1 olmadan 5 başlamaz. 7, 3 ve 4'ü bekler.

## 7. Mevcut kullanıcı ve kayıtlar nasıl korunur?

- Hiçbir tablo, sütun, kayıt numarası ya da kod silinmez veya yeniden adlandırılmaz. Hiçbir hesap yeniden açılmaz, kimsenin şifresi değişmez.
- Yetki değişen her yerde önce **karşılaştırma dönemi**: eski ve yeni kural aynı anda hesaplanır, fark kaydedilir, geçerli olan eskidir. Beklenen farklar (kaldırılan güvensiz yetki gibi) önceden listelenir; listede olmayan tek fazla yetki geçişi durdurur. Yalnız sayılar değil, kişi–işletme–rol–durum eşleşmeleri karşılaştırılır.
- Her dosyadan önce yedek, sonra sayım: kişi, işletme, üyelik, rol, bağ sayıları birebir aynı olmalı; değilse işlem kendiliğinden geri alınır.
- Eski önyüz açık kalan telefonlar düşünülür: eski işlevler en az bir sürüm boyunca çalışır; telefondaki bekleyen kayıtların anahtarı değişmez.
- İki hesabı olan kişinin hesapları **kendiliğinden birleştirilmez**. Kişi iki hesaba da girip onaylar; kayıtlardaki "kim girdi" bilgisi eski hesapta kalır.

## 8. Test ve kabul şartları

Bütün mevcut testler aynen geçer; hiçbiri gevşetilmez. Bunlara eklenir:

- **Yetki matrisi:** iki çiftlik + iki kooperatif + bir klinik, her rol, her ürün; işletme A'nın yetkisiyle B'nin her tablosu okunup yazılmaya çalışılır. Beklenen: sıfır satır, sıfır yazma.
- G1–G11'in her biri için hata tekrarı testi; çözümden önce başarısız, sonra başarılı.
- Aynı davetin iki kişi tarafından aynı anda kullanılması; iptal, süre, yanlış kod sınırı; rol yükseltme denemesi.
- İki sekmede iki farklı işletme açıkken yazma ve internetsiz kayıt: hiçbir kayıt yanlış işletmeye gitmez.
- Üyelik kapatılınca açık ekranın ve paylaşım izninin hemen kesilmesi.
- Mevcut verinin benzeri bir kopyada baştan sona geçiş ve **geri dönüş** denemesi.
- Ürünler eklenince ilk açılış boyutunun belirgin artmaması.

**Durdurma ölçütü:** yetki karşılaştırmasında beklenmeyen tek fark, sayımda tek eksik ya da yanlış işletmeye giden tek kayıt o aşamayı durdurur.

## 9. Önceki kararlarla çakışanlar

| Bugünkü karar | Planın etkisi |
|---|---|
| Bir hesap bir çiftlik kurar | 3. aşamada değişir. Prompt 2.1 bunu "Aşama 3" olarak zaten öngörüyor |
| Kooperatifin ek yöneticisi ve sütçüsü Farm'a giremez | 3. aşamada role değil üyeliğe bakılır: kendi çiftliği varsa girer |
| Personel hesabını sahip açar, şifresini sahip verir | Kalır (telefonu ve e-postası olmayan personel için gerekli). Davet ikinci yol olur |
| Bir çiftlik süt için tek kooperatife bağlıdır | **Değişmez** |
| Paketler hayvan sayısına göredir | Farm için değişmez; Coop için yeni ölçü gerekir |
| Kimse sonradan sahip yapılamaz | **Değişmez**; işletme devri bu planın dışında |

## 10. İşletme sahibinin vereceği kararlar

1. **Sıra:** önce hazırlık (yedek ve bekleyen düzeltmeler), sonra 1. ve 2. aşama uygun mu? *Önerim: evet.*
2. **Milk:** kooperatifin ürünü olarak mı kalsın, ayrıca satılan bağımsız bir ürün mü olsun? *Önerim: şimdilik kooperatifin ürünü.*
3. **Coop paketi** neye göre ölçülsün: üye sayısı mı, çalışan sayısı mı? *Önerim: üye sayısı.* Fiyat sonra belirlenebilir.
4. **İkinci çiftlik** kendi aboneliğiyle mi açılsın, tek abonelik altında mı? *Önerim: her çiftlik kendi aboneliğiyle; beta sürdükçe ikisi de ücretsiz.*
5. **Vet:** ilk denemede veteriner yalnız görsün mü, öneri de yazabilsin mi? *Önerim: önce yalnız görsün.*

Karar gelene kadar yalnız 1. soru işi bekletir; 2–5, 5. ve 7. aşamadan önce verilebilir (4. soru 3. aşamadan önce).

## 11. ChatGPT incelemesinin sonucu

Rapor: `codex/platform-plani-inceleme` dalında `docs/ortak/inceleme_platform_plani.md`. Karar: **hazırlık başlayabilir, çoklu üyelik henüz açılmamalı.** İki üyelik tablosunu yerinde bırakıp `hesabim()` ile okumayı o da daha güvenli buldu.

Bu sürüme işlenenler: G9–G11; G3, G4 ve G8'in önceliği; 3. aşamanın ikiye bölünmesi ve geri dönüş kuralı; güvenlik düzeltmelerinin geri alınmaması; beklenen fark listesi; paylaşımda indirme sınırı ve erişim kaydı.

**İlk somut teslim (onay gelirse):** salt okunur hesap özeti, rol matrisi ve uydurma verili geçiş provası. Kabul örneği: bir kişi kendi çiftliğinin sahibi ve başka bir kooperatifin süt toplayıcısı; Hub'da yalnız Farm ve Milk görür, kooperatif üyeliği kapanınca çiftliği etkilenmez.

## 12. Claude ve Codex'in ortak mimari kararı (23 Aralık 2026)

İki taraf önce ayrı görüş yazdı, sonra birbirinin itirazlarını cevapladı. **Açık mimari anlaşmazlık kalmadı.** Aşağıdakiler önceki bölümlerle çelişirse bu bölüm geçerlidir.

| Konu | Ortak karar | Değişen |
|---|---|---|
| Uygulama | Tek uygulama; her ürün ayrı bölüm, yalnız açılınca yüklenir | – |
| `kuruluslar` tablosu | Şimdi kurulmaz. İlk klinik gibi üçüncü tür gelince `(tür, kaynak numarası)` ile eklenir | Bölüm 5: "aynı numara" kuralı kalktı; çiftlik ve kooperatif numarası çakışabilir |
| İşletme kimliği | Her yerde **tür + numara** birlikte taşınır | Yeni |
| Yetki | Tek yerde: `izin_var_mi(tür, işletme, izin)`. Tablo kuralları, işlevler ve sunucu işlevleri aynısını kullanır. Roller sabit izin listesine bağlanır | Yeni |
| Davet | Tek çekirdek: oluştur, kabul et, iptal et. **Kişisel hesap** çok işletmeye katılabilir; **yönetilen hesap** (şifresini işletmenin verdiği) tek işletmede kalır | Netleşti |
| Olay tablosu | **Kurulmaz.** İşlem geçmişi `audit_log`'da, gönderim kuyruğu `push_anlik`'ta zaten var; kuyruk güçlendirilir | Codex'in ilk önerisi değişti |
| Yapay zekâ | Çiftçinin kendi kaydından kesin hesaplar **telefonda**, dil modelsiz yapılır. Sunucu, model ve izin denetimli araçlar yalnız gerektiğinde | Yeni |
| Ürün sınırı | Klasörler taşınmaz. Hangi dosyanın hangi ürüne ait olduğu listelenir, yeni sınır ihlalini test durdurur | Yeni |
| Sense | Önce deneme. Ham ölçüm 7 gün, saatlik özet 90 gün, günlük özet 2 yıl | Yeni |

**Kodda görülen güvenilirlik sorunu:** anlık bildirim, gönderilmeden önce "gönderildi" işaretleniyor (`supabase/functions/bildirim/index.ts:75–103`). Sunucu tam o arada durursa bildirim kaybolabilir. 9–10. haftada kuyruğa süreli kilit, deneme sayısı ve son hata eklenir.

### İki şeritli 90 gün

| Hafta | Platform | Yapay zekâ | Kullanıcının kazancı |
|---|---|---|---|
| 1–2 | Yedek provası, G3, hesap özeti | Süt azalması hesabı | Süt değişiminin açıklanması |
| 3–4 | G1, G2, G9 | Süt nedeni ekranı, doğruluk testleri | Güvenli çalışan yönetimi |
| 5–6 | G4, izin matrisi, "Hesabım" | Çiftliğime sor | Kendi kaydından hızlı cevap |
| 7–8 | İşletme bağlamı, G5, G8, G10 | Bugünün üç işi | Günlük öncelikler |
| 9–10 | G6, G7, G11, bildirim kuyruğu | Süt teslimi karşılaştırması | Eksik teslim ve kayıt farkı görünür |
| 11–12 | Sınırlı işletme seçimi, davet çekirdeği | Gerçek kullanım değerlendirmesi | Tek hesapla güvenli geçiş |
| Son 6 gün | Güvenlik ve geri dönüş provası | Doğruluk ve hız | Kararlı sürüm |

Vet ve Sense bu 90 günün dışındadır. Gecikirse davet ve ikinci üyelik ertelenir; güvenlik düzeltmeleri ertelenmez. Her özellik ayrı kapatılabilir ve ayrı onayla yayınlanır.

**Yazılan bölüm (canlıda değil, ayrıntı: `platform_1_asama.md`):** hesap özeti (83. dosya), G1–G3 ve G9 taslağı (84. dosya), G4 taslağı (85. dosya), ürün sınırı testi, yapay zekâ şeridinin ilk dört işinin denemesi.

**Şimdi yapılmayacaklar:** kod tabanını bölmek, mikro servis, tabloları tek üyelik tablosuna taşımak, kendi dil modelini eğitmek, yapay zekâya kayıt yazdırmak, cihaz almadan Sense yazmak.
