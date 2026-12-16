/** Sürüm 4.44: profildeki telefon numarası. Türkiye numarası 0 ile 11 hane olarak saklanır (0532 123 45 67 biçiminde gösterilir);
 *  +90 / 90 ile başlayan yazım da kabul edilir. Boş bırakılırsa numara silinir. Geçersizse null döner. */
export function telefonDuzelt(g: string): string | null {
  const r = g.replace(/[^\d+]/g, '');
  if (!r) return '';
  let d = r.replace(/^\+?90(?=5\d{9}$|[2-4]\d{9}$)/, '').replace(/\D/g, '');
  if (d.length === 10 && !d.startsWith('0')) d = '0' + d;
  if (!/^0[2-5]\d{9}$/.test(d)) return null;
  return d;
}
export const telefonGoster = (d: string) => (d.length === 11 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7, 9)} ${d.slice(9)}` : d);
