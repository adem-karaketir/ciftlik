import { describe, expect, it } from 'vitest';
import { telefonKontrol, telefonWa } from './telefon';

describe('telefon denetimi (Sürüm 4.33)', () => {
  it('geçerli biçimler tek biçime çevrilir', () => {
    for (const s of ['05321112233', '5321112233', '0532 111 22 33', '+90 532 111 2233', '90 (532) 111-22-33', '0 532 111 22 33', '0312 444 55 66'])
      expect(telefonKontrol(s)).toMatchObject({ ok: true });
    expect(telefonKontrol('+90 532 111 2233')).toEqual({ ok: true, deger: '0532 111 22 33' });
    expect(telefonKontrol('0312.444.55.66')).toEqual({ ok: true, deger: '0312 444 55 66' });
  });
  it('harf, eksik/fazla rakam ve geçersiz alan kodu reddedilir', () => {
    for (const s of ['12ab', '0532 111 22', '053211122334', '0123 456 78 90', '0532+1112233', '5321'])
      expect(telefonKontrol(s).ok).toBe(false);
    expect(telefonKontrol('12ab')).toMatchObject({ hata: expect.stringContaining('yalnız rakam') });
  });
  it('boş: isteğe bağlıysa geçer, zorunluysa hata', () => {
    expect(telefonKontrol('  ')).toEqual({ ok: true, deger: '' });
    expect(telefonKontrol('', true).ok).toBe(false);
  });
  it('WhatsApp numarası', () => {
    expect(telefonWa('0532 111 22 33')).toBe('905321112233');
    expect(telefonWa('12ab')).toBeNull();
    expect(telefonWa('')).toBeNull();
  });
});
