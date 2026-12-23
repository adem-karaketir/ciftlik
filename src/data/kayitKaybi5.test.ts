/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Sürüm 5.1 – docs/ortak/inceleme_kayit_498.md bulgularının regresyon testleri (E1–E4 ve orta önemdekiler).
 * "[hata tekrarı]" yazanlar 5.0 kodunda (12e1abc) başarısız olur. "Sekme": aynı depoyu paylaşan ayrı uygulama kopyası.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sahteDepo } from './sahteDepo';
import type { sahteSunucu } from './sahteSunucu';
const s = vi.hoisted(() => ({ su: null as unknown as ReturnType<typeof sahteSunucu>, rpc: null as any }));
vi.mock('../lib/supabase', async () => { const m = await import('./sahteSunucu'); s.su ??= m.sahteSunucu(); return { supabase: { from: s.su.istemci.from, rpc: (fn: string, a: any) => (fn.startsWith('koop') ? s.rpc : s.su.istemci.rpc)(fn, a) } }; });
import * as B from './bekleyen';
import { demoVeri, oturumReddi, type Veri } from './kaynak';
import { yazici, type InekSutGirdi, type SutGirdi } from './yaz';
import * as Cikis from '../lib/cikis';
import { isoD, today } from '../lib/format';

const D = sahteDepo(), T = today(), t = isoD(T), KOTA = new Error('kota');
beforeEach(() => { D.sifirla(); s.su.sifirla(); vi.stubGlobal('localStorage', D.depo); });
afterEach(() => { vi.useRealTimers(); });
const veri = (): Veri => {
  const v = demoVeri('D'); v.isletme.id = 'f'; v.benId = 'k'; v.kaynak = 'supabase'; delete v.sut[t];
  v.inekSut = s.su.olcum.map((x) => ({ hayvanId: x.animal_id, tarih: x.tarih, sagim: x.sagim, litre: x.litre, ilacli: !!x.ilacli }));
  s.su.gun.forEach((g) => { v.sut[g.tarih] = { total: g.toplam_l, sold: 0, calf: g.buzagi_l, ext: 0, ilacli: g.ilacli_l, dokulen: 0, sabah: g.sabah_l, aksam: g.aksam_l, tek: g.tek_giris, not: g.notlar ?? '' }; });
  return v;
};
const gonder = (X = B) => X.bekleyenleriGonder('k', 'f', async () => veri());
const sekme = async () => { vi.resetModules(); return import('./bekleyen'); };
const inek = (hayvanId: string, litre: number) => ({ tur: 'inekSut' as const, g: { tarih: T, sagim: 'sabah', olcumler: [{ hayvanId, litre, ilacli: false, onceki: null, ilacliOnceki: false }], buzagi: 0, harici: 0, dokulen: 0, ilacliOnay: false, onceki: null } as InekSutGirdi });
const tank = (toplam: number, ilacli: number): SutGirdi => ({ tarih: T, sabah: toplam, aksam: null, toplam, buzagi: 0, harici: 0, dokulen: 0, ilacli, tek: false, ilacliOnay: true, not: '', onceki: null });

describe('E1 · gün satırı yeniden kurulurken ölçülmüş ilaçlı süt unutulmaz', () => {
  beforeEach(() => s.su.olcumYaz([{ animal_id: 'a', tarih: t, sagim: 'sabah', litre: 4, ilacli: true }, { animal_id: 'b', tarih: t, sagim: 'sabah', litre: 6, ilacli: false }]));
  const yaz = (g: SutGirdi, sb?: null) => yazici(veri(), () => undefined, async () => undefined, sb).sutKaydet(g);
  it('[hata tekrarı] gün yok, ölçümde 4 L ilaçlı var: günlük form 0 yazarsa neden söylenir, gün oluşmaz; 4 yazınca kaydedilir', async () => {
    expect(await yaz(tank(10, 0))).toContain('4 L ilaçlı süt var'); expect(s.su.gun).toHaveLength(0); expect(await yaz(tank(10, 4))).toBeNull(); expect(s.su.gun[0]).toMatchObject({ toplam_l: 10, ilacli_l: 4 });
  });
  it('[hata tekrarı] internetsiz ve deneme modunda da aynı cevap', async () => { expect(await yaz(tank(10, 0), null)).toContain('4 L ilaçlı süt var'); });
  it('ölçümü olmayan yeni gün eskisi gibi kaydedilir', async () => { s.su.olcum.length = 0; expect(await yaz(tank(10, 0))).toBeNull(); expect(s.su.gun[0]).toMatchObject({ toplam_l: 10, ilacli_l: 0 }); });
  it('sunucu (81. dosya): eski sayfa doğrudan yazarsa ilaçlı 4 olur; sığmıyorsa ret', async () => {
    const f = s.su.istemci.from('milk_days'); expect((await f.insert({ tarih: t, sabah_l: 3, toplam_l: 3, ilacli_l: 0 })).error).toBeTruthy();
    expect((await s.su.istemci.from('milk_days').upsert({ tarih: t, sabah_l: 10, toplam_l: 10, ilacli_l: 0 })).error).toBeNull(); expect(s.su.gun[0].ilacli_l).toBe(4);
  });
});

/** Bütün sekmelerin ortak kilidi (Web Locks'un küçük taklidi) */
function kilitler() {
  const son = new Map<string, Promise<unknown>>();
  return { request: (ad: string, o: { signal?: AbortSignal }, is: () => Promise<unknown>) => {
    let vaz = false; const once = son.get(ad) ?? Promise.resolve();
    const iptal = new Promise<never>((_, r) => o.signal?.addEventListener('abort', () => { vaz = true; r(new DOMException('iptal', 'AbortError')); })); iptal.catch(() => undefined);
    let basladi = false; const p = once.catch(() => undefined).then(() => { if (vaz) return; basladi = true; return is(); }); son.set(ad, p.catch(() => undefined));
    return Promise.race([p, iptal.catch((e) => { if (basladi) return p; throw e; })]);
  } };
}
function para() {
  const defter: number[] = [], islem = new Map<string, number>(), kapali = new Map<string, string>(), d = { asili: false, bekle: null as Promise<void> | null };
  s.rpc = async (fn: string, a: any) => {
    if (fn === 'koop_islem_sonuc') { const n = islem.get(a.p_islem); if (n == null && !kapali.has(a.p_islem)) kapali.set(a.p_islem, crypto.randomUUID()); return { data: n == null ? { islem: a.p_islem, durum: 'kapatildi', halef: kapali.get(a.p_islem) } : { islem: a.p_islem, durum: 'yazildi', sonuc: n }, error: null, status: 200 }; }
    if (d.asili) return new Promise(() => undefined);
    await d.bekle; await new Promise((r) => setTimeout(r, 5));
    if (kapali.has(a.p_islem)) return { data: null, error: { code: '22023', message: 'Bu işlem numarası başka bir kayıt için kullanılmış. Sayfayı yenileyip yeniden deneyin.' }, status: 400 };
    if (!islem.has(a.p_islem)) { islem.set(a.p_islem, a.p_satirlar.length); defter.push(...a.p_satirlar.map((x: any) => x.tutar)); }
    return { data: a.p_satirlar.length, error: null, status: 200 };
  };
  return { defter, d };
}
const paraSekme = async () => { vi.resetModules(); const P = await import('./koopPara'), S = await import('./tekSefer'); const ode = (L: [string, number][] = [['u1', -500]]) => P.supabaseParaKaynak('k1', 'm1').cariEkle('odeme', '2026-12-23', 'Kasım', L.map(([uyeId, tutar]) => ({ uyeId, tutar }))).then((r) => r, (e) => e); return { ode, Onceki: S.OncekiKayit }; };

describe('E2 · iki sekme aynı ödemeyi ilk kez aynı anda gönderirse tek satır yazılır', () => {
  const locks = (l: unknown) => vi.stubGlobal('navigator', { locks: l });
  it('[hata tekrarı] kilit varken: ikincisi sırada bekler, birincinin yazdığını görür ve sorar', async () => {
    locks(kilitler()); const { defter } = para(), A = await paraSekme(), C = await paraSekme(); const [a, c] = await Promise.all([A.ode(), C.ode()]);
    expect(defter).toEqual([-500]); expect(a).toBe(1); expect(c).toBeInstanceOf(C.Onceki); c.gordu(); expect(await C.ode()).toBe(1); expect(defter).toEqual([-500, -500]);
  });
  it('farklı ödeme kilitte bekledikten sonra sorulmadan yazılır', async () => { locks(kilitler()); const { defter } = para(), A = await paraSekme(), C = await paraSekme(); expect(await Promise.all([A.ode(), C.ode([['u1', -600]])])).toEqual([1, 1]); expect(defter).toEqual([-500, -600]); });
  for (const [ad, l] of [['yoksa', undefined], ['izin verilmiyorsa', { request: async () => { throw new DOMException('yasak', 'SecurityError'); } }]] as const)
    it(`[hata tekrarı] kilit ${ad}: ikisi de "iz yok" gördükten sonra yazsa da tek satır; gönderilmeyen açıkça söylenir`, async () => {
      locks(l); const { defter } = para(), A = await paraSekme(), C = await paraSekme(); let c: Promise<any> | null = null, ilk = true;
      const yaz = D.depo.setItem.bind(D.depo); vi.stubGlobal('localStorage', new Proxy(D.depo, { get: (h, k) => (k === 'setItem' ? (x: string, v: string) => { if (ilk && x.startsWith('agrovia_islem_')) { ilk = false; c = C.ode(); } yaz(x, v); } : (h as any)[k]) }));
      const a = await A.ode(); const cc = await c; expect(defter).toEqual([-500]); const gitmeyen = [a, cc].filter((x) => x !== 1); gitmeyen.forEach((e) => expect(e.message).toMatch(/gönderilmedi/)); if (!l) expect(gitmeyen).toHaveLength(1); // ötekinde numara sunucuda ortaklaşır: ikisi de aynı tek satır için "yazıldı" der
      if (!l) { expect(await A.ode()).toBeInstanceOf(A.Onceki); expect(defter).toEqual([-500]); }
    });
  it('[hata tekrarı] aynı sekmede Kaydet iki kez işlenirse ikincisi sorulur', async () => { locks(kilitler()); const { defter } = para(), A = await paraSekme(); const [, b] = await Promise.all([A.ode(), A.ode()]); expect(defter).toEqual([-500]); expect(b).toBeInstanceOf(A.Onceki); });
  it('öteki sekmenin isteği takılırsa sonsuza dek beklenmez; gönderilmediği söylenir', async () => {
    locks(kilitler()); const { defter, d } = para(), A = await paraSekme(), C = await paraSekme(); d.asili = true; void A.ode(); await new Promise((r) => setTimeout(r, 5));
    vi.useFakeTimers(); const p = C.ode(); await vi.advanceTimersByTimeAsync(31_000); expect((await p).message).toMatch(/başka bir sekmeden.*gönderilmedi/); expect(defter).toEqual([]);
  });
  it('[hata tekrarı] iz telefona yazılamıyorsa göndermeden önce sorulur; onaylanınca gider', async () => {
    locks(kilitler()); const { defter } = para(), A = await paraSekme(); D.ayar.yaz = () => { throw KOTA; }; const r = await A.ode(); expect(r).toBeInstanceOf(A.Onceki); expect(defter).toEqual([]); r.gordu(); expect(await A.ode()).toBe(1); expect(defter).toEqual([-500]);
  });
  it('[hata tekrarı] aynı toplu ödeme üyeler başka sırada girilse de tanınır', async () => { locks(kilitler()); const { defter } = para(), A = await paraSekme(), C = await paraSekme(); await A.ode([['u1', -1], ['u2', -2]]); expect(await C.ode([['u2', -2], ['u1', -1]])).toBeInstanceOf(C.Onceki); expect(defter).toEqual([-1, -2]); });
});

const ANAHTAR = 'agrovia_bekleyen_k_f', eski = (...L: string[]) => JSON.stringify(L.map((id, i) => ({ ...inek(id, 5), id, zaman: i + 1 })));
const hepsi = (X: typeof B) => [...X.bekleyenler('k', 'f'), ...X.sorunlular('k', 'f')].map((x) => x.id).sort();

describe('E3 · eski listeye geri yazılmaz; başka sekmenin eklediği B kaybolmaz', () => {
  it('[hata tekrarı] telefon doluyken A çıkarılırken eski sekme B ekler: hangi anda olursa olsun B durur', async () => {
    for (let n = 0; n < 60; n++) {
      D.sifirla(); D.m.set(ANAHTAR, eski('A')); let i = 0; const f = () => { if (i++ === n) D.m.set(ANAHTAR, eski('A', 'B')); };
      D.ayar.oku = D.ayar.sil = f; D.ayar.yaz = (k) => { f(); if (k !== ANAHTAR) throw KOTA; };
      const X = await sekme(); const sildi = X.sorunluSil('k', 'f', 'A'); D.ayar.oku = D.ayar.yaz = D.ayar.sil = null; if (i <= n) break;
      const L = hepsi(await sekme()); expect(L, `an ${n}`).toContain('B'); expect(sildi, `an ${n}`).toBe(!L.includes('A'));
    }
  });
  it('sunucuya yazılan ama telefondan çıkarılamayan kayıt yeniden gönderilmez; yer açılınca çıkar', async () => {
    D.m.set(ANAHTAR, eski('a1')); D.ayar.yaz = () => { throw KOTA; }; const X = await sekme(); const r = await gonder(X); expect(r).toMatchObject({ gonderilen: 0, kaldi: 1 }); expect(r!.hatalar[0]).toContain('Yeniden girmeyin');
    const n = s.su.cagri.filter((c) => c.startsWith('inek_sut')).length; expect(n).toBeGreaterThan(0); await gonder(X); expect(s.su.cagri.filter((c) => c.startsWith('inek_sut'))).toHaveLength(n);
    D.ayar.yaz = null; await gonder(X); expect(hepsi(await sekme())).toEqual([]); expect(s.su.cagri.filter((c) => c.startsWith('inek_sut'))).toHaveLength(n);
  });
});

describe('E4 · silinen ya da gönderilen kayıt geç kalan kopyalamayla geri gelmez', () => {
  for (const [ad, yap] of [['silinen', async (X: typeof B) => { expect(X.sorunluSil('k', 'f', 'A')).toBe(true); }], ['gönderilen', async (X: typeof B) => { expect(await gonder(X)).toMatchObject({ gonderilen: 1 }); }]] as const)
    it(`[hata tekrarı] ${ad} A'nın üstüne eski kopya yazılır: bekleyen kayıt yok, işaret durur`, async () => {
      D.m.set(ANAHTAR, eski('A')); const X = await sekme(), kopya = JSON.stringify(JSON.parse(eski('A'))[0]); await yap(X);
      D.m.set(`${ANAHTAR}#A`, kopya); /* öteki sekme "yok mu?" denetimini işaretten önce yapmıştı */ for (const Y of [X, await sekme()]) { expect(hepsi(Y)).toEqual([]); expect(Y.okunamayanlar('k', 'f')).toEqual([]); }
      expect(D.m.get(`${ANAHTAR}#A`)).not.toBe(kopya);
    });
  it('4.98–5.0 sürümünün bıraktığı işaret de geçerlidir', async () => { D.m.set(ANAHTAR, eski('A', 'B')); D.m.set(`${ANAHTAR}#A`, '"bitti"'); expect(hepsi(await sekme())).toEqual(['B']); });
  it('silinen okunamayan parça da geç kopyayla geri gelmez', async () => {
    const h = '{"id":"x"}'; D.m.set(ANAHTAR, `[${h}]`); const X = await sekme(); expect(X.okunamayanlar('k', 'f')).toEqual([h]); const a = [...D.m.keys()].find((k) => D.m.get(k) === h)!; expect(X.okunamayanSil('k', 'f', h)).toBe(true); D.m.set(a, h); expect((await sekme()).okunamayanlar('k', 'f')).toEqual([]);
  });
});

describe('Orta önemdekiler', () => {
  it('[hata tekrarı] çıkış işareti duruyorken eski hesabın oturumu açılışta kullanılmaz', async () => {
    D.m.set('agrovia_cikis', '1'); D.m.set('sb-x-auth-token', '{}'); const sil = D.depo.removeItem.bind(D.depo); vi.stubGlobal('localStorage', { ...D.depo, getItem: D.depo.getItem, setItem: D.depo.setItem, key: D.depo.key, get length() { return D.m.size; }, removeItem: (k: string) => { if (!k.startsWith('sb-')) sil(k); } });
    const auth = { signOut: async () => ({ error: { name: 'AuthUnknownError' } }), getSession: async () => ({ data: { session: { user: 'eski' } } }) }; expect(await Cikis.acilisOturumu(auth)).toBeNull();
    D.m.clear(); expect(await Cikis.acilisOturumu(auth)).toEqual({ user: 'eski' });
  });
  it('[hata tekrarı] kodsuz arıza metni "hesap kapandı" sayılmaz; bilinen ret cümleleri sayılır', () => {
    for (const m of ['user service unavailable', 'session store error', 'token bucket limit', 'Forbidden for this user agent']) expect(oturumReddi({ status: 403, message: m }), m).toBe(false);
    for (const m of ['invalid JWT: unable to parse', 'JWT expired', 'User from sub claim in JWT does not exist', 'Session not found', 'User not found']) expect(oturumReddi({ status: 403, message: m }), m).toBe(true);
  });
});
