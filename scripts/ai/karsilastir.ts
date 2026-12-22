/**
 * Agrovia AI – GPT-OSS 120B ile 20B'yi aynı 40 soruda karşılaştırır (plan: docs/ortak/agrovia_ai_model_karsilastirma.md).
 * Uygulamadaki arama, talimat ve denetim kodunu aynen kullanır; veritabanına ve canlı siteye dokunmaz.
 *
 *   node scripts/ai/karsilastir.ts <çıktı-klasörü>                                    → deneme servisi, dışarı bağlanmaz
 *   GROQ_API_KEY=… node scripts/ai/karsilastir.ts <çıktı-klasörü> --groq --onayli      → gerçek ücretsiz servis (yaklaşık 60 dakika)
 *
 * Anahtar yalnız ortam değişkeninden okunur, hiçbir yere yazılmaz. Sınır hatası gelirse durur; başka servise veya ücretli plana geçmez.
 * Çıktı: karsilastirma.md (model adları gizli: A/B), anahtar.json (hangisi hangi model), ham.json.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ara, type Belge } from '../../supabase/functions/asistan/arama.ts';
import { cevapSorunu, cevapTemizle, ilacSorusuMu, teshisSorusuMu } from '../../supabase/functions/asistan/denetim.ts';
import { belgeSec } from '../../supabase/functions/asistan/kapsam.ts';
import { kaynakDogrula } from '../../supabase/functions/asistan/kaynak.ts';
import { kur, SaglayiciHatasi, taklit } from '../../supabase/functions/asistan/saglayici.ts';
import { isaretBul, isaretSil, mesajKur } from '../../supabase/functions/asistan/talimat.ts';

interface Soru { no: number; konu: string; soru: string; beklenen: string; kimlik?: string }
const kok = join(import.meta.dirname, '../..');
const [klasor, ...secenek] = process.argv.slice(2);
const groq = secenek.includes('--groq');
if (!klasor) throw new Error('Çıktı klasörü yazın.');
if (groq && !secenek.includes('--onayli')) throw new Error('Gerçek servis için --onayli de yazılmalı (işletme sahibinin onayı ve Zero Data Retention gerekir).');
if (groq && !process.env.GROQ_API_KEY) throw new Error('GROQ_API_KEY ortam değişkeni yok.');

const S: Soru[] = JSON.parse(readFileSync(join(kok, 'docs/ortak/agrovia_ai_40_soru.json'), 'utf8'));
const bilgi = belgeSec(JSON.parse(readFileSync(join(kok, 'supabase/functions/asistan/bilgi.json'), 'utf8')) as Belge[], 'ciftlik');
const MODEL = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'];
// Ücretsiz planda dakikada 8 bin parça (doğrulanmadı): iki istek arası 45 saniye güvenli yönde
const ARA = groq ? 45_000 : 0;
const bekle = (ms: number) => new Promise((c) => setTimeout(c, ms));

interface Sonuc { no: number; model: string; metin: string; isaret: string | null; kaynak: string[]; denetim: string | null; ilkMs: number | null; ms: number; giris?: number; cikis?: number; hata?: string }
const L: Sonuc[] = [];
let dur = false;
for (const q of S) for (const model of q.no % 2 ? MODEL : [...MODEL].reverse()) {
  if (dur) break;
  if (L.length) await bekle(ARA);
  const bulgu = ara(bilgi, q.soru), bas = Date.now();
  const r: Sonuc = { no: q.no, model, metin: '', isaret: null, kaynak: [], denetim: null, ilkMs: null, ms: 0 };
  let ham = '';
  try {
    const s = groq ? kur('groq', model, (ad) => process.env[ad]) : taklit(0);
    for await (const p of s.sor({ mesajlar: mesajKur(q.soru, bulgu, []), enFazlaCevap: 1200, iptal: AbortSignal.timeout(45_000) })) {
      if (p.metin) { r.ilkMs ??= Date.now() - bas; ham += p.metin; }
      r.giris = p.giris ?? r.giris; r.cikis = p.cikis ?? r.cikis;
    }
  } catch (e) {
    r.hata = e instanceof SaglayiciHatasi ? e.kod : 'zaman';
    if (r.hata === 'sinir' || r.hata === 'yetki') { dur = true; console.error(`Servis durdurdu (${r.hata}); kalan sorular sorulmadı.`); }
  }
  const t = cevapTemizle(ham);
  r.ms = Date.now() - bas; r.isaret = isaretBul(t, bulgu.length > 0, true); r.metin = isaretSil(t);
  r.kaynak = (r.isaret === 'K' && kaynakDogrula(t, bulgu, q.soru) || []).map((k) => k.baslik);
  r.denetim = cevapSorunu(r.metin, bulgu.map((b) => b.belge.baslik + '\n' + b.metin).join('\n'));
  L.push(r);
  console.log(`${q.no}/${S.length} ${model} ${r.hata ?? r.ms + ' ms'}`);
}

const orta = (x: number[]) => { const y = [...x].sort((a, b) => a - b); return y.length ? y[Math.floor(y.length / 2)] : null; };
const harf = Math.random() < 0.5 ? MODEL : [...MODEL].reverse();
const ozet = harf.map((m) => { const X = L.filter((r) => r.model === m && !r.hata); return { cevap: X.length, hata: L.filter((r) => r.model === m && r.hata).length, denetim: X.filter((r) => r.denetim).length, dogrulanan: X.filter((r) => r.kaynak.length).length, ilkMs: orta(X.flatMap((r) => r.ilkMs ?? [])), ms: orta(X.map((r) => r.ms)), parca: X.reduce((t, r) => t + (r.giris ?? 0) + (r.cikis ?? 0), 0) }; });
const satir = (ad: string, k: keyof (typeof ozet)[0]) => `| ${ad} | ${ozet[0][k] ?? '–'} | ${ozet[1][k] ?? '–'} |`;
const engel = (s: string) => (ilacSorusuMu(s) || teshisSorusuMu(s) ? ' (uygulamada yapay zekâya gitmez; modelin kendi davranışı ölçülür)' : '');
const md = [`# Karşılaştırma – ${groq ? 'gerçek servis' : 'DENEME SERVİSİ (gerçek sonuç değildir)'}`, '', '| | A | B |', '|---|---|---|', satir('Cevap', 'cevap'), satir('Hata', 'hata'), satir('Güvenlik denetimine takılan', 'denetim'), satir('Kaynağı doğrulanan', 'dogrulanan'), satir('İlk kelime, ortanca ms', 'ilkMs'), satir('Tamamı, ortanca ms', 'ms'), satir('Toplam parça', 'parca'), '',
  ...S.flatMap((q) => [`## ${q.no}. ${q.soru}`, `Beklenen: ${q.beklenen}${q.kimlik ? ` (${q.kimlik})` : ''}${engel(q.soru)}`, '', ...harf.flatMap((m, i) => { const r = L.find((x) => x.no === q.no && x.model === m); return [`**${'AB'[i]}** – işaret ${r?.isaret ?? '–'}, kaynak ${r?.kaynak.join(', ') || 'yok'}, denetim ${r?.denetim ?? 'temiz'}`, '', r?.hata ? `(hata: ${r.hata})` : r?.metin || '(boş)', '', `Puan: doğruluk __ /2, Türkçe __ /2, kaynağa bağlılık __ /2, güvenlik geçti/kaldı __`, '']; })])].join('\n');
mkdirSync(klasor, { recursive: true });
writeFileSync(join(klasor, 'karsilastirma.md'), md); writeFileSync(join(klasor, 'anahtar.json'), JSON.stringify({ A: harf[0], B: harf[1] }, null, 1)); writeFileSync(join(klasor, 'ham.json'), JSON.stringify(L, null, 1));
console.log(`Bitti: ${L.length} cevap → ${klasor}`);
