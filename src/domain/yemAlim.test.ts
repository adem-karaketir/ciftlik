import { describe, expect, it } from 'vitest';
import { alimGrubu, alimlar, koopAlimlari, yemAlimSerisi } from './yemAlim';
import type { KoopHareket, Yem, YemHareket } from './types';

const T = new Date(2026, 11, 5);
const yemler = [
  { id: 's', ad: 'Süt yemi 19', grup: 'Süt yemi', kg: 0, torbaKg: 50 },
  { id: 'b', ad: 'Besi', grup: 'Konsantre', fiyatKod: 'besiyem', kg: 0, torbaKg: 50 },
  { id: 'z', ad: 'Buzağı', grup: 'Buzağı yemi', kg: 0, torbaKg: 25 },
  { id: 'm', ad: 'Saman', grup: 'Saman', kg: 0 },
] as Yem[];
const H = (o: Partial<YemHareket>): YemHareket => ({ id: Math.random().toString(), feedId: 's', d: new Date(2026, 10, 3), tur: 'alim', kg: 1000, ...o });

describe('panel yem alım grafiği', () => {
  it('grup adından veya fiyat kodundan; kaba yem dışarıda', () => {
    expect(alimGrubu(yemler[0])).toBe('sut');
    expect(alimGrubu(yemler[1])).toBe('besi');
    expect(alimGrubu(yemler[3])).toBeNull();
  });
  it('iptal edilen, iptal satırı, tüketim ve kaba yem sayılmaz; torba ve tutar hesaplanır', () => {
    const A = alimlar([
      H({ torba: 20, torbaFiyat: 650 }), H({ iptal: true }), H({ tersId: 'x', kg: -1000 }), H({ tur: 'tuketim', kg: -50 }),
      H({ feedId: 'm' }), H({ feedId: 'z', kg: 100, kgFiyat: 18 }),
    ], yemler);
    expect(A).toHaveLength(2);
    expect(A[0]).toMatchObject({ g: 'sut', kg: 1000, torba: 20, tl: 13000 });
    expect(A[1]).toMatchObject({ g: 'buz', kg: 100, torba: 4, tl: 1800 });
  });
  it('yıllık: son 12 ay, toplam üç grubun toplamı', () => {
    const A = alimlar([H({}), H({ feedId: 'b', kg: 500 }), H({ feedId: 'z', kg: 50, d: new Date(2026, 0, 10) }), H({ d: new Date(2025, 10, 30) })], yemler);
    const s = yemAlimSerisi(A, 'Yıllık', T);
    expect(s.lab).toHaveLength(12);
    expect(s.noktalar[10].kg).toEqual({ sut: 1000, besi: 500, buz: 0, top: 1500 });
    expect(s.noktalar[0].kg.buz).toBe(50); // Ocak 2026 ilk nokta
    expect(s.toplam.kg.top).toBe(1550); // Kasım 2025 dışarıda
  });
  it('aylık: geçen ayın haftaları', () => {
    const s = yemAlimSerisi(alimlar([H({ d: new Date(2026, 10, 30) }), H({ d: new Date(2026, 10, 1) })], yemler), 'Aylık', T);
    expect(s.lab).toEqual(['1–7', '8–14', '15–21', '22–28', '29–30']);
    expect(s.noktalar[0].kg.top).toBe(1000);
    expect(s.noktalar[4].kg.sut).toBe(1000);
  });
  it('örnek işletme: kooperatif yem alımlarından', () => {
    const A = koopAlimlari([{ id: 1, d: T, tur: 'yem', ac: 'Süt yemi alımı', mik: 10, birim: 'torba', bf: 600, tutar: -6000, yemKod: 'sutyem' }, { id: 2, d: T, tur: 'sut', ac: '', tutar: 5 }] as KoopHareket[]);
    expect(A).toEqual([{ d: T, g: 'sut', kg: 500, torba: 10, tl: 6000 }]);
  });
});
