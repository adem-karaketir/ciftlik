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

/** Sürüm 4.63: yemin son günlerdeki stoğu (her günün sonundaki kg). Bugünkü stoktan geriye doğru,
 *  o günden sonraki hareketler (işaretli kg: alım +, tüketim/fire −, sayım farkı ±) çıkarılarak bulunur.
 *  İptal edilen hareket ve iptal satırı birbirini götürdüğü için ikisi de hesaba katılır. */
export function stokGecmisi(stokKg: number, hareketler: { feedId: string; d: Date; kg: number }[], feedId: string, gun = 30, bugun = today()): { d: Date; kg: number }[] {
  const T = bugun.getTime();
  const sonra = new Map<number, number>(); // gün indeksi (0 = bugün, 1 = dün …) → o gün yapılan hareket toplamı
  let gelecek = 0;
  for (const h of hareketler) {
    if (h.feedId !== feedId || !Number.isFinite(h.kg)) continue;
    const i = Math.round((T - h.d.getTime()) / 86400000);
    if (i < 0) gelecek += h.kg;
    else if (i < gun) sonra.set(i, (sonra.get(i) ?? 0) + h.kg);
  }
  const R: { d: Date; kg: number }[] = [];
  let kg = stokKg - gelecek;
  for (let i = 0; i < gun; i++) {
    R.push({ d: addDays(bugun, -i), kg: Math.round(kg * 10) / 10 });
    kg -= sonra.get(i) ?? 0;
  }
  return R.reverse();
}
