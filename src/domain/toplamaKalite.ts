/**
 * Sürüm 4.58: süt toplamada kalite – sıcaklık, alkol testi, numune numarası.
 * Kooperatifte gelişmiş ayar (varsayılan kapalı); sıcaklık sınırını yönetici belirler (başlangıç 8 °C).
 * Alkol testi pozitifse süt yine kaydedilir; kayıt kırmızı işaretlenir, yöneticinin Özet'inde uyarı çıkar.
 * Sürüm 4.62: antibiyotik hızlı testi (ayrı gelişmiş ayar). Pozitifse süt reddedilir: süt kaydı olmaz, ödenmez;
 * reddedilen litre not edilir.
 */
import { nf, sutYaz } from '../lib/format';

/** 'gun': günde bir / iki günde bir toplama; 'sabah' / 'aksam': ayrı sağım */
export type KaliteVardiya = 'gun' | 'sabah' | 'aksam';
export type Alkol = 'negatif' | 'pozitif';
export interface KaliteAyar { acik: boolean; /** bu sıcaklığın (°C) üstü uyarı */ sinir: number; /** antibiyotik hızlı testi açık mı; undefined: 69. dosya yok */ antibiyotik?: boolean }
export interface ToplamaKalite { uyeId: string; tarih: string; vardiya: KaliteVardiya; sicaklik?: number; alkol?: Alkol; numune?: string; /** Sürüm 4.62 */ antibiyotik?: Alkol; /** antibiyotik pozitif: reddedilen süt (L) */ redLitre?: number; /** kaydı yazan (görünen ad) */ yazan?: string }

/** Sınır yazısı: 8 → "8", 7,5 → "7,5" */
export const sinirYaz = (n: number) => nf(n, Number.isInteger(n) ? 0 : 1);

export const kaliteAnahtar = (uyeId: string, tarih: string, v: KaliteVardiya) => `${uyeId}|${tarih}|${v}`;
export function kaliteHaritasi(L: ToplamaKalite[]): Map<string, ToplamaKalite> {
  return new Map(L.map((x) => [kaliteAnahtar(x.uyeId, x.tarih, x.vardiya), x]));
}

/** Sorunlu mu: alkol pozitif, sıcaklık sınırın üstünde veya antibiyotik pozitif (süt reddedildi) */
export function kaliteSorun(k: ToplamaKalite | undefined, sinir: number): { alkol: boolean; sicak: boolean; antibiyotik: boolean } {
  return { alkol: k?.alkol === 'pozitif', sicak: k?.sicaklik != null && k.sicaklik > sinir + 0.0001, antibiyotik: k?.antibiyotik === 'pozitif' };
}

/** Süt reddedildi mi (antibiyotik pozitif) */
export const reddedildi = (k: ToplamaKalite | undefined) => k?.antibiyotik === 'pozitif';

/** Antibiyotik yazısı: "antibiyotik + (42 L reddedildi)" */
export function antibiyotikYaz(k: ToplamaKalite): string {
  if (!k.antibiyotik) return '';
  if (k.antibiyotik === 'negatif') return 'antibiyotik −';
  return `antibiyotik + (${k.redLitre != null ? sutYaz(k.redLitre) + ' ' : 'süt '}reddedildi)`;
}

/** Kısa yazı: "4,3 °C • alkol − • antibiyotik − • numune N-101" */
export function kaliteOzet(k: ToplamaKalite): string {
  return [k.sicaklik != null ? `${nf(k.sicaklik, 1)} °C` : '', k.alkol ? `alkol ${k.alkol === 'pozitif' ? '+' : '−'}` : '', antibiyotikYaz(k), k.numune ? `numune ${k.numune}` : ''].filter(Boolean).join(' • ');
}

export const VARDIYA_KISA: Record<KaliteVardiya, string> = { gun: '', sabah: 'sabah', aksam: 'akşam' };

/** Yönetici uyarısı: son gun günde alkolü pozitif, sıcak veya antibiyotik pozitif (reddedilen) süt (en yeni üstte; aynı günde reddedilen önce) */
export function kaliteUyarilari(L: ToplamaKalite[], sinir: number, bugun: string, gun = 3): (ToplamaKalite & { alkolSorun: boolean; sicakSorun: boolean; antibiyotikSorun: boolean })[] {
  const bas = new Date(bugun + 'T00:00:00'); bas.setDate(bas.getDate() - (gun - 1));
  const b = `${bas.getFullYear()}-${String(bas.getMonth() + 1).padStart(2, '0')}-${String(bas.getDate()).padStart(2, '0')}`;
  return L.filter((x) => x.tarih >= b && x.tarih <= bugun).map((x) => { const s = kaliteSorun(x, sinir); return { ...x, alkolSorun: s.alkol, sicakSorun: s.sicak, antibiyotikSorun: s.antibiyotik }; })
    .filter((x) => x.alkolSorun || x.sicakSorun || x.antibiyotikSorun)
    .sort((a, c) => c.tarih.localeCompare(a.tarih) || Number(c.antibiyotikSorun) - Number(a.antibiyotikSorun) || Number(c.alkolSorun) - Number(a.alkolSorun));
}

/** Son gun günde reddedilen süt toplamı (L; litresi yazılmayanlar sayılmaz) ve kayıt sayısı */
export function redToplam(L: ToplamaKalite[], bugun: string, gun = 3): { adet: number; litre: number } {
  const bas = new Date(bugun + 'T00:00:00'); bas.setDate(bas.getDate() - (gun - 1));
  const b = `${bas.getFullYear()}-${String(bas.getMonth() + 1).padStart(2, '0')}-${String(bas.getDate()).padStart(2, '0')}`;
  const R = L.filter((x) => x.tarih >= b && x.tarih <= bugun && reddedildi(x));
  return { adet: R.length, litre: Math.round(R.reduce((a, x) => a + (x.redLitre ?? 0), 0) * 10) / 10 };
}
