import { describe, expect, it } from 'vitest';
import { uremeTuret } from './ureme';
import { addDays } from '../lib/format';
import type { UremeOlay } from './types';

const ref = new Date(2026, 11, 2);
const g = (n: number) => addDays(ref, -n);
const dob = g(2000);
const O = (olay: UremeOlay['olay'], gun: number, sonuc?: string): UremeOlay => ({ olay, tarih: g(gun), sonuc });

describe('üreme durumunun olaylardan türetilmesi (Bölüm 15.2)', () => {
  it('tohumlama + olumlu kontrol → gebe, tohumlama tarihi esas', () => {
    const r = uremeTuret([O('dogum', 400), O('tohumlama', 245), O('gebelik_kontrol', 205, 'gebe')], dob, ref);
    expect(r.kayit.d).toBe('gebe');
    if (r.kayit.d === 'gebe') expect(r.kayit.t.getTime()).toBe(g(245).getTime());
    expect(r.sonDogum?.getTime()).toBe(g(400).getTime());
  });
  it('yalnız tohumlama → tohumlandı; sonra kızgınlık → boş (test 13)', () => {
    expect(uremeTuret([O('dogum', 150), O('tohumlama', 12)], dob, ref).kayit.d).toBe('tohum');
    expect(uremeTuret([O('dogum', 150), O('tohumlama', 25), O('kizginlik', 5)], dob, ref).kayit.d).toBe('bos');
  });
  it('gebe değil sonucu → boş (test 17)', () => {
    expect(uremeTuret([O('dogum', 150), O('tohumlama', 45), O('gebelik_kontrol', 5, 'gebe_degil')], dob, ref).kayit.d).toBe('bos');
  });
  it('doğumdan 48 gün sonra dinlenmede, 87 gün sonra boş', () => {
    expect(uremeTuret([O('dogum', 48)], dob, ref).kayit.d).toBe('dinlen');
    expect(uremeTuret([O('dogum', 87)], dob, ref).kayit.d).toBe('bos');
  });
  it('genç düve: doğum yok, yaş tohumlama yaşının altında', () => {
    expect(uremeTuret([], g(400), ref).kayit.d).toBe('genc');
  });
  it('3 tutmayan tohumlama → sorunlu; veteriner muayenesi rozeti kaldırır (test 14)', () => {
    const o = [O('dogum', 200), O('tohumlama', 93, 'tutmadi'), O('tohumlama', 72, 'tutmadi'), O('tohumlama', 51, 'tutmadi'), O('kizginlik', 9)];
    const r = uremeTuret(o, dob, ref);
    expect(r.kayit.d === 'bos' && r.kayit.sorunlu).toBe(true);
    const r2 = uremeTuret([...o, O('veteriner_muayene', 3)], dob, ref);
    expect(r2.kayit.d === 'bos' && r2.kayit.sorunlu).toBe(false);
  });
  it('yeni doğum dönemi sıfırlar: eski tohumlamalar sayılmaz', () => {
    const r = uremeTuret([O('tohumlama', 500), O('gebelik_kontrol', 460, 'gebe'), O('dogum', 100), O('tohumlama', 10)], dob, ref);
    expect(r.kayit.d === 'tohum' && r.kayit.n).toBe(1);
  });
});
