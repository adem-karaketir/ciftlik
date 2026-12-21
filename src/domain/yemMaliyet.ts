/**
 * Süt başına yem maliyeti (Sürüm 3.69): 1 kg sütün yem maliyeti, süt fiyatının yüzde kaçının yeme gittiği,
 * son haftaların gerçekleşen değeri (stoktan düşen tüketim × kg fiyatı ÷ sağılan süt).
 * Süt litredir (Sürüm 4.46). Sürüm 4.69: geçmiş haftalarda yem, o günkü fiyatıyla (fiyat işlevi verilirse) hesaplanır;
 * böylece yeni alım fiyatı geçmiş haftaların değerini değiştirmez.
 */
import { addDays, isoD } from '../lib/format';
import type { SutGun, Yem, YemHareket } from './types';

export interface SutYemMaliyet {
  /** son 7 günün (bugün hariç) günlük ortalama sağılan sütü (litre); kayıt yoksa 0 */
  gunlukSut: number;
  /** bugünkü rasyonla: bütün sürünün günlük yem maliyeti ÷ günlük süt (₺/L) */
  suru?: number;
  /** bugünkü rasyonla: yalnız sağmal ineklerin yemi ÷ günlük süt (₺/L) */
  sagmal?: number;
  /** süt fiyatı (₺/L) */
  sutFiyat?: number;
  /** son 4 hafta, en eskiden en yeniye: gerçekleşen tüketim × fiyat ÷ süt */
  haftalar: { bas: Date; bit: Date; tl: number; sut: number; kgBasi?: number }[];
}

export function sutYemMaliyeti(p: { sut: Record<string, SutGun | null>; tuketim: YemHareket[]; yemler: Yem[]; suruTlGun: number; sagmalTlGun: number; sutFiyat?: number; bugun: Date;
  /** yemin o günkü kg fiyatı (kârlılıktaki yemFiyatCizelgesi); yoksa güncel ortalama fiyat */
  fiyat?: (feedId: string, gun: string) => number }): SutYemMaliyet {
  const sutGun = (d: Date) => p.sut[isoD(d)]?.total ?? 0;
  let top = 0, n = 0;
  for (let i = 1; i <= 7; i++) { const v = sutGun(addDays(p.bugun, -i)); if (v > 0) { top += v; n++; } }
  const gunlukSut = n ? top / n : 0;
  const guncel = new Map(p.yemler.map((y) => [y.id, y.ortKgFiyat]));
  const fiyat = p.fiyat ?? ((id: string) => guncel.get(id) ?? 0);
  const haftalar: SutYemMaliyet['haftalar'] = [];
  for (let w = 3; w >= 0; w--) {
    const bit = addDays(p.bugun, -7 * w - 1), bas = addDays(bit, -6);
    const a = isoD(bas), b = isoD(bit);
    let tl = 0, sut = 0;
    for (const h of p.tuketim) { if (h.tur !== 'tuketim' || h.iptal) continue; const d = isoD(h.d); if (d >= a && d <= b) tl += Math.abs(h.kg) * (fiyat(h.feedId, d) || 0); }
    for (let i = 0; i < 7; i++) sut += sutGun(addDays(bas, i));
    haftalar.push({ bas, bit, tl, sut, kgBasi: tl > 0 && sut > 0 ? tl / sut : undefined });
  }
  return {
    gunlukSut,
    suru: gunlukSut > 0 && p.suruTlGun > 0 ? p.suruTlGun / gunlukSut : undefined,
    sagmal: gunlukSut > 0 && p.sagmalTlGun > 0 ? p.sagmalTlGun / gunlukSut : undefined,
    sutFiyat: p.sutFiyat && p.sutFiyat > 0 ? p.sutFiyat : undefined,
    haftalar,
  };
}
