import { describe, expect, it } from 'vitest';
import { stokTahmini } from './stok';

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
