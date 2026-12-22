/**
 * Agrovia AI – GPT-OSS 120B ile 20B'yi aynı sorularda karşılaştırır (plan: docs/ortak/agrovia_ai_model_karsilastirma.md).
 * Uygulamadaki arama, talimat ve denetim kodunu kullanır; veritabanına, canlı siteye ve ayarlara dokunmaz.
 *
 *   node scripts/ai/karsilastir.ts <klasör>                                   → deneme servisi, dışarı bağlanmaz
 *   GROQ_API_KEY=… node scripts/ai/karsilastir.ts <klasör> --groq --onayli    → gerçek ücretsiz servis
 *   … --asama 1 | --asama 2      listenin ilk / ikinci yarısı (40 soruda 20 + 20)
 *   … --liste docs/ortak/agrovia_ai_senaryolar.json      kooperatif ve çok adımlı sohbet listesi
 *   … --rapor                    soru sormaz; klasördeki puan_*.csv + puan_*.json dosyalarıyla SONUC.md yazar (model adları yalnız sonuç açıklanabilirse açılır)
 *   node scripts/ai/karsilastir.ts --bol <puan.csv> <klasör 1> <klasör 2>     → iki listenin puanı tek dosyadaysa ayırır
 *   GROQ_API_KEY=… node scripts/ai/karsilastir.ts --anahtar-izi               → anahtarın parmak izi (hesap dosyası için; istek göndermez)
 *
 * Aynı klasörle yeniden çalıştırınca kaldığı yerden sürer: her cevap gelir gelmez yazılır, hatalı sorular yeniden sorulur.
 * Anahtar yalnız ortam değişkeninden okunur, hiçbir yere yazılmaz. Günlük sınır dolarsa durur; ücretli plana veya başka servise geçmez.
 * Kota defteri bütün klasörler için ortaktır (~/.agrovia-groq-kota.json). Gerçek servis için ~/.agrovia-groq-hesap.json da gerekir:
 * Groq panelinden doğrulanan plan, sınırlar ve Zero Data Retention (biçimi: karsilastir-cekirdek.ts, Hesap).
 * Çıktı: puanlayana verilecek her şey kor/ klasöründedir (degerlendirme.md, puan_bos.csv, manifest.json, puanlayan_ornek.json; model adı ve süre yok).
 * Üst klasörde kalanlar puanlayana verilmez: ham.json, anahtar.json (hangisi hangi model); performans.md ancak sonuç açıklanınca yazılır.
 */
import { calistir } from './karsilastir-komut.ts';

const durdur = new AbortController();
// İlk Ctrl+C düzgün durdurur (süren istek kesilir, kota ve cevaplar yazılır); ikincisi programı hemen kapatır
process.once('SIGINT', () => { console.log('Durduruluyor…'); durdur.abort(); });

try {
  process.exitCode = await calistir(process.argv.slice(2), { env: process.env, simdi: Date.now, iptal: durdur.signal,
    bekle: (ms) => new Promise<void>((c) => { const t = setTimeout(c, ms); durdur.signal.addEventListener('abort', () => { clearTimeout(t); c(); }, { once: true }); }), yaz: (m) => console.log(m) });
} catch (e) { console.error(e instanceof Error ? e.message : 'Beklenmeyen hata'); process.exitCode = 1; }
