import { describe, expect, it } from 'vitest';
import { genelSut, sutSapmalari, type SutKaydi } from './sutSapma';

const T = '2026-12-26';
const L: SutKaydi[] = [150, 157, 160, 155, 12].map((kg, i) => ({ uyeId: 'a', tarih: `2026-12-${25 - i}`, kg }));
const kim = (id: string, kg: number, M = L) => sutSapmalari([[id, kg]], M, T).length;

describe('süt alımında parmak kayması', () => {
  it('ortanca tek bir az günden etkilenmez; o günün kaydı ve eski kayıtlar sayılmaz', () => {
    expect(genelSut(L, 'a', T)).toBe(155);
    expect(genelSut([...L, { uyeId: 'a', tarih: T, kg: 9000 }, { uyeId: 'a', tarih: '2026-11-01', kg: 9000 }], 'a', T)).toBe(155);
    expect(genelSut(L, 'b', T)).toBeUndefined();
  });
  it('sıfır fazla veya eksik yazılırsa sorulur', () => {
    expect(sutSapmalari([['a', 1570]], L, T)).toEqual([{ uyeId: 'a', yeni: 1570, genelde: 155 }]);
    expect(kim('a', 15.7)).toBe(1);
  });
  it('olağan değişimde ve kutuyu boşaltmada sorulmaz', () => {
    expect(kim('a', 200)).toBe(0); expect(kim('a', 90)).toBe(0); expect(kim('a', 0)).toBe(0);
  });
  it('az süt veren üyede küçük farklar sorulmaz', () => {
    const M = [{ uyeId: 'c', tarih: '2026-12-25', kg: 8 }];
    expect(kim('c', 20, M)).toBe(0); expect(kim('c', 80, M)).toBe(1);
  });
  it('hiç kaydı olmayan üyede yalnız çok yüksek miktar sorulur', () => {
    expect(kim('b', 400)).toBe(0); expect(kim('b', 4000)).toBe(1);
  });
});
