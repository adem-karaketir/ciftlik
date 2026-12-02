import { describe, expect, it } from 'vitest';
import { kategori, uremeBilgi } from './hayvan';
import type { Hayvan } from './types';
import { addDays } from '../lib/format';

const ref = new Date(2026, 11, 2);
const h = (gun: number, cins: 'D' | 'E', ek: Partial<Hayvan> = {}): Hayvan =>
  ({ id: '1', kupe: 'T', isim: 'T', cins, dob: addDays(ref, -gun), irk: 'Holstein', yasam: 'Aktif', saglik: 'Sağlıklı', foto: '', isDemo: true, ...ek });

describe('kategori (Bölüm 7.2, test 6)', () => {
  it('5 ay buzağı, 8 ay dana, 14 ay düve/tosun', () => {
    expect(kategori(h(152, 'D'), ref)).toBe('Buzağı');
    expect(kategori(h(243, 'E'), ref)).toBe('Dana');
    expect(kategori(h(426, 'D'), ref)).toBe('Düve');
    expect(kategori(h(426, 'E'), ref)).toBe('Tosun');
    expect(kategori(h(900, 'D', { sonDogum: addDays(ref, -50) }), ref)).toBe('İnek');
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
