import { describe, expect, it } from 'vitest';
import { addDays, today } from '../lib/format';
import { uremeTuret } from './ureme';
import { LISTE_NOTU, dogumHatasi, duveSayilir, eksikHayvanlar, gebelikHatasi, laktOnerisi, tamamlaOlaylari, yarimHatasi, yavruDogumu, type TamamlaGirdi } from './tamamla';
import type { Hayvan, UremeOlay } from './types';

const T = today();
const h = (id: string, gun: number, ek: Partial<Hayvan> = {}) => ({ id, kupe: id, isim: '', cins: 'D', dob: addDays(T, -gun), irk: 'Melez', yasam: 'Aktif', isDemo: false, olaylar: [], notlar: LISTE_NOTU, ...ek }) as unknown as Hayvan;
const turet = (a: Hayvan, g: TamamlaGirdi) => uremeTuret(tamamlaOlaylari(g, T).map((o, i): UremeOlay => ({ ...o, id: String(i) })), a.dob, T);

describe('kimlere sorulur', () => {
  it('erkek, buzağı, küçük dişi, elle eklenen, satılmış ve bilgisi olan sorulmaz', () => {
    const L = [h('inek', 1500), h('duve', 500), h('erkek', 1500, { cins: 'E' }), h('buzagi', 30), h('dana', 400), h('elle', 1500, { notlar: undefined }), h('satilan', 1500, { yasam: 'Satıldı' }),
      h('sagmal', 1500, { lakt: 'Sağmal' }), h('olayli', 1500, { olaylar: [{ id: '1', olay: 'dogum', tarih: T }] })];
    expect(eksikHayvanlar(L, T).map((a) => a.id)).toEqual(['inek', 'duve']);
  });
  it('iki yaşından küçük, yavrusu yoksa düve; yavrusu varsa son doğum yavrudan gelir', () => {
    const a = h('a', 700), y = h('y', 60, { anne: 'a' });
    expect(duveSayilir(a, [a], T)).toBe(true);
    expect(duveSayilir(a, [a, y], T)).toBe(false);
    expect(yavruDogumu(a, [a, y])).toEqual(y.dob);
    expect(yavruDogumu(h('b', 1500), [h('y1', 700, { anne: 'b' }), h('y2', 300, { anne: 'b' })])).toEqual(addDays(T, -300));
  });
});

describe('denetimler', () => {
  const a = h('a', 1500);
  it('doğum: ileri tarih ve küçük yaş', () => {
    expect(dogumHatasi(a, { sonDogum: addDays(T, 1) }, T)).toMatch(/İleri/);
    expect(dogumHatasi(a, { sonDogum: addDays(T, -1200) }, T)).toMatch(/yaşta değildi/);
    expect(dogumHatasi(a, { sonDogum: addDays(T, -200) }, T)).toBe('');
  });
  it('gebelik son doğumdan önce başlamış olamaz', () => {
    expect(gebelikHatasi(a, { gebelik: 'gebe', ay: 5, sonDogum: addDays(T, -60) }, T)).toMatch(/son doğumdan önce/);
    expect(gebelikHatasi(a, { gebelik: 'gebe', ay: 3, sonDogum: addDays(T, -200) }, T)).toBe('');
    expect(gebelikHatasi(a, { gebelik: 'gebe', tohum: addDays(T, -310) }, T)).toMatch(/300/);
    expect(gebelikHatasi(h('d', 500), { gebelik: 'gebe', ay: 8 }, T)).toMatch(/yaşta değildi/);
  });
  it('yarım seçim uyarır', () => {
    expect(yarimHatasi({ gebelik: 'gebe' }, T)).toMatch(/Kaç aylık/);
    expect(yarimHatasi({ gebelik: 'tohum' }, T)).toMatch(/Tohumlama tarihini/);
    expect(yarimHatasi({ gebelik: 'bos' }, T)).toBe('');
  });
});

it('sağmal / kuru önerisi', () => {
  expect(laktOnerisi({ sonDogum: addDays(T, -80) }, T)?.lakt).toBe('Sağmal');
  expect(laktOnerisi({ sonDogum: addDays(T, -340) }, T)?.lakt).toBe('Kuru');
  expect(laktOnerisi({ sonDogum: addDays(T, -290), gebelik: 'gebe', ay: 8 }, T)?.lakt).toBe('Kuru');
  expect(laktOnerisi({ gebelik: 'bos' }, T)).toBeNull();
});

describe('yazılan olaylardan doğru durum çıkar', () => {
  const a = h('a', 1500), sonDogum = addDays(T, -200);
  it('gebe (ay)', () => { const r = turet(a, { sonDogum, gebelik: 'gebe', ay: 3 }); expect(r.kayit).toMatchObject({ d: 'gebe', t: addDays(T, -91) }); expect(r.sonDogum).toEqual(sonDogum); });
  it('gebe (bugün tohumlanmış yazılsa da)', () => expect(turet(a, { gebelik: 'gebe', tohum: T }).kayit.d).toBe('gebe'));
  it('tohumlandı', () => expect(turet(a, { sonDogum, gebelik: 'tohum', tohum: addDays(T, -20) }).kayit.d).toBe('tohum'));
  it('boş', () => expect(turet(a, { sonDogum, gebelik: 'bos' }).kayit).toMatchObject({ d: 'bos', n: 0, sorunlu: false }));
});
