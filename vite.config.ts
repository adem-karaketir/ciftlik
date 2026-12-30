import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

/**
 * Küpe fotoğrafından numara okuma (Sürüm 3.55): Tesseract dosyaları CDN yerine kendi sitemizden sunulur.
 * node_modules'tan public/ocr klasörüne kopyalanır (git'e girmez); yalnız kullanıcı "Fotoğrafla oku"ya basınca indirilir.
 */
function ocrDosyalari(): Plugin {
  const D: [string, string][] = [
    ['node_modules/tesseract.js/dist/worker.min.js', 'worker.min.js'],
    ['node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js', 'tesseract-core-lstm.wasm.js'],
    ['node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js'],
    ['node_modules/tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js'],
    ['node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'eng.traineddata.gz'],
  ]
  return {
    name: 'ocr-dosyalari',
    buildStart() {
      mkdirSync('public/ocr', { recursive: true })
      for (const [k, h] of D) {
        const hedef = 'public/ocr/' + h
        if (!existsSync(hedef) || statSync(hedef).size !== statSync(k).size) copyFileSync(k, hedef)
      }
    },
  }
}

/**
 * Sürüm 4.09: internetsiz açılış için service worker. Derleme bitince dist klasöründeki uygulama dosyalarının listesi ve
 * içeriklerinden çıkan bir sürüm kodu sw/sw.sablon.js'e yazılır → dist/sw.js. Her yayında kod değiştiği için telefon
 * yeni sürümü alır, eski dosyalar silinir. (Geliştirme sunucusunda service worker kaydedilmez.)
 */
function servisCalisani(): Plugin {
  let cikti = 'dist'
  return {
    name: 'servis-calisani',
    apply: 'build',
    configResolved(c) { cikti = c.build.outDir },
    closeBundle() {
      const dosyalar = ['/', '/manifest.webmanifest']
      // PDF okuyucu (~1,8 MB) yalnız e-Devlet belgesi yüklenirken internetten iner; önbelleğe alınmaz (Sürüm 4.16).
      // PDF rapor üreticisi (pdfmake) ve yazı tipi (.ttf) de yalnız PDF raporu istenince iner (Sürüm 4.31).
      for (const f of readdirSync(cikti + '/assets')) if (!/\.(woff|ttf)$/.test(f) && !/^pdf/.test(f)) dosyalar.push('/assets/' + f)
      for (const f of readdirSync(cikti + '/brand')) if (/\.(webp|png)$/.test(f) && !/foto|inek-ikon/.test(f)) dosyalar.push('/brand/' + f)
      // Sayfa başlıklarının fotoğrafları (telefon boyu) ve fiyat kutusu fotoğrafları: internetsizken boş görünmesin
      for (const f of readdirSync(cikti + '/foto')) if (f.endsWith('-800.webp') || /^(basit|gorunum)-/.test(f)) dosyalar.push('/foto/' + f)
      if (existsSync(cikti + '/foto/tank')) for (const f of readdirSync(cikti + '/foto/tank')) if (f.endsWith('.webp')) dosyalar.push('/foto/tank/' + f)
      if (existsSync(cikti + '/foto/urun')) for (const f of readdirSync(cikti + '/foto/urun')) if (f.endsWith('.webp')) dosyalar.push('/foto/urun/' + f)
      const h = createHash('sha256')
      for (const d of dosyalar) h.update(d === '/' ? readFileSync(cikti + '/index.html') : readFileSync(cikti + d))
      const surum = h.digest('hex').slice(0, 12)
      const sablon = readFileSync('sw/sw.sablon.js', 'utf8')
      writeFileSync(cikti + '/sw.js', sablon.replace('__SURUM__', surum).replace('__DOSYALAR__', JSON.stringify(dosyalar)))
    },
  }
}

/**
 * Sürüm 5.35: açılış ekranı. İlk kare sayfanın içine gömülür (ayrı istek beklenmez) ve stil dosyası açılış ekranının
 * altına taşınır; yoksa tarayıcı stil inene kadar hiçbir şey çizmez.
 */
function acilisEkrani(): Plugin[] {
  return [
    {
      name: 'acilis-foto',
      transformIndexHtml: { order: 'pre', handler: (h) => h.replaceAll('__ACILIS_FOTO__', 'data:image/webp;base64,' + readFileSync('src/acilis/ilk-kare.webp').toString('base64')) },
    },
    {
      name: 'acilis-stil-sirasi',
      apply: 'build',
      transformIndexHtml: { order: 'post', handler(h) {
        const stiller = h.match(/<link rel="stylesheet"[^>]*>/g) ?? []
        if (!stiller.length || !h.includes('<div id="root">')) throw new Error('Açılış ekranı: stil dosyası veya #root bulunamadı')
        return stiller.reduce((x, s) => x.replace(s, ''), h).replace('<div id="root">', stiller.join('') + '<div id="root">')
      } },
    },
  ]
}

// https://vite.dev/config/
export default defineConfig({
  // Sorun bildiriminde görünen sürüm (5.7): yayınlanan kodun kısa numarası
  define: { __UYGULAMA_SURUM__: JSON.stringify((process.env.VERCEL_GIT_COMMIT_SHA ?? 'yerel').slice(0, 7)) },
  plugins: [ocrDosyalari(), react(), acilisEkrani(), servisCalisani()],
  // Sürüm 4.51: kütüphaneler ayrı parçalarda; uygulama güncellense de telefon bunları yeniden indirmez
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id)) return 'react'
          if (id.includes('@supabase')) return 'supabase'
          if (id.includes('lucide-react')) return 'ikon'
          return undefined
        },
      },
    },
  },
})
