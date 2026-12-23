# Agrovia 4.89 • Merkezi yönetim ve kurumsal geçiş denetimi

23 Aralık 2026 · ChatGPT · İncelenen temel `claude/bold-carson-4lxn71` / `3196d36bbd97`. Düzeltmeler `codex/teknik-denetim-489` dalındadır. Satırlar temel sürüme, değiştirilen dosyalarda bu dalın sürümüne aittir.

## Karar

Kurumsal hesapların hazırlığı başlayabilir. Mevcut tek uygulama ve ortak veritabanı korunabilir. Tek işletmeli kapalı pilot için Claude incelemesi ve aşağıdaki kayıt kontrolleri gerekli. Çok işletmeli, ücretli genel açılışı şu aşamada önermiyorum. Yedekten dönüş, iki cihazın aynı günü düzenlemesi, yetki değişikliği ve ödeme mutabakatı henüz kanıtlanmadı.

Bu çalışma hedefli kod okuması, yerel testler ve örnek veriye dayanıyor. Canlı müşteri verisi, hesap sahipliği, ücretli planlar, DNS, mağaza konsolları ve gerçek Groq yanıtları kontrol edilmedi. Üretimde yetkisiz erişim veya silinme yaşandığı sonucu çıkarılamaz.

## Düzeltmeler ve kalan sınırlar

| Önem | Yer | Bulgu, işlem ve kabul ölçütü |
|---|---|---|
| Yüksek | src/data/bekleyen.ts 18–47, src/data/VeriContext.tsx 130–139 | Depolama doluyken önceki sürümde sayaç 1, tekrar okunan liste 0 oldu. Artık yazma ve geri okuma doğrulanmadan başarı verilmiyor. Okunamayan listenin üzerine yazılmıyor. Bozuk kayıtlar için kurtarma ekranı hâlâ yok. İki sekmede eşzamanlı yazma işlemsel değil. |
| Yüksek | src/data/bekleyen.ts 73–84, src/data/yaz.ts 22 | Kuyruğun işletmesi ve getirilmiş aktif işletme farklı olabiliyordu. Aynı işletmede kullanıcı değişimi de denetleniyor. İki koşulda da sıra korunuyor. Sunucudaki üyelik denetimi ayrıca gerekli. |
| Orta | src/data/kaynak.ts 302, src/data/sayfala.ts 6–17 | 80 sağmal × 3 sağım × 121 gün = 29.040 satır. Önceden 20.000 okunuyor ve sınır uyarısı çıkıyordu. Yeni üst sınır 30.000. Örnek tam okunuyor. 83 sağmalda 30.129 satırla yine aşılır. Tam 30.000'de de koruyucu uyarı çıkabilir. Bu geçici kapasite artışıdır. |
| Yüksek | src/domain/rapor.ts 128–136, src/domain/raporTablo.ts 125–152, src/pages/Rapor.tsx 102–131 | Son 121 gün dışında kalan dönemin değişimi yanıltıcıydı. Canlı veri için 60 günlük seçim bugün biterse iki dönem sığıyor, 61 günde sığmıyor. Bu durumda ve ölçüm sınırında oran gizleniyor. PDF notu ve CSV/Excel başlığı eksik kapsamı bildiriyor. Yıllık toplam hâlâ yalnız yüklenen ölçümlerden oluşur. Çevrimdışı eski kopyanın yaşı bu hesapta yok. Diğer raporlar ayrıca ele alınmalı. |

## Öncelikli açık işler

1. **Yüksek · İki telefonun kayıt çakışması.** src/data/yazSut.ts 18–21 ve src/data/bekleyen.ts 83–91. A telefonu çevrimdışıyken sabahı, B çevrimiçiyken akşamı değiştirirse A bütün günü eski değerlerle gönderebilir. Sunucuda kayıt sürümü ve değişen alan denetimi ekle. Aynı alan değiştiğinde iki değeri kullanıcıya karşılaştır. Farklı alanlar korunmalı. Tekrar gönderim stok ve denetim kaydını çoğaltmamalı.
2. **Yüksek · Reddedilen kayıt.** src/data/bekleyen.ts 85–91. Ağ hatası dışında hata dönerse giriş sıradan çıkarılıyor. Örneğin süt dağılımı doğrulamadan geçmezse telefon kopyası kaybolabilir. Reddedilenleri otomatik tekrardan ayır, nedeni ve düzeltme seçeneğini sakla. Kapatıp açınca geri bulunmasını sına. Başarılı gönderimden sonra yerel silme başarısızsa yeniden gönderim için kalıcı işlem kimliği kullan.
3. **Yüksek · Kısmi yazma.** src/data/yazSut.ts 41–56. inek_sut_kaydet yoksa iki ayrı yazım çalışıyor. Ölçüm başarılı, gün toplamı başarısız kalabilir. Canlıda fonksiyonun varlığını sürüm kontrolüne bağla. Eksikse kullanıcı verisini koruyup işlemi durdur. Sunucuda tek işlemle geri alınmayı sınayın.
4. **Yüksek · Ortak cihaz.** src/lib/kopya.ts 36–46, src/data/VeriContext.tsx 37–46 ve 79–87, src/state/AppContext.tsx 170–175. Çevrimdışı kopyada kullanıcı anahtarı ve zaman var, kullanım süresi kontrolü yok. Çıkışta kopyalar temizlenirken gönderilmemiş süt verisi bilerek kalıyor. Üyeliği kaldırılan personelin çevrimdışı erişimi için süre politikası belirle. Kullanıcı, işletme ve yetki sürümünü birlikte sakla. Çıkış öncesinde bekleyen kayıt sayısı ve kurtarma seçeneği sun.
5. **Yüksek · Cari hesap ve tarih kapsamı.** src/data/kaynak.ts 288–298, 363–364 ve 417. Cari hareketler artan tarihle 5.000 satıra kesilince en yeniler dışarıda kalabilir. Süt günü 800 ile sınırlı, rasyon üst sınırı uyarı listesinde yok. Yalnız sıralamayı ters çevirmek açılış bakiyesini bozar. Dönem öncesi devir ve dönem hareketlerini sunucudan al. 5.001. harekette bakiye, eski dönem ve dışa aktarma aynı olmalı.
6. **Orta · Ürün yönlendirmesi.** src/data/koopKaynak.ts 32–46, src/components/urunler.ts 23–45. Ağ dışı bir hata kooperatif yokmuş gibi belleğe alınabiliyor. Geçici servis hatasında kullanıcı yanlış seçenek görebilir. Hata, yetki yok ve yükleniyor durumlarını ayır. İlk çağrı hata, ikinci çağrı başarı testi ekle. Bu bulgu tek başına sunucu yetkisinin aşıldığını göstermez.
7. **Yüksek · Kurumsal iletişim.** src/lib/yasal.ts 13–18, src/pages/Yasal.tsx 23, src/pages/Abonelik.tsx 98–100. Yalnız şehir yazılıyken eksiklik kontrolü geçiyor. Abonelik, başvuru adresine işletme bilgileriyle e-posta açıyor. destek@agrovia.com ile site alanı agrovia.com.tr farklı. İki alan da kuruma ait olabilir. Alıcı sahipliğini test etmeden müşteri verisi gönderme. Unvan, açık adres, destek, abonelik ve gizlilik alıcılarını ayrı yapılandır. Adres onayı eksikse yayın kontrolü uyarsın.
8. **Orta · Kimlik ve adres bağımlılığı.** site/src/ayar.ts 7–8, site/src/icerik.ts 117 ve 136–137, src/lib/pdfRapor.ts 193, mobil/capacitor.config.json 2–7. Site, yardım, PDF ve mobil kabuk uygulama adresini ayrı taşıyor. Ortak yayın ayarı ve derlemede adres tutarlılığı testi ekle. Hesap sahipliği değişirken çalışan alan adını ve paket kimliğini koru.

## Görseldeki altı alanın hedef yapısı

**Yazılım.** src/components/urunler.ts 12–51 kartlar ve yönlendirme için uygun. Farm içinde yem, Coop ve Milk için ortak kooperatif verisi korunmalı. Vet için süreli müşteri izni, Sense için işletmeye bağlı cihaz kaydı ve ölçüm geçmişi ayrı yetki alanları olmalı. src/data/kaynak.ts 265 ilk aktif üyeliği seçiyor. supabase/migrations/20261209000001_kayit.sql 6 ve 24–25 ek işletme kuruluşunu önlüyor. Bugün tek işletme kuralını koru. İleride kişi → üyelik → seçili işletme → ürün hakkı → işlem izni zincirini sunucuda doğrula. Oturum değişince eski sorguların yanıtlarını yok say. Platform çalışanına varsayılan müşteri verisi erişimi verme. .github/workflows/test.yml 4–33 çekme isteğini denetliyor. Ana dala koruma, zorunlu inceleme ve kontrollü geri dönüş ayarlarını yönetim panelinde doğrula.

**Veritabanı.** Satır erişim kurallarını iki yapay işletmede sahip, personel, kooperatif yöneticisi ve toplayıcı rolleriyle işlevsel olarak doğrula. Eklenmiş ve kaldırılmış üyelik, raporlar, dışa aktarma ve dosya erişimi dahil. docs/guvenlik/yetki_taramasi_2026-12.md geçmiş çalışma. Bu sürüm için canlı yetki kanıtı sayılmadı. docs/prompt/Agrovia_Gelistirme_Promptu.md 665'teki yedek konusunu tatbikata çevir. Yalıtılmış projede veritabanını ve dosya nesnelerini ayrı geri yükle. Hayvan sayısı, gün toplamları, cari bakiye, örnek dosya ve üyelikleri karşılaştır. Anahtar değerlerini rapora yazmadan kurtarma yetkilisini kaydet. Pilot için önerilen başlangıç hedefi en fazla 24 saatlik kayıp ve 4 saatte dönüş. Ücretli kullanımdan önce kabul edilebilir kaybı işletmelerle yeniden belirle. Bunlar ölçülmüş süreler değil.

**Yapay zekâ.** supabase/functions/asistan/saglayici.ts 42–49 ve 99–106 ortak istemciye sahip. Yalnız Groq ve taklit kurulabiliyor. supabase/migrations/20270209000001_asistan.sql 8–10 sağlayıcıları sınırlıyor. 20270211000001_asistan_servis_kota.sql 35–47, 113–115, 170 ve 210–220 kişi, işletme, genel sınır ve model bazlı servis kaydını ayırıyor. supabase/functions/asistan/isle.ts 116 ve 172–183 çağrı öncesi izinleri uyguluyor. Yeni sağlayıcı eklenirken sağlayıcı + hesap + model anahtarı, bağımsız bütçe, veri saklama onayı ve aynı kör değerlendirme gerekiyor. Kota bitince sabit bilgiye dön. Ücretli servise otomatik geçiş yapma. Örnek 1.000 aktif kişi × 2 soru × %25 dış servis oranı = 500 çağrı/gün. Gerçek maliyet için giriş ve çıkış tokenları ile sözleşme fiyatları gerekir. Hesap kotası veya model kalitesi bu çalışmada ölçülmedi.

**Mobil.** mobil/capacitor.config.json 2–7 ve mobil/android/app/build.gradle 14 uygulama kimliği ve web adresine bağlı. .github/workflows/android.yml 36–57 debug APK üretip önceki deneme sürümünü değiştiriyor. Kurumsal mağaza hesabı, imza anahtarının güvenli yedeği, sürümlü paket arşivi ve gerçek cihazda önceki paketin üzerine güncelleme testi gerekli. Web değişiklikleri eski Android kabuklarını da etkilediğinden giriş, bağlantısız süt kaydı, PDF indirme ve bildirimleri önceki sürümle sına.

**Abonelik.** src/pages/Abonelik.tsx 2–3, 75–100 ve 122 manuel havale ve yönetici onayı içeriyor. Pilotta işletme, paket, yenileme, görevli ve ödeme referansını takip et. Ücretli açılışta sunucu tarafında ürün hakkı, tekil ödeme referansı, tekrarlı bildirim, iade ve iptali denetle. Ödeme askıdayken kayıtları silme. Aynı ödeme iki kez işlenince dönem bir kez uzamalı. AI hakkı paketten, gerçek servis bütçesi merkezi limitten gelmeli.

**Destek.** Başvuru, destek ve tahsilat alıcılarını ayrı yetkilerle yönet. İlk aşamada paylaşımlı kurumsal posta kutusu, talep numarası, sorumlu ve kapanış kaydı yeterli. Daha sonra yönetim ekranında ürün, sürüm, hata kodu ve anonim işlem kimliği göster. Tam müşteri kaydına erişim gerekirse müşteri onayı, süre, kapsam ve işlem izi ara. Destek temsilcisi ödeme açamamalı.

## Kapasite ve doğrulama planı

src/data/kaynak.ts 279–306 ve 380–382 ilk yükte çok sayıda sorguyu birlikte çalıştırıyor. Örnek hesap yönetici görünümünde ilk 17 sorgu kolunu kullanır. Kişilerin %5'i aynı anda ekran açarsa aşağıdaki hacim oluşabilir. İstek/saniye, taşıma kapasitesi veya ölçülmüş gecikme değildir.

| Kayıtlı kişi | Aynı anda açan | İlk grup sorguları |
|---:|---:|---:|
| 100 | 5 | 85 |
| 1.000 | 50 | 850 |
| 10.000 | 500 | 8.500 |

Örnek 29.040 ölçüm 1.000'lik sayfalarla tek işletmede 30 okuma gerektiriyor. İlk grupta bunun yalnız ilk sayfası var. Rol, önbellek ve sayfalama gerçek sayıyı değiştirir. Özellikle src/data/bekleyen.ts 73–84'te yenileme maliyetini ölç. Ana ekrana gün özeti al, detayları ekran açılınca getir, raporu tarih aralığıyla sunucuda topla. Yalıtılmış test ortamında 5, 50, 500 eşzamanlı başlangıç için yüzde 95 açılış süresi, aktarılan bayt, bekleyen sorgu, hata oranı ve düşük bellekli Android tüketimini kaydet. Sınır artırımı tek başına ölçek kanıtı değildir.

## Geçiş sırası ve sorumlular

1. **İşletme sahibi** alan adları, e-posta, GitHub, Vercel, Supabase, Groq, mağazalar ve ödeme hesapları için sahip, ikinci yetkili, fatura, kurtarma ve son doğrulama sütunlarıyla envanter çıkarsın. Kişisel posta kutusundan bağımsız kurtarma yolu ve çok faktörlü doğrulama hazır olsun. Ortak parola kullanma.
2. **Teknik sorumlu** önce ikinci yetkiyi doğrulasın. Mevcut proje ve adresleri koruyarak tek tek devir yapsın. Her adımda giriş, şifre yenileme, e-posta teslimi, web yönlendirmesi ve mobil güncelleme kontrol edilsin. Yeni erişim ve geri dönüş doğrulanmadan eski yetkiyi kaldırma. Anahtarları kontrollü sırayla yenile.
3. **Claude** önce kayıt çakışması, ret kurtarma, tek işlemli yazma ve dönem kapsamını tamamlasın. Veritabanı değişikliklerini ayrı incelemeye alsın. Prompt ve sürüm kaydını onay sonrası işlesin.
4. **Pilot sorumlusu** geri yükleme ve rol testlerini kayıt altına alsın. Ödeme ve destek akışını örnek işletmeyle kapatsın. Ürün bazlı haklar oturmadan çoklu işletme ve yeni modülleri etkinleştirmesin.

## Test kaydı

- npm run denetim önce 2.425, son çalıştırmada 93 dosyada 2.431 test geçti. TypeScript geçti. ESLint 0 hata, 36 uyarı. Madge 378 dosyada döngü bulmadı, üç uyarı verdi.
- Altı yeni birim testi depolama doluluğunu, bozuk sıra ve işletme değişimini, aynı işletmede oturum değişimini, sessiz yazma ve okuma hatasını, 29.040 ölçümü ve rapor kapsamını sınar. Ölçüm testi sayfalama yardımcısını sentetik diziyle çalıştırır. Gerçek cihaz belleği ve veritabanı bağlantısı ölçülmedi.
- Yerel Chromium ve sahte servislerle çevrimdışı 7/7, hayvan sütü 8/8, rapor 16/16, tam rapor 8/8 geçti. Yapay zekâ iki parçada 14/14 ve 13/14 geçti. Sekiz saniyelik yenileme zaman aşımı alan ilk onay senaryosu tek başına geçti. Gerçek Groq çağrısı yapılmadı. Bu testler modelin doğruluğunu ölçmez.
- Hub yönetici geçişi iki koşuda zaman aşımına uğradı. Ayrı denemede 600 ms sonunda düğmenin henüz oluşmadığı, gerçek tıklamada da açılan pencerenin araya girdiği görüldü. tests/e2e/hub.js 90–96 düğmeyi bekleyip açık pencereyi kapatacak şekilde güncellendi. Son Hub koşusu 15/15 geçti. Gerçek düşük donanımlı telefonda yöneticinin Farm ve Coop arasında geçiş süresi ayrıca ölçülmeli.
- Ana dal, canlı ortam, veritabanı betikleri, Word belgesi ve hesap sahipliği değiştirilmedi.
