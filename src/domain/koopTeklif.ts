/** Kooperatif paketleri ve deneme biterken çıkan abonelik teklifi (Sürüm 5.32; 92. veritabanı dosyası). Uygun paketi veritabanı seçer. */
import type { Donem } from './abonelik';
import { nf, tl } from '../lib/format';

export type KoopPaketKod = 'k3000' | 'k10000' | 'teklif';
export interface KoopPaket { kod: KoopPaketKod; ad: string; /** KDV dahil TL; "teklif" paketinde yok */ aylik?: number; yillik?: number }
/** İşletme sahibinin onayladığı fiyatlar (28 Aralık 2026); site/src/fiyat.ts ile aynı */
export const KOOP_PAKETLER: KoopPaket[] = [
  { kod: 'k3000', ad: 'Günde 3.000 litreye kadar', aylik: 1250, yillik: 12500 },
  { kod: 'k10000', ad: 'Günde 10.000 litreye kadar', aylik: 2490, yillik: 24900 },
  { kod: 'teklif', ad: 'Günde 10.000 litreden çok' },
];
export interface KoopTeklif { litre: number; paket: KoopPaket; istekDonem?: Donem; istekZaman?: Date }
export interface KoopIstek { paket: KoopPaket; donem: Donem; litre: number; isteyen?: string; zaman: Date }

export const koopPaketi = (kod: string): KoopPaket => KOOP_PAKETLER.find((p) => p.kod === kod) ?? KOOP_PAKETLER[2];
export const koopFiyatMetni = (p: KoopPaket, d: Donem): string => {
  const f = d === 'yillik' ? p.yillik : p.aylik;
  return f == null ? 'Size özel teklif' : `${d === 'yillik' ? 'Yılda' : 'Ayda'} ${tl(f, 0)}`;
};
/** Şeritteki tek satır */
export function koopTeklifMetni(t: KoopTeklif): string {
  if (t.istekDonem) return 'Abonelik isteğiniz bize ulaştı. Sizi arayıp ödeme bilgisini vereceğiz.';
  return t.paket.aylik == null ? `Günde ortalama ${nf(t.litre)} litre topluyorsunuz. Size özel teklif hazırlayalım.`
    : `Size uygun paket: ${t.paket.ad.toLocaleLowerCase('tr')}, ayda ${tl(t.paket.aylik, 0)}.`;
}
