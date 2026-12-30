# Tarayıcı (uçtan uca) testleri

Deneme modunda ("Örnek verilerle incele") gerçek tarayıcıyla çalışır; veritabanına yazmaz. Hava ve konum servisleri sahte yanıtla taklit edilir.

Yönetim testleri ayrı siteyi de ister: `VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite -c vite.yonetim.config.ts --port 5499 --strictPort`

```bash
npx vite --port 5199 &
mkdir -p /tmp/e2e
node tests/e2e/yem.js /tmp/e2e    # yem alımı, sayım, rasyon, iptal, fiyat (12 test)
node tests/e2e/fin.js /tmp/e2e    # finans: hareket, iptal, ay kapat/aç (7 test)
node tests/e2e/hava.js /tmp/e2e   # hava kartı, fotoğraflar, kurulum sihirbazı (6 test)
node tests/e2e/kayit.js /tmp/e2e  # kayıt formu ve onay kutusu, KVKK/koşul sayfaları, sihirbazda adım atlama (4 test)
node tests/e2e/personel.js /tmp/e2e # Ayarlar > Kullanıcılar: çevrimiçi durumu, personel ekle, rol, şifre, pasifleştir (4 test)
node tests/e2e/gorev.js /tmp/e2e    # görevler: ana sayfa kartı, filtre, görev ver, yapıldı/geri al, tekrar, iptal (5 test)
node tests/e2e/hatirlatma.js /tmp/e2e    # otomatik hatırlatmalar: zil sayısı, liste, görev olarak verme, hayvan sayfası (4 test)
node tests/e2e/gecmis.js /tmp/e2e    # ertesi gün yaş/gebelik günü ilerler (uygulama açık kalsa da), işlem geçmişi (4 test)
node tests/e2e/ayar.js /tmp/e2e    # gelişmiş ayarlar: görev aç/kapa, iş bitince fotoğraf (isteğe bağlı/zorunlu), süt takip yöntemi (5 test)
node tests/e2e/ukon.js /tmp/e2e    # UKON dana bıçak fiyatının otomatik alınması (/api/ukon taklit edilir), bölgenin konumdan gelmesi (4 test)
node tests/e2e/edevlet.js /tmp/e2e  # Hayvan ekle > e-Devlet'ten doldur: sorgu sayfası, yapıştırma, ırk/cinsiyet, aşıların kaydı, uyarılar (6 test)
node tests/e2e/besi.js /tmp/e2e  # Besi: liste, özet, toplu tartım ve uyarı, hayvan kartı (grafik, silme), tek tartım, karkas randımanı; başta kapalı, Ayarlar'dan açılır (10 test)
node tests/e2e/kupefoto.js /tmp/e2e  # Küpeyi fotoğrafla oku: çizilmiş küpe resimleri telefonda okunur (Tesseract), numarasız resimde uyarı (4 test)
node tests/e2e/hayvanoneri.js /tmp/e2e  # Hayvana özel rasyonda "Eldeki yemlerle rasyon öner": hedef süt bu inek, stok günü sürüyle, forma aktar, önerilen rasyonu kullan, düve (7 test; Sürüm 4.53)
node tests/e2e/kredilimit.js /tmp/e2e  # Kooperatif üye kredi limiti: Finans'ta genel ve üyeye özel limit, yem satışında aşım uyarısı, "Yine de kaydet" onayı ve not, "Limit aşıldı" rozeti (5 test; Sürüm 4.56)
node tests/e2e/rasyonmineral.js /tmp/e2e  # Rasyonda lif (NDF), kalsiyum, fosfor: enerji hesabında çubuklar ve Ca/P oranı, rasyon önerisinde Lif ve Mineral satırları (eksikse gram önerisi), yem kartında Ca/P/NDF (5 test; Sürüm 4.57)
node tests/e2e/toplamakalite.js /tmp/e2e  # Süt toplamada kalite (gelişmiş ayar): varsayılan kapalı, yönetici açar ve sıcaklık sınırını belirler; üye satırında Kalite (sıcaklık, alkol testi, numune no), alkol pozitif / sıcak süt kırmızı ve Özet uyarısı, boşaltınca silinir, bağlı çiftçi kendi kaydını görür (8 test; Sürüm 4.58)
node tests/e2e/antibiyotik.js /tmp/e2e     # Toplamada antibiyotik hızlı testi (ayrı gelişmiş ayar): pozitifse süt reddedilir (kayıtlı süt gerekçeyle silinir, kutu "Reddedildi" ve kilitli), reddedilen litre, Özet uyarısı, sonuç kaldırılınca süt girilir, bağlı çiftçi reddedilen sütünü görür (6 test; Sürüm 4.62)
node tests/e2e/yemstok.js /tmp/e2e         # Yem detayında son 30 gün stok grafiği: en az stok çizgisi, dokununca gün sonu stok, alımdan sonra yükselir, hareketsiz yemde "değişmedi" (6 test; Sürüm 4.63)
node tests/e2e/geritusu.js /tmp/e2e  # Telefonun geri tuşu: yarım form sorulur, boş panel kapanır, üst üste paneller, ?ekle=1, kapanıştan sonra tek basışta önceki sayfa (5 test; Sürüm 5.30)
node tests/e2e/acilis.js /tmp/e2e  # Açılış ekranı: dosyalar inmeden fotoğraf ve video, video inmeyen durumlar, yavaş internet yazısı, bilgisayar/yan ekran (5 test; derlenmiş sürüm :5398; Sürüm 5.35)
node tests/e2e/karrasyon.js /tmp/e2e  # Kârlılıkta tarihli rasyon ve yem fiyatı: rapor ve kart notu, bugün rasyon değişince yalnız bugünün yem maliyeti değişir (Bu yıl / Bu ay / Yaşam boyu) (4 test; Sürüm 4.60)
# Sahte Supabase ile (VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite --port 5299):
node tests/e2e/besisb.js /tmp/e2e  # Besi: tartım weighings'e (animal_id,tarih) upsert, karkas_randiman, SQL eki yokken uyarı, besi ayarı eki (5 test)
node tests/e2e/kupesorgu.js /tmp/e2e  # e-Devlet'ten otomatik sorgu (/api/kupe taklit edilir): oturum anahtarı, form, aşıların kaydı, kayıtsız küpe, erişim hatası (4 test)
node tests/e2e/koopkayit.js /tmp/e2e  # Kooperatif kendi hesabını açar, vergi numarasıyla onaya gönderir, yönetim onaylar; deneme süresi şeridi ve abonelik teklifi (11 test; :5299 ve :5499; Sürüm 5.31)
node tests/e2e/abonelik.js /tmp/e2e  # Abonelik: deneme/ek süre/salt okunur şeritleri (sahip ve personel), Abonelik sayfası, SQL eki yokken, platform yönetimi ve abonelik açma RPC'si (10 test)
node tests/e2e/profilfoto.js /tmp/e2e  # Profil fotoğrafı: deneme modunda ekle/kaldır (üst çubuk, kullanıcı listesi); sahte Supabase'de kendi klasörüne yükleme, user_preferences yazımı, SQL eki yokken (4 test; 5199 ve 5299 birlikte açık olmalı)
node tests/e2e/ornekmodu.js /tmp/e2e  # Örnek modu (Sürüm 3.93): gerçek sitede "Örnek verilerle incele" sunucuya istek göndermez, şerit ve Örnekten çık, kooperatif örneği, kayıt/yönetim girişi/e-posta bağlantısında gerçek moda dönüş, cihazdaki oturum ve işletme adı korunur; deneme sürümü eskisi gibi (10 test; 5199 da açık olmalı)
```
İkinci argüman ekran görüntülerinin yazılacağı klasördür. Playwright'ın kurulu olması gerekir. Proje `"type": "module"` olduğundan dosyalar CommonJS'tir: gerekirse `.cjs` uzantısıyla başka klasöre kopyalanıp çalıştırılır.
