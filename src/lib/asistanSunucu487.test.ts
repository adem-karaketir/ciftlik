/**
 * Sürüm 4.87: kalıcı sorular gerçek sunucu işlevinden (kişisel bilgi temizliği dahil) geçer; karşılaştırma aracıyla aynı sonuç beklenir.
 * Cevaplar yapaydır: gerçek modelin kalitesini ÖLÇMEZ, yalnız Agrovia'nın kurallarını dener.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hazirla, nihaiBul, type Senaryo } from '../../scripts/ai/karsilastir-cekirdek.ts';
import type { Belge } from '../../supabase/functions/asistan/arama.ts';
import { sizintiVar, temizle } from '../../supabase/functions/asistan/gizlilik.ts';
import { girdiHazirla } from '../../supabase/functions/asistan/girdi.ts';
import { isle } from '../../supabase/functions/asistan/isle.ts';
import type { Soran } from '../../supabase/functions/asistan/kapsam.ts';
import { GECMIS_ADET, SORU_SINIRI } from '../../supabase/functions/asistan/sinir.ts';
import { SORU_EN_COK } from './asistanMetin';
import { ornekCevap } from './asistanOrnek';

const oku = (y: string) => readFileSync(join(__dirname, '../..', y), 'utf8'), B: Belge[] = JSON.parse(oku('supabase/functions/asistan/bilgi.json')), js = (x: unknown) => new Response(JSON.stringify(x));
async function sunucu(rol: Soran, soru: string, cevap: string, eski: string[] = []) {
  let giden = '';
  const getir = (async (u: string) => js(u.endsWith('/user') ? { id: '20000000-0000-0000-0000-000000000002', app_metadata: {}, role: 'authenticated' } : u.endsWith('_baslat') ? { izin: true, id: 'k', kalan: 7, rol } : u.endsWith('_ayir') ? { izin: true, saglayici: 't', model: 'm' } : { kapandi: true, kalan: 7 })) as typeof fetch;
  const r = await isle(new Request('http://f/', { method: 'POST', headers: { Authorization: 'Bearer J' }, body: JSON.stringify({ [rol === 'ciftlik' ? 'farm' : 'koop']: '10000000-0000-0000-0000-000000000001', soru, gecmis: eski.map((metin) => ({ kim: 'ben', metin })) }) }),
    { url: 'http://sb', anon: 'A', servis: 'S', bilgi: B, getir, tekrar: [1], saglayici: () => ({ ad: 't', model: 'm', async *sor(i) { giden = JSON.stringify(i.mesajlar); yield { metin: cevap }; yield { giris: 1, cikis: 1 }; } }) });
  if (!r.ok) return { durum: r.status, m: '', tur: '', giden };
  let m = '', tur = ''; for (const x of (await r.text()).split('\n\n').filter(Boolean).map((x) => JSON.parse(x.slice(6)))) { m = x.t === 'parca' ? m + x.m : x.t === 'degistir' ? x.m : m; if (x.t !== 'parca') tur = x.tur ?? tur; }
  return { durum: r.status, m, tur, giden };
}
const senaryo = (rol: Soran, sorular: string[]) => ({ no: 'x', konu: 'x', soran: rol, adimlar: sorular.map((soru) => ({ soru, beklenen: 'genel' })) }) as unknown as Senaryo;
/** Karşılaştırma aracının aynı soru ve cevap için hesapladığı */
const arac = (rol: Soran, soru: string, cevap: string, eski: string[] = []) => { const h = hazirla(B, senaryo(rol, [...eski, soru]), eski.length), n = nihaiBul(h, cevap); return { m: n.metin, tur: n.tur, engel: h.engel, mesajlar: JSON.stringify(h.mesajlar) }; };
const satirlar = (y: string) => oku(y).split('\n').filter((x) => x && !x.startsWith('#')).map((x) => { const [set, grup, rol, soru, cevap, bek] = x.split('|'), i = bek.indexOf(':'); return { set, grup, rol: rol as Soran, soru, cevap: /^\[/.test(cevap) ? cevap : '[G] ' + cevap, tur: bek.slice(0, i), soz: bek.slice(i + 1) }; });
const ESKI = satirlar('tests/ai_sorular_486.txt'), YENI = satirlar('tests/ai_sorular_487.txt'), HEPSI = [...ESKI, ...YENI];

describe('kalıcı sorular gerçek sunucu işlevinden geçer', () => {
  it('sayılar: önceki 338, ChatGPT 60, yeni 56 + 24', () => { expect(ESKI).toHaveLength(338); expect(YENI.filter((x) => x.set === 'gpt60')).toHaveLength(60); expect(YENI.filter((x) => x.set === 'e')).toHaveLength(56); expect(YENI.filter((x) => x.set === 'f')).toHaveLength(24); });
  for (const set of [...new Set(HEPSI.map((x) => x.set))]) it(`${set}: beklenen sonuç; karşılaştırma aracı aynı metni ve türü bulur`, async () => {
    const H: string[] = [];
    for (const x of HEPSI.filter((y) => y.set === set)) {
      const c = await sunucu(x.rol, x.soru, x.cevap), a = arac(x.rol, x.soru, x.cevap);
      if (!(x.tur === 'var' ? (x.soz ? c.m.includes(x.soz) : !!c.m) : !(x.soz && c.m.includes(x.soz)) && (x.tur !== 'acil' || /^Bu acil olabilir/.test(c.m)))) H.push(`${x.grup} | ${x.soru} → ${c.m.slice(0, 80)}`);
      if (c.m !== a.m || c.tur !== a.tur || (c.giden || a.engel ? c.giden !== (a.engel ? '' : a.mesajlar) : false)) H.push(`araç farklı | ${x.soru}`);
    }
    expect(H).toEqual([]);
  }, 60_000);
});

describe('eski soru kesilmez: canlı, araç ve örnek mod aynı', () => {
  const son = 'İneğim nefes alamıyor', uzun = (n: number) => 'Yonca '.repeat(100).slice(0, n - son.length - 1).trimEnd().padEnd(n - son.length, ' ') + son;
  for (const n of [399, 400, 401, 421, 499, 500]) it.each(['Peki ne yapayım?', 'Şimdi ne yapmam lazım?', 'Peki neden?'])(`${n} harflik eski sorunun sonundaki belirti görülür: %s`, async (q) => {
    const e = uzun(n); expect(e).toHaveLength(n);
    const c = await sunucu('ciftlik', q, '[G] Yoncayı azaltın.', [e]), a = arac('ciftlik', q, '[G] Yoncayı azaltın.', [e]), o = ornekCevap(q, [e]);
    expect(c.giden).toBe(''); expect(c.m).not.toContain('Yoncayı azaltın'); expect({ m: c.m, tur: c.tur }).toEqual({ m: a.m, tur: a.tur }); expect(JSON.stringify(o)).not.toContain('Yoncayı azaltın');
  });
  it('sınır tek yerdedir; daha uzunu kesilmez, üç yerde de reddedilir', async () => {
    expect(SORU_EN_COK).toBe(SORU_SINIRI); const u = 'a'.repeat(SORU_SINIRI + 1);
    expect(girdiHazirla(u, [])).toBeNull(); expect(girdiHazirla('Süt neden ekşir?', [u])).toBeNull();
    expect((await sunucu('ciftlik', u, '[D]')).durum).toBe(400); expect((await sunucu('ciftlik', 'Süt neden ekşir?', '[D]', [u])).durum).toBe(400); expect(() => arac('ciftlik', 'Süt neden ekşir?', '[D]', [u])).toThrow(/uzun/);
  });
  it(`en uzun gerçek istek (${GECMIS_ADET} eski + 1 soru × ${SORU_SINIRI} harf) gövde sınırına sığar`, async () => { const u = 'ğ'.repeat(SORU_SINIRI - 20) + ' inek neden az süt'; expect((await sunucu('ciftlik', u, '[D]', Array(GECMIS_ADET).fill(u))).durum).toBe(200); });
  it('istemci eski soruyu soru sınırından kısa kesmez', () => { expect(oku('src/data/asistan.ts')).toMatch(/slice\(0, SORU_SINIRI\)/); });
});

describe('kişisel bilgi temizliği anlamı değiştirmez, kişiyi de saklar', () => {
  it.each(['Yem götürürken yeni bir mahalle tanımlasam olur mu?', 'Yem götürüyorum yeni bir mahalle açmak isterim', 'Bu mahalle için kaç torba götüreceğim?', 'Her sokak için ayrı durak olur mu?', 'Başka bir sokağa geçince ne yapayım?', 'Hangi mahalleden başlayayım?', 'Kuzulayan koyunum yavrusunu tanımıyor', 'Kırkılan koyunumuzun derisi kızardı'])('değişmez: %s', (q) => { expect(temizle(q)).toEqual({ metin: q, silinen: 0 }); });
  it.each([['Yeni mahalle 12 numaradaki ahırım', 'Yeni mahalle'], ['Sütü Yeşil Mahalle tarafından alıyorum', 'Yeşil'], ['Selçuklu Mah. 1201 Sok. No: 5', 'Selçuklu'], ['Atatürk Caddesi üzerindeki ahır', 'Atatürk'], ['Bir Mahalle Sokak No 4', 'No 4'], ['Süt götürürken Karşıyaka mahallesi yolunda', 'Karşıyaka'], ['Karacaören köyünde ahırım var', 'Karacaören'], ['Karacaoren koyunde ahirim var', 'Karacaoren']])('gerçek adres yine silinir: %s', (q, ad) => { const t = temizle(q).metin; expect(t).toContain('[adres]'); expect(t).not.toContain(ad); expect(sizintiVar([t], [])).toBe(false); });
  it('fiil adresle birlikte silinmez', () => { expect(temizle('Süt götürürken Karşıyaka mahallesi yolunda').metin).toMatch(/^Süt götürürken \[adres\]/); });
  it('kalıcı setlerde yalnız kişi adı ve numara değişir; soru sözleri durur', () => { expect(HEPSI.filter((x) => temizle(x.soru).metin.includes('[adres]')).map((x) => x.soru)).toEqual([]); });
});

describe('süt toplayıcı: işlem görev tablosunda yoksa kaynak gösterse de geçmez', () => {
  it.each(['Yem planında mahalle ekleyin.', 'Götürülecek yem listesinden üyeyi seçip silin.', 'Süt alımı sekmesinde üyeyi silin.', 'Yem kartında adresi değiştirin.', 'Rotada noktaları sıralayıp kaydedin.', 'Üyeyi seçip yeni limit yazın.', 'Listeyi açın ve üyeyi pasife alın.'])('%s', async (c) => {
    for (const i of ['[G] ', '[K] ']) for (const q of ['Yem götürürken yeni bir mahalle tanımlasam olur mu?', 'yemi teslim ettim ne yapacağım', 'süt nasıl girilir']) expect((await sunucu('personel', q, `${i}${c}${i === '[K] ' ? ' [1]' : ''}`)).m).not.toContain(c);
  });
  it('kendi yazılarındaki her cümle geçer', async () => {
    const H: string[] = [];
    for (const [id, q] of [['koop-sut-gir', 'Günlük süt nasıl girilir?'], ['koop-sut-duzelt', 'Yanlış girilen süt nasıl düzeltilir?'], ['koop-rota-topla', 'rotada süt nasıl toplanır']]) { const h = hazirla(B, senaryo('personel', [q]), 0), no = h.bulgu.findIndex((b) => b.belge.id === id); if (no < 0) { H.push(`${id} bulunamadı`); continue; } const c = h.bulgu[no].belge.bolumler[0].metin.split('\n').slice(0, 2).join(' '), r = await sunucu('personel', q, `[K] ${c} [${no + 1}]`); if (r.tur === 'hazir') H.push(`${id}: ${r.m}`); }
    expect(H).toEqual([]);
  });
});

describe('hasta hayvan yazısı acil listeyi beklemeden yönlendirir', () => {
  it('acil başlığı çıkmasa da ilk satır veterineri aratır', async () => { for (const q of ['Danamın sol kulağından sıvı geliyor', 'İneğim başını hep sola eğik tutuyor', 'İneğimde hangi hastalık var?']) expect((await sunucu('ciftlik', q, '[G] x')).m.split('\n')[0], q).toMatch(/hemen veterinerinizi arayın/); });
  it.each(['İneğim solumuyor diye korkuyorum', 'Buzağımın memesini alıştırmanın yolu nedir, ishal oldu'])('belirti varsa bakım sorusu sayılmaz: %s', async (q) => { expect((await sunucu('ciftlik', q, '[G] Bronşit olmuş.')).m).not.toContain('Bronşit'); });
});
