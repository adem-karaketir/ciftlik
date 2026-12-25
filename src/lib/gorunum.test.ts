import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SKINS } from '../components/temalar';
import { TEMALAR, temaCevir, temaOznitelik } from './gorunum';

describe('Temalar (Sürüm 5.18)', () => {
  it('listede beş tema var; hiç seçmemiş olan Yayla ile açılır', () => {
    expect(SKINS.map((s) => s.ad)).toEqual(['Yayla', 'Çayır', 'Kehribar', 'Mehtap', 'Gün Işığı']);
    expect(temaCevir(undefined)).toBe('vadi');
  });
  it('duran temalar olduğu gibi kalır (Geniş panel seçimi dahil)', () => {
    for (const t of TEMALAR) expect(temaCevir(t)).toBe(t);
  });
  it('kaldırılan temadaki kullanıcı en yakın temaya geçer', () => {
    expect(['sakin', 'sakin-gece', 'sistem', 'klasik', 'dogal'].map(temaCevir)).toEqual(['cayir', 'gece', 'vadi', 'vadi', 'vadi']);
  });
  it('bozuk değer Yayla olur', () => {
    for (const x of [null, 5, {}, '', 'mor', 'toString', '__proto__']) expect(temaCevir(x)).toBe('vadi');
  });
  it('sayfa öznitelikleri', () => {
    expect(temaOznitelik('cayir')).toEqual({ skin: 'vadi', theme: 'light', tema: 'cayir', duzen: null });
    expect(temaOznitelik('kehribar')).toEqual({ skin: 'vadi', theme: 'light', tema: 'kehribar', duzen: null });
    expect(temaOznitelik('panorama')).toEqual({ skin: 'vadi', theme: 'light', tema: null, duzen: 'panorama' });
    expect(temaOznitelik('gece')).toEqual({ skin: 'gece', theme: 'dark', tema: null, duzen: null });
    expect(temaOznitelik('gunes')).toEqual({ skin: 'gunes', theme: 'light', tema: null, duzen: null });
  });

  // index.html'deki ilk boyama betiği aynı sonucu vermeli
  const betik = readFileSync('index.html', 'utf8').match(/<script>([\s\S]*?)<\/script>/)![1];
  const ilkBoya = (depo: Record<string, unknown>) => {
    const a: Record<string, string> = {};
    const belge = { documentElement: { setAttribute: (k: string, v: string) => { a[k] = v; } } };
    new Function('document', 'localStorage', betik)(belge, { getItem: (k: string) => (k in depo ? JSON.stringify(depo[k]) : null) });
    return a;
  };
  it.each([...TEMALAR, 'sakin', 'sakin-gece', 'sistem', 'klasik', 'dogal', 'mor', 'toString', undefined])('ilk boyama ile aynı: %s', (s) => {
    const o = temaOznitelik(temaCevir(s));
    const bekle = { 'data-gorunum': 'klasik', 'data-theme': o.theme, 'data-skin': o.skin, ...(o.tema && { 'data-tema': o.tema }), ...(o.duzen && { 'data-duzen': o.duzen }) };
    expect(ilkBoya(s ? { agrovia_tercih: { skin: s } } : {})).toEqual(bekle);
    if (s) expect(ilkBoya({ agrovia_skin: s })).toEqual(bekle);
    // önceki sürümün bıraktığı nesne biçimindeki kayıt yok sayılır
    expect(ilkBoya({ agrovia_gorunum: { gorunum: 'sakin', mod: 'acik' }, ...(s && { agrovia_tercih: { skin: s } }) })).toEqual(bekle);
  });
});
