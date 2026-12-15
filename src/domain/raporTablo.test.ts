import { describe, expect, it } from 'vitest';
import { demoVeri } from '../data/kaynak';
import { hazirAralik } from './rapor';
import { hayvanTablo, sutTablo, tamRapor, tamRaporSayfalari } from './raporTablo';
import { today } from '../lib/format';

const v = demoVeri('Deneme Çiftliği');
const A = hazirAralik('son_3_ay', today());

describe('rapor tabloları (Sürüm 4.31)', () => {
  it('hayvan tablosu her hayvanı bütün ayrıntılarla verir; finans kapalıyken TL sütunu yok', () => {
    const t = hayvanTablo(v, A, true);
    expect(t.satirlar).toHaveLength(v.hayvanlar.length);
    for (const b of ['Küpe', 'Üreme durumu', 'Beklenen doğum', 'Anne', 'Baba', 'Alış fiyatı (TL)', 'Çıkış tutarı (TL)', 'Not']) expect(t.basliklar).toContain(b);
    expect(t.satirlar.every((r) => r.length === t.basliklar.length)).toBe(true);
    const f = hayvanTablo(v, A, false);
    expect(f.basliklar.some((b) => b.includes('TL'))).toBe(false);
    expect(f.pdf!.every((i) => i < f.basliklar.length)).toBe(true);
    // sürüdekiler önce
    const d = t.basliklar.indexOf('Durum');
    const ilkCikis = t.satirlar.findIndex((r) => r[d] !== 'Aktif');
    if (ilkCikis >= 0) expect(t.satirlar.slice(ilkCikis).every((r) => r[d] !== 'Aktif')).toBe(true);
  });

  it('süt tablosunda tutar yalnız finans açıkken', () => {
    expect(sutTablo(v, A, true).basliklar).toContain('Tutar (TL)');
    expect(sutTablo(v, A, false).basliklar).not.toContain('Tutar (TL)');
  });

  it('tam rapor: finans açıkken Finans bölümü ve özeti var, kapalıyken hiç TL yok', () => {
    const R = tamRapor(v, A, true);
    expect(R.bolumler.map((b) => b.baslik)).toEqual(['Hayvanlar', 'Süt', 'Üreme', 'Sağlık', 'Yem', 'Finans']);
    expect(R.ozet.map((g) => g.baslik)).toContain('Finans');
    const K = tamRapor(v, A, false);
    expect(K.bolumler.map((b) => b.baslik)).not.toContain('Finans');
    const tumMetin = JSON.stringify([K.ozet, K.bolumler.map((b) => b.tablolar.map((t) => t.basliklar))]);
    expect(tumMetin).not.toMatch(/TL|₺|Gelir|Gider/);
  });

  it('Excel sayfaları: önce Özet, her tabloya bir sayfa, boş tabloda açıklama satırı', () => {
    const R = tamRapor(v, A, true);
    const S = tamRaporSayfalari(R);
    expect(S[0].ad).toBe('Özet');
    expect(S).toHaveLength(1 + R.bolumler.reduce((t, b) => t + b.tablolar.length, 0));
    expect(S.every((s) => s.satirlar.length > 0)).toBe(true);
    expect(S.map((s) => s.ad)).toContain('Hayvanlar');
  });
});
