import { describe, expect, it } from 'vitest';
import { asiHatirlatmalari } from '../asi';
import { demoVeri } from '../../data/kaynak';
import { addDays, isoD, nf, tl, today } from '../../lib/format';
import { ggListesi, ggOzet, aralikta } from '../gelirGider';
import { hatirlatmalar } from '../hatirlatma';
import { uremeBilgi } from '../hayvan';
import { hazirAralik, inekSutRaporu, sutRaporu } from '../rapor';
import { cevapla } from './cevap';
import { KONULAR, ORNEK_SORULAR, sorguCikar, sorguDogrula, type Konu, type Sorgu } from './sorgu';

const v = demoVeri('Örnek'), T = new Date(2026, 11, 23);
const sor = (s: string, t = T) => sorguCikar(s, v, t);
const q = (s: string, t = today()): Sorgu => { const a = sorguCikar(s, v, t); if (!a.tamam) throw new Error(`${s}: ${a.neden} ${a.kelimeler}`); return a.sorgu; };

describe('soruyu anlama', () => {
  const DOGRU: [string, Konu, string?, string?][] = [
    ['Bugün kaç litre süt aldık?', 'sut', 'bugün'], ['aşı zamanı gelen hayvanlar', 'asi'], ['papatyanın aşısı ne zaman', 'asi'], ['bu ay kim kuruya çıkacak', 'kuruya'], ['kurudaki inekler', 'sayi', undefined, 'kuru'], ['gebelik kontrolü gereken inekler', 'gebelikKontrol', undefined, 'inek'], ['kızgınlık beklenen inekler', 'kizginlik', undefined, 'inek'], ['benekli en son ne zaman tohumlandı', 'tohumTarihi'], ['süt fiyatı ne kadar', 'sutFiyat'], ['sütün litresi kaç lira', 'sutFiyat'], ['Benekli kaç kilo', 'agirlik'], ['benekli kaç kilo süt verdi', 'inekSut'], ['bugün ne yapmalıyım', 'isler'], ['bugün ne iş var', 'isler'], ['yapılacak işler', 'isler'], ['kooperatif sütümü eksik mi yazmış', 'teslim'], ['geçen ay süt teslimatım tam mı', 'teslim', 'geçen ay (Kasım 2026)'], ['DÜN NE KADAR SÜT VERDİ', 'sut', 'dün'], ['Geçen ay toplam kaç litre süt sağdık?', 'sut', 'geçen ay (Kasım 2026)'], ['son 7 gün ortalama süt', 'sut', 'son 7 gün'],
    ['son iki haftada ineklerim ne kadar süt verdi', 'sut', 'son 2 hafta'], ['kasım ayında kaç litre süt sattık', 'sutSatis', 'Kasım 2026'], ['Son 7 günde en çok süt veren 5 inek', 'enCokSut', 'son 7 gün'], ['en az süt veren inekler', 'enAzSut', 'son 30 gün'],
    ['sütü düşen inek var mı', 'sutDusen'], ['kaç ineğim var', 'sayi', undefined, 'inek'], ['kac inegim var', 'sayi', undefined, 'inek'], ['kaç tane sağmal var', 'sayi', undefined, 'sagmal'], ['tedavide kaç hayvan var', 'sayi', undefined, 'tedavi'],
    ['gebe düveler hangileri', 'gebeler', undefined, 'duve'], ['kaç sağmal gebe', 'gebeler', undefined, 'sagmal'], ['kim doğuracak', 'dogumYaklasan'], ['Benekli ne zaman doğuracak', 'dogumYaklasan'], ['boş inekler', 'boslar', undefined, 'inek'],
    ['hangi inekler bekleme süresinde', 'bekleme', undefined, 'inek'], ['yemim kaç gün yeter', 'yemYeter'], ['yem kaç gün gider', 'yemYeter'], ['yem gideri ne kadar', 'yemGider', 'bu ay'], ['süt yemi kaç gün yeter', 'yemYeter'], ['yonca ne kadar kaldı', 'yemStok'],
    ['bu ay ne kadar kazandım', 'kar', 'bu ay'], ['gelir gider', 'kar'], ['2025 geliri', 'gelir', '2025 yılı'], ['süt parası ne kadar', 'sutSatis', 'bu ay'], ['yem parası', 'yemGider'], ['Papatya gebe mi', 'hayvan'], ['Papatya kaç yaşında', 'hayvan'], ['silaj kaç gün yeter', 'yemYeter'], ['kaç inek sağılıyor', 'sayi', undefined, 'sagmal'], ['sürüdeki hayvan sayısı', 'sayi', undefined, 'hepsi'], ['yakında kim doğuracak', 'dogumYaklasan'], ['geçen ay ne kadar harcadım', 'gider', 'geçen ay (Kasım 2026)'], ['kar mı ettim zarar mı', 'kar', 'bu ay'], ['kooperatiften alacağım ne kadar', 'koopBakiye'], ['bu yıl kaç buzağı doğdu', 'dogum', 'bu yıl'],
    ['geçen yıl kaç buzağı öldü', 'olum', 'geçen yıl (2025)', 'buzagi'], ['kaç hayvan sattım', 'satis', 'bu yıl', 'hepsi'], ['Sarıkız', 'hayvan'], ["Sarıkız'ın sütü ne kadar", 'inekSut'], ['0004 nasıl', 'hayvan'],
  ];
  for (const [s, konu, donem, grup] of DOGRU) it(`"${s}" → ${konu}`, () => {
    const a = sor(s); expect(a).toMatchObject({ tamam: true, sorgu: { konu } });
    if (a.tamam) { if (donem) expect(a.sorgu.donem.ad).toBe(donem); expect(a.sorgu.grup).toBe(grup); }
  });

  // Yanlış anlayıp rakam vermektense reddedilir. Her biri, bir kelimesi yok sayılsaydı YANLIŞ cevap verilecek bir sorudur.
  const RED = ['Gebe olmayan inekler', 'sütü artan inekler', 'hasta hariç sağmal sayısı', '5 litreden az veren inekler', 'Holstein ineklerim kaç tane', 'ocak ve şubat süt toplamı', 'en çok kazandıran inek', 'yem fiyatı ne kadar', 'geçen ay süt fiyatı ne kadar', 'süt fiyatı artacak mı', 'süt kaç para', 'aşısı olan inekler', 'aşısı olmayan inekler', 'geçen ay kaç aşı yaptık', 'bugün aşı var mı', 'kuruya çıkan inekler', 'kaç inek tohumladık', 'papatya kaç kere tohumlandı', 'en ağır hayvan', 'papatya kaç kilo yem yiyor', 'kızgınlık göstermeyen inekler', 'kaç inek gebe kaldı',
    'Papatya neden süt vermiyor', 'Benekli sütü neden azaldı', 'geçen ay süt neden azaldı', 'mastitis nasıl tedavi edilir', 'en çok süt veren inekleri satayım mı', 'yarın ne kadar süt alırım', 'geçen ay kaç ineğim vardı', 'geçen ay kaç sağmal vardı', 'inek başına süt', 'kardeşimin kaç ineği var', 'en yaşlı ineğim hangisi',
    'tosunlara ne kadar yem verdim', 'komşunun sütü ne kadar', 'sütten ne kadar para aldım', 'kaç kilo inek', 'Benekli Papatya süt', 'son 0 gün süt', '', '???'];
  for (const s of RED) it(`reddeder: "${s}"`, () => expect(sor(s).tamam).toBe(false));
  it('ekrandaki örnek soruların hepsi cevaplanır', () => { for (const s of ORNEK_SORULAR) expect(cevapla(q(s), { ...v, hatirlatmalar: hatirlatmalar(v.hayvanlar, v.yemler, {}) }).durum, s).toBe('tamam'); });
  it('anlaşılmayan kelime olduğu gibi söylenir', () => expect(sor('Holstein ineklerim kaç tane')).toEqual({ tamam: false, neden: 'kelime', kelimeler: ['Holstein'] }));
  it('"oldu" ile "öldü" karışmaz', () => { expect(sor('kaç buzağım oldu')).toMatchObject({ neden: 'belirsiz' }); expect(sor('kaç buzağım öldü')).toMatchObject({ sorgu: { konu: 'olum' } }); });
  it('küpe sonu birden çok hayvana uyarsa sorulur, birine karar verilmez', () => {
    const [a, b] = v.hayvanlar, iki = { ...v, hayvanlar: [{ ...a, kupe: 'TR34 110004', isim: '' }, { ...b, kupe: 'TR06 220004', isim: '' }] };
    expect(sorguCikar('0004 nasıl', iki, T)).toMatchObject({ tamam: false, neden: 'hayvan' }); expect(sorguCikar('110004 nasıl', iki, T)).toMatchObject({ sorgu: { hayvanId: a.id } });
  });
  it('iki yeme uyan ad sorulur', () => { const y = { ...v, yemler: [{ id: 'a', ad: 'Buğday samanı' }, { id: 'b', ad: 'Arpa samanı' }] }; expect(sorguCikar('saman kaç gün yeter', { ...y, yemler: [{ id: 'a', ad: 'Saman buğday' }, { id: 'b', ad: 'Saman arpa' }] }, T)).toMatchObject({ neden: 'yem' }); expect(sorguCikar('arpa samanı kaç gün yeter', y, T)).toMatchObject({ sorgu: { yemId: 'b' } }); });
});

// Codex'in 23 Aralık 2026 saldırısında yanlış cevaplanan sorular; bir daha yanlış cevap verilemez
describe('Codex incelemesi: yanlış cevaplananlar', () => {
  const RET = ['sağmal sütü kaç', 'bu ay toplamda en çok süt veren inek', 'en çok süt veren kaç inek var', 'lale kaç tane var', 'ahırda duman var mı', 'mavi olan kaç tane', 'pamuk ne kadar', 'duman var', 'Bal aldım', 'Lale ne zaman', 'Duman çıktı mı',
    'inek ve düve kaç tane', 'inek ve buzağılar toplam kaç', 'kaç inek kaç dana var', 'inek ve tosun toplam', 'gebe inek ve düveler', 'boş inek ve düve kaç', 'inek ve gebe hayvan kaç', 'inek ve dana sattık kaç tane', 'sütü olan inekler', 'hangi ineğin sütü var', 'kaç buzağı ölmedi', 'kaç hayvan ölür', 'ne kadar verdim', 'hangi yem bitti'];
  for (const s of RET) it(`cevap vermez: "${s}"`, () => expect(sor(s).tamam).toBe(false));
  const SEC: [string, RegExp][] = [['doğumlar bu ay', /Bu yıl kaç buzağı doğdu\?.*Bu ay kim doğuracak\?/], ['kac buzagi oldu', /Kaç buzağım var\?/], ['ilaçlı süt ne kadar', /bekleme süresinde/], ['kaç gün yeter', /Yemim kaç gün yeter\?/], ['ne kadar kaldı', /Yem/], ['borcum ne kadar', /Kooperatiften alacağım ne kadar\?/], ['hesap ne oldu', /Kooperatif/], ['alacak var mı', /Kooperatif/], ['bu ay ne kadar süt verdik', /Bu ay kaç litre süt sağdık\?.*Bu ay kaç litre süt sattık\?/]];
  for (const [s, re] of SEC) it(`seçenek sorar: "${s}"`, () => { const a = sor(s); expect(a).toMatchObject({ tamam: false, neden: 'belirsiz' }); if (!a.tamam) { expect(a.secenek!.join(' ')).toMatch(re); for (const x of a.secenek!) expect(sor(x), x).toMatchObject({ tamam: true }); } });
  it('istenen aralıklar korunur', () => {
    expect(sor('geçen ayla sütü karşılaştır')).toMatchObject({ sorgu: { donem: { ad: 'bu ay' }, kiyasDonem: { bas: '2026-11-01' } } });
    expect(sor('geçen yıla göre kâr')).toMatchObject({ sorgu: { donem: { ad: 'bu yıl' }, kiyasDonem: { bas: '2025-01-01', bit: '2025-12-31' } } });
    expect(sor('Bal geçen haftaya göre dün süt arttı mı')).toMatchObject({ sorgu: { konu: 'inekSut', donem: { ad: 'dün' }, kiyasDonem: { bas: '2026-12-14', bit: '2026-12-20' } } });
    expect(sor('bugün kim doğuracak')).toMatchObject({ sorgu: { sonGun: '2026-12-23' } }); expect(sor('en az süt veren bir inek göster')).toMatchObject({ sorgu: { adet: 1 } });
  });
  it('tedavideki inekler kesişimdir; tür çelişkisi söylenir', () => {
    expect(sor('tedavide kaç inek var')).toMatchObject({ sorgu: { konu: 'sayi', grup: 'tedavi', grup2: 'inek' } });
    const H = [{ ...v.hayvanlar.find((a) => a.lakt === 'Sağmal')!, saglik: 'Tedavide' as const }, { ...v.hayvanlar.find((a) => a.cins === 'E')!, saglik: 'Tedavide' as const }]; expect(cevapla(q('tedavide kaç inek var'), { ...v, hayvanlar: H }).sonuc).toBe('Sürüde 1 tedavide görünen inek var.');
    const c = cevapla(q('Bal düve ne zaman doğuracak'), v); expect(c.durum).toBe('tamam'); expect(c.eksik.join()).toMatch(/düve olarak görünmüyor/);
  });
  it('karşılaştırmada toplamlar ve tutarlar da yazılır', () => { const c = cevapla(q('geçen aya göre bu ay toplam süt farkı'), v); expect(c.satirlar.some((s) => s.ad === 'Karşılaştırılan dönem, toplam')).toBe(true); expect(cevapla(q('geçen aya göre süt satış kaç lira arttı'), v).sonuc.match(/₺/g)).toHaveLength(2); });
  it('nereden geldiği yazılmayan buzağı söylenir', () => expect(cevapla(q('bu yıl kaç buzağı doğdu'), v).eksik.join()).toMatch(/nereden geldiği kartında yazmıyor/));
});

describe('dönem', () => {
  const D = (s: string, t = T) => { const d = q(`${s} süt`, t).donem; return [d.bas, d.bit]; };
  it('gün, hafta, ay sınırları', () => {
    expect(D('bu hafta')).toEqual(['2026-12-21', '2026-12-23']); expect(D('geçen hafta')).toEqual(['2026-12-14', '2026-12-20']); expect(D('son 7 gün')).toEqual(['2026-12-17', '2026-12-23']);
    expect(D('geçen ay', new Date(2026, 0, 31))).toEqual(['2025-12-01', '2025-12-31']); expect(D('şubat', new Date(2028, 4, 1))).toEqual(['2028-02-01', '2028-02-29']); expect(D('son 1 ay', new Date(2026, 2, 31))).toEqual(['2026-03-01', '2026-03-31']);
    expect(D('kasım 2025')).toEqual(['2025-11-01', '2025-11-30']); expect(D('bu hafta', new Date(2026, 11, 27))[0]).toBe('2026-12-21');
  });
  it('gelmemiş ay geçen yılındır; gelecek yıl istenirse reddedilir', () => { expect(D('aralık', new Date(2026, 5, 1))).toEqual(['2025-12-01', '2025-12-31']); expect(sor('ocak 2027 süt')).toMatchObject({ neden: 'gelecek' }); });
  it('"geçen aya göre" söylenen ayla karşılaştırır', () => expect(q('bu ay süt geçen aya göre arttı mı', T)).toMatchObject({ kiyas: true, donem: { ad: 'bu ay' }, kiyasDonem: { bas: '2026-11-01', bit: '2026-11-30' } }));
  it('söylenmeyen dönem cevapta açıkça yazılır', () => expect(cevapla(q('ne kadar süt'), v).nasil).toMatch(/Dönem söylemediğiniz için son 30 gün alındı/));
});

describe('cevap raporla aynı rakamı verir', () => {
  const ay = hazirAralik('gecen_ay');
  it('süt toplamı ve kayıtsız günler', () => {
    const r = sutRaporu(v.sut, [], ay).toplam, c = cevapla(q('geçen ay süt'), v);
    expect(c.sonuc).toContain(nf(r.toplam, Number.isInteger(r.toplam) ? 0 : 1)); const gun = Math.round((+ay.bit - +ay.bas) / 864e5) + 1;
    if (r.gun < gun) expect(c.eksik.join()).toContain(`${gun} günün ${r.gun} gününde`);
  });
  it('en çok süt veren inekler', () => {
    const A = { bas: addDays(today(), -6), bit: today() }, L = inekSutRaporu(v.inekSut, A).satirlar.filter((s) => v.hayvanlar.find((a) => a.id === s.hayvanId)?.yasam === 'Aktif').sort((a, b) => b.ort - a.ort).slice(0, 3);
    const c = cevapla(q('son 7 günde en çok süt veren 3 inek'), v); expect(c.satirlar.map((s) => s.not)).toHaveLength(3); expect(c.satirlar.map((s) => parseFloat(s.deger.replace(',', '.')))).toEqual(L.map((s) => s.ort));
  });
  it('gelir, gider, kâr', () => {
    const o = ggOzet(aralikta(ggListesi(v), ay.bas, new Date(+ay.bit + 86399e3)));
    expect(cevapla(q('geçen ay gelirim'), v).sonuc).toContain(nf(o.gelir)); expect(cevapla(q('geçen ay giderim'), v).sonuc).toContain(nf(o.gider)); expect(cevapla(q('geçen ay net kar'), v).sonuc).toContain(nf(Math.abs(o.net)));
  });
});

describe('dürüstlük ve yetki', () => {
  const P = { ...v, isletme: { ...v.isletme, rol: 'personel' as const } };
  it('personel hiçbir para bilgisini göremez', () => {
    for (const s of ['bu ay ne kadar kazandım', 'giderim', 'kar', 'yem masrafı', 'kooperatif borcum']) expect(cevapla(q(s), P)).toMatchObject({ durum: 'yetki', satirlar: [] });
    expect(JSON.stringify(cevapla(q('geçen ay kaç litre süt sattık'), P))).not.toMatch(/₺/);
  });
  it('kayıt yoksa sıfır denmez', () => {
    const bos = { ...v, sut: {}, inekSut: [], teslimatlar: [], koop: [], gelirGider: [], yemHareket: [], hayvanlar: [], yemler: [] };
    for (const s of ['geçen ay süt', 'en çok süt veren inek', 'süt sattık', 'gelirim', 'kooperatif borcum', 'yem kaç gün yeter']) expect(cevapla(q(s), bos).durum).toBe('kayit_yok');
  });
  it('ölçümü olmayan sağmal söylenir; ortalama ölçülen günden alınır', () => {
    const a = v.hayvanlar.find((x) => x.lakt === 'Sağmal')!, c = cevapla(q('son 7 günde en çok süt veren inek'), { ...v, inekSut: [{ hayvanId: a.id, tarih: isoD(addDays(today(), -1)), sagim: 'tek', litre: 20, ilacli: false }] });
    expect(c.satirlar[0].deger).toBe('20 L/gün'); expect(c.eksik.join()).toMatch(/sağmal ineğin bu dönemde ölçümü yok/);
  });
  it('okuma sınırına takılan kayıt uyarısı cevaba girer', () => expect(cevapla(q('geçen ay süt'), { ...v, tavan: ['süt günü'] }).eksik.join()).toMatch(/telefona inmemiş/));
  it('karşılaştırılan dönemler eşit uzunlukta değilse para toplamında uyarır', () => expect(cevapla(q('gelir bu ay geçen aya göre', new Date(today().getFullYear(), today().getMonth(), 5)), v, new Date(today().getFullYear(), today().getMonth(), 5)).eksik.join()).toMatch(/uzunluğu farklı/));
  it('hiçbir cevap öğüt vermez ve veriyi değiştirmez', () => {
    const once = JSON.stringify(v); let n = 0;
    for (const konu of KONULAR) { const c = cevapla({ konu, donem: q('son 30 gün süt').donem, hayvanId: v.hayvanlar[1].id, ...(konu === 'giderKalem' ? { kalem: 'Yakıt' } : {}), ...(konu === 'sutSagim' ? { ogun: 'sabah' as const } : {}) }, v); n++; expect(c.sonuc).not.toBe(''); expect(JSON.stringify(c)).not.toMatch(/undefined|NaN|Infinity|satın alın|satmalı|yüzünden/); }
    expect(n).toBe(KONULAR.length); expect(JSON.stringify(v)).toBe(once);
  });
});

describe('rastgele kurulmuş sorular', () => {
  // 4.000 soru × sahip, personel ve kaydı boş çiftlik: çökmez, bozuk sayı yazmaz, personele para göstermez
  it('hiçbir rolde ve boş kayıtta bozulmaz', () => {
    const D = '|bugün|dün|geçen ay|bu ay|geçen hafta|son 7 gün|son 3 ay|kasım|2025|geçen yıl|son 1 gün'.split('|'), O = '|papatya|0004|ineklerim|düveler|buzağı|sağmal inek|gebe düve|kuru|tedavideki inekler|5 inek|yonca'.split('|');
    const K = 'süt|sabah sütü|akşam kaç litre süt|en çok süt veren|sütü düşen|satılan süt|sütüm neden azaldı|gelir|gider|kar|yem masrafı|mazot gideri|veterinere|elektrik faturası|kooperatif borcum|gebe|doğuracak|boş|doğan|ölen|satılan|ilaç bekleme|yem yeter|yem|aşı zamanı|kuruya çıkacak|gebelik kontrolü|kızgın|tohumlandı|süt fiyatı|kilo|yapmalıyım|kooperatif süt eksik yazmış|bilgi|yaşı'.split('|'), E = '|kaç|ne kadar|var mı|hangi|ne zaman|toplam|ortalama|geçen aya göre|litre|lira'.split('|');
    const tam = { ...v, hatirlatmalar: hatirlatmalar(v.hayvanlar, v.yemler, {}) }, personel = { ...tam, isletme: { ...v.isletme, rol: 'personel' as const } }, bosV = { ...tam, sut: {}, inekSut: [], asilar: [], asiTurleri: [], teslimatlar: [], koop: [], gelirGider: [], yemHareket: [], tartimlar: [], hatirlatmalar: [] };
    let s = 12345, cevapli = 0; const r = (n: number) => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };
    for (let i = 0; i < 4000; i++) { const p = [D, O, K, E].map((X) => X[r(X.length)]), soru = [p[r(2) ? 0 : 1], p[2], p[3]].filter(Boolean).join(' '), a = sorguCikar(soru, v); if (!a.tamam) continue; cevapli++;
      for (const x of [tam, personel, bosV]) { const j = JSON.stringify(cevapla(a.sorgu, x)); if (/NaN|undefined|Infinity|Invalid/.test(j) || (x === personel && /₺/.test(j))) throw new Error(`${soru} → ${j.slice(0, 200)}`); } }
    expect(cevapli).toBeGreaterThan(300);
  });
});

describe('aşı, üreme, fiyat ve ağırlık', () => {
  it('süzülen grupta "dışında kalan" sayısı yalnız aynı durumda olanlardır', () => {
    const hepsi = cevapla(q('kızgınlık beklenen hayvanlar'), v), inek = cevapla(q('kızgınlık beklenen inekler'), v), n = Number(/(\d+) hayvan daha/.exec(inek.eksik.join())?.[1] ?? 0); expect(inek.satirlar.length + n).toBe(hepsi.satirlar.length);
    const say = (s: string) => Number(/gelmiş (\d+) hayvan/.exec(s)?.[1] ?? 0), a = cevapla(q('aşı zamanı gelen hayvanlar'), v), b = cevapla(q('aşı zamanı gelen buzağılar'), v); expect(say(b.sonuc) + Number(/(\d+) hayvan daha/.exec(b.eksik.join())?.[1] ?? 0)).toBe(say(a.sonuc)); });
  it('aşı kaydı hiç olmayan hayvan "zamanı gelmiş" sayılmaz ama söylenir', () => { const c = cevapla(q('aşı zamanı gelen hayvanlar'), { ...v, asilar: [] }); expect(c.sonuc).toMatch(/zamanı gelmiş hayvan yok/); expect(c.eksik.join()).toMatch(/hiç kaydı yok/); });
  it('beklenen kızgınlık kesin söylenmez', () => expect(cevapla(q('kızgınlık beklenen inekler'), v).nasil).toMatch(/kızgın olduğunu göstermez/));
  it('ağırlık tahmin edilmez, son tartım tarihiyle söylenir', () => { const t = v.tartimlar[0], a = v.hayvanlar.find((x) => x.id === t.hayvanId)!, son = v.tartimlar.filter((x) => x.hayvanId === a.id).sort((x, y) => y.tarih.getTime() - x.tarih.getTime())[0]; const c = cevapla({ ...q('Benekli kaç kilo'), hayvanId: a.id }, v); expect(c.sonuc).toContain(nf(son.kg, son.kg % 1 ? 1 : 0) + ' kg'); expect(cevapla(q('Benekli kaç kilo'), { ...v, tartimlar: [] }).durum).toBe('kayit_yok'); });
  it('personel süt fiyatını göremez', () => expect(cevapla(q('süt fiyatı ne kadar'), { ...v, isletme: { ...v.isletme, rol: 'personel' } })).toMatchObject({ durum: 'yetki', satirlar: [] }));
  it('kuruya çıkacak listesi üreme hesabıyla aynı', () => { const c = cevapla(q('kuruya çıkacak inekler'), v), n = v.hayvanlar.filter((a) => a.yasam === 'Aktif' && a.lakt === 'Sağmal' && uremeBilgi(a)?.durum === 'Gebe' && (uremeBilgi(a) as { kuru: Date }).kuru <= addDays(today(), 30)).length; expect(c.satirlar).toHaveLength(n); expect(n).toBeGreaterThan(0); });
});

describe('sabah ve akşam sağımı', () => {
  const gun = isoD(today()), dun = isoD(addDays(today(), -1)), S = { total: 100, sold: 100, calf: 0, ext: 0, ilacli: 0, dokulen: 0 };
  it('"bu sabah" bugünün sabahıdır; öğünü ayrılmamış gün katılmaz ve söylenir', () => {
    expect(q('bu sabah kaç litre süt aldık')).toMatchObject({ konu: 'sutSagim', ogun: 'sabah', donem: { bas: gun, bit: gun } }); expect(q('dün akşam kaç litre süt')).toMatchObject({ ogun: 'aksam', donem: { bas: dun, bit: dun } });
    const x = { ...v, sut: { [gun]: { ...S, sabah: 60, aksam: 40 }, [dun]: { ...S, tek: true } } };
    expect(cevapla(q('sabah kaç litre süt sağdık'), x).sonuc).toContain('60'); expect(cevapla(q('dün sabah kaç litre süt'), x).durum).toBe('kayit_yok');
    const c = cevapla(q('son 7 gün akşam sütü'), x); expect(c.sonuc).toContain('40'); expect(c.eksik.join()).toMatch(/1 günün sütü akşam sağımı ayrılmadan/); expect(c.eksik.join()).toMatch(/7 günün 5 gününde/);
  });
  it('iki öğün, karşılaştırma ve inek adıyla birlikte tek rakam vermez', () => { for (const s of ['sabah akşam kaç litre süt', 'sabah sütü geçen aya göre', 'Papatya sabah kaç litre süt verdi', 'yarın sabah kaç litre süt']) expect(sorguCikar(s, v).tamam, s).toBe(false); });
});

describe('gider kalemi', () => {
  const sor = (s: string) => { const a = sorguCikar(s, v); return a.tamam ? cevapla(a.sorgu, v) : a.neden; }, sonuc = (s: string) => { const c = sor(s); return typeof c === 'string' ? c : c.sonuc; };
  it('günlük söz doğru kaleme düşer, rakam Gelir-gider ekranıyla aynıdır', () => {
    const son = (kalem: string) => ggOzet(ggListesi(v)).giderK.find(([k]) => k === kalem)![1];
    expect(sonuc('bu yıl mazota ne kadar harcadım')).toMatch(/Yakıt gideri/); expect(q('elektriğe ne kadar ödedim').kalem).toBe('Elektrik/su'); expect(q('elektrik faturası ne kadar').kalem).toBe('Elektrik/su');
    expect(q('çobana ne kadar ödedim').kalem).toBe('İşçilik'); expect(q('veterinere kaç para verdik').kalem).toBe('Veteriner/ilaç');
    const c = cevapla({ ...q('yakıt gideri'), donem: { bas: '2020-01-01', bit: isoD(today()), ad: 'hepsi', sozlu: true } }, v); expect(c.sonuc).toContain(tl(son('Yakıt'), 0));
  });
  it('kalemi belli olmayan ya da iki kalemli soruya toplam verilmez', () => {
    for (const s of ['su masrafı', 'mazot ve elektrik gideri', 'yem ve mazot gideri', 'bakım masrafı', 'sigorta masrafı', 'mazot hariç gider', 'mazot ne kadar kaldı', 'veterinere borcum ne kadar', 'geçen ay işçilik gideri geçen aya göre']) expect(sor(s), s).toBeTypeOf('string');
  });
  it('başka kaleme yazılmış benzer kayıt söylenir, toplama katılmaz; geniş kalem açıklanır', () => {
    const g = { id: 'x1', d: today(), tur: 'gider' as const, kategori: 'Diğer', tutar: 777, ac: 'Mazot aldım' }, once = cevapla(q('bu yıl mazot gideri'), v), c = cevapla(q('bu yıl mazot gideri'), { ...v, gelirGider: [...v.gelirGider, g] });
    expect(c.sonuc).toBe(once.sonuc); expect(c.eksik.join()).toMatch(/1 kayıt başka kalemde \(Diğer\).*777/); expect(cevapla(q('bu yıl veteriner gideri'), v).eksik.join()).toMatch(/aynı kalemde/);
  });
  it('personele gösterilmez; dışarıdan gelen sorguda kalem denetlenir', () => {
    expect(cevapla(q('mazot gideri'), { ...v, isletme: { ...v.isletme, rol: 'personel' } }).durum).toBe('yetki');
    const d = q('mazot gideri'); expect(sorguDogrula(d, v)).toBeTruthy(); expect(sorguDogrula({ ...d, kalem: 'Kumar' }, v)).toBeNull(); expect(sorguDogrula({ ...d, kalem: undefined }, v)).toBeNull(); expect(sorguDogrula({ ...q('gider'), kalem: 'Yakıt' }, v)).toBeNull();
  });
});

describe('bugünün işleri ve süt teslimi', () => {
  it('üç işten fazlası varsa kalan sayı söylenir; para sözü yok', () => { const H = hatirlatmalar(v.hayvanlar, v.yemler, { [v.yemler[0].id]: 9999 }), c = cevapla(q('bugün ne yapmalıyım'), { ...v, hatirlatmalar: H }); expect(c.satirlar.filter((s) => !s.alt).length).toBeLessThanOrEqual(3); expect(JSON.stringify(c)).not.toMatch(/₺/); if (H.length > 5) expect(c.eksik.join()).toMatch(/hatırlatma daha var/); });
  it('fark kimseye yüklenmez; bugünün yarım kaydı katılmaz', () => { const c = cevapla(q('kooperatif sütümü eksik mi yazmış'), v); expect(c.satirlar.map((s) => s.ad)).toContain('Fark'); expect(c.nasil).toMatch(/hangi kaydın yanlış olduğu söylenemez/); expect(JSON.stringify(c)).not.toMatch(/çal|hile|kooperatif eksik yaz/); });
});

describe('dışarıdan gelen sorgu', () => {
  const iyi = { konu: 'sut', donem: { bas: '2026-12-01', bit: '2026-12-10' } }, d = (x: unknown) => sorguDogrula(x, v, T);
  it('geçerli olan kabul edilir, dönem adı tarihten yazılır', () => expect(d({ ...iyi, donem: { ...iyi.donem, ad: 'geçen yıl' } })).toMatchObject({ donem: { ad: '1 Aralık 2026 – 10 Aralık 2026' } }));
  it('tanınmayan alan, konu, hayvan, tarih, adet reddedilir', () => {
    for (const x of [null, [], 'sut', { ...iyi, sql: 'x' }, { ...iyi, konu: 'sil' }, { ...iyi, donem: { bas: '2026-12-10', bit: '2026-12-01' } }, { ...iyi, donem: { bas: '2026-02-30', bit: '2026-03-01' } }, { ...iyi, donem: { bas: '2026-12-01', bit: '2027-01-01' } },
      { ...iyi, hayvanId: 'baskasi' }, { ...iyi, yemId: 'x' }, { ...iyi, adet: 0 }, { ...iyi, adet: 1.5 }, { ...iyi, kiyas: 'evet' }, { konu: 'inekSut', donem: iyi.donem }, { ...iyi, kiyasDonem: { bas: 'x', bit: 'y' } }, { ...iyi, sonGun: '2020-01-01' }]) expect(d(x)).toBeNull();
  });
});

// Codex'in ikinci saldırısı (23 Aralık 2026 gecesi, 282 soru): 36 yanlış cevabın kökleri
describe('Codex ikinci incelemesi', () => {
  const hat = hatirlatmalar(v.hayvanlar, v.yemler, {}), tam = { ...v, hatirlatmalar: hat }, bak = (s: string, x: typeof tam = tam) => { const a = sorguCikar(s, x); return a.tamam ? cevapla(a.sorgu, x) : a; }, sonuc = (s: string, x = tam) => { const c = bak(s, x); return 'sonuc' in c ? c.sonuc : c.neden; };
  it('yaklaşan aşı "zamanı gelmiş" sayılmaz; geciken ve yaklaşan ayrı istenebilir', () => {
    const c = cevapla(q('bugün aşı zamanı gelen inekler'), v), n = (s: string) => Number(/(\d+) hayvan var/.exec(sonuc(s))?.[1] ?? 0), g = n('aşı günü geciken inekler'), y = n('aşı zamanı yaklaşan inekler');
    expect(c.sonuc).toMatch(/gelmiş \d+ hayvan var: .*Ayrıca \d+ hayvanın zamanı yaklaşıyor/); expect(c.satirlar.every((s) => /bugün|gün geçti/.test(s.not!))).toBe(true); expect(g).toBeGreaterThan(0); expect(y).toBeGreaterThan(0);
    expect(cevapla(q('aşı günü geciken inekler'), v).satirlar.every((s) => /gün geçti/.test(s.not!))).toBe(true); expect(cevapla(q('aşı zamanı yaklaşan inekler'), v).satirlar.every((s) => /gün sonra/.test(s.not!))).toBe(true);
  });
  it('aşı türü söylenirse yalnız o tür', () => { const c = cevapla(q('şap aşısı zamanı gelen hayvanlar'), v); expect(c.sonuc).toMatch(/^Şap aşısı/); expect(c.satirlar.every((s) => s.not!.startsWith('Şap'))).toBe(true); expect(sorguCikar('kuduruk aşısı zamanı gelen hayvanlar', v).tamam).toBe(false); });
  it('gebelik kontrolünde liste başlıktaki sayıyla aynıdır', () => { const c = cevapla(q('bugün gebelik kontrolü var mı'), v), n = Number(/gelmiş (\d+) hayvan/.exec(c.sonuc)?.[1]); expect(c.satirlar).toHaveLength(n); });
  it('şu an kızgın mı sorusu tahminle cevaplanmaz', () => { for (const s of ['kızgın düve var mı', 'bugün kızgın inek var mı', 'kizginlik varmi', 'kızgın inekler hangileri', 'kızgınlıkta kim var']) expect(sorguCikar(s, v), s).toMatchObject({ tamam: false, neden: 'belirsiz' }); });
  it('birim başka şeyi soruyorsa rakam verilmez', () => { for (const s of ['süt fiyatı kaç litre', 'süt fiyatı kaç tane', '0018 kilosu kaç tane', 'elektrik gideri kaç tane', 'mazot gideri kaç tane', 'yevmiye kaç para', 'sütün litresi kaç litre', 'süt fiyatı kaç baş', 'kaç baş iş var bugün', 'kaç tane süt litresi', 'mazot kaç para', 'kaç tane süt']) expect(sorguCikar(s, v).tamam, s).toBe(false); });
  it('önerilen her seçenek anlaşılır', () => { for (const s of ['süt fiyatı kaç litre', 'yevmiye kaç para', 'geçen ay mazot kaç para', 'yevmiye ne kadar', 'kızgın inek var mı', 'aşı var mı']) { const a = sorguCikar(s, v); expect(a, s).toMatchObject({ neden: 'belirsiz' }); if (!a.tamam) for (const x of a.secenek!) expect(sorguCikar(x, v), x).toMatchObject({ tamam: true }); } });
  it('adı Sabah olan ineğin sütü ile sabah sağımı karışmaz', () => {
    const x = { ...tam, hayvanlar: v.hayvanlar.map((a, i) => (i ? a : { ...a, isim: 'Sabah' })) }, a = sorguCikar('dün sabah sütü kaç litre', x); expect(a).toMatchObject({ neden: 'belirsiz' });
    if (!a.tamam) { expect(sorguCikar(a.secenek![0], x)).toMatchObject({ sorgu: { konu: 'sutSagim' } }); expect(sorguCikar(a.secenek![1], x)).toMatchObject({ sorgu: { konu: 'inekSut', hayvanId: v.hayvanlar[0].id } }); } expect(sorguCikar('Sabah ne zaman tohumlandı', x)).toMatchObject({ sorgu: { konu: 'tohumTarihi' } });
  });
  it('iş sayısı hatırlatmaların gerçek sayısıdır; ilk üç, toplam diye söylenmez', () => {
    const gelmis = hat.filter((h) => h.vade < addDays(today(), 1)).length; expect(sonuc('bugün kaç iş var')).toMatch(new RegExp(`^Günü gelmiş ${gelmis} hatırlatma`)); expect((bak('bugün bana ne iş var') as { eksik: string[] }).eksik.join()).toMatch(/Kişilere verilmiş görevler/);
    const cok = Array.from({ length: 7 }, (_, i) => ({ ...hat[0], anahtar: 'x' + i })); expect(JSON.stringify(bak('bugün ne yapmalıyım', { ...tam, hatirlatmalar: cok }))).toMatch(/ve 2 tane daha/);
  });
  it('ineklerin sütü sorulunca satışa ayrılan değil sağılan süt anlatılır', () => { expect(sonuc('ineklerin sütü neden düştü')).toMatch(/^Sağılan süt/); expect(sonuc('sağım sütü niye azaldı')).toMatch(/^Sağılan süt/); expect(sonuc('sütüm neden azaldı')).toMatch(/^Satışa ayrılan/); });
  it('yalnız bugünün teslimi karşılaştırılmaz', () => expect(sonuc('bugün sütümü eksik mi yazmış koop')).toMatch(/Bugün tamamlanmadığı için/));
  it('yeni anlaşılan sorular', () => {
    const K: [string, Konu][] = [['0018 kaç kg', 'agirlik'], ['son tartım 0018 kaç kilo', 'agirlik'], ['dünkü süt fiyatı neydi', 'sutFiyat'], ['duman kaç gün önce tohumlandı', 'tohumTarihi'], ['son 3 gün sabah kaç litre', 'sutSagim'], ['baytara ne ödedik', 'giderKalem'], ['veteriner ve ilaç masrafı', 'giderKalem'], ['gecikmiş işler hangileri', 'isler'], ['bugun napcam', 'isler'], ['sütüm niçin eksildi', 'sutNeden'], ['kooperatif sütü fazla mı yazmış', 'teslim']];
    for (const [s, konu] of K) expect(sorguCikar(s, v), s).toMatchObject({ sorgu: { konu } });
    expect(sorguCikar('kasım ile aralık mazot giderini karşılaştır', v, T)).toMatchObject({ sorgu: { donem: { bas: '2026-12-01' }, kiyasDonem: { bas: '2026-11-01', bit: '2026-11-30' } } }); expect(sorguCikar('kasım ve aralık mazot gideri', v, T).tamam).toBe(false);
  });
  it('dışarıdan gelen sorguda yeni alanlar da denetlenir', () => { const a = q('aşı zamanı gelen inekler'), n = q('sütüm neden azaldı'); expect(sorguDogrula({ ...a, vade: 'geciken' }, v)).toBeTruthy(); for (const x of [{ ...a, vade: 'x' }, { ...n, vade: 'geciken' }, { ...a, asiTurId: 'yok' }, { ...a, uretim: true }, { ...n, uretim: 'evet' }]) expect(sorguDogrula(x, v)).toBeNull(); });
});

// Codex'in üçüncü turu (200 soru: 120 doğal, 80 yanıltıcı)
describe('Codex üçüncü incelemesi', () => {
  const asi = asiHatirlatmalari(v.asiTurleri!, v.hayvanlar, v.asilar!), x = { ...v, hatirlatmalar: [...hatirlatmalar(v.hayvanlar, v.yemler, {}), ...asi] }, c = (s: string) => { const a = sorguCikar(s, x); if (!a.tamam) throw new Error(`${s}: ${a.neden} ${a.kelimeler.join()}`); return cevapla(a.sorgu, x); };
  it('aşı işinde geciken, bugünkü ve yaklaşan hayvanlar ayrı işlerdir', () => {
    const sap = asi.find((h) => h.baslik.startsWith('Şap'))!, T0 = today(), say = (f: (d: Date) => boolean) => sap.vadeler!.filter(f).length, gec = say((d) => d < T0); expect(gec).toBeGreaterThan(0); expect(gec).toBeLessThan(sap.vadeler!.length);
    const yazi = (s: string) => JSON.stringify(c(s)); expect(yazi('geciken işlerim neler')).toContain(`Şap aşısı: ${gec} hayvanın günü geçti`); expect(yazi('geciken işlerim neler')).not.toMatch(/yaklaşıyor/); expect(yazi('yaklaşan işlerim neler')).toMatch(/Şap aşısı: \d+ hayvanın günü yaklaşıyor/);
  });
  it('bugünün işlerinde günü gelmemiş iş ilk sıralara konmaz, ama var olduğu söylenir', () => { const r = c('bugün yapmam gereken işler neler'); expect(r.satirlar.every((s) => !/günü yaklaşıyor|Doğuma hazırlık/.test(s.ad))).toBe(true); expect(r.eksik.join()).toMatch(/Günü daha gelmemiş \d+ iş/); });
  it('"geciken / yaklaşan" sözü yutulmaz', () => { expect(sorguCikar('geciken kuruya çıkacak inekler', v)).toMatchObject({ sorgu: { konu: 'kuruya', vade: 'geciken' } }); expect(c('geciken kuruya çıkacak inekler').satirlar.every((s) => /geçti/.test(s.not!))).toBe(true); expect(sorguCikar('kızgınlığı yaklaşan kaç inek var', v).tamam).toBe(false); expect(sorguCikar('geciken ve yaklaşan işler', v).tamam).toBe(false); });
  it('gelir karşılaştırmasında tutarın kendi yüzdesi yazılır', () => expect(c('ekimle aralık süt gelirini karşılaştır').sonuc).toMatch(/L idi \(%\d+ .*?\), tutarı ₺[\d.]+ idi \(%\d+/));
  it('üretim sorusunda çubuklar yalnız sağılan sütü açıklar', () => { const r = c('ineklerin sütü neden düştü'); expect(r.satirlar.some((s) => /ilaçlı|buzağı|dökülen/i.test(s.ad))).toBe(false); expect(c('sütüm neden azaldı').satirlar.length).toBeGreaterThan(r.satirlar.length); });
  it('günlük konuşma: çekimli fiil ve ekli ad tanınır', () => {
    const K: [string, Konu][] = [['dün akşam kaç litre sağmışız', 'sutSagim'], ['dünkü sağım kaç litreydi', 'sut'], ['bu ay günlük ortalama kaç litre sağdık', 'sut'], ['Benekli dün kaç litre verdi', 'inekSut'], ['sütümüz niye böyle azaldı', 'sutNeden'], ['süt verimim niye düştü', 'sutNeden'], ['satılan süt neden artmış', 'sutNeden'], ['hangi ineklerin sütü azalmış', 'sutDusen'], ['sütü düşenleri gösterir misin', 'sutDusen'], ['sağmal inek sayım kaç', 'sayi'], ['kaç inek sağıyoz', 'sayi'], ['kaç tane süt veren inek var', 'sayi'], ['yem kaç günlük kaldı', 'yemYeter'], ['hangi yem bitmek üzere', 'yemYeter'], ['bu ay yeme ne kadar para verdik', 'yemGider'], ['süt param bu ay ne kadar', 'sutSatis'], ['bu ay süt satışımız kaç tl', 'sutSatis'], ['dün kooperatife ne kadar süt gitti', 'sutSatis'], ['bugun napicam ben', 'isler'], ['yapılacakları göster', 'isler'], ['hatırlatmaları göster', 'isler'], ['yakında aşı yapılacak hayvanlar', 'asi'], ['şap aşısı ne vakit', 'asi'], ['gebe olanları göster', 'gebeler'], ['en yakın doğum ne zaman', 'dogumYaklasan'], ['gecen ay elime ne kaldi', 'kar'], ['bu seneki gelirimiz kaç lira', 'gelir'], ['bu ayki masraflarımı göster', 'gider'], ['kooperatif bana kaç para verecek', 'koopBakiye'], ['dün bir litre süt kaç tl', 'sutFiyat'], ['kasım ile aralıkta süt üretimini karşılaştır', 'sut'], ['sarıkızın bilgilerini göster', 'hayvan']];
    for (const [s, konu] of K) expect(sorguCikar(s, v), s).toMatchObject({ sorgu: { konu } }); expect(sorguCikar('kaç inek süt veriyor', v)).toMatchObject({ sorgu: { grup: 'sagmal' } });
  });
  it('süt nereye ayrıldı: ayrımlar ve yazılmayan bölüm toplamla tutar', () => { for (const s of ['dün buzağılara giden süt lt', 'bu ay satılabilir süt lt toplamı', 'Geçen ay satışa ayırdığımız süt miktarı nedir', 'bu ay süt nereye ayrıldı', 'bu ay kaç litre ilaçlı süt']) { const x = sorguCikar(s, v); expect(x, s).toMatchObject({ tamam: true, sorgu: { konu: 'sutDagilim' } }); } const a = c('bu ay süt nereye ayrıldı'), L = (d: string) => Number(d.replace(/[^\d,]/g, '').replace(',', '.')); expect(Math.abs(a.satirlar.reduce((t, x) => t + L(x.deger), 0) - L(/sağılan süt ([\d.,]+)/.exec(a.sonuc)![1]))).toBeLessThan(0.6); });
  it('inek ölçümünde ilaçlı yazılan fark "yazılmamış" görünmez', () => { const g = Object.keys(v.sut).filter((x) => v.sut[x]).sort().pop()!, sut = { [g]: { total: 100, sold: 90, calf: 0, ext: 0, ilacli: 4, dokulen: 0, fark: 6 } } as unknown as typeof v.sut, q = sorguCikar('bugün süt nereye ayrıldı', v); if (!q.tamam) throw new Error(); const a = cevapla({ ...q.sorgu, donem: { bas: g, bit: g, ad: 'o gün', sozlu: true } }, { ...v, sut }); expect(a.satirlar.find((x) => x.ad === 'İlaçlı')!.deger).toMatch(/^10 /); expect(JSON.stringify(a)).not.toMatch(/yazılmamış/); });
  it('"teslim farkı" önceki döneme göre artış sanılmaz', () => expect(sorguCikar('bu ay koop süt teslim litre farkı kaç', v)).toMatchObject({ tamam: false, neden: 'belirsiz', secenek: ['Bu ay süt teslimatım tam mı?', 'Bu ay kaç litre süt sattık?'] }));
  it('sütte kilo sorulursa litre olduğu söylenir; gelir litreyle sorulursa hangisi istendiği sorulur; gerçekleşen sağım, sağmal sayısıyla karışmaz', () => { expect(c('kaç kilo süt sattık').eksik.join()).toMatch(/litre olarak tutar/); expect(sorguCikar('süt geliri kaç litreydi', v)).toMatchObject({ neden: 'belirsiz' }); expect(sorguCikar('bugün kaç inek sağdık', v).tamam).toBe(false); expect(sorguCikar('bu ay ne kadar kâr ettik', v)).toMatchObject({ sorgu: { konu: 'kar' } }); });
  it('olumsuz ve gelecek çekim tanınmaz; birimi tutmayan soru cevaplanmaz', () => { for (const s of ['bugün süt sağmadık mı', 'yarın kaç litre sağacağız', 'kaç litre sağacağız', 'kaç inek süt vermiyor', 'sabah süt vermeyen kaç inek', 'kaç litre süt veren inek var', 'sabah sağım kaç inek', 'süt neden azalmadı', 'gelecek ay kaç doğum var', 'şap aşısı yapılmış hayvanlar hangileri', 'bugün yapılacak işler kaç baş', 'kaç para sağdık', 'süt satmadık mı']) expect(sorguCikar(s, v).tamam, s).toBe(false); });
});
