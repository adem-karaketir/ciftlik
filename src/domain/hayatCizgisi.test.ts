import { describe, expect, it } from 'vitest';
import { durumCumlesi, hayatCizgisi } from './hayatCizgisi';
import { bugunOnde, VARSAYILAN } from './panelDuzen';
import type { Hayvan } from './types';

const T = new Date(2026, 11, 25), g = (y: number, a: number, d: number) => new Date(y, a - 1, d);
const inek = (x: Partial<Hayvan> = {}): Hayvan => ({ id: 'a', kupe: 'TR34 0001', isim: 'Sarıkız', cins: 'D', dob: g(2021, 1, 10), irk: 'Simental', yasam: 'Aktif', saglik: 'Sağlıklı', foto: '', isDemo: true, sonDogum: g(2025, 12, 1), ...x });

describe('Hayvanın hayatı', () => {
  it('beklenen işler üstte, sonra yeniden eskiye; başka hayvanın aşısı girmez', () => {
    const L = hayatCizgisi(inek({ lakt: 'Kuru', ureme: { d: 'gebe', t: g(2026, 4, 24), n: 1 }, tedaviler: [{ id: '1', ilac: 'Penisilin', baslangic: g(2026, 9, 1) }] }),
      [{ id: 'x', hayvanId: 'a', ad: 'Şap', tarih: g(2026, 6, 1) }, { id: 'y', hayvanId: 'b', ad: 'Brusella', tarih: g(2026, 6, 2) }], T);
    expect(L.map((x) => x.baslik)).toEqual(['Tahmini doğum', 'Penisilin', 'Şap', 'Tohumlama', 'Doğum', 'Doğdu']);
    expect(L[0]).toMatchObject({ gelecek: true, alt: '38 gün kaldı' });
  });
  it('kayıtlı olay varsa özetten ikinci kez yazılmaz', () => {
    const L = hayatCizgisi(inek({ ureme: { d: 'tohum', t: g(2026, 12, 1), n: 1 }, olaylar: [{ olay: 'tohumlama', tarih: g(2026, 12, 1), boga: 'Mogul' }, { olay: 'dogum', tarih: g(2025, 12, 1) }] }), [], T);
    expect(L.filter((x) => x.baslik === 'Tohumlama')).toHaveLength(1);
    expect(L.filter((x) => x.baslik === 'Doğum')).toHaveLength(1);
    expect(L[0].baslik).toBe('Gebelik kontrolü');
  });
  it('günü geçmiş beklenen iş kaybolmaz; arşivdeki hayvanda beklenen iş yoktur', () => {
    expect(hayatCizgisi(inek({ ureme: { d: 'tohum', t: g(2026, 11, 1), n: 1 } }), [], T)[0]).toMatchObject({ baslik: 'Gebelik kontrolü', gelecek: true, alt: '14 gün geçti' });
    const s = hayatCizgisi(inek({ yasam: 'Satıldı', cikis: { tarih: g(2026, 12, 1) }, ureme: { d: 'gebe', t: g(2026, 4, 24), n: 1 } }), [], T);
    expect(s.some((x) => x.gelecek)).toBe(false); expect(s[0].baslik).toBe('Satıldı');
  });
});

describe('Durum cümlesi', () => {
  it.each<[Partial<Hayvan>, string]>([
    [{ lakt: 'Kuru', ureme: { d: 'gebe', t: g(2026, 4, 24), n: 1 } }, 'Gebe ve kuruda. Doğuma 38 gün kaldı.'],
    [{ lakt: 'Sağmal', ureme: { d: 'gebe', t: g(2026, 1, 1), n: 1 } }, 'Gebe. Doğum günü geldi.'],
    [{ ureme: { d: 'tohum', t: g(2026, 12, 15), n: 1 } }, 'Tohumlandı. Gebelik kontrolüne 30 gün var.'],
    [{ ureme: { d: 'bos', n: 3, sorunlu: true } }, 'Gebe kalmıyor. Veterinere gösterin.'],
    [{ yasam: 'Satıldı' }, 'Satıldı.'],
    [{ dob: g(2026, 11, 20), sonDogum: undefined, ureme: undefined }, 'Süt içiyor.'],
  ])('%#', (x, c) => expect(durumCumlesi(inek(x), T)).toBe(c));
  it('ilaçlı inekte önce sütün tanka katılmayacağı yazar', () => {
    expect(durumCumlesi(inek({ lakt: 'Sağmal', ureme: { d: 'bos', n: 0 }, bekleme: { sut: g(2026, 12, 27), ilac: 'x' } }), T)).toMatch(/^İlaçlı, sütü tanka katılmaz \(2 gün daha\)\. /);
  });
});

it('Kehribar hazır düzeni: iş önce, kart kaybolmaz', () => {
  for (const t of ['tel', 'masa', 'pano'] as const) {
    const d = bugunOnde(t);
    expect(d.kolonlar[0].slice(0, 2)).toEqual(['bugun', 'karsilama']);
    expect(d.kolonlar.flat().sort()).toEqual(VARSAYILAN[t].kolonlar.flat().sort());
  }
  expect(VARSAYILAN.tel.kolonlar[0][0]).toBe('karsilama');
});
