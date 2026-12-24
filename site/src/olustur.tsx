/**
 * Tanıtım sitesini derler: her sayfa düz HTML olur (Bölüm 42.2). Çalıştırma (depo kökünden): npm run site:build
 * Çıktı: site/dist (Vercel'deki ikinci projenin yayın klasörü). İç bağlantılardan biri kırıksa derleme durur.
 */
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { buildSync } from 'esbuild';
import { renderToStaticMarkup } from 'react-dom/server';
import { Kabuk, sayfalar } from './sayfalar';
import { VARLIK } from './duzen';
import { SITE } from './ayar';

const KOK = process.cwd();
const SITE_KLASOR = join(KOK, 'site');
const CIKTI = join(SITE_KLASOR, 'dist');

rmSync(CIKTI, { recursive: true, force: true });
mkdirSync(CIKTI, { recursive: true });

// 1) Sabit dosyalar: sitenin kendi görselleri + uygulamayla ortak marka dosyaları (tek kaynak)
cpSync(join(SITE_KLASOR, 'public'), CIKTI, { recursive: true });
mkdirSync(join(CIKTI, 'brand'), { recursive: true });
for (const f of ['agrovia-amblem.webp', 'agrovia-logo.webp', 'icon-48.png', 'icon-180.png', 'icon-192.png', 'icon-512.png'])
  cpSync(join(KOK, 'public/brand', f), join(CIKTI, 'brand', f));

// 2) Stil ve betik: içerik özetli adla (uzun süre önbelleğe alınabilsin)
const ozet = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 10);
const css = readFileSync(join(SITE_KLASOR, 'src/stil.css'), 'utf8');
const js = readFileSync(join(SITE_KLASOR, 'src/site.js'), 'utf8');
VARLIK.css = `/varlik/stil.${ozet(css)}.css`;
VARLIK.js = `/varlik/site.${ozet(js)}.js`;
mkdirSync(join(CIKTI, 'varlik'), { recursive: true });
// Ana sayfanın kendi stili ve betiği (Sürüm 5.15): küçültülür, betikler tek dosyada birleşir
for (const [ad, giris, uzanti] of [['anaCss', 'stil.css', 'css'], ['anaJs', 'sayfa.js', 'js'], ['anaIlk', 'ilk.js', 'js']] as const) {
  const metin = buildSync({ entryPoints: [join(SITE_KLASOR, 'src/ana', giris)], bundle: true, minify: true, write: false, format: 'esm', target: ['es2020', 'safari15'], external: ['/ana/*'], logLevel: 'warning' }).outputFiles[0].text;
  VARLIK[ad] = `/varlik/${giris === 'ilk.js' ? 'ilk' : 'ana'}.${ozet(metin)}.${uzanti}`;
  writeFileSync(join(CIKTI, VARLIK[ad]), metin);
}
writeFileSync(join(CIKTI, VARLIK.css), css);
writeFileSync(join(CIKTI, VARLIK.js), js);

// 3) Sayfalar
const L = sayfalar();
const yollar = new Set<string>();
for (const s of L) {
  if (yollar.has(s.b.yol)) throw new Error('Aynı adres iki kez: ' + s.b.yol);
  yollar.add(s.b.yol);
  if (s.b.aciklama.length > 160) throw new Error(`Açıklama çok uzun (${s.b.aciklama.length}): ${s.b.yol}`);
  const html = '<!doctype html>' + renderToStaticMarkup(<Kabuk b={s.b}>{s.govde}</Kabuk>);
  const dosya = s.b.yol === '/' ? 'index.html' : s.b.yol.slice(1) + '.html';
  mkdirSync(dirname(join(CIKTI, dosya)), { recursive: true });
  writeFileSync(join(CIKTI, dosya), html);
}

// 4) Arama motorları
const bugun = new Date().toISOString().slice(0, 10);
const dizin = L.filter((s) => !s.b.noindex);
writeFileSync(join(CIKTI, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${dizin
  .map((s) => `  <url><loc>${SITE}${s.b.yol === '/' ? '/' : s.b.yol}</loc><lastmod>${bugun}</lastmod></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(join(CIKTI, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);

// 5) İç bağlantı denetimi: her href/src gerçekten var olan bir dosyaya gitmeli
const tumDosyalar = (k: string): string[] => readdirSync(k).flatMap((f) => (statSync(join(k, f)).isDirectory() ? tumDosyalar(join(k, f)) : [join(k, f)]));
const htmller = tumDosyalar(CIKTI).filter((f) => f.endsWith('.html'));
const kirik: string[] = [];
for (const f of htmller) {
  const h = readFileSync(f, 'utf8');
  const idler = new Set([...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const m of h.matchAll(/(?:href|src)="(\/[^"#?]*)?(?:\?[^"#]*)?(#[^"]*)?"/g)) {
    const yol = m[1], capa = m[2];
    if (!yol) { if (capa && capa.length > 1 && !idler.has(capa.slice(1))) kirik.push(`${f}: ${capa}`); continue; }
    const p = decodeURIComponent(yol);
    const var_ = existsSync(join(CIKTI, p)) && statSync(join(CIKTI, p)).isFile() || existsSync(join(CIKTI, p + '.html')) || (p === '/' && existsSync(join(CIKTI, 'index.html')));
    if (!var_) kirik.push(`${f.replace(CIKTI, '')}: ${yol}`);
    if (capa && var_ && capa.length > 1) {
      const hedef = p === '/' ? join(CIKTI, 'index.html') : join(CIKTI, p + '.html');
      if (existsSync(hedef) && !readFileSync(hedef, 'utf8').includes(`id="${capa.slice(1)}"`)) kirik.push(`${f.replace(CIKTI, '')}: ${yol}${capa}`);
    }
  }
  for (const m of h.matchAll(/srcSet="([^"]+)"|srcset="([^"]+)"/g)) for (const parca of (m[1] ?? m[2]).split(',')) {
    const u = parca.trim().split(/\s+/)[0];
    if (u.startsWith('/') && !existsSync(join(CIKTI, u))) kirik.push(`${f.replace(CIKTI, '')}: ${u}`);
  }
}
if (kirik.length) { console.error('Kırık bağlantılar:\n' + kirik.join('\n')); process.exit(1); }

const boyut = tumDosyalar(CIKTI).reduce((t, f) => t + statSync(f).size, 0);
console.log(`Site hazır: ${L.length} sayfa, ${tumDosyalar(CIKTI).length} dosya, ${(boyut / 1024).toFixed(0)} KB → site/dist`);
