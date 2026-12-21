import { describe, expect, it } from 'vitest';
import { gununRasyonu, gununSagmali, karlilikHesapla, rasyonDonemiYaz, yemFiyatCizelgesi, type KarKaynak } from './karlilik';
import type { Hayvan } from './types';

const g = (s: string) => new Date(s + 'T00:00:00');
const H = (o: Partial<Hayvan>): Hayvan => ({ id: 'h', kupe: 'TR', isim: '', cins: 'D', dob: g('2021-01-01'), irk: 'Holstein', yasam: 'Aktif', saglik: 'Sağlıklı', foto: '', isDemo: false, ...o });
const bos: KarKaynak = { gelirGider: [], teslimatlar: [], koop: [], yemHareket: [], yemler: [], hayvanlar: [], inekSut: [], rasyon: {} };

describe('Hayvan başı kârlılık (Sürüm 3.33)', () => {
  const a = H({ id: 'a', kupe: 'A', olaylar: [{ olay: 'dogum', tarih: g('2026-01-10') }, { olay: 'tohumlama', tarih: g('2026-03-01'), maliyet: 900 }] });
  const b = H({ id: 'b', kupe: 'B', olaylar: [{ olay: 'dogum', tarih: g('2025-03-01') }, { olay: 'kuruya_cikarma', tarih: g('2025-12-20') }] });
  const t = H({ id: 't', kupe: 'T', cins: 'E', dob: g('2025-09-01'), yasam: 'Satıldı', cikis: { tarih: g('2026-03-31'), tutar: 40000 } });
  it('sağmal günü olay geçmişinden bulunur', () => {
    expect(gununSagmali(a, g('2026-02-01'))).toBe(true);
    expect(gununSagmali(a, g('2026-01-01'))).toBe(false);
    expect(gununSagmali(b, g('2025-06-01'))).toBe(true);
    expect(gununSagmali(b, g('2026-02-01'))).toBe(false);
    expect(gununSagmali(H({ lakt: 'Sağmal', sonDogum: g('2026-01-01') }), g('2026-02-01'))).toBe(true);
  });
  it('süt geliri o gün sağmal olanlara bölünür, ölçüm varsa litre oranında; yem grup × gün; doğrudan kalemler', () => {
    const v: KarKaynak = { ...bos, hayvanlar: [a, b, t],
      teslimatlar: [{ id: 'x', d: g('2025-06-01'), teslimKg: 1, kabulKg: 1, bf: 1, tutar: 1000, kgL: 1 }, { id: 'y', d: g('2026-02-01'), teslimKg: 1, kabulKg: 1, bf: 1, tutar: 600, kgL: 1 },
        { id: 'z', d: g('2026-02-02'), teslimKg: 1, kabulKg: 1, bf: 1, tutar: 300, kgL: 1 }],
      inekSut: [{ hayvanId: 'a', tarih: '2026-02-02', sagim: 'tek', litre: 20, ilacli: false }, { hayvanId: 'b', tarih: '2026-02-02', sagim: 'tek', litre: 10, ilacli: false }],
      yemler: [{ id: 'f', ad: 'Yem', grup: 'K', kg: 0, ortKgFiyat: 10 } as never], rasyon: { Tosun: { f: 2 }, Dana: { f: 1 }, Buzağı: { f: 0.5 } } };
    const R = karlilikHesapla(v, g('2026-01-01'), g('2026-03-31'), g('2026-06-01'));
    const sut = (id: string) => R.get(id)!.kalemler.find((k) => k.ad === 'Süt geliri')?.tutar ?? 0;
    expect(sut('a')).toBe(600 + 200); // 1 Şubat tek sağmal; 2 Şubat ölçüm oranı 20/30
    expect(sut('b')).toBe(100);
    const tk = R.get('t')!;
    expect(tk.kalemler.find((k) => k.ad === 'Hayvan satışı')?.tutar).toBe(40000);
    expect(tk.kalemler.find((k) => k.ad === 'Yem maliyeti')!.tutar).toBeLessThan(0);
    expect(tk.gun).toBe(90); // 1 Ocak – 31 Mart
    expect(R.get('a')!.kalemler.find((k) => k.ad === 'Tohumlama')?.tutar).toBe(-900);
    expect(R.get('a')!.net).toBe(R.get('a')!.gelir - R.get('a')!.gider);
  });
});

describe('Hayvana özel rasyon maliyeti (Sürüm 4.49)', () => {
  const t = H({ id: 't', kupe: 'T', cins: 'E', dob: g('2024-01-01') });
  const v: KarKaynak = { ...bos, hayvanlar: [t], yemler: [{ id: 'f', ad: 'Yem', grup: 'K', kg: 0, ortKgFiyat: 10 } as never],
    teslimatlar: [{ id: 'x', d: g('2026-01-01'), teslimKg: 1, kabulKg: 1, bf: 1, tutar: 1, kgL: 1 }], rasyon: { Tosun: { f: 2 } }, hayvanRasyon: { t: { f: 5 } } };
  const yem = (x: KarKaynak) => karlilikHesapla(x, g('2026-01-01'), g('2026-01-10'), g('2026-06-01')).get('t')!.kalemler.find((k) => k.ad === 'Yem maliyeti')!;
  it('hayvan bazlı yem kapalıyken özel rasyon kullanılmaz (grup rasyonu)', () => {
    expect(yem(v).tutar).toBe(-2 * 10 * 10);
    expect(yem({ ...v, isletme: { ayar: { yemTakip: 'grup' } } }).tutar).toBe(-200);
  });
  it('açıkken özel rasyon × gün', () => {
    const k = yem({ ...v, isletme: { ayar: { yemTakip: 'hayvan' } } });
    expect(k.tutar).toBe(-5 * 10 * 10);
    expect(k.not).toMatch(/özel rasyon/);
  });
});

describe('Kârlılıkta tarihli rasyon ve yem fiyatı (Sürüm 4.60)', () => {
  const t = H({ id: 't', kupe: 'T', cins: 'E', dob: g('2024-01-01') }); // Ocak–Şubat 2026'da Tosun
  const yem = { id: 'f', ad: 'Arpa', grup: 'Kesif', kg: 0, ortKgFiyat: 30 } as never;
  const alim = (id: string, d: string, kgFiyat: number, o: object = {}) => ({ id, feedId: 'f', d: g(d), tur: 'alim' as const, kg: 1000, kgFiyat, ...o });
  it('o günkü yem fiyatı: son alım, yoksa fiyat listesi, o da yoksa güncel fiyat; iptal edilen alım sayılmaz', () => {
    const F = yemFiyatCizelgesi({ yemler: [yem], yemHareket: [alim('b', '2026-02-01', 20), alim('a', '2026-01-01', 10), alim('c', '2026-01-15', 99, { iptal: true })] });
    expect(F('f', '2025-12-31')).toBe(30);
    expect(F('f', '2026-01-20')).toBe(10);
    expect(F('f', '2026-02-01')).toBe(20);
    const torbali = { id: 'f', ad: 'Süt yemi', grup: 'Süt yemi', kg: 0, ortKgFiyat: 16, torbaKg: 50, fiyatKod: 'sutyem' } as never;
    const L = yemFiyatCizelgesi({ yemler: [torbali], yemHareket: [], fiyatlar: { sutyem: [{ d: g('2026-01-01'), p: 500 }, { d: g('2026-03-01'), p: 800 }] } });
    expect(L('f', '2026-02-10')).toBe(10);
    expect(L('f', '2026-03-05')).toBe(16);
    expect(L('f', '2025-06-01')).toBe(16);
  });
  it('rasyon dönemi: bugün kaydedilen yenisi bugün başlar, eskisi bugün kapanır; aynı gün ikinci kayıt öncekinin yerine geçer', () => {
    let L = rasyonDonemiYaz([], 'grup', 'Tosun', { f: 2 }, '2026-01-01');
    L = rasyonDonemiYaz(L, 'grup', 'Tosun', { f: 4 }, '2026-02-01');
    L = rasyonDonemiYaz(L, 'grup', 'Tosun', { f: 5 }, '2026-02-01');
    expect(L).toEqual([{ hedef: 'grup', anahtar: 'Tosun', bas: '2026-01-01', bit: '2026-02-01', kalemler: { f: 2 } }, { hedef: 'grup', anahtar: 'Tosun', bas: '2026-02-01', kalemler: { f: 5 } }]);
    const v = { rasyon: { Tosun: { f: 5 } }, rasyonGecmis: L };
    expect(gununRasyonu(v, 'grup', 'Tosun', '2026-01-31')).toEqual({ f: 2 });
    expect(gununRasyonu(v, 'grup', 'Tosun', '2026-02-01')).toEqual({ f: 5 });
    expect(gununRasyonu(v, 'grup', 'Tosun', '2025-12-31')).toBeUndefined();
    expect(gununRasyonu({ rasyon: { Tosun: { f: 5 } } }, 'grup', 'Tosun', '2025-12-31')).toEqual({ f: 5 }); // geçmiş yoksa güncel
    expect(rasyonDonemiYaz(L, 'grup', 'Tosun', {}, '2026-03-01').slice(-1)[0]).toEqual({ hedef: 'grup', anahtar: 'Tosun', bas: '2026-02-01', bit: '2026-03-01', kalemler: { f: 5 } });
  });
  it('yem maliyeti: Ocak eski rasyon × Ocak fiyatı, Şubat yeni rasyon × Şubat fiyatı', () => {
    const v: KarKaynak = { ...bos, hayvanlar: [t], yemler: [yem], rasyon: { Tosun: { f: 4 } },
      yemHareket: [alim('b', '2026-02-01', 20), alim('a', '2025-12-01', 10)],
      rasyonGecmis: [{ hedef: 'grup', anahtar: 'Tosun', bas: '2025-01-01', bit: '2026-02-01', kalemler: { f: 2 } }, { hedef: 'grup', anahtar: 'Tosun', bas: '2026-02-01', kalemler: { f: 4 } }] };
    const K = karlilikHesapla(v, g('2026-01-01'), g('2026-02-28'), g('2026-06-01')).get('t')!;
    const y = K.kalemler.find((k) => k.ad === 'Yem maliyeti')!;
    expect(y.tutar).toBe(-(31 * 2 * 10 + 28 * 4 * 20));
    expect(y.not).toMatch(/o gün geçerli olan/);
    // eski hesap (geçmiş yok): güncel rasyon × güncel fiyat her güne
    const E = karlilikHesapla({ ...v, rasyonGecmis: undefined, yemHareket: [] }, g('2026-01-01'), g('2026-02-28'), g('2026-06-01')).get('t')!;
    expect(E.kalemler.find((k) => k.ad === 'Yem maliyeti')!.tutar).toBe(-(59 * 4 * 30));
  });
  it('hayvana özel rasyon geçmişi: yalnız geçerli olduğu günlerde, sonra grup rasyonu', () => {
    const v: KarKaynak = { ...bos, hayvanlar: [t], yemler: [yem], rasyon: { Tosun: { f: 1 } }, isletme: { ayar: { yemTakip: 'hayvan' } },
      rasyonGecmis: [{ hedef: 'grup', anahtar: 'Tosun', bas: '2025-01-01', kalemler: { f: 1 } }, { hedef: 'hayvan', anahtar: 't', bas: '2026-01-01', bit: '2026-01-11', kalemler: { f: 3 } }] };
    const K = karlilikHesapla(v, g('2026-01-01'), g('2026-01-31'), g('2026-06-01')).get('t')!;
    expect(K.kalemler.find((k) => k.ad === 'Yem maliyeti')!.tutar).toBe(-(10 * 3 * 30 + 21 * 1 * 30));
  });
});

describe('Kârlılık düzeltmeleri (Sürüm 4.69, ikinci göz incelemesi)', () => {
  const yem = { id: 'f', ad: 'Arpa', grup: 'Kesif', kg: 0, ortKgFiyat: 30 } as never;
  const alim = (id: string, d: string, kgFiyat: number) => ({ id, feedId: 'f', d: g(d), tur: 'alim' as const, kg: 1000, kgFiyat });
  const tes = (id: string, d: string, tutar: number) => ({ id, d: g(d), teslimKg: 1, kabulKg: 1, bf: 1, tutar, kgL: 1 });
  const sut = (R: Map<string, { kalemler: { ad: string; tutar: number }[] }>, id: string) => R.get(id)!.kalemler.find((k) => k.ad === 'Süt geliri')?.tutar ?? 0;
  it('aynı gün iki alımda en yeni alımın fiyatı geçerli (kayıtlar yeniden eskiye gelir)', () => {
    const F = yemFiyatCizelgesi({ yemler: [yem], yemHareket: [alim('yeni', '2026-01-10', 25), alim('eski', '2026-01-10', 12), alim('once', '2026-01-01', 10)] });
    expect(F('f', '2026-01-10')).toBe(25);
    expect(F('f', '2026-01-05')).toBe(10);
  });
  it('fiyat listesinde aynı gün ikinci kayıt geçerli; torba kg 0 ise sonsuz fiyat çıkmaz', () => {
    const torbali = { id: 'f', ad: 'Süt yemi', grup: 'Süt yemi', kg: 0, ortKgFiyat: 16, torbaKg: 50, fiyatKod: 'sutyem' } as never;
    const L = yemFiyatCizelgesi({ yemler: [torbali], yemHareket: [], fiyatlar: { sutyem: [{ d: g('2026-01-01'), p: 500 }, { d: g('2026-01-01'), p: 600 }, { d: g('2026-02-01'), p: 999, kg: 0 }] } });
    expect(L('f', '2026-01-15')).toBe(12);
    expect(Number.isFinite(L('f', '2026-02-15'))).toBe(true);
    expect(L('f', '2026-02-15')).toBe(999 / 50); // kg 0 → torba kg kullanılır
  });
  it('satın alınan inek alış gününden önceki teslimattan gelir almaz', () => {
    const a = H({ id: 'a', olaylar: [{ olay: 'dogum', tarih: g('2025-10-01') }] });
    const b = H({ id: 'b', giris: 'Satın alındı', alisTarihi: g('2026-01-20'), olaylar: [{ olay: 'dogum', tarih: g('2025-10-01') }] });
    const R = karlilikHesapla({ ...bos, hayvanlar: [a, b], teslimatlar: [tes('x', '2026-01-10', 1000), tes('y', '2026-01-25', 1000)] }, g('2026-01-01'), g('2026-01-31'), g('2026-06-01'));
    expect(sut(R, 'a')).toBe(1500);
    expect(sut(R, 'b')).toBe(500);
  });
  it('aynı gün iki teslimatta ölçülen litre bir kez sayılır; kısmi ölçümde ölçülmeyen sağmal ortalama kadar pay alır', () => {
    const a = H({ id: 'a', olaylar: [{ olay: 'dogum', tarih: g('2025-10-01') }] });
    const b = H({ id: 'b', olaylar: [{ olay: 'dogum', tarih: g('2025-10-01') }] });
    const v: KarKaynak = { ...bos, hayvanlar: [a, b], teslimatlar: [tes('x', '2026-01-10', 600), tes('y', '2026-01-10', 300)],
      inekSut: [{ hayvanId: 'a', tarih: '2026-01-10', sagim: 'tek', litre: 20, ilacli: false }] };
    const R = karlilikHesapla(v, g('2026-01-01'), g('2026-01-31'), g('2026-06-01'));
    expect(R.get('a')!.sutL).toBe(20);
    expect(sut(R, 'a')).toBe(450);
    expect(sut(R, 'b')).toBe(450);
  });
  it('alış gibi doğrudan kalemler kayıt başlangıcından önce de olsa seçilen aralıkta sayılır', () => {
    const t = H({ id: 't', cins: 'E', dob: g('2025-01-01'), giris: 'Satın alındı', alisTarihi: g('2026-01-05'), alisFiyati: 50000 });
    const R = karlilikHesapla({ ...bos, hayvanlar: [t], teslimatlar: [tes('x', '2026-02-01', 10)] }, g('2026-01-01'), g('2026-03-31'), g('2026-06-01'));
    expect(R.get('t')!.kalemler.find((k) => k.ad === 'Hayvan alımı')?.tutar).toBe(-50000);
  });
  it('rasyon geçmişi boş liste ise güncel rasyon kullanılır', () => {
    expect(gununRasyonu({ rasyon: { Tosun: { f: 5 } }, rasyonGecmis: [] }, 'grup', 'Tosun', '2026-01-01')).toEqual({ f: 5 });
  });
});
