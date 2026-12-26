// Geliştirme prompt'unun yalnız istenen bölümünü yazar; 875 bin karakterlik belgenin tamamını okumaya gerek kalmaz.
// Kullanım: node scripts/prompt/bolum.mjs                 başlık listesi
//           node scripts/prompt/bolum.mjs 7.1 39.2        bölümler (alt başlıklarıyla)
//           node scripts/prompt/bolum.mjs --ara "geri tuşu"  geçen bölümler ve satır sayıları
import { readFileSync } from 'node:fs';

const metin = readFileSync(new URL('../../docs/prompt/Agrovia_Gelistirme_Promptu.md', import.meta.url), 'utf8');
const satirlar = metin.split('\n');
const basliklar = satirlar.flatMap((s, i) => {
  const m = /^(#{1,6}) (.+)$/.exec(s);
  return m ? [{ i, duzey: m[1].length, ad: m[2].trim() }] : [];
});
const sonu = (b) => basliklar.find((x) => x.i > b.i && x.duzey <= b.duzey)?.i ?? satirlar.length;
// Tabloların hizalama boşlukları okuyana bilgi vermez.
const sade = (s) => (s.startsWith('|') ? s.replace(/ {2,}/g, ' ').replace(/-{4,}/g, '---') : s);
const boy = (n) => `${Math.max(1, Math.round(n / 1000))} bin karakter`;

const args = process.argv.slice(2);
if (!args.length) {
  for (const b of basliklar.filter((x) => x.duzey <= 2)) {
    console.log(`${b.duzey === 2 ? '  ' : ''}${b.ad} (${boy(satirlar.slice(b.i, sonu(b)).join('\n').length)})`);
  }
} else if (args[0] === '--ara') {
  const aranan = args.slice(1).join(' ').toLocaleLowerCase('tr');
  if (!aranan) { console.error('Aranacak sözcüğü yazın'); process.exit(1); }
  const sayac = new Map();
  let simdiki = '(başlıktan önce)';
  satirlar.forEach((s, i) => {
    const b = basliklar.find((x) => x.i === i && x.duzey <= 2);
    if (b) simdiki = b.ad;
    if (s.toLocaleLowerCase('tr').includes(aranan)) sayac.set(simdiki, (sayac.get(simdiki) ?? 0) + 1);
  });
  if (!sayac.size) console.log('Bulunamadı');
  for (const [ad, n] of [...sayac].sort((a, b) => b[1] - a[1])) console.log(`${n} satır: ${ad}`);
} else {
  for (const no of args) {
    const b = basliklar.find((x) => x.ad === no || x.ad.startsWith(`${no} `) || x.ad.startsWith(`${no}. `));
    if (!b) { console.error(`Bölüm yok: ${no}`); process.exitCode = 1; continue; }
    console.log(satirlar.slice(b.i, sonu(b)).map(sade).join('\n'));
  }
}
