/**
 * Sürüm 4.13: Supabase bir istekte en çok 1000 satır döndürür; .limit(5000) yazmak bunu aşmaz ve
 * fazlası sessizce kaybolur. Bu yardımcı sorguyu 1000'erlik sayfalarla (range) sonuna kadar okur.
 * Sorgunun sıralaması tekil olmalı (son sırada id), yoksa sayfa sınırında satır kayabilir.
 *
 * Sürüm 4.97: sunucunun sınırı 1000'den düşük olabilir; o zaman kısa sayfa "son sayfa" demek değildir.
 *  - Sorgu kesin satır sayısını da getiriyorsa (count: 'exact') o sayıya ulaşılana dek okunur; ulaşılamazsa hata döner. Okuduğuna göre
 *    kayıt DEĞİŞTİREN yerler böyle sorar (yazSut).
 *  - Getirmiyorsa: bugüne kadar gelen en uzun sayfadan kısa olan sayfa sondur. 100 satırdan kısa sayfa da son sayılır (her küçük tablo için
 *    fazladan istek atılmasın; bu kadar düşük bir sınır beklenmez).
 */
export const SAYFA = 1000;
const KISA = 100;
let enUzunSayfa = 0;
// 121 gün × 80 sağmal × 3 sağım = 29.040 ölçüm. Mobilde sınırsız yüklemeyi önle.
export const SAGIM_TAVANI = 30_000;
type Sonuc<T> = { data: T[] | null; error: unknown; count?: number | null };
export async function hepsiniAl<T>(sorgu: (bas: number, son: number) => PromiseLike<Sonuc<T>>, ust = 100_000): Promise<{ data: T[] | null; error: any; tavan?: boolean }> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const out: T[] = [];
  while (out.length < ust) {
    const r = await sorgu(out.length, Math.min(out.length + SAYFA, ust) - 1);
    if (r.error) return { data: null, error: r.error };
    const d = r.data ?? [];
    out.push(...d);
    if (typeof r.count === 'number') {
      if (out.length >= r.count) break;
      if (!d.length) return { data: null, error: { code: 'X', message: 'Kayıtların tamamı okunamadı. Yeniden deneyin.' } };
      continue;
    }
    if (d.length < Math.max(KISA, enUzunSayfa)) break;
    enUzunSayfa = Math.max(enUzunSayfa, d.length);
  }
  // Sürüm 4.51: üst sınıra ulaşıldıysa eski kayıtların bir kısmı okunmamış olabilir; uygulama kullanıcıyı uyarır
  return { data: out, error: null, tavan: out.length >= ust };
}
