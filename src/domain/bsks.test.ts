import { describe, expect, it } from 'vitest';
import { aySayilanGun, bsksSatirlari, isletmeNoNormal } from './bsks';

describe('BSKS icmal', () => {
  it('işletme no biçimi', () => {
    expect(isletmeNoNormal('tr 42 0000 123456')).toBe('TR420000123456');
    expect(isletmeNoNormal('420000123456')).toBe('TR420000123456');
    expect(isletmeNoNormal('TR12')).toBeUndefined();
    expect(isletmeNoNormal('')).toBeUndefined();
  });
  it('gün sayısı: geçmiş ay tam, bu ay bugüne kadar', () => {
    expect(aySayilanGun(new Date(2026, 10, 1), new Date(2026, 11, 14))).toBe(30);
    expect(aySayilanGun(new Date(2026, 11, 1), new Date(2026, 11, 14))).toBe(14);
  });
  it('sütü olmayan üye listede yok; inek başına süt uyarıları', () => {
    const u = (id: string) => ({ id, no: id, ad: 'Üye ' + id });
    const L = bsksSatirlari([{ uye: u('1'), kg: 6000, gun: 30 }, { uye: u('2'), kg: 9000, gun: 30 }, { uye: u('3'), kg: 0, gun: 0 }, { uye: u('4'), kg: 500, gun: 30 }, { uye: u('5'), kg: 100, gun: 3 }],
      new Map([['1', { isletmeNo: 'TR420000123456', inekSayisi: 10 }], ['2', { inekSayisi: 5 }], ['4', { isletmeNo: 'TR420000000004', inekSayisi: 10 }], ['5', { inekSayisi: 0 }]]), 30);
    expect(L.map((x) => x.uyeId)).toEqual(['1', '2', '4', '5']);
    expect(L[0]).toMatchObject({ kgInekGun: 20, uyarilar: [] });
    expect(L[1].uyarilar).toEqual(['İşletme no yok', 'İnek başına günde 60 kg: çok yüksek, inek sayısını kontrol edin']);
    expect(L[2].uyarilar[0]).toMatch(/1,7 kg: çok düşük/);
    expect(L[3].uyarilar).toContain('Süt var ama inek sayısı 0');
  });
});
