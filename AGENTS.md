# Agrovia – yapay zekâ yardımcıları için çalışma kuralları (ChatGPT / Codex)

Bu depoda iki yardımcı çalışır: **Claude** (Claude Code) ve **ChatGPT** (Codex). Codex, Claude'un
çalışma ortamından doğrudan görev alabilir; kararlar ve sonuçlar her durumda **`docs/ortak/IS_PANOSU.md`** dosyasına yazılır.
Kuralların tamamı `CLAUDE.md`'dedir; aynen geçerlidir. Ürünün ana belgesi `docs/prompt/Agrovia_Gelistirme_Promptu.md`.

## Her işe başlarken
1. `docs/ortak/IS_PANOSU.md`'nin "Sırada bekleyenler", "Sürüyor", "ChatGPT'ye verilen işler" ve "Kontrol bekliyor" bölümlerini oku; "Notlar / mesajlar"da yalnız sana yazılanları ara. Uzun dosyaları baştan okuma: önce ara, sonra yalnız ilgili satırları aç.
2. İşi panoda **"Sürüyor"** bölümüne kendi adınla (ChatGPT) yaz. Başkasının sürdürdüğü işe dokunma.
3. `CLAUDE.md` ve prompt belgesinin ilgili bölümlerini (Konu haritası) oku.

## Sınırlar (çakışmayı önlemek için)
- **main dalına doğrudan gönderme.** `codex/<konu>` adlı dalda çalış, çekme isteği aç. Claude kontrol eder, testleri çalıştırır ve işletme sahibinin onayıyla main'e alır.
- **Veritabanı dosyası (`supabase/migrations/`) ekleme veya değiştirme.** Gerekirse panoya "Claude'a" notu yaz.
- **Word prompt belgesini (`.docx`) düzenleme** (ikili dosya, birleştirmede bozulur). Yaptığını panoya ve çekme isteğinin açıklamasına yaz; Claude prompt'a işler.
- Şifre, gizli anahtar (service_role / sb_secret) asla istenmez, yazılmaz, depoya konmaz.
- İşletme sahibiyle sade Türkçe konuş.

## Bitirirken
- `npm run denetim` (tsc + eslint + vitest + döngü denetimi) geçmeli; ilgili `tests/e2e/` testleri çalıştırılmalı.
- Panoda işi **"Kontrol bekliyor"**a taşı: dal adı, ne değişti, neyi test ettin, Claude'a notun.
