import { describe, expect, it } from 'vitest';
import { grupTuketimi, hareketListesi, hayvaninRasyonu, minStokDurumu, ozelRasyonOzeti, rasyonOzeti, tedarikciOnerileri, yemSinifi } from './yemOzet';
import type { Hayvan, Yem, YemHareket } from './types';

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


describe('Hayvana özel rasyon (Sürüm 4.49, Bölüm 25.4)', () => {
  const g = (s: string) => new Date(s + 'T00:00:00');
  const H = (o: Partial<Hayvan>): Hayvan => ({ id: 'h', kupe: 'TR1', isim: '', cins: 'D', dob: g('2020-01-01'), irk: 'Holstein', yasam: 'Aktif', saglik: 'Sağlıklı', foto: '', isDemo: false, lakt: 'Sağmal', sonDogum: g('2026-10-01'), ...o });
  const A = [H({ id: 'a' }), H({ id: 'b' }), H({ id: 'c' }), H({ id: 'x', yasam: 'Satıldı' })];
  const R = { 'Sağmal İnek': { s: 8, j: 12 } };
  it('özel rasyonu olmayan hayvan grubunun rasyonunu yer', () => {
    expect(hayvaninRasyonu(A[0], R, { b: { s: 4 } })).toMatchObject({ ozel: false, grup: 'Sağmal İnek', kalem: { s: 8, j: 12 } });
    expect(hayvaninRasyonu(A[1], R, { b: { s: 4 } })).toMatchObject({ ozel: true, kalem: { s: 4 } });
    expect(hayvaninRasyonu(A[1], R, { b: { s: 0 } }).ozel).toBe(false); // boş özel rasyon sayılmaz
    expect(hayvaninRasyonu(A[1], R).ozel).toBe(false); // hr verilmezse (mod kapalı) özel yok
  });
  it('tüketim: özel rasyonlu hayvan kendi rasyonuyla, satılan sayılmaz', () => {
    expect(grupTuketimi(A, R).gunluk).toEqual({ s: 24, j: 36 });
    const t = grupTuketimi(A, R, { b: { s: 4, m: 1 }, x: { s: 50 } });
    expect(t.gunluk).toEqual({ s: 8 * 2 + 4, j: 24, m: 1 });
    expect(t.sayi['Sağmal İnek']).toBe(3); expect(t.ozel['Sağmal İnek']).toBe(1);
  });
  it('özel rasyon özeti: kg ve maliyet', () => {
    const o = ozelRasyonOzeti(A, { b: { s: 4, m: 1 }, a: { s: 0 } }, Y);
    expect(o.bas).toBe(1); expect(o.kgGun).toBe(5); expect(o.tlGun).toBe(4 * 14 + 40);
    expect(ozelRasyonOzeti(A, undefined, Y).bas).toBe(0);
  });
});
