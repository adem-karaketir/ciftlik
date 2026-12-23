/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Sürüm 5.2 – docs/ortak/inceleme_kayit_51.md bulgularının regresyon testleri (dört yayın engeli).
 * "[hata tekrarı]" yazanlar 5.1 kodunda (d8e0505) başarısız olur. "Sekme": aynı depoyu paylaşan ayrı uygulama kopyası.
 * Aynı anda iki GERÇEK sekme ve adresteki doğrulanmamış bağlantı: tests/e2e/ikisekme.js ve tests/e2e/ortaktelefon.js
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dosya82, kilitler, sahteDepo, sahteIdb } from './sahteDepo';
import type { sahteSunucu } from './sahteSunucu';
const s = vi.hoisted(() => ({ su: null as unknown as ReturnType<typeof sahteSunucu>, rpc: null as any }));
vi.mock('../lib/supabase', async () => { const m = await import('./sahteSunucu'); s.su ??= m.sahteSunucu(); return { supabase: { from: s.su.istemci.from, rpc: (fn: string, a: any) => (fn.startsWith('koop') ? s.rpc : s.su.istemci.rpc)(fn, a) } }; });
import type * as B from './bekleyen';
import { demoVeri, type Veri } from './kaynak';
import { yazici, type InekSutGirdi, type SutGirdi } from './yaz';
import { ilacliFarklari } from '../domain/sutFark';
import { baglantidaCikisiBitir } from '../lib/cikis';
import { isoD, today } from '../lib/format';

const D = sahteDepo(), T = today(), t = isoD(T);
beforeEach(() => { D.sifirla(); s.su.sifirla(); vi.stubGlobal('localStorage', D.depo); vi.stubGlobal('sessionStorage', sahteDepo().depo); vi.stubGlobal('navigator', {}); });
afterEach(() => { vi.useRealTimers(); });

describe('E2 · tarayıcı kilidi olmadan da aynı ödeme iki kez yazılmaz', () => {
  function para(d82: boolean) {
    const defter: number[] = [], islem = new Map<string, number>(), d = { d82, giden: 0, bekle: 5 };
    s.rpc = dosya82(async (fn, a) => {
      if (fn === 'koop_islem_sonuc') { const n = islem.get(a.p_islem); return { data: { islem: a.p_islem, ...(n ? { durum: 'yazildi', sonuc: n } : { durum: 'kapatildi', halef: crypto.randomUUID() }) }, error: null, status: 200 }; }
      if (fn !== 'koop_cari_ekle_tek') return { data: null, error: { code: 'PGRST202', message: `Could not find the function public.${fn}` }, status: 404 };
      d.giden++; await new Promise((r) => setTimeout(r, d.bekle));
      if (!islem.has(a.p_islem)) { islem.set(a.p_islem, a.p_satirlar.length); defter.push(...a.p_satirlar.map((x: any) => x.tutar)); }
      return { data: a.p_satirlar.length, error: null, status: 200 };
    }, (i) => islem.has(i), () => d.d82);
    return { defter, d };
  }
  const sekme = async () => { vi.resetModules(); const P = await import('./koopPara'), S = await import('./tekSefer'); const ode = (tutar = -500) => P.supabaseParaKaynak('k1', 'm1').cariEkle('odeme', '2026-12-23', 'Kasım', [{ uyeId: 'u1', tutar }]).then((r) => r, (e) => e); return { ode, Onceki: S.OncekiKayit }; };
  /** Her sekme yalnız kendi yazdığı izi görür (ayrı süreçlerdeki depo gecikmesi): hangi sekmenin kodu çalışıyorsa onun deposu okunur */
  const ayriDepo = () => { const h = new AsyncLocalStorage<Storage>(); vi.stubGlobal('localStorage', new Proxy({}, { get: (_, k) => { const d: any = h.getStore() ?? D.depo, x = d[k]; return typeof x === 'function' ? x.bind(d) : x; } })); return (m = sahteDepo().depo) => <X,>(is: () => X) => h.run(m, is); };

  it('[hata tekrarı] iki sekme birbirinin izini göremeden, ayrı numaralarla aynı anda gönderir: tek satır, ikincisi sorulur; bilerek ikinci ödeme yazılır', async () => {
    const yeni = ayriDepo(), da = yeni(), dc = yeni(), { defter } = para(true), A = await sekme(), C = await sekme(), [x, y] = await Promise.all([da(() => A.ode()), dc(() => C.ode())]);
    expect(defter).toEqual([-500]); expect(x).toBe(1); expect(y).toBeInstanceOf(C.Onceki); expect(y.yazilmis).toHaveLength(1);
    y.onayla(); expect(await dc(() => C.ode())).toBe(1); expect(defter).toEqual([-500, -500]);
  });
  it('[hata tekrarı] kilit de 82. dosya da yoksa hiçbir şey gönderilmez, sorulur; onay yalnız bir gönderim içindir', async () => {
    const { defter, d } = para(false), A = await sekme(), r = await A.ode();
    expect(r).toBeInstanceOf(A.Onceki); expect(r.bilinmeyen[0].tanim).toContain('sıraya koyamıyor'); expect(d.giden).toBe(0); expect(D.m.size).toBe(0);
    r.onayla(); expect(await A.ode()).toBe(1); expect(defter).toEqual([-500]); expect(await A.ode(-700)).toBeInstanceOf(A.Onceki); expect(defter).toEqual([-500]);
  });
  it('kilit varsa 82. dosya çalıştırılmadan da 5.1 gibi yazılır; aynı sekmede ikinci ödeme sorulmaz', async () => { vi.stubGlobal('navigator', { locks: kilitler() }); vi.stubGlobal('indexedDB', sahteIdb()); const { defter } = para(false), A = await sekme(); expect([await A.ode(), await A.ode()]).toEqual([1, 1]); expect(defter).toEqual([-500, -500]); });
  it('82. dosyayla: aynı sekmede bilerek girilen ikinci ödeme ve farklı tutar sorulmaz; on dakika geçince yasak kalmaz', async () => {
    const { defter } = para(true), A = await sekme(), C = await sekme(); expect([await A.ode(), await A.ode(), await A.ode(-600)]).toEqual([1, 1, 1]); expect(defter).toHaveLength(3);
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(Date.now() + 11 * 60_000); expect(await C.ode()).toBe(1); expect(defter).toHaveLength(4);
  });
  it('[hata tekrarı] iz yazıldıktan sonraki ikinci okuma başarısızsa "başka kayıt yok" sayılmaz: gönderilmeden sorulur', async () => {
    const { d } = para(true), A = await sekme(); let yazildi = false; D.ayar.yaz = () => { yazildi = true; }; let n = 0; D.ayar.oku = () => { if (yazildi && ++n > 1) throw new Error('okunamadı'); };
    const r = await A.ode(); expect(r).toBeInstanceOf(A.Onceki); expect(d.giden).toBe(0);
  });
});

describe('E1 · var olan güne sonradan yazılan ilaçlı ölçüm unutulmaz', () => {
  const OLC = [{ animal_id: 'a', tarih: t, sagim: 'sabah', litre: 4, ilacli: true }, { animal_id: 'b', tarih: t, sagim: 'sabah', litre: 6, ilacli: false }];
  const veri = (): Veri => { const v = demoVeri('D'); v.isletme.id = 'f'; v.benId = 'k'; delete v.sut[t]; v.inekSut = s.su.olcum.map((x) => ({ hayvanId: x.animal_id, tarih: x.tarih, sagim: x.sagim, litre: x.litre, ilacli: !!x.ilacli })); s.su.gun.forEach((g) => { v.sut[g.tarih] = { total: g.toplam_l, sold: g.toplam_l - g.ilacli_l, calf: 0, ext: 0, ilacli: g.ilacli_l, dokulen: 0, sabah: g.sabah_l, aksam: g.aksam_l, tek: g.tek_giris, not: '' }; }); return v; };
  const tank = (toplam: number, ilacli: number, onceki: SutGirdi['onceki'] = null): SutGirdi => ({ tarih: T, sabah: toplam, aksam: null, toplam, buzagi: 0, harici: 0, dokulen: 0, ilacli, tek: false, ilacliOnay: true, not: '', onceki });
  const yaz = (g: SutGirdi, sb?: null) => yazici(veri(), () => undefined, async () => undefined, sb).sutKaydet(g);
  const onceki = { sabah: 10, aksam: null, toplam: 10, buzagi: 0, harici: 0, dokulen: 0, ilacli: 0, tek: false, ilacliOnay: true, not: '' };
  it('sunucu taklidi (gerçeği supabase/tests/kayit_kaybi_6_testleri.sql): gün 10/0 iken 4 L ilaçlı ölçüm yazılır → gün 4 ilaçlı olur; yeniden 10/0 gönderilse de 4 kalır; sığmayan ölçüm yazılmaz', async () => {
    s.su.gunYaz({ tarih: t, sabah_l: 10, toplam_l: 10, ilacli_l: 0 }); expect((await s.su.istemci.from('cow_milk_records').upsert(OLC)).error).toBeNull(); expect(s.su.gun[0].ilacli_l).toBe(4);
    await s.su.istemci.from('milk_days').upsert({ tarih: t, sabah_l: 10, toplam_l: 10, ilacli_l: 0 }); expect(s.su.gun[0].ilacli_l).toBe(4);
    expect((await s.su.istemci.from('cow_milk_records').upsert([{ ...OLC[0], litre: 12 }])).error).toBeTruthy(); expect(s.su.olcum[0].litre).toBe(4);
  });
  it('[hata tekrarı] eski uyuşmayan gün (10/0, ölçüm 4) kaydedilirken söylenir; 4 yazınca düzelir. Deneme modunda da aynı', async () => {
    const eski = () => { s.su.sifirla(); s.su.gunYaz({ tarih: t, sabah_l: 10, toplam_l: 10, ilacli_l: 0 }); s.su.olcumYaz(OLC); };
    eski(); expect(await yaz(tank(10, 0, onceki))).toContain('4 L ilaçlı süt var'); expect(await yaz(tank(11, 0, onceki))).toContain('4 L ilaçlı süt var'); expect(s.su.gun[0].toplam_l).toBe(10);
    expect(await yaz(tank(10, 0, onceki), null)).toContain('4 L ilaçlı süt var'); expect(await yaz(tank(10, 4, onceki))).toBeNull(); expect(s.su.gun[0].ilacli_l).toBe(4);
  });
  it('ilaçlıya dokunmadan yalnız sabahı değiştiren, sunucunun yükselttiği miktarı korur ve engellenmez', async () => { s.su.gunYaz({ tarih: t, sabah_l: 10, toplam_l: 10, ilacli_l: 4, ilacli_ayri_onay: true }); s.su.olcumYaz(OLC); expect(await yaz(tank(12, 0, onceki))).toBeNull(); expect(s.su.gun[0]).toMatchObject({ toplam_l: 12, ilacli_l: 4 }); });
  it('uyuşmayan günün fazlası bulunur: sunucunun listesi ve telefondaki ölçümler birlikte', () => {
    const O = [{ hayvanId: 'a', tarih: t, sagim: 'sabah' as const, litre: 4, ilacli: true }], F = ilacliFarklari([{ tarih: t, ilacli: 1 }, { tarih: '2025-01-01', ilacli: 0 }], O, [{ tarih: '2025-01-01', fark_l: '2.5' }]);
    expect([...F]).toEqual([[t, 3], ['2025-01-01', 2.5]]); expect([...ilacliFarklari([{ tarih: t, ilacli: 7 }], O, null)]).toEqual([]);
    for (const x of [{ kod: 1 }, 'x', [null, 5, { tarih: 3 }]]) expect(ilacliFarklari([], [], x).size).toBe(0);
  });
});

describe('E4 · "bitti" yalnız ayrı işaret yazılınca tamamdır', () => {
  beforeEach(() => { vi.stubGlobal('navigator', { locks: kilitler() }); vi.stubGlobal('indexedDB', sahteIdb()); });
  const K = 'agrovia_bekleyen_k_f', A = `${K}#A`, KAYIT = { tur: 'inekSut', g: { tarih: T, sagim: 'sabah', olcumler: [{ hayvanId: 'h', litre: 5, ilacli: false, onceki: null, ilacliOnceki: false }], buzagi: 0, harici: 0, dokulen: 0, ilacliOnay: false, onceki: null } as InekSutGirdi, id: 'A', zaman: 1 };
  /** Depo bayt sayar: gerçek tarayıcı gibi yalnız sığan yazılır */
  const boyut = () => [...D.m].reduce((n, [k, v]) => n + k.length + v.length, 0);
  const kota = (n: number) => { D.ayar.yaz = (k, v) => { if (boyut() - (D.m.has(k) ? k.length + D.m.get(k)!.length : 0) + k.length + v.length > n) throw new Error('kota'); }; };
  const sekme = async (): Promise<typeof B> => { vi.resetModules(); return import('./bekleyen'); };
  const veri = async () => { const v = demoVeri('D'); v.isletme.id = 'f'; v.benId = 'k'; v.kaynak = 'supabase'; delete v.sut[t]; v.inekSut = []; return v; };
  const hepsi = (X: typeof B) => [...X.bekleyenler('k', 'f'), ...X.sorunlular('k', 'f')].map((x) => x.id);
  const gonderim = () => s.su.cagri.filter((c) => c.startsWith('inek_sut')).length;
  /** Eski liste var, A kopyalanmış; telefonda yalnız `"bitti"` sığacak kadar yer var (kayıt da yalnız eski listede) */
  const dar = () => { D.m.set(K, JSON.stringify([KAYIT])); D.m.set('baska', 'x'.repeat(1000)); kota(boyut() + A.length + 7); };
  // 5.2'de "yalnız yerindeki işaret" ara durumu vardı; 5.3'te o durum hiç oluşmaz (iki ayrı sekmeyle: kayitKaybi7.test.ts)
  it('[hata tekrarı] silinen: yalnız yerindeki işaretin sığdığı yerde ortak işaret de sığar; geç kopya geri getirmez', async () => {
    dar(); const X = await sekme(); expect(await X.sorunluSil('k', 'f', 'A')).toBe('silindi'); expect(X.tamamlanmayanSayisi('k', 'f')).toBe(0); D.ayar.yaz = null;
    for (const Y of [X, await sekme(), await sekme()]) { D.m.set(A, JSON.stringify(KAYIT)); expect(hepsi(Y)).toEqual([]); await Y.bekleyenleriGonder('k', 'f', veri); } expect(gonderim()).toBe(0);
  });
  it('[hata tekrarı] gönderilen: bitişinin yazılacağı yer önceden ayrılamıyorsa hiç gönderilmez, görünür kalır; yer açılınca bir kez gider', async () => {
    dar(); kota(boyut() + 5); const X = await sekme(); expect((await X.bekleyenleriGonder('k', 'f', veri))!.gonderilen).toBe(0); expect(gonderim()).toBe(0); expect(hepsi(await sekme())).toEqual(['A']);
    D.ayar.yaz = null; expect((await X.bekleyenleriGonder('k', 'f', veri))!.gonderilen).toBe(1); const n = gonderim(); D.m.set(A, JSON.stringify(KAYIT)); const Z = await sekme(); expect(hepsi(Z)).toEqual([]); await Z.bekleyenleriGonder('k', 'f', veri); expect(gonderim()).toBe(n);
  });
  it('yalnız bitiş işaretine yetecek yer varsa kayıt gönderilir ve bitişi yazılır; geç kopya geri getirmez (5.4)', async () => {
    dar(); const X = await sekme(); expect((await X.bekleyenleriGonder('k', 'f', veri))!.gonderilen).toBe(1); const n = gonderim(); D.ayar.yaz = null; D.m.set(A, JSON.stringify(KAYIT)); expect(hepsi(await sekme())).toEqual([]); await X.bekleyenleriGonder('k', 'f', veri); expect(gonderim()).toBe(n); expect([...D.m.keys()].filter((k) => k.startsWith('agrovia_y'))).toEqual([]);
  });
  it('5.0–5.2\'den kalan izler tanınır: uzun anahtarlı işaret ve yalnız yerinde duran "bitti"', async () => {
    D.m.set(K, JSON.stringify([KAYIT])); D.m.set(`agrovia_bitti_${A}`, '1'); expect(hepsi(await sekme())).toEqual([]);
    D.sifirla(); D.m.set(K, JSON.stringify([KAYIT])); D.m.set(A, '"bitti"'); kota(boyut()); const X = await sekme(); expect(hepsi(X)).toEqual([]); expect(X.tamamlanmayanSayisi('k', 'f')).toBe(1);
    D.ayar.yaz = null; expect(hepsi(X)).toEqual([]); expect(X.tamamlanmayanSayisi('k', 'f')).toBe(0); D.m.set(A, JSON.stringify(KAYIT)); expect(hepsi(await sekme())).toEqual([]);
  });
  it('[hata tekrarı] kayıt kopyalanmışsa kopyası kalkınca açılan yere işaret sığar: tek seferde tamam', async () => { D.m.set(K, JSON.stringify([KAYIT])); D.m.set(A, JSON.stringify(KAYIT)); kota(boyut()); const X = await sekme(); expect(await X.sorunluSil('k', 'f', 'A')).toBe('silindi'); expect(X.tamamlanmayanSayisi('k', 'f')).toBe(0); expect(hepsi(await sekme())).toEqual([]); });
  it('eski liste yokken kapanış eskisi gibi: iz bırakmaz', async () => { D.m.set(A, JSON.stringify(KAYIT)); const X = await sekme(); expect(await X.sorunluSil('k', 'f', 'A')).toBe('silindi'); expect([...D.m.keys()]).toEqual([]); });
});

describe('Yarım çıkış · e-posta bağlantısıyla açılan sayfa', () => {
  const O = 'sb-x-auth-token';
  it('[hata tekrarı] eski oturum istemci kurulmadan silinir, sunucuda da kapatılır; işaret ancak silindiği görülünce kalkar', () => {
    const kapanan: string[] = []; D.m.set('agrovia_cikis', '1'); D.m.set(O, JSON.stringify({ access_token: 'eski' })); D.m.set(`${O}-code-verifier`, 'v'); baglantidaCikisiBitir((x) => kapanan.push(x));
    expect([...D.m.keys()]).toEqual([`${O}-code-verifier`]); expect(kapanan).toEqual(['eski']);
  });
  it('[hata tekrarı] oturum silinemiyorsa işaret durur; işaret yoksa oturuma dokunulmaz', () => {
    D.m.set(O, '{}'); baglantidaCikisiBitir(() => undefined); expect(D.m.has(O)).toBe(true);
    D.m.set('agrovia_cikis', '1'); D.ayar.sil = (k) => { if (k === O) throw new Error('silinemedi'); }; baglantidaCikisiBitir(() => undefined); expect(D.m.get('agrovia_cikis')).toBe('1');
  });
});
