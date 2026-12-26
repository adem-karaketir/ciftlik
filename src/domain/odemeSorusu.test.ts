import { describe, expect, it } from 'vitest';
import { cariSorusu, ciftciSorusu } from './odemeSorusu';

describe('fazladan sıfır yazılan para', () => {
  it('üyenin alacağından çok ödeme sorulur, alacağı kadarı sorulmaz', () => {
    expect(cariSorusu('odeme', 'Ahmet', 93499, 934990)).toContain('841.491');
    expect(cariSorusu('odeme', 'Ahmet', 93499, 93499)).toBeNull();
    expect(cariSorusu('odeme', 'Ahmet', 93498.6, 93499)).toBeNull();
    expect(cariSorusu('odeme', 'Ahmet', -100, 50)).toContain('borcu var');
  });
  it('avans ve tahsilat', () => {
    expect(cariSorusu('avans', 'Ahmet', 0, 5000)).toBeNull();
    expect(cariSorusu('avans', 'Ahmet', 1000, 500000)).toContain('avans');
    expect(cariSorusu('tahsilat', 'Ahmet', 18000, 250)).toBeNull();
    expect(cariSorusu('tahsilat', 'Ahmet', 18000, 250000)).toContain('borcu yok');
    expect(cariSorusu('tahsilat', 'Ahmet', -5000, 5000)).toBeNull();
    expect(cariSorusu('tahsilat', 'Ahmet', -5000, 50000)).toContain('borcu');
  });
  it('kesinti, düzeltme ve açılışta sorulmaz', () => {
    for (const t of ['kesinti', 'duzeltme', 'acilis']) expect(cariSorusu(t, 'Ahmet', 0, 9999)).toBeNull();
  });
  it('çiftçinin kendi hesabı', () => {
    expect(ciftciSorusu('tahsil', 89479, 600000)).toContain('alacağınız');
    expect(ciftciSorusu('tahsil', 89479, 60000)).toBeNull();
    expect(ciftciSorusu('odeme', 100, 500)).toBeNull();
    expect(ciftciSorusu('odeme', 100, 500000)).toContain('borcunuz görünmüyor');
    expect(ciftciSorusu('kesinti', 0, 500)).toBeNull();
  });
});
