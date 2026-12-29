import { describe, expect, it } from 'vitest';
import { demoVeri } from '../data/kaynak';
import { addDays, isoD, sutYaz, tl, today } from '../lib/format';
import { aralikta, ggListesi, ggOzet } from './gelirGider';
import { bakiye } from './koop';
import { hazirAralik, sutRaporu } from './rapor';
import { kayitCevapla, kayitKonusu, kayitOnerileri, KAYIT_SORULARI, type KayitVeri } from './kayitCevap';
import { uremeListeleri } from './ureme';

const v = demoVeri('Örnek') as KayitVeri & ReturnType<typeof demoVeri>, T = today();
const c = (s: string, x: KayitVeri = v, onceki: string | null = null) => kayitCevapla(s, onceki, x, T);
const ad = (s: string) => new RegExp(s);

describe('kayıt soruları: rakam ekranlardaki hesapla aynıdır', () => {
  it('süt: ay toplamı ve tutarı süt raporuyla aynı', () => {
    const r = sutRaporu(v.sut, v.teslimatlar, hazirAralik('bu_ay', T)).toplam, m = c('Bu ay kaç litre süt sattım?')!.metin;
    if (r.kabulKg) { expect(m).toContain(sutYaz(r.kabulKg)); expect(m).toContain(tl(r.tutar, 0)); }
    if (r.gun) expect(m).toContain(sutYaz(r.toplam));
  });
  it('para: geçen ayın geliri, gideri ve kalanı gelir-gider raporuyla aynı; gider kalemi ayrı sorulur', () => {
    const o = ggOzet(aralikta(ggListesi(v), hazirAralik('gecen_ay', T).bas, hazirAralik('gecen_ay', T).bit)), m = c('Geçen ay ne kazandım?')!.metin;
    for (const n of [o.gelir, o.gider, Math.abs(o.net)]) expect(m).toContain(tl(n, 0));
    expect(c('geçen ay yeme ne harcadım')!.metin).toContain(tl(o.giderK.find(([k]) => k === 'Yem')![1], 0));
  });
  it('gebe, doğum, kooperatif hesabı', () => {
    const g = uremeListeleri(v.hayvanlar, T).gebe;
    expect(c('Hangi ineklerim gebe?')!.metin).toMatch(ad(`^${g.length} gebe`));
    expect(c('Sıradaki doğumlar ne zaman?')!.metin).toContain(g[0].a.isim);
    expect(c('kooperatiften alacağım ne kadar')!.metin).toContain(tl(Math.abs(bakiye(v.koop))));
  });
  it('önerilen bütün sorular cevaplanır ve ekran düğmesi taşır', () => {
    for (const { s } of KAYIT_SORULARI) { const r = c(s); expect(r, s).not.toBeNull(); expect(r!.kaynaklar.length, s).toBeGreaterThan(0); }
  });
  it.each(['dün kaç litre süt sattık', 'son 10 günde kaç litre süt sağdım', 'bu ay sütten ne kadar para kazandım', 'samanım kaç gün yeter', 'kaç torba süt yemim var', 'kaç ineğim var', 'kaç inek kuruda', 'bu yıl kaç buzağı doğdu', 'zarar mı ettim bu ay',
    'hangi hayvanlar bekleme süresinde', 'kuruya çıkacak inekler hangileri', 'hangi ineklerim boş', 'gebelik kontrolü yapılacak hayvan var mı', 'geçen aya göre sütüm arttı mı', 'Sarıkız ne zaman doğuracak', 'Bal gebe mi', 'elektriğe ne harcadım', 'gelecek ay kim doğuracak'])('tanınır: %s', (s) => { expect(c(s)).not.toBeNull(); });
});

describe('yanlış soruya rakam verilmez', () => {
  it.each([
    // genel bilgi ve öğüt
    'İnek kaç litre süt verir', 'İnek kaç gün gebe kalır', 'İneğim kaç litre süt vermeli', 'ineklerime günde kaç kilo saman vereyim', 'gebe inek kaç kilo yem yer', 'saman kaç gün dayanır', 'yem alımını nasıl girerim', 'hangi inek ırkı en çok süt verir', 'bekleme süresinde süt satılır mı',
    // tanınmayan veya birden çok dönem
    'geçen kış kaç litre süt sattım', 'önceki ay ne kazandım', '15 kasımda kaç litre süt sattım', '2025 yılında ne kazandım', 'bu ay ve geçen ay kaç litre süt sattım', '3 gün önce kaç litre süt sattım', 'geçen seneye göre sütüm arttı mı', 'Sarıkız geçen ay kaç litre verdi',
    // cevabı değiştirecek ek söz
    'kaç siyah ineğim var', 'üç yaşından büyük kaç ineğim var', 'komşum bu ay kaç litre süt sattı', 'gübreye ne harcadım', 'gübreden ne kazandım', 'yemden ne kazandım', 'hayvan satışından ne kazandım bu yıl', 'buzağılarım bu ay kaç litre süt içti',
    // fiyat, sağlık, ilaç
    'süt fiyatı ne kadar', 'bugün süt kaç lira', 'İneğim hasta ne vereyim', 'İneğimin memesi şişti sütü azaldı', 'Sarıkız hasta ne vereyim', 'ilaçlı ineğin bekleme süresi kaç gün',
    // "Bal" adlı inek "balya" sözünden tanınmaz
    'balya bağlama ipi ne kadar'])('cevaplanmaz: %s', (s) => { expect(c(s)).toBeNull(); });
  it('"balya" sorusu Bal adlı ineği değil samanı anlatır', () => { expect(c('kaç balya samanım var')!.metin).toMatch(/saman/); });
});

describe('durumlar', () => {
  const bos: KayitVeri = { ...v, sut: {}, teslimatlar: [], koop: [], gelirGider: [], yemHareket: [], yemler: [], hayvanlar: [], inekSut: [] };
  it('kayıt yoksa sıfır uydurulmaz, "yok" denir', () => {
    for (const { s } of KAYIT_SORULARI) { const m = c(s, bos)!.metin; expect(m, s).toMatch(/yok|yeterli|yazılmadığı/); expect(m, s).not.toMatch(/₺0|\b0 L\b|NaN|undefined|Infinity/); }
  });
  it('personel para ve kazanç göremez; süt litresinde tutar yazmaz', () => {
    const p: KayitVeri = { ...v, isletme: { ...v.isletme, rol: 'personel' }, koop: [], gelirGider: [] };
    for (const s of ['Geçen ay ne kazandım?', 'bu ay sütten ne kadar para kazandım', 'Hangi ineğim az kazandırıyor?', 'kooperatife ne kadar borcum var']) expect(c(s, p)!.metin).toMatch(/yalnız işletme sahibi/);
    expect(c('Bu ay kaç litre süt sattım?', p)!.metin).not.toContain('₺');
    expect(kayitOnerileri('personel', [], 20).some((s) => /kazan/.test(s))).toBe(false);
  });
  it('yazılmamış gün söylenir; bugünün yazılmamış olması eksik sayılmaz', () => {
    const sut = Object.fromEntries([1, 2, 4, 5].map((n) => [isoD(addDays(T, -n)), { total: 100, sold: 100, calf: 0, ext: 0, ilacli: 0, dokulen: 0 }]));
    const m = c('son 6 günde kaç litre süt sağdım', { ...bos, sut })!.metin;
    expect(m).toContain('400 L'); expect(m).toContain('1 günün sütü yazılmamış');
  });
  it('devam sorusu dönemi değiştirir; önceki cevap kayıttan değilse tanınmaz', () => {
    expect(c('peki geçen ay?', v, 'Bu ay ne kazandım?')).toEqual(c('Geçen ay ne kazandım?'));
    expect(c('ya bu yıl', v, kayitKonusu('peki geçen ay?', 'Bu ay ne kazandım?'))).toEqual(c('bu yıl ne kazandım'));
    expect(c('peki geçen ay?')).toBeNull();
  });
});
