import { describe, expect, it } from 'vitest';
import { ara } from '../../supabase/functions/asistan/arama.ts';
import { ilacSorusuMu } from '../../supabase/functions/asistan/denetim.ts';
import { bilgiUret } from './asistanBilgi';
import { bloklar, ilgiliOneriler, TUM_ONERILER } from './asistanMetin';
import { ornekCevap } from './asistanOrnek';

const B = bilgiUret();
describe('Agrovia AI ekran yazıları', () => {
  it.each(TUM_ONERILER)('önerilen soru cevaplanabiliyor: %s', (s) => { expect(ilacSorusuMu(s)).toBe(false); expect(ara(B, s).length).toBeGreaterThan(0); expect(ornekCevap(s).tur).toBe('cevap'); });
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
    expect(ornekCevap('kaç cc penisilin vurayım').tur).toBe('ilac'); expect(ornekCevap('galatasaray maçı kaçta')).toMatchObject({ tur: 'bulunamadi', kaynaklar: [] });
  });
});
