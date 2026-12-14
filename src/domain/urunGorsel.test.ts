import { describe, expect, it } from 'vitest';
import { urunGorsel } from './urunGorsel';

describe('urunGorsel', () => {
  it('fiyat kalemi kodları', () => {
    expect(urunGorsel('sut')).toBe('sut');
    expect(urunGorsel('sutyem')).toBe('sutyem');
    expect(urunGorsel('dana')).toBe('dana');
  });
  it('kooperatif ürün adları', () => {
    expect(urunGorsel('Yonca balyası')).toBe('yonca');
    expect(urunGorsel('Buğday samanı')).toBe('saman');
    expect(urunGorsel('MISIR SİLAJI')).toBe('silaj');
    expect(urunGorsel('Arpa (ezme)')).toBe('arpa');
    expect(urunGorsel('Mısır kırması')).toBe('misir');
    expect(urunGorsel('Buzağı başlangıç yemi')).toBe('buzyem');
    expect(urunGorsel('Besi yemi 18')).toBe('besiyem');
    expect(urunGorsel('Süt yemi 19 protein')).toBe('sutyem');
    expect(urunGorsel('Ayçiçek küspesi')).toBe('kepek');
    expect(urunGorsel('Mineral blok')).toBe('yem');
  });
});
