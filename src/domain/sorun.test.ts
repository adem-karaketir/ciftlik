import { describe, expect, it } from 'vitest';
import { cihazTuru, hataOzeti, sayfaAdi } from './sorun';

describe('sorun bildirimine eklenen teknik bilgi', () => {
  it('adresten kayıt numarası, kod ve arama metni çıkarılır', () => {
    expect(sayfaAdi('/')).toBe('/');
    expect(sayfaAdi('/hayvanlar/8f3a2c10-0000-4000-8000-000000000001?ad=Ayşe#x')).toBe('/hayvanlar/:id');
    expect(sayfaAdi('/davet/K7M4PX2R')).toBe('/davet/:id');
    expect(sayfaAdi('/kooperatif/sut-alimi/')).toBe('/kooperatif/sut-alimi');
    expect(sayfaAdi('/ahmet yılmaz/5551234567')).toBe('/:id/:id');
  });
  it('cihazın yalnız türü alınır', () => {
    expect(cihazTuru('Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X)', true)).toBe('iPhone, uygulama');
    expect(cihazTuru('Mozilla/5.0 (Linux; Android 16; SM-A546B)', false)).toBe('Android');
    expect(cihazTuru('bilinmeyen', false)).toBe('Diger');
  });
});

describe('kendiliğinden hata kaydı', () => {
  const hata = (ad: string, mesaj: string, stack = '') => Object.assign(new Error(mesaj), { name: ad, stack });
  it('tarayıcı hatasında kod adı ve dosya yeri kalır, sayılar ve tırnaklı metin çıkar', () => {
    expect(hataOzeti(hata('TypeError', "Cannot read properties of undefined (reading 'ad')", 'TypeError: x\n at f (https://app.agrovia.com.tr/assets/index-Ab1_x.js:12:345)')))
      .toEqual({ ad: 'TypeError', mesaj: "Cannot read properties of undefined (reading 'ad')", yer: 'index-Ab1_x.js:12:345' });
    expect(hataOzeti(hata('RangeError', 'Invalid value "Ayşe Yılmaz" 5000'))?.mesaj).toBe('Invalid value # #');
  });
  it('kişinin kaydı geçebilecek mesajlar hiç gönderilmez', () => {
    expect(hataOzeti(hata('Error', 'Ayşe Yılmaz için 5.000 TL yazılamadı'))).toEqual({ ad: 'Error', mesaj: '', yer: '' });
    expect(hataOzeti(hata('SyntaxError', 'Unexpected token A, "Ayşe..." is not valid JSON'))?.mesaj).toBe('');
    expect(hataOzeti({ code: '23505', message: 'duplicate key (eposta)=(a@b.c)' })).toEqual({ ad: 'Hata', mesaj: '', yer: '' });
  });
  it('internet kesintisi, vazgeçilen istek ve eski sürüm dosyası hata sayılmaz', () => {
    for (const m of ['Failed to fetch', 'Load failed', 'Failed to fetch dynamically imported module: x', 'Importing a module script failed.']) expect(hataOzeti(hata('TypeError', m))).toBeNull();
    expect(hataOzeti(hata('AbortError', 'x'))).toBeNull();
    for (const x of [null, undefined, 'metin', 5]) expect(hataOzeti(x)).toBeNull();
  });
});
