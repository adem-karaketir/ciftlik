import { beforeEach, describe, expect, it } from 'vitest';
// Basit localStorage taklidi (node ortamı)
const depo = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => depo.get(k) ?? null, setItem: (k: string, v: string) => { depo.set(k, String(v)); },
  removeItem: (k: string) => { depo.delete(k); }, clear: () => depo.clear(), key: () => null, get length() { return depo.size; },
} as Storage;
import { demoSagimTohumla, demoSagimYaz, oncekiKayit, sagimGetir, sagimHaritasi, simdikiVardiya, toplamaGetir, toplamaKaydet } from './koopSagim';

describe('Sürüm 4.02: süt toplama ve sabah/akşam kaydı', () => {
  beforeEach(() => { localStorage.clear(); });

  it('saat 14ten önce sabah, sonra akşam', () => {
    expect(simdikiVardiya(new Date(2026, 0, 5, 6, 30))).toBe('sabah');
    expect(simdikiVardiya(new Date(2026, 0, 5, 13, 59))).toBe('sabah');
    expect(simdikiVardiya(new Date(2026, 0, 5, 14, 0))).toBe('aksam');
  });

  it('deneme: ilk geçişte örnek günler bölünür, toplam aynı kalır', async () => {
    const sut = [{ uyeId: 'u1', tarih: '2026-01-05', kg: 101 }, { uyeId: 'u2', tarih: '2026-01-05', kg: 50.5 }];
    const L = demoSagimTohumla(sut);
    expect(L.filter((x) => x.uyeId === 'u1').reduce((a, x) => a + x.kg, 0)).toBeCloseTo(101, 5);
    expect(L.find((x) => x.uyeId === 'u1' && x.vardiya === 'sabah')!.kg).toBe(55.6);
    expect((await toplamaGetir('k', true)).toplama).toBe('gunluk');
    await toplamaKaydet('k', 'sabah_aksam', true, sut);
    expect(await toplamaGetir('k', true)).toEqual({ toplama: 'sabah_aksam', secildi: true, ek: true });
    expect((await sagimGetir('k', '2026-01-01', true)).length).toBe(4);
    // ikinci geçişte (veri varken) üzerine yazılmaz
    demoSagimYaz('2026-01-06', 'sabah', [{ uyeId: 'u1', kg: 40 }]);
    await toplamaKaydet('k', 'gunluk', true); await toplamaKaydet('k', 'sabah_aksam', true, sut);
    expect((await sagimGetir('k', '2026-01-06', true)).length).toBe(1);
  });

  it('deneme: sağım yazılınca günün toplamı döner, 0 silinir', () => {
    expect(demoSagimYaz('2026-01-06', 'sabah', [{ uyeId: 'u1', kg: 60 }]).get('u1')).toBe(60);
    expect(demoSagimYaz('2026-01-06', 'aksam', [{ uyeId: 'u1', kg: 45.5 }]).get('u1')).toBe(105.5);
    expect(demoSagimYaz('2026-01-06', 'sabah', [{ uyeId: 'u1', kg: 62 }]).get('u1')).toBe(107.5);
    expect(demoSagimYaz('2026-01-06', 'aksam', [{ uyeId: 'u1', kg: 0 }]).get('u1')).toBe(62);
    expect(demoSagimYaz('2026-01-06', 'sabah', [{ uyeId: 'u1', kg: 0 }]).get('u1')).toBe(0);
  });

  it('sağım haritası ve iki günde bir için önceki toplama', () => {
    const m = sagimHaritasi([{ uyeId: 'u1', tarih: '2026-01-06', vardiya: 'sabah', kg: 60 }, { uyeId: 'u1', tarih: '2026-01-06', vardiya: 'aksam', kg: 40 }]);
    expect(m.get('u1|2026-01-06')).toEqual({ sabah: 60, aksam: 40 });
    const sut = [{ uyeId: 'u1', tarih: '2026-01-02', kg: 180 }, { uyeId: 'u1', tarih: '2026-01-04', kg: 190 }, { uyeId: 'u2', tarih: '2025-12-20', kg: 90 }, { uyeId: 'u1', tarih: '2026-01-06', kg: 200 }];
    const o = oncekiKayit(sut, '2026-01-06');
    expect(o.get('u1')).toEqual({ tarih: '2026-01-04', kg: 190 });
    expect(o.has('u2')).toBe(false); // 7 günden eski
  });
});
