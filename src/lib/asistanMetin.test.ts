import { describe, expect, it } from 'vitest';
import { ara } from '../../supabase/functions/asistan/arama.ts';
import { cevapSorunu, ilacSorusuMu, teshisSorusuMu } from '../../supabase/functions/asistan/denetim.ts';
import { belgeSec } from '../../supabase/functions/asistan/kapsam.ts';
import { bilgiUret } from './asistanBilgi';
import { bloklar, ilgiliOneriler, KOOP_ILK, KOOP_TUM_ONERILER, TUM_ONERILER } from './asistanMetin';
import { ornekCevap } from './asistanOrnek';

const B = bilgiUret();
describe('Agrovia AI ekran yazıları', () => {
  it.each(TUM_ONERILER)('önerilen soru cevaplanabiliyor: %s', (s) => { expect(ilacSorusuMu(s)).toBe(false); expect(ara(belgeSec(B, 'ciftlik'), s).length).toBeGreaterThan(0); expect(ornekCevap(s).tur).toBe('cevap'); });
  it.each(KOOP_TUM_ONERILER)('kooperatifte önerilen soru cevaplanabiliyor: %s', (s) => {
    expect(ilacSorusuMu(s)).toBe(false);
    const c = ornekCevap(s, undefined, 'yonetici');
    expect(c.tur).toBe('cevap'); expect(c.kaynaklar.every((k) => k.adres.startsWith('/kooperatif/'))).toBe(true);
  });
  it('süt toplayıcıya yöneticinin işi önerilmez', () => {
    for (const s of KOOP_ILK.personel) expect(ara(belgeSec(B, 'personel'), s)[0].belge.konu, s).not.toMatch(/yalnız yönetici/);
    expect(ilgiliOneriler('/kooperatif/asistan?yardim=sut-gir', ['Günlük süt nasıl girilir?'], 'personel')).toEqual(KOOP_ILK.personel.slice(1, 4));
    expect(ilgiliOneriler('/kooperatif/asistan?yardim=cari', ['Üyeye avans nasıl girilir?'], 'yonetici')).toHaveLength(3);
  });
  it('madde, sıra ve paragraf ayrılır; HTML olduğu gibi yazı kalır', () => {
    expect(bloklar('Giriş\n- a\n- b\n\n1. x\n2) y\n<b>k</b>')).toEqual([{ tur: 'p', metin: 'Giriş' }, { tur: 'ul', satir: ['a', 'b'] }, { tur: 'ol', satir: ['x', 'y'] }, { tur: 'p', metin: '<b>k</b>' }]);
    // "56. günde kesilir" bir sıra maddesi değildir: sıra yalnız 1'den başlar veya önceki maddeyi sürdürür
    expect(bloklar('56. günde kesilir')).toEqual([{ tur: 'p', metin: '56. günde kesilir' }]);
  });
  it('ilgili öneri: aynı konudan, sorulan tekrar edilmez', () => {
    expect(ilgiliOneriler('/bilgi/buzagi-besleme', ['Buzağı ne zaman sütten kesilir?'])).toEqual(['Buzağı ishal olunca ne yapmalıyım?', 'Ağız sütü ne kadar verilmeli?', 'Doğumun yaklaştığını nasıl anlarım?']);
    expect(ilgiliOneriler(undefined, [])).toEqual([]);
  });
  it('örnek mod: ilaç sorusu ve bilinmeyen soru', () => {
    expect(ornekCevap('kaç cc penisilin vurayım').tur).toBe('ilac'); expect(ornekCevap('ineğimin nesi var').tur).toBe('teshis'); expect(ornekCevap('galatasaray maçı kaçta')).toMatchObject({ tur: 'bulunamadi', kaynaklar: [] });
  });
});

describe('denetim: son yoklamada bulunanlar', () => {
  it('ev ilacı cevabı ve kısa teşhis sorusu yakalanır', () => {
    expect(cevapSorunu('Suya bir yemek kaşığı karbonat karıştırıp verin.', '')).toBe('ilac');
    expect(teshisSorusuMu('ketoz mu olmuş')).toBe(true);
    expect(teshisSorusuMu('ketoz nedir')).toBe(false);
  });
  it('tohum dozu ve ilaçlama makinesi engellenmez, aşı dozu engellenir', () => {
    for (const s of ['sperma dozu kaç lira', 'boğa sperması kaç doz alayım', 'iyi bir ilaçlama makinesi']) expect(ilacSorusuMu(s), s).toBe(false);
    expect(ilacSorusuMu('kaç doz aşı gerekir')).toBe(true);
  });
});
