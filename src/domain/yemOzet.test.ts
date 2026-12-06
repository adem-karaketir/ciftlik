import { describe, expect, it } from 'vitest';
import { hareketListesi, minStokDurumu, rasyonOzeti, tedarikciOnerileri, yemSinifi } from './yemOzet';
import type { Yem, YemHareket } from './types';

const Y: Yem[] = [
  { id: 's', ad: 'Süt yemi', grup: 'Süt yemi', kg: 900, torbaKg: 50, ortKgFiyat: 14 },
  { id: 'j', ad: 'Mısır silajı', grup: 'Silaj', kg: 7000, ortKgFiyat: 3 },
  { id: 'm', ad: 'Mineral', grup: 'Mineral / katkı', kg: 50, ortKgFiyat: 40 },
] as Yem[];

describe('Yem özetleri (Sürüm 3.40)', () => {
  it('kaba / kesif sınıfı', () => {
    expect(yemSinifi('Süt yemi')).toBe('kesif'); expect(yemSinifi('Saman')).toBe('kaba'); expect(yemSinifi('Kaba yem')).toBe('kaba'); expect(yemSinifi('Mineral / katkı')).toBe('diger');
  });
  it('en az stok: altında / yaklaşıyor / tanımsız', () => {
    expect(minStokDurumu({ kg: 900, minStokKg: 1000 }, 100)).toMatchObject({ altinda: true, eksik: 100 });
    expect(minStokDurumu({ kg: 1500, minStokKg: 1000 }, 100)).toMatchObject({ altinda: false, gunSonra: 5 });
    expect(minStokDurumu({ kg: 1500 }, 100)).toEqual({ tanimli: false });
  });
  it('rasyon grup toplamı, maliyet ve oran', () => {
    const r = rasyonOzeti(['Sağmal İnek', 'Düve'], { 'Sağmal İnek': { s: 8, j: 12, m: 0.2 }, 'Düve': {} }, { 'Sağmal İnek': 10, 'Düve': 3 }, Y);
    const s = r.satirlar[0];
    expect(s.kgBas).toBeCloseTo(20.2); expect(s.kgGun).toBeCloseTo(202);
    expect(s.tlBas).toBeCloseTo(8 * 14 + 12 * 3 + 0.2 * 40); expect(s.tlGun).toBeCloseTo(s.tlBas * 10);
    expect(s.kesif).toBeCloseTo(0.4); expect(s.kaba).toBeCloseTo(0.6); // mineral orana katılmaz
    expect(r.satirlar[1].kgGun).toBe(0); expect(r.kgGun).toBeCloseTo(202); expect(r.tl30).toBeCloseTo(s.tlGun * 30);
  });
  it('hareket listesi: tüketim günlere toplanır, filtre çalışır', () => {
    const d = (g: number) => new Date(2026, 11, g);
    const L: YemHareket[] = [
      { id: '1', feedId: 's', d: d(4), tur: 'tuketim', kg: -80 }, { id: '2', feedId: 'j', d: d(4), tur: 'tuketim', kg: -120 },
      { id: '3', feedId: 's', d: d(4), tur: 'alim', kg: 100, tedarikci: 'Yılmaz Yem' }, { id: '4', feedId: 'j', d: d(3), tur: 'duzeltme', kg: -50 },
      { id: '5', feedId: 's', d: d(3), tur: 'tuketim', kg: -80 }, { id: '6', feedId: 's', d: d(2), tur: 'alim', kg: 50, tedarikci: 'Yılmaz Yem' },
    ];
    const H = hareketListesi(L, 'hepsi');
    expect(H.length).toBe(5);
    const t4 = H.find((x) => x.tip === 'tuketim' && x.d.getDate() === 4);
    expect(t4 && t4.tip === 'tuketim' && t4.kg).toBe(200);
    expect(hareketListesi(L, 'sayim').length).toBe(1);
    expect(hareketListesi(L, 'alim', 's').length).toBe(2);
    expect(hareketListesi(L, 'hepsi', undefined, d(4)).length).toBe(2);
    expect(tedarikciOnerileri(L)).toEqual(['Yılmaz Yem']);
  });
  it('fiyatı bilinmeyen yem rasyonda işaretlenir; hayvanı olmayan grup genel uyarıya girmez (Sürüm 3.50)', () => {
    const Y2 = [...Y, { id: 'sa', ad: 'Saman', grup: 'Saman', kg: 500, ortKgFiyat: 0 } as Yem];
    const r = rasyonOzeti(['Sağmal İnek', 'Düve'], { 'Sağmal İnek': { s: 8, sa: 3 }, 'Düve': { sa: 4 } }, { 'Sağmal İnek': 10, 'Düve': 0 }, Y2);
    expect(r.satirlar[0].fiyatsiz).toEqual(['sa']);
    expect(r.satirlar[0].tlBas).toBe(112);
    expect(r.fiyatsiz).toEqual(['sa']);
    const r2 = rasyonOzeti(['Düve'], { 'Düve': { sa: 4 } }, { 'Düve': 0 }, Y2);
    expect(r2.satirlar[0].fiyatsiz).toEqual(['sa']); expect(r2.fiyatsiz).toEqual([]);
  });
});

