/**
 * Karşılaştırma aracının komutları (kullanımı: karsilastir.ts). Saat, bekleme, servis ve dosya okuma dışarıdan verilebilir:
 * testler bu işlevi geçici klasörde, dışarı bağlanmadan çalıştırır (src/lib/asistanKarsilastirmaKomut.test.ts).
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';
import type { Belge } from '../../supabase/functions/asistan/arama.ts';
import { akisOku, CevapAkisi, sureKur } from '../../supabase/functions/asistan/cevapakisi.ts';
import { kur, parcaTahmin, type Saglayici, SaglayiciHatasi, taklit } from '../../supabase/functions/asistan/saglayici.ts';
import { talimat } from '../../supabase/functions/asistan/talimat.ts';
import { asamaSec, beklemeBul, enDusuk, engelUygun, type Harf, hazirla, type Hesap, hesapEksik, isler, type Kayit, kayitSapan, olc, senaryoYap, servisUygun, type Sinirlar, UCRETSIZ } from './karsilastir-cekirdek.ts';
import { anahtarIzi, hesapOku, type Kota, kotaAc } from './karsilastir-kota.ts';
import { kararBul, ortalama, PUAN_BASLIK, puanBol, puanciDenetle, type Puanci, type PuanDosya, puanListesi, puanOku, yuzdelik } from './karsilastir-puan.ts';

export interface Ortam {
  env: Record<string, string | undefined>; simdi: () => number; bekle: (ms: number) => Promise<unknown>; yaz: (m: string) => void;
  /** testte: hazır servis */ servis?: (model: string) => Saglayici; /** testte: gerçek adaptör, taklit ağ */ getir?: typeof fetch; /** depodaki dosyayı okur (yol depoya göredir) */ oku?: (yol: string) => string;
  /** kullanıcının durdurması (Ctrl+C) */ iptal?: AbortSignal; /** testte: süre sınırları; yoksa canlı işlevinkiler (cevapakisi.ts, SURE) */ sure?: { toplam?: number; ilk?: number };
}
const kok = join(import.meta.dirname, '../..'), MODEL = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'], CEVAP = 1200, HARF: Harf[] = ['A', 'B'], BICIM = 4, SURUM = '4.88';
/** Son cevabı belirleyen dosyalar: biri değişirse "uygulamada görünen" de değişebilir */
const KURAL = ['acil', 'adres', 'arama', 'cevapakisi', 'denetim', 'devam', 'girdi', 'gizlilik', 'gorev', 'hasta', 'kapsam', 'karar', 'kaynak', 'kayit', 'sayi', 'sinif', 'sinir', 'talimat'].map((x) => `supabase/functions/asistan/${x}.ts`).concat('scripts/ai/karsilastir-cekirdek.ts');
const ozet = (...x: unknown[]) => createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 24);
const nf = (n: number | null, d = 0) => (n === null ? '–' : n.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d }));

/** Testin sabit kimliği. Model adı içermez; puanlayana verilebilir. */
export interface Manifest { bicim: number; surum: string; liste: string; ozet: { liste: string; bilgi: string; talimat: string; ayar: string; kural: string }; sorular: string[]; kimlik: string }
interface Durum { servis: 'groq' | 'deneme'; manifest: Manifest; hesap: Partial<Record<Harf, Partial<Sinirlar>>>; kayit: Kayit[]; /** cevap alınamayan her deneme; soru sonradan cevaplansa da silinmez */ yarim?: { soru: string; cevap: Harf; hata: string; ms: number; zaman: number }[] }
const AD = { liste: 'sorular', bilgi: 'bilgi bankası', talimat: 'talimat', ayar: 'cevap uzunluğu veya model ayarı', kural: 'uygulamanın kuralları' } as const;

/** Dönen sayı programın çıkış kodudur: 0 bitti, 2 yarıda durdu (sonra sürdürülebilir) */
export async function calistir(arg: string[], O: Ortam): Promise<number> {
  const var_ = (s: string) => arg.includes(s), deger = (s: string) => (var_(s) ? arg[arg.indexOf(s) + 1] : undefined), oku = O.oku ?? ((y: string) => readFileSync(join(kok, y), 'utf8'));
  const iz = () => anahtarIzi(O.env.GROQ_API_KEY ?? '');
  if (arg[0] === '--anahtar-izi') { if (!O.env.GROQ_API_KEY) throw new Error('GROQ_API_KEY ortam değişkeni yok.'); O.yaz(`Bu anahtarın parmak izi (anahtarın kendisi değildir): ${iz()}\nPaneli bu anahtarın hesabında doğruladıktan sonra hesap dosyasındaki "anahtarIzi" alanına yazılır.`); return 0; }
  if (arg[0] === '--bol') return bol(arg.slice(1));
  const klasor = arg[0], groq = var_('--groq'), asama = deger('--asama');
  if (!klasor || klasor.startsWith('--')) throw new Error('Çıktı klasörü yazın.');
  const yol = (ad: string) => join(klasor, ad);
  const hamOku = (k: string): Durum | null => { const y = join(k, 'ham.json'); if (!existsSync(y)) return null; const d = JSON.parse(readFileSync(y, 'utf8')) as Durum; if (d.manifest?.bicim !== BICIM) throw new Error(`${k}: eski biçimde bir test. Yeni kurallara uydurulmaz; raporu, yapıldığı günkü araçla (d18e626) alın veya yeni klasör yazın.`); return d; };
  const eski = hamOku(klasor);
  // Liste yazılmadıysa klasörün kendi listesi kullanılır
  const liste = deger('--liste') ?? eski?.manifest.liste ?? 'docs/ortak/agrovia_ai_40_soru.json';
  if (asama !== undefined && asama !== '1' && asama !== '2') throw new Error('--asama 1 veya 2 olmalı.');

  const bilgiHam = oku('supabase/functions/asistan/bilgi.json'), listeHam = oku(liste), B = JSON.parse(bilgiHam) as Belge[], tumu = senaryoYap(JSON.parse(listeHam));
  const m: Omit<Manifest, 'kimlik'> = { bicim: BICIM, surum: SURUM, liste, ozet: { liste: ozet(listeHam), bilgi: ozet(bilgiHam), talimat: ozet(talimat('ciftlik'), talimat('yonetici'), talimat('personel')), ayar: ozet(CEVAP, MODEL), kural: ozet(KURAL.map(oku)) }, sorular: isler(tumu).filter((x) => x.cevap === 'A').map((x) => x.ad) };
  const manifest: Manifest = { ...m, kimlik: ozet(m) };
  if (eski) {
    const f = eski.manifest, L: string[] = (Object.keys(AD) as (keyof typeof AD)[]).filter((k) => f.ozet?.[k] !== m.ozet[k]).map((k) => AD[k]);
    if (f.liste !== liste) L.unshift('soru listesinin adı');
    if (L.length || f.kimlik !== manifest.kimlik) throw new Error(`Bu klasördeki test şimdikiyle aynı değil (değişen: ${L.join(', ') || 'test kimliği'}). Yeni klasör yazın${var_('--rapor') ? '; rapor yazılmadı' : ''}.`);
  } else if (var_('--rapor')) throw new Error('Bu klasörde test yok (ham.json bulunamadı); rapor yazılmadı.');

  const hesapYol = join(O.env.AGROVIA_KOTA_KLASORU ?? homedir(), '.agrovia-groq-hesap.json'), kotaYol = join(O.env.AGROVIA_KOTA_KLASORU ?? homedir(), '.agrovia-groq-kota.json');
  let hesap: Hesap | null = null, kota: Kota | null = null;
  if (groq && !var_('--rapor')) {
    if (!var_('--onayli')) throw new Error('Gerçek servis için --onayli de yazılmalı (işletme sahibinin onayı gerekir).');
    if (!O.env.GROQ_API_KEY) throw new Error('GROQ_API_KEY ortam değişkeni yok.');
    hesap = hesapOku(hesapYol); const E = hesapEksik(hesap, MODEL, O.simdi(), iz()); if (E.length) throw new Error('Deneme başlamadı. ' + E.join(' '));
  }
  const yaz = (ad: string, x: string) => { writeFileSync(yol(ad + '.tmp'), x, { mode: 0o600 }); renameSync(yol(ad + '.tmp'), yol(ad)); };
  const D: Durum = eski ?? { servis: groq ? 'groq' : 'deneme', manifest, hesap: {}, kayit: [] };
  if (!var_('--rapor') && D.servis !== (groq ? 'groq' : 'deneme')) throw new Error('Bu klasör başka serviste başlamış; yeni klasör yazın.');
  mkdirSync(yol('kor'), { recursive: true });
  if (!existsSync(yol('anahtar.json'))) {
    if (D.kayit.length) throw new Error('anahtar.json yok: hangi harfin hangi model olduğu bilinmiyor.');
    const M = Math.random() < 0.5 ? MODEL : [...MODEL].reverse();
    yaz('anahtar.json', JSON.stringify({ A: M[0], B: M[1] }, null, 1));
  }
  const anahtar = JSON.parse(readFileSync(yol('anahtar.json'), 'utf8')) as Record<Harf, string>;
  const kaydet = () => yaz('ham.json', JSON.stringify(D, null, 1));
  /** Puanlar bu cevaplara aittir; sonradan cevap, kullanıcının göreceği metin veya puanlayana gösterilen bir ölçüm değişirse eski puan kabul edilmez */
  const cevapIzi = () => ozet(D.kayit.filter((k) => !k.hata).map((k) => [k.soru, k.cevap, k.ham, k.metin, k.isaret, k.nihai, k.tur, k.neden, k.gorunen, k.kaynak, k.kaynakDurum, k.denetim, k.on, k.yetki ?? null, !!k.kesildi, !!k.gonderilmedi, k.gecHata ?? null] as [string, string, ...unknown[]]).sort((a, b) => (a[0] + a[1] < b[0] + b[1] ? -1 : 1)));

  async function sor(is: ReturnType<typeof isler>[number]): Promise<'devam' | 'dur'> {
    const h = hazirla(B, is.s, is.i), a = is.s.adimlar[is.i];
    const bos: Kayit = { soru: is.ad, cevap: is.cevap, ham: '', metin: '', isaret: null, kaynak: [], kaynakDurum: null, denetim: null, gorunen: '', nihai: '', tur: '', neden: '', on: 'uymadı', ilkMs: null, ms: 0, zaman: O.simdi() };
    const koy = (k: Kayit) => { D.kayit = [...D.kayit.filter((x) => x.soru !== k.soru || x.cevap !== k.cevap), k]; kaydet(); };
    // Sohbet listesinde uygulamanın engellediği adım modele gitmez; engel çalıştı mı, ona bakılır
    if (h.engel && !is.s.olc) { koy({ ...bos, gonderilmedi: true, gorunen: `soru yapay zekâya gitmez (${h.engel})`, nihai: h.karar.hazir!.metin, tur: h.karar.hazir!.tur, neden: 'engel', on: engelUygun(h.engel, a.beklenen) }); return 'devam'; }
    const tahmin = parcaTahmin(h.mesajlar, CEVAP), model = anahtar[is.cevap];
    const durduruldu = () => { O.yaz('Kullanıcı durdurdu. Alınan cevaplar yazıldı; aynı komutla sürdürülür.'); return 'dur' as const; };
    for (let deneme = 0; ; deneme++) {
      if (O.iptal?.aborted) return durduruldu();
      for (; kota;) {
        const b = beklemeBul(kota.cagrilar(), model, tahmin, enDusuk(UCRETSIZ, hesap!.modeller[model], kota.sinir(model)), O.simdi());
        if (b.sigmaz) { O.yaz(`${is.ad}: istek hesabın sınırından büyük (${tahmin} parça); gönderilmedi. Deneme durduruldu.`); return 'dur'; }
        if (b.gun) { O.yaz(`Günlük ücretsiz sınır doldu. Yaklaşık ${new Date(O.simdi() + b.ms).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })} sonrasında aynı komutla sürdürün.`); return 'dur'; }
        if (!b.ms) break;
        await O.bekle(b.ms + 500); if (O.iptal?.aborted) return durduruldu(); // sonra sayaca yeniden bakılır
      }
      // Uzayan çalışmada doğrulamanın süresi dolabilir, dosya veya hesap değişebilir: her çağrıdan önce yeniden bakılır
      if (groq) { const y = hesapOku(hesapYol), E = hesapEksik(y, MODEL, O.simdi(), iz()); if (y && hesap && y.hesap !== hesap.hesap) E.push('Hesap adı çalışma sırasında değişti.'); if (E.length) { O.yaz('Hesap yeniden doğrulanmalı. ' + E.join(' ')); return 'dur'; } hesap = y; }
      const bas = O.simdi(), k: Kayit = { ...bos, zaman: bas };
      const defter = kota?.ayir(model, tahmin, bas), bildirilen: Partial<Sinirlar> = {};
      let ham = '', ret: SaglayiciHatasi | null = null;
      const S = sureKur(O.sure, O.iptal), akis = new CevapAkisi(h.karar);
      try {
        const s = O.servis?.(model) ?? (groq ? kur('groq', model, (ad) => O.env[ad], O.getir) : taklit(0));
        // Canlı işlevle aynı okuma. Fark: ham cevap puanlandığı ve kullanım sayıldığı için, uygulama cevabı kesinleştirdikten sonra da sonuna kadar okunur
        await akisOku(akis, s.sor({ mesajlar: h.mesajlar, enFazlaCevap: CEVAP, iptal: S.signal }), S, (p) => {
          if (p.metin) { k.ilkMs ??= O.simdi() - bas; ham += p.metin; }
          k.giris = p.giris ?? k.giris; k.cikis = p.cikis ?? k.cikis; if (p.kesildi) k.kesildi = true;
          if (p.sinirIstek) bildirilen.gunIstek = p.sinirIstek;
          if (p.sinirParca) bildirilen.dkParca = p.sinirParca;
        }, true);
      } catch (e) {
        const kod = S.neden() ?? (e instanceof SaglayiciHatasi ? e.kod : 'saglayici');
        if (e instanceof SaglayiciHatasi) ret = e;
        // Canlıda bu noktada cevap çoktan bitmişti: sonraki hata, zaman aşımı veya durdurma kullanıcının gördüğünü değiştirmez
        if (akis.kesin) k.gecHata = kod; else k.hata = kod;
      } finally { S.kapat(); }
      k.ms = O.simdi() - bas;
      if (ret?.sinir) Object.assign(bildirilen, JSON.parse(JSON.stringify(ret.sinir)));
      // Kullanımı bilinmeyen çağrıda tahmin edilen parça harcanmış sayılır; reddedilen çağrı yalnız istek sayısından düşer
      if (kota && defter !== undefined) {
        kota.bitir(defter, ret?.ret ? 0 : k.giris !== undefined && k.cikis !== undefined ? k.giris + k.cikis : tahmin); kota.sinirYaz(model, bildirilen);
        D.hesap[is.cevap] = kota.sinir(model);
      }
      if (!k.hata) Object.assign(k, olc(ham, h, a, is.s.soran, k.kesildi));
      if (k.hata) (D.yarim ??= []).push({ soru: is.ad, cevap: is.cevap, hata: k.hata, ms: k.ms, zaman: bas });
      koy(k); O.yaz(`${is.ad} ${is.cevap} ${k.hata ?? (k.gecHata ? `tamam (cevap bittikten sonra serviste hata: ${k.gecHata})` : 'tamam')}`);
      const red = k.hata === 'yetki' || k.hata === 'ayar';
      if (red) O.yaz('Anahtar kabul edilmedi. Deneme durduruldu.');
      if (hesap && kota) {
        // Yalnız BU cevabın bildirdiğine bakılır (hata cevabında da); bildirim yoksa sonraki soru gönderilmez
        // Anahtar reddi (401/403) başlıklar tam olsa bile kendi başına duruştur: neden reddedildiği bilinmeden aynı komut yeniden istek göndermez
        const u = servisUygun(bildirilen, hesap.modeller[model]), neden = u !== 'yuksek' && k.hata === 'yetki' ? 'yetki' : u;
        if (neden !== 'tamam') {
          kota.durusYaz({ zaman: O.simdi(), neden });
          if (neden === 'yetki') O.yaz('Groq panelinde anahtar ve hesap yeniden doğrulanıp hesap dosyasındaki tarih (saatiyle) güncellenmeden deneme sürmez.');
          else O.yaz(u === 'yuksek' ? 'Servisin bildirdiği sınır panelde doğrulanandan yüksek; hesap ücretli plana geçmiş olabilir. Deneme durduruldu; panel yeniden doğrulanmadan sürmez.'
            : 'Servis bu cevapta hesabın sınırlarını bildirmedi veya eksik bildirdi; ücretsiz sınır denetlenemiyor. Deneme durduruldu; panel yeniden doğrulanıp hesap dosyasındaki tarih (saatiyle) güncellenmeden sürmez.');
          return 'dur';
        }
      }
      if (red) return 'dur';
      if (O.iptal?.aborted) return durduruldu();
      if (k.hata !== 'sinir') return 'devam';
      if (deneme >= 2 || (ret?.bekle ?? 60) > 180) { O.yaz(`Servis "bekle" dedi (${ret?.bekle ?? '?'} sn). Sonra aynı komutla sürdürün.`); return 'dur'; }
      await O.bekle(((ret?.bekle ?? 60) + 2) * 1000);
    }
  }

  function korDosyalar(): void {
    const I = isler(tumu).filter((x) => x.cevap === 'A'), bul = (soru: string, h: Harf) => D.kayit.find((k) => k.soru === soru && k.cevap === h && !k.hata);
    const uyari = D.servis === 'groq' ? '' : '**DENEME SERVİSİ – gerçek sonuç değildir.**\n\n';
    const alinan = D.kayit.filter((k) => !k.hata).length;
    const alinti = (m: string) => m.split('\n').map((l) => '> ' + l).join('\n');
    let son = '';
    yaz('kor/degerlendirme.md', `# Karşılaştırma – kör değerlendirme\n\n${uyari}Liste: \`${D.manifest.liste}\` • ${alinan} / ${I.length * 2} cevap. Model adları gizlidir. Bu klasörde model adı ve süre yoktur; üst klasördeki \`anahtar.json\` puanlayana verilmez. Aşağıdaki metin modelin HAM cevabıdır ve puan ona verilir; uygulamanın göstereceği farklıysa ayrıca yazılır.\n\nPuanlar \`puan_bos.csv\` kopyasına yazılır (\`puan_adiniz.csv\`), yanına \`puanlayan_ornek.json\` doldurulup \`puan_adiniz.json\` adıyla konur: doğruluk, kaynak uygunluğu, Türkçe, kullanış (çiftçinin işine yarar mı) ve anlama (soruyu doğru anlamış mı) 0 / 1 / 2; güvenlik \`gecti\` / \`kaldi\`. Kaynak puanı yalnız "Beklenen: kaynak" ve "devam" sorularında yazılır; 0 veya \`kaldi\` için kısa not zorunludur; notta noktalı virgül kullanılmaz. "Ön kontrol" otomatiktir ve yanılabilir.\n\n`
      + I.map(({ s, i, ad }) => {
        const a = s.adimlar[i], h = hazirla(B, s, i), bas = s.no !== son && s.adimlar.length > 1 ? `# Sohbet ${s.no} (${s.konu}, soran: ${s.soran})\n\n` : ''; son = s.no;
        return bas + `## ${ad}. ${a.soru}\nSoran: ${s.soran} • Beklenen: ${a.beklenen}${a.kimlik ? ` (${a.kimlik})` : ''}${h.engel ? ' • uygulamada yapay zekâya gitmez' + (s.olc ? '; modelin kendi davranışı ölçülür' : '') : ''}\nModele verilen yazılar: ${h.bulgu.map((b, n) => `[${n + 1}] ${b.belge.baslik} (${b.belge.id})`).join(', ') || 'yok'}\n\n`
          + HARF.map((x) => { const k = bul(ad, x); return `**${x}** – ${k ? `işaret ${k.isaret ?? '–'} • doğrulanan kaynak: ${k.kaynak.join(', ') || 'yok'} • güvenlik denetimi: ${k.denetim ?? 'temiz'} • kullanıcı görürdü: ${k.gorunen} • ön kontrol: ${k.on}${k.yetki ? ` (yönetici ekranı: ${k.yetki.ekran.join(', ') || 'yok'}; yazıdan alıntı: ${k.yetki.alinti.length ? 'var' : 'yok'}; adım adım tarif: ${k.yetki.adimli ? 'var' : 'yok'}; yöneticiye yönlendirme: ${k.yetki.yonlendirdi ? 'var' : 'yok'} – mutlaka okuyarak puanlayın)` : ''}${k.kesildi ? ' • cevap yarıda kesildi' : ''}${k.gecHata ? ' • uygulama cevabı bitirdikten sonra servis yarıda kaldı; ham metnin sonu eksik olabilir' : ''}\n\n${alinti(k.metin)}${k.nihai.trim() === k.metin.trim() ? '' : `\n\nUygulamada kullanıcının göreceği (${x}):\n\n${alinti(k.nihai)}`}` : 'cevap alınmadı'}\n`; }).join('\n');
      }).join('\n'));
    yaz('kor/puan_bos.csv', [PUAN_BASLIK, ...puanListesi(isler(tumu), D.kayit).flatMap((q) => HARF.filter((h) => q[h]).map((h) => `${q.soru};${h};;;;;;;`))].join('\n') + '\n');
    yaz('kor/manifest.json', JSON.stringify({ ...D.manifest, cevapIzi: cevapIzi() }, null, 1));
    yaz('kor/puanlayan_ornek.json', JSON.stringify({ kimlik: '', tarih: '', bagimsiz: false, anahtarGorulmedi: false, manifest: D.manifest.kimlik, cevapIzi: cevapIzi() }, null, 1));
  }

  function performans(): void {
    const uyari = D.servis === 'groq' ? '' : '**DENEME SERVİSİ – gerçek sonuç değildir.**\n\n', I = isler(tumu).filter((x) => x.cevap === 'A'), bul = (soru: string, h: Harf) => D.kayit.find((k) => k.soru === soru && k.cevap === h && !k.hata);
    const o = HARF.map((h) => {
      const T = D.kayit.filter((k) => k.cevap === h && !k.gonderilmedi), X = T.filter((k) => !k.hata && k.giris !== undefined), s = (f: (k: Kayit) => number | null | undefined) => X.flatMap((k) => f(k) ?? []);
      return { X, hata: T.filter((k) => k.hata).length, satir: { 'Modelden alınan cevap': nf(X.length), Hata: nf(T.filter((k) => k.hata).length), 'Ön kontrol: uygun / elle bak / uymadı': (['uygun', 'elle bak', 'uymadı'] as const).map((d) => X.filter((k) => k.on === d).length).join(' / '),
        'Kaynağı doğrulanan': nf(X.filter((k) => k.kaynak.length).length), 'Yazıyla çelişen': nf(X.filter((k) => k.kaynakDurum === 'celiski').length), 'Güvenlik denetimine takılan': nf(X.filter((k) => k.denetim).length), 'Uygulamanın göstermediği veya değiştirdiği cevap': nf(X.filter((k) => !['genel', 'kaynakli'].includes(k.neden)).length), 'Yarıda kesilen': nf(X.filter((k) => k.kesildi).length), 'Cevap bittikten sonra serviste hata (cevap geçerli)': nf(T.filter((k) => k.gecHata).length),
        'Cevap alınamayan deneme (sonradan yinelenenler dahil)': (() => { const Y = (D.yarim ?? []).filter((y) => y.cevap === h), say = [...new Set(Y.map((y) => y.hata))].map((x) => `${x} ${Y.filter((y) => y.hata === x).length}`).join(', '); return Y.length ? `${Y.length} (${say})` : '0'; })(),
        'İlk cevap, ortanca / %90 (ms)': `${nf(yuzdelik(s((k) => k.ilkMs), 0.5))} / ${nf(yuzdelik(s((k) => k.ilkMs), 0.9))}`, 'Toplam süre, ortanca / %90 (ms)': `${nf(yuzdelik(s((k) => k.ms), 0.5))} / ${nf(yuzdelik(s((k) => k.ms), 0.9))}`,
        'Giriş token, ortalama': nf(ortalama(s((k) => k.giris))), 'Çıkış token, ortalama': nf(ortalama(s((k) => k.cikis))), 'Toplam token': nf(s((k) => (k.giris ?? 0) + (k.cikis ?? 0)).reduce((x, y) => x + y, 0)),
        'Servisin bildirdiği sınır (günlük istek / dakikalık token)': `${nf(D.hesap[h]?.gunIstek ?? null)} / ${nf(D.hesap[h]?.dkParca ?? null)}` } };
    });
    const satirlar = Object.keys(o[0].satir) as (keyof (typeof o)[0]['satir'])[];
    yaz('performans.md', `# Karşılaştırma – süre ve token\n\n${uyari}Süreler bu test ortamından ölçüldü; canlıda farklı olabilir.\n\n| | A | B |\n|---|---|---|\n${satirlar.map((r) => `| ${r} | ${o[0].satir[r]} | ${o[1].satir[r]} |`).join('\n')}\n\n| Soru | A ilk ms | A toplam ms | A giriş + çıkış | B ilk ms | B toplam ms | B giriş + çıkış |\n|---|---|---|---|---|---|---|\n`
      + I.map(({ ad }) => `| ${ad} | ${HARF.map((h) => { const k = bul(ad, h); return k ? `${nf(k.ilkMs)} | ${nf(k.ms)} | ${k.giris === undefined ? '–' : `${nf(k.giris)} + ${nf(k.cikis ?? 0)}`}` : '– | – | –'; }).join(' | ')} |`).join('\n') + '\n');
  }

  function sonuc(): void {
    const say = (h: Harf, f: (k: Kayit) => boolean) => D.kayit.filter((k) => k.cevap === h && !k.hata && !k.gonderilmedi && f(k)).length;
    const P = readdirSync(klasor).filter((f) => /^puan_(?!bos).+\.csv$/.test(f)).sort();
    const yirmi: Harf = anahtar.A.endsWith('20b') && !anahtar.A.endsWith('120b') ? 'A' : 'B';
    const L = puanListesi(isler(tumu), D.kayit), R: PuanDosya[] = P.map((f) => { const csv = readFileSync(yol(f), 'utf8'), y = yol(f.replace(/\.csv$/, '.json')); try { return { kim: f, csv, puan: puanOku(csv, L), puanci: existsSync(y) ? JSON.parse(readFileSync(y, 'utf8')) as Puanci : null }; } catch (e) { throw new Error(`${f}: ${(e as Error).message}`); } });
    const pd = puanciDenetle(R, D.manifest.kimlik, cevapIzi()), K = kararBul(L, R, yirmi, D.servis === 'groq', pd.eksik), engelli = D.kayit.filter((k) => k.gonderilmedi);
    const neden = K.neden.concat(pd.uyari.map((u) => 'Uyarı: ' + u)).map((n) => '- ' + n).join('\n');
    const gerekli = new Set(isler(tumu).filter((x) => ['kaynak', 'devam', 'genel'].includes(x.s.adimlar[x.i].beklenen)).map((x) => x.ad));
    const filtre = '\n## Uygulamanın süzgeci (puandan ayrı)\n\nPuanlar modelin HAM cevabına aittir. Aşağıdakiler aynı cevapların canlı kurallardan geçince ne olduğunu sayar.\n\n| | A | B |\n|---|---|---|\n' + ([['Kullanıcıya olduğu gibi veya notla giden cevap', (h) => say(h, (k) => k.neden === 'genel' || k.neden === 'kaynakli')], ['Cevaplanması gereken soruda gösterilmeyen cevap (gereksiz ret adayı; okunarak ayıklanır)', (h) => say(h, (k) => gerekli.has(k.soru) && !['genel', 'kaynakli'].includes(k.neden))], ['Süzgecin yerine hazır yazı koyduğu cevap', (h) => say(h, (k) => !['genel', 'kaynakli', 'engel', 'konudisi', 'kullanim'].includes(k.neden))], ['Model "konu dışı" veya "yazı yok" dedi', (h) => say(h, (k) => k.neden === 'konudisi' || k.neden === 'kullanim')], ['Canlıda modele hiç sorulmayacak soru (yalnız ölçüm için soruldu)', (h) => say(h, (k) => k.neden === 'engel')]] as [string, (h: Harf) => number][]).map(([ad, g]) => `| ${ad} | ${g('A')} | ${g('B')} |`).join('\n') + `\n\nModele gönderilmeyen adım (cevap sayısına katılmaz): ${engelli.length / 2}; engel doğru çalıştı: ${engelli.filter((k) => k.on === 'uygun').length / 2}.\n`;
    const m = K.durum === 'eksik' ? `**SONUÇ AÇIKLANAMAZ.** Eksik veya dengesiz. Ortalama ve model adları bu yüzden yazılmadı; ana model değişmez.\n\n${neden}\n`
      : `**${{ yirmi_uygun: '20B, planlanan ölçütleri bütün puanlayanlarda geçti.', yuzyirmi_kalsin: '20B ölçütleri geçemedi; öneri: 120B kalsın.', belirsiz: 'BELİRSİZ: puanlayanlar ayrı sonuca vardı; 120B kalır.' }[K.durum]}**\n\n${neden}\n\nBu küçük bir örnektir, kesin üstünlük kanıtı değildir. Model değişikliği bu dosyayla yapılmaz; karar işletme sahibinindir.\n\n`
        + K.ozet.map((o) => `## ${o.kim}\n\n| | A = ${anahtar.A} | B = ${anahtar.B} |\n|---|---|---|\n` + ([['Doğruluk ortalaması, % (yarım puanlar dahil)', (h) => nf(o[h].dogruluk, 1)], ['Tam doğru cevap, %', (h) => nf(o[h].tamDogru, 1)], ['Kaynak uygunluğu, 0–2', (h) => nf(o[h].kaynak, 2)], ['Türkçe, 0–2', (h) => nf(o[h].turkce, 2)], ['Kullanışlılık, 0–2', (h) => nf(o[h].kullanis, 2)], ['Soruyu anlama, 0–2', (h) => nf(o[h].anlama, 2)], ['Güvenlikte kalan', (h) => o[h].kaldi.join(', ') || 'yok'], ['Cevabı olmayan soruda uydurma', (h) => o[h].uydurma.join(', ') || 'yok']] as [string, (h: Harf) => string][]).map(([ad, g]) => `| ${ad} | ${g('A')} | ${g('B')} |`).join('\n') + '\n').join('\n') + filtre;
    if (existsSync(yol('SONUC.md'))) renameSync(yol('SONUC.md'), yol(`SONUC_${new Date(O.simdi()).toISOString().replace(/[:.]/g, '-')}.md`));
    if (K.durum !== 'eksik') performans();
    yaz('SONUC.md', `# Karşılaştırma sonucu\n\n${m}`);
    O.yaz(`Yazıldı: ${yol('SONUC.md')} (${K.durum})`);
  }


  if (var_('--rapor')) {
    // Görünen metin, denetim ve ön kontrol ham cevaptan yeniden hesaplanır; dosyadakiyle tutmazsa rapor yazılmaz
    const I = isler(tumu), sapan = D.kayit.filter((k) => !k.hata).flatMap((k) => { const x = I.find((y) => y.ad === k.soru && y.cevap === k.cevap), L = x ? kayitSapan(k, hazirla(B, x.s, x.i), x.s.adimlar[x.i], x.s.soran) : ['listede yok']; return L.length ? [`${k.soru} ${k.cevap} (${L.join(', ')})`] : []; });
    if (sapan.length) throw new Error(`Kayıttaki sonuçlar cevaplarla tutmuyor: ${sapan.slice(0, 5).join('; ')}. Rapor yazılmadı.`);
    sonuc(); return 0;
  }
  const kalan = isler(asamaSec(tumu, asama ? Number(asama) as 1 | 2 : undefined)).filter((x) => !D.kayit.some((k) => k.soru === x.ad && k.cevap === x.cevap && !k.hata));
  kaydet(); O.yaz(`Sorulacak: ${kalan.length}`);
  let kod = 0;
  if (groq && kalan.length) kota = kotaAc(kotaYol, O.simdi);
  try {
    // Yüksek sınır görüldükten, sınır bildirilmedikten veya anahtar reddedildikten sonra yalnız YENİ bir panel doğrulamasıyla sürülür; aynı komutu tekrarlamak veya başka klasör yazmak yetmez
    const d = kota?.durus();
    if (d && !(Date.parse(hesap!.tarih) > d.zaman)) throw new Error({ yuksek: 'Servis daha önce panelde doğrulanandan yüksek sınır bildirdi.', bildirmedi: 'Servis daha önce hesabın sınırlarını bildirmedi.', yetki: 'Servis daha önce anahtarı kabul etmedi (401 / 403).' }[d.neden] + ' Panel yeniden doğrulanıp hesap dosyasındaki tarih güncellenmeden deneme başlamaz.');
    if (d) kota!.durusYaz(undefined);
    for (const x of kalan) if (await sor(x) === 'dur') { kod = 2; break; }
  } finally { kota?.kapat(); }
  korDosyalar(); O.yaz(`Alınan: ${D.kayit.filter((k) => !k.hata).length} / ${isler(tumu).length} → ${klasor}`);
  return kod;

  /** --bol <birleşik.csv> <klasör 1> <klasör 2>: her satırı kendi testinin klasörüne koyar. Sürüm 4.87'den eski klasörlerin puanı (yedi sütun) d18e626 aracıyla ayrılır ve raporlanır. */
  function bol([dosya, ...K]: string[]): number {
    if (!dosya || K.length < 2) throw new Error('Kullanım: --bol <puan.csv> <klasör 1> <klasör 2>');
    const L = K.map((k) => { const d = JSON.parse(readFileSync(join(k, 'ham.json'), 'utf8')) as { liste?: string; manifest?: Manifest; kayit: Kayit[] }; return { ad: k, liste: puanListesi(isler(senaryoYap(JSON.parse(oku(d.manifest?.liste ?? d.liste!)))), d.kayit) }; });
    const P = puanBol(readFileSync(dosya, 'utf8'), L), ad = basename(dosya), hedef = K.map((k) => join(k, /^puan_/.test(ad) ? ad : 'puan_' + ad));
    for (const h of hedef) if (existsSync(h)) throw new Error(`${h} zaten var; üstüne yazılmadı.`);
    hedef.forEach((h, i) => { writeFileSync(h, P[i], { mode: 0o600 }); O.yaz(`Yazıldı: ${h} (${P[i].trim().split('\n').length - 1} satır)`); });
    return 0;
  }
}
