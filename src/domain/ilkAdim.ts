/** Yeni çiftliğin ilk adımları (Sürüm 5.28): ana paneldeki "Çiftliğinizi kuralım" kartının kararları */
import { diffDays, today } from '../lib/format';
import type { SutGun } from './types';

export type IlkAdimKod = 'bilgi' | 'hayvan' | 'sut' | 'koop';
export interface IlkAdim { kod: IlkAdimKod; bitti: boolean }
/** Bu kadar gün geçince çiftlik yeni sayılmaz; yalnız isteğe bağlı adım kaldıysa kart gösterilmez */
export const YENI_GUN = 14;

/** Süt yazılan ilk gün ('YYYY-MM-DD'); hiç yoksa null. Bundan önceki günler "eksik" sayılmaz. */
export function ilkSutGunu(sut: Record<string, SutGun | null>): string | null {
  let ilk: string | null = null;
  for (const [k, g] of Object.entries(sut)) if (g && (ilk == null || k < ilk)) ilk = k;
  return ilk;
}

export interface IlkAdimGirdi {
  ad: string; konumVar: boolean; hayvan: number; sut: Record<string, SutGun | null>; teslimat: number;
  /** yalnız besi yapan işletmede süt adımı sorulmaz */
  besi: boolean;
  /** kooperatif bağlantısı: true/false; null: adım gösterilmez (yönetici bağlayamaz, sütünü başka yere veriyor, bilinmiyor) */
  koop: boolean | null;
}

/** Gösterilecek adımlar; kart gerekmiyorsa null */
export function ilkAdimlar(g: IlkAdimGirdi, T = today()): IlkAdim[] | null {
  const ilk = ilkSutGunu(g.sut), sutVar = ilk != null || g.teslimat > 0;
  const L: IlkAdim[] = [
    { kod: 'bilgi', bitti: g.ad.trim().length > 1 && g.ad !== 'İşletme' && g.konumVar },
    { kod: 'hayvan', bitti: g.hayvan > 0 },
    ...(g.besi ? [] : [{ kod: 'sut' as const, bitti: sutVar }]),
    ...(g.koop == null ? [] : [{ kod: 'koop' as const, bitti: g.koop }]),
  ];
  if (L.every((x) => x.bitti)) return null;
  // Hayvanı ve sütü çoktan yazılmış çiftliğe kurulum kartı çıkmaz (konumu veya kooperatifi eksik olsa da)
  const kurulu = g.hayvan > 0 && (g.besi || sutVar);
  if (kurulu && (ilk == null || diffDays(new Date(ilk + 'T00:00:00'), T) > YENI_GUN)) return null;
  return L;
}
