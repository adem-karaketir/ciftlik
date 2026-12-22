import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { urunEngeli } from '../components/urunler';
import { urunSecildi, urunSecimiYaz } from './urunSecim';
import type { Kooperatif } from '../domain/kooperatif';

const koop = (rol: Kooperatif['rol'], ana?: boolean): Kooperatif => ({ id: 'k', ad: 'K', il: '', ilce: '', rol, ana });
const acik = (k: Kooperatif | null, demo = false) => { const e = urunEngeli(k, demo); return (['farm', 'coop', 'milk'] as const).filter((x) => !e[x]); };
describe('hangi hesap hangi ürüne girer', () => {
  it('çiftçi yalnız Farm; yönetici hepsi; sütçü yalnız Milk; ek yönetici çiftliğe geçmez', () => {
    expect(acik(null)).toEqual(['farm']);
    expect(acik(koop('yonetici', true))).toEqual(['farm', 'coop', 'milk']);
    expect(acik(koop('yonetici', false))).toEqual(['coop', 'milk']);
    expect(acik(koop('personel', false))).toEqual(['milk']);
    expect(acik(null, true)).toEqual(['farm', 'coop', 'milk']);
  });
});
describe('açılışta ürün seçimi', () => {
  beforeEach(() => { const m = new Map<string, string>(); vi.stubGlobal('sessionStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v), removeItem: (k: string) => m.delete(k) }); });
  afterEach(() => vi.unstubAllGlobals());
  it('seçilince hatırlanır, girişte sıfırlanır', () => { expect(urunSecildi()).toBe(false); urunSecimiYaz(true); expect(urunSecildi()).toBe(true); urunSecimiYaz(false); expect(urunSecildi()).toBe(false); });
  it('tarayıcı depoya izin vermezse sorulmaz (ürün ekranına takılıp kalmaz)', () => { vi.stubGlobal('sessionStorage', { getItem: () => { throw new Error('x'); } }); expect(urunSecildi()).toBe(true); });
});
