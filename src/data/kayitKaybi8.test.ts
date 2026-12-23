/**
 * Sürüm 5.4 – docs/ortak/inceleme_kayit_53.md bulgularının regresyon testleri. "[hata tekrarı]" yazanlar 5.3 kodunda (5c15634) başarısız olur.
 * Sıralar depolama çağrısında durdurularak zorlanır; "sekme" ayrı uygulama kopyasıdır, kilit ve localStorage ortaktır.
 * Gerçek Chromium'daki karşılıkları: tests/e2e/ikisekme.js. Karışık kilit yöntemleri: kayitKaybi9.test.ts
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { kilitler, sahteDepo, sahteIdb } from './sahteDepo';
import type { sahteSunucu } from './sahteSunucu';
const s = vi.hoisted(() => ({ su: null as unknown as ReturnType<typeof sahteSunucu>, gec: 0 }));
vi.mock('../lib/supabase', async () => { const m = await import('./sahteSunucu'); s.su ??= m.sahteSunucu(); return { supabase: { from: s.su.istemci.from, rpc: async (fn: string, a: never) => { const r = await s.su.istemci.rpc(fn, a); if (s.gec) await new Promise((c) => setTimeout(c, s.gec)); return r; } } }; });
import { demoVeri, type Veri } from './kaynak';
import { isoD, today } from '../lib/format';

const D = sahteDepo(), T = today(), t = isoD(T), K = 'agrovia_bekleyen_k_f', A = `${K}#A`;
const KAYIT = { tur: 'inekSut', g: { tarih: T, sagim: 'sabah', olcumler: [{ hayvanId: 'h', litre: 5, ilacli: false, onceki: null, ilacliOnceki: false }], buzagi: 0, harici: 0, dokulen: 0, ilacliOnay: false, onceki: null }, id: 'A', zaman: 1 };
const HAM = JSON.stringify(KAYIT);
const boyut = () => [...D.m].reduce((n, [k, v]) => n + k.length + v.length, 0);
const kota = (n: number) => { D.ayar.yaz = (k, v) => { if (boyut() - (D.m.has(k) ? k.length + D.m.get(k)!.length : 0) + k.length + v.length > n) throw new Error('kota'); }; };
const veri = async (): Promise<Veri> => { const v = demoVeri('D'); v.isletme.id = 'f'; v.benId = 'k'; v.kaynak = 'supabase'; delete v.sut[t]; v.inekSut = []; return v; };
const giden = () => s.su.cagri.filter((c) => c.startsWith('inek_sut')).length;
const sekme = async () => { vi.resetModules(); const X = await import('./bekleyen'); return { sil: async () => X.sorunluSil('k', 'f', 'A'), gonder: () => X.bekleyenleriGonder('k', 'f', veri), say: () => X.bekleyenler('k', 'f').length }; };
/** Gönderenin kayıt için yazdığı ilk ortak işaretten (kaydın kendi anahtarı değil) hemen önce bir kez çalışır */
const isarettenOnce = (is: () => void) => { let oldu = false; D.ayar.yaz = (k) => { if (!oldu && k.endsWith('#A') && k !== A) { oldu = true; is(); } }; return () => oldu; };
beforeEach(() => { D.sifirla(); s.su.sifirla(); s.gec = 0; vi.stubGlobal('localStorage', D.depo); vi.stubGlobal('sessionStorage', sahteDepo().depo); vi.stubGlobal('navigator', { locks: kilitler() }); vi.stubGlobal('indexedDB', sahteIdb()); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('Silme ile gönderim aynı anda (inceleme 5.3, yayın engeli)', () => {
  it('[hata tekrarı] silme ve geç kopya, gönderenin işaretinden hemen önceye girer: "silindi" denmişse kayıt gönderilmez, gönderildiyse "silindi" denmez', async () => {
    D.m.set(K, JSON.stringify([KAYIT])); D.m.set(A, HAM); const a = await sekme(), b = await sekme(); let sil: Promise<unknown> | null = null;
    const oldu = isarettenOnce(() => { sil = b.sil(); D.m.set(A, HAM); }); await a.gonder(); expect(oldu()).toBe(true);
    const r = await sil; expect([r, giden()]).toEqual(['gonderiliyor', 1]); expect([a.say(), b.say()]).toEqual([0, 0]);
  });
  it('[hata tekrarı] istek yoldayken silme: "silindi" denmez, kayıt bir kez yazılır', async () => {
    D.m.set(K, '[]'); D.m.set(A, HAM); const a = await sekme(), b = await sekme(); let sil: Promise<unknown> | null = null; s.su.ayar.araya = () => { sil ??= b.sil(); };
    expect((await a.gonder())!.gonderilen).toBe(1); expect(await sil).toBe('gonderiliyor'); expect(giden()).toBe(1);
  });
  it('[hata tekrarı] gönderilip kapanan kayda sonradan basılan Sil: "silindi" demez', async () => {
    D.m.set(K, JSON.stringify([KAYIT])); const a = await sekme(), b = await sekme(); await a.gonder(); D.m.set(A, HAM); expect(await b.sil()).toBe('yok'); expect(giden()).toBe(1);
  });
  it('silme önce kesinleşirse sonraki gönderim, geç kopya ve yenilemeye rağmen başlamaz', async () => {
    D.m.set(K, JSON.stringify([KAYIT])); const a = await sekme(), b = await sekme(), g = b.sil().then((r) => { D.m.set(A, HAM); return r; }), h = a.gonder();
    expect(await g).toBe('silindi'); await h; await a.gonder(); expect((await sekme()).say()).toBe(0); await b.gonder(); expect(giden()).toBe(0);
  });
  it('bağlantı koparsa sahiplik bırakılır: kayıt durur, sonra silinebilir', async () => {
    D.m.set(K, JSON.stringify([KAYIT])); const a = await sekme(), b = await sekme(); s.su.ayar.hata = { code: '', message: 'Failed to fetch' }; await a.gonder();
    expect(b.say()).toBe(1); expect([...D.m.keys()].sort()).toEqual([K, A]); expect(await b.sil()).toBe('silindi'); s.su.ayar.hata = null; const n = giden(); await a.gonder(); expect(giden()).toBe(n);
  });
});
describe('Dolu depo ve iki eşzamanlı gönderim (inceleme 5.3, ek bulgu)', () => {
  for (const [ad, liste] of [['yalnız kendi anahtarında', '[]'], ['eski liste hiç yok', null]] as const)
    it(`[hata tekrarı] yeni kayıt ${ad}, telefon dolu, cevap geç gelir: yazıcı bir kez çağrılır`, async () => {
      if (liste) D.m.set(K, liste); D.m.set(A, HAM); kota(boyut()); const a = await sekme(), b = await sekme(); s.gec = 95;
      const r = await Promise.all([a.gonder(), b.gonder()]); expect(giden()).toBe(1); expect(r.reduce((n, x) => n + (x?.gonderilen ?? 0), 0)).toBe(1); expect([a.say(), b.say()]).toEqual([0, 0]);
    });
  it('sahiplik hiç alınamıyorsa kayıt gönderilmez, telefonda durur ve nedeni söylenir', async () => {
    vi.stubGlobal('navigator', {}); vi.stubGlobal('indexedDB', undefined); D.m.set(A, HAM); const a = await sekme(), r = await a.gonder();
    expect(giden()).toBe(0); expect(r).toMatchObject({ gonderilen: 0, kaldi: 1 }); expect(r!.hatalar[0]).toContain('telefonda duruyor');
    vi.stubGlobal('navigator', { locks: kilitler() }); vi.stubGlobal('indexedDB', sahteIdb()); expect((await a.gonder())!.gonderilen).toBe(1);
  });
});
