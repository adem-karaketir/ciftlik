import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cihazTuru, hataOzeti, sayfaAdi } from './sorun';

describe('sorun bildirimine eklenen teknik bilgi', () => {
  it('adresten kayıt numarası, kod ve arama metni çıkarılır', () => {
    expect(sayfaAdi('/')).toBe('/');
    expect(sayfaAdi('/hayvanlar/8f3a2c10-0000-4000-8000-000000000001?ad=Ayşe#x')).toBe('/hayvanlar/:id');
    expect(sayfaAdi('/davet/K7M4PX2R')).toBe('/davet/:id');
    expect(sayfaAdi('/kooperatif/kalite/')).toBe('/kooperatif/kalite');
    expect(sayfaAdi('/hayvanlar/ali-kaya')).toBe('/hayvanlar/:id');
    expect(sayfaAdi('/ahmet yılmaz/5551234567')).toBe('/:id/:id');
  });
  it('uygulamadaki her sayfanın adı tanınır (yeni sayfa eklenince listeye yazılmalı)', () => {
    const yollar = ['src/App.tsx', ...readdirSync('src/pages').filter((x) => x.endsWith('.tsx')).map((x) => 'src/pages/' + x)]
      .flatMap((d) => [...readFileSync(d, 'utf8').matchAll(/<Route[^>]*?path="([^"*]+)/g)].map((m) => m[1].replace(/\/$/, '')));
    expect(yollar.length).toBeGreaterThan(30);
    for (const y of yollar) expect(sayfaAdi(y)).toBe('/' + y.replace(/^\//, '').replace(/:\w+/g, ':id'));
  });
  it('cihazın yalnız türü alınır', () => {
    expect(cihazTuru('Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X)', true)).toBe('iPhone, uygulama');
    expect(cihazTuru('Mozilla/5.0 (Linux; Android 16; SM-A546B)', false)).toBe('Android');
    expect(cihazTuru('bilinmeyen', false)).toBe('Diger');
  });
});

describe('kendiliğinden hata kaydı', () => {
  const hata = (ad: string, mesaj: string, stack = '') => Object.assign(new Error(mesaj), { name: ad, stack });
  it('yalnız hata türü, bilinen kalıp ve uygulama dosyasındaki yer kalır', () => {
    expect(hataOzeti(hata('TypeError', "Cannot read properties of undefined (reading 'ad')", 'TypeError: x\n at f (https://app.agrovia.com.tr/assets/index-Ab1_x.js:12:345)')))
      .toEqual({ ad: 'TypeError', mesaj: 'Cannot read properties of undefined', yer: 'index-Ab1_x.js:12:345' });
    expect(hataOzeti(hata('TypeError', 'Ali Kaya', 'at x (https://site/ali-kaya.js:12:4)'))).toEqual({ ad: 'TypeError', mesaj: '', yer: '' });
    const m = 'x\n    at /assets/ali-kaya.js:12:4';
    expect(hataOzeti(hata('Error', m, `Error: ${m}\n    at f (https://app.agrovia.com.tr/assets/index-Ab1.js:1:2)`))?.yer).toBe('index-Ab1.js:1:2');
    expect(hataOzeti(hata('Error', '/assets/ali-kaya.js:12:4', 'Error: /assets/ali-kaya.js:12:4'))?.yer).toBe('');
    expect(hataOzeti(hata('TypeError', 'x', 'f@https://app.agrovia.com.tr/assets/index-Ab1.js:3:4'))?.yer).toBe('index-Ab1.js:3:4');
    expect(hataOzeti(hata('AliKaya', 'x'))?.ad).toBe('Hata');
  });
  it('kişinin kaydı geçebilecek mesajlar hiç gönderilmez', () => {
    expect(hataOzeti(hata('Error', 'Ayşe Yılmaz için 5.000 TL yazılamadı'))).toEqual({ ad: 'Hata', mesaj: '', yer: '' });
    expect(hataOzeti(hata('SyntaxError', 'Unexpected token A, "Ayşe..." is not valid JSON'))?.mesaj).toBe('is not valid JSON');
    expect(hataOzeti({ code: '23505', message: 'duplicate key (eposta)=(a@b.c)' })).toEqual({ ad: 'Hata', mesaj: '', yer: '' });
  });
  it('internet kesintisi, vazgeçilen istek ve eski sürüm dosyası hata sayılmaz', () => {
    for (const m of ['Failed to fetch', 'Load failed', 'Failed to fetch dynamically imported module: x', 'Importing a module script failed.']) expect(hataOzeti(hata('TypeError', m))).toBeNull();
    expect(hataOzeti(hata('AbortError', 'x'))).toBeNull();
    for (const x of [null, undefined, 'metin', 5]) expect(hataOzeti(x)).toBeNull();
  });
});
