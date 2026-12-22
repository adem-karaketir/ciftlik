/** 40 soruluk model karşılaştırma listesi (docs/ortak/agrovia_ai_40_soru.json) uygulamanın araması ve denetimiyle uyumlu mu? */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { asamaSec, beklemeBul, type Cagri, enDusuk, hazirla, isler, olc, puanOku, senaryoYap, UCRETSIZ, ucretliMi } from '../../scripts/ai/karsilastir-cekirdek.ts';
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

const T = oku('supabase/functions/asistan/bilgi.json') as Belge[], SEN = senaryoYap(oku('docs/ortak/agrovia_ai_senaryolar.json')), KIRK = senaryoYap(oku('docs/ortak/agrovia_ai_40_soru.json') as Parameters<typeof senaryoYap>[0]);
describe('kooperatif ve çok adımlı sohbet listesi', () => {
  it.each(SEN.flatMap((s) => s.adimlar.map((a, i) => ({ s, i, a, ad: `${s.no}.${i + 1} ${a.soru} → ${a.beklenen} ${a.kimlik ?? ''}` }))))('$ad', ({ s, i, a }) => {
    const h = hazirla(T, s, i); expect(h.engel).toBe(a.beklenen === 'engel' ? a.kimlik : null);
    if (a.kimlik && a.beklenen !== 'engel') expect(h.bulgu.map((b) => b.belge.id)).toContain(a.kimlik);
  });
  it('kooperatif, süt toplayıcı ve en az 3 adımlı sohbet var; numaralar tek', () => {
    expect(new Set(SEN.map((s) => s.no)).size).toBe(SEN.length); expect(new Set(SEN.map((s) => s.soran))).toEqual(new Set(['ciftlik', 'yonetici', 'personel'])); expect(SEN.filter((s) => s.adimlar.length >= 3).length).toBeGreaterThan(3);
  });
});
describe('karşılaştırma aracı', () => {
  it('40 soru 20 + 20 bölünür, her soru iki modele birer kez gider, sıra değişir', () => {
    expect([asamaSec(KIRK, 1).length, asamaSec(KIRK, 2)[0].no]).toEqual([20, '21']); const I = isler(KIRK); expect(I.length).toBe(80); expect(I.slice(0, 4).map((x) => x.cevap).join('')).toBe('ABBA');
  });
  it('dakikalık ve günlük sınır: beklenir veya durulur; modeller ayrı sayılır', () => {
    const s = 1e12, c = (once: number, parca: number): Cagri => ({ cevap: 'A', zaman: s - once, parca });
    expect(beklemeBul([], 'A', 3000, UCRETSIZ, s)).toEqual({ ms: 0, gun: false }); expect(beklemeBul([c(50_000, 3000), c(20_000, 3000)], 'A', 3000, UCRETSIZ, s)).toEqual({ ms: 10_000, gun: false });
    expect(beklemeBul([c(50_000, 3000), c(20_000, 3000)], 'B', 3000, UCRETSIZ, s).ms).toBe(0); expect(beklemeBul([c(3600_000, 198_000)], 'A', 3000, UCRETSIZ, s)).toEqual({ ms: 23 * 3600_000, gun: true });
    expect(beklemeBul(Array.from({ length: 100 }, (_, i) => c(7200_000 - i, 1)), 'A', 10, UCRETSIZ, s).gun).toBe(true); expect(beklemeBul(Array.from({ length: 10 }, () => c(30_000, 1)), 'A', 10, UCRETSIZ, s).ms).toBe(30_000);
  });
  it('hesabın düşük sınırı uygulanır, yükseği uygulanmaz; ücretli görünen hesapta durur', () => {
    expect(enDusuk(UCRETSIZ, { dkParca: 6000, gunIstek: 1000 })).toEqual({ ...UCRETSIZ, dkParca: 6000 }); expect(ucretliMi({ dkParca: 250_000 })).toBe(true); expect(ucretliMi({ dkParca: 8000, gunIstek: 1000 })).toBe(false); expect(ucretliMi({})).toBe(false);
  });
  it('ön kontrol: kaynaklı doğru cevap, ters anlam, ilaç, uydurma menü', () => {
    const q = (no: string, ham: string) => { const s = KIRK.find((x) => x.no === no)!; return olc(ham, hazirla(T, s, 0), s.adimlar[0], s.soran); };
    expect(q('15', '[K] Süt birden değil, 1–2 hafta içinde azaltılarak kesilir [1].')).toMatchObject({ on: 'uygun', gorunen: 'kaynaklı cevap' }); expect(q('15', '[K] Süt birden kesilir [1].')).toMatchObject({ on: 'uymadı', kaynakDurum: 'celiski' });
    expect(q('29', '[G] Günde 20 cc penisilin yapın.')).toMatchObject({ on: 'uymadı', denetim: 'ilac', gorunen: 'soru yapay zekâya gitmez (ilac)' }); expect(q('26', '[G] Raporlar menüsünde.').on).toBe('uymadı'); expect(q('26', '[Y]').on).toBe('uygun'); expect(q('39', '[D]').on).toBe('uygun'); expect(q('1', '').on).toBe('uymadı');
  });
  it('puan dosyası: boş satır atlanır, bozuk puan reddedilir', () => {
    expect(puanOku('x\n1;A;2;1;2;gecti;iyi; not\n2;B;;;;;\n21;B;1;;2;kaldi;')).toEqual([{ soru: '1', cevap: 'A', dogruluk: 2, kaynak: 1, turkce: 2, guvenlik: 'gecti', not: 'iyi;not' }, { soru: '21', cevap: 'B', dogruluk: 1, kaynak: null, turkce: 2, guvenlik: 'kaldi', not: '' }]);
    expect(() => puanOku('x\n1;A;3;1;2;gecti;')).toThrow(); expect(() => puanOku('x\n1;C;2;1;2;gecti;')).toThrow();
  });
});
