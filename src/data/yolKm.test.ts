import { describe, expect, it } from 'vitest';
import { osrmOku, sureMetni, yolAnahtar } from './yolKm';

describe('karayolu km (OSRM)', () => {
  it('yanıtı okur: km, dakika, [lat,lng] çizgi', () => {
    const v = osrmOku({ code: 'Ok', routes: [{ distance: 12345, duration: 1500, geometry: { coordinates: [[32.5, 39.1], [32.6, 39.2]] } }] })!;
    expect(v.km).toBeCloseTo(12.345);
    expect(v.dk).toBe(25);
    expect(v.cizgi).toEqual([[39.1, 32.5], [39.2, 32.6]]);
  });
  it('hata veya boş yanıtta null', () => {
    expect(osrmOku({ code: 'NoRoute', routes: [] })).toBeNull();
    expect(osrmOku(null)).toBeNull();
    expect(osrmOku({ code: 'Ok', routes: [{ distance: 'x' }] })).toBeNull();
  });
  it('anahtar: boylam,enlem sırası ve 5 basamak', () => {
    expect(yolAnahtar([{ lat: 39.1234567, lng: 32.1 }, { lat: 40, lng: 33 }])).toBe('32.10000,39.12346;33.00000,40.00000');
  });
  it('süre metni', () => {
    expect(sureMetni(0.2)).toBe('1 dk');
    expect(sureMetni(25)).toBe('25 dk');
    expect(sureMetni(60)).toBe('1 sa');
    expect(sureMetni(95)).toBe('1 sa 35 dk');
  });
});
