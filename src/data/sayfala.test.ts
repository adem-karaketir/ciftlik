import { describe, expect, it } from 'vitest';
import { hepsiniAl } from './sayfala';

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
