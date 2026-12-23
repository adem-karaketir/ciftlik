import type { FiyatKaydi, FiyatKod } from './types';

/** Veritabanındaki ürün adı → uygulamadaki kısa fiyat kodu (Farm ve Coop aynı sözlüğü kullanır) */
export const URUN_KOD: Record<string, FiyatKod> = { sut: 'sut', sut_yemi: 'sutyem', besi_yemi: 'besiyem', buzagi_yemi: 'buzyem', dana_bicak: 'dana' };

export interface FiyatKalemi { kod: FiyatKod; ad: string; birim: '₺/kg' | '₺/torba' | '₺/L'; torbaKg?: number; satis: boolean; kaynak?: string;
  /** Sürüm 4.20: fiyat yalnız UKON'dan otomatik gelir; elle girilmez (fiyat formunda ve kartta "Yeni fiyat" yok) */
  ukon?: boolean }
export const FIYAT_KALEMLERI: FiyatKalemi[] = [
  { kod: 'sut', ad: 'Süt', birim: '₺/L', satis: true },
  { kod: 'sutyem', ad: 'Süt yemi', birim: '₺/torba', torbaKg: 50, satis: false },
  { kod: 'besiyem', ad: 'Besi yemi', birim: '₺/torba', torbaKg: 50, satis: false },
  { kod: 'buzyem', ad: 'Buzağı yemi', birim: '₺/torba', torbaKg: 50, satis: false },
  { kod: 'dana', ad: 'Dana bıçak', birim: '₺/kg', satis: true, kaynak: 'UKON • karkas', ukon: true },
];

/** Bir tarihte geçerli fiyat: gecerlilik ≤ tarih olan en son kayıt (Bölüm 23.2) */
export function fiyatTarihte(liste: FiyatKaydi[], d: Date): number | null {
  let p: number | null = null;
  for (const e of [...liste].sort((a, b) => a.d.getTime() - b.d.getTime())) {
    if (e.d <= d) p = e.p;
    else break;
  }
  return p;
}
/**
 * Sürüm 3.96: bir tarihte geçerli torba fiyatının torba ağırlığı. Kooperatifin belirlediği yem fiyatı kooperatifin
 * torbasının ağırlığını taşır (ör. 40 kg); çiftçinin kendi girdiği fiyatta kalemin varsayılanı (50 kg) geçerlidir.
 */
export function torbaKgTarihte(liste: FiyatKaydi[], d: Date, varsayilan?: number): number | undefined {
  let kg = varsayilan;
  for (const e of [...liste].sort((a, b) => a.d.getTime() - b.d.getTime())) {
    if (e.d <= d) kg = e.kg ?? varsayilan;
    else break;
  }
  return kg;
}
/** Güncel fiyat, bir önceki fiyat ve değişim yüzdesi */
export function fiyatOzet(liste: FiyatKaydi[], ref: Date, torbaKg?: number) {
  const gecmis = [...liste].filter((e) => e.d <= ref).sort((a, b) => a.d.getTime() - b.d.getTime());
  if (!gecmis.length) return null;
  const cur = gecmis[gecmis.length - 1], prev = gecmis.length > 1 ? gecmis[gecmis.length - 2] : cur;
  // Sürüm 3.96: torba ağırlığı değiştiyse (50 kg → kooperatifin 40 kg'lık torbası) değişim kilogram fiyatı üzerinden hesaplanır
  const kgF = (e: FiyatKaydi) => (torbaKg ? e.p / (e.kg ?? torbaKg) : e.p);
  return { fiyat: cur.p, tarih: cur.d, onceki: prev.p, degisim: prev.p ? ((kgF(cur) - kgF(prev)) / kgF(prev)) * 100 : 0 };
}
