/**
 * Kooperatif süt alımında parmak kayması (Sürüm 5.29): 157 yerine 1.570 yazılırsa kaydetmeden önce sorulur.
 * Karşılaştırma üyenin son kayıtlarının ortancasıdır; tek bir az ya da çok gün ölçüyü bozmaz.
 */
import { addDays, isoD } from '../lib/format';

export interface SutKaydi { uyeId: string; tarih: string; kg: number }
export interface Sapma { uyeId: string; yeni: number; /** genelde verdiği; kaydı yoksa yok */ genelde?: number }

const GUN = 21, EN_COK = 7, EN_AZ_FARK = 20, ILK_COK = 1000;

/** O günden önceki son 7 kaydın (en çok 21 gün) ortancası */
export function genelSut(L: SutKaydi[], uyeId: string, t: string): number | undefined {
  const bas = isoD(addDays(new Date(t + 'T00:00:00'), -GUN));
  const s = L.filter((x) => x.uyeId === uyeId && x.kg > 0 && x.tarih < t && x.tarih >= bas)
    .sort((a, b) => (a.tarih < b.tarih ? 1 : -1)).slice(0, EN_COK).map((x) => x.kg).sort((a, b) => a - b);
  if (!s.length) return undefined;
  const o = Math.floor(s.length / 2);
  return s.length % 2 ? s[o] : (s[o - 1] + s[o]) / 2;
}

/** Genelde verdiğinin iki katından çok ya da yarısından az (en az 20 L farkla); hiç kaydı yoksa 1.000 L üstü */
export function sutSapmalari(yeniler: Iterable<[string, number]>, L: SutKaydi[], t: string): Sapma[] {
  const r: Sapma[] = [];
  for (const [uyeId, yeni] of yeniler) {
    if (!(yeni > 0)) continue;
    const g = genelSut(L, uyeId, t);
    if (g == null ? yeni > ILK_COK : Math.abs(yeni - g) >= EN_AZ_FARK && (yeni > g * 2 || yeni < g * 0.5)) r.push({ uyeId, yeni, genelde: g });
  }
  return r;
}
