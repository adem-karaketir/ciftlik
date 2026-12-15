import { describe, expect, it } from 'vitest';
import { edevletListeOku } from './edevletListe';

describe('Sürüm 4.16: e-Devlet hayvan listesi okuma', () => {
  it('tablo satır satır kopyalandığında (sekmeli)', () => {
    const t = [
      'Sıra\tKüpe No\tIrkı\tCinsiyeti\tDoğum Tarihi\tAnne Küpe No',
      '1\tTR340000123456\tSİYAH ALACA\tDİŞİ\t12.03.2020\tTR340000111111',
      '2\tTR 34 0000654321\tSİMENTAL\tERKEK\t01.07.2025\t',
      '3\tTR340000123456\tSİYAH ALACA\tDİŞİ\t12.03.2020\t',
    ].join('\n');
    const L = edevletListeOku(t);
    expect(L).toHaveLength(2);
    expect(L[0]).toMatchObject({ kupe: 'TR340000123456', anneKupe: 'TR340000111111', cins: 'D', irk: 'Holstein' });
    expect(L[0].dob?.toISOString().slice(0, 10)).toBe(new Date(2020, 2, 12).toISOString().slice(0, 10));
    expect(L[1]).toMatchObject({ kupe: 'TR340000654321', cins: 'E', irk: 'Simental' });
    expect(L[1].anneKupe).toBeUndefined();
  });
  it('telefonda hücreler alt alta geldiğinde', () => {
    const t = 'Küpe No\nTR060000000777\nMontofon\nDişi\n05/04/2019\nTR060000000500\nTR060000000888\nHolstein\nErkek\n10/10/2024';
    const L = edevletListeOku(t);
    expect(L.map((h) => h.kupe)).toEqual(['TR060000000777', 'TR060000000888']);
    expect(L[0]).toMatchObject({ cins: 'D', irk: 'Montofon (Esmer)', anneKupe: 'TR060000000500' });
    expect(L[1]).toMatchObject({ cins: 'E', irk: 'Holstein' });
  });
  it('birden çok tarihte en eskisi doğum tarihi; küpe rakamları tarih sanılmaz', () => {
    const L = edevletListeOku('TR010000001234 Dişi 01.01.2024 15.06.2021 Jersey');
    expect(L[0].dob?.getFullYear()).toBe(2021);
    expect(L[0].irk).toBe('Jersey');
  });
  it('küpe yoksa boş liste', () => {
    expect(edevletListeOku('Kayıt bulunamadı')).toEqual([]);
  });
  it('büyük harfli ve Türkçe karaktersiz cinsiyet okunur', () => {
    const L = edevletListeOku('TR 06 0055443301\t02.02.2018\tDISI\nTR 06 0055443302\t10.05.2022\tDİŞİ');
    expect(L.map((h) => h.cins)).toEqual(['D', 'D']);
  });
});

describe('Sürüm 4.22: e-Devlet tablosundaki İşletme No sütunu', () => {
  it('her satır başındaki işletme numarası hayvan sanılmaz (yazdır > PDF)', () => {
    const t = [
      'İşletme No\tKüpe No\tTür\tIrk\tCinsiyet\tDoğum Tarihi',
      'TR500000020230\tTR500000589416\tSığır\tSimental Melezi\tDişi\t06.03.2018',
      'TR500000020230\tTR500000773272\tSığır\tSimental\tErkek\t09.01.2026',
      'TR500000020230\tTR500000436220\tSığır\tSimental\tDişi\t18.02.2015',
    ].join('\n');
    const L = edevletListeOku(t);
    expect(L.map((h) => h.kupe)).toEqual(['TR500000589416', 'TR500000773272', 'TR500000436220']);
    expect(L.every((h) => !h.anneKupe)).toBe(true);
    expect(L.map((h) => h.cins)).toEqual(['D', 'E', 'D']);
  });
  it('hücreler alt alta geldiğinde de işletme numarası ayıklanır', () => {
    const t = 'İşletme No\nKüpe No\nTR500000020230\nTR500000589416\nSığır\nSimental\nDişi\n06.03.2018\nTR500000020230\nTR500000773272\nSığır\nSimental\nErkek\n09.01.2026';
    const L = edevletListeOku(t);
    expect(L.map((h) => h.kupe)).toEqual(['TR500000589416', 'TR500000773272']);
    expect(L[0]).toMatchObject({ cins: 'D' });
    expect(L[1]).toMatchObject({ cins: 'E' });
  });
});
