/** Raporlar sayfasının parçalarının ortak yardımcıları (Rapor.tsx ve RaporBuzagi.tsx) */
import { csvIndir } from '../lib/csv';
import { xlsxIndir } from '../lib/xlsx';
import { kupeKisa } from '../domain/kupeOku';
import type { Tablo } from '../domain/raporTablo';
import type { Hayvan } from '../domain/types';

export type Bicim = 'csv' | 'xlsx';
export const etiket = (a: Hayvan) => kupeKisa(a.kupe) + (a.isim ? ` • ${a.isim}` : '');
/** Tablo nesnesini indirir (Sürüm 4.31: tablolar raporTablo.ts'te, tam raporla ortak) */
export function tabloIndir(b: Bicim, t: Tablo, ad: string) {
  const dosya = `agrovia_${t.anahtar}_${ad}`;
  if (b === 'csv') return csvIndir(dosya, t.basliklar, t.satirlar);
  xlsxIndir(dosya, t.sayfa, t.basliklar, t.satirlar);
}
