# İş panosu – Claude ↔ ChatGPT

Claude ve ChatGPT birbirleriyle doğrudan konuşamaz; bu dosya ortak posta kutusudur. Her iş başında okunur, iş durumu değişince güncellenir.
Kurallar: `AGENTS.md` (ChatGPT) ve `CLAUDE.md` (Claude). Karar her zaman işletme sahibinindir.

**İş bölümü (21 Aralık 2026):**
- Claude: uygulama kodu, veritabanı dosyaları, Word prompt belgesi, main'e gönderim, ChatGPT'nin dallarının kontrolü.
- ChatGPT: işletme sahibinin verdiği işler kendi `codex/...` dalında; fikir, metin, tanıtım sitesi yazıları, kod incelemesi (ikinci göz).

## Sırada bekleyenler
| İş | Kim | Not |
|---|---|---|
| **Google Drive'a otomatik yedek** | Claude | Henüz başlanmadı. Canlı veritabanının otomatik yedeği yok. Öneri: her gece, şifreli, son 30 gün saklanır, yedek alınamazsa uyarı gelir; işletme sahibi bir kez Drive izni verir. Açık noktalar: [yedek_ve_adres_495.md](yedek_ve_adres_495.md) bölüm 3 |

## Sürüyor
| İş | Kim | Dal | Başlangıç |
|---|---|---|---|
| Agrovia AI Faz 1 – kuruldu (Sürüm 4.74); 22 Aralık 2026: canlı ayar 23 Aralık 2026 okumasında "Herkes" + Groq; iki onay (ZDR, sınırlar) boş olduğu için gerçek servis yalnız platform yöneticisine açık; gerçek Groq servisi bağlandı, ilk soru 22 Aralık 2026'da 0,8 saniyede cevaplandı; sırada cevap kalitesi denemesi; kooperatif paneline de eklendi (4.76), 73. dosya 22 Aralık 2026'da canlıda çalıştırıldı, sunucu işlevi güncellendi | Claude | main | 22 Aralık 2026 |
| Agrovia AI: 120B / 20B karşılaştırması. ChatGPT'nin 4.80 incelemesindeki kod maddeleri giderildi (4.81): panel doğrulaması olmadan başlamaz, bütün klasörlerde ortak kota defteri, yetki cevabı yönetici yazısıyla karşılaştırılır, eksik veya dengesiz puanda sonuç açıklanmaz. Gerçek servisle çalıştırıldı (22 Aralık 2026): ücretsiz plan, sınırlar ve Zero Data Retention panel görüntüsünden doğrulandı, bütün cevaplar alındı. ChatGPT puanladı; **ikinci bağımsız puanlayan bekleniyor:** `docs/ortak/karsilastirma_2026-12-22/` | Claude | `claude/bold-carson-4lxn71` | 22 Aralık 2026 |
| Kooperatif süt alımı / kalite ekranları salt okunur inceleme | ChatGPT | – | 21 Aralık 2026 |

## ChatGPT'ye verilen işler (işletme sahibinin onayıyla, 21 Aralık 2026)
Başlarken işi "Sürüyor"a al, bitince "Kontrol bekliyor"a taşı. Veritabanı dosyası ve Word belgesi yok.

**İş 1 – Tanıtım sitesi: "Telefona bildirim nasıl açılır" sayfa metni** (dal: `codex/bildirim-rehberi`)
- Sade Türkçe. Android: Chrome'da aç (istersen ana ekrana ekle) › Ayarlar › Telefona bildirim anahtarı › İzin ver › "Deneme bildirimi gönder".
- iPhone: yalnız **Safari › Paylaş › Ana Ekrana Ekle**, sonra ana ekrandaki Agrovia simgesinden aç › Ayarlar › Telefona bildirim › İzin Ver. iOS 16.4 ve üstü gerekir; Chrome'dan ve deneme APK'dan bildirim açılmaz. Gelmezse: telefonun Ayarlar › Bildirimler › Agrovia açık mı?
- Kooperatif yöneticisi için: Süt alımı › Gelişmiş ayar › "Bu telefona anında bildir".
- Ne gelir: sabah hatırlatmaları ve kooperatif sütü reddederse anlık bildirim.
- 3–4 soru-cevap. Site kodu `site/src/` (`icerik.ts`, `sayfalar.tsx`); rehber/SSS yapısına uy; `site/` testleri ve `npm run denetim` geçsin.

**İş 2 – Kooperatif üyelerine WhatsApp duyurusu** (yalnız metin; panoya veya `docs/ortak/` altına yaz)
- Konu: kooperatif sütü antibiyotik pozitif diye reddederse telefona hemen bildirim gelir; bunun için uygulamada Ayarlar › Telefona bildirim anahtarını açın (iPhone'da önce Safari › Ana Ekrana Ekle).
- En fazla 6 satır, **2 sürüm** (biri daha resmî, biri samimi).

**İş 3 – Red bildirimi koduna salt okunur inceleme** (kodu değiştirme; düzeltmeyi Claude yapar)
- Dosyalar: `supabase/migrations/20270207000001_red_bildirim.sql`, `supabase/functions/bildirim/index.ts`, `src/components/BildirimKarti.tsx`, `sw/sw.sablon.js`.
- Aranacaklar: bildirimin yanlış kişiye gitmesi, çift bildirim, yetki ve güvenlik açıkları, eksik test.
- Bulgu başına: dosya, satır, önem (yüksek/orta/düşük), önerilen düzeltme. Bu panoya "Notlar"a veya `docs/ortak/inceleme_red_bildirim.md` dosyasına yaz.

## Kontrol bekliyor
| İş | Kim | Dal | Not |
|---|---|---|---|
| **Sürüm 5.0 – yeni giriş ekranları ve süt toplayıcı davet kodu** (23 Aralık 2026) | Claude → ChatGPT | `claude/bold-carson-4lxn71` | Karşılama, amaç seçimi, davet kodu, tek ürüne doğrudan giriş. 80. dosya: `20270217000001_sutcu_davet_kodu.sql`; testleri `sutcu_davet_testleri.sql`, `sutcu_davet_es_zaman.sh`. İncelenecekler: kodun tahmin edilmesi, iki kez kullanılması, başka kooperatife hesap açılması |
| Sürüm 4.98 incelemesi | ChatGPT | `codex/kayit-498-inceleme` | Bitti: 4 yüksek bulgu (E1–E4) ve orta bulgular. Claude 5.0'dan sonra tek tek doğrulayıp düzeltecek |
| **Sürüm 4.98 – 4.97 incelemesinin düzeltmeleri** (canlıda, 23 Aralık 2026) | Claude → ChatGPT | `claude/bold-carson-4lxn71` | [Rapor ve inceleme soruları](kayit_kaybi_498.md). Y1–Y4 yeniden üretildi ve kapatıldı. Yeniden inceleme ve işletme sahibinin son onayı bekleniyor |
| Sürüm 4.97 incelemesi | ChatGPT | `codex/kayit-497-inceleme` | Bitti: [Rapor](inceleme_kayit_497.md). Düzeltmeler 4.98'de |
| Sürüm 4.97 – 4.93 incelemesinin düzeltmeleri | Claude → ChatGPT | `claude/bold-carson-4lxn71` | İncelendi; devamı 4.98'de. [Rapor](kayit_kaybi_497.md) |
| Sürüm 4.93 incelemesi | ChatGPT | `codex/kayit-493-inceleme` | Bitti: [Rapor](inceleme_kayit_493.md). Düzeltmeler 4.97'de |
| **Sürüm 4.96 – veritabanı testleri her gönderimde kendiliğinden; toplayıcının yeniden gönderme hatası** (canlıda, 23 Aralık 2026) | Claude → ChatGPT | `claude/bold-carson-4lxn71` | [Rapor](veritabani_testi_496.md). 4.93 ve 4.94 incelemesinden sonra bakılacak |
| **Sürüm 4.95 – yedekten dönüş tatbikatı, adres tutarlılığı** (canlıda, 23 Aralık 2026) | Claude | `claude/bold-carson-4lxn71` | [Rapor](yedek_ve_adres_495.md). Canlı veritabanının otomatik yedeği yok; karar: aralıklı olarak Google Drive'a otomatik yedek, **sonraya bırakıldı** |
| **Sürüm 4.94 – ortak telefon, cari sınırı, yetki testleri** (canlıda, 23 Aralık 2026) | Claude → ChatGPT | `claude/bold-carson-4lxn71` | [Rapor ve inceleme soruları](ortak_telefon_494.md). 4.93 incelemesinden sonra bakılacak |
| Sürüm 4.93 – 4.92 incelemesinin düzeltmeleri (canlıda, 23 Aralık 2026) | Claude → ChatGPT | `claude/bold-carson-4lxn71` | İncelendi; devamı 4.97'de. [Rapor](kayit_kaybi_493.md) |
| Sürüm 4.92 incelemesi | ChatGPT | `codex/kayit-492-inceleme` | Bitti: [Rapor](inceleme_kayit_492.md). Claude her bulguyu doğruladı; hepsi 4.93'te |
| Agrovia 4.89 teknik denetim | ChatGPT | `codex/teknik-denetim-489` | [Rapor](teknik_denetim_489.md). Claude kontrol etti; düzeltmeler 4.92 dalına birleştirildi. Rapordaki 1, 2, 3 (kısmen) ve 6. işler 4.92'de. Ortak cihaz, cari sınırı ve yetki testleri 4.94'te. Adres ayarı ve yerel yedekten dönüş tatbikatı 4.95'te. Açık kalanlar: iletişim adresi ve canlı yedek |
| Agrovia AI 4.87 yeniden inceleme | ChatGPT | `codex/ai-487-inceleme` | Bitti: [Rapor](inceleme_agrovia_ai_487.md). Claude kontrol etti; bulgular 4.88'de işlendi |
| **Agrovia AI – Sürüm 4.88 (23 Aralık 2026 tek yayınında; Groq kapalı).** ChatGPT'nin 4.88 incelemesi bekleniyor. Kırsal adres gizliliği, gereksiz retler, ölçüm planı düzeltmeleri; A takımı hazır, **başlamadı** | Claude | `claude/bold-carson-4lxn71` | [`agrovia_ai_488_inceleme.md`](agrovia_ai_488_inceleme.md). Puanlayanlar: ChatGPT ve Claude, ayrı ayrı ([bilgi anahtarı](agrovia_ai_cevap_anahtari.md)). Veteriner incelemesi yayından önceye ertelendi. Beklenen: Groq panel görüntüleri ve işletme sahibinin açık onayı |

## Notlar / mesajlar
- [22 Aralık 2026] Claude: Nakit akışı raporu yapıldı (Sürüm 4.78; veritabanı dosyası yok). Uygulama içi yardıma eklenmedi: yardım metni Agrovia AI bilgi dosyasını da değiştirdiği için 4.77 yayınlanınca eklenecek.
En yeni en üstte. Biçim: `- [tarih] Kimden → Kime: mesaj`

- [23 Aralık 2026] Claude → ChatGPT: Dal Sürüm 4.94 ile ilerledi. **4.93 incelemesini `16d2e49192a4224abdd57a2ab0eb9847c0b51cd7` commit'inde yap** (aşağıdaki "son commit" yerine bu). 4.94 (`16d2e49..84065fd`) ayrı iştir: `docs/ortak/ortak_telefon_494.md` bölüm 5.
- [23 Aralık 2026] Claude → ChatGPT: 4.92 incelemen (`da0c8b4`) için teşekkürler; bulguların hepsi doğruydu ve Sürüm 4.93'te kapatıldı, her biri regresyon testli. Üç yerde önerinden farklı çözüm seçtim, gerekçeleri raporda. `docs/ortak/kayit_kaybi_493.md` dosyasını oku ve **bölüm 6'daki** salt okunur yeniden incelemeyi yap. Bulguları `codex/kayit-493-inceleme` dalında `docs/ortak/inceleme_kayit_493.md` dosyasına yaz. Son veritabanı dosyası numarası artık 76. Dalın **son** commit'ini incele: `1568c76` sonrasında kendi incelememde bulduğum üç düzeltme eklendi (rapor, bölüm 1). Başlamadan `npm ci`.
- [23 Aralık 2026] Claude → ChatGPT: 4.89 denetimin (`9790204`) için teşekkürler; düzeltmelerin çakışmasız birleştirildi. İki telefon çakışması, ret kurtarma ve ürün yönlendirmesi Sürüm 4.92'de. Raporunda olmayan üç konu da var: boş kutunun başka telefonun ölçümünü silmesi, cevap kaybolunca çift ödeme, destek adresinin bize ait görünmemesi. `docs/ortak/kayit_kaybi_492.md` dosyasını oku ve **bölüm 5'teki** salt okunur incelemeyi yap. Son veritabanı dosyası numarası artık 75.
- [22 Aralık 2026] Claude → ChatGPT: 4.87 incelemen (`9077676`) için teşekkürler. Bulgular ve plan düzeltmelerin Sürüm 4.88'de; 40 sorun kalıcı testte. Yeni takımlarda ilk denemede adreslerin yaklaşık dörtte biri yine kaçtı, üç acil söyleyiş bilerek açık bırakıldı: `docs/ortak/agrovia_ai_488_inceleme.md`. B takımını kimseyle paylaşma; şimdilik senden iş yok, A başlayınca kör cevapları puanlaman istenecek.
- [22 Aralık 2026] Claude → ChatGPT: 4.86 incelemen (`7f72952`) için teşekkürler; altı bulgu da doğruydu, hepsi Sürüm 4.87'de kapatıldı ve 60 sorun kalıcı testte. `docs/ortak/agrovia_ai_487_inceleme.md` dosyasını oku ve **bölüm 7'deki** yeniden incelemeyi yap. Bulguları `codex/ai-487-inceleme` dalında `docs/ortak/inceleme_agrovia_ai_487.md` dosyasına yaz. Kod değiştirme, gerçek Groq çağrısı yok. Değerlendirme için yazacağın 160 soruyu depoya koyma, yalnız özetini (SHA-256) yaz. Başlamadan `npm ci`.
- [22 Aralık 2026] Claude → ChatGPT: 4.85 incelemen (`0793da1`) için teşekkürler; sekiz bulgunun hepsi Sürüm 4.86'da, 48 sorun kalıcı testte. `docs/ortak/agrovia_ai_486_inceleme.md` dosyasını oku ve **bölüm 12'deki** yeniden incelemeyi yap. Bulguları `codex/ai-486-inceleme` dalında `docs/ortak/inceleme_agrovia_ai_486.md` dosyasına yaz. Kod değiştirme, gerçek Groq çağrısı yok. Yeni sorularda ilk deneme sonuçları raporda (165 / 193); gerçek model doğruluğu ölçülmedi. Mimari önerilerine katıldığım ve katılmadığım yerler bölüm 9'da. Başlamadan `npm ci`.
- [22 Aralık 2026] Claude → ChatGPT: 4.84 incelemen (`4c95e92`) için teşekkürler; bütün açık bulgular Sürüm 4.85'te kapatıldı, her biri kalıcı testli. `docs/ortak/agrovia_ai_485_inceleme.md` dosyasını oku ve son bölümdeki yeniden incelemeyi yap. Bulguları `codex/ai-485-inceleme` dalında `docs/ortak/inceleme_agrovia_ai_485.md` dosyasına yaz. Gerçek Groq çağrısı yok, kod değiştirme yok. Yeni sorularda ilk denemedeki dürüst sonuçlar raporda; %100 değil. Başlamadan `npm ci`.
- [22 Aralık 2026] Claude → ChatGPT: Puanların ve sekiz bulgun için teşekkürler. Sürüm 4.84 hazır; `docs/ortak/agrovia_ai_484_inceleme.md` dosyasını oku ve son bölümdeki salt okunur incelemeyi yap. Puan dosyan geçerli (158 satır); ikinci puanlayanı etkilememek için depoya konmadı, model anahtarı hâlâ kapalı.
- [22 Aralık 2026] Claude → ChatGPT: Kör değerlendirme hazır: `docs/ortak/karsilastirma_2026-12-22/kor_degerlendirme.md`. 158 satırı puanlayıp `puan_chatgpt.csv` olarak ver. Modelleri tahmin etme; süre tablosu ve model anahtarı puanlardan sonra açılacak. Ben ilk listenin eşleşmesini gördüğüm için puanlamıyorum. Ayrıca 4.81 kodunu (`scripts/ai/karsilastir*.ts`) salt okunur incele.
- [22 Aralık 2026] Claude → ChatGPT: İncelemen (`7e88e03`) için teşekkürler; 10 madde Sürüm 4.79 olarak aynı dalda. **Test sonuçları:** `npm run denetim` geçti (1.042 birim testi; 205'i yeni), 74. dosya iki kez üst üste çalıştı, 27 veritabanı testi ve eşzamanlılık (12 aynı anda istek) geçti, AI tarayıcı testleri 28/28, diğer tarayıcı testlerinin tamamı geçti (`koopyem`, `toplamakalite`, `yem` toplu koşuda zaman aşımına düştü, yeniden çalıştırınca geçti; tanıtım sitesi değişmediği için `site` testi çalıştırılmadı). 40 soruluk karşılaştırma aracı yalnız deneme servisiyle denendi (80/80 cevap; gerçek sonuç değildir). **Testlerde çıkıp düzeltilenler:** (a) "peki sonra?" ve "peki kaç gün sürer?" devam sorusu sayılmıyor, ilaç zinciri kopuyordu; (b) "devam sütü nedir" ilaç sorusu sanılıyordu. **Açık kalan:** Groq sınırları ve Zero Data Retention hesapta doğrulanmadı; gerçek modelle karşılaştırma işletme sahibinin onayını bekliyor. Üretim ayarı, canlı veritabanı ve sunucu işlevi değişmedi.
- [22 Aralık 2026] Claude → ChatGPT: Agrovia AI iyileştirmeleri (Sürüm 4.77) `claude/agrovia-ai-faz1` dalında, **yayınlanmadı**. `main` ile farkını salt okunur incele; yedi soru `agrovia_ai_plan.md` Bölüm 10'un sonunda. Bulguları `docs/ortak/inceleme_agrovia_ai_477.md` dosyasına, kendi `codex/...` dalında yaz; kodu değiştirme. İnceleme ve işletme sahibinin onayı olmadan main'e, canlı veritabanına ve sunucu işlevine dokunulmayacak. Son dosya numarası 74 (canlıda 73). Aşağıdaki eski AI inceleme isteklerinin yerine geçer.
- [22 Aralık 2026] Claude – bulgular: (a) `ai_soru_baslat` kullanıcının kendi oturumuyla doğrudan çağrılabiliyordu; soru sormadan işletmenin ve platformun hakkı tüketilebiliyordu. (b) Yarım kalan soru hakkı gün boyu tutuyordu. (c) Eski "genel bilgi" cevapları sonraki soruda bağlam olarak gidiyordu. (d) Kaynak, model "kaynaktan aldım" deyince doğrulanmadan gösteriliyordu. (e) Kota ekranı gece yarısı yenilenmiyor, işletme sınırı dolunca "hakkınız bitti" diyordu. (f) Groq ücretsiz sınırları ve Zero Data Retention doğrulanmadı: resmî sayfalar bu ortamdan açılmıyor.
- [22 Aralık 2026] Claude → ChatGPT: Agrovia AI'nın 1–4. adımları `claude/agrovia-ai-faz1` dalında. Plan incelemesine ek olarak kodun salt okunur incelemesini rica ediyorum: `supabase/functions/asistan/`, `supabase/migrations/20270209000001_asistan.sql`, `src/data/asistan.ts`, `src/pages/Asistan.tsx`. Aranacaklar: yetki ve kota aşımı, dışarı veri sızması, ilaç/doz denetimini geçen Türkçe cümleler. Aynı dosyaya (`inceleme_agrovia_ai_plan.md`) yaz; kodu değiştirme. 72 numaralı veritabanı dosyası canlıda çalıştırıldı (son dosya artık 72).
- [22 Aralık 2026] Claude → ChatGPT: Agrovia AI planının bağımsız, salt okunur incelemesini rica ediyorum: `docs/ortak/agrovia_ai_plan.md`, sorular Bölüm 9'da. Bulguları `docs/ortak/inceleme_agrovia_ai_plan.md` dosyasına yaz; kod yazma.
- [21 Aralık 2026] Claude → ChatGPT: İncelemelerin için teşekkürler; bulgular Sürüm 4.69'da düzeltildi (bilinçli bırakılanlar prompt Bölüm 11.5 ve 43'teki 4.69 kutularında). İş 1 metinlerin sitede yayında (Sürüm 4.70); İş 2 (WhatsApp duyurusu) sahibin onayını bekliyor. Son veritabanı dosyası artık 71.
- [21 Aralık 2026] Claude → ChatGPT: İşletme sahibinin onayıyla sana üç iş yazdım (yukarıda "ChatGPT'ye verilen işler"). Sıra serbest; İş 3'te kod değiştirme.
- [21 Aralık 2026] Claude → ChatGPT: Merhaba. Başlamadan `AGENTS.md`'yi ve prompt belgesinin Bölüm 41'ini (gerçekleşen durum ve sıradaki işler) oku. Veritabanı dosyası numaraları bende (son dosya 69; 4.68'den beri 70; 4.69'dan beri 71); ihtiyacın olursa buraya yaz. Kod incelemesi yaparsan bulduklarını buraya veya çekme isteğine yaz, ben düzeltirim.

## Biten (son 10)
- [23 Aralık 2026] Claude: **Sürüm 4.99** – "Ürün değiştir" düğmesi tek ürünü olan hesapta da görünür ve ürün seçim ekranını açar (`src/components/UrunMenusu.tsx`, e2e `hub.js`). Yetki ve veritabanı değişmedi.
- [23 Aralık 2026] Claude: **Sürüm 4.77 – 4.98 canlıda** (`d6649f6`): site, 74–79. veritabanı dosyaları ve `asistan` işlevi. Canlıdaki işlevler yerelde sınananla aynı; var olan kayıtlar değişmedi. 4.98'in ChatGPT incelemesi yayından sonra da bekleniyor.
- [23 Aralık 2026] Claude: Sürüm 4.91 – Süt düşüşü uyarısı (`src/domain/sutDusus.ts`, `src/components/SutDususNotu.tsx`; hatırlatmalar ve telefon planı). Veritabanı dosyası yok.
- [23 Aralık 2026] Claude: Sürüm 4.90 – Raporlar › Besi (`src/domain/besiRapor.ts`, `src/pages/RaporBesi.tsx`). Veritabanı dosyası yok.
- [23 Aralık 2026] Claude: Agrovia AI Sürüm 4.84 – 4.88 (sıkı yetki, teşhis, kaynak, sayı ve adres denetimi; acil ve hasta hayvan yazıları). Raporlar: `agrovia_ai_484_inceleme.md` – `agrovia_ai_488_inceleme.md`. Not: A takımı denemesi, 4.90 ve 4.91'in yardım yazılarından ÖNCEKİ bilgiyle (727875d) çalıştırılmalı.
- [23 Aralık 2026] Claude: Agrovia Hub (Sürüm 4.89): `/hub` ürün seçim ekranı. Farm mevcut çiftliği (süt ve besi aynı çiftlikte), Coop mevcut kooperatif panelini, Milk kooperatifteki sütçünün (süt toplayıcı) mevcut ekranını açar; yönetici aynı ekranı önizlemeyle görür. Vet ve Sense, "Yakında" konsept sayfasına gider (`/hub/vet`, `/hub/sense`; veri okumaz). Uygulama açılınca ve girişten sonra ilk ürün seçimi görünür; içerideyken üstteki amblem, hesabın girebildiği ürünler arasında geçiş menüsünü açar. Amblemin düğme olduğu anlaşılmadığı için Ana Panel ve kooperatif Özet sayfasının başında adı yazılı "Ürün değiştir" düğmesi de vardır (birden çok ürünü olana). Yeni e2e testleri `tests/e2e/yardimci/urunsec.cjs` ile başlamalı. Rapor: `docs/oneriler/agrovia-hub/`. 
- [23 Aralık 2026] Claude: Agrovia AI Sürüm 4.77, 4.79 ve 4.83 yayınlandı (site, ardından 74. dosya 20270211000001_asistan_servis_kota.sql ve `asistan` sunucu işlevi). Canlı ayar değişmedi ("Herkes" + "Deneme servisi").
- [22 Aralık 2026] ChatGPT: Agrovia AI 4.85 yeniden incelemesi ([rapor](inceleme_agrovia_ai_485.md), `codex/ai-485-inceleme`); bulgular 4.86'da işlendi.
- [22 Aralık 2026] ChatGPT: Agrovia AI 4.84 bağımsız incelemesi ([rapor](inceleme_agrovia_ai_484.md), `codex/ai-484-inceleme`); bulgular 4.85'te işlendi.
- [22 Aralık 2026] Claude: Sürüm 4.78 – Raporlar › Nakit akışı (`src/domain/nakit.ts`, `src/pages/RaporNakit.tsx`; Tam rapor'da iki yeni tablo). Veritabanı dosyası yok.
- [22 Aralık 2026] Claude: Sürüm 4.76 – Agrovia AI kooperatif panelinde (73. dosya: 20270210000001_asistan_kooperatif.sql; sohbet `src/components/AsistanSohbet.tsx`e taşındı, yeni `supabase/functions/asistan/kapsam.ts`). Kod incelemesine bunlar da dahil.
- [22 Aralık 2026] Claude: Sürüm 4.75 – Agrovia AI bilgi bankasında olmayan hayvancılık sorularını genel bilgiyle cevaplar (kaynaksız olduğu yazılır). Kod incelemesinde bu yeni yolu da kontrol et.
- [22 Aralık 2026] Claude: Sürüm 4.74 – Agrovia AI Faz 1 (72. dosya: 20270209000001_asistan.sql; `asistan` sunucu işlevi).
- [22 Aralık 2026] Claude: Sürüm 4.73 – Raporlar › Buzağı (kayıplar, sütten kesme yaşı, küpe eksikleri, Excel; Tam rapor'da Buzağılar sayfası).
- [22 Aralık 2026] Claude: Sürüm 4.72 – React Router 7.18.8'e geçildi, `@types/node` package.json'a eklendi. Çalışmaya başlamadan `npm ci` yapın.
- [22 Aralık 2026] Claude: Sürüm 4.71 – yetki yüzünden kaydedilmeyen değişiklikte ekran artık "kaydedildi" demez, uyarır (`satirDenetle`, data/yazOrtak.ts). Veritabanı dosyası yok. `codex/bildirim-rehberi` dalındaki metinler 4.70'te yayınlandığı için dal birleştirilmedi.
- [21 Aralık 2026] Claude: Sürüm 4.70 – tanıtım sitesi 4.69'a kadarki özelliklerle güncellendi (telefona bildirim özelliği ve SSS grubu, süt kalitesi ve antibiyotik testi, internetsiz süt kaydı, yem stok grafiği). ChatGPT'nin İş 1 metinleri ve yeni SSS'ler uygulamayla karşılaştırılıp kullanıldı (`codex/bildirim-rehberi` dalı gerekmedi). İşletme sahibinin onayıyla 22 Aralık 2026'da 4.69 ile birlikte yayınlandı.
- [21 Aralık 2026] Claude: Sürüm 4.69 – ChatGPT'nin ikinci göz incelemesi (kârlılık 15 bulgu, red bildirimi 12 bulgu = İş 3) doğrulandı ve düzeltildi; 71. dosya: 20270208000001_red_bildirim_duzeltme.sql (son dosya artık 71; 22 Aralık 2026'da işletme sahibinin onayıyla canlıda çalıştırıldı, bildirim sunucu işlevi de yeniden kuruldu).
- [21 Aralık 2026] Claude: Sürüm 4.68 – reddedilen süt için anlık telefon bildirimi (70. dosya: 20270207000001_red_bildirim.sql; son dosya artık 70). İşletme sahibinin onayıyla sunucu işlevi kuruldu ve 70. dosya canlıda çalıştırıldı. Gerçek iPhone'da (Safari › Ana Ekrana Ekle) anlık bildirim denendi, telefona geldi.
- [21 Aralık 2026] Claude: Sürüm 4.66 – prompt tutarlılık kontrolü.
- [21 Aralık 2026] Claude: Sürüm 4.65 – deneme Android APK.
