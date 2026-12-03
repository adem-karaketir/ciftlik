# Agrovia – çalışma kuralları

- İşletme sahibiyle **sade Türkçe**, adım adım konuşulur.
- Şifre, gizli anahtar (service_role / sb_secret) asla istenmez, yazılmaz, depoya veya Vercel'e konmaz. İstemcide yalnız yayınlanabilir anahtar bulunur.
- Yeni veritabanı değişikliği `supabase/migrations/` altında yeni numaralı, tekrar çalıştırılabilir SQL dosyasıyla yapılır; önyüz önce geriye uyumlu yayınlanır, sonra kullanıcıya dosyayı Supabase SQL Editor'de çalıştırması söylenir.
- Her değişiklik test edilir (`npx tsc -b`, `npx vitest run`, gerekirse tarayıcı testi) ve main dalına gönderilir; Vercel otomatik yayınlar.

## Geliştirme prompt'u – her değişiklikte güncelle

Ürünün ana gereksinim belgesi `docs/prompt/Agrovia_Gelistirme_Promptu.docx` (Word) ve aynısının metni `docs/prompt/Agrovia_Gelistirme_Promptu.md`'dir. Bir şey kaybolursa buradan devam edilir.

- Uygulamada bir özellik eklendiğinde, değiştiğinde veya bir karar kesinleştiğinde **aynı gönderimde** prompt da güncellenir: ilgili bölümün sonuna "Sürüm X – uygulamada yapılan" kutusu/maddesi eklenir, Bölüm 41 (gerçekleşen durum, veritabanı dosyaları, sıradaki işler) güncellenir, kapakta ve üst bilgide sürüm numarası ve tarih artırılır, "değişenler (özet)" listesine bir madde eklenir. Hiçbir gereksinim silinmez; eskiyen bilgi düzeltilir.
- Word dosyası `scripts/prompt/prompt_yardimci.py` ile düzenlenir (kullanımı dosyanın başında); ardından `.md` sürümü pandoc ile yeniden üretilir.
- Ara ara (yaklaşık her birkaç özellikte bir) prompt baştan sona **tutarlılık kontrolünden** geçirilir: bölümler arası çelişki, uygulamayla uyuşmayan bilgi, eksik veya tekrar eden konu, numaralandırma ve konu bütünlüğü. Bulunanlar düzeltilir ve kullanıcıya kısaca bildirilir.
