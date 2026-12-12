import { describe, expect, it } from 'vitest';
import { egimBul, okumaBirlestir, okumaOyu, sariBolgeler, sariMi, seritBul } from './kupeGoruntu';

/** w×h RGBA görüntü: arka plan kahverengi tüy, içinde sarı küpe, küpede koyu "yazı" satırları ve barkod */
function ornek(w: number, h: number) {
  const px = new Uint8ClampedArray(w * h * 4);
  const boya = (x0: number, y0: number, x1: number, y1: number, c: number[]) => {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * w + x) * 4; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255; }
  };
  boya(0, 0, w, h, [122, 77, 47]);
  boya(60, 40, 160, 180, [230, 200, 40]);
  // gölge: küpenin sol yarısı daha koyu sarı
  boya(60, 40, 100, 180, [164, 131, 51]);
  // "TR 50" satırı (ince harfler), barkod (tam boy çubuklar), numara satırı (kalın rakamlar)
  for (let x = 70; x < 150; x += 12) { boya(x, 60, x + 9, 62, [20, 20, 20]); boya(x + 4, 60, x + 6, 72, [20, 20, 20]); }
  for (let x = 70; x < 150; x += 6) boya(x, 85, x + 3, 100, [20, 20, 20]);
  for (let x = 70; x < 150; x += 14) { boya(x, 115, x + 11, 120, [20, 20, 20]); boya(x + 8, 115, x + 11, 160, [20, 20, 20]); boya(x, 155, x + 11, 160, [20, 20, 20]); }
  return px;
}

describe('küpe fotoğrafı: bölge ve satır bulma (3.82)', () => {
  it('sarı küpe rengi; kahverengi tüy sarı sayılmaz', () => {
    expect(sariMi(230, 200, 40)).toBe(true);
    expect(sariMi(164, 131, 51)).toBe(true);
    expect(sariMi(207, 144, 3)).toBe(true);
    expect(sariMi(122, 77, 47)).toBe(false);
    expect(sariMi(240, 240, 240)).toBe(false);
  });
  it('sarı küpe bölgesi bulunur', () => {
    const k = sariBolgeler(ornek(200, 220), 200, 220);
    expect(k.length).toBeGreaterThan(0);
    expect(k[0].x0).toBeLessThanOrEqual(62); expect(k[0].x1).toBeGreaterThanOrEqual(158);
    expect(k[0].y0).toBeLessThanOrEqual(42); expect(k[0].y1).toBeGreaterThanOrEqual(178);
  });
  it('gölgeli küpede yazı satırları ve barkod ayrılır', () => {
    const w = 200, h = 220, px = ornek(w, h);
    // küpeye kırp
    const kw = 100, kh = 140, k = new Uint8ClampedArray(kw * kh * 4);
    for (let y = 0; y < kh; y++) for (let x = 0; x < kw; x++) for (let c = 0; c < 4; c++) k[(y * kw + x) * 4 + c] = px[((y + 40) * w + x + 60) * 4 + c];
    const { seritler } = seritBul(k, kw, kh);
    expect(seritler.length).toBe(3);
    expect(seritler.map((s) => s.barkod)).toEqual([false, true, false]);
  });
  it('satır okumalarından il kodu ve numara', () => {
    expect(okumaBirlestir(['TR 50', '773273'])).toEqual({ il: '50', no: '773273' });
    expect(okumaBirlestir(['R 50\n', '773273\n'])).toEqual({ il: '50', no: '773273' });
    expect(okumaBirlestir(['TR 50', '0000', '5429 86'])).toEqual({ il: '50', no: '542986' });
    expect(okumaBirlestir(['TR 06', '1234', '567890'])).toEqual({ il: '06', no: '1234567890' });
    expect(okumaBirlestir(['TR 0', '773273'])).toEqual({ il: undefined, no: '773273' });
    expect(okumaBirlestir(['TR 99', '773273'])).toEqual({ il: undefined, no: '773273' });
    expect(okumaBirlestir(['', ''])).toEqual({ il: undefined, no: undefined });
  });
  it('okumaların oyu', () => {
    expect(okumaOyu([{ il: '50', no: '773273' }, { il: '50', no: '173273' }, { no: '773273' }])).toEqual({ il: '50', no: '773273', kupe: 'TR500000773273' });
    expect(okumaOyu([{ no: '773273' }])).toEqual({ il: undefined, no: '773273', kupe: 'TR??773273' });
    expect(okumaOyu([{}])).toEqual({ il: undefined, no: undefined, kupe: undefined });
  });
});

describe('eğiklik (3.82)', () => {
  it('eğik yazı satırlarının açısı bulunur, düz yazıda 0', () => {
    const w = 200, h = 200;
    const yap = (aci: number) => {
      const k = new Uint8Array(w * h), ic = new Uint8Array(w * h).fill(1), t = Math.tan((aci * Math.PI) / 180);
      for (const y0 of [50, 100, 150]) for (let x = 20; x < 180; x++) if (x % 9 < 6) for (let d = 0; d < 8; d++) { const y = Math.round(y0 + d + (x - 100) * t); if (y >= 0 && y < h) k[y * w + x] = 1; }
      return { k, ic };
    };
    const d = yap(0); expect(egimBul(d.k, d.ic, w, h)).toBe(0);
    const e = yap(8); expect(Math.abs(egimBul(e.k, e.ic, w, h) - 8)).toBeLessThanOrEqual(1);
    const f = yap(-6); expect(Math.abs(egimBul(f.k, f.ic, w, h) + 6)).toBeLessThanOrEqual(1);
  });
});
