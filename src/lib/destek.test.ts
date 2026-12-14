import { describe, expect, it } from 'vitest';
import { numaraGoster, waBag } from './destek';

describe('WhatsApp destek (4.19)', () => {
  it('numarayı okunur gösterir', () => {
    expect(numaraGoster('905321234567')).toBe('+90 532 123 45 67');
    expect(numaraGoster('4915112345678')).toBe('+4915112345678');
  });
  it('wa.me bağlantısı yalnız rakam ve kodlanmış metin içerir', () => {
    expect(waBag('+90 532 123 45 67', 'Merhaba, yardım?')).toBe('https://wa.me/905321234567?text=Merhaba%2C%20yard%C4%B1m%3F');
  });
});
