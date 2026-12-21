import { describe, expect, it } from 'vitest';
import { kaliteHaritasi, kaliteAnahtar, kaliteOzet, kaliteSorun, kaliteUyarilari, reddedildi, redToplam } from './toplamaKalite';

describe('toplamada kalite (Sürüm 4.58)', () => {
  it('sorun: alkol pozitif veya sınırdan sıcak', () => {
    expect(kaliteSorun(undefined, 8)).toEqual({ alkol: false, sicak: false, antibiyotik: false });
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
  it('antibiyotik (4.62): özet, reddedildi, uyarıda önce gelir, red toplamı', () => {
    const p = { uyeId: 'e', tarih: '2026-12-21', vardiya: 'sabah' as const, antibiyotik: 'pozitif' as const, redLitre: 42 };
    expect(kaliteOzet(p)).toBe('antibiyotik + (42 L reddedildi)');
    expect(kaliteOzet({ uyeId: 'u', tarih: '2026-12-01', vardiya: 'gun', antibiyotik: 'pozitif' })).toBe('antibiyotik + (süt reddedildi)');
    expect(kaliteOzet({ uyeId: 'u', tarih: '2026-12-01', vardiya: 'gun', sicaklik: 4, antibiyotik: 'negatif' })).toBe('4,0 °C • antibiyotik −');
    expect(reddedildi(p)).toBe(true);
    expect(reddedildi({ uyeId: 'u', tarih: '2026-12-01', vardiya: 'gun', antibiyotik: 'negatif' })).toBe(false);
    expect(kaliteSorun(p, 8).antibiyotik).toBe(true);
    const L = [{ uyeId: 'c', tarih: '2026-12-21', vardiya: 'gun' as const, alkol: 'pozitif' as const }, p,
      { uyeId: 'f', tarih: '2026-12-20', vardiya: 'gun' as const, antibiyotik: 'pozitif' as const }, { uyeId: 'g', tarih: '2026-12-10', vardiya: 'gun' as const, antibiyotik: 'pozitif' as const, redLitre: 9 }];
    expect(kaliteUyarilari(L, 8, '2026-12-21').map((x) => x.uyeId)).toEqual(['e', 'c', 'f']);
    expect(redToplam(L, '2026-12-21')).toEqual({ adet: 2, litre: 42 });
  });
});
