/**
 * Besi performansı raporu (Bölüm 16, 17; Sürüm 4.90): dönemdeki kilo artışı, günlük artış, 1 kg artışın yem maliyeti ve çıkan hayvanlar.
 *  - Yalnız kantar tartımları sayılır; şerit metre tahmindir, hesaba girmez.
 *  - İki tartım arasında hayvanın her gün eşit kilo aldığı kabul edilir; dönemin içine düşen günlerin payı alınır.
 *    Böylece ayların toplamı dönemin toplamını tutar ve dönemden önceki kilo sayılmaz.
 *  - Yem maliyeti kârlılık hesabından (o gün geçerli rasyon × o günkü fiyat), kilo artışıyla aynı günler için alınır.
 */
import { addDays, diffDays, isoD, r2, today } from '../lib/format';
import { besideMi, type Tartim } from './besi';
import { isletmede, karlilikHesapla, kayitBasi, type KarKaynak } from './karlilik';
import type { Aralik } from './rapor';
import type { Hayvan } from './types';

/** Sürü ortalamasının bu oranından az alan hayvan "geride" sayılır */
export const GERIDE_ORAN = 0.7;
/** Çıkış ağırlığı için son tartım en çok bu kadar gün eski olabilir */
export const CIKIS_TARTIM_GUN = 30;

export type OlcumEksik = 'yok' | 'tek' | 'donem';
export interface BesiSatir { a: Hayvan; gun: number; kg: number; gcaa: number; geride: boolean; sonKg: number; sonTarih: Date; yem?: number; yemKg?: number }
export interface BesiAy { ay: Date; hayvan: number; kg: number; gun: number; gcaa: number | null }
export interface BesiCikis { a: Hayvan; tarih: Date; sonKg?: number; tutar?: number; kgFiyat?: number; besiGun: number; ilkKg?: number; gcaa?: number; net?: number }
export interface BesiRapor {
  satirlar: BesiSatir[]; aylar: BesiAy[]; cikislar: BesiCikis[];
  eksik: { a: Hayvan; neden: OlcumEksik; sonTarih?: Date }[];
  toplamKg: number; toplamGun: number; gcaa: number | null;
  /** yem maliyeti bilinen hayvanların toplamı (kg ve ₺ aynı hayvanlardan ve aynı günlerden) */
  yem: number; yemKg: number | null; yemHayvan: number;
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const enGec = (a: Date, b: Date) => (a > b ? a : b);
const enErken = (a: Date, b: Date) => (a < b ? a : b);
const gunBasi = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Artan tarihli kantar tartımlarına göre [bas, bit) günlerindeki artış; o günlerde ölçüm yoksa gun = 0 */
export function donemArtisi(L: readonly Tartim[], bas: Date, bit: Date): { kg: number; gun: number } {
  let kg = 0, gun = 0;
  for (let i = 1; i < L.length; i++) {
    const p = L[i - 1], s = L[i], n = diffDays(p.tarih, s.tarih);
    const g = Math.max(0, diffDays(enGec(p.tarih, bas), enErken(s.tarih, bit)));
    if (n < 1 || !g) continue;
    kg += ((s.kg - p.kg) / n) * g; gun += g;
  }
  return { kg, gun };
}

/** Hayvanın kantar tartımları: eskiden yeniye; aynı gün iki tartım varsa sonuncusu */
function kantar(tumu: readonly Tartim[]): Map<string, Tartim[]> {
  const M = new Map<string, Map<string, Tartim>>();
  for (const t of [...tumu].sort((x, y) => x.tarih.getTime() - y.tarih.getTime())) {
    if (t.yontem !== 'tarti') continue;
    const m = M.get(t.hayvanId) ?? new Map<string, Tartim>();
    m.set(isoD(t.tarih), { ...t, tarih: gunBasi(t.tarih) }); M.set(t.hayvanId, m);
  }
  return new Map([...M].map(([k, m]) => [k, [...m.values()]]));
}

/** finans = false iken para alanları hiç hesaplanmaz (personel) */
export function besiRaporu(v: KarKaynak & { tartimlar: Tartim[] }, A: Aralik, finans: boolean, T = today()): BesiRapor {
  const K = kantar(v.tartimlar);
  const bas = gunBasi(A.bas), bit = addDays(enErken(gunBasi(A.bit), T), 1);
  // Çıkan hayvan, çıktığı gün besideyse sayılır
  const besi = v.hayvanlar.filter((a) => besideMi({ ...a, yasam: 'Aktif' }, a.cikis ? a.cikis.tarih : T));
  const ham: (BesiSatir & { b: Date; s: Date; L: Tartim[] })[] = [];
  const eksik: BesiRapor['eksik'] = [];
  for (const a of besi) {
    const L = K.get(a.id) ?? [];
    const { kg, gun } = donemArtisi(L, bas, bit);
    if (gun > 0) {
      const son = L.filter((t) => t.tarih < bit).pop() ?? L[0];
      ham.push({ a, gun, kg: r1(kg), gcaa: r2(kg / gun), geride: false, sonKg: son.kg, sonTarih: son.tarih, b: enGec(L[0].tarih, bas), s: enErken(L[L.length - 1].tarih, bit), L });
    } else if (a.yasam === 'Aktif' && isletmede(a, addDays(bit, -1))) {
      eksik.push({ a, neden: L.length > 1 ? 'donem' : L.length ? 'tek' : 'yok', sonTarih: L[L.length - 1]?.tarih });
    }
  }
  const toplamGun = ham.reduce((t, x) => t + x.gun, 0);
  const hamKg = ham.reduce((t, x) => t + donemArtisi(x.L, bas, bit).kg, 0);
  const gcaa = toplamGun ? r2(hamKg / toplamGun) : null;

  let yem = 0, yemArtis = 0, yemHayvan = 0;
  if (finans && ham.length) {
    // Aynı günlerde tartılan hayvanlar birlikte hesaplanır (kârlılık hesabı her aralık için bir kez çalışır)
    const kb = kayitBasi(v);
    const G = new Map<string, typeof ham>();
    for (const x of ham) {
      const b = kb ? enGec(x.b, gunBasi(kb)) : x.b;
      if (b >= x.s) continue;
      const k = isoD(b) + '|' + isoD(x.s);
      G.set(k, [...(G.get(k) ?? []), { ...x, b }]);
    }
    for (const L of G.values()) {
      const { b, s } = L[0], gun = diffDays(b, s);
      const M = karlilikHesapla({ ...v, hayvanlar: L.map((x) => x.a) }, b, addDays(s, -1), T);
      for (const x of L) {
        const k = M.get(x.a.id);
        // Günlerin onda birinden fazlasında rasyon veya fiyat yoksa maliyet düşük çıkar; yazılmaz
        if (!k || (k.yemGun ?? 0) < gun * 0.9) continue;
        const tl = -(k.kalemler.find((y) => y.ad === 'Yem maliyeti')?.tutar ?? 0);
        const kg = donemArtisi(x.L, b, s).kg;
        const h = ham.find((y) => y.a.id === x.a.id)!;
        h.yem = r2(tl);
        if (kg > 0) h.yemKg = r2(tl / kg);
        yem += tl; yemArtis += kg; yemHayvan++;
      }
    }
  }

  const satirlar: BesiSatir[] = ham.map((x) => ({ a: x.a, gun: x.gun, kg: x.kg, gcaa: x.gcaa, sonKg: x.sonKg, sonTarih: x.sonTarih, yem: x.yem, yemKg: x.yemKg,
    geride: x.gcaa <= 0 || (ham.length > 2 && gcaa != null && gcaa > 0 && x.gcaa < gcaa * GERIDE_ORAN) }))
    .sort((x, y) => y.gcaa - x.gcaa || x.a.kupe.localeCompare(y.a.kupe, 'tr'));

  const aylar: BesiAy[] = [];
  for (let m = new Date(bas.getFullYear(), bas.getMonth(), 1); m < bit; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
    const mb = enGec(m, bas), ms = enErken(new Date(m.getFullYear(), m.getMonth() + 1, 1), bit);
    const P = ham.map((x) => donemArtisi(x.L, mb, ms)).filter((x) => x.gun > 0);
    const kg = P.reduce((t, x) => t + x.kg, 0), gun = P.reduce((t, x) => t + x.gun, 0);
    aylar.push({ ay: m, hayvan: P.length, kg: r1(kg), gun, gcaa: gun ? r2(kg / gun) : null });
  }

  const cikan = besi.filter((a) => (a.yasam === 'Satıldı' || a.yasam === 'Kesildi') && a.cikis && a.cikis.tarih >= bas && a.cikis.tarih < bit);
  const omur = finans && cikan.length ? karlilikHesapla({ ...v, hayvanlar: cikan }, new Date(1990, 0, 1), T, T) : null;
  const cikislar: BesiCikis[] = cikan.map((a) => {
    const tarih = gunBasi(a.cikis!.tarih), L = (K.get(a.id) ?? []).filter((t) => t.tarih <= tarih), son = L[L.length - 1];
    const taze = son && diffDays(son.tarih, tarih) <= CIKIS_TARTIM_GUN ? son : undefined;
    const tutar = finans && a.cikis!.tutar ? a.cikis!.tutar : undefined;
    const ar = L.length > 1 ? donemArtisi(L, L[0].tarih, son.tarih) : null;
    const giris = a.giris === 'Satın alındı' && a.alisTarihi ? a.alisTarihi : a.dob;
    return { a, tarih, sonKg: taze?.kg, ilkKg: L[0]?.kg, tutar, kgFiyat: taze && tutar ? r2(tutar / taze.kg) : undefined, besiGun: diffDays(giris, tarih),
      gcaa: ar?.gun ? r2(ar.kg / ar.gun) : undefined, net: omur?.get(a.id)?.net };
  }).sort((x, y) => y.tarih.getTime() - x.tarih.getTime());

  return { satirlar, aylar, cikislar, eksik, toplamKg: r1(hamKg), toplamGun, gcaa, yem: r2(yem), yemKg: yemArtis > 0 ? r2(yem / yemArtis) : null, yemHayvan };
}
