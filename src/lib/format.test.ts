import { describe, expect, it } from 'vitest';
import { parseTL } from './format';

describe('parseTL – Türkçe sayı', () => {
  it.each([
    ['1.500', 1500], ['1.500,5', 1500.5], ['12.345.678', 12345678], ['12,5', 12.5], ['12.5', 12.5],
    ['1500', 1500], ['0,75', 0.75], ['₺ 1.250,50', 1250.5], ['20 TL', 20], ['-3,5', -3.5], ['1.5', 1.5], ['18,500', 18.5],
  ])('%s → %d', (g, b) => expect(parseTL(g)).toBe(b));
  it.each(['', '  ', '12abc', '1,2,3', '1.2.3', '1,500.5', '.', 'abc'])('%s → NaN', (g) => expect(parseTL(g)).toBeNaN());
});
