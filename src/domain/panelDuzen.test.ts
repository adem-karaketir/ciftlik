import { describe, expect, it } from 'vitest';
import { KARTLAR, VARSAYILAN, duzenNormal, gizleAc, kartEkle, kartKaldir, kaydir, tasi } from './panelDuzen';

describe('panel düzeni', () => {
  it('kayıt yoksa varsayılan; bozuk/eksik kayıt onarılır (her kart tam bir kez)', () => {
    expect(duzenNormal('pano', null)).toEqual(VARSAYILAN.pano);
    const d = duzenNormal('masa', { kolonlar: [['hava', 'hava', 'yok'], ['sut']], gizli: ['inek', 'inek', 'x'] });
    expect(d.kolonlar).toHaveLength(3);
    expect(d.kolonlar.flat().sort()).toEqual([...KARTLAR].sort());
    expect(d.kolonlar[0][0]).toBe('hava');
    expect(d.gizli).toEqual(['inek']);
    // telefon tek sütun: fazla sütundaki kartlar kaybolmaz
    expect(duzenNormal('tel', { kolonlar: [['isler'], ['hava']], gizli: [] }).kolonlar[0].slice(0, 2)).toEqual(['isler', 'hava']);
  });
  it('yukarı/aşağı taşıma; uçta yerinde kalır; görünmeyen kartın üzerinden atlar', () => {
    const d = VARSAYILAN.tel;
    expect(kaydir(d, 'bugun', -1).kolonlar[0].slice(0, 2)).toEqual(['bugun', 'karsilama']);
    expect(kaydir(d, 'karsilama', -1)).toBe(d);
    const k = kaydir(d, 'sut', 1, (x) => x === 'karne').kolonlar[0];
    expect(k.slice(k.indexOf('karne') - 1, k.indexOf('karne') + 3)).toEqual(['dagilim', 'karne', 'sut', 'inek']);
  });
  it('sonradan eklenen kart (bugun) eski kayıtta karşılamanın altına girer; kart ekle / kaldır (Sürüm 3.71)', () => {
    const eski = { kolonlar: [['karsilama', 'hava', 'hizli', 'isler', 'rakamlar', 'sut', 'karne', 'dagilim', 'inek']], gizli: [] };
    const d = duzenNormal('tel', eski);
    expect(d.kolonlar[0].slice(0, 3)).toEqual(['karsilama', 'bugun', 'hava']);
    expect(d.gizli).toEqual([]);
    const m = duzenNormal('masa', { kolonlar: [['hava'], ['karsilama'], []], gizli: [] });
    expect(m.kolonlar[0]).toContain('bugun');
    const g = kartKaldir(VARSAYILAN.tel, 'hava');
    expect(g.gizli).toContain('hava');
    const e = kartEkle(g, 'hizli');
    expect(e.gizli).not.toContain('hizli');
    expect(e.kolonlar[0].slice(0, 2)).toEqual(['karsilama', 'hizli']);
    expect(e.kolonlar[0].filter((x) => x === 'hizli')).toHaveLength(1);
  });
  it('sütunlar arası taşıma ve sürükle-bırak; gizle/göster', () => {
    const d = tasi(VARSAYILAN.masa, 'rakamlar', 2);
    expect(d.kolonlar[2]).toEqual(['rakamlar']);
    expect(d.kolonlar[1]).not.toContain('rakamlar');
    const e = tasi(d, 'inek', 0, 'karsilama');
    expect(e.kolonlar[0][0]).toBe('inek');
    expect(gizleAc(gizleAc(e, 'hava'), 'hava').gizli).toEqual(e.gizli);
    expect(gizleAc(e, 'hava').gizli).toEqual([...e.gizli, 'hava']);
  });
});
