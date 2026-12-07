# Agrovia – Akıllı Çiftlik Yönetim Platformu

Büyükbaş çiftlik yönetimi web uygulaması. Gereksinimler: `Buyukbas_Ciftlik_Yonetim_Platformu_Gelistirme_Promptu_v3.6` (Bölüm 1–40).

## Durum
**Aşama 1 – İskelet ve tasarım** tamamlandı:
- React + TypeScript + Vite; dış sunucuya bağımlılık yok (yazı tipleri ve ikonlar pakette)
- 4 tema + Sistem, yazı boyutu, tasarım belirteçleri (`src/styles/app.css`)
- Giriş ekranı (Supabase bağlanana kadar deneme modu), korumalı sayfalar
- Agrovia marka logosu ve uygulama simgeleri (`public/brand`)
- Ana panel, hayvan listesi/kartı, ayarlar (işletme adı, tema, takip modları)
- Hesaplama çekirdeği ve birim testleri (`src/domain`): kategori, üreme, kooperatif devri, stok tahmini, fiyatlar
- Süt, Finans ve diğer modüller ilgili aşamalarda geliştirilecek ("yakında" ekranları dürüsttür, çalışıyormuş gibi davranmaz)

## Çalıştırma
```bash
npm install
npm run dev        # geliştirme sunucusu
npm test           # birim testleri
npm run build      # yayın derlemesi (dist/)
```

## Klasörler
- `src/domain` – iş kuralları ve hesaplamalar (tek kaynak, ekranlardan bağımsız)
- `src/data` – veri erişimi (`repo.ts`) ve örnek veri seti (`demo.ts`, tüm kayıtlar örnektir)
- `src/components` – ortak bileşenler, SVG grafikler
- `src/pages`, `src/layout` – ekranlar ve uygulama kabuğu
- `src/state` – tema, adlar, oturum, takip modları
- `site` – tanıtım sitesi (www.agrovia.com.tr; Bölüm 42): `npm run site:build` → `site/dist`; ayrıntılar `site/README.md`

## Ortam değişkenleri
`.env.example` dosyasına bakın. Supabase adresi ve herkese açık anahtar Aşama 2'de barındırma panelindeki ortam değişkenlerine girilir; gizli anahtarlar hiçbir zaman bu depoya yazılmaz.

## Yayın
Vercel veya Netlify'a GitHub deposu bağlanır; `vercel.json` ve `public/_redirects` tek sayfa yönlendirmesini sağlar.
