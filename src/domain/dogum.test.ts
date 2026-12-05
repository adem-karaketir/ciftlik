import { describe, expect, it } from 'vitest';
import { dogumBabasi, dogumKontrol, dogumNotu, ertelemeBitisi, geciciKupeler, yavruIrki, type DogumGirdi } from './dogum';
import { addDays } from '../lib/format';
import type { Hayvan } from './types';

const T = new Date(2026, 11, 5);
const g = (n: number) => addDays(T, -n);
const H = (id: string, o: Partial<Hayvan> = {}): Hayvan =>
  ({ id, kupe: 'TR34 ' + id, isim: id, cins: 'D', dob: g(2000), irk: 'Holstein', yasam: 'Aktif', saglik: 'Sağlıklı', foto: '', isDemo: false, ...o });
const yavru = (o = {}) => ({ cins: 'D' as const, irk: 'Holstein', canli: true, kaydet: true, isim: '', kupe: '', ...o });

describe('doğum ekranı (Bölüm 15.8)', () => {
  const anne = H('0007', { ureme: { d: 'gebe', t: g(283), n: 1, baba: 'TR34 0020' }, sonDogum: g(400) });
  const boga = H('0020', { cins: 'E', irk: 'Simental', dob: g(1500) });
  it('baba tohumlama kaydından, işletmedeyse hayvana bağlanır; ırk önerisi', () => {
    expect(dogumBabasi(anne, [anne, boga])).toEqual({ id: '0020', ad: '0020', irk: 'Simental' });
    expect(dogumBabasi({ ...anne, ureme: { d: 'gebe', t: g(283), n: 1, baba: 'Mogul' } }, [anne])).toEqual({ ad: 'Mogul' });
    expect(yavruIrki(anne, 'Simental')).toBe('Melez');
    expect(yavruIrki(anne, 'Holstein')).toBe('Holstein');
    expect(yavruIrki(anne)).toBe('Holstein');
  });
  it('geçici küpeler benzersiz', () => {
    const L = [anne, H('x', { kupe: 'GEÇİCİ-0007-1' })];
    expect(geciciKupeler(anne, L, 2)).toEqual(['GEÇİCİ-0007-2', 'GEÇİCİ-0007-3']);
  });
  it('not: zorluk, ikiz özeti', () => {
    expect(dogumNotu({ sonuc: 'dogum', zorluk: 'guc', yavrular: [yavru(), yavru({ cins: 'E', canli: false })], not: 'Veteriner geldi' }))
      .toBe('Güç doğum • İkiz: dişi canlı, erkek ölü • Veteriner geldi');
    expect(dogumNotu({ sonuc: 'anne_oldu', yavrular: [] })).toBe('Anne doğumda öldü');
  });
  it('denetim: ileri tarih, yavru yok, aynı küpe, kayıtlı küpe, kısa aralık', () => {
    const G = (o: Partial<DogumGirdi>): DogumGirdi => ({ sonuc: 'dogum', tarih: T, yavrular: [yavru()], ...o });
    expect(dogumKontrol(anne, G({}), [anne], T)).toBeNull();
    expect(dogumKontrol(anne, G({ tarih: addDays(T, 1) }), [anne], T)).toMatch(/ileri/);
    expect(dogumKontrol(anne, G({ yavrular: [] }), [anne], T)).toMatch(/En az bir/);
    expect(dogumKontrol(anne, G({ sonuc: 'anne_oldu', yavrular: [] }), [anne], T)).toBeNull();
    expect(dogumKontrol(anne, G({ yavrular: [yavru({ kupe: 'TR1' }), yavru({ kupe: 'tr1' })] }), [anne], T)).toMatch(/aynı küpe/);
    expect(dogumKontrol(anne, G({ yavrular: [yavru({ kupe: 'TR34 0020' })] }), [anne, boga], T)).toMatch(/zaten kayıtlı/);
    expect(dogumKontrol({ ...anne, sonDogum: g(100) }, G({}), [anne], T)).toMatch(/son doğumu/);
    expect(dogumKontrol(anne, G({ yavrular: [yavru({ agirlik: 150 })] }), [anne], T)).toMatch(/ağırlığını/);
  });
  it('henüz doğmadı: erteleme süresi dolana kadar; doğum girilince biter', () => {
    const e = { ...anne, olaylar: [{ olay: 'dogum_erteleme' as const, tarih: g(1), sonuc: '2' }] };
    expect(ertelemeBitisi(e, T)?.getTime()).toBe(addDays(T, 1).getTime());
    expect(ertelemeBitisi(e, addDays(T, 1))).toBeUndefined();
    expect(ertelemeBitisi({ ...e, olaylar: [...e.olaylar, { olay: 'dogum' as const, tarih: T }] }, T)).toBeUndefined();
  });
});
