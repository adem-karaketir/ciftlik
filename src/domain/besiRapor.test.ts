import { describe, expect, it } from 'vitest';
import type { Tartim } from './besi';
import { besiRaporu, donemArtisi } from './besiRapor';
import type { KarKaynak } from './karlilik';
import type { Hayvan } from './types';

const g = (s: string) => new Date(s + 'T00:00:00');
const T = g('2026-12-22');
const A = { bas: g('2026-10-01'), bit: g('2026-11-30') };
const H = (id: string, o: Partial<Hayvan> = {}): Hayvan => ({ id, kupe: id, isim: '', cins: 'E', dob: g('2025-06-01'), irk: 'Simental', yasam: 'Aktif', saglik: 'Sağlıklı', foto: '', isDemo: false, amac: 'Besi', ...o });
let n = 0;
const W = (hayvanId: string, tarih: string, kg: number, yontem: Tartim['yontem'] = 'tarti'): Tartim => ({ id: 't' + ++n, hayvanId, tarih: g(tarih), kg, yontem });
const V = (hayvanlar: Hayvan[], tartimlar: Tartim[], o: Partial<KarKaynak> = {}) => ({ gelirGider: [], teslimatlar: [], koop: [], yemHareket: [], yemler: [], inekSut: [], rasyon: {}, hayvanlar, tartimlar, ...o }) as KarKaynak & { tartimlar: Tartim[] };
const YEM = { yemler: [{ id: 'f', ad: 'Yem', grup: 'K', kg: 0, ortKgFiyat: 10 } as never], rasyon: { Tosun: { f: 6 }, Dana: { f: 6 } }, teslimatlar: [{ id: 'x', d: g('2026-01-01'), teslimKg: 1, kabulKg: 1, bf: 1, tutar: 1, kgL: 1 }] };

describe('Besi performansı raporu (Sürüm 4.90)', () => {
  it('dönem artışı: tartım aralığının yalnız döneme düşen günleri; ayların toplamı dönemi tutar', () => {
    const L = [W('a', '2026-09-21', 300), W('a', '2026-10-31', 340), W('a', '2026-11-30', 385)];
    // 21 Eylül – 31 Ekim: günde 1 kg, dönemde 30 gün; 31 Ekim – 30 Kasım: günde 1,5 kg, 30 gün
    expect(donemArtisi(L, g('2026-10-01'), g('2026-12-01'))).toEqual({ kg: 75, gun: 60 });
    const r = besiRaporu(V([H('a')], L), A, false, T);
    expect(r).toMatchObject({ toplamKg: 75, toplamGun: 60, gcaa: 1.25 });
    expect(r.aylar.reduce((t, x) => t + x.kg, 0)).toBe(75);
    expect(r.aylar.reduce((t, x) => t + x.gun, 0)).toBe(60);
    expect(r.satirlar[0]).toMatchObject({ gun: 60, kg: 75, gcaa: 1.25, sonKg: 385 });
  });
  it('şerit metre sayılmaz; aynı gün iki tartımın sonuncusu geçerli; eksikler nedeniyle listelenir', () => {
    const r = besiRaporu(V([H('serit'), H('tek'), H('eski'), H('yok'), H('cift')], [
      W('serit', '2026-10-01', 300), W('serit', '2026-11-01', 400, 'serit'), W('tek', '2026-10-05', 250), W('eski', '2026-05-01', 200), W('eski', '2026-06-01', 230),
      W('cift', '2026-10-01', 100), W('cift', '2026-10-01', 300), W('cift', '2026-10-11', 310)]), A, false, T);
    expect(r.satirlar.map((x) => [x.a.id, x.kg])).toEqual([['cift', 10]]);
    expect(Object.fromEntries(r.eksik.map((x) => [x.a.id, x.neden]))).toEqual({ serit: 'tek', tek: 'tek', eski: 'donem', yok: 'yok' });
  });
  it('geride kalan: ortalamanın %70\'inin altı veya kilo kaybı; sıralama çoktan aza', () => {
    const cift = (id: string, kg: number) => [W(id, '2026-10-01', 300), W(id, '2026-10-31', 300 + kg)];
    const r = besiRaporu(V([H('a'), H('b'), H('c'), H('d')], [...cift('a', 45), ...cift('b', 42), ...cift('c', 15), ...cift('d', -3)]), A, false, T);
    expect(r.satirlar.map((x) => [x.a.id, x.geride])).toEqual([['a', false], ['b', false], ['c', true], ['d', true]]);
  });
  it('1 kg artışın yemi aynı günlerden: günde 6 kg × 10 ₺ ÷ 1,2 kg = 50 ₺; personelde hesaplanmaz', () => {
    const v = V([H('a')], [W('a', '2026-10-01', 300), W('a', '2026-10-31', 336)], YEM);
    const r = besiRaporu(v, A, true, T);
    expect(r).toMatchObject({ yem: 1800, yemKg: 50, yemHayvan: 1 });
    expect(r.satirlar[0]).toMatchObject({ yem: 1800, yemKg: 50 });
    const p = besiRaporu(v, A, false, T);
    expect([p.yemKg, p.yem, p.satirlar[0].yem]).toEqual([null, 0, undefined]);
  });
  it('yem kaydı tartımdan sonra başladıysa yalnız kaydı olan günler; rasyon yoksa maliyet yazılmaz', () => {
    const L = [W('a', '2026-10-01', 300), W('a', '2026-10-31', 330)];
    const gec = { ...YEM, teslimatlar: [{ ...YEM.teslimatlar[0], d: g('2026-10-21') }] };
    expect(besiRaporu(V([H('a')], L, gec), A, true, T)).toMatchObject({ yem: 600, yemKg: 60 });
    expect(besiRaporu(V([H('a')], L, { ...YEM, rasyon: {} }), A, true, T).yemKg).toBeNull();
    // rasyon geçmişi dönemin ortasında başlıyor: günlerin yarısı boş, düşük maliyet yazılmaz
    const yarim = { ...YEM, rasyonGecmis: ['Tosun', 'Dana'].map((k) => ({ hedef: 'grup' as const, anahtar: k, bas: '2026-10-16', kalemler: { f: 6 } })) };
    expect(besiRaporu(V([H('a')], L, yarim), A, true, T).yemKg).toBeNull();
  });
  it('satılan ve kesilen: çıkış ağırlığı taze tartımdan, canlı kg fiyatı; ölen ve süt amaçlı girmez; para personele kapalı', () => {
    const cik = (yasam: Hayvan['yasam'], tarih: string, tutar?: number, o: Partial<Hayvan> = {}) => ({ yasam, cikis: { tarih: g(tarih), tutar }, ...o });
    const v = V([H('s', cik('Satıldı', '2026-11-10', 100000, { giris: 'Satın alındı', alisTarihi: g('2026-05-10'), alisFiyati: 60000 })), H('k', cik('Kesildi', '2026-11-20', 90000)), H('o', cik('Öldü', '2026-11-01')),
      H('sut', cik('Satıldı', '2026-11-01', 50000, { cins: 'D', amac: 'Süt' })), H('once', cik('Satıldı', '2026-09-01', 1))], [W('s', '2026-05-10', 250), W('s', '2026-11-06', 500), W('k', '2026-08-01', 400)]);
    const r = besiRaporu(v, A, true, T);
    expect(r.cikislar.map((x) => x.a.id)).toEqual(['k', 's']);
    expect(r.cikislar[1]).toMatchObject({ sonKg: 500, ilkKg: 250, kgFiyat: 200, besiGun: 184, gcaa: 1.39, net: 40000 });
    expect(r.cikislar[0]).toMatchObject({ sonKg: undefined, kgFiyat: undefined, tutar: 90000 });
    const p = besiRaporu(v, A, false, T).cikislar[1];
    expect([p.tutar, p.kgFiyat, p.net]).toEqual([undefined, undefined, undefined]);
  });
  it('kayıt yokken boş rapor; gelecekteki günler sayılmaz', () => {
    expect(besiRaporu(V([], []), A, true, T)).toMatchObject({ satirlar: [], eksik: [], cikislar: [], gcaa: null, yemKg: null });
    expect(besiRaporu(V([H('a')], [W('a', '2026-12-12', 300), W('a', '2026-12-22', 312)]), { bas: g('2026-12-01'), bit: g('2026-12-31') }, false, T).toplamGun).toBe(10);
  });
});
