import { afterEach, describe, expect, it, vi } from 'vitest';
import { bugunkuIleFark, hesapCevir, isletmeAnahtari, urunAcilisi } from './hesap';

const C = (id: string, rol = 'sahip') => ({ tur: 'ciftlik', id, ad: 'Çiftlik ' + id, rol, ana: rol === 'sahip', durum: 'acik', calisan_id: null, urunler: ['farm'] });
const K = (id: string, rol = 'yonetici', ana = true) => ({ tur: 'kooperatif', id, ad: 'Koop ' + id, rol, ana, durum: 'acik', calisan_id: 'c' + id, urunler: rol === 'yonetici' ? ['coop', 'milk'] : ['milk'] });
const ozet = (...uyelikler: unknown[]) => ({ surum: 1, yonetilen: false, sifre_tamam: true, uyelikler });
const cevir = (...u: unknown[]) => hesapCevir(ozet(...u))!;

describe('hesap özeti okuma', () => {
  it('tanınmayan cevap "üyelik yok" sayılmaz, null döner', () => {
    for (const x of [null, undefined, [], 'x', {}, { ...ozet(), surum: 2 }, { ...ozet(), uyelikler: null }, { ...ozet(), sifre_tamam: undefined }, ozet(null), ozet({ ...C('1'), id: null }), ozet({ ...C('1'), urunler: 'farm' })]) expect(hesapCevir(x)).toBeNull();
    expect(cevir()).toEqual({ yonetilen: false, sifreTamam: true, acik: [] });
  });
  it('ileride eklenecek tür, rol veya ürün eski uygulamayı bozmaz ve ürün kazandırmaz', () => {
    const h = cevir(C('1'), { tur: 'klinik', id: 'v', ad: 'Klinik', rol: 'veteriner', durum: 'acik', urunler: ['vet'] }, { ...K('2'), rol: 'denetci' }, { ...C('3'), urunler: ['farm', 'sense'] });
    expect(h.acik.map((u) => [u.id, u.urunler])).toEqual([['1', ['farm']], ['3', ['farm']]]);
  });
  it('aynı numaralı çiftlik ve kooperatif karışmaz; aynı satır iki kez gelirse bir sayılır', () => {
    expect(cevir(C('1'), K('1'), C('1')).acik.map(isletmeAnahtari)).toEqual(['ciftlik:1', 'kooperatif:1']);
  });
  it('kapalı kooperatif yalnız başka açık üyelik yoksa söylenir', () => {
    const kapali = { tur: 'kooperatif', ad: 'Eski Koop', durum: 'kapali', urunler: [] };
    expect(cevir(kapali).kapaliKoop).toBe('Eski Koop');
    expect(cevir(C('1'), kapali).kapaliKoop).toBeUndefined();
  });
});

describe('ürüne basınca', () => {
  it('tek işletme açılır, birden çoksa sorulur, asla ilki seçilmez', () => {
    expect(urunAcilisi(cevir(C('1')), 'farm')).toMatchObject({ ne: 'ac', isletme: { id: '1' } });
    const iki = cevir(C('1'), C('2'));
    expect(urunAcilisi(iki, 'farm')).toMatchObject({ ne: 'sec', isletmeler: [{ id: '1' }, { id: '2' }] });
    expect(urunAcilisi(iki, 'farm', 'ciftlik:2')).toMatchObject({ ne: 'ac', isletme: { id: '2' } });
  });
  it('son seçim geçersizse (üyelik kapanmış, tür başka) yok sayılır', () => {
    const iki = cevir(C('1'), C('2'));
    for (const s of ['ciftlik:9', 'kooperatif:1', '1', '', null]) expect(urunAcilisi(iki, 'farm', s).ne).toBe('sec');
  });
  it('aynı kişi bir kooperatifte sütçü, ötekinde yönetici: Coop yalnız yönetici olduğunu açar', () => {
    const h = cevir(C('1'), K('2', 'personel'), K('3', 'yonetici', false));
    expect(urunAcilisi(h, 'coop')).toMatchObject({ ne: 'ac', isletme: { id: '3' } });
    expect(urunAcilisi(h, 'milk').ne).toBe('sec');
    expect(urunAcilisi(cevir(C('1')), 'coop')).toEqual({ ne: 'yok' });
  });
});

describe('bugünkü ekranla gölge karşılaştırma', () => {
  it('sade durumlarda fark yok', () => {
    expect(bugunkuIleFark(cevir(C('1')), { ciftlikId: '1', koop: null })).toEqual({ beklenen: [], hata: [] });
    expect(bugunkuIleFark(cevir(C('1'), K('2')), { ciftlikId: '1', koop: { id: '2', rol: 'yonetici', ana: true } })).toEqual({ beklenen: [], hata: [] });
  });
  it('beklenen farklar hatadan ayrılır', () => {
    expect(bugunkuIleFark(cevir(C('1'), C('2'), K('3'), K('4')), { ciftlikId: '1', koop: { id: '3', rol: 'yonetici', ana: true } })).toEqual({ beklenen: ['coklu_ciftlik', 'coklu_kooperatif'], hata: [] });
    expect(bugunkuIleFark(cevir(C('1'), K('2', 'personel')), { ciftlikId: null, koop: { id: '2', rol: 'personel', ana: true } })).toEqual({ beklenen: ['ciftlik_gizli'], hata: [] });
  });
  it('eksik üyelik, fazla üyelik ve yanlış rol hatadır', () => {
    expect(bugunkuIleFark(cevir(), { ciftlikId: '1', koop: { id: '2', rol: 'personel', ana: false } }).hata).toEqual(['ciftlik_uyusmuyor', 'kooperatif_uyusmuyor']);
    expect(bugunkuIleFark(cevir(C('1'), K('2')), { ciftlikId: null, koop: null }).hata).toEqual(['ciftlik_uyusmuyor', 'kooperatif_uyusmuyor']);
    expect(bugunkuIleFark(cevir(K('2')), { ciftlikId: null, koop: { id: '2', rol: 'personel', ana: true } }).hata).toEqual(['kooperatif_uyusmuyor']);
  });
});

describe('sunucudan okuma', () => {
  afterEach(() => { vi.doUnmock('../lib/supabase'); vi.resetModules(); });
  const kur = async (cevap: object, kisiler: (string | null)[] = ['a']) => {
    vi.resetModules(); let i = 0;
    const rpc = vi.fn(async () => cevap);
    vi.doMock('../lib/supabase', () => ({ supabase: { rpc, auth: { getSession: async () => { const id = kisiler[Math.min(i++, kisiler.length - 1)]; return { data: { session: id ? { user: { id } } : null } }; } } } }));
    return { getir: (await import('../data/hesapKaynak')).hesapGetir, rpc };
  };
  it('işlev yoksa veya cevap bozuksa bugünkü yola dönülür; internet yoksa ayrı söylenir', async () => {
    expect(await (await kur({ data: null, error: {}, status: 404 })).getir()).toEqual({ durum: 'yok' });
    expect(await (await kur({ data: { surum: 9 }, error: null, status: 200 })).getir()).toEqual({ durum: 'yok' });
    for (const status of [0, 503]) expect(await (await kur({ data: null, error: {}, status })).getir()).toEqual({ durum: 'ulasilamadi' });
  });
  it('istek sürerken hesap değişirse cevap kullanılmaz; kişi numarası gönderilmez', async () => {
    const s = await kur({ data: ozet(C('1')), error: null, status: 200 }, ['a', 'b']);
    expect(await s.getir()).toEqual({ durum: 'ulasilamadi' });
    expect(s.rpc.mock.calls).toEqual([['hesabim']]);
    expect((await (await kur({ data: ozet(C('1')), error: null, status: 200 })).getir()).durum).toBe('tamam');
  });
});
