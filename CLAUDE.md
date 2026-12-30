# Agrovia – çalışma kuralları

- İşletme sahibiyle **sade Türkçe**, adım adım konuşulur.
- Şifre, gizli anahtar (service_role / sb_secret) asla istenmez, yazılmaz, depoya veya Vercel'e konmaz. İstemcide yalnız yayınlanabilir anahtar bulunur.
- Yeni veritabanı değişikliği `supabase/migrations/` altında yeni numaralı, tekrar çalıştırılabilir SQL dosyasıyla yapılır; önyüz önce geriye uyumlu yayınlanır, sonra kullanıcıya dosyayı Supabase SQL Editor'de çalıştırması söylenir.
- Her değişiklik test edilir (`npx tsc -b`, `npx vitest run`, gerekirse tarayıcı testi) ve main dalına gönderilir; Vercel otomatik yayınlar.

## Etki analizi ve prompt uyumu – her istekte (sahibin isteği, 16 Aralık 2026)

- **Başlamadan önce:** istenen değişikliğin dokunacağı yerleri çıkar (ilgili ekranlar, hesaplar, veritabanı, kooperatif ↔ çiftçi bağlantısı, raporlar/Excel, örnek veriler, tanıtım sitesi, testler). Prompt'taki **Konu haritası** ile ilgili bütün bölümleri oku.
- **İstek prompt'la çelişiyorsa** (bir kuralı, kesinleşmiş bir kararı veya başka bir özelliği bozuyorsa) uygulamadan önce sahibe **sade Türkçe ve kısa** uyarı ver: hangi bölüm/karar, ne bozulur, önerin ne. Karar sahibindir; onaylarsa prompt'a "değişti" notuyla işlenir.
- **Bitirirken:** sahibe "bu değişiklik şunları da etkiledi / şunları kontrol ettim" listesini ver.
- `npm run denetim` (tsc + eslint + vitest + döngüsel bağımlılık) ve ilgili e2e testleri geçmeden gönderilmez; büyük değişiklikte e2e testlerin tamamı çalıştırılır.

## Az token harcama (sahibin isteği, 26 Aralık 2026)

- Prompt'un `.md` dosyası 875 bin karakterdir; **tamamını okuma**. Önce `node scripts/prompt/bolum.mjs "KONU HARİTASI"`, sonra yalnız ilgili bölümler: `node scripts/prompt/bolum.mjs 7.1 39.2`. Sözcük aramak için `--ara "sözcük"`. Baştan sona okuma yalnız tutarlılık kontrolünde yapılır.
- **Bölüm 41'in tamamını açma:** `41.1` (çalışan modüller), `41.2` (son veritabanı dosyaları), `41.3` (sıradaki işler), `41.4` (kurallar) ayrı ayrı okunur. Eski dökümler belgenin sonundaki **EK A**'dadır, panonun eskileri `docs/ortak/IS_PANOSU_ARSIV.md`'dedir; ikisi de yalnız geçmişe bakmak gerekirse aranır. 41.2'de en çok son 10 dosya, panonun "Biten"inde en çok 10 madde kalır; eskisi silinmez, arşive taşınır.
- Uzun komut çıktısını kısalt (`| tail -40`); test düşerse yalnız düşen testi yeniden çalıştır.
- **Yalnız ilgili yeri oku** (sahibin isteği, 29 Aralık 2026): eski sohbet kayıtlarını, uzun dosyaları ve belgeleri baştan okuma; önce ara, sonra yalnız ilgili satırları aç. Zaten okuduğunu, değişmediyse yeniden okuma.
- **Büyük okumayı ucuz ajana ver:** çok dosyada arama, uzun belge veya kayıt okuma gerekiyorsa `okuyucu` ajanını (Haiku, `.claude/agents/okuyucu.md`) kullan; ana sohbete yalnız kısa sonuç gelsin. Sahibin buna izni var, ayrıca sorma. Yeri belli, kısa okumayı kendin yap (ajan başlatmak daha pahalıdır). Para, veritabanı, güvenlik veya silme kararında ajanın bulduğu satırları kendin de doğrula.
- **Çok büyük okuma ChatGPT'ye de verilebilir** (sahibin isteği, 29 Aralık 2026): yalnız `codex login status` "Logged in" diyorsa ve metin kabaca 50 bin karakteri geçiyorsa. Giriş yoksa sırf okuma için sahipten kod isteme, `okuyucu` ajanını kullan. Metni boş bir klasörden stdin ile ver: `codex exec --sandbox read-only --skip-git-repo-check --ephemeral -o cevap.md - < istem.txt`. Kişisel bilgi (ad, e-posta, telefon, adres), çiftçi kayıtları ve gizli anahtar gönderilmez; önce metinden çıkar. Sonuç taslaktır: karar verilecek maddeleri asıl metinde doğrula.
- **Model ve seviye işe göre seçilir** (sahibin isteği, 29 Aralık 2026). Açılan yardımcı ajanlarda ve yeni oturumlarda model ile çalışma seviyesini (effort) Claude belirler, ayrıca sormaz:
  - Arama, uzun metin okuma: Haiku, düşük (`okuyucu`).
  - Yazı düzeltme, küçük metin, basit kayıt: Sonnet, düşük.
  - Normal özellik, ekran, hata düzeltme: Opus, orta.
  - Para ve süt hesabı, veritabanı, güvenlik, yetki, silme: Opus, yüksek; **hiç düşürülmez**.
  - En yüksek seviyeler (xhigh, max) yalnız sahip isterse.
  - Kararsız kalınca bir üst seviye seçilir. Kısa iş için ajan açılmaz, ana sohbette yapılır. Bu kural tek başına ajan veya oturum açma gerekçesi değildir.
  - Açık sohbetin kendi seviyesi buradan değiştirilemez; iş belirgin biçimde daha düşük veya yüksek seviye istiyorsa işin başında sahibe tek cümleyle söylenir.
- **Yeni konu = yeni sohbet:** sohbet uzadıysa ve sahip yeni bir konu açtıysa, tek cümleyle yeni sohbet önermeyi unutma; kalınan yer panoda yazılı olsun.
  - Neden (30 Aralık 2026 ölçümü): AI Office'in bütün işleri tek sohbette yapıldı; 80,8 milyon tokenın %98'i eski yazışmayı yeniden okumaya gitti. Bir saatten uzun aradan sonra tek kısa mesaj bile 2–3 $ tuttu.
  - Bir iş bitince ve sohbet kabaca 150 bin tokenı geçmişse: kalınan yeri panoya en çok 5 satır yaz, sonraki iş için yeni konu öner. Yeni sohbet eskisini okumaz, panodaki özetten devam eder.
  - **Zamanlanmış görev uzun sohbete bağlanmaz**; her seferinde yeni, kısa sohbet açacak biçimde kurulur (`create_new_session_on_fire`) ve yalnız gereken kaydı okur.

## Kod mimarisi kuralları (Sürüm 4.47; dosya bölme kuralı 4.59)

- Katmanlar tek yönlü: `pages`/`components` → `data` → `domain` → `lib`. `data` ve `domain` sayfa/bileşen içe aktarmaz (yalnız `import type`). Döngüsel bağımlılık olmaz (`src/lib/mimari.test.ts` ve madge denetler).
- Ortak biçim ve birimler **tek yerde**, `src/lib/format.ts`: sayı/para/tarih, kuruş yuvarlama `r2`, süt birimi `SUT_BIRIM` / `SUT_FIYAT_BIRIM` / `sutYaz`. Yerel kopya yazılmaz; yeni bir birim veya kural çıkınca önce buraya eklenir.
- Süt her yerde litredir (Sürüm 4.46); `mimari.test.ts` süt satırlarında "kg" yazılırsa hata verir. Yem, tartım ve hayvan ağırlığı kg'dır.
- Bir dosya yaklaşık 40 KB'ı geçmeye başlarsa konu başlığına göre ayrı dosyalara bölünür (Sürüm 4.59); ortak sabitler sayfadan ayrı `.ts` dosyasında tutulur, alt dosyalar ana sayfayı içe aktarmaz.
- Veritabanı sütun adları geriye uyum için değiştirilmez (ör. `teslim_kg` litre tutar); anlam değişikliği sütun açıklamasına ve prompt'a yazılır.

## Geliştirme prompt'u – her değişiklikte güncelle

Ürünün ana gereksinim belgesi `docs/prompt/Agrovia_Gelistirme_Promptu.docx` (Word) ve aynısının metni `docs/prompt/Agrovia_Gelistirme_Promptu.md`'dir. Bir şey kaybolursa buradan devam edilir.

- Uygulamada bir özellik eklendiğinde, değiştiğinde veya bir karar kesinleştiğinde **aynı gönderimde** prompt da güncellenir: ilgili bölümün sonuna "Sürüm X – uygulamada yapılan" kutusu/maddesi eklenir, Bölüm 41 (gerçekleşen durum, veritabanı dosyaları, sıradaki işler) güncellenir, kapakta ve üst bilgide sürüm numarası ve tarih artırılır, "değişenler (özet)" listesine bir madde eklenir. Hiçbir gereksinim silinmez; eskiyen bilgi düzeltilir.
- Word dosyası `scripts/prompt/prompt_yardimci.py` ile düzenlenir (kullanımı dosyanın başında); ardından `.md` sürümü pandoc ile yeniden üretilir.
- Ara ara (yaklaşık her birkaç özellikte bir) prompt baştan sona **tutarlılık kontrolünden** geçirilir: bölümler arası çelişki, uygulamayla uyuşmayan bilgi, eksik veya tekrar eden konu, numaralandırma ve konu bütünlüğü. Bulunanlar düzeltilir ve kullanıcıya kısaca bildirilir.

## ChatGPT ile ortak çalışma (sahibin isteği, 21 Aralık 2026)

- Sahip ChatGPT'yi de kullanıyor; doğrudan haberleşme yok. Ortak posta kutusu **`docs/ortak/IS_PANOSU.md`**, ChatGPT'nin kuralları **`AGENTS.md`**.
- Her işe başlarken panonun yalnız "Sırada bekleyenler", "Sürüyor" ve "Kontrol bekliyor" bölümlerini oku (öbürlerinde gerekirse ara), işi "Sürüyor"a yaz; bitince "Biten"e taşı. ChatGPT'nin `codex/...` dallarını sahip isterse kontrol et, testleri çalıştır, prompt'a işle ve main'e al.
- Veritabanı dosyaları ve Word prompt belgesi yalnız Claude'da.
