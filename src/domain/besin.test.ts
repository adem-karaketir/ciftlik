import { describe, expect, it } from 'vitest';
import { adHp, besinDegeri, besinOnerileri, meNel, rasyonBesin, tabloAnahtari } from './besin';
import type { Yem } from './types';

const y = (id: string, ad: string, grup: string, besin?: Yem['besin']): Yem => ({ id, ad, grup, kg: 0, ortKgFiyat: 0, besin });

describe('yem besin değerleri (Sürüm 3.68)', () => {
  it('tür ve adla tablo satırı bulunur; samanın içindeki "buğday" tahıl sayılmaz', () => {
    expect(tabloAnahtari({ ad: 'Buğday samanı', grup: 'Saman' })).toBe('saman');
    expect(tabloAnahtari({ ad: 'Mısır silajı', grup: 'Silaj' })).toBe('misirSilaj');
    expect(tabloAnahtari({ ad: 'Yonca', grup: 'Kuru ot / yonca' })).toBe('yonca');
    expect(tabloAnahtari({ ad: 'Arpa ezmesi', grup: 'Diğer' })).toBe('arpa');
    expect(tabloAnahtari({ ad: 'Soya küspesi', grup: 'Besi yemi' })).toBe('besiyem');
    expect(tabloAnahtari({ ad: 'Bilinmeyen', grup: 'Diğer' })).toBeNull();
  });
  it('addaki HP ve etiket değerleri tablonun önüne geçer', () => {
    expect(adHp('Süt yemi 21 HP')).toBe(21);
    expect(adHp('%19 protein')).toBe(19);
    expect(adHp('Süt yemi')).toBeUndefined();
    expect(besinDegeri(y('1', 'Süt yemi 21 HP', 'Süt yemi'))!.hp).toBeCloseTo(23.9, 1);
    const e = besinDegeri(y('1', 'Süt yemi', 'Süt yemi', { km: 89, hp: 18, me: 2700 }))!;
    expect(e.km).toBe(89); expect(e.hp).toBeCloseTo(20.2, 1); expect(e.nel).toBeCloseTo(meNel(2700, 89), 2);
    expect(e.kaynak).toContain('Etiket');
    expect(besinDegeri(y('1', 'Bilinmeyen', 'Diğer'))).toBeNull();
  });
  it('sağmal inek rasyonu: kuru madde, enerji, protein, kaba pay ve süt tahmini', () => {
    const Y = [y('s', 'Süt yemi', 'Süt yemi'), y('m', 'Mısır silajı', 'Silaj'), y('k', 'Yonca', 'Kuru ot / yonca'), y('b', 'Buğday samanı', 'Saman'), y('x', 'Gizemli', 'Diğer')];
    const r = rasyonBesin({ s: 8, m: 20, k: 5, b: 2, x: 1 }, Y, 'Sağmal İnek');
    // KM: 8×0,88 + 20×0,32 + 5×0,89 + 2×0,90 = 7,04 + 6,4 + 4,45 + 1,8 = 19,69
    expect(r.kmKg).toBeCloseTo(19.69, 2);
    expect(r.bilinmeyen).toEqual(['x']);
    expect(r.kabaPay).toBeCloseTo((6.4 + 4.45 + 1.8) / 19.69, 3);
    expect(r.durum?.km).toBe('uygun');
    expect(r.nelMJ).toBeCloseTo(7.04 * 7.4 + 6.4 * 6.4 + 4.45 * 5.3 + 1.8 * 3.5, 1);
    expect(r.sut!.enerji).toBeCloseTo((r.nelMJ - 37) / 3.2, 5);
    expect(r.sut!.protein).toBeGreaterThan(0);
  });
  it('yalnız saman verilen sağmal inek için uyarılar çıkar', () => {
    const r = rasyonBesin({ b: 10 }, [y('b', 'Saman', 'Saman')], 'Sağmal İnek');
    expect(r.durum).toMatchObject({ km: 'az', nel: 'az', hp: 'az', kaba: 'fazla' });
    const o = besinOnerileri(r, 'Sağmal İnek');
    expect(o.some((x) => x.includes('Kuru madde az'))).toBe(true);
    expect(o.some((x) => x.includes('Protein düşük'))).toBe(true);
  });
  it('boş rasyonda durum yok, öneri yok', () => {
    const r = rasyonBesin({}, [], 'Düve');
    expect(r.kmKg).toBe(0); expect(r.durum).toBeNull(); expect(besinOnerileri(r, 'Düve')).toEqual([]);
  });
  it('Sürüm 4.57: lif (NDF), kalsiyum, fosfor; etiketteki Ca/P kuru maddeye çevrilir; mineral türleri', () => {
    expect(tabloAnahtari({ ad: 'Mermer tozu', grup: 'Mineral / katkı' })).toBe('kirecTasi');
    expect(tabloAnahtari({ ad: 'Dikalsiyum fosfat', grup: 'Mineral / katkı' })).toBe('dcp');
    expect(tabloAnahtari({ ad: 'Yalama taşı', grup: 'Mineral / katkı' })).toBe('mineral');
    const e = besinDegeri(y('1', 'Süt yemi', 'Süt yemi', { km: 88, ca: 0.88, p: 0.44, ndf: 30 }))!;
    expect(e.ca).toBeCloseTo(1, 2); expect(e.p).toBeCloseTo(0.5, 2); expect(e.ndf).toBe(30);
    expect(besinDegeri(y('m', 'Premiks', 'Mineral / katkı'))!.ca).toBeUndefined();
    // saman + arpa + mısır silajı: fosfor ve kalsiyum düşük → DCP ve mermer tozu önerilir
    const Y = [y('b', 'Buğday samanı', 'Saman'), y('a', 'Arpa', 'Diğer'), y('m', 'Mısır silajı', 'Silaj'), y('p', 'Premiks', 'Mineral / katkı')];
    const r = rasyonBesin({ b: 3, a: 3, m: 20, p: 0.1 }, Y, 'Düve');
    expect(r.ndfYuzde).toBeGreaterThan(40);
    expect(r.mineral.durum?.ca).toBe('az');
    expect(r.mineral.bilinmeyen).toEqual(['p']);
    expect(r.mineral.takviye.kirecG).toBeGreaterThan(0);
    const o = besinOnerileri(r, 'Düve');
    expect(o.some((x) => x.includes('mermer tozu') && x.includes('girilmediği'))).toBe(true);
    // mermer tozu eklenince kalsiyum tamamlanır
    const r2 = rasyonBesin({ b: 3, a: 3, m: 20, k: r.mineral.takviye.kirecG / 1000, d: r.mineral.takviye.dcpG / 1000 }, [...Y, y('k', 'Mermer tozu', 'Mineral / katkı'), y('d', 'DCP', 'Mineral / katkı')], 'Düve');
    expect(r2.mineral.durum).toMatchObject({ ca: 'uygun', p: 'uygun' });
    expect(r2.mineral.takviye).toEqual({ kirecG: 0, dcpG: 0 });
  });
  it('Sürüm 4.57: yalnız kesif yemle lif düşük uyarısı; saman ağırlıklıda lif yüksek', () => {
    const az = rasyonBesin({ s: 12, a: 4 }, [y('s', 'Süt yemi', 'Süt yemi'), y('a', 'Arpa', 'Diğer')], 'Sağmal İnek');
    expect(az.durum?.ndf).toBe('az');
    expect(besinOnerileri(az, 'Sağmal İnek').some((x) => x.startsWith('Lif (NDF) düşük'))).toBe(true);
    const cok = rasyonBesin({ b: 10, s: 1 }, [y('b', 'Saman', 'Saman'), y('s', 'Süt yemi', 'Süt yemi')], 'Düve');
    expect(cok.durum?.ndf).toBe('fazla');
  });
});
