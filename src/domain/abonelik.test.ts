import { describe, expect, it } from 'vitest';
import { PAKETLER } from '../../site/src/fiyat';
import { abonelikCevir, abonelikUyarisi, bitiyorMu, donemSonu, kalanGun, onerilenPaket, PAKETLER_BASLANGIC, saltOkunurKalan, uzatmaBaslangic, type Abonelik, type Paket } from './abonelik';

const simdi = new Date(2026, 11, 6, 10, 0);
const gun = (n: number, saat = 12) => new Date(2026, 11, 6 + n, saat, 0);
const ab = (p: Partial<Abonelik>): Abonelik => ({ planKod: 'deneme', planAd: 'Deneme', durum: 'deneme', yazma: true, kayitDurum: 'deneme', hayvan: 10, kullanici: 1, platformYonetici: false, ...p });
const P: Paket[] = [
  { kod: 'kucuk', ad: 'Küçük', hayvanLimit: 30, satista: true, sira: 1 },
  { kod: 'orta', ad: 'Orta', hayvanLimit: 100, satista: true, sira: 2 },
  { kod: 'buyuk', ad: 'Büyük', hayvanLimit: 300, satista: true, sira: 3 },
  { kod: 'kurumsal', ad: 'Kurumsal', satista: true, sira: 4 },
  { kod: 'kurucu', ad: 'Kurucu', satista: false, sira: 9 },
];

describe('abonelik', () => {
  it('sunucu çıktısını çevirir; boş/geçersiz çıktıda undefined', () => {
    expect(abonelikCevir(null)).toBeUndefined();
    expect(abonelikCevir({})).toBeUndefined();
    const a = abonelikCevir({ plan_kod: 'kucuk', plan_ad: 'Küçük', durum: 'sona_erdi', yazma: false, kayit_durum: 'aktif', bitis: '2026-12-01T10:00:00Z', donem: 'aylik', hayvan_limit: 30, kullanici_limit: 2, hayvan: 31, kullanici: 2, platform_yonetici: false })!;
    expect(a.yazma).toBe(false);
    expect(a.hayvanLimit).toBe(30);
    expect(a.bitis).toBeInstanceOf(Date);
    expect(abonelikCevir({ durum: 'aktif', hayvan_limit: null })!.hayvanLimit).toBeUndefined();
  });
  it('kalan gün takvim günüyle sayılır', () => {
    expect(kalanGun(ab({ bitis: gun(60, 9) }), simdi)).toBe(60);
    expect(kalanGun(ab({ bitis: gun(0, 23) }), simdi)).toBe(0);
    expect(kalanGun(ab({ bitis: gun(-2) }), simdi)).toBe(-2);
    expect(kalanGun(ab({}), simdi)).toBeUndefined();
  });
  it('ek süre: bitişten 7 gün sonra salt okunur', () => {
    expect(saltOkunurKalan(ab({ durum: 'gecikmede', bitis: gun(-3) }), simdi)).toBe(4);
    expect(saltOkunurKalan(ab({ durum: 'aktif', bitis: gun(-3) }), simdi)).toBeUndefined();
  });
  it('uyarılar: salt okunur herkese, diğerleri yalnız sahibe', () => {
    const biten = ab({ durum: 'sona_erdi', yazma: false, bitis: gun(-1) });
    expect(abonelikUyarisi(biten, true, simdi)!.ton).toBe('danger');
    expect(abonelikUyarisi(biten, true, simdi)!.baslik).toMatch(/Deneme süreniz doldu/);
    expect(abonelikUyarisi(biten, false, simdi)!.metin).toMatch(/İşletme sahibine/);
    expect(abonelikUyarisi(ab({ bitis: gun(10) }), false, simdi)).toBeNull();
    expect(abonelikUyarisi(ab({ bitis: gun(30) }), true, simdi)).toBeNull();
    expect(abonelikUyarisi(ab({ bitis: gun(10) }), true, simdi)!.baslik).toBe('Deneme sürenizin bitmesine 10 gün kaldı');
    expect(abonelikUyarisi(ab({ bitis: gun(2) }), true, simdi)!.ton).toBe('warn');
    expect(abonelikUyarisi(ab({ durum: 'gecikmede', kayitDurum: 'aktif', bitis: gun(-3), hayvan: 40 }), true, simdi)!.metin).toMatch(/4 gün sonra/);
    expect(abonelikUyarisi(ab({ planKod: 'kurucu', durum: 'aktif' }), true, simdi)).toBeNull();
    expect(abonelikUyarisi(undefined, true, simdi)).toBeNull();
  });
  it('hayvan sınırı uyarısı', () => {
    const k = (hayvan: number) => abonelikUyarisi(ab({ planKod: 'kucuk', durum: 'aktif', kayitDurum: 'aktif', bitis: gun(100), hayvanLimit: 30, hayvan }), true, simdi);
    expect(k(20)).toBeNull();
    expect(k(27)!.baslik).toMatch(/yaklaştınız/);
    expect(k(30)!.baslik).toMatch(/sınırı doldu/);
  });
  it('önerilen paket hayvan sayısına göre', () => {
    expect(onerilenPaket(P, 12)!.kod).toBe('kucuk');
    expect(onerilenPaket(P, 30)!.kod).toBe('kucuk');
    expect(onerilenPaket(P, 31)!.kod).toBe('orta');
    expect([20, 21, 50, 51, 150, 151, 300, 301].map((n) => onerilenPaket(PAKETLER_BASLANGIC, n)!.kod)).toEqual(['ucretsiz', 'kucuk', 'kucuk', 'orta', 'orta', 'buyuk', 'buyuk', 'kurumsal']);
  });
  it('uygulamadaki ve tanıtım sitesindeki sınır ve fiyatlar aynı', () => {
    const k = (p: { kod: string; aylik?: number; yillik?: number }, h?: number, u?: number) => [p.kod, h, u, p.aylik, p.yillik];
    expect(PAKETLER_BASLANGIC.filter((p) => p.kod !== 'kurumsal').map((p) => k(p, p.hayvanLimit, p.kullaniciLimit))).toEqual(PAKETLER.map((p) => k(p, p.limit, p.kullanici)));
  });
  it('20 hayvana kadar ücretsiz (Sürüm 5.31): durum çevrilir, süre bitimi salt okunur diye korkutmaz, sınır dolunca uyarır', () => {
    const a = abonelikCevir({ plan_kod: 'ucretsiz', plan_ad: 'Ücretsiz', durum: 'ucretsiz', yazma: true, bitis: null, hayvan_limit: 20, kullanici_limit: 2, hayvan: 12 })!;
    expect(a.durum).toBe('ucretsiz'); expect(abonelikUyarisi(a, true, simdi)).toBeNull();
    expect(abonelikUyarisi({ ...a, hayvan: 20 }, true, simdi)!.baslik).toMatch(/sınırı doldu/);
    expect(abonelikUyarisi(ab({ bitis: gun(3), hayvan: 20 }), true, simdi)!.metin).toMatch(/ücretsiz devam/);
    expect(abonelikUyarisi(ab({ bitis: gun(3), hayvan: 21 }), true, simdi)!.metin).toMatch(/paket seçin/);
    expect(onerilenPaket(P, 450)!.kod).toBe('kurumsal');
  });
  it('dönem sonu ve uzatma başlangıcı', () => {
    expect(donemSonu(new Date(2026, 0, 31), 'aylik')).toEqual(new Date(2026, 1, 28));
    expect(donemSonu(new Date(2026, 11, 6), 'yillik')).toEqual(new Date(2027, 11, 6));
    expect(donemSonu(new Date(2026, 11, 6), 'aylik', 3)).toEqual(new Date(2027, 2, 6));
    expect(uzatmaBaslangic(gun(20), simdi)).toEqual(gun(20));
    expect(uzatmaBaslangic(gun(-5), simdi)).toBe(simdi);
  });
  it('platform: bitiyor süzgeci', () => {
    expect(bitiyorMu({ durum: 'deneme', planKod: 'deneme', bitis: gun(5) }, simdi)).toBe(true);
    expect(bitiyorMu({ durum: 'aktif', planKod: 'orta', bitis: gun(40) }, simdi)).toBe(false);
    expect(bitiyorMu({ durum: 'gecikmede', planKod: 'orta', bitis: gun(-2) }, simdi)).toBe(true);
    expect(bitiyorMu({ durum: 'aktif', planKod: 'kurucu' }, simdi)).toBe(false);
  });
  it('beta (Sürüm 4.42): durum çevrilir, uyarı yok, bitiyor sayılmaz', () => {
    const a = abonelikCevir({ plan_kod: 'deneme', plan_ad: 'Deneme', durum: 'beta', yazma: true, bitis: '2026-01-01T00:00:00Z', hayvan: 500, beta: true })!;
    expect(a.durum).toBe('beta'); expect(a.beta).toBe(true); expect(a.yazma).toBe(true);
    expect(abonelikUyarisi(a, true, new Date('2026-06-01'))).toBeNull();
    expect(bitiyorMu({ durum: 'beta', planKod: 'deneme', bitis: new Date('2026-06-02') }, new Date('2026-06-01'))).toBe(false);
    expect(abonelikCevir({ durum: 'deneme' })!.beta).toBeUndefined();
  });
});
