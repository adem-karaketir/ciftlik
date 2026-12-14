import { describe, expect, it } from 'vitest';
import { demoYemGecmisTohum, demoYemler, yemDiger, yemFiyatSerisi, yemGrafikNoktalari } from './kooperatif';

const T = new Date(2026, 11, 14);
const iso = (y: number, m: number, d: number) => new Date(y, m, d, 10).toISOString();

describe('Sürüm 4.07: kooperatif yem fiyat geçmişi', () => {
  it('yonca, saman, kg/balya satılan yem "Diğer" sayılır; süt/besi/buzağı yemi torbası sayılmaz', () => {
    expect(yemDiger({ urun: undefined, birim: 'balya' })).toBe(true);
    expect(yemDiger({ urun: 'sut_yemi', birim: 'torba' })).toBe(false);
    expect(yemDiger({ urun: 'sut_yemi', birim: 'kg' })).toBe(true);
  });
  it('seri: geçmiş sıralanır, güncel fiyat yoksa eklenir, art arda aynı fiyat tek nokta olur', () => {
    const s = yemFiyatSerisi({ fiyat: 360, guncelleme: iso(2026, 11, 10) }, [{ t: iso(2026, 10, 1), p: 340 }, { t: iso(2026, 9, 1), p: 320 }, { t: iso(2026, 10, 5), p: 340 }]);
    expect(s.map((x) => x.p)).toEqual([320, 340, 360]);
    expect(yemFiyatSerisi({ fiyat: 340, guncelleme: iso(2026, 10, 1) }, [{ t: iso(2026, 10, 1), p: 340 }])).toHaveLength(1);
    expect(yemFiyatSerisi({ fiyat: 340, guncelleme: iso(2026, 10, 1) })).toEqual([{ t: iso(2026, 10, 1), p: 340 }]);
  });
  it('grafik: tek fiyat veya hiç değişmeyen fiyat için grafik yok', () => {
    expect(yemGrafikNoktalari([{ t: iso(2026, 10, 1), p: 340 }], T)).toBeNull();
  });
  it('grafik: kısa geçmişte haftalık basamak, uzun geçmişte aylık; fiyat sonraki değişikliğe kadar geçerli', () => {
    const k = yemGrafikNoktalari([{ t: iso(2026, 10, 20), p: 340 }, { t: iso(2026, 11, 10), p: 360 }], T)!;
    expect(k.haftalik).toBe(true);
    expect(k.deger[0]).toBe(340);
    expect(k.deger[k.deger.length - 1]).toBe(360);
    const u = yemGrafikNoktalari([{ t: iso(2026, 0, 10), p: 300 }, { t: iso(2026, 5, 10), p: 320 }, { t: iso(2026, 11, 1), p: 350 }], T)!;
    expect(u.haftalik).toBe(false);
    expect(u.deger).toHaveLength(12);
    expect(u.deger[0]).toBe(300);
    expect(u.deger[6]).toBe(320); // Haziran sonu
    expect(u.deger[11]).toBe(350);
  });
  it('örnek geçmiş: her kalemin sonu güncel fiyat, öncesinde önceki fiyat; yonca için grafik çıkar', () => {
    const L = demoYemler(T);
    const g = demoYemGecmisTohum(L, T);
    for (const y of L) {
      const s = yemFiyatSerisi(y, g[y.id]);
      expect(s[s.length - 1].p).toBe(y.fiyat);
      if (y.onceki) expect(s[s.length - 2].p).toBe(y.onceki);
      else expect(s).toHaveLength(1);
    }
    const yonca = L.find((y) => y.ad.startsWith('Yonca'))!;
    expect(yemGrafikNoktalari(yemFiyatSerisi(yonca, g[yonca.id]), T)).not.toBeNull();
  });
});
