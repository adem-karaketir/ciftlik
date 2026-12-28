import { describe, expect, it } from 'vitest';
import { koopSureUyarisi, vergiNoGecerli, vergiNoHatasi } from './koopOnay';

describe('kooperatif onayı', () => {
  it('vergi numarası: denetim hanesi, uzunluk, T.C. kimlik numarası', () => {
    expect(vergiNoGecerli('4840847211')).toBe(true);
    for (const s of ['4840847212', '484084721', '0000000000', '', '10000000146']) expect(vergiNoGecerli(s)).toBe(false);
    expect(vergiNoHatasi('484 084 72 11')).toBeUndefined();
    expect(vergiNoHatasi('10000000146')).toMatch(/T\.C\. kimlik/);
    expect(vergiNoHatasi('4840847212')).toMatch(/hatalı/);
    expect(vergiNoHatasi('12')).toMatch(/10 rakam/);
  });
  it('süre uyarısı yalnız son 14 günde, ek sürede ve bitince', () => {
    const s = new Date(2026, 11, 28, 10), g = (n: number) => new Date(2026, 11, 28 + n, 9);
    expect(koopSureUyarisi(undefined, s)).toBeNull();
    expect(koopSureUyarisi({ durum: 'beta' }, s)).toBeNull();
    expect(koopSureUyarisi({ durum: 'baslamadi' }, s)).toBeNull();
    expect(koopSureUyarisi({ durum: 'deneme', bitis: g(20) }, s)).toBeNull();
    expect(koopSureUyarisi({ durum: 'deneme', bitis: g(10) }, s)).toMatchObject({ ton: 'info', baslik: 'Ücretsiz denemenizin bitmesine 10 gün kaldı' });
    expect(koopSureUyarisi({ durum: 'deneme', bitis: g(0) }, s)!.baslik).toMatch(/bugün/);
    expect(koopSureUyarisi({ durum: 'sona_erdi', bitis: g(-1) }, s)!.ton).toBe('danger');
  });
});
