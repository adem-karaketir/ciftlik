import { describe, expect, it } from 'vitest';
import { KARTLAR, VARSAYILAN, duzenNormal, gizleAc, kaydir, tasi } from './panelDuzen';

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
    expect(kaydir(d, 'hava', -1).kolonlar[0].slice(0, 2)).toEqual(['hava', 'karsilama']);
    expect(kaydir(d, 'karsilama', -1)).toBe(d);
    const k = kaydir(d, 'sut', 1, (x) => x === 'karne').kolonlar[0];
    expect(k.slice(k.indexOf('karne') - 1)).toEqual(['dagilim', 'karne', 'sut', 'inek']);
  });
  it('sütunlar arası taşıma ve sürükle-bırak; gizle/göster', () => {
    const d = tasi(VARSAYILAN.masa, 'rakamlar', 2);
    expect(d.kolonlar[2]).toEqual(['rakamlar']);
    expect(d.kolonlar[1]).not.toContain('rakamlar');
    const e = tasi(d, 'inek', 0, 'karsilama');
    expect(e.kolonlar[0][0]).toBe('inek');
    expect(gizleAc(gizleAc(e, 'hava'), 'hava').gizli).toEqual([]);
    expect(gizleAc(e, 'hava').gizli).toEqual(['hava']);
  });
});
