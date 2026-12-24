import { describe, expect, it } from 'vitest';
import { eskidenGecis, gorunumDuzelt, klasikSkin, VARSAYILAN } from './gorunum';

describe('Görünüm geçiş kuralı (tasarım v2)', () => {
  it('varsayılan Klasik (Yeşil Vadi); yeni görünümler yalnız seçilince açılır', () => {
    expect(VARSAYILAN).toEqual({ gorunum: 'klasik', mod: 'acik', gunes: false, renk: 'vadi' });
    expect(eskidenGecis(undefined)).toEqual(VARSAYILAN);
    expect(eskidenGecis('sistem')).toEqual({ gorunum: 'klasik', mod: 'sistem', gunes: false, renk: 'klasik' });
  });
  it('tema seçmiş kullanıcı Klasik görünümde kendi renginde kalır', () => {
    expect(eskidenGecis('vadi')).toMatchObject({ gorunum: 'klasik', renk: 'vadi', mod: 'acik', gunes: false });
    expect(eskidenGecis('dogal')).toMatchObject({ gorunum: 'klasik', renk: 'dogal' });
    expect(eskidenGecis('panorama')).toMatchObject({ gorunum: 'klasik', renk: 'panorama' });
  });
  it('Sakin Çiftlik → Sakin açık, Sakin Gece → Sakin koyu', () => {
    expect(eskidenGecis('sakin')).toMatchObject({ gorunum: 'sakin', mod: 'acik' });
    expect(eskidenGecis('sakin-gece')).toMatchObject({ gorunum: 'sakin', mod: 'koyu' });
  });
  it('Gece → Klasik + Koyu, Güneş → Klasik + Güneş modu', () => {
    expect(eskidenGecis('gece')).toMatchObject({ gorunum: 'klasik', mod: 'koyu', renk: 'klasik' });
    expect(eskidenGecis('gunes')).toMatchObject({ gorunum: 'klasik', gunes: true });
  });
  it('Klasik görünümde eski tema özniteliği doğru hesaplanır', () => {
    const g = eskidenGecis('panorama');
    expect(klasikSkin(g, false)).toBe('vadi');
    expect(klasikSkin(g, true)).toBe('gece');
    expect(klasikSkin({ ...g, gunes: true }, true)).toBe('gunes');
  });
  it('Çayır ve Harman, Yeşil Vadi yerleşiminin üstüne biner', () => {
    for (const k of ['cayir', 'harman'] as const) {
      const g = eskidenGecis(k);
      expect(g).toEqual({ gorunum: 'klasik', mod: 'acik', gunes: false, renk: k });
      expect(klasikSkin(g, false)).toBe('vadi');
      expect(gorunumDuzelt(g)).toEqual(g);
    }
  });
  it('bozuk kayıt reddedilir, eksik alan tamamlanır', () => {
    expect(gorunumDuzelt(null)).toBeNull();
    expect(gorunumDuzelt({ gorunum: 'mor' })).toBeNull();
    expect(gorunumDuzelt({ gorunum: 'sakin', mod: 'x' })).toEqual({ gorunum: 'sakin', mod: 'sistem', gunes: false, renk: 'vadi' });
  });
});
