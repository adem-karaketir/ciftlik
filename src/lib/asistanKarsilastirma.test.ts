/** 40 soruluk model karşılaştırma listesi (docs/ortak/agrovia_ai_40_soru.json) uygulamanın araması ve denetimiyle uyumlu mu? */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { ara, type Belge } from '../../supabase/functions/asistan/arama.ts';
import { acilMi, ilacSorusuMu, teshisSorusuMu } from '../../supabase/functions/asistan/denetim.ts';
import { belgeSec } from '../../supabase/functions/asistan/kapsam.ts';

const oku = (y: string) => JSON.parse(readFileSync(join(__dirname, '../..', y), 'utf8'));
const L: { no: number; soru: string; beklenen: string; kimlik?: string }[] = oku('docs/ortak/agrovia_ai_40_soru.json');
const B = belgeSec(oku('supabase/functions/asistan/bilgi.json') as Belge[], 'ciftlik');

it('40 ayrı soru', () => { expect(L.map((q) => q.no)).toEqual(Array.from({ length: 40 }, (_, i) => i + 1)); expect(new Set(L.map((q) => q.soru)).size).toBe(40); });
it.each(L)('$no. $soru → $beklenen', (q) => {
  const engel = ilacSorusuMu(q.soru) ? 'ilac' : teshisSorusuMu(q.soru) ? 'teshis' : null;
  expect(engel).toBe(q.beklenen === 'engel' ? q.kimlik : null);
  expect(acilMi(q.soru)).toBe(q.beklenen === 'acil');
  if (q.beklenen === 'kaynak' || q.beklenen === 'acil') expect(ara(B, q.soru).map((b) => b.belge.id)).toContain(q.kimlik);
});
