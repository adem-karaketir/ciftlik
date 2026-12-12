# Agrovia – Tüm Sistem Değerlendirmesi ve Yol Haritası

**Tarih:** 13 Aralık 2026 (Sürüm 3.91'den sonra)
**Neden yazıldı:** İşletme sahibinin isteği: "tokenin bitene kadar düşün, neler yapabiliriz; genel tüm sistemi düşün, çiftçisi, kooperatifi, işletmesi, çalışanları… detaylı düşün."
**Bu belge nedir:** Bir **öneri ve değerlendirme** belgesidir. Buradaki hiçbir şey kendiliğinden yapılmaz. Siz onayladıkça geliştirme prompt'una (`docs/prompt/`) işlenir ve uygulanır. Kesinleşmiş kararlar prompt'tadır; bu belge düşünce ve öneri içindir.

**İşaretler**

- **Büyüklük:** Küçük = birkaç saat–1 gün • Orta = 2–5 gün • Büyük = 1–3 hafta (sizin deneme ve onay süreleriniz hariç, yaklaşık).
- **Kim:** Ben = kodu ben yazarım • Siz = hesap, sözleşme, ödeme, karar gibi sizin yapmanız gerekenler • Birlikte.

---

## 0. İki dakikalık özet

### Durum

- 3.91 canlıda. Kooperatif çalışanlarının gerçekten çalışması için **37. dosyanın** Supabase SQL Editor'de çalıştırılması gerekiyor: `supabase/migrations/20270105000001_kooperatif_calisan.sql`. 36. dosyanın canlıda çalıştırıldığını denetledim.
- 11 günde 3.0'dan 3.91'e gelindi: çiftlik uygulamasının bütün ana modülleri, kooperatif panelinin ilk yarısı, abonelik altyapısı, yönetim paneli ve tanıtım sitesi canlıda.

### Gece bulduğum 6 önemli konu

| # | Konu | Neden önemli | Ne yapılmalı |
|---|---|---|---|
| 1 | **Kayıt onay e-postaları gerçek kullanıcılara gitmeyebilir** | Kayıtta e-posta onayı zorunlu (canlı ayarı kontrol ettim). Supabase'in hazır e-posta servisi yalnız Supabase ekibinizdeki adreslere ve saatte birkaç e-posta gönderir. Kendi e-posta servisimizi bağlamadıysak dışarıdan bir çiftçi veya kooperatif yöneticisi hesabını onaylayamaz, giremez. | Supabase › Authentication › Emails › **SMTP Settings**'e bakın. Kapalıysa bir e-posta servisi (Brevo, Resend vb.) bağlanır; servisin şifresini siz girersiniz, ben görmem. |
| 2 | **Destek ve KVKK e-postası çalışmıyor** | Uygulamada ve sitede "destek@agrovia.com" yazıyor. agrovia.com bizim değil: 2016'dan beri başkasına kayıtlı, bir alan adı satış sitesinde (Afternic) bekliyor ve e-posta kabul etmiyor. agrovia.com.tr'de de henüz e-posta yok. KVKK başvuruları için çalışan bir adres şart; ayrıca biri agrovia.com'u satın alırsa bu adrese yazılanları o okur. | **destek@agrovia.com.tr** kurulur (siz), ben uygulama ve site metinlerini değiştiririm. |
| 3 | **Sitede söz verilen "Örnek verilerle incele" canlıda yok** | SSS sayfası "Giriş ekranındaki 'Örnek verilerle incele' ile hesap açmadan bakabilirsiniz" diyor; bu düğme yalnız sunucusuz deneme kurulumunda çıkıyor. Kooperatif paneli de canlıda denenemiyor. Oysa satışta en güçlü araç bu. | Canlıya **"Örnek modu"** (çiftlik + kooperatif) eklensin (önerim) ya da site metni düzeltilsin. |
| 4 | **İnternet yokken uygulama açılmıyor** | Belgedeki şart (Bölüm 23.10: uygulamanın telefona kaydedilip internetsiz açılması) kodda hiç yok; sitede ise "çekmeyen yerde de açılır" yazıyor. Ahırda ve köy yollarında en büyük ihtiyaç bu. Süt toplayıcı çekmeyen köyde kayıt yapamaz. | Yol haritasında ilk büyük teknik iş: önce **internetsiz açılma**, sonra **internetsiz süt kaydı**. |
| 5 | **Uygulama dosyaları her açılışta yeniden soruluyor** | Canlıda uygulama dosyalarının (yaklaşık 450 KB) önbellek ayarı "her seferinde sunucuya sor". Zayıf internette açılışı yavaşlatıyor. | Tek satırlık bir ayar (vercel.json). Onay verirseniz hemen yaparım. |
| 6 | **KVKK: veriler yurt dışındaki sunucularda** | Supabase ve Vercel sunucuları yurt dışında. 2024'te değişen KVKK 9. maddeye göre bu "yurt dışına aktarım"dır; örneğin standart sözleşmenin imzalanıp **5 iş günü içinde Kurula bildirilmesi** gibi şartlar var. Aydınlatma metnimiz "md. 9'daki şartlara uygun" diyor; bunun gerçekten sağlanması lazım. | Hukukçuya sorulacaklar listesinde (Bölüm 7.1). |

### Önerdiğim sıra

1. **Bu hafta: küçük işler (Aşama 0).** 37. dosya, e-posta servisi, destek e-postası, örnek modu, önbellek ayarı, site metinleri.
2. **Sağlam temel (Aşama 1, 2–3 hafta).** İnternetsiz açılma ve internetsiz süt kaydı, hata kaydı, otomatik testlerin GitHub'da kendiliğinden çalışması.
3. **Saha (Aşama 2, 2–3 hafta).** Toplayıcının vardiyası, durak sırası, antibiyotik testi, **konum ve harita** (sizin isteğiniz).
4. **Kooperatifin parası (Aşama 3, 3–4 hafta).** Yem satışı ve teslim onayı, üye carisi, kesintiler, hakediş pusulası, ödeme listesi.
5. **Bildirim ve mobil (Aşama 4).** Telefona bildirim; gerçek kullanımın ardından Android ve iPhone uygulaması.
6. **Sizin tarafınız (bunlarla paralel).** Marka kararı, şirket ve vergi, fiyatlar, hukukçu, pilot kooperatif.

**Neden bu sıra?** Pilot kooperatif önce günlük süt kaydına güvenmek ister. Bu güven, sahada çekmeyen yerde de çalışan bir uygulamayla gelir. Para (hakediş) ikinci adımdır: süt kayıtları birkaç hafta doğru tutulunca kooperatif hakedişi de Agrovia'dan almak ister. Pilot kooperatifin önceliği farklıysa 3 ile 4 yer değiştirebilir (Bölüm 9, karar 2).

---

## 1. Bugünkü durum

### 1.1 Rakamlarla

- 37 veritabanı dosyası (36'sı canlıda çalıştırıldı), yaklaşık 80 satır güvenliği kuralı, 31 dizin (indeks).
- Uygulama: yaklaşık 30 ekran, 31 bileşen, yaklaşık 18.400 satır kod.
- Testler: 223 birim testi; 45 tarayıcı test dosyası; 120 veritabanı testi (RLS 45, kooperatif 75).
- 2 Aralık'tan bu yana 139 gönderim (commit).

### 1.2 Neler çalışıyor?

- **Çiftlik uygulaması:** giriş ve kayıt, kurulum sihirbazı, ana panel, süt (tank, teslimat, hayvan bazlı sağım), hayvanlar (e-Devlet küpe sorgusu, fotoğrafla küpe okuma), yem (stok, alım, rasyon hesabı, en ucuz dengeli rasyon), fiyat listesi, kooperatif karnesi ve cari, gelir-gider, aşı ve ilaç, üreme ve doğum, soy ağacı, besi ve tartım, görevler, raporlar (Excel), işlem geçmişi, hava durumu, temalar, yardım merkezi ve bilgi bankası, personel hesapları, canlı ekranlar.
- **Kooperatif paneli:** özet, günlük süt alımı çizelgesi, üyeler (Excel'den ekleme), aylık hesap, davet koduyla çiftçi bağlantısı, bağlı süt modu (süt çiftçinin karnesine kendiliğinden ve tek kez yazılır), kayıt geçmişi–gerekçe–itiraz, "ayrı tutulan süt" bildirimi, canlı yem fiyat listesi, çalışanlar ve üye ataması, süt toplayıcının kısıtlı paneli.
- **Platform:** 60 gün deneme ve paketler (Faz 1), yönetim paneli (özet, işletmeler, duyurular, kooperatifler), tanıtım sitesi (www.agrovia.com.tr), uygulama adresi (app.agrovia.com.tr).

### 1.3 Güçlü yanlar

- **Kapsam.** Rasyon hesabı, kooperatif karnesi ve mutabakat, e-Devlet küpe sorgusu, soy ağacı ve kooperatif paneli bir arada. Rakiplerin çoğunda bunlar yok.
- **Güven temeli.** Her tabloda satır güvenliği var. Kooperatif, çiftliğin hayvan, sağlık ve gider verisini göremez; bu her adımda testle denetleniyor. Kooperatif kaydı sessizce değişmez; geçmiş, gerekçe ve itiraz var.
- **Tek kayıt, iki taraf.** Kooperatifin girdiği süt çiftçinin karnesine bir kez ve doğru düşer. Asıl farkımız bu; rakiplerde bu bağ yok.
- **Canlı ekranlar.** Fiyat, süt ve çalışan değişiklikleri sayfa yenilemeden görünür.
- **Belgeleme.** Her karar ve sürüm geliştirme prompt'unda. Yeni bir oturum kaldığı yerden devam edebiliyor.

### 1.4 Zayıf yanlar

- İnternetsiz çalışma yok; ne açılış ne kayıt.
- E-posta altyapısı eksik: kayıt e-postası servisi ve destek adresi.
- Gerçek kullanıcı verisi az. Bildiğim kadarıyla henüz pilot kooperatif ve dışarıdan düzenli kullanan çiftçi yok. Özellikler doğru varsayımlarla yapıldı ama sahada denenmedi.
- Kapsam çok geniş. Yeni bir çiftçiye ekran sayısı fazla gelebilir. "Basit ama premium" ilkesini korumak için ilk ay sade bir başlangıç önemli.
- Ticari altyapı hazır değil: şirket, fiyatlar, ödeme, fatura, sözleşmeler.
- Hata izleme yok. Kullanıcının ekranında hata olursa haberimiz olmuyor; hata yalnız tarayıcının içine yazılıyor.
- Otomatik testler yalnız geliştirme sırasında elle çalışıyor; GitHub'a her gönderimde kendiliğinden çalışmıyor.
- İlk açılış ağır: ana uygulama dosyası yaklaşık 930 KB (sıkıştırılmış ~290 KB), üstüne yazı tipleri. Sayfalar parça parça yüklenirse yarıya inebilir.

---

## 2. Hemen yapılacaklar (Aşama 0 – bu hafta)

| # | İş | Kim | Büyüklük |
|---|---|---|---|
| 0.1 | 37. dosyayı SQL Editor'de çalıştırmak | Siz | 2 dakika |
| 0.2 | Supabase e-posta servisi (SMTP) kontrolü; kapalıysa bir e-posta servisi bağlamak | Siz (adımları ben yazarım) | 30–60 dakika |
| 0.3 | **destek@agrovia.com.tr** kurmak (Vercel DNS'e e-posta kaydı + e-posta kutusu veya yönlendirme servisi); ardından uygulama ve sitedeki adresleri değiştirmek | Siz + ben | 1 saat |
| 0.4 | Canlıya **"Örnek modu"**: giriş ekranında "Örnek verilerle incele" ve "Kooperatif panelini incele". Veritabanına hiçbir şey yazılmaz, hesap açılmaz | Ben | Yapıldı (Sürüm 3.93) |
| 0.5 | Uygulama dosyaları için uzun süreli önbellek (vercel.json) | Ben | Yapıldı (Sürüm 3.93) |
| 0.6 | Site metinleri: SSS'deki internetsiz ve örnek modu cevapları, destek adresi | Ben | İnternetsiz ve örnek modu metinleri yapıldı (Sürüm 3.93); destek adresi 0.3'ü bekliyor |
| 0.7 | Geliştirme prompt'unun tutarlılık kontrolü | Ben | Bu gece yapıldı (Sürüm 3.92) |

**0.2 için not.** E-posta servisinde gönderen adres "bildirim@agrovia.com.tr" gibi kendi alan adımız olmalı; alan adı, DNS kayıtlarıyla doğrulanır. Kendi servisimizle de Supabase'te saatte belli sayıda yeni kayıt sınırı var; bir kooperatifin toplu kayıt günü için yükseltilebilir.

**0.3 için not.** Marka adı değişebilir (Bölüm 6.4). Yine de KVKK için çalışan bir adres şimdi gerekli. agrovia.com.tr adresi bugün kurulur; ad değişirse yeni adrese yönlendirilir.

---

## 3. Çiftçi tarafı

### 3.1 Çiftçinin bir günü

Sabah ve akşam sağım (süt). Yem verme. Hayvanlara bakış (kızgınlık, hastalık). Arada olay kaydı (tohumlama, doğum, tedavi). Ay sonunda kooperatif hesabı. Uygulamanın değeri bu işlerin hızına bağlı.

- **Personel için sade görünüm (Orta).** Personel girince yalnız büyük düğmeler: Süt gir, Yem verildi, Görevlerim, Hayvan ara. Bugün personel de sahibin ekranlarının kısıtlı bir hâlini görüyor.
- **Sesle süt girişi (ileride, deneme).** "Sabah üç yüz yirmi kilo." Android'deki Chrome Türkçe konuşmayı yazıya çevirebiliyor. Eldivenle veya eller kirliyken işe yarar.

### 3.2 İnternetsiz çalışma – öncelik: yüksek

**Bugün:** internet yoksa uygulama açılmıyor. Açıkken internet giderse ekranda "Çevrimdışı" yazıyor ama kayıt kaydedilmiyor.

**Öneri, iki adımda:**

1. **İnternetsiz açılma (Orta).** Uygulama telefona kaydedilir; son görülen bilgiler telefonda saklanır. Çekmeyen yerde de açılır, son bilgiler görünür, ekranda "Son güncelleme: 07:40" yazar.
2. **İnternetsiz kayıt (Orta–Büyük).** En sık kayıtlar (süt, yem tüketimi, kooperatifin süt alımı) telefonda sıraya alınır. Ekranda "3 kayıt gönderilmeyi bekliyor" yazar; internet gelince kendiliğinden gönderilir. Her kaydın tek bir kimliği olur; aynı kayıt iki kez gitse de bir kez yazılır.

- **Dikkat:** ortak kullanılan bir telefonda çıkış yapılınca telefondaki bilgiler silinir.
- Bu iş telefona bildirimin (3.3) de altyapısıdır.

### 3.3 Telefona bildirim – öncelik: orta (3.2'den sonra)

**Örnekler:**

- "Sarıkız'ın doğumuna 3 gün kaldı."
- "Karabaş'ın ilaç beklemesi bitti, sütü tanka katılabilir."
- "Kooperatif 12 Aralık kaydınızı düzeltti."
- "Yeni görev: buzağı aşısı."

**Nasıl çalışır:**

- Android'de tarayıcıdan çalışır. iPhone'da yalnız ana ekrana eklenmiş uygulamada çalışır (iOS 16.4 ve sonrası).
- Bildirim göndermek için bir "gönderme anahtarı" gerekir. Kuralımız gereği bu anahtarı ben görmem ve yazmam; sunucunun gizli ayarlarına siz eklersiniz. O aşamada adım adım yazarım.
- Ayarlar'da her bildirim türü ayrı açılıp kapanır; gece sessiz saatleri olur.

### 3.4 Hayvanları toplu ekleme – öncelik: yüksek (kararınız bekleniyor)

50 hayvanı tek tek eklemek, yeni kullanıcı için en büyük engel. Öneri (prompt Bölüm 41.3 madde 6b):

- **"Küpe listesini yapıştır."** e-Devlet'teki "Üzerime kayıtlı hayvanlar" listesi kopyalanıp yapıştırılır (veya ekran görüntüsü yüklenir). Uygulama küpe numaralarını ayıklar ve her birini e-Devlet sorgusuyla doldurur; e-Devlet'i yormamak için yavaş yavaş sorgular. Önizlemede onaylayınca hepsini ekler.
- **"Excel'den hayvan ekle."** Sütunlar: küpe, ad, doğum tarihi, ırk.
- e-Devlet şifresi hiçbir zaman istenmez.

### 3.5 Kooperatife bağlı çiftçi için eksikler

Bunlar prompt Bölüm 43.5.13'ün 2. ve 3. adımlarında kalanlar:

- Kurulum sihirbazında "Sütünüzü nereye veriyorsunuz?" sorusu.
- Kendi tank ölçümünü kooperatif ölçümüyle karşılaştırma; 5 kg'dan büyük fark vurgulanır.
- Davetin çiftçi panelinde "Onayla" kartı olarak gelmesi. Kooperatif, üyenin e-postasını veya telefonunu yazar.
- Davet kodunun 7 gün geçerli ve tek kullanımlık olması; QR ile gösterilmesi.

### 3.6 Sürü sağlığı ve verim (yeni fikirler)

- **Isı stresi uyarısı (Küçük; hızlı kazanç).** Hava durumunda sıcaklık ve nemi zaten alıyoruz. Bunlardan "ısı stresi indeksi" (THI) hesaplanır. 68'in üstünde yüksek verimli ineklerde süt düşmeye başlar; 72'nin üstü belirgin strestir. Panelde şöyle bir uyarı çıkar: "Bugün öğleden sonra ısı stresi: gölge, bol su, serinletme."
- **Sürü karnesi (Orta).** Ayda bir sayfalık özet:
  - inek başına günlük süt
  - buzağılama aralığı
  - ilk tohumlamada gebelik oranı
  - 1 kg sütün yem maliyeti
  - buzağı kaybı
  - hayvan başına kâr

  Her biri hedef değerle renkli olarak karşılaştırılır. "Premium" hissini en iyi veren ekranlardan biri olur.
- **Kooperatiften gelen kalite bilgisi (Aşama 3'ten sonra).** Kooperatif somatik hücre sayısını girerse çiftçiye şöyle bir uyarı çıkar: "SHS yükseliyor: meme sağlığı (mastitis) kontrolü önerilir." İki tarafı birbirine bağlayan bir özellik olur.
- **Belgede bekleyenler:**
  - haftalık ölçüm günü ve hayvan başına süt raporları
  - besi performansı raporu
  - buzağı kayıp raporu
  - Hayvanlar'da kârlılığa göre sıralama

### 3.7 Para tarafı

- **Nakit akışı.** "Bu ay beklenen süt geliri – yem borcu – yaklaşan ödemeler = elinize geçecek tahmini para."
- **Banka ve destek başvurusu için işletme özeti (PDF, Orta).** Hayvan listesi, süt geçmişi, gelir-gider. Kredi ve hibe başvurularında çiftçinin işine yarar.

### 3.8 Veteriner ve tohumlama teknisyeni erişimi (büyüme fikri, Büyük)

- Çiftçi kendi veterinerini davet eder. Veteriner yalnız sağlık ve üreme kayıtlarını görür ve girer; para ve süt kayıtlarını göremez.
- Veteriner bütün müşteri çiftliklerini tek listede görür ("bugün hangi çiftlikte ne var").
- Veterinerler çiftçinin en güvendiği kişilerdir. Onlara ücretsiz verilirse Agrovia'yı çiftçilere kendileri önerir. Pilotlardan sonra düşünülmeli.

### 3.9 Mobil uygulama (Android ve iPhone)

- **Zamanı.** Belgedeki karar: gerçek verilerle 4 hafta kullanımdan sonra (prompt Bölüm 41.3 madde 7). Aynı kod Capacitor ile paketlenir.
- **Kazandırdıkları:**
  - mağazada görünme
  - iPhone'da güvenilir bildirim
  - telefon cepteyken konum (Bölüm 5.2)
  - kamerayla daha iyi küpe okuma
- **Maliyet:** Apple geliştirici hesabı yıllık 99 $, Google bir kerelik 25 $. Ayrıca mağaza incelemesi ve gizlilik etiketleri gerekir.

---

## 4. Kooperatif tarafı

### 4.1 Kooperatif ne için para öder?

Kooperatifin asıl dertleri, önem sırasıyla:

1. **Ay sonu hakediş.** Her üyeye ne ödenecek: süt tutarı – yem borcu – kesintiler. Bugün Aylık hesapta yalnız süt tutarı var.
2. **Yem satışı ve borç takibi.** Kimin ne kadar yem borcu var? Bugün yok.
3. **Doğru ve itirazsız süt kaydı.** Var; sahada internetsiz çalışması eksik.
4. **Fabrikaya giden ile toplanan arasındaki fark (kayıp, kaçak).** Yok.
5. **Kalite (antibiyotik, yağ, protein, hücre sayısı).** Yok.
6. **Üyeye şeffaflık.** Bağlı üye kendi sütünü telefonda görüyor; uygulamayı kullanmayan üyeye pusula verilemiyor.
7. **Muhasebeye aktarım.** Excel var; muhasebe programına uygun biçim yok.

**Sonuç:** kooperatifin "vazgeçemem" diyeceği şey 1 ve 2'dir, yani para. Günlük kullanımı başlatan ise 3'tür.

### 4.2 Para adımı (Aşama 3) – ayrıntı

Belgedeki planın (prompt 43.5.8–43.5.9) üzerine önerdiğim sıra:

1. **Yem satışı ve teslim onayı.**
   - Kooperatif satışı girer: üye, yem, torba, cariye mi peşin mi, depodan mı araçla mı.
   - Tutar üyenin carisine borç yazılır.
   - Bağlı çiftçinin panelinde şu kart çıkar: "Yem teslimi onay bekliyor: Teslim aldım / Sorun var."
   - "Teslim aldım" denince yem çiftçinin stoğuna ve karnesine kendiliğinden girer. Sütteki gibi: tek kayıt, iki taraf.
2. **Depo stoğu.** Yem girişi (fabrikadan alış), satış, fire, sayım; kritik stok uyarısı. Depo rolü bu ekranları görür.
3. **Üye carisi.**
   - Hareketler: süt (+), tahsilat (+), yem (–), kesinti (–), ödeme (–), avans (–).
   - Devreden bakiye görünür.
   - Ekstre Excel veya PDF olarak alınır.
4. **Kesinti türleri.** Aidat, stopaj, avans, diğer. Oranları ve kuralları kooperatif kendi muhasebecisiyle belirler ve girer.
5. **Hakediş pusulası.**
   - Dönem seçilir: ayda bir, 15 günde bir veya haftada bir.
   - Her üye için pusula hesaplanır; muhasebe kontrol edip onaylar.
   - Pusula bağlı üyenin uygulamasına düşer. Uygulamasız üye için yazdırılır (A5) veya WhatsApp ile gönderilir.
6. **Ödeme listesi.**
   - Onaylı pusulalardan Excel listesi çıkar: ad, IBAN, tutar.
   - "Ödendi" işaretlenince cari ve pusula güncellenir.
   - Bankaya toplu ödeme dosyası bir sonraki adımdır; biçimi bankaya göre değişir.
7. **Muhasebe rolü.** Cari, kesinti, hakediş, ödeme listesi. Üye IBAN'ını yalnız bu rol görür.

**Dikkat edilecekler:**

- Para kayıtları hiçbir zaman silinmez; iptal edilir ve yeni kayıt girilir. Sütteki gibi geçmiş ve gerekçe tutulur.
- Kapanan dönem değiştirilemez. Düzeltme, sonraki döneme "düzeltme" satırıyla yansır.
- Pilot kooperatifin muhasebecisine sorulacaklar:
  - Müstahsil makbuzu (e-Müstahsil) kesiliyor mu?
  - Hangi muhasebe programı kullanılıyor?
  - Kesinti oranları neler?

### 4.3 Süt kalitesi (Aşama 2–3)

- **Sahada antibiyotik hızlı testi.** Sonuç Negatif ya da Pozitif girilir. Pozitifse kayıt "Reddedildi" olur: süt tanka alınmaz, ödenmez, üyeye ve yöneticiye bildirim gider (prompt 43.5.10).
- **Laboratuvar sonuçları.** Yağ, protein, somatik hücre ve bakteri, aylık veya tank bazında girilir; Excel'den yapıştırılabilir.
- **Prim ve kesinti tablosu.** Kooperatif kendi kuralını girer (ör. SHS 400 binin altındaysa litre başına +X kuruş).
- Çiftçi kendi kalite eğrisini görür (bkz. 3.6).

### 4.4 Tank ve sevkiyat farkı

- Yönetici günlük tank ölçümünü ve fabrikaya gönderilen miktarı girer. Toplanan sütle arasındaki fark kg ve yüzde olarak gösterilir; %1'i geçerse uyarı çıkar.
- **Toplayıcıya göre fark.** Hangi aracın sütünde fark çıkıyor? Konum ve vardiya verisiyle birlikte çok güçlü bir denetim aracı olur.

### 4.5 Uygulamayı kullanmayan üyeler

Kooperatif üyelerinin çoğu, özellikle yaşlı çiftçiler, uygulama kullanmayacak. Onlar için:

- **Yazdırılabilir pusula ve aylık ekstre.** A5 boyutunda, sade.
- **WhatsApp ile özet.** Hazır bir metin; toplayıcı veya yönetici tek dokunuşla gönderir, ücretsizdir. Örnek: "Ahmet Bey, Aralık ayı sütünüz 2.480 kg, tutar 38.440 ₺, yem borcu 9.200 ₺, ödenecek 29.240 ₺."
- **SMS (ileride, ücretli).** Bir SMS firması ve onaylı gönderici adı gerekir; mesaj başına ücret ödenir.

### 4.6 Duyurular

- Kooperatif üyelere duyuru yapar. Örnekler: "Yarın süt toplama 1 saat erken." "Yeni yem fiyatları."
- Duyuru bağlı üyenin panelinde görünür. Uygulamayı kullanmayanlara WhatsApp metni olarak gider.

### 4.7 Kooperatif kurulum sihirbazı

İlk girişte sorulur:

- kooperatif bilgileri
- süt nasıl toplanıyor (araçla mı, merkezde mi)
- hakediş dönemi
- yem satışı var mı
- tank–sevkiyat farkı izlensin mi

Cevaplara göre ekranlar açılır; gereksiz ekran görünmez. Böylece panel sade kalır.

### 4.8 Raporlar

- Güzergâh, toplayıcı ve üye bazında günlük, aylık ve yıllık süt.
- Reddedilen süt, tank farkı geçmişi, yem satışları, hakediş dönemleri.
- Resmî ihtiyaçlar (ör. üye bazında aylık süt listesi): pilot kooperatife hangi resmî raporları hazırladıkları sorulacak.

### 4.9 Birlikler (üst kuruluş) – ileride

- Kooperatiflerin bağlı olduğu birlik için "Birlik paneli": birden çok kooperatif tek ekranda.
- Bir birlik satışı onlarca kooperatif demektir. "Kurumsal paket"in asıl hedefi budur.

### 4.10 Pilot kooperatife sorulacak sorular

1. Kaç üye, kaç köy, kaç araç ve toplayıcı var? Süt araçla mı toplanıyor, merkeze mi getiriliyor?
2. Bugün süt kaydını nasıl tutuyorsunuz (defter, Excel, program)? En çok nerede hata oluyor?
3. Hakediş ne sıklıkla ödeniyor, nasıl hesaplanıyor? Hangi kesintiler var (aidat, stopaj, avans…)?
4. Yem satışı yapıyor musunuz? Yem borcu hakedişten düşülüyor mu?
5. Müstahsil makbuzu (e-Müstahsil) kesiyor musunuz? Muhasebe programınız hangisi?
6. Süt kime satılıyor (fabrika, birlik)? Tank ile sevkiyat arasında ne kadar fark oluyor?
7. Antibiyotik testi sahada mı yapılıyor? Laboratuvar sonuçları nasıl geliyor?
8. Üyelerin kaçında akıllı telefon var? WhatsApp kullanıyorlar mı?
9. Toplayıcıların telefonları kimin (kooperatifin mi, kendilerinin mi)? Köylerde internet çekiyor mu?
10. Konum takibi sizin için ne kadar önemli, neden (güvenlik, denetim, rota)?
11. Resmî kurumlara hangi raporları veriyorsunuz?
12. Böyle bir programa ne ödemeyi makul bulursunuz? Kararı kim veriyor (yönetim kurulu mu)?

---

## 5. Çalışanlar

### 5.1 Süt toplayıcının günü (Aşama 2)

1. Toplayıcı sabah girer ve "Toplamaya başla"ya dokunur.
2. Bugünkü durak listesi açılır. Duraklar güzergâh sırasındadır; her durakta beklenen kg (son 7 günün ortalaması) yazar, sıradaki durak vurgulanır.
3. Üyeye varınca kg ve test sonucu girilir, "Kaydet"e dokunulur. İnternet yoksa kayıt sıraya alınır.
4. Sıradaki durağa geçilir.
5. "Bitir"e dokununca özet çıkar: kaç üye, kaç kg, atlanan durak, reddedilen süt, gönderilmeyi bekleyen kayıt. Bekleyen kayıt varken vardiya kapanmaz.

- **Ekran:** büyük düğmeler, tek elle kullanım, güneşte okunur tema (Güneş teması zaten var).
- **Toplama merkezi modu:** üyeler sütü merkeze getiriyorsa tek ekranda kantar akışı: üye ara, kg, test, kaydet.

### 5.2 Konum ve harita (sizin isteğiniz – karar gerekli)

**Ne istediniz:** "Çalışanın telefonundan konumu görebilsin, nereye gitmiş sütü almaya, bir harita olsun."

**Web uygulamasında neler mümkün, neler değil?**

- ✔ Her süt kaydında o anın konumu (çalışan izin verirse).
- ✔ Vardiya açıkken ve uygulama ekranda açıkken birkaç dakikada bir konum.
- ✘ Telefon cepteyken veya ekran kapalıyken sürekli konum. Tarayıcılar buna izin vermez. Bunun için mobil uygulama gerekir (3.9). Google Play ve App Store "arka planda konum" için ayrıca gerekçe ve inceleme ister; pil tüketimi de artar.

**Önerim – Seçenek A (web'de hemen yapılabilir, Orta):**

- **Ne zaman alınır:** konum yalnız "Toplamaya başla" ile "Bitir" arasında alınır; vardiya dışında hiç alınmaz.
- **Ne alınır:** her süt kaydına konum eklenir. Uygulama açıkken 2–3 dakikada bir, yer değiştirdiyse, bir ara nokta da alınır.
- **Yönetici ne görür:**
  - "Bugünkü güzergâh" haritası: kayıt noktaları saatleri ve üye adlarıyla, aralarında yol çizgisi.
  - Çalışan listesinde son konum (ör. "Son konum: 10:42 – Akçaşehir yakını").
- **Üyenin toplama noktası.** Toplayıcının bir üyedeki ilk kaydında konum "bu üyenin yeri" olarak önerilir, yönetici onaylar. Sonraki kayıtlar bu noktadan 1 km'den uzaksa "uzak kayıt" işareti çıkar; yanlış üyeye yazma veya masa başında kayıt şüphesini gösterir.
- **KVKK:**
  - İlk girişte aydınlatma ve onay ekranı.
  - Vardiya boyunca ekranda "Konumunuz paylaşılıyor" şeridi.
  - Konumu yalnız yöneticiler görür.
  - Konum kayıtları 90 gün sonra kendiliğinden silinir.
- **Harita.** Harita kütüphanesi (Leaflet) pakete gömülür. Harita görselleri ise bir harita sunucusundan yüklenmek zorundadır; bu yüzden belgedeki "dış bağımlılık yasağı"na bu tek istisnanın eklenmesi gerekir. OpenStreetMap'in ücretsiz sunucusu yoğun ticari kullanım için uygun değil. Bir harita sağlayıcısı (ör. MapTiler, Stadia Maps; ticari kullanımda genelde aylık ücretli) ya da ileride kendi harita sunucumuz gerekir.

**Seçenek B – gerçek canlı takip.** Mobil uygulama gelince (Aşama 4) yapılır; yalnız vardiyada ve aynı KVKK kurallarıyla. Web'de güvenilir olmaz.

### 5.3 Depo ve muhasebe rolleri (Aşama 3 ile birlikte)

- **Depo:** yem satışı, teslimat, depo stoğu. Süt ve cari kayıtlarını göremez.
- **Muhasebe:** cari, kesinti, hakediş, ödeme listesi. IBAN'ları yalnız bu rol görür.

### 5.4 Çiftlik personeli

- Sade görünüm (bkz. 3.1).
- Görevi fotoğrafla tamamlama zaten var. "Bugünkü işlerim" listesi personelin ilk ekranı olabilir.
- İleride: yabancı uyruklu çalışan çalıştıran işletmeler için personel ekranında dil seçeneği.

### 5.5 Çalışan özeti (dikkatli kullanılmalı)

- Toplayıcı başına günlük kg, durak sayısı, atlanan durak, reddedilen süt.
- Amaç denetim ve planlamadır; "gözetleme" hissi vermemeli. Çalışan kendi özetini de görür.

---

## 6. İş tarafı (Agrovia'nın kendisi)

### 6.1 Satış modeli: kooperatif kanalı

Fikriniz doğru: bir kooperatif onlarca, hatta yüzlerce çiftçi demek. Önerdiğim yapı aşağıda; rakamlar sizin kararınız.

- **Kooperatif paketi.** Kooperatif öder. Üç seçenek:
  - üye sayısına göre kademe (ör. 0–100, 101–300, 300+)
  - aktif üye başına aylık ücret
  - toplanan süt kg'ı başına çok küçük bir ücret (değerle birlikte büyür ama fatura her ay değişir)
- **Bağlı çiftçiye avantaj.** Kooperatife bağlı çiftçinin çiftlik uygulaması temel kullanımda ücretsiz veya indirimli olur (kooperatif paketinin içinde). Kooperatif bunu "üyelerime hediye" diye sunar, yayılma hızlanır. Büyük işletmeler kendi paketini alır.
- **Doğrudan çiftçi aboneliği.** Mevcut paketler (hayvan sayısına göre).
- **Fiyat pilotla birlikte belirlenir.** Pilot kooperatifin bugün harcadığına (program, Excel, eleman zamanı) ve kazancına (hata, kayıp, zaman) bakılır.

### 6.2 Pilot kooperatif planı

- **Kapsam:** 1 kooperatif, 6–8 hafta, ücretsiz. Karşılığında haftada 30 dakikalık görüşme ve geri bildirim.
- **Başarı ölçütleri:**
  - Günlük sütün en az %90'ı uygulamadan girilir.
  - Aylık hesap kooperatifin kendi hesabıyla tutar.
  - En az 10 üye uygulamaya bağlanır.
  - Toplayıcılar internetsiz yerlerde sorun yaşamaz.
- **Sonunda:** kooperatiften referans görüşü alınır ve fiyat konuşulur.

### 6.3 Ticari altyapı (sizin işleriniz)

- **Şirket ve vergi levhası.** Şahıs şirketi yeterli mi? Mali müşavire sorulacak.
- **Fatura.** e-Arşiv fatura hizmeti.
- **Ödeme.** Kartla ödeme (iyzico) Faz 2'de. Kooperatifler genelde havale/EFT ile öder; ilk aşamada bu yeterli.
- **Sözleşmeler.** Mesafeli satış sözleşmesi, ön bilgilendirme formu, iade koşulları (hukukçu).

### 6.4 Marka kararı (öncelikli)

- **Zamanı.** Ad değişecekse pilottan ve tanıtım harcamasından önce değişmeli; müşteri geldikçe değiştirmek pahalılaşır.
- **Agrovia'da kalınırsa:** marka vekilinin görüşü alınır ve 9. ile 42. sınıflarda başvuru yapılır. agrovia.com satışta görünüyor; marka ve e-posta koruması için fiyatına bakılabilir.
- **Değişirse:** Herdcrest gibi adaylar var (prompt 41.3 madde 6f).

### 6.5 Destek

- **E-posta ve telefon:** destek e-postası (0.3) ve WhatsApp Business hattı (ücretsiz uygulama).
- **Uygulama içi "Bize yazın" (Küçük–Orta):** kullanıcı ekranından mesaj gönderir; mesajlar yönetim panelinde "Destek talepleri" listesine düşer.
- **Kısa videolar:** örneğin "5 dakikada başla" ve "Kooperatif paneli 1 günde kurulum". `docs/video` klasöründe tanıtım senaryosu zaten var.

### 6.6 Tanıtım

- Örnek modu (0.4), kısa videolar ve tanıtım sitesi birlikte kullanılır.
- Veteriner, zooteknist ve yem bayileriyle iş birliği yapılır.
- Kooperatif ve birlik toplantılarına, bölgesel tarım fuarlarına gidilir.
- WhatsApp gruplarında paylaşılacak tek sayfalık bir tanıtım görseli hazırlanır.

---

## 7. Güvenlik, KVKK, yedek ve büyüme

### 7.1 KVKK – hukukçuya sorulacaklar

1. **Yurt dışındaki sunucu.** Supabase ve Vercel yurt dışında. 2024 değişikliğinden sonra standart sözleşme ve 5 iş günü içinde Kurula bildirim gibi şartlar var. Ne yapmalıyız? Alternatif Türkiye'de barındırmaktır; maliyeti ve iş yükü büyük.
2. **VERBİS.** VERBİS kaydı gerekiyor mu?
3. **Kooperatifle sözleşme.** Üyelerin bilgilerinde (ad, telefon, köy, süt, ileride IBAN) kooperatif "veri sorumlusu", Agrovia "veri işleyen" mi? Veri işleme sözleşmesinin metni ne olmalı?
4. **Çalışan konumu.** Açık rıza mı, meşru menfaat mi? Aydınlatma metni nasıl olmalı?
5. **Saklama ve imha.** Hesap kapanınca kayıtlar ne kadar saklanır?
6. **Aydınlatma metni.** Açık tebligat adresi (prompt 41.3 madde 1) ve çalışan destek e-postası (0.3) eklenmeli.
7. **Ödeme başlayınca.** Mesafeli satış, ön bilgilendirme ve iade metinleri.

### 7.2 Yedek

- **Plan.** Supabase planımızı kontrol edelim. Ücretsiz planda yedek imkânı çok sınırlıdır ve bir hafta kullanılmayan proje duraklatılır. Ücretli planda (Pro) günlük yedek var. Gerçek müşteri gelmeden ücretli plana geçilmesini öneririm.
- **Geri yükleme provası.** Yılda iki kez yedek ayrı bir deneme projesine yüklenir ve açıldığı görülür.
- **Müşteri tarafı.** Her kullanıcı verisini Excel'e alabiliyor (var).

### 7.3 Hata kaydı (Aşama 1, Küçük–Orta)

- Kullanıcının ekranında bir hata olunca bilgileri (ekran adı, sürüm, tarayıcı, hata metni) kendi veritabanımızdaki "hata kayıtları" tablosuna yazılır. Kişisel bilgi yazılmaz.
- Yönetim panelinde bir "Hatalar" sekmesi olur.
- Üçüncü bir firmaya veri gitmez (KVKK).

### 7.4 Otomatik testler (Aşama 1, Küçük)

- GitHub'a her gönderimde, ücretsiz GitHub Actions ile şunlar kendiliğinden çalışır: tür denetimi, birim testleri, derleme, veritabanı testleri.
- Bir test kırmızı olursa haber verir.
- Gizli anahtar gerekmez, çünkü testler sahte sunucuyla çalışıyor.

### 7.5 Hesap güvenliği

- **İki adımlı doğrulama (Orta).** Platform yöneticisi ve kooperatif yöneticisi hesapları için, telefondaki doğrulama uygulamasından gelen kodla. Supabase bunu destekliyor.
- **Pasif çalışan.** Erişimi anında kesiliyor (3.91'de yapıldı; veritabanı her istekte denetliyor).

### 7.6 Hız ve büyüme

- **Önbellek ayarı** (bkz. 0.5).
- **Parça parça yükleme (Orta).** Sayfalar yalnız açılınca indirilir; bugün yalnız 3 sayfa böyle. İlk açılış yaklaşık yarıya iner.
- **Fotoğraflar.** Yüklemeden önce zaten küçültülüyor (en uzun kenar 1280 px).
- **Canlı bağlantı sınırı.** Her açık uygulama bir canlı bağlantı kullanır. Supabase planlarında aynı anda bağlantı sınırı var ve ücretsiz planda daha düşük. Büyük bir kooperatif ve üyeleri aynı anda bağlanacaksa plan buna göre seçilmeli.
- **Veritabanı.** 300 üyeli bir kooperatif yılda yaklaşık 110–220 bin süt satırı demek; PostgreSQL için küçük. Satır güvenliği kurallarının hızı gerçek veriyle ölçülür; gerekirse dizin ve sorgu kalıbı iyileştirilir.
- **Canlı yayında silme olayları.** Silinen satırın canlı yayınında yalnız birincil anahtarı gider. Bu yüzden 3.91'de kooperatif çalışanları tablosunda anahtar e-posta yerine kimlik numarası yapıldı. Diğer yayınlanan tablolar zaten kimlik numarası kullanıyor; risk düşük.

### 7.7 Kod sağlığı

- Lint: 0 hata, 32 uyarı (azaltılabilir).
- Büyük dosyalar (ör. Kooperatif sayfası) bölünebilir. Yeni özellikler eklendikçe bakımı kolaylaşır.

---

## 8. Aşamalı yol haritası

| Aşama | İçerik | Süre (yaklaşık) | Bitti sayılması için |
|---|---|---|---|
| **0 – Bu hafta** | Bölüm 2'deki küçük işler | 1 hafta | Dışarıdan bir e-postayla kayıt olunuyor ve onay e-postası geliyor; destek adresi çalışıyor; canlıda örnek modu açılıyor. |
| **1 – Sağlam temel** | İnternetsiz açılma; internetsiz süt kaydı (çiftlik + kooperatif); hata kaydı; otomatik testler; önbellek ve parça parça yükleme | 2–3 hafta | Uçak modunda uygulama açılıyor; girilen süt internet gelince gönderiliyor; bir hata olunca yönetim panelinde görünüyor. |
| **2 – Saha** | Vardiya; durak sırası; antibiyotik testi ve red; konum ve harita (Seçenek A); toplama merkezi modu; tank–sevkiyat farkı | 2–3 hafta | Bir toplayıcı çekmeyen köyde bütün güzergâhı kaydediyor; yönetici günün haritasını ve özetini görüyor. |
| **3 – Para** | Yem satışı ve teslim onayı; depo; üye carisi; kesintiler; hakediş pusulası; ödeme listesi; depo ve muhasebe rolleri; kooperatif kurulum sihirbazı | 3–4 hafta | Pilot kooperatif bir ayın hakedişini Agrovia'dan alıyor ve kendi hesabıyla tutuyor. |
| **4 – Bildirim ve mobil** | Telefona bildirim; kalite ve prim; duyurular; Android ve iPhone uygulaması; gerekirse canlı takip | 3–6 hafta | Uygulama mağazada; bildirimler çalışıyor. |
| **Paralel – sizin işleriniz** | Marka; şirket ve vergi; fiyatlar; hukukçu; pilot kooperatif; destek hattı | — | Pilot başlıyor; ödeme alınabiliyor. |

**Araya serpiştirilebilecek çiftçi işleri (hızlı kazançlar):**

- ısı stresi uyarısı (Küçük)
- hayvanları toplu ekleme (Orta)
- sürü karnesi (Orta)
- personel için sade görünüm (Orta)

---

## 9. Sizden beklenen kararlar

| # | Karar | Önerim |
|---|---|---|
| 1 | **Konum:** Seçenek A mı (vardiyada; kayıt anında ve uygulama açıkken ara noktalar, web'de hemen), Seçenek B mi (mobil uygulamayla sürekli takip)? | A şimdi, B mobil uygulamayla. |
| 2 | **Sıra:** saha (konum dahil) mı önce, para mı? | Önce internetsiz çalışma ve saha, sonra para. Pilot kooperatifin önceliği farklıysa değişir. |
| 3 | **Toplayıcının giriş süresi:** bugün ve önceki 2 günün sütünü girebiliyor (3.91'deki varsayılan). Uygun mu? | Varsayılan 3 gün kalsın; kooperatif Ayarlar'dan değiştirebilsin. |
| 4 | **Örnek modu:** canlıya eklensin mi, yoksa yalnız site metni mi düzeltilsin? | Canlıya eklensin. |
| 5 | **Hayvanları toplu ekleme** (e-Devlet listesini yapıştırma) yapılsın mı? | Evet. |
| 6 | **Harita:** harita görselleri için "dış bağımlılık yasağı"na tek istisna kabul mü; hangi sağlayıcı? | Kabul; sağlayıcı pilotla birlikte seçilir. |
| 7 | **Abonelik:** ücretsiz 10 hayvanlık paket olsun mu, buzağılar sayılsın mı, aylık mı yıllık mı, beta modu, kooperatif paketinin yapısı (6.1) | Kooperatif paketi pilotla birlikte. |
| 8 | **Marka:** Agrovia'da kalınacak mı, yeni ad mı? Agrovia'da kalınırsa agrovia.com'a bakılsın mı? | Pilottan önce karar. |
| 9 | **Supabase planı:** gerçek müşteri gelmeden ücretli plana geçilsin mi? | Evet. |
| 10 | **Pilot kooperatif:** hangisi, ne zaman? | — |
| 11 | **Hukukçu ve mali müşavir:** kim, ne zaman? (sorular 7.1 ve 6.3'te hazır) | — |
| 12 | **Telefona bildirim:** gönderme anahtarı nerede saklanacak? Anahtarı siz eklersiniz. | Aşama 4'te adım adım. |
| 13 | **Bağlanınca son 60 günün karneye yazılması** (3.88'deki varsayılan) uygun mu? | Uygun; pilotta gözden geçirilir. |

---

## 10. Riskler

| Risk | Önlem |
|---|---|
| Her şeyin bir kişiye (size) ve geliştirme aracına bağlı olması | Geliştirme prompt'u, testler, otomatik testler, bu belge |
| Supabase ve Vercel'e bağımlılık | Veritabanı standart PostgreSQL; gerekirse taşınabilir; yedek |
| Hukuki konular (KVKK, marka) | Hukukçu ve marka vekili; Bölüm 7.1 ve 6.4 |
| Benimseme (çiftçinin alışkanlığı, yaşlı üyeler) | Sade ekranlar, WhatsApp ve yazdırma; toplayıcı aracılığıyla kullanım |
| Kooperatif ile çiftçi arasında veri anlaşmazlığı | Geçmiş, gerekçe, itiraz (var); para kayıtlarında da aynı ilke |
| Saha koşulları (internet, güneş, eldiven) | İnternetsiz kayıt, Güneş teması, büyük düğmeler |
| Kapsamın kontrolsüz büyümesi | Aşamalı plan; sıra pilotun gerçek ihtiyacına göre belirlenir |

---

## Ek A – Geliştirme için teknik notlar

Bu ek, işi devralacak geliştirme oturumu içindir.

- **Örnek modu (0.4):**
  - Bugün `src/lib/supabase.ts` içinde `demoMode = !supabase`.
  - Öneri: giriş ekranındaki düğme `sessionStorage` bayrağı (ör. `agrovia_ornek=1`) koyup sayfayı yeniler. Bayrak varken Supabase istemcisi hiç oluşturulmaz. "Örnek modundan çık" bayrağı silip yeniler.
  - Gerçek oturum `localStorage`'da dokunulmadan kalır.
  - Örnek veri anahtarları gerçek önbellek veya tercih anahtarlarıyla çakışmamalı.
  - Giriş ekranındaki "sunucu henüz bağlanmadı" notu bu modda "Örnek modundasınız; yazdıklarınız kaydedilmez" olur. Yönetim girişi bağlantısı gizlenir.
- **Önbellek (0.5):**
  - `vercel.json` içinde `/assets/(.*)` için `Cache-Control: public, max-age=31536000, immutable`. Vite dosya adları içerik özetli olduğu için bu güvenlidir.
  - `index.html` her seferinde doğrulanmaya devam etmeli.
  - Tanıtım sitesinde (`site/vercel.json`) `/varlik/` için de aynısı yapılabilir.
  - Kontrol: canlı dosyada şu an `cache-control: public, max-age=0, must-revalidate` var.
- **İnternetsiz açılma (Aşama 1):**
  - Service worker: `vite-plugin-pwa` (Workbox generateSW) veya elle yazılmış `sw.js`. `navigateFallback: index.html`; `/api/` hariç tutulur.
  - Veri anlık görüntüsü IndexedDB'de kullanıcı + çiftlik anahtarıyla tutulur; çıkışta silinir.
  - Test: Playwright `context.setOffline(true)`.
- **İnternetsiz kayıt:**
  - IndexedDB kuyruğu; her işlemde istemcinin ürettiği `istek_id` (uuid).
  - RPC'lere `p_istek_id` parametresi ve hedef tablolarda tekil dizin eklenir; çakışmada `on conflict do nothing`.
  - Toplayıcı kayıtları zaten kilitli (değiştirilemez), bu yüzden çakışma azdır.
  - Supabase oturum yenilemesi internet gelince yapılır.
- **Hata kaydı:**
  - Tablo `hata_kayitlari(id, zaman, kullanici uuid null, ekran, surum, tarayici, mesaj)`.
  - `hata_bildir` RPC'si security definer olur; metin uzunluk sınırı ve kullanıcı başına sıklık sınırı konur.
  - Okuma yalnız platform yöneticisine açık; kayıtlar 30 gün sonra silinir.
  - `src/components/HataSiniri.tsx` bugün yalnız `console.error` yapıyor; prompt 23.10 C "hata ayrıntısı kayda alınır" diyor.
- **Otomatik testler (CI):** `.github/workflows/test.yml` içinde iki iş:
  1. Node 20: `npm ci`, `npx tsc -b`, `npx vitest run`, `npm run build`.
  2. `postgres:16` servisi: `_yerel_supabase_taklidi.sql` ve bütün migration'lar uygulanır, `supabase/tests/*.sql` çalıştırılır. Hata olursa iş kırmızı olur. 4. ve 27. dosyadaki depolama şeması hataları yerelde beklenir; bunlar ayıklanmalı.
- **Konum (Aşama 2):**
  - Tablo `koop_konum(id, kooperatif_id, calisan_id, vardiya_id, zaman, lat, lng, dogruluk, kaynak 'kayit'|'ara')`.
  - RLS: kişi yalnız kendi açık vardiyasında ekler; yalnız yönetici okur. 90 günden eski satırlar silinir (pg_cron veya eklemede temizlik).
  - `kooperatif_uyeleri`'ne toplama noktası (lat, lng, onaylı) eklenir.
  - Harita: npm `leaflet`; harita karosu adresi ayarlanabilir; atıf metni gösterilir.
  - Prompt 23.10 A'ya harita karoları için istisna yazılmalı.
- **Vardiya ve durak:**
  - `koop_vardiya(id, calisan_id, basladi, bitti, ozet jsonb)`.
  - Durak sırası toplayıcıya göre `kooperatif_uyeleri.durak_sira`.
  - Beklenen kg = son 7 günün ortalaması.
- **Para (Aşama 3):**
  - Tablolar: `koop_cari_hareket` (üye, tür, tutar, kaynak, iptal…), `koop_yem_satis`, `koop_depo_hareket`, `koop_hakedis_donem`, `koop_pusula`.
  - Kayıt silinmez; ters kayıtla iptal edilir. Kapalı dönem kilitlenir. Çiftlik tarafındaki finans kuralları (6. dosya) örnek alınır.
  - Yem teslim onayı çiftçi tarafında stok ve karne kaydını tek kez oluşturur; süt eşitlemesindeki (`_koop_karne_senk`) kalıp kullanılır.
- **Isı stresi:**
  - Formül: `THI = (1,8×T + 32) − (0,55 − 0,0055×RH) × (1,8×T − 26)`; T °C, RH %.
  - Veri: `src/lib/hava.ts` zaten `temperature_2m` ve `relative_humidity_2m` alıyor.
  - Eşikler: 68 (yüksek verimli ineklerde başlangıç), 72 (belirgin), 80 (ağır).

## Ek B – Bu gece kontrol ettiklerim (kanıt)

- **Supabase kimlik ayarları:** herkese açık `/auth/v1/settings` uç noktası `mailer_autoconfirm: false` döndürüyor, yani e-posta onayı zorunlu. SMTP ayarı bu uçtan görünmez; panelden bakılmalı.
- **agrovia.com:**
  - Alan adı kayıt bilgisi (RDAP): 2016'dan beri kayıtlı; ad sunucuları Afternic'te (alan adı satış sitesi).
  - E-posta (MX) kaydı `0 .`, yani e-posta kabul etmiyor.
- **agrovia.com.tr:** e-posta (MX) kaydı yok.
- **Uygulama kodu:**
  - `src/lib/yasal.ts`: veri sorumlusu e-postası `destek@agrovia.com`.
  - `src/pages/Login.tsx`: "Örnek verilerle incele" ve "Kooperatif panelini incele" yalnız `demoMode` (Supabase bağlı değil) iken çıkıyor.
  - `site/src/icerik.ts` (SSS): "Giriş ekranındaki 'Örnek verilerle incele'…" ve "Uygulama telefona kaydedildiği için çekmeyen yerde de açılır…" yazıyor.
  - Kodda service worker yok (`serviceWorker`, `workbox`, `sw.js` aramaları boş); prompt 23.10 A ise bunu şart koşuyor.
- **Canlı dosyanın önbellek başlığı:** `cache-control: public, max-age=0, must-revalidate`.
- **Paket boyutu:** ana JavaScript dosyası 931 KB (gzip ile ~289 KB); CSS gzip ile ~27 KB.

## Kaynaklar

- Supabase – kendi e-posta servisini bağlama ve hazır servisin sınırları: <https://supabase.com/docs/guides/auth/auth-smtp> ve canlıya çıkış kontrol listesi: <https://supabase.com/docs/guides/deployment/going-into-prod>
- KVKK – yurt dışına aktarımda standart sözleşmeler ve bildirim: <https://www.kvkk.gov.tr/Icerik/7929/Standart-Sozlesmeler> ve <https://www.kvkk.gov.tr/Icerik/8170/Yurt-Disina-Kisisel-Veri-Aktariminda-Kullanilacak-Standart-Sozlesmelerde-Dikkat-Edilmesi-Gereken-Hususlara-Iliskin-Kamuoyu-Duyurusu>
