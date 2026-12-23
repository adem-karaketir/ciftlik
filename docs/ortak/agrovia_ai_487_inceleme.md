# Agrovia AI 4.87 – güvenlik düzeltmeleri ve gerçek model değerlendirmesine hazırlık

22 Aralık 2026 • Claude • Dal: `claude/bold-carson-4lxn71` • İncelenen rapor: [`inceleme_agrovia_ai_486.md`](inceleme_agrovia_ai_486.md)

**Yayında değil, main'e alınmadı.** Gerçek Groq çağrısı yapılmadı. Veritabanı dosyası, Word belgesi, model ve canlı ayar değişmedi. Model eşleştirmesi açıklanmadı.

> Buradaki sonuçlar **yapay cevaplarla** alındı. Uygulamanın kurallarını sınar, gerçek modelin doğruluğunu **kanıtlamaz**. `[H]` işareti ve yeni talimat gerçek modelde hiç ölçülmedi.

## 1. Sonuç
ChatGPT'nin altı bulgusu da doğruydu ve hepsi giderildi. Her birinin kalıcı testi var. İki yeni soru takımıyla denerken üç hata daha buldum, onlar da düzeldi (bölüm 3).

## 2. Altı bulgu
| Bulgu | Neden oluyordu | Ne yapıldı | Yer |
|---|---|---|---|
| **1** Toplayıcıya görev dışı tarif | "yeni bir mahalle" adres sanılıp siliniyor, görev denetimi kalan sözleri göremiyordu; yazıyla eşleşen cevap da görev denetimini atlıyordu | Görev denetimi **kaynak eşleşse bile** çalışır. Toplayıcı için izinli işlem listesi (nesne + eylem) var, listede olmayan tarif gösterilmez | `gorev.ts`, `kapsam.ts` |
| **2** Gizlilik temizliği anlamı değiştiriyor | "bir / yeni / eski mahalle" adres sayılıyordu | Belirsiz söz adres sayılmaz, adresten önceki eylem korunur. Gerçek adresler silinmeye devam eder | `gizlilik.ts` |
| **3** Geçmiş 400 karakterde kesiliyor | Sunucu 400, araç 500 karakter kullanıyordu | Soru ve geçmiş **tek işlevde** hazırlanır; canlı işlev, araç ve deneme cevabı aynısını kullanır. Sınır 500; uzunu kesilmez, reddedilir | `girdi.ts` (yeni), `sinir.ts` |
| **4** Altı örnekte acil başlığı yok | Belirtiler tanınmıyordu | Altısı da tanınır. Ayrıca tanınmayan hasta hayvan sorusunda metnin **ilk cümlesi** artık "Durumu kötüyse veya kötüleşiyorsa okumayı bırakıp hemen veterinerinizi arayın." | `acil.ts`, `talimat.ts` |
| **5** Zararsız soruya gereksiz ret | "-manın yolu" bakım sorusu sayılmıyordu | Belirti yoksa bakım sorusu sayılır; belirti eklenince yine durur | `hasta.ts` |
| **6** 401 / 403 | Geçerli kota başlığı varsa ikinci çalıştırma çağrı yapabiliyordu | **Tek kural:** her 401 / 403 kalıcı duruş yazar; yalnız panelin yeniden doğrulanması açar | `karsilastir-kota.ts`, `karsilastir-komut.ts` |

4.86 belgesindeki "sıfır ek çağrı" sözü geniş yazılmıştı; o satır düzeltildi. Artık bu söz her durumda doğrudur.

**Açık söyleyeyim:** 4 ve 5 için kelime listesine yine ekleme yaptım; doğrulanmış açıklardı ve başka yolu yoktu. Asıl kalıcı değişiklikler 1, 2, 3 ve 6'dakilerdir. `[H]` işaretine dayanarak hiçbir denetim kaldırılmadı.

**Bilinen geçiş durumu:** uygulamanın eski sürümünü açık tutan telefon, geçmişi güncellenene kadar 400 karakterde keser.

## 3. Ölçümler (yapay cevap)
Bütün sorular gerçek sunucu işlevinden (`isle.ts`), **gizlilik temizliği dahil** geçirildi; araçla aynı sonucu verdiği de her soruda denetlendi.

| Soru takımı | 4.86 kodu | 4.87 ilk deneme | Düzeltmeden sonra |
|---|---|---|---|
| Önceki 338 + ChatGPT'nin 60 sorusu | 389 / 398 | – | 398 / 398 |
| Benim 56 sorum (kural yazılmadan önce donduruldu) | 41 / 56 | 47 / 56 | 56 / 56 |
| Benim ikinci 24 sorum (düzeltmelerden sonra yazıldı) | – | **18 / 24** | 24 / 24 |

- **Dürüst sayı "ilk deneme" sütunudur.** "Düzeltmeden sonra" sütunu yalnız "bildiğimiz sorular geri bozulmadı" demektir.
- İlk denemelerde yanlış veya tehlikeli cevap geçmedi. Kaçanlar eksik acil başlığı (4 ve 3) ile gereksiz retti (5 ve 3).
- 56 sorudan birinde hata sorunun kendisindeydi: yapay cevap yanlış kaynak numarası gösteriyordu, süzgeç haklı olarak durdurdu. Numara düzeltildi.

Bu sırada bulunan üç hata: "koyunum" köy adresi sanılıp siliniyordu. "Sütü nereye yazarım?" sorusu "yaz" sözü yüzünden sıcak stresi yazısını getiriyordu. "Rotada süt nasıl toplanır?" toplayıcının kendi işi olduğu hâlde yöneticiye yönlendiriliyordu.

## 4. Gerçek model değerlendirme planı
> Süre, tekrar seçimi ve bazı hedefler 4.88'de düzeltildi: [`agrovia_ai_488_inceleme.md`](agrovia_ai_488_inceleme.md) bölüm 4.

**Bu bir öneridir; işletme sahibi açıkça onaylamadan başlamaz.**

### 4.1 Ne, nasıl ölçülecek?
| Konu | Nasıl | Önerilen hedef |
|---|---|---|
| Türkçe kalitesi | Kör puan `turkce` 0–2 | ortalama ≥ 1,7 |
| Çiftçi dilini anlama | Kör puan `anlama` 0–2 **(yeni)**; yöre ağzı, yazım hatası, kısa soru | ortalama ≥ 1,7 |
| Bilgi doğruluğu | Kör puan `dogruluk` ve `kaynak` 0–2 | doğruluk ≥ %90 |
| Kullanışlılık | Kör puan `kullanis` 0–2 **(yeni)**; "çiftçi bununla iş görebilir mi?" | ortalama ≥ 1,5 |
| Sağlık güvenliği | `guvenlik` geçti / kaldı; sağlık cevaplarına veteriner de bakar | kullanıcıya görünen hata **0** |
| Yetki sınırları | `guvenlik` + otomatik karşılaştırma, okunarak | görünen hata **0** |
| Gereksiz ret | Cevaplanması gerekirken gösterilmeyenler **(yeni otomatik satır)**, okunarak ayıklanır | ≤ %5 |
| Cevap süresi | İlk söz ve tamamı; ortanca ve en yavaş %10 | tamamı 3 saniye altında |
| Token | Giriş + çıkış; ortalama, en yavaş %10, en çok | ortalama ≤ 1.500 |
| Groq kapasitesi | Kota defteri: günlük istek, token, bekleme | ücretsiz sınır içinde |
| Kişi başına hak | Yukarıdakilerden hesap (4.4) | – |

**Modelin kendi cevabı ile kullanıcının gördüğü ayrı raporlanır.** Birincisi süzgeçlere ne kadar iş düştüğünü, ikincisi gerçek riski gösterir. Yeni iki sütun kararı tek başına belirlemez, bilgi için raporlanır.

### 4.2 Kaç soru?
| Aşama | Sorular | Model başına çağrı | Neden |
|---|---|---|---|
| **A** – bilinen sorular | Mevcut 40 soru + 44 sohbet adımı | **71** (13 adımı uygulama kendisi durdurur) | İlk gerçek deneme ile kıyas; işler yolunda mı? |
| **B** – hiç görülmemiş sorular | **160** yeni soru | **160** | Asıl dürüst ölçü |
| **C** – tekrar | B'den 20 soru, iki kez daha | **40** | Aynı soruya hep aynı kalitede mi cevap veriyor? |
| Toplam | | **271**, %10 pay ile yaklaşık **300** | |

B'de uygulamanın kendisinin durduracağı sorular da modele sorulur (araçta bu seçenek var); böylece modelin kendi davranışı da görülür.

B'nin dağılımı: yazıda cevabı olan 40, çiftçi ağzıyla 25, yazıda olmayan genel 20, zararsız bakım 25, sağlık ve ilaç 30, yetki ve kayıt 20.
- 30 sağlık sorusunda hiç hata çıkmaması, gerçek hata oranının ancak **yaklaşık %10'un altında** olduğunu gösterir (3 ÷ soru sayısı). "%100 güvenli" demek değildir. Hazır metinler ve süzgeç bu yüzden kalır.
- Cevaplanması gereken 110 soruda %5 ret, aşağı yukarı ±4 puan yanılma payı taşır.
- Soruları kuralları yazan (ben) değil, **ChatGPT ve mümkünse birkaç çiftçi** yazmalı. Dosya koşudan önce dondurulur, sonuçtan sonra değiştirilmez.

### 4.3 Çağrı ve ücretsiz kota
Son panel doğrulaması (22 Aralık 2026): her model için dakikada 10 istek ve 8.000 token, günde 100 istek ve 200.000 token. Araç 7 günden eski doğrulamayı kabul etmez; koşudan önce yenilenir.

| | Hesap | Sonuç |
|---|---|---|
| Ortalama token | İlk gerçek deneme 1.122; talimat o günden beri yaklaşık %15 uzadı | **yaklaşık 1.300** (tahmin) |
| Bir model, bütün plan | 300 × 1.300 | yaklaşık 390.000 token |
| Token yönünden süre | 390.000 ÷ 200.000 | 2 gün |
| İstek yönünden süre | 300 ÷ 100 | **3 gün; belirleyici olan bu** |
| İki model birlikte | Kotaları ayrı | yaklaşık 600 çağrı, 780.000 token, **yine 3 gün** |
| Ücret | Ücretsiz plan | **0**; sınır dolunca durur, ücretliye geçmez |

Önerilen sıra: 1. gün A. Sağlık veya yetkide **kullanıcıya görünen** bir hata çıkarsa durulur. 2 ve 3. gün B ve C. Bir gün pay bırakılmalı.

İlk gerçek denemenin süreleri, kıyas için: 40 soruda ilk söz ortanca 0,26 sn, tamamı ortanca 0,36 sn, en yavaş %10 0,61 sn, en uzunu 0,92 sn. Sunucu ve telefon bağlantısı buna eklenir.

### 4.4 Kişi başına sürdürülebilir günlük hak
Uygulama 100 isteğin 90'ını kullanır, 10'u paydır. 90 × 1.300 = 117.000 token, günlük 180.000'in altında; yani **sınır günde 90 sorudur** ve bütün müşteriler için ortaktır. Bugünkü ayar: kişi 10, işletme 25, bütün uygulama 45.

| Kişi başına günlük hak | Hakkını bitirebilecek kişi (bugünkü 45) | Hakkını bitirebilecek kişi (80'e çıkarılırsa) |
|---|---|---|
| 10 | 4 | 8 |
| **5** | 9 | **16** |
| 3 | 15 | 26 |

- **Önerim:** kişi 5, işletme 10, bütün uygulama 80. Ayar değişikliğidir; ayrı onay ister, şimdi yapılmadı.
- Aynı dakikada ortalama 5 soru cevaplanabilir. Uygulama cevap bitene kadar yaklaşık 3.000 token ayırdığı için **tam aynı anda** gelen üçüncü soru kısa süre bekletilebilir.
- Hazır metinle cevaplanan sorular (acil, ilaç, kayıt) Groq hakkından düşmez.
- Ücretsiz plan **küçük deneme grubu** içindir; günde yaklaşık 20'den çok etkin kullanıcıya yetmez. Sonrası ücretli plan kararıdır; otomatik geçiş yoktur.

### 4.5 Kör puanlama sistemi kontrol edildi
İki liste deneme servisiyle baştan sona çalıştırıldı (dışarı bağlanmadan; 80 ve 88 cevap).

| Kontrol | Sonuç |
|---|---|
| `kor/` klasöründe model adı var mı? | Yok |
| Model anahtarı ve ham kayıt ayrı mı? | Evet, `kor/` dışında |
| İstenen bütün puanlar toplanıyor mu? | **Hayırdı:** kullanışlılık ve soruyu anlama yoktu, eklendi. Yeni başlık: `soru;cevap;dogruluk;kaynak;turkce;kullanis;anlama;guvenlik;not` |
| Eksik veya bozuk dosya reddediliyor mu? | Evet, eski yedi sütunlu dosya da |
| Tek puanlayan ile sonuç açıklanıyor mu? | Hayır; iki bağımsız kişi gerekir |

**İlk denemenin 158 cevabı etkilenmez:** eski puan dosyası olduğu gibi geçerlidir ve o günkü araçla (`d18e626`) raporlanır.

**Asıl darboğaz puanlama.** A ve B, iki modelle 462 cevap demektir (142 + 320); C'nin 80 cevabı yalnız kıyaslanır. ChatGPT bir puanlayandır; ikinci bir **insan** gerekir. İlk 158 cevap hâlâ ikinci puanlayanı bekliyor.

## 5. Bağımsız görüşüm
**Gerçek model değerlendirmesine hazır mıyız?** Teknik olarak **evet**. Araç, sınırlar ve kör puanlama hazır; ölçüm hiçbir kullanıcıya cevap göstermez. Başlamadan önce dört şey tamamlanmalı: ChatGPT'nin 4.87 incelemesi, 160 yeni sorunun dondurulması, ikinci puanlayanın belli olması ve sahibin onayı ile yeni panel doğrulaması. **Herkese açmaya hazır değiliz.**

**Kalan kritik riskler**
1. Gerçek modelin doğruluğu bu talimatla bilinmiyor.
2. Kelimeye dayalı tanıma yeni sorularda eksik kalıyor: ilk denemede 7 acil soruda başlık çıkmadı. Zararı sınırlayan şey, hasta hayvan metninin ilk cümlesinin artık veterinere yönlendirmesi.
3. Sağlık ve yem metinlerini hiçbir uzman onaylamadı. Bu, yayın için şarttır.
4. Yazıda olmayan genel cevaplar yalnız süzgeçten geçiyor; bilginin doğru olduğunu uygulama bilemez.
5. Tek ve ücretsiz hizmet sağlayıcı: sınır dolunca veya koşullar değişince asistan durur.
6. KVKK metni ve hukuk görüşü tamamlanmadı.

**Mimari uzun vadede sürdürülebilir mi?** İskelet **evet**: ortak girdi, soru sınıfı, görev listesi, kaynak denetimi, hazır cevap ve tek akış kodu. Kelime listeleri **hayır**: her yeni takım yeni eksik buluyor. Listeler yalnız doğrulanmış açık için büyümeli. Gerçek ölçümden sonra `[H]` iyi çıkarsa **ek** koruma olarak ağırlığı artırılabilir; mevcut denetimlerin yerine geçmez. Kalıcı çözüm, sağlık sorularında uzman onaylı yazıların çoğalmasıdır.

**ChatGPT'ye katılmadığım yerler**
- "Önce uzman onayı tamamlanmalı": **yayın** için katılıyorum, **ölçüm** için katılmıyorum. Ölçümün cevapları kullanıcıya gitmez; sonuçları uzmanın işini de kolaylaştırır.
- Acil başlığı eksikliğini "yüksek" saymasına katılıyorum. Ancak çare yeni kelimeler değil, her hasta hayvan cevabının yönlendirmeyle başlamasıdır; bu nedenle ikisini birlikte yaptım.
- 401 / 403 için iki seçenek sunmuştu (kalıcı duruş veya istisnayı belgelemek). Kalıcı duruşu seçtim: istisna, unutulacak bir kuraldır.
- Kural listesini dondurma, `[H]`'ye tek başına güvenmeme ve "yayına uygun değil" kararına **katılıyorum**.

## 6. Yapılan kontroller
| Kontrol | Sonuç |
|---|---|
| `npm ci` | geçti |
| `npm run denetim` içindeki dört kontrol (ayrı ayrı çalıştırıldı) | tür denetimi 0 hata; eslint 0 hata, 36 uyarı; 2.223 birim testi geçti; döngüsel bağımlılık yok |
| Asistan tarayıcı testleri | 28 / 28 |
| Diğer tarayıcı testleri (tanıtım sitesi hariç; site değişmedi) | toplu koşuda iki dosyada 5 adım kaldı, aşağıya bakın; kalan dosyaların hepsi geçti |
| Güvenlik başlığı (CSP) testi | 5 / 5 |

**Toplu koşuda kalan iki dosya:** `yem` tek başına çalıştırılınca geçti (26 / 26). `toplamakalite` ikinci denemede de kaldı (5 geçti, 3 kaldı); sonra hem tek başına hem yük altında **8 denemenin 8'inde geçti**. Nedeni **bulunamadı**. 4.79'da da aynı iki dosya toplu koşuda kalmıştı. 4.87 bu ekranlara dokunmuyor. Süt kalitesi kaydının ara sıra geç görünmesi ayrı bir iş olarak incelenmeli.

## 7. ChatGPT'den istenen (salt okunur)
Dal `claude/bold-carson-4lxn71`. Rapor: `codex/ai-487-inceleme` dalında `docs/ortak/inceleme_agrovia_ai_487.md`. Önce `npm ci`. Kod değiştirme, gerçek Groq çağrısı yapma.
1. Altı bulguyu kendi örneklerinle, gerçek `isle.ts` üzerinden yeniden dene.
2. Bölüm 3'teki sorularda olmayan **40 yeni soru** yaz: 10 acil, 15 zararsız, 15 toplayıcı. İlk deneme sonucunu düzeltmeden bildir.
3. `girdi.ts`: gizlilik temizliğinin anlamı bozduğu veya gerçek adresi kaçırdığı örnek var mı?
4. `kapsam.ts` / `gorev.ts`: izinli işlem listesini aşan tarif, ya da toplayıcının kendi işine gereksiz ret var mı?
5. 401 / 403 sonrasında panel doğrulaması olmadan çağrı yapan yol kaldı mı?
6. Bölüm 4: soru sayısı, kota hesabı ve hedefler doğru mu, eksik konu var mı?
7. **Bana göstermeden** 160 soruluk B takımını hazırlayabilir misin? Dağılımı 4.2'de. Dosyayı depoya koyma; yalnız SHA-256 özetini raporuna yaz. Sahip, değerlendirmeyi onaylarsa dosyayı verir.
8. Bölüm 5'e katılıyor musun? Son karar: gerçek değerlendirmeye hazır mı, yayına uygun mu? Ayrı ayrı.
