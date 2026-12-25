import { beforeAll, describe, expect, it } from 'vitest';

// Basit localStorage taklidi (node ortamı)
const depo = new Map<string, string>();
beforeAll(() => {
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => depo.get(k) ?? null, setItem: (k: string, v: string) => void depo.set(k, v),
    removeItem: (k: string) => void depo.delete(k), clear: () => depo.clear(), key: () => null, length: 0,
  } as Storage;
});

describe('Kişisel görünüm tercihleri (Sürüm 3.38)', () => {
  it('her kullanıcının seçimi ayrı tutulur; oturum yokken son kullanılan geçerlidir', async () => {
    const { tercihAl, tercihKullanici, tercihYaz } = await import('./tercih');
    tercihKullanici('ali');
    await tercihYaz('skin', 'gece');
    await tercihYaz('gebelikGorunum', 'donem');
    expect(tercihAl('skin')).toBe('gece');

    tercihKullanici('veli');
    await tercihYaz('skin', 'klasik');
    expect(tercihAl('skin')).toBe('klasik');
    expect(tercihAl('gebelikGorunum')).toBe('donem'); // veli hiç seçmedi: cihazdaki son görünümle başlar

    tercihKullanici('ali');
    expect(tercihAl('skin')).toBe('gece'); // veli'nin seçimi ali'yi etkilemez
    expect(tercihAl('gebelikGorunum')).toBe('donem');

    tercihKullanici(null);
    expect(tercihAl('skin')).toBe('klasik'); // giriş ekranı: bu cihazda en son kaydedilen seçim

    // Basit görünüm kişiye özeldir: aynı telefondaki başkasına ve örnek veriye geçmez (Sürüm 5.25)
    tercihKullanici('ali');
    await tercihYaz('mod', 'basit');
    tercihKullanici('ayse');
    expect(tercihAl('mod')).toBeUndefined(); // basit görünüm aynı telefondaki başkasına geçmez
    tercihKullanici('ali');
    expect(tercihAl('mod')).toBe('basit');
    tercihKullanici(null);
    expect(tercihAl('mod')).toBeUndefined();
  });
});
