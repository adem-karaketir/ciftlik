// Yönetim ayrı sitededir (Sürüm 5.12): /yonetim/... yolları 5499'daki yönetim sitesine, gerisi 5299'daki uygulamaya gider.
// 5499: VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite -c vite.yonetim.config.ts --port 5499 --strictPort
const Y={'':'/','/giris':'/giris','/ozet':'/sayilar','/isletmeler':'/hesaplar','/kooperatifler':'/hesaplar/kooperatifler','/sorunlar':'/destek','/duyurular':'/duyurular','/ayarlar':'/ayarlar','/asistan':'/yapay-zeka'};
module.exports=(yol,kapi=5299)=>{if(!yol.startsWith('/yonetim'))return `http://localhost:${kapi}${yol}`;const y=Y[yol.slice(8)];if(!y)throw new Error('yönetim yolu yok: '+yol);return 'http://localhost:5499'+y};
