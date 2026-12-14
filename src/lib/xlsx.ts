/**
 * Excel (.xlsx) dışa aktarma (Bölüm 17; Sürüm 3.34) – dış kütüphane olmadan.
 * Tek sayfalık çalışma kitabı: başlık satırı kalın ve dondurulmuş, sayılar sayı, tarihler GG.AA.YYYY biçimli tarih,
 * sütun genişlikleri içeriğe göre. ZIP sıkıştırmasız (store) yazılır; Excel, LibreOffice ve Google E-Tablolar açar.
 */
import type { Hucre } from './csv';

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
export function crc32(b: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Sıkıştırmasız ZIP */
export function zip(dosyalar: { ad: string; veri: Uint8Array }[]): Uint8Array {
  const enc = new TextEncoder();
  const parcalar: Uint8Array[] = [], merkez: Uint8Array[] = [];
  let ofset = 0;
  const d = new Date();
  const saat = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xffff;
  const gun = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff;
  for (const f of dosyalar) {
    const ad = enc.encode(f.ad), crc = crc32(f.veri), n = f.veri.length;
    const yerel = new DataView(new ArrayBuffer(30));
    yerel.setUint32(0, 0x04034b50, true); yerel.setUint16(4, 20, true); yerel.setUint16(6, 0x0800, true); yerel.setUint16(8, 0, true);
    yerel.setUint16(10, saat, true); yerel.setUint16(12, gun, true); yerel.setUint32(14, crc, true); yerel.setUint32(18, n, true); yerel.setUint32(22, n, true);
    yerel.setUint16(26, ad.length, true); yerel.setUint16(28, 0, true);
    parcalar.push(new Uint8Array(yerel.buffer), ad, f.veri);
    const m = new DataView(new ArrayBuffer(46));
    m.setUint32(0, 0x02014b50, true); m.setUint16(4, 20, true); m.setUint16(6, 20, true); m.setUint16(8, 0x0800, true); m.setUint16(10, 0, true);
    m.setUint16(12, saat, true); m.setUint16(14, gun, true); m.setUint32(16, crc, true); m.setUint32(20, n, true); m.setUint32(24, n, true);
    m.setUint16(28, ad.length, true); m.setUint32(42, ofset, true);
    merkez.push(new Uint8Array(m.buffer), ad);
    ofset += 30 + ad.length + n;
  }
  const mBoy = merkez.reduce((t, p) => t + p.length, 0);
  const son = new DataView(new ArrayBuffer(22));
  son.setUint32(0, 0x06054b50, true); son.setUint16(8, dosyalar.length, true); son.setUint16(10, dosyalar.length, true);
  son.setUint32(12, mBoy, true); son.setUint32(16, ofset, true);
  const hepsi = [...parcalar, ...merkez, new Uint8Array(son.buffer)];
  const out = new Uint8Array(hepsi.reduce((t, p) => t + p.length, 0));
  let i = 0; for (const p of hepsi) { out.set(p, i); i += p.length; }
  return out;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  // XML'de izin verilmeyen denetim karakterleri atılır
  // eslint-disable-next-line no-control-regex
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const sutunAdi = (i: number) => { let s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };
/** Tarih → Excel seri günü (1900 sistemi; yerel gün) */
const seri = (d: Date) => (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1899, 11, 30)) / 86400000;

/** Sayfa XML'i (stiller: 1 kalın başlık, 2 tarih, 3 ondalıklı sayı). dondur: başlık satırı sabit; genislik: sütun genişlikleri */
export function sayfaXml(basliklar: string[], satirlar: Hucre[][], dondur = true, genislik?: number[]): string {
  const genis = basliklar.map((b, i) => genislik?.[i] ?? Math.min(60, Math.max(8, b.length + 2)));
  const sabit = (c: number) => genislik?.[c] != null;
  const hucre = (v: Hucre, r: number, c: number, baslik = false): string => {
    const ref = sutunAdi(c) + r;
    if (v == null || v === '') return '';
    if (genis[c] == null) genis[c] = 8;
    if (v instanceof Date) { if (!sabit(c)) genis[c] = Math.max(genis[c], 12); return `<c r="${ref}" s="2"><v>${seri(v)}</v></c>`; }
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) return '';
      if (!sabit(c)) genis[c] = Math.max(genis[c], Math.min(20, String(Math.round(v)).length + 5));
      return `<c r="${ref}"${Number.isInteger(v) ? '' : ' s="3"'}><v>${Math.round(v * 100) / 100}</v></c>`;
    }
    const s = String(v);
    if (!sabit(c)) genis[c] = Math.min(60, Math.max(genis[c], s.length + 2));
    return `<c r="${ref}" t="inlineStr"${baslik ? ' s="1"' : ''}><is><t xml:space="preserve">${esc(s)}</t></is></c>`;
  };
  const satir = (r: number, L: Hucre[], baslik = false) => `<row r="${r}">${L.map((v, c) => hucre(v, r, c, baslik)).join('')}</row>`;
  const govde = [satir(1, basliklar, true), ...satirlar.map((L, i) => satir(i + 2, L))].join('');
  const cols = genis.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w ?? 8}" customWidth="1"/>`).join('');
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
    + (dondur ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : '')
    + `<cols>${cols}</cols><sheetData>${govde}</sheetData></worksheet>`;
}

/** Çalışma kitabının bir sayfası */
export interface XlsxSayfa { ad: string; basliklar: string[]; satirlar: Hucre[][]; dondur?: boolean; genislik?: number[] }

/** Çok sayfalı çalışma kitabı (.xlsx) baytları (Sürüm 4.11) */
export function xlsxKitap(sayfalar: XlsxSayfa[]): Uint8Array {
  const enc = new TextEncoder();
  const f = (a: string, s: string) => ({ ad: a, veri: enc.encode(s) });
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const adlar: string[] = [];
  for (const s of sayfalar) {
    let ad = s.ad.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31).trim() || 'Sayfa';
    for (let i = 2; adlar.includes(ad); i++) ad = ad.slice(0, 28) + ' ' + i;
    adlar.push(ad);
  }
  const n = sayfalar.length;
  const idx = Array.from({ length: n }, (_, i) => i + 1);
  return zip([
    f('[Content_Types].xml', X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
      + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
      + idx.map((i) => `<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')
      + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'),
    f('_rels/.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'),
    f('xl/workbook.xml', X + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'
      + idx.map((i) => `<sheet name="${esc(adlar[i - 1])}" sheetId="${i}" r:id="rId${i}"/>`).join('') + '</sheets></workbook>'),
    f('xl/_rels/workbook.xml.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + idx.map((i) => `<Relationship Id="rId${i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i}.xml"/>`).join('')
      + `<Relationship Id="rId${n + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`),
    f('xl/styles.xml', X + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd\\.mm\\.yyyy"/></numFmts>'
      + '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>'
      + '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
      + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
      + '<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'),
    ...sayfalar.map((s, i) => f(`xl/worksheets/sheet${i + 1}.xml`, sayfaXml(s.basliklar, s.satirlar, s.dondur ?? true, s.genislik))),
  ]);
}

/** Tek sayfalık çalışma kitabı (.xlsx) baytları */
export function xlsxDosyasi(sayfaAdi: string, basliklar: string[], satirlar: Hucre[][]): Uint8Array {
  return xlsxKitap([{ ad: sayfaAdi || 'Rapor', basliklar, satirlar }]);
}

/** Baytları .xlsx dosyası olarak indirir */
export function xlsxBaytIndir(dosyaAdi: string, b: Uint8Array) {
  const blob = new Blob([b as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = dosyaAdi.endsWith('.xlsx') ? dosyaAdi : dosyaAdi + '.xlsx';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function xlsxIndir(dosyaAdi: string, sayfaAdi: string, basliklar: string[], satirlar: Hucre[][]) {
  xlsxBaytIndir(dosyaAdi, xlsxDosyasi(sayfaAdi, basliklar, satirlar));
}
