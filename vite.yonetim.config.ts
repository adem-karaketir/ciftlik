import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { copyFileSync, mkdirSync } from 'node:fs'

/** Agrovia Yönetim sitesi (Sürüm 5.11): uygulamayla aynı kaynak, ayrı çıktı (yonetim/dist). Uygulamanın derlemesini değiştirmez. */
function marka(): Plugin {
  const D = ['brand/agrovia-amblem.webp', 'brand/agrovia-logo.webp', 'foto/giris-800.webp', 'foto/giris-1280.webp']
  return {
    name: 'yonetim-marka',
    buildStart() {
      for (const k of ['brand', 'foto']) mkdirSync('yonetim/public/' + k, { recursive: true })
      for (const d of D) copyFileSync('public/' + d, 'yonetim/public/' + d)
    },
  }
}

export default defineConfig({
  root: 'yonetim',
  envDir: '..',
  cacheDir: '../node_modules/.vite-yonetim', // uygulamanın geliştirme sunucusuyla aynı anda çalışabilsin
  define: { __UYGULAMA_SURUM__: JSON.stringify((process.env.VERCEL_GIT_COMMIT_SHA ?? 'yerel').slice(0, 7)), __YONETIM_SITESI__: 'true' },
  plugins: [marka(), react()],
  server: { fs: { allow: ['..'] } },
  build: { outDir: 'dist', emptyOutDir: true },
})
