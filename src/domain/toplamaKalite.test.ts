import { describe, expect, it } from 'vitest';
import { kaliteHaritasi, kaliteAnahtar, kaliteOzet, kaliteSorun, kaliteUyarilari } from './toplamaKalite';

describe('toplamada kalite (Sürüm 4.58)', () => {
  it('sorun: alkol pozitif veya sınırdan sıcak', () => {
    expect(kaliteSorun(undefined, 8)).toEqual({ alkol: false, sicak: false });
    expect(kaliteSorun({ uyeId: 'u', tarih: '2026-12-01', vardiya: 'gun', sicaklik: 8 }, 8).sicak).toBe(false);
    expect(kaliteSorun({ uyeId: 'u', tarih: '2026-12-01', vardiya: 'gun', sicaklik: 8.1 }, 8).sicak).toBe(true);
    expect(kaliteSorun({ uyeId: 'u', tarih: '2026-12-01', vardiya: 'gun', alkol: 'pozitif' }, 8).alkol).toBe(true);
    expect(kaliteSorun({ uyeId: 'u', tarih: '2026-12-01', vardiya: 'gun', alkol: 'negatif' }, 8).alkol).toBe(false);
  });
  it('özet yazısı', () => {
    expect(kaliteOzet({ uyeId: 'u', tarih: '2026-12-01', vardiya: 'gun', sicaklik: 4.3, alkol: 'negatif', numune: 'N-1' })).toBe('4,3 °C • alkol − • numune N-1');
    expect(kaliteOzet({ uyeId: 'u', tarih: '2026-12-01', vardiya: 'gun', alkol: 'pozitif' })).toBe('alkol +');
  });
  it('harita anahtarı sağımı ayırır', () => {
    const m = kaliteHaritasi([{ uyeId: 'u', tarih: '2026-12-01', vardiya: 'sabah', sicaklik: 5 }, { uyeId: 'u', tarih: '2026-12-01', vardiya: 'aksam', sicaklik: 9 }]);
    expect(m.get(kaliteAnahtar('u', '2026-12-01', 'aksam'))?.sicaklik).toBe(9);
  });
  it('uyarılar: son 3 gün, sorunlular, en yeni üstte', () => {
    const L = kaliteUyarilari([
      { uyeId: 'a', tarih: '2026-12-21', vardiya: 'gun', sicaklik: 5 },
      { uyeId: 'b', tarih: '2026-12-20', vardiya: 'gun', sicaklik: 11 },
      { uyeId: 'c', tarih: '2026-12-21', vardiya: 'gun', alkol: 'pozitif' },
      { uyeId: 'd', tarih: '2026-12-18', vardiya: 'gun', alkol: 'pozitif' },
    ], 8, '2026-12-21');
    expect(L.map((x) => x.uyeId)).toEqual(['c', 'b']);
    expect(L[1].sicakSorun).toBe(true);
  });
});
