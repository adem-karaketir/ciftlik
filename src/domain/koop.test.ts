import { describe, expect, it } from 'vitest';
import { bakiye, devirZinciri, koopAy, zincirTutarli } from './koop';
import type { KoopHareket } from './types';

const H = (id: number, y: number, m: number, d: number, tur: KoopHareket['tur'], tutar: number, mik?: number): KoopHareket =>
  ({ id, d: new Date(y, m, d), tur, ac: tur, tutar, mik });

const veri: KoopHareket[] = [
  H(1, 2026, 0, 1, 'acilis', 12500),
  H(2, 2026, 0, 3, 'sut', 10000.5, 470),
  H(3, 2026, 0, 5, 'yem', -6850, 10),
  H(4, 2026, 0, 31, 'kesinti', -250),
  H(5, 2026, 1, 10, 'tahsil', -15000),
  H(6, 2026, 1, 12, 'sut', 9000, 420),
  H(7, 2026, 1, 20, 'odeme', 2000),
];

describe('kooperatif devri (Bölüm 35)', () => {
  it('ilk ayda açılış ayrı satırdır, devreden 0', () => {
    const o = koopAy(veri, new Date(2026, 0, 1));
    expect(o.dev).toBe(0);
    expect(o.acilis).toBe(12500);
    expect(o.ayNet).toBeCloseTo(10000.5 - 6850 - 250, 2);
    expect(o.son).toBeCloseTo(12500 + 2900.5, 2);
    expect(o.sutKg).toBe(470);
    expect(o.yemTorba).toBe(10);
  });
  it('ay sonu bir sonraki ayın devredenidir', () => {
    const oca = koopAy(veri, new Date(2026, 0, 1)), sub = koopAy(veri, new Date(2026, 1, 1));
    expect(sub.dev).toBeCloseTo(oca.son, 2);
    expect(sub.para).toBe(-13000);
    expect(sub.son).toBeCloseTo(oca.son + 9000 - 13000, 2);
  });
  it('zincir tutarlı ve son ay sonu genel bakiyeye eşit', () => {
    const z = devirZinciri(veri, new Date(2026, 2, 1), 3);
    expect(zincirTutarli(z)).toBe(true);
    expect(z[2].son).toBeCloseTo(bakiye(veri), 2);
  });
});
