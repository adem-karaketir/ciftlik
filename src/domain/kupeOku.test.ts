import { describe, expect, it } from 'vitest';
import { kupeBul, kupeGecerli } from './kupeOku';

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
