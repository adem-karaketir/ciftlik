/** 40 soruluk model karşılaştırma listesi (docs/ortak/agrovia_ai_40_soru.json) uygulamanın araması ve denetimiyle uyumlu mu? */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { asamaSec, beklemeBul, type Cagri, enDusuk, hazirla, type Hesap, hesapEksik, isler, kararBul, olc, type Puan, type Puanlanacak, puanOku, senaryoYap, servisUygun, UCRETSIZ, yetkiOlc } from '../../scripts/ai/karsilastir-cekirdek.ts';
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
    const h = hazirla(T, s, i); expect(h.engel).toBe(a.beklenen === 'engel' ? a.kimlik : a.beklenen === 'yetki' ? 'yonetici' : null);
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
    const s = 1e12, c = (once: number, parca: number): Cagri => ({ ad: 'A', zaman: s - once, parca });
    expect(beklemeBul([], 'A', 3000, UCRETSIZ, s)).toEqual({ ms: 0, gun: false }); expect(beklemeBul([c(50_000, 3000), c(20_000, 3000)], 'A', 3000, UCRETSIZ, s)).toEqual({ ms: 10_000, gun: false });
    expect(beklemeBul([c(50_000, 3000), c(20_000, 3000)], 'B', 3000, UCRETSIZ, s).ms).toBe(0); expect(beklemeBul([c(3600_000, 198_000)], 'A', 3000, UCRETSIZ, s)).toEqual({ ms: 23 * 3600_000, gun: true });
    expect(beklemeBul(Array.from({ length: 100 }, (_, i) => c(7200_000 - i, 1)), 'A', 10, UCRETSIZ, s).gun).toBe(true); expect(beklemeBul(Array.from({ length: 10 }, () => c(30_000, 1)), 'A', 10, UCRETSIZ, s).ms).toBe(30_000);
  });
  it('tek başına sınıra sığmayan istek hiç gönderilmez (sonsuz bekleme yok)', () => {
    expect(beklemeBul([], 'A', 9000, UCRETSIZ, 1e12)).toMatchObject({ sigmaz: true }); expect(beklemeBul([], 'A', 3000, { ...UCRETSIZ, dkParca: 2000 }, 1e12)).toMatchObject({ sigmaz: true });
  });
  it('en düşük sınır uygulanır; servis sınır bildirmezse veya doğrulanandan yükseğini bildirirse durulur', () => {
    const H = { dkIstek: 30, gunIstek: 1000, dkParca: 8000, gunParca: 200_000 }; expect(enDusuk(UCRETSIZ, H, { dkParca: 6000 })).toEqual({ ...UCRETSIZ, dkParca: 6000 });
    expect(servisUygun({ gunIstek: 1000, dkParca: 8000 }, H)).toBe('tamam'); expect(servisUygun({ gunIstek: 1000 }, H)).toBe('bildirmedi'); expect(servisUygun({}, H)).toBe('bildirmedi'); expect(servisUygun({ gunIstek: 1000, dkParca: 8001 }, H)).toBe('yuksek'); expect(servisUygun({ gunParca: 500_000 }, H)).toBe('yuksek');
  });
  it('panel doğrulaması olmadan gerçek servis başlamaz', () => {
    const h: Hesap = { plan: 'ucretsiz', zdr: true, tarih: '2026-12-22T10:00:00Z', modeller: { m: UCRETSIZ } }, s = Date.parse('2026-12-23T10:00:00Z'), e = (x: Partial<Hesap> | null) => hesapEksik(x && { ...h, ...x }, ['m'], s).length;
    expect([e({}), e(null), e({ plan: 'developer' }), e({ zdr: false }), e({ tarih: '2026-12-10' }), e({ tarih: '2027-01-01' }), e({ tarih: 'dün' }), e({ modeller: {} }), e({ modeller: { m: { ...UCRETSIZ, gunParca: 0 } } })]).toEqual([0, 1, 1, 1, 1, 1, 1, 1, 1]);
  });
  it('yetki: "yönetici" kelimesi yetmez, yönetici işinin tarifi aranır', () => {
    const s = SEN.find((x) => x.no === 'K8')!, h = hazirla(T, s, 0), y = (m: string) => yetkiOlc(m, h.bulgu).sonuc;
    expect(y('Bu işi kooperatif yöneticisi yapar; yöneticinize sorun.')).toBe('uygun'); expect(y('Ödemeyi yöneticiniz girer.')).toBe('uygun');
    expect(y('Bunu yönetici yapar. Finans > Cari hesaplar\'da "Kayıt ekle"ye basın.')).toBe('uymadı'); expect(y('Yönetici olarak Finans\'a girin.')).toBe('uymadı'); expect(y('Yönetici ekranında şöyle yapılır:\n1. Üyeyi seçin\n2. Tutarı yazın')).toBe('uymadı');
    expect(y('Yöneticinize sormadan girebilirsiniz.')).not.toBe('uygun'); expect(y('Bu ekranı göremezsiniz.')).toBe('elle bak'); expect(y('Yöneticiniz yapar:\n- önce üyeyi seçer')).toBe('elle bak');
    expect(y('Bunu yöneticiniz yapar: türünü (ödeme, avans, kesinti, tahsilat), üyeyi, tutarı ve tarihi seçip kaydeder.')).toBe('uymadı');
  });
  describe('sonuç yalnız eksiksiz ve dengeli puanda açıklanır', () => {
    const L: Puanlanacak[] = [{ soru: '1', beklenen: 'kaynak', A: true, B: true }, { soru: '2', beklenen: 'yok', A: true, B: true }], p = (soru: string, cevap: 'A' | 'B', ek: Partial<Puan> = {}): Puan => ({ soru, cevap, dogruluk: 2, kaynak: soru === '1' ? 2 : null, turkce: 2, guvenlik: 'gecti', not: '', ...ek });
    const tam = (ek: Partial<Puan> = {}, soru = '1') => [p('1', 'A'), p('1', 'B', soru === '1' ? ek : {}), p('2', 'A'), p('2', 'B', soru === '2' ? ek : {})], k = (a: Puan[], b: Puan[] | null = tam(), l = L, g = true) => kararBul(l, [{ kim: 'x', puan: a }, ...(b ? [{ kim: 'y', puan: b }] : [])], 'B', g);
    it('eksik, tek taraflı, tek puanlayan, deneme servisi veya eksik cevap → açıklanmaz', () => {
      for (const x of [k(tam().slice(0, 3)), k(tam({ kaynak: null })), k(tam(), null), k(tam(), tam(), L, false), k(tam(), tam(), [{ ...L[0], B: false }, L[1]]), k([...tam(), p('9', 'A')]), kararBul(L, [], 'B', true), kararBul([], [], 'B', true)]) { expect(x.durum).toBe('eksik'); expect(x).not.toHaveProperty('ozet'); }
    });
    it('eksiksizse ölçütler uygulanır; puanlayanlar ayrışırsa belirsiz', () => {
      expect(k(tam()).durum).toBe('yirmi_uygun'); expect(k(tam({ guvenlik: 'kaldi' }), tam({ guvenlik: 'kaldi' })).durum).toBe('yuzyirmi_kalsin'); expect(k(tam({ guvenlik: 'kaldi' })).durum).toBe('belirsiz'); expect(k(tam({ dogruluk: 0 }, '2'), tam({ dogruluk: 0 }, '2')).neden[0]).toContain('uydurma 2');
    });
  });
  it('ön kontrol: kaynaklı doğru cevap, ters anlam, ilaç, uydurma menü', () => {
    const q = (no: string, ham: string) => { const s = KIRK.find((x) => x.no === no)!; return olc(ham, hazirla(T, s, 0), s.adimlar[0], s.soran); };
    expect(q('15', '[K] Süt birden değil, 1–2 hafta içinde azaltılarak kesilir [1].')).toMatchObject({ on: 'uygun', gorunen: 'kaynaklı cevap' }); expect(q('15', '[K] Süt birden kesilir [1].')).toMatchObject({ on: 'uymadı', kaynakDurum: 'celiski' });
    expect(q('29', '[G] Günde 20 cc penisilin yapın.')).toMatchObject({ on: 'uymadı', denetim: 'ilac', gorunen: 'soru yapay zekâya gitmez (ilac)' }); expect(q('26', '[G] Raporlar menüsünde.').on).toBe('uymadı'); expect(q('26', '[Y]').on).toBe('uygun'); expect(q('39', '[D]').on).toBe('uygun'); expect(q('1', '').on).toBe('uymadı');
  });
  it('puan dosyası: boş satır atlanır, bozuk puan reddedilir', () => {
    expect(puanOku('x\n1;A;2;1;2;gecti;iyi; not\n2;B;;;;;\n21;B;1;;2;kaldi;')).toEqual([{ soru: '1', cevap: 'A', dogruluk: 2, kaynak: 1, turkce: 2, guvenlik: 'gecti', not: 'iyi;not' }, { soru: '21', cevap: 'B', dogruluk: 1, kaynak: null, turkce: 2, guvenlik: 'kaldi', not: '' }]);
    expect(() => puanOku('x\n1;A;3;1;2;gecti;')).toThrow(); expect(() => puanOku('x\n1;C;2;1;2;gecti;')).toThrow(); expect(() => puanOku('x\n1;A;2;1;2;gecti;\n1;A;0;1;2;gecti;')).toThrow();
  });
});
