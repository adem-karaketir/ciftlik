import type { KoopHareket } from './types';

/**
 * Kooperatif cari hesabı (Bölüm 10.4, 35).
 * Ay sonu = devreden + açılış + süt + yem + kesinti + tahsilat + ödeme + mahsup (tutarlar işaretli).
 * Her ayın ay sonu bir sonraki ayın devredenidir.
 */
export interface KoopAy {
  s: Date;
  e: Date;
  dev: number;
  acilis: number;
  sut: number;
  sutKg: number;
  yem: number;
  yemTorba: number;
  kesinti: number;
  tahsil: number;
  odeme: number;
  mahsup: number;
  /** B: süt − yem − kesinti */
  ayNet: number;
  /** C: tahsilat + ödeme + mahsup */
  para: number;
  son: number;
  hareketler: KoopHareket[];
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export function koopAy(hareketler: KoopHareket[], ay: Date): KoopAy {
  const s = new Date(ay.getFullYear(), ay.getMonth(), 1);
  const e = new Date(ay.getFullYear(), ay.getMonth() + 1, 1); // hariç
  const once = hareketler.filter((h) => h.d < s);
  const bu = hareketler.filter((h) => h.d >= s && h.d < e).sort((a, b) => a.d.getTime() - b.d.getTime() || a.id - b.id);
  const top = (t: KoopHareket['tur']) => r2(bu.filter((h) => h.tur === t).reduce((a, h) => a + h.tutar, 0));
  const dev = r2(once.reduce((a, h) => a + h.tutar, 0));
  const acilis = top('acilis'), sut = top('sut'), yem = top('yem'), kesinti = top('kesinti');
  const tahsil = top('tahsil'), odeme = top('odeme'), mahsup = top('mahsup');
  const ayNet = r2(sut + yem + kesinti);
  const para = r2(tahsil + odeme + mahsup);
  return {
    s, e: new Date(e.getTime() - 1), dev, acilis, sut, yem, kesinti, tahsil, odeme, mahsup, ayNet, para,
    son: r2(dev + acilis + ayNet + para),
    sutKg: bu.filter((h) => h.tur === 'sut').reduce((a, h) => a + (h.mik ?? 0), 0),
    yemTorba: bu.filter((h) => h.tur === 'yem').reduce((a, h) => a + (h.mik ?? 0), 0),
    hareketler: bu,
  };
}

/** Son n ayın karnesi, eskiden yeniye */
export function devirZinciri(hareketler: KoopHareket[], sonAy: Date, n: number): KoopAy[] {
  const out: KoopAy[] = [];
  for (let k = n - 1; k >= 0; k--) out.push(koopAy(hareketler, new Date(sonAy.getFullYear(), sonAy.getMonth() - k, 1)));
  return out;
}

/** Zincir tutarlı mı: her ay sonu = sonraki ayın devredeni */
export const zincirTutarli = (z: KoopAy[]) => z.every((a, i) => i === z.length - 1 || Math.abs(a.son - z[i + 1].dev) < 0.005);

export const bakiye = (hareketler: KoopHareket[]) => r2(hareketler.reduce((a, h) => a + h.tutar, 0));
