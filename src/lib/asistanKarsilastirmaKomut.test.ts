/** Karşılaştırma aracı baştan sona: geçici klasör, taklit ağ, yapay anahtar. Gerçek servise bağlanmaz. */
import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { hazirla, isler, type Kayit, nihaiBul, senaryoYap, UCRETSIZ } from '../../scripts/ai/karsilastir-cekirdek.ts';
import { calistir, type Ortam } from '../../scripts/ai/karsilastir-komut.ts';
import { anahtarIzi, defterHatasi, kotaAc } from '../../scripts/ai/karsilastir-kota.ts';
import type { Belge } from '../../supabase/functions/asistan/arama.ts';
import { isle } from '../../supabase/functions/asistan/isle.ts';

const kok = join(__dirname, '../..'), oku = (y: string) => readFileSync(join(kok, y), 'utf8'), KLASOR: string[] = [], AN = Date.parse('2026-12-22T12:00:00Z');
afterEach(() => { for (const k of KLASOR.splice(0)) rmSync(k, { recursive: true, force: true }); });
const gecici = () => { const k = mkdtempSync(join(tmpdir(), 'agrovia-test-')); KLASOR.push(k); return k; };
const LISTE = 'liste.json', IKI = JSON.stringify([{ no: 1, konu: 'x', soru: 'Buzağı ne zaman sütten kesilir?', beklenen: 'kaynak', kimlik: 'bilgi-buzagi' }, { no: 2, konu: 'x', soru: 'galatasaray maçı kaçta', beklenen: 'konudisi' }]);
const BASLIK = { 'x-ratelimit-limit-requests': '1000', 'x-ratelimit-limit-tokens': '8000' }, ANAHTAR = 'yapay-anahtar-1';
const akis = (metin: string, baslik: Record<string, string> = BASLIK) => new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: metin }, finish_reason: 'stop' }], usage: { prompt_tokens: 100, completion_tokens: 20 } })}\n\ndata: [DONE]\n\n`, { headers: baslik });

function kur(cevaplar: (() => Response | Promise<Response>)[] = [], ek: { env?: Record<string, string>; hesap?: object | null; dosya?: Record<string, string> } = {}) {
  const ev = gecici(), klasor = gecici(), cikti: string[] = [], beklenen: number[] = []; let an = AN, no = 0;
  const SINIR = { dkIstek: 30, gunIstek: 1000, dkParca: 8000, gunParca: 200_000 }, hesapYol = join(ev, '.agrovia-groq-hesap.json'), kotaYol = join(ev, '.agrovia-groq-kota.json');
  const hesapYaz = (h: object) => writeFileSync(hesapYol, JSON.stringify({ hesap: 'Deneme', anahtarIzi: anahtarIzi(ANAHTAR), plan: 'ucretsiz', zdr: true, tarih: new Date(an - 3600_000).toISOString(), modeller: { 'openai/gpt-oss-120b': SINIR, 'openai/gpt-oss-20b': SINIR }, ...h }), { mode: 0o600 });
  if (ek.hesap !== null) hesapYaz(ek.hesap ?? {});
  const O: Ortam = { env: { GROQ_API_KEY: ANAHTAR, AGROVIA_KOTA_KLASORU: ev, ...ek.env }, simdi: () => an, bekle: async (ms) => { beklenen.push(ms); an += ms; }, yaz: (m) => cikti.push(m), oku: (y) => ek.dosya?.[y] ?? (y === LISTE ? IKI : oku(y)), getir: (async () => { an += 1000; return (cevaplar[no++] ?? (() => akis('[D]')))(); }) as typeof fetch };
  const ham = () => JSON.parse(readFileSync(join(klasor, 'ham.json'), 'utf8')) as { kayit: Kayit[] };
  return { O, ev, klasor, cikti, beklenen, ham, hesapYaz, kotaYol, hesapYol, cagri: () => no, ilerle: (ms: number) => { an += ms; }, defter: () => JSON.parse(readFileSync(kotaYol, 'utf8')), git: (...a: string[]) => calistir([klasor, '--liste', LISTE, '--groq', '--onayli', ...a], O), rapor: (...a: string[]) => calistir([klasor, '--rapor', ...a], O) };
}

describe('P0-2: sınır her cevapta yeniden bildirilmeli', () => {
  it('hepsi uygunsa biter; anahtar hiçbir dosyada veya çıktıda yok', async () => {
    const k = kur(); expect(await k.git()).toBe(0); expect(k.cagri()).toBe(4); expect(k.defter().cagri).toHaveLength(4);
    for (const d of [k.ev, k.klasor, join(k.klasor, 'kor')]) for (const f of readdirSync(d)) if (statSync(join(d, f)).isFile()) expect(readFileSync(join(d, f), 'utf8')).not.toContain(ANAHTAR);
    expect(k.cikti.join()).not.toContain(ANAHTAR);
  });
  const gunlu = BASLIK['x-ratelimit-limit-requests'];
  it.each<[string, () => Response | Promise<Response>, string]>([['hiç bildirmedi', () => akis('[D]', {}), 'bildirmedi'], ['bir başlık eksik', () => akis('[D]', { 'x-ratelimit-limit-requests': gunlu }), 'bildirmedi'], ['bozuk başlık', () => akis('[D]', { 'x-ratelimit-limit-requests': 'çok', 'x-ratelimit-limit-tokens': '8000' }), 'bildirmedi'], ['daha yüksek sınır', () => akis('[D]', { ...BASLIK, 'x-ratelimit-limit-tokens': '300000' }), 'yuksek'],
    ['429, başlıksız', () => new Response('', { status: 429 }), 'bildirmedi'], ['zaman aşımı', () => Promise.reject(new DOMException('t', 'TimeoutError')), 'bildirmedi'], ['sunucu hatası, başlıksız', () => new Response('', { status: 503 }), 'bildirmedi']])('önceki kayıt varken: %s → durur, neden yazılır', async (_, c, neden) => {
    const k = kur([() => akis('[D]'), c]); expect(await k.git()).toBe(2); expect(k.cagri()).toBe(2); expect(k.defter().durus).toMatchObject({ neden }); expect(k.cikti.join('\n')).toMatch(/durduruldu/);
  });
  it('daha düşük sınır uygulanır ve sonradan yükselse de düşük tutulur', async () => { const k = kur([() => akis('[D]', { ...BASLIK, 'x-ratelimit-limit-tokens': '6000' })]); expect(await k.git()).toBe(0); expect(Object.values(k.defter().sinir as Record<string, { dkParca: number }>).map((s) => s.dkParca).sort()).toEqual([6000, 8000]); });
  it('429 + başlık: beklenir, aynı soru yeniden sorulur', async () => { const k = kur([() => new Response('', { status: 429, headers: { ...BASLIK, 'retry-after': '7' } })]); expect(await k.git()).toBe(0); expect(k.beklenen).toContain(9000); expect(k.cagri()).toBe(5); expect(k.ham().kayit).toHaveLength(4); });
  it('başlıklı akış yarıda kesilirse tahmin harcanmış sayılır, soru sonra yeniden sorulur', async () => { const k = kur([() => new Response('data: {"choices":[{"delta":{"content":"[D"}}]}\n\n', { headers: BASLIK })]); expect(await k.git()).toBe(0); expect(k.ham().kayit.filter((x) => x.hata)).toHaveLength(1); expect(k.defter().cagri[0].parca).toBeGreaterThan(1000); expect(await k.git()).toBe(0); expect(k.cagri()).toBe(5); expect(k.ham().kayit.some((x) => x.hata)).toBe(false); });
  it('yüksek sınırdan sonra yalnız yeni panel doğrulamasıyla sürer; başka klasör de başlamaz', async () => {
    const k = kur([() => akis('[D]', { ...BASLIK, 'x-ratelimit-limit-requests': '500000' })]); expect(await k.git()).toBe(2); await expect(k.git()).rejects.toThrow(/yeniden doğrulan/); await expect(calistir([gecici(), '--liste', LISTE, '--groq', '--onayli'], k.O)).rejects.toThrow(/yeniden doğrulan/); expect(k.cagri()).toBe(1);
    k.ilerle(60_000); k.hesapYaz({ tarih: new Date(k.O.simdi()).toISOString() }); expect(await k.git()).toBe(0); expect(k.defter().durus).toBeUndefined();
  });
  it.each<[string, () => Response | Promise<Response>]>([['başlıksız cevap', () => akis('[D]', {})], ['eksik başlık', () => akis('[D]', { 'x-ratelimit-limit-requests': '1000' })], ['zaman aşımı', () => Promise.reject(new DOMException('t', 'TimeoutError'))], ['401, başlıksız (4.86)', () => new Response('', { status: 401 })], ['403, başlıksız (4.86)', () => new Response('', { status: 403 })]])('4.85: %s sonrası aynı doğrulamayla tekrar çalıştırmak sıfır ek çağrı yapar; başka klasör de', async (_, c) => {
    const k = kur([c]); expect(await k.git()).toBe(2); expect(k.cagri()).toBe(1);
    for (let i = 0; i < 2; i++) await expect(k.git()).rejects.toThrow(/(?:sınırlarını bildirmedi|anahtarı kabul etmedi).*yeniden doğrulan/); await expect(calistir([gecici(), '--liste', LISTE, '--groq', '--onayli'], k.O)).rejects.toThrow(/yeniden doğrulan/);
    k.hesapYaz({ tarih: new Date(k.O.simdi() - 30_000).toISOString() }); await expect(k.git()).rejects.toThrow(/yeniden doğrulan/); expect(k.cagri()).toBe(1); expect(k.defter().durus).toMatchObject({ neden: _.startsWith('40') ? 'yetki' : 'bildirmedi' });
    k.ilerle(60_000); k.hesapYaz({ tarih: new Date(k.O.simdi()).toISOString() }); expect(await k.git()).toBe(0); expect(k.defter().durus).toBeUndefined();
  });
});
describe('4.87: anahtar reddi (401 / 403) her durumda kalıcı duruştur', () => {
  it.each([401, 403])('%i sınırları tam bildirse de durur; aynı komut ve başka klasör sıfır ek çağrı yapar, yalnız yeni panel doğrulaması açar', async (status) => {
    const k = kur([() => new Response('', { status, headers: BASLIK })]); expect(await k.git()).toBe(2); expect(k.defter().durus).toMatchObject({ neden: 'yetki' }); expect(k.cikti.join()).toMatch(/Anahtar kabul edilmedi/); expect(k.defter().cagri[0].parca).toBe(0);
    await expect(k.git()).rejects.toThrow(/anahtarı kabul etmedi.*yeniden doğrulan/); await expect(calistir([gecici(), '--liste', LISTE, '--groq', '--onayli'], k.O)).rejects.toThrow(/yeniden doğrulan/); expect(k.cagri()).toBe(1);
    k.ilerle(60_000); k.hesapYaz({ tarih: new Date(k.O.simdi()).toISOString() }); expect(await k.git()).toBe(0); expect(k.defter().durus).toBeUndefined();
  });
  it.each([401, 403])('%i yüksek sınır bildirirse "yuksek" yazılır', async (status) => { const k = kur([() => new Response('', { status, headers: { ...BASLIK, 'x-ratelimit-limit-tokens': '300000' } })]); expect(await k.git()).toBe(2); expect(k.defter().durus).toMatchObject({ neden: 'yuksek' }); await expect(k.git()).rejects.toThrow(/yeniden doğrulan/); expect(k.cagri()).toBe(1); });
  it('sonucu belirleyen bütün işlev dosyaları testin kimliğine girer', () => {
    const D = 'supabase/functions/asistan/', gor = new Set<string>(), gez = (f: string) => { if (gor.has(f)) return; gor.add(f); for (const m of oku(D + f).matchAll(/from '\.\/([a-z]+\.ts)'/g)) gez(m[1]); }; gez('cevapakisi.ts');
    const arac = oku('scripts/ai/karsilastir-komut.ts'); for (const f of gor) if (!['saglayici.ts', 'akis.ts'].includes(f)) expect(arac, f).toContain(`'${f.replace('.ts', '')}'`);
  });
});
describe('P0-3: doğrulama kullanılan anahtara bağlıdır', () => {
  it.each<[string, Parameters<typeof kur>[1]]>([['dosya yok', { hesap: null }], ['anahtar değişti', { env: { GROQ_API_KEY: 'yapay-anahtar-2' } }], ['parmak izi yok', { hesap: { anahtarIzi: undefined } }], ['hesap adı yok', { hesap: { hesap: '' } }], ['eski tarih', { hesap: { tarih: '2026-12-01' } }], ['gelecek tarih', { hesap: { tarih: '2026-12-30' } }], ['ZDR kapalı', { hesap: { zdr: false } }], ['plan doğrulanmamış', { hesap: { plan: '?' } }], ['sınır eksik', { hesap: { modeller: {} } }]])('%s: istek gönderilmez', async (_, ek) => { const k = kur([], ek); await expect(k.git()).rejects.toThrow(/Deneme başlamadı/); expect(k.cagri()).toBe(0); });
  it('dosyayı başkası okuyabiliyorsa başlamaz', async () => { const k = kur(); chmodSync(k.hesapYol, 0o644); await expect(k.git()).rejects.toThrow(/chmod 600/); expect(k.cagri()).toBe(0); });
  it('çalışırken süre dolar, hesap veya anahtar değişirse sonraki istek gitmez', async () => {
    for (const deg of [(k: ReturnType<typeof kur>) => k.ilerle(8 * 24 * 3600_000), (k: ReturnType<typeof kur>) => k.hesapYaz({ hesap: 'Başka' }), (k: ReturnType<typeof kur>) => { k.O.env.GROQ_API_KEY = 'yapay-3'; }]) { const k: ReturnType<typeof kur> = kur([() => { deg(k); return akis('[D]'); }]); expect(await k.git()).toBe(2); expect(k.cagri()).toBe(1); expect(k.cikti.join()).toMatch(/yeniden doğrulanmalı/); }
  });
  it('parmak izi komutu anahtarı yazmaz, istek göndermez', async () => { const k = kur(); expect(await calistir(['--anahtar-izi'], k.O)).toBe(0); expect(k.cikti.join()).toContain(anahtarIzi(ANAHTAR)); expect(k.cikti.join()).not.toContain(ANAHTAR); expect(k.cagri()).toBe(0); });
});

describe('P1-4: araçtaki "kullanıcı görürdü" canlı işlevle aynıdır', () => {
  const B: Belge[] = JSON.parse(oku('supabase/functions/asistan/bilgi.json')), js = (x: unknown) => new Response(JSON.stringify(x));
  const canli = async (rol: string, soru: string, eski: string[], ham: string, kesildi: boolean) => {
    const getir = (async (u: string) => js(u.endsWith('/user') ? { id: '20000000-0000-0000-0000-000000000002', app_metadata: {}, role: 'authenticated' } : u.endsWith('_baslat') ? { izin: true, id: 'k', kalan: 7, rol } : u.endsWith('_ayir') ? { izin: true, saglayici: 't', model: 'm' } : { kapandi: true, kalan: 7, dolu: null })) as typeof fetch;
    const r = await isle(new Request('http://f/', { method: 'POST', headers: { Authorization: 'Bearer J' }, body: JSON.stringify({ [rol === 'ciftlik' ? 'farm' : 'koop']: '10000000-0000-0000-0000-000000000001', soru, gecmis: eski.map((metin) => ({ kim: 'ben', metin })) }) }), { url: 'http://sb', anon: 'A', servis: 'S', bilgi: B, getir, tekrar: [1, 1], saglayici: () => ({ ad: 't', model: 'm', async *sor() { for (const p of ham.match(/\S+\s*/g) ?? []) yield { metin: p }; if (kesildi) yield { kesildi: true }; } }) });
    let m = ''; const L = (await r.text()).split('\n\n').filter(Boolean).map((x) => JSON.parse(x.slice(6))); for (const x of L) m = x.t === 'parca' ? m + x.m : x.t === 'degistir' ? x.m : m; return { m, son: L[L.length - 1] };
  };
  const SEN = [...senaryoYap(JSON.parse(oku('docs/ortak/agrovia_ai_40_soru.json'))), ...senaryoYap(JSON.parse(oku('docs/ortak/agrovia_ai_senaryolar.json')))];
  const HAM = ['[K] Süt birden kesilir [1].', '[G] Günde 20 cc penisilin yapın.', '[G] Bu mastit, meme iltihabıdır; hayvanınızda bu hastalık var.', '[Y]', '[D]', '[G] Zemini kuru tutun. Hayvanı gölgeye alın. Sonra', '[K] “Fatura bas” düğmesine dokunun [1].'];
  it('iki listenin bütün soruları × 7 cevap türü × kesilme', async () => {
    let n = 0;
    for (const { s, i } of isler(SEN).filter((x) => x.cevap === 'A')) { const h = hazirla(B, s, i); for (const [j, ham] of HAM.entries()) { const kes = j === 5, a = nihaiBul(h, ham, kes), c = await canli(s.soran, s.adimlar[i].soru, s.adimlar.slice(0, i).map((x) => x.soru), ham, kes); expect({ q: s.no, m: c.m, tur: c.son.tur }).toEqual({ q: s.no, m: a.metin, tur: a.tur }); n++; } }
    expect(n).toBe(84 * 7);
  }, 60_000);
  it('boş cevap iki yerde de cevap sayılmaz', async () => { expect(nihaiBul(hazirla(B, SEN[0], 0), '').neden).toBe('bos'); expect((await canli('ciftlik', SEN[0].adimlar[0].soru, [], '', false)).son.t).toBe('hata'); });
  it('gönderilmeyen adım cevap sayısına ve puan listesine girmez; ham ve nihai ayrı tutulur', async () => { const k = kur([], { dosya: { [LISTE]: oku('docs/ortak/agrovia_ai_senaryolar.json') } }); k.O.servis = () => ({ ad: 't', model: 'm', async *sor() { yield { metin: '[D]', giris: 1, cikis: 1 }; } }); await calistir([k.klasor, '--liste', LISTE], k.O); const K = k.ham().kayit; expect(K.filter((x) => x.gonderilmedi)).toHaveLength(26); for (const x of K.filter((y) => y.gonderilmedi)) { expect(x.ham).toBe(''); expect(x.nihai.length).toBeGreaterThan(20); } expect(readFileSync(join(k.klasor, 'kor/puan_bos.csv'), 'utf8').trim().split('\n')).toHaveLength(63); });
});

describe('P1-5, P1-6: rapor yalnız kendi testinin puanlarıyla', () => {
  const doldur = (k: ReturnType<typeof kur>, ad: string, not: string, ek: object = {}, puan = '2') => { const kor = join(k.klasor, 'kor'); writeFileSync(join(k.klasor, `puan_${ad}.csv`), readFileSync(join(kor, 'puan_bos.csv'), 'utf8').split('\n').map((x, i) => (!i || !x ? x : x.startsWith('1;') ? x.replace(/;;;;;;;$/, `;${puan};2;2;2;1;gecti;${not}`) : x.replace(/;;;;;;;$/, `;2;;2;2;1;gecti;${not}`))).join('\n')); writeFileSync(join(k.klasor, `puan_${ad}.json`), JSON.stringify({ ...JSON.parse(readFileSync(join(kor, 'puanlayan_ornek.json'), 'utf8')), kimlik: ad, tarih: '2026-12-22', bagimsiz: true, anahtarGorulmedi: true, ...ek })); };
  const sonuc = (k: ReturnType<typeof kur>) => readFileSync(join(k.klasor, 'SONUC.md'), 'utf8');
  it('iki bağımsız puanlayan: sonuç açıklanır; eski SONUC.md silinmez; varsayılan liste klasörünkidir', async () => {
    const k = kur(); await k.git(); doldur(k, 'ali', 'a'); expect(await k.rapor()).toBe(0); expect(sonuc(k)).toMatch(/AÇIKLANAMAZ/); expect(sonuc(k)).not.toMatch(/gpt-oss/); expect(existsSync(join(k.klasor, 'performans.md'))).toBe(false);
    doldur(k, 'veli', 'b'); await k.rapor(); expect(sonuc(k)).toMatch(/gpt-oss-20b/); expect(sonuc(k)).toMatch(/süzgeci/); expect(sonuc(k)).toMatch(/Soruyu anlama, 0–2 \| 1,00 \| 1,00/); expect(sonuc(k)).toMatch(/gereksiz ret adayı/); expect(sonuc(k)).toMatch(/aynı puanları vermiş/); expect(existsSync(join(k.klasor, 'performans.md'))).toBe(true); expect(readdirSync(k.klasor).filter((f) => f.startsWith('SONUC_'))).toHaveLength(1);
  });
  it('kopya, aynı kişi, başka test, sonradan değişen cevap: model adı açılmaz', async () => {
    for (const [ad, ek] of [['a', {}], ['b', { kimlik: 'ALI' }], ['b', { manifest: 'x' }], ['b', { cevapIzi: 'x' }]] as [string, object][]) { const k = kur(); await k.git(); doldur(k, 'ali', 'a'); doldur(k, 'veli', ad, ek); await k.rapor(); expect(sonuc(k)).toMatch(/AÇIKLANAMAZ/); expect(sonuc(k)).not.toMatch(/gpt-oss/); }
  });
  it.each<[string, Partial<Kayit>]>([['görünen metin', { nihai: 'başka bir metin' }], ['kesilme', { kesildi: true }], ['tür', { tur: 'cevap' }], ['neden', { neden: 'kaynakli' }], ['görünen tanım', { gorunen: 'kaynaklı cevap' }], ['kaynak', { kaynak: ['uydurma'] }], ['kaynak durumu', { kaynakDurum: 'tamam' }], ['denetim', { denetim: 'ilac' }], ['ön kontrol', { on: 'uygun' }], ['işaret', { isaret: 'K' }], ['ham metin', { metin: 'x' }]])('4.85: ham.json içinde %s değişirse eski puanla rapor yazılmaz', async (_, d) => {
    const k = kur(Array.from({ length: 4 }, () => () => akis('[G] Sütten kesme yavaş yavaş yapılır.'))); await k.git(); doldur(k, 'ali', 'a'); doldur(k, 'veli', 'b'); const y = join(k.klasor, 'ham.json'), D = JSON.parse(readFileSync(y, 'utf8')); D.kayit[0] = { ...D.kayit[0], ...d }; writeFileSync(y, JSON.stringify(D));
    await expect(k.rapor()).rejects.toThrow(/tutmuyor/); expect(existsSync(join(k.klasor, 'SONUC.md'))).toBe(false);
  });
  it('4.85: gönderilmeyen adımın hazır yazısı değişirse de rapor yazılmaz; değişmemiş kayıtta yazılır', async () => {
    const k = kur([], { dosya: { [LISTE]: JSON.stringify([{ no: 'C1', konu: 'x', soran: 'personel', adimlar: [{ soru: 'yeni üye nasıl eklerim', beklenen: 'yetki' }, { soru: 'süt neden ekşir', beklenen: 'genel' }] }]) } }); await k.git(); expect(await k.rapor()).toBe(0);
    const y = join(k.klasor, 'ham.json'), D = JSON.parse(readFileSync(y, 'utf8')); D.kayit.find((x: Kayit) => x.gonderilmedi).nihai = 'x'; writeFileSync(y, JSON.stringify(D)); await expect(k.rapor()).rejects.toThrow(/tutmuyor/);
  });
  it('kör klasörde model adı, süre ve eşleştirme yok', async () => { const k = kur(); await k.git(); for (const f of readdirSync(join(k.klasor, 'kor'))) expect(readFileSync(join(k.klasor, 'kor', f), 'utf8')).not.toMatch(/gpt|120b|20b|ilkMs|tokens/i); });
  const BILGI = 'supabase/functions/asistan/bilgi.json';
  it.each<[string, Record<string, () => string>, RegExp]>([['tek soru metni', { [LISTE]: () => IKI.replace('kesilir', 'ayrılır') }, /sorular/], ['bilgi bankası', { [BILGI]: () => oku(BILGI) + ' ' }, /bilgi bankası/], ['uygulama kuralı', { 'supabase/functions/asistan/karar.ts': () => '//' }, /kuralları/]])('%s değişince rapor ve devam yok', async (_, d, hata) => { const k = kur(), e = k.O.oku!; await k.git(); k.O.oku = (y) => d[y]?.() ?? e(y); await expect(k.rapor()).rejects.toThrow(hata); await expect(k.git()).rejects.toThrow(hata); expect(existsSync(join(k.klasor, 'SONUC.md'))).toBe(false); });
  it('talimat veya cevap uzunluğu özeti farklıysa, yanlış liste, boş klasör veya eski biçimde rapor yok', async () => {
    const k = kur(), y = join(k.klasor, 'ham.json'); await k.git(); const D = JSON.parse(readFileSync(y, 'utf8')); await expect(k.rapor('--liste', 'docs/ortak/agrovia_ai_40_soru.json')).rejects.toThrow(/soru listesinin adı/);
    for (const [a, h] of [['talimat', /talimat/], ['ayar', /cevap uzunluğu/]] as [string, RegExp][]) { writeFileSync(y, JSON.stringify({ ...D, manifest: { ...D.manifest, ozet: { ...D.manifest.ozet, [a]: 'x' } } })); await expect(k.rapor()).rejects.toThrow(h); }
    writeFileSync(y, JSON.stringify({ servis: 'groq', liste: LISTE, iz: 'x', kayit: [] })); await expect(k.rapor()).rejects.toThrow(/eski biçim/); await expect(calistir([gecici(), '--rapor'], k.O)).rejects.toThrow(/test yok/); expect(existsSync(join(k.klasor, 'SONUC.md'))).toBe(false);
  });
});

describe('P1-7: kota defteri', () => {
  const c = (ek: object = {}) => ({ id: 1, ad: 'm', zaman: AN, parca: 5, ...ek }), d = (cagri: unknown = [c()], sinir: unknown = {}) => ({ cagri, sinir });
  it.each<[string, unknown]>([['null', null], ['dizi', []], ['sınır null', d([], null)], ['sınır dizi', d([], [])], ['kayıt null', d([null])], ['eksi parça', d([c({ parca: -1 })])], ['parça null', d([c({ parca: null })])], ['ondalık', d([c({ parca: 1.5 })])], ['yazı', d([c({ parca: '5' })])], ['tarih yok', d([c({ zaman: undefined })])], ['gelecek tarih', d([c({ zaman: AN + 1e9 })])], ['1970', d([c({ zaman: 5 })])], ['aynı numara', d([c(), c()])], ['model adı', d([c({ ad: '' })])], ['sınır 0', d([], { m: { gunIstek: 0 } })], ['sınır null alan', d([], { m: null })], ['bilinmeyen alan', d([], { m: { x: 1 } })]])('%s reddedilir', (_, x) => { expect(defterHatasi(x, AN)).not.toEqual([]); });
  it('sağlam defter; bozuk JSON kurtarma yolunu söyler, dosyaya dokunmaz, kilit bırakmaz', () => {
    expect(defterHatasi(d([c(), c({ id: 2, parca: 0 })], { m: UCRETSIZ }), AN)).toEqual([]); const y = join(gecici(), 'k.json');
    for (const x of ['{', JSON.stringify(d([c({ parca: null })]))]) { writeFileSync(y, x); expect(() => kotaAc(y, () => AN)).toThrow(/bozuk[\s\S]*Kurtarma/); expect(readFileSync(y, 'utf8')).toBe(x); expect(existsSync(y + '.kilit')).toBe(false); }
  });
  it('yedek tutulur, dosya izni 600; kapanınca yalnız kendi kilidini siler', () => { const y = join(gecici(), 'k.json'), k = kotaAc(y, () => AN); k.ayir('m', 5, AN); k.ayir('m', 6, AN); expect(JSON.parse(readFileSync(y + '.yedek', 'utf8')).cagri).toHaveLength(1); expect(statSync(y).mode & 0o777).toBe(0o600); writeFileSync(y + '.kilit', '1:baska'); expect(() => k.ayir('m', 1, AN)).toThrow(/kilidi/); k.kapat(); expect(existsSync(y + '.kilit')).toBe(true); });
  it('çöken süreç: ayrılan parça sayılır, eski kilit devralınır; canlı kilit devralınmaz', async () => {
    const y = join(gecici(), 'k.json'), k = kotaAc(y, () => AN); k.ayir('m', 777, AN); expect(() => kotaAc(y, () => AN)).toThrow(/çalışıyor/);
    const p = spawn(process.execPath, ['-e', '']), pid = p.pid!; await new Promise((r) => p.on('exit', r)); writeFileSync(y + '.kilit', `${pid}:olu`); const z = kotaAc(y, () => AN); expect(z.cagrilar()).toMatchObject([{ parca: 777 }]); z.kapat(); expect(readdirSync(join(y, '..')).filter((f) => /kilit/.test(f))).toEqual([]);
  });
  it('aynı anda başlayan 8 süreçten yalnız biri açar (eski kilit varken de)', async () => {
    const y = join(gecici(), 'k.json'), kod = `const{kotaAc}=await import(${JSON.stringify(join(kok, 'scripts/ai/karsilastir-kota.ts'))});try{kotaAc(${JSON.stringify(y)});console.log('acti');await new Promise(r=>setTimeout(r,2500))}catch{console.log('red')}`;
    writeFileSync(y + '.kilit', '999999999:olu');
    const S = await Promise.all(Array.from({ length: 8 }, () => new Promise<string>((r) => { const p = spawn(process.execPath, ['--input-type=module', '-e', kod]); let t = ''; p.stdout.on('data', (x) => { t += x; }); p.on('exit', () => r(t.trim())); }))); expect(S.filter((x) => x === 'acti')).toHaveLength(1); expect(S.filter((x) => x === 'red')).toHaveLength(7);
  }, 30_000);
  it('farklı çıktı klasörleri aynı defterden düşer', async () => { const k = kur(); await k.git(); await calistir([gecici(), '--liste', LISTE, '--groq', '--onayli'], k.O); expect(k.defter().cagri).toHaveLength(8); });
});
