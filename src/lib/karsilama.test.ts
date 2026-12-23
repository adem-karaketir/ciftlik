import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mapDepo } from '../data/sahteDepo';
import { bekleyenDavet, davetBeklet, davetUnut, DAVET_BEKLE_MS, karsilamaGoruldu, karsilamaIsaretle } from './karsilama';

beforeEach(() => { vi.stubGlobal('localStorage', mapDepo(new Map())); });
describe('karşılama ve bekleyen üretici kodu', () => {
  it('karşılama bu cihazda bir kez gösterilir', () => { expect(karsilamaGoruldu()).toBe(false); karsilamaIsaretle(); expect(karsilamaGoruldu()).toBe(true); });
  it('kod bir gün bekler, sonra ve çıkışta silinir', () => {
    davetBeklet('K7M-4PX', 1000); expect(bekleyenDavet(1000 + DAVET_BEKLE_MS)).toBe('K7M-4PX'); expect(bekleyenDavet(1001 + DAVET_BEKLE_MS)).toBeNull();
    davetBeklet('K7M-4PX'); davetUnut(); expect(bekleyenDavet()).toBeNull();
  });
  it('sütçü kodu ya da bozuk kayıt bekleyen kod sayılmaz', () => {
    davetBeklet('K7M4-PXRT'); expect(bekleyenDavet()).toBeNull();
    for (const v of ['x', '{"kod":5,"t":1}', '{"kod":"K7M-4PX"}', `{"kod":"K7M-4PX","t":${Date.now() + 1e9}}`]) { localStorage.setItem('agrovia_davet_kodu', v); expect(bekleyenDavet()).toBeNull(); }
  });
});
