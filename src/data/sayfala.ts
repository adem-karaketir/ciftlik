/**
 * Sürüm 4.13: Supabase bir istekte en çok 1000 satır döndürür; .limit(5000) yazmak bunu aşmaz ve
 * fazlası sessizce kaybolur. Bu yardımcı sorguyu 1000'erlik sayfalarla (range) sonuna kadar okur.
 * Sorgunun sıralaması tekil olmalı (son sırada id), yoksa sayfa sınırında satır kayabilir.
 */
export const SAYFA = 1000;
// 121 gün × 80 sağmal × 3 sağım = 29.040 ölçüm. Mobilde sınırsız yüklemeyi önle.
export const SAGIM_TAVANI = 30_000;
type Sonuc<T> = { data: T[] | null; error: unknown };
export async function hepsiniAl<T>(sorgu: (bas: number, son: number) => PromiseLike<Sonuc<T>>, ust = 100_000): Promise<{ data: T[] | null; error: any; tavan?: boolean }> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const out: T[] = [];
  for (let i = 0; i < ust; i += SAYFA) {
    const r = await sorgu(i, Math.min(i + SAYFA, ust) - 1);
    if (r.error) return { data: null, error: r.error };
    const d = r.data ?? [];
    out.push(...d);
    if (d.length < SAYFA) break;
  }
  // Sürüm 4.51: üst sınıra ulaşıldıysa eski kayıtların bir kısmı okunmamış olabilir; uygulama kullanıcıyı uyarır
  return { data: out, error: null, tavan: out.length >= ust };
}
