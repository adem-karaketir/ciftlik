import { describe, expect, it } from 'vitest';
import { rotaYolTarifi, yolTarifi } from './haritaLink';

describe('Google Haritalar bağlantıları', () => {
  it('tek nokta için yol tarifi', () => {
    expect(yolTarifi({ lat: 39.1234567, lng: 32.5 })).toBe('https://www.google.com/maps/dir/?api=1&destination=39.123457,32.5&travelmode=driving');
    expect(yolTarifi(undefined)).toBeUndefined();
    expect(yolTarifi({ lat: 0, lng: 0 })).toBeUndefined();
    expect(yolTarifi({ lat: NaN, lng: 3 })).toBeUndefined();
  });
  it('rota: sıra korunur, son durak varış olur, geçersizler atlanır', () => {
    const r = rotaYolTarifi([{ lat: 1, lng: 2 }, undefined, { lat: 3, lng: 4 }, { lat: 5, lng: 6 }])!;
    expect(r.url).toBe('https://www.google.com/maps/dir/?api=1&destination=5,6&waypoints=1,2%7C3,4&travelmode=driving');
    expect(r).toMatchObject({ durak: 3, kalan: 0 });
    expect(rotaYolTarifi([{ lat: 1, lng: 2 }])!.url).not.toContain('waypoints');
    expect(rotaYolTarifi([undefined])).toBeUndefined();
  });
  it('10 duraktan fazlası kesilir', () => {
    const L = Array.from({ length: 13 }, (_, i) => ({ lat: 38 + i / 100, lng: 32 }));
    const r = rotaYolTarifi(L)!;
    expect(r).toMatchObject({ durak: 10, kalan: 3 });
    expect(r.url.split('%7C')).toHaveLength(9);
    expect(r.url).toContain('destination=38.09,32');
  });
});
