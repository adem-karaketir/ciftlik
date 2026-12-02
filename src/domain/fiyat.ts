import type { FiyatKaydi, FiyatKod } from './types';

export interface FiyatKalemi { kod: FiyatKod; ad: string; birim: '₺/kg' | '₺/torba'; torbaKg?: number; satis: boolean; kaynak?: string }
export const FIYAT_KALEMLERI: FiyatKalemi[] = [
  { kod: 'sut', ad: 'Süt', birim: '₺/kg', satis: true },
  { kod: 'sutyem', ad: 'Süt yemi', birim: '₺/torba', torbaKg: 50, satis: false },
  { kod: 'besiyem', ad: 'Besi yemi', birim: '₺/torba', torbaKg: 50, satis: false },
  { kod: 'buzyem', ad: 'Buzağı yemi', birim: '₺/torba', torbaKg: 50, satis: false },
  { kod: 'dana', ad: 'Dana bıçak', birim: '₺/kg', satis: true, kaynak: 'UKON • İç Anadolu • karkas' },
  { kod: 'kuzu', ad: 'Kuzu bıçak', birim: '₺/kg', satis: true, kaynak: 'UKON • İç Anadolu • karkas' },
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
/** Güncel fiyat, bir önceki fiyat ve değişim yüzdesi */
export function fiyatOzet(liste: FiyatKaydi[], ref: Date) {
  const gecmis = [...liste].filter((e) => e.d <= ref).sort((a, b) => a.d.getTime() - b.d.getTime());
  if (!gecmis.length) return null;
  const cur = gecmis[gecmis.length - 1], prev = gecmis.length > 1 ? gecmis[gecmis.length - 2] : cur;
  return { fiyat: cur.p, tarih: cur.d, onceki: prev.p, degisim: prev.p ? ((cur.p - prev.p) / prev.p) * 100 : 0 };
}
