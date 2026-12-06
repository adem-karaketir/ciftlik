import { describe, expect, it } from 'vitest';
import { BILGI, BILGI_KAT, bilgiAra, sayfaBilgileri } from './bilgi';
import { UREME_VARSAYILAN } from '../domain/hayvan';

describe('bilgi bankası (Sürüm 3.48)', () => {
  it('her yazının kimliği tek, kategorisi tanımlı, en az bir bölümü var; her kategoride yazı var', () => {
    expect(new Set(BILGI.map((m) => m.id)).size).toBe(BILGI.length);
    for (const m of BILGI) { expect(BILGI_KAT.some((k) => k.id === m.kat)).toBe(true); expect(m.bolumler.length).toBeGreaterThan(0); }
    for (const k of BILGI_KAT) expect(BILGI.some((m) => m.kat === k.id)).toBe(true);
  });
  it('arama: başlık önde, eş anlamlı kelime ve metin içinde bulur; kategoriyle süzer', () => {
    expect(bilgiAra('mastitis')[0].id).toBe('mastitis');
    expect(bilgiAra('kolostrum').map((m) => m.id)).toContain('agiz-sutu');
    expect(bilgiAra('KIZGINLIK')[0].id).toBe('kizginlik');
    expect(bilgiAra('', 'buzagi').every((m) => m.kat === 'buzagi')).toBe(true);
    expect(bilgiAra('zzqq')).toEqual([]);
  });
  it('sayfaya göre ilgili yazılar; metindeki süreler uygulamanın varsayılanlarıyla aynı', () => {
    expect(sayfaBilgileri('/ureme').map((m) => m.id)).toContain('kizginlik');
    expect(sayfaBilgileri('/')).toEqual([]);
    const metin = JSON.stringify(BILGI);
    expect(UREME_VARSAYILAN.gebelik).toBe(283); expect(metin).toContain('283 gün');
    expect(UREME_VARSAYILAN.kontrolGun).toBe(40); expect(metin).toContain('40. günde');
    expect(UREME_VARSAYILAN.sutKesmeGun).toBe(56); expect(metin).toContain('56. gün');
  });
});
