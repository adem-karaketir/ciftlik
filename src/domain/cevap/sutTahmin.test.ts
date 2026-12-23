import { describe, expect, it } from 'vitest';
import { addDays, isoD } from '../../lib/format';
import type { KoopSut } from '../kooperatif';
import { sutTahmini } from './sutTahmin';

const T = new Date(2026, 11, 23), kur = (f: Record<string, (n: number) => number | null>, gun = 40): KoopSut[] => Object.entries(f).flatMap(([uyeId, g]) => Array.from({ length: gun }, (_, i) => ({ uyeId, tarih: isoD(addDays(T, -i - 1)), kg: g(i + 1) })).filter((s): s is KoopSut => s.kg !== null));

describe('yarınki süt tahmini', () => {
  it('sabit veren üyelerde tahmin tam tutar, karne sıfır yanılma', () => expect(sutTahmini(kur({ a: () => 100, b: () => 50 }), ['a', 'b'], T)).toMatchObject({ durum: 'tamam', tarih: '2026-12-24', toplam: 150, az: 150, cok: 150, karne: { gun: 14, yanilma: 0 } }));
  it('bugünün yarım kaydı tahmini düşürmez', () => { const s = kur({ a: () => 100 }); expect(sutTahmini([...s, { uyeId: 'a', tarih: isoD(T), kg: 5 }], ['a'], T).toplam).toBe(100); });
  it('iki günde bir veren üyede ortalama yarım gündür', () => expect(sutTahmini(kur({ a: () => 100, b: (n) => (n % 2 ? 200 : null) }), ['a', 'b'], T).uyeler.find((u) => u.uyeId === 'b')!.litre / 100).toBeCloseTo(1, 0));
  it('hep veren üyenin unutulan bir günü tahmini düşürmez ve sayılır; bırakan üyede sıfır sayılır', () => { const r = sutTahmini(kur({ a: () => 100, b: (n) => (n === 1 ? null : 100) }), ['a', 'b'], T); expect(r.toplam).toBe(200); expect(r.uyeler.find((u) => u.uyeId === 'b')!.atlanan).toBe(1); expect(sutTahmini(kur({ a: () => 100, b: (n) => (n <= 2 ? null : 100) }), ['a', 'b'], T).toplam).toBeLessThan(180); });
  it('üç ayrı unutulan gün tahmini birden düşürmez; art arda iki boş gün unutma sayılmaz', () => { expect(sutTahmini(kur({ a: () => 100, b: (n) => ([2, 5, 9].includes(n) ? null : 100) }), ['a', 'b'], T).toplam).toBe(200); expect(sutTahmini(kur({ a: () => 100, b: (n) => ([5, 6].includes(n) ? null : 100) }), ['a', 'b'], T).toplam).toBeLessThan(200); });
  it('hiç kayıt girilmemiş gün sıfır süt sayılmaz', () => expect(sutTahmini(kur({ a: (n) => (n >= 3 && n <= 5 ? null : 100) }), ['a'], T).toplam).toBe(100));
  it('yeni ve pasif üye uydurulmaz', () => { const r = sutTahmini(kur({ a: () => 100, yeni: (n) => (n <= 2 ? 80 : null), pasif: () => 500 }), ['a', 'yeni'], T); expect(r).toMatchObject({ toplam: 100, yetersizUye: ['yeni'] }); });
  it('aralık gerçek yanılmadan gelir ve tahmini içerir; azalan üyede tahmin fazla kalır ve karne bunu gösterir', () => { const r = sutTahmini(kur({ a: (n) => 100 + n * 2 }), ['a'], T); expect(r.karne.yanilma!).toBeGreaterThan(5); expect(r.az).toBeLessThan(r.toplam); expect(r.cok).toBeGreaterThanOrEqual(r.toplam); });
  it('karne geleceği görmez: günün kendisi değişince o günün tahmini değişmez', () => { const s = kur({ a: () => 100 }), d = isoD(addDays(T, -5)), t = (L: KoopSut[]) => sutTahmini(L, ['a'], T).karne.satirlar.find((x) => x.tarih === d)!.tahmin; expect(t(s.map((x) => (x.tarih === d ? { ...x, kg: 900 } : x)))).toBe(t(s)); });
  it('az kayıtta tahmin verilmez', () => { expect(sutTahmini(kur({ a: () => 100 }, 4), ['a'], T).durum).toBe('yetersiz'); expect(sutTahmini([], ['a'], T)).toMatchObject({ durum: 'yetersiz', toplam: 0, karne: { yanilma: null } }); });
});
