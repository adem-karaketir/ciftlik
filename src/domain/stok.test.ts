import { describe, expect, it } from 'vitest';
import { stokGecmisi, stokTahmini } from './stok';

const ref = new Date(2026, 11, 2);
describe('stok tahmini (Bölüm 26, test 78)', () => {
  it('1.000 kg / 50 kg = 20 gün, bitiş 22 Aralık, yeterli', () => {
    const t = stokTahmini(1000, 50, undefined, ref);
    if (t.yok) throw new Error('beklenmedi');
    expect(t.kalanGun).toBe(20);
    expect(t.bitis.getDate()).toBe(22);
    expect(t.seviye).toBe('Yeterli');
    expect(t.oneriKg).toBe(500);
  });
  it('eşikler: 14 planla, 7 kritik, 3 acil', () => {
    const s = (kg: number) => { const t = stokTahmini(kg, 10, undefined, ref); return t.yok ? '' : t.seviye; };
    expect(s(140)).toBe('Sipariş planla');
    expect(s(70)).toBe('Kritik');
    expect(s(30)).toBe('Acil');
  });
  it('tüketim yoksa "plan yok"', () => {
    expect(stokTahmini(500, 0, undefined, ref).yok).toBe(true);
  });
  it('siparişte bekleyen miktar öneriden düşer', () => {
    const t = stokTahmini(100, 10, undefined, ref, 150);
    if (t.yok) throw new Error();
    expect(t.oneriKg).toBe(50);
  });
});

describe('stok geçmişi (Sürüm 4.63)', () => {
  const g = (n: number) => new Date(2026, 11, 2 - n);
  it('bugünkü stoktan geriye: tüketim geri eklenir, alım çıkarılır, başka yem ve gelecek tarih ayrılır', () => {
    const L = [
      { feedId: 'a', d: g(0), kg: -50 },   // bugün tüketim
      { feedId: 'a', d: g(1), kg: -50 },   // dün tüketim
      { feedId: 'a', d: g(1), kg: 500 },   // dün alım
      { feedId: 'a', d: g(2), kg: -20 },   // sayım farkı
      { feedId: 'b', d: g(1), kg: 999 },   // başka yem
      { feedId: 'a', d: new Date(2026, 11, 5), kg: 100 }, // ileri tarihli alım
      { feedId: 'a', d: g(40), kg: 1e6 },  // aralık dışı
    ];
    const R = stokGecmisi(1100, L, 'a', 4, ref);
    expect(R.map((x) => x.kg)).toEqual([620, 600, 1050, 1000]);
    expect(R[3].d.getTime()).toBe(ref.getTime());
    expect(R[0].d.getDate()).toBe(29);
  });
  it('hareket yoksa düz çizgi', () => {
    expect(stokGecmisi(300, [], 'a', 3, ref).map((x) => x.kg)).toEqual([300, 300, 300]);
  });
});
