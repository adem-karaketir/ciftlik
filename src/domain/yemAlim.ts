/**
 * Ana paneldeki Yem grafiği (Bölüm 6.1 Kart 2; Sürüm 3.42): süt yemi, besi yemi ve buzağı yemi alımları
 * ayrı eğri, üçünün toplamı ayrı eğri. Aylık: geçen ayın haftaları; Yıllık: son 12 ay.
 */
import type { KoopHareket, Yem, YemHareket } from './types';
import { addDays } from '../lib/format';

export type YemDonem = 'Aylık' | 'Yıllık';
export type AlimGrup = 'sut' | 'besi' | 'buz';
export const ALIM_GRUPLARI: { k: AlimGrup; ad: string; renk: string }[] = [
  { k: 'sut', ad: 'Süt yemi', renk: '--s-sold' },
  { k: 'besi', ad: 'Besi yemi', renk: '--c-tosun' },
  { k: 'buz', ad: 'Buzağı yemi', renk: '--c-buzagi' },
];

/** Tek bir alım: tarih, grup, kg, torba (varsa) ve tutar */
export interface Alim { d: Date; g: AlimGrup; kg: number; torba: number; tl: number }

const KOD_GRUP: Record<string, AlimGrup> = { sutyem: 'sut', besiyem: 'besi', buzyem: 'buz' };
const AD_GRUP: Record<string, AlimGrup> = { 'Süt yemi': 'sut', 'Besi yemi': 'besi', 'Buzağı yemi': 'buz' };

/** Yemin grafikteki grubu; kaba yem, mineral vb. için null */
export function alimGrubu(y: Pick<Yem, 'grup' | 'fiyatKod'> | undefined): AlimGrup | null {
  if (!y) return null;
  return AD_GRUP[y.grup] ?? (y.fiyatKod ? KOD_GRUP[y.fiyatKod] ?? null : null);
}

/** Stok hareketlerinden geçerli alımlar (iptal edilenler ve iptal satırları hariç) */
export function alimlar(L: YemHareket[], yemler: Yem[]): Alim[] {
  const Y = new Map(yemler.map((y) => [y.id, y]));
  const out: Alim[] = [];
  for (const h of L) {
    if (h.tur !== 'alim' || h.iptal || h.tersId || h.kg <= 0) continue;
    const y = Y.get(h.feedId), g = alimGrubu(y);
    if (!g) continue;
    const torba = h.torba ?? (y?.torbaKg ? h.kg / y.torbaKg : 0);
    const tl = h.torba && h.torbaFiyat ? h.torba * h.torbaFiyat : h.kgFiyat ? h.kg * h.kgFiyat : 0;
    out.push({ d: h.d, g, kg: h.kg, torba, tl });
  }
  return out;
}

/** Örnek işletmede stok hareketi yok: kooperatif carisindeki yem alımlarından üretilir (50 kg torba) */
export function koopAlimlari(K: KoopHareket[]): Alim[] {
  return K.filter((k) => k.tur === 'yem' && k.yemKod && KOD_GRUP[k.yemKod] && (k.mik ?? 0) > 0)
    .map((k) => ({ d: k.d, g: KOD_GRUP[k.yemKod!], kg: (k.mik ?? 0) * 50, torba: k.mik ?? 0, tl: Math.abs(k.tutar) }));
}

export interface AlimNokta { kg: Record<AlimGrup | 'top', number>; torba: number; tl: number }
export interface AlimSerisi { lab: string[]; baslik: string; noktalar: AlimNokta[]; toplam: AlimNokta; donemler: [Date, Date][] }

const bos = (): AlimNokta => ({ kg: { sut: 0, besi: 0, buz: 0, top: 0 }, torba: 0, tl: 0 });

export function yemAlimSerisi(A: Alim[], p: YemDonem, T: Date): AlimSerisi {
  const donemler: [Date, Date][] = [];
  const lab: string[] = [];
  let baslik: string;
  if (p === 'Aylık') {
    const s = new Date(T.getFullYear(), T.getMonth() - 1, 1), son = new Date(T.getFullYear(), T.getMonth(), 0);
    baslik = s.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }) + ' • haftalık alım';
    for (let a = s; a <= son; a = addDays(a, 7)) {
      const b = addDays(a, 6) > son ? son : addDays(a, 6);
      donemler.push([a, b]);
      lab.push(a.getDate() === b.getDate() ? String(a.getDate()) : `${a.getDate()}–${b.getDate()}`);
    }
  } else {
    baslik = 'Son 12 ay • aylık alım';
    for (let k = 11; k >= 0; k--) {
      const a = new Date(T.getFullYear(), T.getMonth() - k, 1);
      donemler.push([a, new Date(T.getFullYear(), T.getMonth() - k + 1, 0)]);
      lab.push(a.toLocaleDateString('tr-TR', { month: 'short' }));
    }
  }
  const noktalar = donemler.map(() => bos());
  const toplam = bos();
  const gun = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  for (const x of A) {
    const t = gun(x.d);
    const i = donemler.findIndex(([a, b]) => t >= gun(a) && t <= gun(b));
    if (i < 0) continue;
    for (const n of [noktalar[i], toplam]) { n.kg[x.g] += x.kg; n.kg.top += x.kg; n.torba += x.torba; n.tl += x.tl; }
  }
  return { lab, baslik, noktalar, toplam, donemler };
}
