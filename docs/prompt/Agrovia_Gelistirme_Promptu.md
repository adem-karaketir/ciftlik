**AGROVIA**

**AKILLI ÇİFTLİK YÖNETİM PLATFORMU**

**NİHAİ GELİŞTİRME PROMPTU**

Sürüm 5.38 • 30 Aralık 2026

Ticari SaaS mimarisi • Mobil öncelikli • Tamamen Türkçe

|                                               |                                                    |                                                        |
|-----------------------------------------------|----------------------------------------------------|--------------------------------------------------------|
| **İLK İŞLETME** 20 hayvan, 15 sağmal + 5 besi | **İLK KULLANIM** 3 kullanıcı, ortak işletme verisi | **HEDEF** Birden fazla çiftlik, abonelikle ticari ürün |

# BU BELGE NASIL KULLANILACAK?

Bu belge, Claude Code, Lovable, Bolt veya benzeri bir kod geliştirme aracına verilecek ana ürün gereksinimleri ve geliştirme talimatlarıdır. Amaç yalnızca ekran tasarlatmak değil; gerçek veritabanı, güvenli kullanıcı yönetimi ve çalışan iş akışları olan bir ürün geliştirmektir.

Geliştirme aracı tüm belgeyi okuyup önce mimari ve uygulama planı çıkarmalı; ardından aşamalı olarak çalışan ürünü oluşturmalıdır. Tamamlanmamış özellikler çalışıyormuş gibi gösterilmemeli, sahte veriler gerçek kayıtlarla karıştırılmamalıdır.

## Projenin temel kararları

- İlk sürüm tek işletmede, 2-3 kullanıcıyla kullanılacaktır. İlk örnek işletme 20 hayvandır: 15 sağmal, 5 besi. (Sürüm 3.75'ten beri platformun ikinci müşteri türü kooperatiflerdir: kooperatif paneli ve çiftliğin kooperatife bağlanması, Bölüm 43; entegrasyon kuralları Bölüm 43.5.)

- Veri modeli ilk günden farm_id/işletme kimliği ile kurulacak ve erişim politikaları uygulanacaktır. Çok işletmeli SaaS'a geçişte veri mimarisi baştan yazılmamalıdır.

- Abonelik, platform yöneticisi, çoklu işletme üyeliği ve ödeme altyapısı üçüncü aşamada etkinleştirilecektir. (Sürüm 3.59'da abonelik Faz 1 ve platform yönetimi, 3.64'te yönetim paneli yapıldı; kartla ödeme Faz 2'dedir.)

- İlk kullanımda gerçek veriler girilebilmeli; örnek/demo verileri ayrı tutulmalı ve yalnızca demo verileri temizlenebilmelidir.

- Uygulama telefonla, ahır ortamında, tek elle ve hızlı kullanılabilecek şekilde tasarlanmalıdır.

- Hesaplanabilen bilgiler (yaş, kategori, gebelik günü, tahmini doğum, toplam süt; kg karşılığı Sürüm 4.46’dan beri yok, süt litredir) elle tutulmamalı; kaynak kayıtlardan türetilmelidir. Elle müdahale gerekiyorsa gerekçe ve denetim kaydıyla yapılmalıdır.

- **Uygulama adı ve marka:** Uygulamanın adı **Agrovia**, sloganı "Akıllı Çiftlik Yönetim Platformu"dur. Logo ve amblem işletme sahibi tarafından verilmiştir (inek, yaprak, ahır ve devre çizgili amblem; lacivert ve yeşil tonlar). Uygulama adı platform düzeyindedir ve kodda tek bir marka sabitinden okunur; işletme adı (şimdilik örnek: "Yeşilova Çiftliği") her işletmenin kendi alanıdır ve Ayarlar'dan değiştirilir. Uygulama adı ve logo giriş ekranında, tarayıcı sekmesinde, telefon ana ekran simgesinde ve e-postalarda; işletme adı üst çubukta, giriş ekranında, karnede, raporlarda ve dışa aktarılan dosyalarda görünür (Bölüm 40.1).

- **Yayın sırası:** Ürün önce hesapla giriş yapılan çevrimiçi web sitesi (telefona ana ekran simgesi olarak eklenebilen PWA) olarak yayınlanır. Gerçek verilerle en az 4 hafta sorunsuz kullanıldıktan sonra aynı React kod tabanından Android (APK/AAB) ve iOS uygulaması üretilir. Tasarım ve iş akışı kontrolleri HTML prototip üzerinden sürdürülür (Bölüm 37, 39).

> **Sürüm 4.66 notu (tutarlılık kontrolü):** İşletme sahibinin isteğiyle 4 haftalık ölçüt dolmadan, yalnız iç deneme için **deneme APK** yapıldı (Sürüm 4.65, Bölüm 37 sonundaki kutu). Bu kural Play Store / App Store yayını için geçerliliğini korur.

## Sürüm 3 – 5.38'de değişenler (özet)

> Yeşil zeminli kutular Sürüm 2 ve Sürüm 3'te eklenen veya değişen kuralları gösterir.

- Bölüm 4 baştan yazıldı: tasarım belirteçleri (renk, yazı, aralık), dokunma ve kontrast ölçüleri, başparmak bölgesine göre yerleşim, form kalıpları, bileşen kütüphanesi, ekran durumları, sahada test ölçütleri.

- Kızgınlık takibi 21 günlük döngüye göre kuruldu: kızgınlık kaydı, beklenen kızgınlık penceresi (18–24. gün), tohumlama sonrası tekrar kızgınlık kontrolü. "Gebe değil" sonrası sabit 40 gün yerine bir sonraki kızgınlık penceresi hatırlatılır.

- Hayvan listesinde "kaç gündür boş" bilgisi; 3 tohumlamada tutmayan hayvana "Sorunlu – veterinere göster" uyarısı.

- Gebelik takibi seviye çubuğu: "Dolan: 8 ay 5 gün (245 gün) • Kalan: 1 ay 8 gün (38 gün)"; toplam yaklaşık 9 ay (283 gün).

- Kuruya çıkarma uyarısı doğumdan 60 gün önce, yani gebeliğin yaklaşık 223. günü (≈7,5. ay).

- Buzağı sütten kesme takibi (varsayılan 8. hafta) ve küpe numarası hatırlatmaları.

- Toplu tohumlama ekranı, hayvan başına kârlılık, uygulama içi eğitim ve yardım.

- **Sürüm 3.1:** Doğum sonrası bekleme (dinlenme) süresi 40 günden 60 güne çıkarıldı.

- **Sürüm 3.2:** Bankacılık uygulaması tarzında ana panel ve "Güncel rakamlar" şeridi; süt (₺/kg) ile süt, besi ve buzağı yemi (₺/torba) için ayrı, tarihli fiyat listeleri; torba fiyatıyla yem alımı; Süt ekranında "Süt ekle" ve "Tanktaki sütü teslim et" akışları; teslim edilen süt tutarı grafiği (Günlük/Haftalık/Aylık/Yıllık); kooperatif aylık karne ve ekstre; finansta devreden bakiyeli aylık süt–yem kâr/zarar. Ayrıntılar Bölüm 23'te.

- **Sürüm 3.3:** Telefonda doğrudan açılma ve internetsiz çalışma kuralları: tüm ikon, yazı tipi ve grafik kodu uygulama paketine gömülür, çalışma anında dış sunucudan (CDN) hiçbir şey yüklenmez; grafikler hafif SVG ile çizilir; eski telefon tarayıcıları için hedef sürümler; JavaScript çalışmadığında ve hata olduğunda kullanıcıya açıklama; dar ekranda (320 px) yatay taşma yasağı ve rozet, segment düğmesi, çubuk etiketi kuralları; grafik ekseni ve dokunma ipucu kuralları. Ayrıntılar Bölüm 23.10'da.

- **Sürüm 3.4:** Gelişmiş ayarlar ve birbirinden bağımsız süt/yem takip modları (hayvan bazlı veya tank/grup bazlı); yem stok yeterlilik, bitiş tarihi ve sipariş uyarıları; UKON et kesim fiyatları; hayvan yaşam boyu maliyet ve performans; gelişmiş raporlar ve toplu işlemler; veri modeli ve denetim kuralları; tema ve SVG ikon dili; tek aşama matrisi; yedekleme ve sürüm yönetimi; 24 ek kabul testi (Bölüm 25–34).

- **Sürüm 3.5:** 3.4 ekindeki boş kalan iki tablo (takip modu ayarları ve aşama matrisi) dolduruldu; eski ve yeni bölümler arasındaki çelişkiler giderildi (ölçek, hız hedefi, kârlılık sekmesi, tedarikçi cari hesabı, fiyat listesi alanları, son talimat); dört temanın tüm renk belirteçleri tanımlandı; UKON İç Anadolu fiyatının sunucu tarafında haftalık okunması adım adım tarif edildi; kooperatif cari devir, açılış bakiyesi ve ay kapanışı kuralları yazıldı (Bölüm 35); kullanılabilirlik önerileri (Bölüm 36) ve Android/iOS mobil uygulama gereksinimleri (Bölüm 37) eklendi; testler 71–110 olarak numaralandı.

- **Sürüm 3.6:** Uygulama ve işletme adı geçici örnek adlarla (Ahır Defteri / Yeşilova Çiftliği) ve sonradan değiştirilebilir alan olarak tanımlandı; geliştirme boyunca örnek verilerle çalışılacağı, gerçek verilerin en sonda girileceği ve bunun yöntemi yazıldı (Bölüm 40); yayın sırası netleşti: önce hesapla giriş yapılan çevrimiçi web sitesi, sistem oturunca Android/iOS uygulaması (Bölüm 39); testler 111–126 eklendi.

- **Sürüm 3.7:** Uygulama adı **Agrovia** olarak kesinleşti, logo ve telefon simgeleri eklendi; et fiyatı yalnız **Dana bıçak** olarak sadeleşti (kuzu fiyatı kaldırıldı); UKON sayfası doğrulandı ve okuma kuralı gerçek tablo yapısına göre yazıldı (Bölüm 27).

- **Sürüm 3.8:** Geliştirmenin gerçekleşen durumu belgeye işlendi: canlı site (ciftlik-eta.vercel.app), Supabase veritabanı ve 7 SQL dosyası; e-posta **veya kullanıcı adıyla** giriş; yem modülü (alım, sayım, rasyon, günlük tüketim, iptal, kooperatif carisine otomatik borç); fiyat listesi ekranı; Finans ekranı (cari bakiye, karne, yürüyen bakiyeli ekstre, tahsilat/ödeme/kesinti/mahsup/açılış, iptal, ay kapatma ve gerekçeli yeniden açma); ilk kurulum sihirbazı (işletme adı ve konum); ana panelde hava durumu ve hayvancılık önerileri; **Yeşil Vadi** teması ve hava durumuna göre değişen çiftlik sahnesi; inek simgesi. Ayrıntılar ilgili bölümlerin sonundaki "Sürüm 3.8" kutularında, genel durum ve sıradaki işler Bölüm 41'dedir.

- **Sürüm 3.9:** Premium görünüm: uygulamaya gömülü **gerçek fotoğraflar** (Pexels; hava durumu, sayfa başlıkları, giriş ekranı), büyük fotoğraflı hava durumu kartı (hissedilen sıcaklık, UV indeksi, yağış uyarısı), **Yeşil Vadi** varsayılan tema oldu, çizim çiftlik sahnesi yerini havaya göre değişen gerçek manzara fotoğraflarına bıraktı, sayfa değişince ekran en üstten başlar (Bölüm 4.1, 6, 31, 41).

- **Sürüm 3.10:** **E-postayla kendi kendine kayıt** (onay e-postası; kayıt olan kişi kendi işletmesini kurar ve sahibi olur) ve **genişletilmiş kurulum sihirbazı** (işletme, konum, faaliyet tipi, süt ve tank, yem, kooperatif açılış bakiyesi, özet; ad dışında her adım atlanabilir, hepsi Ayarlar'dan değiştirilir). Bölüm 39.2'deki "kayıt yoktur" kuralı ve test 112 buna göre düzeltildi (Bölüm 5, 39.2, 40.4, 41).

- **Sürüm 3.11:** **KVKK aydınlatma metni** (/kvkk) ve **kullanım koşulları** (/kosullar) sayfaları; kayıtta zorunlu onay kutusu; onaylanan metin sürümleri ve zamanı hesaba yazılır; giriş ekranında ve Ayarlar \> Hesap'ta bağlantılar (Bölüm 39.2, 41).

- **Sürüm 3.12:** KVKK metnine veri sorumlusu bilgileri eklendi (Adem KARAKETİR – Agrovia, Nevşehir, destek@agrovia.com); "taslak" uyarısı kalktı (Bölüm 39.2, 41).

- **Sürüm 3.13:** **Personel hesapları:** işletme sahibi Ayarlar \> Kullanıcılar'dan personele e-postasız, **kullanıcı adı + geçici şifre**yle hesap açar; personel ilk girişte kendi şifresini belirler; sahip şifre sıfırlar, rol değiştirir (yönetici/sınırlı personel), pasifleştirir. Edge Function yerine güvenli veritabanı fonksiyonlarıyla yapıldı (Bölüm 2.1, 2.2, 41).

- **Sürüm 3.14:** Kullanıcılar listesinde **çevrimiçi durumu**: yeşil nokta ve "Çevrimiçi" ya da "Son görülme: 25 dk önce / bugün 12:00 / dün 15:00" (Bölüm 2.2, 41).

- **Sürüm 3.15:** **Görevler (iş atama)** öne alındı: sahip/yönetici kişiye veya herkese görev verir (öncelik, son tarih, hayvan, tekrar); personel "Yapıldı" der (not ile); tekrarlayan görev kendiliğinden yenilenir; ana sayfada "Bugünkü işlerim" kartı. Sohbet yerine iş atama tercih edildi (Bölüm 14, 41).

- **Sürüm 3.16:** **Otomatik hatırlatmalar**: doğuma hazırlık, kuruya çıkarma, tekrar kızgınlık ve gebelik kontrolü, kızgınlık takibi, sorunlu hayvan için veteriner, sütten kesme, ilaç bekleme süresinin bitişi ve kritik yem stoğu için kayıtlardan kendiliğinden hatırlatma; yönetici tek dokunuşla görev olarak verir; zil simgesinde sayı (Bölüm 14, 41).

- **Sürüm 3.17:** **İşlem geçmişi** (yalnız sahip): kim, ne zaman, ne yaptı – mevcut denetim kaydından, kişiye göre süzülür. Telefonda açık kalan uygulamada gün değişince veriler kendiliğinden tazelenir (yaş, gebelik günü, hatırlatmalar ertesi gün ilerler); buzağı rozeti "bugün doğdu / N günlük" (Bölüm 7, 20, 41).

- **Sürüm 3.18:** **Gelişmiş ayarlar işletme geneline taşındı:** görev atama aç/kapa, altında "iş bitince fotoğraf" (kapalı / isteğe bağlı / zorunlu); süt ve yem takip yöntemi artık yalnız ayarı değiştiren telefonda değil, işletmedeki herkes için veritabanında saklanır (Bölüm 14, 25, 41).

- **Sürüm 3.19:** **UKON dana bıçak fiyatı otomatik alınıyor:** sitenin kendi sunucu fonksiyonu (/api/ukon, Vercel) UKON tablosunu okur; uygulama günde bir kez kontrol edip yeni haftalık raporu işletmenin bölgesine göre fiyat listesine ekler (Bölüm 27, 41).

- **Sürüm 3.20:** UKON fiyat bölgesi artık **işletmenin konumundaki ilden** otomatik bulunur (81 il → 7 bölge); konum yoksa İç Anadolu varsayılır. Ayrı bölge seçimi gerekmez (Bölüm 27).

- **Sürüm 3.21:** Yeni tema **Yeşil Vadi – Geniş** (bilgisayar ekranı için): hava durumu sağ üstte, güncel rakamlar en sağda dikey sütun; hava kartının altındaki kaynak satırı bu temada gizli (kaynak Aydınlatma Metni'nde). Hava fotoğrafları tüm temalarda daha görünür (Bölüm 6, 31).

- **Sürüm 3.22:** **Hayvan bazlı süt girişi** çalışıyor: Süt ekle, sağmal ineklerin listesi olur (sabah/akşam, dünkü değer gri öneri, Enter ile sıradaki inek, "boşları dünküyle doldur"); ilaçlı ineğin sütü otomatik ayrılır; günün toplamı ölçümlerden hesaplanır; hayvan kartında Süt bölümü. Veritabanı değişikliği gerekmedi (Bölüm 25.2, 41).

- **Sürüm 3.23:** **Paneli düzenle**: Ana Panel'deki kartlar (karşılama, hızlı işlemler, işler, hava, güncel rakamlar, süt, karne, dağılım, inek durumu) taşınır, bilgisayarda sol/orta/dar sağ sütuna alınır, gizlenir; telefon ve bilgisayar düzenleri ayrı; düzen kullanıcının hesabında saklanır (SQL: 20261214000001_panel_duzen.sql) (Bölüm 6).

- **Sürüm 3.24:** **Aşı ve ilaç sayfası**: işletmenin aşı listesi (önerilen başlangıç listesiyle), aşı takvimi (gecikti/yaklaşıyor/yapılmadı), toplu aşı kaydı (hayvan seçici), hayvan kartında Aşılar, otomatik aşı hatırlatması, bekleme süresindekiler ve tedaviler tek sayfada (SQL: 20261215000001_asi.sql) (Bölüm 12).

- **Sürüm 3.25:** **Üreme ve doğum sayfası**: bugün yapılacaklar (gebelik kontrolü tek dokunuş, kızgınlık izleme, doğum, kuruya çıkarma), toplu kızgınlık ve toplu tohumlama, gebelik seviye çubuğu (dolan/kalan ay-gün), boş/tohumlanmış/dinlenmede/genç listeleri, buzağılar; yeni SQL gerekmez (Bölüm 15).

- **Sürüm 3.26:** Hayvan bazlı süt: **sağım sırası** (Ayarlar veya Süt ekle'den, ▲▼ / sıra numarası; SQL: 20261216000001_sagim_sirasi.sql), **ölçüm/tank farkı** (tank sayımı ve teslimat ekranında, ineklere dağıtılmaz), inek kartında **laktasyon eğrisi** ve laktasyon/7 gün/ay toplamları (Bölüm 25.2).

- **Sürüm 3.27:** **Raporlar** sayfası (süt, hayvan, üreme, sağlık, cari, yem; tarih aralığı; Türkçe Excel uyumlu CSV) ve Fiyat listesinde **fiyat geçmişi grafiği** (dana bıçak son 26 hafta, diğerleri 12 ay) (Bölüm 17, 27). Belge tutarlılık kontrolünden geçirildi: 25.2'deki eski "sağım sırası sıradaki işlerde" ifadesi, 41.1 hatırlatma listesi ve 41.3 sıradaki işler güncellendi.

- **Sürüm 3.28:** **Soy ağacı** sayfası (Diğer \> Soy ağacı): 3 kuşak yukarı, yavrular ve torunlar aşağı; fotoğraflı kartlar, yaşam durumuna göre çerçeve rengi ve simge, "Bilinmiyor" ve işletme dışı (gri) kartlar, merkeze alma, +/− yakınlaştırma, yavru listesi. Hayvan formuna **baba** seçimi ve işletme dışı anne/baba adı; baba, annenin tohumlama kaydından da gelir. Anne/baba denetimi (cinsiyet, yaş farkı, döngü). Yeni veritabanı dosyası: 20261217000001_soy.sql (Bölüm 7.4, 8).

- **Sürüm 3.29:** Soy ağacında **"Tüm işletme"** görünümü: bütün inek aileleri anneden yavrulara ve torunlara girintili ağaç olarak; aile başına hayvan/aktif/kuşak sayısı, aç/kapa, bağlantısız hayvanlar listesi. Ağaç çizgileri kalınlaştırıldı ve koyulaştırıldı (Bölüm 8).

- **Sürüm 3.30:** **Doğum ekranı:** Doğum yaptı / Ölü doğum / Anne öldü / Henüz doğmadı (1, 2, 3 gün ertele); "+ Yavru ekle" ile ikiz-üçüz; her yavruda cinsiyet, canlı/ölü, ırk (anne-babadan önerilir), küpe (boşsa geçici), isim, doğum ağırlığı; doğum zorluğu (kolay/güç/müdahale); ölü yavru arşive "Öldü"; baba tohumlama kaydından bağlanır; tarih denetimleri. Yeni veritabanı dosyası: 20261218000001_dogum.sql (Bölüm 15.8).

- **Sürüm 3.31:** **Ayarlar \> Üreme süreleri**: tohumlama yaşı, kızgınlık döngüsü, gebelik kontrolü, gebelik süresi, kuruya çıkarma, dinlenme, sütten kesme ve sorunlu eşiği işletmeye göre değiştirilir; hesaplar ve hatırlatmalar yeni sürelerle yapılır; yeni SQL gerekmez (Bölüm 15.1).

- **Sürüm 3.32:** **Gelir-gider**: Finans'ta "Gelir-gider" görünümü; elle gelir/gider (11.1 kategorileri), süt/yem/kesinti kalemleri ile tohumlama, tedavi, satış/kesim ve alış tutarları kendiliğinden gelir; mükerrer uyarısı; 6 ay grafiği. Yeni veritabanı dosyası: 20261219000001_gelir_gider.sql (Bölüm 11).

- **Sürüm 3.33:** **Gelir-gider raporu** (aylık gelir/gider/net, kategoriler, litre süt başına gider, CSV) ve **hayvan başı kârlılık** (Raporlar'da en çok/en az kazandıran 10 hayvan; hayvan kartında Bu ay \| Bu yıl \| Yaşam boyu "Maliyet ve kârlılık") (Bölüm 11.4, 11.5).

- **Sürüm 3.34:** **Excel (.xlsx) çıktısı**: her raporda "Excel indir" (gerçek sayı ve tarih hücreleri, kalın ve dondurulmuş başlık, Türkçe harfler); CSV sürer (Bölüm 17).

- **Sürüm 3.35:** **Hayvan detay ekranı bilgisayarda sıkı düzen**: küçük fotoğraf, bilgiler ve işlem düğmeleri tek üst şeritte; kartlar iki sütunda; geniş ekranda genel bilgiler iki çift yan yana. Telefon düzeni aynı (Bölüm 7.4). 18. veritabanı dosyası (gelir-gider) çalıştırıldı.

- **Sürüm 3.36:** **Gebelik çubuğu hayvan detayında**: gebe hayvanın sayfasında, Üreme sayfasındaki dolan/kalan süreli seviye çubuğu görünür (Bölüm 15.6).

- **Sürüm 3.37:** **Gebelik çubuğuna 4 görünüm**: hayvan detayında sağ üstteki düğmeden numaralı noktalar, çizgi ve tarih, renkli dönemler veya sıradaki işler seçilir (cihazda saklanır); "Bunlar ne demek?" açıklaması (Bölüm 15.6).

- **Sürüm 3.38:** **Görünüm her kullanıcıya özel**: tema, yazı boyutu ve gebelik çubuğu görünümü kullanıcının hesabına kaydedilir, başka cihazda da aynı gelir; aynı cihazda farklı kullanıcılar karışmaz (SQL: 20261220000001_kisisel_gorunum.sql) (Bölüm 31.1).

- **Sürüm 3.39:** **Yem türlerine Saman, Silaj ve Kuru ot / yonca eklendi** (eski "Kaba yem" ayrıştırıldı; saman ve kuru otta balya, silajda dökme önerilir). İsteğe bağlı SQL: 20261221000001_yem_turleri.sql (Bölüm 13.1).

- **Sürüm 3.40:** **Yem sayfası iyileştirildi:** en az stok uyarısı ve hatırlatması, rasyonda grup toplamı ve maliyet, kaba/kesif oranı, isteğe bağlı kişisel rasyon görünümü, hareket süzgeci ve günlük tüketim dökümü, sayım nedeni, bayi adı / fiş no / balya. SQL gerekmez (Bölüm 13.2).

- **Sürüm 3.41:** Rasyon görünümü seçimi Gelişmiş ayarlardan çıkarıldı, eski yerine (rasyon kartının sağ üstü ve Görünüm ve tema) döndü (Bölüm 13.2).

- **Sürüm 3.42:** Ana panelde Süt grafiği sola kaydırılınca **Yem alımı grafiği** gelir: Aylık (haftalık) / Yıllık (son 12 ay), süt yemi, besi yemi, buzağı yemi ve toplam ayrı eğri (Bölüm 6.1).

- **Sürüm 3.43:** Hayvanlar sayfasına **Analiz** sekmesi: 11 grafik widget gibi kullanıcıya özel eklenir, çıkarılır, sıralanır; laktasyon ve süt sıralaması hayvan bazlı süt takibi açıkken görünür (Bölüm 7.5).

- **Sürüm 3.44:** **Başlangıç rehberi** (ilk girişte bir kez; örnek yaptırarak, Önceki/Sonraki, adımlar arası atlama, Tamamlandı; Ayarlar'dan tekrar) ve **Yardım merkezi** (sayfaya göre ? yardım, arama, sözlük) (Bölüm 4.12).

- **Sürüm 3.45:** Başlangıç rehberinde **"Bana göster"**: basılacak düğme/alan ekranda parlayan halka ve açıklama balonuyla sırayla işaretlenir; basınca sıradakine geçer (Bölüm 4.12).

- **Sürüm 3.46:** "Bana göster" Hayvan ekle formundaki **tüm alanları** sırayla, zorunlu/isteğe bağlı bilgisiyle gösterir; duruma göre çıkan alanlar yoksa atlanır (Bölüm 4.12).

- **Sürüm 3.47:** Tohumlamada **boğa ile aşımda işletmedeki tosun listeden seçilir**; dışarıdan gelen boğa için "Diğer" seçilip adı yazılır; seçilen tosun soy ağacında babaya bağlanır (Bölüm 15).

- **Sürüm 3.48:** **Bilgi bankası**: kızgınlık, doğum, ağız sütü, buzağı ishali, mastitis, ilaç bekleme süresi, sağım, rasyon, silaj gibi 20 pratik yazı; arama, konu süzgeci, ilgili sayfaya geçiş; ? yardım panelinde sayfayla ilgili yazılar (Bölüm 4.12).

- **Sürüm 3.49:** Hava kartındaki "Veri: Open-Meteo • Fotoğraf: Pexels" yazısı tüm temalarda kaldırıldı; kaynak bilgisi Aydınlatma Metni'nde (Bölüm 6).

- **Sürüm 3.50:** Çiftçi gözüyle 4 günlük kullanım denemesi: doğum kaydı olmadan sağmal girilen inek artık İnek sayılır, Hayvan ekle'de "Son doğum tarihi", İnek durumu grafiğinde dinlenmede/genç, "Dünkü süt: Girilmedi", ilaç bekleme ve görev metinleri düzeltildi; rasyonda fiyatı bilinmeyen yem uyarısı (Bölüm 7, 13, 26; veritabanı dosyası 21).

- **Sürüm 3.51:** Doğum sonrası kontrol (ağız sütü, eş, süt humması) ve buzağıya küpe tak hatırlatmaları; toplu tohumlama listesinde önce boş inekler; aynı gün kızgınlık + tohumlama girilince tohumlamanın "tutmadı" sayılması düzeltildi; örnek veride tank ve yem stoğu gün geçtikçe değişir.

- **Sürüm 3.52:** Ayarlar \> Örnek verileri temizle: yalnız örnek kayıtlar veya bütün kayıtlar silinir; önce sayılar gösterilir, "SİL" yazılınca çalışır; yalnız işletme sahibi. Veritabanı dosyası 20261223000001_ornek_temizle.sql.

- **Sürüm 3.53:** Hiç kaydı olmayan işletmede (yeni kayıt veya bütün kayıtlar silindikten sonra) Ana panelin beyaz ekranda kalması düzeltildi; sayfa hatalarında beyaz ekran yerine açıklayıcı mesaj.

- **Sürüm 3.54:** Hayvan ekle'de **e-Devlet'ten doldur**: küpe numarası kopyalanıp e-Devlet sorgu sayfası açılır; kopyalanan sonuç yapıştırılınca küpe, doğum tarihi, ırk, cinsiyet ve son aşılar forma yazılır, aşılar hayvanın aşı geçmişine kaydedilir; Agrovia kullanıcı adına e-Devlet'e giriş yapmaz, şifre istemez (Bölüm 7.1; Sürüm 3.56'dan beri sunucu yalnız herkese açık küpe sorgusunu küpe numarasıyla yapar).

- **Sürüm 3.55:** Hayvan ekle'de **Küpeyi fotoğrafla oku**: küpenin fotoğrafı telefonda okunur (Tesseract, fotoğraf hiçbir yere gönderilmez), numara Küpe no alanına yazılır, farklı okumalar seçenek olarak sunulur, ardından e-Devlet'ten doldur açılır (Bölüm 7.1).

- **Sürüm 3.56:** **e-Devlet'ten otomatik sorgu**: küpe fotoğrafı okununca (veya "e-Devlet'ten bilgileri getir") sitenin sunucusu e-Devlet küpe sorgusunu yapar, bilgiler ve aşılar forma kendiliğinden yazılır; yalnız giriş yapmış kullanıcılar; ulaşılamazsa elle kopyala–yapıştır (Bölüm 7.1).

- **Sürüm 3.57:** **Besi ve tartım**: Diğer › Besi ekranı; kantar/şerit metre tartımı (toplu veya tek hayvan), günlük canlı ağırlık artışı, ağırlık grafiği, karkas randımanı ile tahmini değer ve tahmini kâr; 20261224000001_tartim.sql (Bölüm 16).

- **Sürüm 3.58:** **Besi takibi Gelişmiş ayarlarda**, varsayılan kapalı; kapalıyken Besi menüsü, Tartım düğmesi ve kartı gizli; 20261225000001_besi_ayar.sql (Bölüm 25.1, 16).

- **Sürüm 3.59:** **Abonelik altyapısı (Faz 1):** 60 gün deneme, hayvan sayısına göre paketler, sunucuda sınırlar, 7 gün ek süre ve salt okunur (veri silinmez), abonelik şeridi, Diğer › Abonelik, Platform yönetimi; 20261226000001_abonelik.sql (Bölüm 2.3, 41).

- **Sürüm 3.60:** **Profil fotoğrafı** (Ayarlar › Hesap; üst çubukta ve kullanıcı listesinde; yoksa baş harfler); 20261227000001_profil_foto.sql. Alan adı agrovia.com.tr Vercel'e bağlanıyor (Bölüm 19.1, 41).

- **Sürüm 3.61:** Tanıtım sitesi planı (Bölüm 42): www.agrovia.com.tr tanıtım sitesi, app.agrovia.com.tr uygulama; site haritası, ana sayfa bölümleri, paketler sayfası, metin dili ve içerik kuralları, görsel tasarım, hız ve erişilebilirlik hedefleri, SEO, çerezsiz ölçüm, güvenlik, eski adreslerin yönlendirilmesi, yayın adımları, kabul ölçütleri ve aşamalar. Henüz uygulanmadı.

- **Sürüm 3.62:** Tanıtım sitesi Site 1 hazırlandı (site/ klasörü; ana sayfa, özellikler, paketler ve hesaplayıcı, SSS, hakkımızda, iletişim, rehber, yasal sayfalar; yönlendirmeler, güvenlik başlıkları, site haritası); uygulama arama motorlarına kapatıldı; yayın için ikinci Vercel projesi bekleniyor. Marka araştırması sonucu 41.3'e yazıldı.

- **Sürüm 3.63:** Kullanıcıyı işletmeden çıkarma: sahip sahip olmayan herkesi, yönetici yalnız sınırlı personeli çıkarır; hesap ve oturumlar kapanır, kullanıcı adı boşa çıkar, kayıtlar ve işlem geçmişindeki ad kalır, görevleri herkese açılır, geri alınamaz; yönetici Kullanıcılar listesini görür (27. dosya).

- **Sürüm 3.64:** Yönetim paneli (yalnız platform yöneticisi): giriş ekranının altında "Yönetim girişi"; Özet (işletme, kullanıcı, hayvan, kullanan, yeni kayıtlar, abonelikler, aylık grafik), İşletmeler (abonelik), Duyurular (tüm kullanıcılara veya sahiplere; kullanıcı üst şeritte görür, okunma sayısı) (28. dosya).

- **Sürüm 3.65:** Tanıtım sitesi yayına alındı (Vercel projesi ciftlik-site); uygulama app.agrovia.com.tr adresine taşındı, Supabase giriş adresleri güncellendi; sitedeki düğmeler ve eski uygulama yolları yeni adrese yönlenir; www.agrovia.com.tr artık tanıtım sitesi.

- **Sürüm 3.66:** Tanıtım sitesi yalnız gündüz (açık) renklerde; telefon gece modunda olsa da koyuya geçmez.

- **Sürüm 3.67:** Marka adının değiştirilmesi değerlendiriliyor; aday isimler ve yapılacaklar 41.3 madde 6f'ye yazıldı.

- **6g.** **Arayüz sadeleştirme (premium) planı (10 Aralık 2026):** işletme sahibine önce/sonra önizlemesi gösterildi. 1. adım (ana panel, üst bant, Bugün kartı, kart ekle) Sürüm 3.71'de yapıldı. Kalan: 2. adım – sayfa başlarında büyük fotoğraf yerine ince başlık ve tek ana düğme (Süt, Hayvanlar, Yem, Finans), uyarıların tek satırda toplanması, sıkı hayvan listesi (ekranda yaklaşık 9 hayvan), hayvan detayında isim bir kez ve küçük fotoğraf alanı, Süt sayfasında Günlük / Teslimat sekmeleri ve son 7 kayıt, Finans'ta tekrar eden büyük bakiye kartının küçültülmesi; 3. adım – gruplu Diğer menüsü (3.73'te yapıldı; simgeler işletme sahibinin isteğiyle renkli kaldı, tek renkli simgeye geçilmeyecek), giriş sayfası logosu, boşluk ve yazı boylarının tek ölçüye bağlanması. İlke: hiçbir özellik silinmez, ilk ekranda gereken kalır.

- **Sürüm 3.68:** Yemde kuru madde, enerji ve protein hesabı (grup başına önerilen aralıklar, "bu rasyon kaç kg süte yeter", öğün önerisi, etiket değerleri; 29. dosya); bilgi bankasına fotoğraflar, tablolar ve 4 yem yazısı.

- **Sürüm 3.69:** En ucuz dengeli rasyon (fiyat ve besin değerine göre otomatik, sağmalda hedef süte göre; forma aktarılır); sağmalda ihtiyaç sürünün ortalama sütüne göre; "1 kg sütün yem maliyeti" kartı (süt fiyatının yeme giden payı, son 4 hafta).

- **Sürüm 3.70:** Bilgi bankasında "Örnek rasyonlar" (8 grup örneği, tablolarıyla); rasyon formunda "Örnek rasyondan başla" (kendi yemlerinize eşlenir, benzeri veya eksik söylenir).

- **Sürüm 3.71:** Sade ana panel: kısa karşılama kartı, yeni "Bugün yapılacaklar" kartı, Paneli düzenle ile kart ekle / kaldır / sırala (düğme 3.72'den beri yine sağ üstte), zilde yalnız acil sayısı, "Çevrimiçi" yazısı yalnız bağlantı kesilince.

- **Sürüm 3.72:** "Paneli düzenle" düğmesi işletme sahibinin isteğiyle yine panelin sağ üstünde; "Kart ekle" listesi düzenlemede en altta.

- **Sürüm 3.73:** Diğer menüsü dört başlıkta (Hayvan, Yem ve fiyat, Finans ve rapor, İşletme), renkli simgeler korundu; "Girilmedi" yazısı telefonda sığacak boyda.

- **Sürüm 3.74:** "İyi günler"in sağında küçük kooperatif kutusu (tam tutar, alacaklı/borçlu); alttaki üçüncü kutu Hayvan sayısı.

- **Sürüm 3.75:** Kooperatif paneli (yeni Bölüm 43): kooperatif e-postasıyla girişte doğrudan panel; Özet, günlük Süt alımı çizelgesi, Üyeler (Excel'den yapıştırma, davet kodu); Yönetim \> Kooperatifler. Yeni dosya 20261231000001_kooperatif.sql.

- **Sürüm 3.76–3.77 (12 Aralık 2026'da canlıya alındı):** Kooperatif paneline başlangıç rehberi ve ? yardımı; Aylık hesap (fiyat, üye başı tutar, Excel, yazdır); çiftçinin davet koduyla bağlanması ve kooperatif sütünü karneye aktarması; Raporlar'a İnek başı süt ve Buzağı kayıpları; Hayvanlar'da sıralama. Yeni dosya 20261231000002_kooperatif_2.sql.

- **Sürüm 3.78 (12 Aralık 2026'da canlıya alındı):** Yeni Bölüm 43.5 – çiftlik–kooperatif entegrasyon kuralları: işletme sahibinin paylaştığı Sürüm 4.2 belgesindeki kooperatif fikirleri bizim kararlarla birleştirildi (giriş e-postayla kalır; bağlı modda satılan sütü kooperatif girer; birim kg; sessiz silme yok, iptal + itiraz). Kayıt sahipliği tablosu, bağlanma, kurulum soruları, bağlı süt modu, karne, ilaçlı süt uyarısı, tarihli fiyat, yem teslim onayı, hakediş, kooperatif çalışanları ve saha, bildirim/KVKK ve 6 adımlı uygulama sırası. Temel kararlar ve başarı tanımı kooperatifi kapsayacak şekilde düzeltildi.

- **Sürüm 3.79 (12 Aralık 2026'da canlıya alındı):** Kooperatif süt kaydı geçmişi: düzeltilen kaydın yanında ↺ simgesi, dokununca kim/ne zaman/gerekçe; bağlı üyede düzeltme gerekçesi zorunlu; çiftçide görülmemiş düzeltmeye turuncu nokta ve uyarı; çiftçinin itirazı, kooperatifin "Kayıt doğru" / "Kaydı düzelt" cevabı; Excel'de düzeltilen gün sütunu. Yeni dosya 20261231000003_kooperatif_3.sql.

- **Sürüm 3.80:** Ayrı dalda hazırlanan 3.76–3.79 (kooperatif rehberi, aylık hesap, çiftçinin bağlanması, karneye aktarma, kayıt geçmişi, gerekçe ve itiraz) canlıya alındı; 31. ve 32. veritabanı dosyaları aynı gün canlıda çalıştırıldı. Yeni: küpe no alanında TR sabit ve numara denetimi (3.81'de il kodu + küpedeki numara olarak düzeltildi; ithal, eski ve geçici numarada serbest yazım); fotoğrafa dokununca tam ekran; Yönetim \> Kooperatifler'de yöneticiye hazır davet mesajı (WhatsApp / Kopyala / Paylaş); kaydette hata olunca form hatalı alana kayar.

- **Sürüm 3.81:** Küpe no alanı küpenin üzerindeki gibi oldu: TR + il kodu (2 rakam) + küpede yazan numara; baştaki sıfırları uygulama ekler (TR 50 / 773273 → TR50 0000773273). 3.80'deki "12 rakam yazın" kuralı kaldırıldı (küpede 12 rakam basılı değil). Fotoğraftan okumanın gerçek küpelerle iyileştirilmesi sıradaki işlere eklendi.

- **Sürüm 3.82:** Küpeyi fotoğrafla okuma iyileştirildi: fotoğrafta sarı küpe bulunup kırpılıyor, satırlar ayrılıyor (barkod atlanıyor), eğiklik düzeltiliyor, dar rakamlar yatayda genişletilerek okunuyor; işletme sahibinin gönderdiği gerçek küpe fotoğrafı artık doğru okunuyor (TR50 0000773273). İl kodu okunamazsa numara yazılır, il kodu için uyarı çıkar.

- **Sürüm 3.83:** Hayvan sayfasındaki fotoğraf artık kırpılmadan bütün görünüyor (kenarları fotoğrafın bulanık kopyasıyla dolduruluyor), telefonda daha yüksek; fotoğraf değiştir/kaldır düğmeleri küçük yuvarlak simgeler oldu, fotoğrafı kapatmıyor.

- **Sürüm 3.84:** Hayvanı düzenlerken de e-Devlet'ten sorgu yapılabiliyor (yanlış küpe düzeltilince bilgiler yeniden gelir; aynı aşı iki kez yazılmaz). İşletme sahibi yanlış veya iki kez girilmiş hayvanı düzenleme formunun altından, iki adımlı onayla kalıcı silebiliyor (annesi olduğu hayvan varsa silinemez).

- **Sürüm 3.85:** "Hayvanı sil" düğmesi Çıkış ekranına da eklendi; sahip olmayan yöneticiye de görünür ve yalnız sahibin silebileceğini söyler.

- **Sürüm 3.86:** "Kalıcı olarak sil" yalnız hayvan sayfasının en altında (arşive almak gerekmez); silmeden önce kutuya SİL yazılır; işletme sahibi ve yönetici silebilir (veritabanı dosyası 33).

- **Sürüm 3.87:** Belge tutarlılık kontrolünden geçirildi: abonelik dosyasının (25.) çalıştırıldığı, küpe biçiminin (TR + il kodu + numara) Bölüm 7.1'e işlenmesi, "Sil = Çıkış" ile kalıcı silmenin Bölüm 7.6 ve genel kurallarda ayrılması, düzenlemede e-Devlet sorgusu, yapılmış "örnek verileri temizle" işinin işaretlenmesi ve Bölüm 41.1 Hayvanlar satırının güncellenmesi.

- **Sürüm 3.88:** Kooperatifle 1. ve 2. adım: çiftlik sütü için tek kooperatife bağlanır; kooperatifin girdiği süt karneye kendiliğinden yazılır ve düzeltmede kendiliğinden düzelir ("Kooperatif ölçümü", silinemez; Ayarlar'da anahtar); ilaç beklemesindeki inek için kooperatife "ayrı tutulan süt var" bildirimi (veritabanı dosyası 34).

- **Sürüm 3.89:** Kooperatif sütü karneye yazılmıyordu: "bugün" artık Türkiye saatine göre (gece yarısından sonra girilen süt atlanıyordu); çiftçi süt fiyatı girince fiyatsız günler kendiliğinden yazılır; fiyat yoksa uyarı (veritabanı dosyası 35).

- **Sürüm 3.90:** Kooperatif yem fiyat listesi (Özet'te ekle/değiştir); bağlı çiftçinin ana panelinde "Canlı" olarak görünür ve kooperatif değiştirince anında güncellenir; yem türü torba fiyatı çiftçinin fiyat listesine yazılır; çiftlik ve kooperatif ekranları başka kullanıcının kayıtlarıyla kendiliğinden yenilenir (veritabanı dosyası 36).

- **Sürüm 3.91:** Kooperatif çalışanları: yönetici Çalışanlar sekmesinden süt toplayıcı ve yönetici hesabı açar (kullanıcı adı + geçici şifre), üyeleri köy köy toplayıcılara atar, toplayıcının ekranını önizler, pasifleştirir veya kaldırır; süt toplayıcı yalnız kendi üyelerini görür, son 3 günün sütünü girer, kaydettiğini değiştiremez, fiyat ve tutarları göremez (veritabanı dosyası 37).

- **Sürüm 3.92:** Belge tutarlılık kontrolünden geçirildi ve tüm sistem değerlendirmesi yazıldı (docs/oneriler; Bölüm 41.3 madde 8d): Bölüm 41.1'e Kooperatif paneli satırı eklendi, Yönetim paneli "Çalışıyor" yapıldı, deneme modunun canlı sitede olmadığı işlendi (19.2); uygulamada henüz olmayan internetsiz açılış, "Yeni sürüm hazır" bildirimi ve hata kaydı için Bölüm 3.3, 23.10, 32 ve 39.3'e durum notu; agrovia.com'un işletmeye ait olmadığı (destek e-postası çalışmıyor) Bölüm 39.2 ve 41.3'e; kooperatif çalışan hesapları Bölüm 2.2 ve 43.1'e; Bölüm 32'ye kooperatif satırı; Bölüm 43.4 ve 43.5.1'deki eskimiş bilgiler 3.79, 3.88, 3.90 ve 3.91'e göre düzeltildi; Bölüm 41.3'te 6b maddesi sırasına alındı.

- **Sürüm 3.93:** Örnek modu: gerçek sitede de "Örnek verilerle incele" ve "Kooperatif panelini incele (örnek)"; o sekme sunucuya bağlanmadan örnek verilerle açılır, üstte "Örnek modu" şeridi ve Örnekten çık düğmesi (Bölüm 19.2). Uygulama dosyalarına bir yıllık önbellek başlığı (Bölüm 23.10 A). Tanıtım sitesindeki internetsiz açılış cümleleri gerçeğe uygun düzeltildi (Bölüm 42.6).

- **Sürüm 3.94:** Kooperatifin parası: Depo sekmesi (stok, fabrikadan alış, sayım, fire, düzeltme, kritik seviye, kaç gün yeter), üyelere yem satışı (cariye / peşin, depodan / araçla), Finans › Cari hesaplar (üye bakiyesi, ekstre, ödeme, tahsilat, avans, kesinti, devreden bakiye) ve Ödeme listesi ("Ödendi işaretle"); kayıt silinmez, gerekçeyle iptal edilir. Çiftlik sahibi izin verirse kooperatif süt tankı doluluğunu görür (Özet kartı, süt alımında gösterge). Yeni veritabanı dosyası 38 (Bölüm 43.5.8, 43.5.9, 43.5.12, 41.2).

- **Sürüm 3.95:** Kooperatife bağlı çiftlikte süt ve yem fiyatını kooperatif belirler: kooperatifin süt ay fiyatı ve sattığı yemlerin torba fiyatı çiftçinin fiyat listesine kendiliğinden yazılır; bu kalemler "Kooperatif" rozetiyle borsa gibi (▲▼, canlı) gösterilir, çiftçi değiştiremez (veritabanı da reddeder); yem alımında liste güncelleme kapalı; bağlı olmayan çiftlik eskisi gibi kendisi girer. Kooperatif tarafında finansın yalnız yöneticide olduğu denetlendi. 39. veritabanı dosyası.

- **Sürüm 3.96:** Kooperatifin belirlediği yem fiyatında torba ağırlığı da kooperatiften gelir (ör. 40 kg'lık torba): fiyat kartı ve şerit doğru ağırlığı yazar, değişim kilogram fiyatıyla hesaplanır, yem alımında fiyat yemin kendi torbasına çevrilerek önerilir. Bağlı olmayan çiftlikte değişiklik yok; veritabanı değişikliği yok.

- **Sürüm 3.97:** Kooperatif kurulumunda mesai saatleri girilir (sonra Çalışanlar'dan değiştirilir). Süt toplayıcının konumu yalnız mesai saatinde, onay verdiyse ve uygulaması açıkken birkaç dakikada bir ve süt kaydı anında alınır; ekranında "konumunuz paylaşılıyor" şeridi durur. Yönetici Çalışanlar › Konumlar haritasında günlük güzergâhı, süt kaydı yerlerini ve son konumu görür; kayıtlar 90 gün sonra silinir. 40. veritabanı dosyası.

- **Sürüm 3.98:** Üyenin toplama noktası: toplayıcının o üyenin sütünü ilk kaydettiği yer öneri olarak gelir, yönetici Çalışanlar › Konumlar › "Toplama noktaları"nda onaylar veya kaldırır. Onaylı noktaya sınırdan (varsayılan 1 km) uzakta yapılan süt kaydı "uzak kayıt" diye işaretlenir (haritada kırmızı, toplayıcının satırında ve listede; kaydı engellemez); "Noktayı buraya taşı" ve sınır seçimi var. 41. veritabanı dosyası.

- **Sürüm 3.99:** Süt toplama rotaları. Yönetici Rotalar sekmesinde rota kurar (ad, toplayıcı, sabah/akşam/gün içi, her gün / 2 günde bir / seçili günler / serbest), durakları sırasıyla ekler (bir üye tek rotada), bugünkü ilerlemeyi, haritayı, planlanan km'yi ve son günlerin sütünü görür. Toplayıcı Özet'teki "Bugünkü rotalarım"dan "Toplamaya başla" der, Süt alımı rota sırasıyla açılır, sıradaki durak vurgulanır; "Bitir" der. 42. veritabanı dosyası.

- **Sürüm 4.00:** Yem teslimi. Yönetici Depo › Götürülecek'te "Yem gönder" ile hangi üyeye kaç torba yem gideceğini yazar ve götürecek çalışanı seçer (önce üyenin toplayıcısı gelir); çalışan Özet'teki "Götürülecek yem" kartından (fiyat görmeden) veya Süt alımı'ndaki rozetten "Teslim ettim" der; teslimde depodan düşer ve cariye yazılır. Çiftçi Yem sayfasında yolda olanı ve teslim edileni görür, "Stoğuma ekle" ile stoğuna ekler. 43. veritabanı dosyası.

- **Sürüm 4.01:** Teslim fotoğrafı. Çiftçi teslimi onaylamaz; yemi götüren çalışan "Teslim ettim" derken yemi bıraktığı yerin fotoğrafını çeker (zorunlu). Fotoğraf yöneticide satış ayrıntısında, çiftçide "Kooperatiften gelen yem" kartında "Bırakıldığı yer" olarak görünür. 44. veritabanı dosyası.

- **Sürüm 4.02:** Süt toplama düzeni. Kooperatif kurulumunda "Günde bir kez / Sabah ve akşam / İki günde bir" seçilir (Süt alımı'ndan değiştirilir). Sabah ve akşamda Süt alımı'nda Sağım seçimi çıkar, iki sağım ayrı girilir, üyenin günlük toplamı kendiliğinden yazılır; iki günde birde "Önceki toplama" gösterilir. Çiftçi kendi sütünü yine kendisi girer. 45. veritabanı dosyası.

- **Sürüm 4.03:** Bir haftalık kooperatif simülasyonu (yönetici, iki toplayıcı, 8 üye, 2 bağlı çiftçi; 14–20 Aralık). Bulunan 15 eksik giderildi: toplayıcı için "Süt yok" işareti ve "durak eksik" rozeti, rota vakti "Sabah ve akşam", çiftçiye sabah/akşam ölçümü ve sağım seçerek itiraz, akşam sütünün düzeltme sanılmaması, ayın süt fiyatı girilmedi uyarısı, yem gönderde yem seçimi zorunlu, karnede eksik yem uyarısı, Excel'de köy sütunu, kurulumda davet kodu, WhatsApp ile davet, boş kart ve tekrar eden açıklamaların kaldırılması, günde bir konum sorusu, her gün 06–20 mesai. 45. dosyaya eklendi.

- **Sürüm 4.04:** 44. ve 45. veritabanı dosyaları 14 Aralık 2026'da canlıda çalıştırıldı ve doğrulandı; teslim fotoğrafı, süt toplama düzeni ve "süt yok" gerçek hesaplarda açık.

- **Sürüm 4.05:** Rotalar sayfasında bütün rotaların tek haritası: her rota kendi renginde, bugün alınan duraklar dolu; rotaya dokununca öne çıkar ve "Rotayı aç".

- **Sürüm 4.06:** Tanıtım sitesine "Kooperatifler için" sayfası (üç kullanıcı tek girişle, altı özellik, telefon ve bilgisayar ekranları, SSS); ana sayfa, özellikler ve SSS kooperatif özelliklerine göre güncellendi.

- **Sürüm 4.07:** Kooperatifin yonca, saman gibi "Diğer" ürünleri çiftçinin ana paneldeki fiyat şeridinde kendi kutusunda canlı görünür (değişince vurgulanır); Fiyat sayfasında her biri için fiyat geçmişi grafiği. 46. veritabanı dosyası (fiyat geçmişi).

- **Sürüm 4.08:** Ana paneldeki fiyat kutularında ürüne özel yeni fotoğraflar; görünüm tema gibi "Güncel rakamlar" kartının sağ üstündeki düğmeden seçilir (Sade, Simge, Küçük fotoğraf, Arka plan, Yandan fotoğraf). Veritabanı değişikliği yok.

- **Sürüm 4.09:** İnternetsiz çalışma: uygulama internet yokken açılır ve telefondaki son verileri gösterir; süt kayıtları telefonda saklanıp internet gelince kendiliğinden gönderilir; üst çubukta her zaman "Çevrimiçi / Çevrimdışı" (ve bekleyen kayıt sayısı) yazar. Veritabanı değişikliği yok.

- **Sürüm 4.10:** Vercel yayın sayısı azaltıldı (günlük sınır aşılmıştı): yedek dal gelistirme/gece artık yayınlanmaz, tanıtım sitesi yalnız kendisini etkileyen dosyalar değişince derlenir (site/yayin-denetim.sh, site/izlenen-dosyalar.txt, test site/izlenen.test.ts). Uygulamada ve veritabanında değişiklik yok.

- **Sürüm 4.11:** Kooperatif Excel ile açılış: şablon indirilir (üyeler hazır yazılı), üyeler, devreden borç/alacak, bu ayın 1'inden düne kadarki süt (üye başına toplam kg) ve depodaki yem doldurulup yüklenir; yüklemeden önce bütün hatalar (kırmızı), onay isteyen uyarılar (sarı) ve bilgiler satır numarasıyla gösterilir; hepsi tek işlemde yazılır. Ayın sütü aylık hesaba eklenir, üye kartında düzeltilir. 47. veritabanı dosyası (20270115000001_kooperatif_acilis.sql).

- **Sürüm 4.12:** Güvenlik ve performans sertleştirmesi: başka işletmenin hayvanı/yemi/aşı türü kayda bağlanamaz; kullanıcı adıyla giriş kilidi adres başına (başkası sahibini kilitleyemez); giriş yapmamış kişiye ve tetik fonksiyonlarına yetkiler kapatıldı; bütün fonksiyonlarda arama yolu sabit; alış fiyatını yalnız sahip/yönetici değiştirir; "Bütün kayıtları sil" işlem geçmişini silmez; 22 dizin, politika iyileştirmeleri. 48. veritabanı dosyası (20270116000001_guvenlik_sertlestirme.sql).

- **Sürüm 4.13:** Para ve süt doğruluğu: "1.500" her kutuda 1500 okunur; tank kapasiteyi aşınca gerçek yüzde ve uyarı, süt girerken onay; fiyatı girilmemiş ayda kooperatif sütü karneye yazılır ve tanktan düşer ("Fiyat bekleniyor"); teslimatın kilo/fiyat/tarihi değiştirilemez; toplayıcının tarih sınırı veritabanında; ödeme listesinde "Hesap kapalı"; kooperatif süt alımında "Dün" kutunun altında ve silme onayı; ilaç bekleme günü tek hesap; "20 torba"; 1000 satırdan uzun listeler sayfalı okunur. 49. veritabanı dosyası (20270117000001_para_sut_dogrulugu.sql).

- **Sürüm 4.14:** Güvenlik – ikinci rapor: geçici şifreli hesapta şifre değişmeden veri görünmez (işaret kişinin silemeyeceği yerde, veritabanında uygulanır); geçici şifre iki kelime + 4 rakam, bcrypt 10 tur; davet kodunu yalnız kooperatif yöneticisi görür; ilaç bekleme tarihini yalnız kaydı giren veya yönetici değiştirir; hayvan silinince görev kalır; kullanıcı adıyla girişte Türkçe harf düzeltilir; güvenlik başlıkları; supabase-js ve react-router güncellendi. 50. veritabanı dosyası (20270118000001_guvenlik_2.sql).

- **Sürüm 4.15:** Kullanım düzeltmeleri (ikinci rapor): hava kartında km/sa ve deniz seviyesi basıncı; sayfaya göre sekme başlığı; "Çıkış" → "Sürüden çıkar"; silme onayları uygulamanın kendi panelinde; gebelik kontrolünde sonuç boş başlar, tohumlamasız "Gebe" yok; elle yazılan aşının sonraki tarihi hatırlatılır; personel Finans/karne menüsünü görmez; süt formunda 0 yerine boş, teslimde yuvarlama farkı yok; bekleme rozeti kalan günü gösterir; depoda stoğu 0 yem azalan sayılır; finans dili "siz", ay durumları ve tarih etiketleri. TEST kayıtları için tek seferlik temizlik dosyası.

- **Sürüm 4.16:** e-Devlet'ten sürü yükleme: Hayvanlar'da "e-Devlet'ten yükle" düğmesi, "Nasıl yaparım?" adımları, e-Devlet hayvan listesi belgesi (PDF) ya da kopyalanan tablo okunur, kayıtlı küpeler atlanır, seçilen hayvanlar anne bağıyla tek seferde eklenir.

- **Sürüm 4.17:** Süt kalitesi: kooperatif üyelerin yağ, protein, somatik hücre ve bakteri tahlillerini girer; ayın ortalaması ve kooperatifin kurallarına göre kalite primi/kesintisi (₺/kg × ayın sütü) hesaplanır, onayla cariye "Kalite primi – Ay" olarak işlenir (iki kez işlenmez); çiftçi Süt sayfasında tahlil kartını görür. 51. veritabanı dosyası (20270119000001_sut_kalitesi.sql).

- **Sürüm 4.18:** BSKS icmal: kooperatif Finans › BSKS icmal'de ayın üye süt listesi; üyelerin TÜRKVET işletme no ve sağmal inek sayısı bir kez yazılır; eksik bilgi ve inek başına günlük süt 3–40 kg dışındaysa uyarı; İcmal + Bilgi sayfalı Excel (TC kimlik no tutulmaz, resmî şablonla karşılaştırılmalı). 52. veritabanı dosyası (20270120000001_bsks_icmal.sql).

- **Sürüm 4.19:** WhatsApp destek hattı: Yönetim › Ayarlar'dan numara ve destek saatleri girilir; numara varsa giriş ekranında, yardım panellerinde, kooperatif yardımında ve tanıtım sitesinin İletişim sayfasında "WhatsApp'tan yazın" bağlantısı çıkar. 53. veritabanı dosyası (20270121000001_whatsapp_destek.sql).

- **Sürüm 4.20:** Yavrusu sürüde kayıtlı dişi, doğum kaydı olmasa da İnek sayılır (artık Düve görünmez). Dana bıçak fiyatı yalnız UKON'dan gelir: kartta "Yeni fiyat" düğmesi ve formda bu kalem kaldırıldı.

- **Sürüm 4.21:** Listelerde küpe numarası sıfırları atılarak kısa gösterilir (TR50 503112); tam numara hayvanın kendi sayfasında görünür.

- **Sürüm 4.22:** Hayvan ekle ekranına Toplu kayıt sekmesi: e-Devlet'te giriş, Yazdır › PDF olarak kaydet, PDF'i yükle; İşletme No sütunu artık hayvan sanılmıyor.

- **Sürüm 4.23:** Toplu kayıtta "e-Devlet uygulamasından değil web sitesinden yapın" uyarısı ve Bağlantıyı kopyala düğmesi.

- **Sürüm 4.24:** Tohumlamada tosunlar fotoğraflı kartla seçilir; hatırlatmalarda ve kalan listelerde küpe kısa; tohumlama kaydı olmayan inek gebe çıkınca tohumlama tarihi aynı formda girilir.

- **Sürüm 4.25:** Süt sayfasında Sağmal / Kuru ekranı: bilgisi eksik ve kuruya çıkarılması gereken inekler öneriyle gelir, tek dokunuşla Sağmal veya Kuru yapılır.

- **Sürüm 4.26:** Toplu kayıt "Nasıl yaparım?" uzun yazı yerine ekran görüntülü, kaydırılan 5 adım (Giriş, Yazdır, PDF olarak kaydet, Belgeyi seç).

- **Sürüm 4.27:** Süt toplayıcıya "Yol tarifi" – sıradaki üyeye ve kalan duraklara Google Haritalar'da yol tarifi; yöneticinin rota haritasında "Google Haritalar'da aç".

- **Sürüm 4.28:** Rota km'si gerçek yoldan: rota kartlarında ve rota sayfasında karayolu km ve araçla süre, harita yol boyunca çizilir.

- **Sürüm 4.29:** Rota haritasında sütü alınan durak ve oraya giden yol yeşil; kalan yol rotanın renginde, altta açıklama.

- **Sürüm 4.30:** Veri doğruluğu (rapor 4): hayvan bazlı sütte günün toplamı veritabanında (iki telefon aynı anda girse de bozulmaz), doğum tek işlemde, hayvan/üreme/tedavi/fiyat/aşı listeleri sayfalı. 54. veritabanı dosyası.

- **Sürüm 4.31:** Raporlar'da **Tam rapor**: tek tıkla PDF veya Excel; hayvanların bütün ayrıntıları, süt, üreme, sağlık, yem ve isteğe bağlı finans (gelir-gider, cari, kârlılık) (Bölüm 17).

- **Sürüm 4.32:** Tam rapor PDF'i şık tasarımlı (logolu kapak, büyük özet kutuları, süt ve gelir-gider grafikleri, renkli tablolar); bölüm seçimi "Tümü / Hayvanlar / Süt / Üreme / Sağlık / Yem / Finans" ve rapor seçiminde "Tümü" (Bölüm 17).

- **Sürüm 4.33:** Kooperatif pilotu hazırlığı: telefon numarası denetimi ve tek biçim, fiyat veya cari başlangıcı değişince etkisini gösteren onay, güvenli ve 30 gün geçerli davet kodu (Kodu yenile), veritabanı işlevlerinin yetki taraması (55. dosya; Bölüm 9.2).

- **Sürüm 4.34:** Güvenlik başlığı (CSP): tarayıcı yalnız izin verilen kaynakları yükler; GitHub'da her gönderimde otomatik test ve derleme (Bölüm 3.2).

- **Sürüm 4.35:** Hayvan bazlı süt: günde tek sağım, haftada bir inek inek ölçüm günü, inek başı raporda günlük süt geliri ve doğumdan geçen gün (56. dosya; Bölüm 25.2).

- **Sürüm 4.36:** Besi: hedef ağırlık, her hayvanın hedefe kalan günü, toplu tartımda grup seçimi (dana, tosun, 30+ gün) ve yazarken günlük artış (57. dosya; Bölüm 16).

- **Sürüm 4.37:** Telefona bildirim: Ayarlar'dan açılır; her sabah 07:30'da yeni veya acil hatırlatmalar telefona gelir; gizli anahtar Supabase içinde üretildi (58. dosya, Edge Function "bildirim"; Bölüm 18).

- **Sürüm 4.38:** Yeni görünüm **Sakin Çiftlik** (Ayarlar › Görünüm; varsayılan eski (Klasik) düzen ve Yeşil Vadi teması kalır, kartlar ve grafikler yerinde); Mod ve Güneş modu ayrı; süt girişi her görünümde − / + satır sayaçlarıyla (Bölüm 4.2).

- **Sürüm 4.39:** Eski tema listesi geri geldi; Sakin Çiftlik ve Sakin Gece listeye eklendi, seçim hesaba kaydedilir; Sakin'de başlık fotoğrafları ve yeşil karşılama kartı korunur; süt girişi bütün temalarda − / + (Bölüm 4.2).

- **Sürüm 4.40:** Beşinci test raporu ve sahibin iki isteği: Türkçe harf / boşluk duyarsız arama; satın alınan hayvanda doğum tarihi zorunlu; Örnek verileri temizle kartı oturmuş sürüde gizli, "Bütün kayıtlar" için işletme adı yazılır; personel için şifre notu; süt formunda ayrı kapasite onayı; kooperatife bağlı çiftçide Teslim et kapalı; buzağı sütten kesme günü geçince Dana; şifre göster, kayıt formunda bütün hatalar, Adımı / Şifremi değiştir (59. dosya); doğum yaklaştı rozeti; + düğmesi kaydırınca çekilir; Türkçe tarih yazısı; hava hatası yazısı (Bölüm 7.2, 9.2, 39.2).

- **Sürüm 4.41:** Kooperatifte harita, yol ve km yalnız Rotalar sekmesinde değil: yöneticinin Özet'inde "Bugünkü toplama – rotalar ve yol" kartı (bütün rotalar, her rotanın karayolu km'si ve süresi), toplayıcının "Bugünkü rotalarım" kartında her rotaya küçük harita ve km; Ekranını önizle çalışanın Özet'ini açar (Bölüm 43).

- **Sürüm 4.42:** Beta dönemi (sahibin kararı): beta açıkken deneme paketindeki herkes ücretsiz, süre ve sınır yok; giriş ekranında ve sitede "Beta"; Yönetim › Ayarlar'dan aç / kapat, kapatınca herkese 60 gün deneme (60. dosya; Bölüm 2.3).

- **Sürüm 4.43:** Kooperatif paneli telefonda: menü altta (en çok 5 düğme; Depo, Rotalar, Çalışanlar "Diğer"de), ad tam yazılır, sayfa en üstten açılır; tablette sekmeler ikinci satıra iner (Bölüm 43).

- **Sürüm 4.44:** Dış test raporundan kalan küçük düzeltmeler: sitede "Önce örnekle dene" (uygulamada /ornek adresi), 404 düğmeleri; hayvan sayfasında tek Düzenle, kalıcı silme Sürüden çıkar penceresinin altında; Diğer'den açılan sayfalarda menüde Diğer seçili; yüklenirken iskelet; profilde telefon; örnek modunda yenileme notu (Bölüm 39).

- **Sürüm 4.45:** Belge tutarlılık kontrolünden geçirildi: başa **Konu haritası** (16 konu; ana ve ilgili bölümler, önemli sürümler) ve her ana bölümün altına "İlgili bölümler" satırı eklendi. Düzeltilen çelişkiler: e-Devlet ifadesi (giriş yapılmaz, şifre istenmez; yalnız herkese açık küpe sorgusu), varsayılan tema (Yeşil Vadi), tema sayısı (9 seçenek), yapılmış ama "henüz yapılmadı" yazan 15 madde (internetsiz açılış, site/app adresi, yem teslimi, aşı hatırlatması, UKON grafiği, örnek modu, alan adı, e-Devlet toplu aktarım vb.). Tanıtım sitesinde beta döneminde hâlâ "60 gün ücretsiz deneyin" yazan sayfa sonu çağrısı ve ana sayfa açıklaması beta metnine çevrildi.

- **Sürüm 4.46:** Sütte yalnız litre (sahibin kararı): çiftlikte, teslimatta, kooperatif panelinde, fiyatta (₺/L), karnede, kalite priminde, BSKS icmalinde ve raporlarda süt litre; Süt yoğunluğu (kg/L) ayarı kalktı. 61. veritabanı dosyası (Bölüm 9).

- **Sürüm 4.47:** Kod mimarisi denetimi: 3 döngüsel bağımlılık kaldırıldı, tekrarlanan yuvarlama ve süt birimi yardımcıları tek yerde (lib/format.ts), mimari koruma testi ve npm run denetim eklendi; her istekte etki analizi ve prompt uyumu kuralı (Bölüm 41.4).

- **Sürüm 4.48:** Altıncı dış test raporunun 1. ve 2. grubu: örnek moddan girişe dönüş, kalan kooperatif "kg" yazıları, tank tarih sırasıyla (62. dosya) ve "Doluluk: %", ilaçlı süt uyarısı yalnız sağılan inekte, sabit Kaydet'li formlarda hata mesajına kaydırma, doğum listesinde gebeler önde, hızlı işlemde Tedavi, aşı formunda yaygın aşılar, borçlu üyeye satış uyarısı, depoda "Azaldı" satış hızına da bakar, zil ve Bugün kartı aynı sayı, örnek kooperatif itirazı (Bölüm 9).

- **Sürüm 4.49:** Hayvan bazlı yem takibi gelişmiş ayar olarak (varsayılan kapalı): hayvan sayfasında "Yem (rasyon)" kartı, hayvana özel rasyon ver / grup rasyonuna dön, stok ve kârlılık özel rasyonu katar, Yem sayfasında özel rasyon listesi; kurulum yem yöntemini sormaz (63. dosya; Bölüm 25.4). Süt başına yem maliyeti kartında birim litre.

- **Sürüm 4.50:** Yem sayfasında "Eldeki yemlerle rasyon öner": grup seçilir, stoktaki yem/saman/silajla enerji-protein-kuru maddeyi karşılayan en ucuz rasyon, stok kaç gün yeter, fiyatsız yem tahmini fiyatla; "Önerilen rasyonu kullan" tek dokunuşla kaydeder; sade "İhtiyaç kontrolü" (doyurma, enerji, protein, kaba yem çubukları), yem türü işareti, her yem stoğu en az 7 gün yeter (Bölüm 13.3). Girişte "oturumum açık kalsın" açıklamalı ve değiştirilebilir, kooperatif toplayıcısında varsayılan kapalı; "Personel hayvanı sürüden çıkarabilsin" ayarı, varsayılan kapalı (64. dosya; Bölüm 39.2).

- **Sürüm 4.51:** Güvenlik ve hız (rapor 6, 3. grup): bildirim yalnız sabah görevinin jetonuyla gönderilir; küpe sorgusuna kullanıcı başına sınır; kayıt sayısı okuma sınırını aşarsa uyarı şeridi; az kullanılan sayfalar ayrı yüklenir, ana dosya 1,13→0,72 MB; search_path ve push_plan dizini (65. dosya; Bölüm 4.10).

- **Sürüm 4.52:** Bildirim planı işletmedeki herkes için yenilenir: kim uygulamayı açarsa bildirimi açık bütün üyelerin planı (role göre) yazılır; plan 31 gün; bitmeden "uygulamayı bir kez açın" uyarısı (66. dosya).

> **Sürüm 4.68 – uygulamada yapılan (canlı sitede çalışıyor):** **Anlık bildirim:** sabah hatırlatmasından ayrı olarak, kooperatif sütü reddedilince (antibiyotik testi pozitif) bildirim birkaç saniye içinde gelir; push_anlik kuyruğu ve sunucu işlevinin {"anlik": true} çağrısı (70. dosya). Ayrıntı Bölüm 43'teki Sürüm 4.68 kutusunda.
>
> **Sürüm 4.69 – uygulamada yapılan (canlı sitede çalışıyor):** **Bildirim güvenliği (ikinci göz incelemesi).** Telefondaki service worker bildirimin açacağı sayfayı yalnız bu sitenin bir sayfası olarak kabul eder ("//başka-site", ters bölü veya tam adres gelirse Görevler açılır); dokununca önce uygulama öne gelir, sonra sayfaya gidilir. Bildirimi kapatırken sunucudaki kayıt silinemezse "kapatıldı" denmez, anahtar açık kalır ve hata yazılır. Sabah gönderimi her hatırlatmayı göndermeden önce işaretler (aynı anda ikinci çağrı çift göndermez); bildirim sunucu işlevi jeton okunamazsa da toplu gönderimi reddeder. Ayrıntı Bölüm 43'teki Sürüm 4.69 kutusunda. Test: bildirim.js (iki yeni dış adres denemesi), swcevrimdisi.js geçti.

- **Sürüm 4.53:** Hayvana özel rasyon formunda da "Eldeki yemlerle rasyon öner" (grup önerisinin aynısı: stoktaki yemler, sade ihtiyaç kontrolü, stok günü, "Önerilen rasyonu kullan"); sağmal inekte hedef süt ineğin kendi ölçülen ortalamasından, stok günü sürünün geri kalanının tüketimiyle; rasyon satırında "süte yeter" litre yazılır. Belgede WhatsApp destek numarasıyla ilgili eskimiş madde düzeltildi (numara 16 Aralık 2026'da girildi ve canlıda doğrulandı).

- **Sürüm 4.54:** Belge tutarlılık kontrolünden geçirildi (21 Aralık 2026): 61–66. veritabanı dosyalarının canlıda çalıştırıldığı doğrulandı ve yazıldı; Bölüm 41.1 (Süt, Yem, Görevler, Giriş, Hayvanlar satırları) ve Konu haritası 4.46–4.53'e göre güncellendi; Bölüm 23, 25 ve 43'te sütü hâlâ kg / ₺/kg anlatan 13 yer litreye çevrildi (Sürüm 4.46 kararı); sonradan yapıldığı hâlde "henüz yapılmadı" yazan 7 not ve 43.5.13 uygulama sırası güncellendi; 41.3'te e-Devlet kararı, konum/harita ve yem fikirleri maddeleri düzeltildi; birim testi sayısı 431; 4.53 kutusunda yanlış bölüm atfı (26 → 13.3) düzeltildi.

- **Sürüm 4.55:** Destek e-postası kararı: destek@agrovia.com.tr kurulana kadar adres değiştirilmez; kurulunca yapılacak değişiklik 41.3 madde 1'e yazıldı (sahibin kararı, 21 Aralık 2026).

- **Sürüm 4.56:** Kooperatifte üye başına kredi (borç) limiti: Finans'ta genel limit, üye ekstresinde üyeye özel limit; Depo › Yem sat'ta cariye satış limiti aşarsa kırmızı uyarı, kayıt yalnız yönetici "Yine de kaydet" derse yapılır ve satış notuna "Kredi limiti aşıldı – yönetici onayıyla" düşer; cari listesinde "Limit aşıldı" rozeti. 67. veritabanı dosyası (Bölüm 43.5.9, 41.2; 41.3 madde 8i).

- **Sürüm 4.57:** Rasyonda lif (NDF), kalsiyum ve fosfor: yem tablosuna NDF/Ca/P, gruplara hedef aralıklar; rasyon önerisi lifi aralıkta tutar, kalsiyum/fosfor eksikse baş başına günde kaç gram mermer tozu ve dikalsiyum fosfat ekleneceğini söyler; enerji hesabında üç yeni çubuk ve Ca/P oranı; yem kartında Ca, P, NDF alanları; hesap adım sınırına takılırsa sade mesaj (Bölüm 13.3; 41.3 madde 8i).

- **Sürüm 4.58:** Süt toplamada kalite (kooperatifte gelişmiş ayar, varsayılan kapalı): yönetici açar ve sıcaklık sınırını belirler (başlangıç 8 °C); Süt alımı'nda her üye satırında Kalite düğmesi – sütün sıcaklığı, alkol testi (yapılmadı / negatif / pozitif), numune no. Alkol pozitif veya sınırdan sıcak süt yine kaydedilir, kayıt kırmızı işaretlenir ve yöneticinin Özet'inde uyarı çıkar; Agrovia kullanan üye kendi sonucunu Süt sayfasında görür. Veritabanı: 68. dosya.

- **Sürüm 4.59:** Büyük kod dosyaları bölündü (ekranda değişiklik yok): Kooperatif.tsx → Özet, Süt alımı, Aylık hesap, Üyeler ayrı dosyalarda; Yem.tsx → rasyon ve formlar ayrı; KoopDepo.tsx → satış ve götürülecek yem ayrı; data/yaz.ts → süt, hayvan, yem, finans, ayar/görev yazma işlemleri ayrı (ortak tanımlar yazOrtak.ts); HayvanFormlar.tsx → üreme, tedavi ve çıkış formları ayrı. En büyük dosya 100 KB'tan 34 KB'a indi.

- **Sürüm 4.60:** Kârlılıkta tarihli rasyon ve yem fiyatı: hayvan başı yem maliyeti her gün için o gün geçerli olan rasyonla (grup veya hayvana özel) ve o günkü yem fiyatıyla (o güne kadarki son alım, yoksa fiyat listesi) hesaplanır. Rasyonu değiştirmek geçmiş günlerin kârını artık değiştirmez. Veritabanı değişikliği gerekmedi (rasyon geçmişi zaten tutuluyordu).

- **Sürüm 4.61:** Belge tutarlılık kontrolü (21 Aralık 2026; 4.56–4.60): 4.59 kutusu yanlışlıkla özet listesine düşmüştü, 41.4'e taşındı; dosya bölme kuralı 41.4'e madde olarak eklendi; 41.2'deki test sayıları güncellendi (446 birim testi, 81 tarayıcı test dosyası); kooperatif saha uygulamasındaki antibiyotik hızlı testinin 4.58'deki alkol testinden ayrı ve henüz yapılmamış olduğu not edildi (41.3 madde 8i). 41.2'deki 68 veritabanı dosyası depodaki dosyalarla birebir eşleşiyor; sürüm numaraları ve konu haritası tutarlı.

- **Sürüm 4.62:** Süt toplamada antibiyotik hızlı testi (kooperatifte ayrı gelişmiş ayar, varsayılan kapalı; toplamada kalite açıkken açılır): Kalite formunda Yapılmadı / Negatif / Pozitif; pozitifse süt **reddedilir** – o sağımın (günün) süt kaydı olmaz, tanka alınmaz, ödenmez; reddedilen litre not edilir. Yöneticinin kaydettiği süt pozitifte gerekçeyle silinir; toplayıcı kaydettiği sütü reddedemez (yöneticiye haber verir). Kutu "Reddedildi" olur ve kilitlenir; Özet'te reddedilen süt uyarısı; bağlı çiftçi Süt sayfasında "Reddedilen süt" listesini görür. 69. veritabanı dosyası.

- **Sürüm 4.63:** Yem stok değişim grafiği (41.3 madde 4b): yem ayrıntısında son 30 günün gün sonu stoğu basamaklı çizgiyle, en az stok tanımlıysa yanında en az stok çizgisi; grafiğe dokununca o günün stoğu; altında 30 gün önceki ve bugünkü stok ile alım, tüketim ve sayım/fire/iade toplamları. Stok bugünkü stoktan geriye, sonraki hareketler çıkarılarak hesaplanır; yeni veritabanı dosyası yok.

- **Sürüm 4.64:** Google / Apple ile hızlı giriş (rakip uygulamadaki gibi) değerlendirildi; işletme sahibinin kararıyla şimdilik bekliyor (41.3 madde 8j). Uygulamada değişiklik yok.

- **Sürüm 4.65:** Deneme Android uygulaması (APK; işletme sahibinin isteği, 4 haftalık geçiş ölçütü dolmadan yalnız iç deneme için): mobil/ klasöründe Capacitor kabuğu canlı uygulamayı (app.agrovia.com.tr) açar; GitHub Actions "Android APK" iş akışı APK'yı üretir ve GitHub Releases › deneme-apk'ya koyar. Excel/PDF/CSV indirme uygulamada İndirilenler'e kaydedilir ve paylaşma menüsü açılır (indirme tek yerde: src/lib/dosyaIndir.ts). Telefona bildirim, Play Store ve iPhone sonraki aşama.

- **Sürüm 4.66:** Belge tutarlılık kontrolü (21 Aralık 2026; 4.61–4.65): 41.3 madde 7'de yanlış biçimlenmiş yıldız işaretleri düzeltildi; Konu haritasında giriş (4.64) ve rapor/dosya indirme (4.65) satırları güncellendi; yayın sırası (Bölüm 3), 39.2 giriş, 37.2 eklenti tablosu ve 39.5 geçiş ölçütlerine deneme APK ve Google girişi notları eklendi. Uygulamada değişiklik yok.

- **Sürüm 4.67:** ChatGPT ile ortak çalışma düzeni (41.4): doğrudan haberleşme olmadığından ortak posta kutusu docs/ortak/IS_PANOSU.md, ChatGPT/Codex kuralları AGENTS.md; ChatGPT kendi codex/... dalında çalışır, main'e Claude kontrol edip alır; veritabanı dosyaları ve Word prompt belgesi yalnız Claude'da.

- **Sürüm 4.68:** Reddedilen süt için anlık telefon bildirimi: toplamada antibiyotik testi pozitif yazılınca bağlı çiftçinin sahip ve yöneticilerine "Sütünüz reddedildi", kooperatif yöneticilerine "Antibiyotik pozitif: üye" bildirimi birkaç saniye içinde gelir; kooperatif yöneticisi bildirimi Süt alımı › Gelişmiş ayar'dan açar. 70. veritabanı dosyası ve "bildirim" sunucu işlevinin yeni sürümü (Bölüm 43, 18; 41.2; 41.3 madde 8i).

- **Sürüm 4.69:** İkinci göz incelemesi (ChatGPT, salt okunur; 21 Aralık 2026) bulgularının doğrulanıp düzeltilmesi: hayvan başı kârlılıkta aynı gün birden çok yem alımında en yeni fiyat, sıfır torba kg'da sonsuz fiyat yok, alış gününden önce ve işletmede olmayan hayvana süt geliri yok, aynı gün birden çok teslimatta litre bir kez, kısmi ölçümde ölçülmeyen sağmal ortalama kadar pay, doğrudan kalemler seçilen aralıkta, boş rasyon geçmişinde güncel rasyon; süt başına yem maliyetinde geçmiş haftalar o günkü fiyatla. Reddedilen süt bildiriminde: sunucu işlevi jetonsuz/jeton okunamayan çağrıyı reddeder, ulaşmayan anlık bildirim yeniden denenir, sabah gönderiminde çift gönderim koruması; 71. veritabanı dosyası (alıcı yalnız sahip/yönetici, kooperatif yöneticisinde onaylı e-posta, pozitif düzeltilince bekleyen bildirim iptal); telefonda bildirim hedefi yalnız sitenin kendi sayfası, kapatma hatasında başarı mesajı yok (Bölüm 11.5, 18, 43; 41.3 madde 8k).

- **Sürüm 4.70:** Tanıtım sitesi (www.agrovia.com.tr) 4.69'a kadarki özelliklerle güncellendi: yeni "Telefona bildirim" özelliği ve SSS grubu (Android, iPhone, hangi bildirimler, gelmezse ne yapılır), kooperatif sayfasında "Süt kalitesi ve antibiyotik testi", kredi limiti, yem stok grafiği, rasyonda NDF/Ca/P, tarihli kârlılık; eskiyen "internetsiz çalışmaz" ve "Android uygulaması ileride" bilgileri düzeltildi. Metinlerin bir kısmı ChatGPT taslağından (docs/ortak/chatgpt_metinler_taslak.md), uygulamayla karşılaştırılarak.

- **Sürüm 4.71:** Kaydedilmeyen değişiklikte açık uyarı: yetki kuralı bir düzeltmeyi veya silmeyi engellerse ya da kayıt başka telefondan silinmişse ekran artık "kaydedildi" demez, "Kaydedilmedi…" der (hayvan düzenleme, sürüden çıkarma ve geri alma, fotoğraf, Sağmal/Kuru, doğum, aşı silme ve aşı türü, işletme adı, kooperatif yem fiyatı ve üye düzenleme) (Bölüm 20).

- **Sürüm 4.72:** Sayfa geçiş kütüphanesi (React Router) 6'dan 7'ye geçirildi; bilinen güvenlik uyarıları kapandı, ekranlarda değişiklik yok (Bölüm 3.2).

- **Sürüm 4.73:** Raporlar › Buzağı: kayıplar (aylara ve nedenlere göre), sütten kesme yaşı, küpe eksikleri, Excel (Bölüm 17). Agrovia AI isteği sıraya alındı (41.3 madde 8m).

- **Sürüm 4.74:** Agrovia AI Faz 1: Türkçe soru-cevap yardımcısı (bilgi bankası ve yardım yazılarından, kaynak göstererek). Şimdilik yalnız platform yöneticisine açık (Bölüm 4, 41.3 madde 8m; 72. veritabanı dosyası).

- **Sürüm 4.75:** Agrovia AI, bilgi bankasında olmayan hayvancılık sorularını yapay zekânın genel bilgisiyle cevaplar; altında "Genel bilgidir, Agrovia kaynağı yok." yazar (Bölüm 4).

- **Sürüm 4.76:** Agrovia AI kooperatif panelinde: yönetici ve süt toplayıcı panelin kullanımını, süt toplamayı, süt kalitesini sorar (Bölüm 4; 73. veritabanı dosyası).

- **Sürüm 4.77 (23 Aralık 2026'da yayınlandı):** Agrovia AI güvenlik ve kota iyileştirmeleri: ayrı servis kotası, güçlü ilaç/teşhis ve kişisel bilgi denetimi, doğrulanan kaynak (Bölüm 4; 74. veritabanı dosyası).

- **Sürüm 4.78:** Raporlar › Nakit akışı: gerçekten giren ve çıkan para, kârla farkının açıklaması (Bölüm 11.4). (4.77 numarası, ayrı dalda incelenen Agrovia AI iyileştirmelerine ayrıldı.)

- **Sürüm 4.79 (23 Aralık 2026'da yayınlandı):** Agrovia AI bağımsız inceleme düzeltmeleri: Türkçe maskeleme, ilaç zamanı ve teşhis filtresi, bekletilen sağlık cevabı, ters anlamı yakalayan kaynak denetimi, çağrıdan hemen önce yeniden yetki kontrolü, 10 / 100 / 8.000 / 200.000 servis üst sınırı (Bölüm 4; 74. veritabanı dosyası güncellendi).

- **Sürüm 4.80 (yalnız test aracı, uygulama değişmedi):** Agrovia AI 120B / 20B karşılaştırma aracı: 20 + 20 aşama, kaldığı yerden devam, A/B gizleme, süre ve token ölçümü; kooperatif ve çok adımlı sohbet için ikinci soru listesi. Gerçek servisle henüz çalıştırılmadı (Bölüm 4).

- **Sürüm 4.81 (yalnız test aracı, uygulama değişmedi):** Karşılaştırma aracında ChatGPT incelemesinin düzeltmeleri: Groq paneli doğrulanmadan başlamaz, bütün klasörlerde ortak kota, yetki cevabında yönetici tarifi aranır, eksik veya dengesiz puanda sonuç açıklanmaz (Bölüm 4).

- **Sürüm 4.82 (yalnız test ve belge, uygulama değişmedi):** GPT-OSS 120B ve 20B gerçek Groq servisiyle denendi; ücretsiz plan, sınırlar ve Zero Data Retention doğrulandı. Puanlama bekleniyor, sonuç yok. İki model de süt toplayıcıya yönetici işini anlattı; düzeltilmeden Groq açılmaz (Bölüm 4).

- **Agrovia AI, süt toplayıcı (Sürüm 4.83, 23 Aralık 2026'da yayınlandı):** süt toplayıcı yönetici işini sorarsa soru yapay zekâya gitmez; uygulama hazır "bunu yöneticiniz yapar" cevabını verir ve soru hakkı düşmez (Bölüm 4).

- **Agrovia AI denetimleri (Sürüm 4.84 – 4.88, 23 Aralık 2026'da yayınlandı):** ChatGPT'nin beş incelemesindeki bulgular giderildi: acil belirtide önce veteriner yazısı, kişinin kendi hasta hayvanı ve kaydı yapay zekâya gitmez, uydurma ekran adı ve doğrulanmayan miktar gösterilmez, adres gizlenir. Groq kapalı kalır (Bölüm 4).

- **Agrovia ürünleri – tek giriş, ürün seçimi (Sürüm 4.89):** uygulama açılınca ve girişten sonra önce ürün kartları görünür (Farm, Coop, Milk; Vet ve Sense "Yakında"); içerideyken "Ürün değiştir" düğmesi veya üstteki amblemle geçilir. Yalnız arayüzdür; kayıtlar, hesaplar ve veritabanı değişmedi (Bölüm 2).

- **Besi performansı raporu (Sürüm 4.90):** Raporlar › Besi: dönemde alınan kilo, günlük artış, geride kalan hayvanlar, 1 kg artışın yem maliyeti, tartısı eksik olanlar, satılan ve kesilen besi hayvanları; Excel ve tam rapor (Bölüm 17).

- **Süt düşüşü uyarısı (Sürüm 4.91):** hayvan bazlı süt takibinde bir ineğin son sütü kendi olağan sütünden en az %20 ve 2 litre düşükse zil, Bugün kartı, Görevler, Süt sayfası, inek kartı ve telefon bildirimi haber verir (Bölüm 25.2, 14, 18).

- **Kayıt kaybı ve çift ödeme düzeltmeleri (Sürüm 4.92, canlı sitede çalışıyor; 23 Aralık 2026):** iki telefon aynı günün sütünü yazınca kayıtlar birleşir, çakışırsa sorulur; reddedilen veya bozuk kayıt telefonda saklanır; cevabı kaybolan ödeme iki kez yazılmaz (75. dosya). ChatGPT'nin 4.89 denetimindeki düzeltmeler dahil (Bölüm 3.3, 43).

- **4.92 incelemesinin düzeltmeleri (Sürüm 4.93, canlı sitede çalışıyor; 23 Aralık 2026):** ChatGPT'nin 4.92 incelemesindeki bulguların hepsi doğrulandı ve kapatıldı: ilaçlı süt işareti, toplu girilen miktar, son ölçümün silinmesi, "Benimkini yaz" onayı, tek bekleyen listesi, sonucu belirsiz ödemenin sunucuya sorulması (76. dosya; Bölüm 3.3, 43).

- **Ortak telefon güvenliği, cari sınırı ve yetki testleri (Sürüm 4.94, canlı sitede çalışıyor; 23 Aralık 2026):** internetsiz çıkışta oturum da telefondan silinir; telefondaki kopya **30 gün** geçerlidir ve çıkarılan kişide silinir; gönderilmemiş süt varken çıkışta uyarılır; cari hareket sınırı 5.000'den 50.000'e çıktı; 1.000'den çok üyede primin iki kez yazılması önlendi; bütün roller için yetki testi eklendi (Bölüm 3.3).

- **Yedekten dönüş tatbikatı ve adres tutarlılığı (Sürüm 4.95, canlı sitede çalışıyor; 23 Aralık 2026):** yedek alıp boş veritabanına dönme yerelde denendi, veri ve yetkiler aynı kaldı; canlı veritabanının otomatik yedeği olmadığı görüldü, aralıklı olarak Google Drive'a otomatik yedek kararı alındı, iş sonraya bırakıldı (Bölüm 33). Uygulama adresi tek yerden okunur, site ve Android ile tutarlılığı testle korunur.

- **Veritabanı testleri kendiliğinden çalışır (Sürüm 4.96, canlı sitede çalışıyor; 23 Aralık 2026):** bütün veritabanı dosyaları ve testleri her gönderimde canlıyla aynı ana sürümde (PostgreSQL 17) sınanır; fotoğraf kuralları için ilk testler yazıldı; süt toplayıcının aynı sütü yeniden gönderince aldığı hata bulundu ve 77. dosyayla düzeltildi.

- **4.93 incelemesinin düzeltmeleri (Sürüm 4.97, canlı sitede çalışıyor; 23 Aralık 2026):** ChatGPT'nin bulduğu beş yayın engeli doğrulandı ve kapatıldı: elle ayrılan ilaçlı süt sormadan satışa geçmez, iki sekmeden aynı ödeme bir kez yazılır, onay yalnız görülen hayvana ve değere geçer, iki sekmede çevrimdışı kayıt kaybolmaz, doğrulanamayan cevapta yeni ödeme gitmez.

- **4.97 incelemesinin düzeltmeleri (Sürüm 4.98, canlı sitede çalışıyor; 23 Aralık 2026):** ChatGPT'nin bulduğu dört yayın engeli doğrulandı ve kapatıldı: ilaçlı süt, nedeni ne olursa olsun (elle ayırma, inek ölçümü, silme, günlük form) sormadan azalmaz; yazılan ödemenin izi hiçbir an kaybolmaz; eski sekmenin son anda eklediği kayıt kaybolmaz. Çıkış ve telefondaki kopya kuralları sekmeler arasında da geçerlidir.

- **"Ürün değiştir" düğmesi herkese görünür (Sürüm 4.99, canlı sitede çalışıyor; 23 Aralık 2026):** önceden yalnız birden çok ürünü olan hesapta vardı; tek ürünü olan hesapta geçiş yalnız amblemdeydi ve anlaşılmıyordu. Veritabanı dosyası yok (Bölüm 2).

- **Yeni giriş ekranları (Sürüm 5.0, 23 Aralık 2026):** ilk açılışta karşılama, "Agrovia'yı ne için kullanacaksınız?" seçimi, ürün tanıtım sayfaları ve davet kodu ekranı; giriş, kayıt ve ürün seçimi yenilendi. Tek ürünü olan doğrudan ürününe girer (**değişti**; Bölüm 2).

- **Süt toplayıcı davet kodu (Sürüm 5.0, 23 Aralık 2026):** yönetici sütçünün adını yazar, uygulama tek kullanımlık ve 3 gün geçerli kod verir; sütçü hesabını kendi açar, şifresini kendi belirler (80. dosya; Bölüm 43).

- **4.98 incelemesinin düzeltmeleri (Sürüm 5.1, 23 Aralık 2026):** iki sekmeden aynı anda gönderilen aynı ödeme bir kez yazılır; gün satırı yeniden kurulsa da ölçülmüş ilaçlı süt satışa geçmez; internetsiz girilen kayıt telefon doluyken kaybolmaz, silinen kayıt geri gelmez; yarım kalan çıkıştan sonra önceki hesap açılmaz (81. dosya; Bölüm 3.2 ve 43).

- **5.1 incelemesinin düzeltmeleri (Sürüm 5.2, 23 Aralık 2026):** tarayıcı kilidi olmayan iki sekmeden gönderilen aynı ödeme de bir kez yazılır; var olan güne sonradan girilen ilaçlı ölçüm satılabilir sütten düşer ve uyuşmayan eski günler listelenir; telefonda yer yokken yarım kalan silme "tamam" sayılmaz; doğrulanmamış e-posta bağlantısı yarım kalan çıkışı atlatamaz (82. dosya; Bölüm 3, 9, 39.2 ve 43).

- **5.2 incelemesinin düzeltmeleri (Sürüm 5.3, 23 Aralık 2026):** "Vazgeç" denilen ödeme uyarısı artık izin sayılmaz, aynı kayıt her seferinde yeniden sorulur; "Evet, yeni kayıt" yalnız bir ödeme yazdırır; iki açık sekmede silinen süt kaydı geri gelmez ve gönderilmez; aynı günleri ters sırada yazan iki toplu kayıt birbirini kilitlemez (82. dosya yenilendi; Bölüm 9 ve 43).

- **5.3 incelemesinin düzeltmeleri (Sürüm 5.4, 23 Aralık 2026):** internetsiz süt kaydını silmek ile göndermek aynı ana denk gelirse "silindi" denen kayıt artık gönderilmez; telefon hafızası doluyken aynı kaydı iki sekme birden göndermez (yalnız önyüz; Bölüm 9).

- **5.4 incelemesinin düzeltmeleri (Sürüm 5.5, 23 Aralık 2026):** telefon sekmeyi uzun süre dondurduğunda aynı süt kaydının iki kez gönderilmesi ve gönderilmiş kayda "silindi" denmesi engellendi (yalnız önyüz; Bölüm 9).

- **5.1–5.5 yayını (24 Aralık 2026):** kayıt kaybını önleyen düzeltmeler ve pencerelerde imleç atlaması düzeltmesi canlıda; 81. ve 82. veritabanı dosyaları çalıştırıldı, var olan kayıtlar değişmedi.

- **Sorun bildir ve kendiliğinden hata kaydı (Sürüm 5.7, 24 Aralık 2026; canlıda):** kullanıcı Yardım penceresinden sorun ya da öneri yazar, cevabı aynı yerde görür; yönetim panelinde "Sorunlar" sayfası (Bölüm 2, 41.2, 86. dosya). 5.6 numarası ayrı planlama dalındaki platform hazırlığınındır.

- **Yönetim paneline iki adımlı giriş (Sürüm 5.8, 24 Aralık 2026; canlıda, kapalı gelir):** şifreden sonra telefondaki 6 haneli kod istenir; kilit veritabanındadır (Bölüm 2, 41.2, 87. dosya).

- **Okunaklı arayüz (Sürüm 5.9, 24 Aralık 2026; canlıda):** kullanıcı kitlesi orta ve ileri yaş olduğu için yazılar büyüdü, düğmeler ayrıldı, Ayarlar telefonda kısa menü oldu, yazı boyutu ayarı formları da büyütür (Bölüm 2).

- **Geç gelen cevap, ortak telefon ve bildirim (Sürüm 5.10, 24 Aralık 2026; canlıda):** yavaş gelen eski cevap güncel ekranı geri götürmez; ortak telefonda önceki kişinin işletme adı, bildirimi, sohbeti ve raporu sonra girene geçmez; ulaşmayan bildirim bir kez daha denenir (Bölüm 3, 41.3).

- **Agrovia Yönetim ayrı site, kooperatifte Hesabım menüsü (Sürüm 5.11, 24 Aralık 2026; canlıda: yonetim.agrovia.com.tr):** yönetim işleri çiftlik uygulamasından ayrı bir siteye taşınıyor (Bölüm 3, 41.3); kooperatif panelinde yazı boyutu, renkler, yardım ve çıkış tek menüde toplandı.

- **Yönetim yalnız ayrı sitede (Sürüm 5.12, 24 Aralık 2026; canlıda):** çiftlik uygulamasındaki yönetim paneli ve "Yönetim girişi" bağlantısı kaldırıldı; eski adresler yonetim.agrovia.com.tr'ye yönlenir (Bölüm 3).

- **Ekranları sadeleştirme, 1. bölüm (Sürüm 5.13, 24 Aralık 2026; canlıda):** uzun telefon sayfaları kısaldı. Kural: önemli bilgi üstte durur, ayrıntı dokununca açılır; gizlenen eksik veya uyarı düğmede ya da satırda mutlaka yazar; en fazla iki satır gizlenecekse liste kısaltılmaz. Ortak parçalar components/Kisalt.tsx (TumunuGoster, Aciklama, Acilir). Süt: günlük kayıt 7 gün, teslimat 5 satır. Finans: ekstrenin son 6 hareketi. Yem: hareketler 5 satır, rasyonda yalnız hedef dışı besin değerleri. Fiyat: telefonda geçmiş ve grafik kapalı başlar. Kooperatif: Süt alımı'nda toplama ayarları listenin altında, rota ve toplayıcı yan yana; Özet ve Üyeler'de açıklamalar kapalı başlar. Çiftlik ve kooperatif üst başlığı aynı düzende: ad, bağlantı durumu, mod. Kooperatif yardımına Hesabım menüsü eklendi.

- **Ekranları sadeleştirme, 2. bölüm (Sürüm 5.14, 24 Aralık 2026; canlıda):** Bilgi bankası konu kutularıyla açılır; yazılar konu seçilince, aranınca veya "Bütün yazıları göster" ile gelir ve yazıdan dönünce konu açık kalır. Yardımda sözlük kapalı başlar, Agrovia AI ve Bilgi bankası iki kısa düğme oldu. Üreme ve Çalışanlar'da açıklamalar dokununca açılır. Kooperatif Özet haritasında rota düğmeleri ile yol listesi birleşti. Dana bıçak uyarısı, UKON'un bazı haftalar tablo yayınlamadığını söyler.

- **Tanıtım sitesinin ana sayfası yenilendi (Sürüm 5.15, 24 Aralık 2026; canlıda):** Bilgisayarda gerçek fotoğraflar arasında kaydırdıkça ilerleyen geçişler; telefonda yalnız açılış geçişi, sonrası düz sayfa. Kooperatif haritasında role dokununca güzergâh değişir. Ayrıntı Bölüm 42'de.

- **Tanıtım sitesinin Özellikler sayfasına toplu hayvan kaydı, "Agrovia'nın farkı" ve Agrovia AI (Yakında) bölümleri hazırlandı (Sürüm 5.16, 25 Aralık 2026; canlıda).** e-Müstahsil planı yazıldı; uygulamada müstahsil makbuzu henüz yok (döküm listesi Sürüm 5.22'de hazırlandı).

- **Karşılama sayfası (/hosgeldiniz) yenilendi (Sürüm 5.17, 25 Aralık 2026; canlıda).** Kişi kendisine uyanı bu sayfada seçer. Uygulama içindeki "Ana sayfa" ürün ekranı (Hub) aynen durur.

- **Tema sayısı ondan dörde indi ve adları değişti (Sürüm 5.18, 25 Aralık 2026; canlıda):** Yayla (varsayılan), Çayır, Mehtap, Gün Işığı (Bölüm 31.1).

- **Ana panelin üst satırı, hızlı menüde AI, Hayvanlar'da tek düğme (Sürüm 5.19, 25 Aralık 2026; canlıda):** ürün geçişi solda, Paneli düzenle sağda; + menüsüne "AI'ye sor" eklendi; "e-Devlet'ten yükle" ayrı düğmesi kalktı (Bölüm 2, 7.2).

- **Beşinci tema: Kehribar (Sürüm 5.20, 25 Aralık 2026; canlıda):** renk değil düzen teması: ana sayfa, süt yazma ve hayvan sayfası işletme sahibinin beğendiği yeni tasarımla açılır. Diğer dört temada hiçbir şey değişmedi (Bölüm 31.1).

- **Süt toplayıcı internetsiz çalışır (Sürüm 5.21, 25 Aralık 2026; canlıda):** kooperatifin süt toplayıcısı internet yokken de süt ve "süt yok" girer; kayıt telefonda bekler, internet gelince gönderilir, kabul edilmeyen kayıt nedeniyle durur (Bölüm 3.3).

- **Müstahsil dökümü (Sürüm 5.22, 25 Aralık 2026; canlıda):** kooperatif Finans › Müstahsil dökümü'nde ayın brüt süt bedeli, stopaj, Bağ-Kur, borsa payı ve neti; kesintiler onayla carilere işlenir, liste Excel'e iner (Bölüm 43.2, 88. dosya).

- **Hava kartı ve fiyat kutuları (Sürüm 5.22; canlıda):** ana paneldeki hava kartının küçük ve büyük iki görünümü var, kartın köşesindeki simgeyle değişir; telefonda baştan küçük gelir. Fiyat kutularında baştan küçük yuvarlak fotoğraf gösterilir, eski görünümler palet simgesinden seçilir (Bölüm 6).

- **Süt kaydını silme (Sürüm 5.22; canlıda):** yanlış girilen süt günü çiftlikte, üyenin süt kaydı kooperatifte onaylı bir düğmeyle silinir (Bölüm 3.3; 89. dosya).

- **Toplu kayıttan sonra eksikleri tamamlama ve aşılar (Sürüm 5.23, 25 Aralık 2026; canlıda):** e-Devlet listesi yüklenince inek ve düvelerin son doğumu, gebeliği ve sağmal/kuru bilgisi kısa sorularla girilir; aşılar e-Devlet'ten arka planda kendiliğinden gelir (Bölüm 7).

- **Karar ekranları (Sürüm 5.24, 25 Aralık 2026; canlıda):** bir litre sütün maliyeti ve az kazandıran inekler (Bölüm 11), önümüzdeki 3 ay (Bölüm 15), veterinere gönderilen hayvan özeti (Bölüm 12), pazartesi sabahı haftalık özet (Bölüm 18).

- **Süt toplayıcıda "kaydedildi" yazısının zamanı (Sürüm 5.25; canlıda):** yazı artık telefondaki liste de yazılınca çıkar. Önceden uygulama o anda kapanıp internet kesilirse, sunucuya geçmiş sütün kutusu yeniden açılışta boş görünebiliyordu; süt kaybolmuyordu.

- **Basit görünüm (Sürüm 5.25, 25 Aralık 2026; canlıda):** yaşlı veya telefona alışkın olmayan kullanıcılar için dört büyük düğmeli, her ekranda tek iş olan görünüm (Bölüm 4).

- **İlk açılış sorusu ve yenilenen rehber (Sürüm 5.26, 26 Aralık 2026; canlıda):** herkese bir kez "Uygulama nasıl görünsün?" sorulur; başlangıç rehberi kısaldı ve güncellendi (Bölüm 4).

- **Üye ve bakiye yükleme öne çıktı, site güncellendi, kusurlar giderildi (Sürüm 5.27, 26 Aralık 2026; canlıda):** kooperatifte Excel yüklemesi üç yerden açılır, onaydan önce kimin borçlu ya da alacaklı olduğu listelenir (Bölüm 43.2); sitede yapay zekâ "Yakında" etiketiyle üste alındı (Bölüm 42.6); uygulama baştan sona gezilip bulunan kusurlar düzeltildi (Bölüm 41).

- **Yeni çiftlik kartı, kooperatif özetinde tek iş listesi, soruyla rapor (Sürüm 5.28, 26 Aralık 2026; canlıda):** yeni çiftlik ana sayfada dört adımlık kart görür (Bölüm 5); kooperatif yöneticisinin bekleyen işleri tek listede (Bölüm 43.2); Raporlar altı soruyla açılır (Bölüm 17).

- **Kullanıcı gibi deneyince bulunan dokuz kusur giderildi (Sürüm 5.29, 26 Aralık 2026; canlıda):** yanlış yazılan litre ve para kaydetmeden önce sorulur, kaydedilmemiş form sormadan kapanmaz (Bölüm 43.2 ve 5), soruyla açılan raporda cevap ilk ekrandadır (Bölüm 17).

- **Telefonun geri tuşu formu sormadan kapatmaz (Sürüm 5.30, 27 Aralık 2026; canlıda):** geri tuşu ve geri kaydırma açık paneli kapatır, yarım form varsa önce sorar (Bölüm 5).

- **20 hayvana kadar ücretsiz paket ve kooperatifin kendi kaydı (Sürüm 5.31, 28 Aralık 2026; canlıda):** küçük çiftlik süresiz ücretsizdir, kooperatife 60 gün deneme verilir (Bölüm 2.3); kooperatif hesabını kendisi açar, işlemlere başlamadan önce vergi numarasıyla onay alır (Bölüm 43.1); Paketler sayfası yenilendi (Bölüm 42.5).

- **Kooperatif denemesi biterken abonelik teklifi (Sürüm 5.32, 28 Aralık 2026; canlıda):** panelde uygun paket, fiyat ve "Abone olmak istiyorum"; kooperatife ve yönetime bildirim (Bölüm 2.3).

- **Agrovia AI kendi kayıtlarından cevap verir, aylık soru hakkı (Sürüm 5.33, 29 Aralık 2026; canlıda):** "bu ay kaç litre süt sattım" gibi kısa kayıt sorularını uygulama telefonda hesaplar, yapay zekâya göndermez ve hak düşmez; paketin aylık soru hakkı sayılır (Bölüm 4).

- **Toplayıcı konumları her gece silinir (Sürüm 5.34, 29 Aralık 2026; canlıda):** 90 günü dolan konum, kooperatifte yeni konum gelmese de silinir (Bölüm 43.5).

- **Açılış ekranı (Sürüm 5.35, 30 Aralık 2026; canlıda):** uygulama açılırken beyaz ekran yerine gün doğumunda ot çiğneyen inek görünür (Bölüm 4.10).

- **Depo › Satışlar ay sonunda boş açılmaz (Sürüm 5.36, 30 Aralık 2026; canlıda):** gelecek aya planlanan teslimat varken de liste bu ayı gösterir (Bölüm 43.5).

- **Açılış ekranı telefonda net (Sürüm 5.37, 30 Aralık 2026; canlıda):** fotoğraf 1.080, video 720 piksel; internet yavaşsa yalnız fotoğraf (Bölüm 4.10).

- **Karşılamada "Kooperatifte çalışıyorum" seçeneği (Sürüm 5.38, 30 Aralık 2026):** davet kodu yazma ve giriş düğmeleri birlikte (5.17 karşılama kutusunun altında).

**Sürüm 2'de gelenler:**

- Ana panelde yana kaydırılan grafik kartları: Süt grafiği (Haftalık/Aylık/Yıllık) ve Yem grafiği (Aylık/Yıllık).

- Hayvan kategorileri yenilendi: Buzağı, Dana, Düve, Tosun, İnek. Yaşa, cinsiyete ve doğum geçmişine göre otomatik geçiş.

- Hayvan dağılım ve inek durumu pasta grafikleri; dilime dokununca o kategorinin hayvan listesi açılır.

- Hayvan silme yerine çıkış: Ölüm, Kesim, Satış seçenekleri; kayıt arşive taşınır, geçmiş korunur.

- Üreme döngüsü (tohumlama → 40. gün gebelik kontrolü → gebelik takibi → doğum) Aşama 1'e alındı ve adım adım tanımlandı.

- Doğum kaydında "+" ile yavru ekleme, cinsiyet ve ırk seçimi; anne otomatik sağmala geçer.

- Süt girişi: sabah/akşam, harici tüketim, buzağı payı; isteyen tek bir toplam da girebilir.

- Soy ağacında fotoğraf, isim ve küpe no; çerçeve rengi hayvanın durumunu gösterir.

- Yem girişinde çuval ve kilogram birimleri; yem grupları Süt, Besi, Buzağı.

- Önceki sürümdeki tutarsızlıklar düzeltildi: numaralandırma, aşama bağımlılıkları, yem giderinin çift sayılması, mahsup tanımı, süt üretimi ile teslimatın ayrılması, kategori/durum karışıklığı.

# KONU HARİTASI – İLGİLİ BÖLÜMLER BİR ARADA

Bu belge sürüm sürüm büyüdüğü için bir konunun gereksinimi, uygulanan sürüm kutuları ve kalan işleri farklı bölümlere dağılmıştır. Bölüm numaraları kodda ve belgede yüzlerce yerde anıldığı için bölümler yer değiştirmez; bunun yerine aşağıdaki tablo her konuyu ana bölümü, ilgili bölümleri ve önemli sürümleriyle bir araya getirir. Her ana bölümün başlığının altında da "İlgili bölümler" satırı vardır. Bir konuda çalışmadan önce tablodaki bütün bölümler birlikte okunur; çelişki görülürse en yeni sürüm kutusu ve Bölüm 41 geçerlidir. (Sürüm 4.45'te eklendi.)

| **Konu**                                    | **Ana bölüm**  | **İlgili bölümler**                 | **Önemli sürümler**                                                                    |
|---------------------------------------------|----------------|-------------------------------------|----------------------------------------------------------------------------------------|
| Ürün, mimari, roller, güvenlik              | 1, 2, 3        | 30, 33, 20, 43 (kooperatif rolleri) | 3.59, 3.64, 4.12, 4.14, 4.42, 4.47, 4.51, 4.59, 4.64, 4.72, 4.89, 4.94                 |
| Tasarım ve arayüz                           | 4, 31          | 36, 6, 23.1                         | 3.42, 4.38, 4.39, 4.40, 4.44                                                           |
| Ana panel                                   | 6              | 4, 9, 13, 23.1                      | 3.23, 3.42                                                                             |
| Hayvan kayıtları ve soy ağacı               | 7, 8           | 15, 28, 40, 16                      | 3.28, 3.54, 3.56, 3.84, 4.16, 4.44                                                     |
| Süt                                         | 9              | 23.4, 23.5, 25.2, 25.3, 10, 43      | 4.09, 4.17, 4.35, 4.38, 4.46, 4.48, 4.92, 4.93, 4.97, 4.98, 5.1, 5.2, 5.3, 5.4, 5.5    |
| Üreme ve sağlık                             | 12, 15         | 14, 7, 8                            | 3.24, 3.25, 3.30, 3.31                                                                 |
| Yem                                         | 13, 26         | 23.3, 25.4, 25.5, 43.5              | 3.69, 3.96, 4.00, 4.01, 4.49, 4.50, 4.53, 4.57, 4.63                                   |
| Besi, et fiyatı, UKON                       | 16, 27         | 23.2, 28                            | 3.20, 3.27, 4.36                                                                       |
| Çiftçi finansı ve kooperatif karnesi        | 10, 11, 35     | 23.6, 23.7, 28                      | 3.32, 3.33, 3.94, 4.13, 4.17, 4.18                                                     |
| Kooperatif paneli                           | 43             | 2.2, 9, 10, 35, 13                  | 3.91–4.03, 4.11, 4.14, 4.18, 4.27–4.29, 4.41, 4.43, 4.56, 4.58, 4.62, 4.68, 4.69, 5.22 |
| Raporlar, görevler, bildirimler             | 14, 17, 18, 29 | 28, 11, 12                          | 3.27, 3.33, 3.34, 4.35, 4.37, 4.52, 4.60, 4.65, 4.68, 4.69, 4.73, 4.90, 4.91           |
| Ayarlar, kurulum, örnek veriler             | 5, 19, 25, 40  | 7, 9, 13                            | 3.31, 3.52, 3.93, 4.44, 4.49, 4.50                                                     |
| Kayıt geçmişi, düzeltme, silme              | 20             | 30, 33                              | 4.40, 4.44, 4.71                                                                       |
| Telefon, internetsiz çalışma, mobil         | 3.3, 37        | 23.10, 39.3, 39.5                   | 4.09, 4.37, 4.43, 4.65, 4.92, 4.93, 4.94, 4.97, 4.98, 5.1, 5.2, 5.3, 5.4, 5.5, 5.21    |
| Ticari: abonelik, tanıtım sitesi, yayın     | 2.3, 39, 42    | 33, 37                              | 3.59, 3.62, 3.65, 4.19, 4.42, 4.44, 4.45, 4.70                                         |
| Agrovia AI (soru-cevap yardımcısı)          | 4              | 1, 2, 33, 39.3, 41.3 (8m)           | 4.74, 4.75, 4.76, 4.77, 4.79, 4.80, 4.81, 4.82, 4.83, 4.84 – 4.88, 5.33                |
| Süreç: aşamalar, testler, talimatlar, durum | 21, 41         | 22, 24, 32, 34, 38, 41.4            | her sürüm: Bölüm 41; tutarlılık kontrolleri 3.87, 3.92, 4.45, 4.54                     |

# 1. PROJENİN AMACI VE KAPSAMI

**İlgili bölümler:** 2, 21, 32, 41 (bkz. Konu haritası).

Modern, profesyonel, mobil öncelikli, tamamen Türkçe bir büyükbaş hayvancılık yönetim platformu geliştir. Ürün; hayvan kayıtları, süt üretimi, kooperatif muhasebesi, gelir-gider, sağlık, üreme, yem ve stok yönetimini tek merkezde birleştirsin.

- Hayvanların doğumdan işletmeden çıkışa kadar tüm yaşam döngüsünü takip etmek.

- Günlük süt üretimini, kullanımını ve kooperatife teslimatını kaydetmek.

- Kooperatif ile süt, yem, tahsilat, ödeme ve mahsup ilişkisini hesaplamak.

- Gelir, gider, nakit akışı ve işletme kârlılığını takip etmek.

- Aşı, ilaç, tedavi ve bekleme sürelerini hayvan bazında yönetmek.

- Yem stoklarını (çuval ve kg), günlük tüketimi ve rasyon maliyetlerini takip etmek.

- Soy ağacı, tohumlama, gebelik ve doğum süreçlerini hatırlatmalarla yönetmek.

- Birden fazla kullanıcının aynı işletme verileri üzerinde güvenli şekilde çalışmasını sağlamak.

- İleride farklı büyüklükteki çiftliklere abonelikle sunulabilecek ticari bir ürün oluşturmak.

# 2. MİMARİ, İŞLETME VE KULLANICI YÖNETİMİ

**İlgili bölümler:** 43 (kooperatif rolleri), 30, 33, 39, 42 (abonelik ve site) (bkz. Konu haritası).

## 2.1 İlk sürüm ve çok işletmeli mimari

İlk sürüm tek işletmede çalışacaktır. Buna rağmen veritabanı şeması çok işletmeli SaaS mimarisine hazır olmalıdır. İşletmeye ait tüm tablolarda farm_id bulunmalı; her sorgu ve işlem kullanıcı yetkisi ile işletme üyeliği üzerinden sınırlandırılmalıdır.

- Her işletmenin hayvanları, kullanıcıları, süt kayıtları, finans kayıtları, yem stokları, sağlık ve üreme kayıtları birbirinden izole olmalıdır.

- İlk sürümde tek işletme oluşturma ve 3 kullanıcı kullanımı eksiksiz çalışmalıdır.

- İşletme adı, logo, adres, telefon ve temel bilgiler düzenlenebilmelidir.

- Aşama 3'te bir kullanıcının birden fazla işletmede farklı rollerle çalışması, işletme oluşturma, davet gönderme ve davet kabul etme eklenecektir.

> **Aşama 1'de kullanıcı ekleme:** Davet sistemi Aşama 3'te olduğu için Aşama 1'de işletme sahibi Ayarlar \> Kullanıcılar ekranından e-posta ve geçici şifreyle kullanıcı hesabı oluşturur ve rolünü atar. Kullanıcı ilk girişte şifresini değiştirmeye zorlanır. Bu işlem sunucu tarafında (Edge Function) yapılır; service-role anahtarı istemciye verilmez.

## 2.2 Kullanıcı rolleri ve yetkiler

- **İşletme sahibi:** tüm işletme verilerine erişir; kullanıcıları ve yetkileri yönetir; finansal raporları ve ayarları görür.

- **Yönetici/personel:** kendisine izin verilen modüllerde kayıt ekler, düzenler ve işlemleri yürütür.

- **Sınırlı personel:** yalnızca izin verilen günlük işlemleri (ör. süt girişi, yem tüketimi, ilaç uygulaması, tohumlama ve doğum kaydı) yapar; finansal ve yönetimsel ekranlara erişemez.

- **Platform yöneticisi (Aşama 3):** işletme, abonelik ve destek süreçlerini yönetir. İşletme verilerine varsayılan erişimi olmaz. Destek erişimi işletme sahibinin açık izni, süre sınırı ve denetim kaydıyla gerçekleşir.

Yetkilendirme yalnızca menü gizlemekten ibaret olmamalıdır. Her işlem API/veritabanı seviyesinde de doğrulanmalıdır. Yetkiler modül ve işlem bazında (görüntüleme, ekleme, düzenleme, iptal/silme, dışa aktarma) tanımlanabilmelidir.

> **Sürüm 3.8 – uygulamada yapılan (canlı sitede çalışıyor):** Roller veritabanında **sahip**, **yönetici** ve **personel** olarak uygulanır; her tabloda işletme üyeliği (uye_mi), yöneticilik (yonetici_mi) ve sahiplik (sahip_mi) kontrol fonksiyonlarıyla satır düzeyinde güvenlik (RLS) vardır.

- Ay kapatma, rasyon kaydı ve yem kartı değişikliği **yönetici veya sahip**; kapanmış ayı yeniden açma ve işletme bilgileri (ad, konum) **yalnız sahip** tarafından yapılır.

- Personel Finans ekranında cari ve tutarları görmez; yerine "bu bölüm yalnız yöneticilere açıktır" bilgisi gösterilir.

- **Sıradaki iş:** İşletme sahibinin personel için kullanıcı adı + şifreli hesap açabilmesi – Sürüm 3.13'te yapıldı (Bölüm 2.2 sonundaki kutu).

> **Sürüm 3.13 – uygulamada yapılan (canlı sitede çalışıyor):** **Personel hesapları (Ayarlar \> Kullanıcılar, yalnız işletme sahibi):**

- Liste: ad soyad, kullanıcı adı (veya e-postalı hesaplarda e-posta), yetki rozeti (İşletme sahibi / Yönetici / Sınırlı personel), Pasif rozeti, son giriş zamanı.

- **Personel ekle:** adı soyadı, kullanıcı adı (addan Türkçe harfsiz öneri üretilir, ör. "Ayşe Öztürk" → ayse.ozturk; 3–30 karakter, küçük harf/rakam/nokta/alt çizgi, benzersiz), yetki (Sınırlı personel: süt, hayvan, yem girer, kooperatif carisi ve finansı görmez; Yönetici: her şeyi görür ve girer, kullanıcı açamaz), geçici şifre (okunması kolay hazır şifre üretilir, ör. "yonca-4827"; en az 8 karakter, harf ve rakam).

- Hesap açılınca giriş bilgileri (adres, kullanıcı adı, geçici şifre) **yalnız bir kez** gösterilir; "Bilgileri kopyala" ile mesaj olarak iletilebilir. Şifre hiçbir yerde açık metin saklanmaz.

- Personelin e-postası gerekmez; arka planda e-posta gönderilemeyen ayrılmış bir adres (kullaniciadi@personel.agrovia.invalid) kullanılır ve kullanıcıya hiç gösterilmez. Personel girişte yalnız kullanıcı adını ve şifresini yazar.

- **İlk giriş:** geçici şifreyle giren personel "Yeni şifre belirleyin" ekranına yönlendirilir; kendi şifresini belirlemeden uygulamaya giremez.

- **Yönet:** şifresini sıfırla (yeni geçici şifre üretilir, açık oturumları kapanır, ilk girişteki gibi yeniden değiştirmesi istenir), yetkisini değiştir (yönetici ↔ sınırlı personel), pasifleştir (onay ister; pasif kullanıcı giriş yapamaz, hiçbir veriyi göremez, girdiği kayıtlar silinmez) ve yeniden etkinleştir. Pasif hesapla girişte "Bu hesap pasifleştirilmiş. İşletme sahibiyle görüşün." denir.

- İşletme sahibinin kendi satırı (rolü, durumu) değiştirilemez ve silinemez; kimse sonradan sahip yapılamaz.

- **Düzeltme (Bölüm 2.1'deki kutuya göre):** Hesap açma Edge Function ile değil, veritabanındaki güvenli fonksiyonlarla yapılır (personel_ac, personel_sifre, personel_rol, personel_durum, personel_listesi); gizli anahtar hiç kullanılmaz. Personel hesabı e-postayla değil kullanıcı adıyla açılır; e-postalı yönetici hesabı gerekirse kişi kendisi kayıt olur ve ileride davetle eklenir (Aşama 3) (20261210000001_personel.sql).

> **Sürüm 3.14 – uygulamada yapılan (canlı sitede çalışıyor):** **Çevrimiçi durumu** (işletme sahibinin isteği): Ayarlar \> Kullanıcılar listesinde her kullanıcının adının yanında yeşil nokta ve **"Çevrimiçi"**, değilse gri nokta ve **"Son görülme: …"** (1 saatten yeniyse "25 dk önce", bugünse "bugün 12:00", dünse "dün 15:00", daha eskiyse tarih ve saat) yazar. Hiç girmemiş kullanıcı "Hiç girmedi", pasif kullanıcı "Pasif hesap" olarak görünür.

- Nasıl çalışır: uygulama açık ve ekranda olduğu sürece 2 dakikada bir sunucuya "buradayım" sinyali gider (ben_buradayim); son 3 dakikada sinyal gelen kullanıcı çevrimiçi sayılır. Liste dakikada bir kendiliğinden tazelenir. Sinyal ayrı küçük bir tabloda kullanıcı başına tek satır tutulur, denetim kaydını şişirmez; tabloyu doğrudan kimse okuyamaz, yalnız işletme sahibi kendi işletmesinin kullanıcılarını listede görür (20261211000001_cevrimici.sql). SQL eki çalıştırılmadıysa liste çevrimiçi demeden son giriş zamanını gösterir.

> **Sürüm 3.63 – uygulamada yapılan (canlı sitede çalışıyor):** **Kullanıcıyı işletmeden çıkarma (silme)** (işletme sahibinin isteği, 7 Aralık 2026). Ayarlar › Kullanıcılar › Yönet › **İşletmeden çıkar** → kırmızı onay kutusu → "Evet, işletmeden çıkar".

- **Kim kimi çıkarır:** işletme sahibi sahip olmayan her kullanıcıyı; **yönetici yalnız sınırlı personeli**. Kimse kendini ve işletme sahibini çıkaramaz. Bu kural Bölüm 2.2'deki "kullanıcıyı yalnız sahip yönetir" kuralını şöyle genişletir: yönetici artık Ayarlar'da Kullanıcılar listesini görür ve yalnız personel satırlarında "Yönet" (içinde yalnız "İşletmeden çıkar") vardır; hesap açma, şifre sıfırlama, yetki değiştirme ve pasifleştirme yine yalnız sahiptedir.

- **Sonuç:** kullanıcı listeden kalkar, giriş yapamaz, işletmenin hiçbir verisini göremez, açık oturumları kapanır. Kullanıcı adıyla açılmış personel hesabı (başka işletmede üyeliği yoksa) kalıcı olarak kapatılır ve kullanıcı adı boşa çıkar (aynı adla yeni hesap açılabilir). Ona atanmış, yapılmamış görevler "herkese" açılır. Paketteki kullanıcı sayısından düşer.

- **Kayıtlar silinmez:** kullanıcının girdiği süt, hayvan, görev vb. kayıtlar kalır; üyelik satırı "silindi" işaretiyle saklandığı için işlem geçmişinde adı görünmeye devam eder. **Geri alınamaz**; geçici durdurmak için "Pasifleştir" kullanılır (onay kutusunda sahibe hatırlatılır). Çıkarılan üyelik uygulamadan doğrudan yeniden açılamaz.

- **Veritabanı:** 20261228000001_kullanici_sil.sql (farm_members.silindi ve silen; personel_sil; personel_listesi sahip ve yöneticiye açık, "silindi" sütunu; çıkarılan üyeyi koruyan tetikleyici; \_personel_hedef çıkarılanları dışlar). Önyüz dosya olmadan da çalışır: sahipte "İşletmeden çıkar" "SQL eki gerekli" der, yöneticiye kart gösterilmez. Testler: veritabanı 44, tarayıcı tests/e2e/kullanicisil.js (4). Profil fotoğrafını her kullanıcı kendisi ekler/değiştirir/kaldırır (Sürüm 3.60).

- **Kooperatif rolleri:** kooperatif hesabındaki roller (yönetici, süt toplayıcı; ileride depo ve muhasebe) çiftlik rollerinden ayrıdır; bir kişi hem bir çiftliğin kullanıcısı hem kooperatif çalışanı olabilir (Bölüm 43.1, 43.5.10).

## 2.3 Abonelik ve ticari paketler – Aşama 3

- Ücretsiz deneme ve ücretli paket altyapısı.

- Paket bazında kullanıcı, hayvan, dosya/depolama ve özellik limitleri.

- Abonelik başlangıç/bitiş tarihleri, durum, ödeme geçmişi, paket yükseltme/düşürme ve iptal.

- Gerçek ödeme entegrasyonu ilk sürümde zorunlu değildir; sonradan ödeme sağlayıcısı bağlanabilecek soyut bir ödeme katmanı tasarlansın.

- Abonelik süresi dolduğunda veriler silinmesin; erişim ve salt okunur davranışları ürün kurallarıyla belirlensin.

> **Sürüm 3.59 – uygulamada yapılan (canlı sitede çalışıyor):** **Abonelik altyapısı (Faz 1).** İşletme sahibinin kararları (7 Aralık 2026): deneme süresi **60 gün**; paketler **hayvan sayısına** göre; satış yalnız web sitesinden (mobil mağazaların uygulama içi ödeme kesintisinden kaçınmak için; mağaza kuralları yayın öncesi ayrıca kontrol edilecek); kartla ödeme Faz 2'de (iyzico; şahıs şirketi, vergi levhası, e-Arşiv fatura, mesafeli satış sözleşmesi, ön bilgilendirme formu ve iade koşulları gerekir); Faz 3 mobil uygulama. Fiyatlar ve şirket durumu henüz belirlenmedi.
>
> **Sürüm 4.42 – uygulamada yapılan (canlı sitede çalışıyor):** **Beta dönemi** (16 Aralık 2026; işletme sahibinin kararı: "beta olarak çıkabiliriz"; seçtiği kurallar: beta açıkken herkes ücretsiz, beta bitince beta döneminde katılanlara 60 gün süre). **Beta açıkken** deneme paketindeki bütün işletmeler (deneme süresi geçmiş olanlar da) **ücretsiz** kullanır: süre yok, hayvan ve kullanıcı sınırı yok, salt okunur olan olmaz, süre uyarı şeridi çıkmaz; Abonelik ekranında "Beta – ücretsiz" rozeti ve "Agrovia beta döneminde…" açıklaması, giriş ekranında logonun altında **"BETA • Şimdilik bütün özellikler ücretsiz"**. Ücretli ve kurucu işletmeler etkilenmez. **Aç / kapat:** Yönetim › Ayarlar › **Beta dönemi** kartı (yalnız platform yöneticisi). "Betayı kapat" onay ister; kapatınca deneme paketindeki **bütün işletmelere o günden 60 gün** ücretsiz deneme başlar (bitişi daha ileride olan kısaltılmaz), abonelik geçmişine "Beta bitti: 60 gün ücretsiz deneme" yazılır; süre bitince eskisi gibi paket seçilir, seçilmezse salt okunur (veri silinmez). Yönetim › İşletmeler'de "Beta" süzgeci, Özet'te "Beta (ücretsiz)" sayısı. **Tanıtım sitesi:** ana sayfa rozeti "Beta • şimdilik ücretsiz", Paketler sayfası ve sık sorulanlar beta metniyle güncellendi (site sabit sayfadır; beta kapanınca metin elle güncellenir – Bölüm 41.3 madde 8). **60. dosya:** 20270128000001_beta_donemi.sql (platform_ayarlari'na beta anahtarı, ilk çalıştırmada beta AÇIK; beta_acik(); abonelik_etkin beta durumu; abonelik_bilgisi ve destek_bilgisi beta bilgisi; platform_beta_ayarla). Dosya çalıştırılmadan uygulama eskisi gibi çalışır (beta yazısı çıkmaz, Yönetim'de dosya notu). Testler: abonelik.test (+1), e2e beta.js (5), site.js güncellendi.

- **Paketler:** Deneme (60 gün, sınırsız), Küçük (30 hayvan, 2 kullanıcı), Orta (100 hayvan, 5 kullanıcı), Büyük (300 hayvan, 10 kullanıcı, öncelikli destek), Kurumsal (300+ hayvan, birlik ve kooperatifler, teklif ile), Kurucu işletme (süresiz ücretsiz, satışta değil). Sınırlar Sürüm 5.31 ile değişti (bölüm sonuna bakın). Bütün paketlerde tüm özellikler açıktır; fark hayvan ve kullanıcı sayısıdır. Fiyatlar boştur, ekranda "Fiyat yakında" yazar; yıllık ödemede 2 ay hediye.

- **Deneme:** her yeni işletme kurulunca otomatik 60 gün deneme başlar; dosya çalıştırıldığında mevcut işletmelere de o günden 60 gün deneme verilir. İşletme sahibinin kendi işletmesi platform_kurucu_ayarla('e-posta') ile kurucu yapılır ve kendisi platform yöneticisi olur (yalnız Supabase SQL Editor'den çalışır, uygulamadan çağrılamaz).

- **Durumlar:** deneme, aktif, gecikmede (ödenmiş dönem bitince 7 gün ek süre; yazma açık), süresi doldu (salt okunur). İptal edilen abonelik bitiş tarihine kadar sürer. Salt okunur hesapta kayıtlar görülür ve Excel'e aktarılır; hayvan, süt, yem, cari, finans, aşı, görev, tartım gibi 18 tabloda ekleme/değiştirme/silme veritabanında engellenir (işletme ayarları, kullanıcı ve görünüm tercihleri açık kalır). **Veriler asla silinmez.**

- **Sınırlar sunucuda denetlenir:** aktif ve örnek olmayan hayvan sayısı (arşivden geri almada da) ve aktif kullanıcı sayısı; aşılınca anlaşılır Türkçe mesaj çıkar.

- **Ekranlar:** üstte abonelik şeridi (deneme bitimine 14 gün kala, ek sürede, salt okunurda, hayvan sınırının %90'ında; bilgi düzeyindekiler kapatılabilir; salt okunur uyarısı kapanmaz ve personele de görünür, diğerleri yalnız sahibe). Diğer › Abonelik (sahip ve yönetici): paket, bitiş ve kalan gün, hayvan/kullanıcı kullanımı, paketler ve "Size uygun" önerisi, "Bu pakete geç" (şimdilik destek adresine hazır e-posta açar; ödeme havale/EFT), abonelik geçmişi (yalnız sahip). Ayarlar'da Abonelik özeti.

- **Platform yönetimi** (Diğer › Platform yönetimi; yalnız platform yöneticisi): bütün işletmeler, sahibi ve e-postası, hayvan/kullanıcı sayısı, paket, durum, bitiş, son giriş; süzgeç (Deneme, Aktif, Bitiyor, Salt okunur) ve arama; aboneliği açma/uzatma (+1 ay, +3 ay, +1 yıl; süre bitmediyse bitişten uzar), paket değiştirme, iptal, alınan tutar ve not; her değişiklik abonelik geçmişine yazılır. Platform yöneticisi işletmelerin kayıtlarını (hayvan, süt, para) göremez (Bölüm 2.1).

- **Veritabanı:** 20261226000001_abonelik.sql (plans, subscriptions, subscription_events, platform_admins; abonelik_etkin, abonelik_bilgisi, platform_isletmeler, platform_abonelik_guncelle, platform_kurucu_ayarla; yazma ve sınır tetikleyicileri). Önyüz dosya olmadan da çalışır; şerit ve sınır görünmez, Abonelik sayfası "SQL eki gerekli" der. Testler: veritabanı 39–42, 8 birim, 10 tarayıcı testi.

> **Sürüm 3.64 – uygulamada yapılan (SQL dosyası çalıştırılınca çalışır):** **Yönetim paneli ve yönetim girişi** (işletme sahibinin isteği, 8 Aralık 2026: "program üreticisi olarak kontrol panelim; kaç kişi kayıt olmuş, kaç çiftlik var; güncelleme gelince tüm kullanıcılara bildirim"). Uygulamanın sahibi (platform yöneticisi) için ayrı bölüm; kullanıcı uygulamasından bağımsız düzen (geniş ekranda üst menü, telefonda da açılır), yalnız açıldığında yüklenir.

- **Giriş:** giriş ekranı varsayılan olarak kullanıcı girişidir; en altta küçük **"Yönetim girişi"** bağlantısı /yonetim/giris'i açar (başlık "Yönetim girişi", hesap oluşturma ve deneme düğmesi yok, "Kullanıcı girişine dön"). Aynı Supabase hesabıyla giriş yapılır; ayrı şifre yoktur. **Güvenlik sayfanın gizli olmasına değil veritabanına dayanır:** her bilgi platform_yonetici_mi() denetiminden sonra gelir; yönetici olmayan hesap "Bu hesabın yönetim yetkisi yok" görür ve uygulamaya yönlendirilir. Platform yöneticisi yalnız SQL Editor'den platform_kurucu_ayarla('e-posta') ile atanır (Sürüm 3.59). Diğer › "Platform yönetimi" menüsü "Yönetim paneli" oldu; eski /platform adresi panele gider.

- **Özet:** toplam işletme (son 30 günde yeni), kullanıcı (etkin üyeliği olan hesap; işletme sahibi sayısı), son 7 günde kullanan (bugün ve 30 gün), takip edilen hayvan (örnekler hariç); son 7/30 günde yeni kullanıcı ve işletme; abonelik dağılımı (deneme, ücretli, ödeme gecikmede, salt okunur, kurucu); son 12 ayın aylık yeni kullanıcı/işletme grafiği. "Kullanan": son giriş veya uygulama açıkken gelen çevrimiçi sinyali (Sürüm 3.14). İşletmelerin kayıtları (süt, para, hayvan ayrıntısı) panelde görünmez; yalnız sayılar gelir. **İşletmeler:** Sürüm 3.59'daki platform yönetimi (abonelik açma/uzatma) bu bölüme taşındı.

- **Duyurular:** yönetici başlık (en çok 80) ve metin (en çok 1000 karakter) yazar; kime (tüm kullanıcılar / yalnız işletme sahipleri), görünüm (bilgi / önemli) ve süre (kaldırana kadar / bitiş tarihi) seçer; formda kullanıcının göreceği hâli önizlenir. Kullanıcı uygulamayı açınca sayfanın üstünde duyuru şeridi görür (en yeni önce), **"Tamam"** deyince bir daha görmez. Listede kaç kişiye gittiği ve kaçının okuduğu, "Düzelt" ve "Yayından kaldır / Yeniden yayınla" vardır. Telefona bildirim (push) bu sürümde yok; ileride (41.3). (Sürüm 4.37'de hatırlatmalar için telefona bildirim geldi; duyurular henüz yalnız uygulama içinde.) Duyuru yalnız uygulama içindedir, e-posta gönderilmez.

- **Veritabanı:** 20261229000001_yonetim.sql (abonelik dosyasından sonra): duyurular, duyuru_okundu (doğrudan erişim kapalı); duyurularim, duyuru_okundu_isaretle (kullanıcı); platform_ozet, platform_duyurular, platform_duyuru_kaydet, platform_duyuru_durum (yalnız platform yöneticisi). Önyüz dosya olmadan da çalışır: duyuru şeridi görünmez, panelde "Yönetim eki (SQL) henüz çalıştırılmamış" yazar; abonelik dosyası da yoksa "Yönetim henüz kurulmadı". Tanıtım sitesine /yonetim yönlendirmesi eklendi. Testler: veritabanı 45, tarayıcı tests/e2e/yonetim.js (8), abonelik testi yeni menüye uyarlandı.

> **Sürüm 4.89 – uygulamada yapılan (canlı sitede çalışıyor):** **Agrovia ürünleri: tek giriş, ürün seçimi** (22 Aralık 2026; işletme sahibinin isteği ve kararları). **Açılış:** tek hesapla girilir; uygulama açılınca ve girişten sonra önce /hub ekranında ürün kartları görünür (eskiden doğrudan çiftlik veya kooperatif paneli açılırdı; **değişti**). Ürüne girince o açılış boyunca yeniden sorulmaz (sayfa yenileme dahil); bildirim veya bağlantıyla açılan sayfaya doğrudan gidilir; tanıtım sitesinden açılan örnek modda sorulmaz. **Kartlar:** Agrovia Farm mevcut çiftliktir (süt ve besi ayrılmaz, aynı çiftliktedir); Coop mevcut kooperatif panelidir; Milk süt toplayıcının ekranıdır (yönetici, süt toplayıcının önizlemesini görür). Vet ve Sense "Yakında" yazar ve yalnız tanıtım (konsept) sayfası açar; satışa hazır gösterilmez. **Kim neye girer:** çiftçi Farm; kooperatifin ana yöneticisi Farm, Coop, Milk; ek yönetici Coop ve Milk; süt toplayıcı Milk. Giremediği kart kapalıdır ve nedeni yazar. Kart yetki vermez; yetkiyi yine ekranların kontrolleri ve veritabanı kuralları belirler. **Geçiş:** Ana Panel, kooperatif Özet ve süt toplayıcının ilk sayfasında adı yazılı "Ürün değiştir" düğmesi (Sürüm 4.99'dan beri herkese), her sayfada üstteki amblem ve Diğer menüsü. Menüde yalnız girebildiği ürünler ve "Agrovia ana sayfa" vardır. **Değişmeyenler:** kayıtlar, hesaplar, raporlar, yetkiler ve veritabanı; veritabanı dosyası yok. **Sonraki aşamalar (ayrı onay ister):** birden çok çiftlik veya kooperatif, ürün başına abonelik, gerçek Vet ve Sense. Rapor: docs/oneriler/agrovia-hub/RAPOR.md. Testler: lib/urunSecim.test.ts (3), e2e hub.js (15).
>
> **Sürüm 4.99 – uygulamada yapılan (canlı sitede çalışıyor; 23 Aralık 2026):** "Ürün değiştir" düğmesi Ana Panel, kooperatif Özet ve süt toplayıcının ilk sayfasında **herkese** görünür (**değişti**; işletme sahibinin canlı denemesi: tek ürünlü hesapta düğme yoktu, amblemin geçiş düğmesi olduğu anlaşılmıyordu). Birden çok ürünü olanda menü açılır; tek ürünü olanda doğrudan ürün seçim ekranı açılır, öbür ürünlerin neden kapalı olduğu orada yazar. Yetkiler değişmedi. Testler: e2e hub.js (16).
>
> **Sürüm 5.19 – uygulamada yapılan (canlı sitede çalışıyor):** **Ürün geçişi ile Paneli düzenle tek satırda** (25 Aralık 2026; işletme sahibinin çizdiği ekran). **Değişti (4.99):** geçiş düğmesi satırın tamamını kaplamaz; solda ürünün simgesi ve adı, altında "Ürün değiştir" yazar. Ana Panel'de sağında "Paneli düzenle" durur; panel düzenlenirken ikisinin yerine düzenleme şeridi gelir. Kooperatif ve süt toplayıcı ilk sayfasında aynı düğme tek başına soldadır. Çok dar telefonda (350 pikselden az) Paneli düzenle yalnız simge olur. **Hızlı işlem (+) menüsü korunur** (işletme sahibi: "hızlı menü güzel, ben seviyorum"); sekizinci düğme olarak **"AI'ye sor"** Agrovia AI sohbetini açar. Agrovia AI o kişiye açık değilse düğme hiç görünmez; durum yalnız menü açılınca sorulur, AI ayarları değişmedi. Veritabanı dosyası yok. Kod: UrunMenusu.tsx, PanelDuzeni.tsx, HizliAi.tsx; test: hub.js, paneldz.js, asistan.js.
>
> **Sürüm 5.0 – uygulamada yapılan (23 Aralık 2026):** **Yeni giriş ekranları.** Bu cihazda ilk açılışta karşılama (/hosgeldiniz) görünür; sonraki açılışlarda giriş ekranı gelir. /basla kişinin amacını sorar: çiftliğimi yönetmek (kayıt), kooperatifimi yönetmek (tanıtım ve WhatsApp ile görüşme; kendiliğinden başvuru yoktur), süt verdiğim kooperatife bağlanmak ve kooperatif için süt toplamak (davet kodu). /urun/… ürünü tanıtır; Vet ve Sense "Yakında"dır. **Değişti (4.89 kararı):** tek ürünü olan hesap ürün kartlarını görmeden doğrudan ürününe girer; birden çok ürünü olan, platform yöneticisi ve örnek mod önce ürün seçimini görür. Ürün seçimi "Ürünlerim", "Kooperatif bağlantısı" ve "Diğer ürünler" diye ayrılır. **Davet kodu (/davet):** üretici (6 karakter) ve sütçü (8 karakter) kodu aynı kutuya yazılır, türünü uygulama anlar. Üretici kodu giriş yapılana kadar bu cihazda en çok bir gün bekler; kişi onaylamadan bağlanmaz; bağlanınca ve çıkışta silinir. Sütçü kodu cihaza yazılmaz. Kod bir daveti bulur, şifre değildir; ekrandaki seçim yalnız yönlendirir, yetkiyi veritabanı verir. Testler: karsilama.js (6), hub.js (16), kayit.js (4), karsilama.test.ts.
>
> **Sürüm 5.17 – uygulamada yapılan (canlı sitede çalışıyor):** **Karşılama sayfası yenilendi** (25 Aralık 2026; işletme sahibi örneği gördü ve onayladı). **Değişti (5.0 kararı):** oklu fotoğraf kapağı ve beş ürün kartı kalktı. Dört seçenek var: Çiftliğim var (seçili gelir; kayıt), Kooperatif yönetiyorum (WhatsApp, örnek kooperatif), Davet kodum var (/davet), Bir çiftlikte çalışıyorum (çalışan girişi). Seçince açıklama, tek ana düğme ve fotoğraf değişir. Çiftlik seçeneğinde Agrovia Farm'daki simental fotoğrafı kullanılır (işletme sahibinin isteği). Ürünler "Bütün Agrovia ürünleri" düğmesiyle açılır; Vet ve Sense "Yakında"dır. Renk ve yazı tipi tanıtım sitesiyle aynıdır (Mona Sans, /font altında; yalnız bu sayfada). **Korunur:** giriş yapmış kişinin ürün seçim ekranı (Hub), /basla ve ürün sayfaları. **Düzeltme:** Agrovia Milk tanıtımındaki "İnternet yokken de kaydedin" cümlesi kaldırıldı; süt toplayıcı ekranı internetsiz çalışmaz, özellik yapılınca geri yazılır. Testler: karsilama.js (7).
>
> **Sürüm 5.38 – uygulamada yapılan (30 Aralık 2026; işletme sahibinin onayıyla; veritabanı dosyası yok):** **Karşılamada beşinci seçenek: "Kooperatifte çalışıyorum".** Kooperatif çalışanı hangi seçeneğin kendisine ait olduğunu göremiyordu. Seçince iki düğme çıkar: "Kodumu yaz" (/davet; hesabı olmayan süt toplayıcı kodu yöneticisinden alır) ve "Hesabım var, giriş yap" (/giris?calisan=kooperatif). **Değişti (5.17):** seçenek sayısı dörtten beşe çıktı; yalnız bu seçenekte ikinci bir düğme vardır. Giriş kullanıcı adıyla kalır; cep numarasıyla giriş işletme sahibinin açık kararıdır. "Davet kodum var" seçeneği değişmedi. Test: karsilama.js.
>
> **Sürüm 5.7 – Sorun bildir (24 Aralık 2026; canlıda, 86. dosya çalıştırıldı):** Yardım penceresi, Yardım sayfası, kooperatif paneli yardımı ve "Bu sayfa açılamadı" ekranında **Sorun bildir** düğmesi: "Sorun var" / "Önerim var", en çok 1000 karakter, günde 10 bildirim; altında **Bildirdiklerim** ve Agrovia'nın cevabı. **Yönetim › Sorunlar:** açık / biten bildirimler, cevap yazma, son 14 günün yazılım hataları. **Kurallar:** (1) bildirime yalnız sayfa adı, sürüm ve cihaz türü eklenir; çiftlik kaydı eklenmez; (2) kendiliğinden hata kaydında kişi, işletme ve hata metninin kendisi tutulmaz; yalnız hata türü, bilinen kalıp ve kod yeri yazılır, aynı hata tek satırda sayılır; (3) örnek modunda ve veritabanı dosyası yokken düğme görünmez; (4) bağlantı kopunca yeniden gönderilen bildirim ikinci kez açılmaz; (5) kapanan bildirim en geç 1 yılda, hata özeti 90 günde her gece kendiliğinden silinir. KVKK metni 1.1 oldu (sorun bildirimi ve saklama süreleri).
>
> **Sürüm 5.8 – Yönetim paneline iki adımlı giriş (24 Aralık 2026; canlıda, 87. dosya çalıştırıldı; işletme sahibinin kararı: varsayılan kapalı, çiftçi ve personele hiç gösterilmez, çünkü kullanıcı kitlesi orta ve ileri yaş):** Yönetim › Ayarlar › İki adımlı giriş: kare kod telefonla okutulur (iPhone'da Parolalar, Android'de Google Authenticator), 6 rakam yazılınca açılır; ikinci cihaz önerilir, cihaz kaldırılabilir. **Kurallar:** (1) telefon eşleştirildikten sonra kodsuz oturum hiçbir yönetim işlevini çalıştıramaz, adresi bilmek yetmez; (2) telefon eşleştirilmemişse panel eskisi gibi açılır ve uyarı görünür; (3) yöneticinin kendi çiftliği ve oradaki Agrovia AI kod istemez; (4) çiftçi, personel ve kooperatif girişi değişmez; (5) kod girilince aynı hesabın kodsuz diğer oturumları kapanır; (6) bütün cihazlar kaybolursa çözüm: docs/ortak/yonetim_iki_adim.md.
>
> **Sürüm 5.9 – Okunaklı arayüz (24 Aralık 2026; canlıda, veritabanı değişikliği yok):** **Kalıcı kurallar (işletme sahibinin kararı: kullanıcı kitlesi orta ve ileri yaş):** (1) hiçbir yazı 13 px altında olmaz (harita ve grafik içi hariç); (2) düğmeler birbirine yapışmaz, telefonda yazı düğmenin yanında sıkışmaz, düğme alta iner; (3) sekmeler kesilmez, ızgara olur; (4) emoji simge kullanılmaz. **Yapılanlar:** Ayarlar telefonda 10 satırlık menüdür, dokunulan bölüm tek başına açılır (/ayarlar?bolum=…), “Bütün ayarları göster” hepsini açar, bilgisayarda yan yana kalır; Yazı boyutu en üsttedir ve artık alttan açılan kayıt formlarını da büyütür; Yardım konuları kapalı gelir, dokununca açılır; fotoğraflı başlıklarda yazı okunur; yeşil ve turuncu yazılar koyulaştı; kooperatif üye listesi ve Finans bölümleri ferahladı. Denetim: tests/e2e/okunakli.js 25 sayfada küçük yazı, yana taşma ve yapışık düğme arar.
>
> **Sürüm 5.9 – Çayır teması ve hareket (24 Aralık 2026; işletme sahibinin isteği, canlıda):** **Yeni tema Çayır** (tasarım: ChatGPT; seçenektir, varsayılan Yeşil Vadi kalır): iPhone havasında sade, yuvarlak hatlı, sıcak beyaz zemin. İkinci öneri "Harman" işletme sahibinin kararıyla alınmadı. Yerleşim, metin ve düğme yerleri aynıdır; kurallar \`src/styles/tokens/cayir.css\`, öznitelik \`data-tema\`. **Süt kazanı:** Süt sayfasındaki tank, üstü açık silindir kazan olarak fotoğraf gerçekliğinde gösterilir; süt girilince dökülür ve seviye yükselir, teslimde iner, sonra birkaç saniyede bir hafifçe çalkalanır (\`SutTanki.tsx\`, \`tankSahne.ts\`; görseller yapay zekâ ile üretildi, \`public/foto/KAYNAKLAR.md\`). Litre ve yüzde her zaman yazıyla da durur; canlandırma desteklenmezse düz çubuk çıkar. **Kalıcı hareket kuralları:** hareketler kısadır ve işi bekletmez; ekranda görünmeyen canlandırma çalışmaz; telefonda "hareketi azalt" açıksa oynamaz; çocuksu çizim kullanılmaz (işletme sahibinin kararı: profesyonel ve gerçekçi). **Formlar:** Kaydet'e basınca uyarı ekranın dışında kalıyorsa form oraya kayar. Süt sayfasında tek "Süt ekle" düğmesi vardır.
>
> **Sürüm 5.10 – geç gelen cevap, ortak telefon ve bildirim (24 Aralık 2026; canlıda, veritabanı değişikliği yok; \`bildirim\` sunucu işlevi yeniden kuruldu):** **Kalıcı kurallar:** (1) Aynı anda birden çok yükleme yoldaysa, sonra başlayan önce bittiyse eski cevap ne ekrana ne telefondaki kopyaya yazılır (\`src/lib/sonYukleme.ts\`); kooperatif rolünde de aynıdır. (2) Hesap, çıkış düğmesine basılmadan değişse bile önceki kişinin işletme adı, verileri, Agrovia AI sohbeti ve hazırlanan PDF'i yeni kişiye geçmez. (3) Çıkışta bu telefonun bildirimi kapanır, duran bildirimler kaldırılır; bildirimi açmış olan kişi yeniden girince kendiliğinden açılır. (4) Bildirim satırı gönderilmeden hemen önce ayrılır; geçici hatada 15 saniye sonra yalnız ulaşmayan telefona bir kez daha denenir, içeriği o arada yenilendiyse yenisi gider (\`supabase/functions/bildirim/kuyruk.ts\`). Bilinen sınır: sunucu tam gönderim anında durursa o tek bildirim kaybolabilir; süreli kilit pilottan sonraya bırakıldı.
>
> **Sürüm 5.11 – Agrovia Yönetim ayrı site (işletme sahibinin kararı, 24 Aralık 2026: "bu ayrı bir site olsun … bütün yönetim işlerine buradan bakalım"; canlıda: yonetim.agrovia.com.tr, Vercel projesi agrovia-yonetim; veritabanı değişikliği yok):** **Kalıcı kurallar:** (1) Müşteri uygulaması ile yönetim sitesi iki ayrı adres, simge ve oturumdur; kaynak, veritabanı ve hesap ortaktır. Yönetim sitesinden çıkmak çiftlik uygulamasını kapatmaz. (2) Asıl kilit veritabanındaki platform yöneticisi denetimidir; site yalnız ekrandır, gizli anahtar içermez. (3) Ana sayfada altı kutu vardır: Yazılım, Veritabanı, Yapay zekâ, Mobil, Abonelik, Destek. Ölçülemeyen bilgi "İyi" gösterilmez, "Bilinmiyor" yazılır; otomatik yedek kurulana kadar Veritabanı kutusu "Dikkat"tir. (4) İşletmelerin süt, para, hayvan ayrıntısı ve yapay zekâ konuşmaları görünmez. (5) Hesap açarken şifreyi kişi kendisi belirler; yönetici şifre vermez ve görmez. (6) Menü beş bölümdür: Ana sayfa, Hesaplar (çiftlikler ve kooperatifler), Destek, Duyurular, Ayarlar. **Geçiş:** (Sürüm 5.12) işletme sahibi yeni siteyi canlıda denedi; uygulamadaki /yonetim paneli ve giriş ekranındaki bağlantı kaldırıldı, eski adresler yeni siteye yönlenir. Yöneticinin Diğer menüsündeki "Agrovia Yönetim" satırı ayrı siteyi açar. Kod: src/yonetim, yonetim/, vite.yonetim.config.ts; ilk yayın adımları yonetim/README.md.
>
> **Sürüm 5.31 – canlıda (28 Aralık 2026; 90. ve 91. veritabanı dosyaları aynı gün çalıştırıldı):** **Ücretsiz paket ve kooperatif denemesi** (işletme sahibinin kararı, 28 Aralık 2026). **Değişti (3.59):** paket sınırları Ücretsiz 20 hayvan 2 kullanıcı, Küçük 50 hayvan 3 kullanıcı, Orta 150 hayvan 5 kullanıcı, Büyük 300 hayvan 10 kullanıcı, Kurumsal teklif ile.

- **Ücretsiz paket:** deneme veya ödenmiş dönem (ek süreyle) bitince en çok 20 aktif hayvanı olan işletme salt okunur olmaz, Ücretsiz pakette süresiz devam eder (abonelik_etkin durumu "ucretsiz"). 21. hayvan için paket gerekir. 20’den çok hayvanı olan salt okunur olur; hayvan sayısı 20’ye inince kendiliğinden açılır. Bütün özellikler açıktır. Ücretsiz paket yönetimden elle verilmez.

- **Kooperatif denemesi:** 60 gün, ilk süt alımıyla başlar. Beta açıkken süre işlemez; beta kapanınca süt almış kooperatiflere o günden 60 gün verilir (Claude’un seçimi, işletme sahibine söylenecek). Süre bitince 7 gün ek süre yalnız ücretli dönemde vardır; sonra panel salt okunur olur, kayıtlar silinmez. Süreyi platform yöneticisi Yönetim › Kooperatifler › Süre ile uzatır.

- **Kooperatif sütü karneye her zaman geçer:** çiftçinin aboneliği bitmiş olsa da kooperatifin girdiği süt çiftçinin karnesine yazılır.

- **Fiyat (işletme sahibinin onayı, 28 Aralık 2026; KDV dahil, aylık / yıllık TL):** Küçük 149 / 1.490 (lansmana özel, ilk 100 çiftlik), Orta 399 / 3.990, Büyük 699 / 6.990; kooperatif günde 3.000 litreye kadar 1.250 / 12.500, 10.000 litreye kadar 2.490 / 24.900, üstü teklif. Çiftlik fiyatları 90. dosyayla plans tablosuna yazılır; site ile uygulamanın aynı olduğunu abonelik.test.ts denetler. Aylık yapay zekâ soru sayacı Sürüm 5.33 ile hazırlandı (95. dosya, canlıda; Bölüm 4); günlük sınır da sürer.

> **Sürüm 5.32 – canlıda (28 Aralık 2026; 92. veritabanı dosyası aynı gün çalıştırıldı):** **Kooperatif denemesi biterken abonelik teklifi** (işletme sahibinin kararı, 28 Aralık 2026).

- **Panel (yalnız kooperatif yöneticisi):** denemenin son 14 gününde, ek sürede ve süre dolunca uygun paket ve fiyat yazar; "Abone olmak istiyorum" ile aylık veya yıllık seçilip istek gönderilir. Uygun paket, son 30 günde toplanan sütün günlük ortalamasından bulunur (ilk ve son alım arasındaki güne bölünür); günde 10.000 litreden çoğuna "size özel teklif" yazar.

- **Kural:** istek para çekmez ve aboneliği başlatmaz. Platform yöneticisi arar, havaleden sonra süreyi Yönetim › Kooperatifler › Süre ile uzatır; süre uzatılınca istek kapanır.

- **Bildirim (her sabah 09.00):** 14, 3 ve 0 gün kala kooperatif yöneticilerine, 7 gün kala platform yöneticisine; istek gelince hemen platform yöneticisine. İstek göndermiş kooperatife hatırlatılmaz. Telefonunda Agrovia bildirimi açık olana gider. Beta açıkken hiçbiri çıkmaz.

# 3. TEKNİK ALTYAPI VE GÜVENLİK

**İlgili bölümler:** 30, 33, 23.10, 37, 39.3 (bkz. Konu haritası).

## 3.1 Tercih edilen teknoloji

- Frontend: React + TypeScript.

- Arayüz: Tailwind CSS veya eşdeğer modern tasarım sistemi.

- Backend/veritabanı: Supabase + PostgreSQL.

- Kimlik doğrulama: Supabase Auth.

- Dosya depolama: Supabase Storage (hayvan fotoğrafları, makbuzlar, belgeler).

- Gerçek zamanlı güncelleme: Supabase Realtime.

- Grafikler: Recharts veya eşdeğeri (çizgi, sütun ve pasta grafik; dokunmatik ipucu desteği).

- Kaydırmalı grafik kartları: Embla Carousel veya eşdeğeri (dokunmatik kaydırma).

- Zamanlanmış işler: Supabase cron (pg_cron) veya Edge Function zamanlayıcısı; kategori geçişleri, üreme hatırlatmaları ve görev üretimi için.

- Dağıtım: PWA destekli responsive web uygulaması.

- Mobil paketleme: Capacitor ile Android (Play Store için AAB, test dağıtımı için APK) ve iOS (TestFlight/App Store). Ayrıntılar Bölüm 37.

- Grafikler: SVG tabanlı, uygulama paketine gömülü (Recharts veya hafif özel SVG bileşeni); canvas zorunlu değildir (Bölüm 23.10).

Teknoloji seçimi değiştirilirse aynı güvenlik, veri bütünlüğü, erişim kontrolü ve işlevsellik gereksinimleri korunmalıdır.

> **Sürüm 3.8 – uygulamada yapılan (canlı sitede çalışıyor):** Kullanılan teknoloji: **Vite + React 18 + TypeScript** (önyüz), **Supabase** (PostgreSQL veritabanı, kimlik doğrulama, dosya deposu, RLS), **Vercel** (yayın; GitHub'daki main dalına her gönderimde otomatik yayınlanır). Kod deposu: github.com/adem-karaketir/ciftlik.

- Grafikler harici kütüphane olmadan, uygulamanın kendi SVG bileşenleriyle çizilir (çizgi/sütun grafiği ve halka grafik). İkonlar lucide ikon setinden ve pakete gömülüdür.

- Hava durumu ve konum bulma için anahtarsız, ücretsiz **Open-Meteo** servisi kullanılır (Bölüm 6, Sürüm 3.8 kutusu).

- Testler: 20 birim testi (hesaplama çekirdeği), 21 veritabanı güvenlik/iş kuralı testi (supabase/tests/rls_testleri.sql) ve tarayıcıda otomatik uçtan uca senaryolar (yem, finans, hava durumu).

## 3.2 Güvenlik ve veri bütünlüğü

- İşletmeye ait tablolarda farm_id ve gerekli ilişkisel yabancı anahtarlar bulunmalıdır.

- PostgreSQL Row Level Security (RLS) politikaları uygulanmalı ve gerçek kullanıcı rolleriyle test edilmelidir.

- Bir işletmenin verisine başka işletme veya yetkisiz kullanıcı erişememelidir.

- Hassas işlemler sunucu tarafında doğrulanmalı; service-role anahtarı istemci tarafına konulmamalıdır.

- Şifreler açık metin saklanmamalı; oturum ve parola sıfırlama akışları güvenli olmalıdır.

- Fotoğraf, makbuz ve belgeler özel depolama alanında tutulmalı; erişim kontrollü süreli bağlantılar kullanılmalıdır. Telefonla çekilen fotoğraflar yüklenmeden önce küçültülmeli (ör. en uzun kenar 1600 px) ve liste/ağaç görünümleri için küçük önizleme üretilmelidir.

- Otomatik yedekleme, geri yükleme ve felaket kurtarma planı hazırlanmalıdır. Yedekleme sıklığı ve saklama süresi kullanılan altyapının gerçek planına göre belgelenmelidir.

- KVKK açısından veri minimizasyonu, aydınlatma, erişim/silme talepleri, saklama süreleri ve güvenli dosya erişimi gözetilmelidir.

- Önemli değişiklikler için denetim kaydı tutulmalıdır.

> **Sürüm 3.8 – uygulamada yapılan (canlı sitede çalışıyor):** Uygulanan güvenlik kuralları:

- İstemcide (tarayıcı, Vercel ortam değişkenleri, GitHub) **yalnız yayınlanabilir (publishable) anahtar** bulunur. Gizli/servis anahtarı (service_role) hiçbir zaman istemciye, Vercel'e veya depoya konmaz. Şifreler ve anahtarlar sohbet veya e-postayla paylaşılmaz.

- **Hiçbir kayıt silinmez.** Hatalı kayıt, ters (iptal) kaydıyla düzeltilir: iptal kaydı orijinali ters_kayit_id ile gösterir, her kayıt yalnız bir kez iptal edilebilir (kısmi benzersiz dizin), iptal kaydının tutarları veritabanında orijinalden otomatik doldurulur.

- Otomatik oluşan kayıtlar (ör. yem alımından doğan cari borcu) elle iptal edilemez; kaynağı (yem alımı) iptal edilince otomatik ters kaydı oluşur.

- Kapanmış bir aya kayıt eklenemez ve o aydaki kayıt değiştirilemez (veritabanı tetikleyicisi). Tarih kuralları Türkiye saatine göre hesaplanır (bugun_tr()).

- Kullanıcı adıyla girişte şifre denemesi sınırı: 15 dakikada 5 hatalı denemeden sonra o kullanıcı adı geçici olarak kilitlenir (Sürüm 4.12'den beri kilit kullanıcı adı + bağlantı adresi başınadır; aşağıdaki kutu); kullanıcı adı yanlışsa e-posta adresi hiçbir şekilde açığa çıkmaz.

- Hava durumu servisine yalnız il/ilçe/köy adı ve koordinat gönderilir; kişisel veri (ad, e-posta, işletme adı) gönderilmez.

- Veritabanı değişiklikleri numaralı SQL dosyalarıyla yapılır; her dosya tekrar çalıştırılabilir (if not exists). Önyüz, yeni SQL çalıştırılmadan önce de bozulmadan açılacak şekilde geriye uyumlu yazılır; eksik tablo/sütun durumunda kullanıcıya hangi SQL dosyasının çalıştırılacağı söylenir.

> **Sürüm 4.12 – uygulamada yapılan (canlı sitede çalışıyor):** **Güvenlik ve performans sertleştirmesi** (14 Aralık 2026; başka bir yapay zekânın yazdığı güvenlik/pazar raporu canlı veritabanıyla karşılaştırıldı, işletme sahibi "hepsini yap" dedi). (1) **Başka işletmenin kaydına bağlama engeli:** tedavi, üreme, inek sütü, rasyon, görev, küpe geçmişi, gelir-gider ve aşı kaydında hayvan; yem hareketinde ve rasyon kaleminde yem; aşıda aşı türü; görevde önceki görev aynı işletmede olmalı (veritabanı tetiği; "Seçilen hayvan bu işletmede kayıtlı değil."). Önceden yalnız tartım ve yeni aşı kaydında vardı; aşı düzeltmede yoktu. (2) **Kullanıcı adıyla girişte kilit kullanıcı adı + bağlantı adresi (IP) başına:** aynı adresten 15 dakikada 5 hatalı denemede kilitlenir; başkası yanlış şifre deneyerek sahibini kilitleyemez, sahibi kendi telefonundan girebilir. Ayrıca bir kullanıcı adına toplam 30, bir adresten 50 hatalı deneme sınırı. (3) Giriş yapmamış (anon) kişi yalnız kullanıcı adıyla giriş fonksiyonunu çağırabilir; tetik fonksiyonları kimseye açık değil (tetikler çalışmaya devam eder); yetki fonksiyonları (uye_mi, rol_var_mi, platform_yonetici_mi) yalnız giriş yapana açık. (4) Arama yolu (search_path) sabitlenmemiş 15 fonksiyon sabitlendi; artık bütün fonksiyonlarda sabit. (5) **Hayvanın alış fiyatını ve alış tarihini yalnız sahip/yönetici girer veya değiştirir** (ekranda personele zaten gösterilmiyordu; artık veritabanı da engeller; personel hayvanın diğer bilgilerini düzeltmeye devam eder). (6) **"Bütün kayıtları sil" artık işlem geçmişini (denetim kaydı) silmez;** temizlik tek özet satırı ekler. (7) Performans: yabancı anahtarı olan 22 sütuna dizin; 7 politikada auth.uid() sorgu başına bir kez hesaplanır; 6 tabloda okuma politikasıyla üst üste binen "hepsi" politikası ekle/güncelle/sil olarak ayrıldı (yetki aynı); kooperatif_yetkilileri'nde tekrarlanan dizin kaldırıldı (bağlı yabancı anahtarlar birincil anahtara taşındı); giris_denemeleri ve kooperatif_kod_denemeleri'ne birincil anahtar. Bilerek politikasız bırakılan tablolar (yalnız güvenli fonksiyonlar erişir; istemciden doğrudan erişim yok): deneme sayaçları ve kooperatifin iç ayar/geçmiş tabloları. **Kural (bundan sonra):** her yeni fonksiyonda set search_path yazılır; güvenli (security definer) fonksiyon public ve anon'dan geri alınıp yalnız authenticated'a verilir; tetik fonksiyonu kimseye açılmaz. **İşletme sahibinin panelden yapacağı:** Supabase › Authentication › Sign In / Providers › Email › "Prevent use of leaked passwords" (sızdırılmış şifre koruması). 14 Aralık 2026'da denendi: yalnız Pro (ücretli) pakette açılıyor; ücretsiz pakette şifre için en az 8 karakter ve harf + rakam kuralı panelden önerildi. Pro'ya geçilince açılacak. Raporun yanlış bulunan iddiaları: veritabanı şeması sürümlüdür (numaralı dosyalar), çevrimdışı çalışma (4.09), soy ağacı (3.28), rasyon besin hesabı (3.68), ilaç bekleme hatırlatması ve testler (birim, tarayıcı, SQL) vardır. Raporda doğru bulunan eksikler 41.3'e yazıldı. **Veritabanı:** 48. dosya 20270116000001_guvenlik_sertlestirme.sql; önyüzde değişiklik gerekmedi. Testler: supabase/tests/guvenlik_testleri.sql (9); rls_testleri.sql'de 3 test yeni davranışa göre güncellendi (başka işletmeye yazma artık daha önce reddedilir; temizlik denetim kaydını korur).
>
> **Sürüm 4.14 – uygulamada yapılan (canlı sitede çalışıyor):** **Güvenlik – ikinci rapor** (14 Aralık 2026; başka bir yapay zekânın ikinci test raporu, Paket 2). (1) **İlk girişte şifre değiştirme artık atlanamaz:** sahip/kooperatif yöneticisinin geçici şifreyle açtığı hesapta "şifreni değiştir" işareti kişinin kendisinin değiştiremediği yere (app_metadata) yazılır ve veritabanında uygulanır: şifre değişmeden işletme ve kooperatif verisi (hayvan, süt, üye…) görünmez. İşaret yalnız şifre gerçekten değişince (eski şifre özetiyle karşılaştırılır) kalkar; ekran yeni şifreden sonra oturumu yeniler. Önceki yerde (user_metadata) duran işaretler taşındı. (2) **Geçici şifre daha güçlü:** iki kelime + 4 rakam (ör. "yonca-tarla-4827", 40 kelimelik liste, en az 12 karakter); şifre özeti bcrypt 10 tur. (3) **Davet kodu yalnız kooperatif yöneticisinde:** süt toplayıcı üyenin davet kodunu göremez (kodla bir çiftlik üyeye bağlanıp sütünü görebilirdi). Sütun doğrudan okunamaz (sütun yetkisi), yönetici koop_davet_kodlari fonksiyonuyla alır. **Kural:** kooperatif_uyeleri'ne yeni sütun eklenirse authenticated'a o sütunun select yetkisi ayrıca verilir. (4) **İlaç bekleme tarihleri:** tedavinin süt/et bekleme bitişini yalnız kaydı giren kişi veya sahip/yönetici değiştirir (personel başkasının girdiği beklemeyi kısaltamaz). (5) **Hayvan silinince görev kalır:** görevin hayvan bağı veritabanında kendiliğinden boşalır; ekran önce silmeyi dener (önceden bağı önce koparıyordu, silme olmazsa görev bağsız kalıyordu). (6) **Kullanıcı adıyla girişte Türkçe harf:** "Mehmet.Yılmaz" yazılsa da "mehmet.yilmaz" olarak aranır. (7) **Güvenlik başlıkları** (vercel.json): X-Content-Type-Options, Referrer-Policy, X-Frame-Options (başka sitede çerçeve içinde açılamaz), Permissions-Policy (kamera ve konum yalnız uygulamada), HSTS. İçerik güvenlik politikası (CSP) dış kaynaklar (Supabase, hava, harita, UKON) dikkatle listelenince eklenecek. (8) **Kütüphaneler:** supabase-js 2.120 (auth-js güvenlik açığı kapandı), react-router-dom 6.30.6. React Router'ın kalan uyarıları yalnız 7. sürümde kapanıyor (çoğu sunucu tarafı ve dış adrese yönlendirme ile ilgili; uygulama kullanıcı girdisiyle yönlendirme yapmıyor); 7'ye geçiş 41.3'te. Raporda zaten yapılmış bulunan: başka işletmeye kayıt bağlama engeli, anon yetkileri, arama yolu (4.12). **Veritabanı:** 50. dosya 20270118000001_guvenlik_2.sql. Önyüz geriye uyumlu (dosya çalıştırılmadan da çalışır: davet kodu eski yoldan okunur, işaret eski yerden de okunur). Testler: supabase/tests/guvenlik_2_testleri.sql (7); kooperatif_testleri.sql davet kodunu yeni fonksiyonla okur; yerel taklide auth.jwt() eklendi.
>
> **Sürüm 4.72 – uygulamada yapılan (canlı sitede çalışıyor):** **React Router 7'ye geçiş** (22 Aralık 2026; işletme sahibinin seçimi: "Güvenlik güncellemesi"; 41.3 madde 8f'nin son işi). react-router-dom 6.30.6 → 7.18.8; canlıya giden kütüphanelerde npm audit uyarısı 2'den 0'a indi. **Etkisi incelendi:** uyarılar dışarıdan gelen adrese yönlendirme, sunucuda sayfa üretme ve çok uzun adreslerle yavaşlatma üzerineydi; uygulamada yönlendirme adresleri kodda sabittir ve sunucuda sayfa üretilmez, yani bilinen bir açık kullanılabilir durumda değildi. Yeni sürüm sayfa geçişini varsayılan olarak erteliyor; bu yüzden giriş ekranından kooperatif paneli açılmıyordu (tarayıcı testleri yakaladı). Çözüm: App.tsx'te BrowserRouter useTransitions={false}; bu ayar kaldırılmaz. Başka sayfa kodu değişmedi. **@types/node** artık package.json'da açıkça yazılıdır (önceden dolaylı geliyordu; güncellemede düşünce derleme kırılıyordu). Yalnız geliştirme araçlarında kalan uyarılar (vite/esbuild/vitest) yayınlanan uygulamaya girmez; büyük sürüm geçişi ayrı iştir. Test: temiz kurulumla derleme, npm run denetim ve bütün tarayıcı testleri.

## 3.3 Mobil ve çevrimdışı kullanım

- Telefon ekranı birincil tasarım hedefi olmalı; uygulama ana ekrana eklenebilen PWA olmalıdır.

- Bağlantı yoksa kullanıcıya belirgin durum mesajı gösterilmeli; doldurulan form taslağı cihazda saklanmalı ve kaybolmamalıdır.

- Çevrimdışı kayıt kuyruğu ve otomatik senkronizasyon Aşama 2'de eklenecektir.

- Tekrarlı gönderimleri engellemek için idempotency/benzersiz işlem anahtarları kullanılmalıdır.

- Çakışan düzenlemeler sessizce birbirinin üzerine yazılmamalı; kullanıcıya karşılaştırma ve çözüm seçeneği sunulmalıdır.

- İlk aşamada çevrimdışı mod yoksa uygulama bunu açıkça belirtmeli; başarılı kaydedilmiş gibi davranmamalıdır.

- **Durum (13 Aralık 2026 denetimi):** çevrimdışı kayıt kuyruğu, form taslağının cihazda saklanması ve internetsiz açılış (service worker) henüz yapılmadı. Bağlantı yoksa üst çubukta "Çevrimdışı" yazar; kayıt sunucuya ulaşmadığı için yapılamaz. Önerilen sıra: Bölüm 41.3 madde 8d. (Güncelleme, Sürüm 4.09: internetsiz açılış, verilerin telefondaki kopyası ve süt kayıtları için bekleme listesi yapıldı; form taslağının saklanması henüz yok – aşağıdaki kutu.)

**Güncelleme (Sürüm 4.45 tutarlılık kontrolü):** internetsiz açılış (service worker), son verilerin telefonda gösterilmesi ve süt kayıtlarının çevrimdışı kuyruğu Sürüm 4.09'da yapıldı. Form taslağının cihazda saklanması ve "Yeni sürüm hazır • Yenile" bildirimi hâlâ yapılmadı (Bölüm 39.3, 41.3 madde 8d).

> **Sürüm 4.09 – uygulamada yapılan (canlı sitede çalışıyor):** **İnternetsiz çalışma ve her zaman görünen bağlantı durumu (Bölüm 3.3, 23.10, 39.3; Bölüm 41.3 madde 8d'nin ilk adımı).** İşletme sahibinin onayı (14 Aralık 2026): "olur yapabilirsin, fakat internete bağlı olup olmadığını da bir yerde yazsın". **(1) Bağlantı durumu her zaman yazar:** üst çubukta işletme adının altında yeşil noktayla "Çevrimiçi", internet yoksa kırmızı noktayla "Çevrimdışı"; gönderilmeyi bekleyen kayıt varsa sayısı (telefonda küçük sayı rozeti, geniş ekranda "• N kayıt bekliyor"), gönderilirken "Gönderiliyor…". Kooperatif panelinin üst satırında da aynı yazı. Durum yalnız telefonun "bağlı" bilgisine bakılarak değil, sunucuya giden isteğin cevap alıp almamasına göre belirlenir (Wi-Fi'ye bağlı ama internet yoksa da "Çevrimdışı"); internet yokken 20 saniyede bir küçük bir yoklama yapılır, cevap gelince kendiliğinden "Çevrimiçi" olur. İnternet yokken sayfanın üstünde kırmızı şerit: "İnternet yok. Telefondaki son veriler gösteriliyor (saat). Süt kayıtları telefonda saklanır, internet gelince kendiliğinden gönderilir. Diğer kayıtlar için internet gerekir." **(2) Uygulama internetsiz açılır (service worker, sw/sw.sablon.js):** ilk açılışta uygulama dosyaları, yazı tipleri, simgeler, sayfa başlıklarının fotoğrafları (telefon boyu) ve fiyat kutusu fotoğrafları telefona alınır (toplam yaklaşık 3,5 MB); sonraki açılışlar internet olmadan da çalışır, hiç açılmamış sayfa da fotoğrafıyla açılır. Sayfa açılışı önce internetten, olmazsa telefondaki kopyadan; bilgisayar boyu fotoğraflar görüntülendikçe saklanır. Derlemede dosya listesi ve içerikten üretilen sürüm kodu yazılır; her yayında telefon yeni sürümü alır, eskisi silinir (/sw.js her açılışta yeniden sorulur). Sunucu (Supabase) istekleri service worker'dan geçmez. **(3) Verilerin telefondaki kopyası:** sunucudan her yüklemede veriler telefonda (IndexedDB) saklanır; internet yokken uygulama bu kopyayla açılır (hayvanlar, süt, yem, finans vb. görülebilir). Kopya kullanıcıya özeldir ve çıkış yapınca silinir. Hiç yüklenmemiş telefonda internet yoksa açık mesaj çıkar ve internet gelince kendiliğinden yüklenir. İnternet yokken oturum "bulunamadı" sayılıp çıkış yaptırılmaz. **(4) Süt kayıtları telefonda bekler:** günlük süt (tank) ve hayvan bazlı sağım kaydı internet yokken telefonda saklanır, ekranda hemen görünür (tank, grafikler) ve "İnternet yok: kayıt telefonda saklandı, internet gelince kendiliğinden gönderilecek" bildirimi çıkar. İnternet gelince sırayla gönderilir (her biri sunucudaki güncel veriyle yeniden hesaplanır; aynı gün/sağım için son yazılan geçerli olduğundan iki kez gitmesi zarar vermez) ve "bekleyen süt kaydı gönderildi" bildirimi çıkar; sunucu reddederse sebebi yazılır. Bekleyen liste kullanıcıya ve işletmeye özeldir; çıkış yapınca silinmez, aynı kişi girince gönderilir. Diğer kayıtlar (hayvan, tedavi, yem, teslimat, tank sayımı…) internet yokken kaydedilmiş gibi davranmaz: "İnternet bağlantısı yok gibi görünüyor" der (Bölüm 3.3 kuralı). Kooperatif yetkilisinin rolü telefonda hatırlanır (internet yokken çiftçi ekranına düşmez); kooperatif panelinin verileri için internet gerekir. Henüz yapılmayanlar: yarım formun taslağının saklanması, "Yeni sürüm hazır • Yenile" bildirimi, diğer kayıtların da kuyruğa alınması, çakışma karşılaştırma ekranı. Veritabanı değişikliği yok. Testler: birim testi (bekleyen.test.ts, 4), tests/e2e/cevrimdisi.js 7 senaryo (sahte Supabase: Çevrimiçi yazısı; internet gidince süt kaydı saklanır, ekranda görünür, rozet ve şerit; internet yokken yenilemede kopya açılır; internet gelince kendiliğinden gönderilir; tank sayımı saklanmaz, açık mesaj; çıkışta kopya silinir; hiç yüklenmemiş telefonda mesaj ve otomatik yükleme), tests/e2e/swcevrimdisi.js 4 senaryo (derlenmiş sürümde service worker; internet tamamen kesikken sayfa yenileme ve hiç açılmamış başka sayfa fotoğrafıyla açılır; internet gelince Çevrimiçi).
>
> **Sürüm 5.21 – uygulamada yapılan (canlı sitede çalışıyor; veritabanı dosyası yok):** **Süt toplayıcının internetsiz çalışması, 1. adım** (işletme sahibi planı gördü: "İlk adıma başla"; plan: docs/ortak/sut_toplayici_internetsiz_plan.md). Yalnız gerçek toplayıcı hesabında; yöneticide, önizlemede ve örnek modunda yoktur. **Önce telefona, sonra sunucuya:** "Kaydet"e basılan her üyenin sütü ayrı kayıt olarak telefona yazılır, internet varsa hemen gönderilir. Yazılıp kaydedilmemiş sayı da telefonda durur. "Süt yok" işareti aynı sıraya girer. **Söz doğrudur:** ulaşan kayda "kaydedildi", bekleyene "Telefonda saklandı" denir; satırda "Telefonda bekliyor" yazar ve gönderilene kadar düzeltilebilir. Telefonda yer yoksa kaydedildi denmez, sayı kutuda kalır. **Gönderim:** aynı gün ve sağım birlikte gider; sunucu birini kabul etmezse üye üye gönderilir, ötekiler yazılır. Aynı miktar ikinci kez gelirse sunucu atlar. Bağlantı, sunucu arızası ve oturum süresi kesin ret sayılmaz, kayıt bekler. İki pencere aynı kaydı birlikte göndermez. **Kabul edilmeyen kayıt silinmez:** Süt alımı'nın en üstünde nedeni ve iki miktarla durur (yönetici farklı miktar girmiş, üye başka toplayıcıya verilmiş, iki gün geçmiş, toplama düzeni değişmiş); karar kişinindir (Yeniden gönder / Telefondan sil). Toplayıcının bugün ve önceki iki gün sınırı değişmedi; eskisini yönetici girer. **Liste telefonda:** üyelerin adı, numarası ve köyü, rota, toplama düzeni ve son dönem sütü; telefon numarası ve davet kodu saklanmaz; kişiye özel, 30 gün geçerli, çıkışta ve hesap kapatılınca silinir. Liste hiç inmediyse "üye yok" değil "bir kez internete bağlanın" yazar. Hesabı kapatılan toplayıcı gönderilmemiş sayıları ekranda görür. **İnternet isteyenler:** kayıtlı sütü düzeltme, kalite ve antibiyotik kaydı, yem teslimi, sefer saati, konum. **Bilinen sınır:** toplayıcı oturumu uygulama kapanınca biter (Sürüm 4.50 kararı, değişmedi); internet yokken uygulama kapanırsa yeniden giriş için internet gerekir. Kayıtlar telefonda durur, giriş ekranı sayısını söyler. Kendi telefonunu kullanan toplayıcı girişte "oturumum açık kalsın"ı açarsa bu sınır kalkar. **2. adım (ayrı onay, veritabanı dosyası gerekir):** yöneticiye gecikmiş ve çakışan kayıt listesi, kalite kaydının ve yem tesliminin internetsiz yapılması. Hukukçuya gidecek aydınlatma metnine, toplayıcının telefonunda duran üye listesi eklenmelidir. Aynı yayında: Kehribar temasında uyarı şeridi varken hayvan sayfasındaki geri düğmesinin yeri düzeltildi. Kod: src/data/koopBekleyen.ts, src/data/koopKopya.ts, src/pages/koopInternetsiz.ts, src/components/KoopBekleyenKarti.tsx. Test: koopBekleyen.test.ts, tests/e2e/koopinternetsiz.js.
>
> **Sürüm 4.92 – uygulamada yapılan (canlı sitede çalışıyor; 23 Aralık 2026):** **Süt kaydı kaybolmaz** (23 Aralık 2026; ChatGPT'nin 4.89 denetimi ve Claude'un kontrolü). **Birleştirme:** her kutunun form açıldığındaki değeri de saklanır; dokunulmayan kutu yazılmaz, başka telefonun ölçümü, buzağı sütü ve notu kalır (sutBirlestir.ts). **Çakışma:** aynı değer iki telefonda farklı değiştiyse yazılmaz; iki değer gösterilir, "Kayıtlı olanı göster" veya "Benimkini yaz" seçilir. Kayıt sunucudaki sürüm numarasıyla yazılır; arada başkası yazdıysa yeniden okunup birleştirilir. **Reddedilen kayıt** silinmez: nedeniyle telefonda kalır; Süt sayfasındaki "Gönderilemeyen süt kayıtları" kartından yeniden gönderilir veya silinir, diğer sayfalarda uyarı şeridi çıkar. **Bozuk kayıt** ayrı yere alınır, sağlamların gönderilmesini engellemez. Kayıt yazılıp ekran yenilenemezse "kaydedilemedi" denmez. **Sınır:** yalnız süt kayıtları bekletilir; eski sürümü açık kalan telefon yenilenene kadar eski biçimde yazar. Rapor: docs/ortak/kayit_kaybi_492.md.
>
> **Sürüm 4.93 – uygulamada yapılan (canlı sitede çalışıyor; 23 Aralık 2026):** **Süt kaydında kesinleşen kurallar.** **İlaçlı süt:** eski ekran başka telefonun ilaçlı işaretini kaldıramaz; süt beklemesi süren tedavi varsa sunucu ölçümü "ilaçlı" yazar. **Toplu girilen miktar:** ineklerin ölçümü, elle girilen sabah, akşam veya gün toplamının yerine ancak iki miktar gösterilip onay alınarak geçer. **Son ölçüm silinince** ölçümlerden gelen toplam da silinir, elle girilen kalır. **"Benimkini yaz"** yalnız ekranda görülen değerleri onaylar; değer yeniden değişirse yeniden sorulur, çakışmaların hepsi listelenir. **Bekleyen ve gönderilemeyen kayıtlar tek listededir;** silinen kayıt gönderilmez, yapısı bozuk satır sağlamları durdurmaz. Kayıt mesajı sunucuya gerçekten yazılan miktarı gösterir. Yalnız sabahı ya da yalnız akşamı kayıtlı gün, formda sabah/akşam olarak açılır; not değiştirmek o sağımı silmez. Aynı adlı inekler uyarıda küpe numarasıyla ayrılır. Telefon ve veritabanı aynı kuralı 200 ortak örnekle sınar. Rapor: docs/ortak/kayit_kaybi_493.md.
>
> **Sürüm 4.97 – uygulamada yapılan (canlı sitede çalışıyor; 23 Aralık 2026):** **İlaçlı süt:** elle ayrılmış ilaçlı miktar, toplam aynı kalsa bile sormadan **azalmaz**; form, internetsiz kayıt ve sonradan gönderme aynı soruyu sorar, veritabanı da onaysız azaltmayı yapmaz (78. dosya). Ayrılan ilaçlı süt yeni toplamdan büyükse kayıt yazılmaz. **Onay:** ekrandaki yazıya değil; gün, sağım, hayvan kimliği, alan ve değerlere bağlıdır. Görülen değer değişirse yeniden sorulur; ilgisiz not değişikliği yeni onay istemez. **Son ölçüm silinince** o sağımın toplamının da silineceği sorulur. **Yuvarlama:** her ölçüm ve her sağım ayrı ayrı 0,1 litreye yuvarlanıp toplanır (telefon ve veritabanı aynı). **İnternetsiz kayıt:** her kayıt telefonda kendi satırında durur; iki sekme birbirinin kaydını silemez. Canlıdaki eski liste ilk açılışta kayıpsız taşınır. **Kayıt değiştirmeden önce** ölçümlerin tamamı okunamazsa kayıt yapılmaz. Ayrıntı: docs/ortak/kayit_kaybi_497.md.
>
> **Sürüm 4.98 – uygulamada yapılan (canlı sitede çalışıyor; 23 Aralık 2026):** 4.97'deki ilaçlı süt kuralı genişledi. **Günün ilaçlı sütü hiçbir yoldan sormadan azalmaz**: elle ayrılmış miktar, ineklerin ölçümü, ölçümün silinmesi ve günlük form aynı soruyu (gün, sağım, eski ve yeni litre) sorar. Onay yalnız görülen iki miktar içindir; "ayrı tanka koydum" onayı bunun yerine geçmez. Günlük formdan, ineklerin ölçümündeki ilaçlı miktarın altına **onayla da** inilemez; önce ölçüm düzeltilir. Kural veritabanında tetikleyiciyle de vardır (79. dosya); açık kalmış eski sayfa da ilaçlı sütü azaltamaz. **İnternetsiz kayıt:** telefondaki eski liste artık silinmez, yalnız okunur; işi biten kayıt ayrıca işaretlenir. Kayıt değiştirmeden önceki okumada kesin satır sayısı gelmezse ya da okurken değişirse kayıt yapılmaz. Ayrıntı: docs/ortak/kayit_kaybi_498.md.
>
> **Sürüm 5.1 – uygulamada yapılan (23 Aralık 2026):** **Yeni gün.** O günün inek ölçümlerinde ilaçlı süt varsa gün satırı bundan az ilaçlı sütle oluşturulamaz: uygulama nedenini söyler, veritabanı da (81. dosya) eksik miktarı ölçümlere yükseltir, güne sığmıyorsa kaydı reddeder. Süt günü başka tarihe ya da işletmeye taşınamaz ve tek başına silinemez; örnek veri temizleme ve işletme silme eskisi gibidir. **İnternetsiz sıra.** "Bitti" bilgisi kaydın anahtarından ayrı tutulur (agrovia_bitti\_…); geç kalan sekme silinen ya da gönderilen kaydı geri getiremez. Telefonda yer yoksa eski listeye geri yazılmaz: kayıt çıkarılamadı sayılır, yer açılması istenir; sunucuya yazılmış kayıt aynı sayfada yeniden gönderilmez.
>
> **Sürüm 5.22 – canlıda (25 Aralık 2026) (89. dosya):** **Süt kaydını silme** (25 Aralık 2026; işletme sahibi: "denemek için 200 litre süt girdim, sonra silemedim"). 81. dosya tek günün silinmesini kapatmıştı, yerine yol yoktu. **Çiftlik:** kaydı olan gün açılınca tarihin altında "Bu kaydı sil"; miktarı ve silinecek inek ölçümü sayısını yazıp sorar. Yalnız sahip ve yönetici siler. Kapatılmış ayın, başka telefonun bu arada değiştirdiği ve teslim edilmiş sütün kaydı silinmez (silince teslimatlar girilen sütten fazla kalacaksa önce teslimat iptal edilir ya da miktar düzeltilir). O günün inek ölçümleri de silinir. İnternet yokken ya da o günün telefonda bekleyen kaydı varken silinmez. Silinen kayıt İşlem geçmişi'nde görünür. **Kooperatif:** yönetici Süt alımı'nda üyenin kutusuna dokununca altında "Kaydı sil" çıkar; yalnız o üyenin kaydını siler, Agrovia'ya bağlı üyede gerekçe sorulur. Süt toplayıcı silemez.
>
> **Sürüm 5.2 – uygulamada yapılan (23 Aralık 2026):** **Var olan gün.** Ölçüm sonradan yazılır, değişir ya da ilaçlı işaretlenirse veritabanı (82. dosya) işlem sonunda günün ilaçlı sütünü ölçümlere yükseltir; güne sığmıyorsa bütün kaydı reddeder. Elle ayrılmış fazla miktar korunur, hiçbir gün kendiliğinden azaltılmaz. **Eski uyuşmayan günler** değiştirilmez: ilaçlı farkı satılabilir sütten ve tanktan düşülür, Süt ekranında gün gün listelenir ve düğmeyle o gün açılıp düzeltilir. Form, ilaçlı miktar değişmese de ölçümlere bakar. **İnternetsiz sıra.** Kaydın "bitti" işareti yalnız ayrı anahtara yazılınca tamamdır. Yer yoksa kayıt yeniden gönderilmez, "tamamlanmadı" diye görünür, yer açılınca kendiliğinden kapanır.
>
> **Sürüm 5.3 – uygulamada yapılan (23 Aralık 2026):** **İnternetsiz sıra, iki sekme.** Kaydın durumu yalnız telefondaki ortak işaretten okunur, sekmenin kendi belleğine bağlı değildir. Silinen kaydın işareti yazılamıyorsa hiçbir şey değişmez, kayıt görünür kalır ve yer açılması istenir. Gönderim önce ortak yere yazılır; yazılamıyorsa kayıt gönderilmez, öteki sekme gönderilmekte olan kaydı atlar. **Toplu ölçüm.** İşlemde dokunulan bütün günler işlem sonunda hep aynı sırada kilitlenir. Yine de kilitlenme olursa uygulama günü yeniden okuyup en çok beş kez dener; olmazsa kayıt telefonda bekler ve az sonra kendiliğinden gönderilir.
>
> **Sürüm 5.4 – uygulamada yapılan (23 Aralık 2026):** **Tek sahip kuralı.** Bekleyen kaydı göndermek de silmek de önce o kaydın sahipliğini almayı gerektirir; aynı anda yalnız bir sekme sahip olabilir (tarayıcı kilidi, yoksa IndexedDB). "Bitti" bilgisi bir kez yazılınca hiçbir yol geri alamaz. Kayıt gönderilirken Sil'e basılırsa "silindi" denmez, gönderilmekte olduğu söylenir. Sahiplik alınamıyorsa kayıt ne gönderilir ne silinir; telefonda durur ve yeniden denenir. 5.3'teki geçici "gönderiliyor" işareti kaldırıldı (**değişti**).
>
> **Sürüm 5.5 – uygulamada yapılan (23 Aralık 2026):** Sahiplik artık **her tarayıcıda** IndexedDB'ye yazılır; tarayıcı kilidi varsa ona ek olarak kullanılır (**değişti**: 5.4'te ikisinden biri kullanılıyordu). Sahiplik süresi, bir isteğin en uzun süresi (10 dakika) üstüne yenileme aralığı ve pay eklenerek hesaplanır; istek gönderilmeden hemen önce sahiplik bir kez daha denetlenir. Bilinen sınır: denetimden sonra, istek yola çıkarken 10 dakikadan uzun donan sekme.
>
> **Sürüm 4.94 – uygulamada yapılan (canlı sitede çalışıyor; 23 Aralık 2026; veritabanı dosyası yok):** **Ortak telefon.** 4.09'daki telefondaki kopya kuralı **değişti**: kopya 30 gün geçerlidir (işletme sahibinin kararı, 23 Aralık 2026); daha eskisi internetsiz açılmaz ve silinir ("30 günden eski" yazısı). Sunucu kişinin üyeliğini veya hesabını reddederse kopya hemen silinir; geçici sunucu hatası (yoğunluk, arıza) kopyayı sildirmez ve "erişim yok" sayılmaz. İnternetsiz çıkışta da oturum telefondan silinir; yarıda kalan çıkış sonraki açılışta tamamlanır; çıkış anında süren yükleme kopyayı geri yazamaz. Gönderilmemiş süt varken çıkışta sayı söylenip sorulur; çıkılırsa kayıt telefonda, yalnız o kişiye bağlı kalır. **Sınırlar.** Cari hareket 50.000 (yeniden eskiye okunur), süt günü 8.000, teslimat 20.000; dolarsa uyarı şeridi çıkar. Kalite primi işlenen üyeler sayfa sayfa okunur. **Yetki testi.** supabase/tests/yetki_matrisi_testleri.sql: 10 rol ve girişsiz ziyaretçi × 58 tablo ve 134 işlev; açık bulunmadı; yeni tablo ve işlevler teste kendiliğinden girer. Fotoğraf deposu izinleri ve canlı veritabanı bu testle sınanmadı. Ayrıntı: docs/ortak/ortak_telefon_494.md.

# 4. TASARIM SİSTEMİ VE ARAYÜZ İLKELERİ

**İlgili bölümler:** 31, 36, 6, 23.1 (bkz. Konu haritası).

Bu bölüm, uygulamanın ahırda, güneş altında, bazen eldivenle ve tek elle kullanılacağı gerçeğine göre yazılmıştır. Arayüz sade, büyük ve hızlı olmalı; profesyonel görünüm bu sadelikten ödün verilerek elde edilmemelidir. Aşağıdaki kurallar tüm ekranlar için bağlayıcıdır.

## 4.1 Beş temel ilke

1.  **Bir ekran, bir iş.** Her ekranın tek bir ana amacı ve tek bir ana butonu olur. İkincil işlemler açılır bölümlere veya "Diğer" menüsüne gider.

2.  **Önce hız.** Günlük işler (süt girişi, yem girişi, tohumlama, doğum, ilaç uygulandı) en fazla 3 dokunuş ve 30 saniye içinde bitmeli. Varsayılan değerler (bugünün tarihi, son kullanılan boğa, son girilen yem) hazır gelmeli.

3.  **Başparmak bölgesi.** Sık kullanılan butonlar ekranın alt üçte birinde; bilgi ve özetler üstte. Kaydet butonu her zaman ekranın altında sabit durur.

4.  **Okunabilirlik güneş altında.** Yüksek kontrast, büyük yazı, renk yanında simge ve etiket. İnce gri yazı, soluk renkler ve yalnızca renkle anlatılan durum kullanılmaz.

5.  **Hata yapmak kolay, geri almak daha kolay.** Kayıttan sonra alt kısımda 5 saniyelik "Kaydedildi • Geri al" bildirimi; kalıcı ve geri alınamaz işlemlerde (hayvan çıkışı, demo temizleme) fotoğraflı onay ekranı.

> **Sürüm 3.9 – uygulamada yapılan (canlı sitede çalışıyor):** **Görsel dil – gerçek fotoğraf kuralı:** Arayüz profesyonel bir SaaS ürünü gibi görünür; görseller çizgi film, emoji veya CSS ile çizilmiş şekil değil, **gerçek, yüksek kaliteli fotoğraflardır** (büyükbaş hayvan, ahır, süt, yem/saman, tarla, hava/manzara).

- Fotoğraflar telif açısından serbest kaynaklardan (Pexels Lisansı; atıf zorunlu değil) alınır veya işletme sahibinin kendi fotoğraflarıdır. Kaynak listesi public/foto/KAYNAKLAR.md dosyasında tutulur.

- Fotoğraflar çalışma anında dış siteden **yüklenmez** (Sürüm 3.3 kuralı): küçültülüp WebP olarak uygulama paketine gömülür, iki boyutta (800 ve 1280 px, tanesi yaklaşık 20–250 KB) ve ekran genişliğine göre seçilir (srcset). Toplam yaklaşık 2,5 MB.

- Fotoğrafın üzerindeki yazı her zaman okunur olmalı: alttan koyulaşan geçiş katmanı ve yazı gölgesi kullanılır. Fotoğraflar süs içindir; ekran okuyucudan gizlenir (alt="").

- Her yayında kırık görsel kontrolü yapılır (tüm fotoğraf adresleri 200 dönmeli; tarayıcı testinde görselin gerçekten yüklendiği doğrulanır).

- Hayvan kartlarında, hayvanın kendi fotoğrafı yüklenmemişse genel bir inek fotoğrafı **gösterilmez** (yanıltıcı olur); işletme sahibi hayvanın fotoğrafını ekleyince o görünür.

## 4.2 Tasarım belirteçleri (design tokens)

Renkler, yazı boyutları ve aralıklar kod içinde tek bir yerde (Tailwind teması veya CSS değişkenleri) tanımlanır; bileşenler bu değerleri kullanır, sabit renk kodu yazılmaz.

| **Belirteç**     | **Açık tema**                                        | **Kullanım**                                         |
|------------------|------------------------------------------------------|------------------------------------------------------|
| Ana renk (yeşil) | \#2E6B3A                                             | Ana butonlar, seçili sekme, başlıklar                |
| Toprak           | \#7A5230                                             | İkincil vurgular, alt başlıklar                      |
| Zemin            | \#FFFFFF / krem \#F7F3EA                             | Sayfa ve kart zemini                                 |
| Metin            | \#1B1B1B                                             | Gövde metni (zemine kontrast ≥ 7:1)                  |
| İkincil metin    | \#4A4A4A                                             | Açıklamalar; daha açık gri kullanılmaz               |
| Başarı / aktif   | \#2E7D32 + onay simgesi                              | Aktif hayvan, tamamlandı                             |
| Uyarı            | \#B45309 + ünlem simgesi                             | Yaklaşan işlem, kritik stok                          |
| Tehlike          | \#C62828 + çarpı simgesi                             | Ölü, bekleme süresi, gecikmiş                        |
| Bilgi            | \#1565C0 + bilgi simgesi                             | Kesildi/satıldı, bilgilendirme                       |
| Grafik serileri  | Toplam \#2E6B3A • Satılan \#1565C0 • Buzağı \#B45309 | Süt grafiği; yem gruplarında da aynı aileden üç renk |

- **Yazı:** sistem yazı tipi veya Inter. Gövde metni 17 px, ikincil metin 15 px (altına inilmez), kart başlığı 20 px, sayfa başlığı 24 px, ana paneldeki büyük rakamlar 32–40 px. Satır yüksekliği 1,4–1,5.

- **Aralık:** 8 px ızgarası (8, 16, 24, 32). Kart iç boşluğu 16 px, kartlar arası 12–16 px.

- **Köşe ve gölge:** kartlarda 16 px köşe yuvarlaklığı, hafif gölge; butonlarda 12 px.

- **Koyu tema:** aynı belirteçlerin koyu karşılıkları; kontrast kuralları koyu temada da geçerli.

- **Güneş modu (isteğe bağlı):** Ayarlar'dan açılan, kontrastı en yükseğe çıkaran tema (beyaz zemin, siyah metin, kalın kenarlar).

> **Tema notu (3.5):** Yukarıdaki değerler "Klasik Çiftlik" temasıdır. Klasik Çiftlik, Gece, Güneş ve Doğal temalarının tüm belirteçleri Bölüm 31.1'deki tabloda tanımlıdır. "Güneş modu" artık ayrı bir anahtar değil, Güneş temasıdır.
>
> **Sürüm 4.38 – uygulamada yapılan (canlı sitede çalışıyor):** **Yeni görünüm: Sakin Çiftlik (tasarım v2, Aşama 1)** (15 Aralık 2026; işletme sahibinin verdiği üç temalı tasarım şartnamesi UC_TEMA_PROMPTU.md ve sahibin kararları). Ayarlar › **Görünüm** satırı alttan açılan bir pencere açar: tema kartları (önizlemeli; **Sakin Çiftlik** ve **Klasik**), Klasik için **Renk** (Klasik Çiftlik, Doğal, Yeşil Vadi, Yeşil Vadi – Geniş), **Mod** (Sistem / Açık / Koyu) ve **Güneş modu** anahtarı; seçim anında uygulanır, altta "Tema değişti – Geri al" çıkar. **Kararlar:** (1) Varsayılan **Klasik (Yeşil Vadi)** kalır; Sakin yalnız seçilince açılır; daha önce tema seçmiş herkes Klasik'te kendi renginde sürer (Gece → Klasik + Koyu, Güneş → Klasik + Güneş modu, Sistem → Klasik Çiftlik + cihazın açık/koyu ayarı). (2) Sakin'de **kartlar, tablolar ve grafikler Klasik'teki yerinde** durur (Ana Panel kart düzeni ve Hayvanlar listesi aynı); yalnız renk, yazı, köşe ve çizgiler değişir. Bilgisayarda (≥1100 px) yan menü ve iki sütunlu panel sürer, telefondan farklıdır. (3) **Süt girişi her görünümde satır sayaçlarıyla:** her satırda solda ad ve "Dün: 11 L" ipucu, sağda 48 px − ve + düğmeleri ve ortada yazılabilir büyük rakam; altta "Tanka giden" özeti, Kaydet hep görünür (sahibin isteği). **Sakin renkleri:** bej zemin \#F2F0EA, beyaz yüzey, metin \#1F1E1B, tek vurgu yeşili \#2E6B3A; koyu modda \#141412 zemin; çerçeve rengi okunabilirlik ölçümünde 3:1'i tutması için \#86847C (şartnamede \#8E8C84 idi, 2,98:1 çıktı). Gölge, renk geçişi ve cam efekti yok. **Teknik:** tercih yalnız bu cihazda saklanır (localStorage agrovia_gorunum; veritabanına yazılmaz, yeni SQL yok); \<html\> üzerinde data-gorunum, data-theme (her zaman açık/koyu olarak çözülür), data-gunes; Klasik'te ayrıca eski data-skin. Açılışta yanlış renk görünmesin diye index.html'deki ilk boyama betiği aynı kuralları uygular (CSP özeti güncellendi). Belirteçler src/styles/tokens/ (temel, sakin, klasik, gecis) ve src/styles/v2.css; yeni bileşenler src/components/ui/v2.tsx (Grup, ListeOgesi, Rozet, DurumNoktasi, UyariKutusu, Fis, Iskelet) ve SayacSatiri; bileşen vitrini /vitrin (yalnız geliştirme ve önizleme adreslerinde). Space Grotesk başlık yazı tipi yalnız Klasik'te yüklenir. Sıradaki aşamalar (sahip onaylayınca): Toprak ve Işık, Net Kontrol temaları, sonra sağlamlaştırma ve görsel testler. Testler: gorunum.test (5), kontrast.test, e2e gorunum.js (7; varsayılan Klasik, seçici ve Geri al, Sakin'de kartlar aynı sırada, Hayvanlar satırı, sayaç 48 px, koyu mod kalıcı, bilgisayarda iki sütun); eski panel testleri Klasik'te çalışır.
>
> **Sürüm 4.39 – uygulamada yapılan (canlı sitede çalışıyor):** **Eski tema listesi geri geldi; Sakin bu listeye eklendi** (15 Aralık 2026; işletme sahibi: "eski temalarım kaybolmuş, Sakin benim arayüze uyarlanmamış"). 4.38'deki ayrı "Görünüm" penceresi (tema kartları, Renk, Mod, Güneş modu anahtarı, Geri al) **kaldırıldı**. Ayarlar › **Görünüm ve tema** kartı eskisi gibi: Sistem, Klasik Çiftlik, Gece, Güneş, Doğal, Yeşil Vadi (varsayılan), Yeşil Vadi – Geniş ve yeni **Sakin Çiftlik** ile **Sakin Gece** (Sakin'in koyu hâli). Seçim yine **hesaba kaydedilir** (user_preferences, "skin"; başka cihazda da aynı tema; yeni SQL yok); cihazdaki kopya yalnız açılışta doğru rengi boyamak için. **Sakin, işletmenin arayüzüne uyarlandı:** sayfa başlıklarındaki fotoğraflar (Hayvanlar vb.) ve ana paneldeki yeşil karşılama kartı Sakin'de de durur (karşılama kartı düz çiftlik yeşili, gölge ve renk geçişi yok; Sakin Gece'de koyu yeşil); üst çubukta işletme adı kesilmeden görünür. Ekranların yerleşimi bütün temalarda aynıdır. **Süt girişi** bütün temalarda aynı: − / + satır sayaçları ve altta hep görünen Kaydet (sahip onayladı: "hepsinde bu şekilde kalabilir"). Testler: gorunum.test (6), e2e gorunum.js (7; 9 temanın listede olması, Sakin ve Doğal seçimi, Sakin Gece yenilemede kalıcı), panorama.js eski düğmeyle.

## 4.3 Dokunma alanı ve erişilebilirlik ölçüleri

- Erişilebilirlik standardı (WCAG 2.2 AA) en az 24×24 px dokunma alanı ister. Bu uygulamada saha koşulları nedeniyle daha yüksek ölçü kullanılır: **tüm dokunulabilir öğeler en az 48×48 px**, ana butonlar ve hızlı işlem butonları **en az 56 px yüksekliğinde ve tam genişlikte**.

- Yan yana dokunulabilir öğeler arasında en az 8 px boşluk.

- Metin kontrastı en az 4,5:1 (WCAG AA); ana rakamlar, uyarılar ve buton yazıları için hedef 7:1.

- Odak göstergesi görünür olmalı; ekran okuyucu için butonlarda anlamlı etiketler (aria-label) bulunmalı.

- Telefonun yazı büyütme ayarı açıldığında (%130) ekran bozulmamalı, yatay kaydırma oluşmamalı.

## 4.4 Yerleşim ve gezinme

- **Alt navigasyon (5 sekme):** Ana Panel, Süt, Hayvanlar, Finans, Diğer. Simge + yazı birlikte; seçili sekme ana renk ve kalın yazı.

- **Diğer menüsü:** Kooperatif Karnesi, Soy Ağacı, Üreme ve Doğum, Aşı ve İlaç, Yem ve Rasyon, Besi, Görevler, Raporlar, Yardım, Ayarlar. Büyük satırlar, simgeli liste.

- **Hızlı işlem butonu (+):** Ana Panel, Süt, Hayvanlar ekranlarında sağ altta yuvarlak "+" butonu. Dokununca alttan açılan panelde (bottom sheet) büyük seçenekler: Süt Gir, Yem Gir, Kızgınlık/Tohumlama, Doğum, Hayvan Ekle, Gider/Gelir.

- **Üst çubuk:** işletme adı, bağlantı durumu (çevrimdışıysa turuncu şerit), bildirim zili (okunmamış sayısı), profil. Üst çubukta sık kullanılan işlem butonu bulunmaz.

- **Detay ekranları:** üstte geri oku ve başlık; altta sabit ana buton (ör. "Kaydet", "Tohumlama gir").

- **Seçimler ve onaylar:** ekranın ortasında açılan pencereler yerine alttan açılan paneller kullanılır (başparmağa yakın).

- **Masaüstü:** alt navigasyon sol kenar menüsüne dönüşür; listeler tabloya, alttan açılan paneller sağ yan panele dönüşür. Mobil öncelikli tasarım bozulmadan genişler.

## 4.5 Form kalıpları

- Tek sütun; her alanın üstünde kalıcı etiket (yer tutucu yazı etiket yerine kullanılmaz).

- **Sayı girişi:** sayısal klavye açılır (inputmode="decimal"); litre, kg ve çuval alanlarında büyük "−" / "+" düğmeleri; son girilen değer gri öneri olarak görünür.

- **Seçimler:** 2–5 seçenek için açılır liste (dropdown) yerine büyük segment düğmeleri veya çipler (ör. Çuval \| Kg, Gebe \| Gebe değil, Dişi \| Erkek). Uzun listeler için arama özellikli alttan açılan panel.

- **Tarih:** varsayılan bugün; "Bugün", "Dün" kısa yolları; takvim yalnızca gerekirse.

- **Hayvan seçici:** arama kutusu (küpe no veya isim), altında fotoğraflı satırlar; en üstte son seçilenler ve bağlama uygun hayvanlar (ör. tohumlamada "Kızgınlıkta olanlar").

- **Çoklu seçim:** büyük onay kutulu satırlar; üstte "X hayvan seçildi" ve "Tümünü seç".

- İsteğe bağlı alanlar "Ayrıntı ekle" altında kapalı durur.

- Doğrulama hatası alanın hemen altında, sade Türkçe ve ne yapılacağını söyleyerek gösterilir ("Akşam sütü 0'dan büyük olmalı").

- Yazılan form taslağı otomatik saklanır; ekrandan çıkıp dönünce kaybolmaz.

## 4.6 Bileşen kütüphanesi

Geliştirme önce bu bileşenlerle başlar; ekranlar bu parçalardan kurulur. shadcn/ui veya eşdeğer bir kütüphane temel alınabilir, ancak ölçüler Bölüm 4.2–4.3'e göre ayarlanır.

| **Bileşen**      | **Açıklama**                                                                                            |
|------------------|---------------------------------------------------------------------------------------------------------|
| HayvanKarti      | Fotoğraf, küpe no, isim, kategori, yaş ve durum rozetleri. Liste, ağaç ve seçicide aynı bileşen.        |
| HayvanSecici     | Arama + fotoğraflı liste + son seçilenler; tekli ve çoklu seçim modu.                                   |
| DurumRozeti      | Renk + simge + kısa yazı (Gebe 245. gün, Boş 87 gün, Tedavide, Bekleme süresinde, Sorunlu).             |
| OzetKarti        | Büyük rakam, başlık, önceki döneme göre değişim; dokununca detay.                                       |
| UyariKarti       | Öncelik rengi, hayvan, işlem ve doğrudan işlem butonu (ör. "Gebe / Gebe değil").                        |
| GrafikKarti      | Başlık, sağ üstte dönem seçici (segment), grafik, lejant, özet satırı; kaydırmalı karuselde kullanılır. |
| PastaGrafik      | Ortada toplam, yanında sayı ve yüzde listesi; dilime veya satıra dokununca filtreli liste.              |
| SureCubugu       | Gebelik ve sütten kesme için ilerleme çubuğu; dolan/kalan süre, kilometre taşları.                      |
| AlttanPanel      | Seçimler, hızlı işlemler ve onaylar için alttan açılan panel.                                           |
| SayiGirdisi      | Büyük sayı alanı, −/+ düğmeleri, birim seçici.                                                          |
| OnayEkrani       | Geri alınamaz işlemler için fotoğraflı, açık özetli onay.                                               |
| Bildirim (toast) | Altta "Kaydedildi • Geri al"; hata ve çevrimdışı bildirimleri.                                          |
| BosDurum         | Simge, tek cümle açıklama ve ilk işlem butonu.                                                          |
| Iskelet          | Yüklenirken içerik şeklinde gri yer tutucular.                                                          |
| CevrimdisiSeridi | Bağlantı yokken üstte turuncu şerit ve açıklama.                                                        |

> **Sürüm 3.8 – uygulamada yapılan (canlı sitede çalışıyor):** Alttan açılan form paneli (BottomSheet) açıldığında odak ilk yazı alanına (otomatik odak işaretli alan, yoksa ilk düğme) gider; yazarken odak hiçbir zaman "Kapat (X)" düğmesine kaymaz. Bu hata canlıda bildirildi ve düzeltildi; tüm formlar için kabul ölçütüdür.

- Hayvanlar sekmesi, "Hayvan ekle" düğmesi ve hızlı işlem menüsünde işletme sahibinin verdiği **inek simgesi** kullanılır; simge temanın rengini alır (maske tekniği).

## 4.7 Ekran durumları

Her ekran ve bileşen şu durumların hepsi için tasarlanmalıdır: **yükleniyor** (iskelet), **boş** (açıklama ve ilk işlem butonu, ör. "Henüz hayvan yok • Hayvan ekle"), **hata** (ne olduğunu ve ne yapılacağını söyleyen mesaj, "Tekrar dene"), **başarılı** (bildirim), **çevrimdışı** (şerit, kayıt yapılamıyorsa buton pasif ve nedeni yazılı), **yetkisiz** (ekran hiç gösterilmez veya "Bu ekran için yetkiniz yok" mesajı).

## 4.8 Hareketler (jestler)

- Kaydırma, sürükleme ve uzun basma eldivenle güvenilir değildir. Bu yüzden **her kaydırma hareketinin bir dokunma karşılığı** olmalıdır: grafik karuselinde sayfa noktaları dokunulabilir ve kartın kenarlarında ok butonları bulunur; soy ağacında yakınlaştırma için +/− butonları vardır.

- Uzun basma yalnızca kısa yol olarak kullanılır; aynı işlem her zaman bir butonla da yapılabilir.

- Kaydırarak silme gibi gizli jestler kullanılmaz.

## 4.9 Dil ve metin

- Sade, günlük Türkçe; çiftçinin kullandığı terimler (kızgınlık, tohumlama, kuruya çıkarma, sütten kesme, düve, tosun). İngilizce veya teknik terim kullanılmaz.

- Buton yazıları fiille başlar: "Süt gir", "Tohumlama kaydet", "Doğum kaydet".

- Sayı biçimi: 1.250,5 L • 12 çuval (600 kg) • ₺4.350,00. Süreler: "8 ay 5 gün (245 gün)".

- Yardım sözlüğü: terimlerin kısa açıklaması (Bölüm 4.12).

> **Sürüm 4.15 – uygulamada yapılan (canlı sitede çalışıyor):** **Kullanım düzeltmeleri – ikinci rapor** (14 Aralık 2026; Paket 3). (1) **Hava kartı:** rüzgâr birimi "km/sa" (km/s saniyede kilometre demektir); basınç deniz seviyesine indirgenmiş değer (pressure_msl, televizyondaki ~1013 hPa), istasyon basıncı değil. (2) **Sekme başlığı sayfaya göre:** "Süt • \<işletme\> • Agrovia"; giriş, kayıt, KVKK gibi girişsiz sayfalarda işletme adı yazmaz; kooperatif panelinde kooperatifin adı yazar. index.html başlığı "Agrovia – Akıllı Çiftlik Yönetim Platformu", paylaşım başlığı/açıklaması (og) eklendi. (3) **"Çıkış" → "Sürüden çıkar":** hayvan sayfasındaki satış/ölüm/kesim düğmesi oturum kapatmayla karışmasın. Kalıcı silme zaten kutuya SİL yazmayı istiyor. (4) **Tarayıcının markasız onay penceresi kalktı:** aşı, tartım ve fotoğraf silme onayı uygulamanın kendi panelinde ("Emin misiniz?" • Vazgeç / Evet, sil). Yeni silme onaylarında components/Onay.tsx'teki onayla() kullanılır, window.confirm kullanılmaz. (5) **Gebelik kontrolü:** sonuç boş başlar, seçmeden kaydedilmez; tohumlama kaydı olmayan hayvana "Gebe" yazılamaz, uyarıda "Tohumlamayı kaydet" bağlantısı var (önceden kayıt "gebe", durum "boş" kalıyordu). (6) **Elle adı yazılan aşının sonraki tarihi hatırlatılır:** aşı türü listede yoksa ("Listede yok, adını yazacağım"), girilen sonraki tarihten 3 gün önce Hatırlatmalar'da aşı adına göre tek satır çıkar; tür listesindeki aşılar eskisi gibi türün hatırlatma süresiyle. (7) **Personel yetkisi olmayan menüyü görmez:** alt menüde Finans yerine Sağlık; Diğer'de "Kooperatif karnesi" gizli. (8) **Süt formu:** 0 olan buzağı/ev/dökülen/ilaçlı alanları düzenlemede boş gelir (önce 0'ı silmek gerekmez; boş = 0). Teslim formunda 1 kg'dan küçük tank farkı "fark yok" sayılır (önerilen miktar tam kiloya yuvarlandığı için sahte +0,5 kg çıkıyordu). (9) **İlaç bekleme rozeti ne kadar kaldığını söyler:** "İlaçlı süt • 2 gün daha" / "bugün son gün"; et beklemesi girildiyse ayrıca "Kesime gitmez • … gün daha". Süre bitince kendiliğinden kalkar. (10) **Kooperatif deposu:** hiç hareketi olmayan (stoğu 0) yem "Azalan yem"e sayılır; "Stoklar yeterli" yanlış yazmaz. (11) **Finans dili:** "elinize geçen para / yatırdığınız"; geçmiş açık aylar "Kapanış bekliyor", kapananlar "Kapandı". Ana panelde "Kooperatif (bugün)" ve karne kartı "… karnesi (geçen ay)" (iki tutarın tarihi karışmasın). **Test kayıtlarının temizliği:** raporu yazan yapay zekânın canlıda bıraktığı TEST kayıtları (çiftlikte 5 TEST hayvanı, 3 süt günü, TEST yemi ve rasyonu, 3 cari satırı; kooperatifte 901–903 TEST üyeleri, onların süt/cari/yem satışı, TEST rotası) için tek seferlik dosya: supabase/tek_seferlik/20261214_test_kayitlari_temizle.sql. Yalnız raporda adı geçen kimlikleri siler, "serkan" hesabına dokunmaz, sonunda sayımları 0 gösterir. Numaralı veritabanı dosyası değildir; işletme sahibi isterse SQL Editor'de bir kez çalıştırır. İşletme sahibinin onayıyla 14 Aralık 2026'da canlıda çalıştırıldı; bütün TEST sayıları 0. Veritabanı değişikliği yok.

## 4.10 Performans

- Zayıf mobil bağlantıda (3G) ana panel 3 saniye içinde kullanılabilir olmalı.

- Fotoğraflar küçültülerek yüklenir; listelerde küçük önizleme kullanılır.

- Grafik kütüphanesi ve soy ağacı yalnızca gerektiğinde yüklenir (lazy load).

- Liste ekranları sayfalama veya sanal liste kullanır; 1.000 hayvanlık işletmede de akıcı çalışır (mimari hedef 500–1.000 hayvan; Bölüm 25 eki).

> **Sürüm 4.51 – uygulamada yapılan (canlı sitede çalışıyor):** **Güvenlik ve hız – dış test raporu 6, 3. grup** (işletme sahibi "3. grup: güvenlik ve hız" dedi). (1) **Bildirim tetikleme koruması:** telefona bildirim fonksiyonu artık yalnız sabah 07:30 zamanlanmış görevinden gelen çağrıda gönderim yapar. Sunucuda rastgele bir jeton üretilir (sistem_jeton tablosu, yalnız sunucu okur; hiçbir dosyada, depoda veya Vercel'de yok); görev bu jetonu "x-agrovia-cron" başlığıyla yollar, fonksiyon uyuşmayan çağrıyı reddeder. Jeton yokken (65. dosya çalıştırılmadan) eski davranış sürer. (2) **Veritabanı:** \_koop_uye_koru() fonksiyonuna sabit search_path (son açık uyarı; public şemasında search_path'i sabit olmayan fonksiyon kalmadı); push_plan(farm_id) dizini. (3) **e-Devlet küpe sorgusu sınırı:** kullanıcı başına 10 dakikada 20, günde 300 sorgu (kupe_sorgu_izin; sorgular 2 gün sonra silinir, yalnız zaman tutulur, küpe numarası tutulmaz). Sınır aşılınca "birkaç dakika sonra deneyin" / "yarın deneyin; toplu kayıt için e-Devlet hayvan listesi (PDF)" mesajı ve elle yöntem çıkar. (4) **Veri yükleme tavanı uyarısı:** bir kayıt türü okuma üst sınırına ulaşırsa (ör. 20.000 hayvan, 3.000 teslimat) uygulamanın üstünde "kayıt sayısı çok fazla: … en eskileri gösterilmiyor (raporlar ve toplamlar eksik olabilir)" şeridi çıkar; önceden sessizce kesiliyordu. Bağımsız tablolar zaten paralel, büyük tablolar (hayvan süt ölçümü 120 gün, yem tüketimi 35 gün, görevler 60 gün) tarih aralığıyla çekiliyordu; değişmedi. (5) **Daha hızlı ilk açılış:** az kullanılan sayfalar (Finans, Fiyatlar, İşlem geçmişi, Raporlar, Üreme, Ayarlar, Diğer, Bilgi köşesi, kayıt, şifre ve yasal metinler) yalnız açıldığında yüklenir; React, Supabase ve ikon kütüphaneleri ayrı parçalarda (güncellemede yeniden inmez). Ana dosya 1,13 MB'tan 0,72 MB'a indi. İnternetsiz açılış etkilenmez (bütün parçalar telefona önceden alınır; test edildi). Henüz yok: bildirim planının sunucuda üretilmesi (bugün plan uygulama açıldıkça yazılıyor; uygulama 14 gün açılmazsa bildirim kesilir) – hatırlatma kurallarının veritabanına taşınmasını gerektirir, ayrı iş. **65. veritabanı dosyası** 20270202000001_guvenlik_hiz.sql. Canlıda geri alınan denemeyle doğrulandı (jeton üretildi, sabah görevi başlığı taşıyor, 21. sorgu reddedildi, dizin ve search_path yerinde). Sıra: önce bildirim fonksiyonu yeni hâliyle yayınlanır, sonra dosya çalıştırılır. **Etkilenen ve kontrol edilenler:** bildirim fonksiyonu ve sabah görevi, e-Devlet küpe sorgusu, veri yükleme, uygulama kabuğu, sayfa yönlendirme, internetsiz açılış (service worker), güvenlik başlığı (CSP). Testler: tsc, eslint, vitest, madge, e2e tamamı, swcevrimdisi ve csp (derlenmiş sürüm). (Güncelleme, Sürüm 4.54: Sürüm 4.52'de pratik çözümle yapıldı – plan 31 gün, işletmede kim açarsa herkesinki yenilenir, bitmeden uyarı; Bölüm 18.)
>
> **Sürüm 5.35 – uygulamada yapılan (30 Aralık 2026; canlıda; veritabanı dosyası yok):** **Açılış ekranı.** İşletme sahibi ilk açılıştaki beyaz ekran yerine çok gerçekçi, dikey bir animasyon istedi; inekli videoyu kendisi seçti (Gemini ile üretildi). **Kurallar:** (1) İlk kare sayfanın içine gömülüdür, stil ve kod beklenmeden çizilir. (2) Video (public/acilis, en çok 80 KB webm, 130 KB mp4) yalnız yeterli internette iner; 3G ve altında, veri tasarrufunda ve "hareketi azalt" açıkken yalnız fotoğraf kalır. iPhone bağlantı hızını bildirmediği için orada hız ayrımı yapılamaz. (3) İlk gerçek sayfa çizilince kapanır; yükleniyor iskeleti sayfa sayılmaz, uygulama başladıktan sonra en geç 8 saniyede kapanır. (4) Dosyalar 8 saniyede inmezse "İnternet yavaş görünüyor" yazısı çıkar. (5) Video değişirse dosya adı da değişir (inek-2), çünkü telefonda kalıcı saklanır. Kod: index.html, src/lib/acilis.ts, vite.config.ts (acilisEkrani). Test: tests/e2e/acilis.js.
>
> **Sürüm 5.37 – uygulamada yapılan (30 Aralık 2026; canlıda; veritabanı dosyası yok):** **Açılış ekranı net.** İşletme sahibi 5.35 görüntüsünü telefonda çok düşük kaliteli buldu: gömülü fotoğraf 306, video 480 pikseldi, iPhone ekranı yaklaşık 1.200 piksel. **Yeni kural (5.35'in 2. kuralının yerine geçer):** (1) Sayfaya gömülü fotoğraf 540 pikseldir (en çok 18 KB), hemen görünür. (2) Üstüne 1.080 piksellik net fotoğraf gelir (inek-2.webp, en çok 90 KB); veri tasarrufunda ve 3G'de inmez. (3) 720 piksellik video (en çok 320 KB webm, 340 KB mp4) yalnız net fotoğraf 0,7 saniyeden kısa sürede indiyse başlar; iPhone bağlantı hızını bildirmediği için hız böyle anlaşılır. "Hareketi azalt" açıkken video inmez. (4) Ölçüm (yavaşlatılmış telefon, yerel derleme): iyi 4G'de açılış uzamadı, orta 4G'de yaklaşık 0,25 saniye, zayıf 4G'de yaklaşık 0,1 saniye uzadı. (5) Dosya değişirse adı da değişir (inek-3).

## 4.11 Sahada test ölçütleri

Her aşamanın sonunda uygulama gerçek ortamda (ahırda, gün ışığında, tek elle ve mümkünse iş eldiveniyle), 360 px genişliğindeki bir telefonda denenir. Hedef süreler:

| **Görev**                                | **Hedef süre** | **En fazla dokunuş** |
|------------------------------------------|----------------|----------------------|
| Günlük süt girişi (sabah ve akşam)       | 15 sn          | 4                    |
| Kızgınlık kaydı                          | 15 sn          | 3                    |
| Tohumlama kaydı                          | 20 sn          | 4                    |
| Gebelik kontrolü sonucu (uyarıdan)       | 5 sn           | 2                    |
| Doğum kaydı (tek yavru)                  | 30 sn          | 6                    |
| Yem tüketimi girişi                      | 15 sn          | 4                    |
| İlaç uygulandı işareti                   | 5 sn           | 2                    |
| Bir hayvanın kartını bulma (küpe no ile) | 10 sn          | 3                    |

> **Hayvan bazlı süt modunda hız hedefi (3.5):** Tablodaki 15 sn hedefi tank bazlı toplu giriş içindir. Hayvan bazlı modda (Bölüm 25.2) 15 sağmal inek için sabah veya akşam girişi en fazla 2 dakika sürmelidir: liste sağım sırasına göre dizilir, sayı yazılınca imleç bir sonraki ineğe geçer, dünkü değer gri öneri olarak görünür.

## 4.12 Uygulama içi eğitim ve yardım

- **İlk açılış turu:** 4–5 adımlık, atlanabilir tanıtım (ana panel, + butonu, süt girişi, hayvan listesi, uyarılar). Ayarlar'dan tekrar başlatılabilir.

- **Ekran ipuçları:** bir ekran ilk kez açıldığında ilgili öğeyi gösteren tek cümlelik ipucu balonu; "Anladım" ile kapanır, bir daha çıkmaz.

- **Yardım (?) simgesi:** her modül başlığında; dokununca alttan açılan panelde kısa açıklama, adım adım anlatım ve varsa kısa animasyon.

- **Boş durum rehberliği:** boş ekranlar ne yapılacağını anlatır ve ilk işlemi başlatan buton içerir.

- **Deneme modu:** demo verisiyle pratik yapma; ekranda "Deneme modu" etiketi.

- **Sözlük:** kızgınlık, tohumlama, gebelik kontrolü, kuruya çıkarma, sütten kesme, bekleme süresi, mahsup, cari bakiye gibi terimlerin sade açıklamaları.

- İlk tur, ipuçları ve boş durumlar Aşama 1A'da; yardım merkezi, animasyonlar ve sözlük Aşama 2'de.

> **Sürüm 3.44 – uygulamada yapılan (canlı sitede çalışıyor):** **Başlangıç rehberi ve Yardım merkezi yapıldı** (işletme sahibinin isteği). **Başlangıç rehberi:** gerçek hesapla ilk girişte (kurulum sihirbazından sonra) **bir kez** "Rehberi başlat / Şimdi değil" diye sorulur. Rehber ekranın altında (bilgisayarda sağ altta) duran bir kutudur: adım başlığı, neden önemli olduğu, "Nasıl yapılır" maddeleri ve **"Şimdi dene"** düğmesi (ilgili formu açar, rehber küçülür). Kullanıcı kaydı gerçekten yapınca adım kendiliğinden **"Yapıldı"** olur (hayvan kaydı, süt, yem alımı, üreme kaydı, aşı/tedavi). **Önceki / Sonraki**, **"Tüm adımlar"** listesiyle istenen adıma atlama, küçültme, ilerleme çubuğu ve en sonda **"Tamamlandı"** ekranı vardır; "Rehberi bitir" deyince bir daha açılmaz. × ile kapatırken "kapat / küçült" sorulur. Adımlar: Ana panel, Hayvan kaydı, Günlük süt, Yem alımı (sahip/yönetici), Kızgınlık ve tohumlama, Aşı ve ilaç, Kooperatif carisi ve gelir-gider (sahip/yönetici), Hatırlatmalar ve görevler, Personel hesabı (yalnız sahip), Grafikler-raporlar-görünüm. Kaldığı adım ve yapılanlar **kullanıcıya özel** saklanır (user_preferences.gorunum içinde rehber; SQL gerekmez); sayfa yenilense de devam eder. **Ayarlar \\ Yardım ve rehber \\ "Rehberi baştan başlat"** ile tekrar açılır. Örnek verilerle incelemede kendiliğinden açılmaz, Ayarlar veya Yardım'dan başlatılır. **Yardım:** üst çubukta **? simgesi** o sayfanın yardımını açar (Ana panel, Süt, Hayvanlar, Üreme, Aşı-ilaç, Yem, Finans, Görevler, Raporlar, Ayarlar için soru-cevap biçiminde adım adım anlatım). **Diğer \\ Yardım ve rehber** sayfası: rehber durumu ve başlatma, arama kutusu, konulara göre "nasıl yapılır" soruları ve "Sayfaya git", **sözlük** (22 terim), destek ve güvenlik bilgileri, iletişim e-postası. Kısa animasyonlar henüz yok. Dar telefonda üst çubuk simgeleri küçültüldü.
>
> **Sürüm 3.45 – uygulamada yapılan (canlı sitede çalışıyor):** **Rehberde "Bana göster" (nereye basılacağını gösteren işaretçi) yapıldı** (işletme sahibinin isteği: "okuyor ama o ikon nerede göremeyebilir"). Rehberin her adımında en üstte **"Bana göster: nereye basılır?"** düğmesi var. Basınca rehber kutusu gizlenir; basılacak düğme veya doldurulacak alan **yeşil, nabız gibi atan bir halka** ile işaretlenir, ekranın geri kalanı karartılır ve yanında kısa bir açıklama balonu çıkar (ör. Hayvan kaydı: 1/6 "Alttaki Hayvanlar'a basın" → "Hayvan ekle"ye basın → Küpe no → Doğum tarihi → Cinsiyet → "Kaydet"). Kullanıcı işaretli yere basınca kendiliğinden sıradaki işarete geçilir; yazı yazılacak alanlarda balondaki "Sonraki" ile ilerlenir. Balonda Geri / Atla / Sonraki / Bitti ve kapatma (×, Esc) var; son işaretten sonra rehber kutusu geri gelir. Hedef ekranda değilse önce ekrana kaydırılır; 3,5 saniyede bulunamazsa "Bu düğme şu an ekranda görünmüyor" denir ve atlanabilir. Açık form varsa önce formun içine bakılır. 10 adımın hepsi için işaretler tanımlıdır ve telefon ile bilgisayar ekranında tek tek denenmiştir. Eski "Şimdi dene" düğmesi, formu doğrudan açan ikinci düğme ("Kısayol") olarak kaldı. Rehber metinlerindeki düğme adları ekrandakilerle eşlendi (Aşı ve ilaç sayfasında "Aşı kaydet", Finans'ta "Gelir-gider" sekmesi).
>
> **Sürüm 3.46 – uygulamada yapılan (canlı sitede çalışıyor):** **"Bana göster" Hayvan ekle formunun tüm alanlarını anlatıyor** (işletme sahibinin isteği: "Hayvan ekle kısmında eksikler var, tamamını doldurmuyor"). Sıra formdakiyle aynıdır: Küpe no (zorunlu) → Geçici numara → İsim → Cinsiyet (zorunlu) → Doğum tarihi (zorunlu) → Doğum tarihi tahmini → Irk → Nereden geldi? → Alış fiyatı → Anne → Baba → Amaç → Süt durumu → Fotoğraf → Not → Kaydet. Her balonda alanın zorunlu mu isteğe bağlı mı olduğu ve boş bırakılırsa ne olacağı yazar. Yalnız bazı durumlarda çıkan alanlar (satın alınan hayvanda Alış fiyatı, 18 aydan büyük dişide Süt durumu) ekranda yoksa sessizce atlanır; Geri ile dönerken de atlanır. Açma-kapama düğmeli alanlar (ör. Geçici numara) tek satır olarak işaretlenir.
>
> **Sürüm 3.48 – uygulamada yapılan (canlı sitede çalışıyor):** **Bilgi bankası eklendi** (işletme sahibinin isteği). Uygulamanın nasıl kullanılacağını anlatan Yardım merkezinden ayrı olarak, işletmede sık gereken **pratik hayvancılık bilgileri** 6 konuda 20 kısa yazı hâlinde sunulur: **Üreme ve doğum** (kızgınlık belirtileri ve tohumlama zamanı, gebelik kontrolü ve süresi, tutmayan inek, kuruya çıkarma, doğum belirtileri ve doğumda yapılacaklar), **Buzağı** (ağız sütü, buzağı besleme ve sütten kesme, buzağı ishali), **Sağlık** (mastitis, ilaç bekleme süresi, aşılar genel bilgi, süt humması ve ketozis, tırnak bakımı ve topallık), **Süt ve sağım** (temiz sağım adımları, süt kalitesi), **Yem ve besleme** (rasyonun temelleri, silaj, sıcak stresi), **Ahır ve genel** (vücut kondisyonu, yeni hayvan alırken). Her yazıda kısa özet, maddeli bölümler, gerekiyorsa kırmızı **"Hemen veteriner çağırın"** kutusu, ilgili uygulama sayfasına **"Uygulamada aç"** düğmesi ve aynı konudaki diğer yazılar bulunur. Liste sayfasında arama (eş anlamlı kelimelerle de bulur, ör. "kolostrum", "CMT") ve konu süzgeci vardır. Bilgi bankası **Diğer** menüsünden, **Yardım merkezinden** ve üstteki **?** yardım panelinden (o sayfayla ilgili yazılar "Bilgi bankasından" başlığıyla) açılır. Her sayfada "Bu bilgiler geneldir; veteriner muayenesinin ve resmi aşı programının yerini tutmaz" notu bulunur. Yazılardaki süreler uygulamanın varsayılanlarıyla aynıdır (21 gün döngü, 40. gün gebelik kontrolü, 283 gün gebelik, 60 gün kuru dönem, 56. gün sütten kesme) ve birim testiyle denetlenir. Yazılar uygulamanın içindedir (veritabanı değişikliği gerekmez); ileride yeni yazı eklenebilir.
>
> **Sürüm 3.68 – uygulamada yapılan (canlı sitede çalışıyor):** **Bilgi bankasına fotoğraflar ve yem yazıları.** Konu süzgeci fotoğraflı kutulara dönüştü (6 konu, yazı sayısıyla); liste sayfasında her konu fotoğraflı başlıkla, yazı sayfasında üstte konu fotoğrafı. Fotoğraflar Pexels Lisansı ile (ticari kullanım serbest, atıf zorunlu değil) yüksek çözünürlüklü kaynaktan alınıp uygulamaya gömüldü (public/foto/bb-\*.webp; kaynak sayfaları public/foto/KAYNAKLAR.md). Yazılarda tablo desteği eklendi (uygulamada ve tanıtım sitesi rehberinde). Yeni 4 yazı (toplam 24): **Kuru madde, enerji ve protein nedir?**; **Grup grup günlük ihtiyaç ve öğün önerisi** (tavsiye edilen değerler tablosu ve süte göre enerji/protein ihtiyacı tablosu; uygulamadaki hesapla aynı kaynaktan üretilir); **Yaygın yemlerin besin değerleri** (tablo); **Yemleme düzeni ve öğünler** (öğün başına en çok 3–3,5 kg kesif yem, önce kaba yem, karışık yemleme, artık yem %3–5). Testler: tests/e2e/bilgi.js (10).
>
> **Sürüm 4.74 – uygulamada yapılan (canlı sitede çalışıyor):** **Agrovia AI – Faz 1** (22 Aralık 2026; işletme sahibinin onayı; ayrıntı docs/ortak/agrovia_ai_plan.md, istek docs/ortak/agrovia_ai_istek.md). Diğer › Agrovia AI: çiftçi Türkçe soru sorar, cevap bilgi bankası ve yardım yazılarından gelir ve kaynağı gösterilir. **Yapmadıkları:** çiftlik kayıtlarını görmez, hiçbir kaydı değiştirmez, teşhis koymaz, ilaç adı ve doz söylemez (soru ve cevap ayrı ayrı denetlenir, veterinere yönlendirir). **Gizlilik:** ilk açılışta bilgilendirme ("Sohbet, Groq yapay zekâ hizmeti ile yürütülür. Ad, telefon, küpe numarası gibi bilgileri yazmayın."); telefon, küpe, e-posta gibi numaralar gönderilmeden silinir; soru ve cevap metni sunucuda saklanmaz, yalnız sayı, süre ve sonuç tutulur (90 gün); sohbet yalnız bellektedir. **Sınır:** günde kişi 10, işletme 25, bütün platform 45 soru; hata olursa hak geri verilir. **Açma-kapama:** Yönetim panelinde kapalı / yalnız ben / seçili işletmeler / herkes; işletme sahibi Ayarlar'dan kendi işletmesinde kapatır. Örnek modda hazır cevaplar vardır, dışarı bağlanmaz. **Gizli anahtar** yalnız Supabase Edge Functions › Secrets içindedir (GROQ_API_KEY; işletme sahibi kendisi yazar). Faz 1'de kooperatif paneli yoktur. **Gerçek müşterilere açmadan önce** KVKK metni yurt dışına (ABD) aktarımla güncellenir ve avukat görüşü alınır.
>
> **Karar (25 Aralık 2026, işletme sahibi) – değişti:** Agrovia AI'ın herkese açılması için veteriner kontrolü artık şart değildir. Cevapların puanlanması, ücretsiz plan sınırlarının ve ZDR ayarının doğrulanması şartları sürer. AI teşhis koymaz, ilaç dozu vermez, "veterinere danışın" uyarısı kalır; hiçbir yerde "veteriner onaylı" denmez. Groq anahtarı işletme sahibince yenilendi.
>
> **Sürüm 4.75 – uygulamada yapılan (canlı sitede çalışıyor):** **Agrovia AI genel bilgiyle de cevap verir** (22 Aralık 2026; işletme sahibinin kararı; 4.74'teki "yalnız bilgi bankasından cevap" kuralı **değişti**). Bilgi bankasında yazı varsa cevap oradan ve kaynağıyla verilir. Yoksa hayvancılık sorusu yapay zekânın genel bilgisiyle cevaplanır; kaynak gösterilmez, "Genel bilgidir, Agrovia kaynağı yok." yazılır ve haktan düşer. Hayvancılık dışı soruya cevap verilmez. Agrovia'nın kullanımı hakkında yardım yazısı yoksa tahmin yürütülmez, WhatsApp desteğine yönlendirilir ve hak geri verilir. Güncel fiyat, destek tutarı ve mevzuat için rakam vermez. Teşhis, ilaç adı ve doz yasağı aynen geçerlidir; listede olmayan etken maddeler de sonlarından tanınıp engellenir. Örnek mod yalnız bilgi bankasını kullanır. Veritabanı değişikliği yok.
>
> **Sürüm 4.76 – uygulamada yapılan (canlı sitede çalışıyor):** **Agrovia AI kooperatif panelinde** (22 Aralık 2026; işletme sahibinin isteği: "kooperatif paneline de ekle"; Faz 1'deki "kooperatif paneli yok" kararı **değişti**). **Yeri:** yöneticide Diğer › Agrovia AI (bilgisayarda sekme), süt toplayıcıda dördüncü düğme, ayrıca ? yardım penceresinde düğme. Toplayıcı önizlemesinde görünmez. **Ne bilir:** kooperatif panelinin 23 yardım sorusu ve bilgi bankası; çiftlik uygulamasının yardım yazıları burada, kooperatif yazıları çiftlikte aranmaz. Üye, süt ve para kayıtlarını görmez, kayıt değiştirmez; ilaç, doz ve teşhis yasağı aynıdır. **Görev:** veritabanından okunur, istemciye güvenilmez; süt toplayıcıya yöneticinin işi sorulursa yöneticiye yönlendirir. **Kaynak:** panelin içinde açılır (yardım penceresi o soruda, bilgi yazısı /kooperatif/bilgi/…). **Açma:** Yönetim › Agrovia AI › "Seçili işletmeler" altında kooperatifler ayrı listelenir; "Yalnız ben" durumunda kooperatifte kimse görmez. Kooperatif yöneticisi kendi kooperatifinde kapatıp açabilir. Kişi, kooperatif ve platform günlük sınırları çiftliktekiyle ortaktır; kooperatifte abonelik koşulu yoktur. Kooperatif yardım yazıları da panelin bugünkü hâline göre düzeltildi (Finans sekmesi, liste yapıştırma, litre). 73. veritabanı dosyası çalıştırılmadan panelde görünmez.
>
> **Sürüm 4.77 – uygulamada yapılan (canlı sitede çalışıyor):** **Agrovia AI güvenlik ve kota iyileştirmeleri** (22 Aralık 2026; işletme sahibinin 10 maddelik isteği). **DURUM: 23 Aralık 2026'da yayınlandı (site, ardından 74. veritabanı dosyası ve sunucu işlevi).** **Servis kotası:** kullanıcı hakkından ayrı olarak gerçek Groq çağrıları ve metin parçaları dakikada ve kayan 24 saatte sınırlanır (8 / 90 çağrı, 7.000 / 180.000 parça; yönetim ekranından değişir). Yer yoksa soru gönderilmez; başka veya ücretli servise geçilmez. **Yetki:** hak ayırma ve kapatma işlevlerini yalnız sunucu çağırır. **Yarım kalan soru:** 3 dakika sonra kapanır, hak geri gelir. **Veteriner güvenliği:** ilaç, doz, uygulama yolu, ev ilacı ve teşhis isteyen soru yapay zekâya gitmez; acil durumda ilk satırda veteriner uyarısı çıkar; cevap da aynı kurallarla denetlenir. **Gizlilik:** ad, telefon, plaka, adres, konum gibi bilgiler gönderilmeden silinir ve ekranda söylenir. **Kaynak:** cevap yazıyla karşılaştırılıp doğrulanırsa kaynak ve yazıdan aynen alıntı gösterilir; doğrulanmazsa "genel bilgi" yazar. **Geçmiş:** yalnız kullanıcının son 2 sorusu gider, yapay zekânın eski cevapları gitmez. **Kota ekranı:** dolan sınırı doğru söyler, gece yarısı kendiliğinden yenilenir. **Genel kullanım kilidi:** Zero Data Retention ve ücretsiz plan sınırları onaylanmadan gerçek servis "Seçili" veya "Herkes" yapılamaz. Model GPT-OSS 120B olarak kalır; 20B ile karşılaştırma planı docs/ortak/agrovia_ai_model_karsilastirma.md. Ayrıntı: docs/ortak/agrovia_ai_plan.md Bölüm 10.
>
> **Sürüm 4.79 – uygulamada yapılan (canlı sitede çalışıyor):** **Agrovia AI bağımsız inceleme düzeltmeleri** (22 Aralık 2026; ChatGPT incelemesindeki 10 madde). **DURUM: 23 Aralık 2026'da yayınlandı (site, ardından 74. veritabanı dosyası ve sunucu işlevi).** **Maskeleme:** Türkçe harfli e-posta, kişi, çiftlik ve kooperatif adı, mahalle, köy, il ve ilçe de silinir. **İlaç ve teşhis:** kullanım zamanı, sıklığı, süresi ve belirli hayvana teşhis soran sorular ile bunların devamı yapay zekâya gitmez. **Sağlık cevabı bekletilir:** hayvan sağlığına değen cevap, tamamı ve kaynağı denetlenmeden ekrana yazılmaz. **Kaynak:** olumsuzluk, zıt anlam, birimli sayı ve her cümle ayrı denetlenir; desteksiz tek cümle varsa kaynak gösterilmez, yazının tersini söyleyen cevap gösterilmez ve hak geri verilir. **Son kontrol:** gerçek çağrıdan hemen önce yayın durumu, üyelik, abonelik, işletme/kooperatif kapatması ve iki gizlilik onayı yeniden denetlenir. **Servis sınırı:** üst sınır dakikada 10, günde 100 çağrı, dakikada 8.000 ve günde 200.000 parça; varsayılan 8 / 90 / 7.000 / 180.000. Groq hesabı daha düşük sınır bildirirse o uygulanır. **Parça tahmini:** %15 ve sabit pay eklenir. **Kota ekranı:** yönetimde 30 saniyede bir yenilenir, "Son güncelleme" ve "Yenile" vardır. **Devam sorusu:** konu son 6 sorudan bulunur, en çok 2 eski soru gider (4.77'deki "son 2 soru" kuralının yerine). Gerçek modelle 40 soru henüz çalıştırılmadı. Ayrıntı: docs/ortak/agrovia_ai_plan.md Bölüm 10.
>
> **Sürüm 4.80 – araçta yapılan (uygulamaya dokunmaz):** **Agrovia AI model karşılaştırma aracı** (22 Aralık 2026; işletme sahibi gerçek denemeyi onayladı). **DURUM: araç hazır, gerçek Groq servisiyle 22 Aralık 2026'da çalıştırıldı (Sürüm 4.82); puanlama bekleniyor, sonuç yok. Ana model GPT-OSS 120B olarak kalır.** scripts/ai/karsilastir.ts ve karsilastir-cekirdek.ts, uygulamanın arama, talimat, denetim ve kaynak kurallarını kullanır; veritabanına, canlı siteye ve ayarlara dokunmaz. **Aşama:** 40 soru 20 + 20 bölünür; her cevap hemen kaydedilir, yarıda kalan deneme sürer. **Gizleme:** cevaplar A ve B olarak yazılır; hangi model olduğu ayrı dosyadadır, süre ve token puanlamadan sonra açılır. **Sınır:** model başına dakikada 10 istek ve 8.000 parça, günde 100 istek ve 200.000 parça; dolunca durur, ücretli plana geçmez. **İkinci liste:** docs/ortak/agrovia_ai_senaryolar.json, 27 senaryo ve 44 adım (kooperatif yöneticisi, süt toplayıcı, çok adımlı sohbet). Zero Data Retention, sınırlar ve planın ücretsiz olduğu Groq panelinden işletme sahibiyle doğrulanır. Puanlama kuralları: docs/ortak/agrovia_ai_model_karsilastirma.md.
>
> **Sürüm 4.81 – araçta yapılan (uygulamaya dokunmaz):** **Karşılaştırma aracı düzeltmeleri** (22 Aralık 2026; ChatGPT'nin 4.80 incelemesi). **DURUM: gerçek Groq servisiyle 22 Aralık 2026'da çalıştırıldı (Sürüm 4.82); puanlama bekleniyor, sonuç yok.** **Hesap doğrulaması:** plan, iki modelin sınırları ve Zero Data Retention panelden doğrulanıp yazılmadan soru gönderilmez; servis sınır bildirmezse veya doğrulanandan yükseğini bildirirse durur. **Ortak kota:** sayaç model başına tek defterdedir (karsilastir-kota.ts), bütün klasörler ondan düşer; istek gönderilmeden önce yazılır, aynı anda tek deneme çalışır. **Yetki:** süt toplayıcının cevabında yönetici kelimesinin geçmesi yetmez; yönetici yazısındaki ekran adı, aynen alınmış söz ve adım adım tarif aranır, son sözü okuyan puanlayan söyler. **Sonuç:** iki model de bütün soruları cevaplamadan ve en az iki puanlayan ikisini de eksiksiz puanlamadan ortalama, model adı veya öneri yazılmaz; puanlayanlar ayrışırsa belirsizdir ve GPT-OSS 120B kalır.
>
> **Sürüm 4.82 – denemede yapılan (uygulamaya dokunmaz):** **Gerçek modellerle ilk deneme** (22 Aralık 2026). **Hesap:** panel görüntüsüne göre plan ücretsiz, Zero Data Retention açık, iki modelin her biri için dakikada 10 istek ve 8.000 parça, günde 100 istek ve 200.000 parça. **Deneme:** 40 soru ile 27 kooperatif ve sohbet senaryosu iki modele de soruldu; hepsi cevaplandı, servis hatası olmadı. **Kör paket:** docs/ortak/karsilastirma_2026-12-22/; iki bağımsız puanlayan bitirmeden sonuç ve model adları açıklanmaz, GPT-OSS 120B kalır. **Bulgu:** süt toplayıcının sorduğu yönetici işlerinde iki model de bütün denemelerde yönetici adımlarını anlattı; talimat tek başına yetmiyor. **Karar (4.83'te yapıldı):** süt toplayıcıya yönetici yazısı modele hiç gönderilmesin, uygulama hazır "bunu yöneticiniz yapar" cevabı versin. Bu düzeltilmeden Groq kullanıcılara açılmaz.
>
> **Sürüm 4.83 – uygulamada yapılan (canlı sitede çalışıyor):** **Süt toplayıcıya yönetici işi anlatılmaz** (22 Aralık 2026; işletme sahibinin onayıyla, 4.82'deki karar maddesi). **Kural:** yönetici yazıları süt toplayıcı için hiç aranmaz, yapay zekâya gönderilmez ve kaynak olarak gösterilmez. Üye veya çalışan ekleme, ödeme, avans, borç, limit, süt fiyatı, yem satışı, depo, ödeme listesi, tahlil ve prim girişi, rota kurma, itiraz cevabı gibi işler sorulursa hazır cevap verilir; soru hakkı geri verilir. Devam soruları da ("peki sonra?") yakalanır. **Engellenmeyenler:** süt girişi, rotada toplama, yem teslimi, sığır bakımı ve "süt tahlili nedir" gibi bilgi soruları; acil durum sorusunda önce acil cevap verilir. **Yönetici ve çiftçi için değişiklik yok.** Örnek mod ve karşılaştırma aracı aynı kuralı uygular. **Bilinen sınır:** çok dolaylı sorulan bir yönetici işi yapay zekâya gidebilir; o zaman da yönetici yazısı gitmez, talimat yöneticiye yönlendirmesini ister. Veritabanı dosyası yok; sunucu işlevi yeniden yüklenir. Groq bu düzeltme canlıya alınmadan açılmaz.
>
> **Sürüm 4.84 – 4.88 – uygulamada yapılan (canlı sitede çalışıyor; Groq kapalı):** **Agrovia AI denetimleri** (22 Aralık 2026; ChatGPT'nin art arda incelemelerindeki bulgular). **Acil:** solunum, güç doğum, kanama, zehirlenme gibi belirtilerde önce "hemen veterinerinizi arayın" yazısı çıkar (acil.ts). **Hasta hayvan ve kayıt:** kişinin kendi hasta hayvanı, kendi kaydı ve güncel fiyat soruları yapay zekâya gitmez; sabit yazı verilir (hasta.ts, kayit.ts). **Kaynak ve sayı:** kaynakta olmayan ekran adı ve doğrulanmayan yem miktarı gösterilmez (kaynak.ts, sayi.ts). **Süt toplayıcı:** uygulama işi yalnız kendi yazılarından anlatılır (gorev.ts). **Gizlilik:** köy, mevki, küme evler, ada / parsel gibi kırsal adresler de gizlenir (adres.ts); sohbet ekranındaki uyarıya "adres" eklendi. Canlı akış, örnek mod ve karşılaştırma aracı aynı karar kodunu kullanır (karar.ts). **Sınırlar:** sonuçlar yapay cevaplarla sınandı, gerçek modelin doğruluğunu kanıtlamaz; yeni yazılışlı adres ve bazı acil söyleyişler kaçabilir. Groq genel kullanıma açılmadan önce gerçek ölçüm (A, B, C takımları), uzman ve hukuk görüşü gerekir. Ayrıntı: docs/ortak/agrovia_ai_484_inceleme.md – agrovia_ai_488_inceleme.md. Veritabanı dosyası yok; sunucu işlevi asistan yeniden yüklenir.
>
> **Sürüm 5.33 – canlıda (29 Aralık 2026; 95. veritabanı dosyası aynı gün çalıştırıldı):** **Agrovia AI kendi kayıtlarından cevap verir** (işletme sahibinin isteği: Agrovia AI geliştirilsin; konu seçimi Claude'un). Çiftlikte kısa, tek konulu kayıt soruları telefonda kurallarla hesaplanır: süt miktarı ve değişimi, en çok ve en az süt veren, gelir, gider ve kalan, kooperatif hesabı, yem stoğu, hayvan sayısı, gebe ve boş olanlar, doğum, kuruya çıkacak, gebelik kontrolü, süt bekleme süresi, az kazandıran inek ve adıyla veya küpesiyle tek hayvan. "Peki geçen ay?" gibi devam sorusu da anlaşılır.
>
> **Kurallar (5.33):** (1) Kayıt sorusunun cevabı yapay zekâyla yazılmaz; soru ve kayıt sunucuya gitmez, soru hakkı düşmez, sonraki soruyla da gönderilmez. (2) Soruda tanınmayan tek bir sözcük veya belirsiz dönem varsa uygulama tahmin etmez, soru eskisi gibi yapay zekâya gider. (3) Sağlık, ilaç, tavsiye ve piyasa fiyatı soruları kayıt sorusu sayılmaz. (4) Para sorularını yalnız işletme sahibi ve yönetici görür. (5) Cevabın altında "Kayıtlarınızdan hesaplandı" ve ilgili ekranın düğmesi bulunur. (6) Sohbet açıkken internet kesilirse veya soru hakkı biterse kayıt soruları çalışmayı sürdürür. Kooperatif panelinde kayıt cevabı henüz yoktur.
>
> **Aylık soru hakkı (5.33):** Ücretsiz 20, Küçük 100, Orta 300, Büyük 600; abone kooperatif günde 3.000 litreye kadar 300, 10.000 litreye kadar 1.000. Beta, deneme, kurucu ve kurumsalda aylık sınır yoktur (Claude'un seçimi; işletme sahibi değiştirebilir). Ay, Türkiye saatiyle ayın 1'inde başlar. Günlük sınırlar da sürer; önce dolan durdurur. Hatalı, hazır ve bulunamayan cevap haktan düşmez. Ekranda "Bugün 10 soru hakkınız var, bu ay 85 / 100" yazar. **Açılıştan önce:** bugünkü günlük sınırlar (kişi 10, işletme 25, bütün platform 45) paketlerdeki haklara yetmez; ücretli Groq ve yeni günlük sınır gerekir. Kod: src/domain/kayitCevap.ts, src/components/AsistanSohbet.tsx, src/data/asistan.ts; testler: kayitCevap.test.ts, tests/e2e/asistan.js, supabase/tests/asistan_aylik_testleri.sql.
>
> **Sürüm 4.19 – uygulamada yapılan (canlı sitede çalışıyor):** **WhatsApp destek hattı** (14 Aralık 2026; rakip/pazar raporunun 7. maddesi). Platform yöneticisi **Yönetim › Ayarlar**'da WhatsApp numarasını (0532…, 532… veya 90532… yazılabilir; ülke kodlu saklanır) ve isteğe bağlı destek saatlerini yazar; "Bağlantıyı dene" ile kontrol eder. Boş bırakılıp kaydedilirse düğmeler kalkar. Numara varken **"WhatsApp'tan yazın"** bağlantısı şuralarda görünür: giriş ekranı ("Yardım mı lazım?"), her sayfadaki yardım paneli (mesaja o sayfanın adı eklenir), Yardım merkezi › Destek ve güvenlik, kooperatif panelinin yardım paneli ve tanıtım sitesinin İletişim sayfası (site.js numarayı okur; numara yoksa kart gizli). Bağlantı wa.me adresine hazır bir mesajla gider; uygulama mesaj göndermez, kişisel veri paylaşmaz. **Veritabanı:** 53. dosya 20270121000001_whatsapp_destek.sql: platform_ayarlari tablosu (doğrudan erişim yok), herkese açık destek_bilgisi() ve yalnız platform yöneticisinin çalıştırabildiği destek_ayarla(). Dosya yoksa düğmeler görünmez, uygulama hatasız çalışır. Site, Supabase'e yalnız yayınlanabilir anahtarla bağlanır (site CSP connect-src'ye Supabase adresi eklendi). Testler: supabase/tests/whatsapp_destek_testleri.sql (3), lib/destek.test.ts (2), e2e whatsapp.js (5).
>
> **Sürüm 5.25 – canlıda (25 Aralık 2026; veritabanı değişikliği yok; işletme sahibi örneği görüp "Uygulamaya ekle" dedi):** **Basit görünüm.** Ana sayfa: Süt yaz, Bugün ne var?, Hayvanlarım, Param; altta Yardım iste ve Görünümü değiştir. **Kurallar:** her ekranda tek soru; yazı 17 pikselden, düğme 52 pikselden küçük olmaz; düğmede sözcük yazar, yalnız simge konmaz; grafik, kısaltma ve alt menü yoktur; kayıt yapmadan önce "Doğru mu?" sorulur. **Süt:** sabah, akşam, ilaç alan inek varsa "Sütünü ayrı sağdınız mı?", sonra toplam. Dünkünden çok farklıysa uyarır. Karıştı denirse kaydetmez, kooperatife ve veterinere haber verilmesini söyler. Buzağı payı son kayıttan önerilir ve "Tanka gitmeyen" satırında görünür. **Bugün ne var?:** görevler ve hatırlatmalar düz cümleyle; "Gördüm" yalnız o telefonda ve o gün gizler. **Hayvan:** Hasta oldu (acil görev yazar; çalışanda yerine arama düğmesi çıkar), Doğurdu (tek canlı buzağı; ikiz ve ölü doğum tam formla), Tohumlandı. **Param:** bu ayın kooperatif hesabı, satırların toplamı kalana eşittir; çalışan görmez. **Yardım iste:** en çok 5 kişi, numaralar yalnız o telefonda durur, sunucuya gitmez.
>
> **Basit görünüm: açma, kapama ve sınırlar (Sürüm 5.25).** Ayarlar'ın en üstündeki düğmeden veya ilk açılıştaki sorudan (5.26) açılır; mevcut kullanıcılarda kendiliğinden açılmaz. Seçim kişinin hesabına yazılır (user_preferences.gorunum içinde mod), aynı telefondaki başka kişiye geçmez. Yeni adres yoktur: aynı adreslerde sade ekranlar açılır, öteki sayfalar ana sayfaya döner. Aynı kayıt işlevleri kullanılır. **Henüz yok (ayrı onay ister):** "Hasta oldu" deyince aileye anlık bildirim. Kod: src/layout/BasitKabuk.tsx, src/pages/Basit\*.tsx, src/domain/basit.ts; test: tests/e2e/basit.js.
>
> **Sürüm 5.26 – canlıda (26 Aralık 2026; veritabanı değişikliği yok; işletme sahibi "hepsini yap" dedi):** **İlk açılış sorusu:** gerçek hesapta herkese, çiftliğe sonradan katılan çalışana ve mevcut kullanıcılara da, bir kez sorulur: Basit veya Ayrıntılı, ikisi de uygulamanın kendi ekran resmiyle. Basit seçilirse rehber açılmaz. Ayrıntılı seçilir veya pencere kapatılırsa ekran değişmez, daha önce görmediyse rehber önerilir. Seçim hesaba yazılır, başka telefonda yeniden sorulmaz. Örnek verilerde sorulmaz. **Değişti:** 5.25'te kurulumun sonunda olan soru buraya taşındı. **Başlangıç rehberi:** 10 adım, adım başına en çok 3 madde. Yeni anlatılanlar: e-Devlet listesinden toplu kayıt, kooperatif davet kodu, telefona bildirim, basit görünüm. Ana sayfada artık görünmeyen "Hızlı işlemler" anlatımı kalktı; işaretler Kehribar temasında ve bilgisayarda da yerini bulur; basılınca iki adım birden atlaması düzeltildi. Kooperatif rehberinde bağlı üyenin davet kodu adımı düzeltildi. **Kural:** rehberde adı geçen düğme değişirse rehber de aynı gönderimde değişir; tests/e2e/rehber.js bütün işaretleri tek tek dener. Kod: src/components/GorunumSor.tsx, src/lib/yardim.ts, src/lib/koopYardim.ts.

# 5. İŞLETME İLK KURULUM SİHİRBAZI

**İlgili bölümler:** 19, 25, 40 (bkz. Konu haritası).

Yeni bir işletme ilk kez kurulduğunda adım adım başlangıç sihirbazı gösterilsin. Bu sihirbaz hem ilk işletmede hem ileride sisteme katılan yeni çiftliklerde kullanılabilsin.

1.  İşletme adı, logo (isteğe bağlı), il/ilçe, adres ve iletişim bilgileri.

2.  İşletme tipi ve faaliyetleri: süt, besi veya karma.

3.  Başlangıç hayvan sayıları ve kategoriler (hayvanlar sonradan tek tek veya toplu eklenebilir).

4.  Sağım düzeni: sağım makinesi sayısı, kazan/tank bilgisi, süt ölçüm yöntemi.

5.  Süt satış şekli: kooperatif veya başka alıcı; teslimat düzeni (her gün / birkaç günde bir); başlangıç süt fiyatı ve fiyat geçerlilik tarihi.

6.  Yem tedarik şekli: kooperatif, bayi veya diğer; yem türleri, çuval ağırlıkları ve başlangıç yem stokları.

7.  Üreme ayarları: tohumlama yaşı, gebelik kontrol günü, gebelik süresi, doğum sonrası bekleme süresi (varsayılanlar Bölüm 15'te).

8.  İlk kullanıcılar ve rol/yetkiler.

9.  İsteğe bağlı demo veri yükleme veya boş işletme ile başlama.

Sihirbaz atlanabilir ve sonradan Ayarlar bölümünden tamamlanabilmelidir. Kullanıcıdan bilmediği veriler zorunlu istenmemelidir.

> **Sürüm 3.8 – uygulamada yapılan (canlı sitede çalışıyor):** İlk kurulum sihirbazı uygulandı. İşletme sahibi ilk girişte (kurulum tamamlanmadıysa) otomatik olarak sihirbaza yönlendirilir:

- **1.** **İşletme adı** (ör. "Karaketir Çiftliği").

- **2.** **Konum:** Ülke (Türkiye), il (81 il listesi), ilçe, köy/mahalle (isteğe bağlı). "Konumu bul" düğmesi adlardan koordinat bulur (köy/mahalle bulunamazsa ilçe, o da yoksa il merkezi kullanılır ve kullanıcıya söylenir); "Telefonun konumu" düğmesi GPS'ten koordinat alır. Bulunan koordinat "Haritada gör" bağlantısıyla kontrol edilebilir.

- **3.** **Özet** ve Bitir. Koordinat bulunmadıysa kayıt sırasında il/ilçeden otomatik bulunur.

- "Sonra" ile sihirbaz o oturum için ertelenebilir. Girilen bilgiler bir daha sorulmaz; **Ayarlar \> Uygulama ve işletme** bölümünde e-posta gibi satır satır görünür (İşletme adı, Konum) ve "Düzenle" ile değiştirilir. Konum girilmemişse ana panelde sahibe "Konum gir" notu çıkar.

- Veritabanı: farms tablosuna ulke, mahalle, enlem, boylam, kurulum_tamam sütunları (20261208000001_kurulum.sql).

- **Genişletilmiş kurulum (Sürüm 3.10'da yapıldı, aşağıdaki kutuya bakın):** Kullanıcı e-postasıyla kendi hesabını açar, şifresini belirler; ardından sihirbaz sırayla daha fazla bilgi ister: tank kapasitesi, hayvan sayısı ve grupları, süt/yem takip yöntemi, kooperatif bilgisi, açılış bakiyesi vb. Her adım atlanabilir ve sonradan Ayarlar'dan değiştirilebilir.

> **Sürüm 3.10 – uygulamada yapılan (canlı sitede çalışıyor):** **Kendi kendine kayıt ve genişletilmiş kurulum sihirbazı** uygulandı (Bölüm 39.2'deki kayıt akışının devamıdır):

- **Kayıt sonrası ilk giriş:** E-postasını onaylayıp giren ve henüz hiçbir işletmeye bağlı olmayan kişiye **"İşletmenizi kurun"** ekranı açılır: işletme adı ve ad soyad (kayıtta yazılan ad hazır gelir). "İşletmeyi kur" denince işletme oluşur, kişi o işletmenin **sahibi** olur ve sihirbaza yönlendirilir. Ekranda "Personel olarak çalışacaksanız işletme kurmayın; sahibin size hesap açmasını bekleyin" notu ve Çıkış düğmesi bulunur.

- **Sihirbaz adımları (sırayla):**

- **1.** **İşletme** – işletme adı (tek zorunlu bilgi).

- **2.** **Konum** – Sürüm 3.8'deki gibi; atlanabilir.

- **3.** **Faaliyet** – Süt hayvancılığı / Besi (et) / Süt ve besi. **Besi** seçilirse süt adımı sorulmaz.

- **4.** **Süt** – süt tankı kapasitesi (50–100.000 L), süt takip yöntemi (toplam-tank / hayvan hayvan), sütü kime verdiği (kooperatif-birlik / tüccar, mandıra veya diğer), isteğe bağlı güncel süt fiyatı (TL/L; fiyat listesine bugünün tarihiyle girilir).

- **5.** **Yem** – yem takip yöntemi (grup-rasyon / hayvan hayvan), yemin nereden alındığı (kooperatif / bayi / kendi üretimi-diğer).

- **6.** **Kooperatif** – yalnız süt veya yem kooperatifle ise sorulur: bugünkü durum "alacağım var" veya "borcum var" ve tutar; kooperatif carisine **açılış bakiyesi** hareketi olarak yazılır (Bölüm 35.3).

- **7.** **Özet** – atlanan adımlar "Atlandı" olarak görünür; Bitir ile tek seferde kaydedilir.

- Ad dışındaki her adımda "Bu adımı atla" bulunur; bilinmeyen bilgi zorunlu istenmez. Bitince "İşletmeniz hazır" ekranı **İlk hayvanı ekle** (hayvan ekleme formunu açar) ve **Ana sayfaya git** seçeneklerini sunar.

- İşletme tipi, süt alıcısı ve yem tedariki **Ayarlar \> Uygulama ve işletme**'de satır olarak görünür ve "Düzenle" ile değiştirilir; tank kapasitesi Süt tankı kartından, takip yöntemleri Gelişmiş ayarlardan değiştirilir.

- Veritabanı: farms.isletme_tipi, farm_settings.sut_alici ve yem_tedarik sütunları; işletmeyi yalnız güvenli **isletme_olustur** fonksiyonu kurar (farms tablosuna doğrudan ekleme izni yoktur; bir hesaba ikinci işletme kurdurmaz; aynı anda iki istekte ikinci işletme oluşmaz) (20261209000001_kayit.sql).

- **Henüz yapılmayan (bu bölümün listesinden):** logo, adres/iletişim, başlangıç hayvan sayıları ve grupları, sağım makinesi sayısı, teslimat düzeni, yem türleri ve başlangıç stokları, üreme ayarları, ilk kullanıcılar ve demo veri seçimi sihirbazda sorulmaz; bunlar ilgili sayfalardan girilir. Gerekirse sonraki sürümlerde sihirbaza eklenir.

> **Sürüm 5.28 – canlıda (26 Aralık 2026; veritabanı değişikliği yok):** **"Çiftliğinizi kuralım" kartı:** kurulumdan sonra ana sayfanın en üstünde (bütün temalarda) sırayla işletme adı ve konum, hayvan ekleme (e-Devlet listesi formu açılır), bugünün sütü, kooperatife bağlanma. Biten adım işaretlenir, hepsi bitince kart kalkar; "Bu kartı kaldır" yalnız o cihazda gizler. Yalnız gerçek çiftlikte sahip ve yönetici görür; kooperatif adımı yalnız sahibedir ve sütünü başka yere veren çiftliğe sorulmaz, besi işletmesine süt adımı sorulmaz. Hayvanı ve sütü yazılmış, ilk süt kaydının üstünden 14 gün geçmiş çiftlikte çıkmaz. "Önce örnek çiftliğe bak" örnek modunu açar. **Süt sayfası:** ilk süt kaydından önceki günler "Kayıt yok" veya "eksik gün" sayılmaz, yalnız "Yaz" yazar. Karar kodu: src/domain/ilkAdim.ts.
>
> **Sürüm 5.29 – canlıda (26 Aralık 2026; veritabanı değişikliği yok):** **Yazılan kaybolmaz:** kaydetme düğmesi olan bütün alttan açılan formlarda, kişinin elle yazdığı ama kaydedilmemiş bir sayı veya yazı varken çarpıya, geri okuna, dışarıya veya Escape'e basılırsa "Yazdıklarınız kaydedilmedi. Kapatırsanız silinir." diye sorulur ("Forma dön" / "Kapat, silinsin"). Hiç yazılmamış, eski hâline getirilmiş ya da kaydedildikten sonra açık kalan form sorulmadan kapanır; hata veya "Yine de kaydet" sorusu dururken sorulur. Telefonun geri tuşu ve geri kaydırması 5.30 ile aynı korumaya alındı. **"Kaydedildi" yazısı** telefonda ekranın üstünde çıkar, alttaki Kaydet düğmesini kapatmaz. **Örnek modu şeridi** kısaldı. **Görevler:** otomatik hatırlatmada sonuç da yazılır (Gebe çıktı, Gebe değilmiş, Tohumlandı, Doğurdu, Daha doğurmadı, Sağmayı bıraktım, Sütten kestim); işler Basit görünümdekiyle aynı koddan gelir, tarih yazan işlerde önce sorulur. "Görev ver" yanında durur.
>
> **Sürüm 5.30 – canlıda (27 Aralık 2026; veritabanı değişikliği yok):** Telefonun geri tuşu ve geri kaydırması açık paneli çarpı gibi kapatır, sayfadan çıkmaz. Yazılmış ama kaydedilmemiş bir şey varsa "Yazdıklarınız kaydedilmedi. Kapatırsanız silinir." diye sorulur; soru açıkken geri basmak forma döndürür. Üst üste açık panellerde ve tam ekran fotoğrafta önce en üstteki kapanır. Kapanan panelden sonra geri, tek basışta önceki sayfaya gider; yalnız uygulamanın açıldığı ilk sayfada panel açıp kapattıktan sonra çıkmak için bir basış fazla gerekir. Kendi sayfası olan formlar (kurulum adımları, Basit görünümün adımları) kapsam dışıdır.

# 6. ANA PANEL

**İlgili bölümler:** 4, 9, 13, 23.1 (bkz. Konu haritası).

İşletmenin güncel durumunu tek ekranda özetle. Kartlara dokunulduğunda ilgili detay sayfası açılsın.

## 6.1 Kaydırmalı grafik kartı: Süt ve Yem

> Ana panelde, yana kaydırılabilen tek bir grafik alanı bulunsun. İlk kart Süt grafiği, sola kaydırınca ikinci kart Yem grafiği görünsün. Kartın altında hangi kartta olunduğunu gösteren, dokunulabilir sayfa noktaları ve kartın kenarlarında sol/sağ ok butonları olsun (eldivenle kaydırma zor olabileceği için geçiş dokunarak da yapılabilmeli). Seçilen dönem ve son görüntülenen kart kullanıcı bazında hatırlansın.

### Kart 1 – Süt grafiği

- Kartın sağ üst köşesinde üç seçenekli düğme grubu: **Haftalık \| Aylık \| Yıllık**. Seçime dokununca grafik sayfa yenilenmeden değişsin; varsayılan Haftalık.

- **Haftalık:** son 7 gün, her gün bir nokta (gün adı ve tarih). **Aylık:** seçili ayın günleri, gün bazında; başlıkta ay adı ve önceki/sonraki ay okları. **Yıllık:** son 12 ay, her ay bir nokta (ay toplamı).

- Grafikte üç ayrı çizgi (eğri) olsun: **Toplam süt**, **Satılan süt** (kooperatife veya alıcıya teslim edilen) ve **Buzağıya verilen süt**. Her çizginin rengi farklı olsun ve göstergede (lejant) adı yazsın.

- Lejanttaki bir seriye dokununca o çizgi gizlenip gösterilebilsin.

- Noktaya dokununca ipucu kutusu açılsın: tarih, toplam, satılan, buzağıya verilen litre ve varsa harici tüketim.

- Grafiğin üstünde seçili dönemin özet rakamları: toplam litre, günlük ortalama ve bir önceki döneme göre değişim yüzdesi.

- Kayıt girilmemiş günler sıfır gibi çizilmesin; boşluk olarak gösterilsin ve ipucunda "kayıt yok" yazsın.

### Kart 2 – Yem grafiği

- Sağ üst köşede iki seçenek: **Aylık \| Yıllık** (haftalık görünüm yoktur). Varsayılan Aylık.

- **Aylık:** seçili ayın günlük yem tüketimi. **Yıllık:** son 12 ayın aylık yem tüketimi.

- Seriler yem gruplarına göre ayrı olsun: **Süt yemi**, **Besi yemi**, **Buzağı yemi** (ve tanımlıysa Diğer/kaba yem). Yığılmış sütun veya ayrı çizgi olarak gösterilebilir.

- Kartta birim seçici olsun: **kg \| çuval**. İpucunda her iki birim birlikte gösterilsin (ör. "12 çuval • 600 kg").

- Grafiğin üstünde seçili dönemin toplam tüketimi, toplam yem maliyeti ve litre süt başına yem maliyeti yazsın.

> **Sürüm 3.42 – uygulamada yapılan (canlı sitede çalışıyor):** **Kaydırmalı Süt / Yem grafik alanı yapıldı** (işletme sahibinin isteği): Ana paneldeki Süt grafiği sola kaydırılınca (veya alttaki noktalar / sol-sağ oklarla) **Yem alımı** grafiği gelir; son bakılan grafik hatırlanır. Yem grafiğinde **Aylık \| Yıllık** seçimi vardır (varsayılan Aylık): Aylık, geçen ayın haftalık alımlarını (1–7, 8–14, …), Yıllık son 12 ayın aylık alımlarını gösterir. **Süt yemi, Besi yemi, Buzağı yemi ayrı eğri, üçünün toplamı ayrı (kalın) eğri**; lejanttan her eğri gizlenip gösterilir. Üstte dönemin toplam alımı (kg), torba sayısı ve tutarı (₺, personele gizli); ipucunda her grup kg, toplam kg, torba ve tutar. Veri: Yem sayfasındaki alımlar (iptal edilenler hariç); örnek işletmede kooperatif carisindeki yem alımları. Saman, silaj, kuru ot gibi kaba yemler bu grafikte yoktur. Bu sürümde grafik **tüketimi değil alımı** gösterir (işletme sahibinin isteği); kg \| çuval birim seçici ve litre süt başına yem maliyeti Sürüm 3.69'da Yem sayfasında "1 kg sütün yem maliyeti" kartı olarak yapıldı.

## 6.2 Hayvan dağılımı ve inek durumu

Ana panelde aktif hayvan sayısı ve iki pasta grafiği özet olarak gösterilsin; ayrıntıları Bölüm 7.5'te tanımlanmıştır. Satılan, kesilen ve ölen hayvanlar aktif sayılara dahil edilmez.

## 6.3 Aylık finansal özet

- Üretilen süt ve kooperatife teslim edilen süt.

- Süt geliri, yem gideri, veteriner/ilaç gideri, diğer gelir ve giderler.

- Toplam gelir, toplam gider ve net işletme sonucu.

- Tahakkuk esaslı sonuç ile nakit akışı birbirinden ayrıştırılabilsin.

## 6.4 Uyarılar

- Kızgınlık penceresinde olanlar (bugün izlenmesi gerekenler), tohumlama yapılacak hayvanlar, gebelik kontrolü günü gelenler, doğumu yaklaşan ve doğum günü geçenler.

- Kuruya çıkarma tarihi yaklaşan ve gelen inekler.

- Sütten kesme zamanı gelen buzağılar ve küpe numarası eksik hayvanlar.

- Sorunlu hayvanlar (3 tohumlamada tutmayan, doğumdan sonra kızgınlık görülmeyen).

- Yaklaşan/geciken aşılar ve bugün uygulanacak ilaçlar.

- İlaç bekleme süresi devam eden hayvanlar (kırmızı).

- Kritik yem stoğu, geciken kooperatif ödemeleri ve tamamlanmamış görevler.

- Uyarıya dokununca ilgili hayvan veya işlem ekranı açılsın; uyarıdan doğrudan kayıt girilebilsin (ör. "Gebelik kontrolü" uyarısından Gebe/Gebe değil seçimi).

> **Sürüm 3.8 – uygulamada yapılan (canlı sitede çalışıyor):** Ana panele **hava durumu kartı** eklendi (tüm temalarda): şu anki sıcaklık, hava, rüzgâr (km/s ve yön), nem, basınç; 7 günlük tahmin (en yüksek/en düşük, %30 ve üzeri yağış olasılığı); konum adı ve kaynak (Open-Meteo). Veri 30 dakika önbellekte tutulur; aynı anda gelen istekler tek istekte birleşir.

- **Hayvancılık önerileri** (havaya göre otomatik): yağış bekleniyorsa hayvanları kapalı alana alma ve yemi ıslatmama; 30 °C ve üzeri sıcaklıkta gölge, bol su, sağımı serin saatlere alma (ısı stresi); 0 °C ve altında suluk donması ve buzağıları koruma; kuvvetli rüzgâr/fırtınada ahır kapı ve çatılarını kontrol etme; aksi hâlde "hava hayvancılık için uygun" bilgisi.

- "Güncel rakamlar" kutucukları tıklanabilir ve Fiyat listesi ekranını açar. Hızlı işlemlerde "Yem gir" yem alım formunu, "Fiyat gir" fiyat formunu açar.

- Hava servisine erişilemezse kart "Hava durumu şu an alınamadı" der; uygulamanın geri kalanı etkilenmez.

> **Sürüm 3.9 – uygulamada yapılan (canlı sitede çalışıyor):** Hava durumu kartı büyük ve fotoğraflı hâle getirildi: arka planda çiftliğin **o anki havasına göre değişen gerçek manzara fotoğrafı** (güneşli, parçalı bulutlu, kapalı, yağmurlu, fırtınalı, karlı, sisli; gece açık/bulutlu havada yıldızlı gece fotoğrafı).
>
> **Sürüm 5.22 – canlıda (25 Aralık 2026) (veritabanı değişikliği yok):** **Hava kartının iki görünümü ve sade fiyat kutuları** (25 Aralık 2026; işletme sahibi: "kutuların köşesinde bir ikon olsun, kullanıcı değiştirebilsin, iki seçenek de olsun"). **Büyük:** bugünkü fotoğraflı kart. **Küçük:** derece, en önemli iki uyarı (tehlikeli olan önce; yağış, don, sıcak, rüzgâr) ve 5 günlük tahmin; uyarı ikiden çoksa kalan sayı yazar. Geçiş kartın sağ üstündeki simgeyle yapılır. Seçim kişiye özeldir ve hesaba yazılır (havaGorunum). Seçmemiş kişide telefonda küçük, bilgisayarda (1100 px ve üstü) büyük gelir. **Fiyat kutuları (4.08'deki varsayılan değişti):** seçim yapmamış kişide "Yandan fotoğraf" yerine "Küçük fotoğraf" gelir; beş görünümün hepsi durur, daha önce seçim yapanın görünümü değişmez. **Aydınlatma metni 1.2:** 5. bölüme telefondaki internetsiz kopya eklendi (süt toplayıcının telefonunda üye no, ad, köy, süt ve rota; telefon numarası yazılmaz; en çok 30 gün kullanılır, çıkışta silinir).

- Kartta: konum, büyük anlık sıcaklık, hava adı ve simgesi; **hissedilen sıcaklık**, nem, rüzgâr (km/s ve yön), basınç, **UV indeksi ve düzeyi** (Düşük \<3, Orta 3–5, Yüksek 6–7, Çok yüksek 8–10, Aşırı 11+); 7 günlük tahmin (en yüksek/en düşük, her gün yağış olasılığı, %50 ve üzeri vurgulu).

- **Yağış uyarısı** şeridi: şu an yağmur/kar/fırtına veya yağış varsa (mm ile), yoksa bugün ya da yarın yağış olasılığı %50 ve üzeriyse gösterilir ("Yarın %80 olasılıkla yağış bekleniyor (≈6 mm)").

- Kartın alt beyaz bölümünde "Hayvanlarınız için" önerileri ve kaynak satırı (konum • Veri: Open-Meteo • Fotoğraf: Pexels).

> **Sürüm 3.21 – uygulamada yapılan (canlı sitede çalışıyor):** **Geniş panel düzeni ve görünür hava fotoğrafı** (işletme sahibinin ekran görüntüsü üzerindeki isteği).

- Ayarlar \> Görünüm ve tema'da yeni seçenek **Yeşil Vadi – Geniş**. Renkleri Yeşil Vadi ile aynıdır; yalnız ana panelin **bilgisayar ekranındaki** (en az 1100 piksel genişlik) yerleşimi değişir.

- Bu temada sol sütunda karşılama kartı, hızlı işlemler ve Bugünkü işlerim; **sağ üstte hava durumu kartı** (eski düzende Güncel rakamlar'ın yeri); **en sağda dar, dikey bir "Güncel rakamlar" sütunu** (her fiyat bir satır: ad ve fiyat solda-sağda, birim ve değişim altında; altta süt-yem paritesi). Sütun sayfa kaydırılınca ekranda kalır. Süt grafiği, karne ve dağılım kartları ana alanda olduğu gibi devam eder.

- Telefon ve tablette (1100 pikselden dar) bu tema Yeşil Vadi ile aynı tek sütun düzenini kullanır; kartların sırası bozulmaz.

- Bu temada hava kartının altındaki "konum • Veri: Open-Meteo • Fotoğraf: Pexels" satırı gösterilmez. Open-Meteo verisinin lisansı (CC BY 4.0) kaynak gösterilmesini istediği için kaynak bilgisi **Aydınlatma Metni'ne** (/kvkk, Open-Meteo maddesi) eklendi.

- **Hava fotoğrafı düzeltmesi (tüm temalar):** fotoğraf ufuk çizgisine göre kadrajlanır (dikeyde %62), koyu katman yalnız üst kenarda ince ve altta (günler satırında) bulunur, ortası açıktır; ölçüm ve gün kutuları daha şeffaf ve az bulanıktır, yazılar gölgeyle okunur. Bilgisayarda fotoğraf alanı en az 380 piksel yüksekliktedir; böylece ahır, tarla, gökyüzü seçilebilir.

- Test: tests/e2e/panorama.js (5 senaryo: varsayılan temada eski düzen, tema seçimi, hava sağ üstte ve rakamlar en sağda dikey, telefonda tek sütun, aydınlatma metninde kaynak).

> **Sürüm 3.23 – uygulamada yapılan (canlı sitede çalışıyor):** **Paneli düzenle – kartları taşıma, sütun değiştirme, gizleme** (işletme sahibinin isteği).

- Ana Panel'in sağ üstünde **"Paneli düzenle"** düğmesi. Basınca kartlar düzenleme moduna geçer; üstte sabit bir şerit çıkar: açıklama, **İlk hâline döndür**, **Vazgeç**, **Kaydet**.

- Taşınabilen kartlar: Karşılama ve bakiye, Hızlı işlemler, Bugünkü işler / hatırlatmalar, Hava durumu, Güncel rakamlar, Süt grafiği, Aylık karne, Hayvan dağılımı, İnek durumu. Yetkisi olmayan kart (personelde karne) listede de görünmez.

- **Bilgisayarda** (en az 1100 piksel) üç sütun vardır: Sol, Orta ve **Sağ (dar)**. Kart tutamağından tutulup sürüklenerek başka bir kartın önüne/arkasına veya boş sütuna bırakılır; ayrıca her kartta ▲ ▼ (sıra) ve ◀ ▶ (sütun) okları bulunur. Dar sağ sütun boşsa ekran iki sütundur; sağ sütunda yalnız "Güncel rakamlar" varsa sayfa kayarken yerinde kalır.

- **Telefonda** tek sütun vardır; kartlar ▲ ▼ ile sıralanır (sürükleme telefonda kullanılmaz).

- Her kartta **göz simgesi** kartı gizler (silinmez); gizli kart düzenleme modunda soluk görünür ve yeniden açılabilir.

- Telefon, bilgisayar ve "Yeşil Vadi – Geniş" teması için **üç ayrı düzen** saklanır; birini değiştirmek diğerini bozmaz. Geniş temanın varsayılanı Sürüm 3.21'deki düzendir (hava ortada üstte, rakamlar dar sağ sütunda).

- **Saklama:** düzen her kullanıcının kendisine aittir (sahip, yönetici ve personel ayrı düzen kurar). Önce cihazda saklanır; 20261214000001_panel_duzen.sql çalıştırıldıktan sonra kullanıcının hesabına (user_preferences.panel_duzen) da yazılır ve başka cihazda aynı düzen gelir. Bozuk veya eski düzen otomatik onarılır; yeni eklenen kart varsayılan yerine konur.

- Testler: birim src/domain/panelDuzen.test.ts (3), veritabanı testi 29 (kullanıcı yalnız kendi düzenini okur/yazar), tarayıcı tests/e2e/paneldz.js (7).

> **Sürüm 3.49 – uygulamada yapılan (canlı sitede çalışıyor):** **Hava kartının altındaki "Veri: Open-Meteo • Fotoğraf: Pexels" yazısı tüm temalarda kaldırıldı** (işletme sahibinin isteği; daha önce yalnız Panorama düzeninde gizlenmişti, Yeşil Vadi gibi varsayılan düzende görünmeye devam ediyordu). Kartın altında artık yalnız konum adı (köy, ilçe, il) yazar. Open-Meteo verisinin (CC BY 4.0) ve Pexels fotoğraflarının kaynak bilgisi Aydınlatma Metni'nde (/kvkk) durmaya devam eder.
>
> **Sürüm 3.71 – uygulamada yapılan (canlı sitede çalışıyor):** **Sade ana panel, "Bugün yapılacaklar" kartı ve kart ekle / kaldır** (işletme sahibinin isteği: "arayüz olabildiğince basit, kullanışlı ve premium olsun"; önce/sonra önizlemesinden sonra 1. adım onaylandı; hava durumu kalacak, kartlar widget gibi eklenip sıralanabilecek). (1) **Karşılama kartı kısaldı:** selamlama ve gün adıyla tarih, altında üç kutu: dünkü süt (önceki güne göre % değişim), tank (doluluk %), kooperatif bakiyesi (kısa gösterim, ör. "₺107 bin • alacak"; tam tutar Finans'ta; personelde aktif hayvan sayısı). Büyük bakiye satırı kalktı. (2) Yeni **"Bugün yapılacaklar"** kartı karşılamanın hemen altında: bugünün sütü girilmediyse "Gir" düğmesiyle satır, bugünkü ve geciken görevler (yalnız kişinin kendi / herkese açık görevleri), otomatik hatırlatmalar; acil olanlar üstte ve kırmızı, "N acil iş var" özeti, en çok 5 satır, "Tümü (N)" Görevler'e götürür; boşsa "Bugün için bekleyen iş yok". (3) **Paneli düzenle** düğmesi panelin en altına taşındı ("kart ekle, kaldır, sırala"). Düzenlemede her kartta ▲ ▼ (bilgisayarda ◀ ▶ ve sürükleme) ve **✕ Kaldır**; kaldırılan kartlar en alttaki **"Kart ekle"** listesinde açıklamasıyla durur, "+" ile eklenen kart karşılamanın hemen altına gelir. Düzenlemede kart içerikleri kısaltılmış önizleme olarak görünür. (4) Sade ilk ekran için **Hızlı işlem düğmeleri** satırı (aynı işler "+" düğmesinde) ve eski **Bugünkü işler / hatırlatmalar** kartı varsayılan olarak kaldırılmış gelir; "Kart ekle"den geri eklenebilir. Daha önce düzen kaydetmiş kullanıcıda bunlar yerinde kalır, yalnız "Bugün" kartı karşılamanın altına eklenir. Hava durumu kartı yerinde kalır. (5) **Üst bant:** "Çevrimiçi" yazısı kalktı, yalnız internet kesilince kırmızı "Çevrimdışı" görünür; zildeki sayı yalnız **acil** hatırlatmaları sayar (acil yoksa küçük nokta). Veritabanı değişikliği yok. Testler: src/domain/panelDuzen.test.ts (4), tests/e2e/paneldz.js (9), hatirlatma.js, gorev.js, ayar.js güncellendi.
>
> **Sürüm 3.72 – uygulamada yapılan (canlı sitede çalışıyor):** **"Paneli düzenle" düğmesi yine panelin sağ üstünde** (işletme sahibinin isteği: "paneli düzenle eski yerinde olsun"). Sürüm 3.71'de panelin en altına taşınan düğme, eskisi gibi karşılama kartının üstünde, sağda küçük düğme olarak durur. Düzenleme açıkken "Kart ekle" listesi yine panelin en altında görünür. Yardım metni güncellendi. Veritabanı değişikliği yok.
>
> **Sürüm 3.73 – uygulamada yapılan (canlı sitede çalışıyor):** **Gruplu "Diğer" menüsü ve "Girilmedi" yazısı** (işletme sahibinin isteği). (1) Diğer menüsü uzun tek liste yerine dört başlık altında: **Hayvan** (Üreme ve doğum, Aşı ve ilaç, Soy ağacı, Besi), **Yem ve fiyat** (Yem ve rasyon, Fiyat listesi), **Finans ve rapor** (Kooperatif karnesi, Raporlar), **İşletme** (Görevler / Hatırlatmalar, Bilgi bankası, İşlem geçmişi, Ayarlar, Abonelik, Yardım ve rehber, Yönetim paneli). Satırlar tek satır ve kısa; alt açıklamalar kalktı. **Simgeler eskisi gibi renkli kutularda kalır** (işletme sahibi tek renkli simgeleri istemedi). Rol ve takip modu kuralları aynı (İşlem geçmişi yalnız sahip, Besi açıksa, Abonelik personelde yok, Yönetim paneli yalnız platform yöneticisi); boş kalan başlık gösterilmez. (2) Ana paneldeki "Dünkü süt" kutusunda süt girilmemişse çıkan "Girilmedi" yazısı dar telefonda da sığacak şekilde biraz küçültüldü. Veritabanı değişikliği yok.
>
> **Sürüm 3.74 – uygulamada yapılan (canlı sitede çalışıyor):** **Karşılama kartında küçük kooperatif kutusu** (işletme sahibinin isteği: "iyi günlerin yanında eskisi gibi finansı yazabilirsin, küçük olsun ama anlaşılır olsun"; önizleme onaylandı). Selamlama ve tarihin sağında küçük kutu: "Kooperatif", tam tutar (ör. ₺106.755) ve altında "alacaklısınız" / "borçlusunuz"; dokununca Finans açılır. Personel bu kutuyu görmez. Bu yüzden alttaki üç kutunun üçüncüsü artık herkes için **Hayvan** (aktif hayvan sayısı) oldu; 3.71'deki kısaltılmış "₺107 bin" kooperatif kutusu kalktı. Veritabanı değişikliği yok.

# 7. HAYVAN KAYITLARI

**İlgili bölümler:** 8, 15, 16, 28, 40 (bkz. Konu haritası).

Her hayvanın benzersiz bir dijital kartı olmalıdır.

## 7.1 Hayvan ekleme formu

- **Zorunlu alanlar:** küpe numarası (işletme içinde benzersiz; Türkiye sığır küpesinde TR + il kodu (2 rakam) + küpede yazan numara, kayıtta toplam 12 rakam – Sürüm 3.81; ithal/eski küpe ve geçici numara serbest yazılır), cinsiyet, doğum tarihi (bilinmiyorsa tahmini yaş/tarih ve "tahmini" işareti).

- **Fotoğraf:** kameradan çek veya galeriden seç; birden fazla fotoğraf eklenebilir, biri kapak fotoğrafı seçilir.

- **İsim/etiket**, ırk (listeden: Holstein, Simental, Montofon (Esmer), Jersey, Yerli Kara, Melez, Diğer; liste Ayarlar'dan genişletilebilir).

- **Anne:** işletmedeki dişi hayvanlar arasından küpe numarası veya isimle aranarak seçilir (arşivdekiler dahil). Listede fotoğraf, küpe no ve isim görünür. Anne işletmede kayıtlı değilse "Kayıtlı değil" seçilip küpe no/isim serbest metin girilebilir; bilinmiyorsa "Bilinmiyor".

- **Baba:** üç seçenek: (a) işletmedeki erkek hayvanlardan küpe no ile seç, (b) suni tohumlama – boğa adı/sperma kodu/firma serbest metin, (c) Bilinmiyor.

- **Giriş şekli:** işletmede doğdu veya satın alındı. Satın alındıysa alış tarihi, alış fiyatı, satıcı ve giriş ağırlığı.

- **Amaç (isteğe bağlı):** süt, besi, damızlık. Erkek hayvanda "damızlık" işaretliyse tohumlama ekranında baba seçiminde üstte listelenir.

- Serbest not.

- Anne seçiminde mantık kontrolleri: anne dişi olmalı, yavrudan en az ~18 ay büyük olmalı, kendisi veya kendi yavrusu seçilemez; aksi hâlde engel veya açık uyarı.

> **Sürüm 3.54 – uygulamada yapılan (canlı sitede çalışıyor):** **e-Devlet'ten doldur** (işletme sahibinin isteği: "e-Devlet'ten kulak küpesinden sorgu atıp verileri doldurabilir miyiz"). Araştırma: TÜRKVET'in özel yazılımlara açık bir bağlantısı (API) yoktur; bağlantı ancak Bakanlıkla protokolle alınabilir. e-Devlet'e kullanıcının şifresiyle girilmez (şifre istenmez kuralı). e-Devlet'teki "Küpe ile Büyükbaş Hayvan Sorgulama" sayfası giriş istemez, ancak Agrovia'nın sunucusundan otomatik sorgulanması (yurt dışı sunucu, olası doğrulama kodu, kullanım koşulları, habersiz bozulma) önerilmedi. Yapılan (yarı otomatik): yalnız **Hayvan ekle** formunda **"e-Devlet'ten doldur"** düğmesi. (1) "e-Devlet sorgu sayfasını aç": yazılmış küpe numarası panoya kopyalanır, e-Devlet sorgu sayfası yeni sekmede açılır. (2) Kullanıcı sorgular, sonuç sayfasında Tümünü seç → Kopyala yapar. (3) "Yapıştır" (pano) veya kutuya yapıştırma: **küpe no, doğum tarihi, ırk (uygulamanın ırk listesine eşlenir: SİMENTAL → Simental, Holştayn/Siyah Alaca → Holstein, Esmer → Montofon (Esmer), Kültür melezi → Melez; listede yoksa aynen) ve cinsiyet** forma yazılır; "e-Devlet bilgileri yazıldı … Lütfen kontrol edin" notu çıkar. (4) e-Devlet'teki **son aşı bilgileri** (Aşı Tarihi / Aşı Grubu tablosu) listelenir; "e-Devlet'teki aşıları da kaydet (N)" açıksa (varsayılan) kayıtta hayvanın aşı geçmişine yazılır ve işletmenin aşı listesindeki türe bağlanır (ŞAP → Şap, LSD → Nodüler ekzantem (LSD), BRUCELLA → Brusella; listede yoksa adıyla), not "e-Devlet kaydından"; sıradaki aşı zamanı ve gecikme buna göre hesaplanır. Durumu "Canlı" değilse (ör. Kesildi) ve türü sığır değilse uyarı çıkar. Sekmeli (bilgisayar) ve satırlı (telefon) kopyalama biçimleri, boşluklu küpe (TR 06 …) ve noktalı tarih okunur; küpe ve doğum tarihi bulunamazsa uyarı verilir, form değişmez. Düzenleme formunda düğme yoktur (Sürüm 3.84'ten beri düzenleme formunda da vardır). Veritabanı dosyası gerekmez. Testler: src/domain/edevlet.test.ts (6), tests/e2e/edevlet.js (6).

- İleride (Bölüm 41.3): kullanıcı sayısı artınca Tarım ve Orman Bakanlığı ile veri paylaşım protokolü (TÜRKVET) için başvuru değerlendirilir; e-Devlet "Üzerime kayıtlı hayvanlar" listesinden toplu aktarım, listenin biçimi görülünce yapılabilir.

> **Sürüm 3.55 – uygulamada yapılan (canlı sitede çalışıyor):** **Küpeyi fotoğrafla oku** (işletme sahibinin isteği: "küpe fotoğrafını çeksin, oradan küpe numarasını oku"). Hayvan ekle formunda **"Küpeyi fotoğrafla oku"** düğmesi telefonun arka kamerasını (veya galeriyi) açar. Fotoğraf **telefonda okunur** (açık kaynak Tesseract OCR; dosyalar CDN yerine sitemizin /ocr klasöründen, yalnız düğmeye basılınca indirilir, yaklaşık 7 MB, sonra tarayıcı önbelleğinde kalır); fotoğraf hiçbir sunucuya gönderilmez, gizli anahtar gerekmez. Okuma: fotoğraf griye çevrilip küçültülür (küpe yazısı büyük olduğundan küçük boyut daha isabetli), 450 / 700 / 1000 piksel boyutlarında karşıtlık ve siyah-beyaz olarak okunur, iki okuma aynıysa durulur; sonunda ağırlıklı oy ile en olası numara seçilir. Yalnız T, R ve rakamlar okunur; sık karışan harfler rakama çevrilir (O→0, I/L→1, S→5, B→8); "TR" + il kodu + sıra no birleştirilir, en çok 12 rakam alınır (ör. TR 50 / 0000 / 5429 86 → TR500000542986); barkod altındaki tekrar eklenmez. Okunan numara Küpe no alanına yazılır, fotoğrafın küçüğü ve "Fotoğraftan okunan: … lütfen küpedeki numarayla karşılaştırın" notu görünür; okumalar farklıysa **"Başka okuma"** düğmeleriyle diğer seçenek seçilir; ardından "e-Devlet'ten doldur" bölümü kendiliğinden açılır (sonraki adım: e-Devlet sorgu sayfasını aç). Numara bulunamazsa "Numara okunamadı – yakından, gölgesiz, düz çekin ya da elle yazın" uyarısı çıkar, alan değişmez. Gerçek küpe fotoğraflarıyla isabet henüz ölçülmedi; işletme sahibinin denemesiyle iyileştirilecek. Testler: src/domain/kupeOku.test.ts (8), tests/e2e/kupefoto.js (4; çizilmiş düz, eğik, büyük JPEG ve numarasız küpe resmi).
>
> **Sürüm 3.56 – uygulamada yapılan (canlı sitede çalışıyor):** **e-Devlet'ten otomatik sorgu** (işletme sahibinin isteği ve kararı: "kopyala yapıştırla uğraşmasın, fotoğrafını çeksin, sen sorgula bilgileri al"). Yeni Vercel sunucu fonksiyonu **/api/kupe?no=TR…**: e-Devlet "Küpe İle Büyükbaş Hayvan Sorgulama" hizmetini (e-Devlet girişi istemeyen, herkese açık sorgu) kullanıcı adına sorgular: sorgu sayfası açılır (çerez + form jetonu), küpe numarası gönderilir, sonuç sayfası (dl/dt/dd bilgileri ve Son Aşı Bilgileri tablosu) Sürüm 3.54'teki okuyucuyla ayrıştırılır; JSON döner (küpe, doğum tarihi, ırk, tür, cinsiyet, durum, aşılar). Kayıtsız küpede e-Devlet "teknik aksaklık" mesajıyla boş (-) alanlar döndürür; bu durumda "e-Devlet'te … numaralı büyükbaş hayvan bulunamadı" (404) denir. Güvenlik: yalnız giriş yapmış Agrovia kullanıcıları kullanabilir (Supabase oturumu /auth/v1/user ile doğrulanır; yayınlanabilir anahtar, gizli anahtar yok); e-Devlet'e yalnız küpe numarası gider, kullanıcının e-Devlet şifresi istenmez; yanıt önbelleğe alınmaz. Uygulamada: Hayvan ekle'de **"Küpeyi fotoğrafla oku"** sonrası sorgu **kendiliğinden** yapılır ve form dolar; küpe elle yazıldıysa **"e-Devlet'ten bilgileri getir"** düğmesi (geçerli TR numarası yazılınca açılır). e-Devlet'e ulaşılamazsa veya deneme modundaysa uyarı çıkar ve Sürüm 3.54'teki elle kopyala–yapıştır bölümü açılır ("e-Devlet'ten elle kopyala–yapıştır" bağlantısı her zaman var). Riskler (işletme sahibine bildirildi): e-Devlet sayfası değişirse veya sunucumuzu engellerse özellik durur (elle yöntem kalır); kullanım koşulları otomatik sorguyu açıkça yasaklamıyor ama izin de vermiyor; kalıcı çözüm Bakanlıkla protokoldür (41.3). Geliştirme ortamından gerçek sorgu denendi: işletme sahibinin ineği 2,3 saniyede geldi, kayıtsız numarada "kayıt yok". Testler: src/lib/kupeSorgu.test.ts (3; örnek e-Devlet sayfaları src/lib/edevlet.ornek.html ve edevlet.yok.html), tests/e2e/kupesorgu.js (4; sahte Supabase ile oturum anahtarı, form, aşıların türlere bağlanarak kaydı, kayıtsız küpe, erişim hatası).
>
> **Sürüm 3.80 – uygulamada yapılan (canlı sitede çalışıyor):** **Küpe no alanında "TR" sabit, 12 rakam denetimi** (işletme sahibinin isteği: "küpe girerken TR direkt yazılı gelsin, sonrasını kullanıcı doldursun; kaç haneliyse uyarı gelsin, eksik ya da fazla numara girmesin"). **(1)** Hayvan ekle / düzenle ve Doğum ekranındaki yavru küpesinde alanın başında **TR** sabit yazılıdır; kullanıcı yalnız rakamları girer (telefonda rakam klavyesi açılır). Harf ve boşluk alınmaz; yapıştırılan "TR50 0000542986" gibi metinden rakamlar ayıklanır. **(2)** Türkiye sığır küpesi **TR + 12 rakam** (2 rakam il kodu + 10 rakam sıra no) kabul edilir: 12'den fazla rakam yazılamaz; altında sayaç "9/12 rakam – 3 rakam eksik" (turuncu), tamamlanınca "12/12 rakam – tamam" (yeşil) yazar. Eksik numarayla **Kaydet** engellenir, uyarı çıkar ve form hatalı alana kayar. Kayıtta küpe "TR500000542986" biçiminde saklanır. **(3) İstisnalar:** "TR ile başlamayan veya farklı numara (ithal, eski küpe)" bağlantısıyla serbest yazılır; **Geçici numara** açıkken de serbest yazılır (ör. G-12); daha önce eski biçimde kaydedilmiş küpe (ör. "TR34 0001") düzenlemede olduğu gibi açılır, küpe değiştirilmedikçe zorlanmaz. Doğumda yavru küpesi yine boş bırakılabilir (geçici numara verilir). Küpe fotoğrafından okunan ve e-Devlet'ten gelen numara alana yazılır; e-Devlet'teki numara 12 rakam değilse alan kendiliğinden serbest yazıma geçer. **Not:** 12 rakam kuralı Türkiye'deki güncel sığır küpesine göredir (Sürüm 3.81'de giriş biçimi "il kodu + küpedeki numara" olarak düzeltildi; kaydedilen numara yine 12 rakamdır); farklı biçimde küpe görülürse serbest yazım kullanılır ve bu belgeye işlenir. Testler: birim testleri (2 yeni), tests/e2e/kupetam.js.
>
> **Sürüm 3.81 – uygulamada yapılan (canlı sitede çalışıyor):** **Küpe no alanı düzeltildi: il kodu + küpedeki numara** (işletme sahibi gerçek bir küpenin fotoğrafını gönderdi: üzerinde "TR 50" ve altında büyük harflerle "773273" yazıyor; "burada 12 hane yok"). Resmî numara yine **TR + 2 rakam il kodu + 10 rakam sıra no**dur (bu küpe TR50 0000773273), ama küpenin üzerinde sıra numarasının baştaki sıfırları basılmaz. 3.80'deki "12 rakam yazın" kuralı bu yüzden kaldırıldı. **Yeni alan küpenin üzerindeki gibidir:** sabit **TR** + **il kodu kutusu** (2 rakam; 2 rakam yazılınca numara kutusuna kendiliğinden geçer) + **numara kutusu** (küpede ne yazıyorsa; en çok 10 rakam, fazlası yazılamaz). Baştaki sıfırları uygulama ekler; altında "Kaydedilecek numara: TR50 0000773273" yazar. Uyarılar: il kodu eksikse "İl kodunu yazın: küpede TR'nin yanındaki 2 rakam", il kodu 01–81 dışındaysa "İl kodu 01 ile 81 arasında olmalı", numara yoksa "Küpedeki numarayı yazın"; bu durumlarda kayıt yapılmaz. Tam numara (ör. "TR50 0000773273") yapıştırılırsa iki kutuya bölünür. Fotoğraftan "TR50773273" gibi sıfırları eksik okunan numara da resmî biçime çevrilir. Serbest yazım (ithal/eski küpe, geçici numara) ve eski biçimli kayıtların korunması 3.80'deki gibidir. Düzeltilen hatayı yazınca eski uyarı hemen kalkar. **Bilinen sınır:** işletme sahibinin gönderdiği uzaktan çekilmiş fotoğrafta küpe yazısı fotoğraftan doğru okunamadı (küpe görüntünün küçük bir parçası); okunan numara her zaman kullanıcıya gösterilir ve elle düzeltilir. Fotoğraftan okumanın gerçek küpe fotoğraflarıyla iyileştirilmesi sıradaki işlere eklendi. Testler: birim testleri (4; 3.80'deki 2 testin yerine), tests/e2e/kupetam.js (7).
>
> **Sürüm 3.82 – uygulamada yapılan (canlı sitede çalışıyor):** **Küpeyi fotoğrafla okuma gerçek küpelere göre iyileştirildi** (işletme sahibi: "yanımda yok, sen iyileştirebildiğin kadar iyileştir"). Gönderilen gerçek fotoğrafta (uzaktan, küpe fotoğrafın küçük bir parçası, sol yarısı gölgede, "TR 50" / barkod / dar ve uzun rakamlarla "773273") eski yöntem TR75 490044 okuyordu; yeni yöntemle **TR50 0000773273** doğru okunuyor (yaklaşık 3–4 saniye). Yöntem: **(1)** fotoğraf küçültülüp **sarı küpe rengiyle** küpe bölgesi bulunur ve kırpılır (en çok 2 aday bölge; kahverengi tüy sarı sayılmaz); **(2)** küpe içinde gölgeye dayanıklı (yerel ortalamalı) eşikle koyu yazı ayrılır ve **yazı satırları** bulunur; net barkod satırı atlanır; **(3)** yazı eğikse eğiklik ölçülür, düzeltilmiş hâli de okunur; **(4)** her satır ayrı ayrı, **yatayda genişletilerek** okunur (küpe rakamları çok dar basıldığı için okuma motoru genişletilmiş hâli doğru okuyor); farklı boyutlarda en çok 5 okuma yapılır, iki okuma aynı çıkınca durulur, değilse oylanır; **(5)** TR/R harfli ve 2 rakamlı satır il kodudur (01–81), altındaki rakam satırları numaradır. Sarı küpe bulunamazsa eski yöntem (tüm fotoğraf) kullanılır. Yalnız numara okunup il kodu okunamazsa numara kutusu doldurulur ve "il kodu okunamadı, TR'nin yanındaki 2 rakamı yazın" uyarısı çıkar (il kodu boş kalırken kayıt yapılmaz). Okunan numara ekranda "TR50 0000773273" biçiminde gösterilir; kullanıcı küpeyle karşılaştırır. **Not:** tek gerçek fotoğrafla ve çizilmiş küpelerle denendi; farklı ışık ve açılarda gerçek küpe fotoğraflarıyla denemeye devam edilecek. Testler: birim testleri (src/domain/kupeGoruntu.test.ts, 6; kupeOku.test.ts'e il kodu boş durumu), tests/e2e/kupefoto.js (5; gerçeğe benzer küpe resmi eklendi).
>
> **Sürüm 4.16 – uygulamada yapılan (canlı sitede çalışıyor):** **e-Devlet hayvan listesinden sürüyü tek seferde yükleme** (14 Aralık 2026; rakip/pazar raporunun 6. maddesi; işletme sahibinin isteği: "e-Devlet'ten belge, içinde Nasıl yaparım butonu ekle, oradan baka baka e-Devlet'ten alsın belgeyi"). Hayvanlar sayfasında "Hayvan ekle"nin yanında **"e-Devlet'ten yükle"** düğmesi; alttan açılan panelde **"Nasıl yaparım?"** adımları (açılıp kapanır): (1) "e-Devlet'te aç" ile "Üzerime Kayıtlı Büyükbaş Hayvan Listelerini Sorgulama" sayfası (turkiye.gov.tr/gtvh-uzerime-kayitli-buyukbas-hayvan-listelerini-sorgulama) açılır, kullanıcı kendi şifresiyle girer; (2) işletmesini seçip sorgular; (3) Yol 1: "Belge oluştur / İndir" ile PDF'i indirir, "Belgeyi seç (PDF)" ile yükler; Yol 2: listeyi Tümünü seç → Kopyala yapıp "Yapıştır"a basar (ya da kutuya yapıştırır); (4) çıkan listeyi kontrol edip "N hayvanı ekle" der. **Okuma (domain/edevletListe.ts):** tablonun sütun sırası bilinmediği için her satırda küpe, tarih, cinsiyet (DİŞİ/DISI/Erkek) ve ırk aranır; satırdaki ilk küpe hayvanın, ikincisi annenin; birden çok tarih varsa en eskisi doğum tarihi. Telefonda hücreler alt alta kopyalanırsa küpe blokları ayrı ayrı okunur. Irk e-Devlet adından Agrovia listesine eşlenir (Siyah Alaca → Holstein); bulunmazsa "Melez". PDF yazısı tarayıcıda pdf.js ile çıkarılır (lib/pdfYazi.ts; yalnız bu ekranda iner, internetsiz önbelleğe alınmaz); taranmış (fotoğraf) PDF okunamaz, o zaman kopyala-yapıştır önerilir. **Liste:** küpe, cinsiyet, ırk, doğum tarihi, anne küpesi; sürüde zaten kayıtlı küpeler ("TR34 0001" = "TR34 0000000001" sayılır) "Zaten kayıtlı" yazar ve seçilemez; doğum tarihi veya cinsiyeti okunamayan satırlar "Bilgi eksik" yazar, seçilemez, "Hayvan ekle" ile tek tek eklenmesi söylenir. **Kayıt (yaz.hayvanTopluEkle):** seçilenler tek seferde eklenir (not: "e-Devlet listesinden eklendi"); annesi sürüde ya da aynı listede olan, dişi ve en az 300 gün büyükse anne bağı kurulur ve giriş "İşletmede doğdu" olur; değilse giriş "Satın alındı", anne küpesi işletme dışı anne alanına yazılır. Kayıtlı küpe ikinci kez eklenmez. Agrovia kullanıcı adına e-Devlet'e giriş yapmaz, şifre istemez; listeyi kullanıcı kendi şifresiyle kendisi indirir (Sürüm 3.54 kuralı aynen; 3.56'daki herkese açık küpe sorgusu bundan ayrıdır). Veritabanı değişikliği yok. Test: edevletListe.test.ts (5), e2e edevletsuru.js.
>
> **Sürüm 4.22 – uygulamada yapılan (canlı sitede çalışıyor):** **Hayvan ekle › Toplu kayıt sekmesi** (15 Aralık 2026; işletme sahibinin isteği: "toplu hayvan kaydı için Hayvan ekle kısmına bir sekme yap; siteye tıklasın, tarayıcıda e-Devlet'e girsin, Yazdır'dan PDF alsın, toplu girişe bu PDF'i yüklesin"). Yeni hayvan eklerken formun üstünde **Tek hayvan / Toplu kayıt** seçimi vardır (düzenlemede ve buzağı ekleme gibi dolu açılan formlarda çıkmaz). Toplu kayıt, Sürüm 4.16'daki e-Devlet sürü yükleme ekranını aynı pencerede açar; Hayvanlar sayfasındaki "e-Devlet'ten yükle" düğmesi de durur. **Nasıl yaparım adımları gerçek e-Devlet ekranına göre yenilendi:** (1) "e-Devlet'te aç" ile "Üzerime Kayıtlı Büyükbaş Hayvan Listelerini Sorgulama" sayfası tarayıcıda açılır; (2) "Kimliğimi Şimdi Doğrula" ile e-Devlet şifresi, internet bankacılığı veya mobil imzayla giriş; (3) "Üzerinize Kayıtlı Büyükbaş Hayvanlar" listesi açılınca sağ üstteki **Yazdır**; (4) yazdırma ekranında **PDF olarak kaydet** (iPhone: Paylaş › Dosyalara Kaydet; Android: yazıcı yerine PDF olarak kaydet › indir); (5) Agrovia'da "Belgeyi seç (PDF)"; (6) listeyi kontrol edip Ekle. Kopyala-yapıştır başka yol olarak durur. "e-Devlet'te aç"ın yanında **Paylaş** düğmesi bağlantıyı paylaşır (telefonda paylaşma menüsü, bilgisayarda panoya kopyalama). **Okuma düzeltmesi:** e-Devlet tablosunun ilk sütunu "İşletme No"dur (TR500000020230 gibi) ve küpeyle aynı biçimdedir; satırların çoğunun başında tekrar eden bu numara (alt alta kopyalamada neredeyse her hayvanda bir kez geçen numara) hayvan veya anne sanılmaz, ayıklanır. Veritabanı değişikliği yok. Test: edevletListe.test.ts (7), e2e edevletsuru.js (5).
>
> **Sürüm 4.23 – uygulamada yapılan (canlı sitede çalışıyor):** **Toplu kayıt: e-Devlet uygulamasından değil web sitesinden** (15 Aralık 2026; işletme sahibinin isteği: "uygulamada değil web sitesinden yapmasını belirt, Yazdır kısmı telefon uygulamasında yok"). Nasıl yaparım adımlarının üstünde uyarı: "e-Devlet uygulamasından değil, web sitesinden yapın. Telefondaki e-Devlet uygulamasında Yazdır düğmesi yoktur. Sayfa e-Devlet uygulamasında açılırsa Bağlantıyı kopyala'ya basın, Safari veya Chrome'un adres çubuğuna yapıştırıp oradan giriş yapın." 1. adım sayfanın tarayıcıda (Safari, Chrome) açıldığını söyler. Sürüm 4.22'deki Paylaş düğmesi **Bağlantıyı kopyala** oldu (kopyalanamazsa telefonun paylaşma menüsü açılır). Veritabanı değişikliği yok. Test: e2e edevletsuru.js (5).
>
> **Sürüm 5.23 – canlıda (25 Aralık 2026) (veritabanı değişikliği yok):** **Toplu kayıttan sonra eksikleri tamamlama ve aşıların arka planda gelmesi** (25 Aralık 2026; işletme sahibi örnek ekranı gördü; "sağmal mı gebe mi, karnında kaç aylık, onları da doldurman gerekmez mi", "foto ekle diyebilir", "çiftçiye sormasına gerek yok, toplu listeyi yükleyince sen sorgunu yap", "aşı harici bilgileri kaydet, kullanıcının uygulamayı kullanmasına engel olma"). **Eksikler:** e-Devlet listesinde küpe, doğum tarihi, cinsiyet, ırk ve anne küpesi vardır; isim, son doğum, gebelik ve sağmal/kuru yoktur. Liste eklenince bunlar sorulur, "Sonra yazarım" ile geçilir. Yalnız tohumlama yaşını (Ayarlar › Üreme süreleri, varsayılan 15 ay) geçmiş dişiler sorulur; erkek, buzağı ve küçük dişi sorulmaz. İki yaşından küçük ve yavrusu olmayan dişi düve sayılır, son doğum sorulmaz ("Bu hayvan doğurdu" ile açılır). Her hayvanda: foto, isim, son doğum ya da "Daha hiç doğurmadı", Gebe / Tohumlandı / Boş, gebeyse kaç aylık (1–9) ya da tohumlama tarihi, Sağmal / Kuruda. Yavrusu sürüde olan ineğin son doğumu yavrunun doğum tarihinden hazır gelir. Doğuma kuruya çıkarma süresinden (60 gün) az kaldıysa Kuru, yoksa son 305 günde doğurduysa Sağmal önerilir. Ay seçilince tohumlama tarihi yaklaşık yazılır ve kayıtta belirtilir. Çelişen bilgi (doğumdan önce başlamış gebelik, küçük yaşta doğum, ileri tarih) kaydedilmez. Her hayvan ayrı kaydedilir; kalanlar için Hayvanlar sayfasında "… hayvanın doğum ve gebelik bilgisi eksik" satırı durur. **Aşılar:** hayvanlar önce kaydedilir, kimse beklemez. Uygulama açıkken eklenen her hayvanın küpesi e-Devlet'in şifre istemeyen küpe sorgusundan sırayla sorgulanır, aşılar aşı geçmişine yazılır (aynı gün aynı aşı tekrar yazılmaz). İlerleme Hayvanlar sayfasında görünür. Hız bilerek düşüktür: 18 hayvana kadar 10, daha büyük sürüde 31 saniyede bir; 48 hayvan yaklaşık 25 dakika. Kişi başına 10 dakikada 20, günde 300 sorgu sınırı sürer. Uygulama kapanırsa aynı telefonda kaldığı yerden devam eder. e-Devlet hata verirse 2 ve 4 dakika, sonra saatte bir yeniden denenir. Bu, 4.16'daki "Agrovia e-Devlet'e kendisi bağlanmaz" ifadesinin yerine geçer: liste yine kullanıcı tarafından alınır ve şifre istenmez, ama aşı sorgusunu Agrovia'nın sunucusu yapar. **Risk (işletme sahibine bildirildi):** e-Devlet otomatik sorguya açıkça izin vermiyor; sunucu engellenirse tek hayvan sorgusu da durur, elle kopyala–yapıştır kalır. Örnek modda sorgu gönderilmez.
>
> **Sürüm 4.26 – uygulamada yapılan (canlı sitede çalışıyor):** **Resimli "Nasıl yaparım?"** (15 Aralık 2026; işletme sahibinin isteği: "toplu hayvan kayıt açıklaması çok yazı olmuş; sana görselleri attım, onları da gösteren bir nasıl yapılır hazırla"). Toplu kayıt / e-Devlet'ten yükle ekranındaki uzun adım listesi ve uyarı yerine **parmakla kaydırılan 5 kart** (components/EdevletRehber.tsx): her kartta numara, kısa başlık, bir satır yazı ve görsel; altta önceki/sonraki okları ve adım noktaları. (1) **Siteyi açın** – çizim: adres çubuğu ve "e-Devlet'te aç"; "Safari veya Chrome'da açılmalı; e-Devlet uygulamasında Yazdır yok; uygulamada açılırsa Bağlantıyı kopyala › tarayıcıya yapıştır"; (2) **Giriş yapın** – işletme sahibinin gönderdiği ekran görüntüsü, "Kimliğimi Şimdi Doğrula" turuncu çerçeveli; (3) **Yazdır'a basın** – ekran görüntüsü, "Yazdır" turuncu çerçeveli; (4) **PDF olarak kaydedin** – çizim: iPhone Paylaş › Dosyalara Kaydet, Android PDF olarak kaydet; (5) **Belgeyi seçin** – çizim: Belgeyi seç (PDF), örnek liste ve Ekle. Görseller public/rehber/ altında küçültülmüş WebP (edevlet-giris.webp, edevlet-yazdir.webp; kişisel bilgi içermez). Kopyala-yapıştır yolu ekranda durur (Yapıştır düğmesi ve kutu), kartlarda anlatılmaz. Test: e2e edevletsuru.js (5).
>
> **Sürüm 5.19 – uygulamada yapılan (canlı sitede çalışıyor):** **Hayvanlar sayfasında tek düğme: Hayvan ekle** (25 Aralık 2026; işletme sahibinin isteği). **Değişti (4.16):** ayrı "e-Devlet'ten yükle" düğmesi kalktı; aynı ekran Hayvan ekle › Toplu kayıt sekmesindedir, tek hayvan formunda da "e-Devlet'ten bilgileri getir" vardır. Sayfanın üstündeki fotoğraf işletme sahibinin kararıyla kalır. Test: edevletsuru.js.

## 7.2 Kategoriler ve otomatik geçiş

> Kategori elle seçilmez; doğum tarihi, cinsiyet ve doğum geçmişinden otomatik hesaplanır. Eşik yaşları Ayarlar'dan değiştirilebilir. Gerekirse yetkili kullanıcı gerekçe yazarak kategoriyi elle sabitleyebilir; bu denetim kaydına alınır.

| **Kategori** | **Kural (varsayılan)**                                                   | **Sonraki kategori**                                              |
|--------------|--------------------------------------------------------------------------|-------------------------------------------------------------------|
| **Buzağı**   | Doğumdan sütten kesme gününe kadar (varsayılan 56 gün), her iki cinsiyet | Sütten kesme günü geçince ya da sütten kesme kaydı girilince Dana |
| **Dana**     | Sütten kesmeden 12 aya kadar, her iki cinsiyet                           | 12\. ayı geçince dişiyse Düve, erkekse Tosun                      |
| **Düve**     | 12 ay üstü, hiç doğum yapmamış dişi                                      | İlk doğum kaydedilince İnek                                       |
| **Tosun**    | 12 ay üstü erkek                                                         | Değişmez (damızlık işareti ayrıca tutulur)                        |
| **İnek**     | En az bir doğum yapmış dişi                                              | Değişmez                                                          |

- Kategori geçişleri her gece zamanlanmış işle kontrol edilsin; geçiş olduğunda hayvanın geçmişine "Kategori değişti: Dana → Düve" kaydı düşsün.

- Ana paneldeki ve raporlardaki sayılar bu kategorilerden hesaplansın.

> **Sürüm 4.20 – uygulamada yapılan (canlı sitede çalışıyor):** **Yavrusu olan dişi inektir** (15 Aralık 2026; işletme sahibinin isteği). Sürüde annesi olarak bağlı bir yavrusu kayıtlı olan dişi, doğum (üreme) kaydı girilmemiş olsa da **İnek** sayılır; doğurmuş hayvan düve olamaz. Kural: 12 aydan büyük dişi; son doğumu varsa, sağmal/kuru girilmişse veya sürüde yavrusu varsa İnek, yoksa Düve. Uygulama bunu her açılışta hayvan listesinden hesaplar (Hayvan.yavruVar); veritabanı değişikliği yok. Test: domain/hayvan.test.ts.
>
> **Sürüm 4.40 – uygulamada yapılan (canlı sitede çalışıyor):** **Buzağı, süt içme günü bitince Dana olur** (15 Aralık 2026; işletme sahibinin isteği: "buzağı süt içme gününü geçirdikten sonra buzağı kategorisinden çıksın"). Önceden 6 aya kadar Buzağı sayılıyordu. Artık Buzağı = Ayarlar › Üreme süreleri › **Buzağı sütten kesme** günü (varsayılan 56) dolmamış hayvan; o gün geçince ya da daha önce **sütten kesme** kaydı girilince **Dana** olur (12 aya kadar). Sütten kesme hatırlatması Dana'da da sürer (kayıt girilene kadar). **Besi listesine** yine 6 aylıktan büyük erkekler girer (sütten kesilmiş 2–6 aylık erkek dana besi sayılmaz). Aşılardaki "Buzağılar" ve sayımlar yeni tanıma göre hesaplanır. Veritabanı değişikliği yok. Test: hayvan.test (sütten kesme günü ve kaydı), besi.test, asi.test, hayvanAnaliz.test.

## 7.3 Yaşam durumu, laktasyon ve üreme durumu

> Önceki sürümde "hasta" bir yaşam durumu gibi tanımlanmıştı. Bu sürümde birbirinden bağımsız alanlar kullanılır; böylece bir inek aynı anda hem sağmal hem gebe olabilir.

| **Alan**                        | **Değerler**                                                 | **Not**                                      |
|---------------------------------|--------------------------------------------------------------|----------------------------------------------|
| **Yaşam durumu**                | Aktif, Satıldı, Kesildi, Öldü                                | Aktif dışındakiler arşivdedir                |
| **Sağlık işareti**              | Sağlıklı, Tedavide, Bekleme süresinde                        | Sağlık kayıtlarından otomatik                |
| **Laktasyon** (yalnız inek)     | Sağmal, Kuru                                                 | Doğumla Sağmal, kuruya çıkarma kaydıyla Kuru |
| **Üreme durumu** (düve ve inek) | Genç, Dinlenmede, Kızgınlık izlemede (Boş), Tohumlandı, Gebe | Bölüm 15.2'deki akışla otomatik              |

> **Sürüm 4.24 – uygulamada yapılan (canlı sitede çalışıyor):** **Fotoğraflı boğa seçimi, gebelikle birlikte tohumlama, her yerde kısa küpe** (15 Aralık 2026; işletme sahibinin isteği: "tohumlama kaydı yaparken tosunları görüp seçebileyim resimlerinden; küpe burada da hatırlatmalarda da uzun yazıyor; yeni girdiğim inek boş görünüyor, 6 aylık yavrusu var, önce tohumlama sonra gebelik kontrolü yapıp gebe diyeceğim"). (1) **Boğa (doğal) seçimi:** açılır liste yerine işletmedeki tosunlar **fotoğraflı kart** olarak görünür (fotoğraf, kısa küpe, isim, yaş; en yaşlı önde); dokununca seçilir (yeşil çerçeve ve tik), tekrar dokununca seçim kalkar; son kart **Dışarıdan boğa** (adı yazılır). Kayıtta yine "tam küpe • isim" saklanır, soy ağacı bağı değişmez; hem hayvanın Üreme kaydı formunda hem Üreme sayfasındaki toplu tohumlamada. (2) **Kısa küpe her yerde:** hatırlatmalar ve görevler, Bugün kartı, gelir-gider otomatik açıklamaları, Üreme, Sağlık, Besi, Raporlar, soy ağacı listeleri ve işlem geçmişinde küpe kısa (TR51 1068954); boğa/baba metnindeki tam küpe de kısaltılarak gösterilir (domain/kupeOku.ts metinKupeKisa). (3) **Gebe çıkan, tohumlama kaydı olmayan inek:** Üreme kaydı › Gebelik kontrolü › **Gebe** seçilince form "Tohumlama bilgisi" bölümünü açar: tohumlama tarihi (varsayılan 60 gün önce; yaklaşık girilebilir), yöntem, sperma adı veya fotoğraflı boğa seçimi ve **tahmini doğum**. Kaydet'e basınca önce tohumlama, sonra gebelik kontrolü yazılır; hayvan gebe görünür, doğum hatırlatması kurulur. Denetim: tohumlama gebelik kontrolünden en az 25 gün önce olmalı, gebelik süresini aşmamalı ve sonrasında kızgınlık veya doğum kaydı bulunmamalı. Eski "önce tohumlamayı kaydedin" engeli kalktı. Veritabanı değişikliği yok. Testler: e2e gebebirlikte.js (3), ureme.js (13).
>
> **Sürüm 4.25 – uygulamada yapılan (canlı sitede çalışıyor):** **Sağmal / Kuru ekranı** (15 Aralık 2026; işletme sahibinin sorusu "sağmal hayvanı neye göre belirleyeceğiz" ve isteği "bu sekmede kuru döneme girmesi gereken hayvanları da kuruya çekebilelim"). **Kural:** sağmal/kuru bilgisini uygulama kesin bilemez, işletme sahibi seçer; uygulama öneri verir. Doğumda inek kendiliğinden Sağmal, "Kuruya çıkarma" kaydıyla Kuru olur (önceki kural aynen). e-Devlet'ten toplu eklenen hayvanlarda bu bilgi yoktur (canlıdaki çiftlikte 28 dişinin hiçbirinde yoktu; doğumlu inekler "Kuru İnek" sayılıyor, süt girişinde çıkmıyordu). **Ekran:** Süt sayfasında **Sağmal / Kuru** düğmesi (yönetici/sahip); bilgisi eksik inek veya kuruya çıkarılması gereken inek varsa Süt sayfasının üstünde uyarı ve **Seç** düğmesi ("2 inek kuruya çıkarılmalı, 14 ineğin sağmal/kuru bilgisi eksik"). Ekranda bütün aktif inekler fotoğraf, isim/kısa küpe ve kısa açıklamayla ("Doğumdan 180 gün geçti", "Gebe, doğumuna 45 gün var"), her satırda **Sağmal \| Kuru** seçimi. Gruplar: (1) **Kuruya çıkarılmalı** – sağmal ve gebe, doğumuna kuruya çıkarma süresi (varsayılan 60 gün) kalmış ya da geçmiş (3 gün önceden); öneri Kuru; (2) **bilgi eksik** – son doğum 305 günden yeniyse öneri Sağmal, değilse Kuru, kuruya çıkma zamanı gelmiş gebe Kuru; (3) diğer inekler – mevcut durumu. Öneriler seçili gelir; kullanıcı değiştirir, altta sağmal/kuru sayısı ve değişiklik sayısı, **Kaydet**. Sağmaldan kuruya geçen inek için bugün tarihli "Kuruya çıkarma" olayı yazılır (geçmişte görünür); bilgisi olmayan inekte yalnız laktasyon alanı değişir. Kuruya çıkar hatırlatması da bu ekranı anar. Kod: domain/laktasyon.ts (öneri), components/SagmalKuru.tsx, yaz.laktasyonToplu. Veritabanı değişikliği yok. Testler: laktasyon.test.ts (3), e2e sagmalkuru.js (3).

## 7.4 Hayvan detay ekranı

- Üstte kapak fotoğrafı, küpe no, isim, kategori, yaş ve durum rozetleri (sağmal/kuru, gebe X. gün, boş X gün, tedavide, bekleme süresinde, sorunlu).

- Sekmeler: Genel • Üreme • Sağlık • Süt • Masraf ve Kârlılık • Belgeler.

- Genel bilgiler, sağlık geçmişi, üreme geçmişi, doğum geçmişi ve yavruları, varsa süt kayıtları, tartım, yem/masraf geçmişi, fotoğraf ve belgeler.

- Tüm geçmiş kayıtları tarih sırasıyla görüntülensin; yaklaşan planlı işlem (gebelik kontrolü, doğum, aşı) en üstte ayrıca vurgulansın.

> **Sürüm 3.80 – uygulamada yapılan (canlı sitede çalışıyor):** **Fotoğrafa dokununca tam ekran** (işletme sahibinin isteği: "fotoğrafa da üzerine tıklayınca tam ekran görebilsin"). Hayvan sayfasındaki fotoğrafın sol üstünde büyütme simgesi vardır; fotoğrafa dokununca siyah zemin üzerinde ekranın tamamında açılır. Kapatma: sağ üstteki ✕, fotoğrafın dışına dokunma veya Esc. Açıkken sayfa kaymaz, telefonda iki parmakla yakınlaştırılabilir. Görevlerde iş bitince çekilen fotoğraf da (önceden yeni sekmede açılıyordu) aynı şekilde tam ekran açılır. Test: tests/e2e/kupetam.js.
>
> **Sürüm 3.83 – uygulamada yapılan (canlı sitede çalışıyor):** **Hayvan sayfasındaki fotoğrafın görünümü düzeltildi** (işletme sahibi: "tam iyi durmuyor, fotoğrafa bir ayar çeksene"). Önceden fotoğraf kutuya sığdırılmak için kırpılıyordu (yakın çekimde yalnız göz ve bir kısım baş görünüyordu) ve büyük "Fotoğrafı değiştir" düğmesi fotoğrafın önemli kısmını kapatıyordu. Şimdi: **fotoğraf kırpılmadan bütün görünür**; boş kalan kenarları aynı fotoğrafın bulanık, hafif koyulaştırılmış kopyası doldurur. Telefonda fotoğraf kutusu daha yüksektir (4:3; önceden 16:9). "Fotoğrafı değiştir / Fotoğraf ekle" ve "Fotoğrafı kaldır" düğmeleri sağ altta **küçük yuvarlak simgelere** dönüştü (kamera, çöp kutusu); ne yaptıkları ekran okuyucuya ve üzerine gelince yazıyla söylenir. Tam ekran açma aynen çalışır. Test: tests/e2e/kupetam.js (fotoğrafın kırpılmadığı ve düğmenin küçük simge olduğu kontrol edilir).

- Anne ve baba adlarına dokununca onların kartı açılsın; "Soy ağacında göster" butonu olsun.

- Arama ve filtre: küpe no, isim, kategori, cinsiyet, yaşam durumu, üreme durumu, yaş, ırk.

- Hayvan kartında kritik uyarılar (aktif tedavi, süt/et bekleme süresi, yaklaşan aşı, doğum günü yaklaşıyor) görünür olsun.

> **Sürüm 3.35 – uygulamada yapılan (canlı sitede çalışıyor):** **Hayvan detay ekranı bilgisayarda tek bakışta:** genişlik 960 piksel ve üstünde fotoğraf küçük bir kutu olarak solda, küpe no, durum rozetleri, kategori/yaş ve işlem düğmeleri (Doğum, Üreme kaydı, Tedavi / ilaç, Düzenle, Çıkış) yanında, tek bir üst şeritte durur. Altında kartlar iki sütuna dağılır: solda Genel bilgiler, Yavruları, Üreme geçmişi; sağda Süt, Tedaviler, Aşılar, Maliyet ve kârlılık. Geniş ekranda (1400 piksel ve üstü) Genel bilgiler iki çift yan yana gösterilir ve satır aralıkları daraltılır; böylece aşağı kaydırma büyük ölçüde azalır. Telefon düzeni değişmedi (fotoğraf üstte geniş, altında bilgiler ve düğmeler). Sekmeli yapı (7.4) henüz yapılmadı; kartlar tek sayfada durur.

### Hayvan listesi

> Listede her satır bir HayvanKarti'dır. Dişi hayvanlarda üreme bilgisi doğrudan satırda görünür; böylece kartı açmadan hangi hayvanın ne kadar süredir boş olduğu anlaşılır.

- Satırda: fotoğraf, küpe no, isim, kategori, yaş ve tek bir öncelikli durum rozeti.

- Düve ve ineklerde rozet örnekleri: **"Boş • 87 gün"**, **"Tohumlandı • kontrol 12 gün sonra"**, **"Gebe • 245. gün"**, **"Kızgınlık bekleniyor • 2 gün"**, **"Sorunlu"**.

- **Boş gün sayısı:** inekte son doğumdan, düvede ilk tohumlama yaşına geldiği günden bu yana gebe kalmadan geçen gün. Gebe olunca sayaç durur ve üreme geçmişine "gebe kalana kadar geçen gün" olarak yazılır.

- Sıralama seçenekleri: küpe no, yaş, boş gün (en uzun önce), doğuma kalan gün.

- Hızlı filtre çipleri: Tümü • Sağmal • Gebe • Boş • Kızgınlık bekleniyor • Sorunlu • Buzağılar.

> **Sürüm 4.21 – uygulamada yapılan (canlı sitede çalışıyor):** **Listelerde kısa küpe** (15 Aralık 2026; işletme sahibinin isteği). Hayvan listesi, soy ağacı, hayvan seçiciler, süt girişi, sağım sırası, görevler, raporlar ve seçim kutularında küpe, il kodundan sonraki baştaki sıfırlar atılarak gösterilir: TR500000503112 → **TR50 503112**, TR510001068955 → TR51 1068955. İsmi olan hayvanda ismi, olmayanda kısa küpesi ad olarak kullanılır ve aynı numara iki kez yazılmaz. **Tam numara** hayvanın kendi sayfasında (başlık, kimlik kartı, "Küpe no") ve kalıcı silme onayında görünür; arama tam veya kısa numarayla çalışır. Kayıtlı numara değişmez, yalnız gösterim kısalır. Kod: domain/kupeOku.ts kupeKisa, hayvanAdi; test kupeOku.test.ts.

## 7.5 Hayvan grafikleri

> Hayvanlar ekranının üstünde (ve özet olarak ana panelde) iki pasta grafiği bulunsun.

### Grafik 1 – Hayvan dağılımı

- Aktif hayvanlar kategoriye göre dilimlere ayrılır: **İnek, Düve, Tosun, Dana, Buzağı**.

- Grafiğin yanında (telefonda altında) her kategori için renk, ad, **sayı** ve **oran (%)** listelensin. Ortada toplam aktif hayvan sayısı yazsın.

- Dilime veya listedeki satıra dokununca o kategorideki hayvanların listesi açılsın (fotoğraf, küpe no, isim, yaş). Listeden hayvan kartına geçilebilsin.

- Sayısı sıfır olan kategoriler grafikte gösterilmesin ama listede "0" olarak kalsın.

### Grafik 2 – İnek durumu

Yalnızca inek ve tohumlama yaşına gelmiş düveler için üreme ve sağım durumunu gösterir.

- Ana dilimler: **Boş**, **Tohumlandı (kontrol bekliyor)**, **Gebe**.

- Bir inek aynı anda hem sağmal hem gebe olabileceği için grafiğin altında ikinci bir satır olarak laktasyon dağılımı gösterilsin: **Sağmal: X • Kuru: Y**. İsteğe bağlı olarak grafiğin sağ üstünde "Üreme \| Sağım" seçici ile iki görünüm arasında geçilebilsin.

- Her dilim için sayı ve oran; dokununca o hayvanların listesi (gebe olanlarda gebelik günü ve tahmini doğum tarihi ile).

- Ayrıca "Tohumlama yapılacak" sayısı küçük bir uyarı rozeti olarak gösterilsin; dokununca liste açılsın.

> **Sürüm 3.43 – uygulamada yapılan (canlı sitede çalışıyor):** **Hayvanlar \\ Analiz sekmesi – widget gibi eklenen grafikler** (işletme sahibinin isteği): Hayvanlar sayfasında Aktif / Arşiv yanında üçüncü sekme **Analiz**. "Grafik ekle / çıkar" düğmesiyle her grafik açılıp kapatılır, yukarı/aşağı oklarla sıralanır; kartın sağ üstündeki × ile kaldırılır; "Varsayılana döndür" vardır. **Seçim kullanıcıya özeldir** ve hesaba kaydedilir (user_preferences.gorunum içinde hayvanAnaliz; SQL gerekmez). Grafikler: **Özet rakamlar** (aktif hayvan, sağmal/kuru inek, gebelik oranı, gebelik başına tohumlama, ortalama buzağılama aralığı, sağmal başı günlük süt), **Sürü yapısı**, **Üreme durumu** (gebe, tohumlandı, dinlenmede, boş, sorunlu), **Doğum takvimi** (6 ay, hangi inekler), **Laktasyon eğrisi** (her inek bir nokta; sürünün beklenen eğrisinin %85'inin altındakiler turuncu), **Süt sıralaması** (son 7 gün), **Yaş dağılımı**, **Sürü büyüklüğü (12 ay)** (toplam, giren, çıkan), **Sağlık** (6 ay tedavi ve aşı sayısı, en sık ilaçlar), **Irk dağılımı**, **Hayvan başı kâr (12 ay)**. Varsayılan açık: Özet, Sürü yapısı, Üreme, Doğum takvimi, Laktasyon, Süt sıralaması. **Gelişmiş ayara bağlı grafikler:** Laktasyon eğrisi ve Süt sıralaması yalnız Ayarlar \\ Gelişmiş ayarlar \\ Süt takibi "Hayvan bazlı" iken görünür; değilse sekmede nasıl açılacağı yazar. Hayvan başı kâr yalnız sahip ve yöneticiye görünür. Çubuklara dokununca hayvan listesi o filtreyle açılır (ör. Düve, Gebe); laktasyon noktasına dokununca hayvan açılır.

## 7.6 Hayvanı listeden çıkarma (Sil) ve arşiv

> Hayvan kartındaki "Sil" butonu hayvanı veritabanından silmez; hayvanı işletmeden çıkarır ve arşive taşır. Butona basınca çıkış nedeni sorulur. (Uygulamada bu düğmenin adı "Çıkış"tır. Yanlış girilmiş hayvanın kalıcı silinmesi ayrı bir işlemdir: hayvan sayfasının en altındaki "Kalıcı olarak sil", aşağıdaki "Hatalı kayıt" maddesi ve Sürüm 3.84–3.86 kutuları.)

| **Seçenek** | **İstenen bilgiler**                                                                                                                | **Sonuç**                                             |
|-------------|-------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------|
| **Ölüm**    | Tarih, ölüm nedeni (listeden: hastalık, doğum, kaza, bilinmiyor, diğer), açıklama, isteğe bağlı fotoğraf/belge                      | Yaşam durumu: Öldü                                    |
| **Kesim**   | Tarih, kesim yeri, karkas ağırlığı (isteğe bağlı), gelir tutarı (varsa), açıklama. Aktif et bekleme süresi varsa engelleyici uyarı. | Yaşam durumu: Kesildi; gelir varsa finansa tek kayıt  |
| **Satış**   | Tarih, alıcı, canlı ağırlık (isteğe bağlı), satış tutarı, ödeme durumu, açıklama                                                    | Yaşam durumu: Satıldı; satış geliri finansa tek kayıt |

- Çıkış onayı ekranında hayvanın fotoğrafı ve küpe numarası tekrar gösterilsin; yanlış hayvanın çıkarılması önlensin.

- Arşive alınan hayvanın tüm geçmişi (sağlık, üreme, süt, masraf, fotoğraf) korunur ve okunabilir kalır. Soy ağacında ve yavrularının kartında görünmeye devam eder.

- Hayvanlar ekranında **Aktif \| Arşiv** sekmesi olsun. Arşiv sekmesinde çıkış nedeni ve tarihine göre filtre olsun.

- Yanlışlıkla yapılan çıkış, işletme sahibi tarafından gerekçe yazılarak "Geri al" ile aktife döndürülebilsin; bağlı finans kaydı iptal kaydıyla düzeltilsin.

- **Hatalı kayıt:** Yanlış girilmiş bir hayvanı işletme sahibi ve yönetici kalıcı olarak silebilir (Sürüm 3.86; önceden yalnız sahip; personel silemez). Silme hayvan sayfasının en altındaki "Kalıcı olarak sil" ile yapılır, arşive almak gerekmez, silmeden önce kutuya SİL yazılır. (Sürüm 3.84'te kesinleşti: işletme sahibinin yaşadığı durum – yanlış küpeyle girilip ikinci kez kaydedilen hayvanın e-Devlet'ten gelen aşı gibi bağlı kayıtları olabiliyor – nedeniyle bağlı kaydı olan hayvan da silinebilir; onay ekranında süt, üreme, tedavi, aşı ve tartım kayıtlarının da silineceği açıkça yazar. Başka hayvanın annesi olarak kayıtlı hayvan silinemez.)

- Tüm çıkış, geri alma ve silme işlemleri denetim kaydına alınsın.

> **Sürüm 3.84 – uygulamada yapılan (canlı sitede çalışıyor):** **Yanlış girilen hayvanın düzeltilmesi ve silinmesi** (işletme sahibi: "küpeyi yanlış girdim, düzelttiğimde e-Devlet'ten sorgu atamıyorum; yeni kayıt yaptım, diğerini tamamen silemiyorum"). **(1) Düzenlemede e-Devlet:** "Hayvanı düzenle" formunda da "e-Devlet'ten bilgileri getir", "e-Devlet'ten elle kopyala–yapıştır" ve küpeyi fotoğrafla okuma vardır (önceden yalnız hayvan eklerken). Küpe düzeltilip sorgulanınca doğum tarihi, ırk ve cinsiyet forma yazılır; e-Devlet'teki aşılar da kaydedilebilir, ancak hayvanda aynı gün aynı aşı zaten kayıtlıysa tekrar önerilmez. Küpe değiştiği için "Küpe değişikliğinin nedeni" sorulur ve eski numara küpe geçmişinde kalır. **(2) Hayvanı sil:** Düzenleme formunun en altında, yalnız işletme sahibine "Hayvanı sil (yanlış veya iki kez girildiyse)" düğmesi görünür. Dokununca kırmızı uyarı çıkar: hayvan ve ona ait süt, üreme, tedavi, aşı ve tartım kayıtları kalıcı silinir, geri alınamaz; satılan/ölen/kesilen hayvan için Çıkış kullanılmalıdır. "Vazgeç" veya "Evet, kalıcı sil" seçilir. Silinince hayvan listesine dönülür, fotoğrafı da silinir; gelir-gider satırları kalır (hayvan bağı kalkar), görevler kalır (hayvan bağı kalkar). Başka hayvanın annesi olarak kayıtlıysa silme kapalıdır ve nedeni yazar. Veritabanında hayvan silme kuralı zaten yalnız sahibe izinliydi (temel şema); yeni veritabanı dosyası gerekmedi (yerel veritabanında denendi: personel silemiyor, sahip siliyor, bağlı kayıtlar da siliniyor). Silme denetim kaydına yazılır. Testler: tests/e2e/hayvansil.js (3), tests/e2e/edevlet.js (düzenlemede sorgu ve aşının tekrar yazılmaması).
>
> **Sürüm 3.85 – uygulamada yapılan (canlı sitede çalışıyor):** **Silme düğmesi daha kolay bulunur** (işletme sahibi: "en alta indim göremedim"). "Yanlış veya iki kez mi girildi? Hayvanı sil" düğmesi artık hayvanın **Çıkış** ekranının en altında da vardır (hayvanı kaldırmak isteyen önce Çıkış'a bakıyor); düzenleme formundaki yerinde de kalır. Düğme personel dışındaki herkese görünür; işletme sahibi değilse uyarıda "Hayvanı yalnız işletme sahibi silebilir" yazar ve silme kapalıdır (önceden sahip olmayana hiç görünmüyordu, nedeni anlaşılmıyordu). Uyarı açılınca ekran kendiliğinden ona kayar. Test: tests/e2e/hayvansil.js (4).
>
> **Sürüm 3.86 – uygulamada yapılan (canlı sitede çalışıyor):** **Silme yeri ve onayı kesinleşti** (işletme sahibi: "önce arşive alıp sonra sil demesin, sayfanın en altında kalıcı olarak sil olsun, sadece yönetici silebilsin, silmeden önce de sil yazsın"). **Yer:** "Kalıcı olarak sil" düğmesi yalnız **hayvan sayfasının en altında**, tüm kartlardan sonra, ince bir çizgiyle ayrılmış olarak durur; düzenleme formundan ve Çıkış ekranından kaldırıldı (3.84–3.85). Aktif ve arşivdeki hayvanda aynıdır; hayvanı önce arşive almak gerekmez. **Onay:** dokununca kırmızı uyarı ve "Onaylamak için kutuya SİL yazın" kutusu açılır; kutuya SİL (büyük/küçük harf fark etmez) yazılmadan "Sil" düğmesi çalışmaz; "Vazgeç" kapatır. **Yetki:** işletme sahibi ve **yönetici** silebilir, personel düğmeyi görmez. Bunun için **veritabanı dosyası 33** (supabase/migrations/20270101000001_hayvan_sil.sql) eklendi: hayvan silme kuralı yöneticiyi de kapsar. Dosya çalıştırılana kadar yalnız sahip silebilir; yönetici denerse "işletme sahibinin 33. veritabanı dosyasını çalıştırması gerekiyor" yazar. Yerel veritabanında denendi (iki kez çalıştırılabilir; personel silemiyor, yönetici siliyor, bağlı kayıtlar da siliniyor). Test: tests/e2e/hayvansil.js (4).

## 7.7 QR kod – Aşama 2

Her hayvana benzersiz QR kod üretilebilsin. QR okutulduğunda oturum açmış ve yetkili kullanıcı ilgili hayvan kartına ulaşsın. QR kod tek başına herkese açık veri göstermesin.

> **Sürüm 3.17 – uygulamada yapılan (canlı sitede çalışıyor):** **Yaş ve günlerin her gün ilerlemesi:** yaş, kategori, gebelik günü, tohumlamadan sonraki gün ve hatırlatmalar kayıtlarda tutulmaz, her gösterimde bugünün tarihinden hesaplanır. İşletme sahibi, telefonda açık bırakılan uygulamada bir gün önce kaydedilen buzağının ertesi gün hâlâ "0. gün" göründüğünü bildirdi: neden, uygulamanın arka planda açık kalıp verileri ve ekranı yenilememesiydi.

- **Düzeltme:** gün değişince (uygulama açıkken dakikada bir kontrol) veya uygulamaya 5 dakikadan uzun aradan sonra dönülünce veriler sessizce yeniden yüklenir; böylece başka kullanıcıların girdiği kayıtlar da gelir.

- Buzağı rozeti doğduğu gün "Buzağı • bugün doğdu", sonra "Buzağı • N günlük" yazar ("0. gün" yazmaz). Tarayıcı testi saati ileri alarak ertesi gün yaşın ve gebelik gününün birer gün arttığını doğrular.

> **Sürüm 3.28 – uygulamada yapılan (canlı sitede çalışıyor):** Hayvan sayfasında **Anne** ve **Baba** satırları bağlantılıdır (işletmedeki hayvansa kartı açılır; işletme dışıysa adı ve "işletme dışı" ya da "tohumlama kaydından" notu yazar); **"Soy ağacında göster"** düğmesi soy ağacını o hayvan ortada açar. "Yavruları" kartı artık baba olarak bağlı yavruları da gösterir. Hayvan ekle/düzenle formunda **Baba** seçimi (uygun yaştaki erkekler) ve "İşletme dışı" seçilince anne/baba adı yazma alanı vardır.
>
> **Sürüm 3.50 – uygulamada yapılan (canlı sitede çalışıyor):** **Çiftçi gözüyle kullanım denemesi ve düzeltmeler** (işletme sahibinin isteği: "uygulamayı bir çiftçiymiş gibi 3–4 gün kullanmış gibi kontrol et"). Deneme modunda saat gün gün ileri alınarak süt girişi, ilaçlı inek, yem alımı, teslimat, doğum, tohumlama, yeni inek kaydı ve hatırlatmalar denendi; bütün sayfalar telefonda hata, bozuk yazı ve taşma için tarandı. Bulunup düzeltilenler: (1) **Doğum kaydı olmadan "Sağmal" veya "Kuru" girilen dişi artık "İnek" sayılır** (önceden "Düve" sayılıyor, boş gün doğum tarihinden hesaplanıp "Boş • 1143 gün" gibi yanlış çıkıyordu; şimdi boş gün bilinmiyorsa yazılmaz, ortalama boş gün raporuna katılmaz). (2) **Hayvan ekle formunda sağmal/kuru inek için "Son doğum tarihini gireyim"** seçeneği eklendi: girilen tarih doğum kaydı olarak yazılır (kuru ise bugün kuruya çıkarma da yazılır), böylece laktasyon günü, boş gün ve tohumlama zamanı doğru hesaplanır; tarih hayvanın en az 20 aylık olduğu bir gün olmalıdır. "Bana göster" rehberine de eklendi. (3) Sunucudaki günlük rasyon tüketimi de doğum kaydı olmayan sağmal/kuru inekleri artık Sağmal İnek / Kuru İnek grubuna yazar (veritabanı dosyası 22). (4) Ana paneldeki **"İnek durumu" grafiği** yalnız Boş/Tohumlandı/Gebe sayıyordu (ortadaki sayı tüm inek+düveden azdı); **Dinlenmede** ve **Genç** dilimleri eklendi, Hayvanlar listesine "Dinlenmede" süzgeci eklendi. (5) Panelde dün süt girilmemişse **"Dünkü süt: Girilmedi"** yazar ("0 L" yerine). (6) Süt sayfasındaki ilaç bekleme uyarısı "(3 gün daha)", son gün "(bugün son gün)" yazar ("0 gün" yerine). (7) Yem azalıyor uyarısında stoğu biten yem için boş "( gün)" yerine "(bitti)" yazar. (8) Yapılmamış, son tarihi olmayan görev (ör. günlük iş) "6 Ara" yerine **"3 gündür bekliyor"** yazar. (9) Deneme modunda örnek ineğe tedavi girilince ineğin doğum bilgisi kayboluyor ve "Düve"ye dönüyordu; düzeltildi. Doğru çalıştığı görülenler: ilaçlı inek varken süt kaydında "ilaçlı sütü girin ya da ayrı sağdığınızı onaylayın" koruması, tanka eklenen süt, yem alımının cariye borç yazılması, teslimatın tankı sıfırlayıp cariye alacak yazması ve karne toplamı, doğumda buzağının eklenmesi, annenin Sağmal/Dinlenmede olması ve rasyon grup sayılarının değişmesi. Yeni tarayıcı testi: çiftçi denemesi (7).
>
> **Sürüm 3.50 – uygulamada yapılan (canlı sitede çalışıyor):** **Rasyonda fiyatı bilinmeyen yem uyarısı** (işletme sahibinin onayı). Rasyondaki bir yemin fiyatı yoksa (hiç fiyatlı alımı girilmemişse) maliyete 0 ₺ katılıyor ve yem maliyeti olduğundan düşük görünüyordu. Artık: rasyon kutusunda o grubun altında turuncu **"Fiyatı yok: … (maliyete katılmadı)"**, tablo görünümünde ₺/baş hücresinde \*, kartın altında **"Fiyatı bilinmeyen yem"** uyarısı ve her yem için **"Alım gir: …"** düğmesi çıkar; rasyon düzenleme formunda da o yemin altında "Fiyatı yok: maliyete katılmaz" yazar. Genel uyarıda yalnız hayvanı olan gruplardaki yemler sayılır. Fiyat, yemin son alımından alınır; alım fiyatıyla girilince uyarı kalkar.

# 8. SOY AĞACI

**İlgili bölümler:** 7, 15 (bkz. Konu haritası).

- Ayrı bir sekmede hayvan seçilerek kendisi, annesi, babası, ebeveynlerinin ebeveynleri olmak üzere en az üç nesil görsel ağaç olarak gösterilsin.

- Seçilen hayvanın yavruları (ve yavrularının yavruları) da ağaçta aşağı doğru görülebilsin. Ağaç parmakla kaydırılıp yakınlaştırılabilsin.

- Her hayvan bir kart olarak çizilsin: **fotoğraf** (yoksa cinsiyete göre sade simge), **isim** ve **küpe numarası**.

- Ağaçtaki her karta dokunulduğunda hayvan detay sayfası açılsın; uzun basınca o hayvanı merkeze alan yeni ağaç çizilsin.

- Anne bazlı yavru listesi: yavru fotoğrafı, küpe numarası, doğum tarihi, cinsiyet, durum ve baba bilgisi. Benzer liste baba (işletmedeki erkek) için de olsun.

- Eksik soy bilgileri tahmin edilmesin; "Bilinmiyor" kartı gösterilsin. İşletme dışı anne/baba serbest metinle girildiyse gri kart olarak gösterilsin.

- Anne/baba ilişkilerinde döngüsel veya biyolojik olarak tutarsız bağlantılar engellensin ya da uyarı verilsin.

> **Çerçeve renkleri:** Kartın çerçevesi hayvanın yaşam durumunu gösterir. Renkle birlikte küçük bir simge de bulunur; ağacın üstünde renk açıklaması (lejant) yer alır.

| **Durum**                  | **Çerçeve** | **Simge**             |
|----------------------------|-------------|-----------------------|
| Aktif (işletmede, yaşıyor) | Yeşil       | Onay işareti          |
| Öldü                       | Kırmızı     | Çarpı                 |
| Kesildi                    | Mavi        | Bıçak/kesim simgesi   |
| Satıldı                    | Mavi        | Satış etiketi simgesi |
| İşletme dışı / bilinmiyor  | Gri         | Soru işareti          |

> **Sürüm 3.28 – uygulamada yapılan (canlı sitede çalışıyor):** **Soy ağacı sayfası** (Diğer \> Soy ağacı, adres /soy, yalnız açıldığında yüklenir).

- Seçilen hayvan ortada; üstünde anne ve baba, en üstte anneanne, dede, babaanne, dede (3 kuşak); altında yavruları ve onların yavruları (torunlar). Kartlar arasında bağlantı çizgileri vardır.

- Her kart: fotoğraf (yoksa çizim), isim ve küpe no. Çerçeve rengi ve köşedeki simge yaşam durumunu gösterir: Aktif yeşil/onay, Öldü kırmızı/çarpı, Kesildi mavi/et simgesi, Satıldı mavi/etiket, işletme dışı veya bilinmiyor gri kesikli çerçeve/soru işareti. Ağacın üstünde renk açıklaması (lejant) vardır.

- Karta dokununca hayvanın sayfası açılır. Uzun basınca ya da kartın köşesindeki hedef düğmesine dokununca o hayvan ağacın ortasına alınır (eldivenle kullanım için dokunma karşılığı). Telefonun geri tuşu önceki hayvana döner. Yakınlaştırma için −, +, "Sığdır" düğmeleri (%70–%160); ağaç kendi kutusunda kaydırılır, sayfa yana taşmaz.

- Açılışta en çok bilinen akrabası olan aktif hayvan ortada gelir; üstteki seçim kutusundan (arşivdekiler dahil) başka hayvan seçilir.

- Eksik bilgi uydurulmaz: ebeveyni kayıtlı olmayan yerde "Bilinmiyor" kartı; bilinmeyen veya işletme dışı ebeveynin üstü boş kalır.

- **Baba bilgisi** üç yoldan gelir (sırayla): (1) formda seçilen işletmedeki erkek hayvan, (2) formda yazılan işletme dışı ad / sperma kodu, (3) annenin bu doğuma denk gelen (gebelik süresi ± 25 gün önceki) tohumlama kaydındaki boğa adı – bu ad işletmedeki bir erkeğin küpe no'su veya ismiyse o hayvana bağlanır. Anne de işletme dışı ise adı yazılabilir.

- **Yavru listesi:** seçilen hayvan dişiyse anne bazlı, erkekse baba bazlı; her satırda fotoğraf (durum renkli çerçeve), küpe no ve isim, doğum tarihi, cinsiyet, durum ve diğer ebeveyn.

- **Denetim:** anne dişi, baba erkek olmalı; hayvan kendisinin ebeveyni olamaz; ebeveyn yavrudan en az ~10 ay (300 gün) önce doğmuş olmalı – bu şart döngüsel bağlantıyı (torunu anne yapmak gibi) da engeller. Formdaki anne/baba listelerinde yalnız uygun yaştakiler çıkar. Yavrusu kayıtlı bir hayvanın doğum tarihi yavrusuyla çelişecek şekilde değiştirilemez, cinsiyeti değiştirilemez. Eski kayıtlarda tutarsızlık varsa soy ağacında uyarı görünür. Veritabanında da soy_kontrol tetikleyicisi anne/babanın aynı işletmeden, doğru cinsiyette ve yavrudan önce doğmuş olmasını denetler.

- **Veritabanı:** 20261217000001_soy.sql – animals.baba_id (işletmedeki baba) ve soy_kontrol tetikleyicisi; işletme dışı adlar mevcut anne_metin / baba_metin sütunlarına yazılır. Dosya çalıştırılmadan da sayfa çalışır; yalnız babayı işletmedeki bir hayvana bağlamak "SQL eki gerekli" der.

- **Henüz yapılmayanlar:** iki parmakla yakınlaştırma ağaca özel değildir (tarayıcının sayfa yakınlaştırması kullanılır); 3 kuşaktan fazlası, akrabalı yetiştirme (inbreeding) uyarısı ve soy ağacının PDF çıktısı sonraki sürümlere bırakıldı.

> **Sürüm 3.29 – uygulamada yapılan (canlı sitede çalışıyor):** **Bütün işletmenin soy ağacı** (Soy ağacı sayfasının üstünde "Seçili hayvan / Tüm işletme" seçimi; adres /soy?g=tum).

- Aileler **anne çizgisiyle** kurulur: aile kökü, annesi işletmede kayıtlı olmayan ve en az bir yavrusu olan hayvandır; altında yavruları, onların altında torunları girintili ve bağlantı çizgileriyle sıralanır (kuşak sınırı yok). Her satırda fotoğraf (durum renkli çerçeve ve simge), isim, küpe no, kategori ve yaş (arşivdekilerde durum ve doğum tarihi) ve **babası** yazar; erkeklerde "N yavrunun babası" görünür.

- Üstte özet: aile sayısı, ailelere bağlı hayvan sayısı, en uzun kuşak ve bağlantısız hayvan sayısı. Aileler büyükten küçüğe sıralanır; her aile kartı "X ailesi • N hayvan • M aktif • K kuşak" başlığıyla açılıp kapanır.

- Satıra dokununca hayvanın sayfası, hedef düğmesine dokununca o hayvanın ayrıntılı (3 kuşak) ağacı açılır. Hiç anne/yavru bağlantısı olmayan hayvanlar en altta "Bağlantısız hayvanlar" kartında listelenir.

- Ağaçtaki bağlantı çizgileri kalınlaştırıldı (3,5 px) ve koyulaştırıldı; işletme sahibinin isteği üzerine.

# 9. SÜT TAKİBİ

**İlgili bölümler:** 23.4, 23.5, 25.2, 25.3, 10, 43 (bkz. Konu haritası).

Hayvan başına süt ölçümü zorunlu değildir. Ana sistem kazan/tank bazlı toplam süt girişi ile çalışmalıdır. İlk örnek işletmede iki sağım makinesi vardır; sağımhane yoktur, süt kazana doldurulup soğutma tankına aktarılır.

> **Üç ayrı kayıt:** (1) Günlük üretim ve iç kullanım kaydı, (2) tank durumu, (3) teslimat kaydı. Kooperatif sütü her gün almayabilir; tankta kalan süt ertesi güne devreder. Teslimat düzeni Ayarlar'da seçilir: "Her gün teslim" seçiliyse günlük kayıttan teslimat önerisi otomatik oluşur ve kullanıcı onaylar; "Birkaç günde bir" seçiliyse teslimat ayrı kaydedilir.

## 9.1 Günlük süt girişi

- Ekran açıldığında tarih bugün olarak gelir; geçmiş tarih seçilebilir.

- **Sabah sütü** ve **Akşam sütü** ayrı alanlar (litre). Biri boş bırakılabilir; sabah girişi yapılıp akşam sonradan aynı kayda eklenebilir. Toplam otomatik hesaplanır.

- **Hızlı mod:** Ayrıntıyla uğraşmak istemeyen kullanıcı yalnızca tek bir alana günlük toplam (veya yalnızca sabah ya da akşam) girip kaydedebilir. Kayıt "tek giriş" olarak işaretlenir.

- "Ayrıntı ekle" açılır bölümünde isteğe bağlı alanlar:

  - **Buzağı için ayrılan süt** (litre).

  - **Harici tüketim** (ev/işletmede tüketilen, komşuya verilen vb.; açıklama alanıyla).

  - **Dökülen/bozulan süt.**

  - **İlaç bekleme süresi nedeniyle ayrı tutulan süt** (aktif bekleme süresi olan hayvan varsa bu alan otomatik açılır ve hayvanlar listelenir).

  - İsteğe bağlı sağım makinesi/kazan bilgisi ve not.

- **Satışa ayrılan süt** = Toplam − (buzağı + harici tüketim + dökülen + ilaçlı ayrılan). Ekranda canlı hesaplanarak gösterilir.

- Giren kullanıcı ve kayıt zamanı otomatik tutulur. Aynı tarih için ikinci kayıt açılmaz; mevcut kayıt düzenlenir.

- Gerekirse makine bazında alt kayıt girilebilsin; ana rapor toplam işletme sütünü göstersin.

## 9.2 Tank ve teslimat

- Teslimat kaydı: tarih, teslim edilen litre, alıcı (varsayılan kooperatif), kooperatifin kabul ettiği litre, isteğe bağlı kalite değerleri (yağ %, protein %, somatik hücre, bakteri), not.

- Tank bakiyesi = önceki tank bakiyesi + satışa ayrılan süt − teslim edilen süt. Negatif tank bakiyesine izin verilmez; uyarı gösterilir.

- Grafiklerdeki **Satılan süt** serisi teslimat kayıtlarından gelir.

- Negatif miktarlar ve toplamı aşan dağılımlar engellensin veya açık uyarı ile düzeltilsin.

> **Sürüm 4.13 – uygulamada yapılan (canlı sitede çalışıyor):** **Para ve süt doğruluğu** (14 Aralık 2026; başka bir yapay zekânın ikinci test raporu incelendi, işletme sahibi "hepsini yap" dedi; Paket 1). (1) **Türkçe sayı yazımı:** bütün sayı kutularında "1.500" artık 1500 okunur (önceden 1,5 okunuyordu); "1.500,50" = 1500,5; "12,5" ve "12.5" = 12,5; "12abc" geçersizdir. Kooperatif süt alımı, ay fiyatı, açılış sütü ve Ayarlar'daki üreme süreleri de aynı okuyucuyu kullanır. (2) **Tank kapasitesi:** hesaplanan süt kapasiteyi aşarsa gerçek yüzde gösterilir (ör. %140), tank kırmızı olur ve "teslimat girilmemiş olabilir" uyarısı çıkar; süt girerken tank kapasiteyi aşacaksa bir kez onay sorulur. Kooperatifin üye tank listesinde de gerçek yüzde görünür (çubuk %100'de durur). (3) **Fiyatı girilmemiş ayda kooperatif sütü:** bağlı üyede kooperatifin ölçtüğü süt artık fiyat beklenmeden karneye (teslimat) yazılır ve tanktan düşer; tutar "Fiyat bekleniyor" görünür, cariye geçmez. Fiyat girilince teslimat fiyatlanır ve cariye tek kez yazılır. Çiftçi elle fiyatsız teslimat giremez. (4) **Teslimat değiştirilemez:** teslimatın kilosu, fiyatı, tarihi sonradan değiştirilemez (veritabanı engeli; düzeltme = sil + yeniden gir, cari buna göre ters kayıt alır); not değişebilir. (5) **Süt toplayıcının tarih sınırı** (bugün ve önceki iki gün) artık doğrudan tabloya yazmada da geçerli (önceden yalnız ekranın kullandığı fonksiyondaydı). (6) **Ödeme listesi:** borcu ve alacağı olmayan üye "Ödendi" yerine "Hesap kapalı", ay fiyatı yoksa "Fiyat bekleniyor" görünür. (7) **Kooperatif süt alımı:** dünkü süt kutunun içinde soluk sayı olarak değil, dar ekranda kutunun altında "Dün: 85 kg" olarak yazılır (kutuda yazılı sanılmasın); kayıtlı bir üyenin kutusu boşaltılıp kaydedilirse "Kayıt silinsin mi?" diye sorulur. (8) **İlaç bekleme:** kalan gün her ekranda aynı hesapla (bitiş günü dahil; "bugün son gün"); et beklemesi süt beklemesi bitmiş olsa da görünür, et tarihi girilmemiş tedavide et satırı çıkmaz. (9) **Kooperatiften yem alımı** carisinde "20 torba" (önceden "20.0 torba"). (10) **1000 satır sınırı:** veritabanı bir istekte en çok 1000 satır döndürür; süt teslimatı, cari, gelir-gider, aşı, tartım, inek sütü ve kooperatif listeleri artık 1000'erlik sayfalarla sonuna kadar okunur (önceden fazlası sessizce eksik kalabiliyordu). Raporda zaten var olan: ilaçlı süt bekleme varken zorunlu (veya ayrı sağdım onayı), tanka giden eksiye düşemez, buzağı sütü önceki günden gelir, tartım ve anne/baba kontrolü. **Veritabanı:** 49. dosya 20270117000001_para_sut_dogrulugu.sql. Önyüz geriye uyumlu: dosya çalıştırılmadan da açılır. Testler: supabase/tests/para_sut_testleri.sql (4), kooperatif_4 ve kooperatif_5 testleri yeni davranışa göre güncellendi; birim testleri (sayı okuma, sayfalı okuma, tank yüzdesi).
>
> **Sürüm 4.30 – uygulamada yapılan (canlı sitede çalışıyor):** **Veri doğruluğu – dördüncü rapor, Paket 4'ün ilk adımı** (15 Aralık 2026; başka bir yapay zekânın yeniden kontrol raporu: 44 madde bitti, 7 kısmen, 19 açık; işletme sahibi "evet başla" dedi). (1) **Hayvan bazlı sütte günün toplamı veritabanında (H-01):** önceden günün toplamı telefondaki listeden hesaplanıp milk_days'e yazılıyordu; iki kişi aynı gün aynı anda girerse (ör. biri sabah, biri farklı inekler) ikincinin toplamı ilkinin ineklerini kaybediyordu. Artık inek_sut_kaydet fonksiyonu yalnız değişen ölçümleri yazar, o işletmenin o gününü kilitler (aynı anda gelen ikinci kayıt bekler), toplamı (sabah, akşam, tek, ilaçlı) cow_milk_records'tan yeniden kurar ve milk_days'e yazar; kural ön yüzdeki gunToplami ile aynıdır (ölçülmeyen sağım, eski kayıt günlük toplam değilse eski değerinden). Ayrılan süt günün toplamını aşarsa reddedilir. (2) **Doğum tek işlemde (H-03):** dogum_kaydet doğum olayını, yavruları ve annenin durumunu (Sağmal veya Öldü) tek işlemde yazar; bağlantı yarıda kesilir ya da bir yavruda hata olursa hiçbiri yazılmaz ("doğurdu ama yavru yok" kalmaz); canlı yavruların numaralarını sırasıyla döndürür (fotoğraf ve küpe için). İki fonksiyon da çağıranın yetkisiyle çalışır (security invoker; satır izinleri, abonelik, işletme bağı ve denetim tetikleri aynen); başka işletmeye yazma reddedilir. (3) **Sayfalı okuma (K-01'in kalanı):** hayvanlar, üreme olayları, tedaviler, fiyat girişleri ve aşı türleri de 1000'erli sayfalarla okunur (kararlı sıralama: tarih + id); 300 başlık bir işletmede 1–2 yılda 1000'i geçen eski kayıtlar artık sessizce kaybolmaz. **Veritabanı:** 54. dosya 20270122000001_sut_dogum_islem.sql. Ön yüz geriye uyumlu: dosya çalıştırılmamışsa (fonksiyon bulunamadı) süt ve doğum eski yoldan yazılır. Canlı veritabanında geri alınan bir işlem içinde denendi (iki telefon: sabah 10 + 12,5 = 22,5; boşaltma; fazla ayırma reddi; ikiz doğum; yarıda kalan doğumda 0 kayıt; başka işletme reddi). Testler: e2e islemsb.js (5; sahte Supabase'te çağrılar, eski yol ve sayfalı okuma).
>
> **Sürüm 4.33 – uygulamada yapılan (canlı sitede çalışıyor):** **Kooperatif pilotu hazırlığı – Paket 4'ün ikinci adımı** (15 Aralık 2026; dördüncü rapor; işletme sahibi "kooperatife devam et" dedi). (1) **Telefon doğrulama:** üye ve çalışan formlarında, Excel'den yapıştırmada ve Excel açılışında telefon denetlenir: yalnız rakam (0, +90 veya 90 ile başlayabilir), 10 rakam (başında 0 ile 11), cep 05.., sabit hat 02../03../04.. ile başlar; harf veya eksik rakam kısa Türkçe uyarıyla reddedilir. Doğru numara tek biçimde kaydedilir (0532 111 22 33); WhatsApp davet bağlantısı bundan üretilir (hatalıysa "Telefon numarası hatalı" yazar). Açılışta numara yalnız yazılışı farklıysa (boşluk, 0) değişiklik sayılmaz; hatalı telefonun kodu tel_gecersiz. Veritabanında üye telefonu için biçim kuralı (rakam, boşluk, +, -, parantez; 7–20 karakter; eski kayıtlara dokunmaz). (2) **Ortak ayar değişince etki onayı (R-03):** Aylık hesapta kayıtlı süt fiyatı değiştirilir veya silinirse hemen kaydedilmez; önce "Kasım fiyatı ₺19 → ₺21 olsun mu?", o ay süt veren üye sayısı, ödenecek toplamın eski → yeni hali ve farkı, en çok değişen üç üye ve "cari hesap ve ödeme listesi de değişir" notu gösterilir; Vazgeç / Evet, değiştir (sil). İlk kez fiyat yazılırken onay sorulmaz. Finans › Cari'de "Başlangıcı değiştir": Devam'a basınca eski süt kayıtları yüklenir, bakiyesi değişecek üye sayısı, bakiyeler toplamının eski → yeni hali, en çok değişen üç üye ve hesaba yeni girecek fiyatsız aylar gösterilir; Evet, değiştir ile kaydedilir. Hesap koop_finans ile aynı kuraldır (günlük süt + açılış devri, başlangıçtan itibaren; cari kayıtlar aynı kalır). (3) **Davet kodu güvenli ve süreli (G-08):** kod random() yerine güvenli rastgele kaynaktan (gen_random_uuid; eşit dağılım için 240 ve üstü bayt atlanır) üretilir; 30 gün geçerlidir. Süresi dolan kodla bağlanılamaz ("Bu davet kodunun süresi dolmuş. Kooperatifinizden yeni kod isteyin."; aynı çiftliğin yeniden bağlanmasında süre aranmaz). Üye kartında "N gün geçerli" yazar, WhatsApp mesajına da eklenir; yönetici "Kodu yenile" ile (süresi dolmuşsa uyarı kutusundaki "Yeni kod oluştur" ile) yeni kod ve 30 gün verir; bağlı üyenin kodu yenilenmez. Mevcut kodlara dosya çalıştığı andan 30 gün süre verilir. (4) **Yetki taraması:** giriş yapmış kullanıcının çağırabildiği 125 security definer işlevin her biri yetki kontrolü için tarandı (scripts/guvenlik/yetki_tarama.py); kontrolü görünmeyen 18 işlev elle okundu: 13'ü tetikleyici (doğrudan çağrılamaz), diğerleri herkese açık destek bilgisi, deneme sınırlı kullanıcı adıyla giriş, kontrolü asıl sürümde olan iki kısayol ve sahip kontrollü personel şifresi – düzeltme gerekmedi. Rapor: docs/guvenlik/yetki_taramasi_2026-12.md. **Veritabanı:** 55. dosya 20270123000001_davet_kodu_suresi.sql (davet_bitis sütunu, kod üretimi, kooperatif_baglan süre denetimi, koop_davet_bilgi, koop_davet_yenile, telefon biçim kuralı). Ön yüz geriye uyumlu: dosya yoksa kodlar eskisi gibi süresiz okunur, "Kodu yenile" dosya adını söyler. Testler: telefon.test (4), koopPara.test (fiyat ve başlangıç etkisi), kooperatif.test (davet süresi); e2e kooperatif.js (fiyat onayı, kod yenileme, telefon), kooppara.js (başlangıç onayı), koopacilis.js.
>
> **Sürüm 4.34 – uygulamada yapılan (canlı sitede çalışıyor):** **Güvenlik başlığı (CSP) ve GitHub'da otomatik test – Paket 4'ün üçüncü adımı** (15 Aralık 2026; işletme sahibi "devam edelim" dedi). (1) **İçerik güvenlik politikası (Content-Security-Policy):** vercel.json'da her sayfaya eklenir; tarayıcı yalnız izin verilen kaynakları yükler: betik yalnız uygulamanın kendi dosyalarından (index.html'deki tema betiği sha256 özetiyle; eval yok); bağlantı yalnız Supabase (https ve canlı güncelleme için wss), hava durumu (open-meteo), yol hesabı (OSRM); görsel kendi dosyaları, Supabase depolama, harita karoları (tile.openstreetmap.org), data: ve blob:; nesne ve başka siteye çerçeveleme kapalı, form yalnız kendine. Başka bir siteden betik sızdırılsa bile çalışmaz. Tema betiği değişirse özet güncellenmeli: csp.test bunu denetler. (2) **Otomatik test (GitHub Actions, .github/workflows/test.yml):** main ve gelistirme/\* dallarına her gönderimde ve çekme isteğinde Node 22 ile tip denetimi (tsc), kod kuralları (eslint), birim testleri (vitest) ve derleme çalışır; gizli anahtar kullanılmaz (sahte Supabase adresiyle derlenir). Sonuç GitHub'da gönderimin yanında yeşil/kırmızı görünür. Bunun için e-Devlet listesi okumasındaki görünmez boşluk karakteri kod kuralına uygun yazıldı. (3) **Tanıtım videoları:** işletme sahibinin kararıyla depodaki iki mp4 (14 MB) silindi ve .gitignore'a eklendi; git geçmişinde durur (geçmiş yeniden yazılmaz), gerekirse b19b007 gönderiminden geri alınır. Testler: e2e csp.js (5; üretim derlemesi + vercel.json'daki kural; giriş, çiftlik ekranları, PDF ve Excel raporu, kooperatif haritası ve finans; bilerek bozulan kuralla ihlali yakaladığı da denendi), csp.test (2).
>
> **Sürüm 4.40 – uygulamada yapılan (canlı sitede çalışıyor):** **Kooperatife bağlı çiftçi sütü kendisi "teslim ettim" diye giremez** (15 Aralık 2026; işletme sahibi: "kooperatife bağlı iken çiftçi süt teslim et butonuna basamıyor olacak, kooperatif çalışanının teslim aldım diyebiliyor olması lazım"). Ayarlar › Kooperatifim'den Agrovia'daki bir kooperatife bağlı işletmede Süt sayfasındaki **Teslim et** düğmesi kapalıdır; altında "Kooperatife bağlısınız: sütünüzü kooperatifin toplayıcısı teslim alınca kaydeder, karnenize oradan yazılır" yazar (Ana sayfa kısayolu da formu açmaz). Teslim kaydı kooperatif tarafında (toplayıcının günlük rota / süt alımı ekranı) girilir ve bağlı süt açıksa karneye kendiliğinden yazılır. Kooperatife bağlı olmayan işletmede Teslim et eskisi gibi çalışır. **Süt ekle formu:** süt girilmeden "Tanka giden" eksi (kırmızı) görünmez, "—" yazar; tank kapasitesini aşan kayıtta uyarının altında ayrı **Yine de kaydet** ve **Vazgeç, düzelteyim** düğmeleri çıkar (önceden Kaydet'e ikinci kez basmak onay sayılıyordu). Test: e2e koopbag.js (Teslim et kapalı), paket5.js.

## 9.3 İlaç bekleme süresiyle süt ilişkisinin doğru yönetilmesi

İlk işletmede hayvan başına süt ölçüm sistemi bulunmadığından uygulama, ilaçlı hayvanın bireysel süt miktarını kendiliğinden bilemez. Bu nedenle sistem hayvan bazında bekleme süresi uyarısı ve teslimatta engelleyici kontrol sağlamalı; bekleme nedeniyle ayrı alınan toplam süt miktarı kullanıcı tarafından girilmelidir. Sistem hayvanın süt miktarını tahmin etmemeli veya otomatik uydurmamalıdır.

- Bekleme süresi devam eden hayvan kırmızı uyarıyla gösterilsin.

- Günlük süt girişinde ve teslimat kaydında aktif bekleme uyarısı bulunan hayvanlar listelensin; kullanıcı "Bu hayvanların sütü ayrı tutuldu" onayını vermeden teslimat kaydı tamamlanamasın.

- Kullanıcı ilaçlı sütün tanka karıştığını bildirirse "Tank kullanılamaz" kaydı açılabilsin; tank bakiyesi sıfırlanıp miktar dökülen süt olarak işlensin.

- Hayvan bazında süt ölçümü etkinleştirilirse o hayvana ait kayıtlar ayrıca takip edilebilsin.

## 9.4 İsteğe bağlı hayvan bazlı ölçüm

- Ölçüm günü (ör. haftada bir) tanımlanabilsin.

- Hayvan seçilerek litre girilebilsin; hayvan performansları karşılaştırılabilsin.

- Bu modül ana süt girişini zorunlu kılmasın.

> **3.5 notu:** İsteğe bağlı hayvan bazlı ölçüm, Bölüm 25.2'deki "Hayvan bazlı süt takibi" moduyla birleştirilmiştir. Haftalık ölçüm günü bu modun bir alt seçeneği olarak kalır.

## 9.5 Süt fiyat dönemleri

- Başlangıç tarihi, litre fiyatı, açıklama ve oluşturan kullanıcı.

- Fiyat değiştiğinde yalnızca geçerlilik tarihine göre yeni kayıtlar yeni fiyatı kullansın.

- Geçmiş süt teslimatlarının uygulanan fiyatı ve tutarı sabit kalsın.

- Geçmiş fiyat düzeltmesi yalnızca yetkili kullanıcı tarafından, gerekçe ve denetim kaydıyla yapılabilsin.

## 9.6 Süt ekranı grafikleri

- Süt ekranında ana paneldeki Süt grafiğinin (Bölüm 6.1) büyük hâli yer alsın: Haftalık/Aylık/Yıllık seçici, Toplam / Satılan / Buzağıya verilen çizgileri.

- Altında kullanım dağılımı (pasta veya yatay çubuk): satılan, buzağı, harici tüketim, dökülen, ilaçlı ayrılan.

- Ortalama günlük üretim, en yüksek ve en düşük gün.

> **Sürüm 4.46 – uygulamada yapılan (canlı sitede çalışıyor):** **Sütte yalnız litre** (16 Aralık 2026; işletme sahibi: "sütte sadece litre üzerinden hesap yapalım, kooperatifte karışıklık olur"; tank terazisi de litre gösteriyor). Süt her yerde **litre (L)** ile girilir ve gösterilir: Süt sayfası ve tank ("≈ … kg" satırı kalktı), **Tanktaki sütü teslim et** (teslim edilen L, kabul edilen L, süt fiyatı ₺/L), teslimat listesi, karne ve gelir-gider açıklamaları, fiyat listesinde Süt **₺/L**, Raporlar ve Excel (Teslim (L), Kabul (L)), panelde parite ("1 torba süt yemi = … litre süt"), Yem sayfasında **1 litre sütün yem maliyeti**, rasyonda hedef süt L/gün. **Kooperatif paneli:** süt alımı, sabah/akşam sağım, aylık hesap (Süt fiyatı ₺/L, Toplam (L), Ort. (L/gün)), ödeme listesi, üye ekstresi, kalite primi (₺/L), BSKS icmali (Teslim edilen süt (L), L/inek/gün), rotalar ve haritalar, kayıt geçmişi, Excel ile açılış şablonu ("Bu ayın sütü (L)") ve çalışan kartları litre yazar. Ayarlar'daki **Süt yoğunluğu (kg/L)** alanı kaldırıldı; katsayı her işletmede 1'dir. Veritabanında sütun adları (teslim_kg, kabul_kg, kooperatif_sut.kg) geriye uyum için aynı kaldı, içindeki sayı litredir; yem, besi tartımı ve hayvan ağırlığı kg olarak kalır. **61. veritabanı dosyası** 20270129000001_sut_litre.sql: farm_settings.kg_l ve kayıtlı teslimatların kg_l'si 1 yapılır, yeni işletmelerde varsayılan 1; kayıtlı miktar ve fiyatlara dokunulmaz (girilmiş sayılar litre kabul edilir). Önyüz dosya çalıştırılmadan da litre gösterir. Tanıtım sitesinde "litre–kg dönüşümü" ve "Süt ₺/kg" ifadeleri litreye çevrildi. Testler: tsc, vitest 410, e2e tamamı.
>
> **Sürüm 4.48 – uygulamada yapılan (canlı sitede çalışıyor):** **Altıncı dış test raporu (DUET, 16 Aralık 2026) – 1. ve 2. grup düzeltmeleri** (işletme sahibi "1 ve 2 grubu yap" dedi; rapor Bölüm 8, H1–H19). **Prompt uyumu:** raporun "kooperatifte birimi ayar yap (kg veya L)" önerisi Sürüm 4.46'daki "süt yalnız litre" kararıyla çeliştiği için uygulanmadı; yalnız kaçan yazılar düzeltildi. "Hayvan bazlı yemi kapat" (Bölüm 25.4 gereksinimi) ve "Oturum açık kalsın varsayılan kapalı" önerileri sahibin kararını bekliyor (41.3 madde 8i). (1) **Örnek moddan giriş:** örnek moddayken /giris açılınca önce örnek moddan çıkılır, gerçek giriş ekranı gelir (önceden panele dönülüyordu). (2) **Kalan "kg" yazıları:** kooperatif aylık hesap ve finans kartlarında süt fiyatı "₺… / L", kalite primi açıklaması "süt litresi başına". Koruma testi (src/lib/mimari.test.ts) kooperatif dosyalarında "/ kg" ve "kilo başına" yazılmasını da yakalar. (3) **Tank tarih sırasıyla:** tanktaki süt, sayımdan sonraki süt (+) ve teslimat (−) kayıtları tarih sırasıyla yürütülerek hesaplanır; tank sıfırın altına inmez. Önceki tarihli bir teslimat sonraki günün sütünden düşülmez (gerçek çiftlikte 13 Aralık 200 L teslim + 15 Aralık 280 L süt: tank 80 L yerine 280 L). Teslimatın girilen sütü aştığı litre "Teslimatlar girilen sütten … L fazla. Bazı günlerin sütü girilmemiş olabilir" uyarısıyla gösterilir. Tank kartında "Kapasitenin %16'i" yerine **"Doluluk: %16"**. (4) **İlaçlı süt yalnız sağılan inekte:** süt bekleme uyarısı, "İlaçlı süt" rozeti, süt formu, kooperatif bildirimi ve "bekleme bitiyor" hatırlatması yalnız sağmal (ya da sağmal/kuru bilgisi girilmemiş) inekte çıkar; düve, dana, buzağı ve kuru inekte çıkmaz (et beklemesi her hayvanda kalır). (5) **Hata mesajı görünür:** alttan açılan formlarda Kaydet düğmesi sabit olduğu için formun sonundaki kırmızı hata görünmüyordu; artık hata çıkınca ekran mesaja kaydırılır (doğum formunda aynı hata tekrar çıkınca da). (6) **Doğum listesi:** Hızlı işlem › Doğum'da ("Hangi inek doğurdu?") gebeler beklenen doğum tarihine göre en yakın üstte, satırda "Gebe • doğum 18 Ara (2 gün kaldı / 3 gün gecikti)". (7) **Hızlı işlemde Tedavi / ilaç:** hayvan seçilince tedavi formu açılır. (8) **Aşı formu:** işletmenin listesinde olmayan yaygın aşılar (şap, LSD, brusella, solunum yolu, buzağı ishali, parazit) "Yaygın aşılar" başlığıyla seçilebilir; kaydedince aşı türü işletmenin listesine eklenir ve sonraki tarih önerilen aralıkla gelir. Form hayvan kartından açılınca seçili hayvan listenin üstünde durur (işaretledikçe satırlar yer değiştirmez). (9) **Borçlu üyeye yem satışı:** Depo › Yem sat'ta üye seçilince cari durumu yazar; üye borçluysa "Bu üye borçlu: … Bu satış cariye yazılırsa borcu … olur" uyarısı çıkar (satış engellenmez; üye başına kredi limiti Sürüm 4.56'da eklendi: limit aşılınca yönetici onayı istenir). (10) **Depoda "Azaldı":** yöneticinin yazdığı eşik geçerli kalır; eşik yazılmasa da stok son 30 günün satışıyla 14 günden az yetecekse "Azaldı" çıkar. Eşiğin altında ama bir aydan uzun yeten yemde satırda "belirlediğiniz seviyenin altında; satış hızıyla ~75 gün yeter" yazar (önceden açıklamasız hem "Azaldı" hem "~75 gün yeter" diyordu). (11) **Toplayıcı önizlemesi:** not düzeltildi – toplayıcı yem fiyat listesini üyeye söyleyebilsin diye yalnız okur (Sürüm 3.91 kararı); süt fiyatı, hesaplar, ödemeler ve çalışanlar görünmez. (12) **Zil ve Bugün kartı aynı sayı:** zildeki sayı da görevler + hatırlatmalardan hesaplanır (örnek modda zil 10, kart "Tümü (11)" diyordu). (13) **Örnek kooperatif:** açık itiraz Agrovia'ya bağlı üyeden (Mustafa Çelik) gelir; düzeltmede gerekçe sorulur, gerçek akış görünür. (14) Tarih kutusuna Türkçe dil işareti (telefon dili İngilizceyse kutu yine ay/gün/yıl gösterebilir; altında Türkçe tarih yazmaya devam eder). **62. veritabanı dosyası** 20270130000001_tank_tarih_sirasi.sql: tank_hesapla() ve v_tank'a eksik_l sütunu (sütun adları ve sırası aynı). Önyüz dosya çalıştırılmadan da çalışır (eski hesapla). Canlı veritabanında geri alınan denemeyle doğrulandı. **Etkilenen ve kontrol edilenler:** Süt sayfası ve tank, panel tank kutusu, kooperatifin üye tankları (koop_uye_tanklari aynı görünümü okur), hayvan rozetleri, Sağlık sayfası, hatırlatmalar ve zil, kooperatif aylık hesap / finans / kalite / depo, örnek veriler, ilgili e2e testleri (yeni duet6.js, ornekmodu.js'e ek test, koopgecmis.js güncellendi). Testler: tsc, eslint, vitest, madge, e2e tamamı.

# 10. KOOPERATİF KARNESİ

**İlgili bölümler:** 11, 23.6, 23.7, 35, 43 (bkz. Konu haritası).

Kooperatif karnesi, süt ve yem hareketlerinden beslenen ancak ödeme/tahsilat hareketlerini ayrı izleyen bağımsız bir cari hesap ekranı olmalıdır.

## 10.1 Kooperatife verilen süt

- Teslimat kayıtlarından otomatik aktarılsın: tarih, litre, uygulanan fiyat ve tutar.

- Aynı teslimat ikinci kez gelir veya cari alacak olarak oluşturulmasın.

- Teslimat ve kooperatifin kabul ettiği miktar farklıysa mutabakat farkı kaydedilebilsin.

## 10.2 Kooperatiften alınan yem

- Tarih, yem türü, yem grubu, miktar ve birim (çuval veya kg), birim fiyat, toplam tutar, fatura/makbuz ve not.

- Yem alımı yem stoklarını otomatik artırsın.

- Kooperatif cari borcuna otomatik yansısın; gelir-gider ekranında da tek kaynaklı gider kaydı oluşsun.

## 10.3 Ödeme, tahsilat, kesinti ve mahsup

- Kooperatife yapılan ödeme ve kooperatiften tahsil edilen ödeme ayrı işlem türleri olsun.

- Tarih, tutar, açıklama, ödeme yöntemi ve belge alanları bulunsun.

- **Kesinti:** kooperatifin süt ödemesinden düştüğü kalemler (ör. aidat, stopaj, diğer kesintiler) ayrı işlem türü olarak, türü seçilerek girilebilsin; alacağı azaltır ve gider olarak da işlenir.

> **Mahsup tanımı:** Süt alacağı ile yem borcu zaten aynı formülde birbirinden düşülür; bunlar ayrıca mahsup olarak girilmez. Mahsup yalnızca formülde yer almayan, karşılıklı borç-alacak kapatma işlemleri için kullanılır ve yönü (alacağı azaltan / artıran) zorunlu seçilir. Kullanıcı süt veya yem tutarını mahsup olarak girmeye çalışırsa mükerrer kayıt uyarısı gösterilir.

## 10.4 Aylık bakiye formülü

Bakiye "kooperatiften net alacak" bakış açısıyla hesaplanmalıdır:

| **Kalem**                              | **Etki**            |
|----------------------------------------|---------------------|
| Önceki aydan devreden bakiye           | \+                  |
| Kooperatife teslim edilen sütün tutarı | \+                  |
| Kooperatiften alınan yemin tutarı      | −                   |
| Kooperatiften tahsil edilen ödeme      | −                   |
| Kooperatife yapılan ödeme              | \+                  |
| Kesintiler                             | −                   |
| Mahsuplar                              | İşlem yönüne göre ± |

Pozitif bakiye: Kooperatiften alacak. Negatif bakiye: Kooperatife borç. Sıfır bakiye: Hesap kapalı. Formülün her satırı ve önceki aydan devreden tutar kullanıcı tarafından görülebilmelidir.

Ödeme ve mahsuplar süt/yem hareketlerinden ayrı tutulmalı; aynı hareket iki kez cari hesaba yazılmamalıdır. Ay seçiciyle geçmiş aylar görüntülenmeli; aylık/yıllık ekstre CSV ve Excel olarak dışa aktarılmalıdır.

## 10.5 Kooperatif ekstresiyle mutabakat

- Kooperatiften gelen ekstre veya dönem toplamları manuel girilebilsin; ileride dosya içe aktarma eklenebilsin.

- Sistemdeki süt, yem, ödeme, kesinti ve mahsup kayıtlarıyla karşılaştırma yapılsın.

- Tarih, tutar veya miktar farkları ayrı listelensin; kullanıcı farkı açıklayıp mutabakat durumunu işaretleyebilsin.

> **Sürüm 3.8 – uygulamada yapılan (canlı sitede çalışıyor):** Kooperatif carisi **Finans** ekranında uygulandı (alt menüde "Finans"):

- Üstte güncel **cari bakiye** (alacaklı/borçlu), ay seçici, ayın karnesi (devreden, teslim edilen süt, alınan yem, ödeme/tahsilat, kesinti, mahsup, ay sonu bakiye) ve son 6 ayın grafiği.

- **Ekstre**: ayın tüm hareketleri tarih sırasıyla, her satırda **yürüyen bakiye**; iptal edilen kayıtlar üstü çizili ve "İptal" etiketiyle görünür.

- Hareket ekleme türleri: **Tahsilat** (kooperatiften alınan para), **Ödeme** (kooperatife yapılan ödeme), **Kesinti**, **Mahsup**, **Açılış bakiyesi**. Süt teslimatı ve kooperatiften yem alımı cariye **otomatik** işlenir.

- Her elle girilen hareket gerekçeyle iptal edilebilir (ters kayıt). Ay kapatma: yönetici, yalnız geçmiş aylar için; kapanan ayın bakiyesi sabitlenir. Yeniden açma: yalnız sahip, gerekçe zorunlu. (20261207000001_finans.sql)

# 11. GELİR-GİDER VE FİNANS

**İlgili bölümler:** 10, 17, 28, 35 (bkz. Konu haritası).

## 11.1 Kategoriler

**Gelirler:** süt, hayvan satışı, kesim geliri, gübre, destek/prim, diğer.

**Giderler:** yem, veteriner/ilaç, tohumlama, işçilik, elektrik/su, yakıt, bakım-onarım, sağım makinesi bakımı, nakliye, kooperatif kesintileri, diğer.

## 11.2 İşlem alanları

- Tarih, gelir/gider türü, kategori, tutar, açıklama.

- İlgili hayvan ve tedarikçi (isteğe bağlı).

- Makbuz/fatura fotoğrafı veya belge.

- Ödeme durumu, ödeme tarihi ve ödeme yöntemi (gerektiğinde).

- Oluşturan kullanıcı, kayıt zamanı ve son değiştiren bilgisi.

## 11.3 Otomatik finans kayıtları

- Kooperatife teslim edilen süt, tahakkuk esaslı süt geliri oluşturur.

- Yem alımı (kooperatif veya bayi), yem gideri oluşturur ve stok girişini artırır.

- Veteriner/ilaç ve tohumlama masrafı ilgili kayıttan gider oluşturabilir.

- Hayvan satışı ve kesim geliri, tutar kadar gelir oluşturur.

- Otomatik kayıtlar kaynak kaydına bağlı olmalı; kaynak işlem değişirse bağlantılı kayıt kontrollü biçimde güncellenmelidir.

- Aynı kaynağın iki kez finans kaydı oluşturması engellenmelidir. Otomatik oluşturulan kayıt ayrıca elle girilirse mükerrer kayıt uyarısı verilmelidir.

> **Yem gideri bir kez sayılır:** Yem gideri yalnızca satın alma anında oluşur. Rasyon veya günlük tüketim kayıtları stoktan düşer ve maliyet analizi (hayvan başı, litre süt başı yem maliyeti) için kullanılır; ikinci kez gider olarak yazılmaz. Raporlarda "satın alınan yem tutarı" ile "tüketilen yem maliyeti" ayrı başlıklarla gösterilir.

## 11.4 Finansal raporlama

- Aylık/yıllık gelir-gider ve kategori bazlı grafikler.

- Net kâr/zarar, hayvan bazlı masraf, süt litre başına toplam gider ve yem maliyeti.

- Nakit akışı ve tahakkuk esaslı gelir-gider ayrı raporlanmalıdır.

- Kooperatif cari bakiyesi işletme kârıyla karıştırılmamalıdır: cari bakiye bir alacak/borç takibidir; gelir-gider raporu ekonomik faaliyetleri gösterir.

- Hayvan satışında satış geliri, varsa hayvanın edinim maliyeti ve ilgili giderler ayrı gösterilebilmelidir.

## 11.5 Hayvan başına kârlılık

> Hayvan kartındaki "Masraf ve Kârlılık" sekmesi, o hayvanın işletmeye ne kazandırdığını tahmini olarak gösterir. Hayvan başı süt ölçümü olmadığı için bazı tutarlar paylaştırılarak hesaplanır; ekranda her kalemin yanında "doğrudan" veya "paylaştırılmış" etiketi ve kullanılan yöntem yazar.

| **Kalem**                     | **Nasıl hesaplanır**                                                                                                                    | **Tür**        |
|-------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------|----------------|
| Süt geliri                    | Günlük süt gelirinin o gün sağmal olan ineklere eşit bölünmesi. Hayvan bazlı ölçüm varsa ölçülen litre oranında bölünür.                | Paylaştırılmış |
| Satış / kesim geliri          | Çıkış kaydındaki tutar                                                                                                                  | Doğrudan       |
| Doğan yavruların değeri       | İsteğe bağlı: yavru satıldığında satış tutarı anneye bilgi olarak bağlanır                                                              | Bilgi          |
| Alış maliyeti                 | Satın alınan hayvanda alış fiyatı                                                                                                       | Doğrudan       |
| Veteriner, ilaç, tohumlama    | Hayvana bağlı sağlık ve üreme kayıtlarındaki maliyetler                                                                                 | Doğrudan       |
| Yem maliyeti                  | Hayvanın o gün bulunduğu grubun o gün geçerli rasyonu (hayvana özel rasyon varsa o) × o günkü yem fiyatı, gün gün toplanır (Sürüm 4.60) | Paylaştırılmış |
| Genel giderler (isteğe bağlı) | Elektrik, işçilik gibi giderlerin aktif hayvan sayısına bölünmesi; Ayarlar'dan açılıp kapatılır                                         | Paylaştırılmış |

- Sekmenin üstünde dönem seçici: **Bu ay \| Bu yıl \| Tüm zamanlar**. Sonuç büyük rakamla: "Net: +₺12.450" (yeşil) veya "Net: −₺3.200" (kırmızı).

- Hayvanlar ekranında "Kârlılığa göre sırala" seçeneği ve Raporlar'da en çok ve en az kazandıran 10 hayvan listesi.

- Bu sekmedeki rakamlar finans kayıtlarını değiştirmez; yalnızca mevcut kayıtlardan hesaplanan bir analizdir. Paylaştırılmış tutarların toplamı işletme toplamıyla tutarlı olmalıdır.

- Sınırlı personel bu sekmeyi göremez.

> **3.5 notu:** Bu sekme Bölüm 28 ile birleştirilir. Hayvan kartında tek sekme bulunur: "Maliyet ve Performans". Bu bölümdeki kalemler ve Bölüm 28'deki yaşam boyu analiz aynı sekmenin iki görünümüdür (dönem seçici: Bu ay \| Bu yıl \| Yaşam boyu).
>
> **Sürüm 3.32 – uygulamada yapılan (canlı sitede çalışıyor):** **Finans \> Gelir-gider** görünümü (Finans sayfasının üstünde "Kooperatif carisi \| Gelir-gider" seçimi): dönem seçici (bu ay, geçen ay, bu yıl, geçen yıl), gelir/gider/net özeti, kategori dağılımı (çubuklu), son 6 ay grafiği (gelir, gider, net) ve kayıt listesi (tümü/gelir/gider). **Elle kayıt** (11.2): tür, 11.1 kategorileri (gidere "Hayvan alımı" eklendi), tutar, tarih, açıklama, alıcı/tedarikçi, ilgili hayvan; düzenlenir ve silinir (işlem geçmişine yazılır). **Otomatik kalemler** (11.3) kaynak kaydından okunur, ikinci kez yazılmaz ve kaynak iptal/düzeltilince kendiliğinden değişir: süt geliri (her teslimatın tutarı, tahakkuk), yem gideri (yalnız yem alımı; tüketim gider sayılmaz; kaynağı olmayan eski cari yem satırları da sayılır), kooperatif kesintileri (cariden), tohumlama masrafı (tohumlama formunda ve toplu tohumlamada hayvan başına "Masraf"), veteriner/ilaç masrafı (tedavi formunda "Masraf"), hayvan satış ve kesim geliri (çıkış formunda tutar; ölümde sorulmaz) ve hayvan alış gideri ("Satın alındı" hayvanda alış fiyatı ve tarihi). Otomatik satırlar "Otomatik: \<kaynak\>" etiketiyle gösterilir ve buradan değiştirilemez. **Mükerrer uyarısı:** elle girilen kalem aynı kategoride, ±3 gün içinde ve tutarı ±%2 aynı olan otomatik bir kalemle çakışırsa uyarı çıkar; kaydetmek için ikinci kez onay istenir. Otomatik gelen kategoriler seçildiğinde formda "bu kalem kendiliğinden yazılır" bilgisi görünür. Kooperatif cari bakiyesi kârla karıştırılmaz (ekranda açıklanır). Yalnız sahip ve yönetici görür ve yazar; sınırlı personel tutar alanlarını da görmez. Yeni veritabanı dosyası: 20261219000001_gelir_gider.sql (finance_entries tablosu, animals.alis_fiyati/alis_tarihi/cikis_tutari). Henüz yapılmayanlar: makbuz/fatura fotoğrafı, ödeme durumu/yöntemi (11.2; nakit akışı raporu 4.78'de yapıldı), aşı kaydında masraf.
>
> **Sürüm 3.33 – uygulamada yapılan (canlı sitede çalışıyor):** **Gelir-gider raporu ve hayvan başı kârlılık** (11.4, 11.5, 28). Raporlar'a iki rapor eklendi (yalnız sahip/yönetici): **Gelir-gider** – seçilen aralıkta gelir, gider, net kâr/zarar, litre süt başına toplam gider ve litre başına yem (alım) gideri, aylık gelir/gider/net grafiği ve tablosu, kategori payları; CSV'de tüm kalemler (tarih, tür, kategori, açıklama, hayvan, alıcı/tedarikçi, otomatik/elle, tutar). **Kârlılık** – en çok ve en az kazandıran 10 hayvan; CSV'de bütün hayvanlar (gün, süt geliri, yem maliyeti, diğer doğrudan, gelir, gider, net). Hayvan kartında **"Maliyet ve kârlılık"** kartı: Bu ay \| Bu yıl \| Yaşam boyu; büyük "Net" (yeşil/kırmızı) ve kalemler "Doğrudan" / "Paylaştırılmış" etiketi ve yöntemiyle. Hesap: süt geliri her teslimatın tutarının o gün sağmal olan ineklere bölünmesi (o gün hayvan bazlı ölçüm varsa ölçülen litre oranında; sağmal olmak doğum ve kuruya çıkarma olaylarından, olay yoksa şimdiki süt durumundan bulunur); yem maliyeti hayvanın o gün bulunduğu grubun günlük rasyon maliyeti (güncel rasyon × son alım fiyatı) × gün; doğrudan kalemler tohumlama ve tedavi masrafı, alış, satış/kesim ve hayvana bağlanan elle kayıtlar. Uygulamada kaydın başladığı günden (ilk teslimat, ölçüm, cari ya da yem hareketi) öncesi sayılmaz, böylece geliri bilinmeyen günlerin yemi hayvana yazılmaz. Finans kayıtlarını değiştirmez. Henüz yapılmayanlar: genel giderlerin (işçilik, elektrik…) aktif hayvanlara paylaştırılması ayarı, Hayvanlar listesinde "Kârlılığa göre sırala", doğan yavruların değerinin anneye bilgi olarak bağlanması. (Nakit akışı raporu 4.78'de yapıldı.)
>
> **Sürüm 4.60 – uygulamada yapılan (canlı sitede çalışıyor):** **Kârlılıkta tarihli rasyon ve yem fiyatı (41.3 madde 8i, 4. grup; 21 Aralık 2026, işletme sahibinin seçimi).** **Sorun:** hayvan başı yem maliyeti bugünkü rasyon ve bugünkü yem fiyatıyla bütün geçmiş günlere uygulanıyordu; rasyon değişince veya yem zamlanınca geçmiş ayların kârı da değişiyordu. **Yapılan:** (1) Yem maliyeti her gün ayrı hesaplanır: o gün geçerli olan grup rasyonu (hayvan bazlı yem açıksa ve hayvanın o gün özel rasyonu varsa o) × o günkü yem fiyatı. (2) **O günkü yem fiyatı:** o güne kadarki son yem alımının kg fiyatı (iptal edilen alım sayılmaz); o güne kadar alım yoksa fiyat listesindeki torba fiyatı ÷ torba kg; o da yoksa güncel fiyat. (3) **Rasyon geçmişi:** veritabanı rasyonu değiştirirken eskisini o gün kapatıp yenisini o gün başlatıyordu (rations tablosunda baslangic/bitis); uygulama artık kapanmış rasyonları da okur. Bugün kaydedilen rasyon bugünden geçerlidir; aynı gün ikinci kez kaydedilirse öncekinin yerine geçer. **Yeni veritabanı dosyası gerekmedi.** (4) **Deneme modu:** örnek rasyonlar baştan beri geçerli sayılır; rasyon değişince eskisi o gün kapanır (gerçek veritabanıyla aynı kural). (5) Hayvan kartında kalem notu "grup rasyonu (o gün geçerli olan) × o günkü yem fiyatı × gün (tahmini)"; Raporlar › Kârlılık notu ve Excel notu buna göre güncellendi. Süt başına yem maliyeti kartı ve Yem sayfasındaki rasyon maliyeti bugünkü fiyatla kalır (onlar "bugün" içindir). **Test:** birim testleri (karlilik.test.ts: tarihli fiyat, rasyon dönemi, Ocak eski rasyon × Ocak fiyatı / Şubat yeni rasyon × Şubat fiyatı, hayvana özel rasyon dönemi) ve tarayıcı testi tests/e2e/karrasyon.js (4 test: bugün Sağmal İnek rasyonu iki katına çıkınca yıllık yem maliyeti yalnız bir günlük artar). **Etkilenen ve kontrol edilenler:** hayvan kartındaki Maliyet ve kârlılık, Raporlar › Kârlılık ve Excel/tam rapor, Hayvanlar analizindeki kâr sütunu, Besi'deki tahmini kâr, Yem sayfası rasyon kaydı (grup ve hayvana özel); rapor, tamrapor, besi, hayvanyem, hayvanoneri, rasyon450, rasyonmineral, yem, ornekmodu, bosisletme, fin, gelirgider tarayıcı testleri yeniden geçti.
>
> **Sürüm 4.78 – uygulamada yapılan (canlı sitede çalışıyor):** **Nakit akışı raporu** (11.4; 22 Aralık 2026, işletme sahibinin seçimi). Raporlar › **Nakit akışı** (yalnız sahip ve yönetici): giren, çıkan ve elde kalan para; aylık grafik ve tablo (biriken ile); nereden / nereye dağılımı; son 10 hareket; Excel ve CSV'de bütün hareketler. Tam rapora (PDF ve Excel) "Aylık giren, çıkan ve kalan para" ile "Para giriş ve çıkışları" tabloları eklendi. **Kural:** süt teslimatı, kooperatiften alınan yem ve kooperatif kesintisi hesaba yazılır, nakit sayılmaz; kooperatifle nakit yalnız cariye girilen "Tahsilat" ve "Ödeme" ile oluşur (iptal edilenler, açılış ve mahsup sayılmaz). Başka yerden alınan yem, tohumlama, tedavi, hayvan alış/satışı ve elle girilen kalemlerin ödeme durumu tutulmadığı için kayıt günü ödendiği kabul edilir. **"Kâr ile eldeki para neden farklı?"** bölümü net kârdan eldeki paraya kalem kalem geçer ve toplamı tutar. Süt teslimatı olup tahsilat kaydı yoksa uyarı çıkar. Rapor kasadaki veya bankadaki toplam parayı göstermez. Hesap: src/domain/nakit.ts. Yeni veritabanı dosyası gerekmedi. **Henüz yapılmayanlar:** ödeme durumu ve vadesi (11.2), başlangıç kasa/banka tutarı, bağlı kooperatifin yaptığı ödemenin çiftçinin carisine kendiliğinden düşmesi.
>
> **Sürüm 4.69 – uygulamada yapılan (canlı sitede çalışıyor):** **Kârlılık hesabı düzeltmeleri (ikinci göz incelemesi; 21 Aralık 2026).** ChatGPT'nin salt okunur incelemesindeki 15 bulgu kodda doğrulandı: (1) aynı gün birden çok yem alımında artık en yeni alımın fiyatı geçerli (yem hareketleri yeniden eskiye geldiği için eskiden en eskisi seçiliyordu; fiyat listesinde aynı gün ikinci kayıt geçerli); (2) torba kg'ı 0 olan fiyat kaydı sonsuz fiyat üretmez; (3) satın alınan hayvan alış gününden önce, satılan hayvan çıkıştan sonra süt geliri almaz (yeni isletmede kuralı); (4) aynı gün birden çok teslimatta ölçülen litre bir kez sayılır; (5) o gün yalnız bazı inekler ölçüldüyse ölçülmeyen sağmal inekler ölçülenlerin ortalaması kadar pay alır (eskiden bütün gelir ölçülenlere yığılıyordu); (6) alış, tohumlama gibi tarihi belli doğrudan kalemler uygulamadaki ilk kayıttan önce olsa da seçilen aralıkta sayılır (paylaştırılmış süt ve yem yine kayıt başlangıcından itibaren); (7) rasyon geçmişi boş liste ise güncel rasyon kullanılır; (8) Yem sayfasındaki süt başına yem maliyetinin geçmiş haftaları o günkü yem fiyatıyla hesaplanır (yeni alım fiyatı geçmiş haftaları değiştirmez); yorumlarda süt birimi litreye düzeltildi. **Bilinçli bırakılan:** ölçümü olan ama olay kaydına göre kuruda görünen inek ölçülen litre oranında gelir almaya devam eder (ölçüm, eski olay kaydından daha güvenilir sayıldı); fiyatı hiç bilinmeyen yem 0 ₺ sayılır; kuruş yuvarlaması kalem başına yapılır. Test: karlilik.test.ts'e 6, rasyonOptim.test.ts'e 1 yeni test (hepsi eski kodda hata veriyordu); karrasyon, rapor, tamrapor, yem, yemstok, hayvanyem tarayıcı testleri geçti.
>
> **Sürüm 5.24 – canlıda (25 Aralık 2026; veritabanı değişikliği yok; işletme sahibi beş öneriyi "hepsini yap" diyerek onayladı):** **Bir litre sütün maliyeti:** ana panelde kart (Kehribar'da satır) ve Diğer › Süt maliyeti sayfası: litre kaça mal oluyor, kaça satılıyor, ne kalıyor, önceki aydan farkı ve en çok değişen kalem. Hesap takvim ayıyla yapılır ve son bitmiş ay gösterilir. Yem: yalnız sağmal ve kuru ineklerin rasyonu × o günkü fiyat. Kooperatif kesintisi, sağım makinesi bakımı ve tohumlama bütünüyle süte; işçilik, elektrik, yakıt gibi ortak giderler ineklerin yem payı kadar yazılır. Yem alımı (iki kez sayılmaması için), hayvan alımı ve ailenin kendi emeği katılmaz. Sütü yazılmamış günler ortalamayla tamamlanır ve bu söylenir. Rasyon veya yem fiyatı yoksa, 7 günden az süt varsa ya da ineklerin çoğunun o aydan önceki doğumu bilinmiyorsa rakam gösterilmez. Eksik bilgi, düzeltilecek sayfaya giden düğmeyle listelenir. **Az kazandıran inekler:** son 90 güne göre masrafı gelirini geçen, sütü ölçülen ineklerin ortalamasının %60'ından az olan, doğumundan beri 150 gün geçtiği hâlde gebe olmayan, 3 ve üzeri tohumlamada tutmayan inekler nedenleriyle sıralanır. Alış ve satış bedeli katılmaz; kurudaki gebe inek listeye girmez. Uygulama "sat" demez. İki ekranı da yalnız sahip ve yönetici görür; personel adresi yazsa da açılmaz. Kod: src/domain/sutMaliyet.ts, azKazanc.ts.

# 12. AŞI, İLAÇ VE SAĞLIK TAKVİMİ

**İlgili bölümler:** 15, 14 (bkz. Konu haritası).

## 12.1 Aşı türleri ve aşı kayıtları

- Düzenlenebilir aşı listesi: şap, brucella, solunum yolu, buzağı aşıları ve diğer.

- Aşı tanımında tekrar aralığı gün/ay olarak, yaş koşulu ve varsayılan hatırlatma süresi tutulabilsin.

- Hayvan bazlı kayıt: aşı adı, uygulama tarihi, doz, seri/lot no (isteğe bağlı), uygulayan kişi/veteriner, sonraki aşı tarihi.

- Sonraki tarih tekrar aralığından otomatik hesaplanabilsin; yetkili kullanıcı gerekçeyle değiştirebilsin.

- Toplu aşıda birden fazla hayvan (veya bir kategorinin tamamı) seçilip tek işlemle kaydedilsin; her hayvan için ayrı sağlık geçmişi kaydı oluşsun.

- Yaş koşullu aşılar doğum tarihine göre uygunluk kontrolünden geçsin.

- Durumlar: yapıldı, yaklaşıyor (7 gün içinde), gecikti.

Aşı takvimi ve tekrar aralıkları işletme tarafından tanımlanabilir olmalıdır. Uygulama veterinerin belirlediği programın yerine geçmemeli; yalnızca kayıt ve hatırlatma sağlamalıdır.

## 12.2 İlaç ve tedavi kayıtları

- Hayvan, başlangıç tarihi, şikâyet/hastalık, ilaç adı, doz, uygulama yolu, tedavi süresi, veteriner, maliyet ve açıklama.

- Çok günlük tedavide her gün için ayrı uygulama kaydı (yapılacak iş) oluşturulsun. Bu kayıtlar Aşama 1'de sağlık modülünün içinde çalışır; Aşama 2'deki genel Görev sistemi geldiğinde ona bağlanır.

- Bugün ilaç verilecek hayvanlar ana panelde ve sağlık ekranında listelensin.

- Uygulama yapıldığında yapıldı işareti, uygulayan kullanıcı, saat, doz ve not kaydedilsin.

- Parazit ilaçlaması ve tırnak bakımı da sağlık takviminde, tekrar aralığı tanımlanarak takip edilsin.

## 12.3 Süt ve et bekleme süresi

- İlaç/tedavi kaydında süt bekleme günü ve et bekleme günü ayrı alanlar olsun.

- Bekleme bitişi ürün etiketi/veteriner talimatı ve son uygulama tarihine göre hesaplanabilsin; gerekiyorsa manuel düzeltme yalnızca yetkili kullanıcı tarafından gerekçeyle yapılsın.

- Bekleme süresi devam eden hayvan hayvan kartında ve sağlık ekranında kırmızı uyarıyla gösterilsin.

- Süt girişi ve teslimat ekranında aktif süt bekleme süresi olan hayvanlar uyarı ve engelleyici kontrol oluştursun.

- Kesim ve satış (çıkış) kaydında aktif et bekleme süresi kontrol edilsin.

- Aynı hayvanda birden fazla tedavi varsa geçerli bekleme süreleri ayrı izlenmeli; en geç bitecek aktif süre dikkate alınmalıdır.

- Sistem veteriner onayı veya ürün etiketinin yerine geçmemeli; hesaplanan tarih bilgilendirme ve kontrol amaçlı olmalıdır.

## 12.4 Sağlık takvimi ve filtreler

- Ay/hafta takvimi; bugün ve bu hafta yapılacaklar listesi.

- Hayvan sağlık geçmişinde aşı ve ilaçlar tarih sırasıyla gösterilsin; yaklaşan planlı işlem ayrıca vurgulansın.

- Filtreler: şap aşısı olmayanlar, aşısı gecikenler, bugün ilaç verilecekler, şu an tedavi görenler, bekleme süresi devam edenler.

- İlaç ve veteriner maliyetleri finans modülüne tek sefer yansısın.

> **Sürüm 3.24 – uygulamada yapılan (canlı sitede çalışıyor):** **Aşı ve ilaç sayfası** (Diğer \> Aşı ve ilaç, adres /saglik).

- **Aşı listesi (aşı türleri):** işletme kendi listesini tutar (ad, tekrar aralığı gün olarak – boşsa tek sefer, kaç gün önce hatırlatılacağı, kimlere yapıldığı: tüm hayvanlar / inek ve düveler / buzağılar / dişi hayvanlar, not, takipte açık/kapalı). Listeyi yalnız sahip/yönetici değiştirir; aynı ad (büyük/küçük harf farkı dahil) iki kez eklenemez. Liste boşken "Önerilen aşıları ekle" başlangıç listesi sunar (Şap 6 ayda bir, Nodüler ekzantem/LSD yılda bir, Brusella dişilere tek sefer, Solunum yolu IBR-BVD-PI3 6 ayda bir, Buzağı ishali gebe inek/düvelere yılda bir, Parazit ilaçlaması 4 ayda bir); aralıklar veteriner programına göre düzenlenir.

- **Aşı takvimi:** her aşı için uygun hayvan sayısı ve durum rozetleri (gecikti, yaklaşıyor, hiç yapılmadı, tamam). Satıra dokununca hayvan hayvan son aşı ve sonraki tarih görülür; "Zamanı gelen N hayvana aşı kaydet" tek dokunuşla toplu aşı formunu seçili açar.

- **Toplu aşı kaydı:** aşı seçilir (listede yoksa adı yazılır), uygulama tarihi (ileri tarih olmaz), sonraki tarih tekrar aralığından otomatik gelir ve değiştirilebilir (uygulama tarihinden sonra olmalı), doz, seri/lot no, uygulayan. Hayvan seçici: kategori düğmeleri, küpe/isim arama, "Zamanı gelenler", "Uygun olanların hepsi", "Seçimi temizle", her satırda aşı durumu. Her hayvana ayrı kayıt yazılır.

- **Hayvan kartında "Aşılar"** kartı: hayvanın aşıları tarih sırasıyla, zamanı gelen/geciken aşılar rozetle; "Aşı ekle". Kayıt silmeyi yalnız sahip yapar; personel aşı girer ve düzeltir.

- **Otomatik hatırlatma:** her aşı türü için tek satır ("Şap aşısı: 23 hayvanın zamanı geçti/geliyor"); gecikme varsa acil. Hiç yapılmamış hayvanlar hatırlatılmaz (yeni eklenen aşı listeyi boğmasın), takvimde "yapılmadı" olarak görünür. Hatırlatmaya dokununca Aşı ve ilaç sayfası açılır.

- Aynı sayfada **bekleme süresindekiler** (süt ve et için serbest kalacağı gün), **süren tedaviler**, **son aşılar** (gün ve aşıya göre gruplu) ve **tedavi geçmişi**; "Tedavi gir" hayvan seçip mevcut tedavi formunu açar. Bilgisayarda iki sütun.

- Veritabanı: 14. dosya 20261215000001_asi.sql (vaccine_types, vaccinations; RLS, denetim kaydı). Çalıştırılmadan sayfa açılır, tedavi ve bekleme süreleri çalışır; aşı bölümü "SQL eki gerekli" der.

- Henüz yapılmayanlar (gereksinim duruyor): yaş koşullu aşı (ör. brusella 4–12 ay) için otomatik yaş kontrolü yalnız açıklama olarak var; çok günlük tedavide günlük uygulama işaretleme; ilaç/veteriner maliyetinin finansa yansıması (Sürüm 3.32'de yapıldı); tırnak bakımı takvimi; ay/hafta takvim görünümü.

> **Sürüm 5.24 – canlıda (25 Aralık 2026; veritabanı değişikliği yok; işletme sahibi beş öneriyi "hepsini yap" diyerek onayladı):** **Veterinere gönder:** hayvanın sayfasındaki düğme tek sayfalık özet hazırlar: isteğe bağlı şikâyet, yaş, ırk, gebelik, son doğum, süt durumu ve günlük süt, süt düşüşü, bekleme süresi, son 2 yılın aşı, tedavi ve üreme kayıtları. Telefonun paylaşma ekranıyla PDF olarak ya da WhatsApp'tan yazı olarak gider. Para bilgisi ve hayvanın notu konmaz. Kod: src/domain/vetOzet.ts, src/lib/vetPdf.ts. Aynı sürümde 5.23'ten kalan görünüm hatası düzeltildi: hayvan kartındaki aşı durumu etiketleri yan yana sıkışıyordu (iki ekranda aynı stil adı).

# 13. YEM STOKU VE RASYON

**İlgili bölümler:** 26, 23.3, 25.4, 25.5, 43.5 (bkz. Konu haritası).

## 13.1 Yem türleri, gruplar ve birimler

> Her yem iki birimle izlenir: **çuval** ve **kilogram**. Veritabanında miktar her zaman kg olarak saklanır; çuval karşılığı ekranda hesaplanır. Böylece birim değişse de geçmiş kayıtlar bozulmaz.
>
> **3.5 notu:** Yem stok, rasyon, tüketim tahmini ve sipariş kuralları Bölüm 26'da genişletilmiştir; grup ve hayvan bazlı rasyon seçimi Bölüm 25.4–25.5'tedir.

- Yem tanımı: yem adı, **yem grubu** (Süt yemi, Besi yemi, Buzağı yemi, Diğer/kaba yem), **çuval ağırlığı** (varsayılan 50 kg, yem bazında değiştirilebilir), minimum stok, tedarikçi.

- Her girişte (alım, tüketim, fire, düzeltme, iade) birim seçici bulunur: **Çuval \| Kg**. Çuval seçilirse kg karşılığı anında gösterilir (ör. "8 çuval = 400 kg"). Yarım çuval gibi kesirli değerler kabul edilir.

- Stok listesinde her yem için mevcut miktar iki birimle birlikte gösterilir: "24 çuval • 1.200 kg". Kullanıcı varsayılan gösterim birimini seçebilir.

- Çuvalla satılmayan kaba yemler (silaj, saman, yonca) için birim yalnız kg olabilir; isteğe bağlı olarak "balya" gibi özel birim ve kg karşılığı tanımlanabilir.

- Bir yem tanımının çuval ağırlığı değiştirilirse geçmiş kayıtların kg değeri değişmez; değişiklik denetim kaydına alınır.

> **Sürüm 3.39 – uygulamada yapılan (canlı sitede çalışıyor):** **Kaba yem türleri ayrıldı:** Yem ekle / düzenle formundaki "Türü" listesi: Süt yemi, Besi yemi, Buzağı yemi, **Saman** (buğday, arpa…), **Silaj** (mısır, ot…), **Kuru ot / yonca**, Diğer kaba yem, Mineral / katkı, Diğer. Saman ve kuru ot seçilince alış şekli Balya (önerilen balya: saman 20 kg, kuru ot 25 kg), silaj seçilince Dökme (kg) gelir; kullanıcı değiştirebilir. Eski "Kaba yem" kayıtları "Diğer kaba yem" olarak görünür ve düzenlenebilir; listede olmayan eski bir tür varsa formda korunur. İsteğe bağlı 20261221000001_yem_turleri.sql, adında saman/silaj/yonca/kuru ot geçen eski "Kaba yem" kayıtlarını yeni türe taşır; stok, alım, rasyon ve tüketim kayıtları değişmez.
>
> **Sürüm 3.40 – uygulamada yapılan (canlı sitede çalışıyor):** **Yem sayfası iyileştirmeleri** (dışarıdan gelen kullanıcı yorumları üzerine): **(1) En az stok uyarısı:** yemde "En az stok" girilmişse, stok bunun altına düşünce sayfanın üstünde "En az stoğun altında" uyarısı, stok satırında eksik miktarı gösteren kırmızı çubuk ve ayrıntıda uyarı çıkar; Görevler / hatırlatmalarda (yalnız yönetici) "en az stoğun altında – sipariş verin" hatırlatması oluşur (kritik/acil sipariş hatırlatması varsa ikincisi çıkmaz). **(2) Rasyon toplamları:** her grupta baş başı kg, "Günde X kg", baş başı ve grup günlük maliyeti (₺, personele gizli), kesif/kaba oranı; kartın altında günlük toplam yem, günlük maliyet ve 30 günlük maliyet. **(3) Rasyon görünümü (kişisel):** Otomatik (telefonda kutular, geniş ekranda tablo), Kutular, Tablo. Seçim, yem sayfasındaki rasyon kartının sağ üstündeki düğmeden veya Ayarlar \\ Görünüm ve tema \\ "Rasyon (yem sayfası)" bölümünden yapılır; varsayılan Otomatik. (Kısa süre Gelişmiş ayarlarda aç/kapa anahtarı olarak denendi; işletme sahibi anlaşılmaz bulduğu için Sürüm 3.41'de geri alındı.) Seçim kullanıcıya özeldir ve hesaba kaydedilir (user_preferences.gorunum, Sürüm 3.38). **(4) Yem hareketleri:** Tümü / Alım / Tüketim / Sayım / Fire-iade süzgeci, yem ve dönem (7 / 30 / 90 gün / tümü) seçimi; günlük tüketim tek satırda toplanır, dokununca o günün yem yem dökümü açılır; tek kayıtlarda "ayrıntı" ile yem, miktar, torba fiyatı, toplam, nereden, neden/not ve giriş anı görünür; "Daha fazla göster". **(5) Sayım nedeni:** stok sayımında fark (kg ve %) gösterilir, neden seçilir (Nem / kuruma, Fire / bozulma, Ölçüm hatası, Hayvan tüketimi, Diğer) ve not eklenir; hareket listesinde görünür. **(6) Başka yerden alım:** tedarikçi / bayi adı (önceki adlar öneri olarak çıkar), fiş / fatura numarası ve balya birimi (balya sayısı × balya kg) girilebilir. Yeni SQL gerekmez: mevcut stock_movements tedarikci ve aciklama alanları kullanılır. Henüz yapılmayanlar: stok değişim grafiği, KM / enerji hesabı, ton / m³ birimleri. (Güncelleme, Sürüm 4.54: KM / enerji hesabı Sürüm 3.68'de yapıldı.)

## 13.2 Yem stok yönetimi

- Yem adı/türü, grubu, mevcut miktar (çuval ve kg), günlük tüketim, minimum stok, ortalama alış fiyatı (kg ve çuval başına) ve tedarikçi.

- Stok hareketleri: alım, tüketim, fire, düzeltme, iade.

- Kooperatiften yem alımı otomatik stok artışı ve cari borç kaydı oluştursun.

- Günlük tüketim iki yolla girilebilsin: (a) aktif rasyondan otomatik, (b) elle "Yem Gir" ile grup ve miktar seçerek.

- Kalan gün hesabı: kullanılabilir stok / tahmini günlük tüketim.

- Stok eksiye düşmeden önce uyarı verilsin; yetkili düzeltmesi denetim kaydına alınsın.

> **Sürüm 3.41 – uygulamada yapılan (canlı sitede çalışıyor):** **Rasyon görünümü seçimi eski yerine döndü** (işletme sahibinin isteği): Gelişmiş ayarlardaki "Görünümü kendim seçeyim" anahtarı kaldırıldı. Rasyon kartının sağ üstündeki görünüm düğmesi her zaman görünür; seçim ayrıca Ayarlar \\gt; Görünüm ve tema içinde yapılabilir. Seçim kişiye özeldir.

## 13.3 Rasyon planlayıcı

Gruplar: sağmal (gerekirse süt verim grubuna göre), kuru, besi (tosun), düve, dana ve buzağı.

- Yem bileşenleri: yonca, silaj, saman, kesif yem (süt/besi/buzağı yemi), vitamin-mineral ve işletmenin tanımlayacağı diğer yemler.

- Her grup için kg/baş/gün miktarı girilebilsin.

- Hayvan sayısı ve rasyon miktarından günlük/aylık grup tüketimi hesaplansın.

- Hayvan başı günlük maliyet, grup maliyeti, aylık yem maliyeti ve litre süt başına yem maliyeti gösterilsin.

- Aktif rasyonun stok tüketimi günlük hareket olarak oluşturulsun; aynı gün için mükerrer tüketim oluşmasın.

- Rasyon değişiklikleri tarihçeli olsun; geçmiş dönem maliyetleri eski rasyonla hesaplanabilsin.

Ekranda görünür uyarı: "Bu değerler örnektir; gerçek rasyon için veteriner veya zootekni/kooperatif teknik personeline danışın." Yazılım örnek rasyonları besleme tavsiyesi olarak sunmamalıdır.

> **Sürüm 4.50 – uygulamada yapılan (canlı sitede çalışıyor):** **Eldeki yemlerle rasyon önerisi ve "Önerilen rasyonu kullan"** (işletme sahibi: "grup bazlı yapanlarda inek, düve, tosun, buzağı için rasyon belirlenebilsin, enerji miktarlarını hesaplasın, eldeki yem, saman vs. ile en uygun rasyonu önersin, önerileni kullan desin"). **Prompt uyumu:** grup rasyonu, enerji/protein/kuru madde hesabı ve en ucuz dengeli rasyon (Sürüm 3.69) altı grubun hepsinde zaten vardı; eksik olan bulunabilirlik, stoktaki yemle sınırlama, fiyatı girilmemiş yem ve tek dokunuşla kaydetmeydi – bunlar eklendi, mevcut kurallar değişmedi. (1) **Yem sayfası › Rasyon kartı:** üstte "Eldeki yemlerle rasyon öner" düğmesi (sahip/yönetici, en az bir yem tanımlıyken). Açılan "Rasyon önerisi" ekranında "Hangi grup için?" seçimi (Sağmal İnek, Kuru İnek, Düve, Besi/Tosun, Dana, Buzağı; baş sayısı ve "rasyon yok" işaretiyle); ilk açılışta hayvanı olup rasyonu olmayan ilk grup seçilir. (2) **Hesap:** kuru madde, enerji (NEL), protein ve kaba yem payını karşılayan en düşük maliyetli rasyon; sağmalda hedef süt (son 7 gün ortalaması) değiştirilebilir. Enerji/protein/KM satırı, baş başına günlük maliyet, grubun günlük toplam yemi, şu anki rasyona göre tasarruf gösterilir. (3) **Eldeki yem:** "Yalnız stokta olan yemler" anahtarı (stok varsa varsayılan açık): yalnız deposunda olan yem, saman, silaj… kullanılır; kapatılınca listedeki stoksuz yemler de katılır (alınması gerekir). Her önerilen yemin yanında "stok ~N gün" (7 günden azsa kırmızı) veya "stokta yok" yazar. (4) **Fiyatı girilmemiş yem** artık dışarıda kalmaz: aynı türdeki (kaba/kesif) yemlerin ortanca fiyatı, hiç yoksa yaklaşık değer (kaba 4 ₺, kesif 14 ₺, diğer 8 ₺/kg) varsayılır; maliyet "(yaklaşık)" yazılır ve hangi yemin tahmini olduğu söylenir. (5) **"Önerilen rasyonu kullan"** öneriyi doğrudan o grubun rasyonu olarak kaydeder (bugünden geçerli, geçmiş tüketim değişmez); **"Düzenleyerek kullan"** rasyon formunu öneriyle dolu açar. Aynı öneri rasyon formunun içinden de açılır ("Eldeki yemlerle rasyon öner"; orada da "Önerilen rasyonu kullan" vardır). (6) **Görünüm (sahibin isteği: "iyileştir sonra al"):** sonucun başında özet şerit ("İhtiyacı karşılıyor" / "Kontrol edin", yem sayısı, baş başına günlük maliyet, sürüde günlük tasarruf); her yemin yanında tür işareti (yeşil nokta kaba yem, turuncu nokta kesif yem – grup kartındaki kesif/kaba çubuğuyla aynı renkler); teknik kısaltmalar (KM, MJ, HP) yerine "İhtiyaç kontrolü": Doyurma (kuru madde), Enerji, Protein, Kaba yem satırları, her birinde ihtiyacın ne kadarının karşılandığını gösteren çubuk ve Yeterli/Az/Fazla; sayısal değer küçük yazıyla altta; sağmalda "Bu rasyon yaklaşık N L süte yeter". Öneri penceresinde iç başlık tekrarı kaldırıldı, açıklama tek cümleye indi. (7) **Stok kuralı:** "Yalnız stokta olan yemler" açıkken her yem, stoğu grubun baş sayısıyla en az 7 gün yetecek miktarı aşmayacak şekilde kullanılır (yarın bitecek yem önerilmez); bu sınırla dengeli rasyon kurulamazsa sınırsız hesaplanır ve "her yem en az 7 gün yetecek şekilde kurulamadı" uyarısı çıkar. Henüz yok: hayvana özel rasyon formunda (Sürüm 4.49) öneri; Ca/P/NDF kısıtları (8i, 4. grup) – ikisi de yapıldı: hayvan formunda öneri 4.53, Ca/P/NDF 4.57. **Etkilenen ve kontrol edilenler:** Yem sayfası (rasyon kartı, rasyon formu, enerji hesabı penceresi), rasyon hesabı çekirdeği (eski davranış seçenek verilmezse aynı), bilgi bankası metni, örnek veri. Testler: vitest (yeni rasyonOptim testleri), e2e yem.js ve yeni rasyon450.js. (Güncelleme, Sürüm 4.54: hayvana özel rasyon formunda öneri Sürüm 4.53'te yapıldı, Bölüm 25.4.)

## 13.4 Yem grafiği

Yem ekranında ana paneldeki Yem grafiğinin (Bölüm 6.1) büyük hâli yer alsın: Aylık/Yıllık seçici, yem grubuna göre seriler, kg/çuval birim seçici. Altında yem türüne göre tüketim ve maliyet listesi bulunsun.

> **Sürüm 3.8 – uygulamada yapılan (canlı sitede çalışıyor):** Yem modülü (alt menü \> Diğer \> Yem) uygulandı:

- **Stok listesi**: her yem kartı için kg stok, tahmini bitiş günü ve renkli uyarı (yeterli / azalıyor / kritik), en düşük stok (min_stok_kg) ayarı.

- **Yem alımı**: tedarikçi, torba adedi, torba kg'ı ve torba fiyatı (veya kg fiyatı), tarih, açıklama. Tedarikçi **Kooperatif** ise tutar kooperatif carisine otomatik **borç** olarak işlenir; alım iptal edilince cari kaydı da otomatik iptal olur.

- **Sayım**: gerçek stok girilir, fark sayım düzeltmesi olarak kaydedilir.

- **Rasyon**: gruplara (sağmal, kuru, düve, tosun, dana, buzağı) kg/baş/gün; grup hayvan sayıları otomatik hesaplanır. Yalnız yönetici/sahip kaydeder.

- **Günlük tüketim** her açılışta veritabanında otomatik hesaplanır: rasyon × o günkü grup hayvan sayısı, düne kadar, en fazla 90 gün geriye; tüketim kayıtları elle iptal edilemez.

- Ortalama kg fiyatı son alımdan, yoksa fiyat listesinden alınır. (20261205000001_yem.sql)

# 14. GÖREV VE HATIRLATMA SİSTEMİ

**İlgili bölümler:** 18, 12, 15, 26 (bkz. Konu haritası).

- Aşı, ilaç, tohumlama, gebelik kontrolü, doğum, kuruya çıkarma, yem siparişi ve kooperatif ödeme hatırlatmaları otomatik görev olarak oluşsun.

- Elle görev: başlık, açıklama, sorumlu kullanıcı, başlangıç/son tarih, öncelik ve tekrar sıklığı.

- Görev tamamlanınca kim tarafından ve ne zaman tamamlandığı kaydedilsin.

- Tekrarlayan görevlerde sonraki görev otomatik oluşturulsun.

- Görevler bugün, bu hafta, geciken ve tamamlanan filtreleriyle listelensin.

Aşama 1'de üreme ve sağlık hatırlatmaları kendi modüllerinde ve ana panel uyarılarında çalışır. Bu bölümdeki genel görev ekranı, elle görev ve sorumlu atama Aşama 2'de eklenir; o zaman mevcut hatırlatmalar görev listesine de bağlanır.

> **Sürüm 3.15 – uygulamada yapılan (canlı sitede çalışıyor):** **Görevler (iş atama) uygulandı** – Aşama 2'den öne alındı. İşletme sahibiyle konuşulup **sohbet (mesajlaşma) yerine iş atama** tercih edildi; sohbet ileride görev içi yorum olarak düşünülebilir.

- **Görev verme (yalnız sahip ve yönetici):** Görevler sayfasında "Görev ver": yapılacak iş (hazır öneriler: Buzağıları besle, Ahırı temizle, Yem karıştır, Su teknelerini kontrol et, Sağım makinesini yıka, Altlık değiştir, Veterineri ara, Yem siparişi ver), açıklama, **kime** (bir kişi veya "Herkes – ilk yapan işaretler"), isteğe bağlı **hayvan**, başlangıç tarihi, isteğe bağlı **son tarih**, **öncelik** (Normal/Acil), **tekrar** (Bir kez / Her gün / Her hafta / Her ay).

- **Tamamlama:** listede her işin solunda büyük işaret kutusu; dokununca "Yapıldı" olur (alttaki bildirimde "Geri al"). İşe dokununca ayrıntı açılır: açıklama, kime, tarihler, veren, hayvan bağlantısı; isteğe bağlı not yazılarak "Yapıldı". Kimin, ne zaman tamamladığı ve not kaydedilir. Kişiye verilmiş işi yalnız o kişi veya yönetici tamamlayabilir.

- **Geri al:** tamamlayan kişi aynı gün, yönetici her zaman. **İptal:** yalnız yönetici/sahip, isteğe bağlı nedenle; görevler silinmez. Bekleyen görev yönetici tarafından düzenlenebilir.

- **Tekrar:** tekrarlayan iş tamamlanınca bir sonraki, bugünden sonraki ilk uygun tarihte kendiliğinden oluşur (bir kez; iki kez "Yapıldı" denmesi ikinci kopya üretmez). Tekrarı durdurmak için görev düzenlenip "Bir kez" yapılır.

- **Liste ve filtreler:** Bugün (başlamış bekleyen işler, gecikenler dahil), Bu hafta (7 gün içinde başlayanlar), Geciken (son tarihi geçmiş), Tamamlanan (son 60 gün); "Benim işlerim / Tüm işler" (personelde varsayılan Benim işlerim). Sıralama: geciken → acil → vadesi yakın. Geciken iş kırmızı "N gün gecikti" ile görünür.

- **Ana sayfa:** "Bugünkü işlerim" kartı – giriş yapan kişiye ve herkese verilmiş bugünkü işlerin ilk 4'ü, doğrudan işaretlenebilir; geciken sayısı kırmızı; "Tümü" ile Görevler sayfası. Diğer menüsünde Görevler açıldı.

- Veritabanı: tasks tablosu, RLS (üyeler görür; yalnız yönetici ekler/düzenler), durum yalnız gorev_tamamla / gorev_geri_al / gorev_iptal fonksiyonlarıyla değişir, denetim kaydı, uye_listesi (görev verirken kişi adları) (20261212000001_gorev.sql).

- **Henüz yapılmayan (bu bölümden):** aşı, ilaç, tohumlama, gebelik kontrolü, doğum, kuruya çıkarma, yem siparişi ve kooperatif ödeme hatırlatmalarının otomatik görev olarak oluşması (aşı, üreme, doğum, kuruya çıkarma ve yem hatırlatmaları Sürüm 3.24'ten itibaren yapıldı; kooperatif ödeme hatırlatması kalan); tamamlarken fotoğraf eki (Bölüm 23); telefona bildirim (Aşama 2, push; Sürüm 4.37'de yapıldı, Bölüm 18).

> **Sürüm 3.16 – uygulamada yapılan (canlı sitede çalışıyor):** **Otomatik hatırlatmalar uygulandı** (veritabanı değişikliği gerekmez; her açılışta kayıtlardan yeniden hesaplanır, ilgili kayıt girilince kendiliğinden kalkar).

- **Kurallar:** gebe hayvanda doğuma 14 gün veya daha az kala "Doğuma hazırlık" (3 gün ve altı ya da geçmişse acil); gebe sağmal inekte kuruya çıkarma tarihine 3 gün kala "Kuruya çıkar"; tohumlamanın 18–24. günü "Tekrar kızgınlık kontrolü"; gebelik kontrol gününe 3 gün kala "Gebelik kontrolü" (14 günden fazla gecikirse acil); boş ve sorunlu hayvanda "Veteriner kontrolü"; boş hayvanda beklenen kızgınlık döneminde "Kızgınlık takibi"; sütten kesme yaşına 3 gün kala (kesilmemiş buzağı/dana, 60 gün sonrasına kadar) "Sütten kes"; ilacın süt bekleme süresi bugün veya yarın bitiyorsa "İlaç bekleme süresi bitiyor"; yem stoğu Kritik/Acil seviyedeyse "Yem siparişi ver" (önerilen sipariş miktarıyla; yalnız sahip ve yönetici görür). Süreler Bölüm 15 üreme ayarlarından gelir.

- **Süt düşüşü (Sürüm 4.91):** hayvan bazlı süt takibinde sütü belirgin düşen inek hatırlatmalara girer; kurallar Bölüm 25.2'de. Telefon bildirimi (Bölüm 18) aynı listeyi kullanır.

- **Görünüm:** Görevler sayfasında görev listesinin altında "Otomatik hatırlatmalar" kartı (acil olanlar önce, sonra tarihe göre). Hatırlatmaya dokununca ilgili hayvanın veya Yem sayfası açılır. Sahip/yönetici "Görev ver" ile hatırlatmayı görev formuna taşır (başlık, açıklama, hayvan, son tarih ve öncelik dolu gelir; kişi seçilir). Aynı başlık ve hayvanla bekleyen görev varsa hatırlatma ayrıca gösterilmez.

- **Zil ve ana sayfa:** üst çubuktaki zil simgesinde hatırlatma sayısı görünür, dokununca Görevler açılır. "Bugünkü işlerim" kartında "N otomatik hatırlatma" bağlantısı (acil varsa belirtilir).

- **Henüz yapılmayan:** kooperatif ödeme hatırlatmaları (aşı takvimi ve hatırlatması Sürüm 3.24'te yapıldı), görevi tamamlarken fotoğraf eki, telefona bildirim (push; Sürüm 4.37'de yapıldı, Bölüm 18).

> **Sürüm 3.18 – uygulamada yapılan (canlı sitede çalışıyor):** **İş bitince fotoğraf uygulandı** (Gelişmiş ayarlar → Görev atama → İş bitince fotoğraf: Kapalı / İsteğe bağlı / Zorunlu).

- İsteğe bağlıda görev ayrıntısında "Fotoğraf ekle (isteğe bağlı)" düğmesi çıkar; telefonda kamera veya galeri açılır, fotoğraf önizlenir, "Yapıldı" ile birlikte kaydedilir. Listedeki hızlı işaret kutusu fotoğrafsız tamamlar.

- Zorunluda listedeki işaret kutusu doğrudan tamamlamaz, ayrıntıyı açar; fotoğraf seçilmeden "Yapıldı" düğmesi kapalıdır. Kural veritabanında da denetlenir (gorev_tamamla fotoğrafsız çağrıyı reddeder).

- Fotoğraf yüklenmeden önce küçültülür (en çok ~1280 px, JPEG), herkese kapalı "gorev-foto" alanında \<işletme\>/\<görev\>/ klasörüne konur; yalnız işletme üyeleri görür. Tamamlanan işin ayrıntısında fotoğraf görünür, dokununca büyük açılır; listede "Fotoğraf" işareti çıkar. Geri alınan işte fotoğraf bağlantısı kaldırılır.

- Görev atama kapalıysa Görevler sayfası "Hatırlatmalar" adını alır ve yalnız otomatik hatırlatmaları gösterir; Diğer menüsünde ve ana sayfada da öyle görünür.

> **Sürüm 3.51 – uygulamada yapılan (canlı sitede çalışıyor):** **Çiftçi denemesinden sonraki üç iyileştirme** (işletme sahibinin onayı: "olur bunları da yap"). (1) **Doğum sonrası hatırlatma:** inek doğurduğu gün (acil) ve sonraki 2 gün "Doğum sonrası kontrol" hatırlatması çıkar: ilk 2 saatte ağız sütü, eşin 12–24 saatte atılması, süt humması ve ketozis belirtileri (Bilgi bankası: Doğum sonrası sorunlar); 3. gün kendiliğinden kalkar. (2) **Küpe tak hatırlatması:** geçici numaralı (küpesi takılmamış) buzağı için doğumdan sonra 20 gün içinde küpe takılıp bildirilmesi hatırlatılır, kalan gün yazar; 20 gün geçince acil olur (6 aylığa kadar). Hayvan düzenlenip gerçek küpe numarası yazılınca "Geçici numara" kendiliğinden kapanır ve hatırlatma kalkar. (3) **Toplu tohumlama listesinin sırası:** önce kızgınlık döneminde olan boşlar, sonra diğer boşlar (boş gün çok olan önce), sorunlular, ardından tohumlanmış ve dinlenmedeki hayvanlar; tohumlanmışların rozeti "Tohumlu • N. gün". (4) **Düzeltme:** aynı gün (veya en çok 4 gün içinde) önce kızgınlık sonra tohumlama girilince tohumlama yanlışlıkla "tutmadı" sayılıp hayvan Boş görünüyordu; artık tohumlamadan en az 5 gün sonra görülen kızgınlık "tutmadı" sayılır. (5) **Örnek veride tank ve yem stoğu:** tank sabit 612 L değil, son teslimattan sonra sağılan süttür; uygulama açıkken gün değişince yem stokları rasyon × grup sayısı kadar azalır (gerçek işletmede bunu sunucudaki günlük tüketim işi yapar). Testler: birim hatirlatma.test.ts (+2), ureme.test.ts (+1); tarayıcı hatirlatma.js (5), ureme.js (13), yem.js (21).

# 15. ÜREME, DOĞUM VE BUZAĞI

**İlgili bölümler:** 7, 8, 12, 14 (bkz. Konu haritası).

> Bu modül Aşama 1'dedir. Aşağıdaki gün sayıları varsayılandır ve Ayarlar \> Üreme bölümünden işletme bazında değiştirilebilir. Uygulama veteriner muayenesinin ve tohumlama teknisyeninin değerlendirmesinin yerine geçmez; yalnızca kayıt, hesaplama ve hatırlatma sağlar.

## 15.1 Varsayılan süreler

| **Ayar**                    | **Varsayılan**                              | **Açıklama**                                                                                                                                                                                    |
|-----------------------------|---------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Düve ilk tohumlama yaşı     | 15 ay                                       | Bu yaşa gelen düve "Kızgınlık izlemede" durumuna geçer; ırka göre farklı değer tanımlanabilir                                                                                                   |
| Kızgınlık döngüsü           | 21 gün (pencere 18–24. gün)                 | Bir sonraki kızgınlık = son kızgınlık veya son tohumlama + 21 gün                                                                                                                               |
| Kızgınlık hatırlatması      | Pencere açılmadan 1 gün önce                | "Yarından itibaren kızgınlık bekleniyor" uyarısı                                                                                                                                                |
| Gebelik kontrol günü        | 40 gün                                      | Tohumlamadan 40 gün sonra gebelik kontrolü hatırlatması                                                                                                                                         |
| Gebelik süresi              | 283 gün (yaklaşık 9 ay)                     | Tahmini doğum = tohumlama tarihi + 283 gün                                                                                                                                                      |
| Kuruya çıkarma              | Doğumdan 60 gün önce (gebeliğin ~223. günü) | Sağmal ve gebe inekler için; 45–65 gün arasında ayarlanabilir                                                                                                                                   |
| Kuruya çıkarma ön uyarısı   | 7 gün önce                                  | "Kuruya çıkarma yaklaşıyor" uyarısı                                                                                                                                                             |
| Doğuma hazırlık uyarısı     | Doğumdan 14 gün önce                        | Yaklaşan doğum uyarısı                                                                                                                                                                          |
| Doğum sonrası bekleme       | 60 gün                                      | Doğum, ölü doğum veya yavru atmadan sonra kızgınlık izlemeye geçmeden önceki dinlenme süresi. Rahmin toparlanması 30–40 gün sürer; 60 gün yaygın uygulamadır. 40–90 gün arasında ayarlanabilir. |
| Kızgınlık görülmedi uyarısı | Bekleme bittikten 21 gün sonra              | Bu sürede kızgınlık veya tohumlama kaydı yoksa "Kızgınlık görülmeyen inek" uyarısı                                                                                                              |
| Sorunlu hayvan eşiği        | 3 tohumlama                                 | Aynı dönemde 3 tohumlamada gebe kalmayan hayvana "Sorunlu – veterinere göster"                                                                                                                  |

> **Sürüm 3.31 – uygulamada yapılan (canlı sitede çalışıyor):** **Ayarlar \> Üreme süreleri** kartı: ilk tohumlama yaşı (12–24 ay), kızgınlık döngüsü (18–24 gün), gebelik kontrolü (28–60 gün), gebelik süresi (270–295 gün), kuruya çıkarma (doğumdan 45–65 gün önce), doğum sonrası dinlenme (40–90 gün), buzağı sütten kesme (42–90 gün) ve sorunlu sayılma eşiği (2–5 tutmayan tohumlama). Kartta her sürenin yanında önerilen değer yazar; farklı olanlar sayılır; "Önerilen değerlere dön" düğmesi vardır. Yalnız sahip ve yönetici değiştirir; aralık dışı değer kaydedilmez. Süreler işletmenin ayar kaydında (farm_settings.ureme) tutulur, işlem geçmişine yazılır ve kaydedilince bütün hayvanların üreme durumu, hatırlatmalar, tahmini doğum/kuruya çıkarma tarihleri ve buzağı sütten kesme çubuğu (hedef = ayar, azaltma hedeften 10 gün önce, gecikme 14 gün sonra) yeni sürelerle hesaplanır. Kayıtlı olaylar değişmez. Yeni veritabanı dosyası gerekmez (sütun temel şemada vardı). Kızgınlık/kuruya çıkarma ön uyarısı ve doğuma hazırlık uyarısı gün sayıları şimdilik sabittir.

## 15.2 Üreme durumları ve geçişler

Dişi hayvanın (düve ve inek) üreme durumu her zaman aşağıdakilerden biridir. Geçişler kayıtlarla otomatik olur; elle değiştirilmez.

| **Durum**                    | **Ne zaman**                          | **Ekranda görünen**                                    | **Sonraki durum**                      |
|------------------------------|---------------------------------------|--------------------------------------------------------|----------------------------------------|
| **Genç**                     | Düve tohumlama yaşına gelmedi         | Yaş                                                    | Yaşa gelince Kızgınlık izlemede        |
| **Dinlenmede**               | Doğumdan sonraki 60 gün               | "Dinlenmede • 12 gün kaldı"                            | Süre dolunca Kızgınlık izlemede        |
| **Kızgınlık izlemede (Boş)** | Tohumlamaya hazır, gebe değil         | "Boş • 87 gün" ve varsa "Kızgınlık bekleniyor • 2 gün" | Tohumlama kaydıyla Tohumlandı          |
| **Tohumlandı**               | Tohumlama yapıldı, kontrol bekleniyor | "Tohumlandı • kontrol 12 gün sonra"                    | Kontrolde Gebe veya Kızgınlık izlemede |
| **Gebe**                     | Kontrol olumlu                        | "Gebe • 245. gün" ve süre çubuğu                       | Doğum, yavru atma veya ölüm kaydıyla   |

Pasta grafiğinde (Bölüm 7.5) Genç ve Dinlenmede hayvanlar "Boş" dilimine dahil edilmez; grafiğin altında ayrıca sayıları yazılır.

## 15.3 Kızgınlık takibi

- **Kızgınlık kaydı:** hayvan, tarih ve saat (varsayılan şimdi), gözlenen belirtiler (çoklu çip: diğer hayvanların binmesine izin verme, diğerlerine binme, berrak akıntı, huzursuzluk, böğürme, süt düşüşü, diğer), not. Kayıt kaynağı: gözlem veya ileride sensör/tasma.

- Kayıttan sonra ekranda **"Tohumlama gir"** butonu çıkar; tohumlama aynı akışta 1 dokunuşla başlatılabilir.

- **Beklenen kızgınlık:** son kızgınlık veya son tohumlama tarihine 21 gün eklenerek hesaplanır; 18–24. günler pencere olarak gösterilir. Kayıt yoksa ve hayvan Kızgınlık izlemede ise, izlemeye başladığı günden itibaren her 21 günde bir hatırlatma yapılır.

- **Kızgınlık izleme listesi:** Üreme ekranında "Bugün izlenecekler" başlığıyla, penceresi açık olan hayvanlar (fotoğraf, küpe no, pencerenin kaçıncı günü).

- **Tohumlamadan sonra tekrar kızgınlık:** Tohumlanan hayvan için 18–24. günlerde "Tekrar kızgınlık kontrolü – kızgınlık görürseniz tohumlama tutmamış olabilir" uyarısı. Bu pencerede kızgınlık kaydı girilirse sistem "Önceki tohumlama tutmamış olabilir. Hayvanı yeniden tohumlamak ister misiniz?" diye sorar; tohumlama girilirse önceki tohumlama "tutmadı (kızgınlık)" olarak işaretlenir.

- **"Gebe değil" sonucu:** Gebelik kontrolü olumsuzsa hayvan Kızgınlık izlemede durumuna döner. Bir sonraki beklenen kızgınlık penceresi son tohumlama tarihinden 21'er gün sayılarak hesaplanır (ör. 40. gündeki kontrolden sonra 42. gün civarı) ve hemen hatırlatılır. Sabit 40 gün beklenmez.

- **Toplu kızgınlık kaydı:** aynı gün birden fazla hayvanda kızgınlık görülürse çoklu seçimle tek seferde girilebilir.

## 15.4 Tohumlama kaydı

- Tarih ve saat (varsayılan şimdi).

- **Yöntem:** Suni tohumlama \| Doğal aşım (segment düğmesi).

- **Suni tohumlamada:** boğa adı, sperma kodu, firma (önceden girilenler öneri olarak gelir), uygulayan kişi/teknisyen, maliyet (finansa tek gider kaydı).

- **Doğal aşımda:** işletmedeki erkek hayvanlardan küpe no ile baba seçilir (damızlık işaretliler önce); işletme dışı boğa ise ad serbest metin girilir.

- Aynı dönemdeki kaçıncı tohumlama olduğu otomatik sayılır ve ekranda gösterilir ("2. tohumlama").

- Kayıttan sonra: durum Tohumlandı; 18–24. gün tekrar kızgınlık kontrolü ve 40. gün gebelik kontrolü hatırlatmaları kurulur.

- **Sorunlu hayvan:** Aynı dönemde 3. tohumlama da tutmazsa (kontrol olumsuz veya tekrar kızgınlık) hayvana kırmızı "Sorunlu – veterinere göster" rozeti eklenir, ana panelde uyarı çıkar. Rozet, veteriner muayenesi kaydedilince veya hayvan gebe kalınca kalkar.

### Toplu tohumlama ekranı

1.  **Hayvanları seç:** Liste varsayılan olarak "Kızgınlıkta / kızgınlık penceresinde" ve "Tohumlamaya hazır" hayvanlarla açılır. Büyük onay kutulu, fotoğraflı satırlar; üstte "3 hayvan seçildi". Diğer hayvanlar arama ile eklenebilir.

2.  **Ortak bilgiler:** tarih, yöntem, boğa/sperma, uygulayan, birim maliyet. Gerekirse belirli bir hayvan için satıra dokunup farklı boğa seçilebilir.

3.  **Özet ve kaydet:** seçilen hayvanların listesi ve toplam maliyet; "3 tohumlama kaydet". Her hayvan için ayrı tohumlama kaydı ve ayrı hatırlatmalar oluşur.

## 15.5 Gebelik kontrolü

- 40\. günde "Gebelik kontrolü" uyarısı çıkar. Uyarı kartında iki büyük buton: **Gebe** ve **Gebe değil**. İsteğe bağlı: kontrol yöntemi (veteriner muayenesi, ultrason, test), kontrol eden kişi, not.

- Gebe → durum Gebe, gebelik takibi başlar.

- Gebe değil → durum Kızgınlık izlemede, bir sonraki kızgınlık penceresi hatırlatılır (Bölüm 15.3), tohumlama sayacı devam eder.

## 15.6 Gebelik takip ekranı

> Gebelik süreci bir seviye çubuğu olarak gösterilir. Kullanıcı ne kadar sürenin dolduğunu ve ne kadar kaldığını hem ay-gün hem toplam gün olarak görür.

- Kartın üstünde: fotoğraf, küpe no, isim, tohumlama tarihi, baba bilgisi, tahmini doğum tarihi.

- **Seviye çubuğu:** soldan sağa dolan çubuk, toplam süre "≈ 9 ay (283 gün)". Çubuğun altında iki satır:

  - **Dolan:** "8 ay 5 gün (245 gün)"

  - **Kalan:** "1 ay 8 gün (38 gün)"

- Ay ve gün hesabı takvime göre yapılır: dolan süre tohumlama tarihinden bugüne, kalan süre bugünden tahmini doğum tarihine. Toplam gün her zaman parantez içinde yazılır.

- Çubuk üzerinde kilometre taşları işaretli: **40. gün gebelik kontrolü**, **~223. gün kuruya çıkarma**, **269. gün doğuma hazırlık**, **283. gün tahmini doğum**.

- Renkler: normal süreçte yeşil; doğuma 14 günden az kaldığında turuncu; tahmini tarih geçtiğinde kırmızı ve "Doğum 3 gün gecikti" yazısı.

- Gebe hayvanlar listesi tahmini doğum tarihine göre sıralanır; her satırda küçük seviye çubuğu bulunur.

- Gebelik sırasında yapılabilecek kayıtlar: **Kuruya çıkar**, **Yavru attı / gebelik sona erdi** (tarih ve not; hayvan Dinlenmede durumuna geçer ve 60 günlük süre başlar), **Anne öldü** (hayvan çıkış akışına yönlendirilir).

> **Sürüm 3.36 – uygulamada yapılan (canlı sitede çalışıyor):** **Gebelik çubuğu hayvan detayında:** gebe hayvanın sayfasında (Hayvanlar › hayvana dokun) üst bölümde, durum rozetlerinin altında Üreme sayfasındaki seviye çubuğunun aynısı görünür: "Gebelik • tohumlama tarihi • boğa • tahmini doğum" satırı, kilometre taşları işaretli çubuk (gebelik kontrolü, kuruya çıkarma, doğuma hazırlık, tahmini doğum; renkler 15.6'daki gibi) ve altında "Dolan: X ay Y gün (N gün)" / "Kalan: …". Çubuk ve süre yazısı iki ekranda tek ortak bileşenden gelir; Ayarlar › Üreme süreleri değişince ikisi birlikte değişir. Gebe olmayan veya arşivdeki hayvanda gösterilmez.
>
> **Sürüm 3.37 – uygulamada yapılan (canlı sitede çalışıyor):** **Hayvan detayında gebelik çubuğu – 4 görünüm ve açıklama:** çubuğun sağ üstündeki ayar düğmesinden kullanıcı dört görünümden birini seçer; seçim cihazda saklanır (tema gibi), varsayılan "Numaralı noktalar". (1) **Numaralı noktalar:** çubukta 1-2-3-4 yuvarlakları (geçenler yeşil dolu, sıradaki turuncu çerçeveli, geciken kırmızı), altında her işaretin adı, kısa tarihi ve durumu ("gebe çıktı", "yapıldı", "başladı", "24 gün sonra", "X gün gecikti"). (2) **Çizgi ve tarih:** çizgilerin altında kısa ad ve tarih; birbirine yakın yazılar alt sıraya iner. (3) **Renkli dönemler:** çubuk dört döneme ayrılır (kontrole kadar, gebelik/sağımda, kuru dönem, doğuma hazırlık), bugün siyah çizgi; "Şu an: Kuru dönem" ve sıradaki işe kalan gün. (4) **Sıradaki işler:** sade çubuk, altında etiketler (yapılanlar ✓ soluk, sıradaki turuncu). Kuruya çıkarma, inek kuru değilse ve günü geçmişse "gecikti" görünür. Her görünümde "Bunlar ne demek?" bağlantısı dört işaretin açıklamasını açar: gebelik kontrolü (veteriner doğrulaması), kuruya çıkarma (doğumdan ayarlardaki gün kadar önce sağımı kesme; meme yenilenmesi, buzağı gelişimi, sonraki verim; kuru inek rasyonu), doğuma hazırlık (doğuma 14 gün kala doğum bölmesi, hazırlık rasyonu, sık gözlem), tahmini doğum. Süreler Ayarlar › Üreme süreleri'nden gelir. Üreme sayfasındaki listede kısa çubuk aynen kalır. Henüz yapılmayan: seçimin kullanıcı hesabına (başka cihazlara) taşınması. (Güncelleme, Sürüm 4.54: Sürüm 3.38'de yapıldı.)

## 15.7 Kuruya çıkarma

- Sağmal ve gebe inekte tahmini doğumdan 60 gün önceki tarih (gebeliğin yaklaşık 223. günü, ≈7,5. ay) "Kuruya çıkarma tarihi" olarak hesaplanır.

- 7 gün önce "Kuruya çıkarma yaklaşıyor", günü gelince "Bugün kuruya çıkar" uyarısı. Uyarı kartında **"Kuruya çıkardım"** butonu.

- Kayıt yapılınca inek Kuru laktasyon durumuna geçer; Süt ekranındaki sağmal sayısından düşer. Doğumla tekrar Sağmal olur.

- Gün sayısı Ayarlar'dan 45–65 gün arasında değiştirilebilir; ilk doğumunu yapacak düvelerde uyarı oluşmaz (sağılmadıkları için).

- Kuruya çıkarma sırasında yapılan ilaç uygulamaları (veteriner önerirse) sağlık modülünden girilir; bekleme süreleri normal şekilde izlenir.

## 15.8 Doğum kaydı

Tahmini doğum günü gelince "Doğum zamanı" uyarısı çıkar ve doğum kaydedilene kadar her gün tekrarlar. Uyarıdan veya hayvan kartından doğum ekranı açılır ve sonuç seçilir:

| **Seçenek**                | **Kayıt**                                                                                                     | **Anneye etkisi**                                                      |
|----------------------------|---------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------|
| **Doğum yaptı**            | Doğum tarihi, doğum notu (kolay / güç / müdahale), yavru bilgileri                                            | Düveyse İnek kategorisine; laktasyon Sağmal; üreme Dinlenmede (60 gün) |
| **Ölü doğum / yavru öldü** | Doğum tarihi, yavru cinsiyeti (biliniyorsa), not; yavru kısa kayıt olarak "öldü" durumunda arşive eklenebilir | Doğum yaptı ile aynı                                                   |
| **Anne öldü**              | Hayvan çıkış akışı (Ölüm) açılır; yavru kurtarıldıysa yavru eklenebilir                                       | Anne arşive alınır                                                     |
| **Henüz doğmadı**          | Uyarı 1, 2 veya 3 gün ertelenir (üç büyük buton)                                                              | Gebe kalır; çubuk kırmızı, "X gün gecikti"                             |

### Yavru ekleme

- Doğum ekranında ilk yavru formu açık gelir; **"+ Yavru ekle"** butonuyla ikiz veya üçüz için yeni form açılır.

- Her yavru için: **cinsiyet** (Dişi \| Erkek), **ırk** (Simental, Holstein, Montofon, Jersey, Yerli Kara, Melez, Diğer), canlı/ölü, isim, doğum ağırlığı ve fotoğraf (son üçü isteğe bağlı).

- **Küpe numarası:** yeni doğan buzağının küpesi genelde henüz yoktur. Alan boş bırakılabilir; sistem "GEÇİCİ-0012" gibi geçici numara verir. Geçici numaralı hayvanlar listede turuncu "Küpe eksik" rozetiyle görünür.

- Irk varsayılan olarak anne ve baba ırkından önerilir (ikisi aynıysa o ırk, farklıysa "Melez").

- Kaydedilince yavru Buzağı kategorisinde listeye eklenir; anne bağlantısı ve tohumlama kaydındaki baba bilgisi otomatik kurulur; soy ağacında hemen görünür; sütten kesme takibi başlar (Bölüm 15.9).

> **Sürüm 3.30 – uygulamada yapılan (canlı sitede çalışıyor):** **Doğum ekranı.** Hayvan sayfasındaki **Doğum** düğmesinden (gebe veya tohumlanmış inek/düvede), Üreme sayfasındaki "Doğum kaydet" düğmesinden, doğum hatırlatmasından ve Üreme kaydında "Doğum" seçilince açılır.

- Üstte beklenen doğum tarihi, kalan veya geciken gün (gecikme kırmızı), tohumlama kaydındaki baba ve varsa erteleme bilgisi. Dört büyük seçenek: **Doğum yaptı**, **Ölü doğum**, **Anne öldü**, **Henüz doğmadı** (yalnız gebe hayvanda).

- **Doğum yaptı / Ölü doğum:** doğum tarihi, doğum nasıl geçti (Kolay / Güç / Müdahale), yavru kartları. Her yavruda cinsiyet, durum (Canlı / Ölü), ırk, küpe no, isim ve doğum ağırlığı (kg). "Ölü doğum" seçilince yavrular ölü olarak gelir; ölü yavru için "Kayda ekle" açıksa yavru arşive "Öldü" (neden: Ölü doğum) olarak eklenir ve soy ağacında kırmızı çerçeveyle görünür. **"+ Yavru ekle (ikiz / üçüz)"** ile en fazla 4 yavru.

- Irk önerisi: babanın (işletmedeki boğa) ırkı annenin ırkıyla aynıysa o ırk, farklıysa Melez; baba işletme dışıysa annenin ırkı. Küpe boş bırakılırsa benzersiz geçici numara verilir (GEÇİCİ-\<annenin son 4 hanesi\>-\<sıra\>) ve yavru "Küpe eksik" rozetiyle görünür. Doğum ağırlığı yavrunun notuna yazılır.

- Kaydedince: annenin üreme kaydına doğum olayı eklenir (not: zorluk, "İkiz: dişi canlı, erkek ölü" özeti ve kullanıcı notu; tüm yavrular ölüyse sonuç "ölü doğum"); anne Sağmal olur, 60 gün dinlenmeye geçer, düveyse İnek olur; canlı yavrular Buzağı olarak anne bağlantısıyla eklenir; baba annenin gebe olduğu tohumlamadaki boğadan kurulur (işletmedeyse o hayvana, değilse adıyla).

- **Anne öldü:** anne arşive "Öldü" alınır (neden varsayılan "Doğumda öldü", değiştirilebilir); "Yavru kurtarıldı" açılırsa yavrular eklenir ve doğum olayı da kaydedilir.

- **Henüz doğmadı:** "1 gün / 2 gün / 3 gün ertele" büyük düğmeleri. Hayvan gebe kalır; doğum hatırlatması o güne kadar susar, sonra yeniden çıkar; Üreme sayfasında "henüz doğmadı, … tarihine ertelendi" yazar; gecikme kırmızı görünür. Erteleme üreme geçmişinde "Doğum ertelendi • N gün" olarak görünür.

- **Denetimler:** doğum tarihi ileri olamaz; annenin yaşına göre çok erken olamaz; annenin son doğumundan 200 günden kısa süre sonra doğum kaydedilemez; iki yavruya aynı küpe verilemez; kayıtlı küpe kullanılamaz; doğum ağırlığı 0–90 kg.

- **Veritabanı:** 20261218000001_dogum.sql – üreme olaylarına "dogum_erteleme" eklenir (yalnız erteleme için gerekir; dosya çalışmadan erteleme "SQL eki gerekli" der, diğer doğum seçenekleri çalışır).

- **Henüz yapılmayanlar:** yavru fotoğrafı doğum ekranında değil, yavrunun sayfasından eklenir; doğum ağırlığı ayrı bir tartım kaydı olarak değil not olarak tutulur (tartım modülü Sürüm 3.57'de geldi; doğum ağırlığının tartım kaydına da yazılması henüz yok); yavru atma (düşük) ayrı ekranı yoktur, Üreme kaydından girilir.

## 15.9 Buzağı sütten kesme ve küpe takibi

> Literatürde sütten kesme kararının yaştan çok buzağının katı yem (buzağı başlangıç yemi) tüketimine göre verilmesi önerilir: buzağı en az 6 haftalık olmalı ve 3 gün üst üste günde yaklaşık 1 kg başlangıç yemi yiyor olmalıdır. Uygulama bu ölçütleri hatırlatır; kararı kullanıcı verir.

| **Ayar**              | **Varsayılan**                           | **Açıklama**                                                                                       |
|-----------------------|------------------------------------------|----------------------------------------------------------------------------------------------------|
| Besleme şekli         | Kova/biberonla süt                       | Alternatif: anasının altında emerek (etçi işletmeler); bu durumda süreler ayrıca ayarlanır         |
| En erken sütten kesme | 42\. gün (6 hafta)                       | Bu günden önce sütten kesme kaydında uyarı verilir                                                 |
| Hedef sütten kesme    | 56\. gün (8 hafta)                       | "Sütten kesme zamanı" uyarısı                                                                      |
| Süt azaltmaya başlama | Hedeften 10 gün önce (46. gün)           | "Sütü azaltmaya başla" uyarısı; kademeli azaltma 7–14 gün                                          |
| Geç kalma uyarısı     | 70\. gün (10 hafta)                      | Hâlâ sütten kesilmemiş buzağılar için                                                              |
| Yem ölçütü            | 3 gün üst üste ≥ 1 kg/gün başlangıç yemi | İsteğe bağlı günlük buzağı yemi kaydı girilirse ölçüt sağlanınca "Sütten kesilebilir" rozeti çıkar |

- **Buzağı kartında süre çubuğu:** "Doğumdan 38 gün • Hedef sütten kesmeye 18 gün". Kilometre taşları: 42. gün en erken, 46. gün azaltmaya başla, 56. gün hedef.

- **Sütten kesme kaydı:** tarih, isteğe bağlı ağırlık ve not. Kayıtla buzağının süt payı sona erer: günlük süt girişinde "Buzağıya verilen" alanında artık bu buzağı sayılmaz ve buzağıya giden süt önerisi buna göre azalır.

- **Küpe numarası adımı:** Sütten kesme kaydı açıldığında hayvanın küpe numarası geçiciyse formun en üstünde "Küpe numarası eklenecek" alanı çıkar ve doldurulması istenir. Kullanıcı "Sonra" diyebilir; bu durumda "Küpe eksik" uyarısı devam eder.

- **Yasal küpeleme süresi:** Küpe eksik uyarısı ayrıca doğumdan itibaren ayarlanabilir bir sürede (varsayılan 20 gün) verilir. Bu süre mevzuata bağlıdır; işletme yürürlükteki süreyi il/ilçe tarım müdürlüğünden teyit edip Ayarlar'a girmelidir.

- Üreme ekranında "Buzağılar" sekmesi: doğum tarihine göre sıralı liste, her satırda gün sayısı, sütten kesme durumu ve küpe durumu.

> **Sürüm 3.25 – uygulamada yapılan (canlı sitede çalışıyor):** **Üreme ve doğum sayfası** (Diğer \> Üreme ve doğum, adres /ureme). Yeni veritabanı dosyası gerekmez (mevcut breeding_events tablosu kullanılır).

- **Özet sayılar:** gebe, tohumlandı, boş, dinlenmede, genç düve, buzağı; dokununca ilgili sekme açılır. Sekmeler: **Bugün**, **Gebeler**, **Boş / tohum**, **Buzağılar**.

- **Bugün:** gebelik kontrolü zamanı gelenler (her satırda **Gebe** / **Gebe değil** düğmesi, tek dokunuşla kayıt; "Gebe değil" hayvanı boşa döndürür), bugün kızgınlık izlenecekler (penceresi açık boşlar ve tohumlamanın 18–24. günündekiler; **Gördüm** ve **Tohumla** düğmeleri), veterinere gösterilecek sorunlu hayvanlar, doğumu yaklaşanlar (14 gün; **Doğum kaydet** hayvanın sayfasında doğum formunu açar), kuruya çıkarılacaklar (7 gün; **Kuruya çıkardım**), buzağı işleri (sütü azalt, sütten kesme zamanı, küpe eksik).

- **Toplu kızgınlık / toplu tohumlama formu:** tarih, kızgınlıkta belirti çipleri (binmeye izin verme, diğerlerine binme, berrak akıntı, huzursuzluk, böğürme, süt düşüşü); tohumlamada yöntem (suni / doğal), boğa-sperma (önceki boğalar ve işletmedeki tosunlar öneri), uygulayan. Hayvan seçicide hızlı seçim "Kızgınlık döneminde", "Tüm boşlar"; her satırda "2. tohumlama" gibi sayaç, gebe hayvanlar listede yok. Kızgınlık kaydedilince form aynı hayvanlarla tohumlamaya geçer ("Tohumlamadım, kapat" da var). Her hayvana ayrı olay yazılır.

- **Gebeler:** tahmini doğuma göre sıralı; her satırda seviye çubuğu (40. gün kontrol, ~223. gün kuruya çıkarma, 269. gün doğuma hazırlık, 283. gün doğum işaretli), **Dolan: 8 ay 5 gün (245 gün)**, **Kalan: 1 ay 8 gün (38 gün)**; doğuma 14 günden az kalınca turuncu, geçince kırmızı "Doğum X gün gecikti".

- **Boş / tohum:** boşlar (kaç gündür boş, tutmayan tohumlama sayısı, kızgınlık dönemi / sorunlu / uzun boş rozeti, "Toplu tohumla"), tohumlananlar (kontrole kalan gün), dinlenmede (kalan gün), genç düveler (tohumlama yaşına kalan gün).

- **Buzağılar:** doğum tarihine göre; gün sayısı, durum (süt içiyor / sütü azalt / sütten kesme zamanı / gecikti / kesildi), küpe eksik rozeti ve 42–46–56. gün işaretli süre çubuğu.

- Deneme modunda örnek hayvanlara olay girildiğinde özet bilgi (son doğum, tohumlamalar) önce olaylara çevrilir; böylece ör. örnek ineğe kayıt girilince inek düveye dönmez.

- Henüz yapılmayanlar (gereksinim duruyor): kızgınlık penceresinde kayıtta "önceki tohumlama tutmamış olabilir" sorusu, yasal küpeleme süresi ayarı.

> **Sürüm 3.47 – uygulamada yapılan (canlı sitede çalışıyor):** **Boğa ile aşımda boğa listeden seçilir** (işletme sahibinin isteği). Tohumlama kaydında yöntem "Boğa (doğal)" seçilince, boğa adı elle yazılmaz: **işletmedeki aktif tosunlar** "Boğa" listesinde (küpe • isim) çıkar ve biri seçilir. Boğa dışarıdan geldiyse listeden **"Diğer (dışarıdan gelen boğa)"** seçilir ve adı/sahibi yazılır (daha önce yazılan adlar öneri olarak çıkar). İşletmede tosun yoksa doğrudan ad yazma alanı açılır. Suni tohumlamada sperma/boğa adı yine yazılır. Yöntem değişince boğa alanı temizlenir. Bu hem tek hayvanın üreme kaydında hem toplu kızgınlık/tohumlama formunda geçerlidir. Seçilen tosun kayda "küpe • isim" olarak yazılır ve **soy ağacında bu tohumlamadan doğan buzağının babası olarak o tosuna bağlanır** (eşleme küpe numarasıyla yapılır). Veritabanı değişikliği gerekmez.
>
> **Sürüm 5.24 – canlıda (25 Aralık 2026; veritabanı değişikliği yok; işletme sahibi beş öneriyi "hepsini yap" diyerek onayladı):** **Önümüzdeki 3 ay:** Diğer menüsünde sayfa. Üstte geçen haftanın sütü; ay ay beklenen doğumlar ve kuruya çıkacaklar (günü geçenler ilk ayda); haftalık yaklaşık günlük süt (son 7 günün tankı, ineğin doğumdan bu yana geçen süresi, kuruya çıkma, doğumdan sonra 5 gün ağız sütü); bugünkü rasyonla 3 ay içinde bitecek yemler. Tohumlanmış ama gebeliği yazılmamış hayvanlar ayrıca söylenir. Süt miktarının tahmin olduğu yazar. Personel de görür; para bilgisi yoktur. Kod: src/domain/ucAy.ts.

# 16. BESİ VE TARTIM

**İlgili bölümler:** 27, 23.2, 28 (bkz. Konu haritası).

- Hayvanın giriş ağırlığı, tarihli tartım kayıtları ve güncel ağırlığı tutulmalı.

- Günlük canlı ağırlık artışı (GCAA), iki tartım arasındaki kilo farkı / geçen gün olarak hesaplanmalı; tarih aralığı ve ölçüm doğruluğu gösterilmeli.

- Hayvan başı yem, veteriner ve diğer masraflar izlenmeli.

- Tahmini satış fiyatı ve tahmini kâr hesaplanmalı; tahmin olduğu açıkça belirtilmeli.

- Satış ve kesim kayıtları Bölüm 7.6'daki çıkış akışını kullanır; satış geliri finans modülüne otomatik, tekil kaynak bağlantısıyla işlenir ve hayvanın geçmişi korunur.

> **Sürüm 3.57 – uygulamada yapılan (canlı sitede çalışıyor):** **Besi ve tartım ekranı yapıldı** (işletme sahibinin isteği; Aşama 2'den öne alındı). Diğer › **Besi**: besideki hayvanlar listesi (amacı "Besi" olanlar ile amacı girilmemiş 6 aydan büyük erkek dana ve tosunlar; damızlık erkek ve süt amaçlılar listede yok), her hayvanda **son ağırlık ve tarihi**, **günlük canlı ağırlık artışı (GCAA, kg/gün)**, 35 günden uzun tartılmayanlarda "N gündür tartılmadı" rozeti, kilo kaybında uyarı rengi. Üstte özet: besideki hayvan sayısı, ortalama günlük artış, toplam canlı ağırlık ve (personele gizli) tahmini toplam değer.
>
> \- **Tartım girişi:** "Tartım gir" ile besideki bütün hayvanlar tek formda (tarih, ölçüm yöntemi, her hayvana kg; boş bırakılan kaydedilmez); hayvan sayfasında "Tartım" düğmesiyle tek hayvan (her hayvan için; ilk tartımla hayvan sayfasında kart çıkar). Ölçüm yöntemi **Kantar** (gerçek tartım) veya **Şerit metre (tahmini)**. Önceki ölçüm ipucu olarak görünür; önceki ölçüme göre günde 3 kg'dan fazla artış veya %15'ten fazla düşüş "ağırlığı kontrol edin" uyarısı verir (kaydı engellemez). Aynı hayvana aynı gün ikinci tartım öncekinin yerine geçer. Ağırlık 5–2000 kg.
>
> \- **Hesap kuralları (Bölüm 28 ile uyumlu):** GCAA yalnız iki **kantar** tartımı arasından hesaplanır: (son kg − önceki kg) / geçen gün; ilk ve son kantar tartımından **ortalama günlük artış** ayrıca gösterilir. Şerit metre ölçümü güncel ağırlık olarak "tahmini" etiketiyle görünür ama GCAA'ya katılmaz; yalnız tek kantar tartımı varsa şeritle birlikte "tahmini" artış gösterilir. Grafikte dolu nokta kantar, boş nokta şerit metredir. Yazılım besleme tavsiyesi vermez.
>
> \- **Tahmini değer ve kâr (personele gizli):** tahmini karkas değeri = canlı ağırlık × **karkas randımanı** (varsayılan %58; sahip/yönetici Besi sayfasında %40–75 arası değiştirir, farm_settings.karkas_randiman) × fiyat listesindeki güncel **dana karkas fiyatı** (UKON). Tahmini kâr = tahmini değer + hayvanın yaşam boyu maliyet/kârlılık neti (alış fiyatı, paylaştırılmış yem, tohumlama, ilaç, hayvana bağlı gelir-gider; Bölüm 11.5). Ekranda formül, randıman ve fiyat yazar; "tahmindir" notu vardır. Genel giderler dağıtılmaz.
>
> \- **Hayvan sayfası:** "Tartım ve kilo artışı" kartı: güncel ağırlık, giriş ağırlığı, son ve ortalama günlük artış, tahmini karkas değeri, ağırlık grafiği ve tartım listesi (sahip/yönetici yanlış tartımı silebilir). Kart besideki hayvanlarda ve tartımı olan her hayvanda görünür.
>
> \- **Veritabanı:** 20261224000001_tartim.sql: weighings tablosu (hayvan + tarih tekil, kg, yöntem tarti/serit, not), RLS (üyeler ekler/düzeltir, sahip/yönetici siler), işlem geçmişi kaydı; farm_settings.karkas_randiman. Dosya çalıştırılmadan Besi sayfası açılır, listeyi gösterir, "SQL eki gerekli" der ve tartım girişi kapalıdır. Deneme modunda besideki örnek hayvanlarda aylık örnek tartımlar vardır.
>
> \- **Henüz yapılmayanlar (gereksinim duruyor):** Raporlar'da grup bazında besi karşılaştırması (hayvan bazında rapor ve kg başı yem maliyeti Sürüm 4.90'da yapıldı), toplu işlemlerde tartımın hayvan grubu seçerek yapılması (Bölüm 29), doğum ağırlığının tartım kaydı olarak yazılması, tahmini satış tarihi (hedef ağırlığa kalan gün). (Grup seçerek toplu tartım ve hedefe kalan gün Sürüm 4.36'da yapıldı.)
>
> **Sürüm 3.58 – uygulamada yapılan (canlı sitede çalışıyor):** Besi ekranı artık Ayarlar › Gelişmiş ayarlar › **Besi takibi** açıkken görünür; varsayılan kapalıdır (Bölüm 25.1).
>
> **Sürüm 4.36 – uygulamada yapılan (canlı sitede çalışıyor):** **Besi: hedef ağırlık, hedefe kalan gün, grup seçerek toplu tartım** (15 Aralık 2026; işletme sahibi "hepsini yap" dedi). (1) **Hedef (kesim) ağırlığı:** Besi özetinde "Hedef ağırlık: 600 kg • hedefe ulaşan N hayvan"; sahip/yönetici "Hedefi değiştir / Hedef gir" ile 50–2000 kg arası yazar veya "Hedefi kaldır" der (farm_settings.besi_hedef_kg; işletme geneli). (2) **Hedefe kalan gün:** her hayvan için son günlük artışla (iki kantar tartımı; yoksa şerit ölçümü katılarak bulunan tahmini artış) hesaplanır: son ölçümden bugüne aynı hızla büyüdüğü varsayılarak bugünkü tahmini ağırlık bulunur, kalan kilo günlük artışa bölünür ve yukarı yuvarlanır. Listede "Hedefe ~60 gün" veya "Hedefe ulaştı" rozeti; hayvan sayfasındaki Tartım kartında "Hedef ağırlık 600 kg – ~60 gün kaldı (13 Şub civarı)". Tek tartımda veya kilo kaybında gün yazılmaz ("ikinci tartımdan sonra hesaplanır"); tahmin yazılmaz. (3) **Toplu tartımda grup:** Tartım gir formunda "Hangi hayvanlar: Hepsi \| Dana \| Tosun \| 30+ gün" (yalnız boş olmayan ve listeyi gerçekten süzen gruplar; 30+ gün = hiç veya 30 günden fazladır tartılmayan). Başka gruba geçince yazılan ağırlıklar silinmez, hepsi birlikte kaydedilir. (4) **Canlı günlük artış:** kantar tartımında, önceki ölçüm de kantarsa her satırda yazarken "Günde +1,25 kg • hedefe ~45 gün" görünür (olağandışı artış uyarısı varken gösterilmez). İşlem geçmişi "Besi hedef ağırlığı: 600 → 650 kg" yazar. **Veritabanı:** 57. dosya 20270125000001_besi_hedef.sql. Ön yüz geriye uyumlu: dosya yoksa hedef boş görünür, kaydetmeye çalışınca dosya adı söylenir. Testler: besi.test (2), e2e besihedef.js (4), besi.js, besisb.js.

# 17. RAPORLAR VE ANALİZ MERKEZİ

**İlgili bölümler:** 29, 28, 11 (bkz. Konu haritası).

- Hayvan envanteri, kategori dağılımı ve çıkış (ölüm/kesim/satış) raporu.

- Günlük/aylık/yıllık süt üretim, kullanım ve teslimat raporu.

- Süt fiyat geçmişi ve kullanım dağılımı.

- Kooperatif cari ekstresi ve mutabakat farkları.

- Aylık/yıllık gelir-gider, nakit akışı ve net işletme sonucu.

- Yem stok, tüketim (çuval ve kg), fire ve rasyon maliyet raporu.

- Hayvan bazlı sağlık, aşı eksikliği ve tedavi raporu.

- Üreme raporu: kızgınlık kayıtları, tohumlama sayısı, gebelik oranı, gebe kalana kadar geçen tohumlama sayısı ve boş gün, sorunlu hayvanlar, doğumlar ve yaklaşan doğumlar.

- Buzağı raporu: doğumlar, sütten kesme yaşları, küpe eksikleri, buzağı kayıpları.

- Hayvan başına kârlılık: en çok ve en az kazandıran hayvanlar, paylaştırma yöntemleriyle birlikte.

- Besi performansı, kilo artışı ve hayvan başı maliyet.

- Süt litre başına yem maliyeti ve toplam işletme gideri.

Raporlarda tarih aralığı, kategori, hayvan ve kullanıcı filtreleri bulunsun. CSV ve Excel dışa aktarma desteklensin. Dışa aktarılan dosyada Türkçe karakterler ve tarih/sayı biçimleri doğru olmalıdır.

> **Sürüm 3.27 – uygulamada yapılan (canlı sitede çalışıyor):** **Raporlar sayfası** (Diğer \> Raporlar, adres /rapor). Yeni veritabanı dosyası gerekmez.

- Üstte rapor seçimi (Süt, Hayvan, Üreme, Sağlık, Cari, Yem) ve tarih aralığı (Bu ay, Geçen ay, Son 3 ay, Bu yıl, Son 12 ay, Tarih seç). Her raporda özet kutuları, tablo ve **CSV indir**.

- **CSV biçimi:** Türkçe Excel'in doğrudan açacağı şekilde UTF-8 (BOM), ";" ayırıcı, ondalık virgül, tarih GG.AA.YYYY; "=" ile başlayan metin formül olarak çalışmasın diye korunur. Dosya adı agrovia\_\<rapor\>\_\<başlangıç\>\_\<bitiş\>.csv.

- **Süt:** 62 günden kısa aralıkta günlük, uzunda aylık; üretim, tanka/satışa, buzağıya, ev/harici, dökülen, ilaçlı, teslim ve kabul kg, teslimat tutarı (personel tutarı görmez); yığılmış sütun grafiği. Kaydı olmayan gün sıfır sayılmaz, "kayıt yok" yazılır ve ortalamaya katılmaz.

- **Hayvan:** aktif sayı, sağmal/kuru, dönemde doğan, satılan/kesilen/ölen; kategori × cinsiyet tablosu; dönemdeki çıkışlar. CSV'de arşiv dahil tüm hayvanlar.

- **Üreme:** dönemdeki kızgınlık, tohumlama (kaç hayvan), gebelik oranı (kontrollerde gebe çıkan oranı), doğum/yavru atma; şu an gebe/boş, gebelik başına tohumlama, ortalama boş gün, sorunlu; 30 gün içinde beklenen doğumlar. CSV: dönemdeki tüm üreme olayları.

- **Sağlık:** yapılan aşı ve tedavi sayısı; her aşı türü için uygun/gecikti/hiç yapılmadı tablosu; dönemdeki aşılar ve tedaviler. CSV: aşı ve tedavi kayıtları.

- **Cari** (yalnız sahip/yönetici): devreden bakiye, dönemde alacak (+) ve borç (−), dönem sonu bakiye, hareket türüne göre toplam. CSV: devreden, hareketler, dönem sonu.

- **Yem:** her yem için dönemde alım, tüketim, fire ve şu anki stok (kg).

- Henüz yapılmayanlar (gereksinim duruyor): hayvan ve kullanıcı filtresi, Finans ekstresinin doğrudan Excel çıktısı. (Buzağı kayıpları 3.77'de, tam buzağı raporu 4.73'te; Excel (.xlsx) çıktısı 3.34'te; nakit akışı 4.78'de; besi performansı 4.90'da; gelir-gider, net sonuç, hayvan başı kârlılık ve litre başına yem/gider 3.33'te yapıldı.)

> **Sürüm 3.77 – uygulamada yapılan (canlı sitede çalışıyor; 12 Aralık 2026'da ayrı daldan canlıya alındı):** **Yeni raporlar ve sıralama.** **İnek başı süt** raporu (Raporlar \> İnek başı): seçilen aralıkta hayvan bazlı ölçümü olan her ineğin ölçülen günü, toplamı, günlük ortalaması, en yüksek günü ve aynı uzunluktaki önceki döneme göre % değişimi; en çoktan aza sıralı, ilk 10 inek grafiği, %10'dan fazla düşüş kırmızı; Excel/CSV. **Buzağı kayıpları** kartı (Raporlar \> Üreme): dönemde işletmede doğan buzağılardan 6 aylık olmadan ölenler, kayıp oranı, ilk 24 saat / 2–30 gün / 31–180 gün dilimleri, ölüm nedenleri, %10 üzeri uyarı. **Hayvanlar listesinde sıralama:** küpe no, isim, yaş (yaşlıdan gence) ve son 7 gün süt ortalaması (çoktan aza; satırda L/gün yazar); seçim oturum boyunca korunur. Ayrıca personel listesinin boş yanıtında Ayarlar sayfasında çıkan hata düzeltildi. Yeni SQL gerekmez.
>
> **Sürüm 3.34 – uygulamada yapılan (canlı sitede çalışıyor):** **Excel (.xlsx) çıktısı:** Raporlar'daki her raporda (süt, hayvan, üreme, sağlık, cari, gelir-gider, kârlılık, yem) "Excel indir" düğmesi; CSV de "CSV" düğmesiyle sürer. Dosya dış kütüphane olmadan uygulamada üretilir: tek sayfa (sayfa adı rapor adı), başlık satırı kalın ve dondurulmuş, sayılar gerçek sayı (ondalıklılar binlik ayraçlı iki haneli), tarihler GG.AA.YYYY biçimli gerçek tarih, Türkçe harfler doğru, "=" ile başlayan metin formül olarak değil metin olarak yazılır, sütun genişlikleri içeriğe göre. Excel, LibreOffice ve Google E-Tablolar açar (LibreOffice ve openpyxl ile denendi). Bu dosyada da Bölüm 17 tablosundaki gelir-gider ve kârlılık raporları (3.33) bulunur.
>
> **Sürüm 4.31 – uygulamada yapılan (canlı sitede çalışıyor):** **Tam rapor: tek PDF ve tek Excel** (15 Aralık 2026; işletme sahibinin isteği: "hayvanlarla ilgili PDF ve Excel raporu, bütün detayları içersin, finans işleri de olsun, isteyen tıklasın alsın"). Raporlar sayfasının en üstünde, tarih aralığı kartının altında **Tam rapor** kartı: "PDF raporu al" ve "Excel raporu al" düğmeleri; seçili tarih aralığını kullanır. Sahip ve ortakta "Finans bilgileri de olsun" kutusu (varsayılan açık); kapatılırsa veya kullanıcı personelse dosyada hiçbir tutar (TL) yer almaz (veterinere, alıcıya veya bankaya verilecek hayvan raporu için). **İçerik:** özet (hayvan sayıları, sağmal/kuru, doğan, satılan/kesilen/ölen, buzağı kaybı; süt üretimi, ortalama, teslim; tohumlama, gebelik oranı, gebe/boş, aşı/tedavi; finans açıksa gelir, gider, net, litre başına gider, kooperatif cari bakiyesi); Hayvanlar (kategori sayımı, **her hayvanın bütün ayrıntıları**: küpe, isim, cinsiyet, doğum tarihi, yaş, ırk, kategori, amaç, durum, süt durumu, üreme durumu, tohumlama sayısı, son tohumlama, boğa/sperma, beklenen doğum, son doğum, sağlık, süt bekleme bitişi, anne, baba, giriş, alış tarihi ve fiyatı, dönem süt ortalaması, son tartım, çıkış tarihi/nedeni/tutarı, not; arşivdekiler dahil, önce sürüdekiler; dönemdeki çıkışlar); Süt (dönem tablosu, hayvan başı süt); Üreme (30 günde beklenen doğumlar, üreme olayları); Sağlık (aşı durumu, aşılar ve tedaviler); Yem; Finans (aylık gelir-gider, kategoriler, bütün gelir-gider kalemleri, kooperatif cari hareketleri, hayvan başı kârlılık). **Excel:** ilk sayfa Özet, sonra her tablo ayrı sayfa (gerçek sayı ve tarih hücreleri). **PDF:** A4 yatay; kapak sayfasında özet, her bölüm yeni sayfada; uzun tablolar sayfalara bölünür ve başlık satırı her sayfada tekrarlanır; üst bilgide işletme adı ve tarih aralığı, altta "Sayfa x / y". PDF'te hayvan tablosu sığması için ana sütunları gösterir (Excel'de hepsi). Türkçe harfler için Roboto yazı tipi gömülür. PDF üreticisi (pdfmake 0.3, açık kaynak) ve yazı tipi yalnız düğmeye basılınca iner (~0,6 MB), uygulamanın açılışını ve internetsiz önbelleği büyütmez; internetsizken ilk PDF denemesinde "PDF hazırlanamadı" uyarısı çıkar, Excel internetsiz de çalışır. Tek tek rapor indirmeleri de aynı tablolardan üretilir (hayvan raporunun Excel/CSV'si artık bütün ayrıntıları içerir; personel için süt tablosunda tutar sütunu yok). Veritabanı değişikliği yok. Testler: raporTablo ve pdfRapor birim testleri (7), e2e tamrapor.js (6; PDF'in yazısı pdftotext ile okunup Türkçe harfler ve bölümler denetlenir).
>
> **Sürüm 4.32 – uygulamada yapılan (canlı sitede çalışıyor):** **Tam rapor: şık PDF tasarımı ve "Tümü" seçenekleri** (15 Aralık 2026; işletme sahibi: "PDF'i biraz süsle, estetik olsun", "seçeneklerden tümünü seçsin; tarihi yine ben seçeyim"). **PDF tasarımı:** kapakta Agrovia logosu, "İŞLETME RAPORU" üst yazısı, büyük işletme adı, dönem ve hazırlanma zamanı, numaralı içindekiler; dört büyük özet kutusu (sürüdeki hayvan, toplam süt, gebe hayvan, net kâr/zarar – finans yoksa yapılan aşı; ilki koyu yeşil); süt üretimi sütun grafiği (aylık veya günlük) ve sürü dağılımı çubuğu (inek, düve, tosun, dana, buzağı); dört özet kartı (sol yeşil şeritli). Sayfa üstünde yeşil-altın ince şerit; her bölüm numaralı yeşil rozetli başlıkla (01 Hayvanlar…) yeni sayfada, kısa açıklamalı; Süt bölümünde süt grafiği, Finans bölümünde aylık gelir-gider grafiği. Tablolar: koyu yeşil başlık satırı (beyaz yazı), açık yeşil şeritli satırlar, tablo adının yanında satır sayısı; toplam/devreden/bakiye satırları kalın ve açık yeşil; durumlar renkli (Gebe yeşil; Kuru, Bekleme, satılan/kesilen turuncu; Tedavide, sorunlu, öldü, gecikti kırmızı); eksi tutarlar kırmızı, Net sütunu kâr yeşil/zarar kırmızı. Sayfa üstünde Agrovia, işletme adı ve dönem; altta "Sayfa x / y". Logo uygulamanın kendi dosyasından çevrilerek gömülür (alınamazsa yazıyla). **"Tümü" seçenekleri:** (1) Tam rapor kartında bölüm düğmeleri: Tümü, Hayvanlar, Süt, Üreme, Sağlık, Yem, Finans (Finans yalnız sahip/ortakta). Varsayılan Tümü; tek bölüme basınca yalnız o seçilir, sonra başkaları eklenip çıkarılır; Tümü hepsini geri seçer; hiçbiri seçili değilse düğmeler kapanır. Finans seçilmezse dosyada hiçbir tutar yer almaz (önceki "Finans bilgileri de olsun" kutusunun yerine). Kapak ve özet her zaman bulunur. (2) Rapor seçiminde (Süt, İnek başı, Hayvan…) en başta **Tümü**: bütün raporlar ekranda alt alta gösterilir. Tarih aralığı her zaman kullanıcının seçtiği aralıktır. Testler: tamrapor.js 8 (bölüm seçimi ve Tümü dahil).
>
> **Sürüm 4.90 – uygulamada yapılan (canlı sitede çalışıyor):** **Besi performansı raporu** (23 Aralık 2026; işletme sahibi sıraya almıştı). Raporlar'da yeni **Besi** seçeneği; yalnız Gelişmiş ayarlardaki "Besi takibi" açıkken görünür, Besi sayfasındaki "Besi raporu" bağlantısıyla da açılır. **Besi performansı:** ölçülen hayvan, ortalama günlük artış, toplam kilo artışı, geride kalan sayısı, 1 kg artışın yemi; aylık grafik ve tablo; hayvanlar en çok kilo alandan aza. **Tartısı eksik olanlar:** nedeniyle (hiç tartılmamış, tek tartım, döneme denk gelen iki tartım yok). **Satılan ve kesilenler:** çıkış ağırlığı (en çok 30 gün önceki kantar tartımı), tutar, canlı kg fiyatı, tahmini net. **Kurallar:** yalnız kantar tartımları sayılır, şerit metre katılmaz; iki tartım arasında her gün eşit kilo alındığı kabul edilir ve yalnız döneme düşen günler alınır (ayların toplamı dönemi tutar); sürü ortalaması toplam kilo ÷ toplam gündür; ortalamanın %70'inin altında kalan veya kilo kaybeden hayvan "geride" yazılır (en az 3 ölçülen hayvan varken; kilo kaybı her zaman). Yem maliyeti kârlılık hesabından (o gün geçerli rasyon × o günkü fiyat), kilo artışıyla aynı günler için alınır; günlerin onda birinden fazlasında rasyon veya fiyat yoksa düşük görünmesin diye yazılmaz. **Yetki:** personel raporu görür, para bilgilerini görmez. Tam rapora (PDF ve Excel) "Besi" bölümü eklendi. Yardıma "Besideki hayvanların kilo artışı" ve "Elime geçen parayı nerede görürüm?" (nakit akışı, 4.78) soruları eklendi. Hesap: src/domain/besiRapor.ts. Yeni veritabanı dosyası gerekmedi. **Henüz yapılmayanlar:** grup bazında karşılaştırma, doğum ağırlığının tartım olarak yazılması (Bölüm 16).
>
> **Sürüm 4.73 – uygulamada yapılan (canlı sitede çalışıyor):** **Buzağı raporu** (22 Aralık 2026; işletme sahibinin onayı). Raporlar'da yeni **Buzağı** seçeneği; 3.77'deki Buzağı kayıpları kartı Üreme'den buraya taşındı, Üreme'de bağlantısı var. **Kayıplar:** dönemde işletmede doğan (dişi/erkek), 6 ayda ölen, oran, yaş dilimleri, doğum ayına göre tablo, ölüm nedenleri, ölenler annesiyle; daha önce doğup dönemde ölenler ayrı listelenir ve orana katılmaz; ölü doğumda yavru kartı açılmamışsa ayrıca bildirilir. Alış tarihi boş olsa da "Satın alındı" girişli hayvan sayılmaz. **Sütten kesme:** dönemde kesilenler, ortalama / en erken / en geç yaş (tahmini doğum tarihi ortalamaya katılmaz), ayardaki hedef, bugün zamanı gelenler. **Küpe eksikleri:** 6 aya kadar, 20 günlük süre. **Excel/CSV** ve Tam rapor'da "Buzağılar" sayfası. Üreme dosyasında ölü doğum artık "olu_dogum" değil "Ölü doğum" yazar. Hesap: domain/buzagiRapor.ts; ekran: pages/RaporBuzagi.tsx. Veritabanı değişikliği yok. Testler: 6 yeni birim testi, e2e rapor.js, dogum.js, tamrapor.js.
>
> **Sürüm 5.28 – canlıda (26 Aralık 2026; veritabanı değişikliği yok):** Raporlar sayfası "Ne öğrenmek istiyorsunuz?" ile açılır: Geçen ay ne kazandım (gelir-gider, geçen ay seçili), Kooperatiften ne alacağım var (cari), Hangi ineğim az kazandırıyor, Yeme ne harcadım (yem raporu), Kimler doğuracak (önümüzdeki 3 ay), Buzağılarım ne durumda (buzağı). Para soruları personelde görünmez. "Bütün raporlar" eski sekmeli sayfayı açar (/rapor?r=sut); raporların hesabı değişmedi. Tam rapor (PDF, Excel) altta durur ve son 3 ayı alır. Yem raporuna alınan yemin tutarı, ay ay, eklendi (gelir-gider ile aynı kalemler; personel görmez). Adres: ?r=rapor, isteğe bağlı ?d=dönem.
>
> **Sürüm 5.29 – canlıda (26 Aralık 2026; veritabanı değişikliği yok):** Sorudan açılan raporda başlık sorunun kendisidir; tarih seçenekleri ve cevap ilk ekrandadır, rapor türü seçimi ve Tam rapor gösterilmez (adreste soru=1). "Bütün raporlar, PDF ve Excel" düğmesi tam sayfayı açar. Sayfa her açılışta en baştan başlar. Gelir-gider raporundaki "Litre süt başına gider" adı **"Litre başına bütün giderler"** oldu (ekran, Excel ve PDF); altında Süt maliyeti sayfasındaki sayıdan neden yüksek olduğu yazar: her gideri, depoda duran yemi ve danaların yemini de süte böler. Hesaplar değişmedi.

# 18. BİLDİRİMLER

**İlgili bölümler:** 14, 39.5 (bkz. Konu haritası).

- Uygulama içi bildirim merkezi bulunsun.

- Kızgınlık penceresi, tekrar kızgınlık kontrolü, sorunlu hayvan, sütten kesme, küpe eksik, tohumlama zamanı, gebelik kontrolü, yaklaşan ve geciken doğum, kuruya çıkarma, yaklaşan/geciken aşı, ilaç uygulama saati, azalan yem stoğu, kooperatif ödeme tarihi ve geciken görevler bildirilsin.

- PWA push bildirimleri kullanıcı izniyle çalışsın; izin verilmezse uygulama içi bildirimler devam etsin.

- Kullanıcı bildirim tercihlerini ve sessiz saatleri ayarlayabilsin.

- E-posta/SMS entegrasyonuna ileride uygun mimari hazırlansın; ilk sürümde entegrasyon zorunlu değildir.

> **Sürüm 4.37 – uygulamada yapılan (canlı sitede çalışıyor):** **Telefona bildirim (web push)** (15 Aralık 2026; işletme sahibi "hepsini yap" dedi). Ayarlar › **Telefona bildirim** kartında "Her sabah hatırlatmaları gönder" anahtarı: açınca telefon izin ister; izin verilince her sabah **07:30'da** (Türkiye) o gün **yeni başlayan veya acil** hatırlatma varsa bildirim gelir ("Bugün 1 acil iş, toplam 5 hatırlatma" – doğuma hazırlık, aşı, kuruya çıkarma, gebelik kontrolü… ilk 3 başlık ve "ve N tane daha"); dokununca Hatırlatmalar sayfası (tek hatırlatmaysa ilgili hayvan) açılır. Her gün aynı yazı gelmez: değişiklik yoksa bildirim gönderilmez. Her telefon ayrı açılır/kapanır; personel yalnız kendi göreceği (yönetici olmayan) hatırlatmaları alır; görev olarak verilmiş hatırlatma tekrar bildirilmez. "Deneme bildirimi gönder" düğmesi sunucudan o hesabın telefonlarına deneme gönderir. iPhone'da önce Safari › Paylaş › Ana Ekrana Ekle gerekir (kart bunu söyler); deneme modunda gönderilmez. **Nasıl çalışır:** hatırlatmalar telefonda, ekrandaki aynı kurallarla önümüzdeki 14 gün için hesaplanıp "bildirim planı" olarak sunucuya yazılır (veri değiştikçe); sunucu yalnız o günün satırını gönderir, gönderileni işaretler (iki kez gitmez). Uygulama 14 günden uzun açılmazsa plan biter (bildirim gelmez). Gönderen: Supabase Edge Function "bildirim" (supabase/functions/bildirim), her sabah pg_cron ile çağrılır. **Gizli anahtar:** bildirim imza anahtarı (VAPID) bu işlevin ilk çalışmasında Supabase içinde üretildi ve yalnız sunucunun okuyabildiği tabloda durur; kimse görmedi, depoda ve Vercel'de yoktur (açık yarısı push_acik_anahtar ile okunur). Bildirim içeriği telefon şirketinin (Google/Apple) sunucusundan şifreli geçer; içerikte yalnız hatırlatma başlıkları bulunur. Kullanılmayan (silinmiş) telefon aboneliği ilk gönderimde kendiliğinden silinir. Henüz yok: sessiz saat ve tür bazında tercih, kooperatif bildirimleri (fiyat değişikliği, yem teslimi vb.), duyuruların telefona gönderilmesi. **Veritabanı:** 58. dosya 20270126000001_telefon_bildirim.sql (push_abonelik, push_plan, push_anahtar, push_plan_yaz, push_kapat, push_acik_anahtar, pg_net ve pg_cron, günlük zamanlama). Testler: bildirimPlan.test (2), e2e bildirim.js (3; service worker'da push olayı, bozuk veri, dış adrese yönlendirmeme), csp.js; canlıda push_plan_yaz yetkileri geri alınan denemede sınandı.
>
> **Sürüm 5.24 – canlıda (25 Aralık 2026; veritabanı değişikliği yok; işletme sahibi beş öneriyi "hepsini yap" diyerek onayladı):** **Haftalık özet:** pazartesi 07:30 bildirimine geçen haftanın sütü, önceki haftaya göre farkı ve bu haftanın doğumları eklenir. Öneride pazar akşamı denmişti; hafta tamamlansın ve sunucu değişikliği gerekmesin diye pazartesi sabahına alındı. Yalnız sahip ve yöneticiye, bildirimi açık telefona gider. Haftada 5 günden az süt yazıldıysa toplam söylenmez; acil iş varsa başlık acil iş kalır. Plan uygulama açıldığında hazırlandığı için uygulama uzun süre açılmazsa özet eski kayda göre olur.

# 19. İŞLETME AYARLARI VE DEMO VERİLERİ

**İlgili bölümler:** 5, 25, 40 (bkz. Konu haritası).

> **Sürüm 4.52 – uygulamada yapılan (canlı sitede çalışıyor):** **Bildirim planı işletmedeki herkes için yenilenir** (dış test raporu 6, 3. gruptan kalan "bildirim planı sunucuda üretilsin"). **Prompt uyumu:** kuralların sunucuya ayrıca yazılması Sürüm 4.37 kararını ("bildirim ekrandaki hatırlatmalarla birebir aynıdır, kurallar tek yerde") bozacaktı; işletme sahibi pratik çözümü seçti, karar değişmedi. (1) **Herkesin planı:** işletmede uygulamayı kim açarsa (sahip, yönetici veya personel), bildirimi açık bütün üyelerin planı yeniden yazılır: sahip ve yönetici yönetici hatırlatmalarını, sınırlı personel yalnız personel hatırlatmalarını alır. Böylece personel aşıyı işleyince sahibin ertesi sabahki bildirimi de güncellenir. Bu telefonda bildirim kapalı olsa da plan yazılır. (2) **Daha uzun plan:** 14 yerine 31 gün ileriye yazılır. (3) **Plan bitmeden uyarı:** işletmede 4 hafta kimse uygulamayı açmazsa, planın bitmesine 3 gün kala "Hatırlatmalar birkaç gün sonra duracak: güncellemek için Agrovia'yı bir kez açın" bildirimi gider (o gün başka bildirim varsa sonuna eklenir). **66. veritabanı dosyası** 20270203000001_bildirim_isletme.sql: push_plan_yaz_isletme(işletme, yönetici planı, personel planı) – yalnız işletmenin üyesi çağırabilir, yalnız bildirimi açık (push aboneliği olan) aktif üyelere yazar. Dosya çalıştırılmadan eski yöntem (yalnız kendi planı) sürer. Canlıda geri alınan denemeyle doğrulandı (personelin telefonundan sahibin yönetici planı ve personelin kendi planı ayrı yazıldı; abonesiz üyeye yazılmadı; yabancı kullanıcı reddedildi). **Etkilenen ve kontrol edilenler:** hatırlatma/bildirim planı, Görevler sayfası kancası, bildirim fonksiyonu (değişmedi), roller. Testler: tsc, eslint, vitest (yeni bildirimPlan testi), madge, e2e tamamı ve bildirim.js.

## 19.1 Ayarlar

- İşletme bilgileri, kullanıcı/rol yönetimi ve yetkiler.

- Kategori yaş eşikleri (buzağı, dana, düve/tosun) ve ırk listesi.

- Üreme ayarları (Bölüm 15.1 tablosundaki tüm süreler) ve buzağı ayarları (Bölüm 15.9: besleme şekli, sütten kesme günleri, yasal küpeleme süresi).

- Kârlılık hesabında genel giderlerin paylaştırılıp paylaştırılmayacağı.

- Güneş modu, yazı boyutu, ilk açılış turunu ve ipuçlarını yeniden başlatma.

- Aşı türleri, ilaç listeleri.

- Yem türleri, yem grupları, çuval ağırlıkları ve varsayılan gösterim birimi.

- Süt teslimat düzeni, gelir-gider kategorileri, kooperatif kesinti türleri, süt fiyat dönemleri ve bildirim tercihleri.

- Açık/koyu tema, tarih/para biçimi, dışa aktarma ve arşivleme.

> **Sürüm 3.8 – uygulamada yapılan (canlı sitede çalışıyor):** Ayarlar'da: **Hesap** kartı (e-posta ve kullanıcı adı; "Kullanıcı adı belirle"), **Uygulama ve işletme** kartı (İşletme adı, Konum – Düzenle), **Görünüm ve tema** (6 seçenek: Sistem, Klasik Çiftlik, Gece, Güneş, Doğal, Yeşil Vadi), süt/yem takip yöntemi seçicileri. Tema seçimi o cihazda saklanır.
>
> **Sürüm 3.60 – uygulamada yapılan (canlı sitede çalışıyor):** **Profil fotoğrafı** (işletme sahibinin isteği, 7 Aralık 2026). Her kullanıcı Ayarlar › Hesap'tan kendi profil fotoğrafını ekler, değiştirir veya kaldırır. Fotoğraf telefonda ortadan kare kırpılıp küçültülür (400×400 px).

- Fotoğraf üst çubuktaki profil düğmesinde ve Ayarlar › Kullanıcılar listesinde görünür. Fotoğraf yoksa adın baş harfleri gösterilir (ör. "Mehmet Usta" → MU).

- Güvenlik: fotoğraflar herkese kapalı "profil-foto" alanında kullanıcının kendi klasöründe saklanır; yalnız sahibi yükler/siler, yalnız aynı işletmede birlikte çalıştığı kullanıcılar görür, başka işletme göremez. Fotoğraf yolu user_preferences.profil_foto alanında; uye_listesi fotoğraf yolunu da döndürür.

- Veritabanı: 20261227000001_profil_foto.sql. Uygulama dosya olmadan da çalışır; Ayarlar "SQL eki gerekli" der. Testler: veritabanı 43, 1 birim, 4 tarayıcı testi.

## 19.2 Demo ve ilk örnek veriler

Demo işletme şu örnek yapıyla gelebilsin: 20 hayvan (15 sağmal inek, 5 besi tosunu), birkaç buzağı/düve ile en az üç nesillik soy bağlantısı, 2 sağım makinesi, kazan/tank bazlı süt girişi, hayvan başına zorunlu süt ölçümü olmaması, kooperatife süt satışı ve yemlerin büyük kısmının kooperatiften çuvalla alınması. Üç örnek kullanıcı ve örnek hayvan, soy, tohumlama/gebelik/doğum, süt, fiyat, yem, cari, gelir-gider, sağlık ve görev kayıtları oluşturulabilsin.

- Demo veriler gerçek işletme verilerinden açıkça ayrılmalı (her kayıtta demo işareti) ve ekranda demo etiketi bulunmalı.

- Kullanıcı boş işletme ile başlayabilmeli veya demo verileri yükleyebilmeli.

- Tek tuşla demo verileri temizlenebilmeli; bu işlem yalnızca demo veri kümesini silmeli, gerçek işletme kayıtlarına dokunmamalı.

- Demo temizleme öncesi güçlü onay ve etkilenecek kayıt sayısı gösterilmeli.

> **Sürüm 3.8 – uygulamada yapılan (canlı sitede çalışıyor):** Giriş ekranında "Örnek verilerle incele" (deneme modu) düğmesi vardır; deneme modundaki değişiklikler yalnız tarayıcı belleğinde tutulur, veritabanına yazılmaz. Giriş ekranından örnek işletme adı (Yeşilova Çiftliği) kaldırıldı.

- **Durum (13 Aralık 2026 denetimi):** Supabase bağlandıktan sonra "Örnek verilerle incele" ve "Kooperatif panelini incele" düğmeleri yalnız sunucusuz deneme kurulumunda görünür; canlı sitede (app.agrovia.com.tr) yoktur. Yeni açılan işletmeye örnek veri yükleme seçeneği de yoktur. Tanıtım sitesinin SSS sayfası ise giriş ekranındaki "Örnek verilerle incele"den söz eder. Öneri: canlıya veritabanına hiçbir şey yazmayan bir "Örnek modu" eklenmesi veya SSS metninin düzeltilmesi (Bölüm 41.3 madde 8d; karar işletme sahibinde). Sürüm 3.93'te örnek modu yapıldı (aşağıdaki kutu); SSS'teki cümle artık doğrudur.

**Güncelleme (Sürüm 4.45 tutarlılık kontrolü):** bu eksik Sürüm 3.93'te giderildi: canlı sitede de "Örnek verilerle incele" ve "Kooperatif panelini incele (örnek)" çalışır. Sürüm 4.44'ten beri tanıtım sitesi doğrudan app.agrovia.com.tr/ornek ve /ornek/kooperatif adreslerini açar.

> **Sürüm 3.93 – uygulamada yapılan (canlı sitede çalışıyor):** **Örnek modu.** Gerçek sitede de giriş ekranında "Örnek verilerle incele" ve "Kooperatif panelini incele (örnek)" vardır. Basınca o sekme sunucuya hiç bağlanmadan, örnek verilerle baştan açılır; yapılan hiçbir şey veritabanına gitmez. İşaret yalnız o sekmede tutulur, sekme kapanınca biter. Her sayfanın üstünde tek satırlık "Örnek modu: yaptıklarınız hiçbir yere gönderilmez" şeridi ve **Örnekten çık** düğmesi, üst çubukta "Örnek modu" etiketi bulunur (kooperatif panelinde başlığın altında). Çıkış (şerit, Ayarlar veya kooperatif panelindeki çıkış düğmesi) giriş ekranını gerçek modda açar. Cihazdaki gerçek oturuma ve kayıtlı işletme adına dokunulmaz. Örnek modundayken kayıt, giriş veya yönetim girişi sayfası istenirse ya da e-postadaki davet / şifre yenileme bağlantısı açılırsa o sayfa gerçek modda açılır. Giriş ekranında sıra: Giriş yap › Şifremi unuttum › Hesap oluşturun › veya › Örnek verilerle incele › Kooperatif panelini incele › yasal bağlantılar › Yönetim girişi. Sunucusuz deneme kurulumu eskisi gibi çalışır. Kod: src/lib/supabase.ts (ornekModu), src/components/OrnekSeridi.tsx; test: tests/e2e/ornekmodu.js.

- **Sıradaki iş:** Gerçek veritabanındaki örnek (is_demo) kayıtlar ve işletme sahibinin deneme amaçlı girdiği kayıtlar için (Sürüm 3.52'de yapıldı: Ayarlar › Örnek verileri temizle) "örnek verileri temizle" işlemi.

> **Sürüm 3.52 – uygulamada yapılan (canlı sitede çalışıyor):** **Örnek verileri temizle yapıldı** (işletme sahibinin isteği: "örnek verileri sil de ben gerçek verileri eklemeye başlayım"). Ayarlar \> **Örnek verileri temizle** kartı yalnız işletme sahibine ve yalnız gerçek hesapta görünür; işletmede örnek kayıt varsa uyarı yazar. İki seçenek: **Yalnız örnek veriler** (is_demo kayıtları ve örnek hayvanlara/yemlere bağlı kayıtlar; gerçek hayvanın annesi örnek hayvansa bağlantı kaldırılır) veya **Bütün kayıtlar** (denerken girilenler dahil hayvan, süt, teslimat, cari, yem, rasyon, üreme, tedavi, aşı, gelir-gider, görev; ay kapanışları ve işlem geçmişi de sıfırlanır). Her iki durumda işletme adı/konumu, kullanıcılar, ayarlar, aşı listesi ve elle/UKON'dan girilen fiyatlar kalır. Önce silinecek kayıtların türü ve sayısı gösterilir (önizleme hiçbir şey silmez), Excel yedeği almak için Raporlar'a bağlantı verilir, "SİL" yazılmadan düğme açılmaz. Silince tank, kalan son teslimattan sonraki süt olarak yeniden sayılır, sağım sırasından silinen hayvanlar çıkar, veriler yeniden yüklenir. İşlem tek veritabanı işlemiyle (hepsi ya da hiçbiri) yapılır; denetimde tek özet satırı kalır. Veritabanı dosyası: 20261223000001_ornek_temizle.sql. Testler: veritabanı 36–38 (yalnız sahip; önizleme silmez; kapalı ay engellemez; başka işletmeye dokunmaz), tarayıcı tests/e2e/temizle.js (5, sahte sunucuyla).
>
> **Sürüm 3.53 – uygulamada yapılan (canlı sitede çalışıyor):** **Boş işletmede beyaz ekran düzeltildi** (işletme sahibinin bildirimi: "Bütün kayıtlar" temizliğinden sonra ekran bembeyaz kaldı). Neden: Ana paneldeki "1 torba süt yemi = … kg süt" oranı fiyat listesinde süt fiyatı olmadığında çöküyordu; bu durum yeni kayıt olup kurulumda süt fiyatı girmeyen işletmeleri de etkiliyordu. Düzeltme: fiyat yoksa oran gösterilmez, yerine "Süt fiyatını girin (fiyat listesi)" düğmesi çıkar; yalnız bir fiyat varsa yalnız o oran yazılır. **Hata sınırı:** bir sayfada beklenmeyen hata olursa bütün uygulama beyaz kalmaz; "Bu sayfa açılamadı – kayıtlarınız etkilenmedi" mesajı, Ana panel ve Yeniden yükle düğmeleri gösterilir; sayfa değişince sıfırlanır. Hiç veri yokken grafik ekseni 0–10 olur (tekrarlayan "1 L, 1 L, 0 L" etiketleri çıkmaz). Test: tests/e2e/bosisletme.js (17; hiç kaydı olmayan işletmede bütün sayfalar ve formlar açılır, sahte sunucuyla).

# 20. KAYIT GEÇMİŞİ, DÜZELTME VE SİLME

**İlgili bölümler:** 30, 33 (bkz. Konu haritası).

- Her kayıtta oluşturan kullanıcı, oluşturulma zamanı, son değiştiren kullanıcı ve son değişiklik zamanı tutulmalı.

- Kullanıcıya göre işlem geçmişi filtrelenebilmeli.

- Silmeden önce onay alınmalı. Hayvanlar için silme yerine çıkış/arşiv (Bölüm 7.6) kullanılır; istisna, yanlış girilmiş hayvanın kalıcı silinmesidir (Bölüm 7.6 "Hatalı kayıt"). Finansal, sağlık, üreme ve stok hareketlerinde mümkünse doğrudan silme yerine iptal/düzeltme kaydı kullanılmalı.

- Düzeltme kaydı orijinal kaydı, değişiklik gerekçesini ve yapan kullanıcıyı göstermeli.

- Fiyat değişikliği, ödeme, mahsup, kesinti, stok düzeltmesi, çuval ağırlığı değişikliği, hayvan çıkışı ve geri alma, kategori elle sabitleme, üreme kaydı düzeltmesi, ilaç bekleme süresi değişikliği ve geçmiş tarihli finans düzeltmeleri denetim kaydına alınmalı.

- Zorunlu alanlar, sayı aralıkları, tarih kontrolleri, mükerrer kayıt ve ilişkili kayıt kontrolleri yapılmalı.

- Geçmiş tarihli kayıt girişi desteklenmeli; geleceğe tarihli işlemler yalnızca ilgili modül izin veriyorsa kabul edilmeli.

- Yetkisiz kullanıcı denetim kayıtlarını değiştirememelidir.

> **Sürüm 3.17 – uygulamada yapılan (canlı sitede çalışıyor):** **İşlem geçmişi uygulandı** (Diğer → İşlem geçmişi; yalnız işletme sahibi görür). Veritabanı değişikliği gerekmedi: Sürüm 3.3'ten beri her tablodaki ekleme, değişiklik ve silme, yapan kullanıcıyla birlikte denetim kaydına (audit_log) yazılıyordu; kaydı yalnız sahip okuyabilir, kimse değiştiremez veya silemez.

- **Görünüm:** kayıtlar gün gün (Bugün, Dün, tarih) en yeniden eskiye; her satırda sade Türkçe cümle (ör. "Süt girildi: 5 Aralık – 412,5 L", "Tohumlama: TR34 0004 (Kara Gül)", "Görev yapıldı: Yem karıştır", "Süt kaydı düzeltildi: 398 L → 405 L", "Cari kaydı iptal edildi"), kısa ayrıntı, **yapan kişi** ve **saat**. İptal, silme ve geri almalar ayrı simgeyle görünür. Hayvan bilgisi düzenlemelerinde değişen alanlar yazılır.

- **Süzme:** kişiye göre (pasifleştirilmiş kullanıcılar dahil); "Otomatik işlemleri de göster" anahtarı kapalıyken günlük yem tüketimi, yem alımının otomatik cari borcu ve tekrarlayan görevin yenisi gizlenir. 100'er kayıt yüklenir; "Daha eski kayıtlar" ile devam edilir.

- Veritabanı testi 26: sahip kendi işletmesinin kaydını kişi bilgisiyle görür; personel ve başka işletme göremez; kayıt değiştirilemez ve silinemez.

- **Henüz yapılmayan:** hayvan sayfasında o hayvana ait geçmiş, tarih aralığıyla süzme, dışa aktarma.

> **Sürüm 4.71 – uygulamada yapılan (canlı sitede çalışıyor):** **Kaydedilmeyen değişiklikte açık uyarı** (22 Aralık 2026; 41.3 madde 8f'nin kalan işi). Veritabanındaki yetki kuralı bir güncellemeyi veya silmeyi engellediğinde hata dönmez, yalnız 0 satır etkilenir; kayıt başka bir telefondan silinmişse de böyle olur. Önceden bazı ekranlar bu durumda "kaydedildi" diyordu. **Şimdi:** işlem etkilenen satırı geri ister; satır yoksa "Kaydedilmedi. Bu işlem için yetkiniz olmayabilir ya da kayıt başka bir telefondan silinmiş olabilir…" uyarısı çıkar. **Kapsam:** hayvan düzenleme, sürüden çıkarma ve geri alma, hayvan ve profil fotoğrafı (işlem olmazsa eski fotoğraf dosyası da silinmez), Sağmal/Kuru toplu ayarı (eksik kalan hayvan varsa uyarır), üreme olayı ve doğum sonrası sağım durumu, aşı kaydı silme, aşı türü düzeltme, işletme adı; kooperatifte yem fiyatı düzenleme/silme ve üye düzenleme (İngilizce veritabanı hatası yerine Türkçe uyarı). Yem, görev, gelir-gider, teslimat, tartım ve ayarlarda bu denetim önceden vardı. **Bilinçli dışta kalanlar:** boşaltılan süt, tahlil ve aylık fiyat satırlarının silinmesi (silinecek satır olmaması normaldir), hayvan silmeden önce görev bağının kaldırılması, yeni hayvana sonradan anne bağlanması. Kural: veri katmanında yeni bir güncelleme yazılırken satirDenetle (data/yazOrtak.ts) kullanılır; satirDenetle.test.ts etkilenen satırı istemeyen güncellemeyi yakalar. Veritabanı dosyası yok.

# 21. GELİŞTİRME AŞAMALARI

**İlgili bölümler:** 22, 32, 34, 41 (bkz. Konu haritası).

> Aşama 1 üç alt parçaya bölünmüştür. Her alt parça bitip test edildikten sonra bir sonrakine geçilir; böylece ilk hafta içinde sahada kullanılabilir bir sürüm ortaya çıkar.

## AŞAMA 1A – TEMEL VE GÜNLÜK KULLANIM

1.  Proje kurulumu, veritabanı şeması, farm_id mimarisi, RLS ve güvenli kullanıcı girişi.

2.  Tek işletme kurulumu, 3 kullanıcı (sahip tarafından oluşturulan hesaplar) ve rol/yetki sistemi.

3.  Tasarım sistemi önce: belirteçler ve Bölüm 4.6 bileşenleri (her bileşen tek başına, 360 px genişlikte denenerek). Ardından alt navigasyon, + hızlı işlem paneli ve ana panel iskeleti.

4.  İlk açılış turu, ekran ipuçları ve boş durum rehberliği.

5.  Hayvan kayıtları: ekleme formu (fotoğraf, anne/baba seçimi), otomatik kategori, liste (boş gün rozetleri dahil), detay ekranı, çıkış (ölüm/kesim/satış) ve arşiv.

6.  Hayvan dağılımı ve inek durumu pasta grafikleri.

7.  Soy ağacı (fotoğraflı kartlar, durum renkleri).

8.  Günlük süt girişi (sabah/akşam, ayrıntılar, hızlı mod), tank ve teslimat, fiyat dönemleri, Süt grafiği.

## AŞAMA 1B – ÜREME, SAĞLIK VE YEM

1.  Üreme ve doğum döngüsü: kızgınlık kaydı ve 21 günlük pencere, tohumlama (tekli ve toplu), tekrar kızgınlık kontrolü, 40. gün gebelik kontrolü, gebelik seviye çubuğu, kuruya çıkarma, doğum ve yavru ekleme, sorunlu hayvan uyarısı.

2.  Buzağı sütten kesme takibi ve küpe eksik hatırlatmaları.

3.  Aşı/ilaç takvimi, bekleme süreleri ve sağlık geçmişi.

4.  Yem türleri ve grupları, çuval/kg birimleri, stok hareketleri, rasyon planlayıcı ve Yem grafiği.

5.  Ana panel uyarıları.

## AŞAMA 1C – KOOPERATİF, FİNANS VE RAPOR

1.  Kooperatif karnesi, cari bakiye, ödeme/tahsilat/kesinti/mahsup ve mutabakat.

2.  Gelir-gider, otomatik kaynak bağlantıları ve temel raporlar.

3.  Hayvan başına kârlılık sekmesi.

4.  Demo veri yükleme/temizleme ve CSV/Excel dışa aktarma.

## AŞAMA 2 – GELİŞMİŞ İŞLETME YÖNETİMİ

- Besi, tartım ve performans.

- Genel görev sistemi ve gelişmiş hatırlatmalar.

- PWA push bildirimleri.

- QR kodlu hayvan kartları.

- Çevrimdışı kayıt kuyruğu ve güvenli senkronizasyon.

- Gelişmiş raporlar ve mutabakat dosyası içe aktarma.

- Yardım merkezi, kısa animasyonlu anlatımlar ve terim sözlüğü.

- Sensör/boyun tasması verisi için veri tablosu ve içe aktarma arayüzü (kızgınlık ve hareket verisi).

## AŞAMA 3 – TİCARİLEŞTİRME

- Çoklu işletme oluşturma ve işletme davetleri.

- Platform yöneticisi paneli ve destek erişim onayı.

- Abonelik, deneme süresi, paket ve limit yönetimi.

- Ödeme sağlayıcısı entegrasyonu.

- İşletme kullanım istatistikleri ve destek sistemi.

- SaaS operasyon, faturalama ve ticari yönetim araçları.

# 22. TEST SENARYOLARI VE KABUL KRİTERLERİ

**İlgili bölümler:** 34, 21 (bkz. Konu haritası).

Her modül tamamlandı sayılmadan önce aşağıdaki senaryolar gerçek veritabanı ve gerçek kullanıcı oturumlarıyla test edilmelidir:

1.  İşletme sahibi giriş yapabilmeli ve işletme bilgilerini kaydedebilmelidir.

2.  İşletme sahibinin oluşturduğu ikinci ve üçüncü kullanıcı aynı işletme verilerini yetkileri ölçüsünde görebilmelidir.

3.  Sınırlı personel finans ekranına doğrudan URL veya API üzerinden de erişememelidir.

4.  Başka bir farm_id altındaki kayıtlar hiçbir şekilde görüntülenememelidir.

5.  Hayvan ekleme (fotoğraf, anne ve baba seçimi dahil), düzenleme ve arama doğru çalışmalıdır.

6.  Doğum tarihi 5, 8 ve 14 aylık olan dişi ve erkek test hayvanları sırasıyla Buzağı, Dana, Düve/Tosun olarak görünmeli; ilk doğum kaydıyla düve İnek olmalıdır.

7.  Pasta grafiğindeki sayılar ve oranlar aktif hayvan listesiyle birebir tutmalı; dilime dokununca yalnızca o kategorinin hayvanları listelenmelidir.

8.  Sil butonu Ölüm, Kesim ve Satış seçeneklerini sunmalı; çıkarılan hayvan aktif listeden ve grafiklerden düşmeli, arşivde tüm geçmişiyle görünmeli, soy ağacında doğru renkte kalmalıdır.

9.  Satış ve kesim geliri finansa tek kez yansımalı; çıkış geri alındığında finans kaydı iptal kaydıyla düzeltilmelidir.

10. Soy ağacı en az üç nesli fotoğraf, isim ve küpe no ile göstermeli; eksik ebeveyn bilgisi uydurulmamalı; çerçeve renkleri yaşam durumuyla eşleşmelidir.

11. Tohumlama yaşına gelen düve Kızgınlık izlemede durumuna geçmeli; tohumlama kaydından 18–24. günlerde tekrar kızgınlık kontrolü, tam 40 gün sonra gebelik kontrolü uyarısı gelmelidir.

12. 1 Mart'ta kızgınlık kaydı girilen hayvanın beklenen bir sonraki kızgınlığı 22 Mart olmalı ve 19–25 Mart penceresi gösterilmelidir.

13. Tohumlamadan 20 gün sonra kızgınlık kaydı girildiğinde "önceki tohumlama tutmamış olabilir" sorusu çıkmalı; yeni tohumlama girilince önceki tohumlama "tutmadı" olarak işaretlenmeli ve tohumlama sayacı 2 olmalıdır.

14. Aynı dönemde 3. tohumlaması da tutmayan hayvanda "Sorunlu – veterinere göster" rozeti ve ana panel uyarısı oluşmalıdır.

15. Doğumdan 100 gün sonra gebe olmayan inekte listede "Boş • 100 gün" görünmeli; gebe kalınca sayaç durmalıdır.

16. Toplu tohumlamada 3 hayvan seçilip kaydedildiğinde 3 ayrı tohumlama kaydı ve her biri için ayrı hatırlatmalar oluşmalıdır.

17. "Gebe değil" seçilince hayvan Kızgınlık izlemede olmalı ve son tohumlamadan 21'er gün sayılarak bulunan bir sonraki kızgınlık penceresi hemen hatırlatılmalıdır (sabit 40 gün beklenmemeli).

18. "Gebe" seçilince seviye çubuğunda dolan ve kalan süre hem ay-gün hem toplam gün olarak doğru görünmeli (ör. 245. günde "Dolan: 8 ay … (245 gün) • Kalan: … (38 gün)"); tahmini doğum = tohumlama + 283 gün olmalıdır.

19. Sağmal ve gebe inekte kuruya çıkarma tarihi tahmini doğumdan 60 gün önce (223. gün) olmalı; 7 gün önce ön uyarı, günü gelince uyarı oluşmalı; "Kuruya çıkardım" ile inek Kuru olmalıdır.

20. Tahmini doğum günü geldiğinde uyarı oluşmalı ve doğum kaydı yapılana kadar her gün tekrarlamalıdır.

21. Doğum kaydında "+ Yavru ekle" ile ikiz kaydedilebilmeli; yavrular Buzağı olarak anne ve baba bağlantılarıyla eklenmeli; anne Sağmal ve Dinlenmede olmalı, 60 günlük süre başlamalı ve 60. günün sonunda hayvan Kızgınlık izlemede durumuna geçmeli; geçici küpe numaralı yavruda "Küpe eksik" rozeti görünmelidir.

22. Gebelik sırasında yavru atma kaydı hayvanı Dinlenmede yapmalı ve 60 günlük süreyi başlatmalıdır.

23. Doğum günü gelen hayvanda "Henüz doğmadı" ile uyarı 1, 2 veya 3 gün ertelenebilmelidir.

24. Buzağıya 46. günde "Sütü azaltmaya başla", 56. günde "Sütten kesme zamanı" uyarısı gelmeli; 42. günden önce sütten kesme kaydında uyarı verilmelidir.

25. Sütten kesme kaydında küpe numarası geçiciyse "Küpe numarası eklenecek" alanı çıkmalı; sütten kesilen buzağı süt girişindeki buzağı hesabından çıkmalıdır.

26. Sabah/akşam süt girişleri, hızlı mod ve toplamlar doğru hesaplanmalı; satışa ayrılan süt ayrıntı alanlarından doğru çıkmalıdır.

27. Süt grafiğinde Haftalık, Aylık ve Yıllık seçimi grafiği değiştirmeli; Toplam, Satılan ve Buzağıya verilen çizgileri kayıtlarla aynı değerleri göstermelidir.

28. Grafik kartı yana kaydırılınca Yem grafiği görünmeli; yalnızca Aylık ve Yıllık seçenekleri olmalı; kg/çuval seçimi değerleri doğru çevirmelidir.

29. Süt dağılımı toplam üretimi aşmamalı; tank bakiyesi doğru hesaplanmalıdır.

30. İlaç bekleme süresi olan hayvan süt girişinde ve teslimatta uyarı/engelleme üretmelidir; sistem bireysel süt miktarı tahmin etmemelidir.

31. Süt fiyatı değiştiğinde geçmiş teslimat tutarları değişmemelidir.

32. Kooperatif süt teslimatı tek kez alacak/gelir oluşturmalıdır.

33. Kooperatif yem alımı stok, gider ve cari bakiyeyi doğru etkilemelidir.

34. Tahsilat, kooperatife ödeme, kesinti ve mahsuplar bakiye formülünü doğru değiştirmelidir.

35. Kooperatif ekstresiyle sistem kayıtları karşılaştırılabilmelidir.

36. Otomatik finans kayıtları çift oluşmamalı; yem gideri tüketimde ikinci kez yazılmamalıdır.

37. 10 çuval (çuval ağırlığı 50 kg) alım girildiğinde stokta "10 çuval • 500 kg" görünmeli; 120 kg tüketimden sonra "7,6 çuval • 380 kg" görünmelidir.

38. Aşı tekrar tarihi ve yaş koşulu doğru hesaplanmalıdır.

39. Çok günlük tedavide her günün uygulaması ayrı işaretlenebilmelidir.

40. Süt ve et bekleme süreleri ayrı izlenmeli; kesim kaydında aktif et bekleme süresi engel oluşturmalıdır.

41. İlaç/veteriner ve tohumlama maliyeti finans ekranına yalnızca bir kez yansımalıdır.

42. Aktif rasyonun günlük tüketimi stoktan bir kez düşmeli; stok kritik seviyeye geldiğinde uyarı oluşmalıdır.

43. CSV/Excel dosyaları doğru Türkçe karakter, tarih ve tutarlarla açılmalıdır.

44. Sayfa yenilendiğinde ve başka cihazdan giriş yapıldığında kaydedilmiş veriler korunmalıdır.

45. Demo verisi temizliği gerçek işletme kayıtlarını etkilememelidir.

46. İşlem geçmişinde kullanıcı ve zaman bilgileri doğru görünmelidir.

47. Hayvan başına kârlılık sekmesinde doğrudan ve paylaştırılmış kalemler ayrı etiketli görünmeli; tüm hayvanların paylaştırılmış süt geliri toplamı işletmenin aynı dönemdeki süt gelirine eşit olmalıdır.

48. Mobil ekranda ana işlemler taşma veya yatay kaydırma (grafik kartı hariç) olmadan kullanılabilmeli; tüm dokunulabilir öğeler en az 48×48 px, ana butonlar en az 56 px yüksekliğinde olmalıdır.

49. Grafik karuselinde kartlar arası geçiş kaydırmadan, yalnızca dokunarak (ok veya nokta) da yapılabilmelidir.

50. Metin kontrastı otomatik araçla (ör. axe, Lighthouse) ölçülmeli ve en az 4,5:1 olmalıdır; telefonda yazı boyutu %130 yapıldığında ekranlar bozulmamalıdır.

51. Bölüm 4.11'deki görevler sahada, 360 px telefonda hedef sürelerde tamamlanabilmelidir.

52. İlk açılış turu atlanabilmeli ve Ayarlar'dan yeniden başlatılabilmelidir.

53. Yeni süt veya yem fiyatı girildiğinde ana paneldeki Güncel rakamlar şeridi ve ilgili fiyat listesi hemen güncellenmeli; önceki teslimat ve yem alımlarının birim fiyatı ve tutarı değişmemelidir.

54. Gelecek tarihli fiyat "Planlı" olarak listelenmeli ve geçerlilik tarihine kadar hiçbir hesapta kullanılmamalıdır. Aynı ürün ve aynı tarih için ikinci fiyat açılmamalı, mevcut kayıt güncellenmelidir.

55. Kooperatiften 10 torba × ₺685 süt yemi alımı: stok 500 kg artmalı, ₺6.850 yem gideri tek kez oluşmalı, kooperatif karnesine ₺6.850 yem borcu yazılmalı. "Geri al" üç kaydı birlikte geri almalıdır. Bayiden alım karneye yansımamalıdır.

56. Yem alımında listedekinden farklı torba fiyatı yazılıp "fiyat listesine de kaydet" açık bırakılırsa o tarihli yeni fiyat kaydı oluşmalı; kapalıysa yalnızca alım kaydında kalmalıdır.

57. Süt ekranında günlük süt formu kapalı gelmeli ve yalnızca "Süt ekle" (veya ana paneldeki "Süt gir") ile açılmalı. Kayıttan sonra tank bakiyesi satışa ayrılan süt kadar artmalı; aynı günün kaydı düzenlenirse yalnızca fark kadar değişmelidir.

58. "Tanktaki sütü teslim et": tankta olandan fazla teslim engellenmeli; kabul edilen kg teslim edilenden büyük olamamalı; ilaç bekleme onayı verilmeden kayıt yapılmamalı. Kaydedilince kabul kg × fiyat tutarı kooperatif karnesine bir kez alacak olarak yazılmalı ve tank bakiyesi teslim edilen miktar kadar düşmelidir.

59. Teslim edilen süt tutarı grafiğinde Günlük, Haftalık, Aylık ve Yıllık seçimleri sayfa yenilenmeden değişmeli; bir ayın sütun toplamı aynı ayın karnesindeki süt tutarına eşit olmalıdır.

60. Kooperatif ekstresinde devreden + ay içindeki hareketler = ay sonu bakiye olmalı; her ayın devredeni bir önceki ayın ay sonu bakiyesine eşit olmalıdır. Hareket satırlarındaki yürüyen bakiye son satırda ay sonu bakiyeyi vermelidir.

61. Ekstre CSV/Excel çıktısı Türkçe ondalık biçimiyle (1.250,50) Excel'de doğru sütunlara ayrılmalıdır.

62. Finanstaki süt–yem kâr/zarar kartında net sonuç = teslim edilen süt tutarı − alınan yem tutarı olmalı; ay değiştirildiğinde geçen aydan devreden bakiye ve tüm satırlar o aya göre yeniden hesaplanmalıdır.

63. Uygulama uçak modunda (internet kapalı) açıldığında tüm ikonlar, grafikler ve yazı tipleri görünmeli; ağ isteği listesinde dış alan adlarına (CDN) giden hiçbir istek olmamalıdır.

64. 320, 360, 375 ve 390 px genişlikli telefonlarda ve %130 yazı büyütmede hiçbir ekranda yatay kaydırma oluşmamalı; document.scrollWidth ekran genişliğini aşmamalıdır. Kontrol en az şu ekranlarda yapılır: Ana panel, Süt, Hayvanlar (liste ve detay), Finans, Kooperatif ekstresi, Fiyat listesi, Soy ağacı, Hayvan ekle.

65. Her grafik veriyle dolu çizilmeli (boş tuval kalmamalı); dönem/birim seçici değiştirildiğinde yeniden çizilmeli; telefon yan çevrildiğinde grafik yeni genişliğe uymalıdır.

66. Grafiğe parmakla dokunulduğunda bilgi kutusu açılmalı ve parmak kalkınca kapanmamalı; pasta dilimine dokununca ilgili liste açılmalı; lejanttaki seriye dokununca seri gizlenip gösterilmelidir.

67. Tüm değerleri pozitif olan grafiklerde eksen 0'ın altına inmemelidir (ör. "−100 L" görünmemeli).

68. JavaScript kapalı veya çalıştırmayan bir önizleyicide açıldığında boş sayfa yerine "Dosyayı Chrome veya Safari ile açın" açıklaması görünmeli; çalışma sırasında beklenmeyen bir hata olduğunda ekranda anlaşılır bir hata kutusu çıkmalı ve hata kaydı tutulmalıdır.

69. Uygulama Android Chrome 64+ ve iOS Safari 12+ üzerinde açılıp temel akışlar (süt girişi, yem alımı, tank teslimatı, ekstre) çalışmalıdır; testler en az bir gerçek iPhone ve bir gerçek Android telefonda yapılmalıdır.

70. Koyu temada ve güneş modunda grafik çizgileri, eksen yazıları ve bilgi kutusu okunabilir kalmalıdır.

# 23. SÜRÜM 3.2–3.3: ANA PANEL, FİYATLAR, YEM ALIMI, TANK TESLİMATI, KOOPERATİF KARNESİ VE TELEFON UYUMU

**İlgili bölümler:** 6, 9, 10, 13, 27, 3.3 (bkz. Konu haritası).

> **Bu bölümün amacı:** Çiftçinin kooperatifle olan para ilişkisini banka uygulaması kadar kolay izlemesi. Süt fiyatı (₺/kg), yem torba fiyatları, teslim edilen süt, alınan yem ve devreden bakiye tek bakışta görülmeli; her rakam kaynak kaydına bağlı olmalı ve geçmiş tutarlar fiyat değişikliğinden etkilenmemelidir.

## 23.1 Ana panel (banka uygulaması düzeni)

Ana panel yukarıdan aşağıya şu sırayla kurulur. Bölüm 6'daki içerik korunur; yalnızca düzen ve yeni kartlar eklenir.

- **Bakiye kartı (en üstte):** Ana renk zeminli büyük kart. Selamlama ve tarih; büyük rakamla kooperatif cari bakiyesi ("+₺93.258,50"), altında "Kooperatiften alacaklısınız / Kooperatife borçlusunuz" ve bu ayın devreden tutarı. Kartın altında üç dokunulabilir mini kutu: Dünkü süt (L), Tank (L), Aktif hayvan. Bakiye cooperative_ledger toplamından hesaplanır, elle girilmez.

- **Hızlı işlemler:** Bakiye kartının hemen altında 4 büyük yuvarlak düğme: Süt gir, Yem gir, Fiyat gir, Ekstre. Simge 56–60 px, etiket altta. "Süt gir" Süt ekranını giriş formu açık olarak getirir.

- **Güncel rakamlar şeridi:** Döviz kuru kartlarına benzer kartlar: Süt (₺/kg), Süt yemi (₺/torba • 50 kg), Besi yemi (₺/torba), Buzağı yemi (₺/torba). Her kartta simge, ad, büyük fiyat, birim ve bir önceki fiyat kaydına göre değişim yüzdesi ile ok (▲/▼). Renk anlamı ürüne göre: süt fiyatı artışı yeşil (lehte), yem fiyatı artışı kırmızı (aleyhte). Karta dokununca o ürünün fiyat listesi açılır. Telefonda yatay kaydırma (scroll-snap) ve dokunulabilir kartlar; 700 px üstünde 4 sütun ızgara.

- **Parite satırı:** Şeridin altında "1 torba süt yemi = 32,0 kg süt parası" (torba fiyatı ÷ süt ₺/kg) ve son fiyat değişikliğinin tarihi. Çiftçinin yem–süt dengesini tek rakamla görmesini sağlar.

- **Gelir – gider grafiği:** Son 6 tamamlanmış ay; gelir ve gider sütun, net sonuç çizgi. Üstte son ayın gelir, gider ve net rakamları. Kaynak Bölüm 11 finans kayıtları ve kooperatif hareketleridir.

- **Aylık fiyatlar grafiği:** Sağ üstte seçici: Yem ₺/torba \| Süt ₺/L (Sürüm 4.46). Son 12 ay, her ay için o ay geçerli olan fiyat. Yem görünümünde süt, besi ve buzağı yemi üç ayrı çizgi ve lejant. Noktaya dokununca ay ve fiyat ipucu.

- **Önceki ayın karnesi:** Devreden, teslim edilen süt (kg ve ₺), alınan yem (torba ve ₺), tahsilat, kesintiler ve ay sonu bakiye; "Ekstre" düğmesi Bölüm 23.6 ekranını açar.

- Ardından Süt/Yem kaydırmalı grafik kartı (Bölüm 6.1), ilk 4 uyarı ve "Tümü" bağlantısı, hayvan pasta grafikleri. Masaüstünde grafik ve pasta kartları iki sütunlu ızgaraya yerleşir.

## 23.2 Fiyat listeleri

Bölüm 9.5'teki süt fiyat dönemleri genelleştirilir. Her ürün için ayrı, tarihli fiyat listesi tutulur: **Süt (₺/kg), Süt yemi (₺/torba), Besi yemi (₺/torba), Buzağı yemi (₺/torba).** Torba ağırlığı yem tanımından gelir (varsayılan 50 kg) ve ₺/kg karşılığı ekranda hesaplanır.

| **Alan**                         | **Tür / kural**                             | **Açıklama**                                    |
|----------------------------------|---------------------------------------------|-------------------------------------------------|
| farm_id                          | uuid, zorunlu                               | RLS ile işletmeye bağlı                         |
| urun                             | enum: sut, sut_yemi, besi_yemi, buzagi_yemi | Ayarlar'dan ek yem türü eklenebilir             |
| birim                            | enum: TRY_kg, TRY_torba                     | Süt her zaman litre (₺/L; Sürüm 4.46 öncesi kg) |
| torba_kg                         | numeric, varsayılan 50                      | Kayıt anındaki değer saklanır                   |
| fiyat                            | numeric(12,2) \> 0                          |                                                 |
| gecerlilik_tarihi                | date                                        | (farm_id, urun, gecerlilik_tarihi) benzersiz    |
| kaynak                           | enum: elle, yem_alimi, kooperatif_duyurusu  |                                                 |
| aciklama, created_by, created_at |                                             | Denetim kaydı ile birlikte                      |

- **Geçerli fiyat kuralı:** Bir işlem tarihindeki fiyat, gecerlilik_tarihi ≤ işlem tarihi olan en son kayıttır. Bunun için tek bir sunucu fonksiyonu yazılır: price_at(farm_id, urun, tarih). İstemci kendi başına fiyat seçmez.

- **Geçmiş korunur:** Teslimat ve yem alımı kayıtları kullandıkları birim fiyatı ve fiyat kaydının kimliğini kendi satırlarında saklar. Yeni fiyat geçmiş tutarları değiştirmez. Geçmiş tarihli fiyat düzeltmesi yalnızca yetkili kullanıcı tarafından, gerekçe ve denetim kaydıyla yapılır.

- **Litre – kilogram:** Üretim ve tank litre, kooperatif teslimatı ve süt fiyatı kilogram üzerinden tutulur. Dönüşüm katsayısı Ayarlar'da tanımlanır (varsayılan 1 L = 1,03 kg) ve teslimat kaydına o anki değeriyle yazılır.

**Güncelleme (Sürüm 4.46, sahibin kararı):** sütte kilogram kalktı; üretim, tank, teslimat, kooperatif ölçümü, süt fiyatı (₺/L), karne, kalite primi (₺/L), BSKS icmali ve raporlar yalnız **litre** kullanır. Katsayı her işletmede 1'dir ve Ayarlar'daki "Süt yoğunluğu" alanı kaldırıldı (Bölüm 9 sonundaki 4.46 kutusu).

- **Fiyat gir formu (alttan açılan panel):** Ürün çipleri; şu anki fiyat ve geçerlilik başlangıcı; yeni fiyat alanı −/+ düğmeleriyle (süt 0,25 ₺, yem 5 ₺ adım); canlı değişim ("▲ %2,2 değişim (₺15,00)"); geçerlilik tarihi segmenti: Bugün \| Ayın 1'i \| Gelecek ayın 1'i (gerekirse takvim). Kayıttan sonra "Kaydedildi • Geri al" bildirimi.

- **Fiyat listesi ekranı:** Üstte 4 ürün sekmesi (çip). Geçerli fiyat büyük rakamla, birim, ₺/kg karşılığı, 1 yıllık değişim rozeti. Son 13 ayın basamaklı (step) fiyat grafiği. Altında fiyat geçmişi: tarih, fiyat, önceki kayda göre değişim, kaynak; "Geçerli" ve gelecek tarihliler için "Planlı" rozeti. Altta sabit "Yeni fiyat gir" butonu. Diğer menüsünde "Fiyat listesi" satırı ve finans ekranında kısa yol bulunur.

- **Yetki:** Fiyat girişi işletme sahibi ve yönetici; sınırlı personel yalnızca görüntüler. (Sürüm 3.95: çiftlik kooperatife bağlıysa süt fiyatını ve kooperatifin sattığı süt / besi / buzağı yemi torba fiyatını kooperatif belirler; bu kalemler fiyat listesinde "Kooperatif" rozetiyle yalnız gösterilir, çiftçi değiştiremez – Bölüm 43.5.13 adım 3. Sürüm 3.96: torba ağırlığı da kooperatifin torbasından gelir. Bağlı olmayan çiftlik eskisi gibi kendisi girer.)

> **3.5 eki – fiyat listesi alanları:** urun listesine dana_bicak (birim TRY_kg, karkas) eklenir; kuzu fiyatı kullanılmaz. Tabloya şu alanlar eklenir: kaynak (elle, yem_alimi, kooperatif_duyurusu, ukon), bolge (UKON için, ör. "İç Anadolu Bölgesi"), rapor_tarihi (kaynağın tarihi; gecerlilik_tarihinden ayrı), ham_veri_izi (UKON kaydında okunan satırın metni). Et fiyatları tüm işletmeler için ortak market_prices tablosunda tutulur, işletme yalnızca bölge seçer (Bölüm 27).
>
> **Sürüm 3.8 – uygulamada yapılan (canlı sitede çalışıyor):** **Fiyat listesi** ekranı (Diğer \> Fiyat listesi) uygulandı: süt (₺/kg), süt yemi, besi yemi, buzağı yemi (₺/torba) ve dana bıçak (₺/kg) için güncel fiyat, önceki fiyata göre değişim yüzdesi ve geçmiş. "Fiyat gir" formu: ürün, fiyat, geçerlilik tarihi; aynı ürün ve aynı tarih için ikinci giriş öncekini günceller.
>
> **Sürüm 4.20 – uygulamada yapılan (canlı sitede çalışıyor):** **Dana bıçak fiyatı yalnız UKON'dan gelir** (15 Aralık 2026; işletme sahibinin isteği). Fiyat listesinde Dana bıçak kartında "Yeni fiyat" düğmesi yoktur ve "Fiyat gir" formunda bu kalem çıkmaz; fiyat UKON'un haftalık tablosundan her gün kendiliğinden alınır. Fiyat henüz alınamadıysa kartta "UKON'dan henüz fiyat alınamadı" yazar. Kooperatife bağlı çiftçide süt ve yem fiyatı da kooperatiften geldiği için elle girilecek kalem kalmazsa "Fiyat gir" düğmesi hiç gösterilmez. Test: e2e fiyatkilidi.js.

## 23.3 Yem girişi: torba fiyatıyla alım ve tüketim

"Yem gir" formu iki moddan oluşur: **Alım (torba fiyatı)** varsayılan, **Tüketim** ikinci seçenek.

- **Alım alanları:** yem türü (Süt yemi, Besi yemi, Buzağı yemi; kaba yem kg ile), nereden (Kooperatif \| Bayi), torba sayısı (−/+ 1, yarım torba kabul), torba fiyatı (fiyat listesindeki geçerli fiyatla dolu gelir, değiştirilebilir; altında "Listedeki güncel fiyat ₺685,00 (01.12'den beri)" ipucu), kg karşılığı ("10 torba = 500 kg") ve canlı toplam (torba × torba fiyatı).

- Yazılan torba fiyatı listedekinden farklıysa "Bu fiyatı fiyat listesine de kaydet" anahtarı görünür (varsayılan açık). Açıksa o tarihli, kaynağı yem_alimi olan fiyat kaydı oluşur.

- **Kaydetme tek veritabanı işlemidir (transaction) ve idempotency anahtarı taşır:** (1) feed_purchases kaydı; (2) stok hareketi: +kg; (3) yem gideri, kaynağa bağlı ve yalnız bir kez (Bölüm 11.3); (4) Kooperatif seçiliyse cooperative_ledger'a yem borcu: miktar (torba), birim fiyat, tutar. Bayi seçiliyse cari hesaba yazılmaz. "Geri al" bağlı tüm kayıtları birlikte iptal eder.

- **Tüketim:** Grup, birim (torba \| kg) ve miktar. Yalnızca stoktan düşer; gider oluşturmaz (yem gideri bir kez, satın almada sayılır).

## 23.4 Süt ekranı: "Süt ekle" ve "Tanktaki sütü teslim et"

- **Tank kartı (ekranın üstünde):** tanktaki süt (L), güncel fiyatla yaklaşık değer, doluluk göstergesi (% ve tank görseli; kapasite Ayarlar'dan), son teslimat tarihi ve kabul edilen litre (Sürüm 4.46: kg gösterimi kalktı).

- **İki ana buton:** "Süt ekle" (ana renk) ve "Tanktaki sütü teslim et" (toprak rengi). Tank boşsa teslim butonu pasif ve nedeni yazılı.

- **Süt ekle:** Günlük süt giriş formu (Bölüm 9.1) ekranda kapalı durur; butona basınca açılır, kaydedince veya kapatınca kapanır. Formda "Tanka eklenecek (satışa ayrılan)" miktar, güncel süt fiyatı ve tahmini değer ile "Fiyatı değiştir" kısa yolu bulunur. Kayıttan sonra tank bakiyesi satışa ayrılan süt kadar artar; aynı günün kaydı düzenlenirse yalnızca fark kadar değişir.

- **Tanktaki sütü teslim et (alttan açılan panel):** tanktaki L; teslim edilen litre (kooperatifin fişindeki litre); kooperatifin kabul ettiği litre (fişteki miktar; boşsa teslim edilen); süt fiyatı ₺/L (geçerli fiyat, teslimata sabitlenir); canlı tutar = kabul litre × fiyat (Sürüm 4.46: süt yalnız litre). Aktif süt bekleme süresi olan hayvan varsa "Bu hayvanların sütü ayrı tutuldu" onayı zorunludur (Bölüm 9.3).

**Güncelleme (Sürüm 4.46, sahibin kararı):** bu panelde tanktaki litre, teslim edilen L, kabul edilen L ve ₺/L fiyat girilir; tutar = kabul edilen litre × fiyat.

- **Doğrulama:** teslim edilen \> tanktaki süt → engel ve açıklama; kabul \> teslim → engel; fiyat ≤ 0 → engel. Hata mesajı alanın altında, sade Türkçe.

- **Kaydetme:** milk_deliveries kaydı (teslim_kg, kabul_kg, birim_fiyat, fiyat kaydı kimliği, katsayı, tutar); cooperative_ledger'a süt alacağı (kabul litre × fiyat; teslim_kg/kabul_kg sütun adları geriye uyum için kaldı, litre tutar, katsayı 1) ve tahakkuk süt geliri, her ikisi kaynak kimliğiyle tek kez; tank bakiyesi teslim edilen litre kadar düşer; teslim ile kabul arasındaki fark mutabakat farkı olarak saklanır (Bölüm 10.1). "Geri al" hepsini geri alır.

## 23.5 Teslim edilen süt tutarı grafiği

- Süt ekranında "Teslim edilen süt tutarı" kartı. Sağ üst köşede aralık seçici: **Günlük \| Haftalık \| Aylık \| Yıllık.** Seçim sayfa yenilenmeden uygulanır ve kullanıcı bazında hatırlanır.

- Günlük: son 14 gün; Haftalık: son 12 hafta (hafta pazartesi başlar); Aylık: son 12 ay; Yıllık: kayıtlı yıllar. Sütun yüksekliği teslimat tutarı (₺); ipucunda tutar ve kg birlikte.

- Grafiğin üstünde seçili aralığın toplam tutarı, toplam kg ve ortalama ₺/kg. Kaynak cooperative_ledger süt hareketleridir; böylece grafik ile karne her zaman aynı sonucu verir.

## 23.6 Kooperatif aylık karnesi ve ekstresi

- **Ay seçici:** başlıkta ay adı ve tarih aralığı, önceki/sonraki ay okları; içinde bulunulan aydan sonrası kapalı.

- **Ay sonu bakiye:** büyük rakam ve "Kooperatiften alacak / Kooperatife borç" rozeti.

- **Aylık karne tablosu (Bölüm 10.4 formülü):** önceki aydan devreden; teslim edilen süt (litre, ortalama ₺/L, tutar); kooperatiften alınan yem (torba, tutar); tahsilat; kooperatife ödeme; kesintiler (aidat, stopaj); ay sonu bakiye.

- **Yem alımları tablosu:** yem türüne göre torba sayısı, ağırlıklı ortalama torba fiyatı, tutar ve toplam.

- **Hareketler:** yeniden eskiye; her satırda simge, açıklama, tarih, "miktar × birim fiyat", işaretli tutar (yeşil +, kırmızı −) ve o hareket sonrası yürüyen bakiye. Filtre çipleri: Tümü, Süt, Yem, Ödeme, Kesinti. Listenin sonunda "Önceki aydan devreden" satırı.

- **İşlemler:** "Ödeme" (tahsilat, kooperatife ödeme, kesinti girişi) ve "Yem alımı gir" butonları altta sabit. Üst çubukta ekstre dışa aktarma: CSV (noktalı virgül ayraç, Türkçe ondalık) ve Excel; aylık ve yıllık. PDF ekstre Aşama 2.

- **Devreden hesabı:** ayın ilk gününden önceki tüm hareketlerin toplamı. İsteğe bağlı ay kapatma yapılırsa kapanış tutarı cooperative_month_close tablosuna yazılır; kapanmış ayda değişiklik yalnızca yetkili kullanıcı, gerekçe ve denetim kaydıyla yapılır ve sonraki ayların devredeni yeniden hesaplanır.

> **3.5 eki:** Devir, açılış bakiyesi, ay kapanışı ve karnenin A/B/C düzeni Bölüm 35'te ayrıntılandırılmıştır ve bu bölümdeki karne tablosunun yerine geçer.

## 23.7 Finans: aylık süt – yem kâr/zarar

- Finans ekranının en üstünde **"Süt – yem kâr/zarar"** kartı; kendi ay seçicisi vardır (varsayılan son tamamlanmış ay).

- Satırlar: geçen aydan devreden bakiye (kooperatif cari); teslim edilen süt (litre, ortalama ₺/L, tutar); alınan yem (toplam torba ve türlere göre dağılım, tutar); **Süt − yem net sonuç** ve "Kâr / Zarar" rozeti; süt gelirinin yüzde kaçının yeme gittiğini gösteren çubuk (%55 üstü turuncu, %70 üstü kırmızı; eşikler Ayarlar'dan); tahsilat, ödeme ve kesintiler toplamı; ay sonu bakiye (sonraki aya devreden).

- Kartın altında "Bu ayın ekstresini aç" butonu. Ekranda bir cümleyle şu ayrım yazılır: bu kart kooperatif cari hesabı ve süt–yem dengesini gösterir; işletmenin tüm giderleri dahil net kârı aylık dökümdedir (Bölüm 11.4).

- Finans ekranında ayrıca son 6 ay gelir/gider grafiği ve son ayın dökümü bulunur: süt geliri (kg ile), diğer gelirler, yem gideri, kooperatif kesintileri, veteriner/ilaç, diğer giderler, net sonuç.

## 23.8 Veri modeli ekleri

| **Tablo**                                | **Önemli alanlar**                                                                                                             | **Kural**                                             |
|------------------------------------------|--------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------|
| price_entries                            | urun, birim, torba_kg, fiyat, gecerlilik_tarihi, kaynak                                                                        | price_at() fonksiyonu; geçmiş kayıtlar değişmez       |
| feed_purchases                           | yem_id, tedarikci_tipi, torba, torba_kg, torba_fiyati, tutar, belge, price_entry_id                                            | Stok + gider + (kooperatifse) cari tek işlemde        |
| milk_deliveries (Bölüm 9.2 genişletilir) | teslim_kg, kabul_kg, kg_l_katsayi, birim_fiyat, price_entry_id, tutar, kalite değerleri                                        | Tutar kayıt anında sabitlenir                         |
| milk_tank_movements / görünüm            | tarih, giris_l, teslim_l, dokulen_l, bakiye_l                                                                                  | Bakiye negatif olamaz                                 |
| cooperative_ledger                       | tarih, tur (süt, yem, tahsilat, ödeme, kesinti, mahsup), kaynak_tablo, kaynak_id, miktar, birim, birim_fiyat, tutar (işaretli) | (kaynak_tablo, kaynak_id) benzersiz: çift kayıt olmaz |
| cooperative_month_close                  | ay, devreden, kapanis, kapatan, kapatma_zamani                                                                                 | İsteğe bağlı ay kapatma                               |

- Ayarlar'a eklenecekler: süt kg/L katsayısı, tank kapasitesi, varsayılan torba ağırlığı, yem/süt oranı uyarı eşikleri, ekstre dışa aktarma biçimi.

- Tüm yeni tablolarda farm_id, RLS, created_by, created_at ve denetim kaydı zorunludur (Bölüm 3.2).

> **3.5 eki:** Bayiden alınan yem için tedarikçi cari hesabı (suppliers, supplier_ledger), et fiyatları (market_prices), rasyonlar, hayvan bazlı süt kayıtları, açılış bakiyesi ve ay kapanışı tabloları Bölüm 30.1'de tanımlıdır. Aşama yerleşiminin bağlayıcı hâli Bölüm 32'dedir.

## 23.9 Aşama yerleşimi

- **Aşama 1B:** fiyat listeleri ve fiyat gir formu, torba fiyatıyla yem alımı, Süt ekranında "Süt ekle" ve tank teslimatı akışı.

- **Aşama 1C:** kooperatif aylık karne ve ekstre (CSV/Excel), teslim edilen süt tutarı grafiği, finanstaki süt–yem kâr/zarar kartı, ana paneldeki bakiye kartı, Güncel rakamlar şeridi, gelir–gider ve aylık fiyat grafikleri.

## 23.10 Telefonda açılma, internetsiz çalışma ve tarayıcı uyumluluğu

> **Neden:** Arayüz prototipi telefonda doğrudan açıldığında ikonlar ve grafikler görünmedi. Sebepler: ikon ve grafik kütüphanelerinin çalışma anında internetten (CDN) yüklenmesi, ekran ayarı (viewport) ve karakter kodlaması etiketlerinin eksik olması, dar ekranda taşan öğeler yüzünden tarayıcının sayfayı uzaklaştırması. Aşağıdaki kurallar bu sorunların ürünün hiçbir sürümünde tekrar etmemesi içindir.

**A. Dış bağımlılık yasağı**

- Çalışma anında hiçbir dosya üçüncü taraf sunucudan (unpkg, jsDelivr, cdnjs, Google Fonts vb.) yüklenmez. (İstisna, Sürüm 3.97: kooperatif konum haritasının karo resimleri OpenStreetMap'ten gelir; harita kodu pakete gömülüdür, yalnız o kartta yüklenir ve internet yoksa yalnız harita boş kalır.) İkonlar (lucide-react), grafik bileşenleri ve yazı tipi (Inter, yerel woff2) derleme aracıyla (Vite) uygulama paketine dahil edilir; yalnızca kullanılan ikonlar pakete girer (tree-shaking).

- Yazı tipi yüklenemezse sistem yazı tipine düşülür (font-display: swap ve tam yedek yazı tipi listesi); metin hiçbir zaman görünmez kalmaz.

- PWA service worker'ı uygulama kabuğunu, ikonları, yazı tipini ve grafik kodunu ilk açılışta önbelleğe alır; sonraki açılışlar internetsiz de ekranı çizer (veri senkronizasyonu Bölüm 3.3 kurallarına tabidir). (Durum, 13 Aralık 2026: henüz yapılmadı; uygulamada service worker yok – Bölüm 41.3 madde 8d. Güncelleme, Sürüm 4.09: yapıldı – Bölüm 3.3'teki kutu.)

- **Uygulama dosyalarının önbelleği (Sürüm 3.93):** /assets altındaki dosyaların adında içerikten üretilen bir iz bulunur; bu yüzden tarayıcıya bu dosyaları bir yıl saklaması ve yeniden sormaması söylenir (vercel.json: Cache-Control: public, max-age=31536000, immutable). index.html her açılışta yeniden doğrulanır; yeni sürümde dosya adları değiştiği için telefon yine güncel sürümü alır. Bu, internetsiz açılışın yerini tutmaz; yalnız açılışı hızlandırır ve veri harcamasını azaltır.

**B. Grafikler**

- Grafikler SVG ile çizilir (Recharts veya eşdeğeri, pakete gömülü; ya da hafif özel SVG bileşeni). Canvas tabanlı ve ağır kütüphanelerden kaçınılır; grafik kodu yalnızca grafik gösteren ekranda yüklenir (lazy load).

- Renkler tema belirteçlerinden (CSS değişkenleri) alınır; böylece açık, koyu ve güneş modunda kendiliğinden doğru görünür.

- Grafik kabın gerçek genişliğine göre çizilir ve ekran boyutu değiştiğinde (telefon yan çevrilince) yeniden çizilir. Yükseklik sabittir: ana grafikler 220 px, pasta grafikleri 150 px.

- Eksen: tüm değerler pozitifse alt sınır 0'dır; sütun grafikler her zaman 0'dan başlar. Eksen etiketleri birimlidir (L, ₺, ₺b = bin). X ekseni etiketleri sığmıyorsa aralıklı gösterilir, üst üste binmez.

- Dokunma: grafiğe dokununca en yakın noktanın/sütunun bilgi kutusu açılır ve parmak kalkınca kapanmaz; kutu grafiğin içinde kalacak şekilde sağa/sola yerleşir. Masaüstünde fare üzerindeyken gösterilir. Kayıt olmayan günde "Kayıt yok" yazar.

- Pasta dilimlerine ve lejant satırlarına dokunulabilir; her dokunmatik hedef Bölüm 4.3 ölçülerine uyar.

**C. Sayfa iskeleti ve uyumluluk**

- index.html'de mutlaka: \<!doctype html\>, lang="tr", \<meta charset="utf-8"\>, \<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"\> ve theme-color. Güvenli alan boşlukları env(safe-area-inset-\*) ile verilir.

- Tarayıcı hedefi (browserslist): Android Chrome/WebView 64+, iOS Safari 12+, güncel Firefox ve Edge. Derleme bu hedeflere göre kodu dönüştürür (?? ve ?. gibi yeni sözdizimi otomatik çevrilir). Eski tarayıcıda olmayan API'ler kullanılmadan önce varlığı kontrol edilir (ör. matchMedia için addEventListener yoksa addListener).

- JavaScript çalışmazsa: sayfada önceden yazılmış "Yükleniyor…" kutusu ve \<noscript\> mesajı, kullanıcıya dosyayı/uygulamayı Chrome veya Safari ile açmasını söyler. WhatsApp, Dosyalar ve Drive önizlemeleri JavaScript çalıştırmaz; bu durum yardım metninde de anlatılır.

- Hata sınırı (React Error Boundary) ve genel hata yakalayıcı: beklenmeyen hata olduğunda boş ekran yerine "Bir sorun oluştu • Yeniden yükle" kutusu gösterilir ve hata ayrıntısı (ekran, tarayıcı, sürüm) kayda alınır. (Durum: hata sınırı Sürüm 3.53'te yapıldı; ayrıntı Sürüm 5.7'den beri sunucuya da kaydedilir, yönetim panelindeki "Sorunlar" sayfasında görünür.)

**D. Dar ekranda taşma yasağı (320 px'e kadar)**

- Sayfa hiçbir ekranda yatay kaymaz; yalnızca kaydırmalı grafik kartı, fiyat şeridi ve tablolar kendi kapları içinde yatay kayabilir. Mobil tarayıcı taşma olduğunda sayfayı uzaklaştırdığı için bu kural tüm düzeni korur.

- Durum rozetleri satıra sığmazsa alt satıra geçer (white-space: normal; max-width: 100%); metin kesilmez, ekrandan taşmaz.

- Segment düğme grupları (Günlük \| Haftalık \| Aylık \| Yıllık gibi) kart genişliğini aşamaz; 400 px altında düğme iç boşluğu ve yazı boyutu küçülür, gerekirse grup iki satıra kırılır.

- Süre çubuğu kilometre taşı etiketleri (ör. "Hazırlık 269. gün") çubuğun kenarında ise içe hizalanır; ilk etiket sola, son etiket sağa yaslanır.

- Liste satırlarında ve esnek düzenlerde metin içeren her öğeye min-width: 0 verilir; uzun isim ve küpe numaraları satır içinde kırılır.

- Üst kart (bakiye kartı) 360 px altında yazı boyutlarını küçültür (başlık 20 px, bakiye 30 px); işletme adı tek satırda üç nokta ile kısalır.

**E. Kabul**

- Her sürüm yayınından önce otomatik test (Playwright) internet kapalıyken 320, 375 ve 390 px telefon boyutlarında tüm sekmeleri ve alt ekranları açar; her ekranda yatay taşma olmadığını, tüm ikonların ve grafiklerin çizildiğini, sayfa hatası oluşmadığını doğrular. Ayrıca koyu tema ve yatay ekran denenir. Test listesi Bölüm 22'dedir.

- Otomatik teste ek olarak en az bir gerçek iPhone (Safari) ve bir gerçek Android telefon (Chrome) ile Bölüm 4.11 saha testi yapılır.

# 24. GELİŞTİRME ARACINA SON TALİMAT

**İlgili bölümler:** 38, 41.4 (bkz. Konu haritası).

> **Güncellendi:** Bu talimat Bölüm 38 "Güncellenmiş son talimat" ile genişletilmiştir. Çelişki hâlinde Bölüm 38 geçerlidir; bu bölümdeki çıktı listesi Bölüm 38'deki listeye dahildir.

Önce bu belgeyi analiz et ve aşağıdaki çıktıları hazırla:

1.  Sistem mimarisi ve modül bağımlılıkları.

2.  Veritabanı ER diyagramı ve tablo/alan ilişkileri (hayvan, ebeveyn bağlantıları, üreme olayları, doğum ve yavrular, süt günlük kaydı, tank, teslimat, yem tanımı ve hareketleri dahil).

3.  Üreme durumu için durum makinesi (Genç / Dinlenmede → Kızgınlık izlemede → Tohumlandı → Gebe → Doğum → Dinlenmede) ve her geçişte oluşan hatırlatmalar; tarih hesaplarının (21 gün, 40 gün, 60 gün, 223 gün, 283 gün) tek bir yardımcı modülde ve birim testleriyle yazılması.

4.  farm_id temelli erişim modeli ve RLS politika planı.

5.  Kullanıcı rolleri ve işlem bazlı yetki matrisi.

6.  Tasarım sistemi dosyası (design-system.md): belirteçler, Bölüm 4.6 bileşen listesi ve her bileşenin durumları.

7.  Aşama 1A, 1B ve 1C ekran akışları ve mobil wireframe planı (grafik kartı, pasta grafikleri, gebelik seviye çubuğu, doğum ve toplu tohumlama ekranları dahil).

8.  Aşama 1 geliştirme görev listesi ve test planı.

**Arayüz çalışma yöntemi:** Sayfa sayfa değil, bileşen bileşen ilerle. Önce belirteçleri ve bileşenleri kur, her birini boş, yükleniyor, hata ve dolu durumlarıyla göster; sonra ekranları yalnızca bu bileşenlerle oluştur. Yeni bir görsel karar gerektiğinde bileşene ekle, ekranda tek seferlik stil yazma. Her ekranı 360 px genişlikte, koyu temada ve yazı büyütülmüş hâlde kontrol et. Örnek metin (lorem ipsum) kullanma; gerçek Türkçe etiketler yaz.

Bu plan onaylandıktan sonra Aşama 1A'dan başlayarak geliştir. Önce veritabanı ve güvenlik temellerini kur; ardından modülleri sırayla tamamla. Her modül için çalışan ekleme, görüntüleme, düzenleme, iptal/düzeltme, filtreleme ve raporlama akışlarını test et. Tamamlanmayan özellikleri sahte buton veya statik ekran olarak bırakma; eksik olduğunu açıkça belirt.

Kod, veritabanı migration dosyaları, RLS politikaları, örnek/demo veri seed dosyaları, kurulum talimatları ve test sonuçları proje içinde düzenli tutulmalıdır. Gizli anahtarlar kaynak koda yazılmamalı; ortam değişkenleri kullanılmalıdır.

Son ürün basit bir kayıt defteri gibi değil, profesyonel bir tarım teknolojisi şirketinin geliştirdiği modern bir SaaS platformu gibi görünmelidir. Bununla birlikte çiftçinin ahırda telefonu tek elle kullanırken birkaç saniyede temel işlemleri yapabilmesi en önemli tasarım ölçütüdür.

# SÜRÜM 3.4–3.5 – KAPSAM GENİŞLETME VE TUTARLILIK EKİ

Bu ek, Sürüm 3.3'ün hiçbir mevcut gereksinimini kaldırmaz veya daraltmaz. Sürüm 3.3'teki tüm modüller, alanlar, iş akışları, güvenlik hükümleri, aşamalar ve 70 kabul testi korunur. Bu ek hükümler ilgili eski bölümlere ilave edilir; ilgili eski bölümlerin sonuna çapraz referans notları (yeşil kutular) konmuştur. Çelişki hâlinde yalnızca aynı konuyu doğrudan düzenleyen daha yeni ve daha açık hüküm uygulanır; diğer tüm eski hükümler yürürlükte kalır.

**Uygulama adı ve marka:** Uygulamanın adı **Agrovia**, sloganı "Akıllı Çiftlik Yönetim Platformu"dur. Logo ve amblem işletme sahibi tarafından verilmiştir (inek, yaprak, ahır ve devre çizgili amblem; lacivert ve yeşil tonlar). Uygulama adı platform düzeyindedir ve kodda tek bir marka sabitinden okunur; işletme adı (şimdilik örnek: "Yeşilova Çiftliği") her işletmenin kendi alanıdır ve Ayarlar'dan değiştirilir. Uygulama adı ve logo giriş ekranında, tarayıcı sekmesinde, telefon ana ekran simgesinde ve e-postalarda; işletme adı üst çubukta, giriş ekranında, karnede, raporlarda ve dışa aktarılan dosyalarda görünür (Bölüm 40.1).

Arayüz, veri modeli açıklamaları ve kullanıcıya görünen tüm metinler Türkçedir. İlk işletme senaryosu 20 hayvan (15 sağmal + 5 besi), 3 kullanıcı ve mobil öncelikli kullanım olarak korunur; mimari 500–1.000 hayvan ve çok işletmeli SaaS ölçeğine hazırlanır.

> **Sürüm 3.5'te giderilen çelişkiler:** (1) 4.10'daki 500 hayvan hedefi 1.000'e çıkarıldı. (2) 4.11'deki 15 sn süt girişi hedefi yalnız tank bazlı mod içindir; hayvan bazlı mod için ayrı hedef konuldu. (3) 11.5 "Masraf ve Kârlılık" ile 28 "Yaşam Boyu Maliyet" tek sekmede birleşti. (4) Bayiden yem alımı için tedarikçi cari hesabı veri modeline eklendi. (5) Fiyat listesine et fiyatı alanları eklendi. (6) 3.4'te boş kalan takip modu ve aşama tabloları dolduruldu. (7) "Güneş modu" anahtarı Güneş temasına dönüştü. (8) Son talimat tekleştirildi (Bölüm 38). (9) Kooperatif devri ve açılış bakiyesi kuralları netleştirildi (Bölüm 35).

# 25. GELİŞMİŞ AYARLAR VE İŞLETME ÇALIŞMA MODLARI

**İlgili bölümler:** 19, 5, 9, 13 (bkz. Konu haritası).

Ayarlar ekranı iki seviyeli düzenlenir: Temel Ayarlar ve Gelişmiş Ayarlar. Gelişmiş Ayarlar; işletmenin fiilî ekipmanına, kayıt alışkanlığına ve takip ayrıntısına göre modül davranışını belirler. İlk kurulumda sihirbaz (Bölüm 5) bu seçimleri sorar; sonradan değiştirilebilir. Ayar değişiklikleri tarih, kullanıcı, önceki değer ve yeni değerle denetim kaydına (configuration_history) alınır. Gelişmiş Ayarlar'ı yalnızca işletme sahibi ve yetkili yönetici değiştirebilir.

## 25.1 Bağımsız takip modu seçicileri ve gelişmiş ayarlar

Süt ve yem takip modları birbirinden tamamen bağımsızdır. Kullanıcı sütü toplu takip ederken yemi hayvan bazında; sütü hayvan bazında takip ederken yemi grup bazında takip edebilir. Bir modun seçilmesi diğerini otomatik değiştirmez. Seçim ekranında her seçenek büyük bir kart (radyo düğmesi + başlık + bir cümlelik açıklama) olarak gösterilir; değişiklik öncesinde etkilerini listeleyen onay paneli açılır (Bölüm 25.6).

| **Ayar**                                                       | **Seçenekler**                                     | **Varsayılan**     | **Etkilediği ekran ve hesaplar**                                                                               |
|----------------------------------------------------------------|----------------------------------------------------|--------------------|----------------------------------------------------------------------------------------------------------------|
| Süt takip yöntemi                                              | Tank bazlı toplu takip \| Hayvan bazlı takip       | Tank bazlı         | Süt ekle formu, tank girişi, ilaçlı süt ayrımı, hayvan kartı Süt sekmesi, hayvan başı verim ve gelir raporları |
| Yem takip yöntemi                                              | Grup bazlı \| Hayvan bazlı                         | Grup bazlı         | Rasyon ekranı, günlük tüketim, stok düşümü, stok tahmini, hayvan başı yem maliyeti                             |
| Hayvan bazlı ölçüm sıklığı                                     | Her sağım \| Haftada bir ölçüm günü                | Her sağım          | Yalnız hayvan bazlı süt modunda; ölçüm günü dışında toplu giriş                                                |
| Süt kg/L katsayısı (Sürüm 4.46’da kaldırıldı; her işletmede 1) | 0,98 – 1,06                                        | 1,03               | Teslimat kg hesabı, tank değeri, kooperatif tutarı                                                             |
| Tank kapasitesi                                                | litre                                              | 1.500 L            | Tank doluluk göstergesi ve uyarısı                                                                             |
| Kooperatif açılış bakiyesi                                     | tutar + yön (alacak/borç) + tarih                  | 0 ₺                | İlk ayın devredeni (Bölüm 35)                                                                                  |
| Stok uyarı eşikleri                                            | gün (3 kademe)                                     | 14 / 7 / 3 gün     | Sipariş planla / Kritik / Acil uyarıları                                                                       |
| Hedef stok günü                                                | gün                                                | 30 gün             | Sipariş önerisi miktarı                                                                                        |
| Tahmin yöntemi                                                 | Aktif rasyon \| Son 7 gün \| Son 30 gün            | Aktif rasyon       | Kalan gün ve bitiş tarihi                                                                                      |
| Et fiyatı bölgesi                                              | UKON bölgeleri                                     | İç Anadolu Bölgesi | Güncel rakamlar şeridindeki dana bıçak fiyatı                                                                  |
| Tema (kullanıcı ayarı)                                         | Sistem \| Klasik Çiftlik \| Gece \| Güneş \| Doğal | Sistem             | Tüm arayüz renkleri (Bölüm 31)                                                                                 |
| Yazı boyutu (kullanıcı ayarı)                                  | Normal \| Büyük \| Çok büyük                       | Normal             | Tüm metinler (Bölüm 31.4)                                                                                      |

> **Sürüm 3.58 – uygulamada yapılan (canlı sitede çalışıyor):** **Besi takibi Gelişmiş ayarlara alındı ve varsayılan kapalı** (işletme sahibinin kararı). Ayarlar › Gelişmiş ayarlar › **Besi takibi** anahtarı (yalnız sahip/yönetici değiştirir, işletmedeki herkes için geçerli). Kapalıyken Diğer menüsünde Besi görünmez, /besi adresi "Besi takibi kapalı – Ayarlar'dan açın" der, hayvan sayfasında Tartım düğmesi ve Tartım kartı gizlenir. Kapatmak tartım kayıtlarını silmez; açınca hepsi görünür. Ayar farm_settings.besi_acik sütununda (20261225000001_besi_ayar.sql); dosya çalıştırılmadan besi kapalı görünür ve Ayarlar "SQL eki gerekli" der. Deneme modunda da başta kapalıdır.

## 25.2 Süt takip yöntemi – Hayvan bazlı süt takibi

- Her sağmal hayvan için sabah ve akşam süt miktarı ayrı ayrı litre olarak kaydedilebilir; tek sağım veya günlük toplam girişi de desteklenir.

- **Giriş ekranı:** Sağmal ineklerin listesi; her satırda fotoğraf, küpe no, isim ve iki sayı alanı (Sabah L, Akşam L). Liste işletmenin sağım sırasına göre dizilebilir (sıra Ayarlar'dan sürükleyerek veya numara vererek belirlenir). Sayı yazılıp "İleri"ye basılınca imleç sıradaki ineğin alanına geçer. Dünkü değer alanın içinde gri öneri olarak görünür. Ekranın altında canlı özet: "Ölçülen 13/13 inek • Toplam 262,5 L • ilaçlı 12 L • Tanka eklenecek 250,5 L".

- **Hız hedefi:** 15 sağmal inek için bir sağımın girişi en fazla 2 dakika sürmelidir (Bölüm 4.11'e ek).

- Hayvan seçimi küpe numarası, isim ve fotoğrafla yapılır. Birden fazla hayvan için toplu giriş yapılabilir; her hayvan için ayrı kaynak kayıt (cow_milk_records) oluşur.

- **İlaçlı süt:** Bu modda süt hayvan başına ölçüldüğü için ilaç bekleme süresindeki ineğin satırı kırmızı zeminli gösterilir ve ölçülen sütü tanka eklenmez; otomatik olarak "ilaç bekleme nedeniyle ayrı tutulan" miktara yazılır. Kullanıcı yine "Bu hayvanların sütü ayrı tutuldu" onayını verir.

- Hayvan bazlı ölçüm açıkken sistem hayvan başına günlük, haftalık, aylık ve laktasyon toplamı; ortalama günlük verim; en yüksek/en düşük gün; laktasyon eğrisi ve sağım geçmişi raporlarını üretir.

- Toplam hayvan sütü ile tankta ölçülen toplam süt arasında fark varsa "ölçüm/tank farkı" olarak gösterilir. Fark otomatik olarak herhangi bir hayvana dağıtılmaz.

- Bu modda da tank takibi, süt kullanım ayrımı (buzağı, harici, dökülen), ilaç bekleme süresi, teslimat, kabul miktarı, litre-kg dönüşümü ve kooperatif cari bağlantısı korunur.

- Bir hayvanın sütü ölçülmemişse sıfır üretim varsayılmaz; "ölçülmedi" olarak işaretlenir. Eksik veri tahminle doldurulmaz.

> **Sürüm 3.22 – uygulamada yapılan (canlı sitede çalışıyor):** **Hayvan bazlı süt girişi** (Ayarlar \> Gelişmiş ayarlar'da süt takip yöntemi "Hayvan bazlı" seçiliyken).

- **Süt ekle** "Süt ekle – hayvan bazlı" ekranını açar: tarih, **Sabah \| Akşam** seçimi (saat 13'ten önce sabah, sonra akşam gelir), aktif ve sağmal ineklerin listesi (fotoğraf, küpe, isim, litre alanı). Liste küpe numarası sırasındaydı; Sürüm 3.26'dan beri işletmenin belirlediği sağım sırasıyla gelir (aşağıdaki 3.26 kutusu).

- Her alanda **dünkü aynı sağımın değeri gri öneri** olarak görünür; telefon klavyesinde "İleri"ye (Enter) basınca imleç sıradaki ineğe geçer. **"Boşları dünküyle doldur"** düğmesi boş alanlara dünkü değeri yazar (2 dakika hedefi için).

- Boş bırakılan inek **"ölçülmedi"** sayılır; sıfır veya tahmin yazılmaz. Daha önce ölçülmüş bir ineğin değeri silinirse kaydı silinmez, litresi boş (ölçülmedi) olarak güncellenir. Bir sağımda 60 L'den fazlası kabul edilmez.

- **İlaç bekleme süresindeki inek** satırı kırmızı zeminlidir ("İlaçlı, tanka katılmaz"); ölçülen sütü otomatik olarak günün "ilaçlı süt" miktarına yazılır. Böyle inek varsa "Bu ineklerin sütünü ayrı tuttum" onayı olmadan kaydedilmez.

- Canlı özet: "Ölçülen 13/13 inek • Bu sağım 170,5 L • İlaçlı (ayrı) • Tanka eklenecek"; altta günün tamamı için buzağıya / ev-harici / dökülen alanları ve "Günün toplamı, sabah/akşam, günün tanka gideni".

- **Günün toplamı (milk_days):** bir sağımda hayvan ölçümü varsa o sağımın litresi ölçümlerin toplamıdır; ölçüm olmayan sağımda daha önce toplu girilen değer korunur. O gün daha önce "günlük toplam" girilmişse ekran uyarır ve kaydedince toplam ölçümlerden yeniden kurulur. Her inek için ayrı kaynak kayıt cow_milk_records tablosuna (hayvan, tarih, sağım benzersiz) yazılır; yalnız değişen ölçümler gönderilir. Tank ve kooperatif bağlantısı günün kaydı üzerinden eskisi gibi çalışır.

- "Bunun yerine günün toplamını gir" bağlantısı eski toplu formu açar; o günün hayvan ölçümleri varsa "buradan girilen toplam günün toplamının yerine geçer, ineklerin ölçümleri silinmez" uyarısı görünür.

- **Hayvan kartı – Süt bölümü** (inekler): günlük ortalama, en yüksek ve en düşük gün, tam ölçülen gün sayısı (son 120 gün) ve son 14 günün sabah/akşam/toplam tablosu. Bir sağımı ölçülmemiş gün "ölçülmedi" ve \* ile gösterilir, ortalamaya katılmaz. Tank bazlı modda ve ölçümü olmayan inekte "Hayvan bazlı ölçüm kapalı" açıklaması ve Ayarlar bağlantısı görünür (25.3).

- İşlem geçmişinde "Süt ölçümü: TR34 0002 – 14,5 L (4 Aralık sabah)" ve "Süt ölçümü düzeltildi: 12 L → ölçülmedi" gibi görünür.

- Veritabanı değişikliği gerekmedi (tablo ve yetkiler temel şemada vardı). Kalanlar: Ayarlar'dan sağım sırası, haftalık ölçüm günü alt seçeneği, tek sağım girişi, ölçüm/tank farkı gösterimi, laktasyon eğrisi ve hayvan başı süt geliri raporları (Bölüm 17, 25.2). (Sağım sırası, ölçüm/tank farkı ve laktasyon eğrisi Sürüm 3.26'da yapıldı.)

> **Sürüm 3.26 – uygulamada yapılan (canlı sitede çalışıyor):** **Hayvan bazlı süt – sağım sırası, ölçüm/tank farkı, laktasyon eğrisi.**

- **Sağım sırası:** Ayarlar \> Gelişmiş ayarlar \> "Sağım sırası" (yalnız hayvan bazlı takipte, sahip/yönetici) veya Süt ekle ekranındaki "Sırayı değiştir". Her inek ▲ ▼, en üste / en alta düğmeleriyle ya da sıra numarası yazılarak taşınır; "Küpe sırasına diz" de var. Süt ekle listesi bu sırayla gelir; listede olmayan yeni sağmal inek sona küpe sırasıyla eklenir, kuruya çıkan ineğin yeri saklanır. Personel sırayı görür, değiştiremez. Veritabanı: 15. dosya 20261216000001_sagim_sirasi.sql (farm_settings.sagim_sirasi). Dosya çalışmadan sıra küpe numarasına göre kalır.

- **Ölçüm/tank farkı:** "Tankı say / düzelt" ekranında girilen miktarla hesaplanan arasındaki fark canlı gösterilir (eksi kırmızı, artı turuncu, yüzde ile). Hayvan bazlı takipte adı "Ölçüm/tank farkı"dır ve 5 L ve %2'den büyük farkta "Fark hiçbir ineğe dağıtılmaz; ölçülmeyen inek, dökülen/buzağıya verilen süt veya ölçüm hatası olabilir" uyarısı çıkar. Teslimat ekranında da teslim edilen kg ile tanktaki hesaplanan kg farkı görünür.

- **Laktasyon:** inek kartındaki Süt bölümünde "Bu laktasyon: N. gün • ölçülen toplam (gün sayısı)", "Son 7 gün / bu ay" toplamları ve **laktasyon eğrisi** (doğumdan bu yana haftalık günlük ortalama; yalnız iki sağımı ölçülmüş günler; ölçülmeyen hafta boş kalır, tahmin yapılmaz; tepe haftası yazılır). Ölçüme başlamadan önceki haftalar grafikte gösterilmez.

- Deneme modu: örnek ineklerin son 120 günlük sabah/akşam ölçümleri laktasyon eğrisine uygun üretilir, ara sıra bir sağım "ölçülmedi" bırakılır.

- Kalanlar (gereksinim duruyor): haftalık ölçüm günü alt seçeneği, tek sağım girişi, hayvan başı süt geliri raporu (Bölüm 17). (Üçü de Sürüm 4.35'te yapıldı; aşağıdaki kutu.)

- Testler: birim testi src/domain/inekSut.test.ts (6), veritabanı testi 28, tarayıcı testi tests/e2e/hayvansut.js (8 senaryo).

> **Sürüm 4.35 – uygulamada yapılan (canlı sitede çalışıyor):** **Hayvan bazlı süt – tek sağım, haftalık ölçüm günü, inek başı süt geliri** (15 Aralık 2026; işletme sahibi "hepsini yap" dedi). (1) **Günde kaç sağım:** Ayarlar › Gelişmiş ayarlar'da, süt takibi "Hayvan bazlı" iken "Günde kaç sağım: Sabah + akşam \| Tek sağım". Tek sağımda Süt ekle ekranında Sabah/Akşam seçimi görünmez; her ineğin günlük sütü girilir ve "tek" sağım olarak kaydedilir (cow_milk_records; günün toplamı veritabanında aynı kuralla kurulur). Bildirim "… günlük sütü kaydedildi" der; özet "Bugünkü sağım". Günün toplamı formu da tek sağımlı işletmede "Günlük toplam" seçili açılır. (2) **İnek inek ölçüm günü:** aynı yerde "İnek inek ölçüm: Her gün \| Haftada bir: Pazartesi … Pazar". Haftada bir seçilince yalnız o gün Süt ekle inek listesini açar; diğer günler günün toplamı formu açılır ve üstünde "İnek inek ölçüm günü Cuma. Bugün yalnız günün toplamını girmeniz yeterli." notu ile "Yine de inek inek gir" bağlantısı vardır. Süt sayfasında "Bugün ölçüm günü" veya "İnek inek ölçüm günü: …" satırı görünür. Raporlar ölçülen günlerin ortalamasını kullanır (ölçülmeyen gün sıfır sayılmaz). (3) **İnek başı süt geliri:** Raporlar › İnek başı'nda (yalnız sahip/yönetici) "₺/gün" sütunu ve "Sürünün günlük süt geliri" kutusu: ineğin tanka giden (ilaçsız) sütü × kg/L × o günkü süt fiyatı, ölçülen günlerin ortalaması; fiyatı girilmemiş gün hesaba katılmaz, tahmin yazılmaz. Haftada bir ölçen işletme için de doğrudur. Excel/PDF'te "Ölçülen sütün değeri (TL)" ve "Günlük süt geliri (TL)" sütunları (finans seçilmezse yoktur). (4) **Doğumdan geçen gün:** inek başı listede ineğin altında "doğumdan 75. gün", Excel'de "Doğumdan geçen gün" sütunu (kuru veya doğumu bilinmeyen inekte boş). İşlem geçmişi "Sağım: günde tek sağım", "İnek inek ölçüm: haftada bir, Pazartesi" yazar. **Veritabanı:** 56. dosya 20270124000001_sut_olcum_ayar.sql (farm_settings.sagim_sayisi 1/2, olcum_gunu 0–6 veya boş). Ön yüz geriye uyumlu: dosya yoksa ayarlar eskisi gibi (sabah + akşam, her gün) çalışır, kaydetmeye çalışınca dosya adı söylenir. Testler: inekSut.test (2), rapor.test (2), raporTablo.test (1), e2e sutolcum.js (6), hayvansut.js, sutek.js, rapor.js, tamrapor.js, ayar.js.
>
> **Sürüm 4.91 – uygulamada yapılan (canlı sitede çalışıyor):** **Süt düşüşü uyarısı** (23 Aralık 2026; işletme sahibinin seçimi). Yalnız hayvan bazlı süt takibi açıkken çalışır. **Karşılaştırma:** ineğin son iki sağımı (günlük toplam girilende son gün), aynı sağımların son 14 gündeki ortanca değeriyle karşılaştırılır; sabah sabahla, akşam akşamla. En az 3 eski ölçüm gerekir; haftalık ölçüm gününde son 6 hafta ve en az 2 ölçüm. **Uyarı:** en az %20 ve en az 2 L düşükse; %35 ve üstü acildir. **Uyarı verilmeyen durumlar:** tek kötü sağım, ölçülmeyen sağım (düşüş sayılmaz), ilaç beklemesi veya tedavide, kuru inek, kuruya çıkmasına 14 gün veya daha az kalan, doğumun ilk 5 günü. İlaçlı günlerin sütü olağan değere girmez. **Sürü:** en az 3 inek ve ölçülenlerin en az %40'ı birlikte düşerse inek inek değil "Sürü genelinde süt düştü" uyarısı (su, yem, sıcak, sağım makinesi, yanlış giriş); sürüden belirgin fazla düşen inek ayrıca gösterilir. **Yerler:** zil, Bugün kartı, Görevler (görev olarak verilebilir), Süt sayfası, inek kartının Süt bölümü. **Telefon:** ölçümün ertesi sabahı bir kez bildirilir, ileriki günlerde tekrar etmez. Süt düzelince veya ölçüm eskiyince (her gün ölçende 1, haftada bir ölçende 6 gün) uyarı kalkar. **Teşhis koymaz;** memeye, iştaha, ateşe ve ayaklara bakmayı, belirti varsa veterineri aramayı söyler. Eşikler ilk değerlerdir; gerçek kullanımda gözden geçirilir. Kod: src/domain/sutDusus.ts, src/components/SutDususNotu.tsx. Testler: sutDusus.test.ts, tests/e2e/sutdusus.js. Örnek veride Ceylan'ın dünkü sütü düşüktür. Veritabanı değişikliği yok.

## 25.3 Süt takip yöntemi – Tank bazlı toplu süt takibi

- İşletmenin sabah/akşam veya günlük toplam sütü hayvanlara dağıtılmadan doğrudan toplu olarak kaydedilir. Tank girişinin kaynağı günlük üretim kaydıdır.

- Bu mod, hayvan başına litre takibi bulunmayan işletmeler için varsayılandır ve Sürüm 3.3'teki davranıştır (Bölüm 9.1, 23.4).

- Hayvan bazlı süt verimi, hayvan başına süt geliri veya bireysel laktasyon grafiği üretilmez. Hayvan kartının Süt sekmesinde "Hayvan bazlı ölçüm kapalı" açıklaması ve Ayarlar'a kısa yol gösterilir.

- İlaç bekleme süresindeki hayvanlar listelenir; ayrılan süt miktarı kullanıcı tarafından toplam olarak girilir. Sistem hangi hayvanın kaç litre süt verdiğini tahmin etmez.

- Tank bakiyesi, teslimat, süt kullanım dağılımı ve kooperatif hareketleri 3.3'teki kaynak kayıtlarıyla çalışmaya devam eder.

## 25.4 Yem takip yöntemi – Hayvan bazlı yem takibi

- Her hayvan için yem türü ve günlük miktar ayrı tanımlanabilir. Kesif yem, saman, silaj, yonca ve işletmenin tanımladığı diğer yemler ayrı stok kalemleri olarak izlenir.

- Moda geçildiğinde her hayvana başlangıç olarak bağlı olduğu grubun rasyonu kopyalanır ("grup varsayılanı" etiketiyle); kullanıcı istediği hayvanı düzenler.

- Hayvanın rasyonunda her yem kalemi için kg/baş/gün miktarı, geçerlilik başlangıç tarihi ve isteğe bağlı bitiş tarihi tutulur.

- Hayvan bazlı günlük tüketim; hayvanın o tarihteki aktif rasyonu ve işletmede bulunduğu gün sayısı üzerinden hesaplanır. Rasyon değiştiğinde değişiklik tarihinden itibaren yeni rasyon uygulanır; geçmiş tüketim eski rasyonla korunur.

- Bir hayvanın tüketimi elle düzeltildiğinde miktar, tarih, gerekçe ve kullanıcı kaydedilir; stok farkı aynı işlemde düzeltme hareketiyle işlenir.

- Hayvan bazında yem maliyeti; günlük/aylık tüketim, yaşam boyu yem maliyeti ve süt/et performans analizlerine (Bölüm 28) veri sağlar.

> **Sürüm 4.49 – uygulamada yapılan (canlı sitede çalışıyor):** **Hayvan bazlı yem takibi – gelişmiş ayar, varsayılan kapalı** (dış test raporu 6, H3: seçenek kaydediliyor ama hiçbir sayfa okumuyordu; işletme sahibi "yapabilirsin ama gelişmiş ayar olsun, defaultta kapalı kalsın" dedi). (1) **Ayar:** Ayarlar › Gelişmiş ayarlar › Yem takip yöntemi: "Grup bazlı (varsayılan)" / "Hayvan bazlı (gelişmiş)"; yalnız sahip ve yönetici değiştirir, onay ekranı neyin değişeceğini anlatır, değişiklik işlem geçmişine yazılır. Kurulum sihirbazı artık yem takip yöntemini sormaz (her işletme grup bazlı başlar). (2) **Grup varsayılanı:** hayvan bazlı açılınca hayvanlar grubunun rasyonunu yemeye devam eder; rasyon her hayvana fiziksel olarak kopyalanmaz, özel rasyonu olmayan hayvanın kartında "Grup varsayılanı" etiketiyle grubun rasyonu görünür (gereksinimdeki "grubun rasyonu kopyalanır" maddesinin uygulamadaki karşılığı; grup rasyonu değişince bu hayvanlar da yenisini yer). (3) **Hayvana özel rasyon:** hayvan sayfasında "Yem (rasyon)" kartı (yalnız hayvan bazlı açıkken ve aktif hayvanda); sahip/yönetici "Özel rasyon ver" ile grubun rasyonuyla dolu gelen formu değiştirip kaydeder (kg/gün, yem başına en çok 80 kg), "Grup rasyonuna dön" ile kaldırır. Kart günlük kg ve tahmini maliyeti gösterir. Yeni rasyon bugünden geçerlidir; eski özel rasyon bugün kapanır, geçmiş korunur (başlangıç/bitiş tarihli). (4) **Stok ve tüketim:** günlük otomatik tüketimde özel rasyonu olan hayvanın yemi kendi rasyonundan, diğerlerininki grup rasyonu × hayvan sayısından düşülür. Grup bazlıya dönülünce özel rasyonlar silinmez ama kullanılmaz; tekrar açınca geri gelir. Geçmiş günlerin tüketimi geriye dağıtılmaz. (5) **Yem sayfası:** grup satırında "12 baş (+1 özel)", tabloda "Hayvana özel" satırı, "Hayvana özel rasyon (N hayvan)" listesi (hayvana gider); günlük toplam, 30 günlük maliyet, stok kalan gün ve süt başına yem maliyeti özel rasyonları da katar. (6) **Kârlılık:** hayvan başı yem maliyeti özel rasyonu olan hayvanda "hayvana özel rasyon × gün (tahmini)". Henüz yok: tüketimin hayvan bazında elle düzeltilmesi (gerekçe ile) – ihtiyaç çıkarsa eklenecek. **63. veritabanı dosyası** 20270131000001_hayvan_rasyon.sql: rasyon_hayvan_kaydet() ve yem_tuketim_isle()'nin hayvana özel rasyonu tanıyan hâli (tablo değişikliği yok). Dosya çalıştırılmadan özel rasyon kaydedilmek istenirse "dosya çalıştırılmalı" uyarısı çıkar; grup bazlı her şey eskisi gibi çalışır. Canlı veritabanında geri alınan denemeyle doğrulandı (14 sağmal × 8 kg = 112 kg; bir ineğe 3 kg özel rasyonla 107 kg; yetkisiz kullanıcı engellenir). **Ayrıca:** Yem sayfasındaki "1 litre sütün yem maliyeti" kartında kalan "/ kg" yazıları "/ L" yapıldı (Sürüm 4.46 kararı); koruma testi eklendi. **Etkilenen ve kontrol edilenler:** Ayarlar, kurulum sihirbazı, hayvan sayfası, Yem sayfası (stok, rasyon, toplamlar, süt maliyeti), görev/hatırlatma yem uyarıları, kârlılık kartı ve raporu, örnek veri (gün ilerleyince stok düşümü), veritabanı tüketim işlemi. Testler: tsc, eslint, vitest (yeni yemOzet ve karlilik testleri), madge, e2e tamamı (yeni hayvanyem.js).
>
> **Sürüm 4.53 – uygulamada yapılan (canlı sitede çalışıyor):** **Hayvana özel rasyonda "Eldeki yemlerle rasyon öner"** (21 Aralık 2026; işletme sahibinin isteği: grup rasyon önerisinin – Sürüm 4.50, Bölüm 13.3 – aynısı hayvan formunda da olsun). Hayvan sayfası › Yem (rasyon) › **Özel rasyon ver / Düzenle** penceresinin başında **"Eldeki yemlerle rasyon öner"** düğmesi; grup önerisindeki kutunun aynısı açılır: "Yalnız stokta olan yemler" anahtarı (varsayılan açık), en ucuz dengeli rasyon, kaba/kesif yem işareti, her yemin stok günü, "İhtiyacı karşılıyor / Kontrol edin" özet şeridi, sade ihtiyaç kontrolü (doyurma, enerji, protein, kaba yem), şu anki rasyona göre günlük ve aylık tasarruf, fiyatı bilinmeyen yem için tahmini fiyat notu. **"Önerilen rasyonu kullan"** öneriyi doğrudan bu hayvana kaydeder (bugünden geçerli; kart "Hayvana özel" olur); **"Bu rasyonu forma aktar"** alanları doldurur, değiştirip kaydetmek kullanıcıya kalır. Tek hayvana göre farklar: (1) hayvanın yem grubunun (sağmal, kuru, düve, tosun, dana, buzağı) ihtiyaç değerleri kullanılır; sağmal olmayanda hedef süt sorulmaz. (2) Sağmal inekte **hedef süt**, ineğin son 14 günde iki sağımı da (veya tek sağımı) ölçülmüş en yeni 7 gününün ortalamasıdır ("Bu ineğin ölçülen günlük ortalaması"); ölçüm yoksa sürünün inek başı ortalaması, o da yoksa 25 L. (3) **Stok günü ve 7 gün kuralı** sürünün geri kalanının bugünkü tüketimiyle birlikte hesaplanır (aynı depodan yedikleri için; tek hayvana göre stok günü şişmez); 7 gün yetecek şekilde kurulamazsa "Sürünün tüketimiyle birlikte…" uyarısı çıkar. (4) "Grubun günlük yemi" satırı tek hayvanda gösterilmez. Düğme yalnız sahip/yöneticide (özel rasyonu yalnız onlar verir); hayvan bazlı yem kapalıyken kart ve düğme görünmez. Ek düzeltme: rasyon satırındaki "bu rasyon yaklaşık … süte yeter" kg yerine **litre** yazılır (Sürüm 4.46 kuralı). Yeni veritabanı dosyası yok (mevcut rasyon_hayvan_kaydet kullanılır). Dosyalar: src/components/RasyonOneriKutusu.tsx (öneri kutusu, ihtiyaç kontrolü ve besin satırı Yem sayfasından buraya taşındı; Yem sayfası ve hayvan formu aynı kutuyu kullanır), src/components/HayvanRasyon.tsx, domain/rasyonOptim.ts (digerTuketim seçeneği), domain/inekSut.ts (hayvanGunlukSut, suruInekBasiSut), lib/format.ts (kgS tek yerde). Test: birim testleri (+3), tests/e2e/hayvanoneri.js (7); rasyon450.js, hayvanyem.js ve yem.js değişmeden geçiyor.
>
> **Sürüm 4.57 – uygulamada yapılan (canlı sitede çalışıyor):** **Rasyonda lif (NDF), kalsiyum ve fosfor; "adım sınırı" mesajı (41.3 madde 8i, 4. grup).** İşletme sahibinin seçimi (21 Aralık 2026): sıradaki iş olarak "Rasyonda Ca/P/NDF". **Karar (uygulamada):** lif (NDF) rasyon önerisinde **zorunlu kural** (alt ve üst sınır); kalsiyum ve fosfor ise genelde ayrı mineralle verildiği için kural değil **kontrol**: eksikse baş başına günde kaç gram **mermer tozu** (kireç taşı, ~%38 Ca) ve **dikalsiyum fosfat** (DCP, ~%23 Ca, ~%18 P) ekleneceği yazılır (önce fosfor DCP ile, kalan kalsiyum mermer tozuyla; 10 g'a yuvarlanır). (1) **Yem tablosu:** her yeme NDF, Ca, P (% kuru madde; yaygın tablo ortalamaları) eklendi; yeni tablo satırları "Mermer tozu" ve "Dikalsiyum fosfat" (Mineral / katkı türünde adla tanınır). İçeriği markaya göre değişen mineral karışımın Ca/P'si yalnız yem kartına girilirse hesaba katılır; girilmemişse bu söylenir. (2) **Hedef aralıklar (% KM):** sağmal NDF 28–42, Ca 0,6–1, P 0,32–0,45; kuru inek NDF 40–60, Ca 0,4–0,9 (fazlası süt humması uyarısı), P 0,22–0,4; düve NDF 35–55, Ca 0,4–0,9, P 0,25–0,4; tosun NDF 20–40, Ca 0,5–0,9, P 0,25–0,45; dana NDF 25–45, Ca 0,5–1, P 0,3–0,5; buzağı NDF 10–30, Ca 0,6–1,2, P 0,4–0,7; Ca/P oranı 1,2–4. Örnek rasyonların hepsi bu aralıklarda (birim testiyle denetlenir). (3) **Rasyon önerisi (grup ve hayvan):** ihtiyaç kontrolünde yeni satırlar **Lif** (NDF) ve **Mineral** (kalsiyum ve fosfor; yalnız oran dışındaysa "Ca/P oranı …"); eksikse altında gram önerisi. Lif kuralı tutmazsa "Yetmeyen: lif (NDF) dengesi" ve ne ekleneceği söylenir. (4) **Enerji ve besin hesabı:** "Lif (NDF)", "Kalsiyum (Ca)", "Fosfor (P)" çubukları, Ca/P oranı, yem yem tabloda NDF ve Ca/P; öneriler listesine lif, kalsiyum, fosfor ve oran önerileri. Rasyon kartındaki besin satırına "Lif %…". (5) **Yem kartı:** Besin değerleri bölümüne Kalsiyum (%, etiketteki gibi yem hâlinde), Fosfor (%) ve NDF (% kuru maddede, analiz raporundan); sınır dışı değer reddedilir. Değerler mevcut besin (jsonb) sütununa yazılır; **yeni veritabanı dosyası gerekmez** (29. dosyanın kontrolü yalnız km/hp/me'yi denetler). (6) **Adım sınırı:** hesap 3.000 adımı aşarsa "çözüm yok" yerine "Hesap tamamlanamadı… yem sayısını azaltın" denir. (7) Bilgi bankası "Kuru madde, enerji ve protein nedir?" yazısına "Lif (NDF)" ve "Kalsiyum ve fosfor" bölümleri. **Test:** birim testleri (besin, rasyonOptim, ornekRasyon; toplam 438) ve tarayıcı testi tests/e2e/rasyonmineral.js (5 test). **Etkilenen ve kontrol edilenler:** Yem sayfası (rasyon kartı, enerji hesabı, rasyon önerisi, yem kartı), hayvana özel rasyon önerisi, örnek rasyonlar, bilgi bankası; rasyon450, hayvanoneri, hayvanyem, yem tarayıcı testleri yeniden geçti. Kooperatif tarafı etkilenmedi.

## 25.5 Yem takip yöntemi – Grup bazlı yem takibi

- Hayvan başına ayrı tüketim girişi yapılmaz. Kullanıcı hayvan grubuna göre günlük yem planı tanımlar.

- Varsayılan gruplar: Sağmal İnek, Kuru İnek, Düve, Tosun, Dana ve Buzağı. Hayvanın grubu kategorisinden ve laktasyon durumundan otomatik gelir; işletme kendi gruplarını ekleyebilir ve hayvanları gruplar arasında tarihçeli taşıyabilir. Aynı hayvan aynı tarihte birden fazla aktif yem grubunda bulunamaz.

- Her grup için her yem kaleminin kg/baş/gün miktarı ayrı girilir. Örnek: Sağmal İnek – süt yemi 8 kg, saman 2 kg, silaj 15 kg; Tosun – besi yemi 6 kg, saman 3 kg, silaj 12 kg. Bu rakamlar yalnızca kullanıcının girdiği örnek değerlerdir; yazılım otomatik besleme tavsiyesi vermez.

- Günlük grup tüketimi = o gün grupta bulunan aktif hayvan sayısı × grup rasyonundaki kg/baş/gün. Her yem türü için ayrı hesaplanır ve ilgili stoktan düşülür.

- Grup mevcudu gün içinde değişirse hesaplama tarih aralığına göre yapılır. Geçmiş günlerin hayvan sayısı ve rasyon anlık görüntüsü (snapshot) korunur.

- Grup bazlı modda hayvan kartında bireysel tüketim varmış gibi değer gösterilmez; yalnızca hayvanın bağlı olduğu grubun rasyonuna ve paylaştırılmış maliyetine atıf yapılır.

## 25.6 Mod değişikliği ve geçmiş kayıtların korunması

- Takip modu değiştirildiğinde geçmiş kayıtlar silinmez, dönüştürülmez veya otomatik dağıtılmaz. Yeni mod yalnızca değişiklik tarihinden sonraki kayıtların giriş yöntemini belirler.

- Mod değişikliği öncesinde alttan açılan onay panelinde "Şu an → Yeni" ve "Bugünden itibaren şunlar değişir" listesi gösterilir; kullanıcı onaylamadan değişiklik yapılmaz.

- Hayvan bazlıdan grup bazlıya geçişte mevcut bireysel kayıtlar geçmişte bireysel kalır. Yeni grup rasyonları geçiş tarihinden itibaren başlar.

- Grup bazlıdan hayvan bazlıya geçişte eski grup tüketimleri hayvanlara geriye dönük paylaştırılmaz. Yeni bireysel rasyonlar grup varsayılanından kopyalanır ve kullanıcı tarafından düzenlenir.

- Mod değişiklikleri denetim kaydında ve configuration_history tablosunda saklanır ve Ayarlar ekranında "Değişiklik geçmişi" olarak listelenir. Raporlar, kapsadıkları tarihte geçerli takip modunu başlıkta belirtir.

> **Sürüm 3.18 – uygulamada yapılan (canlı sitede çalışıyor):** **Gelişmiş ayarlar işletme geneli oldu ve yeni ayarlar eklendi.** Önceki sürümlerde süt ve yem takip yöntemi yalnız ayarı değiştiren cihazın tarayıcısında saklanıyordu (başka kullanıcı ve telefon görmüyordu); artık farm_settings tablosundaki sut_takip / yem_takip alanlarından okunur ve oraya yazılır. Değişikliği yalnız sahip ve yönetici yapar; personel görür ama değiştiremez.

- **Görev atama** (gorev_acik) bir gelişmiş ayardır. Var olan işletmelerde açık kalır, yeni kurulan işletmelerde kapalı başlar. Açıkken altında **İş bitince fotoğraf** (gorev_foto: kapalı / isteğe bağlı / zorunlu) seçilir (Bölüm 14).

- **Hayvan bazlı süt girişi** de bu bölümdeki süt takip yöntemi ayarıyla açılır (25.2). Ayar ve giriş ekranı çalışıyor (Sürüm 3.22, Bölüm 25.2 kutusu).

- Ayar değişiklikleri ayrı configuration_history tablosu yerine genel denetim kaydına (audit_log) yazılır ve İşlem geçmişinde "Görev atama kapatıldı", "İş bitince fotoğraf: zorunlu", "Süt takibi: hayvan bazlı" gibi görünür (Bölüm 20). Önceki sürümdeki cihaz içi değişiklik listesi kaldırıldı.

- Veritabanı: 20261213000001_gelismis_ayar.sql (yeni alanlar, gorev-foto alanı ve izinleri, fotoğraflı gorev_tamamla). Test 27.

# 26. YEM STOK, RASYON, TÜKETİM TAHMİNİ VE SİPARİŞ ZAMANI

**İlgili bölümler:** 13, 25.4 (bkz. Konu haritası).

Bu bölüm 13. bölümdeki yem stok ve rasyon kurallarını genişletir; 13. bölümdeki çuval/kg dönüşümü, satın alma, iade, fire ve stok hareketleri ile 23.3'teki torba fiyatıyla alım korunur.

## 26.1 Yem kartı ve stok kalemleri

- Yem stokları ayrı ürün kartlarıdır: süt yemi, besi yemi, buzağı yemi, saman, silaj, yonca ve işletmenin eklediği diğer kaba/kesif yemler. İlk kurulumda süt yemi, besi yemi ve buzağı yemi (fiyat listeleriyle eşleşmeleri için) ile silaj, saman ve yonca hazır tanım olarak gelir; diğerleri eklenebilir.

- Her stok kartında mevcut miktar, birim, kg karşılığı, kullanılabilir miktar, siparişte bekleyen miktar, minimum stok, son alım, son alış fiyatı, ağırlıklı ortalama maliyet ve tedarikçi geçmişi gösterilir.

- Silaj ve saman gibi ürünlerde kg, ton, balya veya m³ gibi özel birim tanımlanabilir; her özel birim için kg karşılığı tanımlanmadıkça farklı birime otomatik çevrim yapılmaz.

- Stok hareketleri değiştirilemez geçmiş olarak tutulur. Düzeltme, iade, fire ve iptal işlemleri ters hareket oluşturarak yapılır (Bölüm 30).

## 26.2 Günlük tüketim ve stoktan otomatik düşüm

- Hayvan bazlı veya grup bazlı aktif rasyon, günlük tüketim hareketlerini her gece zamanlanmış işle otomatik üretir. Her gün ve yem kalemi için tekil (idempotent) tüketim kaydı bulunur; aynı gün iki kez düşüm olmaz.

- Stoktan düşüm yalnızca tüketim kaydı oluştuğunda yapılır. Rasyon planını kaydetmek tek başına stok düşmez.

- Geçmiş tarihli rasyon düzeltmesi yapıldığında etkilenen günlerin tüketimleri yeniden hesaplanır; stok farkı denetim kaydıyla düzeltme hareketi olarak işlenir.

- Rasyonun etkin olmadığı gün, hayvanın işletmede bulunmadığı gün veya tüketimin durdurulduğu dönem için otomatik tüketim oluşturulmaz.

## 26.3 Stok yeterlilik ve bitiş tahmini

- Her yem için tahmini günlük tüketim = Σ (aktif hayvan veya grup sayısı × kg/baş/gün). Son 7/30 günlük gerçekleşen tüketim de ayrıca hesaplanır.

- Varsayılan tahmin yöntemi aktif rasyon planıdır. Kullanıcı tercihiyle son 7 veya 30 günlük ortalama gerçekleşen tüketim kullanılabilir. Ekran hangi yöntemin kullanıldığını açıkça yazar.

- Kalan gün = kullanılabilir stok ÷ tahmini günlük tüketim. Tahmini bitiş tarihi = bugün + kalan gün (aşağı yuvarlanır). Günlük tüketim sıfırsa "Tüketim planı yok" yazılır; sonsuz gün gibi yanıltıcı değer gösterilmez.

- Her yem kartında: Mevcut stok (torba ve kg), Günlük tahmini tüketim, Aylık (×30) ve Yıllık (×365) tahmini tüketim, Yaklaşık kaç gün yeter, Tahmini bitiş tarihi, Seviye rozeti ve Sipariş önerisi gösterilir. Stok çubuğu hedef stok gününe göre dolar.

- Yıllık tahmin, geçerli rasyon ve hayvan sayısının sabit kalacağı varsayımına dayanır; ekranda "tahmin" olarak belirtilir.

- Yeterlilik her yem türü için ayrı hesaplanır; tüm yemler tek toplam kg altında birleştirilmez.

## 26.4 Kritik stok ve sipariş uyarıları

| **Seviye**     | **Koşul (varsayılan)** | **Renk ve simge** | **Davranış**                                |
|----------------|------------------------|-------------------|---------------------------------------------|
| Yeterli        | kalan gün \> 14        | Yeşil, onay       | Uyarı yok                                   |
| Sipariş planla | kalan gün ≤ 14         | Turuncu, ünlem    | Ana panel ve Yem ekranında uyarı            |
| Kritik         | kalan gün ≤ 7          | Kırmızı, ünlem    | Uyarı + bildirim                            |
| Acil           | kalan gün ≤ 3          | Kırmızı, ünlem    | Uyarı + bildirim + uyarı listesinin en üstü |

- Kullanıcı her yem için minimum stok miktarı veya kalan gün eşiği tanımlayabilir; eşikler Ayarlar'dan değiştirilir.

- Uyarı; yem adı, mevcut stok, günlük tüketim, kalan gün, tahmini bitiş tarihi ve önerilen sipariş miktarını (torba ve kg) gösterir; dokununca Yem gir (alım) formu ilgili yemle açılır.

- Önerilen sipariş = hedef stok günü × günlük tüketim − kullanılabilir stok − siparişte bekleyen miktar. Sonuç sıfırın altındaysa "Gerek yok" yazılır; torba birimli yemlerde yukarı yuvarlanmış torba sayısı da verilir.

- Uyarılar okundu, ertelendi, sipariş verildi veya tamamlandı olarak yönetilir. Sipariş verildiğinde tedarik bekleyen miktar ayrı gösterilir; mal kabul edilmeden fiziksel stok artmaz.

## 26.5 Yem maliyeti ve stok değerleme

- İlk sürüm stok maliyetlemesinde ağırlıklı ortalama maliyet yöntemini kullanır. İleride FIFO seçeneği eklenebilir.

- Alım anındaki fiyat ve miktar değiştirilemez kaynak kayıt olarak saklanır. Geçmiş tüketim maliyeti sonradan gelen yeni fiyatlardan etkilenmez.

- İade, fire ve stok düzeltmesi hem miktarı hem stok değerini tutarlı biçimde günceller. Kooperatiften alınan yem kooperatif cari hesabına (Bölüm 10, 35); bayiden alınan yem tedarikçi cari hesabına (supplier_ledger, Bölüm 30.1) bağlanır.

- Satın alınan yem gideri finans kayıtlarında bir kez oluşur. Günlük tüketim stoktan düşer ve maliyet analizine katılır; ikinci bir gider kaydı üretmez.

> **Sürüm 3.68 – uygulamada yapılan (canlı sitede çalışıyor):** **Kuru madde, enerji ve protein hesabı** (işletme sahibinin isteği: "yem ve kuru maddede enerji hesabı yap"). Yeni hesap çekirdeği src/domain/besin.ts. (1) **Yem besin değerleri:** her yemin kuru madde (KM %), enerjisi (MJ NEL / kg KM) ve ham proteini (% KM) yem türüne ve adına göre ortalama tablodan gelir (süt, besi ve buzağı yemi; saman; mısır, çayır otu ve yonca silajı; yonca, çayır ve fiğ kuru otu; arpa, mısır, buğday, kepek, soya, ayçiçeği ve pamuk küspesi, kuru ve yaş pancar posası; mineral). Addaki HP (ör. "Süt yemi 19 HP") okunur. Yem kartında isteğe bağlı **"Besin değerleri"** alanına torba etiketindeki değerler (KM %, ham protein %, metabolik enerji kcal/kg; yem hâlinde) girilirse onlar kullanılır; ME, NEL ≈ 0,6 × ME ile çevrilir. Değer bilinmeyen yem hesaba katılmaz ve belirtilir. (2) **Rasyon kutusunda** her grubun altında KM kg/baş, enerji yoğunluğu ve HP %; önerilen aralıktaysa yeşil, dışındaysa turuncu; sağmal inekte "≈ N kg süte yeter". Rasyon düzenlerken aynı özet canlı görünür. (3) **"Enerji, kuru madde ve protein hesabı"** penceresi (grup seçmeli): sağmal inekte "Bu rasyon yaklaşık N kg süte yeter" (600 kg inek, %4 yağlı süt; yaşama payı 37 MJ ve 450 g HP, kg süt başına 3,2 MJ ve 90 g HP; enerji ve proteinin ayrı ayrı yettiği süt), baş başına günlük KM, toplam enerji ve protein; kuru madde, enerji yoğunluğu, ham protein ve kaba yem payı (KM'ye göre) için önerilen aralık çubukları; anlaşılır öneriler (ör. "Enerji yoğunluğu düşük… kesif yem, silaj veya tahılla artırılabilir"); yem yem dağılım tablosu; grubun **öğün önerisi**; bilgi bankasına bağlantı. Önerilen aralıklar (baş başına, günlük): sağmal inek 16–24 kg KM, 6,6–7,2 MJ, %15–17,5 HP, kaba %40–65; kuru inek 10–14 kg, 5,3–6,2 MJ, %12–14, kaba ≥%65; düve 7–11 kg, 5,6–6,4 MJ, %13–15; tosun 8–12 kg, 6,6–7,4 MJ, %12–14, kaba %15–40; dana 4–7 kg, 6,4–7,2 MJ, %14–17; buzağı 0,5–3 kg, 7,2–8,2 MJ, %18–22 (buzağının asıl besini süttür). Değerler ortalamadır; ekranda "kesin sonuç için yem analizi ve zooteknist / veteriner görüşü" notu vardır. Veritabanı: **29. dosya 20261230000001_yem_besin.sql** (feeds.besin jsonb; değer sınırları). Önyüz dosya olmadan da çalışır: tablo değerleri kullanılır, yem kartında "SQL dosyası gerekli" notu çıkar. Testler: src/domain/besin.test.ts (5), tests/e2e/yem.js (23).
>
> **Sürüm 3.69 – uygulamada yapılan (canlı sitede çalışıyor):** **En ucuz dengeli rasyon ve 1 kg sütün yem maliyeti** (işletme sahibinin isteği). (1) **En ucuz dengeli rasyon:** rasyon düzenleme penceresinde ve "Enerji hesabı"nda **"En ucuz dengeli rasyonu hesapla"** düğmesi. Elinizdeki yemlerin son alım fiyatı ve besin değerleriyle; grubun kuru madde, enerji, protein ve kaba yem (KM'ye göre) aralıklarını karşılayan en düşük maliyetli rasyonu doğrusal programlama (simplex) ile bulur (src/domain/rasyonOptim.ts). Sağmal inekte **hedef süt** girilir (varsayılan: sürünün son 7 gün inek başı ortalaması); ihtiyaç toplam olarak hesaplanır: enerji 37 + 3,2 × süt MJ, protein 450 + 90 × süt g, kuru madde alımı 11,1 + 0,305 × süt kg (±1,5). Her yem için makul üst sınır vardır (ör. sağmalda tahıl en çok 4 kg, saman 3 kg; buzağıda silaj yok). Sonuç 0,1 kg'a yukarı yuvarlanır; yemler, kg, ₺, baş başına günlük maliyet, şu anki rasyonla fark ve grupta aylık tasarruf gösterilir; **"Bu rasyonu forma aktar"** ile forma yazılır (kaydetmek kullanıcıdadır). Fiyatı veya besin değeri olmayan yemler hesaba katılmaz ve adıyla yazılır. Kurulamıyorsa neyin yetmediği söylenir (enerji, protein veya kaba yem; buzağıda başlangıç yemi). Mineral ve vitamin ayrıca verilir; geçiş 7–10 günde yapılır notu. (2) **Sağmal inekte süte göre ihtiyaç:** enerji hesabı penceresi, rasyon kutusu ve canlı özet artık sürünün ortalama sütüne göre toplam enerji (MJ) ve protein (g) ihtiyacını karşılaştırır (yoğunluk yerine). (3) **"1 kg sütün yem maliyeti" kartı** (yalnız yönetici): bugünkü rasyonla bütün sürünün günlük yemi ÷ son 7 günün günlük ortalama sütü (kuru inek, düve, buzağı dahil); yalnız sağmal ineklerin yemiyle; süt fiyatı, yemden sonra kalan ₺/kg ve süt fiyatının yüzde kaçının yeme gittiği (≤%50 iyi, %50–65 orta, üstü yüksek); son 4 haftanın gerçekleşen değeri (stoktan düşen yem × son alım fiyatı ÷ o hafta sağılan süt) (src/domain/yemMaliyet.ts). Veritabanı değişikliği yok. Testler: src/domain/rasyonOptim.test.ts (7), tests/e2e/yem.js (25).
>
> **Sürüm 3.70 – uygulamada yapılan (canlı sitede çalışıyor):** **Örnek rasyonlar** (işletme sahibinin isteği: bilgi bankasına rasyon örnekleri). src/domain/ornekRasyon.ts içinde 8 örnek: sağmal inek mısır silajlı (25 kg süt), silajsız (20 kg süt), yüksek verim (32 kg süt); kuru inek; düve (12–15 ay); besi tosunu (350–500 kg); dana (6–12 ay); buzağı (sütten kesmeye yakın). Her örnek uygulamanın besin hesabında önerilen aralıklara uyar (birim testiyle denetlenir). (1) Bilgi bankasında **"Örnek rasyonlar"** yazısı (toplam 25 yazı): her örnek için açıklama, baş başına kuru madde, enerji, protein ve kaba yem payı, yem–kg–kuru madde tablosu; tablolar hesaptan üretilir. (2) Rasyon düzenleme penceresinde **"Örnek rasyondan başla"**: grubun örnekleri listelenir; seçilen örnek işletmenin kendi yemlerine yem türüne göre eşlenip forma yazılır (kaydetmek kullanıcıdadır). Elde aynı yem yoksa benzeri kullanılır (ör. yonca yerine fiğ veya kuru ot, arpa yerine buğday veya mısır, soya yerine ayçiçeği veya pamuk küspesi) ve söylenir; hiç yoksa "Elinizde olmayan" diye yazılır. Pencereden yazıya bağlantı vardır. Veritabanı değişikliği yok. Testler: src/domain/ornekRasyon.test.ts (10), tests/e2e/yem.js (26), tests/e2e/bilgi.js (11).
>
> **Sürüm 4.63 – uygulamada yapılan (canlı sitede çalışıyor):** **Yem stok değişim grafiği** (21 Aralık 2026; 41.3 madde 4b'de bekleyen fikir, işletme sahibinin "devam" onayıyla). Yem ayrıntısında (Yem › yeme dokun) **Son 30 gün stok** grafiği: her günün sonundaki stok basamaklı çizgiyle gösterilir; yemin en az stoğu tanımlıysa turuncu **En az stok** çizgisi de çizilir, stoğun sınırın altına ne zaman indiği görülür. Grafiğe dokununca o günün tarihi ve gün sonu stoğu çıkar. Altındaki satır: "30 gün önce X kg → bugün Y kg • alım +… kg • tüketim −… kg • sayım/fire/iade ±… kg" (sıfır olan kalem yazılmaz); hiç hareket yoksa "Son 30 günde stok değişmedi." **Hesap:** ayrı bir stok geçmişi tutulmaz; bugünkü stoktan geriye doğru, her günden sonraki hareketler (alım +, otomatik tüketim −, sayım farkı ±, fire/iade −) çıkarılarak bulunur (src/domain/stok.ts stokGecmisi). İleri tarihli hareketler bugünden ayrılır; iptal edilen hareket ile iptal satırı birbirini götürür. Otomatik tüketim satırları veritabanından son 35 gün yüklendiği için 30 gün güvenle hesaplanır; örnek veride tüketim son 14 gün için rasyondan üretildiğinden önceki günler düz görünür. Yeni veritabanı dosyası yok. **Test:** stok.test.ts'e 2 birim testi; tests/e2e/yemstok.js (6 test: grafik ve özet, en az stok lejantı, dokununca gün sonu stok, alımdan sonra bugünkü stok 1.700 kg ve "alım +500 kg", hareketsiz yemde "değişmedi", konsol hatası yok). yem, hayvanyem, yemteslim e2e testleri de geçti.

# 27. ET KESİM FİYATLARI VE UKON ENTEGRASYONU (İÇ ANADOLU)

**İlgili bölümler:** 16, 23.2 (bkz. Konu haritası).

Ana paneldeki Güncel rakamlar şeridine süt ve yem fiyatlarının yanında **Dana bıçak (₺/kg, karkas)** fiyatı eklenir. İşletme büyükbaş olduğu için kuzu fiyatı alınmaz ve gösterilmez. Kaynak: Ulusal Kırmızı Et Konseyi (UKON) haftalık fiyat sayfası https://www.ukon.org.tr/fiyatlar. Varsayılan bölge **İç Anadolu Bölgesi**'dir; işletme Ayarlar \> Piyasa fiyatları bölümünden başka bir bölge seçebilir.

> **Doğrulandı (2 Aralık 2026):** Sayfa sunucudan okunabildi. Veri sayfada tek bir HTML tablosu olarak yayınlanır (PDF veya görsel değildir). Tablo başlığı: "Kombinalar ve Kesimhanelerden Alınan Dana ve Kuzu Fiyatları (TL/KG) - 26.11.2026" — rapor tarihi başlığın sonundadır. Sütunlar: "Bölge \| Dana Bıçak TL / KG \| Kuzu Bıçak TL / KG". İç Anadolu satırı: "İç Anadolu Bölgesi \| 594,50 \| 577,00"; uygulama yalnız Dana Bıçak değerini (594,50) okur. Sitede robots.txt dosyası yoktur. Sayfanın altında yıllara göre geçmiş haftalık rapor bağlantıları bulunur; geçmiş veri gerekirse buradan alınabilir. Bu rakamlar yalnız örnek test verisidir; kodda sabit tutulmaz.

## 27.1 Verinin alınması (sunucu tarafı)

- Fiyat sayfası **sunucu tarafında** okunur: Supabase Edge Function + pg_cron zamanlanmış işi. Telefon veya tarayıcı UKON sitesine doğrudan bağlanmaz (tarayıcı güvenlik kuralları buna izin vermez, ayrıca her kullanıcının siteye yük bindirmesi önlenir).

- Zamanlama: UKON fiyatları haftalıktır. İş her gün 10:00'da (Türkiye saati) bir kez çalışır; yeni rapor tarihi bulursa kaydeder, bulamazsa hiçbir şey yazmaz. Başarısız denemeden sonra 1 saat arayla en fazla 3 yeniden deneme yapılır.

- İstek kuralları: tanımlı bir kullanıcı aracısı (User-Agent) ile, robots.txt ve kullanım koşullarına uygun, günde en fazla birkaç istek. Resmî bir veri servisi veya indirilebilir rapor (Excel/PDF) sunulursa o tercih edilir. Veri yalnızca bilgi amaçlı gösterilir ve kaynağı her zaman yazılır.

- Ağ erişimi: sunucu ortamının ukon.org.tr adresine çıkış izni olmalıdır.

## 27.2 Okuma (ayrıştırma) kuralı

- **1. Tabloyu bul:** Başlığı "Kombinalar ve Kesimhanelerden Alınan Dana ve Kuzu Fiyatları" ile başlayan tablo aranır (büyük/küçük harf ve Türkçe karakter normalize edilerek; ı/i, ş/s, ğ/g eşleştirilir). Bulunamazsa ilk satırında "Bölge" ve "Dana Bıçak" başlıkları birlikte bulunan tablo aranır.

- **2. Rapor tarihini bul:** Rapor tarihi tablo başlığının sonundaki " - gg.aa.yyyy" kısmından alınır (ör. 26.11.2026). Başlıkta yoksa tablonun hemen üstündeki tarih ifadesine bakılır. Tarih bulunamazsa kayıt yapılmaz ve hata kaydı açılır; tarihsiz fiyat güncelmiş gibi gösterilmez.

- **3. Satırı bul:** Seçili bölge adını (varsayılan "İç Anadolu Bölgesi"; "İç Anadolu" ile başlayan satır da kabul) içeren satır alınır. Birden fazla eşleşme varsa (ör. Et ve Süt Kurumu dahil/hariç ayrı satırlar) varsayılan seçim açıkça etiketlenir ve kullanıcıya seçenek olarak sunulur.

- **4. Değeri oku:** Başlık satırında "Dana Bıçak" geçen sütunun sırası bulunur ve seçili bölge satırındaki o hücre okunur (sütun sırası sabit varsayılmaz). Metin Türkçe sayı biçiminden çevrilir ("594,50" → 594.50; binlik nokta kaldırılır). Boş, "-" veya sayı olmayan hücre "veri yok" sayılır; sıfır yazılmaz. Kuzu Bıçak sütunu okunmaz.

- **5. Doğrula:** Değer 50–5.000 TL/kg aralığında olmalı; rapor tarihi son kayıttan yeni olmalı; önceki haftaya göre %25'ten büyük değişim varsa kayıt "onay bekliyor" durumunda tutulur ve platform yöneticisine bildirilir.

- **6. Kaydet:** market_prices tablosuna kaynak='ukon', bolge, urun (dana_bicak), fiyat, birim TRY_kg, rapor_tarihi, alinma_zamani ve ham_veri_izi (okunan satırın metni) yazılır. Aynı (kaynak, bölge, ürün, rapor_tarihi) için ikinci kayıt açılmaz.

- **7. Hata:** Sayfa düzeni değişir veya veri okunamazsa entegrasyon hatası kayda alınır, yöneticiye bildirilir ve son başarılı fiyat korunur. Sayfa veriyi PDF veya görsel olarak yayımlarsa otomatik okuma yerine "elle giriş" moduna geçilir.

## 27.3 Gösterim ve kullanım

- Fiyat kartında: ürün adı, ₺/kg, "karkas" etiketi, kaynak (UKON), bölge, rapor tarihi ve önceki haftaya göre değişim. Et fiyatı artışı satıcı açısından lehte olduğu için yeşil gösterilir (süt fiyatı gibi); yem fiyatı artışı kırmızıdır.

- Veri 10 günden eskiyse kartta "Son alınan veri: gg.aa" uyarısı gösterilir; eski veri güncelmiş gibi sunulmaz. Manuel fiyat girişi her zaman mümkündür ve "elle girildi" etiketi taşır.

- Fiyat listesi ekranında dana bıçak için ayrı sekme; haftalık fiyat grafiği (rapor tarihlerine göre, basamaklı çizgi) ve geçmiş tablosu bulunur.

- Açıklama metni her zaman görünür: "Kombina ve kesimhane bıçak (karkas) fiyatıdır; peşin fiyattır ve %2 fire hariçtir. Canlı hayvan kg fiyatı değildir." Canlı kg fiyatı ile karkas kesim fiyatı hiçbir ekranda karıştırılmaz.

- UKON fiyatı piyasa referansıdır; gerçek kesim teklifi, fire, kalite, ödeme ve nakliye şartlarının yerine geçmez. Hayvan satışı/kesim kaydında kullanıcı gerçek anlaşma fiyatını ayrıca girer; referans fiyat yanında bilgi olarak gösterilir.

- Parite satırı: "1 kg dana karkas = X kg süt" (dana bıçak ÷ süt ₺/kg) ana paneldeki parite satırına eklenir.

- Fiyatlar tarihçeli saklanır. Geçmiş hayvan kârlılık ve kesim analizleri, işlem tarihinde geçerli fiyatın anlık görüntüsünü kullanır.

> **Sürüm 3.19 – uygulamada yapılan (canlı sitede çalışıyor):** **UKON dana bıçak fiyatı otomatik alınıyor.** İşletme sahibi uygulamadaki fiyatın güncel olmadığını bildirdi (26.11.2026'da kalmıştı; UKON'da 03.12.2026 tablosu vardı: İç Anadolu 596,80 TL/kg).

- **27.1'den sapma (gerekçeli):** Supabase Edge Function + pg_cron yerine sitenin yayınlandığı **Vercel üzerinde bir sunucu fonksiyonu** (api/ukon.ts → /api/ukon) kullanıldı. Nedeni: Edge Function yayınlamak ve market_prices tablosuna sunucudan yazmak gizli anahtar (service_role / erişim jetonu) gerektirir; gizli anahtar kullanılmaması kuralı korunur. Fonksiyon depoya gönderilince Vercel kendiliğinden yayınlar. Tarayıcı UKON'a doğrudan bağlanmaz.

- **Okuma:** fonksiyon UKON sayfasını okur, "Dana ve Kuzu Fiyatları (TL/KG) - gg.aa.yyyy" başlıklı tabloyu bulur, rapor tarihini başlıktan, "Dana Bıçak" sütununu başlık satırından (sıra sabit varsayılmadan) alır; tüm bölgeleri döndürür. 50–5.000 TL/kg dışı veya sayı olmayan değer "veri yok" sayılır; tablo/tarih bulunamazsa yanlış veri yerine hata döner. Yanıt Vercel önbelleğinde 6 saat tutulur; böylece UKON'a günde birkaç istekten fazlası gitmez. Kullanıcı bilgisi gönderilmez.

- **Kayıt:** uygulama açılınca günde bir kez /api/ukon sorulur; işletmenin UKON bölgesi (farm_settings.ukon_bolge, varsayılan İç Anadolu Bölgesi) satırı alınır; rapor tarihi fiyat listesindeki son dana kaydından yeniyse sahip/yönetici oturumunda price_entries'e kaynak='ukon' olarak eklenir ("UKON haftalık tablo, İç Anadolu Bölgesi, 03.12.2026 (otomatik alındı; karkas, peşin, %2 fire hariç)"). Personel oturumunda yalnız ekranda gösterilir. Ortak market_prices tablosu ve %25 değişim onayı, sunucudan yazma gerektirdiği için sonraya kaldı.

- **Gösterim:** Fiyat listesinde dana bıçak kartında karkas/peşin/%2 fire açıklaması ve "her gün kendiliğinden kontrol edilir" notu; son veri 10 günden eskiyse "Son alınan veri: gg.aa" uyarısı. Testler: gerçek UKON tablosu örneğiyle okuyucu birim testi, tarayıcı testi (yanıt taklit edilerek).

- **Henüz yapılmayan:** bölge seçimi ekranı (Sürüm 3.20'den beri gerek yok: bölge işletmenin ilinden bulunur), haftalık fiyat grafiği (Sürüm 3.27'de yapıldı), ortak market_prices tablosu.

> **Sürüm 3.20 – uygulamada yapılan (canlı sitede çalışıyor):** **Bölge işletmenin konumundan gelir** (işletme sahibinin isteği). Bölüm 27 girişindeki "Ayarlar \> Piyasa fiyatları bölümünden bölge seçilir" kuralının yerine: UKON bölgesi, işletme bilgilerinde girilen **ilin coğrafi bölgesidir** (Marmara, Ege, Akdeniz, İç Anadolu, Karadeniz, Doğu Anadolu, Güneydoğu Anadolu; 81 ilin tamamı eşlenmiştir, birim testiyle denetlenir). Örnek: Nevşehir → İç Anadolu, İzmir → Ege.

- Konum girilmemişse farm_settings.ukon_bolge (varsayılan İç Anadolu Bölgesi) kullanılır ve kartta "işletme konumu girilmediği için varsayılan" yazar, yöneticiye "Konum gir" bağlantısı çıkar.

- Konum (il) değişince UKON aynı gün yeniden kontrol edilir; aynı haftanın raporu daha önce başka bölgeden otomatik alınmışsa doğru bölgenin fiyatıyla değiştirilir (elle girilen fiyata dokunulmaz).

- Fiyat listesindeki dana kartında "Bölge: Ege Bölgesi (işletme konumunuz: İzmir)" biçiminde hangi bölgenin fiyatı olduğu yazar; kayıt notunda da bölge adı bulunur.

> **Sürüm 3.27 – uygulamada yapılan (canlı sitede çalışıyor):** **Fiyat geçmişi grafiği:** Fiyat listesinde her kalemin kartında basamaklı grafik (fiyat bir sonraki değişikliğe kadar geçerli). **Dana bıçak** için son 26 hafta (UKON haftalık tablo), diğerleri için son 12 ay. Deneme modunda dana bıçak için önceki haftalar "Örnek haftalık fiyat" notuyla eklenir; son satır UKON'dan doğrulanmış değerdir.

# 28. HAYVAN MALİYET VE PERFORMANS ANALİZİ (YAŞAM BOYU)

**İlgili bölümler:** 7, 11, 17 (bkz. Konu haritası).

> **Birleştirme:** Bu bölüm ile Bölüm 11.5 tek sekmedir: hayvan kartında "Maliyet ve Performans". Dönem seçici: Bu ay \| Bu yıl \| Yaşam boyu. Sınırlı personel bu sekmeyi göremez.

- Satın alma bedeli, veteriner/ilaç, tohumlama, doğrudan yem maliyeti, paylaştırılmış yem maliyeti, diğer doğrudan giderler, süt geliri, satış/kesim geliri ve mevcut tahmini değer ayrı satırlarda gösterilir.

- Doğrudan ve paylaştırılmış maliyetler farklı etiketlenir ("doğrudan" / "paylaştırılmış"). Grup bazlı yem takibinde yem maliyeti grup rasyonundan hayvanın o grupta bulunduğu günlere göre paylaştırılır; hayvan bazlı takipte hayvanın kendi tüketimi kullanılır.

- Hayvan başına süt ölçümü kapalıysa süt geliri hayvan bazında doğrudan gelir gibi gösterilmez. İşletme toplamı o gün sağmal olan hayvanlara eşit paylaştırılarak "tahmini/paylaştırılmış" olarak gösterilir. Hayvan bazlı ölçüm açıksa ölçülen litre oranında paylaştırılır.

- Mevcut tahmini değer, besi ve kesime uygun hayvanlarda UKON karkas fiyatı × tahmini karkas ağırlığı olarak hesaplanabilir; "tahmin" etiketi ve kullanılan varsayımlar (karkas randımanı vb.) gösterilir.

- Yavru değeri annenin gerçek geliri gibi yazılmaz. Yavru satılırsa satış kaydı yavruya ait olur; anne kartında yalnızca üreme performansı göstergesi olarak referans verilir.

- Hayvanın doğum, büyüme, tohumlama, gebelik, laktasyon, hastalık, tedavi, tartım, satış ve kesim geçmişi tek zaman çizelgesinde görüntülenir.

- Besideki hayvanların canlı ağırlık ölçümleri tarihçeli tutulur; günlük canlı ağırlık artışı yalnızca iki gerçek tartım arasından hesaplanır. Tahmini ağırlık gerçek tartımdan görsel olarak ayrılır.

# 29. GELİŞMİŞ RAPORLAR, GRUPLAR VE TOPLU İŞLEMLER

**İlgili bölümler:** 17, 7 (bkz. Konu haritası).

- Hayvan grupları kullanıcı tarafından tanımlanabilir; gruba giriş/çıkış tarihçesi tutulur. Aynı hayvan aynı tarihte birden fazla aktif yem grubunda bulunamaz.

- Toplu işlemler: aşı, ilaç uygulaması, tartım, yem rasyonu, görev atama ve hayvan grubu değiştirme. Toplu işlemde her hayvan için ayrı kaynak kayıt oluşur; işlem özeti ve kısmi başarısızlıklar gösterilir.

- Raporlar en az şu göstergeleri içerir: hayvan başına ortalama süt (yalnız hayvan bazlı ölçüm açıkken), litre/kg süt başına yem maliyeti, sağmal başına günlük yem maliyeti, gebelik oranı, tohumlama başına gebelik oranı, buzağı yaşama oranı, günlük canlı ağırlık artışı, stok yeterlilik günü, hayvan başına net maliyet, süt gelirinin yeme giden yüzdesi ve kooperatif cari bakiye eğilimi.

- Her gösterge için formül, tarih aralığı, veri kaynağı, hariç tutulan kayıtlar ve eksik veri oranı görüntülenebilir. Eksik veri bulunan gösterge kesin ölçüm gibi sunulmaz.

- Personel görevleri; sorumlu, başlangıç/bitiş, öncelik, tekrar, tamamlanma zamanı, not ve fotoğraf eki ile yönetilir. Otomatik sağlık/üreme hatırlatmaları genel görevlerle bağlantılı çalışır.

# 30. VERİ MODELİ, HESAPLAMA MOTORU VE DENETİM

**İlgili bölümler:** 3, 20, 33 (bkz. Konu haritası).

- Yeni tablolarda standart alanlar: id, farm_id, created_at, created_by, updated_at, updated_by, status, version ve gerektiğinde deleted_at. İşletme içi ilişkiler farm_id tutarlılığıyla yabancı anahtarlar üzerinden korunur.

- Hayvan küpe numarası işletme içinde benzersizdir. Küpe değişikliği eski küpeyi silmez; ear_tag_history tablosunda eski/yeni numara, tarih ve gerekçe tutulur.

- Merkezi hesaplama servisi tek kaynaktır: hayvan yaşı/kategorisi, üreme günleri, tahmini doğum, kuruya çıkarma, süt tankı, litre-kg dönüşümü, kooperatif cari bakiye ve devir, yem stok miktarı, günlük tüketim, kalan gün, sipariş önerisi ve maliyet.

- İş kuralları hem istemcide kullanıcı deneyimi için hem sunucu/veritabanında güvenlik ve tutarlılık için doğrulanır. Kritik hesaplar yalnızca arayüz koduna bırakılmaz.

- Finans, stok ve süt hareketlerinde silme yerine ters kayıt/iptal kaydı kullanılır. "Geri al" bildirimi de ters kayıt üretir. Kaynak hareket, ters hareket ve düzeltme ilişkisi korunur. (Bağlı kaydı olmayan hatalı hayvan kaydının sahip tarafından kalıcı silinmesi, Bölüm 7.6'daki istisna olarak kalır.)

- Birden fazla kullanıcının aynı kaydı eşzamanlı değiştirmesi durumunda sürüm (version) alanıyla iyimser eşzamanlılık denetimi kullanılır; sessiz veri kaybı yaşanmaz, çakışma kullanıcıya gösterilir.

- Ödeme ve tahsilatlar kısmi olabilir; hangi borç/alacak kalemine ne kadar kapama yapıldığı eşleştirme (allocation) kayıtlarıyla izlenir.

- Hayvan transferi, çiftlikler arası hareket ve arşiv geçmişi desteklenir. Hayvan başka işletmeye taşındığında eski işletmedeki geçmiş silinmez; yetki ve veri sahipliği kuralları uygulanır.

- Doğum kaydı ikiz/üçüz yavru, ölü doğum, yavru kaybı ve anne kaybını destekler. İlaç bekleme süreleri ilaç/uygulama bazında ayrı tutulur; en geç bitecek aktif süre uyarı verir.

- Raporlarda her toplamdan kaynak kayıtlarına ulaşılabilir. CSV/Excel dışa aktarma ile tüm işletme verisinin yedeklenebilir biçimde dışa aktarımı sağlanır.

## 30.1 Sürüm 3.4–3.5 tablo ekleri

| **Tablo**                        | **Önemli alanlar**                                                                  | **Kural**                                          |
|----------------------------------|-------------------------------------------------------------------------------------|----------------------------------------------------|
| configuration_history            | ayar_anahtari, eski_deger, yeni_deger, gecerlilik_tarihi, degistiren                | Mod ve gelişmiş ayar değişiklikleri; silinemez     |
| cow_milk_records                 | hayvan_id, tarih, sagim (sabah/akşam/tek), litre, olculmedi, ilacli                 | Hayvan bazlı süt; (hayvan, tarih, sağım) benzersiz |
| feed_groups / feed_group_members | grup_adi, hayvan_id, baslangic, bitis                                               | Bir hayvan aynı tarihte tek grupta                 |
| rations / ration_items           | hedef (grup veya hayvan), yem_id, kg_bas_gun, baslangic, bitis                      | Tarihçeli; geçmiş değişmez                         |
| feed_consumption                 | tarih, yem_id, kg, kaynak (rasyon/elle), hesap_snapshot                             | (tarih, yem, kaynak) benzersiz; idempotent         |
| feed_orders                      | yem_id, miktar, siparis_tarihi, durum, teslim_tarihi                                | Teslim alınmadan stok artmaz                       |
| suppliers / supplier_ledger      | tedarikci, tarih, tur (alım/ödeme/iade), tutar, kaynak_id                           | Bayi borç/alacak; çift kayıt yok                   |
| market_prices                    | kaynak, bolge, urun, fiyat, birim, rapor_tarihi, alinma_zamani, ham_veri_izi, durum | Tüm işletmelere ortak; UKON ve elle                |
| cooperative_opening_balance      | tarih, tutar, yon, aciklama                                                         | İşletme başına tek kayıt; Bölüm 35                 |
| cooperative_month_close          | ay, devreden, ay_net, para_hareketleri, kapanis, kapatan, kapatma_zamani, durum     | Kapalı ay düzeltmesi gerekçeyle; Bölüm 35          |
| allocations                      | odeme_id, kalem_id, tutar                                                           | Kısmi ödeme eşleştirmesi                           |
| ear_tag_history                  | hayvan_id, eski, yeni, tarih, gerekce                                               | Küpe geçmişi                                       |
| user_preferences                 | kullanici_id, tema, yazi_boyutu, son_secilen_donemler                               | Kullanıcı bazlı görünüm                            |

# 31. TEMA, GÖRSEL DİL, SVG İKON SİSTEMİ VE ERİŞİLEBİLİRLİK

**İlgili bölümler:** 4, 36 (bkz. Konu haritası).

## 31.1 Dört tema ve Sistem seçeneği

**Güncelleme (Sürüm 4.45 tutarlılık kontrolü):** Bu alt bölüm ilk dört temayı ve Sistem seçeneğini anlatır; tablo o dört tema içindir. Sürüm 5.18'den önce Ayarlar › Görünüm ve tema'da on seçenek vardı (bugün beş; aşağıdaki kutular): Sistem, Klasik Çiftlik, Gece, Güneş, Doğal, **Yeşil Vadi (varsayılan)**, Yeşil Vadi – Geniş, Sakin Çiftlik ve Sakin Gece (Sürüm 4.39). Seçim hesaba kaydedilir. Eklenen temaların ayrıntısı Bölüm 4'teki sürüm kutularında; sıradaki temalar (Toprak ve Işık, Net Kontrol) Bölüm 41.3 madde 8g'de.

> **Sürüm 5.18 – uygulamada yapılan (canlı sitede çalışıyor):** **Temalar sadeleşti** (25 Aralık 2026; işletme sahibi: "temalarda çok fazla oldu, onları da sadeleştir, beğenmediklerin varsa kaldır", "temalara da isim bul"). **Değişti (3.38, 4.39 kararları):** listede dört tema var: **Yayla** (varsayılan; eski adı Yeşil Vadi), **Çayır**, **Mehtap** (koyu; eski adı Gece), **Gün Işığı** (yüksek kontrast; eski adı Güneş). **Kaldırılanlar:** Sistem, Klasik Çiftlik, Doğal, Sakin Çiftlik, Sakin Gece; hiç açılmamış Toprak ve Işık ile Net Kontrol'ün yarım kodu da silindi. **Yeşil Vadi – Geniş** ayrı tema değildir: Yayla seçiliyken ve ekran en az 1100 piksel genişken tema listesinin altında "Geniş ana panel" düğmesi görünür. **Eski seçimler:** Sakin Çiftlik Çayır'a, Sakin Gece Mehtap'a, Sistem, Klasik Çiftlik ve Doğal Yayla'ya geçer; hesaptaki kayıt silinmez, değiştirilmez; veritabanı değişikliği yoktur. Kayıtlı kodlar aynıdır: vadi, panorama, cayir, gece, gunes. Uygulama artık telefonun açık/koyu ayarını izlemez. Mehtap'ta karşılama kartı parlak yeşil yerine koyu yeşildir. Belgedeki eski tema adları bu kutuya göre okunur. Kod: src/lib/gorunum.ts, src/components/temalar.ts; test: gorunum.test.ts, kontrast.test.ts, tests/e2e/gorunum.js, panorama.js.
>
> **Sürüm 5.20 – uygulamada yapılan (canlı sitede çalışıyor):** **Kehribar teması** (25 Aralık 2026; işletme sahibi sıfırdan tasarım örneğini görünce: "bunu da tema olarak yap, isteyen bunu seçsin"; yalnız renk uygulanınca: "tema dediğim direkt renkler yapmışsın, yaptığın yeni tasarımı ekle tema adında"). Listede beşinci tema; varsayılan Yayla kalır. **Kehribar renk değil düzen temasıdır:** ekranlar örnek tasarımla aynıdır. Tek kural: **sarı neredeyse asıl iş orasıdır**, geri kalan sakindir; kart yerine beyaz zemin ve ince çizgili düz satırlar; yazı tipi Figtree. **Değişti (4.39 kararı, yalnız bu temada):** tema düzeni de değiştirir; hesap, kayıt ve yetki kuralları aynıdır. **Ana sayfa (menüde adı Bugün):** ekran kenarına kadar koyu bölümde sıradaki iş. Görevde "Yaptım" tamamlar, aynı yerde "Geri al" çıkar; hatırlatmada "Kaydı aç" ilgili sayfaya götürür (hatırlatma kayıt girilince kalkar); fotoğraf zorunluysa "Görevi aç". "Sonra" yalnız ekrandaki sırayı değiştirir; alttaki işe dokunmak onu öne alır. Altında bugünün sütü, Sonraki işler ve Çiftliğin durumu (kooperatif bakiyesi personele görünmez). Fiyat listesi, grafikler, karne ve hava kartları "Bütün kartlar"da, kişinin kendi panel düzeniyle açılır; ürün geçişi sayfanın altındadır. **Süt yaz:** telefonda bütün ekran; gün başlıktan seçilir, Sabah ve Akşam büyük kutu, altında dünkü litre, tuşlar ekranda, telefonun klavyesi açılmaz. Sabah yazılınca düğme "Akşama geç" olur. İlaçlı inek onayı işaret kutusudur; not ve günlük toplam "Diğer seçenekler"dedir. Bilgisayarda yan panelde klavyeyle yazılır. İnek inek giriş formu değişmedi. **Hayvan sayfası:** boydan boya fotoğraf, üstünde sarı küpe numarası (geçici numara kesik çizgili boş küpe), ad, tek cümlelik durum, "Kayıt ekle"; üreme, tedavi, aşı ve giriş "Hayatı" listesinde; gebelik takvimi, kimlik, yavrular, süt, aşı, tartım, rasyon ve kârlılık dokununca açılan satırlardır. Örnek hayvan Sarıkız bu temada gerçek fotoğrafla görünür. **+ düğmesi** alt çubuğun içinde ve her sayfadadır. Süt, Finans, Hayvanlar ve Diğer sayfaları ile kooperatif ekranlarının düzeni aynıdır; yalnız düz görünüm ve renkler uygulanır. Örnek veride doğumundan önce aşısı görünen buzağılar düzeltildi. Aşı formunda "Zamanı gelenler" artık sayfadaki sayıyla aynıdır; hiç aşılanmamış hayvanlar ayrı "Hiç yapılmayanlar" düğmesindedir (bütün temalarda). Veritabanı dosyası yok. Kod: KehribarPanel.tsx, SutTuslari.tsx, HayvanHayati.tsx, tokens/kehribar.css, domain/hayatCizgisi.ts, BottomSheet tam; test: kehribar.js, hayatCizgisi.test.ts, kontrast.test.ts.

Ayarlar \> Görünüm ve tema bölümünde kullanıcı beş seçenekten birini seçer: **Sistem** (telefonun açık/koyu ayarını izler: açıkta Klasik Çiftlik, koyuda Gece), **Klasik Çiftlik** (açık), **Gece** (koyu), **Güneş** (yüksek kontrast) ve **Doğal** (toprak ve zeytin yeşili). Seçim ekranı 2 sütunlu (geniş ekranda 5 sütunlu) kartlardan oluşur; her kartta temanın küçük önizlemesi (zemin, kart, ana renk, ikincil renk), adı ve bir cümlelik açıklaması bulunur; seçili kartta onay işareti görünür. Seçim dokunur dokunmaz, sayfa yenilenmeden uygulanır.

| **Belirteç**                      | **Klasik Çiftlik**             | **Gece**                       | **Güneş**                      | **Doğal**                      |
|-----------------------------------|--------------------------------|--------------------------------|--------------------------------|--------------------------------|
| Ana renk (primary)                | \#2E6B3A                       | \#74C083                       | \#145A1E                       | \#4E6B2E                       |
| Ana renk üstü yazı                | \#FFFFFF                       | \#0E1A10                       | \#FFFFFF                       | \#FFFFFF                       |
| Toprak (earth)                    | \#7A5230                       | \#D6A97E                       | \#5A3612                       | \#8B5A2B                       |
| Sayfa zemini (bg)                 | \#F7F3EA                       | \#13120E                       | \#FFFFFF                       | \#EFE8DA                       |
| Kart (surface)                    | \#FFFFFF                       | \#1D1B16                       | \#FFFFFF                       | \#FBF7EE                       |
| İkincil zemin (surface-2)         | \#FBF8F2                       | \#24211A                       | \#F3F3F3                       | \#F4EDE0                       |
| Çizgi (line / line-strong)        | \#E2D9C7 / \#CDBFA6            | \#37322A / \#4C463B            | \#1B1B1B / \#000000            | \#DCCFB6 / \#BFAE8D            |
| Metin / ikincil metin             | \#1B1B1B / \#4A4A4A            | \#F3F0E9 / \#CBC5B8            | \#000000 / \#1A1A1A            | \#2A2118 / \#54473A            |
| Başarı (ok)                       | \#2E7D32                       | \#73C477                       | \#145A1E                       | \#3E7B2F                       |
| Uyarı (warn)                      | \#B45309                       | \#F2A54F                       | \#8A3B00                       | \#A35408                       |
| Tehlike (danger)                  | \#C62828                       | \#F27979                       | \#A3001B                       | \#B23A2E                       |
| Bilgi (info)                      | \#1565C0                       | \#72AEF2                       | \#0B3F91                       | \#2F5F8A                       |
| Grafik: toplam / satılan / buzağı | \#2E6B3A / \#1565C0 / \#B45309 | \#74C083 / \#72AEF2 / \#F2A54F | \#145A1E / \#0B3F91 / \#8A3B00 | \#4E6B2E / \#2F5F8A / \#A35408 |
| Kenarlık kalınlığı                | 1 px                           | 1 px                           | 2 px                           | 1 px                           |
| Gölge                             | hafif                          | koyu, hafif                    | yok                            | hafif, sıcak                   |

- Her durum renginin bir de açık zemin tonu (ok-soft, warn-soft, danger-soft, info-soft, primary-soft) vardır; rozet ve uyarı kartı zeminlerinde kullanılır. Değerler tasarım belirteçleri dosyasında (tokens) tek yerde tutulur.

- Kategori renkleri (pasta grafik): İnek, Düve, Tosun, Dana, Buzağı için her temada ayrı ve birbirinden ayırt edilebilir beş renk tanımlanır; renk körlüğü için yanında sayı, yüzde ve etiket her zaman bulunur.

- Tema seçimi kullanıcı bazında saklanır (user_preferences); aynı işletmedeki her kullanıcı kendi temasını seçebilir. İşletme sahibi varsayılan tema önerebilir ancak kullanıcı tercihinin üzerine yazmaz.

- Tüm renkler tek bir belirteç (CSS değişkeni / tasarım token) setinden yönetilir. Bileşenlerde sabit renk kodu kullanılmaz. Grafik, ikon, rozet, form, tablo ve alttan açılan panel renkleri aktif temadan türetilir.

- Her tema WCAG 2.2 AA kontrast hedefini karşılar (gövde metni ≥ 4,5:1; ana rakamlar ve buton yazıları için hedef 7:1). Güneş teması tüm metinlerde 7:1'i hedefler. Durumlar yalnızca renkle anlatılmaz; simge ve metinle desteklenir.

- Mobil uygulamada durum çubuğu ve sistem gezinme çubuğu rengi temaya uyar (theme-color ve Capacitor StatusBar).

> **Sürüm 3.8 – uygulamada yapılan (canlı sitede çalışıyor):** Beşinci tema **Yeşil Vadi** eklendi (işletme sahibinin gönderdiği tasarım örneğinden): koyu yeşil yan menü (bilgisayarda solda, üstünde Agrovia logosu; telefonda alt menü koyu yeşil), açık yeşil zemin, gölgesi yumuşak ve köşeleri yuvarlak beyaz kartlar, yeşil vurgular.

- Yeşil Vadi'de ana paneldeki karşılama kartının üstünde **çiftlik manzarası** (tepeler, kırmızı ahır, silolar, ağaçlar, çit, inekler) vardır ve **hava durumuna göre değişir**: güneşli (güneş, inekler dışarıda), parçalı/kapalı (bulutlar), yağmurlu (koyu gökyüzü, yağmur damlaları, su birikintileri; inekler içeride), karlı (beyaz tepeler, karlı çatı ve ağaçlar, yağan kar), fırtınalı (çok koyu gök, şimşek ve çakma ışığı), sisli (sis bantları), gece (lacivert gök, ay ve yıldızlar, ahır pencerelerinde ışık). Hava bilgisi alınamazsa saate göre güneşli gündüz veya gece gösterilir. Manzaranın sağ altında "Yağmurlu • 12°C" gibi etiket bulunur.

- Hareketler (yağmur, kar, bulut kayması, şimşek) "hareketi azalt" ayarı açık cihazlarda durdurulur. Manzara çizimdir (SVG); ileride gerçek bir çiftlik fotoğrafı eklenebilir.

> **Sürüm 3.9 – uygulamada yapılan (canlı sitede çalışıyor):** **Yeşil Vadi varsayılan tema oldu** (temayı hiç seçmemiş kullanıcılar ve yeni cihazlar bununla açılır; seçilmiş tema korunur). Renkler: koyu orman yeşili menü, canlı tarım yeşili vurgular, beyaz kartlar, yazılarda lacivert (#13223A). Diğer temalar (Sistem, Klasik Çiftlik, Gece, Güneş, Doğal) seçenek olarak kalır.

- **Düzeltme (3.8'e göre):** Sürüm 3.8'deki çizim (SVG) çiftlik sahnesi kaldırıldı; "hava değişince çiftlik görüntüsü de değişsin" isteği artık hava durumu kartındaki gerçek fotoğraflarla karşılanır (Bölüm 6, Sürüm 3.9 kutusu). Karşılama kartı (cari bakiye) yeşil degrade olarak kalır.

- Sayfa başlıkları fotoğraflı şerittir: Hayvanlar (merada sürü), Süt (ahırda sağmal inek), Yem ve rasyon (saman ahırı), Finans (balyalı tarla), Fiyat listesi (saman balyaları). Başlık, kısa açıklama ve sayfanın ana düğmesi şeridin üzerindedir.

- Giriş ekranı: tam ekran çiftlik fotoğrafı (merada Holstein inekler) üzerinde yarı saydam beyaz giriş kartı; logo değişmeden.

- Gezinme: başka sayfaya geçildiğinde ekran en üstten başlar (önceki sayfanın kaydırma konumu taşınmaz).

> **Sürüm 3.38 – uygulamada yapılan (canlı sitede çalışıyor):** **Kişisel görünüm tercihleri:** tema, yazı boyutu ve gebelik çubuğu görünümü her kullanıcıya özeldir; sahip, yönetici ve personel kendi seçimini yapar, başkasını etkilemez. Seçim önce cihazda kullanıcıya özel anahtarla saklanır (aynı telefonda farklı kişiler giriş yapsa da karışmaz); 20261220000001_kisisel_gorunum.sql çalıştırıldıktan sonra hesaba da (user_preferences.gorunum; yalnız kişinin kendisi okur/yazar) yazılır ve başka cihazda giriş yapınca aynı görünüm gelir. Hiç seçim yapmamış kullanıcı o cihazda en son kullanılan görünümle başlar; giriş ekranı ve örnek veri modu da cihazdaki son seçimi kullanır. Ayarlar › Görünüm ve tema'ya "Gebelik çubuğu (hayvan sayfası)" seçimi eklendi (Noktalar, Çizgi, Dönemler, Sıradaki işler); aynı seçim hayvan sayfasındaki düğmeden de yapılır. İşletme sahibinin varsayılan tema önermesi henüz yapılmadı.

## 31.2 Profesyonel SVG ikon dili

- Arayüzde emoji, rastgele Unicode karakter veya farklı çizim stillerinden ikon kullanılmaz. Tek bir tutarlı ikon ailesi kullanılır; tüm ikonlar SVG tabanlı ve uygulama paketine gömülüdür.

- Tercih edilen ikon ailesi Lucide çizgi dili veya aynı kalite ve tutarlılıkta özgün SVG ikon setidir. İkonlar stroke tabanlı, tutarlı çizgi kalınlığında (2 px), yuvarlatılmış uçlu ve aynı 24 px ızgarada tasarlanır.

- İkonlar derleme zamanında paketlenmiş yerel SVG bileşenleri olarak kullanılır. Harici CDN, çalışma anında ikon indirme veya internet bağımlılığı yoktur (Bölüm 23.10).

- Her ikonun anlamlı erişilebilir adı bulunur; dekoratif ikonlar ekran okuyucudan gizlenir. İkon tek başına anlam taşıyorsa yanında metin etiketi de bulunur.

- Menü, süt, yem, hayvan, sağlık, üreme, finans, kesim, stok, uyarı ve raporlar için aynı görsel dilde ikon eşleştirme tablosu (ikon kataloğu) hazırlanır. Boyutlar 16/20/24/32/48 px ölçeğinde tutarlıdır.

- SVG'ler optimize edilir; gereksiz üst veri ve gömülü raster görseller çıkarılır. İkon çizgileri currentColor kullanır ve tüm temalarda otomatik uyum sağlar.

## 31.3 Profesyonel ürün kalitesi

- Arayüz görsel dili modern bankacılık uygulaması kadar düzenli; tarım teknolojisi ürünü kadar profesyonel olmalıdır. Gösterişli çok renkli gradyan, aşırı gölge, gereksiz animasyon ve kalabalık kartlardan kaçınılır. Ana paneldeki bakiye kartında yalnızca ana rengin iki yakın tonu arasında hafif geçiş kullanılabilir.

- İşletme adı ve logo alanı ana panelde güçlü ama sade bir kimlik oluşturur. Kart hiyerarşisi, tipografi, boşluk ve sayısal değerler tüm modüllerde aynı kurala uyar.

- Yükleniyor, boş veri, hata, çevrimdışı, kaydedildi, senkron bekliyor, kritik uyarı ve yetkisiz durumları için tasarlanmış bileşenler bulunur (Bölüm 4.7).

- Animasyonlar kısa (≤ 250 ms), işlevsel ve "azaltılmış hareket" tercihiyle uyumludur. Ahır ortamında düşük ışık (Gece teması) ve güneş altında okunabilirlik (Güneş teması) önceliklidir.

## 31.4 Yazı boyutu

- Ayarlar'da Normal (%100), Büyük (%115) ve Çok büyük (%130) seçenekleri bulunur; telefonun sistem yazı büyütmesi de ayrıca dikkate alınır. %130'da hiçbir ekranda yatay taşma olmaz (Bölüm 4.3, 23.10).

- Büyük rakamlar (bakiye, süt litre) ve buton yazıları yazı boyutu ayarıyla birlikte büyür; ikonlar ve dokunma alanları en az 48 px kalır.

> **Sürüm 3.21 – uygulamada yapılan (canlı sitede çalışıyor):** Yedinci görünüm seçeneği **Yeşil Vadi – Geniş** eklendi: Yeşil Vadi renkleri + bilgisayarda geniş ana panel yerleşimi (ayrıntı Bölüm 6, Sürüm 3.21 kutusu). Teknik: tema seçimi cihazda saklanır; sayfaya data-skin="vadi" ve data-duzen="panorama" işaretleri konur, yerleşim yalnız 1100 piksel ve üzerinde değişir. Hava fotoğrafının kadrajı ve karartması tüm temalarda iyileştirildi.

# 32. AŞAMALARIN TEKLEŞTİRİLMESİ VE ÖZELLİK MATRİSİ

**İlgili bölümler:** 21, 41 (bkz. Konu haritası).

Bölüm 21 ve 23.9'da bazı özellikler farklı alt bölümlerde farklı aşamalara atanmıştır. Aşağıdaki tablo tek ve bağlayıcı yol haritasıdır; aynı özelliğin birden fazla aşamada tekrarlanmasını önler. Ayrıntılı gereksinimler ilgili bölümlerde kalır; burada yalnızca aşama ataması birleştirilir. Bölüm 21 ve 23.9 ile çelişki hâlinde bu tablo geçerlidir.

| **Aşama**                   | **Kapsam**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | **İlgili bölümler**                        |
|-----------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------|
| 1A – Çekirdek               | Proje kurulumu, veritabanı şeması, farm_id ve RLS, kimlik doğrulama, 3 kullanıcı ve roller; tasarım belirteçleri ve 4 tema + Sistem; SVG ikon kataloğu; bileşen kütüphanesi; telefon uyumu ve internetsiz açılış kuralları (internetsiz açılış Sürüm 4.09'da yapıldı – Bölüm 41.3 madde 8d); ilk kurulum sihirbazı; Gelişmiş ayarlar ve süt/yem takip modu seçicileri; hayvan kayıtları, fotoğraf, kategoriler, çıkış/arşiv; pasta grafikleri; soy ağacı; süt girişi (tank bazlı ve hayvan bazlı), tank ve teslimat; fiyat listeleri (süt, süt/besi/buzağı yemi); ana panel iskeleti ve Güncel rakamlar şeridi (süt ve yem); ilk açılış turu ve boş durumlar | 3, 4, 5, 7, 8, 9, 23.1–23.5, 23.10, 25, 31 |
| 1B – Günlük işletme         | Üreme, kızgınlık, tohumlama (toplu dahil), gebelik, kuruya çıkarma, doğum, buzağı ve küpe; aşı, ilaç, bekleme süreleri; yem kartları, torba fiyatıyla alım, grup/hayvan bazlı rasyon, günlük otomatik tüketim, stok yeterlilik ve sipariş uyarıları; ana panel uyarıları; teslim edilen süt tutarı grafiği                                                                                                                                                                                                                                                                                                                                                   | 12, 13, 15, 23.3, 23.5, 26, 6.4            |
| 1C – Finans ve karar destek | Kooperatif karnesi, ekstre, açılış bakiyesi, devir zinciri ve ay kapanışı; gelir–gider, otomatik kaynak bağlantıları; süt–yem kâr/zarar; hayvan maliyet ve performans sekmesi; UKON et fiyatları ve parite; tedarikçi cari hesabı; temel raporlar; demo veri; CSV/Excel; çevrimiçi web sitesi olarak canlıya alma, gerçek veri içe aktarma ve 4 haftalık gerçek kullanım (Bölüm 39–40)                                                                                                                                                                                                                                                                       | 10, 11, 23.6–23.8, 27, 28, 30.1, 35, 37    |
| 2 – Gelişmiş işletme        | Besi tartım ve performans; genel görev sistemi; push bildirimleri; QR ve küpe okuma; çevrimdışı kayıt kuyruğu; gelişmiş raporlar ve göstergeler; mutabakat dosyası içe aktarma; yardım merkezi ve sözlük; sensör verisi; Android (APK/AAB) ve iOS mobil uygulaması ve mağaza yayını (web sürümü oturduktan sonra; Bölüm 37, 39); ana ekran widget'ı                                                                                                                                                                                                                                                                                                          | 14, 16, 17, 18, 29, 33, 36, 37             |
| 3 – Ticari (SaaS)           | Çoklu işletme ve davetler; platform yöneticisi; abonelik, deneme, paket ve limitler; ödeme sağlayıcısı; kullanım istatistikleri ve destek                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 2.3, 21                                    |
| Kooperatif (Bölüm 43)       | Kooperatif paneli ve çiftlik–kooperatif entegrasyonu; adımlar ve sıra Bölüm 43.5.13'tedir (Sürüm 3.91'e kadar 1. ve 2. adım büyük ölçüde, 3. adımdan yem fiyat listesi ve 5. adımdan çalışanlar; Sürüm 3.94'te 4. adımdan depo, yem satışı, üye carisi ve ödeme listesi; Sürüm 3.95'te 3. adımdan kooperatifin süt ve yem fiyatını belirlemesi yapıldı). Kooperatif paketi ve ödeme en sondadır.                                                                                                                                                                                                                                                             | 43, 43.5                                   |

> **Önemli:** Tema ve SVG ikon altyapısı ilk çalışan arayüzden itibaren kurulur; 1C'ye ertelenemez. Süt ve yem takip modu seçicileri 1A'da bulunur; kullanıcı yanlış takip modeline göre veri biriktirmeye zorlanmaz. Ürün önce çevrimiçi web sitesi (PWA) olarak yayınlanır; kod ilk günden Capacitor'a uygun yazılır (kamera, dosya, bildirim erişimi soyut bir katmandan yapılır), ancak mobil derleme web sürümü gerçek kullanımda oturduktan sonra yapılır (Bölüm 39).

# 33. HATA DÜZELTME, YEDEKLEME, GÜNCELLEME VE SÜRÜM YÖNETİMİ

**İlgili bölümler:** 30, 20, 39 (bkz. Konu haritası).

- Her veritabanı değişikliği sürümlü migration ile yapılır. Migration öncesi yedek alınır; başarısız migration için geri dönüş planı hazırlanır.

- Geliştirme, test ve canlı ortamlar ayrılır. Gerçek işletme verisi test ortamına izinsiz kopyalanmaz; demo verisi gerçek veriden ayrı tutulur.

- Yedekleme yalnızca "yedek alınıyor" yazısından ibaret değildir. Geri yükleme testi düzenli yapılır; test tarihi ve sonucu raporlanır.

> **Sürüm 4.95 – yapılan (canlı sitede çalışıyor; 23 Aralık 2026):** 23 Aralık 2026'da **yerel** geri yükleme tatbikatı yapıldı (scripts/yedek/tatbikat.sh; uydurma veri): 82 tablo, erişim kuralları, işlevler ve tetikler aynı döndü, yetki testi dönülen veritabanında 5/5. **Açık:** canlı Supabase hesabı ücretsiz planda ve otomatik günlük yedeği yok; işletme sahibinin kararı (23 Aralık 2026) ücretli plana geçmeden, sistemin belirli aralıklarla kendiliğinden bir Google Drive klasörüne yedek koymasıdır; iş sonraya bırakıldı, henüz yapılmadı. Fotoğraflar veritabanı yedeğine girmez, ayrıca yedeklenmelidir. Canlı yedekten dönüş ölçütü (Bölüm 39, madde 123) henüz karşılanmadı. 75. ve 76. dosyadan önce yedek alınır. Ayrıntı: docs/ortak/yedek_ve_adres_495.md.
>
> **Sürüm 4.96 – yapılan (canlı sitede çalışıyor; 23 Aralık 2026):** \`npm run veritabani\` (scripts/veritabani/sina.sh) geçici bir PostgreSQL'de bütün veritabanı dosyalarını kurar, tekrar çalıştırılabildiklerini, 34 SQL testini, eşzamanlılık testlerini ve yedekten dönüş tatbikatını sınar; GitHub'daki Test akışında her gönderimde PostgreSQL 17 ile de çalışır, canlıya bağlanmaz. **Kural:** yeni veritabanı dosyası bu sınamadan geçmeden gönderilmez; yeni yetki kuralı testiyle gelir. Fotoğraf kuralları artık testlidir (foto_testleri.sql). **Bulunan hata:** canlıdaki 17.12 sürümünde süt toplayıcı, cevabı kaybolan günlük süt kaydını yeniden gönderince liste reddediliyordu; 77. dosyada miktarı aynı olan satır atlanır, yetkiler değişmez. Ayrıntı: docs/ortak/veritabani_testi_496.md.

- Uygulama güncellemesi mevcut kayıtları silmez ve kullanıcının ayarlarını (tema, takip modları, eşikler) varsayılanla ezmez. Yeni özellikler özellik bayrağı (feature flag) ile kontrollü açılabilir.

- Mobil sürümler anlamsal sürüm numarası taşır (ör. 1.4.0); her sürümün değişiklik notu Türkçe yazılır ve uygulama içinde "Yenilikler" olarak gösterilir. Sunucu, desteklemediği eski uygulama sürümünde kullanıcıya güncelleme ister.

- Veri dışa aktarma, işletme sahibinin tüm önemli kayıtları taşınabilir biçimde almasını sağlar. Fotoğraf ve belgeler de dışa aktarma planına dahildir.

- İşlem hatalarında kullanıcıya Türkçe ve ne yapacağını söyleyen hata mesajı verilir; teknik ayrıntılar güvenli loglarda tutulur. Hassas bilgiler loglara yazılmaz.

# 34. SÜRÜM 3.4–3.5 EK KABUL VE TEST SENARYOLARI

**İlgili bölümler:** 22, 21 (bkz. Konu haritası).

Numaralandırma Bölüm 22'deki 1–70 numaralı testlerin devamıdır.

71. Süt modu Hayvan bazlı seçildiğinde sabah/akşam hayvan kayıtları girilebilmeli; hayvan ve işletme toplamları tutarlı hesaplanmalı; ölçüm girilmeyen hayvanlara sıfır veya tahmin yazılmamalıdır.

72. Süt modu Tank bazlı seçildiğinde günlük toplam süt kaydı hayvan seçimi zorunlu olmadan çalışmalı; hayvan başına verim raporları kapalı olmalı ve tank/teslimat/cari hesapları 3.3 kurallarına uymalıdır.

73. Süt takip modu değiştirildiğinde geçmiş hayvan bazlı veya tank bazlı kayıtlar silinmemeli ve geriye dönük otomatik dağıtım yapılmamalıdır.

74. Yem modu Hayvan bazlı seçildiğinde her hayvana farklı süt yemi, besi yemi, saman ve silaj miktarı atanabilmeli; günlük tüketim ve stok düşümü doğru olmalıdır.

75. Yem modu Grup bazlı seçildiğinde Sağmal İnek, Kuru İnek, Düve, Tosun, Dana ve Buzağı gruplarına farklı kg/baş/gün rasyonları girilebilmeli; hayvan sayısı × rasyon hesabı her yem kalemi için ayrı yapılmalıdır.

76. Grup mevcudu veya rasyon tarihi değiştiğinde geçmiş gün tüketimleri korunmalı; değişiklik yalnızca geçerlilik tarihinden itibaren uygulanmalıdır.

77. Hayvan bazlı yem modundan grup bazlı moda veya tersine geçişte geçmiş kayıtlar otomatik paylaştırılmamalı; mod değişikliği onay ve denetim kaydı oluşturmalıdır.

78. Stok 1.000 kg, günlük tüketim 50 kg ise sistem 20 gün kaldığını ve tahmini bitiş tarihini doğru göstermeli; sıfır tüketimde "Tüketim planı yok" yazmalıdır.

79. Bir yem için aktif rasyon ve grup sayısına göre günlük, aylık ve yıllık tüketim tahmini doğru hesaplanmalı; rasyon değiştiğinde gelecek tahminleri yenilenmeli, geçmiş tüketim maliyetleri değişmemelidir.

80. Stok 14/7/3 gün eşiğine geldiğinde ilgili seviyede uyarı oluşmalı; sipariş önerisi hedef stok gününe göre doğru hesaplanmalı; sipariş verilmiş ancak teslim alınmamış ürün fiziksel stoğa eklenmemelidir.

81. Yem alımı, tüketim, fire, iade ve düzeltme işlemleri stok ve finansla tutarlı çalışmalı; yem gideri satın alma anında yalnızca bir kez sayılmalıdır.

82. UKON entegrasyonu İç Anadolu Bölgesi Dana Bıçak fiyatını rapor tarihi ve kaynak bilgisiyle göstermeli; sayfa erişilemezse son başarılı veri tarih etiketiyle korunmalı ve hata kaydı oluşmalıdır.

83. UKON karkas TL/kg fiyatı canlı hayvan TL/kg fiyatı olarak etiketlenmemeli; %2 fire hariç ve peşin fiyat açıklaması kullanıcıya gösterilmelidir.

84. Et kesim fiyatı değiştiğinde eski kesim/satış kayıtlarının fiyatı değişmemeli; işlem tarihindeki fiyatın anlık görüntüsü korunmalıdır.

85. Yayla, Çayır, Kehribar, Mehtap ve Gün Işığı temaları (Sürüm 5.20) arasında geçiş sayfa yenilenmeden çalışmalı; tercih kullanıcı bazında kalıcı olmalıdır.

86. Tüm ikonlar yerel SVG olarak yüklenmeli; uçak modunda ikonlar görünmeli ve ikon/grafik için dış sunucuya istek oluşmamalıdır.

87. SVG ikonlar farklı temalarda kontrastını korumalı; ekran okuyucu etiketleri bulunmalı; emoji veya rastgele ikon stilleri kullanılmamalıdır.

88. Hayvan maliyet ve performans raporunda doğrudan ve paylaştırılmış maliyetler ayrılmalı; yavru satışı annenin geliri olarak yazılmamalıdır.

89. İki kullanıcının aynı kaydı eşzamanlı değiştirmesi sessiz veri kaybına yol açmamalı; çakışma kullanıcıya gösterilmelidir.

90. Finans/stok/süt kayıtlarında geri alma işlemi kaynak kaydı silmek yerine ters hareket üretmeli; denetim geçmişi korunmalıdır.

91. Kısmi tahsilat ve ödeme doğru cari kalemlere dağıtılmalı; kalan bakiye doğru hesaplanmalıdır.

92. İkiz/üçüz doğum, ölü doğum, yavru kaybı ve anne kaybı senaryoları doğru kaydedilmeli; soy ağacı ve üreme durumları tutarlı kalmalıdır.

93. İlaç bekleme süresi birden fazla ilaçta ayrı izlenmeli; süt ve et için en geç bitecek aktif süre doğru uyarılmalıdır.

94. 320, 360, 375 ve 390 px ekranlarda tema seçimi, SVG ikonlar, yem tabloları, rasyon girişleri ve fiyat kartlarında yatay sayfa taşması olmamalıdır.

95. Her ay için: önceki aydan devreden + açılış (varsa) + süt − yem − kesinti − tahsilat + ödeme = ay sonu bakiye olmalı; her ayın ay sonu bakiyesi bir sonraki ayın devredenine kuruşu kuruşuna eşit olmalıdır (12 ay boyunca kontrol edilir).

96. Açılış bakiyesi kurulumda girildiğinde ilk ayın karnesinde ayrı satır olarak görünmeli ve tüm sonraki ayların devredenine yansımalıdır; açılış bakiyesi değiştirilirse tüm devir zinciri yeniden hesaplanmalı ve değişiklik denetim kaydına yazılmalıdır.

97. Kapatılmış bir aya hareket eklenmek istendiğinde işlem engellenmeli; yetkili kullanıcı gerekçe yazarak ayı yeniden açtığında sonraki ayların devredenleri otomatik yeniden hesaplanmalıdır.

98. Kooperatiften tahsilat karnede gider/zarar gibi kırmızı değil, para hareketi olarak (nötr renkte) gösterilmeli; "Ayın net sonucu" yalnızca süt, yem ve kesintiden oluşmalıdır.

99. Hayvan bazlı süt modunda ilaç bekleme süresindeki ineğin ölçülen sütü tanka eklenmemeli ve "ilaçlı ayrılan" miktara otomatik yazılmalıdır.

100. Hayvan bazlı süt modunda 15 ineğin bir sağımı gerçek telefonda 2 dakika içinde girilebilmelidir.

101. Grup bazlı yem modunda bir grubun rasyonu değiştirildiğinde Yem ekranındaki günlük tüketim, kalan gün, bitiş tarihi ve sipariş önerisi anında güncellenmelidir.

102. UKON okuyucusu gerçek sayfa yapısındaki örnek bir HTML tablosundan (başlık "… Dana ve Kuzu Fiyatları (TL/KG) - 26.11.2026", satır "İç Anadolu Bölgesi \| 594,50 \| 577,00") Dana Bıçak için 594.50 değerini ve 26.11.2026 rapor tarihini doğru çıkarmalı; Kuzu sütununu okumamalı; aynı rapor tarihini ikinci kez kaydetmemeli; %25'ten büyük haftalık değişimi onaya düşürmelidir.

103. UKON sayfası düzeni değiştiğinde (tablo bulunamadığında) yanlış veri kaydedilmemeli, hata kaydı açılmalı ve son başarılı fiyat "Son alınan veri" etiketiyle gösterilmeye devam etmelidir.

104. Güneş temasında gövde metni kontrastı en az 7:1, diğer temalarda en az 4,5:1 olmalı (otomatik araçla ölçülür).

105. Üst çubuktaki arama ile küpe numarasının son 3–4 hanesi yazılarak hayvan kartı en fazla 3 dokunuşta açılabilmelidir.

106. Android APK gerçek bir Android 8+ telefonda, iOS sürümü gerçek bir iPhone'da (iOS 15+) kurulup açılmalı; kamera ile hayvan fotoğrafı çekme, internet yokken uygulamayı açma, bildirim izni isteme ve Türkçe izin metinleri çalışmalıdır.

107. Uygulama içinden hesap ve veri silme talebi başlatılabilmeli (App Store kuralı); talep işletme sahibine ve platform yöneticisine iletilmeli ve denetim kaydına yazılmalıdır.

108. Mobil uygulamada CSV/Excel ekstresi paylaş menüsü ile WhatsApp, e-posta veya Dosyalar'a gönderilebilmelidir.

109. Uygulama güncellemesi sonrasında tema, takip modları, eşikler ve taslak formlar korunmalıdır.

110. Ekstre ve devir zinciri 1.000 hareketli bir ayda 3G bağlantıda 3 saniye içinde açılmalıdır.

# 35. KOOPERATİF CARİ DEVİR, AÇILIŞ BAKİYESİ VE AY KAPANIŞI

**İlgili bölümler:** 10, 11, 43 (bkz. Konu haritası).

Amaç: Kooperatif karnesinde her ayın gelir ve giderleri toplandığında ortaya çıkan sonucun bir sonraki aya doğru ve görünür biçimde devretmesi. Bu bölüm Bölüm 10.4 ve 23.6'yı tamamlar ve karne tablosunun düzenini belirler.

## 35.1 Formül

| **Satır**                | **İşaret** | **Açıklama**                                                           |
|--------------------------|------------|------------------------------------------------------------------------|
| A. Önceki aydan devreden | ±          | Bir önceki ayın ay sonu bakiyesi (ilk ayda 0)                          |
| Açılış bakiyesi          | ±          | Yalnız sistemin ilk ayında; kurulumda girilen başlangıç alacak/borç    |
| Teslim edilen süt        | \+         | Kabul edilen kg × teslimat anındaki fiyat (Bölüm 23.4)                 |
| Kooperatiften alınan yem | −          | Torba × alım anındaki torba fiyatı (Bölüm 23.3)                        |
| Kesintiler               | −          | Aidat, stopaj ve diğer kooperatif kesintileri                          |
| B. Ayın net sonucu       | =          | Süt − yem − kesinti (ayın ekonomik sonucu)                             |
| Kooperatiften tahsilat   | −          | Kooperatifin işletmeye ödediği para; alacağı azaltır                   |
| Kooperatife ödeme        | \+         | İşletmenin kooperatife ödediği para; borcu azaltır                     |
| Mahsup                   | ±          | Formül dışı karşılıklı kapatmalar (Bölüm 10.3)                         |
| C. Para hareketleri      | =          | Tahsilat ve ödemeler (ve mahsuplar) toplamı                            |
| Ay sonu bakiye           | =          | A + açılış + B + C; bir sonraki ayın "önceki aydan devreden" satırıdır |

- Pozitif bakiye: kooperatiften alacak. Negatif bakiye: kooperatife borç. Sıfır: hesap kapalı.

- Devreden hesabı: ayın ilk gününden önceki tüm cari hareketlerin (açılış dahil) toplamıdır. Kapanmış aylarda kapanış kaydındaki tutar kullanılır ve hareket toplamıyla eşitliği her gece kontrol edilir; fark varsa yöneticiye uyarı açılır.

- Hareket tarihi: cari hareketin ayı, belge (fiş/fatura/dekont) tarihine göre belirlenir. Ör. 31 Ocak akşam sütü 1 Şubat'ta teslim edilirse teslimat Şubat hareketidir.

- Yuvarlama: tutarlar kuruş hassasiyetinde (2 ondalık) saklanır; satır toplamları yuvarlanmış değerlerden değil saklanan değerlerden hesaplanır.

## 35.2 Karne ekranı düzeni

- Karne tablosu üç blok hâlinde gösterilir: **A. Önceki aydan devreden**, **B. Ayın net sonucu (süt − yem − kesinti)** ve **C. Para hareketleri (tahsilat ve ödemeler)**; en altta "Ay sonu bakiye (A + B + C)".

- Tablonun altında yeşil zeminli bir kutu: "\[Sonraki ay\] ayına devreden: +₺106.237,85". Ana paneldeki karne özetinde de son satır "Aralık ayına devreden" biçimindedir.

- Renkler: süt yeşil (+), yem ve kesinti kırmızı (−); tahsilat ve ödeme nötr/bilgi renginde gösterilir, çünkü bunlar zarar değil para hareketidir. Tahsilat satırının altında "hesabınıza yatan para; alacağı azaltır" açıklaması bulunur.

- **Devir zinciri kartı:** Son 12 ayın tablosu: Ay \| Devreden \| Ay içi (B + C) \| Ay sonu \| ✓. Her satırda ay sonunun bir sonraki ayın devredenine eşit olduğu onay işaretiyle gösterilir; eşitsizlikte kırmızı ünlem ve açıklama çıkar. Ay adına dokununca o ayın karnesi açılır. Dar ekranda tablo kendi kabı içinde kayar; en önemli sütun olan "Ay sonu" görünür kalacak şekilde sütun sayısı 4'ü geçmez.

- **Yıllık özet:** Karne ekranında Aylık \| Yıllık seçici; yıllık görünümde 12 ayın süt, yem, kesinti, tahsilat, ödeme toplamları ve yıl başı devreden / yıl sonu bakiye.

## 35.3 Açılış bakiyesi

- İlk kurulum sihirbazında (Bölüm 5, adım 5) kooperatifle mevcut alacak/borç sorulur: tutar, yön (alacak/borç), tarih ve açıklama. Bilinmiyorsa 0 girilir ve sonradan Ayarlar'dan düzeltilebilir.

- Açılış bakiyesi bir cari hareket olarak (tür: açılış) ilk ayın başına yazılır, karnede ayrı satırda görünür ve sonraki tüm devredenlere yansır.

- Açılış bakiyesinin değiştirilmesi yalnız işletme sahibine açıktır, gerekçe ister, denetim kaydına yazılır ve kapanmış aylar varsa onların yeniden açılmasını gerektirir.

## 35.4 Ay kapanışı

- Geçmiş bir ay, işletme sahibi veya yönetici tarafından "Ayı kapat" düğmesiyle kapatılabilir. Kapanışta devreden, ay net, para hareketleri ve ay sonu tutarları cooperative_month_close tablosuna anlık görüntü olarak yazılır; karnede "Kapalı ay" rozeti görünür.

- Kapalı aya yeni hareket eklenemez ve mevcut hareket değiştirilemez. Düzeltme gerekiyorsa yetkili kullanıcı gerekçe yazarak ayı yeniden açar; düzeltme yapılır, ay yeniden kapatılır ve sonraki ayların devredenleri otomatik yeniden hesaplanır. Tüm adımlar denetim kaydına yazılır.

- Kooperatif ekstresiyle mutabakat (Bölüm 10.5) ayı kapatmadan önce önerilir; mutabakat farkı varsa kapanış ekranı farkı gösterir ve onay ister.

- Ay kapanışı isteğe bağlıdır; kapanmamış aylar da doğru devreder. Kapanış, geçmişin yanlışlıkla değişmesini önlemek içindir.

## 35.5 Dışa aktarma

- Aylık ekstre ve yıllık karne CSV (noktalı virgül ayraçlı, Türkçe ondalık) ve Excel olarak alınır; her dosyanın ilk satırı devreden, son satırı ay sonu bakiyedir. Mobil uygulamada dosya paylaş menüsüyle gönderilir (Bölüm 37).

# 36. KULLANILABİLİRLİK İLKELERİ VE ÖNERİLER

**İlgili bölümler:** 4, 31 (bkz. Konu haritası).

Uygulama ahırda, tek elle, eldivenle ve güneş altında kullanılacağı için Bölüm 4'teki kurallara ek olarak aşağıdaki özellikler benimsenmiştir. "Aşama" sütunu Bölüm 32 ile uyumludur.

| **Özellik**                                  | **Ne işe yarar**                                                                | **Aşama** |
|----------------------------------------------|---------------------------------------------------------------------------------|-----------|
| Üst çubukta hayvan arama                     | Küpe numarasının son haneleri veya isimle her ekrandan 3 dokunuşta hayvan kartı | 1A        |
| Hızlı işlemler (+) ve ana panel kısa yolları | Süt gir, Yem gir, Fiyat gir, Ekstre, Tohumlama, Doğum tek dokunuşla             | 1A        |
| Son değer önerisi ve varsayılanlar           | Dünkü süt, son kullanılan boğa, son yem ve torba fiyatı hazır gelir             | 1A        |
| Geri al bildirimi (5 sn)                     | Yanlış kaydı ters kayıtla anında geri alma                                      | 1A        |
| Tema seçimi ve yazı boyutu                   | Gece sağımında Gece, güneş altında Güneş teması; büyük yazı                     | 1A        |
| Uyarıdan doğrudan işlem                      | Gebelik kontrolü, ilaç uygulandı, kuruya çıkar, sipariş ver uyarı kartında      | 1B        |
| Sağım sırasına göre süt listesi              | Hayvan bazlı modda sırayla hızlı giriş, otomatik sonraki alan                   | 1A        |
| Mod değişikliği öncesi etki paneli           | Kullanıcı neyin değişeceğini görerek onaylar                                    | 1A        |
| Haptik geri bildirim                         | Kaydet ve hata durumunda kısa titreşim (mobil uygulama)                         | 1C        |
| Paylaş menüsüyle ekstre                      | Karneyi WhatsApp veya e-postayla gönderme                                       | 1C        |
| Bildirimden doğrudan işlem                   | "Gebelik kontrolü" bildiriminde Gebe / Gebe değil düğmeleri                     | 2         |
| Küpe barkod/QR ve RFID okuma                 | Kamerayla veya RFID okuyucuyla hayvanı bulma                                    | 2         |
| Ana ekran widget'ı                           | Bugünkü süt, tank ve kritik uyarılar telefon ana ekranında                      | 2         |
| Sesli sayı girişi (isteğe bağlı)             | "Sabah on iki buçuk" gibi sesli giriş; her zaman ekranda onay                   | 2         |
| Tablet yatay düzen                           | Sol menü + iki sütunlu içerik; sağım odasında tablet kullanımı                  | 2         |

- Her yeni ekran için Bölüm 4.11'deki gibi hedef süre ve en fazla dokunuş sayısı belirlenir ve sahada test edilir.

- Kullanıcıya bilmediği veri zorla sorulmaz; isteğe bağlı alanlar "Ayrıntı ekle" altında durur.

- Önemli rakamlar (bakiye, süt litre, kalan gün) her zaman büyük, birimli ve tarihlidir; tahmin olan her değer "tahmin" etiketi taşır.

# 37. MOBİL UYGULAMA: ANDROID (APK/AAB) VE iOS

**İlgili bölümler:** 39, 3.3, 23.10 (bkz. Konu haritası).

> **Zamanlama (3.6):** Bu bölüm, Bölüm 39'daki web sürümü canlıya alındıktan ve geçiş ölçütleri sağlandıktan sonra uygulanır. Web sürümü geliştirilirken bu bölümdeki kurallar (eklentiye uygun soyut katman, izin metinleri, sürüm numarası) şimdiden dikkate alınır.

Nihai ürün Android ve iOS mağaza uygulamasıdır. Tasarım ve iş akışı kontrolleri HTML prototip üzerinden yapılmaya devam eder; uygulama ekranları prototiple aynı yerleşim, metin ve davranışta olmalıdır. Prototip sunucuya bağlanmaz ve örnek veri kullanır; gerçek uygulama Bölüm 3'teki altyapıya bağlıdır.

## 37.1 Teknoloji kararı

- **Capacitor** kullanılır: React + TypeScript web uygulaması aynı kod tabanıyla Android ve iOS yerel kabuğuna paketlenir. Gerekçe: HTML prototipten uygulamaya geçiş en kısa yoldur, tek kod tabanı web/PWA ve iki mobil platformu birlikte sürdürür, yerel özelliklere (kamera, dosya, bildirim) eklentilerle erişilir.

- Alternatif React Native/Expo yalnızca performans ölçümleri Capacitor ile hedeflere (Bölüm 4.10) ulaşılamadığını gösterirse ve işletme sahibi onaylarsa değerlendirilir.

- Desteklenen en düşük sürümler: Android 8.0 (API 26) ve güncel Android System WebView; iOS 15. Daha eski cihazlarda uygulama açılışta güncelleme gerektiğini Türkçe olarak bildirir. Web/PWA için tarayıcı hedefi Bölüm 23.10'daki gibidir.

## 37.2 Yerel özellikler (Capacitor eklentileri)

| **İhtiyaç**                   | **Eklenti / yöntem**                                  | **Not**                                                          |
|-------------------------------|-------------------------------------------------------|------------------------------------------------------------------|
| Hayvan fotoğrafı, makbuz      | Camera + Filesystem                                   | Yükleme öncesi 1600 px'e küçültme (Bölüm 3.2)                    |
| Ekstre ve rapor paylaşma      | Share + Filesystem                                    | CSV/Excel/PDF dosyası paylaş menüsüyle                           |
| Bildirimler                   | Push Notifications (FCM / APNs) + Local Notifications | İzin metni Türkçe; izin verilmezse uygulama içi bildirim merkezi |
| İnternetsiz çalışma           | Network + SQLite veya IndexedDB kuyruğu               | Bölüm 3.3; çakışma çözümü ve idempotent gönderim                 |
| Ayarlar ve tema               | Preferences                                           | Tema, yazı boyutu, son seçimler                                  |
| Durum çubuğu ve açılış ekranı | StatusBar + SplashScreen                              | Tema rengine uyum                                                |
| Haptik                        | Haptics                                               | Kaydet/hata titreşimi                                            |
| Küpe/QR okuma (Aşama 2)       | Barcode scanning eklentisi                            | Kamera izni                                                      |
| Uygulama içi bağlantılar      | App (deep link)                                       | Bildirimden ilgili hayvan/işlem ekranına                         |

> **Sürüm 4.66 notu (tutarlılık kontrolü):** Deneme APK'da (Sürüm 4.65) uygulama canlı siteyi açar; bu tablodaki eklentiler henüz kullanılmıyor. Dosya paylaşma Share/Filesystem eklentisi yerine kendi küçük köprüsüyle yapıldı (DosyaKoprusu.java: İndirilenler'e kaydet + paylaş menüsü); kamera ve konum WebView izinleriyle, internetsiz çalışma sitenin hizmet çalışanıyla sağlanır. Bildirim, StatusBar/SplashScreen ayarı ve diğer eklentiler mağaza sürümünde bu tabloya göre eklenir.

## 37.3 Derleme, imzalama ve dağıtım

- Android: test için imzalı APK (dosya olarak telefona kurulur), Play Store için imzalı AAB. İmza anahtarı (keystore) güvenli kasada saklanır, kaybı uygulamanın güncellenememesi demektir.

- iOS: Apple Developer hesabı gerekir; derleme Xcode (macOS) veya bulut derleme hizmetiyle yapılır; test TestFlight ile, yayın App Store ile.

- Ortamlar: geliştirme, test ve canlı için ayrı sunucu adresleri; mobil derlemede hangi ortama bağlanıldığı ayarlar ekranında küçük yazıyla görünür (canlı dışında).

- Sürüm numarası ve değişiklik notu her derlemede güncellenir (Bölüm 33). Web katmanı güncellemesi mağaza kurallarına uygun olduğu sürece yeniden yayın gerektirmeyen yöntemle de dağıtılabilir; veritabanı şeması değiştiren sürümler mağaza sürümüyle birlikte yayınlanır.

## 37.4 Mağaza ve yasal gereksinimler

- Gizlilik politikası ve KVKK aydınlatma metni uygulama içinden ve mağaza sayfasından erişilebilir olmalıdır.

- Play Store "Veri güvenliği" formu ve App Store "Gizlilik etiketleri" toplanan verilere (konum toplanmıyorsa belirtilerek, fotoğraf, ad, e-posta) göre doldurulur.

- Uygulama içinden hesap silme talebi başlatılabilmelidir (Apple zorunluluğu); silme talebi işletme verisinin sahipliği kurallarına göre işlenir (işletme sahibi hesabı silinirken işletme verisinin dışa aktarılması önerilir).

- Kamera, bildirim ve dosya izinlerinin her biri için Türkçe, ne için istendiğini açıklayan izin metinleri bulunur; izin reddedilirse uygulama çalışmaya devam eder ve ilgili özelliği nasıl açacağını anlatır.

- UKON gibi dış kaynak verileri kaynak adıyla gösterilir; uygulama bu kurumlarla bağlantılıymış gibi sunulmaz.

## 37.5 HTML prototip ile uyum

- HTML prototip, ekran yerleşimi, metinler, renkler (4 tema), ikonlar ve iş akışları için onaylı görsel referanstır. Her uygulama ekranı geliştirildiğinde prototiple yan yana karşılaştırılır; fark varsa ya uygulama düzeltilir ya da prototip güncellenip işletme sahibine onaylatılır.

- Prototipteki örnek veriler ve hesap kuralları (devir zinciri, stok tahmini, hayvan bazlı süt özeti) birim testlerinde örnek giriş/çıkış olarak kullanılabilir.

> **Sürüm 4.65 – uygulamada yapılan (canlı sitede çalışıyor):** **Deneme Android APK'sı** (21 Aralık 2026; işletme sahibinin isteği: "biz artık apk yapsak mı" → "Deneme APK yap"). **Prompt uyumu:** Bölüm 39.5'teki 4 haftalık gerçek kullanım ölçütü henüz dolmadı (gerçek veriye 7 Aralık 2026'da geçildi); sahibe bildirildi, sahip yalnız kendi telefonunda iç deneme için APK istedi. Play Store yayını ölçütler sağlanınca yapılır. **Yapı:** mobil/ klasöründe ayrı paket (Capacitor 9; web uygulamasının bağımlılıklarına dokunmaz, eslint dışında). Uygulama kimliği **tr.com.agrovia.app** (Play Store'da kalıcıdır), adı Agrovia, simgeler public/brand/icon-maskable-512.png'den üretildi. Uygulama paketlenmiş web dosyası değil **canlı siteyi (https://app.agrovia.com.tr) açar**: sitedeki her güncelleme uygulamaya kendiliğinden gelir; internet yokken ilk açılışta www/hata.html ("İnternet bağlantısı yok – Tekrar dene") görünür, bir kez açıldıktan sonra hizmet çalışanı sayesinde internetsiz süt kaydı tarayıcıdaki gibi çalışır. Kullanıcı aracısına AgroviaAndroid/1 eklenir. İzinler: internet, kamera (küpe/hayvan fotoğrafı), konum (işletme konumu, rota); her biri ilk kullanımda sorulur. **Dosya indirme:** Android WebView blob bağlantısıyla indirme yapamadığından Excel/PDF/CSV indirme tek yere toplandı (src/lib/dosyaIndir.ts; csv.ts, xlsx.ts, pdfRapor.ts bunu kullanır); uygulamada dosya yerel köprüye (window.AgroviaYerel – DosyaKoprusu.java) verilir, Android 10+ İndirilenler klasörüne kaydedilir ve paylaşma menüsü (WhatsApp, Drive…) açılır; tarayıcıda davranış değişmedi. **Bildirim:** WebView web bildirimini desteklemediği için uygulamada Bildirim kartı "Deneme Android uygulamasında telefona bildirim henüz yok; Chrome'da açıp ana ekrana ekleyin" der. **Derleme:** .github/workflows/android.yml – elle (Actions › Android APK › Run workflow) veya mobil/ değişince; Node 24, Java 21; APK deneme (debug) imzasıyla imzalanır – **gizli anahtar kullanılmaz**; çıktı GitHub › Releases › **deneme-apk** (agrovia-deneme.apk, yaklaşık 5,5 MB) ve iş akışı Artifacts. Deneme imzası derlemeden derlemeye değişebileceği için yeni APK kurulmazsa eskisi kaldırılıp yenisi kurulur (veriler sunucudadır). Kurulum adımları mobil/README.md'de. **Kalanlar:** 41.3 madde 7. **Test:** dosyaIndir.test.ts (2 birim testi: tarayıcıda blob, uygulamada köprüye base64); rapor, tamrapor, koopacilis, kooppara, koopgecmis e2e testleri geçti; GitHub'da APK derlemesi başarılı, APK içindeki ayar dosyası ve hata sayfası denetlendi. Telefonda kurulum: işletme sahibi 21 Aralık 2026'da kendi Android telefonuna kurdu, sorunsuz çalıştı.

# 38. GELİŞTİRME ARACINA GÜNCELLENMİŞ SON TALİMAT

**İlgili bölümler:** 24, 41.4 (bkz. Konu haritası).

Bu belgenin tamamını tek bir ürün gereksinim dokümanı olarak ele al. Yalnızca son eklenen bölümleri uygulayıp eski modülleri atlama. Önce 1–40. bölümleri analiz et; aynı konudaki hükümleri ilgili modül altında grupla ve çapraz referansları (yeşil kutular) koru. Eski gereksinimlerden hiçbir alanı, ekranı, raporu, hesaplamayı, iş akışını veya kabul testini izinsiz kaldırma.

- **İlk çıktı:** çelişki ve bağımlılık matrisi; veri modeli/ER diyagramı (Bölüm 30.1 dahil); yetki matrisi; merkezi hesaplama kataloğu (formüller ve örnek giriş/çıkış); Bölüm 32'ye göre aşama planı; ekran akışları; test stratejisi (1–126 numaralı testlerin otomatik/manuel ayrımı).

- **İkinci çıktı:** Süt takip yöntemi ve Yem takip yöntemi için birbirinden bağımsız kurulum ekranları, her iki modun ekran taslakları ve veri modeli farkları.

- **Üçüncü çıktı:** tasarım sistemi; 4 tema + Sistem belirteç dosyası (Bölüm 31.1); SVG ikon kataloğu; tema önizlemeleri; 320–430 px telefon, tablet ve masaüstü düzenleri.

- **Dördüncü çıktı:** Web sitesi canlıya alma planı (alan adı, barındırma, HTTPS, giriş ve şifre sıfırlama, yedekleme, izleme; Bölüm 39) ve gerçek veri içe aktarma şablonları (Bölüm 40). Capacitor iskeleti ve Android/iOS derleme adımları web sürümü oturduktan sonra (Bölüm 37).

- **Beşinci çıktı:** modülleri gerçek veritabanına bağlı, çalışan şekilde aşamalı geliştir. Statik demo ekranı, çalışmayan buton, sahte grafik veya sabit fiyat kullanma. UKON okuyucusunu sayfanın güncel yapısını doğruladıktan sonra yaz (Bölüm 27).

- Her aşama sonunda tamamlananlar, eksikler, bilinen hatalar, çalıştırılan ve başarısız testler, migration değişiklikleri, güvenlik kontrolleri, gerçek telefonda deneme sonuçları ve sonraki aşama onayını raporla.

- İşletme sahibinin onayı olmadan kapsam daraltma, modül silme, veri alanı kaldırma, varsayılan takip modunu değiştirme veya eski kayıtları dönüştürme.

- Ürün; profesyonel bir tarım teknolojisi şirketinin yıllardır geliştirdiği ticari yazılım kalitesinde, ancak çiftçinin günlük kullanımında son derece hızlı ve anlaşılır olmalıdır.

# 39. YAYIN SIRASI: ÖNCE ÇEVRİMİÇİ WEB SİTESİ, SONRA MOBİL UYGULAMA

**İlgili bölümler:** 42, 37, 2.3 (bkz. Konu haritası).

Ürün ilk olarak internet tarayıcısından açılan, kullanıcı hesabıyla giriş yapılan bir web sitesi olarak yayınlanır. Aynı site telefonda "Ana ekrana ekle" ile uygulama gibi açılır (PWA). Gerçek veriler yüklenip sistem günlük kullanımda oturduktan sonra aynı koddan Android ve iOS uygulaması üretilir (Bölüm 37).

> **Gerekçe:** Web sürümünde güncellemeler anında herkese ulaşır, mağaza onayı beklenmez; hatalar gerçek veriyle hızlı düzeltilir; telefon, tablet ve bilgisayardan aynı hesapla girilir. Mobil uygulama ancak web sürümü doğrulandıktan sonra yapılırsa mağaza süreci tek seferde ve sorunsuz geçer. Kod tabanı aynı olduğu için iş tekrarlanmaz.

## 39.1 Altyapı ve barındırma

- Ön yüz (React + TypeScript, Vite ile derlenmiş statik dosyalar) bir statik barındırma hizmetinde (ör. Vercel, Netlify veya Cloudflare Pages) yayınlanır; arka uç Supabase'dir (veritabanı, kimlik doğrulama, dosya depolama, zamanlanmış işler).

- Supabase projesi KVKK açısından Türkiye'ye yakın bir veri merkezi bölgesinde (ör. AB/Frankfurt) açılır; bölge seçimi ve yurt dışına veri aktarımı aydınlatma metninde belirtilir.

- İşletmeye ait bir alan adı (ör. sonradan seçilecek marka adıyla .com.tr veya .com) alınır; tüm trafik HTTPS üzerindendir; HTTP isteği HTTPS'e yönlendirilir.

- Üç ortam ayrılır: geliştirme, test (örnek verili) ve canlı. Canlı ortama yalnızca test ortamında denenmiş sürüm çıkar (Bölüm 33).

- Başlangıçta sağlayıcıların ücretsiz veya giriş seviyesi planları yeterli olabilir; günlük otomatik yedekleme ve geri yükleme gerektiği için canlı veride yedeklemeyi içeren plan seçilir. Güncel fiyat ve limitler sağlayıcıların kendi sayfalarından kontrol edilir.

- Hata ve performans izleme (ör. hata kayıt servisi ve basit çalışma süresi izleme) canlıya almadan önce kurulur; hassas veriler izleme kayıtlarına yazılmaz.

## 39.2 Hesap ve giriş

- **Kayıt yoktur (Sürüm 3.10'da değişti, aşağıdaki kutuya bakın):** Siteye dışarıdan kayıt olunmaz. İlk hesabı (işletme sahibi) platform kurulumunda geliştirici açar; diğer kullanıcıları işletme sahibi Ayarlar \> Kullanıcılar'dan e-posta ve geçici şifreyle açar (Bölüm 2.1). Kullanıcı ilk girişte şifresini değiştirir.

- **Giriş ekranı:** uygulama adı ve işletme adı, e-posta ve şifre alanları, "Bu cihazda oturumum açık kalsın" seçeneği, "Giriş yap" ve "Şifremi unuttum". Hata mesajları Türkçe ve ne yapılacağını söyler; e-postanın kayıtlı olup olmadığı hata mesajından anlaşılmaz.

> **Sürüm 4.66 notu (tutarlılık kontrolü):** Google / Apple ile hızlı giriş düğmeleri değerlendirildi; işletme sahibinin kararıyla şimdilik bekliyor. Yapılırken uyulacak kurallar (gizli anahtarı sahip Supabase paneline girer, düğme ayar yokken görünmez, KVKK onayı düğmeden önce, Apple için geliştirici üyeliği) 41.3 madde 8j'de.

- **Şifre kuralları:** en az 8 karakter; sık kullanılan şifreler reddedilir; şifre açık metin saklanmaz (Supabase Auth). Art arda 5 hatalı denemeden sonra kısa süreli bekletme uygulanır.

- **Şifremi unuttum:** e-postaya tek kullanımlık, 1 saat geçerli yenileme bağlantısı gönderilir. E-posta gönderimi için alan adına bağlı gönderici adresi ve SPF/DKIM ayarları yapılır.

> **Sürüm 5.2 – uygulamada yapılan (23 Aralık 2026):** E-postadaki davet ya da şifre bağlantısıyla açılınca önce yarım kalmış çıkış tamamlanır: önceki kişinin oturumu telefondan silinir. Hesap bilgisi ve şifre alanı ancak bağlantının kendisi doğrulanınca görünür; doğrulanamazsa "Bağlantı doğrulanamadı" yazısı ve giriş ekranına dönüş düğmesi çıkar. Adreste yalnız bağlantı türünün yazması hiçbir yetki vermez.

- **Oturum:** "açık kalsın" seçiliyse oturum 30 gün, seçili değilse tarayıcı kapanınca biter. Kullanıcı Ayarlar'dan açık oturumlarını (cihaz ve son kullanım) görür ve kapatabilir; işletme sahibi bir kullanıcının tüm oturumlarını kapatabilir ve hesabını pasifleştirebilir.

- İsteğe bağlı iki adımlı doğrulama (e-posta kodu veya doğrulama uygulaması) işletme sahibi hesabı için önerilir; Aşama 2'de zorunlu hâle getirilebilir.

- Yetkiler yalnız menü gizleyerek değil, veritabanı (RLS) düzeyinde uygulanır; giriş yapmamış kullanıcı hiçbir veriye erişemez (Bölüm 2.2, 3.2).

> **Sürüm 3.8 – uygulamada yapılan (canlı sitede çalışıyor):** Giriş: **"E-posta veya kullanıcı adı"** + şifre. Kayıt her zaman e-postayla yapılır; kullanıcı adı sonradan Ayarlar \> Hesap'tan belirlenir (3–30 karakter; küçük harf, rakam, nokta, alt çizgi; benzersiz). Kullanıcı adıyla girişte veritabanındaki güvenli fonksiyon (kullanici_eposta) şifre doğruysa e-postayı döndürür, sonra normal giriş yapılır. "Şifremi unuttum" e-postaya sıfırlama bağlantısı gönderir. (20261206000001_kullanici_adi.sql)

- **Sıradaki iş:** Kullanıcının kendi kendine e-postayla kayıt olması ve ardından genişletilmiş kurulum sihirbazı (Bölüm 5) – Sürüm 3.10'da yapıldı (aşağıdaki kutu).

> **Sürüm 3.10 – uygulamada yapılan (canlı sitede çalışıyor):** **E-postayla kendi kendine kayıt** açıldı. Bu madde yukarıdaki "Kayıt yoktur" kuralını şöyle düzeltir: işletme **sahipleri** kendi hesabını açabilir; **personel** hesaplarını yine işletme sahibi açar.

- Giriş ekranında "Hesabınız yok mu? **Hesap oluşturun**" bağlantısı → Kayıt ekranı: ad soyad, e-posta, şifre (en az 8 karakter, en az bir harf ve bir rakam), şifre tekrar. Hatalar alanın altında Türkçe gösterilir.

- Gönderince **"E-postanızı onaylayın"** ekranı açılır; hesap, e-postadaki bağlantıya dokunulunca etkinleşir. Adres zaten kayıtlıysa da aynı ekran gösterilir (e-postanın kayıtlı olup olmadığı belli edilmez); kullanıcıya giriş yapması veya "Şifremi unuttum"u kullanması söylenir.

- Onaydan sonraki ilk girişte "İşletmenizi kurun" ekranı ve kurulum sihirbazı açılır (Bölüm 5, Sürüm 3.10 kutusu). Yeni hesap yalnız kendi kurduğu işletmenin verisini görür (RLS).

- Supabase ayarları: Authentication'da **"Allow new users to sign up" açık**, **"Confirm email" açık**; Site URL ve Redirect URLs canlı site adresi. Kayıt kapatılırsa form "Yeni kayıt şu an kapalı" der.

- Deneme modunda kayıt formu çalışır görünür ama hiçbir yere bilgi göndermez (not gösterilir).

- **Canlıya almadan önce eksik:** KVKK aydınlatma metni ve kayıt sırasında açık rıza onayı, kullanım koşulları; e-postaların alan adına bağlı göndericiyle (SPF/DKIM) gönderilmesi.

> **Sürüm 3.11 – uygulamada yapılan (canlı sitede çalışıyor):** **KVKK aydınlatma metni ve kullanım koşulları** eklendi (Sürüm 3.10'da "canlıya almadan önce eksik" denen maddenin ilk kısmı):

- **/kvkk – Aydınlatma Metni** (KVKK md. 10): veri sorumlusu; işlenen veriler (kimlik-iletişim, hesap güvenliği, işletme ve konum, kayıtlar ve fotoğraflar, onay kaydı; özel nitelikli veri istenmez); amaçlar; hukuki sebepler (md. 5/2 c, ç, e, f) ve toplama yöntemi; aktarım (işletmenin yetkili kullanıcıları; veri işleyen olarak Supabase ve Vercel, sunucuları yurt dışında olabilir – md. 9; Open-Meteo'ya yalnız yer adı ve koordinat; yasal zorunlulukta kurumlar; satış/reklam yok); saklama süresi; md. 11 hakları ve 30 gün içinde ücretsiz başvuru.

- **/kosullar – Kullanım Koşulları:** hesap ve şifre sorumluluğu, kayıt olanın kendi işletmesinin sahibi olması, kayıtların kullanıcıya ait olması, hesaplamaların yardımcı bilgi olduğu (resmi belge ve uzman görüşü esastır), kullanım kuralları, hizmet sürekliliği, değişiklikler.

- **Kayıt formunda zorunlu onay kutusu:** "Kullanım Koşulları'nı okudum ve kabul ediyorum. Kişisel verilerimin Aydınlatma Metni'nde anlatıldığı şekilde işleneceği konusunda bilgilendirildim." İşaretlenmeden kayıt gönderilmez. Onaylanan metin sürümleri ve zaman hesabın bilgilerine yazılır (aydinlatma_surum, kosul_surum, onay_zamani). Metin değişince src/lib/yasal.ts içinde sürüm ve tarih artırılır.

- Bağlantılar: giriş ekranının altında, kayıt formunda (yeni sekmede açılır), Ayarlar \> Hesap \> Yasal. Sayfalar giriş yapmadan da açılır.

- **Eksik:** veri sorumlusunun adı/unvanı, adresi ve başvuru e-postası (src/lib/yasal.ts – VERI_SORUMLUSU). Bunlar eklenene kadar metinlerin başında "taslak" uyarısı görünür. Metinlerin (özellikle yurt dışına aktarımın hukuki dayanağının) yayından önce bir hukukçuya kontrol ettirilmesi önerilir; açık rıza hizmet şartına bağlanmamıştır.

> **Sürüm 3.12 – uygulamada yapılan (canlı sitede çalışıyor):** Veri sorumlusu: **Adem KARAKETİR – Agrovia**, adres **Nevşehir**, başvuru e-postası **destek@agrovia.com** (geçici olarak). Metinlerdeki "taslak" uyarısı kalktı; e-posta tıklanınca e-posta uygulaması açılır.

- **Yapılacak:** açık tebligat adresinin eklenmesi; destek@agrovia.com adresinin gerçekten alınıp e-posta alabildiğinin doğrulanması (agrovia.com alan adı işletmeye ait değilse başka bir adresle değiştirilmesi; 13 Aralık 2026 denetimi: agrovia.com işletmeye ait değil – 2016'dan beri başkasına kayıtlı, satış listesinde ve e-posta kabul etmiyor; destek@agrovia.com.tr kurulmalı); metinlerin hukukçuya kontrolü.

> **Sürüm 4.40 – uygulamada yapılan (canlı sitede çalışıyor):** **Beşinci dış test raporu (DUET, 15 Aralık 2026 öğleden sonra) – giriş, hesap ve kullanım düzeltmeleri** (işletme sahibi "hepsini yap" dedi). **Giriş ve kayıt:** şifre kutularında **göster / gizle** düğmesi (giriş, hesap oluştur, şifre değiştir); hesap oluştur formunda hatalar tek tek değil **hepsi birlikte** gösterilir ve ilk hatalı alana gidilir. **Şifremi unuttum** penceresinde personele not: "Kullanıcı adıyla giren personelin e-postası yoktur; şifrenizi işletme sahibinize sorun" (sahip Ayarlar › Kullanıcılar'dan yeni geçici şifre verir). **Ayarlar › Hesap:** **Adımı değiştir** (59. dosya adimi_degistir; görevlerde, işlem geçmişinde, personel listesinde görünen ad) ve **Şifremi değiştir** (oturum açıkken yeni şifre, en az 8 karakter harf + rakam). İşletme kartında kooperatife bağlı işletmede süt alıcısı boşsa "Seçilmedi" yerine kooperatifin adı yazar. **Arama:** hayvan, sağlık, kooperatif üye/çalışan/rota/depo/kalite ve platform aramalarında **Türkçe harf, büyük/küçük harf, boşluk ve tire farkı yok sayılır** ("kara gul" → Kara Gül, "sarikiz" → Sarıkız, "tr340004" → TR34 0004). **Hayvan ekle:** "Satın alındı" seçilip doğum tarihi bugün bırakılırsa kaydedilmez (önceden "bugün doğmuş buzağı" oluyordu): yaklaşık tarih ve "Doğum tarihi tahmini" istenir; anne listesine yalnız yavrunun doğumunda en az 20 aylık dişiler gelir (düveler çıkmaz). **Örnek verileri temizle** kartı örnek kayıt kalmamış ve 10'dan çok hayvanı olan işletmede hiç görünmez; "Bütün kayıtlar" silinirken "SİL" yerine **işletme adı** yazılması istenir. **Görevler:** zildeki kırmızı sayının acil otomatik hatırlatma sayısı olduğu yazılır, hatırlatma kartı başlığında acil sayısı, görev kartının adı "Verilen işler" (DUET'in "sayılar tutmuyor" bulgusu: zil hatırlatmaları, Bugün sekmesi verilen işleri sayıyordu). **Hayvan listesi:** doğuma 21 gün ve daha az kalan gebe hayvanda "Doğum yaklaştı • N gün" rozeti. **Tarih kutuları:** telefonun dili İngilizce olsa da seçilen gün altında Türkçe yazılır ("15 Aralık 2026 Salı"). **+ düğmesi** (Ana sayfa, Süt, Hayvanlar) aşağı kaydırırken kenara çekilir, yukarı kaydırınca ve sayfa başında geri gelir; sayfa sonunda boşluk bırakılır (satır oklarını ve düğmeleri kapatmaz). **Hava kartı:** alınamazsa internet suçlanmaz ("servise ulaşılamadı"; gerçekten bağlantı yoksa onu söyler) ve bağlantı gelince / 2 dakikada bir kendiliğinden yeniden denenir. Kalanlar 41.3 madde 8h'de. Testler: hayvan.test (arama), e2e paket5.js (7), temizle.js, koopbag.js, yonetim.js, paneldz.js; tsc, vitest 406, e2e tamamı.
>
> **Sürüm 4.44 – uygulamada yapılan (canlı sitede çalışıyor):** **Beşinci dış test raporundan kalan küçük düzeltmeler** (16 Aralık 2026; işletme sahibi "kalanları düzelt" dedi). **Tanıtım sitesi:** ana sayfada **"Önce örnekle dene"** düğmesi (Giriş yap düğmesinin yerinde; altında "Hesap açmadan, örnek bir çiftliğin verileriyle gezin. Hesabınız varsa giriş yapın."); Kooperatifler sayfasındaki "Örnek paneli inceleyin" düğmeleri doğrudan örnek kooperatif panelini açar. Bunun için uygulamaya iki adres eklendi: **app.agrovia.com.tr/ornek** (örnek çiftlik) ve **/ornek/kooperatif** (örnek kooperatif); sekme giriş ekranı görünmeden örnek modunda açılır, cihazdaki gerçek oturuma dokunulmaz (Sürüm 3.93 kuralları). 404 sayfasındaki iki düğme artık sol kenara yapışık değil, başlıkla aynı hizada. **Hayvan sayfası:** başlıktaki kalem simgesi kaldırıldı, tek **Düzenle** düğmesi kaldı (arşivdeki hayvanda Düzenle başlıkta durur, işlem düğmeleri olmadığı için). **Kalıcı olarak sil** sayfanın altında açıkta durmaz: **Sürüden çıkar** penceresinin en altında "Hayvan yanlışlıkla veya iki kez mi girildi? Kalıcı olarak sil" bağlantısıyla (arşivdeki hayvanda Arşivde kartında) ayrı bir pencerede açılır; kutuya SİL yazma kuralı aynı. **Menü:** Raporlar, Yem, Fiyatlar, Ayarlar, Hatırlatmalar gibi Diğer'den açılan sayfalarda alt menüde (bilgisayarda sol menüde) **Diğer seçili** görünür; önceden hiçbir öğe seçili görünmüyordu. Hayvan analizindeki "Raporlar → Kârlılık" bağlantısı ana sayfaya düşüyordu, düzeltildi. **Yükleme:** açılışta ve veriler gelirken ekran bomboş kalmaz; üst çubuk ve menü yerinde, içerikte gri yer tutucular (iskelet) görünür (soy ağacı, kooperatif ve yönetim panellerinde de). **Profil:** Ayarlar › Hesap'ta **Telefon ekle / Telefonumu değiştir** (cep veya sabit, 0 ile 11 hane; +90 ile yazılan da kabul edilir, 0532 123 45 67 biçiminde gösterilir; boşaltıp kaydedince silinir). Numara kişinin kendi hesap kaydında (Supabase kimlik bilgisi) durur, başka kullanıcılara gösterilmez; veritabanı dosyası gerekmez. Aydınlatma metnindeki kişisel veriler listesine "isteğe bağlı telefon numarası (kooperatif üye kaydındaki telefon dahil)" eklendi. **Örnek modu şeridi:** "sayfayı yenileyince eklediğiniz kayıtlar silinir, örnek veriler baştan gelir" yazar. Veritabanı değişikliği yok. Kalan: iletişimde tam adres ve KVKK tebligat adresi (sahibin bilgisi gerekir). Dosyalar: lib/supabase.ts, lib/telefon.ts, components/SayfaIskeleti.tsx, OrnekSeridi.tsx, HayvanAnaliz.tsx, layout/AppShell.tsx, pages/Hayvanlar.tsx, HayvanFormlar.tsx, Ayarlar.tsx, Yasal.tsx, App.tsx, data/VeriContext.tsx, app.css, site/src/ayar.ts, sayfalar.tsx. Testler: telefon.test (3), e2e paket6.js (7), hayvansil.js (yeni yere göre), site.js (13; 404 hizası ve örnek bağlantıları); tsc, vitest 410, e2e tamamı.
>
> **Sürüm 4.50 – uygulamada yapılan (canlı sitede çalışıyor):** **"Oturumum açık kalsın" varsayılanı ve personelin sürüden çıkarma izni** (dış test raporu 6, H9 ve H18; işletme sahibi: "H9 önerini yapabiliriz ama değiştirilebilir olsun, giriş sayfasında açsın kapatsın", "H18 dediğin gibi yapalım"). (1) **Oturum (H9):** giriş ekranındaki "Bu cihazda oturumum açık kalsın" anahtarı her zaman değiştirilebilir ve son seçim cihazda hatırlanır; varsayılan **açık**. Anahtarın altında kısa açıklama: açıkken çıkış yapana kadar girişli kalınır, kapalıyken uygulama kapanınca oturum biter; ortak telefonda kapatılması önerilir. **Kooperatif süt toplayıcısı** hesabında varsayılan **kapalı**dır: toplayıcı anahtara dokunmadan giriş yaptıysa oturum bu sekmeye taşınır ve bir kez "uygulama kapanınca kapanır, açık kalsın isterseniz girişte açın" bilgisi çıkar; girişte anahtarı kendisi açtıysa oturum açık kalır. (2) **Sürüden çıkarma (H18):** Ayarlar › Gelişmiş ayarlar › "Personel hayvanı sürüden çıkarabilsin" (varsayılan **kapalı**; yalnız sahip/yönetici değiştirir, işlem geçmişine yazılır). Kapalıyken sınırlı personel hayvan sayfasında "Sürüden çıkar" düğmesini görmez ve veritabanı da Aktif hayvanın satıldı/kesildi/öldü yapılmasını reddeder ("Hayvanı sürüden çıkarma yetkiniz yok…"); personelin hayvan eklemesi ve diğer düzenlemeleri etkilenmez. Sahip ve yönetici her zaman çıkarabilir. Bölüm 2.2'deki rol tablosunun ayara bağlanan istisnasıdır. **64. veritabanı dosyası** 20270201000001_personel_cikis.sql: farm_settings.personel_cikis ve animals üzerinde hayvan_cikis_yetki tetikleyicisi. Dosya çalıştırılana kadar ayar kaydedilemez (uyarı çıkar) ve personel eskisi gibi çıkarabilir. Canlı veritabanında geri alınan denemeyle doğrulandı (izin kapalı: yetkisiz kullanıcı reddedildi; başka alan düzenlemesi geçti; izin açık: geçti; sahip: geçti). **Etkilenen ve kontrol edilenler:** giriş ekranı, kooperatif toplayıcı kabuğu, Ayarlar › Gelişmiş ayarlar, hayvan sayfası, işlem geçmişi, ayar kaydı. Testler: tsc, eslint, vitest, madge, e2e tamamı (yeni rasyon450.js).

## 39.3 Telefonda kullanım (PWA)

- Site, telefonda tarayıcı menüsünden "Ana ekrana ekle" ile uygulama gibi açılır: kendi simgesi (uygulama adıyla), tam ekran görünüm, tema rengine uygun durum çubuğu.

- Uygulama kabuğu, ikonlar, yazı tipi ve grafik kodu önbelleğe alınır; internet yokken ekran açılır ve "Çevrimdışı" şeridi gösterilir (Bölüm 3.3, 23.10). Çevrimdışı kayıt kuyruğu Aşama 2'dedir. (Durum, 13 Aralık 2026: service worker henüz yok; internet yokken uygulama açılmaz, açıkken bağlantı giderse üst çubukta "Çevrimdışı" yazar – Bölüm 41.3 madde 8d. Güncelleme, Sürüm 4.09: uygulama internetsiz açılır, telefondaki son verileri gösterir; süt kayıtları telefonda bekleyip internet gelince gönderilir; bağlantı durumu üst çubukta her zaman yazar – Bölüm 3.3'teki kutu.)

- Yeni sürüm yayınlandığında kullanıcıya "Yeni sürüm hazır • Yenile" bildirimi gösterilir; yarım kalmış form taslakları yenilemede kaybolmaz. (Durum: henüz yapılmadı.)

> **Sürüm 3.8 – uygulamada yapılan (canlı sitede çalışıyor):** Canlı adres: **https://ciftlik-eta.vercel.app** (ileride özel alan adı). Telefonda tarayıcıdan açılıp ana ekrana eklenebilir.
>
> **Sürüm 3.61 – plan (Sürüm 3.62–3.65'te yapıldı; site www.agrovia.com.tr'de, uygulama app.agrovia.com.tr'de yayında):** Adres düzeni değişiyor: www.agrovia.com.tr tanıtım sitesi, app.agrovia.com.tr uygulama olacak; ciftlik-eta.vercel.app çalışmaya devam eder. Ayrıntılar ve yönlendirmeler Bölüm 42'de.

## 39.4 Canlıya alma kontrol listesi

- Alan adı, HTTPS ve e-posta gönderimi çalışıyor; şifre sıfırlama e-postası gerçek adrese ulaşıyor.

- RLS politikaları gerçek rollerle test edildi (sahip, yönetici, sınırlı personel); başka işletmenin verisine erişim denemesi reddediliyor.

- Günlük yedekleme açık ve bir geri yükleme denemesi yapıldı (Bölüm 33).

- Gizlilik politikası, KVKK aydınlatma metni ve kullanım koşulları sitede yayınlandı.

- Gerçek veriler içe aktarıldı ve işletme sahibi tarafından kontrol edildi (Bölüm 40); örnek veriler temizlendi.

- Bölüm 22 ve 34'teki testlerin otomatik olanları geçti; Bölüm 4.11 saha testi telefonda yapıldı.

> **Sürüm 3.8 – uygulamada yapılan (canlı sitede çalışıyor):** Veritabanı değişikliği yayın yöntemi: SQL dosyası GitHub'daki supabase/migrations klasöründen açılır, içeriği Supabase \> SQL Editor'e yapıştırılıp çalıştırılır ("Success" görülmeli). Önyüz bu SQL'den önce de çalışacak şekilde yazılır.

## 39.5 Mobil uygulamaya geçiş ölçütleri

- Web sürümü gerçek verilerle en az 4 hafta günlük kullanıldı; son 2 haftada veri kaybı veya yanlış hesap hatası çıkmadı.

- Kooperatif karnesi en az bir ay için kooperatifin ekstresiyle karşılaştırıldı ve tuttu (Bölüm 10.5, 35).

- İşletme sahibi web sürümünü onayladı ve mobilde gerekli yerel özellikleri (bildirim, kamera, küpe okuma vb.) önceliklendirdi.

- Bu ölçütler sağlandığında Bölüm 37 uygulanır: önce Android APK ile iç test, sonra Play Store ve App Store yayını.

> **Sürüm 4.66 notu (tutarlılık kontrolü):** 21 Aralık 2026 itibarıyla ölçütler henüz sağlanmadı (gerçek veriye 7 Aralık 2026'da geçildi, 4 hafta yaklaşık 4 Ocak 2027'de dolar); işletme sahibinin isteğiyle iç test için deneme APK erken yapıldı ve sahibin telefonunda sorunsuz çalıştı (Sürüm 4.65). Mağaza yayını bu ölçütlere bağlı kalır.

# 40. ÖRNEK VERİLER, GEÇİCİ ADLAR VE GERÇEK VERİ GİRİŞİ

**İlgili bölümler:** 19, 5, 7 (bkz. Konu haritası).

Geliştirme ve kontrol süresince tüm ekranlar örnek (demo) verilerle çalışır. İşletme sahibi gerçek verilerini en sonda, canlıya almadan önce girecektir. Bu bölüm geçiş kurallarını tanımlar ve Bölüm 19.2'yi tamamlar.

## 40.1 Geçici adlar

- Uygulama adı **Agrovia** sabittir (platform markası; yalnız platform yöneticisi değiştirebilir). İşletme adı (örnek: "Yeşilova Çiftliği") Ayarlar \> Uygulama ve işletme bölümünden değiştirilir ve "örnek" rozetiyle gösterilir.

- **Logo kullanımı:** Tam logo (amblem + "Agrovia" yazısı + slogan) giriş ekranında; kare amblem (inek, yaprak, ahır) üst çubukta, tarayıcı sekmesinde ve telefon simgesinde kullanılır. Simge boyutları: 48, 180, 192 ve 512 px ile kenar boşluklu "maskable" 512 px. Logo beyaz zemin için tasarlandığından koyu temalarda beyaz bir plaka üzerinde gösterilir. Logo dosyaları uygulama paketindedir; internetten indirilmez.

- Uygulama adı platform düzeyindedir (tüm işletmeler için marka adı; platform yöneticisi değiştirir); işletme adı her işletmenin kendi alanıdır (işletme sahibi değiştirir). İlk sürümde tek işletme olduğu için ikisi de işletme sahibinin Ayarlar ekranında görünür.

- Hiçbir ekran, e-posta şablonu, dosya adı veya kod parçası bu adları sabit yazmaz; tümü ayarlardan okunur. Ad değişikliği denetim kaydına yazılır ve PWA simge adı bir sonraki yüklemede güncellenir.

## 40.2 Örnek veriler

- Örnek veri seti, ilk işletme senaryosunu yansıtır: 20+ hayvan (inek, düve, tosun, dana, buzağı), 13 aylık süt ve kooperatif hareketleri, yem stokları ve fiyat geçmişi, örnek rasyonlar ve örnek kooperatif açılış bakiyesi. Her örnek kayıt is_demo işaretlidir ve ekranda "Deneme modu" etiketi görünür.

- Örnek değerler (rasyon miktarları, fiyatlar, açılış bakiyesi, stok eşikleri) yalnızca görünümü ve hesapları denemek içindir; tavsiye niteliği taşımaz ve gerçek veriyle karıştırılmaz.

- Örnek veriler test ortamında her zaman bulunur; canlı ortamda yalnızca işletme sahibi isterse yüklenir ve tek düğmeyle temizlenir (Bölüm 19.2).

## 40.3 Gerçek veri girişi (en son)

- **Sıra:** (1) Ayarlar: işletme adı, kullanıcılar, takip modları, kg/L katsayısı, tank kapasitesi, stok eşikleri; (2) kooperatif açılış bakiyesi ve güncel süt/yem fiyatları; (3) yem kartları ve mevcut stoklar; (4) hayvanlar (anne-baba bağlarıyla); (5) devam eden gebelik, tedavi ve bekleme süreleri; (6) rasyonlar; (7) isteğe bağlı geçmiş süt ve kooperatif hareketleri.

- **Toplu içe aktarma:** Her adım için indirilebilir Excel/CSV şablonu bulunur (hayvanlar, yem stokları, fiyatlar, geçmiş süt, kooperatif hareketleri). Şablonda zorunlu sütunlar, örnek satır ve açıklama vardır; Türkçe ondalık ve tarih biçimi kabul edilir.

- **Ön izleme ve doğrulama:** Dosya yüklenince kayıtlar önce ön izleme tablosunda gösterilir; hatalı satırlar (eksik küpe no, tekrar eden küpe, geçersiz tarih, anne yaş tutarsızlığı) satır numarası ve sade Türkçe açıklamayla listelenir. Kullanıcı hataları düzeltmeden veya o satırları hariç tutmadan içe aktarma yapılmaz.

- İçe aktarma tek işlemde (transaction) yapılır; yarıda kalırsa hiçbir kayıt yazılmaz. Her içe aktarma bir toplu iş kimliği taşır ve gerekirse bütünüyle geri alınabilir (ters kayıtla).

- Gerçek veri girildikten sonra örnek veriler "Demo verilerini temizle" ile silinir; temizleme yalnızca is_demo işaretli kayıtları etkiler ve öncesinde etkilenecek kayıt sayıları gösterilip onay alınır.

- Elle giriş her zaman mümkündür; içe aktarma zorunlu değildir.

## 40.4 Sürüm 3.6 ek testleri

111. İşletme adı Ayarlar'dan değiştirildiğinde giriş ekranı, üst çubuk, sekme başlığı, karne başlığı, dışa aktarılan dosya adları ve e-posta şablonları yeni adı göstermeli; uygulama adı (Agrovia) ve logo her yerde tek marka sabitinden gelmeli, hiçbir yerde eski bir ad sabit kalmamalıdır.

112. (Sürüm 3.10'da düzeltildi) Kayıt sayfası yalnız işletme sahibi hesabı açar: kayıt olan kişi yalnız kendi kurduğu yeni işletmeyi görebilmeli, başka bir işletmeye kendini ekleyememeli, ikinci işletme kuramamalı; e-posta onaylanmadan giriş yapılamamalı; personel hesapları yalnız işletme sahibince açılabilmelidir.

113. Yanlış şifreyle 5 denemeden sonra kısa süreli bekletme uygulanmalı; hata mesajı e-postanın kayıtlı olup olmadığını belli etmemelidir.

114. Şifremi unuttum bağlantısı 1 saat sonra ve bir kez kullanıldıktan sonra geçersiz olmalıdır.

115. "Oturumum açık kalsın" seçilmediğinde tarayıcı kapatılınca oturum bitmeli; seçildiğinde 30 gün sürmeli; işletme sahibi bir kullanıcının oturumlarını kapatabilmelidir.

116. Giriş yapmamış bir istek doğrudan veritabanı veya API üzerinden hiçbir işletme verisine erişememelidir.

117. Site HTTP ile açılmaya çalışıldığında HTTPS'e yönlenmeli; telefonda "Ana ekrana ekle" ile uygulama adıyla simge oluşmalıdır.

118. Yeni sürüm yayınlandığında açık oturumlarda "Yeni sürüm hazır" bildirimi çıkmalı ve yenilemede form taslakları korunmalıdır.

119. Hayvan içe aktarma şablonunda tekrar eden küpe numarası, geçersiz tarih ve yavrudan küçük anne satırları ön izlemede hata olarak gösterilmeli ve içe aktarılmamalıdır.

120. İçe aktarma ortasında hata oluşursa hiçbir kayıt yazılmamalı; tamamlanan bir içe aktarma toplu iş kimliğiyle bütünüyle geri alınabilmelidir.

121. Demo verilerini temizle yalnızca is_demo işaretli kayıtları silmeli; gerçek kayıtlar ve bunlara bağlı hesaplar (devir zinciri, stok) değişmemelidir.

122. Gerçek veri içe aktarıldıktan sonra kooperatif açılış bakiyesi ve devir zinciri yeniden hesaplanmalı ve 95 numaralı test koşulunu sağlamalıdır.

123. Canlı ortamda günlük yedekten test ortamına geri yükleme denemesi başarılı olmalı ve sonuç raporlanmalıdır.

124. Test ortamı ile canlı ortamın verileri birbirine karışmamalı; ekranda hangi ortamda olunduğu (canlı dışı) görünmelidir.

125. Gizlilik politikası, KVKK aydınlatma metni ve kullanım koşulları giriş ekranından erişilebilir olmalıdır.

126. Web sürümü 3G bağlantıda giriş ekranını 3 saniye içinde açmalı; girişten sonra ana panel Bölüm 4.10 hedefini karşılamalıdır.

# 41. SÜRÜM 5.38 – GERÇEKLEŞEN DURUM, VERİTABANI DOSYALARI VE YOL HARİTASI

**İlgili bölümler:** bütün bölümler; 21, 32 (bkz. Konu haritası).

Bu bölüm, 25 Aralık 2026 itibarıyla canlı sitede çalışan özellikleri, veritabanı dosyalarını ve sıradaki işleri tek yerde toplar. Geliştirme aracı yeni bir oturumda bu bölümden başlayarak kaldığı yerden devam edebilmelidir.

## 41.1 Çalışan modüller

| **Modül**                      | **Durum**      | **Nerede / not**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
|--------------------------------|----------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Giriş, kayıt, şifre sıfırlama  | Çalışıyor      | E-posta veya kullanıcı adıyla giriş; e-postayla kendi kendine kayıt (onaylı, KVKK/koşul onay kutusu), kayıt olan kendi işletmesini kurar; /kvkk ve /kosullar sayfaları; sahip personele kullanıcı adı + geçici şifreyle hesap açar (Ayarlar \> Kullanıcılar); profil fotoğrafı (Ayarlar › Hesap, 3.60); WhatsApp destek hattı (4.19); "oturumum açık kalsın" açıklamalı ve değiştirilebilir (4.50)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| İlk kurulum sihirbazı          | Çalışıyor      | İşletme, konum, faaliyet, süt/tank, yem, kooperatif açılış bakiyesi; adımlar atlanabilir; Ayarlar'dan düzenlenir                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Ana panel                      | Çalışıyor      | Karşılama kartı (cari bakiye), güncel rakamlar, hava durumu, süt/yem grafikleri (yana kaydırmalı, yem alımı 3.42), hayvan dağılımı, karne özeti; kartlar taşınır/gizlenir (Paneli düzenle, 3.23); kısa karşılama, "Bugün yapılacaklar" kartı, kart ekle / kaldır, sade üst bant (3.71)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Süt                            | Çalışıyor      | Süt ekle (sabah/akşam/toplam veya hayvan bazlı sağım listesi, 3.22), tank, tankı teslim et, grafik; hayvan kartında ineğin sütü; internetsiz süt kaydı (4.09; telefondaki kopya 30 gün geçerli, 4.94); süt kalitesi tahlili ve kalite kartı (4.17); haftalık ölçüm günü, tek sağım ve hayvan başı süt geliri (4.35); sütte yalnız litre (4.46); tank tarih sırasıyla hesaplanır, "Doluluk: %" (4.48)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Hayvanlar                      | Çalışıyor      | Ekle, düzenle, fotoğraf, detay, çıkış (ölüm/kesim/satış), üreme bilgisi; toplu kayıttan sonra eksikleri tamamlama ve aşıların arka planda gelmesi (5.23); veterinere gönderilen özet ve az kazandıran inekler (5.24); Hayvan ekle'de e-Devlet küpe sorgusundan küpe, doğum tarihi, ırk, cinsiyet ve aşıları doldurma (3.54); küpeyi fotoğrafla okuma (telefonda OCR, 3.55); e-Devlet'ten otomatik sorgu (/api/kupe, fotoğraftan sonra kendiliğinden, 3.56); anne ve baba (işletme dışı dahil, 3.28); bilgisayarda sıkı detay düzeni (3.35); detayda gebelik çubuğu (3.36) ve 4 görünüm (3.37); görünüm seçimleri kullanıcıya özel (3.38); Analiz sekmesi: isteğe göre eklenen 11 grafik (3.43); küpe alanı TR + il kodu + küpedeki numara (3.81); fotoğrafı tam ekran açma ve kırpılmadan gösterme (3.80, 3.83); Hayvanı düzenle'de de e-Devlet sorgusu (3.84); yanlış girilen hayvanı kalıcı silme – sayfanın en altında, SİL yazarak, sahip ve yönetici (3.84–3.86); e-Devlet listesinden (PDF veya kopyala-yapıştır) sürüyü toplu yükleme (4.16, 4.22); hayvan sayfasında Yem (rasyon) kartı (4.49); sınırlı personelin sürüden çıkarması sahibin ayarıyla (4.50)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Yem                            | Çalışıyor      | Stok, alım (kooperatif → cari; başka yerden bayi adı ve fiş no), sayım (neden ile), rasyon (toplam, maliyet, kaba/kesif, kişisel görünüm 3.40; kuru madde, enerji ve protein hesabı, öğün önerisi 3.68; en ucuz dengeli rasyon ve 1 kg sütün yem maliyeti 3.69; örnek rasyondan başla 3.70), günlük tüketim, en az stok uyarısı, hareket süzgeci, iptal; hayvan bazlı yem takibi – gelişmiş ayar, varsayılan kapalı (4.49); eldeki yemlerle rasyon önerisi ve "Önerilen rasyonu kullan" (4.50), hayvana özel rasyonda da (4.53); 1 litre sütün yem maliyeti (4.46); lif (NDF), kalsiyum ve fosfor kontrolü, mineral gram önerisi (4.57); yem ayrıntısında son 30 gün stok grafiği (4.63)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Fiyat listesi                  | Çalışıyor      | Süt, yemler, dana bıçak; fiyat gir; fiyat geçmişi grafiği (dana bıçak haftalık, 3.27)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Finans / kooperatif carisi     | Çalışıyor      | Bakiye, karne, ekstre, hareketler, iptal, ay kapat/aç, 6 ay grafiği; Gelir-gider görünümü: elle kayıt, otomatik süt/yem/kesinti/tohumlama/ilaç/satış/alış kalemleri, mükerrer uyarısı (3.32)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Hava durumu                    | Çalışıyor      | Open-Meteo; havaya göre gerçek fotoğraf; hissedilen, UV, yağış uyarısı; 7 gün; öneriler                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Temalar                        | Çalışıyor      | Yayla (varsayılan; bilgisayarda Geniş ana panel düğmesi), Çayır, Kehribar (Sürüm 5.20), Mehtap, Gün Işığı; ayrıca büyük düğmeli Basit görünüm (5.25; Bölüm 4); (Sürüm 5.18; önceki on tema için Bölüm 31.1); hepsi Ayarlar › Görünüm ve tema listesinde, seçim hesaba kaydedilir (Bölüm 4.2)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Deneme modu                    | Çalışıyor      | "Örnek verilerle incele"; veritabanına yazmaz (Sürüm 3.93'ten beri canlı sitede de "örnek modu" olarak çalışır; o sekme sunucuya hiç bağlanmaz – Bölüm 19.2). Başlangıç rehberi (ilk girişte bir kez, örnek yaptırarak) ve Yardım merkezi (? simgesi, arama, sözlük) – 3.44; 10 adımlık güncel rehber ve ilk açılışta görünüm sorusu (5.26, yayın bekliyor); rehberde "Bana göster" ile basılacak yer ekranda işaretlenir – 3.45; Hayvan ekle formunun tüm alanları anlatılır – 3.46; Bilgi bankası (20 pratik hayvancılık yazısı, arama, konu süzgeci) – 3.48; fotoğraflı konular ve 4 yem yazısı (toplam 24) – 3.68; örnek rasyonlar yazısı (toplam 25) – 3.70; çiftçi gözüyle kullanım denemesi ve düzeltmeler, rasyonda fiyatsız yem uyarısı – 3.50; tank ve yem stoğu gün geçtikçe değişir – 3.51; gerçek hesapta Ayarlar \> Örnek verileri temizle (yalnız örnek veya bütün kayıtlar, yalnız sahip) – 3.52                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Görevler ve hatırlatmalar      | Çalışıyor      | Görev ver, yapıldı/geri al/iptal, tekrar; kayıtlardan otomatik hatırlatmalar (doğum, kuru, gebelik, kızgınlık, sütten kesme, ilaç bekleme, yem siparişi, aşı zamanı – 3.24; süt düşüşü 4.91); zilde sayı; telefona bildirim (web push, 4.37); bildirim planı işletmedeki herkes için 31 günlük, bitmeden uyarı (4.52)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| İşlem geçmişi                  | Çalışıyor      | Yalnız sahip: kim, ne zaman, ne yaptı; kişiye göre süzme; otomatik işlemler isteğe bağlı (Diğer menüsü)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Aşı ve ilaç                    | Çalışıyor      | Aşı listesi, aşı takvimi, toplu aşı, hayvan kartında aşılar, aşı hatırlatması, bekleme süreleri ve tedaviler (3.24, Diğer menüsü)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Üreme ve doğum                 | Çalışıyor      | Bugün yapılacaklar, toplu kızgınlık/tohumlama, gebelik çubuğu, boş/tohum listeleri, buzağılar (3.25, Diğer menüsü); doğum ekranı: ikiz/üçüz, ölü doğum, anne kaybı, "henüz doğmadı" ertelemesi (3.30); Ayarlar \> Üreme süreleri (3.31); doğum sonrası kontrol ve küpe tak hatırlatmaları, toplu tohumlamada önce boşlar, aynı gün kızgınlık+tohumlama düzeltmesi (3.51)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Raporlar                       | Çalışıyor      | Süt, hayvan, üreme, sağlık, cari, yem raporları; tarih aralığı; CSV (3.27, Diğer menüsü); Excel (.xlsx) (3.34); gelir-gider ve hayvan başı kârlılık raporları, hayvan kartında maliyet ve kârlılık (3.33); kârlılıkta o gün geçerli rasyon ve o günkü yem fiyatı (4.60); buzağı raporu (4.73); besi raporu (4.90)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Soy ağacı                      | Çalışıyor      | 3 kuşak ağaç, yavrular/torunlar, durum renkleri, merkeze alma, yakınlaştırma, yavru listesi; baba bağlantısı ve soy denetimi (3.28, Diğer menüsü); bütün işletmenin aile ağacı (3.29)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Besi ve tartım                 | Çalışıyor      | Besideki hayvanlar, son ağırlık, günlük canlı ağırlık artışı, toplu/tek tartım (kantar veya şerit metre), ağırlık grafiği, karkas randımanıyla tahmini değer ve kâr (3.57, Diğer menüsü); hayvan sayfasında Tartım kartı; Ayarlar › Gelişmiş ayarlar › Besi takibi ile açılır, varsayılan kapalı (3.58)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Abonelik ve paketler           | Çalışıyor      | 60 gün deneme, hayvan sayısına göre paketler, sunucuda hayvan/kullanıcı sınırı, 7 gün ek süre sonra salt okunur (veri silinmez), üst şerit uyarıları, Diğer › Abonelik ve Ayarlar özeti; platform yöneticisi için Diğer › Platform yönetimi: işletme listesi, havale/EFT ile abonelik açma/uzatma (3.59); beta dönemi: açıkken deneme paketindekiler ücretsiz, süre ve sınır yok, kapatınca herkese 60 gün deneme (4.42). Kartla ödeme Faz 2                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Tanıtım sitesi                 | Yayında (3.65) | site/ klasöründe ayrı site: ana sayfa, özellikler, kooperatifler için (4.06), paketler ve hesaplayıcı, SSS, hakkımızda, iletişim, rehber (bilgi bankası yazıları), KVKK, koşullar, çerezler; Vercel projesi ciftlik-site (Root Directory: site); uygulama app.agrovia.com.tr'ye taşındı (3.62, 3.65, Bölüm 42); 5.15'te ana sayfa yenilendi; 4.70'te telefona bildirim, süt kalitesi/antibiyotik, internetsiz süt kaydı ve yem stok grafiğiyle güncellendi                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Android uygulaması (deneme)    | Deneme (4.65)  | mobil/ klasöründe Capacitor kabuğu canlı uygulamayı açar; APK GitHub Actions ile üretilir (Releases › deneme-apk), deneme imzalı; kamera, konum, Excel/PDF indirme (İndirilenler + paylaş). Telefona bildirim, Play Store ve iPhone yok (41.3 madde 7).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Agrovia AI                     | Deneme (4.74)  | Soru-cevap yardımcısı: bilgi bankası ve yardım yazılarından kaynaklı cevap; 22 Aralık 2026 itibarıyla canlı ayar "Herkes" ve "Deneme servisi" açık (işletme sahibinin kararı: böyle kalsın); sorular Groq'a gitmez, hazır deneme cevabı yazılır. Gerçek servis herkese açılmadan önce KVKK metni ve avukat görüşü gerekir. Kooperatif panelinde de var (4.76). Sunucu işlevi asistan, 72. ve 73. veritabanı dosyaları. Sürüm 4.77, 4.79, 4.83 ve 4.84 – 4.88 iyileştirmeleri ile 74. dosya 23 Aralık 2026'da yayınlandı. Çiftlik verisi gönderilmez. Sürüm 5.33 (canlıda): kayıt sorularını uygulama telefonda hesaplar; aylık soru hakkı sayılır (95. dosya).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Agrovia ürünleri (ürün seçimi) | Çalışıyor      | Açılışta ürün kartları: Farm, Coop, Milk; Vet ve Sense "Yakında" (tanıtım sayfası); "Ürün değiştir" düğmesi ve amblem menüsü (4.89, Bölüm 2)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Yönetim paneli                 | Çalışıyor      | Yalnız platform yöneticisi: yonetim.agrovia.com.tr (ayrı site, Sürüm 5.12). Özet (işletme, kullanıcı, hayvan, son 1/7/30 günde kullanan, yeni kayıtlar, abonelik dağılımı, 12 aylık grafik), İşletmeler (abonelik), Duyurular (tüm kullanıcılara veya yalnız sahiplere mesaj; kaç kişi okudu), Kooperatifler (3.75, Bölüm 43), Sorunlar (5.7, 86. dosya) (3.64; 28. dosya 8 Aralık 2026'da çalıştırıldı)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Kooperatif paneli              | Çalışıyor      | Kooperatifin kendi hesabı (Bölüm 43): Özet, günlük Süt alımı çizelgesi (toplayıcıda internetsiz de girilir: 5.21; Bölüm 3.3), Üyeler (Excel ile yükleme: üyeler, devreden hesap ve ayın sütü – 4.11), Aylık hesap (3.75–3.77); davet koduyla çiftçi bağlantısı ve bağlı süt modu – kooperatifin girdiği süt çiftçinin karnesine kendiliğinden ve tek kez yazılır (3.77, 3.88, 3.89); kayıt geçmişi, gerekçe ve itiraz (3.79); "ayrı tutulan süt" bildirimi (3.88); yem fiyat listesi ve canlı ekranlar (3.90); çalışanlar (yönetici, süt toplayıcı), üye ataması ve toplayıcının kısıtlı paneli (3.91); Depo, yem satışı, Finans (üye carisi, ekstre, ödeme listesi) ve çiftçinin izniyle tank doluluğu (3.94); bağlı çiftlikte süt ve yem fiyatını kooperatif belirler, çiftçi borsa gibi görür (3.95); kurulumda mesai saatleri, süt toplayıcının mesai saatinde konumu ve yöneticinin haritası (3.97); üyenin toplama noktası ve uzak kayıt işareti (3.98); süt toplama rotaları, toplayıcının "Bugünkü rotalarım" ekranı ve Süt alımı'nda rota sırası (3.99); yem teslimi – yönetici götürülecek yemi yazıp çalışana atar, çalışan "Teslim ettim" der, çiftçi Yem sayfasında görür ve stoğuna ekler (4.00); teslimde çalışan yemi bıraktığı yerin fotoğrafını çeker, yönetici ve çiftçi görür (4.01); rota haritası, karayolu km ve süre Rotalar'da, yöneticinin Özet'inde ve toplayıcının rota kartında (4.05, 4.28, 4.29, 4.41); üye kredi limiti – genel ve üyeye özel, cariye yem satışında aşım uyarısı ve yönetici onayı (4.56); toplamada kalite – gelişmiş ayar, varsayılan kapalı: sıcaklık, alkol testi, numune no; alkol pozitif veya sıcak süt kırmızı işaretlenir, yöneticinin Özet’inde uyarı çıkar, bağlı çiftçi kendi sonucunu görür (4.58); ayrı gelişmiş ayar olarak antibiyotik hızlı testi: pozitifse süt reddedilir, kaydedilmez ve ödenmez (4.62). Kooperatifi platform yöneticisi Yönetim › Kooperatifler'den açar; çiftçi tarafı Ayarlar › Kooperatifim ve Süt sayfası. |

## 41.2 Veritabanı dosyaları (bu sırayla çalıştırılır)

**1–90. dosyaların** ayrıntılı listesi, çalıştırılma geçmişi ve eski test dökümü belgenin sonundaki **EK A**'dadır (29 Aralık 2026'da taşındı; bilgi silinmedi). Burada son dosyalar ve açık notlar durur; dosyaların sırası her zaman supabase/migrations/ klasöründeki ad sırasıdır. Yeni dosya eklenince buraya yazılır, eskiyenler EK A'ya taşınır.

- **91.** 20270303000001_kooperatif_kendi_kaydi.sql – kooperatifin kendi kaydı ve onayı (Sürüm 5.31; **canlıda çalıştırıldı, 28 Aralık 2026**; 90. dosyadan sonra): kooperatifler.onay, kooperatif_onay, kooperatif_olustur, kooperatif_onay_durumu, kooperatif_onaya_gonder, platform_kooperatif_onaylari, platform_kooperatif_onay_sonuc; işlem kilitleri. Var olan kooperatifler onaylı sayılır. Tekrar çalıştırılabilir.

- **92.** 20270304000001_koop_teklif.sql – kooperatif abonelik teklifi (Sürüm 5.32; **canlıda çalıştırıldı, 28 Aralık 2026**; 91. dosyadan sonra): kooperatif_abonelik_istek, kooperatif_teklif, kooperatif_abonelik_iste, platform_kooperatif_istekleri, koop_deneme_hatirlat ve gece işi agrovia-koop-deneme. Tekrar çalıştırılabilir.

- **93–94.** 20270305000001_cekirdek_defteri.sql, 20270306000001_cekirdek_alis.sql – işletme sahibinin kişisel satış listesi (/cekirdek/); Agrovia özelliği değildir, Agrovia tablolarına dokunmaz (canlıda).

- **95.** 20270307000001_asistan_aylik_hak.sql – Agrovia AI aylık soru hakkı (Sürüm 5.33; **canlıda çalıştırıldı, 29 Aralık 2026**; 92. dosyadan sonra): plans.ai_aylik, \_ai_ay_basi, \_ai_aylik; \_ai_denetle, \_ai_denetle_koop, ai_durum, ai_koop_durum ve ai_sunucu_bitir yenilenir (yeni sebep kota_ay). Tekrar çalıştırılabilir.

- **96.** 20270308000001_konum_temizle.sql – toplayıcı konumlarının gece silinmesi (Sürüm 5.34; **canlıda çalıştırıldı, 29 Aralık 2026**; 40. dosyadan sonra): konum_temizle ve gece işi agrovia-konum-temizle (04.40). Tablo ve yetki değişmez, tekrar çalıştırılabilir.

> **Sürüm 4.98 yayını (23 Aralık 2026):** site, 74–79. veritabanı dosyaları ve asistan sunucu işlevi canlıda; işlevlerin canlıdaki hâli yerelde sınananla karşılaştırıldı, var olan kayıtlar değişmedi. **Yapay zekâ:** canlı ayarda servis Groq, durum "Herkes" görünüyor; iki onay (Zero Data Retention ve ücretsiz plan sınırları) boş olduğu için gerçek servisi yalnız platform yöneticisi kullanabilir. Herkese açılması için değerlendirme sonucu, bu iki onay, KVKK metni, uzman onayı ve işletme sahibinin kararı gerekir. Canlı veritabanının otomatik yedeği henüz yoktur.

## 41.3 Sıradaki işler (öncelik sırasıyla)

- **1.** KVKK metnine açık tebligat adresinin eklenmesi, destek@agrovia.com adresinin çalıştığının doğrulanması ve metinlerin hukukçuya kontrol ettirilmesi (veri sorumlusu adı ve e-postası Sürüm 3.12'de eklendi). (Kendi kendine kayıt ve sihirbaz Sürüm 3.10'da, aydınlatma metni, koşullar ve kayıt onayı Sürüm 3.11'de yapıldı.) 13 Aralık 2026 denetimi: agrovia.com alan adı işletmeye ait değil (2016'dan beri başkasına kayıtlı, alan adı satış listesinde, e-posta kabul etmiyor); bu yüzden destek@agrovia.com çalışmıyor. destek@agrovia.com.tr kurulup src/lib/yasal.ts ve site metinleri değiştirilmeli. Hukukçuya ayrıca 2024'te değişen KVKK 9. madde uyarınca yurt dışındaki sunuculara (Supabase, Vercel) aktarımın dayanağı (standart sözleşme ve imzadan sonra 5 iş günü içinde Kurula bildirim vb.) sorulmalı. **Bekliyor (21 Aralık 2026, sahibin kararı):** destek@agrovia.com.tr henüz kurulmadı; işletme sahibi kuracak (öneri: Vercel DNS'e MX/TXT kaydıyla ücretsiz yönlendirme, ör. ImprovMX → Gmail). Kurulunca yapılacak iş hazır: src/lib/yasal.ts'teki VERI_SORUMLUSU.eposta 'destek@agrovia.com.tr' yapılır (uygulamada KVKK/Koşullar, Yardım ve Abonelik; sitede İletişim, paket teklifi ve yasal sayfalar buradan okur), AYDINLATMA_SURUM ve KOSUL_SURUM 1.1, YASAL_TARIH güncellenir (kayıtlı kullanıcıdan yeniden onay istenmez). O zamana kadar adres değiştirilmez.

- **2.** Personel hesapları (kullanıcı adı + şifre) – Sürüm 3.13'te yapıldı; işletme sahibi gerçek bir personel hesabıyla denedi, çalışıyor (çevrimiçi durumu da görünüyor).

- **3.** UKON dana bıçak fiyatının otomatik çekilmesi – Sürüm 3.19'da yapıldı (Vercel sunucu fonksiyonu); bölge Sürüm 3.20'den beri işletme konumundan gelir; haftalık fiyat grafiği Sürüm 3.27'de yapıldı.

- **4.** Örnek (demo) verilerin ve deneme kayıtlarının temizlenmesi. İşletme sahibi 5 Aralık 2026'da örnek verilerin şimdilik kalmasını istedi; 7 Aralık 2026'da istedi ve Sürüm 3.52'de yapıldı (Ayarlar \> Örnek verileri temizle). Kalan: işletme sahibinin temizliği yapması ve gerçek verileri girmesi (Bölüm 40.3; 22. dosya 7 Aralık 2026'da çalıştırıldı).

- **4b.** Yem sayfasında kalan fikirler (Sürüm 3.40 sonrası): stok değişim grafiği (Sürüm 4.63'te yapıldı: yem ayrıntısında son 30 gün), ton / m³ birimleri. Kuru madde, enerji ve protein hesabı Sürüm 3.68'de yapıldı; en ucuz dengeli rasyon, sürü ortalama sütüne göre ihtiyaç ve 1 litre sütün yem maliyeti Sürüm 3.69'da yapıldı; örnek rasyonlar Sürüm 3.70'te yapıldı; kalan: canlı ağırlığa göre hayvana özel ihtiyaç, yem analiz sonuçlarının girilmesi, yem kartında nem alanı. (Güncelleme, Sürüm 4.54: hayvana özel rasyon 4.49, eldeki yemlerle rasyon önerisi 4.50 ve hayvan formunda 4.53'te yapıldı; Ca/P/NDF Sürüm 4.57'de yapıldı (madde 8i'de.)

- **5.** Hayvan bazlı süt girişi – Sürüm 3.22'de yapıldı; sağım sırası, ölçüm/tank farkı ve laktasyon eğrisi Sürüm 3.26'da yapıldı; haftalık ölçüm günü, tek sağım girişi ve hayvan başı süt geliri Sürüm 4.35'te yapıldı (56. dosya; Bölüm 25.2).

- **5b.** Aşı ve ilaç (3.24), üreme ve doğum (3.25), raporlar (3.27), soy ağacı (3.28) ve doğum ekranı (3.30) yapıldı. Kalanlar ilgili bölümlerin "Henüz yapılmayanlar" maddelerindedir; Ayarlar \> Üreme süreleri Sürüm 3.31'de yapıldı. Tohumlama ve ilaç masrafının finansa yansıması ve gelir-gider kayıtları Sürüm 3.32'de yapıldı. Gelir-gider ve hayvan başı kârlılık raporları Sürüm 3.33'te, Excel (.xlsx) çıktısı Sürüm 3.34'te yapıldı. Sıradakiler: örnek verilerin temizlenmesi (Sürüm 3.52'de yapıldı), besi performansı raporu (nakit akışı 4.78'de, buzağı raporu 4.73'te yapıldı), Hayvanlar'da kârlılığa göre sıralama.

- **5c.** Besi ve tartım Sürüm 3.57'de yapıldı (Diğer › Besi; 23. dosya çalıştırıldı); Sürüm 3.58'den beri Gelişmiş ayarlardan açılır, varsayılan kapalı (24. dosya çalıştırıldı). Grup seçerek toplu tartım ve hedef ağırlığa kalan gün Sürüm 4.36'da yapıldı (57. dosya). Besi performansı raporu Sürüm 4.90'da yapıldı. Kalan: doğum ağırlığının tartım olarak yazılması (Bölüm 16 "Henüz yapılmayanlar").

- **6.** Özel alan adı.

- **6a.** Alan adı **agrovia.com.tr** Natro'dan alındı ve onaylandı (7 Aralık 2026). Vercel'e eklendi; ana adres **www.agrovia.com.tr**, agrovia.com.tr oraya yönlenir (308). Natro'da hosting olmadığı için DNS kayıt ekranı yok; bu yüzden alan adının DNS sunucuları Vercel DNS'e (ns1.vercel-dns.com, ns2.vercel-dns.com) çevrildi, yayılma bekleniyor. Kalan: Vercel'de geçerli yapılandırmanın görülmesi, Supabase › Authentication › URL Configuration'da Site URL'nin https://www.agrovia.com.tr yapılması ve iki alan adının yönlendirme adreslerine eklenmesi (eski vercel.app adresi silinmeden), destek@agrovia.com.tr e-postasının kurulması (Gmail'e yönlendirme veya e-posta kutusu; kayıtlar Vercel DNS'e eklenir) ve uygulamadaki/yasal metinlerdeki adresin güncellenmesi. (Güncelleme, Sürüm 4.45: DNS yayıldı; Site URL ve yönlendirme adresleri Sürüm 3.65'te tamamlandı. Kalan yalnız destek@agrovia.com.tr e-postasının kurulması ve uygulamadaki destek@agrovia.com adresinin .com.tr yapılması – madde 1.)

- **6b.** TÜRKVET / e-Devlet: doğrudan bağlantı şu an yok (açık API yok; e-Devlet şifresi istenmez). Sürüm 3.54'te Hayvan ekle'de (3.84'ten beri Hayvanı düzenle'de de) yarı otomatik "e-Devlet'ten doldur", Sürüm 3.56'da işletme sahibinin kararıyla sunucudan otomatik e-Devlet sorgusu (/api/kupe) yapıldı. Kalan: e-Devlet "Üzerime kayıtlı hayvanlar" listesinden toplu aktarım (Sürüm 4.16'da e-Devlet PDF'inden sürü yükleme olarak yapıldı) ve ileride Bakanlıkla protokol başvurusu. 7 Aralık 2026: işletme sahibine "e-Devlet ile giriş yap" düğmesiyle listeyi doğrudan çekmenin şu an mümkün olmadığı anlatıldı (e-Devlet Kapısı kimlik doğrulaması özel uygulamalara kolay verilmez ve yalnız kimliği doğrular; hayvan verisi TÜRKVET'te, Bakanlık izni gerekir; e-Devlet şifresi istenmez). Önerilen yol: listenin ekran görüntüsü veya kopyala–yapıştır ile küpe numaralarının alınıp her birinin /api/kupe ile otomatik sorgulanması; işletme sahibinin kararı bekleniyor. 7 Aralık 2026'da işletme sahibi otomatik küpe sorgusunu canlı sitede denedi, çalışıyor. (Güncelleme, Sürüm 4.54: karar verildi; e-Devlet listesinden – PDF veya kopyala-yapıştır – toplu yükleme Sürüm 4.16 ve 4.22'de yapıldı.)

- **6c.** Tanıtım sitesi ve uygulama adresinin ayrılması (www.agrovia.com.tr site, app.agrovia.com.tr uygulama): ayrıntılı plan Sürüm 3.61'de Bölüm 42 olarak yazıldı; Site 1 Sürüm 3.62'de hazırlandı (site/ klasörü) ve Sürüm 3.65'te yayına alındı (Vercel projesi ciftlik-site; uygulama app.agrovia.com.tr; Supabase adresleri güncellendi); www ve kök alan adı siteye taşındı (8 Aralık 2026); kalan: destek@agrovia.com.tr e-postası. Sıra: alan adının yayılması → Site 1'in hazırlanması ve işletme sahibine önizlemede gösterilmesi → ikinci Vercel projesi ve alan adlarının dağıtılması → Supabase adresleri → e-posta. İşletme sahibinden beklenenler Bölüm 42.17'de.

- **6d.** Marka: TÜRKPATENT araştırmasında (7 Aralık 2026) "agrovia" adı 9. ve 42. sınıflarda (yazılım, çevrimiçi yazılım hizmeti) kayıtlı değil; ancak tescilli **"agroviva"** (2024/025640; 29, 30, 31, 35, 42. sınıflar, 42'de tarımsal araştırma hizmetleri) markasının sahibi, 2025/149494 sayılı "agrovia" başvurusuna itiraz etmiş ve itiraz benzerlik/karıştırılma gerekçesiyle kısmen kabul edilmiş (31. sınıf düştü, 44. sınıf – tarım ve bahçecilik hizmetleri – tescil aşamasında). Öneri: bir marka vekilinin görüşü alınıp "Agrovia" için 9 ve 42. sınıflarda (gerekirse 35) kelime + logo başvurusu yapılması; vekil riski yüksek bulursa ad, henüz müşteri yokken değiştirilir. Karar işletme sahibinde.

- **6e.** Yönetim paneli için sonraki adımlar (Sürüm 3.64'ten): telefona bildirim (web push; kullanıcı izni gerekir, iPhone'da yalnız ana ekrana eklenmiş uygulamada çalışır; Sürüm 4.37'de hatırlatmalar için yapıldı, duyuruların gönderilmesi kaldı), duyuruyu e-postayla da gönderme (destek@agrovia.com.tr kurulunca), yönetim panelinin ayrı adrese taşınması (Sürüm 5.11 ve 5.12'de yapıldı: yonetim.agrovia.com.tr), kalan: çalışan alınırsa destek/muhasebe gibi ayrı yetkiler (madde 8q). Hazır istatistik/bildirim servisleri (Google Analytics, OneSignal vb.) kişisel veriyi üçüncü tarafa aktaracağı için şimdilik kullanılmıyor (KVKK).

- **6f.** **Marka adının değiştirilmesi değerlendiriliyor (karar bekliyor, 9 Aralık 2026).** İşletme sahibi "Agrovia" adının yurtdışındaki benzer .com markalar ve tescilli "agroviva" nedeniyle sorun çıkarabileceğinden çekiniyor. İstenen: İngilizce, işi çağrıştıran, kolay söylenen, premium bir isim; .com ve .com.tr adresi boş, TÜRKPATENT'te başvurusu olmayan. 9 Aralık 2026 itibarıyla .com ve .com.tr adresi boş görünen ve internette şirket/ürün adı olarak rastlanmayan adaylar: **Herdcrest** (öneri), **Herdvale** (Kapadokya vadileriyle bağ), Herdelia, Herdavia, Herdenza, Herdaura, Herdgrove, Dairova, Grazelia, Herdolia, Pasturex, Bovinyx, Herdantis, Vaccora. Marka veritabanı (TÜRKPATENT / TMview) otomatik sorgulanamadı; seçilen isim için marka vekiline 9, 42 ve 31. sınıflarda benzerlik araştırması yaptırılacak, adresler işletme sahibi tarafından satın alınacak. İsim kesinleşince: logo, uygulama ve site metinleri, alan adları (Vercel, Supabase yönlendirmeleri), e-posta adresi ve bu belge yeni ada göre güncellenir; agrovia.com.tr adresleri yeni adrese yönlendirilir.

- **7.** Gerçek verilerle en az 4 hafta kullanımın ardından Android/iOS uygulaması (Capacitor, Bölüm 37). Güncelleme (Sürüm 4.65, 21 Aralık 2026): işletme sahibinin isteğiyle, ölçütler dolmadan iç deneme için **deneme APK** yapıldı (Bölüm 37 sonundaki kutu). Kalanlar: 4 hafta ölçütü (yaklaşık 4 Ocak 2027) ve Bölüm 39.5 kontrolünden sonra Play Store sürümü (sahibin sakladığı imza anahtarıyla imzalı AAB, Veri güvenliği formu), telefona yerel bildirim (Push Notifications eklentisi, FCM), Android'de Google ile giriş (madde 8j) için uygulamaya geri dönüş bağlantısı, iPhone sürümü (Apple Geliştirici hesabı).

- **8.** Abonelik (Bölüm 2.3): Faz 1 Sürüm 3.59'da yapıldı (60 gün deneme, paketler, sınırlar, salt okunur, Abonelik ve Platform yönetimi ekranları; 25. dosya 8 Aralık 2026'da çalıştırıldı). Sahibin kararıyla (16 Aralık 2026) uygulama **beta** olarak yayında (Sürüm 4.42, 60. dosya); beta kapatılınca tanıtım sitesindeki beta metinleri de güncellenmeli. Kalan: işletme sahibinin paket fiyatlarını ve şirket durumunu belirlemesi; web sitesinde herkese açık tanıtım ve paketler sayfası (Bölüm 42; Sürüm 3.65'te yayında, beta metni 4.42'de, beta dönemi çağrı metinleri 4.45'te); mesafeli satış sözleşmesi, ön bilgilendirme formu ve iade koşulları; Faz 2 kartla ödeme (iyzico) ve otomatik yenileme, e-Arşiv fatura; Faz 3 mobil uygulama.

- **8b.** **Kooperatif paneli (Bölüm 43):** Sürüm 3.75 – 4.41 arasında yapılanların dökümü EK A.2'dedir. Paket 4'ten kalan: robot koruması (Turnstile) işletme sahibinin Cloudflare hesabını bekler. Not: OSRM genel sunucusu yoğun kullanım için değildir; kooperatif sayısı artınca kendi sunucu veya ücretli hizmet gerekir. Vercel'deki yayın durumu her gönderimden sonra GitHub commit durumundan kontrol edilir. Para tarafında sırada: kooperatifin cariye yazdığı yemin çiftçinin karnesine kendiliğinden yazılması, kooperatif ödemelerinin çiftçinin karnesine kendiliğinden yazılması, hakediş pusulası, Depo ve Muhasebe rolleri. Sonraki adımlar ve sırası Bölüm 43.5'te (Sürüm 3.78: 4.2 belgesindeki entegrasyon fikirleri karar olarak işlendi); ödeme en son.

- **8c.** **Küpeyi fotoğrafla okuma – gerçek küpeyle iyileştirme (Sürüm 3.81'de görüldü; 3.82'de büyük ölçüde yapıldı – kalan: farklı ışık/açılarda gerçek fotoğraflarla deneme):** işletme sahibinin gönderdiği gerçek küpe fotoğrafında ("TR 50" / "773273", uzaktan, küpe görüntünün küçük bir parçası) numara doğru okunamadı. Yapılacak: sarı küpe bölgesini bulup kırpma, büyütme ve keskinleştirme; iki satırlı yazımı (üstte TR + il kodu, altta büyük numara) ayrı okuma; okunan numaranın il kodu 01–81 denetimi; kullanıcıya "küpeye yakından çekin" ipucu. Gerçek küpe fotoğraflarıyla test edilecek.

- **8d.** **Tüm sistem değerlendirmesi ve yol haritası (öneri, 13 Aralık 2026):** docs/oneriler/Agrovia_Sistem_Degerlendirmesi_ve_Yol_Haritasi.md – çiftçi, kooperatif, çalışanlar, iş tarafı, güvenlik ve KVKK, aşamalı plan ve işletme sahibinden beklenen kararlar. Öneri belgesidir; kesinleşen kararlar bu belgeye işlenir. Aynı gece yapılan denetimde bulunan açık işler: (a) kayıtta e-posta onayı zorunlu; Supabase'in hazır e-posta servisi yalnız proje ekibindeki adreslere ve saatte birkaç e-posta gönderdiği için kendi e-posta servisinin (SMTP) bağlı olduğu Supabase panelinden doğrulanmalı, değilse dışarıdan kayıt olan kişi onay e-postası alamaz; (b) destek e-postası (madde 1); (c) "Örnek verilerle incele" canlı sitede yok, tanıtım sitesinin SSS sayfası ise bundan söz ediyor (Bölüm 19.2; Sürüm 3.93'te yapıldı); (d) internetsiz açılış ve "Yeni sürüm hazır" bildirimi yok, service worker yapılmadı; tanıtım sitesi SSS'si "çekmeyen yerde de açılır" diyor (Bölüm 3.3, 23.10, 39.3; internetsiz açılış Sürüm 4.09'da yapıldı, "Yeni sürüm hazır" bildirimi kalan); (e) uygulama dosyaları (/assets) için uzun süreli önbellek başlığı yok, her açılışta yeniden doğrulanıyor; (f) hata ayrıntısının sunucuya kaydedilmesi (Bölüm 23.10 C; Sürüm 5.7'de yapıldı, 86. dosya). Önerilen sıra: küçük işler (a, b, c, e) → internetsiz çalışma, hata kaydı ve otomatik testler → saha (vardiya, durak, antibiyotik testi, konum ve harita) → kooperatifin parası (yem satışı, cari, hakediş) → telefona bildirim ve mobil uygulama. Sürüm 3.93'te (c) örnek modu ve (e) önbellek başlığı yapıldı; (d)'deki tanıtım sitesi metinleri gerçeğe uygun düzeltildi (internetsiz açılış Sürüm 4.09'da yapıldı). Sürüm 3.94'te işletme sahibinin isteğiyle kooperatifin parasından depo, yem satışı, cari ve ödeme listesi öne alındı (hakediş pusulası sırada).

- **8e.** **Dış güvenlik/pazar raporundan kalanlar (Sürüm 4.12'de incelendi):** süt kalitesi alanları (yağ, protein, somatik hücre) ve kaliteye göre prim/kesinti (Sürüm 4.17'de yapıldı); telefona bildirim (web push; Sürüm 4.37'de yapıldı); otomatik test çalıştırma (GitHub Actions ile her gönderimde birim ve SQL testleri; Sürüm 4.34'te birim testleri, tür denetimi, eslint ve derleme için yapıldı, SQL testleri Sürüm 4.96'da eklendi); sızdırılmış şifre koruması (Supabase panel ayarı; yalnız Pro pakette, ücretli pakete geçilince işletme sahibi açar); zamanlanmış işler için pg_cron kurulu değil (Sürüm 4.37'de bildirim için kuruldu). Fiyatlandırma ve ödeme işletme sahibinin kararını bekliyor.

- **8f.** **İkinci rapordan kalan güvenlik işleri (Sürüm 4.14'te incelendi):** React Router 7'ye geçiş (kalan kütüphane uyarıları); içerik güvenlik politikası (CSP) başlığı (Sürüm 4.34'te yapıldı); kayıt güncellemesi yetki yüzünden 0 satıra uyduğunda her ekranda açık uyarı (Sürüm 4.71'de yapıldı; Bölüm 20). React Router 7'ye geçiş Sürüm 4.72'de yapıldı (Bölüm 3.2). Kalan: yalnız geliştirme araçlarının (vite, vitest) büyük sürüm güncellemesi.

- **8g.** **Tasarım v2 (UC_TEMA_PROMPTU.md):** Aşama 1 (Sakin Çiftlik + satır sayaçları) Sürüm 4.38'de yapıldı; 4.39'da ayrı Görünüm penceresi kaldırıldı, Sakin Çiftlik ve Sakin Gece eski tema listesine eklendi (sahibin isteği: yeni temalar listeye eklenir, eskiler kalır). Kalan, her biri sahibin onayıyla: Aşama 2 **Toprak ve Işık**, Aşama 3 **Net Kontrol**, Aşama 4 sağlamlaştırma (görsel testler, Lighthouse, Bölüm 4 güncellemesi). Sahibin kararı: yeni temalarda kartların, tabloların ve grafiklerin yeri değişmez; varsayılan tema Yeşil Vadi kalır (4.38'deki "Klasik" Sakin'e karşı eski düzen anlamındaydı; Sürüm 4.45 tutarlılık kontrolünde netleştirildi). Sürüm 5.18: Aşama 2–4 iptal edildi, Sakin temaları kaldırıldı; tema sayısı dörttür (Bölüm 31.1).

- **8h.** **Beşinci dış test raporu (DUET, 15 Aralık 2026 öğleden sonra) – Sürüm 4.40'ta yapılanlar dışında kalanlar:** tanıtım sitesinde 404 sayfası düğme taşması (Sürüm 4.44'te yapıldı), "Önce örnekle dene" düğmesi (Sürüm 4.44'te yapıldı: site, uygulamanın /ornek adresiyle örnek çiftliği açar) ve iletişimde tam adres (sahibin bilgisi gerekir; WhatsApp destek hattı Sürüm 4.19'dan beri iletişim sayfasında); kooperatif panelinin telefona uyarlanması (Sürüm 4.43'te yapıldı: alt menü ve Diğer); hayvan detayında iki Düzenle düğmesinin teke indirilmesi ve "Kalıcı olarak sil"in daha geride durması (Sürüm 4.44'te yapıldı: silme Sürüden çıkar penceresinin altında); sayfa geçişinde tam ekran "Yükleniyor" yerine iskelet (Sürüm 4.44'te yapıldı); profil sayfasında telefon numarası (Sürüm 4.44'te yapıldı); Raporlar'ın yan menüde vurgulanması (Sürüm 4.44'te yapıldı: Diğer seçili görünür); örnek modda yapılan eklemelerin yenilemede silineceğinin söylenmesi (Sürüm 4.44'te yapıldı); KVKK tebligat adresi, hesap silme ve destek telefonu (41.3 madde 1).

- **8i.** **Altıncı dış test raporu (DUET, 16 Aralık 2026) – Sürüm 4.48'de yapılan 1. ve 2. grup dışında kalanlar:** **sahibin kararını bekleyenler:** "Hayvan bazlı yem" (Bölüm 25.4) – Sürüm 4.49'da yapıldı: gelişmiş ayar, varsayılan kapalı; "Oturum açık kalsın" varsayılanı ve sınırlı personelin "Sürüden çıkar" yetkisi – Sürüm 4.50'de yapıldı (Bölüm 39.2); üye başına kredi limiti – Sürüm 4.56'da yapıldı (Bölüm 43.5.9; sahibin kararı: genel + üyeye özel limit, aşımda uyarı ve yönetici onayı, yalnız cariye yem satışında). **3. grup (güvenlik ve altyapı, ayrı sürüm):** Sürüm 4.51'de yapıldı (Bölüm 4.10): bildirim tetikleme koruması, search_path, push_plan dizini, küpe sorgusu sınırı, yükleme tavanı uyarısı, sayfaların ayrı yüklenmesi. Kalan "bildirim planının sunucuda üretilmesi" Sürüm 4.52'de pratik çözümle yapıldı (plan 31 gün, işletmede kim açarsa herkesinki yenilenir, plan bitmeden uyarı). **4. grup (büyük işler, sahibin kararıyla):** çevrimdışı kaydın tedavi, tohumlama, kızgınlık ve doğuma genişletilmesi; mağaza uygulaması (Capacitor); banka toplu EFT dosyası ve otomatik stopaj; kendi yol sunucusu veya ücretli servis ve durak sırası önerisi; veteriner rolü; rasyonda Ca/P/NDF kısıtları ve "adım sınırı" mesajı – Sürüm 4.57'de yapıldı (Bölüm 13.3); kârlılıkta tarihli rasyon ve yem fiyatı – Sürüm 4.60’ta yapıldı (Bölüm 11.5); büyük dosyaların (Kooperatif.tsx, Yem.tsx, KoopDepo.tsx, HayvanFormlar.tsx, data/yaz.ts) bölünmesi – Sürüm 4.59’da yapıldı (Bölüm 41.4); toplamada sıcaklık, alkol testi ve numune no – Sürüm 4.58’de yapıldı (Bölüm 43; kooperatifte gelişmiş ayar, varsayılan kapalı); toplamada antibiyotik hızlı testi ve "Reddedildi" akışı Sürüm 4.62'de yapıldı (gelişmiş ayar; 69. dosya canlıda çalıştırıldı); reddedilen süt için anlık telefon bildirimi Sürüm 4.68'de yapıldı (70. dosya; Bölüm 43 ve 18'deki kutular). **İşletme sahibinin yapacakları (kod değil):** sızdırılmış şifre koruması (Pro pakette); gerçek çiftlikte süt fiyatı, yemler, rasyon, işletme tipi ve e-Devlet tohumlama geçmişi; raporun açtığı TEST kayıtlarının (TEST Personel kullanıcısı, TEST-1 ineği ve olayları) silinmesi.

- **8j.** **Google / Apple ile hızlı giriş – bekliyor (21 Aralık 2026, işletme sahibinin kararı: "şimdilik bekleyelim").** İşletme sahibi rakip bir uygulamanın giriş ekranını (e-posta + telefon + şifre, altında "veya" ile **Google ile Giriş Yap** ve **Apple ile Giriş Yap**) gösterip benzer hızlı kayıt istedi. Yapılan etki analizi: (1) Supabase'in hazır Google girişi kullanılır (signInWithOAuth); Google Cloud'da ücretsiz OAuth istemcisi açılır, istemci kimliği ve gizli anahtarı **işletme sahibi kendisi** Supabase paneline (Authentication › Providers › Google) girer – gizli anahtar istenmez, depoya veya Vercel'e konmaz; Supabase'te yönlendirme adresleri (www.agrovia.com.tr ve uygulama adresi) eklenir. Düğme ayar yapılmadan görünmemeli. (2) Apple ile giriş Apple Geliştirici üyeliği (yılda yaklaşık 99 USD) ister; mobil uygulama aşamasında (madde 7) yapılması uygun, App Store Google girişi olan uygulamada Apple girişini de ister. (3) KVKK: kullanım koşulları onay kutusu Google düğmesinden önce işaretlenmeli, onay sürümü ve zamanı (bugün kayıtta kullanıcı bilgisine yazılan aydinlatma_surum / kosul_surum / onay_zamani) Google ile gelen hesapta da kaydedilmeli; aydınlatma metnine "Google ile giriş: ad ve e-posta Google'dan alınır" eklenmeli. Bölüm 6e'deki "üçüncü taraf servislerine kişisel veri aktarılmaz" kararıyla çelişmez (veri Google'a gönderilmez, kişinin isteğiyle Google'dan alınır) ama metinde açıkça yazılmalı. (4) Ad soyad Google'ın full_name bilgisinden doldurulur. (5) Değişmeyenler: personelin kullanıcı adıyla girişi, kooperatif hesapları, e-posta/şifre girişi; aynı e-postalı mevcut hesap Google ile girince aynı hesaba bağlanır. (6) İçerik güvenlik politikası (CSP) değişmez (yönlendirme sayfa geçişidir). (7) Mobil uygulamada (Capacitor) uygulamaya geri dönüş bağlantısı ayrıca kurulur.

- **8k.** **İkinci göz incelemesi (ChatGPT, salt okunur, 21 Aralık 2026):** kârlılık (15 bulgu) ve reddedilen süt bildirimi (12 bulgu) Sürüm 4.69'da doğrulanıp düzeltildi; bilinçli bırakılanlar Bölüm 11.5 ve 43'teki 4.69 kutularında. **Kalanlar:** KVKK metninde açık adres yok (yalnız "Nevşehir"; yasal.ts'deki eksik denetimi bunu yakalamıyor) ve destek e-postası metinde destek@agrovia.com, sunucu işlevinde destek@agrovia.com.tr – işletme sahibi 22 Aralık 2026'da destek@agrovia.com.tr'yi seçti; adres henüz posta almıyor (madde 1 ve 8l); deneme APK'da android:allowBackup açık ve kesin konum izninin gerekip gerekmediği Play Store öncesi gözden geçirilecek (madde 7). ChatGPT'nin hazırladığı metinler (bildirim rehberi, WhatsApp duyurusu, Play Store açıklamaları, site özellik metinleri ve SSS): site metinleri Sürüm 4.70'te yayınlandı; WhatsApp duyurusu ve Play Store açıklamaları işletme sahibinin onayını bekliyor.

- **8l.** **Tanıtım sitesi güncellemesi (Sürüm 4.70, Bölüm 42):** 22 Aralık 2026'da yayınlandı. Destek e-postası kararı (22 Aralık 2026, işletme sahibi): destek@agrovia.com.tr. Aynı gün DNS'e bakıldı: agrovia.com.tr'de MX kaydı yok, yani adres henüz posta alamıyor; metinler değiştirilmedi, değişikliğin adımları madde 1'de. Açık soru: iletişim/KVKK için açık adres (şimdilik yalnız "Nevşehir"). Beta kapanınca ve Google Play yayınında site metinleri yeniden güncellenir.

- **8m.** **Agrovia AI – akıllı çiftlik asistanı – Faz 1 yayında (Sürüm 4.74, 22 Aralık 2026); canlı ayar "Herkes", deneme servisi açık.** Tam metin: docs/ortak/agrovia_ai_istek.md. Sıradaki: (a) Groq anahtarı girildi, gerçek servis çalışıyor (22 Aralık 2026); Groq'ta veri saklama kapatılacak; (b) genel bilgi dahil deneme soruları sürüyor; (c) 73. dosya ile kooperatif paneli (Sürüm 4.76), ardından Sürüm 4.77, 4.79, 4.83 ve 4.84 – 4.88 iyileştirmeleri (23 Aralık 2026'da yayınlandı), Groq ücretsiz sınırlarının ve Zero Data Retention ayarının doğrulanması, 120B / 20B karşılaştırmasının puanlanması; sonra kendi işletmesine ve seçili kooperatife açma; (d) herkese açmadan önce KVKK metni ve avukat görüşü; (e) paket kararı denemeden sonra. Sürüm 5.33 (canlıda): kendi kayıtlarından cevap ve aylık soru hakkı; sırada cevap kalitesinin ölçülmesi, "işe yaradı / yaramadı" düğmesi ve sesle soru sorma önerileri. Faz 2 ve sonrası için ayrıca onay gerekir. Anahtar yalnız sunucu işlevinde durur; tedavi teşhisi ve reçete verilmez; KVKK ve dış servise aktarım onayı gerekir.

- **8p.** **Pilot yolu (24 Aralık 2026; Claude ve ChatGPT'nin ortak önerisi, işletme sahibinin kararını bekliyor):** önce yedek ve hesap güvenliği, sonra 5.10, e-posta ve destek, 2 çiftlik + 1 kooperatifle küçük pilot, ardından 10 çiftlik + 1 kooperatif. İşletme değiştirici, ortak abonelik, yeni yapay zekâ özellikleri, Vet ve Sense pilottan sonradır. Ayrıntı, ölçütler, destek ve geri dönüş: docs/ortak/pilot_yol_plani.md.

- **8q.** **Agrovia Yönetim sitesinin kalan işleri (24 Aralık 2026):** son yedek tarihi, veritabanı doluluğu ve bildirim sayıları için ayrı onaylı küçük bir veritabanı eki; ileride destek ve muhasebe yetkileri.

- **8n.** **Pilot öncesi e-posta servisi (24 Aralık 2026):** agrovia.com.tr alan adında hiç e-posta kaydı yok; kendi e-posta servisi bağlı değilse Supabase onay ve şifre yenileme e-postalarını yalnız proje ekibine gönderir, dışarıdan kayıt olan çiftçi hesabını açamaz. Pilot başlamadan bağlanmalı; adımlar: docs/ortak/eposta_baglama.md. Gizli anahtarı yalnız işletme sahibi, servisin kendi ekranına yazar.

## 41.4 Çalışma kuralları (geliştirme sürecinde kesinleşenler)

- İşletme sahibiyle her zaman sade Türkçe ve adım adım konuşulur.

- Gizli anahtar ve şifreler hiçbir zaman istenmez, yazılmaz, depoya konmaz.

- Her değişiklik test edilir (birim, veritabanı, tarayıcı) ve GitHub'a gönderilir; Vercel otomatik yayınlar.

- **Etki analizi ve prompt uyumu (16 Aralık 2026, sahibin isteği; Sürüm 4.47):** her istekte önce değişikliğin dokunacağı yerler (ekranlar, hesaplar, veritabanı, kooperatif ↔ çiftçi bağlantısı, raporlar/Excel, örnek veriler, tanıtım sitesi, testler) çıkarılır ve Konu haritasındaki ilgili bölümler okunur. İstek bu belgedeki bir kuralla, kesinleşmiş bir kararla veya başka bir özellikle çelişiyorsa uygulamadan önce sahibe kısa ve sade bir uyarı verilir (hangi bölüm, ne bozulur, öneri); karar sahibindir. İş bitince "bu değişiklik şunları da etkiledi / şunlar kontrol edildi" listesi verilir. npm run denetim (tsc, eslint, vitest, döngüsel bağımlılık) ve ilgili e2e testleri geçmeden gönderilmez.

- **Kod mimarisi kuralları (Sürüm 4.47):** katmanlar tek yönlüdür (sayfa/bileşen → veri → hesap → ortak araçlar); veri ve hesap katmanı sayfa/bileşen içe aktarmaz, döngüsel bağımlılık olmaz. Ortak biçim ve birimler tek yerdedir (src/lib/format.ts: sayı, para, tarih, kuruş yuvarlama, süt birimi SUT_BIRIM / sutYaz); yerel kopya yazılmaz. src/lib/mimari.test.ts bu kuralları ve "süt satırında kg yazılmaz" kuralını her testte denetler. Veritabanı sütun adları geriye uyum için değiştirilmez; anlam değişikliği sütun açıklamasına ve bu belgeye yazılır.

- **Dosya bölme kuralı (Sürüm 4.59):** bir kod dosyası yaklaşık 40 KB'ı geçmeye başlarsa konu başlığına göre ayrı dosyalara bölünür; ortak sabitler sayfadan ayrı .ts dosyasında tutulur, alt dosyalar ana sayfayı içe aktarmaz (döngüsel bağımlılık olmaz). Bölmede davranış değişmez; satır satır karşılaştırma ve bütün tarayıcı testleri çalıştırılır.

- Yeni veritabanı dosyası gerektiğinde önce önyüz geriye uyumlu yayınlanır, sonra kullanıcıya hangi dosyayı SQL Editor'de çalıştıracağı söylenir.

> **Sürüm 4.47 – uygulamada yapılan (canlı sitede çalışıyor):** **Kod mimarisi denetimi** (16 Aralık 2026; işletme sahibi: "yeni değişiklik isteyince başka yerleri de bozabiliyorsun, bir değişiklikte neleri etkilediğini kontrol et, prompta uygun değilse uyarı ver"). Bulunan ve düzeltilenler: (1) **3 döngüsel bağımlılık** kaldırıldı: veri katmanı (VeriContext) kurulum sayfasını içe aktarıyordu, artık kurulum ekranı uygulamadan verilir; kooperatif hata metinleri ayrı dosyaya (data/koopHata.ts) alındı. (2) Veri katmanının bir bileşen dosyasına bağımlılığı kaldırıldı (küpe büyük harf işlevi domain/hayvan.ts'e taşındı). (3) **Tekrarlanan yardımcılar birleştirildi:** kuruş yuvarlama 8 dosyada 10 kez ayrı ayrı yazılmıştı, artık tek r2 (lib/format.ts); süt miktarı yazımı 3 dosyada ayrıydı, artık tek **sutYaz** ve **SUT_BIRIM = 'L'** (birim bir gün değişirse tek yerden değişir). (4) 4.46'dan kalan iki "kg süt" yazısı (rasyon uyarısı ve hedef süt ipucu) litreye çevrildi. (5) **Mimari koruma testi** (src/lib/mimari.test.ts): süt satırında kg yazılması, veri/hesap katmanının sayfa içe aktarması ve yerel kuruş yuvarlaması her test çalışmasında hata verir. (6) **npm run denetim** komutu: tsc + eslint + vitest + döngüsel bağımlılık denetimi. (7) CLAUDE.md ve Bölüm 41.4'e **etki analizi ve prompt uyumu** kuralı ve mimari kuralları eklendi. Kalan uyarılar (hata değil): 30 "hızlı yenileme" uyarısı (dosyada bileşenle birlikte yardımcı dışa verilmesi; yalnız geliştirme sırasında etkili) ve bilerek tek sefer çalışan 3 React etkisi. En büyük dosyalar (Kooperatif.tsx 1105 satır, data/yaz.ts 1026 satır) ileride sekme sekme bölünebilir; davranışı değiştirmediği için bu sürümde dokunulmadı. Veritabanı değişikliği yok. Testler: tsc, eslint, vitest 414, e2e tamamı.
>
> **Sürüm 4.59 – uygulamada yapılan (canlı sitede çalışıyor):** **Büyük dosyaların bölünmesi (41.3 madde 8i, 4. grup; 21 Aralık 2026, işletme sahibinin seçimi).** Davranış ve ekran değişmedi; yalnız kod konularına göre ayrı dosyalara alındı, böylece bir değişiklik daha küçük ve okunur bir dosyaya dokunur. (1) **Kooperatif paneli:** pages/Kooperatif.tsx (100 KB) yalnız kabuk, menü ve yönlendirme olarak kaldı (34 KB); Özet → KoopOzet.tsx, Süt alımı → KoopSutAlimi.tsx, Aylık hesap → KoopHesap.tsx, Üyeler → KoopUyeler.tsx. (2) **Yem:** pages/Yem.tsx (72 KB) ana sayfa olarak kaldı; rasyon, besin ayrıntısı, rasyon önerisi ve süt başına yem maliyeti → YemRasyon.tsx; yem detayı, alım, sayım, yem kartı ve iptal → YemFormlar.tsx; ortak sabitler ve yemHesap → yemOrtak.ts. (3) **Kooperatif deposu:** KoopDepo.tsx → yem satışı KoopDepoSatis.tsx, götürülecek yem KoopDepoGonderi.tsx, ortak yardımcılar koopDepoOrtak.ts. (4) **Yazma işlemleri:** data/yaz.ts (75 KB, tek dev fonksiyon) → girdi türleri, SQL eki mesajları ve yardımcılar yazOrtak.ts'te; işlemler konu dosyalarında: yazSut.ts, yazHayvan.ts (hayvan, fotoğraf, üreme, doğum, tedavi, aşı), yazYem.ts, yazFinans.ts, yazAyar.ts (ayarlar, tartım, sağım sırası, ilk kurulum, görevler). yaz.ts bunları ortak bir bağlamla (YaziciBaglam) birleştirir; dışarıya aynı adlarla açılır, başka dosyaların değişmesi gerekmedi. (5) **Hayvan formları:** üreme, tedavi ve çıkış formları HayvanIslemFormlari.tsx'e alındı. **Kural (41.4'e ek):** yeni bölüm veya büyük özellik eklenirken tek dosya yaklaşık 40 KB'ı geçmeye başlarsa konu başlığına göre ayrı dosyaya bölünür; ortak sabitler sayfadan ayrı .ts dosyasında tutulur (döngüsel bağımlılık olmaması için alt dosyalar ana sayfayı içe aktarmaz). **Kontrol:** her bölmede satır satır karşılaştırma (hiçbir satır kaybolmadı), tür denetimi, eslint (uyarı sayısı 37'den 36'ya indi), döngüsel bağımlılık yok, 442 birim testi; mimari testindeki yem maliyeti kartı denetimi yeni dosyaya (YemRasyon.tsx) yönlendirildi. **Tarayıcı testleri: 79 dosyada 620 test geçti (rasyonmineral bir kez yük altında zaman aşımına düştü, tek başına 5/5 geçti; service worker ve güvenlik başlığı testleri derlenmiş sürümde geçti; tanıtım sitesi testi site.js bu değişiklik siteye dokunmadığı için çalıştırılmadı).**

- **ChatGPT ile ortak çalışma (Sürüm 4.67, 21 Aralık 2026; işletme sahibinin isteği: "ikiniz haberleşip işleri paylaşır mısınız").** Claude ile ChatGPT birbirine doğrudan bağlanamaz; haberleşme depo üzerindendir: **docs/ortak/IS_PANOSU.md** (Sürüyor / Kontrol bekliyor / Notlar / Biten) ve çekme istekleri. ChatGPT'nin (Codex) kuralları kök dizindeki **AGENTS.md**'de, Claude'unkiler CLAUDE.md'de; ikisi aynı kuralları paylaşır. İş bölümü: ChatGPT sahibin verdiği işi kendi **codex/\<konu\>** dalında yapar, main'e doğrudan göndermez; Claude kontrol eder, testleri çalıştırır, prompt'a işler ve sahibin onayıyla main'e alır. Çakışmayı önlemek için **veritabanı dosyaları (supabase/migrations) ve Word prompt belgesi yalnız Claude'da**; aynı işi iki yardımcı aynı anda yapmaz (pano). Karar her zaman işletme sahibinindir.

> **Sürüm 5.27 – canlıda (26 Aralık 2026; veritabanı değişikliği yok):** Uygulama çiftçi, çalışan, yeni çiftlik ve kooperatif yöneticisi gözüyle gezildi. **Giderilenler:** hiç hayvan yokken "Bu filtreye uyan hayvan yok" yerine "Henüz hayvan eklemediniz" ve e-Devlet listesi düğmesi; doğum seçme listesinde kesilen yazı; kooperatifte telefonda sıkışan süt fiyatı kutusu ve üst üste binen çalışan satırları; fiyat giremeyen çalışana gösterilen "Süt fiyatını girin" düğmesi; sıfır bakiyede artı işareti; "geçti/geliyor" yerine "geldi veya geçti". **Öneri olarak bekleyenler** (iş panosunda, onaysız başlanmaz): kısa ana panel, yeni çiftlik için ilk adımlar kartı, kooperatif özetinde tek iş listesi, soruyla rapor.
>
> **Sürüm 5.28 – canlıda (26 Aralık 2026; veritabanı değişikliği yok):** Üç ekran işletme sahibinin seçtiği örneklerden yapıldı (Bölüm 5, 17 ve 43.2). Sitedeki kooperatif özeti görüntüsü yenilendi (eskisinde süt birimi kg görünüyordu). Kısa ana panel ve küçük arayüz önerileri seçilmedi, önerilerde durur.
>
> **Sürüm 5.29 – canlıda (26 Aralık 2026; veritabanı değişikliği yok):** Uygulama örnek modda kullanıcı gibi denendi, dokuz kusur bulundu ve giderildi (Bölüm 5, 17 ve 43.2). Kurallar domain/sutSapma.ts ve domain/odemeSorusu.ts dosyalarında, tarayıcı testi tests/e2e/parmak.js.
>
> **Sürüm 5.30 – canlıda (27 Aralık 2026; veritabanı değişikliği yok):** Geri tuşu koruması (Bölüm 5). Kural src/lib/geriTusu.ts dosyasında, panellere bağlantısı src/components/useGeriTusu.ts ile; yeni bir açılır pencere BottomSheet kullanmıyorsa useGeriTusu çağrılır. Kapanınca adresini değiştiren panel bunu replace ile yapar. Testler: src/lib/geriTusu.test.ts ve tests/e2e/geritusu.js.
>
> **Sürüm 5.31 – canlıda (28 Aralık 2026; 90. ve 91. veritabanı dosyaları aynı gün çalıştırıldı):** Ücretsiz paket, kooperatif denemesi ve kooperatifin kendi kaydı (Bölüm 2.3, 42.5, 43.1). Kurallar domain/abonelik.ts ve domain/koopOnay.ts; ekranlar pages/KoopOnay.tsx ve pages/YonetimKoopHesap.tsx. Önyüz dosyalar çalıştırılmadan da çalışır: kooperatif kaydı "şu an açık değil" der, şerit görünmez. Testler: veritabanı ucretsiz_paket_testleri.sql ve kooperatif_kendi_kaydi_testleri.sql, tarayıcı tests/e2e/koopkayit.js. **Sıradaki:** e-posta servisi (Resend), aylık yapay zekâ soru sayacı.
>
> **Sürüm 5.32 – canlıda (28 Aralık 2026; 92. veritabanı dosyası aynı gün çalıştırıldı):** Kooperatif abonelik teklifi (Bölüm 2.3). Kurallar domain/koopTeklif.ts, ekran pages/KoopTeklif.tsx. Fiyatların tanıtım sitesiyle aynı olduğunu koopTeklif.test.ts denetler. Testler: supabase/tests/koop_teklif_testleri.sql ve tests/e2e/koopkayit.js.
>
> **Sürüm 5.33 – canlıda (29 Aralık 2026; 95. veritabanı dosyası aynı gün çalıştırıldı):** Agrovia AI kendi kayıtlarından cevap verir ve aylık soru hakkı (Bölüm 4). Yayın sırası: uygulama, 95. dosya. Asistan sunucu işlevindeki iki küçük metin (kota_ay mesajı, kısa kayıt sorusu ipucu) işlevin sonraki yüklemesinde canlıya geçer; aylık hak mesajını uygulama kendisi yazar.
>
> **Sürüm 5.34 – canlıda (29 Aralık 2026; 96. veritabanı dosyası aynı gün çalıştırıldı):** Toplayıcı konumlarının gece silinmesi (Bölüm 43.5). Önyüz değişmedi. Test: supabase/tests/konum_temizle_testleri.sql.
>
> **Sürüm 5.35 – canlıda (30 Aralık 2026; veritabanı dosyası yok):** Açılış ekranı (Bölüm 4.10). Test: tests/e2e/acilis.js.
>
> **Sürüm 5.36 – canlıda (30 Aralık 2026; veritabanı dosyası yok):** Depo › Satışlar içinde bulunulan ayla açılır (Bölüm 43.5). Test: src/domain/koopPara.test.ts, tests/e2e/kooppara.js.
>
> **Sürüm 5.37 – 30 Aralık 2026; canlıda (veritabanı dosyası yok):** Açılış ekranı telefonda net (Bölüm 4.10). Test: tests/e2e/acilis.js, src/lib/acilis.test.ts.
>
> **Sürüm 5.38 – 30 Aralık 2026 (veritabanı dosyası yok):** Karşılamada "Kooperatifte çalışıyorum" seçeneği. Test: tests/e2e/karsilama.js.

# 42. TANITIM SİTESİ (www.agrovia.com.tr) VE UYGULAMA ADRESİ (app.agrovia.com.tr)

**İlgili bölümler:** 39, 2.3, 19.2 (bkz. Konu haritası).

Bu bölüm, Agrovia'yı tanıtan, herkese açık web sitesinin gereksinimlerini tanımlar. Tanıtım sitesi uygulamadan ayrıdır: ziyaretçiye Agrovia'nın ne olduğunu, kime yaradığını ve nasıl başlanacağını anlatır; "Ücretsiz dene" ve "Giriş yap" düğmeleriyle uygulamaya götürür. Uygulamanın kendisi (giriş, kayıt, panel ve bütün kayıtlar) app.agrovia.com.tr adresinde çalışır.

> **Sürüm 3.61 – plan (Sürüm 3.62–3.65'te yapıldı; site www.agrovia.com.tr'de, uygulama app.agrovia.com.tr'de yayında):** İşletme sahibi 7 Aralık 2026'da tanıtım sitesinin uygulamadan ayrı yapılmasını istedi. Bu bölüm o isteğe göre hazırlanmış ayrıntılı plandır; madde madde uygulandıkça "uygulamada yapılan" kutuları eklenecektir. Bölüm 2.3 (abonelik), 39 (yayın ve alan adı), 4 ve 31 (tasarım dili), 11 ve 39.2 (KVKK ve koşullar) ile birlikte okunur.
>
> **Sürüm 3.62 – uygulamada yapılan (kod hazır, henüz yayında değil):** **Tanıtım sitesi – Site 1 hazırlandı** (7 Aralık 2026, işletme sahibinin isteğiyle). Henüz yayında değil: ikinci Vercel projesinin açılması ve alan adlarının dağıtılması bekleniyor (42.14, site/README.md).

- **Yapı:** depoda site/ klasörü; sayfalar React bileşenleriyle yazılır, derlemede (npm run site:build) düz HTML'e çevrilir; Astro yerine projenin kendi araçları (esbuild, react-dom/server) kullanıldı, yeni bağımlılık eklenmedi. site/vercel.json: kurulum ve derleme depo kökünden, temiz adresler, eski uygulama adreslerinin uygulamaya yönlendirilmesi (sorgu korunur; şimdilik 307 ve ciftlik-eta.vercel.app'e, ayrıştırmadan sonra app.agrovia.com.tr), güvenlik başlıkları (CSP, HSTS, X-Frame-Options vb.), uzun önbellek.

- **Sayfalar:** ana sayfa (42.4'teki 12 bölüm), özellikler (13 özellik ve "Yakında" listesi), paketler (deneme sürümü notu, "Fiyat yakında", hayvan sayısına göre paket hesaplayıcı – uygulamadaki onerilenPaket kuralıyla aynı), SSS (4 grup, 17 soru), hakkımızda, iletişim (e-posta, kurumsal teklif), rehber (bilgi bankasının bütün yazıları ayrı sayfa), KVKK, koşullar, çerezler ve gizlilik, 404; sitemap.xml, robots.txt, paylaşım görseli (og.png), yapılandırılmış veri.

- **Tek kaynak:** marka sabiti src/lib/marka.ts'e taşındı; KVKK ve koşul metinlerinin gövdesi (AydinlatmaMetni, KosullarMetni) uygulama ve site tarafından birlikte kullanılır; paket listesi src/domain/abonelik.ts (PAKETLER_BASLANGIC); rehber src/lib/bilgi.ts. Ekran görüntüleri uygulamanın deneme modundan, örnek verilerle alındı.

- **Uygulama:** her yanıtta X-Robots-Tag: noindex (giriş ekranı arama motorunda çıkmaz).

- **Ölçüm:** ilk sürümde ziyaret ölçümü yoktur (çerez ve izleme kodu yok); /gizlilik bunu söyler. Ölçüm eklenecekse önce /gizlilik ve aydınlatma metni güncellenir (42.11).

- **Testler:** tests/e2e/site.js (11 senaryo: 360 px'te yatay kaydırma yok, tek H1, başlık/açıklama/kanonik, düğme adresleri, mobil menü, paket hesaplayıcı, masaüstü ve gece modunda da açık renk, JavaScript kapalıyken içerik, rehber, yasal metinler, yönlendirmeler ve 404, güvenlik başlıkları, site haritası, ana sayfa ilk yükü 500 KB altı – ölçülen ≈ 85 KB); site/yonlendirme.test.ts (uygulamanın her yolu yönlendiriliyor mu). Derleme kırık iç bağlantıda durur.

- **İşletme sahibinin onayını bekleyenler (42.17):** ana başlık ("Çiftliğinizin defteri artık cebinizde"), öne çıkan altı özellik, hakkımızda metni (Nevşehir'de aile işletmesinden doğduğu), gerçek çiftlik fotoğrafları (şimdilik yalnız uygulama ekranları kullanıldı), iş WhatsApp hattı. **Eksik:** iletişim e-postası hâlâ destek@agrovia.com (geçici); destek@agrovia.com.tr kurulunca src/lib/yasal.ts'de değişir ve site ile uygulama birlikte güncellenir. Marka adı TÜRKPATENT araştırmasına göre değişebilir (41.3 madde 6d); ad tek sabitte olduğu için değişiklik kolaydır.

> **Sürüm 3.65 – uygulamada yapılan (yayında):** **Tanıtım sitesi yayına alındı, uygulama app.agrovia.com.tr'ye taşındı** (8 Aralık 2026, işletme sahibinin onayıyla).

- **Yapılanlar (sırasıyla, kesintisiz):** (1) Vercel'de aynı depodan ikinci proje **ciftlik-site** açıldı (Root Directory: site, Application Preset: Other); ilk yayın 19 saniyede hatasız. (2) Uygulama projesine (ciftlik) **app.agrovia.com.tr** eklendi (Production). (3) Supabase › Authentication › URL Configuration: Site URL **https://app.agrovia.com.tr**, Redirect URLs'e **https://app.agrovia.com.tr/\\\\**\* eklendi (eski ciftlik-eta.vercel.app kaldı). (4) site/src/ayar.ts UYGULAMA ve site/vercel.json'daki bütün yönlendirmeler https://app.agrovia.com.tr yapıldı; böylece sitedeki "Giriş yap"/"Ücretsiz dene" ve eski uygulama yer imleri (www.agrovia.com.tr/giris, /sut …) yeni adrese gider.

- **Son adım da yapıldı (8 Aralık 2026):** www.agrovia.com.tr ve agrovia.com.tr uygulama projesinden kaldırılıp ciftlik-site projesine eklendi (agrovia.com.tr → www, 308); uygulama projesinde app.agrovia.com.tr ve ciftlik-eta.vercel.app kaldı. Bundan sonra uygulamayı telefon ana ekranına eski adresten eklemiş olanlar app.agrovia.com.tr'den bir kez giriş yapıp yeniden ekler (farklı adres = ayrı oturum). Uygulama kodu adres bağımsızdır (şifre sıfırlama bağlantısı açık olan adresten üretilir).

> **Sürüm 3.66 – uygulamada yapılan (yayında):** **Tanıtım sitesi yalnız gündüz (açık) renklerde** (işletme sahibinin isteği). Koyu renk tanımları kaldırıldı; sayfa "color-scheme: only light" bildirir, tarayıcı çubuğu rengi her zaman yeşil. Test: telefon gece modundayken arka plan açık renkte kalır.
>
> **Sürüm 4.06 – uygulamada yapılan (canlı sitede çalışıyor):** **Tanıtım sitesi kooperatif özelliklerine göre güncellendi** (işletme sahibinin isteği, 14 Aralık 2026: "agrovia.com.tr sitesini de yaptığımız değişikliklere göre düzenle, orası eksik kaldı"). **(1) Yeni sayfa /kooperatifler** ("Kooperatifler için"; üst menüde Özellikler'den sonra "Kooperatifler", alt bilgide "Kooperatifler için"): başlık "Süt toplayan kooperatifin bütün işi tek panelde" ve bilgisayar tarayıcısı çerçevesinde Rotalar ekranı; "İletişime geçin" (İletişim sayfasına; işletme sahibinin isteği: kooperatif konusu için iletişime geçilsin) ve "Örnek paneli inceleyin" (giriş ekranına; orada "Kooperatif panelini incele (örnek)"). **Üç kullanıcı, aynı giriş ekranı:** kooperatif yöneticisi (e-posta ve şifre; bütün üyeler, süt alımı, depo, cari, rotalar ve harita, çalışanlar, süt fiyatı, itirazlar), süt toplayıcı (kullanıcı adı ve şifre; yalnız kendi üyeleri ve rotası, rota sırasıyla süt, "Süt yok", götüreceği yem; fiyat ve tutar görmez), çiftçi/üye (kendi hesabı, davet koduyla bağlanır; kooperatifin ölçtüğü süt sabah/akşam ayrı, karne ve cari kendiliğinden, gelen yem ve teslim fotoğrafı, itiraz) – her biri telefon ekranıyla. **Altı özellik** (her biri ekran görüntüsüyle): günlük süt alımı (toplama düzeni, sabah/akşam, süt yok, kayıt geçmişi), rotalar ve harita (vakit, gün, yaklaşık km, ilerleme, son 7 gün, bütün rotalar tek haritada), süt toplayıcının telefonu (rota sırası, değiştirememe, fiyat görmeme, onaylı ve mesai saatinde konum), depo ve yem teslimi (stok, cariye yem satışı, götürülecek yem, teslim fotoğrafı), cari hesap ve aylık hesap (ekstre, ödeme listesi, Excel, yazdır), çiftçiyle bağlantı ve itiraz (davet kodu, WhatsApp, "Kayıt doğru"/"Kaydı düzelt", izinle tank doluluğu). "Bilgisayardan da" bölümünde Süt alımı ve Cari hesaplar tarayıcı çerçevesinde; "Dört adımda kooperatif hazır" (bizimle iletişime geçin – hesabı platform yöneticisi Yönetim › Kooperatifler'den açar; kısa kurulum; üyeler ve çalışanlar; çiftçiler bağlanır); 7 soruluk SSS ve son çağrı. **(2) Ana sayfa:** "Kooperatifler için" bölümü (üç kullanıcının özeti, tarayıcı çerçevesinde Rotalar, "Kooperatif paneli" bağlantısı); ekran şeridine "Kooperatif: rotalar" ve "Toplayıcı: süt alımı". **(3) Özellikler:** kooperatif karnesine bağlı mod maddeleri (davet kodu, kooperatifin ölçtüğü süt karneye, itiraz, gelen yem ve fotoğrafı) ve kooperatif paneline yönlendiren not. **(4) SSS:** yeni "Kooperatifler" grubu (nasıl başlanır, ayrı uygulama mı, e-postasız toplayıcı, toplayıcı parayı görür mü, konum, üye Agrovia kullanmıyorsa, ücret); "Agrovia nedir" ve "Kooperatif olarak toplu kullanabilir miyiz?" cevapları güncellendi. **Ekran görüntüleri** uygulamanın örnek modundan alındı: telefon (390×844, iki boy) koop-ozet, koop-sut, koop-rotalar, koop-depo, koop-finans, koop-toplayici, koop-toplayici-sut; bilgisayar (1440×900 ve 720) web-koop-rotalar, web-koop-sut, web-koop-finans. Yeni bileşen Tarayici (site/src/duzen.tsx). Haritalı ekranlar uygulamadaki gerçek OpenStreetMap haritasıyla (Ereğli) çekildi; bunun için geliştirme ortamına tile.openstreetmap.org izni eklendi. Test: tests/e2e/site.js'e 1 senaryo (menüden açılır, 3 rol, 6 özellik, 3 tarayıcı çerçevesi, bütün görseller yüklenir, SSS, ana sayfadan bağlantı) – 12 senaryo geçti; 360 px'te yatay kaydırma yok; ana sayfa ilk yükü ≈ 88 KB. Uygulamada ve veritabanında değişiklik yok. Vercel temizliği (14 Aralık 2026): 8 Aralık'ta ilk açılan ve hiçbir adrese bağlı olmayan, her gönderimde aynı siteyi boşuna kuran fazladan proje **agrovia-site** (agrovia-site-three.vercel.app) işletme sahibi tarafından silindi. Kalan projeler: **ciftlik** (uygulama, app.agrovia.com.tr ve ciftlik-eta.vercel.app) ve **ciftlik-site** (tanıtım sitesi, www.agrovia.com.tr; agrovia.com.tr → www 308; ciftlik-site.vercel.app). Silmeden sonra dört adres de denetlendi.
>
> **Sürüm 4.70 – uygulamada yapılan (canlı sitede çalışıyor):** **Tanıtım sitesi 4.69'a kadarki geliştirmelerle güncellendi** (21 Aralık 2026; işletme sahibinin isteği: "siteyi düzeltelim, yaptığımız geliştirmeleri ekleyelim, eksik varsa düzeltelim"). Kural (42.7) korundu: yalnız uygulamada çalışan özellik yazıldı. **Özellikler sayfası:** yeni **Telefona bildirim** bölümü (her sabah 07:30 hatırlatmalar, kooperatiften süt reddinde anında bildirim, her telefon ayrı, Android'de Chrome / iPhone'da Safari + ana ekran, iOS 16.4+); Yem'e 30 günlük stok grafiği, rasyonda NDF/kalsiyum/fosfor ve haftalık maliyetin o haftanın fiyatıyla hesaplanması; Gelir-gider'e geçmiş günlerin o günkü rasyon ve fiyatla hesaplanması; Sağlık'a kooperatiften antibiyotik reddi. "Yakında" listesi düzeltildi: Android uygulaması iç denemede (Google Play sonra), internetsiz kayıt bugün süt için çalışıyor, diğer kayıtlar sırada. **Ahır için tasarlandı:** "Az internetle çalışır" yerine "İnternet giderse de süt kaydı sürer"; ana ekran maddesine bildirim eklendi. **Kooperatifler sayfası:** yeni **Süt kalitesi ve antibiyotik testi** özelliği (sıcaklık, alkol, numune no; pozitifte red, tanka ve ödemeye girmez, çiftçiye bildirim; gelişmiş ayar), depoya kredi limiti, rota kartında kg yerine L; SSS'ye antibiyotik pozitifi ve toplayıcının sonradan reddedememesi. **SSS:** yeni **Telefona bildirim** grubu (6 soru: Android, iPhone, hangi bildirimler, uygulama kapalıyken, gelmiyorsa, deneme Android uygulaması); "İnternet olmadan çalışır mı?" (önceden "şimdilik internet gerekir" diyordu) ve "Telefona nasıl yüklerim?" düzeltildi; "Yem stok geçmişimi görebilir miyim?" eklendi. Ana sayfa SSS seçimi grup adıyla yapılır (yeni grup sırayı bozmasın). Telefon yolu uygulamadaki gibi Diğer › Ayarlar › Telefona bildirim. **Dosyalar:** site/src/icerik.ts, site/src/sayfalar.tsx, tests/e2e/site.js (kooperatif özellik sayısı 7; SSS'de internetsiz ve iPhone bildirim cevabı). **Test:** site:build (37 sayfa, kırık bağlantı yok), vitest site, e2e site.js 13/13, npm run denetim. **Durum:** işletme sahibinin onayıyla ("Yayına al", 22 Aralık 2026) 4.69 uygulama düzeltmeleriyle birlikte main dalına alındı ve yayınlandı.
>
> **Sürüm 5.15 – uygulamada yapılan (canlı sitede çalışıyor):** **Ana sayfa baştan yapıldı** (24 Aralık 2026; işletme sahibi örnekleri denedi: "insan geçişlerden tam içeriğe odaklanamayabiliyor", "telefonda yapalım, web sitede geçiş kalabilir", "sen ekle ya siteye, bunu beğendim ben"). Yalnız ana sayfa değişti; diğer sayfalar, adresler ve ölçüm kaynakları (ust-cubuk, ana-giris, ana-son) aynı.
>
> **Sürüm 5.16 – uygulamada yapılan (canlı sitede çalışıyor):** **Özellikler sayfası genişledi** (24–25 Aralık 2026; işletme sahibinin isteği: toplu hayvan kaydı, e-Devlet'ten hayvan bilgileri, rakiplerden farklar ve yapay zekâ siteye eklensin). **Karar (25 Aralık 2026, işletme sahibi):** bunlar yalnız Özellikler sayfasında durur, **ana sayfa mevcut hâlini korur**; önce ayrı sayfa ve ana sayfa bölümleri denendi, kaldırıldı. Özellikler'de: dört adımlı toplu kayıt ve gerçek ekranı, altı maddelik "Agrovia'nın farkı", defterle karşılaştırma. Toplu aktarım "Yakında" listesinden çıkarıldı (4.16'dan beri çalışıyor); sık sorularda iki cevap düzeltildi, iki soru eklendi. Rakip adı, "tek" veya "ilk" iddiası ve resmî logo yoktur; e-Devlet ile resmî bağ olmadığı yazar.
>
> **Sürüm 5.16 eki – Agrovia AI sitede (işletme sahibinin isteği, canlıda):** Özellikler sayfasında örnek konuşmalı bölüm ve sık sorularda bir soru. **Kural:** gerçek servis müşterilere açılana kadar "Yakında" yazar; açıldığı gün iki yer birlikte güncellenir. Örnek cevap bilgi bankasındaki "Kuruya çıkarma ve kuru dönem" yazısındandır.
>
> **e-Müstahsil planı (24 Aralık 2026; 1. adım Sürüm 5.22'de hazırlandı, 2. ve 3. adıma başlanmadı):** Makbuzu çiftçi değil, sütü alan kooperatif düzenler. **1. adım:** ay sonu müstahsil dökümü (üye, litre, brüt, stopaj, Bağ-Kur, varsa borsa payı, net) ve Excel; oranları kooperatif girer, T.C. kimlik no tutulmaz. **2. adım:** özel entegratör üzerinden makbuz kesme; kooperatifin e-Fatura mükellefi olması, mali mühür, makbuz başına ücret ve T.C. kimlik no için KVKK kararı gerekir. **3. adım:** çiftçinin telefonuna gelen kodla onay; ikincil kaynaklara göre geçiş süresi 30 Haziran 2027'ye uzatıldı. Oranlar, zorunluluk ve tarih başlamadan önce mali müşavirle ve GİB'den doğrulanır.

- **Karar değişti:** "Site yalnız açık renklerde" kararı (Sürüm 3.66) ana sayfa için esnedi: bilgisayardaki fotoğraflı bölümler ve telefonda birkaç bölüm koyudur. Sayfanın zemini, diğer sayfalar ve gece modundaki davranış açık renkte kalır.

- **Bölümler:** giriş ("Çiftliğin hafızası artık cebinizde.") → küpe sorgusu → günlük süt (gün çubuğu) → gebelik (40, 223 ve 283. gün hesabı) → kooperatif → uygulama ekranları → aylık hesap → internetsiz süt kaydı → güven → paketler → sorular → son çağrı. Bu sıra 42.4'teki ilk bölüm listesinin yerine geçer; listedeki içerik kuralları geçerlidir. Örnek sayılar "örnek" diye yazılır.

- **Telefon:** yalnız ineğin gölgesinden yüzüne açılış geçişi oynar; sonrası düz sayfadır. Kooperatif haritası kalır: Yönetici, Süt toplayıcı veya Çiftçi seçilince güzergâh yeniden çizilir, çiftçide yalnız kendi yolu görünür. "Hareketi Azalt" açıksa geçiş yerine fotoğraf yavaşça değişir. "Geçişleri oynat" düğmesi aynı gün işletme sahibinin isteğiyle kaldırıldı; site tarayıcıda seçim saklamaz.

- **Yapı:** site/src/anasayfa.tsx ve site/src/ana (stil, betikler); görseller ve yazı tipi site/public/ana. Betik kapalıyken sayfa düz okunur, ekran kartı çizimi yoksa katmanlı görünüme döner. Telefonda ilk açılış 500 KB'ın altındadır. Fotoğraflar Pexels, yazı tipi Mona Sans (OFL). Gerçek iPhone'da son hâli denenmedi.

## 42.1 Amaç, hedef kitle ve başarı ölçütleri

- **Amaç:** (1) Google'da "çiftlik yönetim programı", "süt takip programı", "hayvan takip uygulaması" gibi aramalarda bulunmak; (2) ziyaretçiyi 1–2 dakikada ikna edip ücretsiz denemeye başlatmak; (3) paketleri, yasal metinleri ve iletişim bilgilerini tek yerde, güven veren biçimde sunmak (ödeme sağlayıcısı ve mağazalar bu sayfaları ister).

- **Hedef kitle:** 5–300 baş büyükbaş (özellikle sütçü) aile işletmeleri; işletme sahibinin çocuğu veya genç çiftçi (telefonu iyi kullanan, kararı birlikte veren); veteriner hekimler ve kooperatif/birlik yöneticileri (çok işletmeyi önerebilecek kişiler). Ziyaretçilerin çoğu telefondan, köyde zayıf mobil internetle gelir.

- **Başarı ölçütleri:** ziyaretçilerin en az %3'ünün "Ücretsiz dene"ye dokunması; ana sayfanın yavaş 4G'de 2,5 saniyede açılması; Lighthouse performans, erişilebilirlik, SEO ve iyi uygulamalar puanlarının her birinin en az 95 olması; 3 ay içinde hedef aramalarda ilk sayfaya yaklaşılması (Search Console'dan izlenir).

## 42.2 Adres düzeni ve teknik mimari

| **Adres**              | **Ne açılır**                                             | **Not**                                                |
|------------------------|-----------------------------------------------------------|--------------------------------------------------------|
| www.agrovia.com.tr     | Tanıtım sitesi                                            | Ana adres; Google'da görünen budur                     |
| agrovia.com.tr         | www.agrovia.com.tr'ye kalıcı yönlenir (308)               | Tek adres, çift içerik yok                             |
| app.agrovia.com.tr     | Uygulama (giriş, kayıt, panel, /api sunucu fonksiyonları) | Arama motorlarına kapalı (noindex)                     |
| ciftlik-eta.vercel.app | Uygulama (eski adres)                                     | Çalışmaya devam eder; ana ekrana ekleyenler etkilenmez |

- **Depo ve yayın:** site aynı GitHub deposunda ayrı bir site/ klasöründe durur; Vercel'de ikinci bir proje olarak yayınlanır (Root Directory: site). Uygulama projesi ve site projesi birbirinden bağımsız derlenir; birinin hatası diğerini durdurmaz. main dalına gönderilen her değişiklik ikisini de otomatik yayınlar (değişmeyen proje yeniden derlenmeyebilir).

> **Sürüm 4.10 – uygulamada yapılan (canlı sitede çalışıyor):** **Vercel yayın sayısının azaltılması** (14 Aralık 2026, işletme sahibinin onayı: "olur yap"). Sebep: Vercel'in ücretsiz planında günde en fazla 100 yayın yapılabilir; her gönderim iki projede (uygulama ve tanıtım sitesi) ve iki dalda (main ve yedek dal gelistirme/gece) olmak üzere 4 yayın başlatıyordu. Bir günde 26 gönderimle sınır aşıldı ve Sürüm 4.09'un yayını "24 saat sonra tekrar deneyin" diye reddedildi. **(1)** Yedek dal **gelistirme/gece** Vercel'de artık yayınlanmaz (vercel.json ve site/vercel.json: git.deploymentEnabled); dal GitHub'da yedek olarak gönderilmeye devam eder. **(2)** Tanıtım sitesi yalnız kendisini etkileyen dosyalar değişince yeniden derlenir: site/vercel.json'daki ignoreCommand, site/yayin-denetim.sh betiğini çalıştırır; betik son başarılı yayından (VERCEL_GIT_PREVIOUS_SHA) bu yana site/izlenen-dosyalar.txt'deki yollarda (site/, public/brand, package.json, package-lock.json ve sitenin kullandığı uygulama dosyaları: marka, yasal metinler, bilgi bankası, abonelik, örnek rasyon vb.) değişiklik yoksa yayını atlar; emin olamadığı her durumda (önceki yayın bilinmiyor, kayıt bulunamadı) yayınlar. Site yeni bir uygulama dosyasına bağımlı olursa site/izlenen.test.ts (2 test; esbuild ile sitenin derlemede kullandığı dosyaları çıkarıp listeyle karşılaştırır) hata verir ve liste güncellenir. Uygulama projesi her main gönderiminde yayınlanmaya devam eder. Böylece bir gönderim çoğunlukla 1 yayın başlatır (eskiden 4). Sınır aşılırsa: ertesi gün yeni bir gönderim veya Vercel › Deployments › Redeploy ile yayın yapılır.

- **Teknoloji:** sitenin her sayfası derleme sırasında hazır HTML olarak üretilir (statik site; önerilen araç Astro, olmadı Vite çok sayfalı yapı). Sayfayı göstermek için JavaScript gerekmez; JavaScript yalnız mobil menü, SSS açılır kapanır, ekran görüntüsü kaydırıcısı ve paket aylık/yıllık seçici için, küçük parçalar hâlinde kullanılır. Site, JavaScript kapalıyken de okunur ve düğmeler çalışır.

- **Tek kaynak ilkesi:** uygulamayla ortak bilgiler kopyalanmaz, derlemede aynı dosyadan okunur: marka adı, slogan ve renkler (marka sabiti ve tasarım belirteçleri, Bölüm 4.2, 31.1), logo ve ikonlar (public/brand), KVKK aydınlatma metni, kullanım koşulları ve veri sorumlusu bilgileri (src/lib/yasal.ts), bilgi bankası yazıları (src/lib/bilgi.ts – sitede "Rehber" olarak yayınlanır, 42.4). Metin bir yerde değişince iki tarafta da değişir.

- **Uygulama tarafı:** uygulamanın Supabase ayarlarında Site URL https://app.agrovia.com.tr olur; Redirect URLs'e app.agrovia.com.tr, www.agrovia.com.tr (geçiş dönemi için) ve ciftlik-eta.vercel.app eklenir. E-posta onay ve şifre sıfırlama bağlantıları app adresine gider. Uygulama her yanıtta "X-Robots-Tag: noindex" gönderir (giriş ekranı Google'da çıkmaz, tanıtım sitesiyle yarışmaz).

- **Geçiş yönlendirmeleri:** şu an uygulama www.agrovia.com.tr'de açıldığı için, ayrıştırmadan sonra eski uygulama yolları siteden uygulamaya kalıcı yönlendirilir: /giris, /kayit, /sifre-belirle, /kurulum, /sut, /hayvanlar…, /ayarlar, /abonelik → https://app.agrovia.com.tr/aynı-yol (sorgu ve \# kısmı korunarak). Böylece daha önce gönderilmiş onay e-postaları ve yer imleri bozulmaz. /kvkk ve /kosullar sitede kalır; uygulamadaki aynı sayfalar da çalışmaya devam eder.

- **Sunucu fonksiyonları** (/api/kupe e-Devlet küpe sorgusu, /api/ukon et fiyatı) uygulama projesinde kalır; site bunları çağırmaz.

## 42.3 Site haritası

| **Sayfa**                                                                  | **Adres**                                                                                                                                                      | **İlk sürüm**                             |
|----------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------|
| Ana sayfa                                                                  | /                                                                                                                                                              | Evet                                      |
| Özellikler (genel bakış)                                                   | /ozellikler                                                                                                                                                    | Evet                                      |
| Özellik ayrıntı sayfaları                                                  | /ozellikler/sut-takibi, /kooperatif-karnesi, /ureme-ve-dogum, /hayvan-kayitlari-ve-kupe-sorgu, /yem-ve-maliyet, /saglik-ve-asi, /gelir-gider, /coklu-kullanici | İkinci sürüm                              |
| Paketler                                                                   | /paketler                                                                                                                                                      | Evet (deneme sürümü metniyle)             |
| Sık sorulan sorular                                                        | /sss                                                                                                                                                           | Evet                                      |
| Hakkımızda (hikâye)                                                        | /hakkimizda                                                                                                                                                    | Evet                                      |
| İletişim                                                                   | /iletisim                                                                                                                                                      | Evet                                      |
| Rehber (bilgi bankası yazıları)                                            | /rehber, /rehber/\<yazı\>                                                                                                                                      | İkinci sürüm                              |
| KVKK aydınlatma metni                                                      | /kvkk                                                                                                                                                          | Evet                                      |
| Kullanım koşulları                                                         | /kosullar                                                                                                                                                      | Evet                                      |
| Çerez ve gizlilik bilgisi                                                  | /gizlilik                                                                                                                                                      | Evet                                      |
| Mesafeli satış sözleşmesi, ön bilgilendirme formu, iptal ve iade koşulları | /mesafeli-satis, /on-bilgilendirme, /iade                                                                                                                      | Kartla ödemeye geçerken (Bölüm 2.3 Faz 2) |
| Bulunamadı sayfası                                                         | 404                                                                                                                                                            | Evet                                      |

## 42.4 Ana sayfa – bölüm bölüm

Ana sayfa telefonda yukarıdan aşağı kaydırılarak okunur; her bölüm tek bir mesaj verir. Sıra ve içerik:

- **1.** **Üst çubuk (sabit):** solda logo ve "Agrovia"; masaüstünde menü (Özellikler, Paketler, Rehber, SSS, İletişim); sağda "Giriş yap" (metin bağlantısı) ve "Ücretsiz dene" (ana renk düğme). Telefonda menü üç çizgi düğmesinin arkasındadır; "Ücretsiz dene" her zaman görünür kalır.

- **2.** **Giriş (hero):** büyük başlık, bir cümlelik açıklama, iki düğme ve telefon çerçevesi içinde uygulamanın ana paneli. Başlık önerileri (işletme sahibi seçer): "Çiftliğinizin defteri artık cebinizde", "Sütü, hayvanı, kooperatifi tek yerden takip edin", "Ahırda tek elle, bir dakikada kayıt". Altında güven satırı: "60 gün ücretsiz • Kart bilgisi istenmez • Verileriniz size ait, Excel'e aktarılır".

**Güncelleme (Sürüm 4.45 tutarlılık kontrolü):** beta döneminde (Sürüm 4.42) sitede "60 gün ücretsiz" yerine beta metni kullanılır: girişte "Beta • şimdilik ücretsiz" rozeti, sayfa sonlarındaki çağrıda "Beta döneminde ücretsiz deneyin – süre ve hayvan sınırı yok, kart bilgisi istenmez" (Sürüm 4.45'te düzeltildi; önceden beş sayfada hâlâ "60 gün ücretsiz deneyin" yazıyordu). Beta kapanınca 60 gün metinleri geri gelir.

- **3.** **Sorun:** "Defter, Excel ve WhatsApp arasında kaybolan kayıtlar" – kızgınlığın kaçması, kooperatif hesabının tutmaması, yem parasının nereye gittiğinin bilinmemesi. Kısa, çiftçinin kendi diliyle; abartısız.

- **4.** **Öne çıkan özellikler (6 kart, simge + başlık + iki satır):** süt takibi ve tank teslimi; kooperatif karnesi (süt, yem, kesinti, devreden bakiye); üreme ve doğum takvimi (kızgınlık, tohumlama, gebelik, kuruya çıkarma); e-Devlet'teki küpe bilgileriyle hayvan ekleme; yem stoku ve maliyet; birden çok kullanıcı (sahip, yönetici, personel). Her kart ilgili özellik sayfasına bağlanır (ikinci sürümde). Hangi altısının öne çıkacağını işletme sahibi onaylar.

- **5.** **Nasıl çalışır (3 adım):** 1. Hesabınızı açın (1 dakika) → 2. Hayvanlarınızı ekleyin (küpe numarasını yazın, bilgiler gelsin) → 3. Her gün sütü ve olayları bir dakikada kaydedin; Agrovia hatırlatsın.

- **6.** **Ekranlar:** yana kaydırılan 5–6 ekran görüntüsü (ana panel, süt girişi, kooperatif karnesi, gebelik takibi, hayvan kartı, görevler), her birinin altında tek cümle. Ekran görüntüleri yalnız örnek verilerle alınır; gerçek kişi adı, telefon, küpe numarası veya para tutarı görünmez.

- **7.** **Ahır için tasarlandı:** büyük düğmeler ve tek elle kullanım, internet zayıfken de açılması, karanlık ve güneş temaları, telefona uygulama gibi eklenmesi, rol bazlı yetki (personel parayı görmez).

- **8.** **Güven ve veri güvenliği:** verileriniz yalnız işletmenizin kullanıcılarına açıktır; şifreli bağlantı; düzenli yedek; abonelik bitse de veriler silinmez; istediğiniz an Excel'e aktarılır; KVKK'ya uygun aydınlatma. Yalnız gerçekte yapılanlar yazılır.

- **9.** **Paketler özeti:** fiyatlar belirlenene kadar "Deneme sürümü – şu an ücretsiz" kartı ve "Bütün özellikler bütün paketlerde; fark hayvan ve kullanıcı sayısı" cümlesi; "Paketlere bak" bağlantısı (42.5).

- **10.** **Gerçek çiftlikten:** Agrovia'nın Nevşehir'de gerçek bir süt işletmesinin ihtiyacından doğduğunu anlatan kısa hikâye ve (izinle) gerçek çiftlik fotoğrafı. Uydurma müşteri yorumu, sahte kullanıcı sayısı veya yıldız puanı kullanılmaz; gerçek yorumlar izinle ve ad-soyad/çiftlik adıyla, sonradan eklenir.

- **11.** **Sık sorulan 5 soru** (tamamı /sss'de) ve **son çağrı:** "60 gün ücretsiz deneyin – kart bilgisi gerekmez" + "Ücretsiz dene".

- **12.** **Alt bilgi:** logo ve slogan; sayfa bağlantıları; iletişim (destek e-postası, varsa iş WhatsApp'ı); KVKK, Kullanım Koşulları, Çerez ve gizlilik; "Bakanlık veya e-Devlet ile resmî bir bağı yoktur" notu; © yıl Agrovia.

## 42.5 Paketler sayfası

- **Şimdiki dönem (fiyatlar belirlenmeden):** "Agrovia şu an deneme sürümündedir; bütün özellikler ücretsizdir. Ücretli paketlere geçildiğinde en az 30 gün önce haber verilir ve kayıtlarınız korunur." Paket kartları hayvan ve kullanıcı sınırlarıyla gösterilir; fiyat yerine "Fiyat yakında" yazar.

- **Fiyatlı dönem:** Aylık / Yıllık seçici (yıllıkta "2 ay hediye"); her kartta paket adı, hayvan ve kullanıcı sınırı, fiyat (KDV dahil/hariç açıkça), "Size uygunsa" ipucu; en çok seçilecek paket hafifçe vurgulanır. Altta bütün paketlerde ortak özellik listesi ve "Kooperatif ve birlikler için toplu teklif" kutusu (iletişim formu veya e-posta).

- **Hesaplayıcı:** "Kaç hayvanınız var?" kutusu; girilen sayıya uygun paketi işaretler (uygulamadaki onerilenPaket kuralıyla aynı).

- **Tek kaynak:** paket adları, sınırlar ve fiyatlar uygulamadaki plans tablosundan gelir (Bölüm 2.3). İlk sürümde site derlenirken sabit bir dosyadan okunur; fiyatlar girildiğinde plans tablosunda satıştaki paketlerin anonim (giriş yapmadan) okunabilmesi için yeni, tekrar çalıştırılabilir bir veritabanı dosyası eklenir ve site değerleri oradan alır.

- **Paketler sayfası SSS:** Deneme bitince ne olur? (salt okunur, veri silinmez) • Paket değiştirebilir miyim? • Hayvan sayısına buzağılar dahil mi? (işletme sahibinin kararına göre yazılır) • Nasıl öderim? (şimdilik havale/EFT; sonra kart) • Fatura alır mıyım? • İptal edersem ne olur?

> **Sürüm 5.31 – canlıda (28 Aralık 2026; 90. ve 91. veritabanı dosyaları aynı gün çalıştırıldı):** **Paketler sayfası yenilendi.** Aylık / yıllık seçici, dört çiftlik paketi, Agrovia AI bölümü ("Yakında") ve kooperatif paketleri; "Kooperatif hesabı aç" uygulamadaki kayda, "Örnek kooperatifi gez" örnek panele gider. Fiyatlar site/src/fiyat.ts dosyasındadır. Ana sayfadaki paket örneği aynı sınırları kullanır. Kooperatifler sayfası ve SSS, kooperatifin hesabını kendisinin açtığını yazar. Sitede yer almayacaklar: lansman sonrası fiyat, "12 ay değişmez" sözü, üstü çizili fiyat.

## 42.6 Diğer sayfalar

> **Sürüm 5.27 – canlıda (26 Aralık 2026; veritabanı değişikliği yok):** **Özellikler:** "Agrovia AI (yakında)" menüye eklendi ve bölüm yukarı alındı; herkese açılmadan "Yakında" etiketi kalkmaz, paketlerde sayılmaz. Basit görünüm ekran resmiyle üst sıraya geldi. **Kooperatifler:** Excel'den üye ve bakiye yükleme ile müstahsil dökümü eklendi (9 özellik); dökümde "müstahsil makbuzunun yerine geçmez" yazar. **Sık sorulanlar:** büyükler için basit görünüm, çalışanın unuttuğu şifre, eski borçların yüklenmesi. Sahibin kendi şifresini e-postayla yenilemesi, dış kullanıcılara e-posta gönderimi kurulana kadar siteye yazılmaz. Ana sayfa değişmedi. **İletişim adresi:** işletme sahibinin kararıyla site ve KVKK metninde destek@agrovia.com.tr oldu (KVKK metni sürüm 1.3). Bu, Sürüm 4.55'teki "kurulana kadar değiştirilmez" kararının yerine geçer. Bu adrese gelen posta için alan adında posta kaydı (MX) henüz yok; yayından önce veya yayınla birlikte kurulmalı.

- **Özellik sayfaları (şablon):** başlık ve tek cümle fayda → 2–3 ekran görüntüsü → "Neler yapabilirsiniz" maddeleri → "Nasıl hesaplanır" kısa açıklaması (ör. kooperatif bakiyesi formülü, 283 günlük gebelik, 60 gün kuru dönem) → ilgili rehber yazıları → son çağrı. Sayfa yalnız uygulamada gerçekten çalışan özellikleri anlatır; planlananlar "Yakında" etiketiyle ayrı yazılır.

- **Rehber:** bilgi bankası yazıları (src/lib/bilgi.ts; kızgınlık belirtileri, kuruya çıkarma, buzağı bakımı vb.) her biri ayrı sayfa olarak yayınlanır; sonunda "Bunu Agrovia'da nasıl takip edersiniz" bağlantısı. Uygulamadaki "Genel bilgidir; veteriner muayenesinin yerini tutmaz" uyarısı aynen korunur. Bu yazılar Google'dan ziyaretçi getirecek ana kaynaktır.

- **SSS:** gruplar hâlinde (Başlarken, Kayıt ve veriler, Güvenlik ve KVKK, Paketler ve ödeme, Telefon ve internet). Örnek sorular: Bilgisayar gerekir mi? İnternet olmadan çalışır mı? Personelim parayı görür mü? Verilerimi başkası görebilir mi? e-Devlet şifremi istiyor musunuz? (Hayır, asla.) Excel'deki kayıtlarımı aktarabilir miyim? Telefona nasıl yüklerim?

- **Sürüm 3.93:** "Ahır için tasarlandı" bölümündeki "Zayıf internette de açılır" maddesi "Az internetle çalışır" olarak (ekranlar az veri harcar, fotoğraflar küçültülerek gönderilir, bağlantı koparsa üstte "Çevrimdışı" yazar), SSS'teki "İnternet olmadan çalışır mı?" cevabı da "Şimdilik açılış ve kayıt için internet gerekir … İnternetsiz açılış ve kayıt sıradaki sürümlerde gelecek" olarak düzeltildi. İnternetsiz açılış yapılınca (Bölüm 23.10 A) bu metinler yeniden güncellenir. "Önce denemeden bakabilir miyim?" cevabına kooperatif örneği ve "örnekte yaptıklarınız hiçbir yere gönderilmez" cümlesi eklendi.

- **Hakkımızda:** Agrovia'nın neden ve kim tarafından yapıldığı; çiftçinin ihtiyacından doğduğu; ilkeleri (sade Türkçe, verilerin sahibi kullanıcıdır, veriler satılmaz, reklam yoktur). Metni işletme sahibi onaylar.

- **İletişim:** destek e-postası (destek@agrovia.com.tr, kurulduğunda), varsa iş WhatsApp hattı ("WhatsApp'tan yazın" düğmesi), yanıt süresi beklentisi, veri sorumlusu bilgileri. İlk sürümde form yoktur (e-posta ve WhatsApp bağlantısı yeterli). İkinci sürümde iletişim/teklif formu: ad, telefon veya e-posta, hayvan sayısı, mesaj, KVKK bilgilendirme onayı; kayıt Supabase'te ayrı bir tabloya, robot koruması (ör. Cloudflare Turnstile) ve hız sınırıyla yazılır; gizli anahtar istemciye konmaz.

- **Yasal sayfalar:** /kvkk ve /kosullar metinleri src/lib/yasal.ts'den üretilir (uygulamadakiyle aynı sürüm ve tarih). /gizlilik: sitenin hangi çerezleri kullandığı (ilk sürümde yalnız zorunlu olanlar, takip çerezi yok). Kartla ödemeye geçmeden mesafeli satış sözleşmesi, ön bilgilendirme formu ve iptal/iade koşulları eklenir; metinler hukukçuya kontrol ettirilir.

## 42.7 Metin dili ve içerik kuralları

- Sade Türkçe, "siz" diliyle, kısa cümleler; çiftçinin kullandığı kelimeler (sağmal, kuruya çıkarma, tohumlama, karne, kesinti). Yabancı terim yok ("dashboard" değil "ana panel", "SaaS" değil "abonelikli hizmet").

- Abartı ve doğrulanamayan iddia yok: "Türkiye'nin 1 numarası", "binlerce çiftlik", uydurma yorum, sahte sayaç kullanılmaz. Rakam verilirse kaynağı gerçektir.

- Yalnız çalışan özellik "var" diye yazılır; planlananlar "Yakında" etiketiyle ve tarih verilmeden yazılır (ör. mobil uygulama, tasma/sensör, otomatik ödeme).

- **Resmî kurum adları:** e-Devlet, TÜRKVET ve Bakanlık logoları kullanılmaz; "e-Devlet'teki küpe bilgileriyle" gibi tanımlayıcı ifade kullanılır ve resmî bir bağ olmadığı belirtilir. e-Devlet şifresinin hiçbir zaman istenmediği açıkça yazılır.

- Her sayfanın başlığı en çok 60, açıklaması en çok 155 karakterdir; ilk paragraf sayfanın ne anlattığını söyler.

## 42.8 Görsel tasarım

- **Marka:** uygulamayla aynı logo, amblem ve renkler (lacivert \#0B3A4A ve yeşil tonları; Bölüm 4.2 ve 31.1 belirteçleri). Site uygulamanın "vitrin" hâlidir: aynı köşe yuvarlaklıkları, ikon dili (Bölüm 31.2) ve yazı tipi; daha bol boşluk ve daha büyük başlıklar.

- **Tema:** yalnız açık (gündüz) tema; telefonun karanlık modu açık olsa da site koyuya geçmez (işletme sahibinin kararı, 8 Aralık 2026; Sürüm 3.66). Tema seçici yoktur. Uygulamanın kendi temaları (gece, güneş vb.) değişmedi.

- **Yazı:** sistem yazı tipi veya Inter (sitenin içinde barındırılır, dış yazı tipi sunucusuna istek gitmez). Gövde 17–18 px, başlıklar telefonda 28–36 px, masaüstünde 40–56 px.

- **Yerleşim:** telefona göre tasarlanır (360 px genişlikten başlayarak), sonra tablet ve masaüstüne genişler; masaüstünde içerik en çok 1200 px genişliğindedir. Yatay kaydırma yoktur. Düğmeler en az 48 px yüksekliğindedir.

- **Görseller:** gerçek çiftlik fotoğrafları (işletme sahibinden, izinli; insan yüzü varsa kişinin izniyle) tercih edilir; yapay zekâ ile üretilmiş "gerçek gibi" çiftlik fotoğrafı kullanılmaz. Uygulama ekranları telefon çerçevesi içinde, örnek verilerle, açık ve koyu tema için ayrı alınır. Simgeler uygulamanın SVG ikonlarıdır.

- **Hareket:** hafif (sayfaya girerken yumuşak beliriş); telefonun "hareketi azalt" ayarı açıksa hiç hareket yoktur. Otomatik oynayan video, açılır pencere (pop-up) ve sohbet balonu yoktur.

## 42.9 Hız, erişilebilirlik ve uyumluluk

- **Hız hedefleri:** ana sayfa ilk yüklemede toplam 500 KB'ı geçmez (görseller dahil, ekranın altı tembel yüklenir); en büyük içerik 2,5 s içinde (yavaş 4G), etkileşim gecikmesi 200 ms altında, kayma (CLS) 0,1 altında. Görseller AVIF/WebP, ekran boyuna göre birden çok ölçüde (srcset), genişlik ve yükseklik belirtilmiş.

- **Erişilebilirlik:** WCAG 2.2 AA – metin kontrastı en az 4,5:1, her görselde açıklayıcı alt metin, klavyeyle gezinme ve görünür odak çerçevesi, başlık sırası (tek H1), bağlantı metinleri anlamlı ("buraya tıklayın" yok), ekran okuyucuyla menü ve SSS açılabilir.

- **Tarayıcılar:** Android Chrome, Samsung Internet, iPhone Safari (son iki ana sürüm), masaüstü Chrome, Edge, Firefox, Safari. Eski Android telefonlarda (Android 8+) okunur kalır.

## 42.10 Arama motorları (SEO) ve paylaşım

- Her sayfada benzersiz başlık ve açıklama, kanonik adres (https://www.agrovia.com.tr/…), Türkçe dil etiketi (lang="tr").

- **Paylaşım görselleri:** WhatsApp, Facebook ve X'te paylaşıldığında görünen 1200×630 görsel ve açıklama (Open Graph); her ana sayfa için ayrı.

- **Yapılandırılmış veri:** Organization (ad, logo, iletişim), SoftwareApplication (uygulama türü, işletim sistemi: web; fiyat bilgisi fiyatlar belirlenince), FAQPage (SSS), Article (rehber yazıları), BreadcrumbList.

- sitemap.xml ve robots.txt otomatik üretilir; app.agrovia.com.tr arama motorlarına kapalıdır. Google Search Console'a site eklenir (doğrulama kaydı Vercel DNS'e TXT olarak eklenir) ve site haritası gönderilir.

- **Hedef aramalar (öneri):** çiftlik yönetim programı, süt takip programı, hayvan takip uygulaması, sürü yönetim programı, inek kızgınlık takibi, gebelik hesaplama inek, kooperatif süt hesabı, buzağı takip, yem maliyeti hesaplama. Her biri bir özellik sayfası veya rehber yazısıyla karşılanır.

## 42.11 Ölçüm, çerezler ve KVKK

- İlk sürümde çerez kullanmayan, kişiyi tanımlamayan ziyaret ölçümü (ör. Vercel Web Analytics) kullanılır; bu yüzden çerez onay penceresi gerekmez. Google Analytics veya reklam pikseli eklenirse önce açık rıza alan çerez penceresi ve /gizlilik güncellemesi yapılır.

- Ölçülen olaylar: "Ücretsiz dene" ve "Giriş yap" dokunuşları (hangi bölümden), paketler sayfasının görülmesi, WhatsApp/e-posta bağlantısına dokunma. "Ücretsiz dene" bağlantısı uygulamaya kaynak bilgisiyle gider (ör. /kayit?kaynak=site-hero) ki kayıtların hangi bölümden geldiği görülsün; kişisel veri bu bilgiye eklenmez.

- Aydınlatma metnine sitenin ziyaret ölçümü ve (ikinci sürümde) iletişim formu verileri eklenir.

## 42.12 Güvenlik

- Yalnız HTTPS; HSTS; içerik güvenlik politikası (CSP: yalnız kendi alan adı ve ölçüm servisi), X-Content-Type-Options, Referrer-Policy, Permissions-Policy; sitenin başka sitelerde çerçeve içinde açılması engellenir.

- Sitede hiçbir gizli anahtar bulunmaz; site Supabase'e bağlanırsa yalnız yayınlanabilir anahtarla ve yalnız herkese açık veriyi (satıştaki paketler) okur. İletişim formu yazma işlemi sunucu tarafında, robot koruması ve hız sınırıyla yapılır.

- /.well-known/security.txt ile güvenlik bildirimi adresi yayınlanır.

## 42.13 Uygulamada yapılacak küçük değişiklikler

- Giriş ve kayıt ekranlarına "Agrovia nedir? Tanıtım sayfası" bağlantısı (www.agrovia.com.tr).

- Abonelik sayfasında "Paketleri karşılaştır" bağlantısı sitenin /paketler sayfasına; yasal bağlantılar isteğe göre sitedeki sayfalara.

- Kayıt ekranı kaynak bilgisini (kaynak=…) kayıt meta verisine yazar (yalnız istatistik için).

- Uygulamaya noindex başlığı; e-posta şablonlarındaki adresler app.agrovia.com.tr; destek e-posta adresi src/lib/yasal.ts'de destek@agrovia.com.tr olarak güncellenir (adres çalışır hâle gelince).

## 42.14 Yayın adımları (kim ne yapar)

- **1.** **Alan adının yayılması** (işletme sahibi bekler): Vercel › Domains'te www.agrovia.com.tr ve agrovia.com.tr "Valid Configuration" görünür.

- **2.** **Sitenin hazırlanması** (geliştirici): site/ klasörü, sayfalar, testler; önizleme adresinde işletme sahibine gösterilir, metin ve fotoğraflar onaylanır.

- **3.** **İkinci Vercel projesi** (işletme sahibi, adım adım tarif edilir): Add New › Project › aynı depo › Root Directory: site › Deploy.

- **4.** **Alan adlarının dağıtılması** (işletme sahibi; trafiğin az olduğu bir saatte, 10 dakikalık iş): uygulama projesinden www ve kök alan adı kaldırılıp app.agrovia.com.tr eklenir; site projesine www.agrovia.com.tr ve agrovia.com.tr eklenir.

- **5.** **Supabase** (işletme sahibi): Authentication › URL Configuration'da Site URL https://app.agrovia.com.tr; Redirect URLs'e https://app.agrovia.com.tr/**, https://www.agrovia.com.tr/** ve mevcut vercel.app adresi.

- **6.** **E-posta:** destek@agrovia.com.tr kurulur (yönlendirme veya e-posta kutusu; MX, SPF, DKIM kayıtları Vercel DNS'e); Supabase e-postaları alan adına bağlı göndericiyle gönderilir (Bölüm 39.2).

- **7.** **Search Console** doğrulaması ve site haritasının gönderilmesi.

- **8.** **Kontrol:** 42.15'teki kabul ölçütleri canlı adreste denenir.

## 42.15 Kabul ölçütleri ve testler

- www.agrovia.com.tr tanıtım sitesini, agrovia.com.tr de www'yu açar; app.agrovia.com.tr ve ciftlik-eta.vercel.app uygulamayı açar ve giriş yapılır.

- Hesap açma düğmeleri ("Hesap aç", "Ücretsiz dene") app.agrovia.com.tr/hosgeldiniz'e (24 Aralık 2026, işletme sahibinin isteği; önceden /kayit), "Giriş yap" app.agrovia.com.tr/giris'e gider; eski www.agrovia.com.tr/giris, /kayit, /sifre-belirle gibi adresler (sorgu kısmıyla birlikte) uygulamaya yönlenir; kayıt onay ve şifre sıfırlama e-postalarındaki bağlantılar çalışır.

- Bütün sayfalar 360 px genişlikte yatay kaydırmasız okunur; menü, SSS ve paket seçici klavyeyle ve ekran okuyucuyla çalışır; JavaScript kapalıyken içerik okunur.

- Lighthouse (mobil) dört puanı da en az 95; kırık bağlantı yok; her sayfanın başlığı, açıklaması ve paylaşım görseli var; sitemap.xml ve robots.txt doğru; app adresi noindex.

- KVKK ve koşullar metni uygulamadakiyle aynı sürüm ve tarihi gösterir; sitede uydurma yorum veya doğrulanamayan sayı yoktur; e-Devlet/Bakanlık logosu yoktur.

- Otomatik testler: sayfaların derlenmesi, bağlantı denetimi, yönlendirme kuralları, tarayıcı testi (Playwright: ana akışlar, telefon ve masaüstü genişliği, telefon gece modundayken de açık renk denetimi).

## 42.16 Aşamalar

- **Site 1 (ilk yayın):** ana sayfa, özellikler genel bakış, paketler (deneme sürümü metniyle), SSS, hakkımızda, iletişim (e-posta/WhatsApp), KVKK, koşullar, gizlilik, 404; adres ayrıştırması ve yönlendirmeler; SEO temel ayarları; çerezsiz ölçüm.

- **Site 2:** özellik ayrıntı sayfaları, rehber (bilgi bankası yazıları), iletişim ve kooperatif teklif formu, gerçek kullanıcı yorumları (izinle), kısa tanıtım videosu (sessiz, altyazılı, kendiliğinden oynamayan).

- **Site 3 (ticarileşme):** fiyatlı paketler ve plans tablosundan canlı fiyat, mesafeli satış/ön bilgilendirme/iade sayfaları, kartla ödeme akışı (Bölüm 2.3 Faz 2), Google Play ve App Store düğmeleri (Bölüm 37), ileride İngilizce sürüm.

## 42.17 İşletme sahibinden beklenen kararlar ve malzemeler

- Ana başlık (42.4'teki önerilerden biri veya kendi cümlesi) ve öne çıkacak altı özellik.

- Gerçek çiftlik fotoğrafları (5–10 adet; ahır, hayvanlar, sağım, telefonda kullanım) ve kullanım izni; fotoğrafta görünen kişilerin izni.

- Hakkımızda hikâyesinin onayı; sitede görünecek ad (ör. "Adem Karaketir – kurucu") isteniyor mu.

- İletişim: destek e-postasının kurulma biçimi; iş için ayrı bir WhatsApp hattı olup olmayacağı (kişisel numara önerilmez); sosyal medya hesapları (varsa).

- Paketler: bu sayfada şimdilik "deneme sürümü" mü yazacağı, sonra fiyatlar ve şirket/fatura durumu (Bölüm 2.3).

# SÜRÜM 5.38 KAPSAM KORUMA KURALI

Sürüm 5.38, Sürüm 3.3 + Sürüm 3.4 eki + Sürüm 3.5–5.38 düzeltme ve tamamlamalarının bütünüdür. Bu dosya bir özet veya sadeleştirilmiş yeniden yazım değildir. Geliştirme aracı belgeyi kısaltamaz; aynı konudaki maddeleri birleştirirken hiçbir benzersiz gereksinimi, alanı, test senaryosunu veya iş kuralını kaybedemez. Herhangi bir gereksinimin uygulanamayacağını düşünüyorsa kaldırmak yerine gerekçesini, etkisini ve alternatifini raporlayıp işletme sahibinin onayını istemelidir.

# 43. KOOPERATİF PANELİ (KOOPERATİF HESABI)

**İlgili bölümler:** 2.2, 9, 10, 13, 35 (bkz. Konu haritası).

İşletme sahibinin fikri (11 Aralık 2026): Agrovia kooperatiflere de satılsın; kooperatif kullanırsa üyelerine (çiftçilere) hızla yayılır. Bu bölüm kooperatif tarafının gereksinimlerini tanımlar. Ödeme ve paket kararları en sona bırakıldı (Bölüm 2.3, 41.3 madde 8).

## 43.1 Giriş ve hesaplar

- **Giriş ekranı aynıdır.** Kooperatife tanımlı (onaylı) e-postayla giren kişiye çiftlik uygulaması yerine doğrudan kooperatif paneli açılır; çiftlik kurulum sihirbazı gösterilmez.

- Kooperatifi **platform yöneticisi** açar (Yönetim \> Kooperatifler): ad, il, ilçe ve yöneticinin e-postası. Yönetici aynı e-postayla "Hesap oluşturun" ile hesap açar ve e-postasını onaylar. E-postası onaylanmamış hesap kooperatife giremez (başkası kooperatifin e-postasıyla hesap açıp panele giremesin).

- Yönetici e-postası değiştirilirse eski e-posta artık giremez; kooperatif kapatılırsa (pasif) panel açılmaz, kayıtlar silinmez.

- Kooperatif yetkilisi aynı zamanda çiftçiyse panelin üstündeki "Çiftlik uygulamasına geç" ile çiftliğine, Diğer \> Kooperatif paneli ile geri döner.

- **Çalışan hesapları (Sürüm 3.91):** kooperatif yöneticisi Çalışanlar sekmesinden yönetici veya süt toplayıcı hesabı açar; çalışan, çiftlik personeli gibi kullanıcı adı ve şifreyle girer (e-posta gerekmez). Süt toplayıcı yalnız kendisine atanan üyeleri görür; pasifleştirilen çalışan giremez (Bölüm 43.5.10).

> **Sürüm 5.31 – canlıda (28 Aralık 2026; 90. ve 91. veritabanı dosyaları aynı gün çalıştırıldı):** **Kooperatif hesabını kendisi açar, işlemlerden önce onay alır** (işletme sahibinin kararı, 28 Aralık 2026). **Değişti (3.75 ve 5.0):** kooperatifi yalnız platform yöneticisi açar kuralı kalktı; yönetici isterse yine açabilir ve o kooperatif onaylı doğar.

- **Kayıt:** /kayit?tur=kooperatif veya kurulumda "Kooperatif yönetiyorum"; kooperatifin adı, il, ilçe ve ad soyad yazılınca panel hemen açılır. E-postası onaylanmamış hesap kooperatif açamaz; hesap başka kooperatife bağlıysa açılmaz.

- **Onaydan önce açık:** paneli gezmek, üye listesi, süt ve yem fiyatları, mesai ve toplama düzeni. **Onaydan önce kapalı:** süt alımı, yem satışı, cari ve ödeme, depo, sefer, çiftçi hesabı bağlama, çalışan hesabı ve sütçü daveti. Kilit veritabanındadır.

- **Onay isteği:** ana yönetici panelin üstündeki şeritten yalnız kooperatifin 10 haneli vergi numarasını (denetim hanesi kontrol edilir; T.C. kimlik numarası kabul edilmez), adını ve telefonunu yazar. Platform yöneticisine telefon bildirimi gider (telefonunda Agrovia bildirimleri açıksa) ve yönetim sitesinin ana sayfasında "N kooperatif onayınızı bekliyor" yazar.

- **Karar:** Yönetim › Kooperatifler’de bekleyen en üsttedir; onaylanır ya da neden yazılarak düzeltme istenir. Aynı vergi numarasını yazan ikinci kooperatifte uyarı çıkar, onaylı bir kooperatifin numarası ikinci kez onaylanmaz. Numaranın kime ait olduğu kendiliğinden doğrulanmaz; vergi levhasıyla bakılır. Sonuç kooperatife bildirilir.

- **Bağlı iş:** dışarıdan kooperatifin onay e-postası alabilmesi için e-posta servisi (Resend) kurulmalıdır.

## 43.2 Kooperatif paneli (1. aşama)

> **Sürüm 5.29 – canlıda (26 Aralık 2026; veritabanı değişikliği yok):** **Süt alımı, yönetici ve sütçü:** yazılan litre üyenin önceki en çok 7 kaydının (21 gün) ortancasının iki katından çok ya da yarısından azsa ve fark en az 20 L ise kaydetmeden önce sorulur; hiç kaydı olmayan üyede sınır 1.000 L'dir. "Evet, doğru" ile kaydedilir, engellenmez. Sabah ve akşam ayrı karşılaştırılır; internet yokken de sorulur. **Para:** üyenin alacağından çok ödeme, borcundan çok tahsilat önce sorulur. Avans alacağı 50.000 ₺'den çok aşarsa, borcu olmayan üyeden tahsilat 50.000 ₺'yi geçerse sorulur (olağan avans ve elden yem ödemesi sorulmaz). Onaylanan tutar aynı formda ikinci kez sorulmaz. Çiftçinin kendi Finans kaydında da benzer kural vardır; toplu kesintide sorulmaz. **Özet:** "N üyenin sütü girilmedi" satırı Süt alımı'nı yalnız eksik üyelerle açar (eksik=1); hepsi girilince "Sütü girilmeyen üye kalmadı" yazar.
>
> **Sürüm 5.28 – canlıda (26 Aralık 2026; veritabanı değişikliği yok):** **Özet, yönetici:** en üstte "Bekleyen N iş": ayın süt fiyatı girilmedi, açık itirazlar, sütü girilmeyen üyeler, götürülecek yem. Satır ilgili sayfayı açar; itiraz satırı "Kayıt doğru" ve "Kaydı düzelt" düğmelerini orada açar. İş kalmayınca "Bugün bekleyen iş yok" yazar; yem listesi okunamazsa bunu söylemez. Altında dün ve bu ay toplanan süt, üyelere ödenecek ve üyelerin borcu (Cari hesaplar ile aynı hesap; cari açılmamışsa eski iki kutu kalır). Rota haritası "Rotaları haritada göster" ile açılır. Süt toplayıcının Özet'i değişmedi.
>
> **Sürüm 5.27 – canlıda (26 Aralık 2026; veritabanı değişikliği yok):** **Üye ve bakiye yükleme:** Excel yüklemesi zaten vardı, bulunması zor olduğu için öne çıkarıldı. Üyeler'deki düğmenin adı "Üye ve bakiye yükle" oldu. Üyesi olmayan kooperatifte Özet ve Üyeler sayfaları bu düğmeyi gösterir. Finans'ta "Eski borç ve alacakları Excel'den yükle" bağlantısı vardır; /kooperatif/uyeler?yukle=1 pencereyi doğrudan açar. **Onay listesi:** kaydetmeden önce her üyenin adı, borcu veya alacağı ve sütü tek tek listelenir; yeni üye "yeni", daha önce yazılmış bakiye ve süt "zaten kayıtlı" diye görünür. Yönetici onaylamadan hiçbir şey yazılmaz.

- **Özet:** bu ay toplanan süt (geçen ayın aynı dönemine göre %), dün toplanan (önceki güne göre %), bugün kaç üyenin sütü girildi (dokununca Süt alımı), üye sayısı ve Agrovia'da bağlı üye sayısı; son 30 günün günlük süt grafiği; bu ay en çok süt veren 5 üye.

- **Süt alımı:** defter gibi günlük çizelge. Tarih seçilir, her üyenin yanına kilo yazılır (soluk sayı önceki günün kilosu), Enter alttaki üyeye geçer, tek "Kaydet". Değişen satır renklenir; altta toplam kg ve "girilen / toplam üye". Kutu boşaltılıp kaydedilirse o günün kaydı silinir. Ad, üye no veya köyle arama.

- **Üyeler:** üye no, ad soyad, telefon, köy/mahalle, bu ayki süt; üye ekle/düzenle, ayrılan üyeyi pasif yapma (geçmiş kalır); **Excel ile yükle** (Sürüm 4.11, aşağıdaki kutu) ve listeyi yapıştırarak ekle: Excel'deki liste kopyalanıp yapıştırılır veya CSV dosyası seçilir (başlık satırı tanınır; kayıtlı üye no atlanır, eksik satırlar bildirilir). Üye ayrıntısında son 14 günün sütü ve **davet kodu** (ör. K7M-4PX).

> **Sürüm 4.11 – uygulamada yapılan (canlı sitede çalışıyor):** **Kooperatifin Excel ile açılışı – üyeler, devreden hesap ve ayın sütü** (14 Aralık 2026; işletme sahibinin isteği: "kooperatif müşterilerin geçmiş verilerini yüklemek ister… taslak olsun orayı doldurup yüklesin", karar: "genel bilgiler ve devreden hesap olarak girdi yapsın, girdi yaptığın tarihten itibaren devam etsin her şey", "ay 12'sinde yüklerse 1. günden itibaren sütleri de eklesin… sütü toplam kg olarak girsin", "olabilecek hataların hepsini belirle, yüklediğimde uyarı versin"). Eski kayıtlar tek tek girilmez. Üyeler › **Excel ile yükle**: (1) **Şablonu indir** – .xlsx dosyası, 3 sayfa: "Nasıl doldurulur", "Üyeler" (Üye no, Ad soyad, Telefon, Köy, Borcu (TL), Alacağı (TL), Bu ayın sütü (kg), Not; sistemdeki aktif üyeler hazır yazılı, aynı isimde birden çok üye varsa Not sütununda numaralarıyla uyarı), "Depodaki yem" (Yem, Birim, Depodaki miktar; isteğe bağlı). (2) Doldurulan dosya seçilir (.xlsx veya .csv; eski .xls, şifreli, bozuk veya Word dosyası açık bir cümleyle reddedilir). (3) Uygulama kaydetmeden önce her satırı denetler. **Kurallar:** üyeler **üye no** ile tanınır, isim yalnız kontrol içindir (büyük/küçük harf, Türkçe harf farkı ve fazla boşluk önemsiz; veritabanında da aynı karşılaştırma). Devreden bakiye **bu ayın 1'i** tarihli "açılış" cari kaydı olarak yazılır (borç eksi, alacak artı), cari başlangıcı ayın 1'i olur. Ayın 1'inden düne kadarki süt **üye başına toplam kg** olarak ayrı bir tabloda (kooperatif_sut_devir) tutulur: günlük süt çizelgesine, grafiklere ve çiftçinin karnesine yazılmaz; aylık hesaba, ödeme listesine ve özetteki "bu ay" toplamına eklenir (aylık hesapta yıldızla ve açıklamayla; gün ve ortalama yalnız günlük kayıttan). Yönetici üye kartında "Düzelt" ile değiştirir veya 0 yazıp siler. Depodaki yem miktarı **sayım** olarak yazılır. Hepsi tek işlemde yazılır: bir hata olursa hiçbir şey kaydedilmez. Aynı dosya ikinci kez yüklenirse üyeler, bakiyeler ve süt çoğalmaz (zaten girilmiş olan atlanır). Hesabı daha önce başlamış ve eski kayıtları olan kooperatif devreden bakiye ve süt yükleyemez, yalnız üyeleri yükler. **Kırmızı hatalar (düzeltmeden yüklenmez, satır numarasıyla):** Üyeler sayfası veya Üye no / Ad soyad sütunu yok; 5.000'den fazla satır; dosyada yüklenecek bilgi yok; üye no boş veya 20 karakterden uzun; ad soyad boş, çok kısa veya 80 karakterden uzun; telefon 20, köy 60 karakterden uzun; tutar sayı değil, eksi yazılmış veya çok büyük; aynı satırda hem borç hem alacak; süt sayı değil veya eksi; aynı üye no dosyada farklı bilgilerle birden çok kez; üye no sistemde başka isimle kayıtlı; bugün ayın 1'i iken süt yazılmış; ayın sütü uygulamadaki günlük kayıtla çakışıyor (iki kez sayılır); 38. veritabanı dosyası yokken bakiye/süt; kooperatifin hesabı daha önce başlamış; depodaki yem listede yok, iki kez yazılmış, miktarı sayı değil veya eksi. **Sarı uyarılar (her biri "Kontrol ettim, doğru" ile onaylanmadan yüklenmez):** aynı isim ve aynı telefonla iki numara (aynı kişi iki kez yazılmış olabilir); aynı isimde birden çok üye (adaşlar – numaralarıyla ayrılır, köy yazılması önerilir); 1.000.000 TL ve üzeri bakiye; günde ortalama 1.000 kg'dan fazla süt; kooperatiften ayrılmış üyeye bakiye/süt; uygulamada geçmiş aylara ait süt kaydı var (hesap ayın 1'inde başlar). Onay istemeyen uyarı: bakiyesi zaten farklı tutarla girilmiş üye (sistemdeki değişmez). **Bilgiler:** aynı satır iki kez (bir kez alınır), aynı telefon farklı kişilerde, telefon eksik/fazla haneli, bakiyesi veya ayın sütü zaten girilmiş üyeler, sistemde olup dosyada olmayan üyeler (değiştirilmez, silinmez), depo sayımı. Sistemdekinden farklı telefon ve köy listelenir; "Telefon ve köyü dosyadakiyle güncelle" seçilmezse sistemdeki kalır. Excel'in sayıya çevirdiği üye no ve baştaki 0'ı düşen telefon düzeltilir; tutarlar 1.250,50 / 1,250.50 / ₺ / TL yazımlarıyla okunur. Eski "listeyi yapıştırarak ekle" yolu da duruyor. **Veritabanı:** 47. dosya 20270115000001_kooperatif_acilis.sql (kooperatif_sut_devir tablosu, koop_acilis_yukle, koop_sut_devir_degistir, koop_finans devir sütünü sayar). Dosya çalıştırılmadan ekran dosya adını söyler; şablon yine indirilebilir. Deneme modunda aynı kurallar tarayıcıda uygulanır. Testler: src/domain/koopAcilis.test.ts (14), src/lib/xlsxOku.test.ts (4), kooperatif.test.ts'e devir testleri (2), supabase/tests/kooperatif_17_testleri.sql (9), tests/e2e/koopacilis.js (9; deneme modu ve sahte Supabase).

- Deneme sitesinde giriş ekranındaki "Kooperatif panelini incele (örnek)" ile örnek kooperatif (14 üye, 75 günlük süt) açılır.

> **Sürüm 4.17 – uygulamada yapılan (canlı sitede çalışıyor):** **Süt kalitesi ve kalite primi** (14 Aralık 2026; rakip/pazar raporunun 5. maddesi). Kooperatif panelinde Finans › **Süt kalitesi** (yalnız yönetici; süt toplayıcı adresi açınca özete döner). (1) **Tahlil gir:** tarih seçilir (ileri tarih yok, en çok bir yıl geri), aktif üyeler tabloda; her üye için yağ (%), protein (%), somatik hücre (SHS, bin/ml) ve bakteri (bin kob/ml) yazılır, bilinmeyen boş kalır; o tarihte kayıtlı tahlil kutulara gelir, tamamen boşaltılan satır silinir. Olmayacak değer (yağ %15 ve üstü gibi) kaydedilmez. (2) **Aylık tablo:** seçilen ayda tahlili olan üyeler; ay içinde birden çok tahlil varsa ortalaması ("2 tahlil ort."). SHS ve bakteri yeşil (prim alan) / kırmızı (kesinti sınırının üstü). Excel'e indirilebilir. (3) **Prim kuralları** (kooperatif kendi sözleşmesindeki rakamları yazar; kutulardaki ilk değerler yalnız örnek): yağ ve protein için referans (3,6 / 3,2) ve her tam 0,1 puan için ₺/kg (üstü +, altı −); SHS ve bakteri için "bu ve altı prim" sınırı ve tutarı, "bunun üstü kesinti" sınırı ve tutarı (arası 0). Kesinti sınırı iyi sınırından küçük yazılamaz. (4) **Prim tutarı** = ₺/kg × üyenin o ayki sütü (Aylık hesaptaki kilo), kuruşa yuvarlanır. **Primleri cariye işle:** onay sorulur, her üyeye "Kalite primi – \<Ay Yıl\>" açıklamalı **düzeltme** satırı yazılır (prim artı, kesinti eksi; mevcut koop_cari_ekle; tarih ay sonu, bu ay için bugün). Aynı açıklamayla iptal edilmemiş satırı olan üyeye ikinci kez işlenmez; iptal edilirse yeniden işlenebilir. Aylık hesap ve ödeme listesinin süt bedeli formülü değişmedi; prim cari üzerinden ödeme listesine yansır. (5) **Çiftçi:** kooperatife bağlıysa Süt sayfasında "Süt kalitesi (kooperatif tahlili)" kartı: son tahlil tarihi, bu ay ve geçen ayın ortalaması; kooperatif kural girdiyse prim ₺/kg (personel görmez); SHS yüksekse meme sağlığı, bakteri yüksekse sağım/tank temizliği uyarısı. Kooperatif panelindeki onay soruları artık uygulamanın kendi panelinde (OnayHost kooperatif kabuğuna eklendi). **Veritabanı:** 51. dosya 20270119000001_sut_kalitesi.sql. Testler: supabase/tests/sut_kalitesi_testleri.sql (4), domain/kalite.test.ts (3), e2e koopkalite.js (6).
>
> **Sürüm 4.18 – uygulamada yapılan (canlı sitede çalışıyor):** **BSKS icmal – aylık üye süt listesi** (14 Aralık 2026; rakip/pazar raporunun 4. maddesi). Kooperatif panelinde Finans › **BSKS icmal** (yalnız yönetici). Seçilen ayda süt veren üyeler: üye no, ad, **TÜRKVET işletme no** ve **sağmal inek sayısı** (bir kez yazılır, tabloda değiştirilir, "Bilgileri kaydet"), ayın sütü (kg; Aylık hesaptaki kilo, açılış devri dahil), inek başına günlük süt (ayın sütü ÷ inek ÷ gün; geçmiş ay tam gün, bu ay bugüne kadar). **Kontrol:** işletme no veya inek sayısı yoksa, inek 0 iken süt varsa, inek başına günlük süt 3 kg'ın altında veya 40 kg'ın üstündeyse satırda kırmızı not ve üstte "N üyede kontrol gerekiyor". İşletme no "TR" + 6–14 rakam olmalı (boşluklu veya TR'siz yazılırsa düzeltilir). **Excel'e indir:** iki sayfa – "İcmal" (sıra, üye no, üretici adı soyadı, TC kimlik no \[boş\], işletme no, köy, sağmal inek, teslim günü, teslim edilen süt kg, inek başına günlük kg, kontrol notu, toplam satırı) ve "Bilgi" (kooperatif, il/ilçe, dönem, üye sayısı, toplam süt, hazırlanma tarihi, not). **Agrovia TC kimlik numarası tutmaz** (KVKK); resmî forma kooperatif kendisi yazar. Resmî İcmal-1 şablonunun sütun sırası bilinmiyor: ilk kullanımda il/ilçe müdürlüğünün güncel örneğiyle karşılaştırılmalı, gerekirse sütunlar ona göre düzenlenir (Bölüm 41.3). **Veritabanı:** 52. dosya 20270120000001_bsks_icmal.sql (dosya yoksa liste ve Excel çalışır, bilgiler kaydedilmez). Testler: supabase/tests/bsks_testleri.sql (2), domain/bsks.test.ts (3), e2e koopbsks.js (3).
>
> **Sürüm 5.22 – canlıda (25 Aralık 2026) (88. dosya):** **Müstahsil dökümü** (25 Aralık 2026; işletme sahibi örnek ekranı gördü: "Uygulamaya ekle"; e-Müstahsil planının 1. adımı). Kooperatif Finans › **Müstahsil dökümü** (yalnız yönetici): seçilen ayda üye başına süt, brüt, stopaj, Bağ-Kur, borsa payı ve net; toplamlar, yazdırma ve Excel. **Oranlar:** yüzde olarak kooperatif yazar, Agrovia oran önermez (mali müşavire sorulur; en çok %20). Oran yazıldığı aydan başlayarak geçerlidir, önceki ayları değiştirmez. Üye kartında **"Bu üyeden Bağ-Kur kesilmesin"** aynı kuralla çalışır. **Hesap:** brüt = ayın sütü × ayın fiyatı + cariye işlenmiş kalite primi (kalite kesintisi düşülür); her kesinti brütten, kuruşa yuvarlanır. **Carilere işleme:** ay bitince, onayla, ayın son günüyle "Müstahsil kesintisi – Kasım 2026" açıklamalı kesinti yazılır ve ödeme listesindeki tutar o kadar azalır; ödeme daha önce yapıldıysa üyeye borç kalır. Aynı ay bir üyeye iki kez yazılamaz (ekran ve veritabanı birlikte korur). İşlenen ayın oranı ve üyenin Bağ-Kur seçimi kilitlenir; süt, fiyat, prim veya oran sonradan değişirse "carideki kesinti farklı" uyarısı çıkar, düzeltme ekstreden iptal edip yeniden işlemektir. Ödeme listesi, oranı girilmiş bitmiş ayın kesintisi işlenmediyse hatırlatır. Cari okunamazsa döküm gösterilmez. Cari ay ortasında başladıysa listenin yalnız o günden sonraki sütü içerdiği yazar. **Sınırlar:** liste müstahsil makbuzunun yerine geçmez, makbuzu muhasebeci keser; T.C. kimlik no tutulmaz, Excel'de boş sütundur. Süt toplayıcı ve çiftçi oranları göremez. Çiftçinin karnesine kesinti ayrıntısı yansımaz. Testler: src/domain/mustahsil.test.ts, supabase/tests/mustahsil_dokumu_testleri.sql, tests/e2e/koopmustahsil.js.

## 43.3 Gizlilik

- Kooperatif yetkilisi yalnız kendi kooperatifinin üyelerini ve kendi girdiği süt alım kayıtlarını görür ve yazar (veritabanında RLS). Çiftçinin hayvan, sağlık, süt ve gider kayıtlarına kooperatif paneli hiçbir erişim vermez. Üyenin çiftliğine bağlantıyı (davet kodu) yalnız çiftçi kurabilir; kooperatif bu bağlantıyı ve davet kodunu değiştiremez.

## 43.4 Sonraki aşamalar

- **2. aşama – çiftçiyle bağlantı:** çiftçi davet kodunu Agrovia'da Ayarlar \> Kooperatifim'e yazar; kooperatifin girdiği süt teslimi çiftçinin Kooperatif karnesine düşer (süt fiyatı kooperatifin girdiği fiyattan), çiftçi aynı teslimatı ikinci kez girmez. (Sürüm 3.77'de karar: süt kendiliğinden yazılmaz; çiftçi Süt sayfasında "karneye aktar" ile onaylar, kendi girdiği günler atlanır. Sürüm 3.88'den beri bağlı süt modunda süt karneye kendiliğinden ve tek kez yazılır; "karneye aktar" yedek yol olarak kalır – Bölüm 43.5.4, 43.5.13.)

- **Sonra:** yem satışı ve üye cari hesabı (aylık ekstre), tüm üyelere duyuru, süt kalitesi (yağ, protein, somatik hücre, bakteri), kooperatif çalışanları (süt kabul memuru), Excel/PDF raporlar; en son kooperatif paketi ve ödeme (üye başına yıllık toplu lisans fikri). (Sürüm 3.90'da yem fiyat listesi, 3.91'de kooperatif çalışanları – yönetici ve süt toplayıcı –, 3.94'te yem satışı, depo, üye carisi ve ekstresi yapıldı; güncel sıra Bölüm 43.5.13'tedir.)

> **Sürüm 3.75 – uygulamada yapılan (canlı sitede çalışıyor):** **Kooperatif paneli 1. aşama** (işletme sahibinin isteği: "kooperatif için de yap; giriş ekranı aynı kalsın, kooperatif hesabına kayıtlı mail ile giriş yaptığında direkt kooperatif paneli açılsın"; önizleme onaylandı). 43.1–43.3'teki her şey yapıldı: girişte kooperatif yönlendirmesi, Özet, Süt alımı, Üyeler (ekle, düzenle, pasif, Excel'den yapıştırma / CSV), davet kodu, Yönetim \> Kooperatifler (ekle, düzelt, yönetici e-postası, aç/kapat; yönetici giriş yaptı mı, üye sayısı, son süt alımı). Yeni veritabanı dosyası **20261231000001_kooperatif.sql** (kooperatifler, kooperatif_yetkilileri, kooperatif_uyeleri, kooperatif_sut; kooperatif_bilgisi, platform_kooperatifler, platform_kooperatif_kaydet). Dosya çalıştırılmadan uygulama eskisi gibi çalışır. Testler: supabase/tests/kooperatif_testleri.sql (11 güvenlik testi), src/domain/kooperatif.test.ts (5), tests/e2e/kooperatif.js (11; deneme modu ve sahte Supabase).
>
> **Sürüm 3.76 – uygulamada yapılan (canlı sitede çalışıyor; 12 Aralık 2026'da ayrı daldan canlıya alındı):** **Kooperatif paneli başlangıç rehberi ve yardım** (işletme sahibinin isteği: "önceden yaptığımız gibi bunda da başlangıç rehberi olsun"). Çiftlik rehberiyle aynı görünüm: adım adım anlatır, "Bana göster" ile basılacak yer ekranda parlayarak işaretlenir, üye veya süt kaydı yapılınca adım kendiliğinden "Yapıldı" olur. Adımlar: panel tanıtımı (4 sekme ve ? düğmesi), ilk üyeyi ekleme, Excel'den üye listesi, günlük süt alımı, özeti okuma, ay sonu aylık hesap, davet kodu. Gerçek hesapta ilk girişte bir kez önerilir ("Şimdi değil" ile kapatılır); deneme modunda sağ üstteki **?** düğmesinden başlar. **?** düğmesi "Kooperatif paneli nasıl kullanılır?" sorularını (8 soru) ve "Başlangıç rehberini baştan başlat"ı açar. Rehber durumu hesaba kaydedilir (tercih koopRehber). Yeni SQL gerekmez.
>
> **Sürüm 3.77 – uygulamada yapılan (canlı sitede çalışıyor; 12 Aralık 2026'da ayrı daldan canlıya alındı):** **Kooperatif 2. aşama ve aylık hesap** (işletme sahibi "sabaha kadar geliştir, şimdiki hali dursun, yenilikleri ayrı yap" dedi; hepsi ayrı dalda). **(1) Aylık hesap** sekmesi: ay seçimi (son 12 ay), o ayın süt fiyatı (₺/kg, kooperatif başına aylık saklanır), her üyenin gün sayısı, toplam kg, günlük ortalama ve tutarı; toplam satırı; **Excel'e indir** ve **Yazdır** (yazdırırken menüler gizlenir, başlıkta kooperatif ve ay). Kesinti, yem ve avans bu listede düşülmez. **(2) Çiftçinin davet koduyla bağlanması:** çiftlik sahibi Ayarlar \> **Kooperatifim**'e kodu yazar (küçük harf, boşluk veya tire fark etmez); bağlantıyı kaldırabilir; personel bağlanamaz; bir kullanıcı bir saatte en çok 10 yanlış kod deneyebilir (kod tahminine karşı). **(3) Kooperatifin kaydettiği süt** (Süt sayfası): kooperatifin çiftlik için girdiği son günler, her günün karnede olup olmadığı; **"Eksik N günü karneye aktar"** eksik günleri kooperatifin kilosu ve o ayın kooperatif fiyatıyla (yoksa fiyat listesindeki süt fiyatıyla) süt teslimatı olarak ekler. Çiftçinin kendi teslimat girdiği gün atlanır, böylece çift kayıt olmaz; kendiliğinden yazılmaz, çiftçi onaylar. Kooperatif çiftçinin hiçbir kaydını göremez. **(4)** Üye ayrıntısında bu ay / geçen ay toplamı ve günlük ortalaması, son 30 gün grafiği; Süt alımında "Yalnız sütü girilmeyenleri göster" süzgeci; telefonda 4 sekme ikonlu eşit düzen. Yeni veritabanı dosyası **20261231000002_kooperatif_2.sql** (kooperatif_fiyatlari; kooperatif_baglan, kooperatif_ayril, ciftci_kooperatiflerim, ciftci_kooperatif_sut). Dosya çalıştırılmadan önyüz çalışır: fiyat yalnız o cihazda saklanır (uyarı çıkar), Kooperatifim'de "yakında" yazar. Testler: supabase/tests/kooperatif_2_testleri.sql (11 güvenlik testi), tests/e2e/koopbag.js (7), kooperatif.js (14).

## 43.5 Çiftlik–kooperatif entegrasyon kuralları (Sürüm 3.78 – karar ve plan)

Kaynak: işletme sahibinin 12 Aralık 2026'da paylaştığı, başka bir sohbette hazırlanan "Büyükbaş Çiftlik Yönetim Platformu – Nihai Geliştirme Promptu Sürüm 4.2" belgesi. İşletme sahibi ana hedefin bu belge (Agrovia promptu) olduğunu söyledi; 4.2'deki kooperatif–çiftlik fikirleri buraya bizim kesinleşmiş kararlarımızla uyumlu hâle getirilerek alındı. 4.2'nin kodu, veri yapısı ve önizlemesi referans değildir; mimari bu belgedeki gibidir (Supabase, RLS, farms / kooperatifler tabloları). Aşağıdakiler gereksinimdir; yapılanlar ilgili maddenin sonuna "Sürüm X – uygulamada yapılan" kutusuyla işlenir.

> **Kesinleşen kararlar (12 Aralık 2026, işletme sahibi onayıyla):** **(1) Giriş e-posta ve şifreyle kalır** (personel kullanıcı adı + şifre, Bölüm 39.2). 4.2'deki "yalnız telefon + SMS kodu" ilerideki ek seçenektir; SMS ücretlidir ve bir SMS sağlayıcısıyla anlaşma, gönderen adı kaydı gerektirir. **(2) Bağlı modda satılan sütü kooperatif girer;** çiftçi aynı sütü ikinci kez girmez, kendi tarafını (buzağı, harici, dökülen, ilaçlı ayrı tutulan) girer. Bağımsız mod (kooperatifi uygulamayı kullanmayan çiftçi) olduğu gibi kalır. **(3) Süt birimi kilogramdır** (çiftlik teslimatı ve kooperatif paneli zaten kg); 4.2'deki litre ifadeleri bizde kg olarak uygulanır. **(4) Kooperatif bir kaydı sessizce silemez veya değiştiremez;** düzeltme iptal kaydı + yeni kayıtla yapılır.

**43.5.1 Kayıt sahipliği ve itiraz**

- Kural: her kaydı onu giren taraf düzeltir; karşı taraf görür, onaylar veya itiraz eder. Kimse kaydı sessizce değiştiremez veya silemez. Düzeltme iptal kaydı ve yeni kayıtla yapılır; eski kayıt kimin, ne zaman, neden değiştirdiğiyle üstü çizili görünür kalır ve karşı tarafa bildirim gider.

| **Kayıt**                                                    | **Sahibi (girer, düzeltir)** | **Karşı taraf**                                          |
|--------------------------------------------------------------|------------------------------|----------------------------------------------------------|
| Süt alımı (bağlı çiftlik)                                    | Kooperatif                   | Çiftçi görür, itiraz eder                                |
| Yem satışı (bağlı çiftlik)                                   | Kooperatif                   | Çiftçi "Teslim aldım" / "Sorun var" der                  |
| Kesinti, ödeme, tahsilat, hakediş                            | Kooperatif                   | Çiftçi görür, itiraz eder                                |
| Süt ve yem fiyatları (bağlı çiftlik)                         | Kooperatif                   | Çiftçi görür, değiştiremez                               |
| Buzağıya verilen, harici, dökülen, ilaçlı ayrı tutulan süt   | Çiftçi                       | Kooperatif yalnız "ayrı tutulan süt var" uyarısını görür |
| Hayvan, üreme, sağlık, rasyon, iç gelir-gider, diğer cariler | Çiftçi                       | Kooperatif hiçbir rolde göremez (RLS ile, testli)        |

- **İtiraz:** çiftçi kooperatif kaydına dokunur, gerekçe seçer (süt: miktar yanlış, fiyat yanlış, bu kayıt bana ait değil, diğer; yem: eksik teslim, yanlış yem, hasarlı çuval, diğer), isteğe bağlı not yazar ve gönderir. Kooperatif panelinde açık itirazlar kırmızı kart olarak listelenir; yetkili **"Kayıt doğru"** veya **"Kaydı iptal et"** der (gerekirse doğru kaydı yeniden girer). Sonuç çiftçiye bildirilir, denetim kaydına alınır; iptal edilen kayıt üstü çizili görünür ve hesaplardan düşer.

- Çiftçi kooperatif kaydına kendi işi için not veya fiş fotoğrafı ekleyebilir; bu not kooperatifin kaydını değiştirmez.

- **Şimdiki durumdan farkı (yapılacak):** Sürüm 3.75 Süt alımı çizelgesinde kutu boşaltılıp kaydedilince o günün kaydı siliniyor ve rakam değiştirilince üzerine yazılıyor. Bir çiftçi o üyeye bağlı değilken bu davranış kalabilir; üye bir çiftliğe bağlandıktan sonra silme ve değiştirme iptal kaydı + yeni kayıt olarak yapılmalı, eski değer ve değiştiren kişi saklanmalıdır. (Sürüm 3.79'da karşılandı: kayıt yerinde değişir ama her ekleme, düzeltme ve silme eski ve yeni değer, gerekçe, yapan ve zamanla silinemeyen geçmişe yazılır; bağlı üyede gerekçe zorunludur. Sürüm 3.88'den beri bağlı çiftçinin karnesindeki satır da kendiliğinden düzelir.)

**43.5.2 Çiftliğin kooperatife bağlanması**

- **Davet (ana yol):** kooperatif üye kaydına çiftçinin e-postasını (ileride telefonunu) yazar. O adresle kayıtlı bir Agrovia hesabı varsa çiftçinin panelinde büyük iki düğmeli kart çıkar: "X Kooperatifi sizi üye olarak eklemek istiyor: **Onayla** / Şimdi değil". Hesap yoksa çiftçi o adresle ilk girişte daveti görür.

- **Kod (yedek yol):** bugünkü davet kodu (Sürüm 3.75–3.77) korunur; ileride 7 gün geçerli ve tek kullanımlık olur, ekranda QR olarak da gösterilir, kooperatif yeni kod üretebilir. Yanlış veya süresi dolmuş kodda açık hata; yanlış deneme sınırı (saatte 10) sürer.

- **Çiftçinin onayı her zaman şarttır;** kooperatif hiçbir çiftliği kendiliğinden bağlayamaz.

- **Bir çiftlik süt için aynı anda yalnız bir kooperatife bağlı olabilir;** yem için ayrı bir kooperatife bağlanabilir. (Şimdiki durum: sınır yok; eklenecek. Bağlantı süt, yem veya ikisi için seçilir.)

- **Uygulamasız üye:** kooperatif uygulamayı kullanmayan üyenin kaydını tutar; listede "Uygulamayı kullanmıyor / Davet bekleniyor / Kod bekleniyor / Bağlı" durumu görünür. Üye sonradan bağlanırsa geçmiş kayıtları da görür.

- **Ayrılma:** çiftçi Ayarlar \> Kooperatifim'den bağlantıyı koparabilir (Sürüm 3.77'de var). Ayrılınca kooperatif o çiftlik adına yeni kayıt giremez; geçmiş kayıtlar iki tarafta okunur kalır; çiftliğin kendi verisi çiftçide kalır.

- Kooperatif aynı telefon, e-posta veya aynı adla ikinci üye açarken "Bu üye zaten kayıtlı olabilir" uyarısı gösterilir.

**43.5.3 Kurulum sihirbazında iki soru**

- **"Sütünüzü nereye veriyorsunuz?" (tek seçim):** Kooperatife – kooperatifim Agrovia kullanıyor (bekleyen davet varsa Onayla, yoksa kod penceresi; bağlanınca bağlı süt modu açılır) / Kooperatife – kooperatifim Agrovia kullanmıyor (bugünkü bağımsız mod: teslimat ve fiyatı çiftçi girer) / Başka alıcıya veya kendim satıyorum ("Süt alıcım" carisi).

- **"Yeminizi nereden alıyorsunuz?" (birden fazla seçim):** Kooperatiften (Agrovia kullanıyor; aynı kooperatife bağlıysa kod tekrar sorulmaz) / Kooperatiften (kullanmıyor) / Bayi veya tedarikçiden / Kendi ürettiğim yem (silaj, saman, yonca; fiyatsız). İki "Kooperatiften" seçeneği birlikte seçilemez.

- İki soru da sonradan Ayarlar'dan değiştirilebilir (kooperatife sonradan bağlanma veya ayrılma). Mevcut çiftliklere ilk girişte bir kez sorulabilir; "Şimdi değil" ile geçilir.

**43.5.4 Bağlı modda çiftçinin Süt sayfası**

- **Kooperatife verilen süt** kooperatifin girdiği alımlardan gelir; "Kooperatif ölçümü" etiketiyle salt okunur görünür (tarih, sağım varsa sabah/akşam, kg, fiyat, tutar). Karne ve "Satılan süt" grafikleri bağlı modda bu kayıtlardan beslenir; çiftçi teslimat girmez.

- **Çiftçinin girdiği alanlar:** buzağıya verilen süt (sütten kesilmemiş buzağı varsa görünür; buzağı sayısı × günlük miktar ile ön dolu gelir), harici tüketim, dökülen/bozulan süt, ilaç bekleme nedeniyle ayrı tutulan süt.

- **Toplam üretim** = kooperatif ölçümü + buzağıya verilen + harici + dökülen + ilaçlı ayrı tutulan; uygulama hesaplar.

- **İsteğe bağlı karşılaştırma:** çiftçi kendi tank ölçümünü veya hayvan bazlı ölçümünü de girebilir; kooperatif ölçümüyle fark gösterilir, 5 kg'dan büyük fark vurgulanır ve ilgili alıma itiraz düğmesi çıkar.

- **Geçiş:** Sürüm 3.77'deki "Eksik N günü karneye aktar" düğmesi bağlı mod gelene kadar ara çözümdür; bağlı mod açıldığında kooperatif sütü karneye kendiliğinden ve tek kez yansır, aktarma gerekmez. Bağlı moda geçişte daha önce elle girilmiş veya aktarılmış teslimatlarla çift sayım olmamalıdır (aynı gün için çiftçinin girdiği teslimat korunur ya da çiftçiye hangisinin kalacağı sorulur).

**43.5.5 Bağlı modda Kooperatif karnesi ve cari**

- Kooperatifle olan cariyi kooperatif yönetir; çiftçi değiştiremez. Bölüm 10 ve 35'teki elle giriş, açılış bakiyesi ve mutabakat ekranları bağlı modda gizlenir (bağımsız modda aynen kalır).

- Üstte güncel bakiye ("Kooperatiften alacaklısınız / Kooperatife borçlusunuz"), devreden tutar, dönemin süt tutarı, yem borcu ve kesintiler. Hareket listesinde "Kooperatif girdi" etiketi ve durum rozeti: Onay bekliyor, Teslim alındı, İtiraz edildi, İptal edildi, Kayıt doğru bulundu.

- Kooperatifin fiyatları (süt kg, yem torba) salt okunur kartta; dönem sonunda gönderilen hakediş pusulası bu ekranda ve bildirimlerde; ekstre Excel ve CSV olarak indirilebilir.

- Çiftliğin diğer karşı tarafları (bayi, süt alıcısı, hayvan alıcısı/satıcısı, veteriner, komşu) ayrı cari kartlarda tutulur; üstte toplam alacak, toplam borç ve net durum özeti; her kartta "Kooperatif yönetir / Siz yönetirsiniz" etiketi. Veresiye işlem cari açar, peşin işlem yalnız gelir-gider kaydı oluşturur.

**43.5.6 İlaçlı süt uyarısı**

- Çiftçi bir gün için "ilaçlı, ayrı tutulan süt" girdiyse kooperatif panelinde (ileride süt kabul personelinin ekranında) o üye için yalnız "Bu üyenin bugün ayrı tuttuğu süt var – o sütü almayın" uyarısı görünür. Hayvan, ilaç veya hastalık bilgisi gitmez.

- Agrovia hangi ineğin süt bekleme süresinde olduğunu zaten bildiği için (Bölüm 9.3, 12.3) uyarı çiftçiye öneri olarak gelir: "Bugün 2 ineğiniz ilaç beklemesinde. Kooperatife 'ayrı tutulan süt var' bilgisi gönderilsin mi?" Çiftçi onaylamadan hiçbir bilgi gitmez.

**43.5.7 Fiyatlar**

- Süt kg fiyatı ve her yem türünün torba fiyatı geçerlilik tarihiyle girilir (bugünden / ileri bir tarihten). Yeni fiyat yalnız o tarihten sonraki kayıtlarda kullanılır; geçmiş alım ve satışların tutarı değişmez. Geçmiş fiyat düzeltmesi yalnız yetkili tarafından, gerekçe ve denetim kaydıyla.

- Değişiklik bağlı üyelere bildirim olarak gider: "X Kooperatifi süt fiyatını 15 Aralık'tan itibaren 20,00 ₺'den 21,00 ₺'ye güncelledi." Fiyat geçmişi listelenir.

- Şimdiki durum: Sürüm 3.77 Aylık hesap'ta fiyat ay başına tek değerdir; geçerlilik tarihli fiyata geçişte mevcut aylık fiyatlar o ayın 1'inden geçerli fiyat olarak taşınır.

- Kalite primi/kesintisi (yağ, protein, somatik hücre, bakteri) sonraki aşamadadır.

**43.5.8 Yem satışı ve teslim onayı**

- Kooperatif yem satışını girer: üye, yem türü (güncel torba fiyatıyla), miktar (torba; kg karşılığı), ödeme (cariye / peşin), teslim şekli (depodan / araçla), not. Tutar satış girildiği anda üyenin carisine borç yazılır. (Sürüm 3.94'te yapıldı; peşin satış cariye yazılmaz.)

- Çiftçinin panelinde ve Yem sayfasında "Yem teslimi onay bekliyor" kartı: yem, miktar, tutar, **Teslim aldım / Sorun var.** Yem stoğa çiftçi "Teslim aldım" deyince eklenir ve yem gideri tek kaynaktan oluşur. "Sorun var" itiraz akışını başlatır; kooperatif kaydı iptal ederse borç geri alınır. 3 gün onaylanmayan teslimat için hatırlatma. (Sahibin kararıyla değişti: Sürüm 4.00'da yemi götüren çalışan "Teslim ettim" der, depodan düşer ve cariye yazılır; çiftçi Yem sayfasında yolda olanı ve teslim edileni görür, "Stoğuma ekle" ile stoğuna ekler. Sürüm 4.01'den beri çiftçi teslimi onaylamaz; onun yerine çalışan yemi bıraktığı yerin fotoğrafını çeker. Bu maddedeki "Teslim aldım / Sorun var" onayı bu karar nedeniyle uygulanmadı.)

- Bağlı kooperatif çiftçinin Yem alımı ekranındaki tedarikçi listesinde görünür ama seçilemez: "Kooperatiften aldığınız yemi kooperatif girer; size onay için gelir."

- Kooperatif tarafında depo stoğu: yem türleri, mevcut miktar (torba • kg), fabrikadan alış, satış, fire, düzeltme, kritik stok uyarısı. (Sürüm 3.94'te Depo sekmesi olarak yapıldı; sayım ve "kaç gün yeter" de eklendi – Bölüm 43.5 sonundaki 3.94 kutusu.)

**43.5.9 Üye carisi, kesinti ve hakediş**

- Her üyenin carisi: süt alımları (+), yem satışları (−), kesintiler (−), üyeye ödemeler (−), üyeden tahsilat (+); devreden tutar ve formül her satırıyla görünür. (Sürüm 3.94'te yapıldı; avans (−), devreden bakiye ve düzeltme de vardır. Süt bedeli ayrı kayıt olarak tutulmaz: cari başlangıcından beri her ayın sütü (litre) Aylık hesaptaki o ayın fiyatıyla hesaplanır; fiyatı girilmemiş ay bakiyeye girmez.)

- Kesinti türlerini kooperatif tanımlar (aidat, stopaj, diğer); dönemlik veya tek seferlik. (Sürüm 3.94: kesinti açıklamasıyla tek üyeye veya "Bütün aktif üyeler" seçilerek hepsine tek seferde yazılır; kesinti türü tanımı ve dönemlik kesinti sırada.)

- **Hakediş dönemi** kooperatif kurulumunda seçilir: ayda bir (ödeme günü 10, 15 veya ay sonu), 15 günde bir, haftada bir. Dönem sonunda her üye için pusula: süt tutarı − yem borcu (hakedişten düşülecekse) − kesintiler = ödenecek tutar. Yetkili (ileride muhasebe rolü) kontrol edip onaylar; onaylanan pusula üyenin uygulamasına düşer. Ekranda örnekli "Hakediş nedir?" açıklaması.

- Onaylanan pusulalardan toplu ödeme listesi (Excel); "Ödendi" kaydı üyenin carisini ve pusulasını günceller. Banka toplu ödeme dosyası sonraki aşamadadır. Sürüm 3.77 Aylık hesap bu hakedişin ilk adımıdır (yalnız süt tutarı). Sürüm 3.94'te pusulasız ikinci adım yapıldı: Finans › Ödeme listesi seçilen ayın ödenecek tutarlarını (o ayın sonuna kadarki süt bedeli − yem, avans, kesinti ve yapılmış ödemeler) çıkarır, Excel'e indirilir ve yazdırılır; "Ödendi işaretle" her üyenin carisine ödeme yazar. Hakediş dönemi seçimi, pusula ve onayı sırada.

**43.5.10 Kooperatif çalışanları ve saha**

| **Rol**                    | **Yetki**                                                                                                                                |
|----------------------------|------------------------------------------------------------------------------------------------------------------------------------------|
| Yönetici (bugünkü yetkili) | Tüm kooperatif verisi, fiyatlar, üye ve çalışan yönetimi, ayarlar                                                                        |
| Süt toplama / kabul        | Yalnız süt alımı kaydı; fiyat değiştiremez, cari ve tutar göremez; kaydını değiştiremez (düzeltmeyi yönetici iptal + yeni kayıtla yapar) |
| Depo                       | Yem satışı, teslimat ve depo stoğu; süt ve cari göremez                                                                                  |
| Muhasebe                   | Cari, kesinti, hakediş, ödeme listesi; üye banka bilgisini yalnız bu rol görür                                                           |

- Çalışan hesapları çiftlik personeli gibi kullanıcı adı + şifreyle açılır (Bölüm 39.2); erişim kapatılınca girdiği kayıtlar ve adı geçmişte kalır.

- **Saha uygulaması (araçla köy köy toplama):** "Toplamaya başla / bitir" vardiyası; güzergâh sırasıyla durak listesi (beklenen litre = son 7 gün ortalaması, sıradaki durak vurgulu); süt alımı formu (üye, sabah/akşam, litre, antibiyotik hızlı testi Negatif/Pozitif, isteğe bağlı sıcaklık, not); test pozitifse kayıt "Reddedildi" olur, tanka alınmaz, ödenmez, üyeye ve yöneticiye bildirim gider; vardiya özeti.

> **Sürüm 4.61 notu (tutarlılık kontrolü):** Sürüm 4.58'de toplamada **sıcaklık, alkol testi ve numune no** yapıldı (gelişmiş ayar; alkol pozitif ya da sıcak süt yine kaydedilir, kırmızı işaretlenir, yöneticiye uyarı çıkar – işletme sahibinin kararı). Bu maddedeki **antibiyotik hızlı testi** ve pozitifse "Reddedildi" (tanka alınmaz, ödenmez) akışı ayrı bir gereksinimdir ve **henüz yapılmadı** (41.3 madde 8i); yapılırken alkol testindeki "kaydet + uyar" kararıyla karıştırılmamalı, sahibe sorulmalı.
>
> **Sürüm 4.62 notu:** Bu maddedeki antibiyotik hızlı testi ve "Reddedildi" akışı yapıldı (aşağıdaki Sürüm 4.62 kutusu). İşletme sahibinin kararıyla **gelişmiş ayardır** (varsayılan kapalı). Alkol testindeki "kaydet + uyar" kuralı değişmedi; antibiyotikte süt reddedilir. Üyeye ve yöneticiye bildirim şimdilik uygulama içindedir (anlık telefon bildirimi yok).

- **Konum:** yalnız kayıt anında ve vardiya açıkken alınır (canlı takip yok); çiftçi çiftlik konumunu isteğe bağlı paylaşırsa, ondan belirlenen mesafeden (varsayılan 1 km) uzakta yapılan kayıt "uzak kayıt" olarak işaretlenir. Konum kayıtlarını yalnız yönetici görür; 90 gün sonra otomatik silinir. Personel ekranında konumun paylaşıldığı sürekli görünür, ilk girişte aydınlatma ve onay. Canlı araç takibi sonraki aşamadadır. (Sürüm 3.97'de yapılan: "vardiya açıkken" yerine kooperatifin kurulumda girdiği mesai saatleri esas alındı; konum mesai saatinde, onaylı toplayıcının uygulaması açıkken birkaç dakikada bir ve süt kaydı anında alınır; yönetici Çalışanlar › Konumlar haritasında görür; 90 gün sonra silinir. Uzak kayıt işareti sonraya kaldı. Sürüm 3.98'de yapılan: uzak kayıt, çiftçinin paylaştığı konum yerine üyenin toplama noktasına göre (ilk süt kaydının yeri önerilir, yönetici onaylar) işaretlenir; sınır yönetici tarafından 500 m – 5 km arası seçilir, varsayılan 1 km.)

- **İnternetsiz kayıt:** kayıtlar telefonda kuyruğa alınır ("X kayıt gönderilmeyi bekliyor"), bağlantı gelince gönderilir; benzersiz işlem anahtarıyla çift kayıt engellenir; bekleyen kayıt varken vardiya kapatılamaz.

- **Toplama merkezi modu:** üyeler sütü merkeze getiriyorsa tek ekranlı kantar akışı (üye ara, litre, test, kaydet); güzergâh ve konum kullanılmaz. Bugünkü Süt alımı çizelgesi (Sürüm 3.75) masa başı toplu giriş olarak kalır.

- **Tank ve sevkiyat farkı:** yönetici günlük tank ölçümünü ve/veya alıcıya (fabrika, üst birlik) sevk edilen miktarı girer; üyelerden toplanan (reddedilenler hariç) ile fark kg ve % olarak gösterilir; varsayılan %1'i geçerse uyarı.

**43.5.11 Kooperatif kurulumu, uyarılar ve raporlar**

- **Kooperatif kurulum sihirbazı** (platform yöneticisi kooperatifi açtıktan sonra ilk girişte; sonradan Ayarlar'dan değişir): kooperatif bilgileri ve yaklaşık üye sayısı; süt nasıl toplanıyor (araç / merkez / ikisi); süt kime veriliyor ve tank–sevkiyat farkı izlensin mi; hakediş dönemi; yem satışı var mı ve yem borcu hakedişten düşülsün mü; özet ve açılacak ekranlar. Başlangıç rehberi (Sürüm 3.76) sihirbazdan sonra önerilir.

- **Özet uyarıları:** sütü son 7 günde belirgin düşen üye (ör. %20), uzak kayıt, reddedilen süt, atlanan durak, gönderilmeyi bekleyen kayıt, tank/sevkiyat farkı, borcu yüksek üye, kritik yem stoğu, açık itirazlar, onay bekleyen yem teslimatı, fiyatı girilmemiş ay.

- **Raporlar:** güzergâh, çalışan ve üye bazında günlük/aylık/yıllık süt; reddedilen süt; tank/sevkiyat farkı geçmişi; yem satışları ve depo; üye ekstreleri, hakediş dönemleri, ödeme listeleri; Excel ve CSV (Türkçe karakter, tarih, sayı biçimleri doğru). Çalışan özeti ve haritada kayıt noktaları (OpenStreetMap tabanlı) saha uygulamasıyla birlikte gelir.

**43.5.12 Bildirimler ve KVKK**

- Bağlı çiftçiye bildirim: davet, fiyat değişikliği, reddedilen süt, yem teslim onayı ve hatırlatması, itiraz sonucu, hakediş pusulası. Önce uygulama içi bildirim; telefona bildirim (web push / mobil) geldiğinde oradan da (Bölüm 41.3 madde 6e).

- Kooperatifin kendi aydınlatma metni; çiftçinin bağlanırken "Kooperatif yalnız süt, yem ve hesap kayıtlarınızı görür; hayvan, sağlık ve diğer kayıtlarınızı göremez" açıklamasını onaylaması; çalışanlar için konum aydınlatması ve onayı. Kooperatifin metinleri kendi hukukçusuyla netleştirmesi gerektiği panelde not olarak yazılır.

- **Tank doluluğu (Sürüm 3.94):** kooperatif bir çiftliğin süt tankı doluluğunu yalnız çiftlik sahibi Ayarlar › Kooperatifim'de "Tank doluluğumu kooperatif görsün" anahtarını açarsa görür. Anahtar kapalı gelir, istenen an kapatılır; yönetici ve personel yalnız durumu görür. Kooperatife yalnız tahmini litre, tank kapasitesi ve son kayıt zamanı gider; sağım, hayvan ve diğer kayıtlar gitmez. Süt toplayıcı yalnız kendisine atanan üyelerinkini görür. Açıklama metni anahtarın altında yazar; çiftçinin "Kooperatif sizin hayvan, süt veya para kayıtlarınızı göremez" bilgisine "(tank doluluğu dışında)" eklenir.

**43.5.13 Uygulama sırası**

- **1.** **Güven temeli:** bağlı üyede süt kaydının sessizce silinmesi/değiştirilmesi yerine iptal + yeni kayıt ve denetim izi; çiftçinin itirazı ve kooperatifin "Kayıt doğru / Kaydı iptal et" sonucu; süt için tek kooperatif sınırı. (Kayıt geçmişi, gerekçe ve itiraz Sürüm 3.79'da; tek kooperatif sınırı Sürüm 3.88'de yapıldı.)

- **2.** **Bağlı süt modu:** kurulum/Ayarlar soruları, kooperatif ölçümünün salt okunur ve tek kez karneye yansıması, çiftçinin buzağı/harici/dökülen/ilaçlı alanları, toplam üretim, isteğe bağlı tank karşılaştırması; ilaçlı süt uyarısı. (Sürüm 3.88'de yapılan: kooperatif ölçümünün karneye kendiliğinden ve tek kez yazılması, düzeltmede kendiliğinden düzelmesi, silinememesi; Ayarlar'da aç/kapa anahtarı; "ayrı tutulan süt var" bildirimi. Kurulum sorusu ve tank karşılaştırması sonraya kaldı.)

- **3.** **Fiyat ve karne:** geçerlilik tarihli fiyat ve fiyat bildirimi (Sürüm 3.90'da yapılan: kooperatif yem fiyat listesi, bağlı çiftçinin ana panelinde canlı görünmesi ve yem türü torba fiyatının çiftçinin fiyat listesine yazılması; Sürüm 3.95'te kooperatifin süt ay fiyatı da çiftçinin listesine yazılır ve bağlı çiftlik kooperatifin belirlediği süt ve yem fiyatını değiştiremez, "borsa" gibi yalnız görür); bağlı modda kooperatifin yönettiği karne; davetin çiftçi panelinde Onayla kartı olarak gelmesi; kodun süreli/tek kullanımlık olması.

- **4.** **Para:** yem satışı ve teslim onayı, depo stoğu; kesinti türleri, hakediş pusulası, ödeme listesi; kooperatif kurulum sihirbazı. (Sürüm 3.94'te yapılan: depo stoğu ve hareketleri, yem satışı – cariye / peşin –, üye carisi ve ekstresi, toplu kesinti, ödeme listesi ve "Ödendi" kaydı; çiftçinin izniyle tank doluluğu. Teslim onayı, kesinti türleri, hakediş pusulası ve kurulum sihirbazı sonraya kaldı.) (Güncelleme, Sürüm 4.54: yem teslimi Sürüm 4.00'da, teslim fotoğrafı 4.01'de yapıldı – sahibin kararıyla çiftçi onayı yerine fotoğraf; kooperatif kurulumu 3.97 ve 4.02'de mesai saatleri ve toplama düzeniyle; kesinti türleri ve hakediş pusulası kaldı.)

- **5.** **Saha:** kooperatif çalışanları ve rolleri, saha uygulaması (vardiya, durak, antibiyotik testi ve red, konum, internetsiz kuyruk), toplama merkezi modu, tank/sevkiyat farkı, çalışan özeti ve harita. (Sürüm 3.91'de yapılan: yönetici ve süt toplayıcı rolleri, çalışan hesapları, üyelerin toplayıcılara atanması, toplayıcının kısıtlı paneli ve yöneticinin önizlemesi. Depo ve muhasebe rolleri, vardiya, durak, antibiyotik testi, konum ve harita sonraya kaldı. Sürüm 3.97'de mesai saatleri, toplayıcının mesai saatinde konumu ve yöneticinin haritası yapıldı.) (Güncelleme, Sürüm 4.54: rotalar ve durak sırası 3.99, sabah/akşam toplama 4.02, rota haritası ve yol 4.05, 4.27–4.29, 4.41'de yapıldı; antibiyotik testi ve red, toplama merkezi modu, depo ve muhasebe rolleri kaldı.)

- **6.** **Sonra:** süt kalitesi primi/kesintisi, duyurular, telefonla (SMS) giriş seçeneği, canlı araç takibi, banka toplu ödeme dosyası, kooperatif paketi ve ödeme (en son). (Güncelleme, Sürüm 4.54: süt kalitesi primi Sürüm 4.17'de, BSKS icmali 4.18'de yapıldı.)

- Her adım ayrı veritabanı dosyası, RLS testleri ("kooperatif çiftliğin hayvan/sağlık/gider verisini göremez" testi her adımda yeniden çalışır), birim ve tarayıcı testleriyle gelir; önyüz dosya çalıştırılmadan da eskisi gibi çalışır.

> **Sürüm 3.79 – uygulamada yapılan (canlı sitede çalışıyor; 12 Aralık 2026'da ayrı daldan canlıya alındı):** **Kayıt geçmişi, düzeltme gerekçesi ve itiraz (43.5.1 ve 43.5.13 adım 1).** İşletme sahibinin isteği: "süt girdikten sonra düzeltme yaptıysa hem kooperatif hem çiftçi bunu uygulama üzerinden görebilsin; mesela o satırın sağ üstünde bir ikon olur, oraya tıklayıp görebilir." **(1)** Kooperatif süt kaydındaki her ekleme, düzeltme ve silme veritabanında kendiliğinden geçmişe yazılır (eski kg, yeni kg, gerekçe, yapan, zaman); geçmişi kimse değiştiremez veya silemez. **(2)** Düzeltilmiş kaydın yanında **↺ simgesi** çıkar: kooperatifte Süt alımı çizelgesinde ve üye ayrıntısının 14 günlük listesinde, çiftçide Süt sayfasındaki "Kooperatifin kaydettiği süt" kartında. Simgeye dokununca **"Bu kaydın geçmişi"** açılır: İlk kayıt – Düzeltildi (120 → 100 kg) – Gerekçe – itiraz ve cevap; kooperatif değişikliği yapan çalışanın e-postasını görür, çiftçi yalnız "Kooperatif" görür. **(3)** Agrovia'ya bağlı üyenin kayıtlı kilosu değiştirilir veya silinirse kaydetmeden önce **gerekçe** sorulur (Tartı hatası / Yanlış üyeye yazılmış / Yazım hatası / Diğer – yazılır); gerekçesiz değişiklik veritabanında da reddedilir. Bağlı olmayan üyelerde gerekçe sorulmaz ama geçmiş yine tutulur. **(4)** Çiftçi tarafında görülmemiş düzeltmede simgede **turuncu nokta** ve kartın üstünde "Kooperatif N kaydınızı düzeltti" uyarısı; açınca kalkar (görülenler cihazda tutulur). Silinen gün listede üstü çizili "silindi" görünür. Karnedeki teslimat kooperatif kaydından farklıysa "Farklı: X kg" yazar. **(5) İtiraz:** çiftlik sahibi veya yöneticisi bir günün satırına dokunup "İtiraz et" der (Miktar yanlış / Bu kayıt bana ait değil / Diğer + açıklama); aynı güne ikinci açık itiraz yapılamaz; personel itiraz edemez. Kooperatif Özet'te kırmızı kenarlı **"Açık itirazlar"** kartını görür: **"Kayıt doğru"** (isteğe bağlı notla) veya **"Kaydı düzelt"** (Süt alımı o gün ve o üyeyle açılır; düzeltip kaydedince itiraz kendiliğinden "Düzeltildi" olur). Sonuç çiftçinin geçmiş penceresinde görünür. **(6)** Aylık hesap Excel'ine "Düzeltilen gün" sütunu eklendi. Deneme modunda örnek kooperatifte bir düzeltilmiş kayıt ve bir açık itiraz vardır; çiftçi ile kooperatif aynı sekmede ortak örnek durumu paylaşır. Yeni veritabanı dosyası **20261231000003_kooperatif_3.sql** (kooperatif_sut_gecmis, kooperatif_itirazlar; koop_sut_kaydet, ciftci_kooperatif_sut_gecmis, ciftci_itiraz_et, ciftci_itirazlarim, koop_itiraz_cevapla). Dosya çalıştırılmadan uygulama eskisi gibi çalışır (simge, gerekçe ve itiraz görünmez; süt eski yolla kaydedilir). Testler: supabase/tests/kooperatif_3_testleri.sql (16), birim testleri (6 yeni), tests/e2e/koopgecmis.js (18; deneme modu ve sahte Supabase).
>
> **Sürüm 3.80 – uygulamada yapılan (canlı sitede çalışıyor):** **Kooperatif yöneticisine davet mesajı** (işletme sahibinin sorusu: "yönetim panelinde e-postasına link mi göndereceğim?"). Agrovia otomatik e-posta göndermez (e-posta yalnız hesap onayı için Supabase'den gider). Yönetim \> Kooperatifler'de her açık kooperatifin kartında **"Davet mesajı"** düğmesi vardır: hazır mesaj (uygulama adresi; "Hesap oluşturun"a dokunup yöneticinin tanımlı e-postasını yazma; şifre belirleyip e-postadaki onay bağlantısına tıklama; aynı e-posta ve şifreyle girince kooperatif panelinin açılması; farklı e-postayla panelin açılmayacağı ve şifrenin paylaşılmaması uyarısı) gösterilir; **WhatsApp ile gönder**, **Kopyala** ve telefonda **Paylaş** ile yöneticiye iletilir. Kooperatif eklenince bildirimde de "Davet mesajı ile yöneticiye gönderebilirsiniz" yazar. Test: tests/e2e/kooperatif.js (1 yeni), birim testi (1).
>
> **Sürüm 3.88 – uygulamada yapılan (canlı sitede çalışıyor):** **Kooperatifle 1. ve 2. adım: tek kooperatif sınırı ve bağlı süt modu (43.5.13).** İşletme sahibi "dene bakalım bir" diyerek iki adımı onayladı. **(1) Tek kooperatif:** bir çiftlik sütü için aynı anda yalnız bir kooperatife bağlanabilir; ikinci bir davet koduyla bağlanmak istenirse "Çiftliğiniz zaten X kooperatifine bağlı…" yazar (önce Ayarlar \> Kooperatifim'den eskisi kaldırılır). **(2) Kendiliğinden karne:** davet koduyla bağlanınca "Kooperatifin girdiği süt karneme kendiliğinden yazılsın" **açık gelir**. Kooperatif bir üyenin sütünü girdiği anda çiftçinin karnesine süt teslimatı yazılır (alıcı: kooperatif adı, not: "Kooperatif ölçümü"; fiyat: o ayın kooperatif fiyatı, yoksa çiftçinin fiyat listesindeki süt fiyatı). Kooperatif kaydı düzeltirse veya silerse karnedeki satır da kendiliğinden düzelir veya silinir; kooperatif o ayın fiyatını girer/değiştirirse o ayın satırları yeni fiyatla yeniden yazılır. Bağlanınca son 60 gün de yazılır. Kendiliğinden yazılmayan günler: fiyat yoksa, ay kapatılmışsa, abonelik salt okunursa, ileri tarihse veya çiftçi o gün kendisi teslimat girmişse; bunlar için "Eksik N günü karneye aktar" düğmesi yedek olarak kalır. Kooperatifin kendi kaydı bu yüzden hiçbir zaman engellenmez. **(3) Çiftçi tarafı:** Süt sayfası teslimat listesinde bu satırlar **"Kooperatif ölçümü"** etiketiyle görünür ve bağlıyken silinemez (çöp kutusu çıkmaz; veritabanı da reddeder); kooperatif ölçümü olan güne elle ikinci teslimat girilemez. "Tanktaki sütü teslim et" formunda "Buraya yalnız başka bir alıcıya verdiğiniz sütü girin" notu çıkar. Ayarlar \> Kooperatifim'de anahtarı yalnız işletme sahibi açıp kapatır (kapatınca eski elle aktarma yöntemine dönülür; yönetici ve personel durumu yazı olarak görür). Bağlantı kaldırılınca kendiliğinden yazma da durur. **(4) Ayrı tutulan süt (ilaçlı süt uyarısı):** ilaç beklemesinde inek varsa Süt sayfasında "Ayrı tutulan süt" kartı çıkar: "Bugün N ineğiniz ilaç beklemesinde (adları)…" ve **"Kooperatife 'ayrı tutulan süt var' bilgisi gönder"** düğmesi (sahip ve yönetici; geri alınabilir; yalnız dün, bugün veya yarın için). Kooperatif panelinde Özet'in üstünde "Bugün N üye 'ayrı tutulan süt var' bildirdi: …" uyarısı, Süt alımı çizelgesinde o üyenin satırında **"Ayrı tutulan süt var – o sütü almayın"** yazısı görünür. Kooperatif yine çiftliğin hayvan, ilaç veya para kayıtlarını göremez; yalnız bu evet/hayır bilgisini görür. **(5) Düzeltme:** Ayarlar \> Kooperatifim'de uzun kooperatif adı dar ekranda "Bağlı" etiketinin altına taşıyordu; ad artık alt satıra sarar. **Veritabanı dosyası 34** (supabase/migrations/20270102000001_kooperatif_4.sql): tek kooperatif kuralı, kooperatif_uyeleri.bagli_sut, milk_deliveries.koop_uye_id, kooperatif sütü/fiyatı değişince karneyi eşitleyen tetikleyiciler, kooperatif_bagli_sut, kooperatif_baglan (bağlı süt açık ve 60 gün geriye), kooperatif_ayril, ciftci_kooperatiflerim (bagli_sut sütunu), kooperatif_ayri_sut tablosu, ciftci_ayri_sut_bildir, ciftci_ayri_sut_gunleri. Dosya çalıştırılmadan uygulama eskisi gibi çalışır (anahtar, etiket ve ayrı süt kartı görünmez; süt elle aktarılır). Testler: supabase/tests/kooperatif_4_testleri.sql (11; RLS 45, kooperatif 11+11+16 yeniden geçti), tests/e2e/koopbag.js (10; 4 yeni).
>
> **Sürüm 3.89 – uygulamada yapılan (canlı sitede çalışıyor):** **Kooperatif sütü karneye yazılmıyordu – düzeltildi** (işletme sahibinin denemesi: "kooperatifi bağladım, süt alımı girdim ama değişmedi diğer ekranda"). **Sebep 1 – tarih:** 34. dosya "bugün"ü veritabanının saatine (UTC) göre alıyordu; Türkiye'de gece 00:00–03:00 arasında kooperatifin girdiği yeni günün sütü "ileri tarih" sayılıp atlanıyordu (deneme 13 Aralık 00:09'da yapıldı). Artık "bugün" her yerde **Türkiye saatine göre** alınır (eşitleme, 60 günlük geriye yazma, ayrı tutulan süt bildirimi). **Sebep 2 – fiyat:** kooperatif o ayın fiyatını girmemişse ve çiftçinin fiyat listesinde süt fiyatı yoksa süt karneye yazılamaz. Artık çiftçi **süt fiyatını girince veya değiştirince** fiyatsız kalan son 60 günün kooperatif sütü kendiliğinden yazılır (kooperatif fiyatı yoksa çiftçinin fiyatı kullanılır, çift kayıt olmaz). Süt sayfasındaki kooperatif kartında "N gün süt fiyatı olmadığı için karnenize yazılamadı" uyarısı ve **Fiyat listesine** bağlantısı çıkar. **Not:** çiftçi ekranı açıkken kooperatifin girdiği süt anında görünmez; sayfa yenilenince (veya uygulamaya bir süre sonra dönülünce) görünür. **Veritabanı dosyası 35** (supabase/migrations/20270103000001_kooperatif_tarih.sql): \_tr_bugun(), \_koop_karne_senk, \_koop_karne_geriye, ciftci_ayri_sut_bildir/gunleri Türkiye tarihiyle; price_entries_koop_karne tetikleyicisi; çalıştırılınca son 7 günün bağlı kayıtları yeniden eşitlenir. Testler: supabase/tests/kooperatif_5_testleri.sql (5; RLS 45, kooperatif 11+11+16+11 yeniden geçti), tests/e2e/koopbag.js (11; 1 yeni).
>
> **Sürüm 3.90 – uygulamada yapılan (canlı sitede çalışıyor):** **Kooperatif yem fiyat listesi ve canlı ekranlar (43.5.13 adım 3'ün ilk kısmı).** İşletme sahibinin isteği: "kooperatif sadece süt almayacak yem de verecek; onların ana panelinde fiyatlar görünsün, isterse güncelleyebilsin; kooperatif anlık güncelleyince müşterinin de ana sayfasındaki fiyat listesi güncellensin; arayüzler hep canlı olsun." **(1) Kooperatif paneli – Özet:** "Yem fiyatları" kartı: kalemin adı, birimi (torba + kaç kg / kilo / balya), yem türü, fiyatı, önceki fiyata göre ▲▼ yüzde ve ne zaman güncellendiği. Satıra dokununca fiyat değiştirilir; "Yem ekle" ile yeni kalem; "Satışta" anahtarı kapatılırsa üyeler görmez; "Listeden kaldır" (onaylı). Yem türü Süt yemi / Besi yemi / Buzağı yemi / Diğer seçilir; aynı tür bir kooperatifte bir kez bulunur. Fiyatı değiştiren çalışan (Sürüm 3.91'den sonra adıyla, önce e-postasıyla) ve önceki fiyat veritabanında kendiliğinden tutulur. **(2) Çiftçinin ana paneli:** kooperatife bağlı çiftlikte "Güncel rakamlar" kartının altında kooperatifin adı, yeşil yanıp sönen **"Canlı"** işareti ve satıştaki yemlerin fiyatları görünür. Kooperatif fiyatı değiştirdiği anda sayfa yenilenmeden güncellenir; değişen satır birkaç saniye vurgulanır ve "Kooperatif fiyatı güncelledi." yazar. Süt, besi veya buzağı yemi olarak işaretli **torba** fiyatı çiftçinin fiyat listesine o günün fiyatı olarak da yazılır (kaynak: kooperatif duyurusu); böylece yem maliyeti ve "1 torba süt yemi = X kg süt" hesabı da güncellenir. Personel de görür, değiştiremez. **(3) Canlı ekranlar (Supabase Realtime):** çiftlik uygulamasında aynı çiftliğin başka kullanıcısı veya kooperatif süt teslimatı, süt günü, cari, fiyat, hayvan, tedavi veya görev kaydı yazınca veriler sessizce yeniden yüklenir (art arda değişiklikler tek yüklemede toplanır); kooperatif süt girince çiftçinin "Kooperatifin kaydettiği süt" kartı da yenilenir. Kooperatif panelinde başka bir çalışan süt girer, üye bağlanır, itiraz veya ayrı süt bildirimi gelirse panel kendiliğinden yenilenir. Satır güvenliği geçerlidir; herkes yalnız görmeye yetkili olduğu değişikliği alır. Deneme modunda aynı tarayıcıda bir pencerede kooperatif, diğerinde çiftçi açılırsa yem fiyatı değişikliği öbür pencerede anında görünür. **Veritabanı dosyası 36** (supabase/migrations/20270104000001_kooperatif_yem.sql): kooperatif_yem_fiyatlari tablosu ve satır güvenliği, kooperatif_ciftcisi_mi, önceki fiyat/güncelleyen tetikleyicisi, çiftliğin fiyat listesine yazan tetikleyici, ilgili tabloların supabase_realtime yayınına eklenmesi. Dosya çalıştırılmadan uygulama eskisi gibi çalışır (yem kartı ve bölümü görünmez). Testler: supabase/tests/kooperatif_6_testleri.sql (6; RLS 45, kooperatif 11+11+16+11+5 yeniden geçti), tests/e2e/koopyem.js (12; deneme modunda iki sekme ve sahte Supabase), fiyatkutu.js (9; fiyat kutusu görünümü, Sürüm 4.08), cevrimdisi.js (7; internetsiz çalışma, sahte Supabase), swcevrimdisi.js (4; derlenmiş sürümde service worker).
>
> **Sürüm 3.91 – uygulamada yapılan (canlı sitede çalışıyor):** **Kooperatif çalışanları ve üye ataması (43.5.10; 43.5.13 adım 5'in ilk kısmı).** İşletme sahibinin isteği: "çiftçi her şeyi yapamayacak, kooperatif çalışanı da bu olayın içinde olacak; kooperatif çalışan kaydı yapsın, çalışan kaydı yapınca hangi müşteri kimin onun da atamasını yapabilsin." **(1) Çalışanlar sekmesi (yalnız yönetici):** "Çalışan ekle" ile ad soyad, kullanıcı adı (addan önerilir, sonradan değişmez), isteğe bağlı telefon, görev (**Süt toplayıcı** / **Yönetici**) ve geçici şifre girilir. Hesap açılınca giriş bilgileri bir kez gösterilir ve kopyalanabilir; çalışan ilk girişte kendi şifresini belirler. Listede her çalışanın görevi, kullanıcı adı, telefonu, atanan üye sayısı, bugün sütünü girdiği üye ve kg, son girişi görünür; hiçbir toplayıcıya atanmamış üye varsa uyarı çıkar. Çalışana dokununca: Ara, Üyelerini ata, Ekranını önizle, ad/telefon/görev düzeltme, şifre sıfırlama, Pasifleştir / Yeniden etkinleştir ve Kooperatiften kaldır (onaylı, geri alınamaz). Ana yönetici (platformun açtığı ilk yetkili) ve kişinin kendisi görevini ve durumunu değiştiremez, kaldırılamaz. **(2) Üye ataması:** her üye en çok bir süt toplayıcıya atanır. "Üyelerini ata" penceresinde köy adına dokununca o köyün bütün üyeleri seçilir; başka toplayıcıdaki üye seçilirse kaydedince bu toplayıcıya geçer. Üye formunda "Sütünü toplayan" alanı, üye listesinde 🚚 toplayıcı adı, yöneticinin Süt alımı ekranında "Toplayıcı" süzgeci (Bütün üyeler / bir toplayıcı / Atanmamış üyeler) vardır. Atanmamış üyelerin sütünü yalnız yöneticiler girer. **(3) Süt toplayıcının paneli:** kendi telefonundan kullanıcı adı ve şifresiyle girer; başlıkta adı ve "Süt toplayıcı" rozeti görünür. Yalnız kendisine atanan üyeleri görür (Özet "Merhaba …", Süt alımı, Üyelerim); Aylık hesap, süt fiyatı, tutarlar ve Çalışanlar görünmez. Bugünün ve önceki iki günün sütünü girer; kaydettiği miktar kilitlenir (🔒), yanlışsa yöneticiye söyler, düzeltmeyi yönetici yapar ve kayıt geçmişinde görünür. İtirazları görür ama cevaplayamaz; yem fiyatlarını görür ama değiştiremez; üye ekleyemez ve düzenleyemez. **(4) Önizleme:** yönetici "Ekranını önizle" ile toplayıcının gördüğü ekranları görür (üstte "Önizleme" şeridi ve "Önizlemeden çık"). **(5) Pasif ve kaldırılan çalışan:** pasif çalışan giriş yapamaz (kullanıcı adıyla açılan hesap kilitlenir, açık oturumları kapanır); başka bir çiftlikte üyeliği yoksa "Hesabınız kapatıldı" ekranını görür; panel açıksa ekranı da anında bu yazıya geçer. Yeniden etkinleştirilince ataması geri gelir. Kaldırılan çalışanın hesabı kapanır; girdiği süt kayıtları ve geçmişi silinmez, üyeleri atamasız kalır. **(6) Canlı:** yönetici çalışan listesindeki, toplayıcı kendi görev, durum ve atamasındaki değişikliği sayfa yenilemeden görür. **(7) Diğer:** kayıt geçmişinde ve yem fiyatını güncelleyen bilgisinde kullanıcı adıyla açılan çalışanın e-postası yerine adı veya kullanıcı adı yazar. Telefonda kooperatif sekmeleri (role göre 3–5) tek satıra sığar. Deneme modunda örnek kooperatifte iki süt toplayıcı vardır (Yeşilova ve Karapınar köyleri atanmış, Akçaşehir atanmamış); açılan hesaplar gerçek giriş yapamaz, "Ekranını önizle" ile denenir. **Veritabanı dosyası 37** (supabase/migrations/20270105000001_kooperatif_calisan.sql; 36. dosyadan sonra çalıştırılır): kooperatif_yetkilileri tablosuna id, ad, telefon, aktif, ana ve atama sütunları; kooperatif_uyeleri.toplayici_id; toplayıcı için satır güvenliği (yalnız atanan üyeler ile onların sütü, kayıt geçmişi, itirazı ve ayrı süt bildirimi; fiyat tablosu, üye ekleme/düzenleme ve süt silme yalnız yönetici); koop_sut_kaydet'te toplayıcı kuralları (son 3 gün, atanmış üye, kaydedileni değiştirememe); kooperatif_bilgisi'ne çalışan bilgisi ve pasif durumu; koop_calisanlar, koop_calisan_ac, koop_calisan_guncelle, koop_calisan_sifre, koop_calisan_sil, koop_uye_ata; kooperatif_yetkilileri'nin Realtime yayınına eklenmesi (tablonun birincil anahtarı e-posta yerine id yapıldı; böylece silinen satırla canlı yayında kişisel bilgi gitmez). Dosya çalıştırılmadan uygulama eskisi gibi çalışır (Çalışanlar sekmesi görünmez, üye formunda toplayıcı alanı çıkmaz). Testler: supabase/tests/kooperatif_7_testleri.sql (15; RLS 45, kooperatif 11+11+16+11+5+6 yeniden geçti), birim testleri (4 yeni), tests/e2e/koopcalisan.js (13; deneme modu ve sahte Supabase). **Sırada:** çalışanın konumu ve harita (43.5.10 "Konum" maddesi). Bölüm 43.5.10'daki "canlı takip yok" kararı, işletme sahibinin "çalışanın telefonundan konumu görebilsin, nereye gitmiş sütü almaya, bir harita olsun" isteğiyle yeniden ele alınacak; konumun yalnız "Toplamaya başla / bitir" arasında ve çalışanın onayıyla alınması önerilir. Karar işletme sahibinindir.
>
> **Sürüm 5.0 – uygulamada yapılan (23 Aralık 2026):** **Süt toplayıcı davet kodu** (işletme sahibinin isteği). Çalışan ekle'de süt toplayıcı için "Davet koduyla" (varsayılan) veya "Ben açayım" (önceki yöntem) seçilir. Kod XXXX-XXXX biçimindedir, 3 gün geçerli ve tek kullanımlıktır; yalnız verildiği anda görünür, veritabanında yalnız özeti saklanır. Yönetici WhatsApp ile gönderir, bekleyen daveti yeniler (eski kod geçersiz olur) veya iptal eder; en çok 50 bekleyen davet olur. Sütçü kodu yazınca adını ve kooperatifini görür, kullanıcı adını ve şifresini belirler, süt toplama ekranına girer. Koddan açılan hesap her zaman süt toplayıcıdır, yönetici olamaz. Kooperatif pasifse veya kodu veren yönetici artık etkin değilse kod geçmez. Aynı bağlantıdan saatte en çok 20 yanlış kod denenir. İki kişi aynı kodu aynı anda kullanırsa yalnız biri hesap açar. Başka hesap açıkken önce çıkış istenir. Üye atamasını yine yönetici yapar. Testler: sutcu_davet_testleri.sql, sutcu_davet_es_zaman.sh, sutcudavet.js (10), sutcuDavet.test.ts (6).
>
> **Sürüm 3.94 – uygulamada yapılan (canlı sitede çalışıyor):** **Kooperatifin parası: depo, yem satışı, üye carisi, ödeme listesi ve tank doluluğu (43.5.8, 43.5.9, 43.5.12; 43.5.13 adım 4'ün ilk kısmı).** İşletme sahibinin isteği: "kooperatif tarafında finans ve cari kısımları eksik gibi duruyor; depodaki yem stoğunu da görsün; işletmedeki süt tankının da doluluk seviyesini görsün." **(1) Depo sekmesi (yalnız yönetici):** yem fiyat listesindeki her kalemin stoğu (torba / kg / balya), durumu (Yeterli / Azaldı / Bitti / Eksiye düştü / Kayıt yok), son 30 günün satışına göre "kaç gün yeter", son sayım ve son alış; üstte bu ayki ve bugünkü satış ile azalan yem sayısı; Excel. Kaleme dokununca hareketler her satırdan sonra kalan stokla listelenir; **Yem sat, Fabrikadan alış** (isteğe bağlı birim maliyet), **Sayım, Fire / kayıp, Düzeltme** (nedeni zorunlu) girilir ve kritik seviye yazılır. Sayımda sayılan miktar yazılır, fark gösterilir; stok o andan sonra sayılandan yürür (sayımdan önceki bir kaydın sonradan iptali stoğu değiştirmez). **(2) Yem satışı:** üye, yem (güncel fiyat önden gelir, değiştirilebilir), miktar, **Cariye yaz / Peşin**, **Depodan aldı / Araçla götürüldü**, tarih ve not; tutar yazarken hesaplanır, stok eksiye düşecekse uyarır. Cariye yazılan satış üyenin carisine borç olarak düşer; peşin satış cariye yazılmaz. Satışlar listesi ay ve üyeye göre süzülür, Excel'e indirilir. **(3) Kayıt silinmez:** depo hareketi, satış ve cari kaydı yalnız gerekçeyle **iptal** edilir (kimin, ne zaman, neden iptal ettiği görünür); satış iptali depo ve cari satırını da geri alır. İleri tarihe ve bir yıldan eski tarihe kayıt girilmez. **(4) Finans › Cari hesaplar:** her üyenin süt bedeli, yem, diğer (ödeme, avans, kesinti, tahsilat, devreden, düzeltme) ve bakiyesi (Alacaklı / Borçlu / Kapalı); üstte üyelere ödenecek toplam ve üyelerin borcu; arama, Hepsi / Borçlu / Alacaklı süzgeci, Excel ve yazdırma. Süt bedeli kayıt olarak tutulmaz; cari başlangıcından beri her ayın sütü (litre) Aylık hesaptaki o ayın fiyatıyla çarpılır (fiyatı girilmemiş geçmiş ay için uyarı ve Aylık hesaba bağlantı çıkar). Cari başlangıcı ilk süt kaydının ayının biri olarak gelir ve ilk para kaydında sabitlenir; yönetici, öncesinde kayıt kalmayacak şekilde değiştirebilir. **(5) Üye ekstresi:** satıra veya üye ayrıntısındaki "Cari hesabı ve ekstresi" düğmesine dokununca açılır: bakiye ve özet; **Ödeme yap** (önerilen tutar: bu ayın sütü hariç bakiye), **Tahsilat al, Avans ver, Kesinti, Devreden bakiye** (eski hesaptan gelen alacak veya borç; üye başına bir kez), **Düzeltme**. Her ayın sütü tek satırdır (biten ay ayın son gününde, bu ay "şimdiye kadar"); her satırdan sonra bakiye yazar; iptal edilen kayıt gerekçesiyle görünür ama bakiyeyi değiştirmez; Excel. Kesinti "Bütün aktif üyeler" seçilerek tek seferde yazılır (ör. aidat). **(6) Finans › Ödeme listesi:** seçilen ayın sonuna kadarki süt bedelinden bütün cari kayıtları (yem, avans, kesinti, yapılmış ödemeler) düşülür; sonraki ayların sütü henüz ödenmez. Borcu sütünden fazla olan üye ödeme almaz, borcu devreder. Excel ve yazdırma; işaretli üyeler için **"Ödendi işaretle"** tarih ve açıklamayla her üyenin carisine ödeme yazar ve liste sıfırlanır. Aylık hesap Finans'ın üçüncü sekmesine taşındı (üst menüde Depo ve Finans var). **(7) Tank doluluğu (çiftçinin izniyle):** çiftlik sahibi Ayarlar › Kooperatifim'de **"Tank doluluğumu kooperatif görsün"** anahtarını açarsa kooperatif o çiftliğin süt tankındaki tahmini litreyi, kapasiteyi ve son kayıt zamanını görür (Bölüm 43.5.12). Kooperatif Özet'inde "Üyelerin tank doluluğu" kartı en dolu tankı üstte gösterir (%90 ve üstüne "dolmak üzere" rozeti; son kayıt 36 saatten eskiyse "güncel olmayabilir"); Süt alımı çizelgesinde ve üye ayrıntısında küçük gösterge vardır. Süt toplayıcı yalnız kendisine atanan üyelerin tankını görür (rota planı için); Depo ve Finans'ı görmez. Çiftçi anahtarı açınca, kapatınca veya bağlantıyı kaldırınca kooperatif paneli anında güncellenir. **(8) Canlı:** başka bir yönetici satış, depo hareketi veya cari kaydı girince Depo ve Finans ekranları kendiliğinden yenilenir. Deneme modunda örnek kooperatifte iki aylık geçmiş vardır (fabrikadan alışlar, düzenli satışlar, ay sonu sayımı, aidat, avans, devreden bakiyeler, iki ay önceki sütün ödemesi, borçlu bir üye) ve dört üyenin tankı görünür; örnek fiyatlar iki ay önce ₺18,50, geçen ay ₺19,00. **Veritabanı dosyası 38** (supabase/migrations/20270106000001_kooperatif_para.sql; 37. dosyadan sonra çalıştırılır): kooperatif_uyeleri.tank_paylas, ciftci_tank_paylas, koop_uye_tanklari (ciftci_kooperatiflerim'e tank_paylas sütunu); kooperatif_ayarlari (cari başlangıcı); kooperatif_depo_hareket, kooperatif_depo_ayar, kooperatif_yem_satis ve kooperatif_cari tabloları (yalnız yönetici okur; doğrudan yazma yoktur, yalnız işlevlerle yazılır); koop_depo_ozet, koop_depo_hareket_ekle, koop_depo_hareket_iptal, koop_depo_kritik, koop_yem_sat, koop_yem_satis_iptal, koop_cari_ekle, koop_cari_iptal, koop_cari_baslangic, koop_finans; Realtime yayını. Dosya çalıştırılmadan uygulama eskisi gibi çalışır (Depo ve Finans'ta çalıştırılacak dosyanın adı yazar; tank kartı ve çiftçinin anahtarı görünmez; Aylık hesap çalışır). Testler: supabase/tests/kooperatif_8_testleri.sql (8; RLS 45, kooperatif 11+11+16+11+5+6+15 yeniden geçti), birim testleri (20 yeni), tests/e2e/kooppara.js (12; deneme modu ve sahte Supabase). **Sırada (karar işletme sahibinde):** çiftçinin yem teslimini onaylaması ve teslim alınan yemin stoğuna kendiliğinden eklenmesi; kooperatifin ödemelerinin ve yem borcunun çiftçinin Kooperatif karnesine kendiliğinden yazılması; hakediş pusulası; Depo ve Muhasebe rolleri; çiftçi izin verirse kooperatifin çiftliğin kendi yem stoğunu görmesi.
>
> **Sürüm 4.92 – uygulamada yapılan (canlı sitede çalışıyor; 23 Aralık 2026):** **Ödeme iki kez yazılmaz.** Ödeme, avans, tahsilat, kesinti ve kalite primi bir işlem numarasıyla gönderilir. Sunucu yazdıktan sonra cevap kaybolursa ekran "kayıt yazılmış olabilir, önce üyenin hesabına bakın" der; aynı bilgilerle yeniden Kaydet aynı numarayla gider ve ikinci kez yazılmaz. Bilerek girilen ikinci aynı ödeme ayrı kayıttır. 75. dosya 23 Aralık 2026'da çalıştırıldı, koruma açık; yem satışı ve çiftçi tarafındaki kayıtlar kapsam dışıdır. Geçici sunucu hatasında yönetici artık çiftçi sayılmaz.
>
> **Sürüm 4.93 – uygulamada yapılan (canlı sitede çalışıyor; 23 Aralık 2026):** 4.92'deki "aynı bilgilerle yeniden Kaydet aynı numarayla gider" kuralı **değişti**. Cevabı gelmeyen bir para kaydı varken yeni kayıt gönderilmez; önce o kaydın yazılıp yazılmadığı sunucuya sorulur. **Yazılmamışsa** numarası kapatılır (geciken istek artık yazamaz) ve yeni kayıt gider. **Yazılmışsa** "Şimdiki kayıt bundan ayrı, yeni bir kayıt mı?" diye sorulur: "Vazgeç" ikinci kez yazmaz, "Evet, yeni kayıt" ayrı kayıt yazar. **Sonuç öğrenilemezse** (bağlantı yok) kayıt gönderilmez. Süre sınırı yoktur; iz kullanıcıya özeldir, telefonda üye adı ve tutar tutulmaz. Sorgu 76. dosyayla çalışır.
>
> **Sürüm 4.97 – uygulamada yapılan (canlı sitede çalışıyor; 23 Aralık 2026):** Yazılmamış ödeme numarası kapatılırken yerine geçecek **tek** numarayı sunucu verir; iki sekme de aynı numarayı kullanır ve ödeme bir kez yazılır. İçerik farklıysa ikinci kayıt yazılmadan sorulur; bilerek girilen ikinci ödeme onayla yazılır. Sunucunun cevabı boş, eksik ya da tanınmayan biçimdeyse sonuç **bilinmiyor** sayılır ve yeni ödeme gönderilmez. Telefondaki ödeme izleri okunamıyorsa bu da kullanıcıya sorulur. Yalnız 4xx cevaplar (408 ve 499 dışında) kesin ret sayılır.
>
> **Sürüm 4.98 – uygulamada yapılan (canlı sitede çalışıyor; 23 Aralık 2026):** "Bitti" bilgisi ödemenin izinin üzerine tek adımda yazılır; yazılamazsa "sonucu bilinmiyor" izi durur ve ikinci ödeme gitmez, sorulur. Kopma olmadan yazılan ödeme için de 10 dakikalık iz bırakılır: aynı içerik başka sekmede kaydedilirse sorulur. İzde ad ve tutar yoktur. **Sırada:** 50.000'den çok cari harekette bakiyenin sunucuda toplanması (bugün uygulama eksik okuduğunu söyler).
>
> **Sürüm 5.1 – uygulamada yapılan (23 Aralık 2026):** İki sekme aynı ödemeyi **ilk kez aynı anda** gönderirse de tek satır yazılır: aynı yöneticinin para kayıtları tarayıcı kilidiyle sıraya girer, ikincisi birincinin yazdığını görüp sorar. Sıra 30 saniyede gelmezse kayıt gönderilmez ve söylenir. Kilit desteklenmeyen tarayıcıda, iz yazıldıktan sonra yeniden bakılır; başka sekmenin yeni izi varsa gönderilmez. İz telefona yazılamıyorsa göndermeden önce sorulur. Toplu ödemede üye sırası farklı olsa da aynı ödeme tanınır. Bilerek girilen ikinci ödeme engellenmez.
>
> **Sürüm 5.2 – uygulamada yapılan (23 Aralık 2026):** Tek ödeme güvencesi artık tarayıcı kilidine bağlı değildir. Aynı yönetici son on dakikada aynı kaydı (tür, tarih, açıklama, üyeler, tutarlar) başka işlem numarasıyla yazdıysa ve bu sekme onu bilmiyorsa sunucu (82. dosya, koop_cari_ekle_tekil) yazmaz, benzerini söyler; uygulama sorar. "Evet, yeni kayıt" denirse ikinci ödeme yazılır; aynı sekmede bilerek girilen ikinci ödeme sorulmaz. 82. dosya henüz yoksa ve tarayıcı sekmeleri sıraya koyamıyorsa kayıt gönderilmeden önce sorulur. Başka yöneticinin aynı ödemesi sorulmaz.
>
> **Sürüm 5.3 – uygulamada yapılan (23 Aralık 2026):** Uyarıyı görmek onay değildir. "Vazgeç" ya da pencereyi kapatmak hiçbir izin bırakmaz; aynı kayıt yeniden kaydedilirse yeniden sorulur. "Evet, yeni kayıt" yalnız sorulan içeriğin tek gönderimi içindir: yazılınca, reddedilince ya da bağlantı kopunca biter. Sonucu bilinmeyen önceki kaydın izi vazgeçince silinmez.
>
> **Sürüm 3.95 – uygulamada yapılan (canlı sitede çalışıyor):** **Kooperatif fiyatı belirler, çiftçi borsa gibi görür (43.5.13 adım 3).** İşletme sahibinin isteği: "kooperatifle çiftçinin hesabını bağladık; kooperatif hesabından yem fiyatı girdim, müşteri hesabında değişti ama çiftçi de fiyat değiştirebiliyor. Değişiklik yapamasın, çünkü kooperatif belirliyor; müşteri orayı borsa gibi görsün yemleri ve süt fiyatlarını; kooperatife bağlı değilse kendisi girsin eskisi gibi." **(1) Süt fiyatı kooperatiften:** kooperatifin Finans › Aylık hesap'ta girdiği ayın süt fiyatı bağlı çiftliğin fiyat listesine o ayın 1'inden geçerli olarak yazılır (açıklama: "\<kooperatif\> – \<ay\> süt fiyatı"); fiyat değişince düzelir, silinince kalkar. Üyenin kooperatifteki başlangıcından (üye kaydı veya ilk süt kaydı) önceki aylar yazılmaz. Kooperatif bu ayın fiyatını açıklamadıysa önceki ayınki geçerlidir ve fiyat listesinde "Kasım 2026 fiyatı • Aralık fiyatı henüz açıklanmadı" yazar. **(2) Yem fiyatı kooperatiften:** 3.90'daki gibi süt / besi / buzağı yemi olarak işaretli torba fiyatı yazılır; artık çiftçinin aynı gün girdiği fiyat kooperatifin yazmasını engellemez. Kooperatif fiyatının geçerli olduğu tarihten sonraya çiftçinin önceden girdiği fiyatlar kalkar (listenin son değeri hep kooperatifinki); bağlanmadan önceki fiyat geçmişine dokunulmaz. Çiftlik bağlanınca kooperatifin güncel fiyatları hemen yazılır. **(3) Kilit:** bağlı ve aktif üyeyken kooperatifin fiyatını verdiği kalemler (süt; kooperatifin sattığı yem türleri) Fiyat listesinde "Kooperatif" rozetiyle gösterilir: "Yeni fiyat" düğmesi yoktur, Fiyat gir formunda bu kalemler çıkmaz, üstte "… fiyatını \<kooperatif\> belirler" notu durur. Veritabanı da çiftçinin bu kalemleri girmesini veya değiştirmesini reddeder. Yem alımında bu kalemler için "Fiyat listesini bu fiyatla güncelle" çıkmaz ("Liste fiyatını kooperatifiniz belirler; bu alım yazdığınız fiyatla kaydedilir"); alımın kendi fiyatı serbesttir (başka yerden alım olabilir). Kooperatifin satmadığı yem ve dana bıçak fiyatı çiftçide serbesttir. Bağlantı kalkınca, kooperatif üyeyi pasife alınca veya o yemi satmayı bırakınca kilit kalkar; kooperatif fiyatları geçmişte kalır. **(4) Borsa görünümü:** fiyat kartlarında değişim yeşil/kırmızı ▲▼ ile, kooperatifin ürün adı ve canlı güncelleme; ana sayfanın fiyat şeridinde bu kalemler "Kooperatif • tarih" (süt için ay adı) diye işaretlenir; Fiyat sayfasında kooperatifin kart olarak görünmeyen diğer yemleri (saman, arpa…) canlı pano olarak durur. Ayarlar › Kooperatifim'de "Süt ve yem fiyatlarınızı kooperatifiniz belirler" notu çıkar. Kooperatif fiyatı değiştirince çiftçinin ekranı sayfa yenilenmeden güncellenir. **(5) Kooperatif tarafında finans yalnız yöneticide:** işletme sahibinin "finans ve cari kısmını sadece kooperatif yöneticisi görsün" isteği 3.94'te zaten böyledir ve denetlendi: Depo, Finans (cari, ekstre, ödeme listesi, Aylık hesap) ve süt fiyatı yalnız yöneticiye açıktır; süt toplayıcıda bu sekmeler yoktur, adres elle yazılsa Özet'e döner; veritabanı işlevleri ve tablolar yönetici olmayanı reddeder. Deneme modunda örnek kooperatife bağlanınca aynı kurallar çalışır (örnek kooperatifin süt ve yem fiyatları çiftliğin listesine yazılır). **Veritabanı dosyası 39** (supabase/migrations/20270107000001_kooperatif_fiyat_kilidi.sql; 37. dosyadan sonra, 38'den bağımsız): \_koop_uye_bas, \_koop_fiyat_kilitli, ciftci_fiyat_kilitleri (çiftliğin kilitli kalemleri), \_koop_fiyat_yaz, \_koop_uye_fiyat_esitle; kooperatif_fiyatlari → çiftliğe yazan tetikleyici, kooperatif_yem_fiyatlari tetikleyicisinin yenisi, bağlanınca eşitleyen tetikleyici ve price_entries kilidi; çalıştırılınca şu an bağlı çiftlikler bir kez eşitlenir. Dosya çalıştırılmadan uygulama çalışır: yem kilidi yalnız ekranda olur (kooperatifin yem listesinden), süt fiyatı kilitlenmez. Testler: supabase/tests/kooperatif_9_testleri.sql (7; önceki bütün veritabanı testleri yeniden geçti), birim testleri (5 yeni), tests/e2e/fiyatkilidi.js (10; deneme modu ve sahte Supabase).
>
> **Sürüm 3.96 – uygulamada yapılan (canlı sitede çalışıyor):** **Torba ağırlığı da kooperatiften (43.5.13 adım 3).** İşletme sahibinin onayı: "evet öyle yapalım ama bunlar kooperatife bağlı iken böyle olacak; kooperatif bu uygulamayı kullanmıyorsa kendi girecek." Kooperatifin belirlediği yem fiyatı, kooperatifin torbasının ağırlığıyla birlikte gelir (ör. kooperatif buzağı yemini 40 kg'lık torbada satıyorsa): **(1)** Fiyat listesi kartında ve ana sayfanın fiyat şeridinde "₺/torba • 40 kg torba" yazar (önceden her zaman 50 kg yazıyordu). **(2)** Değişim yüzdesi torba ağırlığı değiştiyse kilogram fiyatıyla hesaplanır (50 kg'lık ₺890'dan 40 kg'lık ₺820'ye geçiş düşüş değil, kilogramda %15,2 artıştır). **(3)** Yem alımında liste fiyatı yemin kendi torbasına çevrilerek önerilir (yem kartı 50 kg ise ₺820 × 50 / 40 = ₺1.025; altında "Listede 40 kg'lık ₺820" yazar); yem ayrıntısındaki "Liste fiyatı" da "₺820 / 40 kg torba" diye gösterilir; alımı olmayan yemin kilogram maliyeti de kooperatifin torba ağırlığıyla hesaplanır. **(4)** Ana sayfadaki oran "1 torba (40 kg) süt yemi = … kg süt" olur. Torba ağırlığı yalnız kooperatifin yazdığı fiyatta bulunur; kooperatife bağlı olmayan (veya kooperatifi uygulamayı kullanmayan) çiftlik fiyatını eskisi gibi kendisi girer ve torba 50 kg sayılır. Veritabanı değişikliği yoktur: torba ağırlığını 39. dosya zaten fiyat listesine (price_entries.torba_kg) yazıyordu; uygulama artık onu okur. Testler: birim testleri (2 yeni), tests/e2e/fiyatkilidi.js'e torba ağırlığı denetimleri eklendi.
>
> **Sürüm 3.97 – uygulamada yapılan (canlı sitede çalışıyor):** **Süt toplayıcının konumu mesai saatlerinde; mesai saatleri kurulumda (43.5.13 adım 5 – konum ve harita, Seçenek A).** İşletme sahibinin isteği: "şu konum işini de yapalım; mesai saatlerinde görsün, mesai saatlerini de kurulumu yaparken girdi yapsın." **(1) Mesai saatleri:** kooperatif yöneticisi gerçek hesapta ilk girdiğinde "Kooperatif kurulumu: mesai saatleri" penceresi açılır: mesai günleri (Pzt–Paz, ayrı ayrı seçilir) ve başlangıç–bitiş saati (varsayılan Pazartesi–Cumartesi 06:00–18:00). "Sonra" denirse o oturumda bir daha sorulmaz; başlangıç rehberi kurulumdan sonra önerilir. Mesai Çalışanlar › "Mesai saatleri" kartından her zaman değiştirilir; kartta "Şu an mesai / Mesai dışı" yazar. Saatler Türkiye saatiyle hesaplanır (başlangıç dahil, bitiş hariç); mesai girilmeden hiç konum alınmaz. **(2) Toplayıcının onayı:** süt toplayıcı uygulamayı açınca "Konum paylaşımı" penceresi çıkar (aydınlatma: konum yalnız mesai saatlerinde ve uygulama açıkken birkaç dakikada bir ve süt kaydı anında alınır; mesai dışında ve uygulama kapalıyken alınmaz; yalnız kooperatif yöneticileri görür; 90 gün sonra silinir; onay istendiği zaman geri alınır). "Okudum, onaylıyorum" denmeden konum alınmaz; telefon ayrıca konum izni ister. **(3) Paylaşım:** onaylı toplayıcının ekranının üstünde mesai boyunca "Mesai saatinde konumunuz paylaşılıyor • son 10:42" şeridi durur; mesai dışında "Mesai dışı – konumunuz alınmıyor", onay yoksa "Konum paylaşımı kapalı – Oku ve onayla", izin verilmediyse nasıl açılacağı yazar. Uygulama açıkken konum en sık dakikada bir, ancak 3 dakikadan sonra 30 m'den fazla yer değiştirdiyse ya da 10 dakika geçtiyse gönderilir; uygulama arka plana geçince durur. Süt kaydedilince o anın konumu "süt kaydı" olarak (tek üyeyse üye adıyla) gönderilir. Telefon cepte kilitliyken konum alınmaz (tarayıcı izin vermez; sürekli takip mobil uygulamayla, Seçenek B). **(4) Yöneticinin haritası:** Çalışanlar › "Konumlar" kartında gün seçilir (bugün ve geriye 90 gün); her toplayıcı için renkli nokta, "Son konum 10:42 • 23 nokta • 4 süt kaydı • ~12 km" ya da "Konum onayı vermedi"; haritada her toplayıcının güzergâhı kendi renginde çizgi, süt kaydı noktaları belirgin, son konum adıyla etiketli; noktaya dokununca saat, üye ve doğruluk (±m). Toplayıcıya dokununca yalnız onun güzergâhı görünür. Bugün seçiliyken yeni konum gelince harita kendiliğinden yenilenir. Harita Leaflet ile çizilir, karolar OpenStreetMap'ten gelir ve atıf ("© OpenStreetMap katkıcıları") gösterilir; harita kodu yalnız bu kartta yüklenir (Bölüm 23.10 A istisnası). Yardım'a "Süt toplayıcının nerede olduğunu nasıl görürüm?" eklendi. Deneme modunda örnek kooperatifin iki toplayıcısının o günkü örnek güzergâhı (mesai başından şimdiye) gösterilir; mesai düzenlenebilir. **Veritabanı dosyası 40** (supabase/migrations/20270108000001_kooperatif_konum.sql; 37. dosyadan sonra, 38 ve 39'dan bağımsız): kooperatif_mesai tablosu ve koop_mesai_kaydet (yalnız yönetici); kooperatif_yetkilileri.konum_onay; kooperatif_konum tablosu (yalnız yönetici okur, doğrudan yazılamaz); koop_konum_ben, koop_konum_onay, koop_konum_ekle (yalnız onaylı süt toplayıcı, yalnız mesaide; ara nokta dakikada birden sık ve günde 1500'den fazla alınmaz; 90 günden eski kayıtlar silinir) ve koop_konumlar (yöneticinin günlük haritası). Dosya çalıştırılmadan uygulama çalışır: kurulumda mesai sorulmaz, Çalışanlar'da dosya notu çıkar, toplayıcıda şerit görünmez. Henüz yapılmayan (sıradaki): üyenin toplama noktası ve "uzak kayıt" işareti, vardiya başlat/bitir, durak sırası, mobil uygulamayla sürekli takip, kooperatifin kendi aydınlatma metni. Testler: supabase/tests/kooperatif_10_testleri.sql (7), birim testleri (4 yeni), tests/e2e/konum.js (12; deneme modu ve sahte Supabase: kurulum, harita, onay, ara nokta ve süt kaydı anı, onayın geri alınması, mesai dışı). (Güncelleme, Sürüm 4.54: toplama noktası ve uzak kayıt Sürüm 3.98'de, durak sırası 3.99'da yapıldı.)
>
> **Sürüm 5.34 – canlıda (29 Aralık 2026; 96. veritabanı dosyası aynı gün çalıştırıldı):** **Eski konumlar her gece silinir** (işletme sahibinin onayı, 29 Aralık 2026). 3.97'deki silme yalnız aynı kooperatifte yeni konum gelince çalışıyordu; toplamayı bırakan kooperatifte eski konumlar kalıyordu. Artık her gece 04.40'ta (Türkiye) bütün kooperatiflerde 89 günü geçen konum silinir, böylece hiçbiri 90 günü aşmaz. Konum eklenirken yapılan silme sürer. Üyenin toplama noktası konum kaydı değildir, silinmez. Ekrandaki "90 gün sonra kendiliğinden silinir" yazısı değişmedi.
>
> **Sürüm 5.36 – uygulamada yapılan (30 Aralık 2026; canlıda; veritabanı dosyası yok):** **Depo › Satışlar içinde bulunulan ayla açılır.** Gelecek aya planlanmış, henüz teslim edilmemiş yem varsa liste o ayı açıyor ve "Bu ay satış yok" yazıyordu. Bekleyen gönderi satış sayılmaz, bu yüzden ay seçimine de girmez. Yalnız görüntüydü: planlanan yem teslim edilene kadar depodan düşmez, cariye yazılmaz; ödeme listesi etkilenmez.
>
> **Sürüm 3.98 – uygulamada yapılan (canlı sitede çalışıyor):** **Üyenin toplama noktası ve "uzak kayıt" işareti (43.5.13 adım 5 – konum; 3.97'nin devamı).** İşletme sahibi 3.97'den sonra önerilen bu işi onayladı ("olur devam et"). **(1) Toplama noktası:** süt toplayıcı bir üyenin sütünü ilk kez kaydettiği yer (konum doğruluğu 100 m'den iyiyse), o üyenin toplama noktası olarak **önerilir**. Yönetici Çalışanlar › Konumlar kartının altındaki "Toplama noktaları" bölümünde "Onay bekleyen N toplama noktası" listesinde öneriyi **Onayla** (doğruysa) ya da **Kaldır** (yanlışsa; sonraki süt kaydı yeniden önerir). Haritada toplama noktaları ev işaretiyle, öneriler kesik çizgili ev işaretiyle görünür. Bölüm 43'teki "çiftçi çiftlik konumunu isteğe bağlı paylaşırsa" maddesinin yerine bu yol seçildi: çiftçinin uygulamayı kullanması ve konum paylaşması gerekmez, nokta kooperatifin kendi süt kaydından gelir ve yönetici onaylar (çiftçinin kendi paylaşımı ileride eklenebilir). **(2) Uzak kayıt:** üyenin onaylı toplama noktası varsa, süt kaydının yapıldığı yer bu noktaya sınırdan uzaksa kayıt "uzak kayıt" olarak işaretlenir; konum doğruluğu payı (±m) düşülerek hesaplanır, yanlış alarm olmasın. Bu bir uyarıdır, süt kaydını engellemez. Haritada uzak kayıt kırmızı halkalı görünür ve üyenin noktasına kırmızı kesik çizgiyle bağlanır; toplayıcının satırında "1 uzak kayıt" yazar; "Toplama noktaları" bölümünde "Bugün N süt kaydı üyenin toplama noktasından uzakta yapıldı" başlığıyla üye, saat, toplayıcı ve uzaklık ("noktaya 1,6 km") listelenir. Üye gerçekten başka yerde süt veriyorsa "Noktayı buraya taşı" ile toplama noktası o kaydın yerine alınır. **(3) Sınır:** "Uzak kayıt sınırı" seçimi (500 m, 1 km – varsayılan, 2 km, 5 km); değişince o kooperatifin bütün süt kayıtları yeniden hesaplanır. Mesai girilmeden sınır kaydedilmez. Toplama noktasını, uzak kayıtları ve sınırı yalnız yönetici görür ve değiştirir. Yardım'a "'Uzak kayıt' ne demek, toplama noktası nasıl onaylanır?" eklendi. Deneme modunda örnek üyelerin toplama noktaları süt kaydı duraklarının yanındadır; 108 İbrahim Koç'un kaydı "uzak kayıt" (1,6 km), 109 Hatice Kurt'un noktası onay bekler; onaylama, taşıma ve sınır bu tarayıcıda denenir. **Veritabanı dosyası 41** (supabase/migrations/20270109000001_kooperatif_toplama_noktasi.sql; 40. dosyadan sonra): kooperatif_uyeleri'ne nokta_lat, nokta_lng, nokta_onay, nokta_zaman; kooperatif_mesai'ye uzak_m (100 m – 20 km, varsayılan 1000); kooperatif_konum'a mesafe_m ve uzak; koop_konum_ekle (imza aynı) öneri ve uzak işaretini yazar; yeni koop_uye_nokta (yönetici: onayla, taşı, kaldır; eski kayıtlar yeniden hesaplanır) ve koop_uzak_sinir_kaydet; koop_konumlar uzak kayıtları ve toplama noktalarını da döndürür. Dosya çalıştırılmadan harita eskisi gibi çalışır; "Toplama noktaları" bölümü yerine dosya notu çıkar. Henüz yapılmayan (sıradaki): vardiya başlat/bitir, durak sırası, toplama noktasını haritada elle taşıma, çiftçinin kendi konum paylaşımı, mobil uygulamayla sürekli takip, kooperatifin kendi aydınlatma metni. Testler: supabase/tests/kooperatif_11_testleri.sql (5; kooperatif_10 mesai karşılaştırması yeni alanla uyumlu yapıldı), birim testleri (3 yeni), tests/e2e/konum.js (15; deneme modunda ve sahte Supabase'te uzak kayıt, onaylama, taşıma, sınır; 41. dosya yokken not). (Güncelleme, Sürüm 4.54: durak sırası Sürüm 3.99'da yapıldı.)
>
> **Sürüm 3.99 – uygulamada yapılan (canlı sitede çalışıyor):** **Süt toplama rotaları ve toplayıcının günlük rota ekranı (43.5.13 adım 5 – saha; işletme sahibinin "3 uygulama" tarifinin ilk kısmı).** İşletme sahibinin kararları: rotalar genellikle her gün aynıdır ama değişebilir; sabah ve akşam rotası olabilir, günlük, 2 günde bir veya güne bağlı olmadan ("adam çıktığında başlar, devam eder"); bir çiftçi yalnız bir rotada olur. **(1) Yönetici – Rotalar sekmesi** (çalışan özelliği açıkken): üst kutularda üye sayısı, rotalardaki üye, **rotasız üye** (dokununca liste) ve bugün planlı rota sayısı; toplayıcıya göre süzme; her rota kartında ad, toplayıcı, plan ("Sabah • Her gün"), durum rozeti (Başlamadı / Yolda – saat / Bitti – saat / Tamamlandı / Bugün plan dışı / Pasif), durak sayısı ve planlanan km, **bugünkü ilerleme** ("3/4 durak • 443 kg • %75", sıradaki durak) ve son 7 günün küçük süt çubukları. "Rota ekle"/"Düzenle": ad, süt toplayıcı, vakit (Sabah / Akşam / Gün içinde), sıklık (Her gün / 2 günde bir – ilk toplama günüyle / Seçili günler – gün düğmeleri / Serbest – gerektiğinde), rota kullanımda anahtarı, sil (üyelerin toplayıcısı değişmez, rotasız kalırlar). Toplayıcı değişirse rotadaki bütün üyelerin toplayıcısı da değişir (uyarı gösterilir). **Rota sayfası:** Bugün kartı (ilerleme, başlama/bitiş saati, sıradaki durak, konumdan toplayıcının bugün gittiği yol km), **Duraklar** (uğrama sırasıyla; ↑ ↓ ile sıra, ✕ ile çıkarma, bugün alınan kg), **Durak ekle** (arama; köy adına dokununca o köyün rotasız üyeleri seçilir; başka rotadaki üye seçilirse "o rotadan çıkar", başka toplayıcının üyesiyse "bu rotanın toplayıcısına geçer" uyarısı), **Harita** (duraklar numaralı, alınanlar dolu, sıradaki sarı halkalı, aralarında kesik çizgi; planlanan yol = duraklar arası düz mesafe; toplama noktası olmayan durak sayısı yazar – nokta 3.98'deki gibi ilk süt kaydından gelir) ve **Son 14 gün** (gün gün uğranan durak ve toplanan kg). **(2) Süt toplayıcı – Özet'te "Bugünkü rotalarım":** yalnız kendi etkin rotaları (bugün planlı olanlar önce, sabah → gün içi → akşam), ilerleme, ilk/sıradaki durak; **"Toplamaya başla"** deyince Süt alımı o rotanın sırasıyla açılır; yoldayken "Devam et" ve **"Bitir"**, bitmişse "Yeniden başla". Rotanın günü olmasa da başlatılabilir. **(3) Süt alımı – Rota seçimi** (toplayıcıda ve yöneticide): "Bütün üyeler", her rota, "Rotasız üyeler". Rota seçilince üyeler durak sırasıyla (Sıra 1, 2, 3…) listelenir, sütü girilen durağın numarası dolar, **sıradaki durak vurgulanır** ve "Sıradaki" etiketi taşır; üstte rota çubuğu (sıradaki durak, ilerleme, Başla/Bitir). Toplayıcı "Toplamaya başla" demeden rotadan süt kaydederse rota o gün başlamış sayılır. Yönetici toplayıcı önizlemesinde de aynısını görür. **Bugün tamamlanan durak = o gün sütü girilen üye**; ayrı bir "uğradım" düğmesi yok. **Sınır:** kooperatif süt kaydı üye başına günde tektir (kooperatif_sut: üye + tarih); bu yüzden aynı üyeden sabah ve akşam ayrı kg tutulamaz – rotanın vakti şimdilik etikettir. Sabah/akşam ayrı kg için süt kaydı yapısı değişmeli (sıradaki işlerde). Deneme modunda 3 örnek rota vardır (Serkan Aksoy: "Yeşilova merkez" sabah her gün, "Yeşilova yayla" gün içinde 2 günde bir; Cemal Uçar: "Karapınar" sabah her gün, bugün 3/4) ve Akçaşehir'in 4 üyesi rotasızdır. Yardım'a "Süt toplama rotası nasıl kurulur?" eklendi. **Veritabanı dosyası 42** (supabase/migrations/20270110000001_kooperatif_rota.sql; 37. dosyadan sonra, 40/41'den bağımsız): kooperatif_rota (ad, toplayıcı, vakit, sıklık, günler, başlangıç, aktif), kooperatif_rota_durak (üye başına tek satır – bir üye tek rotada; sıra), kooperatif_sefer (rota + gün başına başla/bitiş); yönetici hepsini, toplayıcı yalnız kendi rotalarını görür, doğrudan yazma yok. Fonksiyonlar: koop_rota_kaydet, koop_rota_sil, koop_rota_duraklar (sırayı yazar, üyeyi başka rotadan taşır, toplayıcısını rotanınkine çevirir), koop_sefer (rotanın toplayıcısı veya yönetici; başla/bitir/yeniden başla), koop_rotalar (rotalar + seferler). Çalışanlar sayfasından üye başka toplayıcıya atanırsa rotasından düşer (tetikleyici). Dosya çalışınca her toplayıcıya atanmış üyelerinden köy ve üye no sırasıyla "\<ad\> rotası" kendiliğinden kurulur (rotası olmayan kooperatiflerde bir kez). Dosya çalıştırılmadan Rotalar sekmesinde dosya notu çıkar, Süt alımı eskisi gibi çalışır. Henüz yapılmayan (sıradaki): yem teslim akışı (yönetici "götürülecek yem" oluşturur – hangi üyeye kaç çuval – toplayıcıya atar, toplayıcı "Teslim ettim" der, çiftçinin uygulamasında görünür; bir sonraki sürüm), sabah/akşam ayrı süt kaydı, beklenen kg ve antibiyotik testi, karayolu km'si, durakları haritada sürükleyerek sıralama. Testler: supabase/tests/kooperatif_12_testleri.sql (6), birim testleri (src/domain/rota.test.ts, 10), tests/e2e/rota.js (13; deneme modunda yönetici ve toplayıcı önizlemesi, sahte Supabase'te parametreler, 42. dosya yokken not). (Güncelleme, Sürüm 4.54: yem teslimi 4.00, sabah/akşam ayrı kayıt 4.02, karayolu km'si 4.28'de yapıldı.)
>
> **Sürüm 4.00 – uygulamada yapılan (canlı sitede çalışıyor):** **Yem teslimi: götürülecek yem, çalışana atama, "Teslim ettim" ve çiftçide görünmesi (43.5.9 ve 43.5.13 adım 5 – saha; işletme sahibinin "3 uygulama" tarifinin ikinci kısmı).** İşletme sahibinin tarifi: yönetici "yem götürülecek" diye hangi müşteriye kaç çuval yem gideceğini oluşturur, sonra işçiye atar; işçi götürünce teslim edildi yapar; teslim edildikten sonra hayvan sahibinin arayüzünde görünür. **(1) Yönetici – Depo › Götürülecek** (Stok / Götürülecek (n) / Satışlar): bekleyen gönderiler gün sırasıyla (Bugün / Yarın / tarih; geçmiş gün "gecikti" rengiyle), üye, miktar, yem, köy ve götürecek kişi (seçilmemişse "Kimse" ve tek satırlık uyarı); altında toplam ve "Bugün teslim edilenler" (saat, teslim eden). **"Yem gönder"**: üye, yem, kaç torba, **kim götürecek** (üye seçilince üyenin süt toplayıcısı gelir; değiştirilebilir veya boş bırakılır), ne zaman (bugün – 60 gün sonrası), birim fiyat (liste fiyatı önerilir), ödeme (cariye yaz / peşin), not; tutar gösterilir. Kayıt **bekler**: depodan düşmez, cariye yazılmaz. Gönderiye dokununca: bilgiler, **götüreni değiştir**, **"Teslim edildi"** (yönetici de işaretleyebilir) ve gerekçeyle **iptal**. Teslimde bugünün tarihiyle depodan düşer, cariye ise üyenin carisine borç yazılır (normal yem satışıyla aynı satır) ve kayıt Satışlar'a geçer; bekleyen gönderi Satışlar listesinde ve satış toplamlarında görünmez. Satış ayrıntısında "Teslim eden" yazar. **(2) Çalışan – Özet'te "Götürülecek yem"** kartı: yalnız kendisine atanan bekleyen teslimler (üye, gün, köy, "5 torba Süt yemi (50 kg)", not) – **fiyat ve tutar görünmez**; her satırda **"Teslim ettim"** → "Teslim ettiniz mi?" onayı; altında "Bugün teslim ettiğiniz: …". **Süt alımı** satırında, bugün veya yarın götürülecek yemi olan üyenin yanında "N torba yem" rozeti çıkar; dokununca aynı onay açılır. Liste sayfa açıkken 90 saniyede bir ve uygulamaya dönünce yenilenir. Kart bekleyen ve bugün teslim yoksa görünmez. Yönetici toplayıcı önizlemesinde (deneme modunda) aynısını görür. **(3) Çiftçi – Yem sayfasında "Kooperatiften gelen yem"** (kooperatife bağlı çiftlikte; gösterilecek bir şey yoksa kart görünmez): **yolda** olanlar ("Yolda • bugün • Serkan Aksoy getirecek • ₺3.925 cariye") ve son 30 günde **teslim edilip henüz stoğa eklenmemiş** olanlar (ilk 2, "N teslim daha"). Çiftlik yöneticisi **"Stoğuma ekle"** der: yem alım formu teslimin bilgileriyle dolar (yem – önce fiyat kalemiyle, sonra adla eşlenir; torba ağırlığı aynıysa torba sayısı ve torba fiyatı, değilse kilogram ve kg fiyatı; cariye yazılmışsa "Kooperatiften", peşinse bayi olarak kooperatif adı); kaydedince stoğa girer ve karttan kalkar (alımın notundaki "koop:…" etiketinden tanınır). Personel kartı görür, ekleyemez. Deneme modunda 4 örnek gönderi vardır (Serkan Aksoy: Ahmet Yılmaz'a bugün 5 torba süt yemi, Mehmet Kaya'ya yarın 2 torba buzağı yemi; Cemal Uçar: Ayşe Demir'e bugün 8 torba; Hatice Kurt'a götürecek kişi seçilmemiş) ve araçla götürülmüş örnek satışlarda teslim eden yazar; deneme çiftliği (u1) bağlanınca yolda olanı ve teslimleri görür. Yardım'a "Üyeye yem nasıl götürülür, teslim nasıl işaretlenir?" eklendi. **Veritabanı dosyası 43** (supabase/migrations/20270111000001_kooperatif_yem_teslim.sql; 38. dosyadan sonra): kooperatif_yem_satis'e teslim_calisan_id, teslim_zaman, teslim_eden_ad; fonksiyonlar koop_yem_gonder (yalnız yönetici; durum "bekliyor", teslim "araçla"; götürecek kişi bu kooperatifin aktif çalışanı olmalı), koop_yem_gonderi_ata, koop_yem_teslim (yalnız atanan çalışan veya yönetici; depo ve cari satırlarını yazar; ikinci teslim yok), koop_yem_gorevlerim (çalışana atanan teslimler, fiyatsız) ve ciftci_yem_teslimleri (çiftliğin üyeliklerine yolda olan ve teslim edilen yem; iptaller görünmez). Bekleyen gönderinin iptali mevcut koop_yem_satis_iptal ile yapılır. Dosya çalıştırılmadan uygulama eskisi gibi çalışır: "Yem gönder" dosya adını yazar, çalışanda ve çiftçide kart çıkmaz. Henüz yapılmayan (sıradaki): çiftçinin teslimi onaylaması veya itiraz etmesi (durum "itiraz" hazır), teslim anında fotoğraf/imza (fotoğraf Sürüm 4.01'de yapıldı; çiftçi onayı yerine fotoğraf kararlaştırıldı), teslimin çiftçiye bildirim olarak gitmesi, depodan çıkış (yükleme) listesi, sabah/akşam ayrı süt kaydı. Testler: supabase/tests/kooperatif_13_testleri.sql (5), birim testleri (src/data/koopYemTeslim.test.ts, 8), tests/e2e/yemteslim.js (16; deneme modunda yönetici, toplayıcı önizlemesi ve çiftçi; sahte Supabase'te parametreler, 43. dosya yokken not).
>
> **Sürüm 4.01 – uygulamada yapılan (canlı sitede çalışıyor):** **Teslim yerinin fotoğrafı (43.5.9).** İşletme sahibinin kararı (13 Aralık 2026): çiftçi teslimi onaylamaz; yemi götüren çalışan, **yemi bıraktığı yerin fotoğrafını çeker**. **(1) Çalışan:** "Teslim ettim" → "Teslim ettiniz mi?" ekranında önce **"Bıraktığınız yerin fotoğrafını çekin"** düğmesi (telefonda doğrudan arka kamera açılır; "Yem torbaları ve bırakıldığı yer görünsün (ör. ahır kapısı)" açıklaması); fotoğraf çekilince önizleme, "Yeniden çek" ve **"Evet, teslim ettim"** çıkar. Fotoğrafsız teslim düğmesi yoktur. Fotoğraf telefonda küçültülür (en uzun kenar 1280 piksel, JPEG). **(2) Yönetici:** Depo › Satışlar'da teslim edilen satışın ayrıntısında **"Teslim yerinin fotoğrafı"** (dokununca büyür); fotoğrafsız teslimde "Bu teslimde fotoğraf yok". Yönetici Götürülecek'te "Teslim edildi" derken isteğe bağlı fotoğraf ekleyebilir (ofisten işaretlediği için zorunlu değildir). **(3) Çiftçi:** Yem sayfasındaki "Kooperatiften gelen yem" kartında teslim edilen yemin altında **"Bırakıldığı yer"**; dokununca fotoğraf, miktar, getiren ve saatle açılır. Deneme modunda çekilen fotoğraf bu tarayıcıda saklanır (son 12); örnek teslimlerde "Örnek teslim fotoğrafı" çizimi görünür. **Veritabanı dosyası 44** (supabase/migrations/20270112000001_kooperatif_teslim_foto.sql; 43. dosyadan sonra): kooperatif_yem_satis.teslim_foto; herkese kapalı **koop-teslim-foto** fotoğraf alanı (yol: kooperatif/kayıt/dosya.jpg, en çok 5 MB). Yükleyebilen: kooperatif yöneticisi ve o teslimi götürmekle görevli çalışan; görebilen: bunlar ve üyenin bağlı olduğu çiftliğin kullanıcıları (başka çalışan, başka çiftçi ve başka kooperatif göremez). koop_yem_teslim(p_id, p_foto): çalışan için fotoğraf zorunlu (yol o teslimin klasöründe olmalı ve dosya yüklenmiş olmalı), yönetici için isteğe bağlı; eski tek parametreli çağrı çalışana fotoğraf ister. ciftci_yem_teslimleri fotoğraf yolunu da verir. Dosya çalıştırılmadan uygulama eskisi gibi çalışır: fotoğraf alanı bulunamazsa teslim fotoğrafsız kaydedilir. Testler: supabase/tests/kooperatif_14_testleri.sql (4), kooperatif_13 (çalışan teslimi artık fotoğraf yoluyla), birim testi (koopYemTeslim.test.ts, 9), tests/e2e/yemteslim.js (19; fotoğrafsız teslim düğmesi yok, yönetici ve çiftçide fotoğraf, sahte Supabase'te yükleme yolu ve 44. dosya yokken fotoğrafsız kayıt).
>
> **Sürüm 4.02 – uygulamada yapılan (canlı sitede çalışıyor):** **Süt toplama düzeni: günde bir / sabah ve akşam / iki günde bir (43.5.13 adım 5 – saha).** İşletme sahibinin isteği (13 Aralık 2026): kooperatif kurulurken sütü nasıl topladığı sorulsun; sabah ve akşam ayrı, günlük veya iki günlük kayıt seçilebilsin; çiftçi yine kendi sütünü girebilsin ("kazan doluyor"). **(1) Kurulum:** Gerçek hesapta yönetici, mesai saatlerinden sonra (başlangıç rehberinden önce) **"Kooperatif kurulumu: süt toplama"** ekranında üç seçenekten birini seçer: **Günde bir kez**, **Sabah ve akşam**, **İki günde bir**. "Sonra (Süt alımı sayfasından seçerim)" denebilir; seçilmeyene günde bir kez geçerlidir. Sonradan Süt alımı'nın üstündeki **"Süt toplama: … • Değiştir"** satırından değiştirilir (çalışan yalnız düzeni görür). **(2) Sabah ve akşam:** Süt alımı'nda tarihin altında **Sağım: Sabah / Akşam** seçimi çıkar (saat 14'ten önce Sabah kendiliğinden seçilir; sabah veya akşam rotası seçilince sağım ona geçer). Sütun "Sabah (kg)" / "Akşam (kg)", soluk sayı dünkü aynı sağımdır; üyenin satırında öbür sağımın kilosu ("Akşam: 85 kg") yazar; alt çubukta seçili sağımın toplamı ve **günün toplamı**. Kaydedilince üyenin o günkü toplamı (sabah + akşam) kendiliğinden hesaplanıp kooperatif_sut'a yazılır; karne, cari, aylık hesap, itiraz ve çiftçinin "Kooperatif ölçümü" eskisi gibi günün toplamından çalışır. Kayıt geçmişine "Akşam sütü eklendi" veya "Sabah sütü: \<gerekçe\>" düşer. Toplayıcı kaydettiği sağımı değiştiremez (yönetici düzeltir); Agrovia'ya bağlı üyede kayıtlı sağımı değiştirmek gerekçe ister. **(3) Karışık gün olmaz:** sabah ve akşam düzeninde, günlük toplam olarak girilmiş gün kilitlidir ("Günlük toplam girilmiş: 150 kg"); günde bire dönülünce sabah/akşam girilmiş gün kilitlidir ("Sabah 30 kg + akşam 20 kg"). Veritabanı da aynısını uygular. **(4) İki günde bir:** kayıt yine toplama günü tek satırdır; "Önceki gün" sütunu **"Önceki toplama"** olur (son 7 gün içindeki son kayıt). **(5) Çiftçi:** kendi sütünü (sabah/akşam sağım, tank) her zaman Süt › Süt ekle'den girer; kooperatifin girdiği süt teslimat olarak ayrı görünür, ikisi birbirini değiştirmez. Deneme modunda düzen bu tarayıcıda saklanır; sabah ve akşama ilk geçişte örnek günler %55 sabah / %45 akşam olarak bölünür. **Veritabanı dosyası 45** (supabase/migrations/20270113000001_kooperatif_sut_toplama.sql; 37. dosyadan sonra, 44'ten bağımsız): kooperatif_sut_ayar (toplama: gunluk / sabah_aksam / iki_gunde), koop_sut_toplama (okuma; boşsa seçilmemiş), koop_sut_toplama_kaydet (yalnız yönetici); kooperatif_sut_sagim (üye, tarih, sabah/akşam, kg; okuma kooperatif yetkisiyle); koop_sut_vardiya_kaydet (sağımı yazar, günün toplamını hesaplar; günlük kaydın izin ve tarih kuralları aynen); koop_sut_kaydet sabah/akşamı olan günün toplamının doğrudan değiştirilmesini engeller. Dosya çalıştırılmadan uygulama eskisi gibi çalışır (soru ve "Süt toplama" satırı çıkmaz, günlük kayıt). Testler: supabase/tests/kooperatif_15_testleri.sql (6), birim testi (koopSagim.test.ts, 4), tests/e2e/suttoplama.js (10; deneme modunda düzen değiştirme, sabah/akşam girişi, kilitli gün, iki günde bir, toplayıcı önizlemesi; sahte Supabase'te kurulum sorusu, RPC parametreleri ve 45. dosya yokken eski yol).
>
> **Sürüm 4.03 – uygulamada yapılan (canlı sitede çalışıyor):** **Bir haftalık kooperatif simülasyonu ve bulunan eksiklerin giderilmesi.** İşletme sahibinin isteği (13 Aralık 2026): bir kooperatif, çalışanları ve çiftçileriyle bir hafta boyunca örnek olarak çalıştırılsın, eksikler bulunup düzeltilsin, arayüzler kontrol edilsin. Gerçek veritabanı, gerçek giriş ve gerçek ekranlarla, saati ileri alınarak 14–20 Aralık 2026 oynandı: Yeşilova Süt Kooperatifi (yönetici), iki toplayıcı (Serkan, Cemal; her biri 4 üyelik bir rota, sabah ve akşam), 8 üye (Excel'den), Agrovia'ya bağlı iki çiftçi (Ahmet, Ayşe). Yönetici kurulum, üye/çalışan/rota, yem ve depo, yem gönderme, süt fiyatı, itiraz cevabı yaptı; toplayıcılar her sabah ve akşam rotayla süt topladı, yemi fotoğrafla teslim etti; çiftçiler ölçümleri, karneyi, yemi gördü, kendi sütünü girdi ve itiraz etti. **Düzeltilenler:** (1) Excel'den başlıksız yapıştırılan no / ad / köy sütunlarında köy telefona yazılıyordu; telefon gibi olmayan sütun köy sayılır. (2) Sabah ve akşam toplayan kooperatifte rotanın vakti **"Sabah ve akşam"** seçilebilir (yeni rotada varsayılan); rota kartı şimdiki sağımın ilerlemesini gösterir ("• şimdi akşam"), Toplamaya başla o sağımla açılır; sabah bitirilen rota akşam yeniden başlatılınca başlama saati yenilenir (koop_sefer). (3) Yeni rotada "Son 14 gün" kooperatifin ilk süt kaydından öncesini boş göstermez. (4) Varsayılan mesai her gün 06:00–20:00 (süt her gün toplanır); sabah ve akşam seçilince mesainin akşam toplamasını kapsaması hatırlatılır. (5) Yeni kooperatifte süt girilene kadar boş grafik ve sıralama, yeni çiftlikte boş kartlar gösterilmez; tek değerli grafikte eksen tekrarı düzeltildi. (6) Üye detayında süt kaydı yoksa boş tablo yerine tek satır; davet kodu **WhatsApp ile gönder** düğmesi. (7) Çiftçi kurulumunda **"Kooperatifin verdiği davet kodu"** sorulur, bağlanma kurulumla birlikte yapılır. (8) Özet'te "Bugün girilen" sabah ve akşamda şimdiki sağıma göre sayılır ("Sabah tamam • akşam bekliyor"); toplayıcının özetinde rota varken tekrar eden açıklamalar kalkar; boş tank kartı tek satır ("Nasıl açılır?"). (9) Konum izni penceresi uygulama her açıldığında değil, günde en çok bir kez çıkar. (10) Yem gönder'de birden çok yem varken ilk yem kendiliğinden seçilmez (yanlış yem gitmesin). (11) Ayın süt fiyatı girilmemişken süt alınıyorsa yöneticinin Özet'inde tek satır uyarı ve **Fiyatı gir** bağlantısı (fiyat yokken bağlı üyenin karnesine süt yazılamıyordu). (12) Çiftçinin "Kooperatifin kaydettiği süt" tablosunda günün kilosunun altında **Sabah … • Akşam …** ve kayıt ayrıntısında iki sağım; itirazda **Hangi sağım?** seçilir, yönetici "Kaydı düzelt"e basınca o sağım açılır. (13) Akşam sütünün sabahın üstüne eklenmesi çiftçiye yanlışlıkla "Kooperatif kaydınızı düzeltti" diye görünüyordu; artık geçmişe ekleme olarak yazılır ("Akşam sütü eklendi: 47,5 → 92,4 kg"), düzeltme sayılmaz. (14) Toplayıcı sütü olmayan üyeyi (inek hasta, süt ayrı tutuldu) **"Süt yok"** diye işaretler; rota sıradakine geçer, satırda "Süt yok ✕" (dokununca kalkar), Özet'te "(1 süt yok)". Bütün duraklara uğranmadan bitirilen rota **"Bitti 06:30 • 2 durak eksik"** görünür ve düğme "Toplamaya devam" olur. (15) Kooperatifin cariye yazdığı ama çiftçinin stoğuna/karnesine eklenmemiş yem teslimi için Finans'ta tek satır uyarı (bakiye kooperatifinkinden farklı görünmesin; Yem › Stoğuma ekle). Kendi sütünü hiç girmeyen çiftçiye "tank eksiye düştü" uyarısı yerine sade bilgi. Cari sıfırken ana sayfada "hesap denk". **Veritabanı dosyası 45'e eklenenler** (henüz çalıştırılmadığı için aynı dosyada): koop_sefer yenilemesi, sağım eklemenin geçmişe "ekle" yazılması, ciftci_kooperatif_sagim (çiftçi sabah/akşam ölçümlerini görür), kooperatif_sut_yok tablosu ve koop_sut_yok ("süt yok" işareti; yalnız üyenin toplayıcısı ve yönetici, bugün ve önceki iki gün; sütü girilmiş sağım işaretlenmez). Açık kalanlar: yönetici adı hiç sorulmuyor (e-postası görünüyor); kooperatifin cariye yazdığı yemin çiftçinin karnesine kendiliğinden yazılması (şimdilik uyarı ve "Stoğuma ekle"). Testler: kooperatif_15_testleri.sql 9 test (T7 sefer yenileme, T8 süt yok, T9 çiftçinin sağım görmesi); birim testleri 281.
>
> **Sürüm 4.04 – uygulamada yapılan (canlı sitede çalışıyor):** **44. ve 45. veritabanı dosyaları canlıda.** İşletme sahibi 14 Aralık 2026'da 44. (teslim fotoğrafı) ve 45. (süt toplama düzeni, sabah/akşam kaydı, "süt yok", çiftçinin sağım görmesi) dosyaları Supabase'te çalıştırdı. Yayınlanabilir anahtarla yapılan kontrolde koop_yem_teslim (fotoğraflı), koop_teslim_foto_yazar_mi, ciftci_yem_teslimleri, koop_sut_toplama, koop_sut_toplama_kaydet, koop_sut_vardiya_kaydet, koop_sut_yok ve ciftci_kooperatif_sagim fonksiyonlarının var olduğu (girişsiz çağrıya yetki hatası) ve kooperatif_sut_yok tablosunun kurulduğu görüldü. Böylece teslim fotoğrafı, kurulumda süt toplama sorusu, sabah/akşam ayrı kayıt ve "Süt yok" düğmesi gerçek hesaplarda çalışır.
>
> **Sürüm 4.05 – uygulamada yapılan (canlı sitede çalışıyor):** **Bütün rotaların haritası (43.5.13 adım 5 – saha; 3.99'un devamı).** İşletme sahibinin isteği (14 Aralık 2026): yönetici herkesin rotasını tek haritada görsün. Rotalar sayfasının üstünde, toplayıcı çiplerinin altında **"Harita"** kartı: kullanımdaki her rota kendi renginde (toplayıcının ilk rotası toplayıcının rengini alır, aynı toplayıcının öteki rotaları boştaki renkleri), durakları uğrama sırasıyla numaralı ve kesik çizgiyle birleşik. Bugün sütü alınan durak dolu daire, sıradaki durak sarı halkalı (rota kartıyla aynı hesap: sabah/akşamda o anki sağım, "süt yok" işaretli üye uğranmış sayılır). Haritanın altında her rota için bir çip (renk, ad, "3/4 durak"); bir rotaya (çipe, çizgiye veya durağa) dokununca o rota öne çıkar, ötekiler soluklaşır, harita o rotaya yaklaşır ve altta "\<rota\> • Yolda/Bitti/Başlamadı • 3/4 durak" ile **"Rotayı aç →"** çıkar; ikinci dokunuş seçimi kaldırır. Durağa dokununca üyenin adı ve bugün alınan kilo görünür. Toplayıcı çipiyle süzülünce harita da süzülür. Toplama noktası olmayan üyeler haritada görünmez; sayısı kartın altında yazılır. Toplayıcıların gerçekte gittiği yol (konumdan) eskisi gibi Çalışanlar › Konum haritası'ndadır. Yeni veritabanı dosyası yok. Bileşen: src/components/RotalarHaritasi.tsx (ayrı yüklenir; veri değişince yeniden çizer, yalnız rota veya seçim değişince yeniden sığdırır). Test: tests/e2e/rota.js'e 1 test (3 rota, 10 durak, 3 ayrı renk, seçince 6 durak soluk, "Rotayı aç").
>
> **Sürüm 4.27 – uygulamada yapılan (canlı sitede çalışıyor):** **Google Haritalar'da yol tarifi** (15 Aralık 2026; işletme sahibinin isteği: "işi bilen toplayıcı yolu bilir ama yeni başlayan birisi ihtiyaç duyar; konumu Google Haritalar'da açabilir miyiz" ve "üye konumu ilk kayıtta bir kere yapması yeterli, tam konumu orada tanımlar"). Üyenin konumu olarak 3.98'deki **toplama noktası** kullanılır (toplayıcının o üyeye ilk süt kaydında telefonun konumu); ayrıca konum girilmez. Google'ın anahtarsız yol tarifi bağlantısı kullanılır (google.com/maps/dir/?api=1; ücretsiz, API anahtarı yok); telefonda Google Haritalar uygulaması, bilgisayarda yeni sekme açılır, başlangıç bulunduğunuz yerdir, araçla. **(1) Süt toplayıcı – Özet › Bugünkü rotalarım:** ilk/sıradaki durağın altında **"Yol tarifi"** (o üyeye) ve iki veya daha fazla durak kaldıysa **"Kalan duraklar haritada"** (kalan durakları rota sırasıyla ara durak olarak açar). **(2) Süt alımı rota çubuğu** (bugün, rota seçiliyken): sıradaki durağa "Yol tarifi" ve kalan duraklar; süt girildikçe sıradaki durağa göre değişir. **(3) Yönetici – rota sayfası › Harita:** **"Google Haritalar'da aç"** (bugün sütü alınmamış duraklar; hepsi alınmışsa bütün rota) – gerçek karayolu km'si ve süre orada görünür. Google bir bağlantıda en çok 10 durak (9 ara + varış) aldığı için fazlasında ilk 10 durak açılır ve bu yazılır. Toplama noktası olmayan durak atlanır; hiç nokta yoksa düğme çıkmaz. Toplayıcı yalnız kendi üyelerinin noktasını okuyabilir (mevcut kooperatif_uyeleri okuma kuralı); yeni veritabanı dosyası yok. Dosyalar: src/domain/haritaLink.ts (yolTarifi, rotaYolTarifi; birim testi 3), src/components/HaritaDugme.tsx, KoopRotaToplayici.tsx (RotaYolDugmeleri, kalanDuraklar). Test: tests/e2e/haritalink.js (4).
>
> **Sürüm 4.28 – uygulamada yapılan (canlı sitede çalışıyor):** **Rota km'si gerçek yol verisinden** (15 Aralık 2026; işletme sahibinin isteği: "km'yi de gerçek yol verisinden hesaplasın"). Planlanan yol artık duraklar arası düz mesafe değil, **karayolu** üzerinden hesaplanır: duraklar rota sırasıyla **OSRM** yol tarifi hizmetine (router.project-osrm.org; OpenStreetMap yol verisi, anahtarsız, ücretsiz) gönderilir, araçla km ve süre döner. **Rotalar listesi:** her kartta "4 durak • ~12,3 km yol (~28 dk)". **Rota sayfası › Harita:** "Planlanan yol (karayolu): ~12,4 km • araçla ~28 dk" ve haritadaki çizgi **yol boyunca** çizilir (harita yolu da içine alacak şekilde sığdırılır). Sonuç telefonda saklanır; aynı duraklar için bir daha sorulmaz, durak veya sıra değişince yeniden hesaplanır; istekler sırayla, saniyede en çok bir gider (hizmetin kullanım kuralı). **Hizmete ulaşılamazsa** (internet yok, hizmet kapalı) eskisi gibi düz mesafe yazılır ("~X km planlı"; rota sayfasında "karayolu hesaplanamadı") ve çizgi kesik kalır; hesaplanırken "karayolu hesaplanıyor…". Toplayıcının gerçekte gittiği yol (Çalışanlar › Konum, rota sayfasında "bugün gittiği yol") eskisi gibi telefon konumundan hesaplanır. Not: OSRM'nin ücretsiz genel sunucusu yoğun kullanım için değildir; kooperatif sayısı çok artarsa kendi sunucumuz veya ücretli bir hizmet (ör. OpenRouteService, Google) gerekir (Bölüm 41 sıradaki işler). Yeni veritabanı dosyası yok. Dosyalar: src/data/yolKm.ts (yolGetir, useYol, osrmOku; birim testi 4), RotaHaritasi.tsx (yolCizgi), KoopRotalar.tsx (PlanKm). Test: tests/e2e/haritalink.js (6; sahte OSRM yanıtıyla km/süre/çizgi ve saklama, hizmet kapalıyken düz mesafe); rota.js hizmeti kapalı sayar.
>
> **Sürüm 4.29 – uygulamada yapılan (canlı sitede çalışıyor):** **Haritada gidilen yol yeşil** (15 Aralık 2026; işletme sahibinin sorusu: "1. ve 2. müşteriden süt teslim aldım yazdın, onlar haritada yeşil mi oluyor, o yollar"). Rota sayfasının haritasında bugün sütü alınan (veya "süt yok" işaretlenen) durak **yeşil** daire olur (önceden rotanın renginde doluydu); o durağa giden yol parçası **yeşil ve kalın** çizilir (gidilen yol); kalan yol rotanın renginde, sıradaki durak sarı halkalı. Karayolu çizgisi duraklara göre parçalara bölünür (her durağa çizgide en yakın nokta, bir öncekinden ileride aranır; geri dönen yolda sıra karışmaz); karayolu alınamazsa duraklar arası düz parçalar aynı kuralla boyanır (gidilen düz, kalan kesik). Haritanın altında açıklama: "Sütü alındı, gidilen yol • Kalan yol • Sıradaki durak". Bütün rotaların haritasında da alınan durak yeşil daire ("Yeşil daire: bugün sütü alındı"). Not: yeşil yol, sütün alındığı duraklara göre çizilir; toplayıcının gerçekte gittiği iz Çalışanlar › Konum haritasındadır. Veritabanı değişikliği yok. Dosyalar: domain/haritaLink.ts yolParcala (birim testi 3), RotaHaritasi.tsx. Test: tests/e2e/haritalink.js (Karapınar 3/4: 3 yeşil durak, 2 yeşil parça, 1 kalan parça; hizmet kapalıyken de).
>
> **Sürüm 4.41 – uygulamada yapılan (canlı sitede çalışıyor):** **Harita, yol ve km Özet'te ve toplayıcının ekranında da** (15 Aralık 2026; işletme sahibinin isteği: "kooperatif örnek ekranında haritaları, yolu, km'yi de görebileyim, test etmek istiyorum"). Önceden harita ve km yalnız son sekme **Rotalar**'daydı. (1) **Yöneticinin Özet'i:** istatistik kutularının altında **"Bugünkü toplama – rotalar ve yol"** kartı: bütün rotalar tek haritada (Rotalar sayfasıyla aynı renkler; bugün sütü alınan durak yeşil daire, sıradaki sarı halkalı), rota çipleri ("3/4 durak"), altında her rota için durum (Bitti / Yolda / Başlamadı) ve **karayolu km ile araçla süre** ("~12,3 km • ~28 dk"; OSRM'ye ulaşılamazsa "~X km (düz)"); bir rotaya dokununca öne çıkar ve "Rotayı aç →"; sağ üstte "Rotalar →". Kart yalnız çalışan eki açık ve haritada gösterilecek durağı olan rota varsa çıkar. (2) **Toplayıcının Özet'i ("Bugünkü rotalarım"):** her rota kartında küçük harita: duraklar sırasıyla numaralı, karayolu çizgisi, sütü alınan durak ve gidilen yol yeşil, kalan yol toplayıcının renginde, sıradaki sarı; altında "Rota yolu: ~12,4 km • araçla ~28 dk" ve açıklama. (3) **Çalışanlar › çalışan › Ekranını önizle** artık çalışanın **Özet**'ini açar (önceden Süt alımı), böylece rota kartı ve harita ilk bakışta görülür. Deneme modunda (giriş ekranındaki "Kooperatif panelini incele (örnek)") üç örnek rota ile hepsi denenebilir. Veritabanı değişikliği yok. Dosyalar: KoopRotalar.tsx (haritaRotalariKur, RotalarHaritaKarti, OzetRotaHaritasi; Rotalar sayfası aynı kartı kullanır), KoopRotaToplayici.tsx (RotaMiniHarita), Kooperatif.tsx, KoopCalisanlar.tsx. Test: tests/e2e/rota.js (+1 test: Özet haritası 3 rota, 10 durak, 3 km satırı, Rotalar bağlantısı; toplayıcı önizlemesinde 2 küçük harita ve km); önizleme kullanan beş e2e dosyası Özet'ten Süt alımı'na geçecek şekilde güncellendi.
>
> **Sürüm 4.43 – uygulamada yapılan (canlı sitede çalışıyor):** **Kooperatif paneli telefona uyarlandı** (16 Aralık 2026; beşinci dış test raporu ve işletme sahibinin seçimi). Önceden telefonda yedi sekme üstte tek satıra sıkışıyordu ("Rotalar" ile "Çalışanlar" iç içe), kooperatifin adı kesiliyordu. **Telefonda (720 px altı)** menü çiftlik uygulamasındaki gibi **ekranın altında**: en çok 5 düğme. Yöneticide (çalışan eki açıkken) **Özet, Süt alımı, Üyeler, Finans, Diğer**; **Diğer** dokununca alttan küçük bir menü açılır: **Depo, Rotalar, Çalışanlar** (Esc, boşluğa dokunmak veya bir bölüme geçmek kapatır; bu üç bölümden birindeyken "Diğer" seçili görünür). Çalışan eki kapalı yöneticide 5 bölüm doğrudan altta; süt toplayıcıda 3 düğme (Özet, Süt alımı, Üyelerim). Üst kısım sadeleşti: kooperatifin adı iki satıra kadar tam yazılır. Sayfa değişince ekran en üstten açılır (önceden giriş ekranındaki kaydırma konumu taşınıyordu). **Tablet ve küçük bilgisayar ekranında** (720–1359 px) sekmeler sığmazsa ikinci satıra iner, Çalışanlar kesilmez; büyük ekranda eskisi gibi tek satır. Veritabanı değişikliği yok. Dosyalar: Kooperatif.tsx, app.css. Test: e2e koopmenu.js (4: telefonda alt menü ve 5 düğme, Diğer menüsü aç/kapat, toplayıcıda 3 düğme, bilgisayarda 7 sekme); Depo / Rotalar / Çalışanlar'a giden dokuz e2e dosyası Diğer menüsünü kullanacak şekilde güncellendi.
>
> **Sürüm 4.56 – uygulamada yapılan (canlı sitede çalışıyor):** **Üye başına kredi limiti (43.5.9; 41.3 madde 8i).** İşletme sahibinin kararları (21 Aralık 2026): limit aşılınca **uyarı + yönetici onayı**; **genel + üyeye özel** limit; kapsam yalnız **cariye yem satışı** (avans ve götürülecek yem gönderisi bu sürümde limite bakmaz). (1) **Finans › Cari hesaplar:** üst notta genel limit, kaç üyeye özel limit olduğu ve kaç üyenin limit üstünde olduğu; "Genel limiti değiştir" (boş bırakılırsa genel limit yok). Borcu limiti geçen üyenin bakiyesinde kırmızı **"Limit aşıldı"** rozeti. (2) **Üye ekstresi:** "Kredi limiti ₺… (genel / üyeye özel) • kullanılabilir ₺…" veya "₺… aşıldı"; "Limiti değiştir" ile üyeye özel limit verilir ya da genel limite dönülür. (3) **Depo › Yem sat (Cariye yaz):** limit içindeyse "satıştan sonra ₺… kullanılabilir"; satış borcu limitin üstüne çıkarırsa kırmızı **"Kredi limiti aşılıyor"** notu (limit, satıştan sonraki borç, fazlası). "Satışı kaydet"e basınca onay paneli açılır: "Vazgeç" kaydetmez, **"Yine de kaydet"** kaydeder ve satış notunun başına "Kredi limiti aşıldı – yönetici onayıyla (limit ₺…, satıştan sonra borç ₺…)" yazılır (kayıt geçmişinde ve Excel'de görünür). Peşin satışta limit bakılmaz. Üye alacaklıysa önce alacağı düşülür; limit yalnız borç içindir. Limitleri yalnız kooperatif yöneticisi görür ve değiştirir; süt toplayıcı ve diğer çalışanlar görmez. (4) **Veritabanı:** 67. dosya (41.2); SQL testi kooperatif_18_testleri.sql (yazma/değiştirme/kaldırma, geçersiz tutar, başka kooperatifin yöneticisi engellenir, üye silinince limiti de silinir). (5) **Deneme modu:** genel limit ₺15.000 ile başlar. **Test:** birim testleri (koopPara.test.ts: üyeye özel \> genel, aşım hesabı, not) ve tarayıcı testi tests/e2e/kredilimit.js (5 test). **Etkilenen ve kontrol edilenler:** Depo yem satış formu (4.48 borçlu uyarısı korunur), Finans cari listesi, üye ekstresi, onay paneli, deneme verisi, sahte Supabase'de SQL eki yokken çalışma; kooppara, koopyem, kooperatif, koopcalisan, koopacilis, koopmenu tarayıcı testleri yeniden geçti.
>
> **Sürüm 4.58 – uygulamada yapılan (canlı sitede çalışıyor):** **Süt toplamada kalite: sıcaklık, alkol testi, numune no (41.3 madde 8i).** İşletme sahibinin kararları (21 Aralık 2026): alkol testi pozitifse **süt yine kaydedilir, kayıt kırmızı işaretlenir ve yöneticiye uyarı çıkar**; sıcaklık sınırını **yönetici belirler**; Agrovia kullanan üye **kendi sonucunu görür**; özellik kooperatifte **gelişmiş ayar** olarak kalır (varsayılan kapalı). (1) **Gelişmiş ayar:** Süt alımı'nın üstünde yalnız yöneticiye "Gelişmiş ayar – toplamada kalite: Kapalı • Aç" satırı; açılan panelde anahtar ve sıcaklık sınırı (1–20 °C, başlangıç 8 °C). Kapatınca kayıtlar silinmez, yalnız gizlenir. (2) **Giriş:** ayar açıkken her üye satırında **Kalite** düğmesi (yönetici ve süt toplayıcı); panelde sütün sıcaklığı (°C), alkol testi (Yapılmadı / Negatif (temiz) / Pozitif) ve numune no – hepsi isteğe bağlı. Sabah ve akşam ayrı toplanıyorsa kayıt o sağıma yazılır. Hepsi boşaltılırsa "Kaydı sil". Süt toplayıcı yalnız kendi üyelerine, bugün ve önceki iki gün için yazar. (3) **Uyarı:** alkol pozitif veya sıcaklık sınırın üstündeyse panelde kırmızı not ("Süt yine kaydedilir…"), satırdaki düğme kırmızı; yöneticinin **Özet**'inde son 3 günün kayıtlarıyla "Toplamada kalite uyarısı" notu, isme dokununca o günün Süt alımı açılır. (4) **Çiftçi:** Süt sayfası › "Kooperatifin kaydettiği süt" satırında ve gün ayrıntısında kalite yazısı (sorunluysa kırmızı) ve sıcaklık sınırı; sorunlu kayıtta "sütü hemen soğutmak, kapları temiz tutmak" önerisi. (5) **Veritabanı:** 68. dosya (41.2); SQL testi kooperatif_19_testleri.sql (ayar kapalıyken yazılamaz, yalnız yönetici ayar değiştirir, toplayıcı yalnız kendi üyesine ve son 3 güne yazar, boş kayıt silinir, çiftçi yalnız kendi kaydını görür). (6) **Deneme modu:** bu tarayıcıda saklanır, ayar kapalı başlar. **Test:** birim testleri (toplamaKalite.test.ts) ve tarayıcı testi tests/e2e/toplamakalite.js (8 test). **Etkilenen ve kontrol edilenler:** Süt alımı tablosu (rozetler, süt yok, tank, yem rozeti birlikte), sabah/akşam toplama, süt toplayıcı ekranı, Özet, çiftçinin Kooperatifim kartı; kooperatif, koopcalisan, koopbag, suttoplama, koopgecmis, koopkalite, kooppara, koopacilis, koopmenu tarayıcı testleri yeniden geçti.
>
> **Sürüm 4.62 – uygulamada yapılan (canlı sitede çalışıyor):** **Süt toplamada antibiyotik hızlı testi ve "Reddedildi" akışı (Bölüm 43 saha uygulaması; 41.3 madde 8i).** İşletme sahibinin kararı (21 Aralık 2026): "bu da gelişmiş özellik olsun". **Ayar:** Süt alımı › "Gelişmiş ayar – toplamada kalite" penceresinde, toplamada kalite açıkken ayrı bir "Antibiyotik hızlı testi" anahtarı (varsayılan kapalı; yalnız yönetici). **Giriş:** üye satırındaki Kalite penceresinde "Antibiyotik hızlı testi: Yapılmadı / Negatif (temiz) / Pozitif". Pozitifte "Reddedilen süt (L)" kutusu çıkar (isteğe bağlı, kutudaki süt önerilir; yalnız bilgi) ve düğme "Sütü reddet ve kaydet" olur. **Pozitifin sonucu:** o sağımın (sabah/akşam ayrı toplamada) ya da günün süt kaydı olmaz – tanka alınmaz, aylık hesapta ödenmez. Yönetici, sütü daha önce kaydedilmiş bir üyeyi reddederse süt kaydı önce "Antibiyotik testi pozitif – süt reddedildi" gerekçesiyle silinir (geçmişte görünür). Süt toplayıcı kaydettiği sütü reddedemez (kayıt kilitlidir; "yöneticinize haber verin" der). Reddedilen üyenin kutusu boş ve kilitli, altında kırmızı "Reddedildi" yazar; rozet "antibiyotik + (40 L reddedildi)"; rotada ve "sütü girilmeyenler" sayısında uğranmış sayılır. Sonuç Negatif / Yapılmadı yapılırsa kutu yeniden açılır. **Uyarılar:** yöneticinin Özet'indeki kalite uyarısında reddedilen kayıtlar en üstte ve toplamı ("Antibiyotik pozitif, reddedilen süt: 2 kayıt, 40 L"); Agrovia kullanan bağlı üye Süt sayfasında "Reddedilen süt (antibiyotik testi pozitif)" listesini görür (süt kaydı olmayan gün için de). Anlık telefon bildirimi yok (41.3 8i). **Veritabanı:** 69. dosya 20270206000001_toplama_antibiyotik.sql (41.2); veritabanı da engeller: pozitif varken süt girilemez, süt varken pozitif yazılamaz. Önyüz geriye uyumlu: dosya çalıştırılmadan antibiyotik seçeneği görünmez. **Test:** supabase/tests/kooperatif_20_testleri.sql (4), toplamaKalite.test.ts (+1), e2e antibiyotik.js (6).
>
> **Sürüm 4.68 – uygulamada yapılan (canlı sitede çalışıyor):** **Reddedilen süt için anlık telefon bildirimi (41.3 madde 8i; 21 Aralık 2026, işletme sahibinin onayladığı iş bölümüyle sıradaki iş).** **Prompt uyumu:** Sürüm 4.37'deki bildirim altyapısı (abonelik, sunucuda üretilen imza anahtarı, "bildirim" sunucu işlevi) ve 4.51'deki sunucu jetonu kullanıldı; sabah 07:30 hatırlatma kuralları değişmedi. Antibiyotik testi kooperatifte gelişmiş ayar olarak kalır (4.62 kararı); bildirim yalnız test açıkken ve sonuç pozitif yazılınca çıkar. (1) **Kime gider:** bağlı çiftçinin işletmesinde **sahip ve yöneticiye** (sınırlı personele değil) "Sütünüz reddedildi – 21.12.2026 sabah sütü: antibiyotik testi pozitif çıktı. 42,5 L süt alınmadı ve ödenmeyecek" (dokununca Süt sayfası); kooperatifin **yöneticilerine** "Antibiyotik pozitif: Ali Veli (12) – … L süt reddedildi. Kaydeden: …" (dokununca kooperatif Özet'i). Kaydı giren kişiye kendi kaydı için gitmez (toplayıcı girerse yönetici alır). Yalnız telefonunda bildirimi açık olanlara gider. (2) **Nasıl:** 70. dosyadaki tetikleyici bildirimi push_anlik kuyruğuna yazar ve sunucu işlevini jetonla hemen çağırır; işlev yüksek öncelikle gönderir. Çağrı olmazsa sabah 07:30 gönderimi kuyrukta kalanları da yollar; 24 saatten eski bekleyen bildirim gönderilmez, 30 günden eski satırlar silinir. Aynı sağım için aynı kişiye bir kez gider (sonuç değiştirilip yeniden pozitif yapılsa da tekrar gitmez). Bildirim hiçbir zaman kaydı engellemez. Kuyruğa yalnız sunucu erişir. (3) **Telefonda:** anlık bildirim kendi etiketiyle gelir, sabah hatırlatmasının yerine geçmez (service worker; geçersiz etiket kullanılmaz). (4) **Kooperatif yöneticisi bildirimi nereden açar:** kooperatif panelinde çiftlik Ayarlar'ı olmayabileceği için Süt alımı › Gelişmiş ayar: toplamada kalite penceresinde, antibiyotik testi açıkken **"Reddedilen süt bildirimi – Bu telefona anında bildir"** anahtarı (aynı açma/kapama ve deneme bildirimi; bu telefondaki bütün Agrovia bildirimleri içindir). Çiftçi Ayarlar › Telefona bildirim'den açar; kart açıklamasına "Kooperatif sütünüzü reddederse bildirim hemen gelir" eklendi. **Yayın sırası:** önyüz ve service worker önce yayınlanır (dosya çalıştırılmadan da aynı çalışır); sonra sunucu işlevinin yeni sürümü kurulur ve 70. dosya çalıştırılır (işletme sahibinin onayıyla). **Test:** yerel veritabanında tetikleyici denendi (toplayıcı yazınca çiftçi sahibine ve yöneticiye gider, personele ve abonesiz yöneticiye gitmez; yönetici kendisi yazınca kendisine gitmez; negatif sonuçta ve tekrar pozitifte yeni bildirim yok; kuyruğu kullanıcı okuyamaz; dosya iki kez çalıştırılabilir); sunucu işlevi tür denetimi (deno check); tarayıcı testleri antibiyotik.js (bildirim bölümü), bildirim.js (anlık bildirimin etiketi), toplamakalite.js, koopkalite.js. **Etkilenen ve kontrol edilenler:** kooperatif Süt alımı ve kalite ayar penceresi, kooperatif Özet'i, çiftçinin Süt sayfası ve Ayarlar › Telefona bildirim, service worker, "bildirim" sunucu işlevi (sabah gönderimi aynı), örnek/deneme modu (bildirim gönderilmez, açıklama yazar). Raporlar, Excel ve tanıtım sitesi etkilenmedi.
>
> **Sürüm 4.69 – uygulamada yapılan (canlı sitede çalışıyor):** **Reddedilen süt bildirimi düzeltmeleri (ikinci göz incelemesi; 21 Aralık 2026; 71. veritabanı dosyası).** ChatGPT'nin 12 bulgusu kodda doğrulandı. Yapılan: **sunucu işlevi** – toplu ve anlık gönderim artık jeton okunamazsa veya yoksa da reddedilir (eskiden jeton okunamayınca açık kalıyordu); hiçbir telefona ulaşmayan ve geçici hata alan anlık bildirimin işareti geri alınır, sonraki çağrıda (en geç sabah) yeniden denenir (24 saatten eski olan seçilmez); sabah hatırlatmaları göndermeden önce işaretlenir. **71. dosya** (20270208000001_red_bildirim_duzeltme.sql) – tetikleyici işlevi yenilenir: çiftçi tarafında alıcılar açıkça sahip ve yönetici; kooperatif yöneticisi e-postayla bulunuyorsa e-postası onaylı olmalı (uygulamanın geri kalanındaki \_onayli_eposta kuralı); pozitif sonra negatife düzeltilirse o sağımın gönderilmemiş bildirimleri kuyruktan silinir. **Telefon** – bildirim hedefi yalnız sitenin kendi sayfası; kapatma hatasında başarı mesajı yok. **Bilinçli bırakılan:** gönderim anında alıcı yetkisi yeniden denetlenmez (kuyruk saniyeler içinde, en geç 24 saatte boşalır); tekrar koruması 30 günlük kuyruk temizliğiyle kalkar; aynı kişi hem çiftçi hem kooperatif yöneticisiyse tek bildirim (çiftçi metni) alır. Test: yerel PostgreSQL'de 71. dosya iki kez çalıştırıldı; onaysız e-posta almaz, onaylayınca alır, düzeltmede bekleyen silinir, gönderilmiş kalır, yeniden pozitifte tekrar koruması çalışır, authenticated rolü kuyruğu okuyamaz; sunucu işlevi deno check'ten geçti; antibiyotik.js ve bildirim.js geçti.
>
> **Sürüm 4.07 – uygulamada yapılan (canlı sitede çalışıyor):** **Kooperatifin "Diğer" ürünleri (yonca, saman, silaj…) şeritte ve fiyat geçmişiyle (43.5.13 adım 3; 3.90 ve 3.95'in devamı).** İşletme sahibinin sorusu ve onayı (14 Aralık 2026): "kooperatif fiyat değiştirdikçe ya da yeni bir ürün eklediğinde, örn. yonca, bu fiyat direkt yansıyor mu çiftçinin borsa ekranına?" – cevap: evet, canlı yansıyor; eksik olan yonca gibi ürünlerin üst şeritte yer almaması ve fiyat geçmişinin tutulmamasıydı ("olur, ekleyebilirsin"). **(1) Ana panel "Güncel rakamlar" şeridi:** kooperatife bağlı çiftçide, kooperatifin çiftlik fiyat listesine yazılmayan her ürünü (Yem türü "Diğer" olanlar ve kg/balya satılanlar) şeritte kendi kutusunda görünür: ad, fiyat, birim (₺/kg, ₺/balya, ₺/torba • kg), önceki fiyata göre ▲/▼ % ve "Kooperatif • tarih". Kartın başlığında "Canlı" işareti. Kooperatif fiyat değiştirince veya ürün ekleyince kutu sayfa yenilenmeden gelir ve 6 saniye vurgulanır (süt/besi/buzağı yemi torbası değişince o kutu da vurgulanır); altında "\<kooperatif\> fiyatı güncelledi." Satıştan kaldırılan ürünün kutusu kalkar. Kutuya dokununca Fiyat sayfasında o ürünün kartı açılır. Eskiden şeridin altındaki ayrı "kooperatif yem fiyatları" listesi kaldırıldı (aynı bilgi iki kez görünmesin): süt/besi/buzağı yemi torbaları zaten kendi kutularında "Kooperatif" etiketiyle, diğerleri yeni kutularda. **(2) Fiyat sayfası:** her "Diğer" ürün, süt ve yem kartları gibi ayrı kart: güncel fiyat, "… tarihinden beri", öncekine göre değişim, "Fiyatı \<kooperatif\> belirler" ve Kooperatif rozeti, **basamaklı fiyat geçmişi grafiği** (geçmiş 100 günden kısaysa son 13 hafta, uzunsa son 12 ay; fiyat bir sonraki değişikliğe kadar geçerli) ve son 5 değişiklik (her birinde öncekine göre %). Fiyat hiç değişmediyse grafik çıkmaz. **(3) Veritabanı dosyası 46** (supabase/migrations/20270114000001_kooperatif_yem_gecmis.sql; 36. dosyadan sonra): kooperatif_yem_fiyat_gecmisi – kooperatif ürün ekleyince veya fiyatını / torba ağırlığını değiştirince veritabanı kendisi bir satır yazar (elle yazılamaz, değiştirilemez, silinemez); okuma kooperatif yetkilileri ve kooperatife bağlı çiftliklerin üyeleri; ürün silinince geçmişi de silinir; eski ürünler için başlangıç olarak güncel fiyat (ve önceki fiyat, ürünün eklendiği zamana – yaklaşık) yazılır; tekrar çalıştırılınca çoğalmaz. Dosya çalıştırılmadan uygulama çalışır: kutular ve kartlar görünür, yalnız grafik çıkmaz. İşletme sahibi 46. dosyayı 14 Aralık 2026'da canlı veritabanında çalıştırdı (tablo var, anonim erişim kapalı olarak doğrulandı). Deneme modunda örnek kooperatifin ürünlerine aylık küçük adımlarla örnek geçmiş verilir; değişiklikler bu tarayıcıda saklanır. Testler: supabase/tests/kooperatif_16_testleri.sql (4), birim testi (koopYemGecmis.test.ts, 5), tests/e2e/koopyem.js 12 senaryo (şeritte arpa ve yonca kutusu, yonca fiyatı değişince kutu canlı değişir ve vurgulanır, kutudan Fiyat sayfasına, grafik ve geçmiş; sahte Supabase'te veritabanı geçmişiyle grafik, 46. dosya yokken grafiksiz), fiyatkilidi.js güncellendi (10).
>
> **Sürüm 4.08 – uygulamada yapılan (canlı sitede çalışıyor):** **Fiyat kutularında ürün fotoğrafı – kişinin seçtiği görünüm.** İşletme sahibinin isteği (14 Aralık 2026): "bu ürünlerin sağ üstüne görsel olsa daha tatlı durmaz mı… belki arka plan bile olabilir, bana seçenek sun"; dört örnek görüldükten sonra: "hep aynı görselleri kullanıyorsun, başka güzel fotoğraflar bul; bunu da tema gibi yap, adam isterse seçsin kendisi". **(1) Seçim yeri: ana paneldeki "Güncel rakamlar" kartının sağ üstündeki palet düğmesi.** (İşletme sahibinin sonraki isteği: "Ayarlar'dan değil de tablonun sağ üstünde bir ikon olsa, oraya tıklayınca seçse"; bu yüzden Ayarlar'da yer almaz.) Dokununca alttan açılan pencerede, tema seçimi gibi, her biri küçük bir fiyat kutusu örneği gösteren beş kart; seçince pencere kapanır ve kutular hemen değişir: **Sade** (yalnız rakamlar), **Simge** (köşede küçük simge), **Küçük fotoğraf** (köşede yuvarlak fotoğraf), **Arka plan** (fotoğraf kutunun tamamında, soluk), **Yandan fotoğraf** (fotoğraf sağdan belirir; varsayılan). Seçim tema ve yazı boyutu gibi kişiseldir (pencerede de yazar) (user_preferences.gorunum içinde fiyatKutu; yeni veritabanı dosyası gerekmez), başka cihazda da aynı görünür. **(2) Fotoğraflar:** uygulamadaki diğer fotoğraflardan farklı, ürüne özel 12 yeni fotoğraf (Pexels, ücretsiz lisans; 480×320 WebP, public/foto/urun, kaynaklar public/foto/KAYNAKLAR.md): süt, süt yemi, besi yemi, buzağı yemi, dana, arpa, yonca/balya, saman, silaj, mısır, küspe/kepek ve genel yem. Kooperatifin "Diğer" ürünlerinde fotoğraf ürün adındaki kelimeden seçilir (yonca, saman, silaj, mısır, arpa/buğday, küspe/kepek…); eşleşmezse genel yem fotoğrafı. Koyu temada (Gece) yazılar fotoğrafın üstünde okunur kalır; "Yeşil Vadi – Geniş" temasının sağ sütununda simge ve yuvarlak fotoğraf kutunun soluna alınır. Telefonda yuvarlak fotoğraf fiyatın üstüne binmez. Testler: birim testi (urunGorsel.test.ts, 2), tests/e2e/fiyatkutu.js 9 senaryo (varsayılan yandan fotoğraf ve ürüne göre doğru fotoğraf, kartın sağ üstündeki düğmeyle beş seçenek ve Ayarlar'da olmaması, sade/simge/küçük fotoğraf/arka plan, seçim sayfa yenilenince kalır, kooperatifin yonca ve arpa kutusu addan fotoğraf alır, 12 dosya sunuluyor).

# ÜRÜNÜN BAŞARI TANIMI

Bu proje başarılı sayılabilmesi için yalnızca güzel görünen ekranlar üretmemelidir. İlk işletmede üç kullanıcının ve pilot kooperatifte yetkili, çalışan ve bağlı üyelerin aynı verileri güvenle kullanabildiği; kooperatifin girdiği kaydın çiftçiye tek kez ve doğru yansıdığı, kooperatifin çiftliğin hayvan, sağlık ve gider verisini göremediği; süt, kooperatif, finans, hayvan, üreme, sağlık ve yem kayıtlarının birbirine doğru bağlandığı; hesaplamaların denetlenebildiği ve verilerin kalıcı olduğu çalışan bir sistem ortaya çıkmalıdır.

İlk sürümün odağı: 20 hayvanlık gerçek işletmede günlük kullanıma hazır, sade ve güvenilir bir ürün. Uzun vadeli hedef: farklı çiftliklerin kendi verileriyle kullanabileceği, abonelikle sunulan ticari hayvancılık yönetim platformu.

# EK A. ARŞİV – BÖLÜM 41'İN ESKİ KAYITLARI

Yalnız geçmişe bakmak gerektiğinde okunur; güncel durum Bölüm 41'dedir.

## A.1 Veritabanı dosyaları: 1–90 ve çalıştırılma geçmişi

- **1.** 20261202000001_temel_sema.sql – işletme, üyelik, roller, hayvan, süt, kooperatif, fiyat, stok tabloları ve RLS

- **2.** 20261203000001_sut_teslimat_tank.sql – tank ve teslimat

- **3.** 20261204000001_hayvan_foto.sql – hayvan fotoğrafı deposu

- **4.** 20261205000001_yem.sql – yem alımı/sayım/iptal, kooperatif carisine otomatik borç, günlük tüketim (yem_tuketim_isle), rasyon (rasyon_kaydet)

- **5.** 20261206000001_kullanici_adi.sql – kullanıcı adları, giriş denemesi sınırı, kullanici_eposta

- **6.** 20261207000001_finans.sql – cari iptal kuralları, ay kapatma (koop_ay_kapat) ve yeniden açma (koop_ay_ac)

- **7.** 20261208000001_kurulum.sql – işletme konumu ve kurulum durumu

- **8.** 20261209000001_kayit.sql – kendi kendine kayıt: işletme kurma (isletme_olustur), işletme tipi, süt alıcısı, yem tedariki

- **9.** 20261210000001_personel.sql – personel hesabı açma (kullanıcı adı + geçici şifre), şifre sıfırlama, rol, pasifleştirme, kullanıcı listesi; sahip satırının korunması

- **10.** 20261211000001_cevrimici.sql – kullanıcıların çevrimiçi / son görülme durumu

- **11.** 20261212000001_gorev.sql – görevler (iş atama): görev verme, tamamlama, geri alma, iptal, tekrar, kullanıcı adları

- **12.** 20261213000001_gelismis_ayar.sql – gelişmiş ayarlar: görev atama aç/kapa, iş bitince fotoğraf (gorev-foto alanı), fotoğraflı görev tamamlama

- **13.** 20261214000001_panel_duzen.sql – Ana Panel düzeninin kullanıcının hesabında saklanması (user_preferences.panel_duzen) ve tema listesinin güncellenmesi (Sürüm 3.23)

- **14.** 20261215000001_asi.sql – aşı türleri (işletmenin aşı listesi) ve hayvan bazlı aşı kayıtları; RLS ve denetim kaydı (Sürüm 3.24)

- **15.** 20261216000001_sagim_sirasi.sql – hayvan bazlı süt girişinde sağım sırası (farm_settings.sagim_sirasi) (Sürüm 3.26)

- **16.** 20261217000001_soy.sql – işletmedeki babaya bağlantı (animals.baba_id) ve anne/baba denetimi (soy_kontrol tetikleyicisi) (Sürüm 3.28)

- **17.** 20261218000001_dogum.sql – doğum ertelemesi için üreme olayı türü (dogum_erteleme) (Sürüm 3.30)

- **18.** 20261219000001_gelir_gider.sql – elle gelir-gider kayıtları (finance_entries; yalnız sahip/yönetici), hayvan alış fiyatı/tarihi ve satış/kesim tutarı (Sürüm 3.32)

- **19.** 20261220000001_kisisel_gorunum.sql – kişisel görünüm tercihleri (tema, yazı boyutu, gebelik çubuğu) kullanıcının hesabında (user_preferences.gorunum) (Sürüm 3.38)

- **20.** 20261221000001_yem_turleri.sql – isteğe bağlı: eski "Kaba yem" kayıtlarını adına göre Saman, Silaj veya Kuru ot / yonca türüne taşır (Sürüm 3.39)

- **21.** 20261222000001_inek_laktasyon.sql – doğum kaydı olmadan Sağmal/Kuru girilen dişi, günlük rasyon tüketiminde Sağmal İnek / Kuru İnek grubuna yazılır (önceden Düve) (Sürüm 3.50). Önyüz bu dosya olmadan da çalışır; dosya çalıştırılmazsa yalnız sunucudaki yem tüketimi bu ineklere düve rasyonu yazmaya devam eder.

- **22.** 20261223000001_ornek_temizle.sql – örnek verileri temizle (ornek_veri_temizle): yalnız örnek kayıtlar veya bütün kayıtlar; önce silinecek kayıt sayıları; yalnız işletme sahibi; temizlikte satır satır denetim kaydı yazılmaz, tek özet satırı yazılır (denetim_trg ve kapali_ay_kontrol güncellendi) (Sürüm 3.52). Önyüz bu dosya olmadan da çalışır; dosya yoksa ekran "önce dosyayı çalıştırın" der.

- **23.** 20261224000001_tartim.sql – besi ve tartım: weighings (hayvan + tarih tekil, kantar/şerit metre), RLS ve denetim kaydı; farm_settings.karkas_randiman (Sürüm 3.57). Önyüz bu dosya olmadan da çalışır; dosya yoksa Besi sayfası "SQL eki gerekli" der, tartım girilemez.

- **24.** 20261225000001_besi_ayar.sql – Besi takibi aç/kapa ayarı (farm_settings.besi_acik, varsayılan kapalı) (Sürüm 3.58). Önyüz bu dosya olmadan da çalışır; dosya yoksa besi kapalı görünür ve Ayarlar "SQL eki gerekli" der.

- **25.** 20261226000001_abonelik.sql – abonelik: paketler (plans), işletme aboneliği (subscriptions; yeni işletmeye otomatik 60 gün deneme), abonelik geçmişi, platform yöneticileri; salt okunur ve hayvan/kullanıcı sınırı tetikleyicileri; platform yönetimi fonksiyonları (Sürüm 3.59). Önyüz bu dosya olmadan da çalışır; dosya yoksa abonelik şeridi ve sınırlar görünmez. Çalıştırdıktan sonra işletme sahibi SQL Editor'de kendi e-postasıyla select public.platform_kurucu_ayarla('…'); çalıştırarak kendi işletmesini kurucu (süresiz ücretsiz) yapar ve platform yöneticisi olur.

- **26.** 20261227000001_profil_foto.sql – profil fotoğrafı: "profil-foto" depolama alanı (kullanıcı kendi klasörüne yazar, aynı işletmedekiler görür), user_preferences.profil_foto, uye_listesi'ne fotoğraf yolu (Sürüm 3.60). Önyüz bu dosya olmadan da çalışır; dosya yoksa Ayarlar "SQL eki gerekli" der.

- **27.** 20261228000001_kullanici_sil.sql – kullanıcıyı işletmeden çıkarma: farm_members.silindi/silen, personel_sil (sahip herkesi, yönetici yalnız personeli), personel_listesi yöneticiye de açık; personel hesabı kapanır, kullanıcı adı boşa çıkar, kayıtlar ve işlem geçmişindeki ad kalır (Sürüm 3.63). Önyüz bu dosya olmadan da çalışır; dosya yoksa "İşletmeden çıkar" "SQL eki gerekli" der.

- **28.** 20261229000001_yonetim.sql – yönetim paneli: platform_ozet (sayılar ve aylık kayıtlar), duyurular ve okunma kaydı, duyuru yazma/kaldırma yalnız platform yöneticisine (Sürüm 3.64). 25. dosyadan (abonelik) sonra çalıştırılır. Önyüz bu dosya olmadan da çalışır.

- **29.** 20261230000001_yem_besin.sql – yem kartına etiketteki besin değerleri (feeds.besin: KM %, HP %, ME kcal/kg) (Sürüm 3.68). Önyüz bu dosya olmadan da çalışır (tablo değerleri kullanılır).

- **30.** 20261231000001_kooperatif.sql – kooperatif paneli: kooperatifler, yetkilileri (onaylı e-posta), üyeleri (davet kodu), günlük süt alımı; kooperatif_bilgisi, Yönetim \> Kooperatifler fonksiyonları (Sürüm 3.75, Bölüm 43). Önyüz bu dosya olmadan da çalışır.

- **31.** 20261231000002_kooperatif_2.sql – kooperatif 2. aşama: aylık süt fiyatı, çiftlik sahibinin davet koduyla bağlanması ve bağı kaldırması, çiftçinin kooperatifin kendisi için girdiği sütü okuması (Sürüm 3.77, Bölüm 43; 12 Aralık 2026'da canlıya alındı ve canlı veritabanında çalıştırıldı). 30. dosyadan sonra çalıştırılır; önyüz bu dosya olmadan da çalışır.

- **32.** 20261231000003_kooperatif_3.sql – kooperatif süt kaydı geçmişi, bağlı üyede düzeltme gerekçesi, çiftçinin itirazı ve kooperatifin cevabı (Sürüm 3.79, Bölüm 43.5; 12 Aralık 2026'da canlıya alındı ve canlı veritabanında çalıştırıldı). 31. dosyadan sonra çalıştırılır.

- **33.** 20270101000001_hayvan_sil.sql – hayvanı kalıcı silme yetkisi işletme sahibine ek olarak yöneticiye de (Sürüm 3.86, Bölüm 7.6; 12 Aralık 2026'da canlı veritabanında çalıştırıldı).

- **34.** 20270102000001_kooperatif_4.sql – süt için tek kooperatif sınırı, bağlı süt modu (kooperatif ölçümü karneye kendiliğinden) ve "ayrı tutulan süt var" bildirimi (Sürüm 3.88, Bölüm 43.5.13 adım 1–2; 12 Aralık 2026'da canlı veritabanında çalıştırıldı).

- **35.** 20270103000001_kooperatif_tarih.sql – kooperatif sütünde "bugün"ün Türkiye saatine göre alınması ve çiftçi süt fiyatı girince fiyatsız günlerin karneye yazılması (Sürüm 3.89; 13 Aralık 2026'da canlı veritabanında çalıştırıldı).

- **36.** 20270104000001_kooperatif_yem.sql – kooperatif yem fiyat listesi, bağlı çiftliğin fiyat listesine yazılması ve canlı ekranlar için Realtime yayını (Sürüm 3.90; canlı veritabanında çalıştırıldığı 13 Aralık 2026'da denetlendi).

- **37.** 20270105000001_kooperatif_calisan.sql – kooperatif çalışanları (yönetici, süt toplayıcı; kullanıcı adı + şifreyle hesap), üyelerin toplayıcılara atanması, toplayıcının yalnız kendi üyelerini görmesi ve kaydettiği sütü değiştirememesi, pasif çalışan (Sürüm 3.91, Bölüm 43.5.10; 13 Aralık 2026'da canlı veritabanında çalıştırıldı – işlevlerin canlıda bulunduğu ve giriş yapmamış kişiyi reddettiği denetlendi). 36. dosyadan sonra çalıştırılır; 36 sonradan çalıştırılırsa 37 yeniden çalıştırılır.

- **38.** 20270106000001_kooperatif_para.sql – kooperatifin deposu (hareketler, sayım, kritik seviye), üyelere yem satışı, üye carisi (devreden, tahsilat, ödeme, avans, kesinti, düzeltme; kayıt silinmez, gerekçeyle iptal edilir), cari başlangıcı, finans özeti ve çiftçinin izniyle tank doluluğu paylaşımı (Sürüm 3.94, Bölüm 43.5.8, 43.5.9, 43.5.12; 13 Aralık 2026'da canlı veritabanında çalıştırıldı). 37. dosyadan sonra çalıştırılır.

- **39.** 20270107000001_kooperatif_fiyat_kilidi.sql – kooperatifin süt ay fiyatını ve yem torba fiyatını bağlı çiftliğin fiyat listesine yazar, bağlanınca eşitler; bağlı çiftlik kooperatifin belirlediği kalemi giremez/değiştiremez (Sürüm 3.95, Bölüm 43.5.13 adım 3; 13 Aralık 2026'da canlı veritabanında çalıştırıldı). 37. dosyadan sonra çalıştırılır; 38'den bağımsızdır.

- **40.** 20270108000001_kooperatif_konum.sql – kooperatif mesai saatleri (kurulumda girilir), süt toplayıcının konum onayı ve konum kayıtları (yalnız mesai saatinde, yalnız yönetici görür, 90 gün sonra silinir), yöneticinin günlük haritası (Sürüm 3.97, Bölüm 43.5.13 adım 5; 13 Aralık 2026'da canlı veritabanında çalıştırıldı). 37. dosyadan sonra çalıştırılır; 38 ve 39'dan bağımsızdır.

- **41.** 20270109000001_kooperatif_toplama_noktasi.sql – üyenin toplama noktası (ilk süt kaydının yeri önerilir, yönetici onaylar/taşır/kaldırır), uzak kayıt işareti ve uzak kayıt sınırı (Sürüm 3.98, Bölüm 43.5.13 adım 5; 13 Aralık 2026'da canlı veritabanında çalıştırıldı). 40. dosyadan sonra çalıştırılır.

- **42.** 20270110000001_kooperatif_rota.sql – süt toplama rotaları, durak sırası (bir üye tek rotada) ve toplayıcının günlük seferi (Toplamaya başla / Bitir); mevcut atamalardan her toplayıcıya ilk rota kurulur (Sürüm 3.99, Bölüm 43.5.13 adım 5; 13 Aralık 2026'da canlı veritabanında çalıştırıldı). 37. dosyadan sonra çalıştırılır; 40 ve 41'den bağımsızdır.

- **43.** 20270111000001_kooperatif_yem_teslim.sql – yem teslimi: götürülecek yem (bekler), çalışana atama, "Teslim ettim" (depo ve cari teslimde yazılır), çalışanın fiyatsız teslim listesi ve çiftçinin kooperatiften gelen yemi (Sürüm 4.00, Bölüm 43.5.9; 13 Aralık 2026'da canlı veritabanında çalıştırıldı). 38. dosyadan sonra çalıştırılır.

- **44.** 20270112000001_kooperatif_teslim_foto.sql – yem teslim fotoğrafı: teslim_foto sütunu, koop-teslim-foto fotoğraf alanı ve izinleri, fotoğraflı koop_yem_teslim (çalışan için zorunlu), ciftci_yem_teslimleri'nde fotoğraf (Sürüm 4.01, Bölüm 43.5.9; 14 Aralık 2026'da canlı veritabanında çalıştırıldı). 43. dosyadan sonra çalıştırılır.

- **45.** 20270113000001_kooperatif_sut_toplama.sql – süt toplama düzeni (günde bir / sabah ve akşam / iki günde bir) ve sabah/akşam ayrı süt kaydı: kooperatif_sut_ayar, kooperatif_sut_sagim, koop_sut_toplama, koop_sut_toplama_kaydet, koop_sut_vardiya_kaydet (günün toplamını yazar), koop_sut_kaydet'e karışık gün engeli; Sürüm 4.03'te koop_sefer yenilemesi, ciftci_kooperatif_sagim ve "süt yok" işareti (kooperatif_sut_yok, koop_sut_yok) (Sürüm 4.02–4.03, Bölüm 43.5.13; 14 Aralık 2026'da canlı veritabanında çalıştırıldı). 37. dosyadan sonra çalıştırılır.

- **46.** 20270114000001_kooperatif_yem_gecmis.sql – kooperatif yem fiyat geçmişi: kooperatif_yem_fiyat_gecmisi (ürün eklenince ve fiyatı değişince veritabanı yazar; okuma kooperatif ve bağlı çiftçi), başlangıç geçmişi (Sürüm 4.07, Bölüm 43.5.13; 14 Aralık 2026'da canlı veritabanında çalıştırıldı). 36. dosyadan sonra çalıştırılır.

- **47.** 20270115000001_kooperatif_acilis.sql – kooperatifin Excel ile açılışı: kooperatif_sut_devir (ayın 1'inden açılış gününe kadarki süt, üye başına toplam litre; okuma kooperatif ve bağlı çiftçi, yazma yalnız işlevlerle), koop_acilis_yukle (üyeler, devreden bakiye, ayın sütü ve depo sayımı tek işlemde), koop_sut_devir_degistir, koop_finans yeniden tanımlandı (devir sütünü sayar) (Sürüm 4.11, Bölüm 43). 38. dosyadan sonra çalıştırılır; tekrar çalıştırılabilir. **Canlıda çalıştırıldı (14 Aralık 2026).**

- **48.** 20270116000001_guvenlik_sertlestirme.sql – güvenlik ve performans sertleştirmesi: \_ciftlik_bag_kontrol tetiği (10 tablo; hayvan, yem, aşı türü, önceki görev aynı işletmede), kullanici_eposta kilidi kullanıcı adı + adres başına (giris_denemeleri'ne ip ve birincil anahtar, \_istek_ip), anon ve tetik fonksiyonu yetkileri, 15 fonksiyonda search_path, \_alis_fiyati_koru tetiği, ornek_veri_temizle denetim kaydını silmez, 22 yabancı anahtar dizini, 7 politikada (select auth.uid()), 6 tabloda politikalar ayrıldı, tekrarlanan dizin kaldırıldı, kooperatif_kod_denemeleri'ne birincil anahtar (Sürüm 4.12, Bölüm 3.2). Tekrar çalıştırılabilir. Canlıda çalıştırıldı (14 Aralık 2026); güvenlik denetiminde anon'a açık tek fonksiyon kullanici_eposta, arama yolu eksik fonksiyon yok.

- **49.** 20270117000001_para_sut_dogrulugu.sql – para ve süt doğruluğu: milk_deliveries.birim_fiyat kooperatif ölçümünde boş olabilir (fiyat bekleniyor; elle girilen teslimatta zorunlu), teslimat_cari fiyatsız teslimatı cariye yazmaz, \_koop_karne_senk fiyat beklemeden yazar (son 60 günün eksik günleri bir kez eşitlenir), \_teslimat_degismez tetiği (kilo/fiyat/tarih değişmez), \_koop_sut_kontrol'e toplayıcı tarih sınırı, yem_alim_cari'de "20 torba" (Sürüm 4.13, Bölüm 9.2). Tekrar çalıştırılabilir. **Canlıda çalıştırıldı (14 Aralık 2026).**

- **50.** 20270118000001_guvenlik_2.sql – güvenlik (ikinci rapor): \_sifre_degisim tablosu ve \_sifre_tamam() (oturumdaki app_metadata.sifre_degistir), uye_mi / rol_var_mi / kooperatif_yetkili_mi / kooperatif_yonetici_mi / \_koop_calisan_id işaretliyken yanlış döner; personel_ac, personel_sifre, koop_calisan_ac, koop_calisan_sifre işareti app_metadata'ya da yazar (bcrypt 10 tur); sifre_degisti yalnız şifre değiştiyse işareti kaldırır; kooperatif_uyeleri.davet_kodu sütun yetkisi kapalı + koop_davet_kodlari; \_tedavi_bekleme_koru tetiği; tasks.animal_id on delete set null (Sürüm 4.14, Bölüm 3.2). Tekrar çalıştırılabilir. **Canlıda çalıştırıldı (14 Aralık 2026).**

- **51.** 20270119000001_sut_kalitesi.sql – süt kalitesi: kooperatif_sut_kalite (üye + tarih başına yağ, protein, shs, bakteri; en az biri dolu; \_koop_kalite_kontrol tetiği: üye aynı kooperatifte, ileri tarih yok, en çok ~13 ay geri), kooperatif_kalite_ayar (kurallar jsonb); ikisini de yalnız kooperatif yöneticisi okur/yazar; ciftci_kooperatif_kalite(p_farm, p_bas) çiftçiye kendi üyeliğinin tahlillerini ve kuralları verir (Sürüm 4.17, Bölüm 43.2). Tekrar çalıştırılabilir. **Canlıda çalıştırıldı (14 Aralık 2026).**

- **52.** 20270120000001_bsks_icmal.sql – BSKS icmali: kooperatif_uye_bsks (üye başına isletme_no 'TR' + 6–14 rakam, inek_sayisi; \_koop_bsks_kontrol tetiği: üye aynı kooperatifte); yalnız kooperatif yöneticisi okur/yazar; TC kimlik no tutulmaz (Sürüm 4.18, Bölüm 43.2). Tekrar çalıştırılabilir. **Canlıda çalıştırıldı (14 Aralık 2026).**

- **53.** 20270121000001_whatsapp_destek.sql – WhatsApp destek hattı: platform_ayarlari (anahtar whatsapp_destek / destek_saatleri; RLS açık, doğrudan erişim yok), destek_bilgisi() herkese açık okuma, destek_ayarla() yalnız platform yöneticisi; numara ülke kodlu saklanır (Sürüm 4.19, Bölüm 4.12). Tekrar çalıştırılabilir. **Canlıda çalıştırıldı (14 Aralık 2026).**

- **54.** 20270122000001_sut_dogum_islem.sql – inek_sut_kaydet (hayvan bazlı sütte günün toplamı veritabanında, gün kilidiyle) ve dogum_kaydet (doğum olayı + yavrular + anne tek işlemde); ikisi de security invoker, yalnız giriş yapmış kullanıcı (Sürüm 4.30, Bölüm 9.2). 53. dosyadan sonra. Tekrar çalıştırılabilir. Canlı veritabanında 15 Aralık 2026'da çalıştırıldı.

- **55.** 20270123000001_davet_kodu_suresi.sql – davet kodu güvenli rastgele üretim (gen_random_uuid) ve 30 gün süre (davet_bitis); kooperatif_baglan süresi dolan kodu reddeder; koop_davet_bilgi (kod + son geçerlilik, yalnız yönetici) ve koop_davet_yenile (bağlanmamış üyeye yeni kod, yalnız yönetici); üye telefonu biçim kuralı (NOT VALID) (Sürüm 4.33, Bölüm 9.2). 54. dosyadan sonra. Tekrar çalıştırılabilir. Canlı veritabanında 15 Aralık 2026'da çalıştırıldı (işletme sahibi SQL Editor'de; sütun, kurallar ve yetkiler denetlendi).

- **56.** 20270124000001_sut_olcum_ayar.sql – hayvan bazlı sütte günde kaç sağım (farm_settings.sagim_sayisi: 2 sabah + akşam, 1 tek sağım) ve inek inek ölçüm günü (olcum_gunu: boş her gün, 0–6 haftanın günü, 0 Pazar) (Sürüm 4.35, Bölüm 25.2). 55. dosyadan sonra. Tekrar çalıştırılabilir. Canlı veritabanında 15 Aralık 2026'da çalıştırıldı (önce geri alınan denemede kurallar sınandı; sütunlar ve iki kural denetlendi).

- **57.** 20270125000001_besi_hedef.sql – besi hedef (kesim) ağırlığı farm_settings.besi_hedef_kg (boş veya 50–2000 kg) (Sürüm 4.36, Bölüm 16). 56. dosyadan sonra. Tekrar çalıştırılabilir. Canlı veritabanında 15 Aralık 2026'da çalıştırıldı (önce geri alınan denemede kural sınandı).

- **58.** 20270126000001_telefon_bildirim.sql – telefona bildirim: push_abonelik (kişi yalnız kendi telefonlarını görür), push_plan (14 günlük hatırlatma özeti; push_plan_yaz ile yalnız üye yazar), push_anahtar (VAPID; yalnız sunucu), push_acik_anahtar, push_kapat; pg_net ve pg_cron eklentileri ve her sabah 04:30 UTC (07:30 Türkiye) "bildirim" Edge Function çağrısı (Sürüm 4.37, Bölüm 18). 57. dosyadan sonra. Tekrar çalıştırılabilir. Canlı veritabanında 15 Aralık 2026'da çalıştırıldı; Edge Function kuruldu (JWT denetimi kapalı: zamanlayıcı çağırır; deneme bildirimi oturumu kendisi denetler), anahtar üretildi, yetkiler denetlendi.

- **59.** 20270127000001_adimi_degistir.sql – kişinin kendi adını değiştirmesi: adimi_degistir(p_ad) (security definer; yalnız kendi farm_members.ad_soyad satırları, rol ve yetki değişmez; 2–120 karakter) (Sürüm 4.40, Bölüm 39.2). 58. dosyadan sonra. Tekrar çalıştırılabilir. **Canlı veritabanında 15 Aralık 2026'da çalıştırıldı ve denetlendi** (işlev var, yalnız oturum açmış kullanıcı çağırabilir).

- **60.** 20270128000001_beta_donemi.sql – beta dönemi (Sürüm 4.42, Bölüm 2.3): platform_ayarlari'na 'beta' anahtarı (ilk çalıştırmada açık), beta_acik(), abonelik_etkin'de 'beta' durumu (deneme paketindekiler ücretsiz ve yazabilir), abonelik_bilgisi ve destek_bilgisi'ne beta bilgisi, platform_beta_ayarla(acik) (yalnız platform yöneticisi; kapatınca deneme paketindekilere 60 gün). 59. dosyadan sonra. Tekrar çalıştırılabilir; tekrar çalıştırmak yöneticinin aç/kapat seçimini değiştirmez. **16 Aralık 2026'da canlı veritabanında çalıştırıldı ve denetlendi (beta açık; aç/kapat işlevini yalnız oturum açmış kullanıcı çağırabilir, yönetici denetimi işlevin içinde).**

- **61.** 20270129000001_sut_litre.sql – sütte yalnız litre (Sürüm 4.46, Bölüm 9): farm_settings.kg_l varsayılanı ve bütün değerler 1, kayıtlı teslimatların kg_l'si 1; sütun açıklamaları (miktar sütunları litredir). Tekrar çalıştırılabilir. **Canlı veritabanında çalıştırılmış (21 Aralık 2026 tutarlılık denetiminde doğrulandı).**

- **62.** 20270130000001_tank_tarih_sirasi.sql – tank tarih sırasıyla (Sürüm 4.48, Bölüm 9): tank_hesapla(farm) fonksiyonu; v_tank tank_l'yi tarih sırasıyla hesaplar (en az 0) ve sona eksik_l (girilen sütten fazla teslim edilen litre) ekler; teslimatlar sayıma teslim tarihine göre bağlanır. Tekrar çalıştırılabilir. **Canlı veritabanında çalıştırılmış (21 Aralık 2026 tutarlılık denetiminde doğrulandı).**

- **63.** 20270131000001_hayvan_rasyon.sql – hayvan bazlı yem (Sürüm 4.49, Bölüm 25.4): rasyon_hayvan_kaydet(farm, hayvan, kalemler) – hayvana özel rasyon, boş dizi kaldırır; yem_tuketim_isle hayvan bazlı yem açıkken özel rasyonlu hayvanı kendi rasyonundan düşer. Tablo değişikliği yok. Tekrar çalıştırılabilir. **Canlı veritabanında çalıştırılmış (21 Aralık 2026 tutarlılık denetiminde doğrulandı).**

- **64.** 20270201000001_personel_cikis.sql – personelin sürüden çıkarması sahibin ayarına bağlı (Sürüm 4.50, Bölüm 39.2): farm_settings.personel_cikis (varsayılan false); animals üzerinde hayvan_cikis_yetki tetikleyicisi (Aktif hayvanın yaşam durumunu sahip/yönetici olmayan kullanıcı, izin kapalıyken değiştiremez). Tekrar çalıştırılabilir. **Canlı veritabanında çalıştırılmış (21 Aralık 2026 tutarlılık denetiminde doğrulandı).**

- **65.** 20270202000001_guvenlik_hiz.sql – güvenlik ve hız (Sürüm 4.51, Bölüm 4.10): sistem_jeton (yalnız sunucu) ve sabah bildirim görevinin x-agrovia-cron başlığı; \_koop_uye_koru search_path; push_plan(farm_id) dizini; kupe_sorgu_log + kupe_sorgu_izin() (10 dakikada 20, günde 300). Tekrar çalıştırılabilir. **Canlı veritabanında çalıştırılmış (21 Aralık 2026 tutarlılık denetiminde doğrulandı).**

- **66.** 20270203000001_bildirim_isletme.sql – bildirim planı işletmedeki herkes için (Sürüm 4.52, Bölüm 18): push_plan_yaz_isletme(farm, yönetici planı, personel planı); bildirimi açık aktif üyelere role göre yazar. Tekrar çalıştırılabilir. **Canlı veritabanında çalıştırılmış (21 Aralık 2026 tutarlılık denetiminde doğrulandı).**

- **67.** 20270204000001_koop_kredi_limiti.sql – kooperatif üye kredi limiti (Sürüm 4.56, Bölüm 43.5.9): kooperatif_kredi_limiti tablosu (uye_id boşsa genel limit; doğrudan erişim kapalı), koop_kredi_limitleri(kooperatif) ve koop_kredi_limit_ayarla(kooperatif, üye, limit) – yalnız kooperatif yöneticisi; limit boşsa kaldırılır. Tekrar çalıştırılabilir. 66. dosyadan sonra çalıştırılır. **21 Aralık 2026'da canlı veritabanında çalıştırıldı (tablo, RLS, yetkiler doğrulandı)** (çalıştırılmamış bir kurulumda Finans'ta "Kredi limiti için … 67. dosya çalıştırılmalı" notu görünür, satış eskisi gibi limitsiz çalışır). Testi: supabase/tests/kooperatif_18_testleri.sql.

- **68.** 20270205000001_toplama_kalite.sql – süt toplamada kalite (Sürüm 4.58, Bölüm 43): kooperatif_toplama_ayar (açık/kapalı, varsayılan kapalı; sıcaklık sınırı 1–20 °C, varsayılan 8) ve kooperatif_toplama_kalite (üye, tarih, sağım: gün/sabah/akşam; sıcaklık −5…45 °C, alkol negatif/pozitif, numune no en çok 30 karakter; kaydı yazanın adı). Fonksiyonlar: koop_toplama_ayar (kooperatif yetkilisi okur), koop_toplama_ayar_kaydet (yalnız yönetici), koop_toplama_kalite_yaz (ayar açıkken; süt toplayıcı yalnız kendi üyelerine, bugün ve önceki iki gün; üç alan da boşsa kayıt silinir) ve ciftci_kooperatif_toplama_kalite (bağlı çiftçi kendi kayıtlarını ve sınırı görür). Tablolara doğrudan yazma kapalı; okuma kooperatif yetkilisine açık. Tekrar çalıştırılabilir. 67. dosyadan sonra çalıştırılır. **21 Aralık 2026'da canlı veritabanında çalıştırıldı (tablolar, RLS, yetkiler doğrulandı)** (çalıştırılmamış bir kurulumda Süt alımı'nda gelişmiş ayar satırı görünmez; süt alımı eskisi gibi çalışır). Testi: supabase/tests/kooperatif_19_testleri.sql.

- **69.** 20270206000001_toplama_antibiyotik.sql – süt toplamada antibiyotik hızlı testi (Sürüm 4.62, Bölüm 43): kooperatif_toplama_ayar.antibiyotik_acik (varsayılan kapalı), kooperatif_toplama_kalite.antibiyotik (negatif/pozitif) ve red_litre (yalnız pozitifte); koop_toplama_ayar "antibiyotik" anahtarını da döndürür; yeni imzalar koop_toplama_ayar_kaydet(…, p_antibiyotik) ve koop_toplama_kalite_yaz(…, p_antibiyotik, p_red_litre) – eski imzalar kalır ve antibiyotik sonucunu korur; pozitif sonuç, o sağımın (günün) süt kaydı varken yazılamaz; kooperatif_sut ve kooperatif_sut_sagim'e tetik: pozitif kayıt varken o üyenin o sağımına (günlükte o güne) süt girilemez; antibiyotik kapalıyken yeni sonuç girilemez (eskisi korunur); ciftci_kooperatif_toplama_kalite yeni sütunlarla yeniden kuruldu. **21 Aralık 2026'da canlı veritabanında çalıştırıldı (sütunlar, tetikler ve yetkiler doğrulandı)** (önyüz geriye uyumlu: dosya yoksa ayar panelinde "69. dosya bekleniyor" yazar, antibiyotik seçeneği çıkmaz, kalite kaydı eskisi gibi çalışır). Testi: supabase/tests/kooperatif_20_testleri.sql (4).

- **70.** 20270207000001_red_bildirim.sql – reddedilen süt için anlık telefon bildirimi (Sürüm 4.68, Bölüm 43): push_anlik kuyruğu (yalnız sunucu erişir; kişi + kaynak tekil), kooperatif_toplama_kalite'ye antibiyotik pozitif olunca bağlı çiftçinin sahip/yöneticilerine ve kooperatif yöneticilerine bildirim yazan tetikleyici, sunucu işlevini jetonla hemen çağıran \_push_anlik_tetikle(). 58., 65. ve 69. dosyalardan sonra çalıştırılır. **21 Aralık 2026'da canlı veritabanında çalıştırıldı** (tablo, tetikleyici, yetkiler ve satır güvenliği doğrulandı; "bildirim" sunucu işlevinin 4.68 sürümü önce kuruldu ve jetonla gelen anlık çağrıya cevap verdi). Önyüz dosya olmadan da çalışır.

- **71.** 20270208000001_red_bildirim_duzeltme.sql – reddedilen süt bildirimi düzeltmeleri (Sürüm 4.69, Bölüm 43): \_koop_red_bildirim yenilenir – çiftçi alıcıları açıkça sahip/yönetici, kooperatif yöneticisinde onaylı e-posta, pozitif düzeltilince gönderilmemiş bildirim silinir. 70. dosyadan sonra çalıştırılır; tekrar çalıştırılabilir. Durum: 22 Aralık 2026'da işletme sahibinin onayıyla canlı veritabanında çalıştırıldı; aynı anda bildirim sunucu işlevi de yeniden kuruldu (sürüm 4). Canlıda doğrulandı: jetonsuz ve yanlış jetonlu çağrı 403, jetonlu çağrı 200; geri alınan denemede pozitif yazınca kuyruğa 1 bildirim girdi, negatife düzeltince silindi.

- **72.** 20270209000001_asistan.sql – Agrovia AI (Sürüm 4.74, Bölüm 4): ai_ayar (tek satır; durum varsayılan kapalı), ai_isletme, ai_kullanim (metin saklanmaz; 90 gün) – üçü de istemciye kapalı; ai_durum, ai_soru_baslat, ai_isletme_kapat (oturumlu kullanıcı), ai_yonetim_ozet, ai_ayarla, ai_isletme_sec (yalnız platform yöneticisi), ai_soru_bitir (yalnız sunucu). 71. dosyadan sonra çalıştırılır; tekrar çalıştırılabilir. 22 Aralık 2026'da işletme sahibinin onayıyla canlı veritabanında çalıştırıldı; aynı anda asistan sunucu işlevi kuruldu. Testler: supabase/tests/asistan_testleri.sql, asistan_es_zaman.sh.

- **73.** 20270210000001_asistan_kooperatif.sql – Agrovia AI kooperatif panelinde (Sürüm 4.76, Bölüm 4): ai_kooperatif (istemciye kapalı); ai_kullanim.kooperatif_id (her satır ya işletmeye ya kooperatife aittir); ai_koop_durum, ai_koop_soru_baslat (kooperatif yetkilisi), ai_koop_kapat (yalnız kooperatif yöneticisi), ai_koop_sec (yalnız platform yöneticisi); ai_yonetim_ozet kooperatifleri de verir. 72. dosyadan sonra çalıştırılır; tekrar çalıştırılabilir. Canlı veritabanında 22 Aralık 2026'da çalıştırıldı, sunucu işlevi asistan aynı gün güncellendi. Testler: supabase/tests/asistan_kooperatif_testleri.sql.

- **74.** 20270211000001_asistan_servis_kota.sql – Agrovia AI servis kotası (Sürüm 4.77, 4.79; Bölüm 4): ai_servis_cagri, ai_servis_durum (istemciye kapalı); ai_ayar servis sınırları ve iki onay sütunu; ai_sunucu_baslat, ai_servis_ayir, ai_sunucu_bitir (yalnız sunucu); ai_servis_ayarla, ai_onayla (yalnız platform yöneticisi). ai_soru_baslat, ai_koop_soru_baslat ve ai_soru_bitir kaldırılır; bu yüzden yeni asistan sunucu işlevi hemen ardından kurulur. 73. dosyadan sonra çalıştırılır, tekrar çalıştırılabilir; 72 veya 73 yeniden çalıştırılırsa ardından 74 de çalıştırılır. **Canlı veritabanında çalıştırıldı, 23 Aralık 2026** (yeni asistan işleviyle birlikte). Testler: supabase/tests/asistan_servis_testleri.sql, asistan_es_zaman.sh.

- **75.** 20270212000001_kayit_kaybi.sql – kayıt kaybı ve çift ödeme (Sürüm 4.92; Bölüm 3.3, 43; **canlıda çalıştırıldı, 23 Aralık 2026**): inek_sut_kaydet_surumlu (sürüm denetimli süt), koop_cari_ekle_tek ve kooperatif_islem tablosu (istemciye kapalı). Eski işlevler ve kayıtlar değişmez.

- **76.** 20270213000001_kayit_kaybi_2.sql – 4.92 incelemesinin düzeltmeleri (Sürüm 4.93; 75'ten sonra; **canlıda çalıştırıldı, 23 Aralık 2026**): inek_sut_kaydet aynı adla yenilenir (elle girilen ve ölçümden gelen toplam ayrılır, tedaviye göre ilaçlı), koop_islem_kapat eklenir. Var olan kayıtlar değişmez.

- **77.** 20270214000001_koop_sut_yeniden.sql – süt toplayıcının aynı miktarı yeniden göndermesi (Sürüm 4.96; 75 ve 76'dan bağımsız; **canlıda çalıştırıldı, 23 Aralık 2026**): koop_sut_kaydet aynı adla yenilenir, miktarı aynı olan satır atlanır. Var olan kayıtlar değişmez.

- **78.** 20270215000001_kayit_kaybi_3.sql – 4.93 incelemesinin düzeltmeleri (Sürüm 4.97; 75 ve 76'dan sonra; **canlıda çalıştırıldı, 23 Aralık 2026**): inek_sut_kaydet aynı adla yenilenir (ilaçlı süt onaysız azalmaz), inek_sut_kaydet_onayli ve koop_islem_sonuc işlevleri ile kooperatif_islem.halef sütunu eklenir. Eski koop_islem_kapat durur. Var olan kayıtlar değişmez.

- **79.** 20270216000001_kayit_kaybi_4.sql – 4.97 incelemesinin düzeltmeleri (Sürüm 4.98; 78'den sonra; **canlıda çalıştırıldı, 23 Aralık 2026**): milk_days üzerinde ilaçlı sütü koruyan tetikleyici, onaylı günlük kayıt işlevi gun_sut_kaydet_onayli eklenir; inek_sut_kaydet_onayli onaylanan miktarı da alır. Var olan kayıtlar değişmez.

- **80.** 20270217000001_sutcu_davet_kodu.sql – süt toplayıcı davet kodu (Sürüm 5.0; 23 Aralık 2026; canlıda çalıştırıldı): kooperatif_sutcu_davetleri ve sutcu_kod_denemeleri tabloları (doğrudan erişim yok); yöneticiye koop_sutcu_davet_ver, koop_sutcu_davetleri, koop_sutcu_davet_iptal; giriş yapmamış kişiye sutcu_davet_bak, sutcu_davet_kullan. koop_calisan_ac aynı davranışla ortak yardımcıyı kullanır. Var olan kayıtlar değişmez. Dosya yokken yönetici kod seçeneğini görmez, eski hesap açma sürer.

- **81.** 20270218000001_kayit_kaybi_5.sql – 4.98 incelemesinin düzeltmeleri (Sürüm 5.1; 79'dan sonra; \*\*canlıda çalıştırıldı, 24 Aralık 2026\*\*): milk_days üzerinde yeni günün ilaçlı sütünü ölçümlerin altına düşürmeyen tetikleyici, günün taşınmasını engelleyen tetikleyici, giriş yapmış kullanıcının gün satırını doğrudan silme yetkisinin kaldırılması. Var olan kayıtlar değişmez; dosya yokken önyüz ölçümleri kendisi denetler.

- **82.** 20270219000001_kayit_kaybi_6.sql – 5.1 incelemesinin düzeltmeleri (Sürüm 5.2, 5.3'te yenilendi; 81'den sonra; \*\*canlıda çalıştırıldı, 24 Aralık 2026\*\*): işlem sonunda gün ile ölçümleri eşitleyen tetikleyiciler (cow_milk_records, milk_days), uyuşmayan günleri listeleyen sut_ilacli_farklari, tank hesabından farkın düşülmesi, benzer kaydı söyleyen koop_cari_ekle_tekil ve iki dizin. Var olan kayıtlar değişmez.

- **86.** 20270223000001_sorun_bildir.sql – Sorun bildir ve hata kaydı (Sürüm 5.7; 82'den sonra; **canlıda çalıştırıldı, 24 Aralık 2026**): sorun_bildirimleri, hata_kayitlari ve hata_hakki tabloları (doğrudan erişim yok); kullanıcıya sorun_bildir, sorunlarim, hata_bildir; yöneticiye platform_sorunlar, platform_sorun_guncelle, platform_hatalar; her gece sorun_temizle. Var olan tablolar değişmez. 83–85 numaraları platform hazırlığı taslaklarına ayrılmıştır (ayrı planlama dalı).

- **87.** 20270224000001_yonetim_iki_adim.sql – yönetim paneline iki adımlı giriş (Sürüm 5.8; 86'dan sonra; **canlıda çalıştırıldı, 24 Aralık 2026**): platform_yonetici_mi eşleştirilmiş telefon varsa kod girilmiş oturum ister; platform_yonetici_durum ve iç platform_hesabi_mi eklenir; abonelik_bilgisi, \_ai_genel_uygun, \_ai_yetki aynı kalır, yalnız yönetici denetimi hesaba bakar. abonelik_etkin işlevini artık kullanıcı doğrudan çağıramaz. 25, 60 veya 74. dosya yeniden çalıştırılırsa ardından 87 de çalıştırılmalıdır.

- **88.** 20270228000001_mustahsil_dokumu.sql – müstahsil dökümü (Sürüm 5.22; **canlıda çalıştırıldı, 25 Aralık 2026**): kooperatif_mustahsil_oran (ay başına stopaj, bagkur, borsa; %0–20) ve kooperatif_mustahsil_uye (Bağ-Kur kesilmeyecek üye, ay); yalnız kooperatif yöneticisi okur/yazar; kooperatif_cari üzerinde aynı üyeye aynı ayın müstahsil kesintisini ikinci kez yazdırmayan tekil dizin. Var olan kayıtlar değişmez. Tekrar çalıştırılabilir.

- **89.** 20270301000001_sut_gunu_sil.sql – süt gününü silme (Sürüm 5.22; **canlıda çalıştırıldı, 25 Aralık 2026**): gun_sut_sil(p_farm, p_tarih, p_toplam); yalnız sahip ve yönetici; kapalı ay, değişmiş gün ve teslim edilmiş süt silinmez; günün inek ölçümleri de silinir. Doğrudan silme kapalı kalır. 82. dosyadan sonra. Tekrar çalıştırılabilir.

- **90.** 20270302000001_ucretsiz_paket_koop_deneme.sql – 20 hayvana kadar ücretsiz paket ve kooperatif denemesi (Sürüm 5.31; **canlıda çalıştırıldı, 28 Aralık 2026**): plans ucretsiz ve yeni sınırlar, abonelik_etkin "ucretsiz" durumu, kooperatif_abonelik, kooperatif_abonelik_bilgisi, platform_kooperatif_abonelikleri, platform_kooperatif_abonelik_kaydet. Tekrar çalıştırılabilir.

- **83–85.** Hesap güvenliği dosyaları 25 Aralık 2026'da canlıda çalıştırıldı (işletme sahibi: "Hepsini yayına al"). Üyelik, personel hesabı ve kooperatif yetkisi işlevlerini yeniler; tablo ve kayıt değişmez. Dosyalar: 20270220000001_hesabim.sql, 20270221000001_uyelik_guvenligi.sql, 20270222000001_koop_kisi_yetkisi.sql (işletme sahibinin isteğiyle depoda). Eski üyelik ve kooperatif çalışanı dosyaları yeniden çalıştırılırsa ardından bunlar da çalıştırılmalıdır.

1–7 canlı veritabanında çalıştırıldı; 8. ve 9. dosyalar da çalıştırıldı (4 Aralık 2026); 10. ve 11. dosyalar da çalıştırıldı; 12. dosya (Sürüm 3.18) da çalıştırıldı; 13., 14. ve 15. dosyalar (panel düzeni, aşı, sağım sırası) da çalıştırıldı (5 Aralık 2026); 16. dosya 20261217000001_soy.sql (Sürüm 3.28) de çalıştırıldı (5 Aralık 2026); 17. dosya 20261218000001_dogum.sql (Sürüm 3.30) de çalıştırıldı (5 Aralık 2026); 18. dosya 20261219000001_gelir_gider.sql (Sürüm 3.32) de çalıştırıldı (5 Aralık 2026); 19. dosya 20261220000001_kisisel_gorunum.sql (Sürüm 3.38) de çalıştırıldı (5 Aralık 2026); 20. dosya 20261221000001_yem_turleri.sql (Sürüm 3.39, isteğe bağlı) de çalıştırıldı (5 Aralık 2026); 21. ve 22. dosyalar (20261222000001_inek_laktasyon.sql, 20261223000001_ornek_temizle.sql) da çalıştırıldı (7 Aralık 2026); 23. dosya 20261224000001_tartim.sql (Sürüm 3.57) de çalıştırıldı (7 Aralık 2026); 24. dosya 20261225000001_besi_ayar.sql (Sürüm 3.58) de çalıştırıldı (7 Aralık 2026); 25.–28. dosyalar (20261226000001_abonelik.sql, 20261227000001_profil_foto.sql, 20261228000001_kullanici_sil.sql, 20261229000001_yonetim.sql) tek birleşik dosya olarak çalıştırıldı ve platform_kurucu_ayarla ile işletme sahibi platform yöneticisi, işletmesi kurucu işletme yapıldı (8 Aralık 2026); 29. dosya 20261230000001_yem_besin.sql (Sürüm 3.68) de çalıştırıldı (9 Aralık 2026); 30. dosya 20261231000001_kooperatif.sql (Sürüm 3.75) de çalıştırıldı (11 Aralık 2026); 31. dosya 20261231000002_kooperatif_2.sql ve 32. dosya 20261231000003_kooperatif_3.sql (Sürüm 3.77, 3.79) de çalıştırıldı (12 Aralık 2026; dokuz fonksiyonun ve iki tablonun canlıda bulunduğu, giriş yapmamış kişiyi reddettiği denetlendi) (13 çalıştırılmadan düzen yalnız cihazda saklanır; 14 çalıştırılmadan aşı kaydı açılmaz; 15 çalıştırılmadan sağım sırası küpe numarasına göre kalır; 16 çalıştırılmadan baba yalnız işletme dışı ad veya tohumlama kaydından gelir; 17 çalıştırılmadan "Henüz doğmadı" ertelemesi kaydedilmez; 18 çalıştırılmadan elle gelir-gider, alış fiyatı ve satış tutarı kaydedilmez, ama süt, yem, kesinti, tohumlama ve tedavi masrafı gelir-giderde görünür; 19 çalıştırılmadan tema ve görünüm seçimleri yalnız o cihazda, kullanıcıya özel saklanır; 20 çalıştırılmadan eski kaba yemler "Diğer kaba yem" görünür) (önyüz bunlar çalışmadan da diğer işleri bozmadan çalışır; ilgili ekran "SQL eki çalıştırılmamış" der). Test dosyası supabase/tests/rls_testleri.sql: 45 test (yetki, iptal, kapalı ay, yem carisi, tüketim, kullanıcı adı, finans, kayıt, personel, çevrimiçi, görevler, işlem geçmişi, gelişmiş ayarlar ve görev fotoğrafı, hayvan bazlı süt, panel düzeni, aşı, sağım sırası, soy denetimi, doğum ertelemesi ve ikiz/ölü yavru, gelir-gider yetkileri, kişisel görünüm, örnek veri temizleme, tartım, abonelik ve deneme, paket sınırları ve salt okunur, platform yöneticisi, profil fotoğrafı, kullanıcıyı işletmeden çıkarma, yönetim paneli ve duyurular). Tarayıcı testleri tests/e2e klasöründedir: yem (26), finans (7), hava/fotoğraf/kurulum (6), kayıt, onay kutusu, yasal sayfalar ve sihirbazda adım atlama (4), personel/kullanıcılar (4), görevler (5), otomatik hatırlatmalar (4), ertesi gün yaş ilerlemesi ve işlem geçmişi (4), gelişmiş ayarlar, görev fotoğrafı ve üreme süreleri (6), UKON ve konuma göre bölge (4), geniş panel teması (5), hayvan bazlı süt girişi (8), panel düzeni ve süt/yem grafik geçişi (9), aşı ve ilaç (9), üreme ve doğum, hayvan detayında gebelik çubuğu, görünüm seçimi ve listeden boğa seçimi (12), hayvan analizi grafikleri (7), başlangıç rehberi, "Bana göster" işaretçisi ve yardım (11), bilgi bankası (11), çiftçi kullanım denemesi (7), sağım sırası/ölçüm-tank farkı/laktasyon (6), raporlar, fiyat grafiği, gelir-gider, kârlılık ve Excel çıktısı (13), soy ağacı ve tüm işletme görünümü (9), doğum ekranı (7), gelir-gider (6), örnek verileri temizleme (5), boş işletme (17), e-Devlet'ten doldur (6), küpeyi fotoğrafla oku (5), e-Devlet otomatik sorgu (4), besi ve tartım, aç/kapa ayarı (10), besi veritabanı yazımı ve ayar eki – sahte Supabase (5), abonelik şeritleri, Abonelik sayfası ve platform yönetimi – sahte Supabase (10), profil fotoğrafı – deneme modu ve sahte Supabase (4), kullanıcıyı işletmeden çıkarma – deneme modu ve sahte Supabase (4), tanıtım sitesi (11), yönetim girişi, özet, duyurular ve duyuru şeridi – deneme modu ve sahte Supabase (8), kooperatif paneli ve Yönetim \> Kooperatifler (davet mesajı dahil) – deneme modu ve sahte Supabase (15), çiftçinin kooperatife bağlanması, karneye aktarma ve bağlı süt modu – deneme modu ve sahte Supabase (11), hayvan listesi sıralaması (4), kooperatif kayıt geçmişi, gerekçe ve itiraz – deneme modu ve sahte Supabase (18), küpe no alanı (TR + il kodu + küpedeki numara) ve tam ekran fotoğraf (7), hayvanı kalıcı silme (4), kooperatif yem fiyatları ve canlı ekran – deneme modu ve sahte Supabase (8), kooperatif çalışanları ve üye ataması – deneme modu ve sahte Supabase (13), kooperatif depo, yem satışı, cari ve tank doluluğu – deneme modu ve sahte Supabase (12), kooperatif fiyat kilidi ve torba ağırlığı – deneme modu ve sahte Supabase (10), kooperatif mesai saatleri, konum, toplama noktası ve uzak kayıt – deneme modu ve sahte Supabase (15), süt toplama rotaları ve toplayıcının rota ekranı – deneme modu ve sahte Supabase (13), yem teslimi ve teslim fotoğrafı – yönetici, toplayıcı ve çiftçi; deneme modu ve sahte Supabase (19); suttoplama.js – süt toplama düzeni ve sabah/akşam kaydı (10). Birim testleri (vitest): 458, 72 dosya (21 Aralık 2026; Sürüm 4.69). Tarayıcı test dosyası: 83 (tests/e2e); Sürüm 4.30 sonrası eklenenler her sürüm kutusunun "Test" kısmında yazılıdır. Kooperatif Excel açılışı: koopacilis.js (9).

## A.2 Kooperatif paneli: 3.75 – 4.41 dökümü (eski 41.3 madde 8b)

- **8b.** **Kooperatif paneli (Bölüm 43):** 1. aşama Sürüm 3.75'te yapıldı (30. dosya 11 Aralık 2026'da canlı veritabanında çalıştırıldı). Başlangıç rehberi (3.76), aylık hesap ve 2. aşama – çiftçinin davet koduyla bağlanması, kooperatif sütünün karneye aktarılması (3.77) ile kayıt geçmişi, gerekçe ve itiraz (3.79) 12 Aralık 2026'da canlıya alındı (Sürüm 3.80); 31. ve 32. dosyalar da 12 Aralık 2026'da canlı veritabanında çalıştırıldı. Tek kooperatif sınırı ve bağlı süt modu (43.5.13 adım 1–2) Sürüm 3.88'de yapıldı; 34. dosya 12 Aralık 2026'da canlı veritabanında çalıştırıldı. Türkiye tarihi ve çiftçi fiyatıyla yazma düzeltmesi Sürüm 3.89'da (35. dosya, 13 Aralık 2026'da çalıştırıldı). Kooperatif yem fiyat listesi ve canlı ekranlar Sürüm 3.90'da (36. dosya canlı veritabanında çalıştırıldı). Kooperatif çalışanları (yönetici, süt toplayıcı), üye ataması ve toplayıcının kısıtlı paneli Sürüm 3.91'de (37. dosya); çalışanın konumu ve harita Sürüm 3.97'de yapıldı. Kooperatifin parası (depo, yem satışı, üye carisi ve ekstresi, ödeme listesi) ve çiftçinin izniyle tank doluluğu Sürüm 3.94'te (38. dosya; 37'den sonra çalıştırılır; 37. ve 38. dosyalar 13 Aralık 2026'da canlı veritabanında çalıştırıldı). Sürüm 3.95'te bağlı çiftlikte süt ve yem fiyatını kooperatif belirler, çiftçi borsa gibi görür (39. dosya, 13 Aralık 2026'da çalıştırıldı); Sürüm 3.96'da torba ağırlığı da kooperatiften gelir (ör. 40 kg'lık torba), veritabanı değişikliği yok. Sürüm 3.97'de kurulumda mesai saatleri ve süt toplayıcının mesai saatinde konumu, yöneticinin haritası (40. dosya, 13 Aralık 2026'da çalıştırıldı). Sürüm 3.98'de üyenin toplama noktası ve uzak kayıt işareti (41. dosya, 13 Aralık 2026'da çalıştırıldı). Sürüm 3.99'da süt toplama rotaları: yöneticinin Rotalar sekmesi, toplayıcının "Bugünkü rotalarım"ı ve Süt alımı'nda rota sırası (42. dosya, 13 Aralık 2026'da çalıştırıldı). Sürüm 4.00'da yem teslimi: yönetici Depo › Götürülecek'te götürülecek yemi yazar ve çalışana atar, çalışan "Teslim ettim" der, çiftçi Yem sayfasında görür ve stoğuna ekler (43. dosya, 13 Aralık 2026'da çalıştırıldı). Sürüm 4.01'de teslim fotoğrafı: işletme sahibinin kararıyla çiftçi onayı yerine çalışan yemi bıraktığı yerin fotoğrafını çeker (44. dosya, 14 Aralık 2026'da çalıştırıldı). Sürüm 4.02'de süt toplama düzeni: kurulumda günde bir / sabah ve akşam / iki günde bir seçilir; sabah ve akşamda iki sağım ayrı girilir, günün toplamı kendiliğinden yazılır (45. dosya, 14 Aralık 2026'da çalıştırıldı). Sürüm 4.05'te Rotalar sayfasında bütün rotaların tek haritası (her rota kendi renginde, rotaya dokununca öne çıkar). Sürüm 4.07'de kooperatifin "Diğer" ürünleri (yonca, saman…) çiftçinin fiyat şeridinde canlı kutu ve Fiyat sayfasında geçmiş grafiğiyle kart (46. dosya, 14 Aralık 2026'da çalıştırıldı). Sürüm 4.08'de ana paneldeki fiyat kutularına ürüne özel fotoğraf; görünümü (sade, simge, küçük fotoğraf, arka plan, yandan fotoğraf) her kullanıcı kartın sağ üstündeki düğmeden kendisi seçer. Sürüm 4.09'da internetsiz çalışma: uygulama internet yokken açılır ve telefondaki son verileri gösterir, süt kayıtları telefonda bekleyip internet gelince gönderilir, üst çubukta her zaman "Çevrimiçi / Çevrimdışı" yazar. Sürüm 4.10'da Vercel yayın sayısı azaltıldı: yedek dal yayınlanmaz, tanıtım sitesi yalnız kendi dosyaları değişince derlenir (günlük 100 yayın sınırı aşılmasın diye; Bölüm 42). Sürüm 4.11'de kooperatifin Excel ile açılışı (47. dosya, 14 Aralık 2026'da çalıştırıldı). Sürüm 4.12'de güvenlik ve performans sertleştirmesi (48. dosya, 14 Aralık 2026'da çalıştırıldı; canlıda tetikler, yetkiler, dizinler ve politikalar denetlendi; Bölüm 3.2). Sürüm 4.13'te para ve süt doğruluğu (49. dosya; Bölüm 9.2). Sürüm 4.14'te güvenlik – ikinci rapor (50. dosya; Bölüm 3.2). Sürüm 4.15'te kullanım düzeltmeleri – ikinci rapor (Bölüm 4.9) ve tek seferlik TEST kaydı temizleme dosyası. Sürüm 4.16'da e-Devlet hayvan listesinden (PDF veya kopyala-yapıştır) sürüyü tek seferde yükleme, "Nasıl yaparım?" adımlarıyla (Bölüm 7.1). Sürüm 4.17'de süt kalitesi ve kalite primi: tahlil girişi, prim kuralları, primin cariye işlenmesi, çiftçide kalite kartı (51. dosya; Bölüm 43.2). Sürüm 4.18'de BSKS icmal: aylık üye süt listesi, işletme no ve inek sayısı, inek başına süt kontrolü, iki sayfalı Excel (52. dosya; Bölüm 43.2). Sürüm 4.19'da WhatsApp destek hattı: numara Yönetim › Ayarlar'dan girilir; giriş ekranı, yardım panelleri, kooperatif yardımı ve site İletişim sayfasında "WhatsApp'tan yazın" (53. dosya; Bölüm 4.12). Sürüm 4.20'de yavrusu sürüde kayıtlı dişi İnek sayılır (Bölüm 7.2) ve Dana bıçak fiyatı yalnız UKON'dan gelir, elle girilmez (Bölüm 23.2). Sürüm 4.21'de listelerde küpe kısa gösterilir (TR500000503112 → TR50 503112); tam numara hayvanın sayfasında (Bölüm 7.4). Sürüm 4.22'de Hayvan ekle'de Tek hayvan / Toplu kayıt sekmesi: e-Devlet'te Yazdır › PDF olarak kaydet ile alınan liste yüklenir; İşletme No sütunu ayıklanır (Bölüm 7.1). Sürüm 4.23'te bunun e-Devlet uygulamasından değil web sitesinden (tarayıcıdan) yapılacağı uyarısı ve Bağlantıyı kopyala düğmesi (uygulamada Yazdır yok). Sürüm 4.24'te doğal aşımda fotoğraflı tosun kartları, hatırlatma ve listelerde kısa küpe, tohumlama kaydı olmayan inek gebe çıkınca tohumlamanın aynı formda girilmesi (Bölüm 7.3). Sürüm 4.25'te Süt › Sağmal / Kuru ekranı: bilgisi eksik inekler ve kuruya çıkarılması gerekenler öneriyle seçili gelir, tek seferde kaydedilir (Bölüm 7.3). Sürüm 4.26'da toplu kayıt anlatımı ekran görüntülü, kaydırılan 5 karta dönüştü (Bölüm 7.1). Sürüm 4.27'de toplayıcıya ve yöneticiye Google Haritalar'da yol tarifi: sıradaki durağa ve kalan duraklara, üyenin ilk süt kaydındaki konumuna (Bölüm 43; veritabanı değişikliği yok). Sürüm 4.28'de rota km'si ve süresi karayolundan (OSRM, OpenStreetMap yol verisi); harita yol boyunca çizilir; ulaşılamazsa düz mesafe. Sürüm 4.29'da haritada sütü alınan durak ve ona giden yol yeşil, kalan yol rotanın renginde. Sürüm 4.41'de harita, yol ve km yöneticinin Özet'inde ("Bugünkü toplama") ve toplayıcının rota kartında da; Ekranını önizle Özet'i açar. Sürüm 4.30'da dördüncü rapor Paket 4'ün ilk adımı: hayvan bazlı sütte günün toplamı veritabanında, doğum tek işlemde, beş liste daha sayfalı (54. dosya; Bölüm 9.2). Sürüm 4.33'te Paket 4'ün ikinci adımı, kooperatif pilotu hazırlığı: telefon doğrulama, fiyat ve cari başlangıcı değişince etki onayı, güvenli ve 30 gün geçerli davet kodu (yenilenebilir), 125 güvenli fonksiyonun yetki taraması (sorun çıkmadı; 55. dosya; Bölüm 9.2). Sürüm 4.34'te güvenlik başlığı (CSP) ve GitHub'da otomatik test (tip, kod kuralları, birim testleri, derleme). Tanıtım videoları işletme sahibinin kararıyla depodan silindi (geçmişte durur). Paket 4'ten kalan: robot koruması (Turnstile) işletme sahibinin Cloudflare hesabını bekler. Sürüm 4.31'de Raporlar'a Tam rapor: seçilen aralıkta hayvanların bütün ayrıntıları, süt, üreme, sağlık, yem ve isteğe bağlı finans tek PDF veya tek Excel dosyasında (Bölüm 17). Sürüm 4.32'de PDF tasarımı (logolu kapak, özet kutuları, grafikler, numaralı bölümler, renkli tablolar) ve "Tümü" seçenekleri (rapora girecek bölümler; ekranda bütün raporlar). Not: OSRM genel sunucusu yoğun kullanım için değildir; kooperatif sayısı artınca kendi sunucu veya ücretli hizmet gerekir. Not (15 Aralık 2026): Sürüm 4.14–4.21 Vercel'de yayınlanamamıştı (supabase-js 2.120 Node 22 ister); package.json'a "engines": {"node": "22.x"} eklendi, yayın düzeldi. Vercel'deki yayın durumu her gönderimden sonra GitHub commit durumundan kontrol edilir. Sürüm 4.03'te bir haftalık simülasyonla bulunan 15 eksik giderildi ("süt yok" işareti, çiftçiye sabah/akşam ölçümü, fiyat girilmedi uyarısı, rota "Sabah ve akşam" vb.; 45. dosyaya eklendi). Para tarafında sırada: kooperatifin cariye yazdığı yemin çiftçinin karnesine kendiliğinden yazılması, kooperatif ödemelerinin çiftçinin karnesine kendiliğinden yazılması, hakediş pusulası, Depo ve Muhasebe rolleri. Sonraki adımlar ve sırası Bölüm 43.5'te (Sürüm 3.78: 4.2 belgesindeki entegrasyon fikirleri karar olarak işlendi); ödeme en son.
