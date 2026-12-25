import { describe, expect, it } from 'vitest';
import { havaKisaUyarilar, type Hava } from './hava';

const gun = (x: object = {}) => ({ d: new Date('2026-12-25T00:00:00'), kod: 1, max: 15, min: 5, yagisOlasilik: 0, yagisMm: 0, ...x });
const h = (gunler: object[], x: object = {}) => ({ sicaklik: 10, hissedilen: 9, uv: 1, yagis: 0, nem: 50, kod: 1, ruzgar: 5, ruzgarYon: 0, basinc: 1000, gunduz: true, gunler, ...x }) as unknown as Hava;

describe('küçük hava kartının uyarıları', () => {
  it('uygun havada uyarı yok', () => expect(havaKisaUyarilar(h([gun(), gun(), gun()]))).toEqual([]));
  it('tehlikeli olan önce gelir, yağış iki kez yazılmaz', () => {
    const L = havaKisaUyarilar(h([gun(), gun({ yagisOlasilik: 80, yagisMm: 6 }), gun({ min: -12 })]));
    expect(L).toHaveLength(2);
    expect(L[0]).toMatch(/don bekleniyor \(-12/);
    expect(L[1]).toMatch(/^Yarın yağış bekleniyor/);
  });
  it('öneri eşiğinin altındaki yağış ve şu anki yağmur da söylenir', () => {
    expect(havaKisaUyarilar(h([gun({ yagisOlasilik: 55, yagisMm: 1 }), gun(), gun()]))[0]).toMatch(/^Bugün %55 olasılıkla/);
    expect(havaKisaUyarilar(h([gun(), gun(), gun()], { kod: 61, yagis: 1.2 }))[0]).toMatch(/^Şu an .*1,2 mm/);
  });
});
