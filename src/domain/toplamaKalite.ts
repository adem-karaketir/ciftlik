/**
 * Sürüm 4.58: süt toplamada kalite – sıcaklık, alkol testi, numune numarası.
 * Kooperatifte gelişmiş ayar (varsayılan kapalı); sıcaklık sınırını yönetici belirler (başlangıç 8 °C).
 * Alkol testi pozitifse süt yine kaydedilir; kayıt kırmızı işaretlenir, yöneticinin Özet'inde uyarı çıkar.
 */
import { nf } from '../lib/format';

/** 'gun': günde bir / iki günde bir toplama; 'sabah' / 'aksam': ayrı sağım */
export type KaliteVardiya = 'gun' | 'sabah' | 'aksam';
export type Alkol = 'negatif' | 'pozitif';
export interface KaliteAyar { acik: boolean; /** bu sıcaklığın (°C) üstü uyarı */ sinir: number }
export interface ToplamaKalite { uyeId: string; tarih: string; vardiya: KaliteVardiya; sicaklik?: number; alkol?: Alkol; numune?: string; /** kaydı yazan (görünen ad) */ yazan?: string }

/** Sınır yazısı: 8 → "8", 7,5 → "7,5" */
export const sinirYaz = (n: number) => nf(n, Number.isInteger(n) ? 0 : 1);

export const kaliteAnahtar = (uyeId: string, tarih: string, v: KaliteVardiya) => `${uyeId}|${tarih}|${v}`;
export function kaliteHaritasi(L: ToplamaKalite[]): Map<string, ToplamaKalite> {
  return new Map(L.map((x) => [kaliteAnahtar(x.uyeId, x.tarih, x.vardiya), x]));
}

/** Sorunlu mu: alkol pozitif veya sıcaklık sınırın üstünde */
export function kaliteSorun(k: ToplamaKalite | undefined, sinir: number): { alkol: boolean; sicak: boolean } {
  return { alkol: k?.alkol === 'pozitif', sicak: k?.sicaklik != null && k.sicaklik > sinir + 0.0001 };
}

/** Kısa yazı: "4,3 °C • alkol − • N-101" */
export function kaliteOzet(k: ToplamaKalite): string {
  return [k.sicaklik != null ? `${nf(k.sicaklik, 1)} °C` : '', k.alkol ? `alkol ${k.alkol === 'pozitif' ? '+' : '−'}` : '', k.numune ? `numune ${k.numune}` : ''].filter(Boolean).join(' • ');
}

export const VARDIYA_KISA: Record<KaliteVardiya, string> = { gun: '', sabah: 'sabah', aksam: 'akşam' };

/** Yönetici uyarısı: son gun günde alkolü pozitif veya sıcak süt (en yeni üstte) */
export function kaliteUyarilari(L: ToplamaKalite[], sinir: number, bugun: string, gun = 3): (ToplamaKalite & { alkolSorun: boolean; sicakSorun: boolean })[] {
  const bas = new Date(bugun + 'T00:00:00'); bas.setDate(bas.getDate() - (gun - 1));
  const b = `${bas.getFullYear()}-${String(bas.getMonth() + 1).padStart(2, '0')}-${String(bas.getDate()).padStart(2, '0')}`;
  return L.filter((x) => x.tarih >= b && x.tarih <= bugun).map((x) => { const s = kaliteSorun(x, sinir); return { ...x, alkolSorun: s.alkol, sicakSorun: s.sicak }; })
    .filter((x) => x.alkolSorun || x.sicakSorun)
    .sort((a, c) => c.tarih.localeCompare(a.tarih) || Number(c.alkolSorun) - Number(a.alkolSorun));
}
