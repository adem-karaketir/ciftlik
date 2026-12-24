# Agrovia Yönetim (ayrı site)

Yalnız platform yöneticisinin kullandığı site. Çiftlik uygulamasıyla aynı kaynak, veritabanı ve hesap; adresi, simgesi ve oturumu ayrıdır. Yetki denetimi veritabanındadır; site yalnız ekrandır.

- Kaynak: `src/yonetim` (kabuk, ana sayfa, hesap açma) ve `src/pages/Yonetim*.tsx` (uygulamadaki panelle ortak bölümler). Ayar: `vite.yonetim.config.ts`.
- Derleme: `npm run yonetim:build` → `yonetim/dist`. Test: `tests/e2e/yonetimsite.js`.
- Uygulamadaki `/yonetim` paneli, bu site canlıda denenene kadar kalır; sonra kaldırılıp buraya yönlendirilir.

## Vercel kurulumu (24 Aralık 2026'da yapıldı: proje agrovia-yonetim)
1. Vercel › Add New › Project › aynı depo; **Root Directory:** `yonetim`.
2. Uygulama projesindeki iki değişken buraya da yazılır: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (yalnız yayınlanabilir anahtar).
3. Alan adı: `yonetim.agrovia.com.tr`.
