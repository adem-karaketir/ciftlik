import { describe, expect, it } from 'vitest';
import { pdfBelge, pdfHucre, sutunGenislik } from './pdfRapor';
import { demoVeri } from '../data/kaynak';
import { hazirAralik, } from '../domain/rapor';
import { tamRapor } from '../domain/raporTablo';

describe('PDF raporu (Sürüm 4.31)', () => {
  it('hücre biçimi: tarih GG.AA.YYYY, TL 2 ondalık, litre 1 ondalık, boş', () => {
    expect(pdfHucre(new Date(2026, 11, 5))).toBe('05.12.2026');
    expect(pdfHucre(12.345, 'Tutar (TL)')).toBe('12,35');
    expect(pdfHucre(12.34, 'Üretim (L)')).toBe('12,3');
    expect(pdfHucre(1.35, 'Günlük artış (kg/gün)')).toBe('1,35');
    expect(pdfHucre(1, 'Günlük artış (kg/gün)')).toBe('1,00');
    expect(pdfHucre(1500, 'Tutar (TL)')).toBe('1.500');
    expect(pdfHucre(null)).toBe('');
  });
  it('sütunlar yatay A4 sayfaya sığar', () => {
    const W = sutunGenislik(Array.from({ length: 20 }, (_, i) => 'Uzun sütun başlığı ' + i), [Array.from({ length: 20 }, () => 'x'.repeat(60))]);
    expect(W.reduce((t, w) => t + w + 10, 0)).toBeLessThanOrEqual(842 - 64);
  });
  it('belge: kapak + her bölüm yeni sayfada, tablo başlığı her sayfada tekrar', () => {
    const R = tamRapor(demoVeri('Deneme'), hazirAralik('son_3_ay'), true);
    const B = pdfBelge(R) as { content: Record<string, unknown>[]; pageOrientation: string };
    expect(B.pageOrientation).toBe('landscape');
    expect(B.content.filter((c) => c.pageBreak === 'before')).toHaveLength(R.bolumler.length);
    expect(JSON.stringify(B.content.slice(0, 3))).toContain(R.kartlar[0].deger);
    const tablolar = B.content.filter((c) => c.layout === 'agrovia') as { table: { headerRows: number; body: unknown[][]; widths: number[] } }[];
    expect(tablolar.length).toBeGreaterThan(5);
    for (const t of tablolar) { expect(t.table.headerRows).toBe(1); expect(t.table.body.every((r) => r.length === t.table.widths.length)).toBe(true); }
  });
});
