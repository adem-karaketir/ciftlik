import { describe, expect, it } from 'vitest';
import { basHarf } from './format';

describe('basHarf', () => {
  it('ad ve soyadın baş harfi, parantez içi atlanır', () => {
    expect(basHarf('Mehmet Usta (örnek)')).toBe('MU');
    expect(basHarf('ali veli can')).toBe('AC');
    expect(basHarf('irfan')).toBe('İ');
    expect(basHarf('')).toBe('?');
  });
});
