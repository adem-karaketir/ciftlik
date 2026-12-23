/** Türkçe sayı, para ve tarih biçimleri (Bölüm 4.9). Tüm ekranlar buradan biçimlendirir. */
export const DAY = 86400000;

export function today(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);
export const diffDays = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / DAY);

export const nf = (n: number, d = 0) =>
  Number(n).toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });
/** ₺1.234,50 */
export const tl = (n: number, d = 2) => (n < 0 ? '−' : '') + '₺' + nf(Math.abs(n), d);
/** Kuruşa yuvarlar (para hesaplarının tek yuvarlama işlevi) */
export const r2 = (n: number) => Math.round(n * 100) / 100;
/** Litreyi veritabanı gibi 0,1'e yuvarlar (numeric(…,1): yarım yukarı; 4,35 → 4,4). Her ölçüm önce yuvarlanır, sonra toplanır (Sürüm 4.97) */
export const r1 = (n: number) => Math.round(Number((n * 10).toFixed(6))) / 10;
/**
 * Sütün birimi – Sürüm 4.46'dan beri süt her yerde LİTRE (işletme sahibinin kararı). Süt miktarı ve süt fiyatı
 * yazan her ekran bu sabitleri kullanır; birim bir gün değişirse yalnız burası değişir (Sürüm 4.47).
 */
export const SUT_BIRIM = 'L';
export const SUT_FIYAT_BIRIM = '₺/L';
/** "120 L" / "92,5 L": tam sayıda ondalık yok, değilse 1 ondalık */
export const sutYaz = (n: number) => nf(n, Number.isInteger(n) ? 0 : 1) + ' ' + SUT_BIRIM;
/** Litre sayısı (birimsiz): tamsa ondalıksız, değilse 1 ondalık (242,5) */
export const L1 = (n: number) => nf(n, Number.isInteger(Math.round(n * 10) / 10) ? 0 : 1);
/** İşaretli tutar: +₺1.234 / −₺1.234 */
/** Yem/ağırlık kg'ı: tam sayıysa ondalıksız, değilse 1 ondalık ("12", "7,5"; Sürüm 4.53'te tek yere alındı) */
export const kgS = (n: number) => nf(n, Number.isInteger(Math.round(n * 10) / 10) ? 0 : 1);
export const tlSigned = (n: number, d = 0) => (n > 0 ? '+' : n < 0 ? '−' : '') + '₺' + nf(Math.abs(n), d);

export const fmtD = (d: Date) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
export const fmtDs = (d: Date) => d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' });
export const isoD = (d: Date) => {
  const z = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};
export const cap = (s: string) => (s ? s[0].toLocaleUpperCase('tr-TR') + s.slice(1) : s);
export const ayAd = (d: Date) => cap(d.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }));

/** Türkçe sayı okur: "1.500" → 1500, "1.250,50" → 1250.5, "12,5" → 12.5, "12.5" → 12.5, "₺ 1.500" → 1500.
 *  Boş veya geçersiz ("12abc") → NaN */
export function parseTL(s: string): number {
  let t = String(s ?? '').trim().replace(/\s|₺|tl/gi, '');
  if (!t) return NaN;
  let eksi = false;
  if (/^[-−–]/.test(t)) { eksi = true; t = t.slice(1); }
  if (!/^[\d.,]+$/.test(t)) return NaN;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.'); // 1.500 / 1.500,5
  else if (t.includes(',')) {
    if (t.includes('.') || (t.match(/,/g) ?? []).length > 1) return NaN;              // 1,500.5 gibi karışık yazım
    t = t.replace(',', '.');
  }
  if ((t.match(/\./g) ?? []).length > 1 || t.startsWith('.') || t.endsWith('.')) return NaN;
  const n = Number(t);
  return Number.isFinite(n) ? (eksi ? -n : n) : NaN;
}

/** Takvime göre ay + gün farkı (gebelik çubuğu: "8 ay 5 gün") */
export function ymd(from: Date, to: Date) {
  let m = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
  let anchor = new Date(from.getFullYear(), from.getMonth() + m, from.getDate());
  if (anchor > to) {
    m--;
    anchor = new Date(from.getFullYear(), from.getMonth() + m, from.getDate());
  }
  return { m, d: diffDays(anchor, to) };
}
export function yasStr(dob: Date, ref = today()) {
  const { m, d } = ymd(dob, ref);
  if (m < 1) return d + ' günlük';
  if (m < 24) return m + ' aylık';
  const y = Math.floor(m / 12), r = m % 12;
  return y + ' yaş' + (r ? ' ' + r + ' ay' : '');
}

/** Adın baş harfleri (profil simgesi): "Mehmet Usta (örnek)" → "MU" */
export const basHarf = (ad: string) => {
  const p = ad.replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] ?? '') + (p.length > 1 ? p[p.length - 1][0] : '')).toLocaleUpperCase('tr-TR') || '?';
};

/** "3 dk önce", "2 saat önce", "dün", "5 gün önce" */
export function neZaman(iso: string, simdi = Date.now()): string {
  const dk = Math.max(0, Math.round((simdi - new Date(iso).getTime()) / 60000));
  if (dk < 1) return 'az önce';
  if (dk < 60) return `${dk} dk önce`;
  const sa = Math.round(dk / 60);
  if (sa < 24) return `${sa} saat önce`;
  const g = Math.round(sa / 24);
  return g === 1 ? 'dün' : `${g} gün önce`;
}
