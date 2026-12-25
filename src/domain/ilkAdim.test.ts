import { describe, expect, it } from 'vitest';
import { ilkAdimlar, ilkSutGunu, type IlkAdimGirdi } from './ilkAdim';
import type { SutGun } from './types';

const T = new Date('2026-12-25T00:00:00');
const gun = { total: 100, sold: 100, calf: 0 } as unknown as SutGun;
const bos: IlkAdimGirdi = { ad: 'Boş Çiftlik', konumVar: true, hayvan: 0, sut: {}, teslimat: 0, besi: false, koop: false };
const biten = (g: Partial<IlkAdimGirdi>) => ilkAdimlar({ ...bos, ...g }, T)?.filter((x) => x.bitti).map((x) => x.kod);

describe('yeni çiftliğin ilk adımları', () => {
  it('boş çiftlikte dört adım, yalnız bilgi bitti', () => {
    expect(ilkAdimlar(bos, T)?.map((x) => x.kod)).toEqual(['bilgi', 'hayvan', 'sut', 'koop']);
    expect(biten({})).toEqual(['bilgi']);
  });
  it('konum veya ad yazılmadıysa bilgi adımı bitmez', () => {
    expect(biten({ konumVar: false })).toEqual([]);
    expect(biten({ ad: 'İşletme' })).toEqual([]);
  });
  it('hepsi bitince kart kalkar', () => {
    expect(ilkAdimlar({ ...bos, hayvan: 3, sut: { '2026-12-25': gun }, koop: true }, T)).toBeNull();
  });
  it('yeni çiftlikte yalnız kooperatif kaldıysa kart durur, 14 gün sonra kalkar', () => {
    expect(biten({ hayvan: 3, sut: { '2026-12-20': gun } })).toEqual(['bilgi', 'hayvan', 'sut']);
    expect(ilkAdimlar({ ...bos, hayvan: 3, sut: { '2026-12-10': gun, '2026-12-24': gun } }, T)).toBeNull();
  });
  it('eskiden beri kullanan çiftliğe konumu eksik diye kart çıkmaz', () => {
    expect(ilkAdimlar({ ...bos, konumVar: false, hayvan: 20, sut: { '2026-01-10': gun } }, T)).toBeNull();
    expect(ilkAdimlar({ ...bos, hayvan: 20, teslimat: 4 }, T)).toBeNull();
  });
  it('besi işletmesinde süt, sorulmayacak durumda kooperatif adımı yok', () => {
    expect(ilkAdimlar({ ...bos, besi: true, koop: null }, T)?.map((x) => x.kod)).toEqual(['bilgi', 'hayvan']);
    expect(ilkAdimlar({ ...bos, besi: true, koop: null, hayvan: 5 }, T)).toBeNull();
  });
  it('ilk süt günü: silinmiş (null) günler sayılmaz', () => {
    expect(ilkSutGunu({ '2026-12-01': null, '2026-12-20': gun, '2026-12-18': gun })).toBe('2026-12-18');
    expect(ilkSutGunu({})).toBeNull();
  });
});
