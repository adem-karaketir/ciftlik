import { describe, expect, it } from 'vitest';
import { aramaEslesir, beklemeAktif, isimAnahtar, kategori, kupeAnahtar, sagilir, uremeBilgi } from './hayvan';
import type { Hayvan } from './types';
import { addDays } from '../lib/format';

const ref = new Date(2026, 11, 2);
const h = (gun: number, cins: 'D' | 'E', ek: Partial<Hayvan> = {}): Hayvan =>
  ({ id: '1', kupe: 'T', isim: 'T', cins, dob: addDays(ref, -gun), irk: 'Holstein', yasam: 'Aktif', saglik: 'Sağlıklı', foto: '', isDemo: true, ...ek });

describe('kategori (Bölüm 7.2, test 6)', () => {
  it('sütten kesme gününe kadar buzağı, 8 ay dana, 14 ay düve/tosun', () => {
    expect(kategori(h(30, 'D'), ref)).toBe('Buzağı');
    expect(kategori(h(152, 'D'), ref)).toBe('Dana');
    expect(kategori(h(243, 'E'), ref)).toBe('Dana');
    expect(kategori(h(426, 'D'), ref)).toBe('Düve');
    expect(kategori(h(426, 'E'), ref)).toBe('Tosun');
    expect(kategori(h(900, 'D', { sonDogum: addDays(ref, -50) }), ref)).toBe('İnek');
  });
  it('Sürüm 4.40: süt içme günü (56) geçince veya sütten kesme kaydıyla buzağı Dana olur', () => {
    expect(kategori(h(55, 'D'), ref)).toBe('Buzağı');
    expect(kategori(h(56, 'D'), ref)).toBe('Dana');
    expect(kategori(h(40, 'E', { sutKesildi: addDays(ref, -1) }), ref)).toBe('Dana');
    expect(kategori(h(40, 'E', { sutKesildi: addDays(ref, 3) }), ref)).toBe('Buzağı');
  });
  it('doğum kaydı olmadan sağmal/kuru girilen dişi İnek sayılır; boş günü bilinmez (Sürüm 3.50)', () => {
    expect(kategori(h(1500, 'D', { lakt: 'Sağmal' }), ref)).toBe('İnek');
    expect(kategori(h(1500, 'D', { lakt: 'Kuru' }), ref)).toBe('İnek');
    expect(kategori(h(1500, 'D'), ref)).toBe('Düve');
    const u = uremeBilgi(h(1500, 'D', { lakt: 'Sağmal', ureme: { d: 'bos' } as Hayvan['ureme'] }), ref);
    expect(u?.durum).toBe('Boş'); expect(u?.durum === 'Boş' && u.bosBilinmiyor).toBe(true);
  });
  it('sürüde yavrusu kayıtlı dişi doğum kaydı olmasa da İnek sayılır (Sürüm 4.20)', () => {
    expect(kategori(h(1500, 'D', { yavruVar: true }), ref)).toBe('İnek');
    expect(kategori(h(1500, 'E', { yavruVar: true }), ref)).toBe('Tosun');
  });
});
describe('üreme (Bölüm 15)', () => {
  it('gebe 245. gün: kalan 38, kuruya çıkarma 223. gün', () => {
    const u = uremeBilgi(h(2000, 'D', { sonDogum: addDays(ref, -400), ureme: { d: 'gebe', t: addDays(ref, -245), n: 1 } }), ref);
    expect(u?.durum).toBe('Gebe');
    if (u?.durum === 'Gebe') { expect(u.kalan).toBe(38); expect(u.gun).toBe(245); }
  });
  it('doğumdan 100 gün sonra boş: "Boş • 100 gün" (test 15)', () => {
    const u = uremeBilgi(h(1500, 'D', { sonDogum: addDays(ref, -100), ureme: { d: 'bos', n: 0 } }), ref);
    expect(u?.durum === 'Boş' && u.bos).toBe(100);
  });
  it('tohumlamadan 20 gün sonra tekrar kızgınlık penceresi', () => {
    const u = uremeBilgi(h(1500, 'D', { sonDogum: addDays(ref, -150), ureme: { d: 'tohum', t: addDays(ref, -20), n: 1 } }), ref);
    expect(u?.durum === 'Tohumlandı' && u.tekrar).toBe(true);
  });
});

describe('aynı isim / küpe kontrolü', () => {
  it('Türkçe harf ve büyük-küçük farkı aynı isim sayılır', () => {
    expect(isimAnahtar(' SARIKIZ ')).toBe(isimAnahtar('Sarıkız'));
    expect(isimAnahtar('Sarikiz')).toBe(isimAnahtar('Sarıkız'));
    expect(isimAnahtar('Şimşek')).toBe(isimAnahtar('simsek'));
    expect(isimAnahtar('Duman')).not.toBe(isimAnahtar('Dumanlı'));
  });
  it('küpede boşluk, tire ve harf büyüklüğü farkı aynı küpe sayılır', () => {
    expect(kupeAnahtar('tr34-0001')).toBe(kupeAnahtar('TR34 0001'));
    expect(kupeAnahtar('TR34 0002')).not.toBe(kupeAnahtar('TR34 002'));
  });
});

describe('aramaEslesir (Sürüm 4.40)', () => {
  it('Türkçe harf, boşluk ve büyük/küçük harf farkı yok sayılır', () => {
    expect(aramaEslesir('gozluklu', 'TR34 0004', 'Gözlüklü')).toBe(true);
    expect(aramaEslesir('tr340004', 'TR34 0004', 'Gözlüklü')).toBe(true);
    expect(aramaEslesir('kara gul', 'TR34 0009', 'Karagül')).toBe(true);
    expect(aramaEslesir('SARIKIZ', 'x', 'Sarıkız')).toBe(true);
    expect(aramaEslesir('', 'x')).toBe(true);
    expect(aramaEslesir('papatya', 'TR34 0004', 'Gözlüklü')).toBe(false);
  });
});

describe('süt ilaç beklemesi yalnız sağılan inekte (Sürüm 4.48, dış test raporu 6 H10)', () => {
  const bek = { bekleme: { sut: addDays(ref, 5), ilac: 'Antibiyotik' } } as Partial<Hayvan>;
  it('düve, dana ve kuru inekte "ilaçlı süt" yok; sağmal ve bilgisi girilmemiş inekte var', () => {
    const duve = h(500, 'D', bek), dana = h(200, 'D', bek), kuru = h(1500, 'D', { ...bek, lakt: 'Kuru' });
    const sagmal = h(1500, 'D', { ...bek, lakt: 'Sağmal' }), bilinmiyor = h(1500, 'D', { ...bek, sonDogum: addDays(ref, -100) });
    expect([duve, dana, kuru].map((a) => beklemeAktif(a, ref))).toEqual([false, false, false]);
    expect([sagmal, bilinmiyor].map((a) => beklemeAktif(a, ref))).toEqual([true, true]);
    expect(sagilir(duve, ref)).toBe(false);
    expect(beklemeAktif(h(1500, 'D', { bekleme: { sut: addDays(ref, -1), ilac: 'x' }, lakt: 'Sağmal' }), ref)).toBe(false);
  });
});
