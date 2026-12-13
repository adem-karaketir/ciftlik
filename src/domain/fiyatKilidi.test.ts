import { describe, expect, it } from 'vitest';
import { koopFiyatEsitle, koopFiyatYaz, sutAyBilgisi, yemKilitleri, type Fiyatlar } from './fiyatKilidi';
import type { KoopYem } from './kooperatif';
import type { FiyatKaydi } from './types';

const g = (s: string) => new Date(s + 'T00:00:00');
const k = (d: string, p: number, koop = false, not?: string): FiyatKaydi => ({ d: g(d), p, ...(koop ? { koop: true } : {}), ...(not ? { not } : {}) });
const ozet = (L: FiyatKaydi[]) => L.map((e) => `${e.d.getFullYear()}-${String(e.d.getMonth() + 1).padStart(2, '0')}-${String(e.d.getDate()).padStart(2, '0')}:${e.p}${e.koop ? 'K' : ''}`);
const yem = (x: Partial<KoopYem>): KoopYem => ({ id: 'y', ad: 'Süt yemi 19', birim: 'torba', torbaKg: 50, fiyat: 785, guncelleme: '2026-12-01T09:00:00Z', aktif: true, sira: 1, urun: 'sut_yemi', ...x });
const bos = (): Fiyatlar => ({ sut: [], sutyem: [], besiyem: [], buzyem: [], dana: [] });

describe('koopFiyatYaz', () => {
  it('aynı gündekinin yerine geçer; sonraki çiftçi fiyatlarını kooperatifin bir sonraki kaydına kadar kaldırır; geçmişi korur', () => {
    const L = [k('2026-10-05', 18), k('2026-11-01', 20, true), k('2026-11-10', 21), k('2026-12-01', 22, true), k('2026-12-05', 23), k('2026-12-13', 24)];
    expect(ozet(koopFiyatYaz(L, g('2026-11-01'), 20.5, 'A'))).toEqual(['2026-10-05:18', '2026-11-01:20.5K', '2026-12-01:22K', '2026-12-05:23', '2026-12-13:24']);
    expect(ozet(koopFiyatYaz(L, g('2026-12-01'), 22, 'A'))).toEqual(['2026-10-05:18', '2026-11-01:20K', '2026-11-10:21', '2026-12-01:22K']);
    expect(ozet(koopFiyatYaz([k('2026-12-13', 700)], g('2026-12-13'), 785.004, 'A'))).toEqual(['2026-12-13:785K']);
  });
});

describe('yemKilitleri', () => {
  it('yalnız satıştaki, türü işaretli torba fiyatları kilitlenir', () => {
    expect(yemKilitleri([yem({}), yem({ urun: 'besi_yemi', aktif: false }), yem({ urun: 'buzagi_yemi', birim: 'kg' }), yem({ urun: undefined, ad: 'Arpa' })])).toEqual(['sutyem']);
    expect(yemKilitleri([])).toEqual([]);
  });
});

describe('koopFiyatEsitle', () => {
  const T = g('2026-12-13');
  it('yem: bugün geçerli fiyat kooperatifinki değilse bugünden yazar; zaten öyleyse aynı nesneyi döndürür', () => {
    const f = { ...bos(), sutyem: [k('2026-12-10', 700)] };
    const n = koopFiyatEsitle(f, 'A Koop', [yem({})], {}, T);
    expect(ozet(n.sutyem)).toEqual(['2026-12-10:700', '2026-12-13:785K']);
    expect(n.sutyem[1].not).toBe('A Koop – Süt yemi 19');
    expect(n.sutyem[1].kg).toBe(50);
    expect(koopFiyatEsitle(n, 'A Koop', [yem({})], {}, T)).toBe(n);
    // ileri tarihli çiftçi fiyatı da kalkar
    const m = koopFiyatEsitle({ ...n, sutyem: [...n.sutyem, k('2026-12-20', 900)] }, 'A Koop', [yem({})], {}, T);
    expect(ozet(m.sutyem)).toEqual(['2026-12-10:700', '2026-12-13:785K']);
    // Sürüm 3.96: kooperatif torba ağırlığını değiştirince (fiyat aynı kalsa da) kayıt yenilenir
    const t = koopFiyatEsitle(n, 'A Koop', [yem({ torbaKg: 40 })], {}, T);
    expect(t).not.toBe(n);
    expect(t.sutyem[1].kg).toBe(40);
  });
  it('süt: her ay fiyatı ayın 1\'inden yazılır, kooperatifin artık olmayan ayı kalkar; ay sonrasındaki çiftçi fiyatı kalkar', () => {
    const f = { ...bos(), sut: [k('2026-09-15', 17), k('2026-10-01', 18, true), k('2026-12-05', 25)] };
    const n = koopFiyatEsitle(f, 'A Koop', [], { '2026-11': 19, '2026-10': 18.5 }, T);
    expect(ozet(n.sut)).toEqual(['2026-09-15:17', '2026-10-01:18.5K', '2026-11-01:19K']);
    expect(n.sut[2].not).toBe('A Koop – Kasım 2026 süt fiyatı');
    const m = koopFiyatEsitle(n, 'A Koop', [], { '2026-10': 18.5 }, T);
    expect(ozet(m.sut)).toEqual(['2026-09-15:17', '2026-10-01:18.5K']);
  });
});

describe('sutAyBilgisi', () => {
  it('kooperatif bu ayın fiyatını açıklamadıysa önceki ayınki geçerlidir', () => {
    expect(sutAyBilgisi([k('2026-11-01', 19, true)], g('2026-12-13'))).toEqual({ ay: 'Kasım 2026', bekleyen: 'Aralık' });
    expect(sutAyBilgisi([k('2026-11-01', 19, true), k('2026-12-01', 20, true)], g('2026-12-13'))).toEqual({ ay: 'Aralık 2026', bekleyen: undefined });
    expect(sutAyBilgisi([k('2026-12-01', 20)], g('2026-12-13'))).toBeNull();
    expect(sutAyBilgisi([], g('2026-12-13'))).toBeNull();
  });
});

describe('torbaKgTarihte', () => {
  it('kooperatifin kaydı kendi torba ağırlığını taşır; çiftçinin kaydında varsayılan geçerlidir', async () => {
    const { torbaKgTarihte } = await import('./fiyat');
    const L = [k('2026-11-01', 700), { ...k('2026-12-01', 640, true), kg: 40 }, k('2026-12-20', 720)];
    expect(torbaKgTarihte(L, g('2026-11-15'), 50)).toBe(50);
    expect(torbaKgTarihte(L, g('2026-12-13'), 50)).toBe(40);
    expect(torbaKgTarihte(L, g('2026-12-21'), 50)).toBe(50);
    expect(torbaKgTarihte([], g('2026-12-21'), 50)).toBe(50);
  });
});

describe('fiyatOzet torba ağırlığı', () => {
  it('torba ağırlığı değişince değişim kilogram fiyatıyla hesaplanır', async () => {
    const { fiyatOzet } = await import('./fiyat');
    const L = [k('2026-12-01', 890), { ...k('2026-12-13', 820, true), kg: 40 }];
    expect(fiyatOzet(L, g('2026-12-13'), 50)!.degisim).toBeCloseTo(((820 / 40 - 890 / 50) / (890 / 50)) * 100, 6);
    expect(fiyatOzet(L, g('2026-12-13'))!.degisim).toBeCloseTo(((820 - 890) / 890) * 100, 6);
  });
});
