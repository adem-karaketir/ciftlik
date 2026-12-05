import { describe, expect, it } from 'vitest';
import { ggListesi, ggOzet, mukerrer, type GGKaynaklar } from './gelirGider';
import type { Hayvan } from './types';

const g = (s: string) => new Date(s + 'T00:00:00');
const hayvan = (o: Partial<Hayvan>): Hayvan => ({ id: 'h', kupe: 'TR1', isim: '', cins: 'D', dob: g('2022-01-01'), irk: 'Holstein', yasam: 'Aktif', saglik: 'Sağlıklı', foto: '', isDemo: false, ...o });
const bos: GGKaynaklar = { gelirGider: [], teslimatlar: [], koop: [], yemHareket: [], yemler: [], hayvanlar: [] };

describe('Gelir-gider (Sürüm 3.32)', () => {
  it('elle kayıtlar ve kaynaklardan gelen kalemler birleşir; iptal edilenler sayılmaz', () => {
    const L = ggListesi({
      ...bos,
      gelirGider: [{ id: 'e1', d: g('2026-11-02'), tur: 'gider', kategori: 'İşçilik', tutar: 20000 }],
      teslimatlar: [{ id: 't1', d: g('2026-11-03'), teslimKg: 500, kabulKg: 500, bf: 20, tutar: 10000, kgL: 1.03 }],
      yemler: [{ id: 'f1', ad: 'Süt yemi', grup: 'Konsantre', kg: 0, ortKgFiyat: 10 } as never],
      yemHareket: [
        { id: 'm1', feedId: 'f1', d: g('2026-11-04'), tur: 'alim', kg: 1000, torba: 20, torbaFiyat: 500 },
        { id: 'm2', feedId: 'f1', d: g('2026-11-05'), tur: 'alim', kg: 500, kgFiyat: 10, iptal: true },
        { id: 'm3', feedId: 'f1', d: g('2026-11-06'), tur: 'duzeltme', kg: -5 },
      ],
      koop: [
        { id: 1, d: g('2026-11-07'), tur: 'kesinti', ac: 'Aidat', tutar: -300 },
        { id: 2, d: g('2026-11-04'), tur: 'yem', ac: 'Yem alımı', tutar: -10000, otomatik: true },
        { id: 3, d: g('2026-10-01'), tur: 'yem', ac: 'Eski yem borcu', tutar: -4000 },
      ],
      hayvanlar: [
        hayvan({ id: 'a', kupe: 'TR2', olaylar: [{ id: 'o1', olay: 'tohumlama', tarih: g('2026-11-08'), maliyet: 850 }, { id: 'o2', olay: 'kizginlik', tarih: g('2026-11-01') }],
          tedaviler: [{ id: 'tx', ilac: 'Mastitis tüpü', baslangic: g('2026-11-09'), maliyet: 400 }] }),
        hayvan({ id: 'b', kupe: 'TR3', giris: 'Satın alındı', alisFiyati: 50000, alisTarihi: g('2026-01-10'), yasam: 'Satıldı', cikis: { tarih: g('2026-11-10'), tutar: 65000 } }),
        hayvan({ id: 'c', kupe: 'TR4', yasam: 'Öldü', cikis: { tarih: g('2026-11-10'), tutar: 999 } }),
      ],
    });
    const k = (kat: string) => L.filter((s) => s.kategori === kat).reduce((t, s) => t + s.tutar, 0);
    expect(k('İşçilik')).toBe(20000);
    expect(k('Süt')).toBe(10000);
    expect(k('Yem')).toBe(10000 + 4000); // alım (otomatik cari satırı ikinci kez sayılmaz) + kaynaksız eski cari yem satırı
    expect(k('Kooperatif kesintileri')).toBe(300);
    expect(k('Tohumlama')).toBe(850);
    expect(k('Veteriner/ilaç')).toBe(400);
    expect(k('Hayvan alımı')).toBe(50000);
    expect(k('Hayvan satışı')).toBe(65000);
    expect(L.some((s) => s.hayvanId === 'c')).toBe(false); // ölen hayvanın tutarı gelir sayılmaz
    expect(L.filter((s) => s.otomatik).length).toBe(L.length - 1);
    const o = ggOzet(L);
    expect(o.gelir).toBe(75000);
    expect(o.gider).toBe(20000 + 14000 + 300 + 850 + 400 + 50000);
    expect(o.net).toBe(o.gelir - o.gider);
    expect(o.giderK[0][0]).toBe('Hayvan alımı');
  });
  it('mükerrer uyarısı: aynı kategori, ±3 gün, yakın tutar', () => {
    const L = ggListesi({ ...bos, teslimatlar: [{ id: 't1', d: g('2026-11-03'), teslimKg: 500, kabulKg: 500, bf: 20, tutar: 10000, kgL: 1.03 }] });
    expect(mukerrer(L, { tur: 'gelir', kategori: 'Süt', tutar: 10050, d: g('2026-11-05') })).toBeDefined();
    expect(mukerrer(L, { tur: 'gelir', kategori: 'Süt', tutar: 10000, d: g('2026-11-09') })).toBeUndefined();
    expect(mukerrer(L, { tur: 'gelir', kategori: 'Gübre', tutar: 10000, d: g('2026-11-03') })).toBeUndefined();
  });
});
