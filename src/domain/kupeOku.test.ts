import { describe, expect, it } from 'vitest';
import { kupeBirlestir, kupeBul, kupeGecerli, kupeGoster, kupeHaneHatasi, kupeNormal, kupeParca, kupeTam } from './kupeOku';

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

describe('TR küpesi: il kodu + küpedeki numara (3.81)', () => {
  it('küpede basılı "TR 50 / 773273" resmî 12 rakamlı numaraya çevrilir', () => {
    expect(kupeBirlestir('50', '773273')).toBe('TR500000773273');
    expect(kupeBirlestir('50', '0000773273')).toBe('TR500000773273');
    expect(kupeBirlestir('5', '')).toBe('TR5');
    expect(kupeBirlestir('50', '')).toBe('TR50');
    expect(kupeBirlestir('', '')).toBe('');
    expect(kupeBirlestir('50', '12345678901')).toBe('TR501234567890');
  });
  it('kayıtlı numara il kodu ve basılı numaraya ayrılır', () => {
    expect(kupeParca('TR500000773273')).toEqual({ il: '50', no: '773273' });
    expect(kupeParca('TR50 0000542986')).toEqual({ il: '50', no: '542986' });
    expect(kupeParca('')).toEqual({ il: '', no: '' });
    expect(kupeParca('TR??773273')).toEqual({ il: '', no: '773273' });
    expect(kupeBirlestir('', '773273')).toBe('TR??773273');
    expect(kupeHaneHatasi('TR??773273')).toMatch(/İl kodunu yazın/);
    expect(kupeTam('TR??773273')).toBe(false);
  });
  it('sıfırları eksik okunan TR küpesi düzeltilir, başka biçim değişmez', () => {
    expect(kupeNormal('TR50773273')).toBe('TR500000773273');
    expect(kupeNormal('TR 50 773273')).toBe('TR500000773273');
    expect(kupeNormal('TR500000542986')).toBe('TR500000542986');
    expect(kupeNormal('DE0123456789')).toBe('DE0123456789');
    expect(kupeNormal('G-12')).toBe('G-12');
  });
  it('geçerlilik ve uyarılar', () => {
    expect(kupeTam('TR500000773273')).toBe(true);
    expect(kupeTam('TR 50 0000773273')).toBe(true);
    expect(kupeTam('TR990000773273')).toBe(false);
    expect(kupeTam('TR500000000000')).toBe(false);
    expect(kupeTam('TR34 0001')).toBe(false);
    expect(kupeHaneHatasi('TR500000773273')).toBeUndefined();
    expect(kupeHaneHatasi('')).toMatch(/İl kodunu yazın/);
    expect(kupeHaneHatasi('TR5')).toMatch(/İl kodunu yazın/);
    expect(kupeHaneHatasi('TR50')).toMatch(/numarayı yazın/);
    expect(kupeHaneHatasi('TR990000773273')).toMatch(/01 ile 81/);
    expect(kupeGoster('TR500000773273')).toBe('TR50 0000773273');
  });
});

describe('kupeKisa (Sürüm 4.20)', () => {
  it('il kodundan sonraki baştaki sıfırları atar, TR olmayanı değiştirmez', async () => {
    const { kupeKisa, hayvanAdi } = await import('./kupeOku');
    expect(kupeKisa('TR500000503112')).toBe('TR50 503112');
    expect(kupeKisa('TR510001068955')).toBe('TR51 1068955');
    expect(kupeKisa('GEÇİCİ-1')).toBe('GEÇİCİ-1');
    expect(hayvanAdi({ isim: 'Sarıkız', kupe: 'TR500000503112' })).toBe('Sarıkız');
    expect(hayvanAdi({ isim: '', kupe: 'TR500000503112' })).toBe('TR50 503112');
  });
});
