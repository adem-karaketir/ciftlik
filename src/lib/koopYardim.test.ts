import { describe, expect, it } from 'vitest';
import { KOOP_REHBER, KOOP_YARDIM } from './koopYardim';

describe('kooperatif rehberi', () => {
  it('adım kimlikleri benzersiz, her adımın işaretçisi var', () => {
    expect(new Set(KOOP_REHBER.map((a) => a.id)).size).toBe(KOOP_REHBER.length);
    for (const a of KOOP_REHBER) expect(a.goster?.length).toBeGreaterThan(0);
  });
  it('üye ve süt adımları sayım artınca "yapıldı" olur', () => {
    const b = { uye: 3, sut: 10 };
    const uye = KOOP_REHBER.find((a) => a.id === 'uye')!.kontrol!;
    const excel = KOOP_REHBER.find((a) => a.id === 'excel')!.kontrol!;
    const sut = KOOP_REHBER.find((a) => a.id === 'sut')!.kontrol!;
    expect(uye(b, b)).toBe(false);
    expect(uye({ uye: 4, sut: 10 }, b)).toBe(true);
    expect(excel({ uye: 4, sut: 10 }, b)).toBe(false);
    expect(excel({ uye: 5, sut: 10 }, b)).toBe(true);
    expect(sut({ uye: 3, sut: 11 }, b)).toBe(true);
  });
  it('yardım soruları dolu', () => {
    expect(KOOP_YARDIM.length).toBeGreaterThan(4);
    expect(new Set(KOOP_YARDIM.map((s) => s.id)).size).toBe(KOOP_YARDIM.length);
    for (const s of KOOP_YARDIM) expect(s.adimlar.length).toBeGreaterThan(0);
  });
});
