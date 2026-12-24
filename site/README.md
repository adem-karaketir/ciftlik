# Agrovia tanıtım sitesi (www.agrovia.com.tr)

Bölüm 42'deki planın ilk sürümü (Site 1). Her sayfa derlemede düz HTML'e çevrilir; JavaScript yalnız paket hesaplayıcısı, menü kapatma ve ana sayfanın geçişleri/örnekleri içindir; sayfalar betiksiz de okunur.

- Kaynak: `site/src` (sayfalar `sayfalar.tsx`, metinler `icerik.ts`, ortak düzen `duzen.tsx`, ayarlar `ayar.ts`, stil `stil.css`).
- Ana sayfa (Sürüm 5.15): gövde `src/anasayfa.tsx`; kendi stili ve betikleri `src/ana/` (derlemede küçültülüp birleştirilir); görseller ve yazı tipi `public/ana/`. CSP yüzünden HTML'de `style=` ve satır içi betik kullanılmaz.
- Ana sayfa fotoğrafları Pexels (ücretsiz ticari kullanım): 1276235 şafak, 23940475 inek yüzü (Gammel Knecht), 20634965 buzağı, 422218 sürü, 26150406 tarlalar, 13978261 güğüm, 8064104 süt, 38239967 ahır duvarı. Yazı tipi Mona Sans, SIL OFL (`public/ana/font/OFL.txt`).
- Tek kaynak: marka (`src/lib/marka.ts`), KVKK ve koşullar (`src/pages/Yasal.tsx`, `src/lib/yasal.ts`), rehber yazıları (`src/lib/bilgi.ts`), paketler (`src/domain/abonelik.ts`) uygulamayla ortaktır.
- Derleme (depo kökünden): `npm run site:build` → `site/dist`. Kırık iç bağlantı varsa derleme durur.
- Test: `npm run site:build && node tests/e2e/site.js <klasör>`; yönlendirme testi `npx vitest run site`.
- Ekran görüntüleri (`site/public/ekran`) uygulamanın deneme modundan, örnek verilerle alınmıştır.

## Vercel'de yayın (8 Aralık 2026: proje ciftlik-site; www.agrovia.com.tr site, app.agrovia.com.tr uygulama)

1. Vercel › **Add New… › Project** › aynı GitHub deposu (ciftlik).
2. **Root Directory:** `site` (Framework: Other). Kurulum, derleme ve yayın klasörü `site/vercel.json`'dan okunur.
3. **Deploy.** Önizleme adresi açılınca site kontrol edilir.
4. Alan adları: uygulama projesinden `www.agrovia.com.tr` ve `agrovia.com.tr` kaldırılıp site projesine eklenir; uygulama projesine `app.agrovia.com.tr` eklenir.
5. Ardından `site/src/ayar.ts` içindeki `UYGULAMA` ve `site/vercel.json`'daki yönlendirmeler `https://app.agrovia.com.tr` yapılır (test ikisinin aynı olmasını denetler).
