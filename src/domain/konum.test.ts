import { describe, expect, it } from 'vitest';
import { araGonder, demoKonumlar, demoUyeNoktalari, konumOzet, mesafeM, mesafeMetni, mesaiHatasi, mesaiMetni, mesaide, trSaat, uzakIsaretle, VARSAYILAN_MESAI, type KonumNokta } from './konum';

describe('mesai', () => {
  it('Türkiye saatiyle hesaplanır; başlangıç dahil, bitiş hariç', () => {
    // 2026-12-14 Pazartesi
    expect(trSaat(new Date('2026-12-14T03:00:00Z'))).toEqual({ gun: 1, dk: 360 });
    expect(mesaide(VARSAYILAN_MESAI, new Date('2026-12-14T03:00:00Z'))).toBe(true); // 06:00
    expect(mesaide(VARSAYILAN_MESAI, new Date('2026-12-14T02:59:00Z'))).toBe(false);
    expect(mesaide(VARSAYILAN_MESAI, new Date('2026-12-14T14:59:00Z'))).toBe(true); // 17:59
    expect(mesaide(VARSAYILAN_MESAI, new Date('2026-12-14T17:00:00Z'))).toBe(false); // 20:00
    expect(mesaide(VARSAYILAN_MESAI, new Date('2026-12-13T08:00:00Z'))).toBe(true); // Pazar (süt her gün toplanır)
    expect(mesaide({ gunler: [1, 2, 3, 4, 5, 6], bas: '06:00', bit: '18:00' }, new Date('2026-12-13T08:00:00Z'))).toBe(false); // Pazar mesai dışı
    expect(mesaide(null, new Date('2026-12-14T08:00:00Z'))).toBe(false);
  });
  it('metin ve denetim', () => {
    expect(mesaiMetni(VARSAYILAN_MESAI)).toBe('Her gün, 06:00–20:00');
    expect(mesaiMetni({ gunler: [1, 2, 3, 4, 5, 6], bas: '06:00', bit: '18:00' })).toBe('Pazartesi–Cumartesi, 06:00–18:00');
    expect(mesaiMetni({ gunler: [5, 1, 3], bas: '07:00', bit: '17:00' }, true)).toBe('Pzt, Çar, Cum • 07:00–17:00');
    expect(mesaiMetni({ gunler: [1, 2, 4, 5, 6], bas: '07:00', bit: '17:00' }, true)).toBe('Pzt, Sal, Per–Cmt • 07:00–17:00');
    expect(mesaiMetni({ gunler: [1, 2, 3, 4, 5, 6, 7], bas: '05:30', bit: '20:00' })).toBe('Her gün, 05:30–20:00');
    expect(mesaiHatasi({ gunler: [], bas: '06:00', bit: '18:00' })).toMatch(/gün/);
    expect(mesaiHatasi({ gunler: [1], bas: '18:00', bit: '06:00' })).toMatch(/sonra/);
    expect(mesaiHatasi(VARSAYILAN_MESAI)).toBeNull();
  });
});

describe('konum gönderimi', () => {
  it('ilk nokta; 3 dk sonra 30 m yer değiştirdiyse; 10 dk geçtiyse', () => {
    const a = { lat: 37.5, lng: 34.0, zaman: 0 };
    expect(araGonder(null, a, 0)).toBe(true);
    expect(araGonder(a, { lat: 37.501, lng: 34.0 }, 50_000)).toBe(false); // dakikadan önce
    expect(araGonder(a, { lat: 37.501, lng: 34.0 }, 200_000)).toBe(true); // ~111 m
    expect(araGonder(a, { lat: 37.5001, lng: 34.0 }, 200_000)).toBe(false); // ~11 m
    expect(araGonder(a, { lat: 37.5001, lng: 34.0 }, 600_000)).toBe(true);
    expect(Math.round(mesafeM({ lat: 37.5, lng: 34 }, { lat: 37.6, lng: 34 }))).toBe(11119);
  });
});

describe('deneme güzergâhı ve özet', () => {
  it('mesai başından şimdiye kadar nokta üretir; mesai günü değilse boş', () => {
    const gun = new Date(2026, 11, 14), simdi = new Date(2026, 11, 14, 9, 0);
    const N = demoKonumlar(VARSAYILAN_MESAI, gun, simdi);
    expect(N.length).toBeGreaterThan(20);
    expect(N.every((n) => n.zaman.getHours() >= 6 && n.zaman <= simdi)).toBe(true);
    expect(N.some((n) => n.kaynak === 'kayit' && n.uye)).toBe(true);
    expect(demoKonumlar({ ...VARSAYILAN_MESAI, gunler: [1, 2, 3, 4, 5, 6] }, new Date(2026, 11, 13), new Date(2026, 11, 13, 12))).toEqual([]);
    expect(demoKonumlar(VARSAYILAN_MESAI, gun, new Date(2026, 11, 14, 5))).toEqual([]);
    const o = konumOzet(N, 'c1');
    expect(o.adet).toBe(N.filter((n) => n.calisanId === 'c1').length);
    expect(o.km).toBeGreaterThan(1);
    expect(o.son!.zaman.getTime()).toBeGreaterThanOrEqual(o.ilk!.zaman.getTime());
  });
});

describe('toplama noktası ve uzak kayıt (3.98)', () => {
  const n = (lat: number, dogruluk: number, uyeId = 'u1', kaynak: 'ara' | 'kayit' = 'kayit'): KonumNokta => ({ calisanId: 'c1', zaman: new Date(), lat, lng: 34, dogruluk, kaynak, uyeId });
  it('onaylı noktaya sınırdan uzak süt kaydı işaretlenir; doğruluk payı düşülür; öneri ve ara nokta işaretlenmez', () => {
    const uyeler = [{ id: 'u1', ad: '1 – A', lat: 37.5, lng: 34, onay: true }, { id: 'u2', ad: '2 – B', lat: 37.5, lng: 34, onay: false }];
    const L = uzakIsaretle([n(37.5081, 10), n(37.5117, 10), n(37.5117, 400), n(37.52, 10, 'u2'), n(37.52, 10, 'u1', 'ara'), n(37.52, 10, 'u9')], uyeler);
    expect(L.map((x) => x.uzak)).toEqual([false, true, false, false, false, false]);
    expect(L[1].mesafeM).toBeGreaterThan(1290);
    expect(L[3].mesafeM).toBeGreaterThan(2200); // öneride mesafe yazılır, işaret konmaz
    expect(L[4].mesafeM).toBeUndefined();
    expect(uzakIsaretle([n(37.5081, 10)], uyeler, 500)[0].uzak).toBe(true);
  });
  it('mesafe metni', () => {
    expect(mesafeMetni(904)).toBe('900 m');
    expect(mesafeMetni(1000)).toBe('1 km');
    expect(mesafeMetni(1640)).toBe('1,6 km');
  });
  it('deneme: her üyenin sütü bir kez kaydedilir, durağın yanında onaylı nokta; 108 uzak kayıt, 109 öneri', () => {
    const gun = new Date(2026, 11, 14), simdi = new Date(2026, 11, 14, 17, 0);
    const uyeler = demoUyeNoktalari(VARSAYILAN_MESAI);
    const N = uzakIsaretle(demoKonumlar(VARSAYILAN_MESAI, gun, simdi), uyeler);
    const K = N.filter((x) => x.kaynak === 'kayit');
    expect(K.map((x) => x.uyeId).sort()).toEqual(['u1', 'u2', 'u3', 'u4', 'u6', 'u8', 'u9']);
    expect(K.filter((x) => x.uzak).map((x) => x.uye)).toEqual(['108 – İbrahim Koç']);
    expect(K.find((x) => x.uyeId === 'u1')!.mesafeM).toBeLessThan(60);
    expect(uyeler.filter((u) => !u.onay).map((u) => u.id)).toEqual(['u9']);
    expect(konumOzet(N, 'c1').uzak).toBe(1);
  });
});
