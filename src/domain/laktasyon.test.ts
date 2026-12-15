import { describe, expect, it } from 'vitest';
import { laktasyonListesi } from './laktasyon';
import { addDays } from '../lib/format';
import type { Hayvan } from './types';

const T = new Date(2026, 11, 15);
const H = (o: Partial<Hayvan>): Hayvan => ({ id: o.id ?? 'x', kupe: 'TR500000000001', isim: '', cins: 'D', dob: addDays(T, -1500), irk: 'Simental', yasam: 'Aktif', foto: '', isDemo: false, ...o } as Hayvan);

describe('Sürüm 4.25: Sağmal / Kuru önerisi', () => {
  it('doğumuna 60 günden az kalan sağmal gebe kuruya çıkarılmalı', () => {
    const L = laktasyonListesi([H({ id: 'a', lakt: 'Sağmal', sonDogum: addDays(T, -300), ureme: { d: 'gebe', t: addDays(T, -230), n: 1 } })], T);
    expect(L[0]).toMatchObject({ grup: 'kuruyaCik', oneri: 'Kuru' });
  });
  it('bilgisi eksik inek: yeni doğurmuşsa Sağmal, eskiyse Kuru', () => {
    const L = laktasyonListesi([H({ id: 'y', sonDogum: addDays(T, -180) }), H({ id: 'e', sonDogum: addDays(T, -450) })], T);
    expect(L.find((x) => x.a.id === 'y')).toMatchObject({ grup: 'eksik', oneri: 'Sağmal' });
    expect(L.find((x) => x.a.id === 'e')).toMatchObject({ grup: 'eksik', oneri: 'Kuru' });
  });
  it('düve ve erkek listede yok; sağmal ve kuru diğerlerinde', () => {
    const L = laktasyonListesi([H({ id: 'd', dob: addDays(T, -500) }), H({ id: 'm', cins: 'E' }), H({ id: 's', lakt: 'Sağmal', sonDogum: addDays(T, -100) })], T);
    expect(L.map((x) => x.a.id)).toEqual(['s']);
    expect(L[0].grup).toBe('diger');
  });
});
