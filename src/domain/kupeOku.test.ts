import { describe, expect, it } from 'vitest';
import { kupeBul, kupeGecerli, kupeHaneHatasi, kupeRakam, kupeTam } from './kupeOku';

describe('küpe fotoğrafı yazısından numara', () => {
  it('tek satır, boşluklu', () => expect(kupeBul('TR 50 0000542986')).toBe('TR500000542986'));
  it('çok satırlı küpe (TR / il / numara ayrı satırlarda)', () => expect(kupeBul('TR\n50\n0000 5429 86\n')).toBe('TR500000542986'));
  it('karışan harfler düzeltilir', () => expect(kupeBul('TR 5O OOOO S42986')).toBe('TR500000542986'));
  it('barkod altındaki tekrar eden numara fazladan eklenmez', () => expect(kupeBul('TR 50 0000542986\n||| ||\nTR500000542986')).toBe('TR500000542986'));
  it('TR okunamazsa en uzun rakam dizisi alınır', () => expect(kupeBul('50 0000542986')).toBe('TR500000542986'));
  it('etraftaki yazılar karışmaz', () => expect(kupeBul('ALLFLEX\nTR 34 12345678\n')).toBe('TR3412345678'));
  it('rakam azsa bulunamaz', () => { expect(kupeBul('TR 50 12')).toBeUndefined(); expect(kupeBul('')).toBeUndefined(); });
  it('geçerlilik', () => { expect(kupeGecerli('TR500000542986')).toBe(true); expect(kupeGecerli('tr 50 0000542986')).toBe(true); expect(kupeGecerli('TR12')).toBe(false); });
});

describe('TR küpesi 12 rakam (3.80)', () => {
  it('rakamları ayıklar, baştaki TR ve boşlukları atar, 12 rakamda keser', () => {
    expect(kupeRakam('TR50 0000542986')).toBe('500000542986');
    expect(kupeRakam('tr 50-0000 5429 86')).toBe('500000542986');
    expect(kupeRakam('5000005429861234')).toBe('500000542986');
    expect(kupeRakam('abc')).toBe('');
  });
  it('tam küpe ve uyarı metni', () => {
    expect(kupeTam('TR500000542986')).toBe(true);
    expect(kupeTam('TR 50 0000542986')).toBe(true);
    expect(kupeTam('TR50000054298')).toBe(false);
    expect(kupeTam('TR34 0001')).toBe(false);
    expect(kupeHaneHatasi('TR500000542986')).toBeUndefined();
    expect(kupeHaneHatasi('TR500000542')).toMatch(/şu an 9 rakam var \(3 eksik\)/);
    expect(kupeHaneHatasi('')).toMatch(/şu an 0 rakam/);
  });
});
