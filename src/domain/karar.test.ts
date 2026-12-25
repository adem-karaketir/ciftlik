import { describe, expect, it } from 'vitest';
import { demoVeri } from '../data/kaynak';
import { addDays, isoD } from '../lib/format';
import { azKazananlar } from './azKazanc';
import { haftaOzeti, haftalikEkle, haftaYazisi, pazartesiBul } from './haftalikOzet';
import { ayMaliyeti, enCokDegisen, gosterilecekAy, maliyetAylari, oncekiAy, type MaliyetKaynak } from './sutMaliyet';
import type { Hayvan, SutGun, Yem } from './types';
import { ucAy } from './ucAy';
import { vetMetni, vetOzeti } from './vetOzet';

const T = new Date(2026, 11, 10);
const hayvan = (id: string, x: Partial<Hayvan> = {}): Hayvan => ({ id, kupe: 'TR34' + id, isim: 'Ad' + id, cins: 'D', dob: new Date(2021, 0, 1), irk: 'Holstein', yasam: 'Aktif', lakt: 'Sağmal', sonDogum: new Date(2026, 5, 1), saglik: 'Sağlıklı', foto: '', isDemo: false, ...x });
const sutGunleri = (bas: Date, n: number, L: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [isoD(addDays(bas, i)), { total: L } as SutGun]));
const yem = { id: 'y', ad: 'Süt yemi', kg: 1000, ortKgFiyat: 10 } as Yem;
const kaynak = (x: Partial<MaliyetKaynak> = {}): MaliyetKaynak => ({ gelirGider: [], teslimatlar: [], koop: [], yemHareket: [], yemler: [yem], hayvanlar: [hayvan('1'), hayvan('2')], inekSut: [], rasyon: { 'Sağmal İnek': { y: 10 }, 'Düve': { y: 5 } }, sut: sutGunleri(new Date(2026, 10, 1), 30, 40), ...x });
const kasim = new Date(2026, 10, 1);

describe('bir litre sütün maliyeti', () => {
  it('yem = inek × kg × fiyat ÷ litre: 2 × 10 × 10 ÷ 40 = 5 ₺/L; teslimat fiyatından kalan bulunur', () => {
    const x = ayMaliyeti(kaynak({ teslimatlar: [{ id: 't', d: new Date(2026, 10, 1), teslimKg: 100, kabulKg: 100, bf: 20, tutar: 2000, kgL: 1 }] }), kasim, T);
    expect(x).toMatchObject({ durum: 'tamam', bitmis: true, maliyet: 5, fiyat: 20, kalan: 15, pay: 1 });
    expect(x.eksik).toEqual(['isci', 'elektrik']);
  });
  it('ortak gider yem payı kadar, hayvan alımı ve yem alımı hiç yazılmaz; düveye bağlı masraf süte girmez', () => {
    const duve = hayvan('3', { dob: new Date(2025, 3, 1), lakt: undefined, sonDogum: undefined });
    const g = (id: string, kategori: string, tutar: number, hayvanId?: string) => ({ id, d: new Date(2026, 10, 5), tur: 'gider' as const, kategori, tutar, hayvanId });
    const x = ayMaliyeti(kaynak({ hayvanlar: [hayvan('1'), hayvan('2'), duve], gelirGider: [g('a', 'İşçilik', 1500), g('b', 'Yem', 9999), g('c', 'Hayvan alımı', 9999), g('d', 'Veteriner/ilaç', 300, '3'), g('e', 'Veteriner/ilaç', 120, '1')] }), kasim, T);
    expect(x.pay).toBeCloseTo(0.8, 5); // inekler 200, düve 50
    expect(x.kalemler.map((k) => [k.ad, k.tutar])).toEqual([['Yem', 6000], ['İşçilik', 1200], ['Veteriner/ilaç', 120]]);
    expect(x.maliyet).toBe(6.1);
  });
  it('sütü yazılmamış gün maliyeti şişirmez, ama söylenir', () => {
    const sut = sutGunleri(kasim, 30, 40); for (let i = 10; i < 16; i++) delete sut[isoD(addDays(kasim, i))];
    const x = ayMaliyeti(kaynak({ sut }), kasim, T);
    expect(x.maliyet).toBe(5); expect(x.sutGun).toBe(24); expect(x.eksik).toContain('sutGun');
  });
  it('rasyon yoksa veya süt 7 günden azsa rakam üretilmez', () => {
    expect(ayMaliyeti(kaynak({ rasyon: {} }), kasim, T)).toMatchObject({ durum: 'yemYok', kalemler: [] });
    expect(ayMaliyeti(kaynak({ sut: sutGunleri(kasim, 5, 40) }), kasim, T).durum).toBe('sutYok');
    expect(maliyetAylari(kaynak({ sut: {} }), T)).toEqual([]);
  });
  it('yalnız son doğumu bilinen inekler eski ayda düve sanılacağı için o ay gösterilmez', () => {
    const H = [hayvan('1', { sonDogum: new Date(2026, 10, 25) }), hayvan('2')];
    expect(ayMaliyeti(kaynak({ hayvanlar: H }), kasim, T).durum).toBe('gecmisYok');
    expect(maliyetAylari(kaynak({ hayvanlar: H }), T).some((x) => +x.ay === +kasim)).toBe(false);
  });
  it('kartta son bitmiş ay gösterilir; en çok değişen kalem bulunur', () => {
    const sut = { ...sutGunleri(new Date(2026, 9, 1), 31, 40), ...sutGunleri(kasim, 39, 40) };
    const L = maliyetAylari(kaynak({ sut, gelirGider: [{ id: 'a', d: kasim, tur: 'gider', kategori: 'Yakıt', tutar: 1200 }] }), T);
    const x = gosterilecekAy(L)!;
    expect(+x.ay).toBe(+kasim);
    expect(enCokDegisen(x, oncekiAy(L, x)!)).toEqual({ ad: 'Yakıt', fark: 1 });
  });
});

describe('az kazandıran inekler', () => {
  const olc = (id: string, L: number) => Array.from({ length: 7 }, (_, i) => ({ hayvanId: id, tarih: isoD(addDays(T, -1 - i)), sagim: 'tek' as const, litre: L, ilacli: false }));
  it('az süt, uzun boş, zarar nedenleri; kurudaki gebe listelenmez', () => {
    const H = [hayvan('1'), hayvan('2'), hayvan('3', { sonDogum: new Date(2026, 9, 1) }), hayvan('4', { lakt: 'Kuru', ureme: { d: 'gebe', t: addDays(T, -240) } as Hayvan['ureme'] })];
    const s = azKazananlar({ ...kaynak({ hayvanlar: H }), inekSut: [...olc('1', 25), ...olc('2', 25), ...olc('3', 5)] }, T);
    expect(s.inek).toBe(4);
    expect(s.liste.map((x) => [x.a.id, x.nedenler.map((n) => n.tur)])).toEqual(expect.arrayContaining([['1', ['bos']], ['3', ['sut']]]));
    expect(s.liste.some((x) => x.a.id === '4')).toBe(false);
  });
  it('masrafı gelirini geçen inek; alış fiyatı zarara sayılmaz', () => {
    const tes = Array.from({ length: 90 }, (_, i) => ({ id: 't' + i, d: addDays(T, -1 - i), teslimKg: 5, kabulKg: 5, bf: 20, tutar: 100, kgL: 1 }));
    const yeni = { sonDogum: new Date(2026, 9, 1) };
    const s = azKazananlar(kaynak({ hayvanlar: [hayvan('1', yeni), hayvan('2', yeni)], teslimatlar: tes }), T);
    expect(s.karVar).toBe(true);
    expect(s.liste).toHaveLength(2);
    expect(s.liste[0].nedenler).toEqual([{ tur: 'zarar', tutar: 4500 }]);
    const k = azKazananlar(kaynak({ hayvanlar: [hayvan('1', { ...yeni, giris: 'Satın alındı', alisTarihi: addDays(T, -80), alisFiyati: 90000 }), hayvan('2', yeni)], teslimatlar: tes.map((t) => ({ ...t, tutar: 400 })) }), T);
    expect(k.liste).toEqual([]);
  });
});

describe('önümüzdeki 3 ay', () => {
  const gebe = (gun: number) => ({ ureme: { d: 'gebe', t: addDays(T, -gun) } as Hayvan['ureme'] });
  it('doğum ve kuruya çıkarma aylara dağılır; günü geçen ilk ayda', () => {
    const p = ucAy({ hayvanlar: [hayvan('1', gebe(215)), hayvan('2', gebe(290)), hayvan('3', gebe(100))], sut: sutGunleri(addDays(T, -7), 7, 60), inekSut: [], yemler: [yem] }, { y: 20 }, T);
    expect(p.dogum).toBe(2); expect(p.kuru).toBe(2);
    expect(p.aylar[0].isler.filter((x) => x.gecikti)).toHaveLength(2);
    expect(p.yemler).toMatchObject([{ id: 'y', kalanGun: 50 }]);
  });
  it('süt tankın ortalamasından başlar, kuruya çıkınca düşer, doğurunca artar; kayıt yoksa tahmin yok', () => {
    const v = { hayvanlar: [hayvan('1', gebe(210)), hayvan('2')], sut: sutGunleri(addDays(T, -7), 7, 60), inekSut: [], yemler: [] };
    const s = ucAy(v, {}, T).sut.map((x) => x.litre);
    expect(s[0]).toBeCloseTo(60, 5);
    expect(s[4]).toBeLessThan(35);
    expect(s[13]).toBeGreaterThan(50);
    expect(ucAy({ ...v, sut: {} }, {}, T).sut).toEqual([]);
  });
});

describe('haftalık özet', () => {
  const pzt = new Date(2026, 11, 14);
  const v = { hayvanlar: [hayvan('1', { ureme: { d: 'gebe', t: addDays(pzt, -280) } as Hayvan['ureme'], lakt: 'Kuru' })], sut: { ...sutGunleri(addDays(pzt, -14), 7, 100), ...sutGunleri(addDays(pzt, -7), 7, 110) } };
  it('toplam, önceki haftaya göre fark ve bu haftanın doğumu', () => {
    expect(+pazartesiBul(new Date(2026, 11, 20))).toBe(+pzt);
    expect(haftaYazisi(haftaOzeti(v, pzt))).toEqual({ baslik: 'Geçen hafta 770 litre süt', parcalar: ['Önceki haftadan 70 litre fazla', 'Bu hafta 1 doğum'] });
  });
  it('eksik haftada toplam söylenmez; söylenecek bir şey yoksa satır eklenmez', () => {
    expect(haftaYazisi(haftaOzeti({ ...v, sut: sutGunleri(addDays(pzt, -7), 3, 100) }, pzt))?.baslik).toBe('Bu haftanın işleri');
    expect(haftalikEkle([], { hayvanlar: [], sut: {} }, T)).toEqual([]);
  });
  it('yalnız en yakın pazartesiye yazılır; acil iş varsa başlık acil kalır', () => {
    const P = [{ gun: '2026-12-14', baslik: 'Bugün 1 acil iş', metin: 'Doğum', hedef: '/gorevler' }, { gun: '2026-12-15', baslik: 'Bugün 1 hatırlatma', metin: 'Aşı', hedef: '/saglik' }];
    const R = haftalikEkle(P, v, T);
    expect(R[0]).toMatchObject({ baslik: 'Bugün 1 acil iş', hedef: '/gorevler' }); expect(R[0].metin).toContain('770 litre'); expect(R[1]).toBe(P[1]);
    expect(haftalikEkle([], v, T)).toMatchObject([{ gun: '2026-12-14', hedef: '/onumuz' }]);
    expect(haftalikEkle([], v, pzt)[0].gun).toBe('2026-12-14');
  });
});

describe('veteriner özeti', () => {
  it('durum ve son kayıtlar yazılır; para ve iç not konmaz', () => {
    const a = hayvan('1', { notlar: 'gizli not', alisFiyati: 98765, ureme: { d: 'gebe', t: addDays(T, -100) } as Hayvan['ureme'], tedaviler: [{ id: 't', ilac: 'Antibiyotik', baslangic: addDays(T, -20), maliyet: 4321, notlar: 'ayak' }] });
    const o = vetOzeti(a, { isletmeAd: 'Çiftlik', asilar: [], inekSut: [] }, ' Topallıyor ', T), m = vetMetni(o);
    expect(o.durum[0]).toEqual(['Gebelik', 'Gebe, 100 günlük (3 ay)']);
    expect(m).toContain('Şikâyet: Topallıyor'); expect(m).toContain('Antibiyotik');
    for (const x of ['4321', '98765', '₺', 'gizli not']) expect(JSON.stringify(o) + m).not.toContain(x);
  });
  it('örnek çiftlikte bütün hesaplar hatasız çalışır', () => {
    const v = demoVeri('Örnek');
    expect(gosterilecekAy(maliyetAylari(v))?.durum).toBe('tamam');
    expect(azKazananlar(v).inek).toBeGreaterThan(5);
    v.hayvanlar.forEach((a) => vetMetni(vetOzeti(a, { isletmeAd: 'Ö', asilar: v.asilar, inekSut: v.inekSut })));
  });
});
