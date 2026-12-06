import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { edevletHtmlOku } from '../../api/kupe';

const oku = (ad: string) => readFileSync(new URL('./' + ad, import.meta.url), 'utf-8');

describe('e-Devlet sonuç sayfası (sunucu)', () => {
  it('kayıtlı hayvan: bilgiler ve aşılar', () => {
    const h = edevletHtmlOku(oku('edevlet.ornek.html'))!;
    expect(h.kupe).toBe('TR060001234567');
    expect(h.dob).toEqual(new Date(2020, 2, 14));
    expect(h.irk).toBe('Simental');
    expect(h.cins).toBe('D');
    expect(h.durum).toBe('Canlı');
    expect(h.tur).toBe('Sığır');
    expect(h.asilar).toHaveLength(6);
    expect(h.asilar.map((a) => a.grup)).toContain('BRUCELLA');
  });
  it('kayıtlı olmayan küpe: null', () => expect(edevletHtmlOku(oku('edevlet.yok.html'))).toBeNull());
  it('tanınmayan sayfa: hata', () => expect(() => edevletHtmlOku('<html>bakım</html>')).toThrow());
});
