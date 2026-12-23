/** Bulgu 7 (Sürüm 4.86): kesilme, geç hata, süre aşımı ve durdurmada karşılaştırma aracı canlı işlevle aynı kararı verir. Gerçek servise bağlanmaz. */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { Kayit } from '../../scripts/ai/karsilastir-cekirdek.ts';
import { calistir } from '../../scripts/ai/karsilastir-komut.ts';
import type { Belge } from '../../supabase/functions/asistan/arama.ts';
import { CEVAP_HARF, SURE } from '../../supabase/functions/asistan/cevapakisi.ts';
import { isle } from '../../supabase/functions/asistan/isle.ts';
import { type Istek, type Parca, type Saglayici, SaglayiciHatasi } from '../../supabase/functions/asistan/saglayici.ts';

const kok = join(__dirname, '../..'), oku = (y: string) => readFileSync(join(kok, y), 'utf8'), B = JSON.parse(oku('supabase/functions/asistan/bilgi.json')) as Belge[], K: string[] = [];
afterEach(() => { for (const k of K.splice(0)) rmSync(k, { recursive: true, force: true }); });
const SORU = 'süt neden ekşir', bekle = (ms: number) => new Promise((c) => setTimeout(c, ms));
type Akis = (i: Istek) => AsyncGenerator<Parca>;
const iptalBekle = (i: Istek) => new Promise<void>((_, r) => i.iptal.addEventListener('abort', () => r(new DOMException('x', 'AbortError')), { once: true }));
const servis = (a: Akis): Saglayici => ({ ad: 't', model: 'm', sor: a });
interface Sure { toplam?: number; ilk?: number }

async function canli(a: Akis, sure: Sure = {}, durdurMs?: number) {
  const js = (x: unknown) => new Response(JSON.stringify(x)), bitis: { p_sonuc: string; p_hata: string | null }[] = [];
  const getir = (async (u: string, i?: RequestInit) => { if (u.endsWith('_bitir')) bitis.push(JSON.parse(i!.body as string)); return js(u.endsWith('/user') ? { id: '20000000-0000-0000-0000-000000000002', app_metadata: {}, role: 'authenticated' } : u.endsWith('_baslat') ? { izin: true, id: 'k', kalan: 7 } : u.endsWith('_ayir') ? { izin: true, saglayici: 't', model: 'm' } : { kapandi: true, kalan: 7, dolu: null }); }) as typeof fetch;
  const r = await isle(new Request('http://f/', { method: 'POST', headers: { Authorization: 'Bearer J' }, body: JSON.stringify({ farm: '10000000-0000-0000-0000-000000000001', soru: SORU }) }), { url: 'http://sb', anon: 'A', servis: 'S', bilgi: B, getir, tekrar: [1], sure: sure.toplam, ilkSure: sure.ilk, saglayici: () => servis(a) });
  if (durdurMs !== undefined) { const o = r.body!.getReader(); await bekle(durdurMs); await o.cancel(); await bekle(5); return { hata: bitis[0].p_sonuc === 'iptal' ? 'iptal' : 'x', metin: null as string | null }; }
  let m = ''; for (const x of (await r.text()).split('\n\n').filter(Boolean).map((x) => JSON.parse(x.slice(6)))) m = x.t === 'parca' ? m + x.m : x.t === 'degistir' ? x.m : m;
  return { hata: bitis[0].p_sonuc === 'hata' ? bitis[0].p_hata : undefined, metin: bitis[0].p_sonuc === 'hata' ? null : m };
}
async function arac(a: Akis, sure: Sure = {}, durdurMs?: number) {
  const klasor = mkdtempSync(join(tmpdir(), 'agrovia-esit-')), d = new AbortController(), cikti: string[] = []; K.push(klasor); let n = 0;
  if (durdurMs !== undefined) void bekle(durdurMs).then(() => d.abort());
  const git = (akis: Akis, iptal?: AbortSignal) => calistir([klasor, '--liste', 'l.json'], { env: {}, simdi: Date.now, bekle: async () => undefined, yaz: (m) => cikti.push(m), oku: (y) => (y === 'l.json' ? JSON.stringify([{ no: 1, konu: 'x', soru: SORU, beklenen: 'genel' }]) : oku(y)), servis: () => { n++; return servis(akis); }, sure, iptal });
  const kod = await git(a, d.signal), D = () => JSON.parse(readFileSync(join(klasor, 'ham.json'), 'utf8')) as { kayit: Kayit[]; yarim?: { hata: string }[] };
  return { kod, k: D().kayit[0], D, git, cikti, cagri: () => n };
}
const UZUN = 'Süt sıcakta bekleyince ekşir ve bozulur. '.repeat(Math.ceil(CEVAP_HARF / 41) + 3);
const DURUM: [string, Akis, { hata?: string; gec?: string }, Sure?][] = [
  ['düzgün biten cevap', async function* () { yield { metin: '[G] Süt sıcakta ekşir.' }; yield { giris: 1, cikis: 1 }; }, {}],
  ['uzunluk sınırından sonra hata', async function* () { yield { metin: '[G] ' + UZUN }; throw new SaglayiciHatasi('saglayici'); }, { gec: 'saglayici' }],
  ['uzunluk sınırından sonra süre aşımı', async function* (i) { yield { metin: '[G] ' + UZUN }; await iptalBekle(i); }, { gec: 'zaman' }, { toplam: 40 }],
  ['yasak cümleden sonra hata', async function* () { yield { metin: '[G] Günde 20 cc penisilin yapın. ' }; yield { metin: 'Sonra ' }; throw new SaglayiciHatasi('sinir'); }, { gec: 'sinir' }],
  ['uzunluk sınırından sonra "kesildi" haberi', async function* () { yield { metin: '[G] ' + UZUN }; yield { kesildi: true }; }, {}],
  ['ilk sözden önce hata', async function* () { yield {}; throw new SaglayiciHatasi('saglayici'); }, { hata: 'saglayici' }],
  ['cevabın ortasında hata', async function* () { yield { metin: '[G] Süt sıcakta' }; throw new SaglayiciHatasi('saglayici'); }, { hata: 'saglayici' }],
  ['cevabın ortasında tanınmayan ağ hatası', async function* () { yield { metin: '[G] Süt' }; throw new TypeError('ağ'); }, { hata: 'saglayici' }],
  ['ilk söz gelmedi', async function* (i) { yield {}; await iptalBekle(i); }, { hata: 'zaman' }, { ilk: 30 }],
  ['toplam süre aşıldı', async function* (i) { yield { metin: '[G] Süt sıcakta. ' }; await iptalBekle(i); }, { hata: 'zaman' }, { toplam: 40, ilk: 20 }],
];
describe('canlı işlev ↔ karşılaştırma aracı', () => {
  it.each(DURUM)('%s', async (_, a, b, sure) => {
    const c = await canli(a, sure), t = await arac(a, sure);
    expect(c.hata).toBe(b.hata); expect(t.k.hata).toBe(b.hata); expect(t.k.gecHata).toBe(b.gec);
    if (!b.hata) expect(t.k.nihai).toBe(c.metin); else { expect(t.k.nihai).toBe(''); expect(t.D().yarim!.length).toBeGreaterThan(0); }
  });
  it('kullanıcı durdurur: iki yerde de "iptal"; araç yeni soru göndermez, sonra kaldığı yerden sürer ve yarım kalan deneme kayıtta kalır', async () => {
    const a: Akis = async function* (i) { yield { metin: '[G] Süt sıcakta. ' }; await iptalBekle(i); };
    expect((await canli(a, {}, 20)).hata).toBe('iptal');
    const t = await arac(a, {}, 20); expect(t.kod).toBe(2); expect(t.k.hata).toBe('iptal'); expect(t.cagri()).toBe(1); expect(t.cikti.join('\n')).toMatch(/Kullanıcı durdurdu/);
    expect(await t.git(DURUM[0][1])).toBe(0); expect(t.D().kayit.map((k) => k.hata)).toEqual([undefined, undefined]); expect(t.D().yarim).toMatchObject([{ hata: 'iptal' }]); expect(t.cagri()).toBe(3);
  });
  it('başlamadan durdurulmuşsa hiç istek gitmez', async () => { const t = await arac(DURUM[0][1], {}, undefined), d = new AbortController(); d.abort(); expect(t.cagri()).toBe(2); expect(await t.git(DURUM[0][1], d.signal)).toBe(0); expect(t.cagri()).toBe(2); });
  it('süre sınırları tek yerdedir', () => { expect(SURE).toEqual({ toplam: 45_000, ilk: 20_000 }); for (const f of ['supabase/functions/asistan/isle.ts', 'scripts/ai/karsilastir-komut.ts']) expect(oku(f)).not.toMatch(/45_?000|20_?000/); });
});
