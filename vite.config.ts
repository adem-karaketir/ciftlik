import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs'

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

// https://vite.dev/config/
export default defineConfig({
  plugins: [ocrDosyalari(), react()],
})
