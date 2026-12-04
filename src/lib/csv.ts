/**
 * CSV dışa aktarma (Bölüm 17): Türkçe Excel'in doğrudan açacağı biçim.
 * UTF-8 BOM (Türkçe harfler), ";" ayırıcı, ondalık virgül, tarih GG.AA.YYYY.
 */
export type Hucre = string | number | Date | null | undefined;

const tarih = (d: Date) => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
export function hucre(v: Hucre): string {
  if (v == null) return '';
  if (v instanceof Date) return tarih(v);
  if (typeof v === 'number') return Number.isFinite(v) ? String(Math.round(v * 100) / 100).replace('.', ',') : '';
  const s = String(v);
  // Formül gibi başlayan metin Excel'de çalıştırılmasın
  const g = /^[=+\-@]/.test(s) && Number.isNaN(Number(s.replace(',', '.'))) ? "'" + s : s;
  return /[";\n\r]/.test(g) ? `"${g.replace(/"/g, '""')}"` : g;
}

export function csvMetni(basliklar: string[], satirlar: Hucre[][]): string {
  return '﻿' + [basliklar, ...satirlar].map((r) => r.map(hucre).join(';')).join('\r\n') + '\r\n';
}

/** Tarayıcıda dosyayı indirir */
export function csvIndir(dosyaAdi: string, basliklar: string[], satirlar: Hucre[][]) {
  const blob = new Blob([csvMetni(basliklar, satirlar)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = dosyaAdi.endsWith('.csv') ? dosyaAdi : dosyaAdi + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
