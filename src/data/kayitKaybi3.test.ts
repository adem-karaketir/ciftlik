/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Sürüm 4.97 – docs/ortak/inceleme_kayit_493.md bulgularının regresyon testleri (E1–E5 ve orta önemdekiler).
 * "[hata tekrarı]" yazanlar 4.96 kodunda (cd97291) başarısız olur. "İki sekme": aynı depoyu paylaşan iki ayrı uygulama kopyası.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sahteDepo, dosya82, kilitler, sahteIdb } from './sahteDepo';
import type { sahteSunucu } from './sahteSunucu';
const s = vi.hoisted(() => ({ su: null as unknown as ReturnType<typeof sahteSunucu>, rpc: null as any }));
vi.mock('../lib/supabase', async () => { const m = await import('./sahteSunucu'); s.su ??= m.sahteSunucu(); return { supabase: { from: s.su.istemci.from, rpc: (fn: string, a: any) => (fn.startsWith('koop') ? s.rpc : s.su.istemci.rpc)(fn, a) } }; });
import * as B from './bekleyen';
import { demoVeri, type Veri } from './kaynak';
import { hepsiniAl } from './sayfala';
import { yazici, type InekSutGirdi, type SutGirdi } from './yaz';
import { isoD, today } from '../lib/format';
import type { SutGun } from '../domain/types';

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
const o = (hayvanId: string, litre: number | null, onceki: number | null = null): O => ({ hayvanId, litre, ilacli: false, onceki });
const inekG = (olcumler: O[], ek: Partial<InekSutGirdi> = {}): InekSutGirdi => ({ tarih: T, sagim: 'sabah', olcumler, buzagi: 0, harici: 0, dokulen: 0, ilacliOnay: false, onceki: null, ...ek });
const inek = (olcumler: O[], ek: Partial<InekSutGirdi> = {}) => ({ tur: 'inekSut' as const, g: inekG(olcumler, ek) });
const bas = (sabah: number | null, aksam: number | null, ilacli = 0) => ({ sabah, aksam, toplam: (sabah ?? 0) + (aksam ?? 0), buzagi: 0, harici: 0, dokulen: 0, ilacli, tek: false, ilacliOnay: false, not: '' });
const tank = (ek: Partial<SutGirdi> = {}) => ({ tur: 'sut' as const, g: { tarih: T, ...bas(100, 0), onceki: null, ...ek } as SutGirdi });
const yaz = (g: InekSutGirdi, v = veri()) => yazici(v, () => undefined, async () => undefined).inekSutKaydet(g);
const olc = (animal_id: string, litre: number, sagim = 'sabah') => ({ animal_id, tarih: t, sagim, litre, ilacli: false });
const onayla = async () => { B.sorunluGonder('k', 'f', B.sorunlular('k', 'f')[0].id, true); return gonder(); };

describe('E1 · elle ayrılmış ilaçlı süt sessizce satışa geçmez', () => {
  const satilan = () => { const g = s.su.gun[0]; return g.toplam_l - g.ilacli_l; };
  beforeEach(() => s.su.gunYaz({ tarih: t, sabah_l: 10, toplam_l: 10, ilacli_l: 4 }));
  it('[hata tekrarı] toplam aynı (10 L) olsa da ilaçlı 4 → 0 ayrıca sorulur; onaysız satılan 6 L\'yi aşmaz', async () => {
    const m = await yaz(inekG([o('a1', 10)], { onceki: bas(10, null, 4) }));
    expect(satilan()).toBe(6); expect(m).toContain('İlaçlı süt'); expect(m).toContain('4 L');
  });
  it('[hata tekrarı] internetsiz ekran ve deneme modu da aynı soruyu sorar', async () => {
    const v = demoVeri('D'); v.inekSut = []; v.sut[t] = { total: 10, sold: 6, calf: 0, ext: 0, ilacli: 4, dokulen: 0, sabah: 10, aksam: null } as SutGun;
    const r = await B.yereldeUygula(v, inek([o('a1', 10)], { onceki: bas(10, null, 4) })); expect(r.hata).toContain('İlaçlı süt'); expect(r.veri.sut[t]?.sold).toBe(6);
  });
  it('[hata tekrarı] çevrimdışı kayıt sonradan gönderilirken de sorulur; kullanıcı onaylarsa ölçümlerin sonucu yazılır', async () => {
    B.bekleyenEkle('k', 'f', inek([o('a1', 10)])); expect(await gonder()).toMatchObject({ gonderilen: 0 }); expect(satilan()).toBe(6);
    expect(await onayla()).toMatchObject({ gonderilen: 1 }); expect(s.su.gun[0]).toMatchObject({ toplam_l: 10, ilacli_l: 0 });
  });
  it('ikinci sağım (akşam) elle ayrılan ilaçlıya dokunmaz ve soru çıkarmaz', async () => {
    expect(await yaz(inekG([o('a1', 5)], { sagim: 'aksam', onceki: bas(10, null, 4) }))).toBeNull(); expect(s.su.gun[0]).toMatchObject({ toplam_l: 15, ilacli_l: 4 });
  });
  it('[hata tekrarı] akşam ölçüldükten sonra sabah ölçülürse yine sorulur', async () => {
    await yaz(inekG([o('a1', 5)], { sagim: 'aksam', onceki: bas(10, null, 4) }));
    s.su.ayar.kural79 = false; // 78. dosya henüz çalıştırılmamışken de: soruyu telefon sorar
    s.su.gun[0].ilacli_l = 4; await yaz(inekG([o('a1', 10)], { onceki: bas(10, 5, 4) })); expect(satilan()).toBe(11);
  });
});

describe('E3 · onay yalnız görülen hayvana, alana ve değerlere geçer', () => {
  it('[hata tekrarı] adı da küpesi de ekranda aynı görünen iki inekten birinin onayı ötekine geçmez', async () => {
    const v = veri(), [a, b] = v.hayvanlar; const ayni = (x: Veri) => { x.hayvanlar[0].isim = x.hayvanlar[1].isim = ''; x.hayvanlar[0].kupe = 'TR510001068954'; x.hayvanlar[1].kupe = 'TR510001068954'; return x; };
    const git = () => B.bekleyenleriGonder('k', 'f', async () => ayni(veri()));
    s.su.olcumYaz([olc(a.id, 10), olc(b.id, 10)]); s.su.gunYaz({ tarih: t, sabah_l: 20, toplam_l: 20 });
    B.bekleyenEkle('k', 'f', inek([o(a.id, 12, 10), o(b.id, 12, 10)], { onceki: bas(20, null) }));
    s.su.olcumYaz([olc(a.id, 14)]); s.su.gunYaz({ tarih: t, sabah_l: 24, toplam_l: 24 }); await git();
    B.sorunluGonder('k', 'f', B.sorunlular('k', 'f')[0].id, true);
    s.su.olcumYaz([olc(b.id, 14)]); s.su.gunYaz({ tarih: t, sabah_l: 28, toplam_l: 28 });
    expect(await git()).toMatchObject({ gonderilen: 0 }); expect(s.su.olcum.map((x) => x.litre)).toEqual([14, 14]);
  });
  it('[hata tekrarı] 14 + 20 için verilen onay, toplamı aynı olan 15 + 19\'u silmez', async () => {
    s.su.gunYaz({ tarih: t, sabah_l: 10, aksam_l: 20, toplam_l: 30 }); B.bekleyenEkle('k', 'f', tank({ sabah: null, aksam: null, toplam: 32, tek: true, onceki: bas(10, 20) }));
    s.su.gunYaz({ tarih: t, sabah_l: 14, aksam_l: 20, toplam_l: 34 }); await gonder(); const m = B.sorunlular('k', 'f')[0].neden; 
    B.sorunluGonder('k', 'f', B.sorunlular('k', 'f')[0].id, true); s.su.gunYaz({ tarih: t, sabah_l: 15, aksam_l: 19, toplam_l: 34 });
    expect(await gonder()).toMatchObject({ gonderilen: 0 }); expect(s.su.gun[0]).toMatchObject({ sabah_l: 15, aksam_l: 19 });
    expect(m).toContain('sabah 14 L'); expect(m).toContain('akşam 20 L');
    expect(await onayla()).toMatchObject({ gonderilen: 1 }); expect(s.su.gun[0]).toMatchObject({ sabah_l: null, toplam_l: 32, tek_giris: true });
  });
  it('ilgisiz not değişikliği yeni onay istemez', async () => {
    s.su.gunYaz({ tarih: t, sabah_l: 14, toplam_l: 14 }); B.bekleyenEkle('k', 'f', tank({ ...bas(12, null), onceki: bas(10, null) })); await gonder();
    s.su.gunYaz({ tarih: t, notlar: 'başka not' }); expect(await onayla()).toMatchObject({ gonderilen: 1 }); expect(s.su.gun[0]).toMatchObject({ sabah_l: 12, notlar: 'başka not' });
  });
  it('[hata tekrarı] 4.93 deneme kuyruğundaki yazılı (metin) onay hiçbir şeyi onaylamaz, kayıt da bozuk sayılmaz', async () => {
    const x = tank({ ...bas(12, null), onceki: bas(10, null) }); D.m.set('agrovia_bekleyen_k_f', JSON.stringify([{ ...x, g: { ...x.g, onay: ['Sabah: sizinki 12 L, kayıtlı olan 14 L'] }, id: 'z', zaman: 1 }]));
    s.su.gunYaz({ tarih: t, sabah_l: 14, toplam_l: 14 }); await gonder(); expect(s.su.gun[0].sabah_l).toBe(14); expect(B.okunamayanlar('k', 'f')).toHaveLength(0); expect(B.sorunlular('k', 'f')).toHaveLength(1);
  });
});

describe('E4 · iki sekme aynı anda çevrimdışı kayıt eklerse ikisi de kalır', () => {
  const sekme = async () => { vi.resetModules(); return import('./bekleyen'); };
  it('[hata tekrarı] A okuduktan sonra yazmadan önce B ekler: ikisi de başarı alır ve yeniden açılınca ikisi de vardır', async () => {
    const A = await sekme(), C = await sekme(); let sonucB: unknown = null, n = 0;
    // depoya her dokunuşta bir kez araya girilir: hangi adımda girilirse girilsin kayıt kaybolmamalı
    for (let adim = 0; adim < 12; adim++) {
      D.sifirla(); n = 0; sonucB = null;
      const araya = () => { if (n++ !== adim) return; D.ayar.oku = D.ayar.yaz = null; sonucB = C.bekleyenEkle('k', 'f', inek([o('b', 2)])); };
      D.ayar.oku = D.ayar.yaz = araya; const sonucA = A.bekleyenEkle('k', 'f', inek([o('a', 1)])); D.ayar.oku = D.ayar.yaz = null;
      const L = (await sekme()).bekleyenler('k', 'f').map((x) => (x.g as InekSutGirdi).olcumler[0].hayvanId);
      expect([adim, L.includes('a') === (sonucA === true), sonucB === null || L.includes('b')]).toEqual([adim, true, true]); expect(sonucA).toBe(true);
    }
  });
  it('[hata tekrarı] canlıdaki eski liste varken de iki sekmenin eklediği ve eskiler korunur', async () => {
    D.m.set('agrovia_bekleyen_k_f', JSON.stringify([{ ...inek([o('e', 9)]), id: 'e1', zaman: 1 }, { id: 'bozuk' }]));
    const A = await sekme(), C = await sekme(); let bir = false;
    D.ayar.oku = () => { if (bir) return; bir = true; C.bekleyenEkle('k', 'f', inek([o('b', 2)])); };
    A.bekleyenEkle('k', 'f', inek([o('a', 1)])); D.ayar.oku = null;
    const Y = await sekme(); expect(Y.bekleyenler('k', 'f').map((x) => (x.g as InekSutGirdi).olcumler[0].hayvanId).sort()).toEqual(['a', 'b', 'e']); expect(Y.okunamayanlar('k', 'f')).toHaveLength(1);
  });
  it('bozulmuş tek satır sağlam kaydı etkilemez, "okunamayan" olarak durur ve ancak kullanıcı silerse gider', async () => {
    const A = await sekme(); A.bekleyenEkle('k', 'f', inek([o('a', 1)])); D.m.set('agrovia_bekleyen_k_f#x', '{"yarım');
    const Y = await sekme(); expect(Y.bekleyenler('k', 'f')).toHaveLength(1); const L = Y.okunamayanlar('k', 'f'); expect(L).toHaveLength(1);
    Y.okunamayanSil('k', 'f', L[0]); expect(Y.okunamayanlar('k', 'f')).toHaveLength(0); expect(Y.bekleyenler('k', 'f')).toHaveLength(1);
  });
  it('gönderilmekte olan kaydı öteki sekme silmek isterse "silindi" denmez (5.4); gönderim bitince silinir ve geri gelmez', async () => {
    const A = await sekme(), C = await sekme(); A.bekleyenEkle('k', 'f', inek([o('a', 1)])); const id = A.bekleyenler('k', 'f')[0].id;
    s.su.ayar.hata = { code: 'P0001', message: 'Ret.' }; let bir = false, sil: Promise<string> | null = null;
    D.ayar.yaz = () => { if (bir) return; bir = true; sil = C.sorunluSil('k', 'f', id); };
    await A.bekleyenleriGonder('k', 'f', async () => veri()); D.ayar.yaz = null; expect(await sil).toBe('gonderiliyor'); expect(C.sorunlular('k', 'f')).toHaveLength(1); expect(await C.sorunluSil('k', 'f', id)).toBe('silindi'); const Y = await sekme(); expect([...Y.bekleyenler('k', 'f'), ...Y.sorunlular('k', 'f')]).toHaveLength(0);
  });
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

describe('E2 · iki sekme tek ödemeyi bir kez yazar', () => {
  beforeEach(() => { vi.stubGlobal('navigator', {}); }); // tarayıcı kilidi olmadan
  /** iki sekme de önceki numarayı görür; ikisinin sorusu da yanıtlanmadan hiçbiri yazmaz */
  const kur = async () => { const x = para(), A = await paraSekme(), C = await paraSekme(); x.d.once = KOPUK; await A.ode(); let bekleyen = 2; const ac: (() => void)[] = []; x.d.kapandi = () => new Promise((r) => { ac.push(r); if (!--bekleyen) { x.d.kapandi = null; ac.forEach((f) => f()); } }); return { ...x, A, C }; };
  it('[hata tekrarı] ikisi de "yazılmamış" cevabını alıp yeniden gönderirse tek satır, 500 ₺', async () => {
    const { defter, A, C } = await kur(); const r = await Promise.all([A.ode(), C.ode()]); expect(defter).toEqual([500]); expect(r).toEqual([1, 1]);
  });
  it('[hata tekrarı] tutarlar farklıysa ikincisi yazılmadan sorulur; onaylanınca o da yazılır', async () => {
    const { defter, A, C } = await kur(); const [a, c] = await Promise.all([A.ode(500), C.ode(600)]); expect(defter).toEqual([500]); expect(a).toBe(1); expect(c).toBeInstanceOf(C.Onceki); c.onayla(); expect(await C.ode(600)).toBe(1); expect(defter).toEqual([500, 600]);
  });
  it('[hata tekrarı] A\'nın isteği yoldayken B aynı ödemeyi girerse, A yeniden deneyince ikinci kez yazılmaz', async () => {
    const { defter, d } = para(), A = await paraSekme(), C = await paraSekme(); let git = () => {}; const once = s.rpc; let ilk = true;
    s.rpc = async (fn: string, a: any) => { if (fn === 'koop_cari_ekle_tekil' && ilk) { ilk = false; await new Promise<void>((r) => { git = r; }); } return once(fn, a); };
    const pa = A.ode(); await vi.waitFor(() => expect(ilk).toBe(false)); const b = await C.ode(); git(); const a = await pa; if (a !== 1) await A.ode();
    expect(b).toBe(1); expect(a).toBeInstanceOf(A.Onceki); expect(defter).toEqual([500]); expect(d.gidenler).toHaveLength(1); // 82. dosya: sunucu benzerini görür, A'nınkini yazmadan sordurur
  });
  it('[hata tekrarı] A yeniden gönderip işini bitirdikten SONRA B\'de Kaydet\'e basılırsa önce sorulur; onayla yazılır, 10 dakika sonra sorulmaz', async () => {
    const { defter, d } = para(), A = await paraSekme(), C = await paraSekme(), E = await paraSekme(); d.once = KOPUK; await A.ode(); expect(await A.ode()).toBe(1);
    const c = await C.ode(); expect(defter).toEqual([500]); expect(c).toBeInstanceOf(C.Onceki); expect(await A.ode(20)).toBe(1); c.onayla(); expect(await C.ode()).toBe(1); expect(defter).toEqual([500, 20, 500]);
    d.once = KOPUK; await A.ode(7); await A.ode(7); vi.useFakeTimers({ now: Date.now() + 11 * 60_000, toFake: ['Date'] }); try { expect(await E.ode(8)).toBe(1); } finally { vi.useRealTimers(); }
    expect(defter).toEqual([500, 20, 500, 7, 8]); expect([...D.m].filter(([x, v]) => x.startsWith('agrovia_islem_') && !v.includes('"bitti"'))).toHaveLength(0);
  });
  it('bilerek girilen ikinci aynı ödeme engellenmez', async () => { const { defter } = para(), A = await paraSekme(); await A.ode(); expect(await A.ode()).toBe(1); expect(defter).toEqual([500, 500]); });
});

describe('E5 · sonuç doğrulanamıyorsa yeni ödeme gönderilmez', () => {
  const BOZUK: [string, any][] = [['boş gövde', null], ['boş metin', ''], ['boş nesne', {}], ['başka numara', { islem: '00000000-0000-4000-8000-0000000000ff', durum: 'kapatildi', halef: '00000000-0000-4000-8000-0000000000fe' }], ['tanınmayan durum', 'DURUM'], ['halefsiz', 'HALEF'], ['sıfır', 0]];
  for (const [ad, c] of BOZUK) it(`[hata tekrarı] sorgu 200 ama ${ad}`, async () => {
    const { d, defter } = para(), A = await paraSekme(); d.once = { data: null, error: { message: 'Service Unavailable' }, status: 503 }; await A.ode(); const id = d.gidenler[0];
    d.kapat = { data: c === 'DURUM' ? { islem: id, durum: 'belki' } : c === 'HALEF' ? { islem: id, durum: 'kapatildi', halef: null } : c, error: null, status: 200 };
    expect((await A.ode()).message).toMatch(/bu kayıt gönderilmedi/); expect(d.gidenler).toHaveLength(1); expect(defter).toEqual([]);
  });
  for (const v of [null, 0, 2, '', {}]) it(`[hata tekrarı] ödemenin kendi cevabı 200 ama ${JSON.stringify(v)}: numara silinmez, sonra sorulur`, async () => {
    const { d, defter } = para(), A = await paraSekme(); d.sonra = { data: v, error: null, status: 200 };
    expect(A.belirsiz(await A.ode())).toBe(true); expect(await A.ode()).toBeInstanceOf(A.Onceki); expect(defter).toEqual([500]);
  });
  it('[hata tekrarı] telefondaki izler okunamıyorsa boş sayılmaz: gönderilmeden sorulur, eski iz ezilmez, onaydan sonra kilitli kalmaz', async () => {
    const { d, defter } = para(), A = await paraSekme(); d.once = KOPUK; await A.ode(); const iz = JSON.stringify([...D.m]);
    const C = await paraSekme(); D.ayar.oku = () => { throw new Error('izin yok'); };
    const e = await C.ode(); expect(e).toBeInstanceOf(C.Onceki); expect(d.gidenler).toHaveLength(1); expect(JSON.stringify([...D.m])).toBe(iz);
    e.onayla(); expect(await C.ode()).toBe(1); expect(defter).toEqual([500]); expect(await C.ode()).toBeInstanceOf(C.Onceki);
    D.ayar.oku = null; expect([...D.m].some(([, x]) => x.includes(d.gidenler[0]))).toBe(true);
  });
  for (const [kod, status] of [['50400', 504], ['PGRST999', 408], ['23505', 503], ['22023', undefined]] as const) it(`[hata tekrarı] ${status ?? 'durumsuz'} + ${kod} belirsizdir`, async () => {
    const { d, defter } = para(), A = await paraSekme(); d.sonra = { data: null, error: { code: kod, message: 'gateway timeout' }, status };
    expect(A.belirsiz(await A.ode())).toBe(true); expect(await A.ode()).toBeInstanceOf(A.Onceki); expect(defter).toEqual([500]);
  });
});

describe('Orta önemdekiler', () => {
  it('[hata tekrarı] 10,04 + 10,04: telefon da veritabanı gibi 20,0 L hesaplar ve gösterir', async () => {
    let son: any, K: any; expect(await yaz(inekG([o('a1', 10.04), o('a2', 10.04)], { kaydedilen: (g, x) => { son = g; K = x; } }))).toBeNull();
    expect(son.toplam).toBe(20); expect(K.map((x: any) => x.litre)).toEqual([10, 10]); expect(s.su.gun[0].toplam_l).toBe(20);
    const r = await B.yereldeUygula(demoVeri('D'), inek([o('a1', 10.04), o('a2', 10.04)], { sagim: 'tek' })); expect(r.veri.inekSut.filter((x) => x.tarih === t && x.sagim === 'tek').map((x) => x.litre)).toEqual([10, 10]);
  });
  it('[hata tekrarı] yarım değerler veritabanı gibi yukarı yuvarlanır (4,35 → 4,4)', async () => { let K: any; await yaz(inekG([o('a1', 4.35)], { kaydedilen: (_g, x) => { K = x; } })); expect(K[0].litre).toBe(4.4); expect(s.su.olcum[0].litre).toBe(4.4); });
  it('[hata tekrarı] günlük kayıtta da sabah ve akşam ayrı ayrı yuvarlanıp toplanır', async () => {
    await yazici(veri(), () => undefined, async () => undefined).sutKaydet({ ...tank({ ...bas(10.04, 10.04) }).g }); expect(s.su.gun[0]).toMatchObject({ sabah_l: 10, aksam_l: 10, toplam_l: 20 });
  });
  it('[hata tekrarı] sunucu istek başına 1.000\'den az satır verse de bütün satırlar okunur', async () => {
    const L = [1, 2, 3, 4, 5]; const r = await hepsiniAl<number>(async (a: number, b: number) => ({ data: L.slice(a, Math.min(b + 1, a + 2)), error: null, count: L.length })); expect(r.data).toEqual(L);
    const M = Array.from({ length: 700 }, (_, i) => i); expect((await hepsiniAl(async (a: number, b: number) => ({ data: M.slice(a, Math.min(b + 1, a + 250)), error: null }))).data).toEqual(M);
    expect((await hepsiniAl(async (a: number) => ({ data: L.slice(a, 2), error: null, count: 5 }))).error).toBeTruthy(); // eksik okuma başarı sayılmaz
  });
  it('[hata tekrarı] düşük satır sınırında ikinci sayfadaki ineğin değeri sorulmadan ezilmez', async () => {
    s.su.ayar.satirSiniri = 3; s.su.olcumYaz([...'xyzw'].map((x) => olc(x, 3, 'sabah')).concat(olc('a1', 14))); s.su.gunYaz({ tarih: t, sabah_l: 26, toplam_l: 26 });
    expect(await yaz(inekG([o('a1', 10)]))).toContain('sizinki 10 L, kayıtlı olan 14 L'); expect(s.su.olcum.find((x) => x.animal_id === 'a1')?.litre).toBe(14);
  });
  it('[hata tekrarı] bir sağımın son ölçümü silinince o sağımın toplamı da silineceği sorulur', async () => {
    s.su.olcumYaz([olc('a1', 10)]); s.su.gunYaz({ tarih: t, sabah_l: 10, aksam_l: 20, toplam_l: 30 }); B.bekleyenEkle('k', 'f', inek([o('a1', null, 10)], { onceki: bas(10, 20) }));
    expect((await gonder())?.hatalar[0]).toContain('kayıtlı olan 10 L'); expect(s.su.gun[0].toplam_l).toBe(30); expect(await onayla()).toMatchObject({ gonderilen: 1 }); expect(s.su.gun[0].toplam_l).toBe(20);
  });
});
