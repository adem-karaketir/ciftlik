/**
 * Örnek (demo) veri seti — Bölüm 40.2. Tüm kayıtlar isDemo=true.
 * Gerçek veriler Aşama 7'de içe aktarılır; Supabase bağlanınca bu dosya yalnız test ortamında kullanılır.
 */
import { addDays, isoD, today } from '../lib/format';
import { cowArt, IRK_DESEN } from './cowArt';
import type { FiyatKaydi, FiyatKod, Hayvan, KoopHareket, SutGun, Yem } from '../domain/types';
import { fiyatTarihte } from '../domain/fiyat';

const T = today();
const ago = (n: number) => addDays(T, -n);
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

type HG = Omit<Hayvan, 'foto' | 'isDemo' | 'yasam' | 'saglik' | 'id' | 'anne' | 'baba'> & Partial<Pick<Hayvan, 'yasam' | 'saglik'>> & { id: number; anne?: number; baba?: number; calf?: boolean };
const H = (o: HG): Hayvan => {
  const { calf, id, anne, baba, ...r } = o;
  return { yasam: 'Aktif', saglik: 'Sağlıklı', ...r, id: String(id), anne: anne != null ? String(anne) : undefined, baba: baba != null ? String(baba) : undefined, isDemo: true, foto: cowArt(IRK_DESEN[o.irk] ?? 'melez', id, !!calf) };
};

export const DEMO_HAYVANLAR: Hayvan[] = [
  H({ id: 1, kupe: 'TR34 0001', isim: 'Sarıkız', cins: 'D', dob: ago(2190), irk: 'Holstein', anne: 90, babaMetin: 'Goldwyn (7HO1180)', lakt: 'Kuru', ureme: { d: 'gebe', t: ago(245), n: 1, baba: 'Mogul (7HO2211)' }, sonDogum: ago(395) }),
  H({ id: 2, kupe: 'TR34 0002', isim: 'Benekli', cins: 'D', dob: ago(1820), irk: 'Holstein', lakt: 'Sağmal', ureme: { d: 'gebe', t: ago(218), n: 2, baba: 'Mogul (7HO2211)' }, sonDogum: ago(320) }),
  H({ id: 3, kupe: 'TR34 0003', isim: 'Papatya', cins: 'D', dob: ago(2500), irk: 'Simental', giris: 'Satın alındı', alisFiyati: 68000, lakt: 'Kuru', ureme: { d: 'gebe', t: ago(272), n: 1, baba: 'Wille (SIM-44)' }, sonDogum: ago(420) }),
  H({ id: 4, kupe: 'TR34 0004', isim: 'Kara Gül', cins: 'D', dob: ago(1600), irk: 'Yerli Kara', lakt: 'Sağmal', ureme: { d: 'tohum', t: ago(41), n: 1 }, sonDogum: ago(150) }),
  H({ id: 5, kupe: 'TR34 0005', isim: 'Menekşe', cins: 'D', dob: ago(1400), irk: 'Montofon (Esmer)', lakt: 'Sağmal', ureme: { d: 'tohum', t: ago(12), n: 1 }, sonDogum: ago(110) }),
  H({ id: 6, kupe: 'TR34 0006', isim: 'Nazlı', cins: 'D', dob: ago(1500), irk: 'Jersey', lakt: 'Sağmal', ureme: { d: 'bos', kizginlik: ago(20), n: 0 }, sonDogum: ago(87) }),
  H({ id: 7, kupe: 'TR34 0007', isim: 'Duman', cins: 'D', dob: ago(2300), irk: 'Holstein', lakt: 'Sağmal', ureme: { d: 'bos', kizginlik: ago(9), n: 3, sorunlu: true }, sonDogum: ago(130) }),
  H({ id: 8, kupe: 'TR34 0008', isim: 'Lale', cins: 'D', dob: ago(1700), irk: 'Simental', lakt: 'Sağmal', ureme: { d: 'dinlen' }, sonDogum: ago(48) }),
  H({ id: 9, kupe: 'TR34 0009', isim: 'Pamuk', cins: 'D', dob: ago(1350), irk: 'Holstein', lakt: 'Sağmal', saglik: 'Bekleme', bekleme: { sut: addDays(T, 2), et: addDays(T, 9), ilac: 'Mastitis tüpü' }, ureme: { d: 'gebe', t: ago(120), n: 2 }, sonDogum: ago(200) }),
  H({ id: 10, kupe: 'TR34 0010', isim: 'Ceylan', cins: 'D', dob: ago(1250), irk: 'Melez', lakt: 'Sağmal', ureme: { d: 'gebe', t: ago(95), n: 1 }, sonDogum: ago(170) }),
  H({ id: 11, kupe: 'TR34 0011', isim: 'Yıldız', cins: 'D', dob: ago(1900), irk: 'Holstein', lakt: 'Sağmal', saglik: 'Tedavide', ureme: { d: 'gebe', t: ago(160), n: 1 }, sonDogum: ago(250) }),
  H({ id: 12, kupe: 'TR34 0012', isim: 'Zeytin', cins: 'D', dob: ago(1450), irk: 'Simental', lakt: 'Sağmal', ureme: { d: 'bos', kizginlik: ago(21), n: 0 }, sonDogum: ago(75) }),
  H({ id: 13, kupe: 'TR34 0013', isim: 'Gümüş', cins: 'D', dob: ago(1300), irk: 'Holstein', lakt: 'Sağmal', ureme: { d: 'gebe', t: ago(60), n: 1 }, sonDogum: ago(140) }),
  H({ id: 14, kupe: 'TR34 0014', isim: 'Mavi', cins: 'D', dob: ago(1550), irk: 'Montofon (Esmer)', lakt: 'Sağmal', ureme: { d: 'tohum', t: ago(20), n: 2 }, sonDogum: ago(160) }),
  H({ id: 15, kupe: 'TR34 0015', isim: 'Bal', cins: 'D', dob: ago(1650), irk: 'Jersey', lakt: 'Sağmal', ureme: { d: 'gebe', t: ago(190), n: 1 }, sonDogum: ago(300) }),
  H({ id: 16, kupe: 'TR34 0016', isim: 'Kiraz', cins: 'D', dob: ago(520), irk: 'Holstein', anne: 1, baba: 92, ureme: { d: 'bos', n: 0 } }),
  H({ id: 17, kupe: 'TR34 0017', isim: 'Fındık', cins: 'D', dob: ago(400), irk: 'Simental', anne: 3, ureme: { d: 'genc' } }),
  H({ id: 18, kupe: 'TR34 0018', isim: 'Paşa', cins: 'E', dob: ago(610), irk: 'Simental', amac: 'Besi' }),
  H({ id: 19, kupe: 'TR34 0019', isim: 'Aslan', cins: 'E', dob: ago(490), irk: 'Melez', amac: 'Besi', anne: 2, babaMetin: 'Mogul (7HO2211)' }),
  H({ id: 20, kupe: 'TR34 0020', isim: 'Karakaş', cins: 'E', dob: ago(430), irk: 'Yerli Kara', amac: 'Damızlık' }),
  H({ id: 21, kupe: 'TR34 0021', isim: 'Boncuk', cins: 'E', dob: ago(240), irk: 'Melez', amac: 'Besi', anne: 13 }),
  H({ id: 22, kupe: 'GEÇİCİ-22', isim: 'Badem', cins: 'D', dob: ago(48), irk: 'Simental', anne: 8, baba: 20, kupeGecici: true, calf: true }),
  H({ id: 23, kupe: 'TR34 0023', isim: 'Tarçın', cins: 'E', dob: ago(87), irk: 'Jersey', anne: 6, babaMetin: 'Jersey sperma (JE-102)', calf: true, sutKesildi: ago(31) }),
  H({ id: 90, kupe: 'TR34 0090', isim: 'Ayşe', cins: 'D', dob: ago(3600), irk: 'Holstein', yasam: 'Öldü' }),
  H({ id: 91, kupe: 'TR34 0091', isim: 'Karamel', cins: 'E', dob: ago(700), irk: 'Holstein', yasam: 'Satıldı', anne: 1, cikis: { tarih: ago(40), neden: 'Canlı satış', tutar: 62000 } }),
  H({ id: 92, kupe: 'TR34 0092', isim: 'Çakır', cins: 'E', dob: ago(900), irk: 'Simental', yasam: 'Kesildi', cikis: { tarih: ago(120), neden: 'Kesim', tutar: 85000 } }),
];

/** Günlük süt (litre) — son 400 gün; bazı günler kayıtsız */
export type { SutGun };
export const DEMO_SUT: Record<string, SutGun | null> = {};
(() => {
  seed = 42;
  for (let i = 400; i >= 1; i--) {
    const d = ago(i), season = 1 + 0.08 * Math.sin(((d.getMonth() + 1) / 12) * Math.PI * 2);
    const total = Math.round((262 + rnd() * 34) * season), calf = Math.round(10 + rnd() * 7), ext = Math.round(2 + rnd() * 4);
    const ilacli = i <= 3 ? 18 : 0, dokulen = rnd() < 0.08 ? Math.round(rnd() * 8) : 0;
    DEMO_SUT[isoD(d)] = { total, calf, ext, ilacli, dokulen, sold: total - calf - ext - ilacli - dokulen };
  }
  DEMO_SUT[isoD(ago(12))] = null;
  DEMO_SUT[isoD(ago(33))] = null;
})();

/** Fiyat listeleri: süt ₺/kg, yemler ₺/torba (50 kg), et ₺/kg (UKON, kullanıcı belgesindeki örnek) */
export const DEMO_FIYAT: Record<FiyatKod, FiyatKaydi[]> = { sut: [], sutyem: [], besiyem: [], buzyem: [], dana: [] };
(() => {
  const base: Partial<Record<FiyatKod, number[]>> = {
    sut: [17.2, 17.2, 17.8, 17.8, 18.4, 18.4, 19.1, 19.1, 19.6, 20.3, 20.3, 20.85, 21.4],
    sutyem: [590, 600, 600, 615, 625, 625, 640, 650, 650, 660, 670, 670, 685],
    besiyem: [540, 545, 555, 555, 565, 575, 575, 590, 590, 600, 605, 610, 620],
    buzyem: [780, 780, 795, 805, 805, 820, 830, 830, 845, 860, 860, 875, 890],
  };
  (Object.keys(base) as FiyatKod[]).forEach((k) => {
    const L = base[k]!.map((p, i) => ({ d: new Date(T.getFullYear(), T.getMonth() - (12 - i), 1), p, not: i === 0 ? 'Başlangıç fiyatı' : 'Kooperatif duyurusu' }));
    DEMO_FIYAT[k] = L.filter((e, i) => i === 0 || e.p !== L[i - 1].p);
  });
  const not = 'UKON haftalık tablo, İç Anadolu Bölgesi, 26.11.2026 (doğrulandı; peşin, %2 fire hariç)';
  // Önceki haftalar örnektir (grafik görünsün diye); son satır UKON'dan doğrulanmış değerdir
  const once = [568, 568, 572, 575, 575, 579, 582, 586, 586, 590, 592];
  DEMO_FIYAT.dana = [...once.map((p, i) => ({ d: new Date(2026, 10, 26 - 7 * (once.length - i)), p, not: 'Örnek haftalık fiyat' })), { d: new Date(2026, 10, 26), p: 594.5, not }];
})();

/** Yem kartları ve örnek grup rasyonları (kg/baş/gün; tavsiye değildir) */
export const DEMO_YEMLER: Yem[] = [
  { id: '1', ad: 'Süt yemi 19 HP', grup: 'Süt yemi', kg: 1200, torbaKg: 50, fiyatKod: 'sutyem', ortKgFiyat: 13.7, minStokKg: 1500 },
  { id: '2', ad: 'Besi yemi', grup: 'Besi yemi', kg: 120, torbaKg: 50, fiyatKod: 'besiyem', ortKgFiyat: 12.4 },
  { id: '3', ad: 'Buzağı başlangıç yemi', grup: 'Buzağı yemi', kg: 225, torbaKg: 50, fiyatKod: 'buzyem', ortKgFiyat: 17.8 },
  { id: '4', ad: 'Mısır silajı', grup: 'Silaj', kg: 8400, ortKgFiyat: 3.1 },
  { id: '5', ad: 'Yonca', grup: 'Kuru ot / yonca', kg: 1250, balyaKg: 25, ortKgFiyat: 7.5 },
  { id: '6', ad: 'Buğday samanı', grup: 'Saman', kg: 1900, ortKgFiyat: 3.8 },
];
export const DEMO_RASYON: Record<string, Record<string, number>> = {
  'Sağmal İnek': { 1: 8, 4: 15, 5: 3, 6: 2 }, 'Kuru İnek': { 1: 2, 4: 10, 6: 4 }, Düve: { 1: 2, 4: 8, 6: 3 },
  Tosun: { 2: 6, 4: 12, 6: 3 }, Dana: { 2: 3, 4: 5, 5: 1, 6: 1 }, Buzağı: { 3: 1.5, 5: 0.5 },
};

/** Kooperatif cari hareketleri: açılış, 2 günde bir teslimat, yem alımları, tahsilat, aidat ve stopaj */
/** Sürüm 4.46: süt her yerde litre; eski kg/L katsayısı 1 */
export const KG_L = 1;
export const DEMO_KOOP: KoopHareket[] = [];
(() => {
  let id = 1;
  const Y = T.getFullYear(), M = T.getMonth();
  const sums: Record<number, { sut: number; yem: number }> = {};
  DEMO_KOOP.push({ id: id++, d: new Date(Y, M - 12, 1), tur: 'acilis', ac: 'Açılış bakiyesi (örnek)', tutar: 12500 });
  for (let m = 12; m >= 0; m--) {
    const s = new Date(Y, M - m, 1), e = new Date(Y, M - m + 1, 0);
    let sut = 0, yem = 0;
    for (let d = new Date(s); d <= e && d < T; d = addDays(d, 2)) {
      let L = 0;
      [0, 1].forEach((o) => { const x = DEMO_SUT[isoD(addDays(d, -o))]; if (x) L += x.sold; });
      if (!L) continue;
      const kg = Math.round(L * KG_L), p = fiyatTarihte(DEMO_FIYAT.sut, d) ?? 0, t = Math.round(kg * p * 100) / 100;
      sut += t;
      DEMO_KOOP.push({ id: id++, d: new Date(d), tur: 'sut', ac: 'Süt teslimatı', mik: kg, birim: 'L', bf: p, tutar: t });
    }
    ([[3, 'sutyem', 50], [17, 'sutyem', 48], [5, 'besiyem', 28], [12, 'buzyem', 4]] as [number, FiyatKod, number][]).forEach(([day, k, n]) => {
      const d = new Date(Y, M - m, day);
      if (d >= T) return;
      const p = fiyatTarihte(DEMO_FIYAT[k], d) ?? 0;
      yem += n * p;
      const ad = k === 'sutyem' ? 'Süt yemi' : k === 'besiyem' ? 'Besi yemi' : 'Buzağı yemi';
      DEMO_KOOP.push({ id: id++, d, tur: 'yem', ac: ad + ' alımı', mik: n, birim: 'torba', bf: p, tutar: -n * p, yemKod: k });
    });
    sums[m] = { sut, yem };
    const once = sums[m + 1];
    if (once) {
      const d = new Date(Y, M - m, 10);
      const v = Math.round(((once.sut - once.yem) * 0.92) / 1000) * 1000;
      if (d < T && v > 0) DEMO_KOOP.push({ id: id++, d, tur: 'tahsil', ac: 'Kooperatiften tahsilat (havale)', tutar: -v });
    }
    if (e < T) {
      DEMO_KOOP.push({ id: id++, d: new Date(e), tur: 'kesinti', ac: 'Ortaklık aidatı', tutar: -250 });
      DEMO_KOOP.push({ id: id++, d: new Date(e), tur: 'kesinti', ac: 'Stopaj kesintisi (%2)', tutar: -Math.round(sut * 0.02) });
    }
  }
})();

/** Tank (Sürüm 3.51): son teslimattan sonra sağılıp satılabilir sayılan süt; sabit değil */
export const DEMO_TANK = (() => {
  const son = DEMO_KOOP.filter((h) => h.tur === 'sut').reduce((m, h) => (h.d > m ? h.d : m), new Date(0));
  const litre = Object.entries(DEMO_SUT).reduce((t, [k, g]) => (g && k > isoD(son) && k < isoD(T) ? t + g.sold : t), 0);
  return { litre, kapasite: 1500 };
})();
