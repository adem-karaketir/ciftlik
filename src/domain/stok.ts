import { addDays, today } from '../lib/format';

/** Stok yeterlilik ve sipariş önerisi (Bölüm 26.3–26.4) */
export interface StokAyar { esikler: [number, number, number]; hedefGun: number }
export const VARSAYILAN_STOK: StokAyar = { esikler: [14, 7, 3], hedefGun: 30 };

export type Seviye = 'Yeterli' | 'Sipariş planla' | 'Kritik' | 'Acil';
export type Tahmin =
  | { yok: true }
  | { yok: false; gunluk: number; aylik: number; yillik: number; kalanGun: number; bitis: Date; seviye: Seviye; oneriKg: number };

export function stokTahmini(stokKg: number, gunlukKg: number, A: StokAyar = VARSAYILAN_STOK, ref = today(), siparisteKg = 0): Tahmin {
  if (!(gunlukKg > 0)) return { yok: true };
  const kalanGun = stokKg / gunlukKg;
  const [plan, kritik, acil] = A.esikler;
  const seviye: Seviye = kalanGun <= acil ? 'Acil' : kalanGun <= kritik ? 'Kritik' : kalanGun <= plan ? 'Sipariş planla' : 'Yeterli';
  return {
    yok: false, gunluk: gunlukKg, aylik: gunlukKg * 30, yillik: gunlukKg * 365, kalanGun,
    bitis: addDays(ref, Math.floor(kalanGun)), seviye,
    oneriKg: Math.max(0, A.hedefGun * gunlukKg - stokKg - siparisteKg),
  };
}
