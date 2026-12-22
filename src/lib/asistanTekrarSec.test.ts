import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { tekrarSec } from '../../scripts/ai/tekrar-sec.ts';

const L = Array.from({ length: 30 }, (_, i) => ({ no: i + 1, konu: 'x', soru: `soru ${i}`, beklenen: 'genel' })), D = Buffer.from(JSON.stringify(L)), oz = createHash('sha256').update(D).digest('hex');
describe('tekrar soruları önceden sabit ölçütle seçilir', () => {
  it('aynı dosyada hep aynı 20 soru, listenin başı değil', () => { const a = tekrarSec(D, oz); expect(a).toHaveLength(20); expect(tekrarSec(D, oz.toUpperCase())).toEqual(a); expect(a.map((q) => q.no)).not.toEqual(L.slice(0, 20).map((q) => q.no)); });
  it('değişmiş dosya ve bozuk biçim reddedilir', () => {
    expect(() => tekrarSec(Buffer.from(JSON.stringify(L.slice(1))), oz)).toThrow(/özet/);
    const b = Buffer.from(JSON.stringify([{ ...L[0], beklenen: 'evet' }, ...L.slice(1)])); expect(() => tekrarSec(b, createHash('sha256').update(b).digest('hex'))).toThrow(/Biçimi eksik soru: 1/);
  });
});
