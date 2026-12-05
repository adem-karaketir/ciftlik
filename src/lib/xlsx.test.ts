import { describe, expect, it } from 'vitest';
import { crc32, sayfaXml, xlsxDosyasi } from './xlsx';

describe('Excel (.xlsx) çıktısı (Sürüm 3.34)', () => {
  it('CRC32 bilinen değer', () => { expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926); });
  it('sayı, tarih ve metin hücreleri doğru türde yazılır; XML kaçışı yapılır', () => {
    const x = sayfaXml(['Tarih', 'Ad', 'Tutar'], [[new Date(2026, 11, 5), 'Süt & "yem" <1>', 1234.5], [null, '=SUM(A1)', 7]]);
    expect(x).toContain('<c r="A2" s="2"><v>46361</v></c>');
    expect(x).toContain('Süt &amp; &quot;yem&quot; &lt;1&gt;');
    expect(x).toContain('<c r="C2" s="3"><v>1234.5</v></c>');
    expect(x).toContain('<c r="C3"><v>7</v></c>');
    expect(x).toContain('t="inlineStr"><is><t xml:space="preserve">=SUM(A1)</t>'); // formül olarak değil metin olarak
    expect(x).toContain('state="frozen"');
  });
  it('ZIP imzası ve dosya listesi', () => {
    const b = xlsxDosyasi('Gelir-gider', ['A'], [[1]]);
    expect([b[0], b[1], b[2], b[3]]).toEqual([0x50, 0x4b, 3, 4]);
    const m = new TextDecoder().decode(b);
    for (const f of ['[Content_Types].xml', 'xl/workbook.xml', 'xl/worksheets/sheet1.xml', 'xl/styles.xml', 'name="Gelir-gider"']) expect(m).toContain(f);
  });
});
