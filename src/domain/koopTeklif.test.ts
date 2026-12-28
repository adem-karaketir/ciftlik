import { describe, expect, it } from 'vitest';
import { KOOP_PAKETLER as SITE } from '../../site/src/fiyat';
import { KOOP_PAKETLER, koopFiyatMetni, koopPaketi, koopTeklifMetni } from './koopTeklif';

describe('kooperatif abonelik teklifi', () => {
  it('uygulama ve tanıtım sitesindeki paketler aynı', () => {
    expect(KOOP_PAKETLER.filter((p) => p.aylik).map((p) => [p.ad, p.aylik, p.yillik])).toEqual(SITE.map((p) => [p.ad, p.aylik, p.yillik]));
  });
  it('şerit: uygun paket, büyük kooperatifte özel teklif, istek gönderilince sonuç', () => {
    expect(koopTeklifMetni({ litre: 540, paket: koopPaketi('k3000') })).toMatch(/günde 3\.000 litreye kadar, ayda .*1\.250/);
    expect(koopTeklifMetni({ litre: 12000, paket: koopPaketi('teklif') })).toMatch(/12\.000 litre.*özel teklif/);
    expect(koopTeklifMetni({ litre: 540, paket: koopPaketi('k3000'), istekDonem: 'aylik' })).toMatch(/isteğiniz bize ulaştı/);
    expect(koopPaketi('bilinmeyen').kod).toBe('teklif');
    expect(koopFiyatMetni(koopPaketi('k10000'), 'yillik')).toMatch(/^Yılda .*24\.900/);
    expect(koopFiyatMetni(koopPaketi('teklif'), 'aylik')).toBe('Size özel teklif');
  });
});
