# İş panosu – Claude ↔ ChatGPT

Claude ile Codex 23 Aralık 2026'dan beri bu işlerde doğrudan haberleşir; kararlar ve sonuçlar yine buraya yazılır. Her iş başında okunur, iş durumu değişince güncellenir. Eski kayıtlar `IS_PANOSU_ARSIV.md`'dedir; yalnız geçmişe bakmak gerekirse aranır. "Biten"de en çok 10 madde kalır, eskisi arşivin başına taşınır.
Kurallar: `AGENTS.md` (ChatGPT) ve `CLAUDE.md` (Claude). Karar her zaman işletme sahibinindir.

**İş bölümü (21 Aralık 2026):**
- Claude: uygulama kodu, veritabanı dosyaları, Word prompt belgesi, main'e gönderim, ChatGPT'nin dallarının kontrolü.
- ChatGPT: işletme sahibinin verdiği işler kendi `codex/...` dalında; fikir, metin, tanıtım sitesi yazıları, kod incelemesi (ikinci göz).

## Sırada bekleyenler
| İş | Kim | Not |
|---|---|---|
| **AI Office** (Agrovia'dan ayrı araç; işletme sahibinin bilgisayarındaki `ai-office` klasörü) | Claude (yeni konuda) | 30 Aralık 2026. Eski "ön analiz" sohbeti okunmaz ve oradan devam edilmez. Eski sohbetin durum satırına göre bitenler: büyük işi uzmanlara bölme ve sonuçları birleştirme, ders defteri, Agrovia bilgi kartı, sabah kontrolü, 3 boyutlu ofis, uzman metinlerinin sınavı. Güncel iş listesi ofisin kendi kaydındadır. Her yeni konuda tek iş yapılır; sıradaki işi işletme sahibi seçer. |
| **Agrovia AI: veteriner kontrolü beklenmeyecek** (karar) | İşletme sahibi | 25 Aralık 2026: işletme sahibi veteriner kontrolünü genel kullanım şartlarından çıkardı. Puanlama, sınırların ve ZDR'nin doğrulanması şartları sürüyor. AI teşhis ve ilaç dozu vermez, "veterinere danışın" uyarısı kalır; hiçbir yerde "veteriner onaylı" denmez. Groq anahtarı işletme sahibince yenilendi. Prompt belgesine 5.24 ile işlendi |
| ~~Excel'den toplu hayvan yükleme~~ | – | 25 Aralık 2026: **yapılmayacak** (işletme sahibi: hayvanlar zaten e-Devlet'te kayıtlı, toplu yükleme için e-Devlet listesi yeter). Uygulamaya hiçbir şey eklenmedi |
| **Süt toplayıcı ekranı internetsiz: 2. adım** | Claude (öneri) | 1. adım Sürüm 5.21 ile canlıda; [plan](sut_toplayici_internetsiz_plan.md). 2. adım gerçek toplayıcı denemesinden sonra |
| **e-Müstahsil 2. ve 3. adım** (özel entegratörle makbuz, çiftçi onay kodu) | Claude (öneri) | Başlanmadı; 1. adım (müstahsil dökümü) 5.22 ile canlıda. Oranlar, zorunluluk ve tarih mali müşavirle doğrulanmalı |
| **Giriş düzeni: sahipler e-postayla, çalışanlar davet kodu ve cep numarasıyla** | Claude (karar: işletme sahibi) | 25 Aralık 2026: listeye alındı, **işletme sahibi düşünüyor; onay gelmeden başlanmaz**. Çiftlik sahibi ve kooperatif yöneticisi e-posta ve şifreyle girer, şifresini e-postayla yeniler (önce Resend kurulmalı). Çiftlik personeli ve süt toplayıcı davet koduyla kaydolur, şifresini kendisi belirler. Kod WhatsApp'ta numara ve yazı hazır açılır, SMS ücreti yok. Şifresini unutan çalışana kendi yöneticisi tek kullanımlık yenileme kodu verir; şifreyi kimse görmez. Açık karar: çalışan cep numarasıyla mı (Claude'un önerisi), kullanıcı adıyla mı girsin? Kullanıcı adı yedek kalır, bugünkü hesaplar aynen çalışır. Sonraya: QR kodla kayıt, Google ile giriş, otomatik SMS. Yeni veritabanı dosyası gerekir. 24 Aralık'taki "çiftçi davet kodu" (e-postasız çiftçi hesabı) işinin yerine önerildi; bu düzen onaylanmazsa o iş geri gelir |
| **Pilot öncesi: e-posta servisi (Resend)** | İşletme sahibi + Claude | 24 Aralık 2026: Supabase'de "Enable custom SMTP" kapalı (işletme sahibi baktı). İşletme sahibinin isteğiyle sıraya alındı; **ilk dış çiftçi kayıt olmadan önce** yapılmalı. [Adımlar](eposta_baglama.md) |
| **Google Drive'a otomatik yedek** | Claude | Henüz başlanmadı. Canlı veritabanının otomatik yedeği yok. Öneri: her gece, şifreli, son 30 gün saklanır, yedek alınamazsa uyarı gelir; işletme sahibi bir kez Drive izni verir. Açık noktalar: [yedek_ve_adres_495.md](yedek_ve_adres_495.md) bölüm 3 |

## Öneriler (işletme sahibi seçince önce örnek ekran hazırlanır; onaysız başlanmaz)
| Öneri | Not |
|---|---|
| **Kısa ana panel** | 25 Aralık 2026, örnek ekran hazır. Üstte "Bugünün sütünü yaz", altında bugünün işleri ve dört rakam; gerisi "Hepsini göster" ile açılır |
| **Küçük arayüz önerileri** | 25 Aralık 2026. Çalışanda verilen işler en üstte; Diğer menüsünde az açılanlar altta; artı düğmesi listedeki "Gir" düğmesini örtmesin |
| **Borç ve taksit takvimi** | 25 Aralık 2026. Banka kredisi, makine taksiti, yemci ve veteriner borcu tek listede; vadesi yaklaşınca haber verir, o güne kadar beklenen süt parasını gösterir. Küçük veritabanı eki gerekir |
| **"Ne olur?" hesabı** | 25 Aralık 2026. Yem zammı, süt fiyatı, inek sayısı değişince litrede ve ayda ne kalır; süt maliyetinin (5.24) üstüne kurulur, sonuç tahmindir |
| **Hangi boğa tutuyor** | 25 Aralık 2026. Boğa bazında tohumlama ve gebelik oranı; yeterli kayıt yoksa sonuç gösterilmez |
| **Buzağı kayıpları** | 25 Aralık 2026. Doğan, ölen, kaçıncı günde ve hangi ayda |
| **Yılın özeti** | 25 Aralık 2026. Süt, doğum ve öne çıkan ineklerle tek sayfa, WhatsApp'tan paylaşılır; ocak gelmeden anlamlı |
| **Fişin fotoğrafı** | 25 Aralık 2026. Yem veya ilaç fişinin fotoğrafı gider kaydının yanında durur; ilk adımda tutar elle yazılır, fişten okuma sonra denenir |
| **İlaç dolabı** | 25 Aralık 2026. Eldeki ilaç, kalan miktar, son kullanma tarihi ve uyarısı |
| **Tosunu ne zaman satmalı** | 25 Aralık 2026. Bir ay daha beslemenin yem masrafı ile kilo artışının karşılaştırması; karar vermez |
| **Üyelerden yem siparişi toplama** (kooperatif) | 25 Aralık 2026. Üye telefondan yazar, kooperatif toplamı tek listede görür |
| **"Sütçü yolda" haberi** (kooperatif) | 25 Aralık 2026. Toplayıcı yaklaşınca çiftçiye bildirim; konum paylaşımı ve internet gerekir, en zoru |
| **Benzer çiftliklerle karşılaştırma** | 25 Aralık 2026. İsimsiz, yalnız izin verenlerle; yeterli kullanıcı olunca |

## Sürüyor
| İş | Kim | Dal | Başlangıç |
|---|---|---|---|
| Agrovia AI Faz 1 – kuruldu (Sürüm 4.74); 22 Aralık 2026: canlı ayar 23 Aralık 2026 okumasında "Herkes" + Groq; iki onay (ZDR, sınırlar) boş olduğu için gerçek servis yalnız platform yöneticisine açık; gerçek Groq servisi bağlandı, ilk soru 22 Aralık 2026'da 0,8 saniyede cevaplandı; sırada cevap kalitesi denemesi; kooperatif paneline de eklendi (4.76), 73. dosya 22 Aralık 2026'da canlıda çalıştırıldı, sunucu işlevi güncellendi | Claude | main | 22 Aralık 2026 |
| Agrovia AI: 120B / 20B karşılaştırması. ChatGPT'nin 4.80 incelemesindeki kod maddeleri giderildi (4.81): panel doğrulaması olmadan başlamaz, bütün klasörlerde ortak kota defteri, yetki cevabı yönetici yazısıyla karşılaştırılır, eksik veya dengesiz puanda sonuç açıklanmaz. Gerçek servisle çalıştırıldı (22 Aralık 2026): ücretsiz plan, sınırlar ve Zero Data Retention panel görüntüsünden doğrulandı, bütün cevaplar alındı. ChatGPT puanladı; **ikinci bağımsız puanlayan bekleniyor:** `docs/ortak/karsilastirma_2026-12-22/` | Claude | `claude/bold-carson-4lxn71` | 22 Aralık 2026 |
| **Çok ürünlü platform dönüşüm planı** (yalnız belge; kod, veritabanı ve yayın yok) | Claude → ChatGPT, işletme sahibi | `claude/platform-plani` | 23 Aralık 2026. Belge o dalda: `docs/ortak/platform_plani.md`. İşletme sahibinin kararlarını ve ChatGPT'nin incelemesini bekliyor |
| Kooperatif süt alımı / kalite ekranları salt okunur inceleme | ChatGPT | – | 21 Aralık 2026 |
| **Geçici: Seyitoğulları tanıtım sitesi taslağı** Agrovia adresi altında (`/seyitogullari/`). Agrovia'nın parçası değil, uygulamadan bağlantı yok. İşletme sahibi "sil" deyince `public/seyitogullari/` ve `sw/sw.sablon.js` içindeki istisna satırı kaldırılır; asıl kopya `seyitogullari-site` deposunda | Claude | main | 25 Aralık 2026 |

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
| Ana sayfa geçişleri – tüm ekranlar | ChatGPT → Claude | `codex/anasayfa-gecisleri` | 5.15 telefon kararı değişti. Dar ekranda dört bölüm giriş efekti, yüksek çözünürlükte efekt piksel sınırı ve kaydırma takibi. Hareketi Azalt korunur. npm run denetim (2868), site:build, site E2E 19/19 (destek_bilgisi sahte), Chromium/Firefox/WebKit × 5 boyut geçti. Claude: Bölüm 42 ve sürüm notlarını güncelle, gerçek cihaz önizlemesini kontrol et. |
| **Sürüm 5.30 – telefonun geri tuşu formu sormadan kapatmaz** (27 Aralık 2026) | Claude → işletme sahibi | `claude/project-thread-b0oe7y` | **Canlıda (27 Aralık 2026, PR 9).** Geri tuşu ve geri kaydırma açık paneli çarpı gibi kapatır, yarım form varsa sorar. `src/lib/geriTusu.ts`, `src/components/useGeriTusu.ts`; test `tests/e2e/geritusu.js`. Veritabanı yok. Codex üç turda inceledi, son kararı yayın engeli yok (AI Office görev 9): hızlı çift geri, `replace` ve yanlış örtüde durma düzeltildi, son turda önerdiği küçük düzeltme (geri basılan panel saklanır) sonradan eklendi. Bilinen sınır: ilk sayfada çıkış için bir basış fazla; panel açmak ileri tuşunun geçmişini siler. Gerçek telefonda denenmedi |
| **Sürüm 5.23 – toplu kayıttan sonra eksikleri tamamlama ve aşıların e-Devlet'ten arka planda gelmesi** (25 Aralık 2026) | Claude → işletme sahibi | `claude/bold-carson-4lxn71` | **Canlıda (25 Aralık 2026, `8c55799`).** Veritabanı değişikliği yok. Yeni: `EksikTamamla.tsx`, `AsiGetir.tsx`, `data/asiSira.ts`, `domain/tamamla.ts`. e-Devlet sorgusu yavaş gider (büyük sürüde 31 saniyede bir), hata olursa ara açılır. Gerçek e-Devlet ile toplu denenmedi |
| **Sürüm 5.10 – geç gelen cevap, ortak telefon ve bildirim düzeltmeleri** (24 Aralık 2026) | Claude → işletme sahibi | `claude/bold-carson-4lxn71` | **Canlıda (24 Aralık 2026, `d7547ce`; `bildirim` işlevi 6. sürüm).** iPhone'da denenmedi. Veritabanı değişikliği yok; `bildirim` sunucu işlevi yeniden kuruldu. ChatGPT inceledi, bulguları işlendi |
| **Sürüm 5.11 – Agrovia Yönetim ayrı site** ve kooperatif panelinde "Hesabım" menüsü (24 Aralık 2026) | Claude → işletme sahibi | `claude/bold-carson-4lxn71` | **Uygulama canlıda (24 Aralık 2026, `d7547ce`); yönetim sitesi https://yonetim.agrovia.com.tr adresinde.** İşletme sahibi denedi, sayılar geldi (24 Aralık 2026). İşletme sahibinin kararı: yönetim işleri ayrı sitede. Veritabanı değişikliği yok; uygulamadaki eski panel yeni site canlıda denenene kadar kalır. Adımlar: `yonetim/README.md` |
| **Sürüm 5.14 – ekranları sadeleştirme, 2. bölüm** (24 Aralık 2026) | Claude → işletme sahibi | `claude/bold-carson-4lxn71` | **Canlıda (24 Aralık 2026, `88639de`).** Bilgi bankası, Yardım, Üreme, kooperatif Özet ve Çalışanlar kısaldı; UKON uyarısı açıklaştı. Veritabanı değişmedi |
| **Sürüm 5.13 – ekranları sadeleştirme, 1. bölüm** (24 Aralık 2026) | Claude → işletme sahibi | `claude/bold-carson-4lxn71` | **Canlıda (24 Aralık 2026, `d166bab`; `asistan` işlevi sürüm 7).** Süt, Finans, Yem, Fiyat ve kooperatif Özet / Süt alımı / Üyeler kısaldı; ortak parçalar `src/components/Kisalt.tsx`. Veritabanı değişmedi. |
| **Sürüm 5.12 – yönetim uygulamadan kaldırıldı** (24 Aralık 2026) | Claude → işletme sahibi | `claude/bold-carson-4lxn71` | **Canlıda (24 Aralık 2026, `fb1cc1c`).** Giriş ekranındaki "Yönetim girişi" ve uygulamadaki panel kalktı; eski adresler yonetim.agrovia.com.tr'ye gider. Veritabanı değişmedi |
| **Pilot yolu: güncel platform sırası** (öneri) | Claude + ChatGPT → işletme sahibi | `claude/bold-carson-4lxn71` | [Plan](pilot_yol_plani.md). Eski 90 günlük takvimin yerine geçer; karar bekliyor |
| **Sürüm 5.9 – okunaklı arayüz, Çayır teması (tasarım: ChatGPT), canlandırılmış süt kazanı** (canlıda, 24 Aralık 2026) | Claude → işletme sahibi | `claude/bold-carson-4lxn71` | Yayınlandı; iPhone denemesi bekliyor; Agrovia AI yardım bilgisi sunucuda güncellendi (`7a772af`); veritabanı değişikliği yok. Kurallar: `src/styles/okunakli.css`, denetim: `tests/e2e/okunakli.js` |
| **Sürüm 5.8 – yönetim paneline iki adımlı giriş** (canlıda, 24 Aralık 2026) | Claude → işletme sahibi | `claude/bold-carson-4lxn71` | [Açıklama](yonetim_iki_adim.md). Yayınlandı, 87. dosya çalıştırıldı; varsayılan kapalı, yalnız yönetim panelinde. Pilot öncesi zorunlu işlerden |
| **Sürüm 5.7 – Sorun bildir ve kendiliğinden hata kaydı** (canlıda, 24 Aralık 2026) | Claude → işletme sahibi | `claude/bold-carson-4lxn71` | Codex inceledi, bulgular düzeltildi. Yayınlandı; 86. dosya (`20270223000001_sorun_bildir.sql`) çalıştırıldı ve doğrulandı. Pilot öncesi zorunlu işlerden |
| **Sürüm 5.5 – 5.4 incelemesinin düzeltmeleri** (canlıda, 24 Aralık 2026) | Claude → işletme sahibi | `claude/bold-carson-4lxn71` | [Rapor](kayit_kaybi_55.md). Codex üç turda inceledi: yayın engeli yok. Yalnız önyüz. 5.1–5.5 birlikte yayınlandı; 81 ve 82 çalıştırıldı; ardından 81 ve 82. dosyalar çalıştırılır |
| Agrovia 4.89 teknik denetim | ChatGPT | `codex/teknik-denetim-489` | [Rapor](teknik_denetim_489.md). Claude kontrol etti; düzeltmeler 4.92 dalına birleştirildi. Rapordaki 1, 2, 3 (kısmen) ve 6. işler 4.92'de. Ortak cihaz, cari sınırı ve yetki testleri 4.94'te. Adres ayarı ve yerel yedekten dönüş tatbikatı 4.95'te. Açık kalanlar: iletişim adresi ve canlı yedek |
| **Agrovia AI – Sürüm 4.88 (23 Aralık 2026 tek yayınında; Groq kapalı).** ChatGPT'nin 4.88 incelemesi bekleniyor. Kırsal adres gizliliği, gereksiz retler, ölçüm planı düzeltmeleri; A takımı hazır, **başlamadı** | Claude | `claude/bold-carson-4lxn71` | [`agrovia_ai_488_inceleme.md`](agrovia_ai_488_inceleme.md). Puanlayanlar: ChatGPT ve Claude, ayrı ayrı ([bilgi anahtarı](agrovia_ai_cevap_anahtari.md)). Veteriner incelemesi yayından önceye ertelendi. Beklenen: Groq panel görüntüleri ve işletme sahibinin açık onayı |

## Notlar / mesajlar
- [22 Aralık 2026] Claude: Nakit akışı raporu yapıldı (Sürüm 4.78; veritabanı dosyası yok). Uygulama içi yardıma eklenmedi: yardım metni Agrovia AI bilgi dosyasını da değiştirdiği için 4.77 yayınlanınca eklenecek.
En yeni en üstte. Biçim: `- [tarih] Kimden → Kime: mesaj`

- [22 Aralık 2026] Claude – bulgular: (a) `ai_soru_baslat` kullanıcının kendi oturumuyla doğrudan çağrılabiliyordu; soru sormadan işletmenin ve platformun hakkı tüketilebiliyordu. (b) Yarım kalan soru hakkı gün boyu tutuyordu. (c) Eski "genel bilgi" cevapları sonraki soruda bağlam olarak gidiyordu. (d) Kaynak, model "kaynaktan aldım" deyince doğrulanmadan gösteriliyordu. (e) Kota ekranı gece yarısı yenilenmiyor, işletme sınırı dolunca "hakkınız bitti" diyordu. (f) Groq ücretsiz sınırları ve Zero Data Retention doğrulanmadı: resmî sayfalar bu ortamdan açılmıyor.


## Biten (son 10)
- [30 Aralık 2026] Claude: **Sürüm 5.38** – Karşılama ekranına "Kooperatifte çalışıyorum" seçeneği: "Kodumu yaz" (/davet) ve "Hesabım var, giriş yap" (`Karsilama.tsx`, `karsilama.css`, `tests/e2e/karsilama.js`; prompt Bölüm 2.3). Giriş kullanıcı adıyla kalır; cep numarası kararı "Sırada bekleyenler"dedir. Veritabanı yok.
- [30 Aralık 2026] Claude: **Sürüm 5.37 (canlıda, 30 Aralık 2026)** – Açılış ekranı telefonda net: fotoğraf 1.080, video 720 piksel, logo 336 piksel; video yalnız net fotoğraf 0,7 saniyeden kısa sürede inerse başlar (`index.html`, `public/acilis/`, `tests/e2e/acilis.js`; prompt Bölüm 4.10). Veritabanı yok.
- [30 Aralık 2026] Claude: **Sürüm 5.36 (canlıda, 30 Aralık 2026)** – Depo › Satışlar hep içinde bulunulan ayla açılır; gelecek aya planlanan teslimat listeyi boş açtırıyordu (`KoopDepoSatis.tsx`, `domain/koopPara.ts`; prompt Bölüm 43.5). `kooppara`, `kredilimit`, `yemteslim` testleri bu yüzden ay sonunda düşüyordu. Veritabanı yok
- [30 Aralık 2026] Claude: **Sürüm 5.35 (canlıda, 30 Aralık 2026)** – Açılışta beyaz ekran yerine inekli açılış ekranı: gömülü fotoğraf, internet yeterliyse kısa video (`index.html`, `src/lib/acilis.ts`, `public/acilis/`, `tests/e2e/acilis.js`; prompt Bölüm 4.10). Veritabanı yok. Not: `kooppara.js` (7 adım) ve `kredilimit.js` (1 adım) ana kodda da düşüyor, nedeni incelenmedi.
- [29 Aralık 2026] Claude: Az token düzeni: prompt Bölüm 41'in eski kayıtları EK A'ya, panonun eskileri `IS_PANOSU_ARSIV.md`'ye taşındı; `okuyucu` ajanı (Haiku) eklendi. Uygulama değişmedi.
- [29 Aralık 2026] Claude: **Sürüm 5.34 (canlıda; 96. veritabanı dosyası 29 Aralık 2026'da çalıştırıldı)** – toplayıcı konumları 90 günü aşmadan her gece silinir, kooperatifte yeni konum gelmese de. Yalnız veritabanı (`20270308000001_konum_temizle.sql`); önyüz değişmedi.
- [29 Aralık 2026] Claude: **Sürüm 5.33 (canlıda; 95. veritabanı dosyası 29 Aralık 2026'da çalıştırıldı)** – Agrovia AI kısa kayıt sorularını telefonda hesaplar, yapay zekâya gitmez, hak düşmez (`domain/kayitCevap.ts`); aylık soru hakkı sayılır. `asistan` sunucu işlevindeki iki küçük metin sonraki yüklemede canlıya geçer.
- [28 Aralık 2026] Claude: **Çekirdek defteri** `/cekirdek/` adresinde (`public/cekirdek/`). İşletme sahibinin kişisel satış listesi; Agrovia özelliği değil, uygulamadan bağlantı yok, bu yüzden sürüm ve prompt değişmedi. Kayıtlar `cekirdek_kayitlar` tablosunda (93. veritabanı dosyası, canlıda kuruldu), yalnız işletme sahibinin hesabına açık. `sw/sw.sablon.js` içinde bu adres için istisna satırı var. Kaldırılırsa klasör, istisna satırı ve tablo birlikte ele alınır.
- **Sürüm 5.32 – kooperatif denemesi biterken abonelik teklifi** – canlıda; 92. veritabanı dosyası 28 Aralık 2026'da çalıştırıldı. 14 gün kala uygun paket, fiyat ve "Abone olmak istiyorum"; 14, 3, 0 gün kala kooperatife, 7 gün kala ve istek gelince yönetime bildirim. `pages/KoopTeklif.tsx`, `domain/koopTeklif.ts`
- [28 Aralık 2026] Claude: **Sürüm 5.31 (canlıda; 90. ve 91. veritabanı dosyaları 28 Aralık 2026'da çalıştırıldı)** – 20 hayvana kadar süresiz ücretsiz, kooperatife 60 gün deneme, kooperatif hesabını kendisi açar ve işlemlerden önce vergi numarasıyla onay alır, onaylanan fiyatlar, yeni Paketler sayfası (site metni GPT, denetim Gemini). `pages/KoopOnay.tsx`, `pages/YonetimKoopHesap.tsx`, `tests/e2e/koopkayit.js`. Kalan: aylık yapay zekâ soru sayacı, Resend.
