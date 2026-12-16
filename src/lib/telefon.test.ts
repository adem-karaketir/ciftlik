import { describe, expect, it } from 'vitest';
import { telefonDuzelt, telefonGoster } from './telefon';

describe('telefon (Sürüm 4.44)', () => {
  it('farklı yazımları 0 ile 11 haneye çevirir', () => {
    expect(telefonDuzelt('0532 123 45 67')).toBe('05321234567');
    expect(telefonDuzelt('532-123-4567')).toBe('05321234567');
    expect(telefonDuzelt('+90 532 123 45 67')).toBe('05321234567');
    expect(telefonDuzelt('905321234567')).toBe('05321234567');
    expect(telefonDuzelt('(0384) 213 00 00')).toBe('03842130000');
  });
  it('boş kutu numarayı siler, geçersiz yazım reddedilir', () => {
    expect(telefonDuzelt('  ')).toBe('');
    expect(telefonDuzelt('12345')).toBeNull();
    expect(telefonDuzelt('0632 123 45 67')).toBeNull();
    expect(telefonDuzelt('0532 123 45 678')).toBeNull();
  });
  it('okunur biçimde gösterir', () => {
    expect(telefonGoster('05321234567')).toBe('0532 123 45 67');
  });
});
