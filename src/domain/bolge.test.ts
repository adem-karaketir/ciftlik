import { describe, expect, it } from 'vitest';
import { fiyatBolgesi, ilBolgesi } from './bolge';
import { ILLER } from '../lib/hava';

describe('il → UKON bölgesi', () => {
  it('81 ilin hepsinin bölgesi var', () => {
    expect(ILLER.length).toBe(81);
    expect(ILLER.filter((il) => !ilBolgesi(il))).toEqual([]);
  });
  it('örnekler', () => {
    expect(ilBolgesi('Nevşehir')).toBe('İç Anadolu Bölgesi');
    expect(ilBolgesi('izmir')).toBe('Ege Bölgesi');
    expect(ilBolgesi('Şanlıurfa')).toBe('Güneydoğu Anadolu Bölgesi');
    expect(fiyatBolgesi({ ulke: 'Türkiye', il: 'Trabzon' })).toEqual({ bolge: 'Karadeniz Bölgesi', konumdan: true });
    expect(fiyatBolgesi(undefined)).toEqual({ bolge: 'İç Anadolu Bölgesi', konumdan: false });
  });
});
