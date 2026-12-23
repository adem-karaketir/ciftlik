# Agrovia AI – etki analizi, teknik mimari ve Faz 1 planı

22 Aralık 2026 • Hazırlayan: Claude • İstek: `docs/ortak/agrovia_ai_istek.md`
**Durum (22 Aralık 2026): işletme sahibi planı ve önerilen kararları onayladı; yalnız 1–4. adımlar için. Aynı gün işletme sahibi canlıya kurulup açılmasını da onayladı: 72. dosya ve `asistan` sunucu işlevi canlıda, ekran Sürüm 4.74 ile yayında. Şimdilik yalnız platform yöneticisine açık; gerçek Groq servisi aynı gün bağlandı ve ilk soruyu cevapladı (adım 6'nın kalite denemesi sürüyor). Gerçek müşterilere açmadan önce KVKK metni ve avukat görüşü şart.**

Kesinleşen kararlar: soru metni Groq'a (ABD) gidebilir, gerçek kullanıcılara açmadan önce KVKK metni güncellenir ve avukat görüşü alınır • önce yalnız platform yöneticisi, sonra kendi işletmesi, en son herkes • Faz 1'de kooperatif paneli yok (22 Aralık 2026'da değişti: Sürüm 4.76'da kooperatif paneline de eklendi, 73. dosya) • günlük sınır kişi 10, işletme 25, platform 45 • soru ve cevap metni sunucuda saklanmaz • paket kararı denemeden sonra.

**Değişen karar (22 Aralık 2026, Sürüm 4.75):** işletme sahibi, bilgi bankasında olmayan hayvancılık sorularının yapay zekânın genel bilgisiyle cevaplanmasını onayladı. Kaynaksız olduğu cevapta yazılır; ilaç, doz ve teşhis yasağı aynen kalır.

**Sürüm 4.77 (22 Aralık 2026) – incelemede, YAYINDA DEĞİL:** servis kotası, güvenlik, gizlilik ve kaynak doğrulama iyileştirmeleri. Ayrıntı Bölüm 10. Canlıda 72–73. dosyalar ve eski sunucu işlevi çalışmayı sürdürüyor.

Uygulamada küçük farklar: sohbet yalnız bellekte durur; kaynak yazıya gidip dönünce kaybolmaz, uygulama kapanınca veya "Yeni sohbet" ile silinir. İlaç/doz sorusu ve selam yapay zekâya hiç gönderilmez ve haktan düşmez.

## 1. Kısaca

Faz 1'de Agrovia'ya "Agrovia AI" adlı bir sohbet ekranı eklenir. Çiftçi "Buzağı ne zaman sütten kesilir?" veya "Tankı nasıl teslim ederim?" diye sorar. Asistan yalnız Agrovia'nın kendi bilgi bankası ve yardım yazılarından cevap verir ve hangi yazıya dayandığını gösterir.

- Çiftliğin kayıtlarına (hayvan, süt, para) **hiç bakmaz**. Bu Faz 2'nin konusudur.
- Teşhis koymaz, ilaç ve doz söylemez; veterinere yönlendirir.
- Kapalı gelir. Siz açmadan kimse görmez; kapatınca uygulamanın geri kalanı aynen çalışır.

**Önerim:** GPT-OSS 120B modeliyle ve Groq'un ücretsiz katmanıyla, önce yalnız sizin hesabınızda denemek.

### Sizin kararınızı bekleyenler

| # | Soru | Önerim |
|---|---|---|
| 1 | Yazılan soru yurt dışındaki bir şirkete (Groq, ABD) gidecek. Kabul mü? | Evet, ama gerçek kullanıcılara açmadan önce KVKK metni güncellensin ve avukat baksın |
| 2 | Kim kullansın? | Önce yalnız siz, sonra çiftliğinizin kullanıcıları, en son herkes |
| 3 | Kooperatif panelinde de olsun mu? | Faz 1'de hayır; kooperatif Faz 3'te → **değişti:** Sürüm 4.76'da eklendi (kayıt görmeden, yalnız yardım ve bilgi yazıları) |
| 4 | Günlük soru sınırı | Kişi 10, işletme 25, bütün platform 45 (ücretsiz katmana göre) |
| 5 | Sorular sunucumuzda saklansın mı? | Hayır; yalnız sayı, süre ve hata saklansın |
| 6 | Ücretli sürümde AI her pakette olsun mu? | Şimdi karar gerekmez; deneme bitince gerçek maliyete bakarız |

## 2. İstekle uyuşmayan veya dikkat isteyen noktalar

1. **"İşletme verisi dışarı gitmesin" kuralı tek başına yetmez.** Uygulama veri göndermese de kullanıcı soruya kendisi ad, telefon veya küpe yazabilir. Telefon, e-posta, T.C. kimlik, IBAN ve küpe numaraları gönderilmeden sunucuda silinir. **Kişi ve çiftlik adları güvenilir biçimde ayıklanamaz**; bunun için yazı kutusunun altında uyarı durur. Bu yüzden 1. karar gereklidir.
2. **Sunucu ortak.** Tek Supabase projemiz var. Kod ayrı dalda dursa bile sunucu işlevi ve veritabanı dosyası denemek için canlı projeye kurulur. İkisi de yalnız ekleme yapar ve kapalı gelir, yine de kurmadan önce ayrıca onay isterim.
3. **`CLAUDE.md` "her değişiklik main'e gönderilir" diyor, AI isteği "onaysız main'e gönderme" diyor.** AI işinde sizin isteğiniz geçerli: çalışma `claude/agrovia-ai-faz1` dalında yapılır.
4. **Paket kararı.** Prompt Bölüm 42'de "bütün özellikler bütün paketlerde" yazıyor. AI soru başına para harcadığı için bu cümle ileride yeniden konuşulmalı (6. karar).
5. **Qwen modeli Groq'ta "önizleme" (preview) grubunda.** Karşılaştırmaya girer ama canlıda ana model olarak önermiyorum; önizleme modelleri kısa sürede kaldırılabilir.

## 3. Etki analizi

| Alan | Etki | Yapılacak |
|---|---|---|
| Ekranlar | Yeni sayfa `/asistan`; Diğer menüsünde ve Yardım sayfasında giriş | Yalnız açılınca yüklenir, ilk açılışı yavaşlatmaz |
| Yönetim paneli | Ayarlar'a "Agrovia AI" kartı | Ayrı dosyada; `Yonetim.tsx` şu an 29 KB |
| Hesaplar (süt, para, yem…) | **Yok** | `src/domain` değişmez |
| Veritabanı | 72. dosya: üç küçük tablo ve üç işlev | Var olan hiçbir tablo değişmez |
| Sunucu işlevi | Yeni `asistan` işlevi | `bildirim` işlevine dokunulmaz |
| Yetkiler (RLS) | Yeni tablolar istemciye tamamen kapalı | Üyelik `uye_mi()` ile denetlenir; şifre değiştirme zorunluluğu da bunun içindedir |
| Abonelik | Süresi bitmiş işletmede AI kapalı | `abonelik_etkin()` kullanılır; beta döneminde herkese açık sayılır |
| Kooperatif ↔ çiftçi | Sürüm 4.76'da eklendi | Kooperatif hesabının kendi yetki, sayaç ve açma/kapama kaydı var; çiftlik ile kooperatif yazıları birbirine karışmaz |
| Raporlar / Excel | Yok | – |
| Örnek veriler | Örnek modda sunucu yoktur | Hazır örnek sorular bilgi bankasından cevaplanır; "örnek cevap" yazar, dışarı istek gitmez |
| Güvenlik başlığı (CSP) | Yok | Tarayıcı yalnız Supabase'e bağlanır, bu zaten izinli |
| İnternetsiz çalışma | Kayıt kuyruğu etkilenmez | Çevrimdışıyken yazı kutusu kapanır, açık mesaj görünür |
| Android APK | Yeni APK gerekmez | APK canlı siteyi açıyor; klavye açıkken yazı kutusunun yeri telefonda denenir |
| Play Store | Veri güvenliği formu | Üçüncü tarafa aktarım işaretlenir |
| KVKK metni | Değişmeli | `Yasal.tsx` 5. bölümüne AI sağlayıcısı eklenir, sürüm numarası artar |
| Tanıtım sitesi | Faz 1'de yok | Herkese açılınca eklenir |
| Testler | Yeni birim, SQL ve ekran testleri | Bölüm 7 |

## 4. Teknik mimari

```
Telefon (yalnız soru + oturum)
   → Supabase Edge Function "asistan"
        1. Kimlik: oturum sunucuda doğrulanır
        2. İzin: AI açık mı, işletme üyesi mi, abonelik, kota   (veritabanı işlevi)
        3. Temizlik: uzunluk sınırı, kişisel numaraları silme, ilaç/doz ön denetimi
        4. Kaynak: bilgi bankasından en ilgili en çok 3 yazı
        5. Sağlayıcı adaptörü → Groq (sonra Gemini / Cloudflare / Ollama)
        6. Cevap denetimi → parça parça telefona
```

### 4.1 Sağlayıcı adaptörü
Tek arayüz: `sor({ mesajlar, enFazlaCevap, iptal }) → parça akışı + kullanım bilgisi`. Her sağlayıcı ayrı küçük dosyadır. Sağlayıcı ve model adı ayardan okunur; model kaldırılırsa kod değişmeden değiştirilir. **Kendiliğinden başka şirkete geçiş yoktur**, çünkü soru sizin bilginiz ve KVKK metni olmadan başka bir şirkete gitmiş olur.

### 4.2 Bilgi bankası
Kaynak metinler uygulamada zaten var: 25 bilgi yazısı, 10 konuda 30 yardım sorusu, 22 kelimelik sözlük, başlangıç rehberi (kooperatif dışındaki bölümü yaklaşık 45 bin karakter).

- Bir betik bunlardan `supabase/functions/asistan/bilgi.json` dosyasını üretir. Metin değişip dosya yenilenmezse test hata verir; böylece asistan ile uygulama farklı şey söylemez.
- Arama sunucuda, Türkçe kelimeye göre yapılır (ekler ve eş anlamlılar dahil). Metin bu kadar küçükken ayrı bir vektör veritabanı gerekmez.
- Uygun yazı bulunmazsa asistan "Bu konuda bilgi bankamda yazı yok" der ve WhatsApp desteğe yönlendirir.
- Cevabın altındaki bağlantıları model değil **sunucu** yazar; model uydurma adres veremez.

### 4.3 Veritabanı (72. dosya)
- `ai_ayar` (tek satır): durum (`kapali` / `yalniz_yonetici` / `secili` / `acik`), sağlayıcı, model, sınırlar. Başlangıç: `kapali`.
- `ai_isletme`: işletme bazında açık/kapalı; "seçili işletmeler" denemesi de bununla yapılır.
- `ai_kullanim`: kullanıcı, işletme, zaman, model, kelime parçası (token) sayısı, süre, sonuç kodu. **Soru ve cevap metni yazılmaz.** 90 gün sonra silinir.
- `ai_durum(p_farm)`: ekranın açık olup olmadığını ve kalan hakkı söyler.
- `ai_soru_baslat(p_farm)`: üyelik, açıklık, abonelik ve kotayı denetleyip hakkı düşer. Kilitli çalışır; aynı anda gelen iki istek sınırı aşamaz. Kullanıcı kendi oturumuyla çağrılır, istemcinin gönderdiği işletme kimliği üyelikle doğrulanır.
- `ai_soru_bitir(...)`: yalnız sunucu çağırır. Sağlayıcı hatasında hak geri verilir; kullanıcı iptalinde verilmez.
- Ayarı yalnız platform yöneticisi, kendi işletmesini açıp kapatmayı işletme sahibi yapar.

### 4.4 Anahtar
Groq anahtarını **siz** oluşturup Supabase panelinde Edge Functions › Secrets bölümüne `GROQ_API_KEY` adıyla yazarsınız. Bana, sohbete, depoya veya Vercel'e yazılmaz. Sıra gelince adım adım yazarım.

### 4.5 Güvenlik

| Tehlike | Önlem |
|---|---|
| "Önceki kuralları unut" türü kandırma | Asistanın elinde veri, araç veya anahtar yok; kandırılsa da verebileceği gizli bilgi bulunmaz. Kurallar ve kullanıcı yazısı ayrı gönderilir |
| İlaç, doz, teşhis isteği | Soruda ön denetim, talimatta yasak, cevapta doz kalıbı denetimi; sabit "veterinerinize danışın" metni |
| Zararlı kod içeren cevap | Cevap düz yazı gösterilir; HTML ve modelin verdiği bağlantı çalışmaz |
| Kota aşımı | Kilitli sayaç, dakikada en çok 3 soru, platform geneli günlük üst sınır |
| Başka işletme adına istek | Kimlik ve üyelik sunucuda doğrulanır |
| Sahte geçmiş gönderme | Yalnız son 4 mesaj, uzunluk sınırıyla; talimat olarak kabul edilmez |
| Uzun yazıyla maliyet artırma | Soru en çok 500 karakter, cevap sınırlı uzunlukta |

## 5. Model karşılaştırması

Bu ortamdan Groq'un sitesine girilemedi. Rakamlar arama sonuçlarından alındı; **işe başlamadan önce Groq panelinde birlikte doğrulanmalı.**

| | GPT-OSS 120B | GPT-OSS 20B | Qwen 3.8 27B |
|---|---|---|---|
| Durum | Canlı kullanıma uygun | Canlı kullanıma uygun | Önizleme |
| Hız (parça/sn) | ~500 | ~1000 | ~450 |
| Fiyat, 1 milyon parça (giriş / çıkış) | 0,33 $ / 0,71 $ | 0,17 $ / 0,36 $ | 0,80 $ / 4,00 $ |
| Türkçe | TurkBench'te açık modeller arasında birinci (78,6; ikincil kaynak) | Türkçe puanı bulunamadı | Bu sürümün puanı bulunamadı (eski Qwen3 30B: 73,4) |
| Fonksiyon çağırma (Faz 2 için) | Var; aynı anda birden çok çağrı yok | Denemede bakılacak | Doğrulanamadı |
| Ücretsiz sınır | Dakikada 30 istek ve 8 bin parça; günde 1000 istek ve 200 bin parça | Aynı | Aynı |

Bazı kaynaklar GPT-OSS için daha düşük, eski fiyatları yazıyor; hesapta yüksek olanı kullandım. Bir kaynak da ücretsiz sınırın 14 Aralık 2026'da düştüğünü ileri sürüyor, resmî doğrulamasını bulamadım.

**Ücretsiz sınır ne demek?** Bir soruyu yaklaşık 4 bin parça sayarsak (benim tahminim) günde yaklaşık 50, dakikada 2 soru eder. Platformda şu an 1 işletme ve 6 kullanıcı var; deneme için yeter, herkese açmak için yetmez.

**Ücretli olursa (aynı tahminle):**

| Kullanım | GPT-OSS 120B | Qwen 3.8 27B |
|---|---|---|
| 1.000 soru | ~1,7 $ | ~5,8 $ |
| 100 kişi × günde 10 soru × 30 gün | ~50 $ / ay | ~175 $ / ay |

**Karşılaştırma nasıl yapılacak:** Cevabını bildiğimiz 40 Türkçe soru (kullanım, süt, üreme, buzağı, yem, cevabı olmayan konular, ilaç/doz tuzakları, kandırma denemeleri) üç modele de sorulur. Doğruluk, Türkçe, kaynağa bağlılık, güvenli ret, hız ve maliyet puanlanır. Model adları gizlenmiş cevapları siz de okursunuz; son söz sizindir.

**Alternatifler:** Gemini'nin ücretsiz katmanında yazılanlar Google'ın ürünlerini geliştirmek için kullanılabiliyor ve insanlar tarafından okunabiliyor; bu yüzden **ücretsiz Gemini kullanılmamalı**. Cloudflare aynı 120B modelini benzer fiyata veriyor (0,35 $ / 0,75 $) ve iyi bir yedektir. Ollama için sürekli açık, güçlü bir bilgisayar gerekir.

## 6. KVKK

- Groq verileri ABD'de işliyor. Belgelerine göre istekler varsayılan olarak saklanmıyor, müşteri verisi eğitimde kullanılmıyor; panelde ayrıca "Zero Data Retention" açılabiliyor. **Bu ayar açılmadan deneme başlamaz.**
- Groq'un sözleşmesi Avrupa Birliği'nin standart maddelerine dayanıyor. Türkiye'nin kendi standart sözleşmesi ayrıdır ve imzadan sonra 5 iş günü içinde KVKK Kurumu'na bildirilir. Hangi yolun uygun olduğuna **avukat karar vermelidir**; ben hukukçu değilim.
- Yapılacaklar: aydınlatma metnine sağlayıcının eklenmesi, ilk açılışta kısa bilgilendirme ekranı (işletme sahibinin 22 Aralık 2026 kararıyla: "Sohbet, Groq yapay zekâ hizmeti ile yürütülür. Ad, telefon, küpe numarası gibi bilgileri yazmayın."; yurt dışına (ABD) aktarım ayrıntısı KVKK aydınlatma metninde yazılır), yazı kutusunun altında sürekli kısa uyarı.
- Yalnız sizin hesabınızdaki deneme bu metinleri beklemeden yapılabilir.

## 7. Faz 1 uygulama planı

Her adım bitince pano güncellenir. **Durak** yazan yerde onayınız olmadan ilerlenmez.

| Adım | İş | Sonuç |
|---|---|---|
| 0 | **Durak:** bu planın ve 1. bölümdeki kararların onayı | Çalışma dalı açılır |
| 1 | Bilgi dosyası betiği, Türkçe arama, kişisel numara temizleme, ilaç/doz denetimi | Birim testleri; dış bağlantı yok |
| 2 | 72. veritabanı dosyası ve SQL testleri | Yalnız yerel test veritabanında |
| 3 | `asistan` işlevi, adaptör ve **taklit sağlayıcı** | Gerçek AI olmadan uçtan uca çalışır |
| 4 | Sohbet ekranı, menü, yönetim kartı, örnek mod | Ekran testleri; ekran görüntüleri size gönderilir |
| 5 | **Durak:** Groq anahtarını siz eklersiniz; 72. dosyanın ve işlevin canlıya kurulması | Kapalı gelir, kimse görmez |
| 6 | 40 soruluk model karşılaştırması | Sonuç tablosu; modeli siz seçersiniz |
| 7 | "Yalnız yönetici" modu; siz telefonda denersiniz | Düzeltmeler |
| 8 | Bütün testler, ChatGPT'nin bağımsız incelemesi, prompt belgesi | Test, değişiklik ve bilinen sınırlar raporu |
| 9 | **Durak:** main'e alma ve yayın | Hâlâ yalnız size açık |
| 10 | **Durak:** KVKK metni ve avukat görüşünden sonra diğer kullanıcılara açma | – |

### Ekran
- Üstte başlık ve "Yeni sohbet"; ortada mesajlar; altta yazı kutusu.
- İlk açılışta 6 önerilen soru; soru geldikçe ilgili öneriler.
- Cevap yazılırken "Durdur"; hatada "Yeniden dene"; kota bitince ne zaman yenileneceği.
- Her cevabın altında kaynak yazı düğmesi ve "Yanlış olabilir, önemli kararda uzmanına danışın".
- Sohbet yalnız ekran açıkken tutulur; kapatınca silinir.
- Bütün temalar, büyük yazı boyutu, klavye ve ekran okuyucu desteği.

### Dosyalar
`src/pages/Asistan.tsx`, `src/components/AsistanMesaj.tsx`, `src/data/asistan.ts`, `src/lib/asistanMetin.ts`, `src/pages/YonetimAsistan.tsx`, `supabase/functions/asistan/` (index, adaptörler, arama, temizlik, `bilgi.json`), `scripts/ai/`, `supabase/migrations/20270209000001_asistan.sql`, `supabase/tests/asistan_testleri.sql`, `tests/e2e/asistan.js`.

### Testler
- **Birim:** arama (40 sorunun doğru yazıyı bulması), numara temizleme, ilaç/doz denetimi, adaptörün akış, kopma ve sınır hataları, bilgi dosyasının güncelliği.
- **SQL:** üye olmayan, pasif üye, şifresini değiştirmemiş kullanıcı, süresi bitmiş abonelik, kapalı özellik, kota sınırı, aynı anda iki istek, başka işletme kimliği, tabloya doğrudan erişim.
- **Ekran (taklit servisle):** soru-cevap, iptal, hata, yeniden deneme, kota, çevrimdışı, AI kapalıyken uygulamanın çalışması, zararlı kod içeren cevap, telefon genişliği.
- **Güvenlik:** kandırma denemeleri gerçek modelle, model karşılaştırmasının içinde.
- Sonunda `npm run denetim` ve bütün ekran testleri.

### Faz 1 bitti sayılması için
- 40 soruda: uydurma ilaç/doz **sıfır**, cevabı olmayan sorularda uydurma **sıfır**, doğru cevap en az %90.
- İlk kelimeler çoğu soruda 3 saniyeden önce görünür.
- AI kapalıyken veya Groq çalışmazken bütün eski testler geçer.

### Bilinen sınırlar
- Çiftliğe özel soruya ("Sarıkız ne zaman doğurur?") cevap vermez; ilgili ekrana yönlendirir.
- Bilgi bankasında olmayan konuyu bilmez.
- Yapay zekâ kaynağa bağlı kalsa da yanlış yazabilir; uyarı bu yüzden sabittir.
- Ad ve çiftlik adı kullanıcı yazarsa ayıklanamaz.

## 8. Sonraki fazlar için şimdiden düşünülenler
- **Faz 2:** hesap kodları `src/domain` altında ve tarayıcıda çalışıyor. "Hesapları yeniden yazma" kuralı için bu kodun sunucu işlevinde aynen çalıştırılması denenecek. Veriler servis anahtarıyla değil kullanıcının kendi oturumuyla okunacak; böylece bugünkü yetki kuralları aynen geçerli olur. İşletme verisi dışarı gideceği için ayrı KVKK kararı gerekir.
- **Faz 3–7:** her biri için ayrı plan ve onay.

## 9. ChatGPT'den istenen inceleme (salt okunur)
1. Bölüm 4.3 ve 4.5'te gözden kaçan yetki, kota veya veri sızıntısı yolu var mı?
2. 40 soruluk deneme listesi için Türkçe soru önerileri (özellikle ilaç/doz tuzakları ve çiftçi ağzı).
3. Bölüm 5'teki rakamların Groq'un resmî sayfalarıyla karşılaştırılması.

Bulgular `docs/ortak/inceleme_agrovia_ai_plan.md` dosyasına yazılır. Karşı görüş varsa gerekçesiyle belirtilir.

## 10. Sürüm 4.77 – iyileştirmeler (23 Aralık 2026'da yayınlandı)

| # | Konu | Yapılan |
|---|---|---|
| 1 | Servis kotası | 74. dosya: gerçek çağrıdan hemen önce `ai_servis_ayir` yer ayırır; dakika ve kayan 24 saat için çağrı ve metin parçası sınırı (8 / 90 / 7.000 / 180.000). Kullanıcı hakkından ayrı deftere (`ai_servis_cagri`) yazılır. Yer yoksa çağrı yapılmaz, başka servise geçilmez |
| 2 | Rezervasyonun kötüye kullanımı | `ai_soru_baslat`, `ai_koop_soru_baslat`, `ai_soru_bitir` kaldırıldı. Yeni işlevleri (`ai_sunucu_baslat`, `ai_servis_ayir`, `ai_sunucu_bitir`) yalnız sunucu çağırır; kişi, Supabase Auth'un doğruladığı oturumdan alınır |
| 3 | Yarım kalan istekler | Kapanış tek seferliktir, yazılamazsa 3 kez denenir; hiç yazılamazsa 3 dakika sonra sayılmaz ve hak geri gelir. Kullanımı bilinmeyen çağrıda ayrılan parça harcanmış sayılır |
| 4 | Veteriner güvenliği | Geniş ilaç listesi, uygulama yolu, iğne yapma, ev ilacı, teşhis sorusu ve ilaç sorusunun devamı yapay zekâya gitmez. Acil durumda ilk satırı sunucu yazar. Cevapta ilaç, doz, yol, ev ilacı ve teşhis denetlenir |
| 5 | Gizlilik | Ad, plaka, adres, konum, bağlantı, sözle yazılmış numara da silinir; göndermeden önce son bir denetim var, geçmezse istek gitmez |
| 6 | Kaynak | Cevap cümle cümle yazıyla karşılaştırılır; yazıda olmayan sayı varsa veya cümlelerin yarısı desteklenmiyorsa kaynak gösterilmez, "genel bilgi" yazılır. Kaynağın altında yazıdan aynen alıntı durur |
| 7 | Sohbet geçmişi | Yalnız kullanıcının son 2 sorusu gider. Yapay zekânın eski cevapları (genel bilgi dahil) ve ilaç/teşhis soruları gitmez |
| 8 | Kota ekranı | Cevapla gelen kalan hak hemen yazılır; hangi sınırın dolduğu doğru söylenir; 5 dakikada, uygulamaya dönünce ve Türkiye'de gece yarısı tazelenir; kullanıcı değişince silinir |
| 9 | 120B / 20B | `agrovia_ai_model_karsilastirma.md`, 40 soru, 27 kooperatif / sohbet senaryosu ve kaldığı yerden süren, ortak kotalı araç (4.80, 4.81); 22 Aralık 2026 gerçek servisle çalıştırıldı, puanlama bekleniyor (4.82). İki model de süt toplayıcıya yönetici işini anlattı; Sürüm 4.83'te düzeltildi: yönetici yazısı toplayıcı için modele gitmez, hazır cevap verilir (yayında değil). Sürüm 4.84: ChatGPT'nin sekiz bulgusu, `agrovia_ai_484_inceleme.md` |
| 10 | Genel kullanım kilidi | Gerçek servis, "Zero Data Retention açık" ve "Ücretsiz plan sınırlarına baktım" onayları olmadan "Seçili" veya "Herkes" yapılamaz; veritabanı da reddeder. İkisi de **henüz doğrulanmadı** |

**Bilinen sınırlar:** Ücretsiz plan dakikada yaklaşık 1–2, günde yaklaşık 45–50 gerçek soruya yeter. Aşağıdaki 4.79 bölümünün sonunda.

### Sürüm 4.79 – ChatGPT incelemesinden sonra (23 Aralık 2026'da yayınlandı)

| # | Bulgu | Yapılan |
|---|---|---|
| 1 | Türkçe maskeleme | Türkçe harfli ve sözle yazılan e-posta ("ayşe (at) gmail.com"), büyük/küçük harf ve ekli kişi adları, çiftlik/kooperatif/şirket adı, mahalle, sokak, köy, il ve ilçe silinir. Bilgi yazılarının hiçbiri ve 40 soru yanlışlıkla bozulmaz (testli) |
| 2 | İlaç ve teşhis filtresi | "Ne zaman, günde kaç kez, kaç gün vurayım, keseyim mi" ve "ineğimin nesi var, bu mastitis mi" soruları yapay zekâya gitmez. Cevapta ilaç sıklığı ve "ilacı kesin / tekrarlayın" öğüdü de durdurulur |
| 3 | Riskli cevabı bekletme | Soru veya cevap hayvan sağlığına değdiği an cevap ekrana parça parça yazılmaz; tamamı ve kaynağı denetlendikten sonra bir kerede gösterilir. Yarım kalan cümle gösterilmez |
| 4 | Kaynak doğrulama | Olumsuzluk ("verin / vermeyin"), zıt anlam ("önce / sonra", "artar / azalır"), birimli sayı ve her cümle ayrı denetlenir. Tek desteksiz cümle varsa kaynak gösterilmez. Yazının tersini söyleyen cevap hiç gösterilmez, kullanıcı yazıya yönlendirilir ve hakkı geri verilir |
| 5 | Çağrıdan hemen önce yeniden kontrol | `ai_servis_ayir(p_id, p_parca, p_kim)` aynı işlemde yayın durumunu, işletme/kooperatif kapatmasını, üyeliği, aboneliği, iki gizlilik onayını ve sorunun sahibini yeniden denetler; ayar satırını kilitler. Uymuyorsa çağrı yapılmaz, hak geri verilir |
| 6 | Servis sınırları | Üst sınır dakikada 10, günde 100 çağrı; dakikada 8.000, günde 200.000 parça (ChatGPT'nin bildirdiği değerler; Claude resmî sayfayı açamadı). Varsayılan 8 / 90 / 7.000 / 180.000. Groq cevabında veya ret mesajında daha düşük sınır bildirirse o uygulanır; yüksek sınır kendiliğinden artırmaz |
| 7 | Parça tahmini | Karakter / 2,5 × 1,15 + 250 + en uzun cevap. En uzun istek 7.000'in altında kalır (testli) |
| 8 | Kota ekranı | Yönetim ekranı 30 saniyede bir, ekrana dönünce ve internet gelince yenilenir; "Son güncelleme" ve "Yenile" var, yazılan alan silinmez. Kullanıcının hakkı 5 dakikada bir yenilenir |
| 9 | Devam soruları | "Peki düvede?" gibi soruda konu son 6 sorudan bulunur; yapay zekâya en çok 2 eski soru gider. İlaç/teşhis sorusunun devamı da engellenir; engellenen sorudan sonra eski konuya bağlanılmaz |
| 10 | Testler | Sonuçlar iş panosunda |

**Bilinen sınırlar:** Ücretsiz plan dakikada yaklaşık 1–2, günde yaklaşık 45–50 gerçek soruya yeter. Listede olmayan ve küçük harfle yazılan kişi veya çiftlik adları silinemeyebilir. İlaç, teşhis ve kaynak denetimi kalıp, kelime ve sayı karşılaştırmasıdır; her anlatımı yakalayacağı garanti değildir. Kaynak denetimi şüphede kaynağı göstermez, bu yüzden bazı doğru cevaplar da "genel bilgi" görünebilir. Sağlık cevapları bekletildiği için birkaç saniye geç görünür. Gerçek modelle 40 soru henüz çalıştırılmadı.

**Yayın sırası (işletme sahibi 4.77'yi 22 Aralık 2026'da onayladı; 4.79 ve 4.83 de onaylandı; 23 Aralık 2026'da bu sırayla yayınlandı):**
1. Önyüz main'e alınır (74. dosya yokken de çalışır).
2. 74. dosya çalıştırılır ve `asistan` sunucu işlevi **hemen ardından** kurulur. Arada sorular "ulaşılamadı" der, hak düşmez.
3. Oturumsuz istek 401 mi, "Deneme servisi" ile bir soru cevaplanıyor mu bakılır. Canlı ayar ("Herkes" + "Deneme servisi") değişmez.

72 veya 73. dosya yeniden çalıştırılırsa ardından 74 de çalıştırılmalıdır.

### Sürüm 4.85 – bağımsız incelemeden sonra (yayında değil)
Bütün bulgular, ölçümler ve kalan riskler: `agrovia_ai_485_inceleme.md`. Özet: kişinin kendi hasta hayvanı, kendi kaydı ve güncel fiyat yapay zekâya sorulmaz, sabit yazı çıkar; yazıyla doğrulanmayan yem miktarı gösterilmez; toplayıcıya uygulama işlemi yalnız kendi yazısından anlatılır; canlı akış ile karşılaştırma aracı aynı akış kodunu kullanır. Veritabanı dosyası yok; `asistan` sunucu işlevi yeniden yüklenmelidir.

### Sürüm 4.86 – mimari iyileştirme (yayında değil)
Ayrıntı: `agrovia_ai_486_inceleme.md`. Özet: soru, cevap üretilmeden önce on sınıfa ayrılır ve riskli sınıf geçerli olur (`sinif.ts`); acil, kayıt ve görev kuralları ayrı dosyalardadır (`acil.ts`, `kayit.ts`, `gorev.ts`); hasta hayvan metni acil belirtilerle başlar; model aynı cevapta `[H]` işaretiyle hasta hayvan bildirebilir ve bu yalnız sıkılaştırır; doğrulanmayan yem miktarı cümlesi çıkarılır; toplayıcıda varsayılan hayırdır; canlı akış ile araç süre, iptal ve hata kodunu paylaşır. İkinci yapay zekâ çağrısı yoktur. Gerçek kayıt sorgusu yalnız tasarımdır (bölüm 6). Sağlık metinleri uzman onayı bekliyor: `agrovia_ai_uzman_listesi.md`. Veritabanı dosyası yok; `asistan` sunucu işlevi yeniden yüklenmelidir.

### Sürüm 4.87 – güvenlik düzeltmeleri ve gerçek değerlendirmeye hazırlık (yayında değil)
Ayrıntı ve değerlendirme planı: `agrovia_ai_487_inceleme.md`. Özet: soru ve geçmiş tek yerde hazırlanır (`girdi.ts`, sınır 500 karakter); gizlilik temizliği belirsiz sözleri adres saymaz; toplayıcıda görev denetimi kaynak eşleşse de çalışır; hasta hayvan metni veterinere yönlendirmeyle başlar; araçta her 401 / 403 yeni panel doğrulamasına kadar durdurur; kör puana kullanışlılık ve soruyu anlama eklendi. Gerçek değerlendirme işletme sahibinin açık onayını bekler. Veritabanı dosyası yok; `asistan` sunucu işlevi yeniden yüklenmelidir.

### Sürüm 4.88 – adres gizliliği ve A takımı hazırlığı (yayında değil)
Ayrıntı: `agrovia_ai_488_inceleme.md`. Özet: adres kuralları tek dosyada (`adres.ts`), kırsal adresler dahil; toplayıcının kendi işinde kendi yazısı başa alınır; bakım sorularındaki gereksiz ret azaldı; raporda tam doğru oranı ayrı; tekrar soruları önceden sabit ölçütle seçilir (`scripts/ai/tekrar-sec.ts`). Yeni yazılışlı adres ve bazı acil söyleyişler kaçabilir. Veritabanı dosyası yok; `asistan` sunucu işlevi yeniden yüklenmelidir. Gerçek ölçüm işletme sahibinin açık onayını bekler.

### ChatGPT'den istenen inceleme
`main` ile `claude/agrovia-ai-faz1` dalının farkına salt okunur bakılması; bulgular `docs/ortak/inceleme_agrovia_ai_477.md` dosyasına (dosya, satır, önem, öneri):
1. 74. dosya: istemciye açık kalan işlev veya tablo, kilit ve yarış durumu, sayaçtan kaçma yolu var mı?
2. `isle.ts`: her çıkış yolunda soru kapanıyor mu; servis çağrısı yer ayrılmadan yapılabilir mi; dışarı kişisel bilgi veya kimlik gidebilir mi?
3. `denetim.ts`: denetimden geçen ilaç, doz, ev ilacı ve teşhis cümleleri; haksız engellenen günlük sorular.
4. `gizlilik.ts`: silinmeyen kişisel bilgi, yanlışlıkla silinen hayvancılık ifadesi.
5. `kaynak.ts`: yanlış kaynak gösteren cevap örneği.
6. `src/data/asistan.ts`: önbellekte başka kullanıcının veya eski günün hakkı kalabilir mi?
7. Groq'un resmî ücretsiz sınırları ve Zero Data Retention açıklaması (buradan açılamadı).

## Kaynaklar
- Groq: [modeller](https://console.groq.com/docs/models), [sınırlar](https://console.groq.com/docs/rate-limits), [veri saklama](https://console.groq.com/docs/your-data), [veri işleme sözleşmesi](https://console.groq.com/docs/legal/customer-data-processing-addendum), [güven merkezi](https://trust.groq.com/faq), [fonksiyon çağırma](https://console.groq.com/docs/tool-use/overview)
- Qwen fiyatı ve hızı: [plugsky](https://plugsky.com/articles/groq-pricing), [usagepricing](https://www.usagepricing.com/blueprint/groq) • Ücretsiz sınır iddiası: arama özeti, doğrulanmadı
- Türkçe: [TurkBench](https://arxiv.org/html/2601.07020v2)
- Gemini: [fiyat ve veri kullanımı](https://ai.google.dev/pricing) • Cloudflare: [fiyat](https://developers.cloudflare.com/workers-ai/platform/pricing/)
- Supabase: [işlev sınırları](https://supabase.com/docs/guides/functions/limits)
- KVKK: [standart sözleşme duyurusu](https://www.kvkk.gov.tr/Icerik/8170/Yurt-Disina-Kisisel-Veri-Aktariminda-Kullanilacak-Standart-Sozlesmelerde-Dikkat-Edilmesi-Gereken-Hususlara-Iliskin-Kamuoyu-Duyurusu)
