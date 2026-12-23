/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Sürüm 5.3 – docs/ortak/inceleme_kayit_52.md bulgularının regresyon testleri. "[hata tekrarı]" yazanlar 5.2 kodunda (fc56d26) başarısız olur.
 * "Sekme": ayrı uygulama kopyası; depo ortak, sessionStorage her sekmenin KENDİSİNİNDİR (gerçek tarayıcıdaki gibi).
 * Gerçek iki sekmede: tests/e2e/ikisekme.js ve tests/e2e/kayitkaybi.js. Ters gün sırası: supabase/tests/kayit_kaybi_es_zaman.sh
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dosya82, kilitler, sahteDepo, sahteIdb } from './sahteDepo';
import type { sahteSunucu } from './sahteSunucu';
const s = vi.hoisted(() => ({ su: null as unknown as ReturnType<typeof sahteSunucu>, rpc: null as any, onay: [] as boolean[], soru: [] as string[] }));
vi.mock('../lib/supabase', async () => { const m = await import('./sahteSunucu'); s.su ??= m.sahteSunucu(); return { supabase: { from: s.su.istemci.from, rpc: (fn: string, a: any) => (fn.startsWith('koop') ? s.rpc : s.su.istemci.rpc)(fn, a) } }; });
vi.mock('../components/Onay', () => ({ onayla: async (m: string) => { s.soru.push(m); return s.onay.shift() ?? false; } }));
import { demoVeri, type Veri } from './kaynak';
import type { InekSutGirdi } from './yaz';
import { isoD, today } from '../lib/format';

const D = sahteDepo(), T = today(), t = isoD(T);
beforeEach(() => { D.sifirla(); s.su.sifirla(); s.onay = []; s.soru = []; vi.stubGlobal('localStorage', D.depo); vi.stubGlobal('sessionStorage', sahteDepo().depo); vi.stubGlobal('navigator', {}); });
afterEach(() => { vi.useRealTimers(); });

describe('E2 · "Vazgeç" bir sonraki kayıt için onay yerine geçmez', () => {
  function para(d82 = true, d78 = true) {
    const defter: number[] = [], islem = new Map<string, number>(), d = { giden: 0, sonra: null as any, once: null as any };
    const yok = (fn: string) => ({ data: null, error: { code: 'PGRST202', message: `Could not find the function public.${fn}` }, status: 404 });
    s.rpc = dosya82(async (fn, a) => {
      if (fn === 'koop_islem_sonuc') { if (!d78) return yok(fn); const n = islem.get(a.p_islem); return { data: { islem: a.p_islem, ...(n ? { durum: 'yazildi', sonuc: n } : { durum: 'kapatildi', halef: crypto.randomUUID() }) }, error: null, status: 200 }; }
      if (fn !== 'koop_cari_ekle_tek') return yok(fn);
      d.giden++; if (d.once) { const h = d.once; d.once = null; return h; }
      if (!islem.has(a.p_islem)) { islem.set(a.p_islem, a.p_satirlar.length); defter.push(...a.p_satirlar.map((x: any) => x.tutar)); }
      if (d.sonra) { const h = d.sonra; d.sonra = null; return h; }
      return { data: a.p_satirlar.length, error: null, status: 200 };
    }, (i) => islem.has(i), () => d82);
    return { defter, d };
  }
  const KOPUK = { data: null, error: { message: 'Failed to fetch' }, status: 0 }, RED = { data: null, error: { code: 'P0001', message: 'Tutar geçersiz' }, status: 400 };
  /** Gerçek cariGonder + koopPara + tekSefer; onay kutusunun cevapları s.onay */
  const sekme = async () => { vi.resetModules(); const P = await import('./koopPara'), C = await import('../components/cariGonder'), p = P.supabaseParaKaynak('k1', 'm1'); return (tutar = -500) => C.cariGonder(p, 'odeme', '2026-12-23', 'Kasım', [{ uyeId: 'u1', tutar }]); };
  const ayriDepo = () => { const h = new AsyncLocalStorage<Storage>(); vi.stubGlobal('localStorage', new Proxy({}, { get: (_, k) => { const d: any = h.getStore() ?? D.depo, x = d[k]; return typeof x === 'function' ? x.bind(d) : x; } })); return (m = sahteDepo().depo) => <X,>(is: () => X) => h.run(m, is); };
  const son = (n: number) => Array<number>(n).fill(-500);

  it('[hata tekrarı] başka cihazda yazılmış aynı ödeme: Vazgeç → yeniden Kaydet HER SEFERİNDE sorar; Evet yalnız bir ek ödeme yazar', async () => {
    const yeni = ayriDepo(), da = yeni(), dc = yeni(), { defter } = para(), A = await sekme(), C = await sekme(), c = () => dc(() => C());
    expect(await da(() => A())).toBe(1);
    for (let i = 1; i <= 3; i++) { expect(await c()).toBeNull(); expect(s.soru).toHaveLength(i); expect(defter).toEqual(son(1)); }
    s.onay = [true]; expect(await c()).toBe(1); expect(s.soru).toHaveLength(4); expect(defter).toEqual(son(2));
    expect(await c()).toBeNull(); expect(s.soru).toHaveLength(5); expect(defter).toEqual(son(2)); // onay harcandı
  });
  it('[hata tekrarı] aynı depoyu gören ikinci sekmede de; başka tutarlı ödeme sorulmaz', async () => {
    const { defter } = para(), A = await sekme(), C = await sekme(); await A();
    expect(await C()).toBeNull(); expect(await C()).toBeNull(); expect(s.soru).toHaveLength(2); expect(defter).toEqual(son(1));
    expect(await C(-600)).toBe(1); expect(s.soru).toHaveLength(2);
  });
  it.each([[true, true], [false, true], [false, false]])('[hata tekrarı] cevabı kaybolan ödeme (82. dosya %s, 78. dosya %s): Vazgeç → Kaydet yeniden sorar, Evet bir kez yazar', async (d82, d78) => {
    vi.stubGlobal('navigator', { locks: kilitler() }); vi.stubGlobal('indexedDB', sahteIdb());
    const { defter, d } = para(d82, d78), A = await sekme(); d.sonra = KOPUK; await expect(A()).rejects.toThrow('yazılmış olabilir');
    expect(await A()).toBeNull(); expect(await A()).toBeNull(); expect(s.soru).toHaveLength(2); expect(defter).toEqual(son(1));
    const Y = await sekme(); expect(await Y()).toBeNull(); expect(defter).toEqual(son(1)); // yenilenen sayfa da bilir
    s.onay = [true]; expect(await A()).toBe(1); expect(defter).toEqual(son(2));
  });
  it('[hata tekrarı] kilit de 82. dosya da yok: Vazgeç sonraki denemeye izin vermez, hiçbir ödeme gitmez; Evet yalnız bir gönderim', async () => {
    const { defter, d } = para(false), A = await sekme();
    for (let i = 1; i <= 3; i++) { expect(await A()).toBeNull(); expect(s.soru).toHaveLength(i); } expect(d.giden).toBe(0);
    s.onay = [true]; expect(await A()).toBe(1); expect(await A()).toBeNull(); expect(defter).toEqual(son(1));
  });
  it('[hata tekrarı] telefondaki izler okunamıyorken de Vazgeç izin sayılmaz', async () => {
    const { d } = para(), A = await sekme(); D.ayar.oku = () => { throw new Error('okunamadı'); };
    for (let i = 1; i <= 2; i++) { expect(await A()).toBeNull(); expect(s.soru).toHaveLength(i); } expect(d.giden).toBe(0);
  });
  it('[hata tekrarı] "Evet"ten sonra sunucu reddederse ya da bağlantı koparsa onay harcanmıştır: yeniden sorulur', async () => {
    const yeni = ayriDepo(), da = yeni(), dc = yeni(), { defter, d } = para(), A = await sekme(), C = await sekme(); await da(() => A());
    s.onay = [true]; d.once = RED; await expect(dc(() => C())).rejects.toMatchObject({ message: 'Tutar geçersiz' });
    expect(await dc(() => C())).toBeNull(); expect(s.soru).toHaveLength(2);
    s.onay = [true]; d.once = KOPUK; await expect(dc(() => C())).rejects.toThrow('yazılmış olabilir');
    expect(await dc(() => C())).toBeNull(); expect(s.soru).toHaveLength(4); expect(defter).toEqual(son(1));
  });
  it('[hata tekrarı] onay yalnız sorulan içerik içindir: tutar değişirse o onayla gitmez', async () => {
    const { d } = para(false), S = await (async () => { vi.resetModules(); const P = await import('./koopPara'); return P.supabaseParaKaynak('k1', 'm1'); })();
    const ode = (tutar: number) => S.cariEkle('odeme', '2026-12-23', '', [{ uyeId: 'u1', tutar }]).then((r) => r, (e) => e), e = await ode(-500);
    e.onayla(); expect((await ode(-700)).name).toBe('Error'); expect(d.giden).toBe(0); expect(await ode(-500)).toBeInstanceOf(Error); expect(d.giden).toBe(0);
  });
  it('[hata tekrarı] Kaydet\'e iki kez basılır, ikincisi sorulup vazgeçilir; sonraki aynı kayıt yeniden sorulur', async () => {
    vi.stubGlobal('navigator', { locks: kilitler() }); vi.stubGlobal('indexedDB', sahteIdb()); const { defter } = para(), A = await sekme();
    expect(await Promise.all([A(), A()])).toEqual([1, null]); expect(await A()).toBeNull(); expect(s.soru).toHaveLength(2); expect(defter).toEqual(son(1));
  });
});

describe('E4 · iki açık sekme, ayrı sessionStorage: silinen ya da gönderilen kayıt öteki sekmeden gitmez', () => {
  beforeEach(() => { vi.stubGlobal('navigator', { locks: kilitler() }); vi.stubGlobal('indexedDB', sahteIdb()); });
  const K = 'agrovia_bekleyen_k_f', A = `${K}#A`, KAYIT = { tur: 'inekSut', g: { tarih: T, sagim: 'sabah', olcumler: [{ hayvanId: 'h', litre: 5, ilacli: false, onceki: null, ilacliOnceki: false }], buzagi: 0, harici: 0, dokulen: 0, ilacliOnay: false, onceki: null } as InekSutGirdi, id: 'A', zaman: 1 };
  const boyut = () => [...D.m].reduce((n, [k, v]) => n + k.length + v.length, 0);
  const kota = (n: number) => { D.ayar.yaz = (k, v) => { if (boyut() - (D.m.has(k) ? k.length + D.m.get(k)!.length : 0) + k.length + v.length > n) throw new Error('kota'); }; };
  /** Her çağrı kendi sessionStorage'ıyla çalışır; sekmenin deposu yenilemede korunur (depo verilirse) */
  const sekme = async (ses = sahteDepo().depo) => {
    vi.stubGlobal('sessionStorage', ses); vi.resetModules(); const X = await import('./bekleyen');
    const ic = <R,>(is: () => R): R => { vi.stubGlobal('sessionStorage', ses); return is(); };
    return { ses, sil: () => ic(() => X.sorunluSil('k', 'f', 'A')), gonder: () => ic(() => X.bekleyenleriGonder('k', 'f', veri)), say: () => ic(() => X.bekleyenler('k', 'f').length), yarim: () => ic(() => X.tamamlanmayanSayisi('k', 'f')) };
  };
  const veri = async (): Promise<Veri> => { const v = demoVeri('D'); v.isletme.id = 'f'; v.benId = 'k'; v.kaynak = 'supabase'; delete v.sut[t]; v.inekSut = []; return v; };
  const gonderim = () => s.su.cagri.filter((c) => c.startsWith('inek_sut')).length;
  /** Eski liste var, A henüz kopyalanmamış; telefonda yalnız A'nın kendi anahtarına küçük işaret sığacak kadar yer var */
  const dar = () => { D.m.set(K, JSON.stringify([KAYIT])); D.m.set('baska', 'x'.repeat(1000)); kota(boyut() + A.length + 7); };

  for (const once of ['yazmayan önce', 'silen önce'] as const)
    it(`[hata tekrarı] yavaş sekmenin geç kopyası + yer açılması, yenileme sırası: ${once}`, async () => {
      dar(); const yavas = await sekme(), silen = await sekme();
      expect(await silen.sil()).toBe('silindi'); D.ayar.yaz = null; D.m.set(A, JSON.stringify(KAYIT)); // yavaş sekme, silmeden önce okuduğu kaydı şimdi yazar
      expect(yavas.say()).toBe(0); expect(await yavas.gonder()).toBeNull(); expect(gonderim()).toBe(0);
      D.m.set(A, JSON.stringify(KAYIT));
      for (const x of once === 'silen önce' ? [silen, yavas] : [yavas, silen]) { const y = await sekme(x.ses); expect(y.say()).toBe(0); await y.gonder(); expect(y.yarim()).toBe(0); }
      const z = await sekme(); expect(z.say()).toBe(0); expect(gonderim()).toBe(0); // yeni açılan sekme de
    });
  it('[hata tekrarı] hiç yer yokken: silme "olmadı" der ve HİÇBİR ŞEY değişmez; bütün sekmeler aynı şeyi görür, otomatik gönderim durur', async () => {
    dar(); kota(boyut() + 5); const a = await sekme(), b = await sekme(), once = JSON.stringify([...D.m]);
    expect(await a.sil()).toBe('silinemedi'); expect(JSON.stringify([...D.m])).toBe(once); expect([a.say(), b.say()]).toEqual([1, 1]);
    const r = await b.gonder(); expect(r).toMatchObject({ gonderilen: 0, kaldi: 1 }); expect(r!.hatalar[0]).toContain('yer'); expect(gonderim()).toBe(0);
    D.ayar.yaz = null; expect(await a.sil()).toBe('silindi'); expect([a.say(), b.say()]).toEqual([0, 0]); await b.gonder(); expect(gonderim()).toBe(0);
  });
  it('[hata tekrarı] gönderim sürerken yer biterse de bitiş yazılır: öteki sekme yeniden göndermez', async () => {
    D.m.set(K, JSON.stringify([KAYIT])); const a = await sekme(), b = await sekme(); s.su.ayar.araya = () => { kota(boyut()); };
    expect((await a.gonder())!.gonderilen).toBe(1); const n = gonderim(); D.ayar.yaz = null; D.m.set(A, JSON.stringify(KAYIT)); expect(b.say()).toBe(0); await b.gonder(); expect(gonderim()).toBe(n);
  });
  it('öteki sekme gönderirken bu sekme aynı kaydı göndermez; bağlantısı kopan gönderim iz bırakmaz', async () => {
    D.m.set(K, JSON.stringify([KAYIT])); const a = await sekme(), b = await sekme(); let ic: unknown; s.su.ayar.araya = () => { ic = b.gonder(); };
    expect((await a.gonder())!.gonderilen).toBe(1); await ic; expect(gonderim()).toBe(1); await b.gonder(); expect(gonderim()).toBe(1);
    D.sifirla(); s.su.sifirla(); D.m.set(K, JSON.stringify([KAYIT])); const c = await sekme(), d = await sekme(); s.su.ayar.hata = { code: '', message: 'Failed to fetch' }; await c.gonder(); expect(c.say()).toBe(1);
    const im = [...D.m.keys()].filter((k) => /^agrovia_[by][^e]/.test(k) && !k.startsWith(K)); expect(im).toEqual([]); // başarısız gönderim işaretini kaldırır
    s.su.ayar.hata = null; await a.gonder(); expect(d.say()).toBe(0);
  });
  it('eski listede olmayan yeni kayıt, telefon doluyken de silinir ve gönderilir (işarete gerek yoktur)', async () => {
    for (const yap of ['sil', 'gonder'] as const) {
      D.sifirla(); D.m.set(K, '[]'); D.m.set(A, JSON.stringify(KAYIT)); kota(boyut()); const a = await sekme(), b = await sekme();
      expect(yap === 'sil' ? await a.sil() === 'silindi' : (await a.gonder())!.gonderilen === 1).toBe(true); D.ayar.yaz = null; expect([a.say(), b.say(), (await sekme()).say()]).toEqual([0, 0, 0]); expect([...D.m.keys()]).toEqual([K]);
    }
  });
  it('iki sekme aynı anda göndermeye kalkarsa yalnız biri gönderir', async () => {
    D.m.set(K, JSON.stringify([KAYIT])); const a = await sekme(), b = await sekme(), r = await Promise.all([a.gonder(), b.gonder()]);
    expect(r.reduce((n, x) => n + (x?.gonderilen ?? 0), 0)).toBe(1); expect(gonderim()).toBe(1); expect([a.say(), b.say()]).toEqual([0, 0]);
  });
});

describe('E1 · veritabanı kilitlenmesi (40P01) kaydı kaybettirmez', () => {
  beforeEach(() => { vi.stubGlobal('navigator', { locks: kilitler() }); vi.stubGlobal('indexedDB', sahteIdb()); });
  const K = 'agrovia_bekleyen_k_f', KILIT = { code: '40P01', message: 'deadlock detected' };
  const G = { tarih: T, sagim: 'sabah', olcumler: [{ hayvanId: 'h', litre: 5, ilacli: false, onceki: null, ilacliOnceki: false }], buzagi: 0, harici: 0, dokulen: 0, ilacliOnay: false, onceki: null } as InekSutGirdi;
  const veri = async (): Promise<Veri> => { const v = demoVeri('D'); v.isletme.id = 'f'; v.benId = 'k'; v.kaynak = 'supabase'; delete v.sut[t]; v.inekSut = []; return v; };
  it('[hata tekrarı] geçiciyse baştan okunup yeniden yazılır', async () => {
    vi.resetModules(); const Y = await import('./yaz'); s.su.ayar.hata = KILIT; setTimeout(() => { s.su.ayar.hata = null; }, 30);
    expect(await Y.yazici(await veri(), () => undefined, async () => undefined).inekSutKaydet(G)).toBeNull(); expect(s.su.olcum).toHaveLength(1);
  });
  it('[hata tekrarı] sürüyorsa sınırlı denenir; kayıt "bakılması gereken" olmaz, bekleyen olarak durur ve sonra gider', async () => {
    vi.resetModules(); const X = await import('./bekleyen'); X.bekleyenEkle('k', 'f', { tur: 'inekSut', g: G }); s.su.ayar.hata = KILIT;
    await X.bekleyenleriGonder('k', 'f', veri); expect(s.su.cagri.filter((c) => c.startsWith('inek_sut')).length).toBeLessThanOrEqual(5); expect(X.bekleyenler('k', 'f')).toHaveLength(1); expect(X.sorunlular('k', 'f')).toEqual([]);
    s.su.ayar.hata = null; expect((await X.bekleyenleriGonder('k', 'f', veri))!.gonderilen).toBe(1); expect([...D.m.keys()].filter((k) => k.startsWith(K))).toEqual([]);
  });
});
