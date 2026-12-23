/**
 * Sürüm 5.5 – docs/ortak/inceleme_kayit_54.md bulgularının regresyon testleri. "[hata tekrarı]" yazanlar 5.4 kodunda (b8be296) başarısız olur.
 * Sekmeler ayrı uygulama kopyasıdır; localStorage, Web Locks ve IndexedDB ortaktır. `kilit` yalnız o sekmenin kilit isteğini bozar.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { kilitler, sahteDepo, sahteIdb } from './sahteDepo';
import type { sahteSunucu } from './sahteSunucu';
const s = vi.hoisted(() => ({ su: null as unknown as ReturnType<typeof sahteSunucu>, gec: 0 }));
vi.mock('../lib/supabase', async () => { const m = await import('./sahteSunucu'); s.su ??= m.sahteSunucu(); return { supabase: { from: s.su.istemci.from, rpc: async (fn: string, a: never) => { const r = await s.su.istemci.rpc(fn, a); if (s.gec) await new Promise((c) => setTimeout(c, s.gec)); return r; } } }; });
import { demoVeri, type Veri } from './kaynak';
import { isoD, today } from '../lib/format';
import { tekrarci } from '../lib/tekrar';


const D = sahteDepo(), T = today(), t = isoD(T), K = 'agrovia_bekleyen_k_f', A = `${K}#A`;
const HAM = JSON.stringify({ tur: 'inekSut', g: { tarih: T, sagim: 'sabah', olcumler: [{ hayvanId: 'h', litre: 5, ilacli: false, onceki: null, ilacliOnceki: false }], buzagi: 0, harici: 0, dokulen: 0, ilacliOnay: false, onceki: null }, id: 'A', zaman: 1 });
const veri = async (): Promise<Veri> => { const v = demoVeri('D'); v.isletme.id = 'f'; v.benId = 'k'; v.kaynak = 'supabase'; delete v.sut[t]; v.inekSut = []; return v; };
const giden = () => s.su.cagri.filter((c) => c.startsWith('inek_sut')).length;
let ortak: ReturnType<typeof kilitler>, idb: ReturnType<typeof sahteIdb>;
const RED = { request: () => Promise.reject(new DOMException('izin yok', 'SecurityError')) };
let denenen: string[] = [];
type Yontem = 'kilit' | 'red' | 'yok';
/** Her sekmenin kendi tarayıcı koşulu vardır: kilit isteği anında navigator ve indexedDB o sekmeninkine çevrilir */
const sekme = async (yontem: Yontem, idbVar = true) => {
  const nav = yontem === 'yok' ? {} : { locks: yontem === 'red' ? RED : ortak }, depo = { open: () => { if (!idbVar) throw new Error('kapalı'); return idb.open(); } };
  vi.resetModules();
  vi.doMock('../lib/sahiplik', async (asil) => { const M = await asil<typeof import('../lib/sahiplik')>(); return { sahiplen: (ad: string, is: (hala: () => Promise<boolean>) => Promise<unknown>, zorla?: boolean) => { vi.stubGlobal('navigator', nav); vi.stubGlobal('indexedDB', depo); denenen.push(yontem); return M.sahiplen(ad, is, zorla); } }; });
  const X = await import('./bekleyen'); vi.doUnmock('../lib/sahiplik');
  return { sil: (zorla = false) => X.sorunluSil('k', 'f', 'A', zorla), gonder: (getir = veri, zorla = false) => X.bekleyenleriGonder('k', 'f', getir, zorla), say: () => X.bekleyenler('k', 'f').length };
};
beforeEach(() => { denenen = []; D.sifirla(); s.su.sifirla(); s.gec = 0; ortak = kilitler(); idb = sahteIdb(); vi.stubGlobal('localStorage', D.depo); vi.stubGlobal('sessionStorage', sahteDepo().depo); D.m.set(A, HAM); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Sekmeler farklı kilit yöntemi kullanıyor (5.4 incelemesi, bulgu 1)', () => {
  for (const [bir, iki] of [['kilit', 'red'], ['kilit', 'yok'], ['red', 'kilit'], ['yok', 'kilit'], ['red', 'yok'], ['kilit', 'kilit']] as [Yontem, Yontem][]) {
    it(`${bir === iki ? '' : bir === 'red' && iki === 'yok' ? '' : '[hata tekrarı] '}gönderen: ${bir}, silen: ${iki} → istek yoldayken "silindi" denmez`, async () => {
      const a = await sekme(bir), b = await sekme(iki); s.gec = 120; let sil: Promise<unknown> | null = null; s.su.ayar.araya = () => { sil ??= b.sil(); };
      expect((await a.gonder())!.gonderilen).toBe(1); expect(await sil).toBe('gonderiliyor'); expect([giden(), a.say(), b.say()]).toEqual([1, 0, 0]);
    });
  }
  it('[hata tekrarı] üç sekme, biri kilitli, ikisi kilitsiz, aynı anda gönderir: yazıcı bir kez çağrılır', async () => {
    const L = [await sekme('kilit'), await sekme('red'), await sekme('yok')]; s.gec = 120;
    const r = await Promise.all(L.map((x) => x.gonder())); expect(giden()).toBe(1); expect(r.reduce((n, x) => n + (x?.gonderilen ?? 0), 0)).toBe(1); expect(L.map((x) => x.say())).toEqual([0, 0, 0]); expect(denenen).toEqual(['kilit', 'red', 'yok']);
  });
});
describe('Ortak karar verilemiyorsa silme de gönderim de durur (bulgu 2)', () => {
  it('[hata tekrarı] ortak depo açılamıyor: Sil "silindi" demez, kayıt durur; depo gelince silinir', async () => {
    const a = await sekme('kilit', false), b = await sekme('yok', false); expect([await a.sil(), await b.sil()]).toEqual(['sahipsiz', 'sahipsiz']); expect(D.m.get(A)).toBe(HAM);
    expect((await a.gonder())!.hatalar[0]).toContain('telefonda duruyor'); expect(giden()).toBe(0); expect(await (await sekme('yok')).sil()).toBe('silindi'); expect((await sekme('yok')).say()).toBe(0);
  });
  it('[hata tekrarı] öteki sekme gönderirken silenin iki yöntemi de kapalı: "silindi" denmez', async () => {
    const a = await sekme('yok'), b = await sekme('red', false); s.gec = 120; let sil: Promise<unknown> | null = null; s.su.ayar.araya = () => { sil ??= b.sil(); };
    expect((await a.gonder())!.gonderilen).toBe(1); expect(await sil).toBe('sahipsiz'); expect(giden()).toBe(1);
  });
});
describe('Kapanan ve donan sekmenin sahipliği', () => {
  const birak = (kilitli: boolean, once: number) => idb.m.set(A, { kim: 'eski', son: Date.now() - once, kilitli });
  it('kilitle yazıp kapanan sekme beklenmez; kilitsiz yazanın süresi beklenir', async () => {
    birak(true, 1000); expect((await (await sekme('kilit')).gonder())!.gonderilen).toBe(1);
    D.m.set(A, HAM); birak(false, 1000); const b = await sekme('kilit'); expect((await b.gonder())!.gonderilen).toBe(0); expect(await b.sil()).toBe('gonderiliyor');
    birak(false, 679_000); expect(await b.sil()).toBe('gonderiliyor'); birak(false, 681_000); expect((await b.gonder())!.gonderilen).toBe(1);
  });
});
describe('5.5 ara incelemesi (ChatGPT/Codex, 23 Aralık 2026)', () => {
  it('[hata tekrarı] kilidi tutan sekme 10 dakikadan uzun donarsa kilidi reddedilen sekme kaydı devralmaz; bir gün sonra devralır', async () => {
    const b = await sekme('red'), c = await sekme('yok'), yaz = (once: number) => idb.m.set(A, { kim: 'donuk', son: Date.now() - once, kilitli: true });
    for (const x of [b, c]) { yaz(3_600_000); expect(await x.sil()).toBe('gonderiliyor'); expect((await x.gonder())!.gonderilen).toBe(0); } expect(giden()).toBe(0);
    yaz(86_481_000); expect((await b.gonder())!.gonderilen).toBe(1);
  });
  it('[hata tekrarı] son uzatmadan 15 sn sonra başlayan 9 dk 50 sn donmada kayıt devralınmaz; 10 dakikalık söz donmanın başından geçerlidir', async () => {
    const b = await sekme('yok'), c = await sekme('kilit');
    for (const x of [b, c]) for (const once of [15_000 + 590_000, 19_999 + 600_000]) { idb.m.set(A, { kim: 'donuk', son: Date.now() - once, kilitli: false }); expect(await x.sil()).toBe('gonderiliyor'); expect((await x.gonder())!.gonderilen).toBe(0); }
    expect(giden()).toBe(0);
  });
  it('[hata tekrarı] sahiplik yokken sunucudan veri istenmez', async () => {
    const X = await sekme('yok', false), getir = vi.fn(veri); await X.gonder(getir); expect(getir).not.toHaveBeenCalled(); expect(X.say()).toBe(1);
  });
  it('[hata tekrarı] depo kalıcı bozuk: yalnız kullanıcı onayıyla (zorla) gönderilir ya da silinir', async () => {
    const X = await sekme('kilit', false); expect((await X.gonder(veri, true))!.gonderilen).toBe(1); expect([giden(), X.say()]).toEqual([1, 0]);
    D.m.set(A, HAM); expect(await X.sil(true)).toBe('silindi'); expect([giden(), X.say()]).toEqual([1, 0]);
  });
  for (const [ad, kilitli, sure] of [['kilitsiz', false, 681_000], ['kilitli', true, 86_481_000]] as const)
    it(`[hata tekrarı] ${ad} gönderen, sunucu verisini beklerken donup süresini aşarsa ve kayıt silinirse uyanınca göndermez`, async () => {
      const a = await sekme(kilitli ? 'kilit' : 'yok'), b = await sekme('yok'); let r: unknown;
      const g = await a.gonder(async () => { const x = idb.m.get(A)!; idb.m.set(A, { ...x, son: x.son - sure }); r = await b.sil(); return veri(); });
      expect(r).toBe('silindi'); expect([g!.gonderilen, giden(), a.say()]).toEqual([0, 0, 0]);
    });
  it('zorla, başka sekmenin tuttuğu bilinen kaydı elinden almaz', async () => {
    idb.m.set(A, { kim: 'baska', son: Date.now(), kilitli: false }); const X = await sekme('yok'); expect(await X.sil(true)).toBe('gonderiliyor'); expect((await X.gonder(veri, true))!.gonderilen).toBe(0);
  });
});
describe('Kendiliğinden tekrar (bulgu 3)', () => {
  beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });
  it('aralık 15 sn, 30 sn, 1 dk… 5 dakikada kalır; tek zamanlayıcı kurulur', () => {
    const an: number[] = [], bas = Date.now(), T1 = tekrarci(() => { an.push((Date.now() - bas) / 1000); T1.kur(); T1.kur(); }); T1.kur(); T1.kur();
    vi.advanceTimersByTime(1_100_000); expect(an).toEqual([15, 45, 105, 225, 465, 765, 1065]);
  });
  it('yeni kayıtta aralık kısalır, iş bitince durur, çıkıştan sonra hiç çalışmaz', () => {
    const is = vi.fn(), T1 = tekrarci(is); T1.kur(); vi.advanceTimersByTime(15_000); T1.kur(); vi.advanceTimersByTime(10_000); T1.kur(true); vi.advanceTimersByTime(15_000); expect(is.mock.calls).toEqual([[1], [1]]);
    T1.kur(); T1.birak(); vi.advanceTimersByTime(600_000); expect(is).toHaveBeenCalledTimes(2); T1.kur(); T1.kapat(); T1.kur(); T1.kur(true); vi.advanceTimersByTime(600_000); expect(is).toHaveBeenCalledTimes(2);
  });
});
