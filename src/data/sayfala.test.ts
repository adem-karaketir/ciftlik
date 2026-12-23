import { describe, expect, it } from 'vitest';
import { hepsiniAl, SAGIM_TAVANI } from './sayfala';

describe('hepsiniAl – 1000 satır sınırını sayfalarla aşar', () => {
  const tablo = Array.from({ length: 2500 }, (_, i) => i);
  const sorgu = (bas: number, son: number) => Promise.resolve({ data: tablo.slice(bas, Math.min(son + 1, bas + 1000)), error: null });
  it('bütün satırları getirir', async () => { const r = await hepsiniAl(sorgu); expect(r.data).toHaveLength(2500); expect(r.data![2499]).toBe(2499); });
  it('üst sınıra uyar', async () => expect((await hepsiniAl(sorgu, 1500)).data).toHaveLength(1500));
  it('hata dönerse veriyi boş bırakır', async () => {
    const r = await hepsiniAl((b) => Promise.resolve(b === 0 ? { data: tablo.slice(0, 1000), error: null } : { data: null, error: { message: 'x' } }));
    expect(r.data).toBeNull(); expect(r.error).toEqual({ message: 'x' });
  });
  it('tam 1000 satırda bir boş sayfa daha sorar ve durur', async () => { const r = await hepsiniAl((b) => Promise.resolve({ data: b === 0 ? tablo.slice(0, 1000) : [], error: null })); expect(r.data).toHaveLength(1000); });
});

it('80 sağmalın 121 günlük üç sağımını eksiksiz okur, daha büyük sürüde sınırı bildirir', async () => {
  const oku = (n: number) => {
    const kayitlar = Array.from({ length: n }, (_, i) => i);
    return hepsiniAl((a, b) => Promise.resolve({ data: kayitlar.slice(a, b + 1), error: null }), SAGIM_TAVANI);
  };
  const sonuc = await oku(80 * 121 * 3);
  expect(sonuc.data).toHaveLength(29_040);
  expect(sonuc.data?.[29_039]).toBe(29_039);
  expect(sonuc.tavan).toBe(false);
  expect((await oku(SAGIM_TAVANI + 1)).tavan).toBe(true);
});
