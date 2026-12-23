import { describe, expect, it } from 'vitest';
import { gunHesapla, hayvanSutGecmisi, kayitlariBirlestir, sagimOzeti, sagmallar, type InekSut } from './inekSut';
import type { Hayvan, SutGun } from './types';
import { addDays, isoD } from '../lib/format';

const T = new Date(2026, 11, 4);
let n = 0;
const H = (o: Partial<Hayvan>): Hayvan => ({ id: 'h' + ++n, kupe: 'TR' + String(n).padStart(2, '0'), isim: '', cins: 'D', dob: new Date(2021, 0, 1), irk: 'Holstein', yasam: 'Aktif',
  saglik: 'Sağlıklı', foto: '', isDemo: false, giris: 'Satın alındı', sonDogum: new Date(2026, 5, 1), lakt: 'Sağmal', ...o } as Hayvan);

describe('hayvan bazlı süt', () => {
  const a = H({}), b = H({}), kuru = H({ lakt: 'Kuru' }), duve = H({ sonDogum: undefined, lakt: undefined }), satildi = H({ yasam: 'Satıldı' });
  const ilacli = H({ bekleme: { sut: addDays(T, 2), et: addDays(T, 10), ilac: 'Antibiyotik' } });

  it('yalnız aktif sağmal inekler listelenir (kuru, düve, satılmış değil), küpe sırasıyla', () => {
    expect(sagmallar([ilacli, satildi, duve, kuru, b, a], T).map((x) => x.id)).toEqual([a.id, b.id, ilacli.id]);
  });

  it('ölçülmeyen inek sayılmaz, ilaçlı ineğin sütü tanka eklenmez', () => {
    const oz = sagimOzeti([a, b, ilacli], { [a.id]: 12.5, [b.id]: null, [ilacli.id]: 9 }, T);
    expect(oz).toEqual({ olculen: 2, sayi: 3, toplam: 21.5, ilacli: 9, tanka: 12.5 });
  });

  it('sabah + akşam ölçümlerinden günün toplamı ve ilaçlı miktarı çıkar; boş inek için kayıt oluşmaz', () => {
    let K: InekSut[] = [];
    K = kayitlariBirlestir(K, T, 'sabah', [{ hayvanId: a.id, litre: 12, ilacli: false }, { hayvanId: b.id, litre: null, ilacli: false }, { hayvanId: ilacli.id, litre: 8, ilacli: true }]);
    expect(K).toHaveLength(2);
    K = kayitlariBirlestir(K, T, 'aksam', [{ hayvanId: a.id, litre: 10.5, ilacli: false }, { hayvanId: b.id, litre: 11, ilacli: false }, { hayvanId: ilacli.id, litre: 7, ilacli: true }]);
    const g = gunHesapla([], K, T, 'aksam', null);
    expect(g).toMatchObject({ sabah: 20, aksam: 28.5, toplam: 48.5, ilacli: 15 });
  });

  it('aynı sağım yeniden kaydedilince eski ölçümlerin yerine geçer (çift sayılmaz)', () => {
    let K = kayitlariBirlestir([], T, 'sabah', [{ hayvanId: a.id, litre: 12, ilacli: false }]);
    K = kayitlariBirlestir(K, T, 'sabah', [{ hayvanId: a.id, litre: 13, ilacli: false }]);
    expect(gunHesapla([], K, T, 'sabah', null).toplam).toBe(13);
  });

  it('ölçülmeyen sağımda daha önce toplu girilen değer korunur; toplu miktarın yerine ölçüm geçerse bildirilir', () => {
    const K = kayitlariBirlestir([], T, 'aksam', [{ hayvanId: a.id, litre: 10, ilacli: false }]);
    const ikili: SutGun = { total: 250, sold: 240, calf: 10, ext: 0, ilacli: 0, dokulen: 0, sabah: 140, aksam: 110 };
    expect(gunHesapla([], K, T, 'aksam', ikili)).toMatchObject({ sabah: 140, aksam: 10, toplam: 150, toplu: { kayitli: 110, yeni: 10 } });
    const tek: SutGun = { total: 250, sold: 250, calf: 0, ext: 0, ilacli: 0, dokulen: 0, sabah: null, aksam: null, tek: true };
    expect(gunHesapla([], K, T, 'aksam', tek)).toMatchObject({ sabah: null, aksam: 10, toplam: 10, tek: false, toplu: { kayitli: 250, yeni: 10 } });
  });

  // Aynı örnekler supabase/tests/kayit_kaybi_2_testleri.sql'de gerçek veritabanında da çalışır
  const olc = (sagim: InekSut['sagim'], litre: number, hayvanId = 'a', ilac = false): InekSut => ({ hayvanId, tarih: isoD(T), sagim, litre, ilacli: ilac });
  const gun = (o: Partial<SutGun>): SutGun => ({ total: (o.sabah ?? 0) + (o.aksam ?? 0), sold: 0, calf: 0, ext: 0, ilacli: 0, dokulen: 0, sabah: null, aksam: null, ...o });
  it('Sürüm 4.93: son ölçüm silinince o sağımın toplamı ve ilaçlı miktarı da silinir, öteki sağım kalır', () => {
    expect(gunHesapla([olc('sabah', 10, 'a', true)], [], T, 'sabah', gun({ sabah: 10, aksam: 20, ilacli: 10 }), true)).toMatchObject({ sabah: null, aksam: 20, toplam: 20, ilacli: 0, toplu: null });
    expect(gunHesapla([olc('sabah', 10, 'a', true)], [], T, 'sabah', gun({ sabah: 10, aksam: 20, ilacli: 10 }))).toMatchObject({ toplam: 20, ilacli: 10, ilacliDusen: { kayitli: 10, yeni: 0 } }); // 4.98: onaysız azalmaz
    expect(gunHesapla([olc('tek', 10)], [], T, 'tek', gun({ total: 10 }))).toMatchObject({ toplam: 0, tek: false });
  });
  it('Sürüm 4.93: elle girilen miktar, ölçüm değişmeden ya da son ölçüm silinince kaybolmaz', () => {
    const K = [olc('sabah', 12)];
    expect(gunHesapla(K, K, T, 'sabah', gun({ sabah: 80 }))).toMatchObject({ sabah: 80, toplam: 80, toplu: null });
    expect(gunHesapla(K, [], T, 'sabah', gun({ sabah: 80 }))).toMatchObject({ sabah: 80, toplam: 80 });
    expect(gunHesapla(K, K, T, 'sabah', gun({ total: 80, tek: true }))).toMatchObject({ toplam: 80, tek: true, toplu: null });
    expect(gunHesapla(K, [], T, 'sabah', gun({ total: 80, tek: true }))).toMatchObject({ toplam: 80, tek: true, toplu: null });
  });
  it('Sürüm 4.93: elle yazılan ilaçlı süt bölümü korunur', () => {
    expect(gunHesapla([], [olc('aksam', 9, 'a', true)], T, 'aksam', gun({ sabah: 80, ilacli: 5 }))).toMatchObject({ sabah: 80, aksam: 9, toplam: 89, ilacli: 14 });
  });

  it('hayvan kartı: eksik sağımlı gün ortalamaya katılmaz', () => {
    const K: InekSut[] = [
      { hayvanId: a.id, tarih: '2026-12-01', sagim: 'sabah', litre: 12, ilacli: false }, { hayvanId: a.id, tarih: '2026-12-01', sagim: 'aksam', litre: 10, ilacli: false },
      { hayvanId: a.id, tarih: '2026-12-02', sagim: 'sabah', litre: 14, ilacli: false }, { hayvanId: a.id, tarih: '2026-12-02', sagim: 'aksam', litre: 12, ilacli: false },
      { hayvanId: a.id, tarih: '2026-12-03', sagim: 'sabah', litre: 13, ilacli: false },
      { hayvanId: b.id, tarih: '2026-12-03', sagim: 'sabah', litre: 30, ilacli: false },
    ];
    const g = hayvanSutGecmisi(K, a.id);
    expect(g.satirlar.map((s) => s.tarih)).toEqual(['2026-12-03', '2026-12-02', '2026-12-01']);
    expect(g.satirlar[0]).toMatchObject({ sabah: 13, aksam: null, eksik: true });
    expect(g.ort).toBe(24);
    expect(g.enY?.tarih).toBe('2026-12-02');
    expect(g.enD?.tarih).toBe('2026-12-01');
  });
});

import { laktasyonOzeti, olcumTankFarki, siraUygula } from './inekSut';
describe('sağım sırası, ölçüm/tank farkı, laktasyon (Sürüm 3.26)', () => {
  it('sağım sırası: listedekiler o sırayla, yeniler sonda küpe sırasıyla', () => {
    const L = [{ id: 'a', kupe: 'TR03' }, { id: 'b', kupe: 'TR01' }, { id: 'c', kupe: 'TR02' }, { id: 'd', kupe: 'TR10' }];
    expect(siraUygula(L, ['d', 'a']).map((x) => x.id)).toEqual(['d', 'a', 'b', 'c']);
    expect(siraUygula(L).map((x) => x.id)).toEqual(['b', 'c', 'a', 'd']);
  });
  it('ölçüm/tank farkı: işaret, oran, önemli fark', () => {
    expect(olcumTankFarki(500, 480)).toEqual({ fark: -20, oran: -4, onemli: true });
    expect(olcumTankFarki(500, 502)).toMatchObject({ fark: 2, onemli: false });
    expect(olcumTankFarki(0, 10)).toMatchObject({ fark: 10, oran: null, onemli: true });
  });
  it('laktasyon: doğumdan bu yana toplam, haftalık ortalama (eksik gün katılmaz), tepe', () => {
    const dogum = addDays(T, -20);
    const K: InekSut[] = [];
    const ekle = (gunOnce: number, sabah: number | null, aksam: number | null) => {
      const iso = isoD(addDays(T, -gunOnce));
      if (sabah != null) K.push({ hayvanId: 'x', tarih: iso, sagim: 'sabah', litre: sabah, ilacli: false });
      if (aksam != null) K.push({ hayvanId: 'x', tarih: iso, sagim: 'aksam', litre: aksam, ilacli: false });
    };
    ekle(25, 9, 9); // önceki laktasyon: sayılmaz
    ekle(19, 10, 8); ekle(18, 11, 9); ekle(12, 14, 12); ekle(11, 15, null); ekle(3, 12, 10);
    const l = laktasyonOzeti(K, 'x', dogum, T);
    expect(l.gun).toBe(20);
    expect(l.toplam).toBe(18 + 20 + 26 + 15 + 22);
    expect(l.olculenGun).toBe(5);
    expect(l.haftalar).toEqual([19, 26, 22]);
    expect(l.tepe).toEqual({ hafta: 2, ort: 26 });
    expect(l.son7).toBe(22);
  });
});

describe('sağım sayısı ve ölçüm günü (Sürüm 4.35)', () => {
  it('ölçüm günü okuma ve gün kontrolü', async () => {
    const { olcumGunuOku, olcumGunuMu, sonrakiOlcumGunu, varsayilanSagim, sagimAdi } = await import('./inekSut');
    expect(olcumGunuOku(null)).toBeNull();
    expect(olcumGunuOku(7)).toBeNull();
    expect(olcumGunuOku('3')).toBe(3);
    expect(olcumGunuOku(0)).toBe(0);
    // 4 Aralık 2026 Cuma (5)
    expect(olcumGunuMu(null, T)).toBe(true);
    expect(olcumGunuMu(5, T)).toBe(true);
    expect(olcumGunuMu(1, T)).toBe(false);
    expect(isoD(sonrakiOlcumGunu(1, T))).toBe('2026-12-07');
    expect(isoD(sonrakiOlcumGunu(5, T))).toBe('2026-12-04');
    expect(varsayilanSagim(1, 8)).toBe('tek');
    expect(varsayilanSagim(2, 8)).toBe('sabah');
    expect(varsayilanSagim(2, 18)).toBe('aksam');
    expect(sagimAdi('tek')).toBe('günlük');
  });

  it('tek sağım kaydı günün toplamına girer, sabah/akşam boş kalır', () => {
    const x = H({}), y = H({});
    const K = kayitlariBirlestir([], T, 'tek', [{ hayvanId: x.id, litre: 20, ilacli: false }, { hayvanId: y.id, litre: 15.5, ilacli: true }]);
    expect(K.every((k) => k.sagim === 'tek')).toBe(true);
    const g = gunHesapla([], K, T, 'tek', null);
    expect(g.toplam).toBe(35.5);
    expect(g.ilacli).toBe(15.5);
    expect(g.sabah).toBeNull();
    expect(g.aksam).toBeNull();
  });
});

import { hayvanGunlukSut, suruInekBasiSut } from './inekSut';
describe('rasyon önerisi için süt (Sürüm 4.53)', () => {
  const T = new Date(2026, 11, 21);
  const k = (gun: number, sagim: 'sabah' | 'aksam' | 'tek', litre: number | null, hayvanId = 'a'): InekSut => ({ hayvanId, tarih: isoD(addDays(T, -gun)), sagim, litre, ilacli: false });
  it('ineğin günlük sütü: yalnız tam ölçülmüş günler, son 14 gün', () => {
    const K = [k(1, 'sabah', 12), k(1, 'aksam', 10), k(2, 'tek', 20), k(3, 'sabah', 15) /* eksik gün */, k(20, 'tek', 40) /* eski */, k(1, 'tek', 99, 'b')];
    expect(hayvanGunlukSut(K, 'a', T)).toBe(21);
    expect(hayvanGunlukSut(K, 'c', T)).toBeNull();
  });
  it('sürünün inek başı sütü: son 7 gün ortalaması ÷ sağmal sayısı', () => {
    const sut = { [isoD(addDays(T, -1))]: { total: 200 } as SutGun, [isoD(addDays(T, -2))]: { total: 100 } as SutGun, [isoD(T)]: { total: 999 } as SutGun };
    expect(suruInekBasiSut(sut, 10, T)).toBe(15);
    expect(suruInekBasiSut({}, 10, T)).toBeUndefined();
    expect(suruInekBasiSut(sut, 0, T)).toBeUndefined();
  });
});
