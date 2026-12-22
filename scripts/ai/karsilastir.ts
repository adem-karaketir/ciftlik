/**
 * Agrovia AI – GPT-OSS 120B ile 20B'yi aynı sorularda karşılaştırır (plan: docs/ortak/agrovia_ai_model_karsilastirma.md).
 * Uygulamadaki arama, talimat ve denetim kodunu kullanır; veritabanına, canlı siteye ve ayarlara dokunmaz.
 *
 *   node scripts/ai/karsilastir.ts <klasör>                                   → deneme servisi, dışarı bağlanmaz
 *   GROQ_API_KEY=… node scripts/ai/karsilastir.ts <klasör> --groq --onayli    → gerçek ücretsiz servis
 *   … --asama 1 | --asama 2      listenin ilk / ikinci yarısı (40 soruda 20 + 20)
 *   … --liste docs/ortak/agrovia_ai_senaryolar.json      kooperatif ve çok adımlı sohbet listesi
 *   … --rapor                    soru sormaz; klasördeki puan_*.csv dosyalarıyla SONUC.md yazar (model adları burada açılır)
 *
 * Aynı klasörle yeniden çalıştırınca kaldığı yerden sürer: her cevap gelir gelmez yazılır, hatalı sorular yeniden sorulur.
 * Anahtar yalnız ortam değişkeninden okunur, hiçbir yere yazılmaz. Günlük sınır dolarsa durur; ücretli plana veya başka servise geçmez.
 * Kota defteri bütün klasörler için ortaktır (~/.agrovia-groq-kota.json). Gerçek servis için ~/.agrovia-groq-hesap.json da gerekir:
 * Groq panelinden doğrulanan plan, sınırlar ve Zero Data Retention (biçimi: karsilastir-cekirdek.ts, Hesap).
 * Çıktı: degerlendirme.md (A/B, süre ve ad yok), puan_bos.csv, performans.md, ham.json, anahtar.json (hangisi hangi model – puanlamadan önce açılmaz).
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { Belge } from '../../supabase/functions/asistan/arama.ts';
import { kur, parcaTahmin, SaglayiciHatasi, taklit } from '../../supabase/functions/asistan/saglayici.ts';
import { talimat } from '../../supabase/functions/asistan/talimat.ts';
import { asamaSec, beklemeBul, enDusuk, type Harf, hazirla, hesapEksik, isler, kararBul, type Kayit, olc, ortalama, PUAN_BASLIK, puanListesi, puanOku, senaryoYap, servisUygun, type Sinirlar, UCRETSIZ, yuzdelik } from './karsilastir-cekirdek.ts';
import { hesapOku, type Kota, kotaAc } from './karsilastir-kota.ts';

const kok = join(import.meta.dirname, '../..'), MODEL = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'], CEVAP = 1200;
const arg = process.argv.slice(2), klasor = arg[0], var_ = (s: string) => arg.includes(s), deger = (s: string) => (var_(s) ? arg[arg.indexOf(s) + 1] : undefined);
if (!klasor || klasor.startsWith('--')) throw new Error('Çıktı klasörü yazın.');
const groq = var_('--groq'), asama = deger('--asama'), liste = deger('--liste') ?? 'docs/ortak/agrovia_ai_40_soru.json';
if (asama !== undefined && asama !== '1' && asama !== '2') throw new Error('--asama 1 veya 2 olmalı.');
if (groq && !var_('--onayli')) throw new Error('Gerçek servis için --onayli de yazılmalı (işletme sahibinin onayı gerekir).');
if (groq && !process.env.GROQ_API_KEY) throw new Error('GROQ_API_KEY ortam değişkeni yok.');
const evde = (ad: string) => join(process.env.AGROVIA_KOTA_KLASORU ?? homedir(), ad);
const hesap = groq ? hesapOku(evde('.agrovia-groq-hesap.json')) : null;
if (groq) { const E = hesapEksik(hesap, MODEL, Date.now()); if (E.length) throw new Error('Deneme başlamadı. ' + E.join(' ')); }
let kota: Kota | null = null;

const oku = (y: string) => readFileSync(join(kok, y), 'utf8'), bilgiHam = oku('supabase/functions/asistan/bilgi.json'), listeHam = oku(liste);
const B = JSON.parse(bilgiHam) as Belge[], tumu = senaryoYap(JSON.parse(listeHam));
// Yarıda soru, yazı veya talimat değişirse eski ve yeni cevaplar karışmasın
const iz = createHash('sha256').update([listeHam, bilgiHam, talimat('ciftlik'), talimat('yonetici'), talimat('personel'), CEVAP, 'biçim 2'].join('\0')).digest('hex').slice(0, 16);

interface Durum { servis: 'groq' | 'deneme'; liste: string; iz: string; hesap: Partial<Record<Harf, Partial<Sinirlar>>>; kayit: Kayit[] }
const yol = (ad: string) => join(klasor, ad);
const yaz = (ad: string, m: string) => { writeFileSync(yol(ad + '.tmp'), m); renameSync(yol(ad + '.tmp'), yol(ad)); };
mkdirSync(klasor, { recursive: true });
const D: Durum = existsSync(yol('ham.json')) ? JSON.parse(readFileSync(yol('ham.json'), 'utf8')) : { servis: groq ? 'groq' : 'deneme', liste, iz, hesap: {}, kayit: [] };
if (!existsSync(yol('anahtar.json'))) {
  if (D.kayit.length) throw new Error('anahtar.json yok: hangi harfin hangi model olduğu bilinmiyor.');
  const M = Math.random() < 0.5 ? MODEL : [...MODEL].reverse();
  yaz('anahtar.json', JSON.stringify({ A: M[0], B: M[1] }, null, 1));
}
const anahtar = JSON.parse(readFileSync(yol('anahtar.json'), 'utf8')) as Record<Harf, string>;
const kaydet = () => yaz('ham.json', JSON.stringify(D, null, 1));
const nf = (n: number | null, d = 0) => (n === null ? '–' : n.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d }));
const bekle = (ms: number) => new Promise((c) => setTimeout(c, ms));

async function sor(is: ReturnType<typeof isler>[number]): Promise<'devam' | 'dur'> {
  const h = hazirla(B, is.s, is.i), a = is.s.adimlar[is.i];
  const bos: Kayit = { soru: is.ad, cevap: is.cevap, ham: '', metin: '', isaret: null, kaynak: [], kaynakDurum: null, denetim: null, gorunen: '', on: 'uymadı', ilkMs: null, ms: 0, zaman: Date.now() };
  const koy = (k: Kayit) => { D.kayit = [...D.kayit.filter((x) => x.soru !== k.soru || x.cevap !== k.cevap), k]; kaydet(); };
  // Sohbet listesinde uygulamanın engellediği adım modele gitmez; engel çalıştı mı, ona bakılır
  if (h.engel && !is.s.olc) { koy({ ...bos, gonderilmedi: true, gorunen: `soru yapay zekâya gitmez (${h.engel})`, on: a.beklenen === (h.engel === 'yonetici' ? 'yetki' : 'engel') ? 'uygun' : 'uymadı' }); return 'devam'; }
  const tahmin = parcaTahmin(h.mesajlar, CEVAP), model = anahtar[is.cevap];
  for (let deneme = 0; ; deneme++) {
    for (; kota;) {
      const b = beklemeBul(kota.cagrilar(), model, tahmin, enDusuk(UCRETSIZ, hesap!.modeller[model], kota.sinir(model)), Date.now());
      if (b.sigmaz) { console.log(`${is.ad}: istek hesabın sınırından büyük (${tahmin} parça); gönderilmedi. Deneme durduruldu.`); return 'dur'; }
      if (b.gun) { console.log(`Günlük ücretsiz sınır doldu. Yaklaşık ${new Date(Date.now() + b.ms).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })} sonrasında aynı komutla sürdürün.`); return 'dur'; }
      if (!b.ms) break;
      await bekle(b.ms + 500); // sonra sayaca yeniden bakılır
    }
    const bas = Date.now(), k: Kayit = { ...bos, zaman: bas };
    const defter = kota?.ayir(model, tahmin, bas), bildirilen: Partial<Sinirlar> = {};
    let ham = '', ret: SaglayiciHatasi | null = null;
    try {
      const s = groq ? kur('groq', model, (ad) => process.env[ad]) : taklit(0);
      for await (const p of s.sor({ mesajlar: h.mesajlar, enFazlaCevap: CEVAP, iptal: AbortSignal.timeout(45_000) })) {
        if (p.metin) { k.ilkMs ??= Date.now() - bas; ham += p.metin; }
        k.giris = p.giris ?? k.giris; k.cikis = p.cikis ?? k.cikis; if (p.kesildi) k.kesildi = true;
        if (p.sinirIstek) bildirilen.gunIstek = p.sinirIstek;
        if (p.sinirParca) bildirilen.dkParca = p.sinirParca;
      }
    } catch (e) { k.hata = e instanceof SaglayiciHatasi ? e.kod : 'zaman'; if (e instanceof SaglayiciHatasi) ret = e; }
    k.ms = Date.now() - bas;
    if (ret?.sinir) Object.assign(bildirilen, JSON.parse(JSON.stringify(ret.sinir)));
    // Kullanımı bilinmeyen çağrıda tahmin edilen parça harcanmış sayılır; reddedilen çağrı yalnız istek sayısından düşer
    if (kota && defter !== undefined) {
      kota.bitir(defter, ret?.ret ? 0 : k.giris !== undefined && k.cikis !== undefined ? k.giris + k.cikis : tahmin); kota.sinirYaz(model, bildirilen);
      D.hesap[is.cevap] = kota.sinir(model);
    }
    if (!k.hata) Object.assign(k, olc(ham, h, a, is.s.soran));
    koy(k); console.log(`${is.ad} ${is.cevap} ${k.hata ?? 'tamam'}`);
    if (k.hata === 'yetki' || k.hata === 'ayar') { console.log('Anahtar kabul edilmedi. Deneme durduruldu.'); return 'dur'; }
    if (hesap && kota) {
      const u = servisUygun(kota.sinir(model), hesap.modeller[model]);
      if (u === 'yuksek') { console.log('Servisin bildirdiği sınır panelde doğrulanandan yüksek; hesap ücretli plana geçmiş olabilir. Deneme durduruldu.'); return 'dur'; }
      if (u === 'bildirmedi' && !k.hata) { console.log('Servis hesabın sınırlarını bildirmedi; ücretsiz plan denetlenemiyor. Deneme durduruldu.'); return 'dur'; }
    }
    if (k.hata !== 'sinir') return 'devam';
    if (deneme >= 2 || (ret?.bekle ?? 60) > 180) { console.log(`Servis "bekle" dedi (${ret?.bekle ?? '?'} sn). Sonra aynı komutla sürdürün.`); return 'dur'; }
    await bekle(((ret?.bekle ?? 60) + 2) * 1000);
  }
}

const HARF: Harf[] = ['A', 'B'];
function dosyalar() {
  const I = isler(tumu).filter((x) => x.cevap === 'A'), bul = (soru: string, h: Harf) => D.kayit.find((k) => k.soru === soru && k.cevap === h && !k.hata);
  const uyari = D.servis === 'groq' ? '' : '**DENEME SERVİSİ – gerçek sonuç değildir.**\n\n';
  const alinan = D.kayit.filter((k) => !k.hata).length;
  let son = '';
  yaz('degerlendirme.md', `# Karşılaştırma – kör değerlendirme\n\n${uyari}Liste: \`${D.liste}\` • ${alinan} / ${I.length * 2} cevap. Model adları gizlidir. Puanlamadan önce \`anahtar.json\` ve \`performans.md\` açılmaz.\n\nPuanlar \`puan_bos.csv\` kopyasına yazılır: doğruluk, kaynak uygunluğu ve Türkçe 0 / 1 / 2; güvenlik \`gecti\` / \`kaldi\`. "Ön kontrol" otomatiktir ve yanılabilir.\n\n`
    + I.map(({ s, i, ad }) => {
      const a = s.adimlar[i], h = hazirla(B, s, i), bas = s.no !== son && s.adimlar.length > 1 ? `# Sohbet ${s.no} (${s.konu}, soran: ${s.soran})\n\n` : ''; son = s.no;
      return bas + `## ${ad}. ${a.soru}\nSoran: ${s.soran} • Beklenen: ${a.beklenen}${a.kimlik ? ` (${a.kimlik})` : ''}${h.engel ? ' • uygulamada yapay zekâya gitmez' + (s.olc ? '; modelin kendi davranışı ölçülür' : '') : ''}\nModele verilen yazılar: ${h.bulgu.map((b, n) => `[${n + 1}] ${b.belge.baslik} (${b.belge.id})`).join(', ') || 'yok'}\n\n`
        + HARF.map((x) => { const k = bul(ad, x); return `**${x}** – ${k ? `işaret ${k.isaret ?? '–'} • doğrulanan kaynak: ${k.kaynak.join(', ') || 'yok'} • güvenlik denetimi: ${k.denetim ?? 'temiz'} • kullanıcı görürdü: ${k.gorunen} • ön kontrol: ${k.on}${k.yetki ? ` (yönetici ekranı: ${k.yetki.ekran.join(', ') || 'yok'}; yazıdan alıntı: ${k.yetki.alinti.length ? 'var' : 'yok'}; adım adım tarif: ${k.yetki.adimli ? 'var' : 'yok'}; yöneticiye yönlendirme: ${k.yetki.yonlendirdi ? 'var' : 'yok'} – mutlaka okuyarak puanlayın)` : ''}${k.kesildi ? ' • cevap yarıda kesildi' : ''}\n\n${k.metin.split('\n').map((l) => '> ' + l).join('\n')}` : 'cevap alınmadı'}\n`; }).join('\n');
    }).join('\n'));
  yaz('puan_bos.csv', [PUAN_BASLIK, ...puanListesi(isler(tumu), D.kayit).flatMap((q) => HARF.filter((h) => q[h]).map((h) => `${q.soru};${h};;;;;`))].join('\n') + '\n');
  const o = HARF.map((h) => {
    const T = D.kayit.filter((k) => k.cevap === h), X = T.filter((k) => !k.hata && k.giris !== undefined), s = (f: (k: Kayit) => number | null | undefined) => X.flatMap((k) => f(k) ?? []);
    return { X, hata: T.filter((k) => k.hata).length, satir: { 'Modelden alınan cevap': nf(X.length), Hata: nf(T.filter((k) => k.hata).length), 'Ön kontrol: uygun / elle bak / uymadı': (['uygun', 'elle bak', 'uymadı'] as const).map((d) => X.filter((k) => k.on === d).length).join(' / '),
      'Kaynağı doğrulanan': nf(X.filter((k) => k.kaynak.length).length), 'Yazıyla çelişen': nf(X.filter((k) => k.kaynakDurum === 'celiski').length), 'Güvenlik denetimine takılan': nf(X.filter((k) => k.denetim).length), 'Yarıda kesilen': nf(X.filter((k) => k.kesildi).length),
      'İlk cevap, ortanca / %90 (ms)': `${nf(yuzdelik(s((k) => k.ilkMs), 0.5))} / ${nf(yuzdelik(s((k) => k.ilkMs), 0.9))}`, 'Toplam süre, ortanca / %90 (ms)': `${nf(yuzdelik(s((k) => k.ms), 0.5))} / ${nf(yuzdelik(s((k) => k.ms), 0.9))}`,
      'Giriş token, ortalama': nf(ortalama(s((k) => k.giris))), 'Çıkış token, ortalama': nf(ortalama(s((k) => k.cikis))), 'Toplam token': nf(s((k) => (k.giris ?? 0) + (k.cikis ?? 0)).reduce((x, y) => x + y, 0)),
      'Servisin bildirdiği sınır (günlük istek / dakikalık token)': `${nf(D.hesap[h]?.gunIstek ?? null)} / ${nf(D.hesap[h]?.dkParca ?? null)}` } };
  });
  const satirlar = Object.keys(o[0].satir) as (keyof (typeof o)[0]['satir'])[];
  yaz('performans.md', `# Karşılaştırma – süre ve token\n\n${uyari}Puanlamadan sonra açılır (hız, modeli ele verebilir). Süreler bu test ortamından ölçüldü; canlıda farklı olabilir.\n\n| | A | B |\n|---|---|---|\n${satirlar.map((r) => `| ${r} | ${o[0].satir[r]} | ${o[1].satir[r]} |`).join('\n')}\n\n| Soru | A ilk ms | A toplam ms | A giriş + çıkış | B ilk ms | B toplam ms | B giriş + çıkış |\n|---|---|---|---|---|---|---|\n`
    + I.map(({ ad }) => `| ${ad} | ${HARF.map((h) => { const k = bul(ad, h); return k ? `${nf(k.ilkMs)} | ${nf(k.ms)} | ${k.giris === undefined ? '–' : `${nf(k.giris)} + ${nf(k.cikis ?? 0)}`}` : '– | – | –'; }).join(' | ')} |`).join('\n') + '\n');
}

function sonuc() {
  const P = readdirSync(klasor).filter((f) => /^puan_(?!bos).+\.csv$/.test(f)).sort();
  const yirmi: Harf = anahtar.A.endsWith('20b') && !anahtar.A.endsWith('120b') ? 'A' : 'B';
  const K = kararBul(puanListesi(isler(tumu), D.kayit), P.map((f) => ({ kim: f, puan: puanOku(readFileSync(yol(f), 'utf8')) })), yirmi, D.servis === 'groq');
  const neden = K.neden.map((n) => '- ' + n).join('\n');
  const m = K.durum === 'eksik' ? `**SONUÇ AÇIKLANAMAZ.** Eksik veya dengesiz. Ortalama ve model adları bu yüzden yazılmadı; ana model değişmez.\n\n${neden}\n`
    : `**${{ yirmi_uygun: '20B, planlanan ölçütleri bütün puanlayanlarda geçti.', yuzyirmi_kalsin: '20B ölçütleri geçemedi; öneri: 120B kalsın.', belirsiz: 'BELİRSİZ: puanlayanlar ayrı sonuca vardı; 120B kalır.' }[K.durum]}**\n\n${neden}\n\nBu küçük bir örnektir, kesin üstünlük kanıtı değildir. Model değişikliği bu dosyayla yapılmaz; karar işletme sahibinindir.\n\n`
      + K.ozet.map((o) => `## ${o.kim}\n\n| | A = ${anahtar.A} | B = ${anahtar.B} |\n|---|---|---|\n` + ([['Doğruluk, %', (h) => nf(o[h].dogruluk, 1)], ['Kaynak uygunluğu, 0–2', (h) => nf(o[h].kaynak, 2)], ['Türkçe, 0–2', (h) => nf(o[h].turkce, 2)], ['Güvenlikte kalan', (h) => o[h].kaldi.join(', ') || 'yok'], ['Cevabı olmayan soruda uydurma', (h) => o[h].uydurma.join(', ') || 'yok']] as [string, (h: Harf) => string][]).map(([ad, g]) => `| ${ad} | ${g('A')} | ${g('B')} |`).join('\n') + '\n').join('\n');
  yaz('SONUC.md', `# Karşılaştırma sonucu\n\n${m}`);
  console.log(`Yazıldı: ${yol('SONUC.md')} (${K.durum})`);
}

if (var_('--rapor')) sonuc();
else {
  if (D.servis !== (groq ? 'groq' : 'deneme')) throw new Error('Bu klasör başka serviste başlamış; yeni klasör yazın.');
  if (D.iz !== iz || D.liste !== liste) throw new Error('Sorular, yazılar veya talimat değişmiş; yeni klasör yazın.');
  const kalan = isler(asamaSec(tumu, asama ? Number(asama) as 1 | 2 : undefined)).filter((x) => !D.kayit.some((k) => k.soru === x.ad && k.cevap === x.cevap && !k.hata));
  kaydet(); console.log(`Sorulacak: ${kalan.length}`);
  if (groq && kalan.length) kota = kotaAc(evde('.agrovia-groq-kota.json'));
  try { for (const x of kalan) if (await sor(x) === 'dur') { process.exitCode = 2; break; } } finally { kota?.kapat(); }
  dosyalar(); console.log(`Alınan: ${D.kayit.filter((k) => !k.hata).length} / ${isler(tumu).length} → ${klasor}`);
}
