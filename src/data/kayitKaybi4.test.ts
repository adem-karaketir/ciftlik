/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Sürüm 4.98 – docs/ortak/inceleme_kayit_497.md bulgularının regresyon testleri (Y1–Y4 ve orta önemdekiler).
 * "[hata tekrarı]" yazanlar 4.97 kodunda (3297ca6) başarısız olur. "Sekme": aynı depoyu paylaşan ayrı uygulama kopyası.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sahteDepo, dosya82, kilitler, sahteIdb } from './sahteDepo';
import type { sahteSunucu } from './sahteSunucu';
const s = vi.hoisted(() => ({ su: null as unknown as ReturnType<typeof sahteSunucu>, rpc: null as any }));
vi.mock('../lib/supabase', async () => { const m = await import('./sahteSunucu'); s.su ??= m.sahteSunucu(); return { supabase: { from: s.su.istemci.from, rpc: (fn: string, a: any) => (fn.startsWith('koop') ? s.rpc : s.su.istemci.rpc)(fn, a) } }; });
import * as B from './bekleyen';
import { demoVeri, type Veri } from './kaynak';
import { hepsiniAl } from './sayfala';
import { oturumReddi } from './kaynak';
import { yazici, type InekSutGirdi, type SutGirdi } from './yaz';
import { isoD, today } from '../lib/format';

const D = sahteDepo(), T = today(), t = isoD(T);
beforeEach(() => { D.sifirla(); s.su.sifirla(); vi.stubGlobal('localStorage', D.depo); vi.stubGlobal('navigator', { locks: kilitler() }); vi.stubGlobal('indexedDB', sahteIdb()); });
const veri = (): Veri => {
  const v = demoVeri('D'); v.isletme.id = 'f'; v.benId = 'k'; v.kaynak = 'supabase';
  v.inekSut = s.su.olcum.map((x) => ({ hayvanId: x.animal_id, tarih: x.tarih, sagim: x.sagim, litre: x.litre, ilacli: !!x.ilacli })); delete v.sut[t];
  s.su.gun.forEach((g) => { v.sut[g.tarih] = { total: g.toplam_l, sold: 0, calf: g.buzagi_l, ext: 0, ilacli: g.ilacli_l, dokulen: 0, sabah: g.sabah_l, aksam: g.aksam_l, tek: g.tek_giris, not: g.notlar ?? '' }; });
  return v;
};
const gonder = () => B.bekleyenleriGonder('k', 'f', async () => veri());
type O = InekSutGirdi['olcumler'][number];
const o = (hayvanId: string, litre: number | null, onceki: number | null = null, ilacli = false, ilacliOnceki = ilacli): O => ({ hayvanId, litre, ilacli, onceki, ilacliOnceki });
const inekG = (olcumler: O[], ek: Partial<InekSutGirdi> = {}): InekSutGirdi => ({ tarih: T, sagim: 'sabah', olcumler, buzagi: 0, harici: 0, dokulen: 0, ilacliOnay: false, onceki: null, ...ek });
const inek = (olcumler: O[], ek: Partial<InekSutGirdi> = {}) => ({ tur: 'inekSut' as const, g: inekG(olcumler, ek) });
const bas = (sabah: number | null, aksam: number | null, ilacli = 0) => ({ sabah, aksam, toplam: (sabah ?? 0) + (aksam ?? 0), buzagi: 0, harici: 0, dokulen: 0, ilacli, tek: false, ilacliOnay: false, not: '' });
const tank = (ek: Partial<SutGirdi> = {}) => ({ tur: 'sut' as const, g: { tarih: T, ...bas(100, 0), onceki: null, ...ek } as SutGirdi });
const yaz = (g: InekSutGirdi, v = veri()) => yazici(v, () => undefined, async () => undefined).inekSutKaydet(g);
const olc = (animal_id: string, litre: number, ilacli = false, sagim = 'sabah') => ({ animal_id, tarih: t, sagim, litre, ilacli });
const onayla = async () => { B.sorunluGonder('k', 'f', B.sorunlular('k', 'f')[0].id, true); return gonder(); };

  const sekme = async () => { vi.resetModules(); return import('./bekleyen'); };
const tankYaz = (ek: Partial<SutGirdi>, v = veri()) => yazici(v, () => undefined, async () => undefined).sutKaydet(tank(ek).g);
const gun = () => s.su.gun[0];

describe('Y1 · ölçülmüş ilaçlı süt sorulmadan azalmaz', () => {
  beforeEach(() => { s.su.olcumYaz([olc('a', 4, true), olc('b', 6)]); s.su.gunYaz({ tarih: t, sabah_l: 10, toplam_l: 10, ilacli_l: 4 }); });
  const AB = () => inek([o('a', 2, 4, true), o('b', 8, 6)], { onceki: bas(10, null, 4) });
  it('[hata tekrarı] A 4 → 2 (ilaçlı), B 6 → 8: toplam 10 L aynı, ilaçlı 4 → 2 gün, sağım ve iki miktarla sorulur; satılan 6 L kalır', async () => {
    const m = await yaz(AB().g); expect(m).toMatch(/İlaçlı süt \(.*\d{4}, sabah\): sizinki 2 L, kayıtlı olan 4 L/); expect(gun()).toMatchObject({ toplam_l: 10, ilacli_l: 4 });
  });
  it('[hata tekrarı] A silinir, B kalır: toplam azalırken ilaçlının sıfırlanması da sorulur', async () => {
    const m = await yaz(inekG([o('a', null, 4), o('b', 10, 6)], { onceki: bas(10, null, 4) })); expect(m).toMatch(/İlaçlı süt .*sizinki 0 L, kayıtlı olan 4 L/); expect(gun().ilacli_l).toBe(4);
  });
  it('[hata tekrarı] internetsiz kayıt sonradan gönderilirken de sorulur; onaylanınca ölçümlerin sonucu yazılır', async () => {
    B.bekleyenEkle('k', 'f', AB()); expect(await gonder()).toMatchObject({ gonderilen: 0 }); expect(gun().ilacli_l).toBe(4);
    expect(await onayla()).toMatchObject({ gonderilen: 1 }); expect(gun()).toMatchObject({ toplam_l: 10, ilacli_l: 2 }); expect(s.su.cagri).toContain('inek_sut_kaydet_onayli');
  });
  it('[hata tekrarı] onay görülen değerler içindir: kayıtlı ilaçlı bu arada 5 olursa yeniden sorulur', async () => {
    B.bekleyenEkle('k', 'f', AB()); await gonder(); s.su.olcumYaz([olc('c', 1, true)]); s.su.gunYaz({ tarih: t, sabah_l: 11, toplam_l: 11, ilacli_l: 5 });
    expect(await onayla()).toMatchObject({ gonderilen: 0 }); expect(gun().ilacli_l).toBe(5); expect(B.sorunlular('k', 'f')[0].neden).toContain('sizinki 3 L, kayıtlı olan 5 L');
  });
  it('[hata tekrarı] deneme modu ve internetsiz ekran da aynı soruyu sorar', async () => { const r = await B.yereldeUygula(veri(), AB()); expect(r.hata).toContain('sizinki 2 L, kayıtlı olan 4 L'); });
  it('sunucu: onay bilgisi gelmeyen (eski ön yüz) kayıtta ölçümler yazılır, ilaçlı süt eski miktarında kalır', async () => {
    await s.su.istemci.rpc('inek_sut_kaydet_surumlu', { p_tarih: t, p_sagim: 'sabah', p_olcumler: [{ animal_id: 'a', litre: 2, ilacli: true }, { animal_id: 'b', litre: 8, ilacli: false }], p_buzagi: 0, p_harici: 0, p_dokulen: 0, p_surum: 1 });
    expect(gun()).toMatchObject({ toplam_l: 10, ilacli_l: 4 });
  });
  it('79. dosya henüz yokken de soruyu telefon sorar, onaylanınca yazılır', async () => {
    s.su.ayar.kural79 = false; B.bekleyenEkle('k', 'f', AB()); await gonder(); expect(gun().ilacli_l).toBe(4); await onayla(); expect(gun().ilacli_l).toBe(2);
  });
  it('artan ya da değişmeyen ilaçlı süt soru çıkarmaz', async () => { expect(await yaz(inekG([o('a', 5, 4, true)], { onceki: bas(10, null, 4) }))).toBeNull(); expect(gun()).toMatchObject({ toplam_l: 11, ilacli_l: 5 }); });
});

describe('Y2 · günlük formda ilaçlı süt sorulmadan azalmaz', () => {
  const azalt = (ilacli = 1) => ({ ...bas(10, null, ilacli), onceki: bas(10, null, 4) });
  beforeEach(() => s.su.gunYaz({ tarih: t, sabah_l: 10, toplam_l: 10, ilacli_l: 4 }));
  it('[hata tekrarı] başka hiçbir şey değişmeden 4 → 1 yazılırsa sorulur, "başka telefon" denmez; onaylanınca yazılır', async () => {
    let S: string[] = []; const m = await tankYaz({ ...azalt(), sorulan: (x) => { S = x; } }); expect(m).toMatch(/ilaçlı diye ayrılan süt azalıyor.*sizinki 1 L, kayıtlı olan 4 L/s); expect(m).not.toContain('başka bir telefon'); expect(gun().ilacli_l).toBe(4);
    expect(await tankYaz({ ...azalt(), onay: S })).toBeNull(); expect(gun().ilacli_l).toBe(1);
  });
  it('[hata tekrarı] genel "ayrı tanka koydum" onayı (ilacliOnay) azalmanın onayı sayılmaz', async () => { expect(await tankYaz({ ...azalt(), ilacliOnay: true })).toContain('kayıtlı olan 4 L'); expect(gun().ilacli_l).toBe(4); });
  it('[hata tekrarı] ineklerin ölçümünde 4 L ilaçlı varken 1 L onayla da yazılamaz: önce ölçüm düzeltilir', async () => {
    s.su.olcumYaz([olc('a', 4, true), olc('b', 6)]); const m = await tankYaz(azalt()); expect(m).toContain('4 L ilaçlı süt var'); expect(m).toContain('Önce ineklerin ölçümünü düzeltin'); expect(gun().ilacli_l).toBe(4);
    expect((await B.yereldeUygula(veri(), tank(azalt()))).hata).toContain('Önce ineklerin ölçümünü düzeltin');
  });
  it('[hata tekrarı] internetsiz girilen azalma da gönderilirken sorulur', async () => { B.bekleyenEkle('k', 'f', tank(azalt())); expect(await gonder()).toMatchObject({ gonderilen: 0 }); expect(gun().ilacli_l).toBe(4); expect(await onayla()).toMatchObject({ gonderilen: 1 }); expect(gun().ilacli_l).toBe(1); });
  it('sunucu: eski sayfanın doğrudan yazması kaydı kaybettirmez ama ilaçlıyı azaltamaz; sığmıyorsa reddeder', async () => {
    const f = s.su.istemci.from('milk_days'); expect((await f.upsert({ tarih: t, sabah_l: 12, toplam_l: 12, ilacli_l: 1 })).error).toBeNull(); expect(gun()).toMatchObject({ toplam_l: 12, ilacli_l: 4 });
    expect((await s.su.istemci.from('milk_days').upsert({ tarih: t, sabah_l: 3, toplam_l: 3, ilacli_l: 0 })).error).toBeTruthy(); expect(gun().toplam_l).toBe(12);
  });
  it('79. dosya yokken onaylanan azalma eski yoldan yazılır', async () => { s.su.ayar.kural79 = false; let S: string[] = []; await tankYaz({ ...azalt(), sorulan: (x) => { S = x; } }); expect(await tankYaz({ ...azalt(), onay: S })).toBeNull(); expect(gun().ilacli_l).toBe(1); });
  it('ilaçlıya dokunmayan düzeltme sorulmaz ve ayrı işlev çağırmaz', async () => { expect(await tankYaz({ ...bas(12, null, 4), onceki: bas(10, null, 4) })).toBeNull(); expect(gun()).toMatchObject({ toplam_l: 12, ilacli_l: 4 }); expect(s.su.cagri).not.toContain('gun_sut_kaydet_onayli'); });
});

/** 75., 76. ve 78. dosyanın davranışı; kapat: sonuç sorgusunun yerine dönecek cevap (bir kez) */
function para() {
  const defter: number[] = [], islem = new Map<string, { ozet: string; sonuc: number | null; halef?: string }>(); let no = 0;
  const d = { once: null as any, sonra: null as any, kapat: null as any, kapandi: null as (() => Promise<void>) | null, gidenler: [] as string[] };
  const al = (k: 'once' | 'sonra' | 'kapat') => { const x = d[k]; d[k] = null; return x; };
  s.rpc = async (fn: string, a: any) => {
    if (fn === 'koop_islem_kapat' || fn === 'koop_islem_sonuc') {
      const c = al('kapat'); if (c) return c;
      let r = islem.get(a.p_islem); if (!r) islem.set(a.p_islem, r = { ozet: 'KAPALI', sonuc: null }); if (r.ozet === 'KAPALI') r.halef ??= `00000000-0000-4000-8000-${String(++no).padStart(12, '0')}`;
      const data = fn === 'koop_islem_kapat' ? r.sonuc : { islem: a.p_islem, durum: r.ozet === 'KAPALI' ? 'kapatildi' : 'yazildi', sonuc: r.sonuc, halef: r.halef ?? null };
      await d.kapandi?.(); return { data, error: null, status: 200 };
    }
    d.gidenler.push(a.p_islem); const c = al('once'); if (c) return c;
    const ozet = JSON.stringify(a.p_satirlar), r = islem.get(a.p_islem);
    if (r && r.ozet !== ozet) return { data: null, error: { code: '22023', message: 'Bu işlem numarası başka bir kayıt için kullanılmış. Sayfayı yenileyip yeniden deneyin.' }, status: 400 };
    if (!r) { islem.set(a.p_islem, { ozet, sonuc: a.p_satirlar.length }); defter.push(...a.p_satirlar.map((x: any) => x.tutar)); }
    return al('sonra') ?? { data: a.p_satirlar.length, error: null, status: 200 };
  };
  s.rpc = dosya82(s.rpc, (i) => islem.get(i)?.sonuc != null);
  return { defter, d };
}
const KOPUK = { data: null, error: { code: '', message: 'TypeError: Failed to fetch' }, status: 0 };
const paraSekme = async () => { vi.resetModules(); const P = await import('./koopPara'), S = await import('./tekSefer'); const ode = (tutar = 500) => P.supabaseParaKaynak('k1', 'm1').cariEkle('odeme', '2026-12-23', 'Kasım', [{ uyeId: 'u1', tutar }]).then((r) => r, (e) => e); return { ode, Onceki: S.OncekiKayit, belirsiz: S.sonucBelirsizMi }; };

describe('Y3 · yazılan ödemenin izi arada kaybolmaz', () => {
  const kopuk = async () => { const x = para(), A = await paraSekme(), C = await paraSekme(); x.d.once = KOPUK; await A.ode(); return { ...x, A, C }; };
  it('[hata tekrarı] A\'nın kaydı bitip izi güncellenirken hiçbir an iz yok değildir', async () => {
    const { A, defter } = await kopuk(); let bos = 0; const bak = () => { if (![...D.m.keys()].some((x) => x.startsWith('agrovia_islem_'))) bos++; };
    const sil = D.depo.removeItem.bind(D.depo); vi.stubGlobal('localStorage', new Proxy(D.depo, { get: (h, k) => (k === 'removeItem' ? (x: string) => { sil(x); bak(); } : (h as any)[k]) })); expect(await A.ode()).toBe(1); expect(defter).toEqual([500]); expect(bos).toBe(0);
  });
  it('[hata tekrarı] "bitti" yazılamazsa (telefon dolu) sonucu bilinmeyen iz kalır; B ikinci ödemeyi göndermez, sorar', async () => {
    const { A, C, defter } = await kopuk(); D.ayar.yaz = (_k, v) => { if (v.includes('"bitti"')) throw new Error('kota'); }; expect(await A.ode()).toBe(1); D.ayar.yaz = null;
    expect(await C.ode()).toBeInstanceOf(C.Onceki); expect(defter).toEqual([500]);
  });
  it('[hata tekrarı] kopma olmadan yazılan ödeme de aynı form başka sekmede açıksa sorulur; farklı ödeme sorulmaz; bilerek ikinci kayıt girilebilir', async () => {
    const { defter } = para(), A = await paraSekme(), C = await paraSekme(); expect(await A.ode()).toBe(1); expect(await C.ode(600)).toBe(1); const c = await C.ode(); expect(c).toBeInstanceOf(C.Onceki); expect(defter).toEqual([500, 600]);
    c.onayla(); expect(await C.ode()).toBe(1); expect(defter).toEqual([500, 600, 500]); 
    // rastgele numara, saat ve özet içinde tesadüfen "500" geçebilir; yalnız bu üç alan biçimi doğrulanarak çıkarılır, geri kalanda ad ve tutar aranır
    const iz = [...D.m].map(([k, v]) => { const { id, zaman, bitti, ozet, ...kalan } = JSON.parse(v); expect(id).toMatch(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/); for (const z of [zaman, bitti]) expect(z).toBeGreaterThan(1.6e12); if (ozet !== undefined) expect(ozet).toMatch(/^[0-9a-z]{8,14}$/); return [k.replace(id, ''), kalan]; });
    expect(iz.length).toBeGreaterThan(0); expect(JSON.stringify(iz)).not.toMatch(/500|600|u1/);
  });
  it('yeni numara telefona yazılamazsa eski iz silinmez', async () => {
    const { A, C, d, defter } = await kopuk(); D.ayar.yaz = (k) => { if (k.includes('#')) throw new Error('kota'); }; expect(await A.ode()).toBe(1); D.ayar.yaz = null; expect([...D.m.keys()].join()).toContain(d.gidenler[0]);
    await C.ode(); expect(defter).toEqual([500]);
  });
});

describe('Y4 · eski sekmenin son anda eklediği kayıt kaybolmaz', () => {
  const ANAHTAR = 'agrovia_bekleyen_k_f', eski = (...L: string[]) => JSON.stringify(L.map((id, i) => ({ ...inek([o(id, 5)]), id, zaman: i + 1 })));
  const hepsi = (X: typeof B) => [...X.bekleyenler('k', 'f'), ...X.sorunlular('k', 'f')].map((x) => x.id).sort();
  it('[hata tekrarı] "değişmemiş" denetimi ile silme arasına B girerse A da B de birer kez durur', async () => {
    D.m.set(ANAHTAR, eski('A')); D.ayar.sil = (k) => { if (k === ANAHTAR) D.m.set(ANAHTAR, eski('A', 'B')); }; const Y = await sekme(); Y.bekleyenler('k', 'f'); D.ayar.sil = null;
    if (D.m.get(ANAHTAR) !== eski('A', 'B') && !D.m.has(ANAHTAR + '#B') && D.m.has(ANAHTAR)) D.m.set(ANAHTAR, eski('A', 'B')); // eski sekme her durumda bu anda yazmıştır
    expect(hepsi(Y)).toEqual(['A', 'B']); expect(hepsi(await sekme())).toEqual(['A', 'B']);
  });
  it('[hata tekrarı] hangi okuma/yazma anında eklenirse eklensin B kaybolmaz', async () => {
    for (let n = 0; n < 40; n++) {
      D.sifirla(); D.m.set(ANAHTAR, eski('A')); let i = 0; const f = () => { if (i++ === n) D.m.set(ANAHTAR, eski('A', 'B')); }; D.ayar.oku = f; D.ayar.yaz = f; D.ayar.sil = f;
      const Y = await sekme(); Y.bekleyenler('k', 'f'); D.ayar.oku = D.ayar.yaz = D.ayar.sil = null; if (i <= n) break; expect(hepsi(await sekme()), `an ${n}`).toEqual(['A', 'B']);
    }
  });
  it('gönderilen ve silinen kayıt eski listede dursa da geri gelmez; durum satırı artık kalmaz', async () => {
    D.m.set(ANAHTAR, eski('a1', 'a2')); s.su.ayar.hata = { code: 'P0001', message: 'Ret.' }; await gonder(); s.su.ayar.hata = null; expect(B.sorunlular('k', 'f')).toHaveLength(2);
    expect(await B.sorunluSil('k', 'f', 'a1')).toBe('silindi'); B.sorunluGonder('k', 'f', 'a2', false); expect(await gonder()).toMatchObject({ gonderilen: 1 });
    expect(D.m.has(ANAHTAR)).toBe(true); expect(hepsi(await sekme())).toEqual([]); expect([...D.m.keys()].filter((k) => k.includes('@'))).toEqual([]); expect(B.okunamayanlar('k', 'f')).toEqual([]);
  });
  it('telefon doluyken eski liste yerinden okunur; işaret yazılamazsa liste değiştirilmez, silinemediği söylenir (5.1)', async () => {
    D.m.set(ANAHTAR, eski('a1', 'a2')); D.ayar.yaz = (k) => { if (k !== ANAHTAR) throw new Error('kota'); }; expect(hepsi(B)).toEqual(['a1', 'a2']); expect(await B.sorunluSil('k', 'f', 'a1')).toBe('silinemedi'); expect(D.m.get(ANAHTAR)).toBe(eski('a1', 'a2'));
    D.ayar.yaz = null; expect(await B.sorunluSil('k', 'f', 'a1')).toBe('silindi'); expect(hepsi(await sekme())).toEqual(['a2']);
  });
  it('okunamayan eski parça silinince geri gelmez', async () => {
    D.m.set(ANAHTAR, JSON.stringify([{ id: 'x' }])); expect(B.okunamayanlar('k', 'f')).toEqual(['{"id":"x"}']); expect(B.okunamayanSil('k', 'f', '{"id":"x"}')).toBe(true); expect((await sekme()).okunamayanlar('k', 'f')).toEqual([]);
  });
});

describe('Orta önemdekiler', () => {
  const L = Array.from({ length: 250 }, (_, i) => i), sayfa = (a: number, b: number, boy = 100) => L.slice(a, Math.min(b + 1, a + boy));
  it('[hata tekrarı] kesin sayı yalnız ilk sayfada gelirse yine sonuna kadar okunur', async () => { expect((await hepsiniAl(async (a: number, b: number) => ({ data: sayfa(a, b, 40), error: null, count: a ? null : 250 }))).data).toEqual(L); });
  it('[hata tekrarı] okurken sayı değişirse baştan okunur; hiç durulmazsa hata', async () => {
    let n = 0; const r = await hepsiniAl(async (a: number, b: number) => ({ data: sayfa(a, b), error: null, count: n++ === 1 ? 251 : 250 })); expect(r.data).toEqual(L); expect(n).toBe(5);
    expect((await hepsiniAl(async (a: number, b: number) => ({ data: sayfa(a, b), error: null, count: 250 + n++ }))).error).toBeTruthy();
  });
  it('[hata tekrarı] tam okuma istenirken sayı hiç gelmezse ya da sınıra takılırsa hata döner', async () => {
    const tam = hepsiniAl as any; expect((await tam(async (a: number, b: number) => ({ data: sayfa(a, b), error: null }), undefined, true)).error).toBeTruthy(); expect((await tam(async (a: number, b: number) => ({ data: sayfa(a, b), error: null, count: 250 }), 200, true)).error).toBeTruthy();
  });
  it('[hata tekrarı] genel 404/403 "hesap kapandı" sayılmaz; gerçek ret sayılır', () => {
    for (const e of [{ status: 404, message: 'Not Found' }, { status: 403, message: 'Forbidden' }, { status: 401, message: 'Invalid API key' }, { status: 500 }, { status: 429, code: 'over_request_rate_limit' }]) expect(oturumReddi(e), JSON.stringify(e)).toBe(false);
    for (const e of [{ name: 'AuthSessionMissingError' }, { status: 403, code: 'session_not_found' }, { status: 403, code: 'user_not_found' }, { status: 403, code: 'bad_jwt' }, { status: 403, message: 'invalid JWT: unable to parse' }]) expect(oturumReddi(e), JSON.stringify(e)).toBe(true);
  });
});
