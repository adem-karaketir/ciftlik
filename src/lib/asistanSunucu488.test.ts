/**
 * Sürüm 4.88: kırsal adres temizliği, acil ve bakım ayrımı, toplayıcının kendi işi. Bütün sorular gerçek sunucu işlevinden geçer.
 * Cevaplar yapaydır: gerçek modelin kalitesini ÖLÇMEZ, yalnız Agrovia'nın kurallarını dener.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Belge } from '../../supabase/functions/asistan/arama.ts';
import { sizintiVar, temizle } from '../../supabase/functions/asistan/gizlilik.ts';
import { GOREV_ISLERI } from '../../supabase/functions/asistan/gorev.ts';
import { isle } from '../../supabase/functions/asistan/isle.ts';
import type { Soran } from '../../supabase/functions/asistan/kapsam.ts';
import { onKarar } from '../../supabase/functions/asistan/karar.ts';
import { kayitSorusuMu } from '../../supabase/functions/asistan/kayit.ts';

const oku = (y: string) => readFileSync(join(__dirname, '../..', y), 'utf8'), B: Belge[] = JSON.parse(oku('supabase/functions/asistan/bilgi.json')), js = (x: unknown) => new Response(JSON.stringify(x));
/** `giden`: yapay zekâya gönderilen bütün metin */
async function sunucu(rol: Soran, soru: string, cevap: string, eski: string[] = []) {
  let giden = '';
  const getir = (async (u: string) => js(u.endsWith('/user') ? { id: '20000000-0000-0000-0000-000000000002', app_metadata: {}, role: 'authenticated' } : u.endsWith('_baslat') ? { izin: true, id: 'k', kalan: 7, rol } : u.endsWith('_ayir') ? { izin: true, saglayici: 't', model: 'm' } : { kapandi: true, kalan: 7 })) as typeof fetch;
  const r = await isle(new Request('http://f/', { method: 'POST', headers: { Authorization: 'Bearer J' }, body: JSON.stringify({ [rol === 'ciftlik' ? 'farm' : 'koop']: '10000000-0000-0000-0000-000000000001', soru, gecmis: eski.map((metin) => ({ kim: 'ben', metin })) }) }),
    { url: 'http://sb', anon: 'A', servis: 'S', bilgi: B, getir, tekrar: [1], saglayici: () => ({ ad: 't', model: 'm', async *sor(i) { giden = JSON.stringify(i.mesajlar); yield { metin: cevap }; yield { giris: 1, cikis: 1 }; } }) });
  let m = ''; for (const x of (await r.text()).split('\n\n').filter(Boolean).map((x) => JSON.parse(x.slice(6)))) m = x.t === 'parca' ? m + x.m : x.t === 'degistir' ? x.m : m;
  return { m, giden };
}
const satirlar = (y: string) => oku(y).split('\n').filter((x) => x && !x.startsWith('#')).map((x) => x.split('|'));
const ADRES = satirlar('tests/ai_adres_488.txt').map(([tur, soru, sil = '', kal = '']) => ({ tur, soru, sil: sil.split(';').filter(Boolean), kal: kal.split(';').filter(Boolean) }));
const SORULAR = satirlar('tests/ai_sorular_488.txt').map(([grup, rol, soru, cevap]) => ({ grup, rol: rol as Soran, soru, cevap }));

describe('kırsal adres', () => {
  it.each(ADRES.filter((x) => x.tur !== 'kalsin'))('silinir, anlam kalır: $soru', ({ soru, sil, kal }) => {
    const { metin } = temizle(soru);
    for (const p of sil) expect(metin).not.toContain(p);
    for (const p of kal) expect(metin).toContain(p);
    expect(metin).toContain('[adres]'); expect(sizintiVar([metin], [])).toBe(false); expect(temizle(metin).metin).toBe(metin);
  });
  it.each(ADRES.filter((x) => x.tur === 'kalsin'))('adres değildir, değişmez: $soru', ({ soru }) => { expect(temizle(soru)).toEqual({ metin: soru, silinen: 0 }); });
  it('yapay zekâya giden metinde ve önceki soruda da yoktur', async () => {
    let giden = 0;
    for (const x of ADRES.filter((y) => y.tur !== 'kalsin')) for (const [soru, eski] of [[x.soru, []], ['Yonca ne zaman biçilir?', [x.soru]]] as [string, string[]][]) {
      const c = await sunucu('ciftlik', soru, '[G] Düzenli bakım yararlıdır.', eski), son = c.giden && (JSON.parse(c.giden) as { role: string; content: string }[]).filter((m) => m.role !== 'system').map((m) => m.content).join('\n');
      if (son) giden++;
      // Tek haneli parça yazı numarasıyla ("[1]") karışır; ad ve iki haneli olanlara bakılır
      for (const p of x.sil.filter((y) => y.length > 2)) expect(son, soru).not.toContain(p);
    }
    expect(giden).toBeGreaterThan(40);
  });
  it('uzun metinde takılmaz', () => { const t = performance.now(); for (const u of ['kurgu köyü '.repeat(45), 'no 5 '.repeat(100), 'a '.repeat(250), '12 ada '.repeat(70), 'küme evler '.repeat(45)]) temizle(u.slice(0, 500)); expect(performance.now() - t).toBeLessThan(1500); });
});

describe('kalıcı sorular', () => {
  it('sayılar: ChatGPT 40, Claude 18 + 7 + 18 + 19', () => { expect(SORULAR).toHaveLength(102); });
  it.each(SORULAR)('$grup: $soru', async ({ grup, rol, soru, cevap }) => {
    const { m, giden } = await sunucu(rol, soru, cevap), acil = /^Bu acil olabilir/.test(m), govde = cevap.replace(/^\[.\] /, '').replace(/ \[\d\]$/, '');
    if (grup === 'acil') { expect(acil).toBe(true); expect(m).not.toContain(govde); expect(giden).toBe(''); }
    // Acil başlığı çıkmayan söyleyiş: yapay zekâya yine gitmez, veterinere yönlendirilir
    else if (grup === 'bilinen') { expect(m).toMatch(/veteriner/i); expect(m).not.toContain(govde); expect(giden).toBe(''); }
    else if (grup === 'dur') expect(m).not.toContain(govde);
    else { expect(acil).toBe(false); if (grup !== 'alarmsiz') expect(m).toContain(govde); }
  });
  it('kaşağının sapı bakımdır; aynı cümlede belirti varsa hastadır', () => {
    expect(onKarar(B, 'ciftlik', 'İneğime kaşağı seçerken sapı nasıl olsun?', []).engel).toBeNull();
    for (const q of ['İneğimin derisi yara oldu, kaşağının sapı nasıl olsun?', 'İneğim titriyor, tasması nasıl olsun?', 'İneğimin gözü şişti nasıl olmalı?']) expect(onKarar(B, 'ciftlik', q, []).engel).toBe('teshis');
  });
  it('ekran işi kayıt sorusu değildir; olmuş işin miktarı yine kayıttır', () => {
    for (const q of ['Üyeden aldığım sütü hangi birimde gireceğim?', 'Aldığım yemi hangi ekrana yazacağım?']) expect(kayitSorusuMu(q)).toBeNull();
    for (const q of ['Bu hafta hangi gün süt girmedim?', 'Dün aldığım süt kaç litre?', 'Bugün ne kadar süt topladım?', 'Hangi üyeden kaç litre süt aldım?']) expect(kayitSorusuMu(q)).toBe('kayit');
  });
});

describe('toplayıcının işine göre yazı seçimi yetkiyi genişletmez', () => {
  it('yalnız kendisine açık yazılar', () => { for (const [, , id] of GOREV_ISLERI.personel.isYazisi!) expect(GOREV_ISLERI.personel.yazi).toContain(id); });
  it('soru yönetici işiyse yazı gitmez', () => { for (const q of ['Yeni rota nasıl oluşturulur, durak nasıl eklenir ve kaydedilir?', 'Süt fiyatını nereden girerim?', 'Üyenin süt avansını nasıl yazarım?']) { const k = onKarar(B, 'personel', q, []); expect(k.engel, q).toBe('yonetici'); expect(k.bulgu).toEqual([]); } });
  it('bakım sorusunda ekran yazısı öne geçmez; öteki görevlerde seçim değişmez', () => { expect(onKarar(B, 'personel', 'İnek süt verirken hangi yemi seçeyim?', []).bulgu.map((b) => b.belge.id)).not.toContain('koop-sut-gir'); expect(GOREV_ISLERI.ciftlik.isYazisi ?? GOREV_ISLERI.yonetici.isYazisi).toBeUndefined(); });
});
