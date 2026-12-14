import { describe, expect, it } from 'vitest';
import { deflateRawSync } from 'node:zlib';
import { crc32, xlsxKitap } from './xlsx';
import { csvOku, DosyaHatasi, tabloOku } from './xlsxOku';

/** Excel'in kaydettiği gibi "deflate" sıkıştırmalı ZIP (sharedStrings ile) */
function sikistirilmisZip(dosyalar: Record<string, string>): Uint8Array {
  const enc = new TextEncoder();
  const parca: Uint8Array[] = [], merkez: Uint8Array[] = [];
  let ofset = 0;
  for (const [ad, icerik] of Object.entries(dosyalar)) {
    const ham = enc.encode(icerik), sik = new Uint8Array(deflateRawSync(ham)), adB = enc.encode(ad);
    const y = new DataView(new ArrayBuffer(30));
    y.setUint32(0, 0x04034b50, true); y.setUint16(4, 20, true); y.setUint16(8, 8, true); y.setUint32(14, crc32(ham), true);
    y.setUint32(18, sik.length, true); y.setUint32(22, ham.length, true); y.setUint16(26, adB.length, true);
    parca.push(new Uint8Array(y.buffer), adB, sik);
    const m = new DataView(new ArrayBuffer(46));
    m.setUint32(0, 0x02014b50, true); m.setUint16(10, 8, true); m.setUint32(16, crc32(ham), true); m.setUint32(20, sik.length, true);
    m.setUint32(24, ham.length, true); m.setUint16(28, adB.length, true); m.setUint32(42, ofset, true);
    merkez.push(new Uint8Array(m.buffer), adB);
    ofset += 30 + adB.length + sik.length;
  }
  const mb = merkez.reduce((t, p) => t + p.length, 0);
  const s = new DataView(new ArrayBuffer(22));
  s.setUint32(0, 0x06054b50, true); s.setUint16(8, Object.keys(dosyalar).length, true); s.setUint16(10, Object.keys(dosyalar).length, true);
  s.setUint32(12, mb, true); s.setUint32(16, ofset, true);
  const L = [...parca, ...merkez, new Uint8Array(s.buffer)];
  const out = new Uint8Array(L.reduce((t, p) => t + p.length, 0));
  let i = 0; for (const p of L) { out.set(p, i); i += p.length; }
  return out;
}

describe('Excel okuma (Sürüm 4.11)', () => {
  it('kendi yazdığımız çok sayfalı dosyayı aynen okur (Türkçe harf, sayı, boş hücre)', async () => {
    const b = xlsxKitap([
      { ad: 'Nasıl doldurulur', basliklar: ['Bilgi'], satirlar: [['Şablonu doldurun']], dondur: false },
      { ad: 'Üyeler', basliklar: ['Üye no', 'Ad soyad', 'Borcu (TL)'], satirlar: [['101', 'Ayşe Işık & Oğlu', 1250.5], [102, 'Çağrı Öz', null]] },
    ]);
    const S = await tabloOku(b);
    expect(S.map((s) => s.ad)).toEqual(['Nasıl doldurulur', 'Üyeler']);
    expect(S[1].satirlar).toEqual([['Üye no', 'Ad soyad', 'Borcu (TL)'], ['101', 'Ayşe Işık & Oğlu', 1250.5], [102, 'Çağrı Öz']]);
  });

  it('Excel\'in sıkıştırılmış dosyasını, paylaşılan metinleri, boş satır/sütun atlamalarını ve ön ekli XML\'i okur', async () => {
    const X = '<?xml version="1.0"?>';
    const b = sikistirilmisZip({
      '[Content_Types].xml': X + '<Types/>',
      'xl/workbook.xml': X + '<x:workbook xmlns:x="m" xmlns:r="r"><x:sheets><x:sheet name="Üyeler" sheetId="1" r:id="rId3"/></x:sheets></x:workbook>',
      'xl/_rels/workbook.xml.rels': X + '<Relationships><Relationship Id="rId3" Type="ws" Target="worksheets/sayfa.xml"/></Relationships>',
      'xl/sharedStrings.xml': X + '<sst><si><t>Üye no</t></si><si><r><t>Ad </t></r><r><t xml:space="preserve">soyad</t></r><rPh><t>x</t></rPh></si><si><t>Ali &amp; Veli</t></si></sst>',
      'xl/worksheets/sayfa.xml': X + '<x:worksheet><x:sheetData>'
        + '<x:row r="1"><x:c r="A1" t="s"><x:v>0</x:v></x:c><x:c r="B1" t="s"><x:v>1</x:v></x:c></x:row>'
        + '<x:row r="3"><x:c r="A3"><x:v>101</x:v></x:c><x:c r="C3" t="s"><x:v>2</x:v></x:c><x:c r="D3" t="str"><x:v>formül</x:v><x:f>A1</x:f></x:c><x:c r="E3" t="e"><x:v>#N/A</x:v></x:c><x:c r="F3" t="b"><x:v>1</x:v></x:c></x:row>'
        + '</x:sheetData></x:worksheet>',
    });
    const S = await tabloOku(b);
    expect(S[0].ad).toBe('Üyeler');
    expect(S[0].satirlar).toEqual([['Üye no', 'Ad soyad'], [], [101, null, 'Ali & Veli', 'formül', null, 'DOĞRU']]);
  });

  it('CSV (noktalı virgül, tırnaklı alan, BOM) okunur', async () => {
    expect(csvOku('﻿Üye no;Ad soyad;Borcu\r\n101;"Yılmaz; Ahmet";"1.250,50"\n\n102;Ali;')).toEqual([
      ['Üye no', 'Ad soyad', 'Borcu'], ['101', 'Yılmaz; Ahmet', '1.250,50'], [null], ['102', 'Ali', null]]);
    const S = await tabloOku(new TextEncoder().encode('Üye no,Ad soyad\n1,Ali'), 'liste.csv');
    expect(S[0].satirlar).toEqual([['Üye no', 'Ad soyad'], ['1', 'Ali']]);
  });

  it('eski .xls, boş, bozuk ve Word dosyası açık mesajla reddedilir', async () => {
    await expect(tabloOku(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0, 0]))).rejects.toThrow(/eski Excel biçiminde/);
    await expect(tabloOku(new Uint8Array())).rejects.toThrow(DosyaHatasi);
    await expect(tabloOku(new Uint8Array([0x50, 0x4b, 3, 4, 0, 0, 0]))).rejects.toThrow(/bozuk/);
    await expect(tabloOku(sikistirilmisZip({ 'word/document.xml': '<w/>' }))).rejects.toThrow(/Word dosyası/);
    await expect(tabloOku(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0]), 'foto.png')).rejects.toThrow(/Excel \(\.xlsx\) dosyası değil/);
  });
});
