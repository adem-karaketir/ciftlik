import { describe, expect, it } from 'vitest';
import type { GGKaynaklar } from './gelirGider';
import { KOOPA, KOOPTEN, nakitListesi, nakitRaporu } from './nakit';
import { r2 } from '../lib/format';

const g = (s: string) => new Date(s + 'T00:00:00');
const A = { bas: g('2026-10-01'), bit: g('2026-11-30') };
const V: GGKaynaklar = {
  gelirGider: [
    { id: 'e1', d: g('2026-10-05'), tur: 'gider', kategori: 'İşçilik', tutar: 20000 },
    { id: 'e2', d: g('2026-11-05'), tur: 'gelir', kategori: 'Gübre', tutar: 3000.55 },
    { id: 'e3', d: g('2026-11-06'), tur: 'gider', kategori: 'Kooperatif kesintileri', tutar: 100 },
    { id: 'e4', d: g('2026-12-01'), tur: 'gider', kategori: 'Yakıt', tutar: 999 },
  ],
  teslimatlar: [{ id: 't1', d: g('2026-10-03'), teslimKg: 500, kabulKg: 500, bf: 20, tutar: 10000, kgL: 1 }],
  yemler: [],
  yemHareket: [
    { id: 'm1', feedId: 'f1', d: g('2026-10-04'), tur: 'alim', kg: 1000, torba: 20, torbaFiyat: 500, tedarikci: 'Kooperatif' },
    { id: 'm2', feedId: 'f1', d: g('2026-11-04'), tur: 'alim', kg: 100, kgFiyat: 12, tedarikci: 'Diğer' },
  ],
  koop: [
    { id: 1, d: g('2026-10-04'), tur: 'yem', ac: 'Yem', tutar: -10000, otomatik: true },
    { id: 2, d: g('2026-10-03'), tur: 'sut', ac: 'Süt', tutar: 10000, otomatik: true },
    { id: 3, d: g('2026-10-31'), tur: 'kesinti', ac: 'Aidat', tutar: -250 },
    { id: 4, d: g('2026-11-10'), tur: 'tahsil', ac: 'Havale', tutar: -8000 },
    { id: 5, d: g('2026-11-11'), tur: 'odeme', ac: 'Yem borcu', tutar: 1500 },
    { id: 6, uid: 'x', d: g('2026-11-12'), tur: 'tahsil', ac: 'Yanlış', tutar: -5000, iptal: true },
    { id: 7, d: g('2026-11-13'), tur: 'tahsil', ac: 'İptal: Yanlış', tutar: 5000, tersId: 'x' },
    { id: 8, d: g('2026-11-14'), tur: 'mahsup', ac: 'Mahsup', tutar: 700 },
    { id: 9, d: g('2026-10-01'), tur: 'acilis', ac: 'Açılış', tutar: 12500 },
  ],
  hayvanlar: [],
};

describe('Nakit akışı (Sürüm 4.78)', () => {
  const r = nakitRaporu(V, A);
  it('hesaba yazılan süt, kooperatif yemi, kesinti, açılış ve mahsup nakit değildir; iptal edilen tahsilat sayılmaz', () => {
    expect(r.girenK).toEqual([[KOOPTEN, 8000], ['Gübre', 3000.55]]);
    expect(r.cikanK).toEqual([['İşçilik', 20000], [KOOPA, 1500], ['Yem', 1200]]);
    expect([r.giren, r.cikan, r.net]).toEqual([11000.55, 22700, -11699.45]);
  });
  it('aylar ve biriken', () => expect(r.aylar.map((a) => [a.ay.getMonth() + 1, a.net, a.biriken])).toEqual([[10, -20000, -20000], [11, 8300.55, -11699.45]]));
  it('kârdan nakde köprü kuruşu kuruşuna tutar', () => {
    const k = r.kopru;
    expect(k).toMatchObject({ hesabaGelir: 10000, hesabaGider: 10350, koopten: 8000, koopa: 1500 });
    expect(r2(k.netKar - k.hesabaGelir + k.hesabaGider + k.koopten - k.koopa)).toBe(r.net);
  });
  it('aralık dışı kayıt girmez, kayıt yoksa sıfırdır', () => {
    expect(r.liste.some((s) => s.kategori === 'Yakıt')).toBe(false);
    expect(nakitListesi(V)).toHaveLength(6);
    expect(nakitRaporu({ ...V, gelirGider: [], koop: [], yemHareket: [], teslimatlar: [] }, A)).toMatchObject({ giren: 0, cikan: 0, net: 0, liste: [] });
  });
});
