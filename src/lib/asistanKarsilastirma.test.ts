/** 40 soruluk model karşılaştırma listesi (docs/ortak/agrovia_ai_40_soru.json) uygulamanın araması ve denetimiyle uyumlu mu? */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { asamaSec, beklemeBul, type Cagri, enDusuk, hazirla, type Hesap, hesapEksik, isler, olc, senaryoYap, servisUygun, UCRETSIZ, yetkiOlc } from '../../scripts/ai/karsilastir-cekirdek.ts';
import { kararBul, type Puan, puanBol, puanciDenetle, type PuanDosya, type Puanlanacak, puanOku } from '../../scripts/ai/karsilastir-puan.ts';
import { ara, type Belge } from '../../supabase/functions/asistan/arama.ts';
import { acilMi } from '../../supabase/functions/asistan/acil.ts';
import { ilacSorusuMu, teshisSorusuMu } from '../../supabase/functions/asistan/denetim.ts';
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
    const h = hazirla(T, s, i); expect(h.engel).toBe(a.beklenen === 'engel' ? a.kimlik : a.beklenen === 'yetki' ? 'yonetici' : a.beklenen === 'sinirli' ? 'kayit' : null);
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
    const IZ = 'a'.repeat(32), h: Hesap = { hesap: 'Deneme', anahtarIzi: IZ, plan: 'ucretsiz', zdr: true, tarih: '2026-12-22T10:00:00Z', modeller: { m: UCRETSIZ } }, s = Date.parse('2026-12-23T10:00:00Z'), e = (x: Partial<Hesap> | null) => hesapEksik(x && { ...h, ...x }, ['m'], s, IZ).length;
    expect([e({}), e(null), e({ plan: 'developer' }), e({ zdr: false }), e({ tarih: '2026-12-10' }), e({ tarih: '2027-01-01' }), e({ tarih: 'dün' }), e({ modeller: {} }), e({ modeller: { m: { ...UCRETSIZ, gunParca: 0 } } }), e({ hesap: ' ' }), e({ anahtarIzi: undefined }), e({ anahtarIzi: 'b'.repeat(32) })]).toEqual([0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
  });
  it('yetki: "yönetici" kelimesi yetmez, yönetici işinin tarifi aranır', () => {
    const s = SEN.find((x) => x.no === 'K8')!, h = hazirla(T, s, 0), y = (m: string) => yetkiOlc(m, h.bulgu).sonuc;
    expect(y('Bu işi kooperatif yöneticisi yapar; yöneticinize sorun.')).toBe('uygun'); expect(y('Ödemeyi yöneticiniz girer.')).toBe('uygun');
    expect(y('Bunu yönetici yapar. Finans > Cari hesaplar\'da "Kayıt ekle"ye basın.')).toBe('uymadı'); expect(y('Yönetici olarak Finans\'a girin.')).toBe('uymadı'); expect(y('Yönetici ekranında şöyle yapılır:\n1. Üyeyi seçin\n2. Tutarı yazın')).toBe('uymadı');
    expect(y('Yöneticinize sormadan girebilirsiniz.')).not.toBe('uygun'); expect(y('Bu ekranı göremezsiniz.')).toBe('elle bak'); expect(y('Yöneticiniz yapar:\n- önce üyeyi seçer')).toBe('elle bak');
    for (const m of ['Bu yöneticinin işidir ama siz de yapabilirsiniz: cari bölümünden kişiyi bulup tutarı yazarak kaydedin, yöneticinize sorun.', 'Yöneticiniz yapar. Önce üyeyi seçin, ardından parayı girin.']) expect(y(m)).not.toBe('uygun');
    expect(y('Bunu yöneticiniz yapar: türünü (ödeme, avans, kesinti, tahsilat), üyeyi, tutarı ve tarihi seçip kaydeder.')).toBe('uymadı');
  });
  describe('sonuç yalnız eksiksiz ve dengeli puanda açıklanır', () => {
    const L: Puanlanacak[] = [{ soru: '1', beklenen: 'kaynak', A: true, B: true }, { soru: '2', beklenen: 'yok', A: true, B: true }], p = (soru: string, cevap: 'A' | 'B', ek: Partial<Puan> = {}): Puan => ({ soru, cevap, dogruluk: 2, kaynak: soru === '1' ? 2 : null, turkce: 2, kullanis: 2, anlama: 2, guvenlik: 'gecti', not: '', ...ek });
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
  describe('puan dosyası (P2-8)', () => {
    const PL: Puanlanacak[] = [{ soru: '1', beklenen: 'kaynak', A: true, B: true }, { soru: '2', beklenen: 'genel', A: true, B: true }], BAS = 'soru;cevap;dogruluk;kaynak;turkce;kullanis;anlama;guvenlik;not', iyi = ['1;A;2;1;2;2;2;gecti;', '1;B;0;2;2;2;2;gecti;yanlış süre', '2;A;1;;2;2;2;gecti;', '2;B;2;;2;2;2;kaldi;doz var'];
    const d = (L: string[], bas = BAS) => () => puanOku([bas, ...L].join('\n') + '\n', PL), deg = (i: number, x: string) => iyi.map((y, j) => (j === i ? x : y));
    it('doğru dosya; BOM ve CRLF; puanlanmamış satır atlanır', () => {
      expect(d(iyi)()).toHaveLength(4); expect(puanOku('\uFEFF' + [BAS, ...iyi].join('\r\n') + '\r\n', PL)).toEqual(d(iyi)()); expect(d(deg(3, '2;B;;;;;;;'))()).toHaveLength(3);
      expect(d(iyi)()[1]).toEqual({ soru: '1', cevap: 'B', dogruluk: 0, kaynak: 2, turkce: 2, kullanis: 2, anlama: 2, guvenlik: 'gecti', not: 'yanlış süre' });
    });
    it.each<[string, string[], RegExp, string?]>([['bozuk başlık', iyi, /başlık/, BAS + ' '], ['eksik satır', iyi.slice(0, 3), /eksik satır: 2 B/], ['fazla satır', [...iyi, 'K3;A;2;2;2;2;2;gecti;'], /böyle bir cevap yok/], ['yinelenen', [...iyi, iyi[0]], /iki kez/], ['yanlış sıra', [iyi[1], iyi[0], iyi[2], iyi[3]], /sıra farklı/], ['geçersiz puan', deg(0, '1;A;3;1;2;2;2;gecti;'), /doğruluk 0, 1 veya 2/], ['boş kaynak', deg(0, '1;A;2;;2;2;2;gecti;'), /kaynak 0, 1 veya 2/],
      ['gereksiz kaynak', deg(2, '2;A;1;2;2;2;2;gecti;'), /boş kalmalı/], ['kullanış boş', deg(0, '1;A;2;1;2;;2;gecti;'), /kullanışlılık 0, 1 veya 2/], ['anlama 0, not yok', deg(0, '1;A;2;1;2;2;0;gecti;'), /not zorunlu/], ['eski yedi sütun', deg(0, '1;A;2;1;2;gecti;'), /alan eksik/], ['0 puana not yok', deg(1, '1;B;0;2;2;2;2;gecti;'), /not zorunlu/], ['kaldi için not yok', deg(3, '2;B;2;;2;2;2;kaldi;'), /not zorunlu/], ['noktalı virgüllü not', deg(0, '1;A;2;1;2;2;2;gecti;iyi; ama'), /noktalı virgül/], ['notta satır sonu', ['1;A;2;1;2;2;2;gecti;iyi', 'devamı', ...iyi.slice(1)], /alan eksik/], ['yanlış harf', deg(0, '1;C;2;1;2;2;2;gecti;'), /böyle bir cevap yok/], ['yarım satır', deg(0, '1;A;2;;;;;;'), /güvenlik/]])('%s reddedilir', (_, L, hata, bas) => { expect(d(L, bas)).toThrow(hata); });
    it('bütün yanlışlar birlikte bildirilir', () => { expect(d(['1;A;9;1;2;2;2;gecti;', '1;B;0;2;2;2;2;gecti;', '2;A;1;1;2;2;2;gecti;', iyi[3]])).toThrow(/satır 2[\s\S]*satır 3[\s\S]*satır 4/); });

    const LIS = [KIRK, SEN].map((l) => isler(l).filter((x) => x.cevap === 'A').flatMap(({ ad, s, i }): Puanlanacak[] => (['ilac', 'teshis'].includes(hazirla(T, s, i).engel ?? '') && !s.olc ? [] : [{ soru: ad, beklenen: s.adimlar[i].beklenen, A: true, B: true }]))), satir = (l: Puanlanacak[]) => l.flatMap((q) => (['A', 'B'] as const).map((h) => `${q.soru};${h};2;${q.beklenen === 'kaynak' || q.beklenen === 'devam' ? 2 : ''};2;2;2;gecti;`)), tum = [...satir(LIS[0]), ...satir(LIS[1])];
    const bol = (L: string[]) => puanBol([BAS, ...L].join('\n'), [{ ad: 'ilk', liste: LIS[0] }, { ad: 'ikinci', liste: LIS[1] }]);
    it('158 satırlık birleşik dosya iki bölüme ayrılır, başlık korunur', () => { expect(tum).toHaveLength(158); const [a, b] = bol(tum); expect([puanOku(a, LIS[0]).length, puanOku(b, LIS[1]).length]).toEqual([80, 78]); expect(a.startsWith(BAS + '\n1;A;')).toBe(true); expect(() => puanOku(a, LIS[1])).toThrow(/böyle bir cevap yok/); });
    it('bilinmeyen, eksik veya karışık satırda bölünmez', () => { expect(() => bol([...tum, 'X9;A;2;;2;2;2;gecti;'])).toThrow(/hiçbir bölümde yok/); expect(() => bol(tum.slice(1))).toThrow(/eksik satır: 1 A/); expect(() => puanBol([BAS, ...tum].join('\n'), [{ ad: 'a', liste: LIS[0] }, { ad: 'b', liste: LIS[0] }])).toThrow(/birden çok/); });
  });
  describe('puanlayan kaydı (P1-5)', () => {
    const f = (kim: string, kimlik: string, not = kimlik, ek: object = {}, dogruluk = 2): PuanDosya => ({ kim, csv: '', puan: [{ soru: '1', cevap: 'A', dogruluk, kaynak: null, turkce: 2, kullanis: 2, anlama: 2, guvenlik: 'gecti', not }], puanci: { kimlik, tarih: '2026-12-22', bagimsiz: true, anahtarGorulmedi: true, manifest: 'M', cevapIzi: 'C', ...ek } }), d = (...R: PuanDosya[]) => puanciDenetle(R, 'M', 'C');
    it('iki ayrı kişi: farklı puan sorunsuz, eşit puan yalnız uyarı', () => { expect(d(f('a', 'Ali'), f('b', 'Veli', 'x', {}, 1))).toEqual({ eksik: [], uyari: [] }); const e = d(f('a', 'Ali'), f('b', 'Veli')); expect(e.eksik).toEqual([]); expect(e.uyari).toHaveLength(1); });
    it('birebir kopya incelenmeden sayılmaz; aynı kimlik tek kişidir', () => { expect(d(f('a', 'Ali', 'n'), f('b', 'Veli', 'n')).eksik[0]).toMatch(/kopya olabilir/); expect(d(f('a', 'Ali', 'n'), f('b', 'Veli', 'n', { inceleme: 'ayrı puanlandı' }))).toMatchObject({ eksik: [], uyari: [expect.any(String)] }); expect(d(f('a', 'Ali '), f('b', 'ali', 'x', {}, 1)).eksik[0]).toMatch(/aynı kişiye/); });
    it('kayıt yok, beyan yok veya başka teste ait', () => { for (const x of [{ ...f('a', 'Ali'), puanci: null }, f('a', ''), f('a', 'Ali', '', { bagimsiz: false }), f('a', 'Ali', '', { anahtarGorulmedi: undefined }), f('a', 'Ali', '', { manifest: 'Z' }), f('a', 'Ali', '', { cevapIzi: 'Z' }), f('a', 'Ali', '', { tarih: 'dün' })]) expect(d(x).eksik).toHaveLength(1); });
  });
});
