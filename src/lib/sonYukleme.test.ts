import { describe, expect, it } from 'vitest';
import { sonYukleme } from './sonYukleme';

describe('geç gelen eski cevap (Sürüm 5.10)', () => {
  it('sonra başlayan önce bittiyse eski cevap kullanılmaz, yenisi döner', () => {
    const y = sonYukleme<string>(); const a = y.basla(), b = y.basla();
    expect(y.bitti(b, 'yeni')).toEqual({ veri: 'yeni', guncel: true });
    expect(y.bitti(a, 'eski')).toEqual({ veri: 'yeni', guncel: false });
  });
  it('sırayla biten yüklemelerin hepsi geçerlidir; hata veren yükleme sonrakini engellemez', () => {
    const y = sonYukleme<number>(); const a = y.basla(); y.basla(); const c = y.basla();
    expect(y.bitti(a, 1).guncel).toBe(true); expect(y.bitti(c, 3)).toEqual({ veri: 3, guncel: true });
    expect(y.bitti(y.basla(), 4).veri).toBe(4);
  });
});
